// Tiny row vectors. Keep intermediate results unrounded for the two equivalence checks.
const dot = (x, y) => x.reduce((s, u, i) => s + u * y[i], 0)
const mm = (x, w) =>
  x.map((row) =>
    w[0].map((_, j) =>
      dot(
        row,
        w.map((r) => r[j]),
      ),
    ),
  )
const mv = (row, w) => mm([row], w)[0]
const add = (a, b) => a.map((x, i) => x + b[i])
const scale = (x, a) => x.map((y) => y * a)
const sum = (row) => row.reduce((a, b) => a + b, 0)
const norm = (row) => {
  const max = Math.max(...row)
  const w = row.map((x) => Math.exp(x - max))
  return scale(w, 1 / sum(w))
}

export const scores = [0.8, -0.6, 1.7, -0.3, -0.9, 3, 0.5, 0.2]
export const values = [
  [1, -0.4],
  [0.3, 1.2],
  [0.7, -0.8],
  [-0.8, 0.4],
  [0.4, 1],
  [-1, 1.5],
  [1.2, 0.3],
  [0.7, -0.4],
]

// Single row online softmax, FlashAttention-2 sec. 3.1.1. The trace is for inspection.
// In an actual kernel only m, l, u must survive from one iteration to the next.
export function flashRow(z, v, width) {
  if (!Number.isInteger(width) || width < 1 || z.length !== v.length || !z.length)
    throw new RangeError('请检查块宽与输入长度')
  const trace = []
  let state = { m: -Infinity, l: 0, u: v[0].map(() => 0) }
  let naive = v[0].map(() => 0)
  for (let start = 0; start < z.length; start += width) {
    const tile = z.slice(start, start + width),
      vals = v.slice(start, start + width)
    const before = state
    const peak = Math.max(...tile)
    const m = Math.max(peak, before.m)
    const factor = Math.exp(before.m - m)
    const p = tile.map((x) => Math.exp(x - m))
    const partial = mv(p, vals)
    const l = factor * before.l + sum(p)
    const u = add(scale(before.u, factor), partial)
    state = { m, l, u }
    const end = start + tile.length
    trace.push({ start, end, before, peak, factor, p, partial, m, l, u, output: scale(u, 1 / l) })
    // Deliberately incorrect baseline. Each block is normalized independently.
    naive = add(naive, mv(norm(tile), vals))
  }
  const dense = mv(norm(z), v)
  return { trace, naive: scale(naive, 1 / trace.length), dense, output: trace.at(-1).output }
}

export const words = ['我', '爱', '读', '书']
const X = [
  [1, 0.5, -0.5, 0.2],
  [0.5, -0.5, 1, 0.4],
  [-0.8, 0.3, 0.2, 0.6],
  [0.6, 1, 0.2, -0.2],
]
const D = [
  [0.8, 0.1, -0.3],
  [0.1, 0.5, 0.7],
  [-0.2, 0.8, 0.2],
  [0.4, 0.3, -0.2],
]
const Q = [
  [
    [0.8, -0.3],
    [0.7, 0.5],
    [0.4, -0.8],
    [0.6, 0.8],
  ],
  [
    [0.3, 0.8],
    [0.4, 0.9],
    [0.9, -0.3],
    [0.8, -0.5],
  ],
]
const K = [
  [
    [1, 0.4],
    [-0.4, 0.6],
    [0.2, 0.9],
  ],
  [
    [0.6, -0.4],
    [0.3, 0.9],
    [0.5, -0.2],
  ],
]
const V = [
  [
    [0.9, -0.7],
    [0.4, 0.8],
    [-0.3, 0.5],
  ],
  [
    [0.5, 0.3],
    [-0.9, 0.4],
    [0.3, 0.7],
  ],
]
// Row slices of the shared output projection, mapping each head into the residual stream.
const O = [
  [
    [0.9, 0.2, -0.5, 0.4],
    [-0.3, 0.8, 0.2, 0.4],
  ],
  [
    [0.3, 0.4, 0.7, -0.1],
    [0.5, -0.4, 0.3, 0.8],
  ],
]
const KR = [
  [0.1, 0.7],
  [0.8, -0.4],
  [0.5, 0.4],
  [-0.3, 0.6],
]
const QR = [
  [
    [0.2, 0.8],
    [0.6, -0.4],
    [0.1, 0.9],
    [0.3, 0.7],
  ],
  [
    [0.2, -0.3],
    [-0.4, 0.9],
    [0.5, 0.8],
    [0.1, 0.9],
  ],
]
function rotate([x, y], pos) {
  const a = Math.cos(pos),
    b = Math.sin(pos)
  return [a * x - b * y, b * x + a * y]
}
const transpose = (w) => w[0].map((_, j) => w.map((r) => r[j]))
// DeepSeek-V2, eqs. 9–19. Last query only. Q compression folded into one projection.
export function latent(rank, rope, shift = 0) {
  if (![1, 2, 3].includes(rank)) throw new RangeError('请选择 1 至 3 维潜变量')
  const down = D.map((row) => row.slice(0, rank))
  const h = X.at(-1)
  const C = mm(X, down)
  const position = X.map((x, i) => (rope ? rotate(mv(x, KR), i + shift) : []))
  const scaleDim = Math.sqrt(2 + (rope ? 2 : 0))
  const heads = Q.map((Wq, i) => {
    const q = mv(h, Wq)
    const qr = rope ? rotate(mv(h, QR[i]), X.length - 1 + shift) : []
    const uk = K[i].slice(0, rank),
      uv = V[i].slice(0, rank)
    const pos = position.map((r) => dot(qr, r))
    const expandK = mm(C, uk)
    const expandV = mm(C, uv)
    const logits = expandK.map((k, j) => (dot(q, k) + pos[j]) / scaleDim)
    const weights = norm(logits)
    const direct = mv(mv(weights, expandV), O[i])
    // Associate the K up-projection with Q and the V up-projection with O.
    const qMerged = mm(Wq, transpose(uk))
    const oMerged = mm(uv, O[i])
    const query = mv(h, qMerged)
    const fusedScores = C.map((c, j) => (dot(query, c) + pos[j]) / scaleDim)
    const fusedWeights = norm(fusedScores)
    const pooled = mv(fusedWeights, C)
    const absorbed = mv(pooled, oMerged)
    return {
      q,
      qr,
      uk,
      uv,
      Wq,
      Wo: O[i],
      pos,
      expandK,
      expandV,
      logits,
      weights,
      direct,
      qMerged,
      oMerged,
      query,
      fusedScores,
      fusedWeights,
      pooled,
      absorbed,
    }
  })
  return {
    X,
    down,
    C,
    position,
    heads,
    scaleDim,
    direct: add(heads[0].direct, heads[1].direct),
    absorbed: add(heads[0].absorbed, heads[1].absorbed),
    // Explicit baseline already shares the decoupled positional key.
    full: 8 + (rope ? 2 : 0),
    cache: rank + (rope ? 2 : 0),
  }
}
