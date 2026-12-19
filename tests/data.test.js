import { test } from 'node:test'
import assert from 'node:assert/strict'
import { traceBPE, buildBatch, conversation, quantizeNF4, initA, initB, W, adapt } from '../src/labs/data.js'

test('BPE learns weighted within-word rules, preserving all text', () => {
  const frames = traceBPE('low lower lowest low')
  assert.deepEqual(frames[0].pairs[0], { a: 'l', b: 'o', count: 4 })
  assert.deepEqual(frames[1].pairs[0], { a: 'lo', b: 'w', count: 4 })
  assert.deepEqual(frames.at(-1).words, [['low'], ['lower'], ['lowest'], ['low']])
  frames.forEach((f, i) => {
    assert.equal(f.words.map((w) => w.join('')).join(' '), 'low lower lowest low')
    assert.ok(f.words.flat().every((t) => f.vocab.includes(t)))
    assert.equal(f.vocab.length, 7 + i)
  })
})

test('BPE counts overlaps and merges disjoint pairs only', () => {
  const [initial, next] = traceBPE('aaaaa')
  assert.equal(initial.pairs[0].count, 4)
  assert.deepEqual(initial.marks, [[0, 2]])
  assert.deepEqual(next.words, [['aa', 'aa', 'a']])
  assert.deepEqual(traceBPE('  ')[0].words, [])
  assert.equal(traceBPE('🫐🫐')[0].words[0].length, 2)
})

test('Cleaning excludes normalized duplicates. Packing never splits a sample', () => {
  assert.equal(buildBatch(false, false).count, 19)
  assert.equal(buildBatch(true, false).count, 14)
  assert.equal(buildBatch(true, false).slots, 32)
  assert.equal(buildBatch(true, true).slots, 16)
  for (const w of [5, 6, 8, 10]) {
    const { rows, docs } = buildBatch(true, true, w)
    assert.ok(rows.every((row) => row.length === w))
    for (const d of docs.filter((d) => !d.skip)) {
      const inRow = rows.filter((row) => row.some((t) => t?.i === d.i))
      assert.equal(inRow.length, 1)
      const tokens = inRow[0].filter((t) => t?.i === d.i)
      assert.deepEqual(
        tokens.map((t) => t.token),
        d.tokens,
      )
      assert.deepEqual(
        tokens.map((t) => t.pos),
        tokens.map((_, i) => i),
      )
    }
  }
})

test('SFT shifts labels exactly once, counts EOS and excludes padding', () => {
  const { labels, targets, mean, mask } = conversation(true)
  assert.deepEqual(mask, [1, 1, 1, 1, 1, 1, 1, 0])
  assert.deepEqual(labels, [-100, -100, -100, -100, -100, 18, 3, -100])
  assert.deepEqual(targets, [-100, -100, -100, -100, 18, 3, -100, -100])
  assert.ok(Math.abs(mean + Math.log(0.8 * 0.7) / 2) < 1e-12)
  assert.equal(conversation(false).losses.filter((v) => v !== null).length, 6)
  assert.equal(conversation(true, true).targets[3], 24)
})

test('NF4 endpoints, zero and nearest-neighbor index', () => {
  const { codes, values } = quantizeNF4([[0, 2, -2, 0.33]])
  assert.deepEqual(codes, [[7, 15, 0, 9]])
  assert.ok(Math.abs(values[0][3] - 0.3218604) < 1e-6)
  assert.equal(quantizeNF4([[0]]).values[0][0], 0)
})

test('LoRA scales BA, respects rank, and quantizes only frozen base', () => {
  assert.equal(adapt(1, 2, initA, initB).delta[0][0], 0.3)
  const full = adapt(2, 4, initA, initB)
  assert.ok(Math.abs(full.delta[0][0] - 0.34) < 1e-12)
  const quantized = adapt(2, 4, initA, initB, true)
  assert.deepEqual(full.delta, quantized.delta)
  assert.equal(full.out[0][0], W[0][0] + full.delta[0][0])
  assert.notEqual(full.out[0][0], quantized.out[0][0])
})
