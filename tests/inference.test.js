import test from 'node:test'
import assert from 'node:assert/strict'
import {
  attend,
  cacheTrace,
  draft,
  draw,
  filter,
  generate,
  grouped,
  schedule,
  softmax,
  sum,
  verify,
} from '../src/labs/inference.js'

function near(x, y) {
  assert.ok(Math.abs(x - y) < 1e-10, x + ' ≠ ' + y)
}
test('Temperature rescales log odds, large logits preserve normalized mass', () => {
  const odds = softmax([10001, 10000], 0.5)
  near(sum(odds), 1)
  near(odds[0] / odds[1], Math.exp(2))
  near(softmax([1, 0], 0.1)[0], softmax([10, 0])[0])
})
test('Top-k renormalizes before nucleus selection, including ties and boundary token', () => {
  const z = [1, 3, 4, 2].map(Math.log)
  let { top, probs } = filter(z, 1, 3, 0.75)
  near(top[2], 4 / 9)
  near(probs[2], 4 / 7)
  near(probs[1], 3 / 7)
  assert.equal(probs[3], 0)
  assert.deepEqual(filter([0, 0, 0], 1, 2, 0.5).probs, [1, 0, 0])
  assert.deepEqual(filter([0, 0, 0], 1, 2, 1).probs, [0.5, 0.5, 0])
  assert.equal(draw([0, 0.5, 0, 0.5], 0), 1)
  assert.equal(draw([0, 0.5, 0, 0.5], 0.5), 3)
})
test('Seeded sequence replays prefixes and tracks previous sampled token', () => {
  const cfg = { seed: 2025, k: 4, p: 0.8 }
  const all = generate(8, cfg)
  assert.deepEqual(all.slice(0, 5), generate(5, cfg))
  for (const [i, r] of all.entries()) {
    assert.equal(r.preferred, ((all[i - 1]?.id ?? 0) + 2) % 6)
    assert.ok(r.probs[r.id] > 0)
    near(sum(r.probs), 1)
  }
  const greedy = (t) => generate(8, { k: 1, t }).map((r) => r.id)
  assert.deepEqual(greedy(0.1), greedy(2))
})
test('GQA preserves query count, projects the specified group and scales by head width', () => {
  for (const [g, mapping] of [
    [1, [0, 0, 0, 0]],
    [2, [0, 0, 1, 1]],
    [4, [0, 1, 2, 3]],
  ]) {
    let rows = grouped(g)
    assert.deepEqual(
      rows.map((r) => r.g),
      mapping,
    )
    assert.equal(rows.flatMap((r) => r.out).length, 8)
    for (const row of rows) near(sum(row.weights), 1)
  }
  const r = attend(
    [2, 0],
    [
      [1, 2],
      [0, -2],
    ],
    [
      [1, 1],
      [-1, -1],
    ],
  )
  near(r.scores[0], Math.SQRT2)
  near(r.out[0], Math.tanh(Math.SQRT2 / 2))
})
test('KV cache reuses each prior prefix without changing attention output', () => {
  const fresh = cacheTrace(8, false),
    cache = cacheTrace(8, true)
  cache.forEach((r, i) => {
    assert.deepEqual(r.out, fresh[i].out)
    assert.deepEqual(r.K, fresh[i].K)
    assert.equal(r.from, i === 0 ? 0 : i + 2)
  })
  assert.equal(fresh.at(-1).cost, 33)
  assert.equal(cache.at(-1).cost, 8)
})
test('Speculation stops after first rejection, bonus only follows full acceptance', () => {
  const trace = verify()
  near(trace[2].a, 1 / 6)
  near(trace[2].residual[1], 0.5)
  assert.equal(trace[2].word, '屋顶')
  assert.equal(verify(draft, 0.2)[2].word, '海面')
  assert.equal(trace[3].skip, true)
  const pass = draft.map((r) => ({ ...r, u: 0.01 }))
  assert.equal(verify(pass)[3].word, '。')
  pass[1].u = 0.6
  const reject = verify(pass)
  assert.ok(reject[1].reject && reject[2].skip && !reject[2].accepted)
  assert.equal(reject[1].word, '穿过')
})
test('Speculative acceptance plus correction yields the exact target law', () => {
  const q = [0.2, 0.3, 0.5],
    p = [0.3, 0.45, 0.25],
    words = ['a', 'b', 'c']
  const mass = [0, 0, 0]
  q.forEach((w, id) => {
    const row = { q, p, words, proposal: sum(q.slice(0, id)) + w / 2, u: 0.99 }
    const [r] = verify([row])
    mass[r.id] += w * r.a
    r.residual?.forEach((x, i) => (mass[i] += x * w * (1 - r.a)))
  })
  mass.forEach((x, i) => near(x, p[i]))
})
test('Static and continuous batches honor FIFO and conserve token work', () => {
  const jobs = [6, 2, 4, 2]
  const a = schedule(jobs, false),
    b = schedule(jobs, true)
  assert.deepEqual(a.end, [6, 2, 10, 8])
  assert.deepEqual(b.end, [6, 2, 6, 8])
  near(a.util, 0.7)
  near(b.util, 0.875)
  assert.throws(() => schedule([0, 2], true))
  for (const s of [a, b])
    jobs.forEach((n, i) => assert.equal(s.frames.flat().filter((x) => x === i).length, n))
})
