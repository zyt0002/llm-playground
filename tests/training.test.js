import test from 'node:test'
import assert from 'node:assert/strict'
import {
  backprop,
  classification,
  softmax,
  fit,
  dpo,
  grpo,
  clipped,
  mean,
  sigmoid,
} from '../src/labs/training.js'

const near = (actual, expected, tol = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} ≠ ${expected}`)
const diff = (fn, x, h = 1e-5) => (fn(x + h) - fn(x - h)) / (2 * h)

test('cross entropy: probability mass and finite differences for each logit', () => {
  const { logits, loss, probs, grads } = classification(1, 0.2, [1, 2, 3, 4])
  near(loss, Math.log(5))
  near(
    probs.reduce((a, b) => a + b),
    1,
  )
  near(
    grads.reduce((a, b) => a + b),
    0,
  )
  logits.forEach((z, i) => {
    near(softmax(logits)[i], probs[i])
    near(
      grads[i],
      diff((x) => -Math.log(softmax(logits.with(i, x))[1]), z),
    )
  })
})

test('binary graph: chain rule on positive and negative targets', () => {
  for (const y of [0, 1]) {
    const x = -0.7,
      w = 1.5,
      b = 0.2,
      { p, dp, dz, dx, dw, db } = backprop(x, w, b, y)
    near(dp * p * (1 - p), dz)
    near(
      dw,
      diff((t) => backprop(x, t, b, y).loss, w),
    )
    near(
      dx,
      diff((t) => backprop(t, w, b, y).loss, x),
    )
    near(
      db,
      diff((t) => backprop(x, w, t, y).loss, b),
    )
  }
})

test('SGD: accumulation averages over a fixed weight, not successive updates', () => {
  const h = fit({ lr: 0.1, accumulation: 4, decay: 0, adam: false })
  near(h[3].w, 0)
  near(h[4].g, -0.375)
  near(h[4].w, 0.0375)
  near(h[5].g, (sigmoid(0.0375) - 1) / 4)
  assert.equal(h.at(-1).t, 16)
})

test('AdamW: bias correction, epsilon and decoupled decay', () => {
  const settings = { lr: 0.2, accumulation: 1, adam: true }
  const h = fit({ ...settings, decay: 0.1 }),
    base = fit({ ...settings, decay: 0 })
  near(h[1].m, -0.05)
  near(h[1].v, 0.00025)
  near(h[1].w, (0.2 * 0.5) / (0.5 + 1e-8))
  near(base[2].w - h[2].w, 0.02 * h[1].w)
  assert.ok(h.at(-1).train < h[3].train)
  assert.ok(h.at(-1).val > h[3].val)
})

test('DPO reduces to log(2) at reference and derivative matches analytic gradient', () => {
  near(dpo(0.8, 0.8, 0.7).loss, Math.log(2))
  near(dpo(0.6, 0.5, 1).loss, -Math.log(0.6))
  near(
    dpo(sigmoid(0.4), 0.3, 1.4).grad,
    diff((x) => dpo(sigmoid(x), 0.3, 1.4).loss, 0.4),
  )
})

test('PPO clips only favorable movements', () => {
  near(clipped(1.5, 2, 0.2).gain, 2.4)
  near(clipped(1.5, -2, 0.2).gain, -3)
  near(clipped(0.5, -2, 0.2).gain, -1.6)
  near(clipped(0.5, 2, 0.2).gain, 1)
})

test('GRPO: standardized advantage, custom override and k3 vs KL', () => {
  const rewards = [1, 3, 4, 5],
    logits = [-0.6, 0, 0.3, 0.5]
  const base = grpo(rewards, [0, 0, 0, 0], 0.2, 0.1)
  near(base.loss, 0)
  near(base.kl, 0)
  near(mean(base.advantages), 0)
  near(mean(base.advantages.map((a) => a * a)), 1)
  const g = grpo(rewards, logits, 0.2, 0.1)
  near(mean(g.rows.map((r) => 4 * r.p * r.k3)), g.kl)
  near(grpo([1, 1, 1, 1], logits, 0.2, 0).loss, 0)
  near(grpo(rewards, [0, 0, 0, 0], 0.2, 0, [1, 0, 0, 0]).loss, -0.25)
})
