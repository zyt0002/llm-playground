import assert from 'node:assert/strict'
import test from 'node:test'
import { estimate, optimum, fits, signal, samples, verifyResponse, maxLength } from '../src/labs/frontier.js'

const close = (x, y, eps = 1e-10) =>
  assert.ok(Math.abs(x - y) <= eps * Math.max(1, Math.abs(y)), x + ' ≠ ' + y)

test('Compute-optimal allocation conserves FLOPs and minimizes the fitted loss across budgets', () => {
  for (const fit of fits)
    for (const budget of [1e19, 1e20, 1e21, 1e22, 1e23, 1e24]) {
      const opt = optimum(fit, budget)
      close(6 * opt.n * opt.d, budget)
      close(fit.alpha * opt.parameterTerm, fit.beta * opt.dataTerm)
      assert.ok(opt.ratio > 1.25 && opt.ratio < 320)
      for (let i = -30; i <= 30; i++)
        assert.ok(estimate(fit, budget, opt.ratio * 10 ** (i / 10)).loss >= opt.loss - 1e-12)
      close(optimum(fit, 2 * budget).n / opt.n, 2 ** (fit.beta / (fit.alpha + fit.beta)))
    }
})
test('Published coefficients use raw counts, not billions, and can disagree on optimal D/N', () => {
  const ref = estimate(fits[0], 6e20, 100)
  close(ref.n, 1e9)
  close(ref.d, 1e11)
  close(ref.loss, 1.6934 + 406.4 / 1e9 ** 0.3392 + 410.7 / 1e11 ** 0.2849)
  close(optimum(fits[0], 1e22).ratio, 41.5211, 1e-5)
  close(optimum(fits[1], 1e22).ratio, 20.3712, 1e-5)
})
test('Outcome-only verifier rewards inconsistent intermediate calculations; strict mode catches them', () => {
  const sample = { long: true, middle: 10, final: 14 }
  assert.equal(verifyResponse(sample, false).reward, 1)
  assert.equal(verifyResponse(sample, true).reward, 0)
  assert.equal(verifyResponse({ ...sample, long: false }, true).reward, 1)
  assert.equal(verifyResponse({ ...sample, middle: 12 }, true).tokens.length, maxLength)
})
test('GRPO redistributes per-response weight while DAPO and Dr. GRPO equalize same-reward token coefficients', () => {
  const { rows, wins, count } = signal(samples)
  assert.equal(wins, 2)
  assert.equal(count, 28)
  for (const [i, j] of [
    [0, 1],
    [2, 3],
  ]) {
    close(rows[i].coeff[0], 6 * rows[j].coeff[0])
    for (const k of [1, 2]) close(rows[i].coeff[k], rows[j].coeff[k])
  }
  close(rows[1].coeff[1], 1 / 28)
  close(rows[1].coeff[2], 0.5 / 48)
})
test('All equal rewards give zero signal, asymmetric groups use population sigma and exact denominators', () => {
  for (let n = 0; n <= 4; n++) {
    const { rows, sigma } = signal(samples.map((s, i) => ({ ...s, final: i < n ? 14 : 20 })))
    if (n === 0 || n === 4) assert.ok(rows.flatMap((r) => r.coeff).every((c) => c === 0))
    else {
      close(sigma, Math.sqrt(n * (4 - n)) / 4)
      close(rows[0].coeff[0], (1 - n / 4) / sigma / 8)
      close(rows[0].coeff[2], (1 - n / 4) / 48)
      close(
        rows.reduce((s, r) => s + r.coeff[0] * r.length, 0),
        0,
      )
    }
  }
})
