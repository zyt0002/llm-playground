import test from 'node:test'
import assert from 'node:assert/strict'
import { landscape } from '../src/landscape.js'
test('Homepage renders 61 normalized slices of 181 positions each', () => {
  for (const t of [0.8, 1, 2]) {
    const curves = landscape(t)
    assert.equal(curves.length, 61)
    for (const row of curves) {
      assert.equal(row.length, 181)
      assert.ok(Math.abs(row.reduce((s, x) => s + x, 0) - 1) < 1e-12)
    }
  }
})
test('A higher temperature flattens every row of the landscape', () => {
  const low = landscape(0.8),
    high = landscape(2)
  high.forEach((row, i) => assert.ok(Math.max(...row) < Math.max(...low[i])))
})
