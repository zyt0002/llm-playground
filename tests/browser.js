import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const url = process.env.TEST_URL || 'http://offline.test/'
const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, offline: !process.env.TEST_URL })
page.setDefaultTimeout(15000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text())
})
const bySel = (s) => page.locator(s)
const click = async (label) => page.getByRole('button', { name: label, exact: true }).first().click()
const text = async (s) => bySel(s).first().innerText()
const titleClick = async (t) =>
  bySel('[title="' + t + '"]')
    .first()
    .click()
const change = async (loc, value) => {
  await loc.fill(String(value))
  await loc.blur()
}
const route = async (id) => {
  const old = await text('h1')
  if (page.url().endsWith('#' + id)) return
  await page.evaluate((id) => (location.hash = id), id)
  await page.waitForFunction((last) => document.querySelector('h1')?.innerText !== last, old)
}
try {
  if (!process.env.TEST_URL)
    await page.route('**/*', (route) =>
      route.request().resourceType() === 'document'
        ? route.fulfill({
            body: readFileSync('LLM-Playground.html'),
            contentType: 'text/html; charset=UTF-8',
          })
        : route.abort(),
    )
  await page.goto(url)
  await bySel('.home').waitFor()
  assert.equal(await text('h1'), '探索大语言模型')
  const canvas = bySel('.hm-surface canvas')
  const graph = await canvas.evaluate((c) => c.toDataURL().length)
  await change(page.getByLabel('温度 T', { exact: true }), 1.6)
  assert.notEqual(await canvas.evaluate((c) => c.toDataURL().length), graph)
  await click('前沿研究')
  assert.equal(await bySel('.hm-highlights button').count(), 3)
  await titleClick('下一组实验')
  assert.equal(await bySel('.hm-highlights button').count(), 3)
  await click('论文图解')
  await bySel('.pp-list').waitFor()
  const figures = bySel('.pp-grid button')
  assert.equal(await figures.count(), 11)
  for (let i = 0; i < 11; i++) {
    await figures.nth(i).click()
    await bySel('.pp-figure img').evaluate((img) => img.decode())
    assert.ok(await bySel('.pp-figure img').evaluate((img) => img.naturalWidth > 500))
    await click('放大原图')
    assert.equal(await bySel('.pp-figure .zoom').count(), 1)
    await page.keyboard.press('Escape')
  }
  await click('首页')
  await bySel('.hm-highlights button').first().click()
  await bySel('.at-viz').waitFor()
  console.log('PASS: homepage temperature, classics/research, 11 original figures and navigation')
  assert.equal(await text('h1'), '自注意力机制')
  assert.ok(await bySel('.brand img').evaluate((img) => img.naturalWidth > 0))
  const lines = bySel('.at-links path')
  assert.equal(await lines.count(), 36)
  await page.getByRole('switch').click()
  assert.equal(await lines.count(), 21)
  await click('热力图')
  const cells = bySel('.at-heat button')
  assert.equal(await cells.nth(1).innerText(), '0')
  const before = await cells.nth(6).innerText()
  await change(page.getByLabel('Q 第2行第1列'), -4)
  assert.notEqual(await cells.nth(6).innerText(), before)
  const w = await cells.allTextContents(),
    out = await text('.at-viz + section + section .at-mat')
  await change(page.getByLabel('V 第1行第1列'), -3)
  assert.deepEqual(await cells.allTextContents(), w)
  assert.notEqual(await text('.at-viz + section + section .at-mat'), out)
  await cells.nth(13).click()
  await page.mouse.move(5, 5)
  assert.equal(await page.getByLabel('计算查询').inputValue(), '2')
  assert.equal(await page.getByLabel('计算键').inputValue(), '1')
  await titleClick('重置参数')
  assert.equal(await lines.count(), 36)
  await titleClick('放大图表')
  await page.keyboard.press('Escape')
  assert.equal(await bySel('.at-viz.big').count(), 0)
  await page.getByLabel('播放速度').selectOption('3')
  await titleClick('播放')
  await page.waitForFunction(() => document.querySelector('.step-read span').innerText === '1')
  await titleClick('暂停')
  await titleClick('上一步')
  assert.equal(await text('.step-read span'), '0')
  await click('标记为已学')
  await page.reload()
  assert.equal(await text('.progress small'), '1 / 34')
  await page.keyboard.press('Control+k')
  await bySel('dialog input').fill('bpe')
  await page.keyboard.press('Enter')
  await bySel('.dp-bpe').waitFor()
  const initial = await bySel('.dp-chip').count()
  await titleClick('下一步')
  assert.ok((await bySel('.dp-chip').count()) < initial)
  await bySel('.dp-bpe input').first().fill('')
  assert.ok(await bySel('.playbtn').isDisabled())
  await titleClick('重置参数')
  await route('transformer')
  const nodes = bySel('.ax-node')
  assert.equal(await nodes.count(), 20)
  for (let i = 0; i < 20; i++) {
    await nodes.nth(i).click()
    assert.equal(await nodes.nth(i).getAttribute('aria-pressed'), 'true')
    assert.ok(await bySel('.ax-inspector .ax-matrix').count())
  }
  await route('cross-entropy')
  await change(page.getByLabel('目标概率 p', { exact: true }), 0.5)
  assert.match(await text('.tr-metrics'), /0.693/)
  await route('sampling')
  await change(page.getByLabel('Temperature 温度'), 1.5)
  await change(page.getByLabel('Top-p 累计阈值'), 0.5)
  await change(page.getByLabel('Top-k 候选数'), 1)
  assert.equal((await bySel('.if-prob .mono').allTextContents()).filter((v) => v === '100.0%').length, 1)
  await titleClick('下一步')
  assert.match(await text('main'), /1 \/ 8 词元/)
  await route('quantization')
  await click('8 位')
  assert.match(await text('main'), /12 B/)
  await click('每 2 个')
  assert.match(await text('main'), /24 B/)
  console.log('PASS: 20 decoder nodes, cross entropy, sampling, quantization')
  await route('sft')
  const sft = await text('.dp-average')
  await click('监督全文')
  assert.notEqual(await text('.dp-average'), sft)
  await route('lora')
  await page.locator('main label select').first().selectOption('3')
  assert.equal(await bySel('.dp-matrix input').count(), 24)
  const delta = await text('.dp-matrices .dp-matrix:has(button)')
  await change(bySel('.dp-matrix input').first(), -1.5)
  assert.notEqual(await text('.dp-matrices .dp-matrix:has(button)'), delta)
  await click('QLoRA · 量化基座')
  await route('dpo')
  await click('与参考策略相同')
  assert.match(await text('main'), /0.693/)
  await route('grpo')
  await click('手动设优势')
  const grpo = await text('.tr-math')
  await change(bySel('main .lab-grid input').first(), 2)
  assert.notEqual(await text('.tr-math'), grpo)
  await route('softmax')
  await click('+1000')
  assert.match(await text('main'), /上溢/)
  await route('parallel')
  await click('张量并行')
  await titleClick('下一步')
  await click('流水线并行')
  assert.match(await text('main'), /微批/)
  await route('agent')
  await click('超时重试')
  await click('跳至环境评分，查看策略更新')
  assert.match(await text('main'), /0.85/)
  console.log(
    'PASS: attention, playback, progress, search, BPE, SFT, LoRA, DPO, GRPO, Softmax, parallelism, agent',
  )
  await route('map')
  const lessons = await bySel('.map-row button').allTextContents()
  assert.equal(lessons.length, 34)
  let frames = 0
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 860 })
    if (width === 390) await titleClick('切换深色模式')
    for (const name of lessons) {
      await route('map')
      await bySel('.map-row button').filter({ hasText: name }).first().click()
      await bySel('.lesson-head').waitFor()
      assert.equal(await text('h1'), name)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(overflow <= 1, name + ' width overflow ' + overflow)
      if (width === 1366) {
        for (const label of ['原理讲解', '查看代码']) {
          await click(label)
          assert.ok((await text('dialog .reading')).length > 50)
          if (label === '原理讲解') {
            assert.equal(await bySel('.math-panel .katex').count(), 1, name + ' missing formula')
            assert.ok(await bySel('.pp-sources a, .pp-sources button').count(), name + ' missing source')
            assert.equal(await bySel('.katex-error').count(), 0, name + ' formula error')
            await page.evaluate(() => document.fonts.ready)
          }
          await page.keyboard.press('Escape')
        }
        const control = bySel('.seek input')
        if (await control.count()) {
          const max = Number(await control.getAttribute('max'))
          for (let i = 0; i <= max; i++) {
            await control.fill(String(i))
            frames++
            assert.equal(await bySel('.katex-error').count(), 0, name + ' ' + i + ' formula error')
            const view = await text('main')
            assert.doesNotMatch(view, /NaN|undefined|Infinity/, name + ' step ' + i)
          }
          await titleClick('重置参数')
        }
      }
      assert.equal(await bySel('.katex-error').count(), 0, name + ' invalid formula')
      assert.deepEqual(errors, [])
    }
    console.log('PASS: all ' + lessons.length + ' lessons at ' + width + ' px')
  }
  console.log('PASS: ' + frames + ' seek positions, no console or page errors')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
