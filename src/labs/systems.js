/** Narrow-range symmetric quantization. One FP32 scale per group; ties away from zero. */
export function quantize(weights, bits, groupSize) {
  const limit = 2 ** (bits - 1) - 1
  const rows = []
  for (let i = 0; i < weights.length; i += groupSize) {
    const group = weights.slice(i, i + groupSize)
    const scale = Math.fround(Math.max(...group.map(Math.abs)) / limit || 1)
    for (const w of group) {
      const q = Math.sign(w) * Math.min(limit, Math.round(Math.abs(w / scale))) || 0
      const restored = q * scale
      rows.push({ w, scale, q, restored, error: restored - w })
    }
  }
  return {
    rows,
    mse: rows.reduce((s, r) => s + r.error ** 2, 0) / rows.length,
    metadata: Math.ceil(weights.length / groupSize) * 4,
    payload: Math.ceil((weights.length * bits) / 8),
    baseline: weights.length * 4,
    limit,
  }
}

function softmax(z, temperature) {
  const max = Math.max(...z)
  const p = z.map((x) => Math.exp((x - max) / temperature))
  const norm = p.reduce((a, b) => a + b)
  return p.map((x) => x / norm)
}

// One training example. Only the student logits are learned, with plain SGD.
export function distill(teacher, logits, temperature, alpha, target = 0) {
  const p = softmax(teacher, temperature)
  const q = softmax(logits, temperature)
  const regular = softmax(logits, 1)
  const kl = p.reduce((sum, x, i) => sum + x * Math.log(x / q[i]), 0)
  const ce = -Math.log(regular[target])
  const loss = alpha * temperature ** 2 * kl + (1 - alpha) * ce
  const grad = q.map(
    (x, i) => alpha * temperature * (x - p[i]) + (1 - alpha) * (regular[i] - Number(i === target)),
  )
  return { p, q, ce, kl, loss, grad, logits }
}

export function distillationTrace(temperature, alpha, steps) {
  let z = [0.1, 1.2, -0.4]
  return Array.from({ length: steps + 1 }, () => {
    const result = distill([3, 0.6, -1.4], z, temperature, alpha)
    z = z.map((x, i) => x - 0.6 * result.grad[i])
    return result
  })
}

// AdamW, two FP32 moments per parameter. Explicitly materialized model copy for mixed precision.
export function memoryBytes(params, elements, mixed) {
  const bytes = mixed ? 2 : 4
  return [params * bytes, params * bytes, mixed ? params * 4 : 0, params * 8, elements * bytes]
}

// GPipe-style drain and refill. Columns are equal-duration compute slots, communication at boundaries.
export function pipeline(m) {
  const n = m + 1
  return [0, 1].map((stage) =>
    Array.from({ length: 2 * n }, (_, t) => {
      const forward = t < n
      const batch = forward ? t - stage + 1 : m - (t - n - (1 - stage))
      return batch < 1 || batch > m ? null : { forward, batch }
    }),
  )
}

// HumanEval pass@k. Compute P(no success) as a product to avoid factorials.
export function passAtK(n, c, k) {
  if (![n, c, k].every(Number.isInteger) || n < 1 || c < 0 || c > n || k < 1 || k > n)
    throw new RangeError('需满足 0 ≤ c ≤ n 且 1 ≤ k ≤ n，所有值均为整数')
  if (n - c < k) return 1
  let fail = 1
  for (let i = 0; i < k; i++) fail *= (n - c - i) / (n - i)
  return 1 - fail
}

// One REINFORCE update for the first action of a fixed trajectory. No gradient through the baseline.
export function policyUpdate(tool, p, reward, baseline, lr = 1) {
  const advantage = reward - baseline
  const delta = lr * advantage * (Number(tool) - p)
  const next = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + delta)))
  return { advantage, delta, next }
}

// Parallel training. Each replica uses one example with squared loss ½(ŷ − 3x)².
export function replicaBatch(x) {
  const local = [1, x].map((v) => ({ x: v, target: 3 * v, pred: 2 * v, grad: -v * v }))
  const grad = local.reduce((s, a) => s + a.grad, 0) / local.length
  return { local, grad, updated: 2 - 0.1 * grad }
}

// h = [2x, 3x], ŷ = h₁ + 2h₂, loss = ½(ŷ − 9x)²
export function twoLayer(x) {
  const hidden = [2 * x, 3 * x]
  const contributions = [hidden[0], 2 * hidden[1]]
  const prediction = contributions[0] + contributions[1]
  const dY = prediction - 9 * x
  const dH = [dY, 2 * dY]
  return { hidden, contributions, prediction, dY, dH, dX: 2 * dH[0] + 3 * dH[1] }
}

// Deterministic environment. All prices in yuan. Only the first action is trained.
export function shopTrace(qty, useTools, failFirst) {
  const goal = '现在买 ' + qty + ' 本笔记本，优惠后共多少钱？'
  const price = 32
  const calculate = (unit) => qty * unit - (qty * unit >= 100 ? 15 : 0)
  const expected = calculate(price)
  const answer = useTools ? expected : calculate(28)
  const steps = [['user', '接收任务', goal]]
  if (useTools) {
    steps.push(['agent', '发起查询', 'lookup("笔记本")'])
    if (failFirst)
      steps.push(['catalog', '查询失败', '超时，允许重试'], ['agent', '重试查询', 'lookup("笔记本")'])
    steps.push(
      ['catalog', '读取环境', '单价 32 元，满 100 元减 15 元'],
      ['agent', '调用计算器', 'checkout(price=32, qty=' + qty + ', min=100, off=15)'],
      ['calc', '得到结果', '原价 ' + qty * 32 + ' 元，减免 ' + (qty * 32 - expected) + ' 元'],
    )
  }
  steps.push([
    'agent',
    '提交答案',
    '优惠后共 ' + answer + ' 元。' + (useTools ? '' : '（沿用旧单价 28 元和同一优惠规则）'),
  ])
  const calls = useTools ? 2 + Number(failFirst) : 0
  const reward = Number(answer === expected) - 0.05 * calls
  steps.push([
    'env',
    '环境评分',
    '核对金额 ' + expected + ' 元，调用 ' + calls + ' 次，奖励 ' + reward.toFixed(2),
  ])
  return { steps, calls, reward, answer, expected }
}
