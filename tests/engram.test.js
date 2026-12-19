import test from 'node:test'
import assert from 'node:assert/strict'
import { memory, retrieve, rmsNormalize, phrases } from '../src/labs/engram.js'

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-10)
test('Suffix changes only affect the lookup heads that see them', () => {
  const a = retrieve(0),
    b = retrieve(1)
  assert.deepEqual(
    a.map((h) => h.address),
    [4, 0, 3, 4],
  )
  assert.deepEqual(
    b.map((h) => h.address),
    [4, 0, 0, 2],
  )
  assert.deepEqual(a.slice(0, 2), b.slice(0, 2))
})
test('Colliding local patterns are indistinguishable with head B removed', () => {
  assert.deepEqual(memory(0, 0, false).output, memory(2, 0, false).output)
  assert.notDeepEqual(memory(0, 0, true).output, memory(2, 0, true).output)
  assert.deepEqual(
    retrieve(2).map((h) => h.address),
    [4, 3, 3, 0],
  )
})
test('Memory is independent of the hidden state, while opposite queries yield complementary gates', () => {
  for (const index of phrases.keys())
    for (const dual of [true, false])
      for (const angle of [-140, -90, 0, 15, 55, 75]) {
        const a = memory(index, angle, dual),
          b = memory(index, angle + 180, dual)
        assert.deepEqual(a.e, b.e)
        assert.deepEqual(a.k, b.k)
        assert.deepEqual(a.v, b.v)
        near(a.gate + b.gate, 1)
        a.v.forEach((v, j) => near(a.output[j] + b.output[j], v))
      }
})
test('Engram score uses two-dimensional RMSNorm and square root scaling', () => {
  const m = memory(0, 0)
  const score = 1.2 / Math.sqrt(0.5 + 1e-5) / Math.sqrt(0.8 + 1e-5) / Math.sqrt(2)
  near(m.score, score)
  near(m.gate, 1 / (1 + Math.exp(-score)))
  near(m.output[0], m.gate)
  near(m.output[1], -0.2 * m.gate)
  assert.deepEqual(rmsNormalize([0, 0]), [0, 0])
})
