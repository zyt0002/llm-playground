import assert from 'node:assert/strict'
import test from 'node:test'
import { cosine, retrieve, choosePaths, paths, correct } from '../src/labs/reason.js'

test('RAG · cosine is normalized and retrieval separates source ranking from budget', () => {
  assert.equal(cosine([1, 0], [7, 0]), 1)
  assert.equal(cosine([1, 0], [0, 7]), 0)
  const raw = retrieve(0.75, 3, false, 28),
    ordered = retrieve(0.75, 3, true, 28)
  assert.deepEqual(
    raw.top.map((x) => x.id),
    ['A', 'C', 'B'],
  )
  assert.deepEqual(
    ordered.top,
    raw.top.map((x) => ({ ...x, score: x.sim - x.penalty })),
  )
  assert.equal(raw.recall, 1)
  assert.equal(raw.coverage, 0.5)
  assert.equal(raw.grounded, null)
  assert.equal(raw.naive, 64)
  assert.equal(ordered.grounded, 96)
  assert.equal(ordered.used, 26)
  assert.deepEqual(
    ordered.context.map((d) => d.id),
    ['C', 'B'],
  )
  assert.equal(retrieve(0.75, 3, true, 25).grounded, null)
  assert.equal(retrieve(0.75, 2, true, 68).grounded, null)
  // Full evidence can coexist with copying the stale price.
  const misleading = retrieve(0.75, 3, false, 41)
  assert.equal(misleading.naive, 64)
  assert.equal(misleading.grounded, 96)
})
test('RAG · all selectable queries obey top-k, rerank and context constraints', () => {
  for (let i = 0; i <= 40; i++)
    for (let k = 1; k <= 5; k++)
      for (const rerank of [true, false])
        for (const budget of [10, 12, 26, 36, 51, 68]) {
          const { top, ranked, context, used, recall, coverage, grounded } = retrieve(
            i * 0.05,
            k,
            rerank,
            budget,
          )
          assert.equal(top.length, k)
          assert.ok(top.every((r, j) => !j || r.sim <= top[j - 1].sim))
          assert.ok(ranked.every((r, j) => top.includes(r) && (!j || r.score <= ranked[j - 1].score)))
          assert.equal(
            used,
            context.reduce((s, d) => s + d.text.length, 0),
          )
          assert.ok(used <= budget && context.every((d) => ranked.includes(d)))
          assert.ok(coverage <= recall)
          assert.equal(grounded, coverage === 1 ? 96 : null)
        }
})
test('Process rewards · adding a confident wrong answer hurts max without reducing coverage', () => {
  const before = choosePaths(5, 'min'),
    after = choosePaths(6, 'min')
  assert.deepEqual(before.winners, { count: [32], max: [correct], sum: [correct] })
  assert.deepEqual(after.winners, { count: [32], max: [48], sum: [correct] })
  assert.equal(after.totals.find((t) => t.answer === 32).sum, 0.7)
  assert.equal(after.totals.find((t) => t.answer === 24).sum, 1.77)
  const marks = paths.map((p) => [...p.marks])
  marks[5][0] = 10
  assert.deepEqual(choosePaths(6, 'min', marks).winners.max, [correct])
  assert.deepEqual(choosePaths(6, 'last', marks).winners.max, [48])
})
test('Process rewards · means use equal step weights and ties are retained', () => {
  assert.deepEqual(choosePaths(2, 'avg').winners.count, [32, 24])
  assert.equal(choosePaths(1, 'avg').rows[0].score, (88 + 91 + 24) / 300)
  const tied = choosePaths(
    8,
    'avg',
    paths.map(() => [0, 0, 0]),
  )
  assert.deepEqual(tied.winners, { count: [24], max: [32, 24, 48], sum: [32, 24, 48] })
  assert.deepEqual(choosePaths(8, 'avg').winners.count, [24])
})
