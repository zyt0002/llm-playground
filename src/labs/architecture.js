// Row vectors, no batch axis. Hand-set weights for a one-head pre-norm decoder.
export const vocabulary = ['我', '喜欢', '学习', '语言', '模型', '。']
export const E = [
  [0.8, 0.2, -0.3, 0.5],
  [0.2, 0.6, -0.4, 0.1],
  [0.3, 0.1, 0.8, -0.4],
  [-0.4, 0.7, 0.1, 0.3],
  [0.2, -0.3, 0.6, 0.7],
  [-0.5, 0.1, 0.2, -0.6],
]
export const Wq = [
  [0.6, 0.2, -0.1, 0.1],
  [0.1, 0.4, 0.3, 0.3],
  [0, 0.1, 0.6, 0.2],
  [0.2, 0.4, 0, 0.5],
]
export const Wk = [
  [0.3, 0.3, 0.4, 0.2],
  [0.5, 0.1, 0.2, 0.4],
  [0.2, 0.7, 0.1, -0.2],
  [0.1, 0.3, 0.3, 0.6],
]
export const Wv = [
  [-0.2, 0.6, 0.4, 0],
  [0.4, -0.2, 0.1, 0.3],
  [0, 0.3, 0.5, -0.2],
  [0.1, 0.3, 0.6, 0.2],
]
export const Wo = [
  [0.1, -0.2, 0.3, 0.5],
  [0.4, -0.1, 0.5, -0.2],
  [0.2, -0.1, 0.1, 0.4],
  [0.3, -0.5, 0.2, -0.1],
]
export const Wup = [
  [0.2, 0.6, 0.4, -0.2, 0, 0.3],
  [0.1, -0.4, 0.3, 0, 0.4, 0.6],
  [-0.4, 0.2, 0.2, 0.7, 0.5, -0.3],
  [0.3, -0.4, 0.1, 0.3, 0.6, 0.5],
]
export const Wdown = [
  [0.6, -0.3, 0.1, 0.2],
  [0.4, 0.5, 0.1, -0.2],
  [0.1, 0.3, -0.3, 0.4],
  [0.3, 0.2, -0.1, 0.1],
  [0, 0.3, 0.2, 0.2],
  [-0.5, -0.3, 0.1, 0.2],
]

export const transpose = (x) => x[0].map((_, i) => x.map((row) => row[i]))
export const dot = (x, y) => x.reduce((s, value, i) => s + value * y[i], 0)
export function mm(x, w) {
  const columns = transpose(w)
  return x.map((row) => columns.map((col) => dot(row, col)))
}

const add = (x, y) => x.map((row, i) => row.map((v, j) => v + y[i][j]))
const relu = (row) => row.map((v) => Math.max(0, v))
export function softmax(row) {
  const max = Math.max(...row)
  const exp = row.map((v) => Math.exp(v - max))
  const sum = exp.reduce((a, b) => a + b, 0)
  return exp.map((v) => v / sum)
}
// Gain is fixed at one and epsilon is inside the square root.
export function rms(row) {
  return Math.sqrt(dot(row, row) / row.length + 1e-5)
}
export function rmsNorm(row) {
  const scale = rms(row)
  return row.map((v) => v / scale)
}

export function rotate([x, y], angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return [x * c - y * s, x * s + y * c]
}
export const frequency = (pair, d = 4, base = 10000) => base ** ((-2 * pair) / d)

export function rope(row, pos) {
  return Array.from({ length: row.length / 2 }, (_, i) =>
    rotate(row.slice(2 * i, 2 * i + 2), pos * frequency(i, row.length)),
  ).flat()
}

export function decode(ids, { residual = true, rotary = true, norm = true } = {}) {
  const normalize = (x) => (norm ? x.map(rmsNorm) : x)
  const x = ids.map((id) => E[id])
  const n1 = normalize(x)
  const q = mm(n1, Wq),
    k = mm(n1, Wk),
    v = mm(n1, Wv)
  const qr = rotary ? q.map(rope) : q
  const kr = rotary ? k.map(rope) : k
  const scores = mm(qr, transpose(kr)).map((row, i) =>
    row.map((v, j) => (j > i ? -Infinity : v / Math.sqrt(qr[0].length))),
  )
  const a = scores.map(softmax)
  const z = mm(a, v)
  const o = mm(z, Wo)
  const h = residual ? add(x, o) : o
  const n2 = normalize(h)
  const up = mm(n2, Wup)
  const activation = up.map(relu)
  const f = mm(activation, Wdown)
  const y = residual ? add(h, f) : f
  const n3 = normalize(y)
  const logits = mm(n3, transpose(E))
  const p = logits.map(softmax)
  return { x, n1, q, k, v, qr, kr, scores, a, z, o, h, n2, up, activation, f, y, n3, logits, p }
}

// Three independent two-layer experts share a 2D input and output space.
export const router = [
  [1.2, -0.9, -0.3],
  [0.3, 0.9, -1.2],
]
export const experts = [
  {
    u: [
      [1, -0.8, 0.2],
      [0.4, 0.2, 0.6],
    ],
    d: [
      [0.8, 0.2],
      [-0.4, 0.6],
      [0.5, -0.6],
    ],
  },
  {
    u: [
      [-0.6, 0.8, 0.3],
      [0.7, -0.4, 0.6],
    ],
    d: [
      [0.1, 0.9],
      [0.4, 0.5],
      [-0.8, 0.3],
    ],
  },
  {
    u: [
      [0.2, 0.7, -0.6],
      [-0.8, 0.3, 0.2],
    ],
    d: [
      [-0.5, 0.3],
      [0.4, -0.6],
      [0.8, -0.9],
    ],
  },
]
export function route(input, topK) {
  const logits = mm([input], router)[0]
  const probs = softmax(logits)
  // Stable sort breaks ties in expert index order.
  const picks = logits
    .map((_, i) => i)
    .sort((i, j) => logits[j] - logits[i])
    .slice(0, topK)
  const weights = softmax(logits.map((v, i) => (picks.includes(i) ? v : -Infinity)))
  const hidden = experts.map(({ u }, i) => (picks.includes(i) ? relu(mm([input], u)[0]) : null))
  const outputs = experts.map(({ d }, i) => (hidden[i] ? mm([hidden[i]], d)[0] : null))
  const output = input.map((_, i) => picks.reduce((s, j) => s + weights[j] * outputs[j][i], 0))
  return { logits, probs, picks, weights, hidden, outputs, output }
}
