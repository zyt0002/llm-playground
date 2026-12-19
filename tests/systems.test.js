import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryBytes, shopTrace, policyUpdate, distillationTrace, quantize } from '../src/labs/systems.js'
test('Explicit FP32 master weights offset parameter savings, but activations still shrink', () => {
  assert.deepEqual(memoryBytes(100, 20, true), [200, 200, 400, 800, 40])
  assert.deepEqual(memoryBytes(100, 20, false), [400, 400, 0, 800, 80])
})
test('Tools obey the promotion threshold and failures cost one retry', () => {
  for (let qty = 1; qty <= 8; qty++) {
    const success = shopTrace(qty, true, false),
      failure = shopTrace(qty, true, true),
      stale = shopTrace(qty, false, false)
    assert.equal(success.answer, 32 * qty - (qty >= 4 ? 15 : 0))
    assert.equal(failure.calls, 3)
    assert.equal(failure.answer, success.answer)
    assert.equal(failure.reward, 0.85)
    assert.equal(stale.reward, 0)
    assert.ok(policyUpdate(false, 0.4, stale.reward, 0.5).next > 0.4)
  }
})
test('Student improves the mixed distillation objective across the available temperatures', () => {
  for (const T of [1, 2, 3, 4, 5])
    for (const a of [0, 0.5, 1]) {
      const steps = distillationTrace(T, a, 10)
      assert.ok(steps.every((s, i) => !i || steps[i - 1].loss >= s.loss))
    }
})
test('Storage accounts for incomplete groups and whole payload bytes', () => {
  const result = quantize([0, 0, 1, -1, 0.5], 4, 2)
  assert.equal(result.payload, 3)
  assert.equal(result.metadata, 12)
  assert.equal(result.baseline, 20)
  assert.equal(result.rows[0].q, 0)
})
