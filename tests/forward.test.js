import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, matmul, normalize, attend } from '../src/labs/attention.js'
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-10)
test('Projection preserves row order and multiplies along the channel dimension', () => {
  assert.deepEqual(
    matmul(
      [
        [2, 4, -1],
        [0, 1, 2],
      ],
      [
        [3, 1],
        [1, 2],
        [-1, 0],
      ],
    ),
    [
      [11, 10],
      [-1, 2],
    ],
  )
})
test('Scaled dot products with a causal mask match manual two-token calculation', () => {
  const { raw, scores, weights, output } = attend(
    [
      [
        [1, 0],
        [0, 2],
      ],
      [
        [2, 0],
        [0, 1],
      ],
      [
        [1, 3],
        [2, 1],
      ],
    ],
    true,
  )
  assert.deepEqual(raw, [
    [2, 0],
    [0, 2],
  ])
  assert.equal(scores[0][1], -Infinity)
  assert.deepEqual(weights[0], [1, 0])
  const f = 1 / (1 + Math.exp(Math.sqrt(2)))
  near(weights[1][0], f)
  near(output[1][0], 2 - f)
  near(output[1][1], 1 + 2 * f)
})
test('Softmax is stable under large identical offsets', () => {
  for (const shift of [-1000, 0, 1000])
    normalize([1, 1, 3].map((x) => x + shift)).forEach((x, i) =>
      near(x, Math.exp(i === 2 ? 2 : 0) / (2 + Math.exp(2))),
    )
})
test('Zero queries distribute mass uniformly only over visible tokens', () => {
  const [q, k, v] = seed
  for (const mask of [true, false]) {
    const result = attend([q.map((r) => r.map(() => 0)), k, v], mask)
    result.weights.forEach((row, i) =>
      row.forEach((p, j) => near(p, mask ? (j > i ? 0 : 1 / (i + 1)) : 1 / 6)),
    )
  }
})
