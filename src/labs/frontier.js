// Fitted, not observed, losses. Coefficients in Besiroglu et al. (2024), Eqs. 3–4.
// N and D count individual parameters and tokens, not billions.
export const fits = [
  { label: '原始拟合', E: 1.6934, A: 406.4, B: 410.7, alpha: 0.3392, beta: 0.2849 },
  { label: '复现拟合', E: 1.8172, A: 482.01, B: 2085.43, alpha: 0.3478, beta: 0.3658 },
]

export function estimate({ E, A, B, alpha, beta }, compute, ratio) {
  const n = Math.sqrt(compute / (6 * ratio))
  const d = compute / (6 * n)
  const parameterTerm = A / n ** alpha
  const dataTerm = B / d ** beta
  return { n, d, ratio, parameterTerm, dataTerm, loss: E + parameterTerm + dataTerm }
}

export function optimum(fit, compute) {
  const { A, B, alpha, beta } = fit
  const n = ((alpha * A * (compute / 6) ** beta) / (beta * B)) ** (1 / (alpha + beta))
  return estimate(fit, compute, compute / (6 * n ** 2))
}

// Toy grammar for "2 + 3 × 4". Each displayed symbol is one token.
// Short answers contain [result, EOS]; long answers insert two written equations.
export const samples = [
  { long: false, middle: 12, final: 14 },
  { long: true, middle: 12, final: 14 },
  { long: false, middle: 10, final: 20 },
  { long: true, middle: 10, final: 20 },
]
export const maxLength = 12
export const reductions = ['GRPO', 'DAPO', 'Dr. GRPO']

export function verifyResponse({ long, middle, final }, inspect) {
  const tokens = long ? [3, '×', 4, '=', middle, '；', 2, '+', middle, '='] : []
  tokens.push(final, 'EOS')
  const consistent = !long || (middle === 3 * 4 && 2 + middle === final)
  const reward = Number(final === 2 + 3 * 4 && (!inspect || consistent))
  return { tokens, length: tokens.length, reward, consistent }
}

// Per-token coefficients of ∇log π in the gradient of the maximization surrogate.
// Policy ratio=1, no clipping active, KL omitted. Population standard deviation.
export function signal(group, inspect = false) {
  const records = group.map((s) => verifyResponse(s, inspect))
  const g = records.length
  const wins = records.reduce((s, r) => s + r.reward, 0)
  const mean = wins / g
  const sigma = Math.sqrt(mean * (1 - mean))
  const count = records.reduce((s, r) => s + r.length, 0)
  const rows = records.map((r) => {
    const delta = r.reward - mean
    const advantage = sigma ? delta / sigma : 0
    // An all-equal group would be filtered by DAPO; show zero contribution.
    const coeff = [advantage / (g * r.length), advantage / count, delta / (g * maxLength)]
    return { ...r, delta, advantage, coeff }
  })
  return { rows, count, sigma, wins, mean }
}
