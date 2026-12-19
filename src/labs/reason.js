// Small, fully exposed fixtures. No text encoding, generation or PRM inference is run.
export const documents = [
  {
    id: 'A',
    title: '过期票价',
    text: '星河馆旧规：成人票每张40元。',
    vector: [1, 0.73, 1],
    penalty: 0.35,
    price: 40,
  },
  {
    id: 'B',
    title: '现行票价',
    text: '星河馆现行成人票每张60元。',
    vector: [1, 0.2, 1],
    penalty: 0,
    price: 60,
  },
  {
    id: 'C',
    title: '周末优惠',
    text: '星河馆周六成人票打八折。',
    vector: [0.55, 1, 1],
    penalty: 0,
    discount: 0.8,
  },
  { id: 'D', title: '开馆时间', text: '星河馆周六上午九时开放。', vector: [0.1, 1, 0.8], penalty: 0 },
  {
    id: 'E',
    title: '其他场馆',
    text: '海洋馆周六成人票打五折。',
    vector: [1, 1, 0.3],
    penalty: 0.25,
    discount: 0.5,
  },
]
export function cosine(x, y) {
  return x.reduce((sum, n, i) => sum + n * y[i], 0) / (Math.hypot(...x) * Math.hypot(...y))
}
export function retrieve(time, k, rerank, budget) {
  const query = [1, time, 1]
  const docs = documents.map((doc) => {
    const sim = cosine(query, doc.vector)
    return { ...doc, sim, score: sim - (rerank ? doc.penalty : 0), size: Array.from(doc.text).length }
  })
  const top = [...docs].sort((a, b) => b.sim - a.sim).slice(0, k)
  const ranked = [...top].sort((a, b) => b.score - a.score)
  let used = 0
  const context = ranked.filter((d) => {
    if (used + d.size > budget) return false
    used += d.size
    return true
  })
  const recall = (rows) => rows.filter((d) => d.id === 'B' || d.id === 'C').length / 2
  // First-match baseline intentionally ignores venue and publication date.
  const price = context.find((d) => d.price),
    discount = context.find((d) => d.discount)
  const naive = (price?.price ?? 60) * (discount?.discount ?? 1) * 2
  const valid = recall(context) === 1
  const grounded = valid
    ? 2 * context.find((d) => d.id === 'B').price * context.find((d) => d.id === 'C').discount
    : null
  return {
    query,
    docs,
    top,
    ranked,
    context,
    used,
    recall: recall(top),
    coverage: recall(context),
    naive,
    price,
    discount,
    grounded,
  }
}

// Three process rewards per trajectory. Values are integer hundredths so tied sums stay tied.
export const paths = [
  {
    answer: 32,
    parts: ['先按 12 人购票', '12 × 3 = 36', '退出 4 人，只减 4 张，剩 32 张'],
    marks: [88, 91, 24],
  },
  { answer: 24, parts: ['扣除 4 名退出者', '12 − 4 = 8 人', '8 × 3 = 24 张'], marks: [96, 86, 92] },
  { answer: 32, parts: ['原需 36 张', '误把退出人数当票数', '36 − 4 = 32 张'], marks: [90, 15, 94] },
  {
    answer: 32,
    parts: ['每人购买 3 张', '12 人购买 36 张', '误认为总共退 4 张，剩 32 张'],
    marks: [84, 86, 31],
  },
  { answer: 24, parts: ['原需 36 张', '退出者少买 4 × 3 = 12 张', '36 − 12 = 24 张'], marks: [91, 96, 93] },
  { answer: 48, parts: ['把退出看成新增', '12 + 4 = 16 人', '16 × 3 = 48 张'], marks: [97, 99, 96] },
  { answer: 24, parts: ['退出比例为 1/3', '剩余比例为 2/3', '36 × 2/3 = 24 张'], marks: [92, 93, 95] },
  {
    answer: 24,
    parts: ['分成三组，每组 4 人', '去掉一组，剩两组', '2 × 4 × 3 = 24 张'],
    marks: [89, 92, 94],
  },
]
export const correct = (12 - 4) * 3
export const methods = ['count', 'max', 'sum']
export function choosePaths(n, rule, marks = paths.map((p) => p.marks)) {
  const totals = []
  const rows = paths.slice(0, n).map((p, i) => {
    const xs = marks[i]
    // Mean scores share a denominator, so keep the numerator for comparing.
    const units =
      rule === 'last' ? xs.at(-1) : rule === 'avg' ? xs.reduce((s, x) => s + x, 0) : Math.min(...xs)
    const denom = rule === 'avg' ? 300 : 100
    const score = units / denom
    let entry = totals.find((t) => t.answer === p.answer)
    if (!entry) {
      entry = { answer: p.answer, count: 0, max: 0, sum: 0 }
      totals.push(entry)
    }
    entry.count++
    entry.sum += units
    entry.max = Math.max(entry.max, units)
    return { ...p, index: i, marks: xs, score }
  })
  const winners = Object.fromEntries(
    methods.map((m) => {
      const high = Math.max(...totals.map((t) => t[m]))
      return [m, totals.filter((t) => t[m] === high).map((t) => t.answer)]
    }),
  )
  const denom = rule === 'avg' ? 300 : 100
  return { rows, totals: totals.map((t) => ({ ...t, sum: t.sum / denom, max: t.max / denom })), winners }
}
