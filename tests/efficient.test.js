import test from 'node:test'
import assert from 'node:assert/strict'
import { flashRow, scores, values, latent } from '../src/labs/efficient.js'
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-11, a + ' ≠ ' + b)
const vector = (a, b) => {
  assert.equal(a.length, b.length)
  a.forEach((x, i) => close(x, b[i]))
}

test('Online numerator and normalizer agree with dense results at every prefix, including partial tiles', () => {
  for (const width of [1, 2, 3, 4, 7, 8, 20])
    for (const offset of [0, 1000, -1000]) {
      const z = scores.map((x) => x + offset)
      const { trace, dense, output } = flashRow(z, values, width)
      for (const { end, m, l, u, output: prefix } of trace) {
        const max = Math.max(...z.slice(0, end))
        const p = z.slice(0, end).map((x) => Math.exp(x - max))
        const total = p.reduce((a, x) => a + x, 0)
        close(m, max)
        close(l, total)
        u.forEach((x, j) => {
          const expected = p.reduce((a, t, i) => a + t * values[i][j], 0)
          close(x, expected)
          close(prefix[j], expected / total)
        })
      }
      vector(dense, output)
    }
})
test('Unequal block masses make independent averaging wrong, repeated maxima need no rescaling', () => {
  const v = [
    [1, 0],
    [0, 1],
  ]
  const row = flashRow([0, Math.log(3)], v, 1)
  vector(row.output, [0.25, 0.75])
  vector(row.naive, [0.5, 0.5])
  close(flashRow([1, 1], v, 1).trace[1].factor, 1)
  assert.throws(() => flashRow([1, 1], v, 0), RangeError)
})
test('MLA preserves logits, weights and direct head contributions after absorbing K and V', () => {
  for (const r of [1, 2, 3])
    for (const rope of [false, true]) {
      const result = latent(r, rope)
      assert.equal(result.cache, r + (rope ? 2 : 0))
      assert.equal(result.full, result.heads.length * 4 + result.position[0].length)
      for (const head of result.heads) {
        vector(head.logits, head.fusedScores)
        vector(head.weights, head.fusedWeights)
        vector(head.direct, head.absorbed)
        close(
          head.weights.reduce((a, b) => a + b, 0),
          1,
        )
      }
      vector(result.direct, result.absorbed)
    }
})
test('MLA decoupled rotary path is invariant to a common position shift; changing latent dimension is not an identity', () => {
  const result = latent(2, true)
  vector(result.direct, latent(2, true, 37).direct)
  assert.notDeepEqual(result.direct, latent(2, false).direct)
  assert.notDeepEqual(result.direct, latent(1, true).direct)
  vector(result.direct, [0.5978505753964861, -0.10537251039955647, -0.4406628500423077, 0.5057381520821067])
})
