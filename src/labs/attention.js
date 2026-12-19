// Six toy tokens, with one head of dimension four. Rows are token positions.
export const examples = [
  ['The', 'cat', 'sat', 'on', 'the', 'mat'],
  ['小猫', '趴', '在', '柔软', '的', '垫子'],
  ['I', 'love', 'to', 'learn', 'new', 'things'],
]
export const seed = [
  [
    [1.2, 1.6, -0.4, 0.2],
    [1.8, 0.6, 0.3, -0.5],
    [1.5, 1.6, 0.9, 0.4],
    [0.3, 1.4, 1.2, 0.8],
    [-0.7, 0.4, 1.7, 1.1],
    [0.8, -0.4, 1.4, 1.6],
  ],
  [
    [1.2, 0.3, -0.5, 0.7],
    [0.9, 1.6, 0.2, -0.6],
    [0.3, 1.3, 0.6, 1.1],
    [0.5, -0.3, 1.1, 1.3],
    [1.4, 0.1, 0.7, 0.3],
    [-0.4, 0.6, 1.3, 1.4],
  ],
  [
    [0.9, -0.4, 0.5, 1.3],
    [0.3, 1.4, 1.6, 0.2],
    [-0.5, 0.9, 1.2, -0.4],
    [1.2, 1.6, 0.2, 0.7],
    [0.4, 1.2, -0.7, 1.5],
    [1.8, 0.3, 0.6, 1.1],
  ],
]
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
export const matmul = (a, b) =>
  a.map((row) =>
    b[0].map((_, i) =>
      dot(
        row,
        b.map((x) => x[i]),
      ),
    ),
  )
export function normalize(z) {
  const exp = z.map((x) => Math.exp(x - Math.max(...z)))
  const sum = exp.reduce((a, b) => a + b, 0)
  return exp.map((x) => x / sum)
}
export function attend([q, k, v], causal = false) {
  const raw = q.map((x) => k.map((y) => dot(x, y)))
  const scores = raw.map((r, i) =>
    r.map((s, j) => (causal && j > i ? -Infinity : s / Math.sqrt(q[0].length))),
  )
  const weights = scores.map(normalize)
  return { raw, scores, weights, output: matmul(weights, v) }
}
