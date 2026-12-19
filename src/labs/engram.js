// Engram (Cheng et al., 2026), equations 1–4. This teaching instance
// uses tiny polynomial indices instead of the paper's multiplicative XOR.
export const phrases = [
  { text: '看苹果', ids: [1, 2, 3] },
  { text: '买苹果', ids: [4, 2, 3] },
  { text: '看结果', ids: [1, 7, 3] },
]
export const tables = [
  { order: 2, base: 3, values: [-0.2, 0.1, -0.4, 0.3, 0.8] },
  { order: 2, base: 2, values: [0.4, 0.3, 0.1, -0.9, 0.8, -0.2, 0.6] },
  { order: 3, base: 3, values: [-0.3, 0.8, 0.2, 0.6, -0.4] },
  { order: 3, base: 2, values: [-0.7, 0.3, 0.5, 0.6, -0.2, 0.1, -0.4] },
]

export function retrieve(index, dual = true) {
  const { text, ids } = phrases[index]
  return tables.map(({ order, base, values }, i) => {
    const suffix = ids.slice(-order)
    const polynomial = suffix.reduce((h, x) => h * base + x, 0)
    const address = polynomial % values.length
    const active = dual || i % 2 === 0
    return {
      order,
      base,
      values,
      suffix,
      polynomial,
      address,
      active,
      word: text.slice(-order),
      entry: active ? values[address] : 0,
    }
  })
}

export function rmsNormalize(xs) {
  const rms = Math.sqrt(xs.reduce((s, x) => s + x * x, 0) / xs.length + 1e-5)
  return xs.map((x) => x / rms)
}

export function memory(index, angle, dual = true) {
  const heads = retrieve(index, dual)
  const e = heads.map((h) => h.entry)
  const k = [e[0] + e[1], e[2] + e[3]]
  const v = [e[0] - e[3], e[1] - e[2]]
  const rad = (angle * Math.PI) / 180
  const hidden = [Math.cos(rad), Math.sin(rad)]
  const [q1, q2] = rmsNormalize(hidden),
    [k1, k2] = rmsNormalize(k)
  const score = (q1 * k1 + q2 * k2) / Math.sqrt(2)
  const gate = 1 / (1 + Math.exp(-score))
  const output = v.map((x) => x * gate)
  return { heads, e, k, v, hidden, score, gate, output }
}
