// Natural logarithms throughout. All examples use tiny, deterministic datasets.
export const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
export const sigmoid = (x) => 1 / (1 + Math.exp(-x))
export const softplus = (x) => Math.max(0, x) + Math.log1p(Math.exp(-Math.abs(x)))
export const oddsLog = (p) => Math.log(p) - Math.log1p(-p)
export const softmax = (logits) => {
  const exps = logits.map((x) => Math.exp(x - Math.max(...logits)))
  const z = exps.reduce((a, b) => a + b, 0)
  return exps.map((x) => x / z)
}

// Set the target's probability and preserve relative probabilities of alternatives.
export function classification(target, p, weights) {
  const rest = weights.reduce((s, v, i) => s + (i === target ? 0 : v), 0)
  const probs = weights.map((v, i) => (i === target ? p : (v * (1 - p)) / rest))
  return {
    probs,
    loss: -Math.log(p),
    logits: probs.map((x) => Math.log(x)),
    grads: probs.map((v, i) => v - Number(i === target)),
  }
}

export function backprop(x, w, b, y) {
  const m = w * x,
    z = m + b,
    p = sigmoid(z)
  const loss = softplus(y ? -z : z)
  const dp = y ? -1 / p : 1 / (1 - p)
  const dz = p - y
  return { m, z, p, loss, dp, dz, dm: dz, dw: x * dz, dx: w * dz, db: dz }
}

export const batches = [1, 1, 1, 0.5]
export const trainRate = mean(batches),
  valRate = 5 / 8
export function fit({ lr, accumulation, decay, adam, steps = 64 }) {
  let w = 0,
    m = 0,
    v = 0,
    g = 0,
    t = 0
  const state = () => ({
    w,
    m,
    v,
    g,
    t,
    p: sigmoid(w),
    train: softplus(w) - trainRate * w,
    val: softplus(w) - valRate * w,
  })
  const history = [state()]
  for (let i = 0; i < steps; i++) {
    const target = batches[i % batches.length]
    const grad = sigmoid(w) - target
    g += grad / accumulation
    const update = (i + 1) % accumulation === 0
    let delta = 0
    if (update) {
      t++
      let direction = g
      if (adam) {
        m = 0.9 * m + 0.1 * g
        v = 0.999 * v + 0.001 * g * g
        direction = m / (1 - 0.9 ** t) / (Math.sqrt(v / (1 - 0.999 ** t)) + 1e-8)
      }
      delta = -lr * (direction + decay * w)
      w += delta
    }
    history.push({ ...state(), update, target, grad, delta })
    if (update) g = 0
  }
  return history
}

export function dpo(chosen, reference, beta) {
  const gap = oddsLog(chosen) - oddsLog(reference)
  const margin = beta * gap
  return { gap, margin, loss: softplus(-margin), pref: sigmoid(margin), grad: -beta * sigmoid(-margin) }
}

export function clipped(ratio, advantage, epsilon) {
  const raw = ratio * advantage
  const bounded = Math.min(1 + epsilon, Math.max(1 - epsilon, ratio)) * advantage
  return { raw, bounded, gain: Math.min(raw, bounded), active: bounded < raw }
}

// Four distinct, single-action completions observed once each under a uniform old policy.
// The reference is uniform too. The k3 term is sampled, not an exact KL sum.
export function grpo(rewards, logits, epsilon, beta, custom = null) {
  const avg = mean(rewards)
  const std = Math.sqrt(mean(rewards.map((r) => (r - avg) ** 2)))
  const advantages = custom ?? rewards.map((r) => (std > 1e-9 ? (r - avg) / std : 0))
  const probs = softmax(logits)
  const rows = probs.map((p, i) => {
    const ratio = p * probs.length
    const clip = clipped(ratio, advantages[i], epsilon)
    const k3 = 1 / ratio + Math.log(ratio) - 1
    return { p, ratio, k3, ...clip, loss: beta * k3 - clip.gain }
  })
  return {
    avg,
    std,
    advantages,
    rows,
    loss: mean(rows.map((r) => r.loss)),
    kl: mean(rows.map((r) => r.ratio * Math.log(r.ratio))),
  }
}
