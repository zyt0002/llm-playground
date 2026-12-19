import test from 'node:test'
import assert from 'node:assert/strict'
import { rmsNorm, mm, rope, rotate, softmax, dot, route, decode, E, Wq } from '../src/labs/architecture.js'

const close = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`)

test('Transformer 中行向量投影和均方根归一化', () => {
  assert.deepEqual(
    mm(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [1, 2, 3],
        [-1, 2, 1],
      ],
    ),
    [
      [-1, 6, 5],
      [-1, 14, 13],
    ],
  )
  assert.deepEqual(rmsNorm([0, 0]), [0, 0])
  const norm = rmsNorm([3, 4])
  close(norm[0], 3 / Math.sqrt(12.5 + 1e-5))
  close(norm[1], 4 / Math.sqrt(12.5 + 1e-5))
  const out = decode([2, 1, 0, 4])
  assert.deepEqual(out.x[0], E[2])
  assert.deepEqual(out.q, mm(out.x.map(rmsNorm), Wq))
  assert.equal(out.up[0].length, 6)
  assert.equal(out.f[0].length, 4)
  out.h.forEach((row, i) => row.forEach((v, j) => close(v, out.x[i][j] + out.o[i][j])))
  out.y.forEach((row, i) => row.forEach((v, j) => close(v, out.h[i][j] + out.f[i][j])))
})

test('因果掩码阻止未来词元影响已有前缀的预测', () => {
  const { a, p } = decode([0, 1, 3, 4])
  assert.deepEqual(p.slice(0, 3), decode([0, 1, 3, 2]).p.slice(0, 3))
  assert.deepEqual(p.slice(0, 3), decode([0, 1, 3]).p)
  assert.deepEqual(a[0], [1, 0, 0, 0])
  ;[...a, ...p].forEach((row) =>
    close(
      row.reduce((x, y) => x + y),
      1,
    ),
  )
  close(p[3][4], 0.3897139316498337)
  assert.deepEqual(softmax([1e4, 1e4, -Infinity]), [0.5, 0.5, 0])
})

test('关闭各条路径后，解码器相应节点直接传递输入', () => {
  const t = decode([3, 3, 3, 3], { norm: false, residual: false, rotary: false })
  assert.deepEqual(t.x, t.n1)
  assert.deepEqual(t.qr, t.q)
  assert.deepEqual(t.kr, t.k)
  assert.deepEqual(t.o, t.n2)
  assert.deepEqual(t.f, t.n3)
  t.a.forEach((row, i) => row.forEach((a, j) => close(a, j <= i ? 1 / (i + 1) : 0)))
})

test('RoPE 保持范数，点积仅依赖相对位置', () => {
  const x = [3, -4, 2, 5],
    y = [2, 0.3, -1, 0.9]
  const a = rope(x, 3),
    b = rope(y, 7)
  close(dot(a, a), dot(x, x))
  close(dot(a, b), dot(x, rope(y, 4)))
  close(dot(a, b), dot(rope(x, 101), rope(y, 105)))
  assert.deepEqual(a.slice(2), rotate([2, 5], 0.03))
  close(rotate([1, 0], Math.PI / 2)[1], 1)
})

test('混合专家只运行选中分支，重新归一化并合并输出', () => {
  const { picks, weights, outputs, output } = route([0.6, 0.8], 2)
  assert.deepEqual(picks, [0, 1])
  close(weights[0], 1 / (1 + Math.exp(-0.78)))
  close(weights[0] + weights[1], 1)
  assert.equal(weights[2], 0)
  assert.equal(outputs[2], null)
  close(output[0], 1.036 * weights[0] - 0.444 * weights[1])
  close(output[1], -0.176 * weights[0] + 0.458 * weights[1])
  const dense = route([-0.7, 0.8], 3)
  assert.deepEqual(dense.weights, dense.probs)
  assert.deepEqual(route([0, 0], 1).weights, [1, 0, 0])
})
