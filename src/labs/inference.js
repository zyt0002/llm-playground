// All vectors are small, dense, row-major arrays. Keep precision until rendering.
export const sum = (v) => v.reduce((a, b) => a + b, 0)
const norm = (v) => v.map((x) => x / sum(v))
export function softmax(z, t = 1) {
  const peak = Math.max(...z)
  return norm(z.map((x) => Math.exp((x - peak) / t)))
}
export function filter(z, t, k, p) {
  const raw = softmax(z, t)
  const order = z.map((_, i) => i).sort((a, b) => z[b] - z[a])
  const top = norm(raw.map((x, i) => (order.indexOf(i) < k ? x : 0)))
  let mass = 0
  const kept = Array(z.length).fill(0)
  for (const i of order.slice(0, k)) {
    mass += top[i]
    kept[i] = top[i]
    if (p < 1 && mass >= p) break
  }
  return { raw, top, probs: norm(kept), order }
}
export function draw(probs, u) {
  let cdf = 0,
    last = -1
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] > 0) last = i
    cdf += probs[i]
    if (u < cdf) return i
  }
  return last
}
const vocabulary = [
  ['远处的', '安静的', '雨后的', '温柔的', '夏日的', '梦中的'],
  ['星空', '山谷', '海面', '森林', '月光', '城市'],
  ['，也爱', '，也看见', '，也想起', '，也喜欢', '，也记得', '，也怀念'],
]
export const base = [2.4, 1.9, 1.5, 1.2, 0.8, -0.4]
export function generate(n, { bias = base, t = 1, k = 6, p = 1, seed = 42 } = {}) {
  const rows = []
  let x = seed,
    prev = 0
  for (let i = 0; i < n; i++) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    const u = x / 4294967296
    const preferred = (prev + 2) % 6
    const z = bias.map((b, j) => b + (preferred === j ? 1.2 : 0))
    const values = filter(z, t, k, p)
    const id = draw(values.probs, u)
    const words = vocabulary[i % 3]
    rows.push({ ...values, z, words, id, u, preferred, word: words[id] })
    prev = id
  }
  return rows
}
export const qHeads = [
  [1, 0],
  [1, 1],
  [-1, 1],
  [0, -1],
]
export const keys = [
  [
    [2, 1],
    [0, 2],
    [-1, 0],
  ],
  [
    [0, 2],
    [1, 0],
    [1, 1],
  ],
  [
    [1, 0],
    [2, -1],
    [0, 2],
  ],
  [
    [1, 2],
    [0, 1],
    [1, -2],
  ],
]
export const values = [
  [
    [2, 1],
    [0, 1],
    [1, -1],
  ],
  [
    [1, 0],
    [2, 1],
    [2, -1],
  ],
  [
    [2, 1],
    [-1, 1],
    [1, 0],
  ],
  [
    [0, 2],
    [1, 1],
    [-1, 0],
  ],
]
const dot = (a, b) => sum(a.map((x, i) => x * b[i]))
export function attend(q, K, V) {
  const scores = K.map((k) => dot(q, k) / Math.sqrt(q.length))
  const weights = softmax(scores)
  const out = V[0].map((_, j) => sum(V.map((v, i) => weights[i] * v[j])))
  return { scores, weights, out }
}
export function grouped(groups) {
  return qHeads.map((q, h) => {
    const g = Math.floor((h * groups) / 4)
    return { q, g, ...attend(q, keys[g], values[g]) }
  })
}
export const cacheWords = ['小', '猫', '在', '窗', '边', '晒', '太', '阳']
const cacheK = [...keys[0], ...keys[1], ...keys[2]],
  cacheV = [...values[0], ...values[1], ...values[2]]
export function cacheTrace(n, reuse) {
  let K = [],
    V = [],
    cost = 0
  const rounds = []
  for (let length = 3; length <= n; length++) {
    const from = reuse ? K.length : 0
    if (!reuse) {
      K = []
      V = []
    }
    K = K.concat(cacheK.slice(from, length))
    V = V.concat(cacheV.slice(from, length))
    cost += length - from
    const q = qHeads[(length - 1) % 4]
    rounds.push({ q, K, V, from, cost, ...attend(q, K, V) })
  }
  return rounds
}
// A single speculative decoding block. Conditionals are supplied along the draft path only.
export const draft = [
  { words: ['月光', '阳光', '星光'], q: [0.6, 0.3, 0.1], p: [0.72, 0.2, 0.08], proposal: 0.45, u: 0.6 },
  { words: ['落在', '穿过', '洒向'], q: [0.5, 0.3, 0.2], p: [0.3, 0.6, 0.1], proposal: 0.24, u: 0.35 },
  { words: ['窗台', '海面', '屋顶'], q: [0.6, 0.1, 0.3], p: [0.1, 0.35, 0.55], proposal: 0.45, u: 0.8 },
  { words: ['。', '，', '！'], p: [0.8, 0.1, 0.1], proposal: 0.65 },
]
export function verify(rows = draft, correction = 0.7) {
  let stop = false
  return rows.map((row) => {
    const { q, p, proposal, u, words } = row
    const id = draw(q ?? p, proposal)
    const a = q ? Math.min(1, p[id] / q[id]) : null
    const skip = stop
    const accepted = !skip && !!q && u < a
    const reject = !!q && !accepted && !skip
    if (reject) stop = true
    const residual = reject ? norm(p.map((x, i) => Math.max(0, x - q[i]))) : null
    const result = skip ? null : reject ? draw(residual, correction) : id
    return { ...row, id, a, skip, accepted, reject, residual, result, word: words[result] }
  })
}
// FIFO, requests available at t=0, one generated token per occupied slot per tick.
export function schedule(lengths, continuous, slots = 2) {
  if (
    !Number.isInteger(slots) ||
    slots < 1 ||
    lengths.some((n) => !Number.isInteger(n) || n < 1) ||
    !lengths.length
  )
    throw new RangeError('Expected positive integer capacities and workloads')
  const left = [...lengths],
    current = Array(slots).fill(null),
    end = [],
    frames = []
  let next = 0
  while (next < left.length || current.some((i) => i !== null)) {
    if (continuous || current.every((i) => i === null)) {
      for (let j = 0; j < slots && next < left.length; j++) if (current[j] === null) current[j] = next++
    }
    frames.push([...current])
    current.forEach((i, j) => {
      if (i !== null && --left[i] === 0) {
        end[i] = frames.length
        current[j] = null
      }
    })
  }
  return { frames, end, util: sum(lengths) / (frames.length * slots) }
}
