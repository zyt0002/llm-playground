/**
 * Independent consistency checks. Derive one lab's result using primitives from
 * another lab, finite differences, or direct enumeration of small sample spaces.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { attend as attention, seed } from '../src/labs/attention.js'
import { decode, mm, softmax as architectureSoftmax } from '../src/labs/architecture.js'
import { conversation, traceBPE, adapt, initA, initB } from '../src/labs/data.js'
import { attend, filter, schedule, verify, softmax as inferenceSoftmax } from '../src/labs/inference.js'
import {
  passAtK,
  pipeline,
  policyUpdate,
  distill,
  replicaBatch,
  twoLayer,
  quantize,
} from '../src/labs/systems.js'
import { backprop, classification, dpo, oddsLog, softmax, grpo } from '../src/labs/training.js'

function near(a, b, tolerance = 1e-10) {
  assert.ok(Math.abs(a - b) <= tolerance, `expected ${a} ≈ ${b}`)
}
function match(rowA, rowB) {
  assert.equal(rowA.length, rowB.length)
  rowA.forEach((a, i) => near(a, rowB[i]))
}
const sum = (row) => row.reduce((a, b) => a + b, 0)
const modes = [false, true]

test('Causal decoder: prefix-only attention gives the same output for all switch combinations', () => {
  const ids = [5, 2, 2, 3, 0, 4]
  for (const norm of modes)
    for (const residual of modes)
      for (const rotary of modes) {
        const opts = { norm, residual, rotary }
        const { qr, kr, v, z, a, p } = decode(ids, opts)
        for (let i = 0; i < ids.length; i++) {
          const prefix = (row) => row.slice(0, i + 1)
          const { out, weights } = attend(qr[i], prefix(kr), prefix(v))
          match(z[i], out)
          match(prefix(a[i]), weights)
          assert.ok(a[i].slice(i + 1).every((x) => x === 0))
          match(p[i], decode(prefix(ids), opts).p.at(-1))
        }
      }
})

test('Softmax across architecture, training, and sampling is stable for large shifts and masked values', () => {
  for (const offset of [-10000, 0, 10000]) {
    const row = [0, Math.log(2), -Infinity, Math.log(7)].map((x) => x + offset)
    for (const f of [softmax, architectureSoftmax, inferenceSoftmax]) match(f(row), [0.1, 0.2, 0, 0.7])
    match(filter(row, 1, 4, 1).probs, [0.1, 0.2, 0, 0.7])
    match(filter(row, 1, 2, 0.75).probs, [0, 0, 0, 1])
  }
})

test('BPE preserves each Unicode word and merges adjacent occurrences only once per step', () => {
  for (const source of ['aaaaa aaaaaa', '🐟🐟🐟 鱼鱼鱼', 'a   b b c', '  ', 'aba abab abac']) {
    const frames = traceBPE(source)
    const words = source.match(/\S+/gu) ?? []
    frames.forEach(({ words: current, vocab, marks }, i) => {
      assert.deepEqual(
        current.map((parts) => parts.join('')),
        words,
      )
      assert.ok(current.flat().every((t) => vocab.includes(t)))
      if (!frames[i + 1]) {
        assert.equal(current.flat().length, words.length)
        return
      }
      assert.ok(marks.flat().length > 0)
      assert.equal(current.flat().length - marks.flat().length, frames[i + 1].words.flat().length)
    })
  }
})

test('Shifted SFT mean loss matches training cross entropy over valid next-token targets', () => {
  for (const answerOnly of modes)
    for (const alternate of modes) {
      const { mean, probs, losses, start, ids, mask, targets } = conversation(answerOnly, alternate)
      const expected = []
      for (let i = 0; i < ids.length; i++) {
        if (mask[i + 1] && (!answerOnly || i + 1 >= start)) {
          assert.equal(targets[i], ids[i + 1])
          const { loss } = classification(targets[i], probs[i], Array(26).fill(1))
          near(loss, losses[i])
          expected.push(loss)
        } else {
          assert.equal(targets[i], -100)
          assert.equal(losses[i], null)
        }
      }
      near(mean, sum(expected) / expected.length)
    }
})

test('LoRA factorized path and merged path agree for both frozen base formats', () => {
  const input = [[1], [0.5], [-1], [0]]
  for (const qlora of modes)
    for (let rank = 1; rank <= 4; rank++) {
      const alpha = 3
      const { A, B, out, base } = adapt(rank, alpha, initA, initB, qlora)
      const correction = mm(B, mm(A, input)).flat()
      match(
        mm(out, input).flat(),
        mm(base, input)
          .flat()
          .map((x, i) => x + (alpha / rank) * correction[i]),
      )
    }
})

test('Pairwise DPO loss matches a positive binary target on the scaled log odds change', () => {
  for (const p of [0.01, 0.5, 0.93])
    for (const ref of [0.05, 0.5, 0.81])
      for (const beta of [0.1, 1, 2]) {
        const pair = dpo(p, ref, beta)
        const graph = backprop(oddsLog(p) - oddsLog(ref), beta, 0, 1)
        near(pair.loss, graph.loss)
        near(pair.grad, graph.dx)
      }
})

test('GRPO group loss is permutation invariant and unaffected by affine reward scaling (positive gain)', () => {
  const r = [2, -1, 5, 3],
    z = [0.7, 0.4, -0.2, 0]
  const other = grpo(r.map((x) => 4 * x - 7).reverse(), z.slice().reverse(), 0.2, 0.1)
  const original = grpo(r, z, 0.2, 0.1)
  near(other.loss, original.loss)
  near(other.kl, original.kl)
  match(other.advantages.slice().reverse(), original.advantages)
})

test('Speculative acceptance plus fallback has the exact target distribution, including disjoint support', () => {
  const words = ['a', 'b', 'c']
  for (const [p, q] of [
    [
      [0.3, 0.3, 0.4],
      [0.1, 0.3, 0.6],
    ],
    [
      [0.25, 0.25, 0.5],
      [0.25, 0.25, 0.5],
    ],
    [
      [0, 1, 0],
      [0.4, 0, 0.6],
    ],
    [
      [0.8, 0.1, 0.1],
      [1, 0, 0],
    ],
  ]) {
    const marginal = words.map(() => 0)
    let cdf = 0
    for (const [i, mass] of q.entries()) {
      if (mass === 0) continue
      const proposal = cdf + mass / 2
      cdf += mass
      const [row] = verify([{ words, p, q, proposal, u: 0.99999 }])
      assert.equal(row.id, i)
      marginal[i] += mass * row.a
      if (row.a < 1) {
        assert.ok(row.reject)
        row.residual.forEach((r, j) => {
          marginal[j] += r * mass * (1 - row.a)
        })
      }
    }
    match(marginal, p)
  }
})

test('Student gradient matches the actual temperature-scaled distillation loss across mixing ratios', () => {
  const teacher = [-1, 2, 0.2],
    logits = [0.9, -0.7, 1.6],
    h = 1e-5
  for (const temperature of [0.5, 1, 3])
    for (const alpha of [0, 0.4, 1]) {
      const evaluate = (z) => distill(teacher, z, temperature, alpha, 2)
      const { grad } = evaluate(logits)
      near(sum(grad), 0)
      logits.forEach((z, i) => {
        const loss = (d) => evaluate(logits.with(i, z + d)).loss
        near(grad[i], (loss(h) - loss(-h)) / (2 * h), 1e-8)
      })
    }
})

test('Two-stage pipeline respects all forward and backward dependencies', () => {
  for (const m of [1, 2, 3, 6, 8]) {
    const stages = pipeline(m)
    for (const stage of stages) assert.equal(stage.filter(Boolean).length, 2 * m)
    for (let batch = 1; batch <= m; batch++) {
      const time = (stage, forward) =>
        stages[stage].findIndex((op) => op?.batch === batch && op.forward === forward)
      const order = [time(0, true), time(1, true), time(1, false), time(0, false)]
      assert.ok(order.every((t, i) => t >= 0 && (!i || t > order[i - 1])))
    }
  }
})

test('Agent update equals a logit step on the sampled binary policy with baseline', () => {
  for (const tool of modes)
    for (const p of [0.2, 0.5, 0.9])
      for (const reward of [-1, 1]) {
        const expected = backprop(1, oddsLog(p), 0, Number(tool))
        const { delta, next } = policyUpdate(tool, p, reward, 0.2, 0.5)
        near(delta, -0.5 * (reward - 0.2) * expected.dw)
        near(oddsLog(next) - oddsLog(p), delta)
      }
})

test('Pass@k matches exhaustive enumeration of all nonempty subsets up to 8 candidates', () => {
  for (let n = 1; n <= 8; n++)
    for (let c = 0; c <= n; c++) {
      const subsets = Array.from({ length: n + 1 }, () => [])
      for (let mask = 1; mask < 2 ** n; mask++) {
        const k = mask.toString(2).split('1').length - 1
        subsets[k].push(Boolean(mask & (2 ** c - 1)))
      }
      for (let k = 1; k <= n; k++)
        near(passAtK(n, c, k), subsets[k].filter(Boolean).length / subsets[k].length)
    }
})

test('Speculative decoding discards all later candidates after the first rejection', () => {
  const row = { words: ['A', 'B'], p: [0.2, 0.8], q: [0.75, 0.25], proposal: 0.5 }
  const [rejected, skipped] = verify([
    { ...row, u: 0.9 },
    { ...row, u: 0.01 },
  ])
  assert.ok(rejected.reject)
  assert.equal(rejected.result, 1)
  assert.ok(skipped.skip)
  assert.equal(skipped.result, null)
  assert.equal(skipped.accepted, false)
  assert.equal(skipped.reject, false)
})

test('Scheduling preserves every request’s work and completion tick for small heterogeneous workloads', () => {
  for (const n of [1, 2, 3, 4])
    for (let index = 0; index < 81; index++) {
      const lengths = Array.from({ length: 4 }, (_, i) => 1 + (Math.floor(index / 3 ** i) % 3))
      const fixed = schedule(lengths, false, n)
      const continuous = schedule(lengths, true, n)
      assert.ok(continuous.frames.length <= fixed.frames.length)
      for (const { frames, end, util } of [fixed, continuous]) {
        near(util, sum(lengths) / (frames.length * n))
        lengths.forEach((len, i) => {
          const ticks = frames.flatMap((row, t) => (row.includes(i) ? [t + 1] : []))
          assert.equal(ticks.length, len)
          assert.equal(ticks.at(-1), end[i])
          assert.equal(ticks[0] + len - 1, end[i])
        })
      }
    }
  assert.throws(() => schedule([2, 0], true), RangeError)
})

test('Interactive attention reproduces every row from the Transformer decoder on the same Q, K, V', () => {
  const state = decode([0, 1, 2, 3, 4, 5])
  const { weights, output } = attention([state.qr, state.kr, state.v], true)
  weights.forEach((w, i) => {
    match(w, state.a[i])
    match(output[i], state.z[i])
  })
})

test('Translating all keys leaves attention unchanged; equal shifts to values transfer to outputs', () => {
  const [q, k, v] = seed
  const translate = (rows) => rows.map((row) => row.map((x, j) => x + j - 1))
  for (const causal of modes) {
    const baseline = attention([q, k, v], causal)
    const shifted = attention([q, translate(k), translate(v)], causal)
    const expected = translate(baseline.output)
    shifted.output.forEach((row, i) => {
      match(row, expected[i])
      match(shifted.weights[i], baseline.weights[i])
    })
  }
})

test('Data- and tensor-parallel gradients match unsharded objectives with fixed labels', () => {
  const h = 1e-5
  for (let x = 1; x <= 6; x++) {
    const { grad, updated } = replicaBatch(x)
    const loss = (w) => ((w - 3) ** 2 + (w * x - 3 * x) ** 2) / 4
    near(grad, (loss(2 + h) - loss(2 - h)) / (2 * h), 1e-8)
    near(updated, 2 - 0.1 * grad)
    const target = 9 * x
    const objective = (v) => (8 * v - target) ** 2 / 2
    near(twoLayer(x).dX, (objective(x + h) - objective(x - h)) / (2 * h), 1e-8)
  }
})

test('Quantization is symmetric and every non-saturated residual is at most half a step', () => {
  const weights = [0, 0, 0.2, -0.3, 1.5, -1.37, -4.93, 0.01, 0.9]
  for (const bits of [2, 3, 4, 8])
    for (const size of [1, 2, 4, 8]) {
      const { rows, metadata, payload, limit } = quantize(weights, bits, size)
      const neg = quantize(
        weights.map((x) => -x),
        bits,
        size,
      ).rows
      assert.equal(metadata, 4 * Math.ceil(weights.length / size))
      assert.equal(payload, Math.ceil((weights.length * bits) / 8))
      rows.forEach(({ q, scale, error }, i) => {
        assert.ok(Number.isInteger(q) && Math.abs(q) <= limit)
        near(q, -neg[i].q)
        near(error, -neg[i].error)
        if (Math.abs(q) < limit) assert.ok(Math.abs(error) <= scale / 2 + 1e-10)
      })
    }
})
