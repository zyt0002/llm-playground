import { Tex } from '../Tex.jsx'
import React, { useState, useEffect } from 'react'
import {
  ChartNoAxesColumn,
  Layers,
  SlidersHorizontal,
  GitFork,
  ArrowRight,
  Database,
  SquareStack,
  Check,
  X,
  Timer,
} from 'lucide-react'
import {
  base,
  generate,
  grouped,
  keys,
  values,
  cacheTrace,
  cacheWords,
  draft,
  verify,
  schedule,
  sum,
} from './inference.js'
import './inference.css'

const color = (i) =>
  ['var(--accent)', 'var(--blue)', 'var(--green)', 'var(--orange)', '#c15baf', '#6882a9'][i]
const pct = (n) => (100 * n).toFixed(1) + '%'
const fmt = (n) => n.toFixed(3)
const vec = (a) => '[' + a.join(', ') + ']'
function Range({ name, value, set, max, min = 0, step = 1, fmtValue }) {
  return (
    <label className="if-range">
      <span className="row between">
        <span>{name}</span>
        <b className="mono accent">{fmtValue ?? value}</b>
      </span>
      <input
        type="range"
        aria-label={name}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  )
}
function Switch({ options, on, set }) {
  return (
    <div className="row">
      {options.map(([id, label]) => (
        <button
          key={id}
          aria-pressed={id === on}
          className={'btn' + (id === on ? ' active' : '')}
          onClick={() => set(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
function Metric({ name, children }) {
  return (
    <div className="if-metric">
      <div className="small muted">{name}</div>
      <b className="mono">{children}</b>
    </div>
  )
}
function Segments({ p, u, words }) {
  return (
    <div className="if-track-wrap">
      <div className="if-track">
        {p.map((x, i) => (
          <div key={i} style={{ width: x * 100 + '%', background: color(i) }} title={words[i] + ' ' + pct(x)}>
            {x > 0.12 && words[i]}
          </div>
        ))}
      </div>
      <i className="if-marker" style={{ left: u * 100 + '%' }} />
    </div>
  )
}

const N = 8
function Sampling({ step, setStep, go }) {
  const [config, configSet] = useState({ t: 1, k: 5, p: 0.9, seed: 42, bias: base })
  const [focus, select] = useState(0)
  const set = (key, val) => {
    configSet({ ...config, [key]: val })
    setStep(0)
  }
  const { t, k, p, seed, bias } = config
  const rows = generate(N, config)
  const { words, preferred, z, raw, top, probs, u, id } = rows[Math.min(step, N - 1)]
  const end = step === N
  const start = sum(probs.slice(0, id))
  return (
    <div className="lab-stack if-lab">
      <section className="panel">
        <div className="row between">
          <b className="row">
            <SquareStack size={17} /> 生成序列 <span className="badge">内置条件词表 · 机制模拟</span>
          </b>
          <span className="small muted mono">
            {step} / {N} 词元
          </span>
        </div>
        <div className="if-words">
          <span>我爱</span>
          {rows.slice(0, step).map(({ word, id }, i) => (
            <span key={i} style={{ '--ink': color(id) }}>
              {word}
            </span>
          ))}
          {!end && <span className="if-pending">?</span>}
        </div>
        <div className="small muted">
          每轮从 6 个候选词中抽取一个，追加到上下文。修改参数会从头重算，使用相同种子可以复现实验。
        </div>
      </section>
      <div className="if-split">
        <section className="panel">
          <div className="panel-title">
            <ChartNoAxesColumn size={18} />第 {Math.min(step + 1, N)} 次抽样
            <span className="badge">{end ? '已完成' : '预览'}</span>
          </div>
          <div className="if-bars if-header small muted">
            <span>候选词</span>
            <span title="未归一化分数">分数</span>
            <span>温度后</span>
            <span>最终概率</span>
            <span>筛选</span>
          </div>
          {words.map((word, i) => (
            <button
              key={i}
              className={'if-bars if-bar' + (focus === i ? ' if-focused' : '')}
              style={{ '--ink': color(i) }}
              onClick={() => select(i)}
              aria-pressed={focus === i}
            >
              <b>{word}</b>
              <span className="mono">{z[i].toFixed(1)}</span>
              <span className="mono">{pct(raw[i])}</span>
              <span className="if-prob">
                <i style={{ width: probs[i] * 100 + '%' }} />
                <span className="mono">{pct(probs[i])}</span>
              </span>
              <span className="small">
                {top[i] === 0 ? (
                  'k 淘汰'
                ) : probs[i] === 0 ? (
                  'p 淘汰'
                ) : id === i ? (
                  <Check size={17} />
                ) : (
                  '保留'
                )}
              </span>
            </button>
          ))}
          <div className="if-adjust">
            <Range
              name={'第 ' + (focus + 1) + ' 行基础分数'}
              min={-4}
              max={5}
              step={0.1}
              value={bias[focus]}
              fmtValue={bias[focus].toFixed(1)}
              set={(v) =>
                set(
                  'bias',
                  bias.map((x, i) => (i === focus ? v : x)),
                )
              }
            />
            <Tex block>{String.raw`\begin{aligned}
              P_{${focus + 1}}&=\frac{\exp(z_{${focus + 1}}/T)}{\sum_j\exp(z_j/T)}\approx ${(100 * raw[focus]).toFixed(1)}\%\\
              &\xrightarrow{\text{Top-}k} ${(100 * top[focus]).toFixed(1)}\%
              \xrightarrow{\text{Top-}p} ${(100 * probs[focus]).toFixed(1)}\%
            \end{aligned}`}</Tex>
            <div className="small muted">
              点击任意行编辑共享分数。上一个词的编号决定哪一行加 1.2，本轮为「{words[preferred]}」。
            </div>
          </div>
        </section>
        <div className="lab-stack">
          <section className="panel">
            <div className="panel-title">
              <SlidersHorizontal size={17} /> 采样参数
            </div>
            <Range
              name="Temperature 温度"
              min={0.1}
              max={2}
              step={0.1}
              value={t}
              fmtValue={t.toFixed(1)}
              set={(v) => set('t', v)}
            />
            <Range name="Top-k 候选数" min={1} max={6} value={k} set={(v) => set('k', v)} />
            <Range
              name="Top-p 累计阈值"
              min={0.05}
              max={1}
              step={0.05}
              value={p}
              fmtValue={p.toFixed(2)}
              set={(v) => set('p', v)}
            />
            <label className="row between">
              伪随机种子
              <select value={seed} onChange={(e) => set('seed', +e.target.value)}>
                {[42, 137, 1024, 2025].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </section>
          <section className="panel">
            <div className="panel-title">
              按概率抽取<span className="mono muted small">u = {u.toFixed(5)}</span>
            </div>
            <Segments p={probs} u={u} words={words} />
            <p className="small muted">沿表格顺序累加概率，取覆盖竖线的区间。</p>
            <div className="row if-hit">
              <b className="mono">
                [{fmt(start)}, {fmt(start + probs[id])})
              </b>
              <ArrowRight size={16} />
              <b style={{ color: color(id) }}>{words[id]}</b>
            </div>
            <button className="btn" onClick={() => go('kv-cache')}>
              下一步 · 怎样避免重复计算 <ArrowRight size={14} />
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}

function Gqa({ step, setStep }) {
  const [groups, set] = useState(2)
  const data = grouped(groups),
    { q, g, scores, weights, out } = data[step]
  const mha = grouped(4)[step].out
  const groupIdx = Array.from({ length: groups }, (_, i) => i)
  return (
    <div className="lab-stack if-lab">
      <section className="panel">
        <div className="row between">
          <b className="row">
            <GitFork size={18} /> 4 个查询头如何共享键和值
          </b>
          <Switch
            options={[
              [4, 'MHA · 4 组'],
              [2, 'GQA · 2 组'],
              [1, 'MQA · 1 组'],
            ]}
            on={groups}
            set={set}
          />
        </div>
        <div className="if-wires">
          <div className="if-groups" style={{ gridTemplateColumns: 'repeat(' + groups + ',1fr)' }}>
            {groupIdx.map((i) => (
              <button
                className={'if-node' + (g === i ? ' if-focus' : '')}
                key={i}
                style={{ '--ink': color(i) }}
                onClick={() => setStep((i * 4) / groups)}
              >
                <b>KV {i + 1}</b>
                <span className="mono small">3 × 2</span>
              </button>
            ))}
          </div>
          <svg viewBox="0 0 400 76" preserveAspectRatio="none" width="100%" height="76" aria-hidden="true">
            {data.map(({ g }, i) => {
              const x = ((g + 0.5) * 400) / groups,
                y = 50 + i * 100
              return (
                <g key={i} stroke={color(g)} opacity={step === i ? 1 : 0.42} fill="none">
                  <path
                    d={'M' + x + ' 0 C' + x + ' 40 ' + y + ' 35 ' + y + ' 71'}
                    strokeWidth={step === i ? 2.4 : 1.4}
                    vectorEffect="non-scaling-stroke"
                    className={step === i ? 'if-link' : ''}
                  />
                  <path d={'M' + (y - 3) + ' 68 l3 7 3 -7'} fill={color(g)} />
                </g>
              )
            })}
          </svg>
          <div className="if-groups">
            {data.map(({ q, g }, i) => (
              <button
                className={'if-node' + (step === i ? ' if-focus' : '')}
                key={i}
                style={{ '--ink': color(g) }}
                onClick={() => setStep(i)}
                aria-pressed={step === i}
              >
                <b>Q {i + 1}</b>
                <span className="mono small">{vec(q)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="if-metrics">
          <Metric name="每个查询头的维度">2</Metric>
          <Metric name="拼接形状">1 × 8</Metric>
          <Metric name="本层 KV 存储 · FP16">{2 * groups * 3 * 2 * 2} B</Metric>
          <Metric name="相对 MHA 节省">{pct(1 - groups / 4)}</Metric>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">
          Q {step + 1} <span className="mono">{vec(q)}</span>
          <ArrowRight size={17} /> KV {g + 1} <span className="small muted">最后一个位置</span>
        </div>
        <div className="scroll-x">
          <div className="if-calc small muted">
            <span>位置</span>
            <span>键 K</span>
            <span>值 V</span>
            <span>缩放点积</span>
            <span>归一化权重</span>
          </div>
          {weights.map((w, i) => (
            <div key={i} className="if-calc mono">
              <span>{i + 1}</span>
              <span>{vec(keys[g][i])}</span>
              <span>{vec(values[g][i])}</span>
              <span>{fmt(scores[i])}</span>
              <span className="if-prob" style={{ '--ink': color(g) }}>
                <i style={{ width: w * 100 + '%' }} />
                {pct(w)}
              </span>
            </div>
          ))}
        </div>
        <div className="if-eq" style={{ margin: '16px 0 0' }}>
          <Tex block>{String.raw`\begin{aligned}
          s_1&=\frac{${q[0]}\cdot(${keys[g][0][0]}) + ${q[1]}\cdot(${keys[g][0][1]})}{\sqrt2}\approx ${fmt(scores[0])}\\[4pt]
          o&\approx ${weights.map((w, i) => String.raw`${fmt(w)}\,${vec(values[g][i])}`).join(String.raw`\\&\quad +`)}\\
          &\approx ${vec(out.map(fmt))}
          \end{aligned}`}</Tex>
        </div>
        <div className="row between if-result">
          <span>
            加权输出　<b className="accent mono">{vec(out.map(fmt))}</b>
          </span>
          <span className="muted">
            同一查询用 MHA　<span className="mono">{vec(mha.map(fmt))}</span>
          </span>
        </div>
        <p className="small muted">
          点击 Q 切换查询头。教学示例只保留前 {groups} 组 KV，再顺序分配给 4 个查询头。试着选择 Q
          4，对比共享前后的输出。
        </p>
      </section>
    </div>
  )
}

function Cache({ step }) {
  const length = step + 3
  const [view, set] = useState('K')
  const traces = [false, true].map((reuse) => cacheTrace(length, reuse))
  const [full, cached] = traces.map((arr) => arr.at(-1))
  return (
    <div className="lab-stack if-lab">
      <section className="panel">
        <div className="row between">
          <b className="row">
            <Database size={18} /> 单层单头 · 逐轮投影
          </b>
          <Switch
            options={[
              ['K', '键 K'],
              ['V', '值 V'],
            ]}
            on={view}
            set={set}
          />
        </div>
        <div className="if-legend row">
          <span>逐词回放固定文本</span>
          <span style={{ color: 'var(--accent)' }}>● 本轮计算</span>
          <span style={{ color: 'var(--green)' }}>● 复用缓存</span>
        </div>
        <div className="scroll-x">
          <div className="if-cache">
            <div className="if-cache-row">
              <b>上下文</b>
              {cacheWords.map((w, i) => (
                <b key={w} style={{ opacity: i < length ? 1 : 0.4 }}>
                  {w}
                </b>
              ))}
            </div>
            {traces.map((arr, r) => (
              <React.Fragment key={r}>
                <div className="if-cache-h">
                  {r ? '缓存 KV' : '完整重算'}
                  <span>累计投影 {arr.at(-1).cost} 个位置</span>
                </div>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className={'if-cache-row' + (step === i ? ' if-now' : '')}>
                    <span>{i === 0 ? '预填充' : '解码 ' + i}</span>
                    {cacheWords.map((_, j) => {
                      const row = arr[i],
                        values = row?.[view][j]
                      return (
                        <span
                          className={'if-cell ' + (values ? (j >= row.from ? 'if-new' : 'if-old') : '')}
                          key={j}
                        >
                          {values ? vec(values) : ''}
                        </span>
                      )
                    })}
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>
      <section className="panel">
        <div className="if-metrics">
          <Metric name="最新查询 Q">{vec(full.q)}</Metric>
          <Metric name="完整重算输出">{vec(full.out.map(fmt))}</Metric>
          <Metric name="缓存输出">{vec(cached.out.map(fmt))}</Metric>
          <Metric name="节省 KV 投影量">{pct(1 - cached.cost / full.cost)}</Metric>
        </div>
        <div className="if-result">
          缓存额外常驻 <Tex>{String.raw`2\times ${length}\times 2\times 2 = ${length * 8}`}</Tex> 字节（键和值
          × 长度 × 头维度 × 半精度字节数）。
        </div>
        <p className="muted small">
          机制模拟使用预设投影向量，重新计算最新查询的注意力。切换 K 和 V
          核对历史行，重用时仍需读取全部可见位置。
        </p>
      </section>
    </div>
  )
}

function Speculative({ step, setStep }) {
  const [controls, set] = useState(draft)
  const [rand, random] = useState(0.7)
  const rows = verify(controls, rand),
    row = rows[step]
  const { words, id, a, p, q, u, proposal, skip, accepted, reject, residual, word } = row
  const answer = rows
    .slice(0, step + 1)
    .filter((x) => !x.skip)
    .map((x) => x.word)
    .join('')
  return (
    <div className="lab-stack if-lab">
      <section className="panel">
        <div className="row between">
          <b className="row">
            <Layers size={18} /> 一轮草稿验证 <span className="badge">机制模拟</span>
          </b>
          <span className="muted small">小模型串行起草 3 次，大模型并行验证 1 次</span>
        </div>
        <div className="if-drafts">
          {rows.map((r, i) => {
            const status =
              i > step
                ? '待检查'
                : r.skip
                  ? '已作废'
                  : r.reject
                    ? '拒绝并修正'
                    : r.accepted
                      ? '接受'
                      : '额外采样'
            const c =
              i > step || r.skip
                ? 'var(--muted)'
                : r.reject
                  ? 'var(--red)'
                  : r.accepted
                    ? 'var(--green)'
                    : 'var(--accent)'
            return (
              <button
                key={i}
                className={'if-draft' + (i === step ? ' if-current' : '')}
                style={{ '--ink': c }}
                onClick={() => setStep(i)}
                aria-pressed={step === i}
              >
                <span className="small muted">{i === 3 ? '额外词元' : '草稿 ' + (i + 1)}</span>
                <strong
                  style={{ textDecoration: i <= step && (r.reject || r.skip) ? 'line-through' : 'none' }}
                >
                  {i === 3 ? '＋' : r.words[r.id]}
                </strong>
                <span className="small">{status}</span>
              </button>
            )
          })}
        </div>
        <div className="row">
          <span className="muted">本轮已输出</span>
          <b className="if-answer">一束{answer}</b>
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <div className="panel-title">位置 {step + 1} · 条件概率</div>
          <div className="row small muted">
            <span style={{ color: 'var(--blue)' }}>● 草稿 q</span>
            <span className="accent">● 目标 p</span>
            {reject && <span style={{ color: 'var(--green)' }}>● 修正分布</span>}
          </div>
          {words.map((w, i) => (
            <div key={i} className="if-compare">
              <b style={{ color: i === id && !skip ? 'var(--accent)' : 'var(--text)' }}>{w}</b>
              <div>
                {[q, p, residual].map(
                  (dist, j) =>
                    dist && (
                      <div key={j} className="if-dist mono small">
                        <div>
                          <i style={{ width: 100 * dist[i] + '%', background: color([1, 0, 2][j]) }} />
                        </div>
                        {pct(dist[i])}
                      </div>
                    ),
                )}
              </div>
            </div>
          ))}
          <div className="small muted">
            按上表词序从{q ? '草稿' : '目标'}分布抽取，固定抽样值为 {proposal}。
            {skip ? '此分支不再使用。' : '候选为「' + words[id] + '」。'}
          </div>
        </section>
        <section className="panel">
          <div className="panel-title">
            {skip ? (
              <>
                <X size={18} /> 后续位置作废
              </>
            ) : q ? (
              '接受检验'
            ) : (
              '全部通过'
            )}
          </div>
          {skip ? (
            <div className="note">
              前面的位置已被修正。本列依赖旧前缀，不能直接采用。回到位置 {rows.findIndex((r) => r.reject) + 1}
              ，调低检验值试试看。
            </div>
          ) : q ? (
            <>
              <div className="if-eq mono">
                <Tex
                  block
                >{String.raw`\alpha=\min\left(1,\frac{${p[id]}}{${q[id]}}\right)\approx ${fmt(a)}`}</Tex>
              </div>
              <Range
                name="接受检验值 u"
                value={u}
                fmtValue={u.toFixed(2)}
                max={0.99}
                step={0.01}
                set={(v) => set(controls.map((r, i) => (i === step ? { ...r, u: v } : r)))}
              />
              {accepted ? (
                <div className="row" style={{ color: 'var(--green)' }}>
                  <Check size={16} /> u &lt; α，接受「{word}」
                </div>
              ) : (
                <>
                  <div className="row" style={{ color: 'var(--red)' }}>
                    <X size={16} /> u ≥ α，拒绝「{words[id]}」并终止草稿
                  </div>
                  <div className="if-adjust">
                    <Range
                      name="修正抽样值 v"
                      value={rand}
                      max={0.99}
                      step={0.01}
                      fmtValue={rand.toFixed(2)}
                      set={random}
                    />
                    <p>
                      将 <Tex>{String.raw`\max(p-q,0)`}</Tex> 归一化，改采「<b className="accent">{word}</b>
                      」。
                    </p>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="note">
              大模型已经算出第三个草稿词之后的分布。三个词全部接受，可以直接从目标分布再抽一个「{word}」。
            </div>
          )}
          <p className="small muted if-caption">
            这里手动指定检验值，便于复现分支。实际算法使用相互独立的均匀随机数。
          </p>
        </section>
      </div>
    </div>
  )
}

const request = ['A', 'B', 'C', 'D']
function Batching({ step, setStep, setSteps }) {
  const [lengths, set] = useState([6, 2, 4, 2])
  const models = [schedule(lengths, false), schedule(lengths, true)]
  const horizon = Math.max(...models.map((m) => m.frames.length))
  const ticks = Array.from({ length: horizon }, (_, i) => i)
  useEffect(() => {
    setSteps(Array.from({ length: horizon }, (_, i) => '调度时刻 ' + (i + 1)))
  }, [horizon, setSteps])
  return (
    <div className="lab-stack if-lab">
      <section className="panel">
        <div className="row between">
          <b className="row">
            <Timer size={18} /> 双槽解码时间线 <span className="badge">调度模拟</span>
          </b>
          <span className="small muted">每格代表一个时刻，斜线表示槽位空闲</span>
        </div>
        <div className="scroll-x">
          <div
            className="if-gantt"
            style={{ minWidth: Math.max(400, 52 + horizon * 31), '--count': horizon }}
          >
            <div className="if-slots small muted">
              <b>时刻</b>
              {ticks.map((i) => (
                <button key={i} className={i === step ? 'accent' : ''} onClick={() => setStep(i)}>
                  {i + 1}
                </button>
              ))}
            </div>
            {models.map(({ frames, end, util }, j) => (
              <div key={j}>
                <div className="if-cache-h">
                  {j ? '连续批处理' : '静态批处理'}
                  <span>
                    {frames.length} 步 · 槽位利用率 {pct(util)}
                  </span>
                </div>
                {[0, 1].map((slot) => (
                  <div className="if-slots" key={slot}>
                    <span className="small muted">槽 {slot + 1}</span>
                    {ticks.map((i) => {
                      const idx = frames[i]?.[slot]
                      return (
                        <button
                          key={i}
                          aria-label={
                            '时刻 ' + (i + 1) + ' ' + (request[idx] ?? (idx === null ? '空闲' : '结束'))
                          }
                          className={
                            'if-slot' +
                            (idx === null ? ' if-empty' : idx === undefined ? '' : ' if-used') +
                            (i === step ? ' if-at' : '') +
                            (i > step ? ' if-future' : '')
                          }
                          style={{ '--ink': color(idx) }}
                          onClick={() => setStep(i)}
                        >
                          {request[idx]}
                        </button>
                      )
                    })}
                  </div>
                ))}
                <div className="row muted small if-state">
                  此刻已完成 {end.filter((t) => t <= step + 1).length} / 4 个请求<span>·</span>平均完成时间{' '}
                  <Tex>{String.raw`\frac{${end.join('+')}}{4}=${(sum(end) / 4).toFixed(2)}`}</Tex> 步
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">每个请求要生成多少词元</div>
        <div className="if-metrics">
          {lengths.map((x, i) => (
            <Range
              key={i}
              name={'请求 ' + request[i]}
              value={x}
              min={1}
              max={8}
              set={(v) => {
                set(lengths.map((y, j) => (i === j ? v : y)))
                setStep(0)
              }}
            />
          ))}
        </div>
        <div className="note">
          四个请求同时到达，每槽每步解码一个词元。静态批次等整批完成，连续批处理有空位即可加入队首请求。本例总耗时
          {models[0].frames.length === models[1].frames.length
            ? '相同'
            : '相差 ' + Math.abs(models[0].frames.length - models[1].frames.length) + ' 步'}
          。点击时间格可跳转观察。
        </div>
      </section>
    </div>
  )
}

export default [
  {
    id: 'gqa',
    group: 3,
    title: '多头与分组查询',
    en: 'Grouped-Query Attention',
    desc: '让多个查询头共享键和值，比较多头注意力（MHA）、分组查询（GQA）与多查询（MQA）的输出和缓存大小。',
    tags: [
      'Multi-head Attention',
      'MHA',
      'GQA',
      'MQA',
      '多头注意力',
      '分组查询注意力',
      '张量维度',
      'KV Cache',
    ],
    steps: [1, 2, 3, 4].map((i) => '检查查询头 ' + i),
    theory:
      '多头注意力让不同的投影子空间学习不同的关系。这里直接给出 4 个查询向量，每个向量用两个分量表示。每个查询分别与三个位置的键相乘，再用得到的权重加权求和值向量。\n把键值组从 4 个减到 2 个，相邻查询头共享一组键值。若只有 1 组，即为多查询注意力。查询头数保持不变，因此各头输出拼接之后仍是 8 维，之后通常再做输出投影。\n切到 Q 4，改变分组数。观察同一个查询读取不同键、值时，输出如何改变。真实模型会学习分组投影，这里的截取只用于说明共享关系。',
    formula: String.raw`\begin{aligned}
  g&=\left\lfloor\frac{hG}{H}\right\rfloor,\qquad h=0,\ldots,H-1\\[5pt]
  o_h&=\operatorname{softmax}\!\left(\frac{q_hK_g^\top}{\sqrt d}\right)V_g\\[5pt]
  \text{每层字节数}&=2BTGdb\\[5pt]
  B&=\text{批量},\quad T=\text{序列长度}\\[5pt]
  G&=\text{组数},\quad b=\text{每元素字节数}
\end{aligned}`,
    pitfall: '共享键和值不会强制各头得到相同权重。每个查询头仍有自己的查询向量。',
    code: `# q: [4, 2]，K 和 V: [G, 3, 2]
parts = []
for h in range(4):
    g = h * G // 4
    scores = q[h] @ K[g].T / (2 ** 0.5)
    parts.append(scores.softmax(-1) @ V[g])
x = torch.cat(parts).view(1, 8)`,
    Component: Gqa,
  },
  {
    id: 'sampling',
    group: 7,
    title: '自回归采样',
    en: 'Autoregressive Sampling',
    desc: '从原始分数（Logits）到下一个词元，探索温度、候选数量和累计概率如何改变生成结果。',
    tags: [
      '采样',
      '生成',
      'Softmax',
      'Logits',
      'Temperature',
      'Top-k',
      'Top-p',
      '温度',
      '核采样',
      '自回归生成',
      '归一化',
    ],
    steps: ['准备采样', ...Array.from({ length: N }, (_, i) => '已生成 ' + (i + 1) + ' 个词元')],
    theory:
      '每次只生成一个词元，再把它加入上下文。这里用条件词表代替大型模型，轮流从修饰语、名词、连接语中预测。初始编号为 0，随后将上一词编号加 2 并对 6 取余，给对应位置的基础分数加 1.2。编号从 0 开始。\nSoftmax（指数归一化）把分数转为概率。低温放大相对差距，高温则让分布更平坦。Top-k 先保留分数最高的 k 个并重新归一，Top-p 再按概率从大到小取累计概率首次达到阈值的最短前缀，最后再归一。\n固定种子，先让 k = 1，再调高温度。只有一个候选时，温度还能改变抽样结果吗？',
    formula: String.raw`\begin{aligned}
  m&=\max_j z_j,\qquad s_i=\frac{z_i-m}{T}\\[5pt]
  P_i&=\frac{e^{s_i}}{\sum_j e^{s_j}}\\[5pt]
  P_i'&=\begin{cases}\dfrac{P_i}{\sum_{j\in S}P_j}&i\in S\\[6pt]0&i\notin S\end{cases}
\end{aligned}`,
    pitfall:
      'Top-p 的 p 指累计概率阈值。p = 0.9 时，保留数量随分布变化。温度为 0 时须单独实现贪心策略，不能直接除以 0。',
    code: `# 并列时保留原始顺序
p = (logits / T).softmax(-1)
idx = p.argsort(descending=True, stable=True)[:k]
w = p[idx] / p[idx].sum()
n = len(idx) if top_p == 1 else min(
    len(idx), 1 + int((w.cumsum(0) < top_p).sum())
)
final = torch.zeros_like(p)
final[idx[:n]] = w[:n] / w[:n].sum()
# u ∈ [0,1)，按原词表顺序抽样
token = torch.searchsorted(final.cumsum(0), u, right=True)`,
    Component: Sampling,
  },
  {
    id: 'kv-cache',
    group: 7,
    title: '键值缓存',
    en: 'KV Cache',
    desc: '对同一段前缀逐词解码，观察缓存怎样用额外显存换取更少的重复投影。',
    tags: ['KV Cache', 'Prefill', 'Decode', '键值缓存', '预填充', '自回归'],
    steps: ['预填充 3 个词元', ...cacheWords.slice(3).map((w) => '追加「' + w + '」')],
    theory:
      '预填充阶段一次处理提示词。解码每增加一个词元，因果掩码使历史位置看不到新词，因此前缀不变时，历史键和值可以安全复用。\n小例子把各位置的投影向量写在表中，查询从第一个位置起依次循环取 [1,0]、[1,1]、[−1,1]、[0,−1]。预填充后首次展示第三个位置的查询。切换键、值表格，手算最新查询如何读取历史。\n若无缓存，首轮 3 个位置，到第六轮累计需处理 3 + 4 + … + 8 = 33 个位置。缓存只需 8 个。',
    formula: String.raw`\begin{aligned}
  K_t&=\operatorname{concat}(K_{t-1},k_t)\\[5pt]
  V_t&=\operatorname{concat}(V_{t-1},v_t)\\[5pt]
  o_t&=\operatorname{softmax}\left(\frac{q_t K_t^\top}{\sqrt 2}\right)V_t
\end{aligned}`,
    pitfall:
      '缓存可避免重复计算历史投影，但每个新查询仍需访问已有键值。这里统计投影位置数，不能直接当作端到端加速倍数。',
    code: `K = V = None
for x in [prompt, *new_tokens]:
    q, k, v = project(x)
    K = k if K is None else torch.cat([K, k], dim=0)
    V = v if V is None else torch.cat([V, v], dim=0)
    w = (q[-1] @ K.T / (2 ** 0.5)).softmax(-1)
    out = w @ V`,
    Component: Cache,
  },
  {
    id: 'speculative',
    group: 7,
    title: '推测解码',
    en: 'Speculative Decoding',
    desc: '让小模型先写三个草稿词元，再跟踪大模型如何接受、拒绝和修正这一轮提议。',
    tags: ['推测解码', '草稿模型', '拒绝采样', '加速', '投机解码'],
    steps: ['验证第一个词元', '验证第二个词元', '验证第三个词元', '检查额外采样条件'],
    theory:
      '小模型按分布 q 逐个提议词元。目标模型利用因果掩码，一次前向传播并行算出各个草稿前缀上的目标分布 p。界面逐步拆解的是接受判断。\n某个词被提议并接受的概率为 min(p, q)。被拒绝时从目标分布尚未覆盖的部分采样，恰好补齐余下概率。随后终止本轮，避免使用基于错误前缀的分布。若整个草稿都通过，还能再从目标模型抽取一个词。\n到第三步，把检验值调到 0.1，看看第四个位置如何变化。',
    formula: String.raw`\begin{aligned}
  \alpha(x)&=\min\left(1,\frac{p(x)}{q(x)}\right),\quad q(x)>0\\[5pt]
  r(x)&\propto\max\bigl(0,p(x)-q(x)\bigr)\\[5pt]
  p(x)&=\min(p(x),q(x))+\max(0,p(x)-q(x))
\end{aligned}`,
    pitfall:
      '保持目标分布需要正确的草稿概率、修正分布和独立随机抽样。界面固定部分抽样值用于演示单条路径，不代表统计频率。',
    code: `# draft 由小模型抽得，p 由大模型并行算得
for x, pi, qi in zip(draft, p, q):
    if random() < min(1, pi[x] / qi[x]):
        emit(x)
    else:
        r = (pi - qi).clamp(min=0)
        emit(sample(r / r.sum()))
        break
else:
    emit(sample(p[-1]))`,
    Component: Speculative,
  },
  {
    id: 'batching',
    group: 7,
    title: '推理调度',
    en: 'Continuous Batching',
    desc: '对比静态批处理和连续批处理，观察长短不一的请求怎样占用有限的解码槽位。',
    tags: ['推理调度', '连续批处理', '动态批处理', '吞吐量', '静态批处理', '调度模拟'],
    steps: Array.from({ length: 10 }, (_, i) => '调度时刻 ' + (i + 1)),
    theory:
      '假设四个请求在零时刻同时进入队列，按 A 到 D 的顺序服务。静态批处理等同一批的两个请求都结束，再装入下一批。连续批处理在每次解码后回收完成请求的槽位，下一步即可装入新请求。\n将 A 设为 8、B 设为 1，比较斜线空闲格。再让四个请求都等长，观察吞吐差距是否消失。\n这里只比较解码阶段的理想离散步数，忽略预填充、上下文长度、显存上限及调度开销。',
    formula: String.raw`\begin{aligned}
  \text{槽位利用率}&=\frac{\text{总生成词元数}}{\text{槽位数}\times\text{总步数}}\\[5pt]
  \text{平均完成时间}&=\frac{1}{N}\sum_{i=1}^N t_i\\[5pt]
  N&=\text{请求数},\quad t_i=\text{完成时刻}
\end{aligned}`,
    pitfall: '利用率高不保证每个请求都更快。真实系统还要平衡首词延迟、每词延迟和缓存占用。',
    code: `slots = [None, None]
while queue or any(slots):
    if continuous or not any(slots):
        for i, job in enumerate(slots):
            if job is None and queue:
                slots[i] = queue.popleft()
    for i, job in enumerate(slots):
        if job is not None:
            job.decode_one()
            if job.done:
                slots[i] = None`,
    Component: Batching,
  },
]
