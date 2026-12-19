// Character-initialized BPE. Whitespace separates independent words.
export function traceBPE(text) {
  let words = text
    .trim()
    .split(/\s+/u)
    .filter(Boolean)
    .map((w) => Array.from(w))
  const vocab = [...new Set(words.flat())]
  const frames = [],
    rules = []
  while (true) {
    const counts = new Map()
    for (const word of words) {
      for (let j = 1; j < word.length; j++) {
        const a = word[j - 1],
          b = word[j]
        const key = JSON.stringify([a, b])
        if (!counts.has(key)) counts.set(key, { a, b, count: 0 })
        counts.get(key).count++
      }
    }
    const pairs = [...counts.values()].sort((l, r) => r.count - l.count)
    const best = pairs[0]
    const marks = words.map((word) => {
      const starts = []
      for (let i = 0; i < word.length - 1; i++) {
        if (best && word[i] === best.a && word[i + 1] === best.b) starts.push(i++)
      }
      return starts
    })
    frames.push({ words, pairs, marks, vocab: [...vocab], rules: [...rules] })
    if (!best) return frames
    const joined = best.a + best.b
    if (!vocab.includes(joined)) vocab.push(joined)
    rules.push(best)
    words = words.map((word, k) =>
      word.flatMap((w, j) => (marks[k].includes(j) ? [joined] : marks[k].includes(j - 1) ? [] : [w])),
    )
  }
}

export const rawSamples = ['蓝天白云', '  蓝天白云 ', '晴', '下雨了', '  ', '起风']
export function buildBatch(clean, pack, width = 8) {
  const seen = new Set()
  const docs = rawSamples.map((raw, i) => {
    const text = raw.trim()
    const skip = !text ? '空行' : clean && seen.has(text) ? '重复' : ''
    seen.add(text)
    return { raw, i, skip, tokens: [...text, 'EOS'] }
  })
  const rows = []
  for (const doc of docs.filter((d) => !d.skip)) {
    if (doc.tokens.length > width) throw new Error('每个样本必须能装入一个序列')
    // First fit in input order, preserving document boundaries.
    let row = pack && rows.find((r) => r.length + doc.tokens.length <= width)
    if (!row) {
      row = []
      rows.push(row)
    }
    doc.tokens.forEach((token, pos) => row.push({ token, pos, i: doc.i }))
  }
  const count = rows.flat().length
  for (const row of rows) while (row.length < width) row.push(null)
  return { docs, rows, count, slots: rows.length * width }
}

export function conversation(answerOnly = true, alternate = false) {
  const tokens = alternate
    ? ['用户', '你', '好', '助手', '你', '好', 'EOS', 'PAD']
    : ['用户', '2', '+', '3', '助手', '5', 'EOS', 'PAD']
  const lookup = { 用户: 1, 助手: 2, EOS: 3, PAD: 0, 2: 14, '+': 15, 3: 16, 5: 18, 你: 24, 好: 25 }
  const ids = tokens.map((t) => lookup[t])
  const mask = tokens.map((t) => Number(t !== 'PAD'))
  const start = tokens.indexOf('助手') + 1
  const labels = ids.map((id, i) => (!mask[i] || (answerOnly && i < start) ? -100 : id))
  const targets = labels.slice(1).concat(-100)
  // Fixed probabilities on the observed next token for each valid position.
  const probs = alternate ? [0.2, 0.9, 0.5, 0.7, 0.8, 0.6] : [0.1, 0.6, 0.25, 0.9, 0.8, 0.7]
  const losses = targets.map((t, i) => (t === -100 ? null : -Math.log(probs[i])))
  const valid = losses.filter((v) => v !== null)
  return {
    tokens,
    ids,
    mask,
    labels,
    targets,
    probs,
    start,
    losses,
    mean: valid.reduce((a, b) => a + b, 0) / valid.length,
  }
}

// NF4 code points as listed in bitsandbytes/functional.py (get_4bit_type).
const NF4 = [
  -1, -0.6961928009986877, -0.5250730514526367, -0.39491748809814453, -0.28444138169288635,
  -0.18477343022823334, -0.09105003625154495, 0, 0.07958029955625534, 0.16093020141124725,
  0.24611230194568634, 0.33791524171829224, 0.44070982933044434, 0.5626170039176941, 0.7229568362236023, 1,
]

export function quantizeNF4(matrix) {
  const scale = Math.max(...matrix.flat().map(Math.abs))
  const codes = matrix.map((row) =>
    row.map((v) =>
      NF4.reduce((k, p, i) => (Math.abs(p * scale - v) < Math.abs(NF4[k] * scale - v) ? i : k), 7),
    ),
  )
  return { scale, codes, values: codes.map((row) => row.map((k) => NF4[k] * scale)) }
}

export const W = [
  [0.9, 0.2, -0.6, -0.4],
  [-0.1, 0.6, 0.2, 0.3],
  [0.3, -0.4, 1, 0.6],
  [-0.5, 0.3, -0.8, 0.7],
]
export const initA = [
  [0.5, -0.3, 0.2, 0.4],
  [0.1, 0.5, -0.1, 0.2],
  [-0.1, 0.6, 0.2, -0.3],
  [0.1, 0.2, 0.2, -0.5],
]
export const initB = [
  [0.3, 0.2, -0.1, 0.4],
  [-0.4, 0.1, 0.3, -0.1],
  [0.6, -0.1, 0.4, 0.2],
  [0.1, 0.2, -0.4, 0.2],
]
export function adapt(rank, alpha, a, b, qlora = false) {
  const quant = quantizeNF4(W)
  const base = qlora ? quant.values : W
  const A = a.slice(0, rank)
  const B = b.map((row) => row.slice(0, rank))
  const delta = B.map((row) =>
    W[0].map((_, j) => (alpha / rank) * row.reduce((s, x, k) => s + x * A[k][j], 0)),
  )
  const out = base.map((row, i) => row.map((v, j) => v + delta[i][j]))
  return { base, quant, A, B, delta, out }
}
