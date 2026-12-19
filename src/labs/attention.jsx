import { Tex } from '../Tex.jsx'
import React, { useState, useEffect } from 'react'
import {
  Maximize,
  Minimize,
  GitFork,
  Grid3X3,
  MousePointerClick,
  Table2,
  Network,
  ChartNoAxesColumn,
  ArrowRight,
  SquareFunction,
} from 'lucide-react'
import { attend, seed, examples, matmul, normalize } from './attention.js'
import './attention.css'
import { Wq, Wk, Wv, E } from './architecture.js'

const colors = ['#7952f5', '#3488f7', '#0db59b', '#f39b23', '#ed6092', '#9758ed']
const names = ['查询', '键', '值']
const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : '−∞')
const pc = (x) => fmt(100 * x, 1) + '%'
const tint = (c, p) => 'color-mix(in srgb,' + c + ' ' + p + '%,var(--panel))'
function Editable({ value, onChange, label }) {
  const [draft, edit] = useState(null)
  return (
    <input
      type="number"
      min={-5}
      max={5}
      step="0.1"
      value={draft ?? fmt(value, 1)}
      aria-label={label}
      onFocus={(e) => e.target.select()}
      onBlur={() => edit(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.target.blur()
      }}
      onChange={(e) => {
        const v = e.target.value
        edit(v)
        if (v !== '') onChange(Math.max(-5, Math.min(5, Math.round(Number(v) * 10) / 10)))
      }}
    />
  )
}
function Matrix({ name, m, labels, color, edit, selected = -1, select, cols }) {
  return (
    <div className="at-mat" style={{ '--c': color, '--count': m[0].length }}>
      {cols && (
        <div>
          <span />
          {cols.map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
      )}
      {m.map((row, i) => (
        <div className={selected === i ? 'at-selected' : ''} key={i}>
          {select ? <button onClick={() => select(i)}>{labels[i]}</button> : <span>{labels[i]}</span>}
          {row.map((x, j) => (
            <div key={j} style={{ background: tint(color, Math.min(54, 7 + Math.abs(x) * 16)) }}>
              {edit ? (
                <Editable
                  label={name + ' 第' + (i + 1) + '行第' + (j + 1) + '列'}
                  value={x}
                  onChange={(v) => edit(i, j, v)}
                />
              ) : (
                fmt(x)
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
function Flow({ tokens, weights, row, keyCol, focus, hover, setHover, playing, speed }) {
  const shown = hover?.[0] ?? row
  const column = hover?.[1] ?? keyCol
  const active = (i, j) => (shown === -1 || shown === i) && (column === -1 || column === j)
  const lines = weights
    .flatMap((r, i) => r.map((p, j) => ({ i, j, p })))
    .filter((e) => e.p > 0)
    .sort((a, b) => Number(active(a.i, a.j)) - Number(active(b.i, b.j)) || a.p - b.p)
  return (
    <div className="at-flow">
      {[0, 1].map((k) => (
        <React.Fragment key={k}>
          <div className="at-band">
            <div className="at-axis">
              {k ? 'Key' : 'Query'}
              <small>{k ? '键' : '查询'}</small>
            </div>
            {tokens.map((t, i) => {
              const highlight = (k ? column : shown) === i,
                showPct = k ? shown >= 0 : column >= 0
              const p = showPct ? (k ? weights[shown][i] : weights[i][column]) : null
              return (
                <div key={i} style={{ '--c': colors[i] }}>
                  <button
                    className={'at-token ' + (highlight ? 'hit' : '') + (p === 0 ? ' zero' : '')}
                    aria-label={(k ? '键 ' : '查询 ') + t}
                    onMouseEnter={() => !playing && setHover(k ? [row, i] : [i, keyCol])}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => {
                      setHover(null)
                      focus(k ? [-1, i] : [i, -1])
                    }}
                  >
                    {t}
                  </button>
                  {showPct && <span className={'at-pct ' + (k ? 'below' : '')}>{pc(p)}</span>}
                </div>
              )
            })}
          </div>
          {!k && (
            <div className="at-links">
              <svg
                viewBox="0 0 600 200"
                preserveAspectRatio="none"
                role="img"
                aria-label="连接粗细与注意力权重成正比"
              >
                {lines.map(({ i, j, p }) => {
                  const a = 50 + i * 100 + (j - 2.5) * 4,
                    b = 50 + j * 100 + (i - 2.5) * 4
                  const d = 'M' + a + ' 0 C ' + a + ' 84, ' + b + ' 116, ' + b + ' 200'
                  const on = active(i, j),
                    single = shown >= 0 || column >= 0
                  return (
                    <g key={i + '-' + j}>
                      <path
                        d={d}
                        fill="none"
                        stroke={colors[i]}
                        strokeWidth={Math.max(0.3, p * 25)}
                        opacity={on ? (single ? 0.85 : Math.min(0.88, 0.27 + p * 1.65)) : 0.055}
                      >
                        <title>{`${tokens[i]} → ${tokens[j]}　${pc(p)}`}</title>
                      </path>
                      {playing && on && (
                        <path
                          d={d}
                          pathLength={1}
                          className="at-trace"
                          style={{ animationDuration: 1.6 / speed + 's' }}
                          strokeWidth={p * 10}
                          fill="none"
                          stroke="white"
                        />
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  )
}
function Heatmap({ tokens, weights, row, keyCol, focus, hover, setHover, playing }) {
  const [i, j] = hover || [row, keyCol]
  return (
    <div className="at-heat">
      <strong>查询 ↓　键 →</strong>
      {tokens.map((t, i) => (
        <b key={i}>{t}</b>
      ))}
      {weights.map((r, a) => (
        <React.Fragment key={a}>
          <b>{tokens[a]}</b>
          {r.map((x, b) => (
            <button
              key={b}
              style={{
                background: x ? tint('#6d4eef', 6 + 94 * Math.sqrt(x)) : 'var(--soft)',
                color: x > 0.27 ? 'white' : 'var(--text)',
                opacity: (i !== -1 && i !== a) || (j !== -1 && j !== b) ? 0.45 : 1,
              }}
              onClick={() => focus([a, b])}
              onMouseEnter={() => !playing && setHover([a, b])}
              onMouseLeave={() => setHover(null)}
            >
              {x ? fmt(x, 3) : '0'}
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  )
}
function Attention({ step, setStep, player, playing, setPlaying, speed }) {
  const [matrix, setMatrix] = useState(seed),
    [causal, mask] = useState(false),
    [heat, view] = useState(false),
    [big, enlarge] = useState(false)
  const [col, column] = useState(-1),
    [hover, setHover] = useState(null),
    [eg, example] = useState(0)
  const tokens = examples[eg],
    row = step - 1
  useEffect(() => {
    if (playing) column(-1)
    setHover(null)
  }, [step, playing])
  useEffect(() => {
    if (!big) return
    const esc = (e) => {
      if (e.key === 'Escape') enlarge(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [big])
  const { raw, scores, weights, output } = attend(matrix, causal)
  const focus = ([i, j]) => {
    setPlaying(false)
    if (i === row && col === j) {
      setStep(0)
      column(-1)
    } else {
      setStep(i + 1)
      column(j)
    }
  }
  const props = { tokens, weights, row, keyCol: col, focus, hover, setHover, playing, speed }
  const [a, b] = hover || [row, col]
  const qi =
    row < 0
      ? col < 0
        ? 2
        : weights.reduce((best, r, i) => (r[col] > weights[best][col] ? i : best), 0)
      : row
  const strongest = weights[qi].indexOf(Math.max(...weights[qi]))
  const kj = col >= 0 ? col : strongest
  const denominator = scores[qi].reduce((s, x) => s + Math.exp(x), 0)
  return (
    <div className="lab-stack at-wrap">
      <section className={'panel at-viz ' + (big ? 'big' : '')}>
        <div className="at-head">
          <h2 className="panel-title">
            <Network size={19} />
            注意力可视化
          </h2>
          <div className="row at-tools">
            <button className="at-switch" role="switch" aria-checked={causal} onClick={() => mask(!causal)}>
              因果掩码
              <span />
            </button>
            <i className="sep" />
            <div className="at-tabs">
              <button
                className={!heat ? 'sel' : ''}
                onClick={() => {
                  view(false)
                  column(-1)
                }}
              >
                <GitFork size={15} />
                关系图
              </button>
              <button className={heat ? 'sel' : ''} onClick={() => view(true)}>
                <Grid3X3 size={15} />
                热力图
              </button>
            </div>
            <button className="icon-btn" title={big ? '退出全屏' : '放大图表'} onClick={() => enlarge(!big)}>
              {big ? <Minimize size={17} /> : <Maximize size={17} />}
            </button>
          </div>
        </div>
        <div className="at-paper">
          {heat ? <Heatmap {...props} /> : <Flow {...props} />}
          <div className="at-hint">
            <span>
              <MousePointerClick size={15} />
              {a >= 0 && b >= 0
                ? tokens[a] + ' → ' + tokens[b] + ' 的注意力权重为 ' + pc(weights[a][b])
                : a >= 0
                  ? '「' + tokens[a] + '」分给各个键的权重，合计 100%'
                  : b >= 0
                    ? '各个查询分给「' + tokens[b] + '」的权重'
                    : heat
                      ? '点击单元格，追踪对应的点积计算'
                      : '点击词元，查看它与其他词元的注意力权重'}
            </span>
            {(row >= 0 || col >= 0) && (
              <button
                className="accent"
                onClick={() => {
                  setStep(0)
                  column(-1)
                  setPlaying(false)
                  setHover(null)
                }}
              >
                显示全部
              </button>
            )}
            <span className="at-legend">
              弱<i className={heat ? 'heat' : ''} />强
            </span>
          </div>
        </div>
        {React.cloneElement(player, {
          setStep: (s) => {
            column(-1)
            setStep(s)
          },
        })}
      </section>
      <section className="panel at-edit">
        <div className="at-head">
          <h2 className="panel-title">
            <Table2 size={18} />
            QKV 矩阵 <small>点击单元格编辑数值</small>
          </h2>
          <div className="row">
            <label className="row">
              示例序列
              <select
                aria-label="示例序列"
                value={eg}
                onChange={(e) => {
                  example(+e.target.value)
                  setStep(0)
                  column(-1)
                  setPlaying(false)
                  setMatrix(seed.map((m) => m.map((r, i) => m[(i + 2 * Number(e.target.value)) % 6])))
                }}
              >
                {examples.map((ex, i) => (
                  <option key={i} value={i}>
                    {ex.join(' ')}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="at-matrices">
          {matrix.map((m, k) => (
            <div key={k} style={{ '--c': [colors[0], colors[1], colors[2]][k] }}>
              <div className="at-name">
                <b>{'QKV'[k]}</b>
                {names[k]}矩阵<span>6 × 4</span>
              </div>
              <Matrix
                labels={tokens}
                name={'QKV'[k]}
                m={m}
                color={colors[k]}
                selected={k ? col : row}
                select={(i) => focus(k ? [-1, i] : [i, -1])}
                edit={(i, j, x) =>
                  setMatrix((old) =>
                    old.map((block, n) =>
                      k === n
                        ? block.map((r, a) => (a === i ? r.map((v, b) => (j === b ? x : v)) : r))
                        : block,
                    ),
                  )
                }
              />
            </div>
          ))}
        </div>
        <p className="muted small">
          每行代表一个词元，列是向量的 4 个分量。可编辑范围为 −5 到 5，保留 1
          位小数。示例使用手设向量，权重与输出实时计算。
        </p>
      </section>
      <section className="panel">
        <div className="panel-title">
          <SquareFunction size={19} />
          从点积到加权求和
        </div>
        <div className="lab-grid">
          <div className="at-work">
            <div className="row">
              <b>查询</b>
              <select
                aria-label="计算查询"
                value={qi}
                onChange={(e) => {
                  setPlaying(false)
                  setStep(+e.target.value + 1)
                }}
              >
                {tokens.map((t, i) => (
                  <option key={i} value={i}>
                    {t}
                  </option>
                ))}
              </select>
              <ArrowRight size={16} />
              <b>键</b>
              <select
                aria-label="计算键"
                value={kj}
                onChange={(e) => {
                  setPlaying(false)
                  setStep(qi + 1)
                  column(+e.target.value)
                }}
              >
                {tokens.map((t, i) => (
                  <option key={i} value={i}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <p>①　向量点积与缩放</p>
            <div className="mono">
              <Tex block>{String.raw`\begin{aligned}
              q\cdot k &= ${matrix[0][qi]
                .map((x, d) => String.raw`(${x}\cdot ${matrix[1][kj][d]})`)
                .map((term, d) => (d === 2 ? String.raw`\\&\quad+${term}` : d ? '+' + term : term))
                .join('')}\\
              &=${fmt(raw[qi][kj])}\\[3pt]
              s&=\frac{${fmt(raw[qi][kj])}}{\sqrt{4}}=${fmt(raw[qi][kj] / 2, 3)}
              ${causal && kj > qi ? String.raw`\xrightarrow{\text{掩码}}-\infty` : ''}
              \end{aligned}`}</Tex>
            </div>
            <p>②　按行归一化（Softmax）</p>
            <div className="mono">
              <Tex
                block
              >{String.raw`a=\frac{\exp(${Number.isFinite(scores[qi][kj]) ? fmt(scores[qi][kj], 3) : String.raw`-\infty`})}
              {${denominator < 0.01 || denominator > 1e5 ? denominator.toExponential(4).replace(/e\+?(-?\d+)/, String.raw`\times10^{$1}`) : fmt(denominator, 3)}}
              \approx ${fmt(100 * weights[qi][kj], 1)}\%`}</Tex>
            </div>
            <div className="at-bars">
              {weights[qi].map((p, j) => (
                <button
                  key={j}
                  onClick={() => {
                    setStep(qi + 1)
                    setPlaying(false)
                    column(j)
                  }}
                >
                  <i
                    style={{
                      height: Math.max(1, (70 * p) / Math.max(...weights[qi])),
                      background: colors[j],
                    }}
                  />
                  {tokens[j]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ marginBottom: 12 }}>
              ③　用权重对值矩阵求加权和　
              <span className="accent">
                <Tex>{String.raw`O=AV`}</Tex>
              </span>
            </p>
            <Matrix
              name="O"
              labels={tokens}
              m={output}
              selected={qi}
              color={colors[2]}
              select={(i) => {
                setPlaying(false)
                setStep(i + 1)
              }}
            />
            <div className="note" style={{ marginTop: 14 }}>
              只改 V 时，连线会保持不变。观察「{tokens[qi]}」的输出向量如何随 V 改变。
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
const sampleTokens = ['我', '喜欢', '学习']
function Projection({ step, setStep, setPlaying }) {
  const [input, change] = useState(E.slice(0, 3))
  const [w, update] = useState([Wq, Wk, Wv])
  const [col, select] = useState(0)
  const type = Math.floor(step / 3),
    row = step % 3
  const name = 'QKV'[type],
    color = colors[type]
  const outputs = w.map((weight) => matmul(input, weight))
  const result = attend(outputs)
  const replace = (m, i, j, x) => m.map((r, k) => (i === k ? r.map((v, l) => (j === l ? x : v)) : r))
  function seek(n) {
    setPlaying(false)
    setStep(n)
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between" style={{ marginBottom: 18 }}>
          <div className="row">
            <Table2 className="accent" size={18} />
            <b>从一个输入生成三种表示</b>
          </div>
          <div className="row">
            {names.map((n, i) => (
              <button
                key={i}
                className={'btn ' + (type === i ? 'active' : '')}
                onClick={() => seek(i * 3 + row)}
              >
                {'QKV'[i]} · {n}
              </button>
            ))}
          </div>
        </div>
        <div className="pr-product" style={{ '--c': color }}>
          <div>
            <div className="at-name">
              输入 X<span>3 × 4</span>
            </div>
            <Matrix
              name="X"
              m={input}
              labels={sampleTokens}
              color={colors[5]}
              selected={row}
              select={(i) => seek(type * 3 + i)}
              edit={(i, j, x) => change(replace(input, i, j, x))}
            />
          </div>
          <strong>×</strong>
          <div>
            <div className="at-name">
              投影权重 W{name}
              <span>4 × 4</span>
            </div>
            <Matrix
              name={'W' + name}
              m={w[type]}
              labels={['1', '2', '3', '4']}
              color={color}
              edit={(i, j, x) => update(w.map((m, k) => (k === type ? replace(m, i, j, x) : m)))}
            />
          </div>
          <strong>=</strong>
          <div>
            <div className="at-name">
              <b>{name}</b>
              {names[type]}矩阵<span>3 × 4</span>
            </div>
            <Matrix
              name={name}
              m={outputs[type]}
              labels={sampleTokens}
              color={color}
              selected={row}
              select={(i) => seek(type * 3 + i)}
            />
          </div>
        </div>
        <div className="row between" style={{ margin: '25px 0 16px' }}>
          <b>
            「{sampleTokens[row]}」的第 {col + 1} 个分量
          </b>
          <div className="row">
            {[0, 1, 2, 3].map((i) => (
              <button key={i} onClick={() => select(i)} className={'btn ' + (i === col ? 'active' : '')}>
                第 {i + 1} 列
              </button>
            ))}
          </div>
        </div>
        <div className="pr-terms">
          {input[row].map((x, i) => (
            <div key={i} className="mono">
              <span>
                {fmt(x, 1)} × {fmt(w[type][i][col], 1)}
              </span>
              <b style={{ color }}>{fmt(x * w[type][i][col])}</b>
            </div>
          ))}
          <div className="mono">
            <span>求和</span>
            <b>{fmt(outputs[type][row][col])}</b>
          </div>
        </div>
        <Tex
          block
        >{String.raw`${name}_{${row + 1},${col + 1}} = \sum_{k=1}^4 X_{${row + 1},k}\,(W_{${name}})_{k,${col + 1}}=${fmt(outputs[type][row][col])}`}</Tex>
        <p className="muted small" style={{ marginTop: 14 }}>
          点击词元切换输入行，点击数字修改输入和权重（−5 到 5）。对每个位置重复使用同一个权重矩阵。
        </p>
      </section>
      <section className="panel">
        <div className="panel-title">
          <Network size={18} />
          三个投影的下游影响
        </div>
        <div className="lab-grid">
          <div>
            <div className="at-name">
              注意力权重 A<span>3 × 3</span>
            </div>
            <Matrix
              m={result.weights}
              labels={sampleTokens}
              color={colors[0]}
              selected={row}
              cols={sampleTokens}
            />
          </div>
          <div>
            <div className="at-name">
              聚合向量 AV<span>3 × 4</span>
            </div>
            <Matrix
              m={result.output}
              labels={sampleTokens}
              color={colors[2]}
              selected={row}
              cols={['1', '2', '3', '4']}
            />
          </div>
        </div>
        <div className="note" style={{ marginTop: 16 }}>
          这里使用双向注意力。试着改动 WQ 和 WV，看看哪一次改变了注意力权重。显示值经过四舍五入。
        </div>
      </section>
    </div>
  )
}

const vocab = ['晴天', '雨天', '多云', '下雪', '刮风']
function Probability({ step, setStep, setPlaying }) {
  const [scores, update] = useState([2.4, 1.3, 0.5, -0.2, -1.1]),
    [shift, offset] = useState(0)
  const z = scores.map((x) => x + shift)
  const p = normalize(z),
    max = Math.max(...z)
  const e = z.map((x) => Math.exp(x - max)),
    total = e.reduce((s, x) => s + x, 0)
  function choose(i) {
    setPlaying(false)
    setStep(i)
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <h2 className="panel-title" style={{ margin: 0 }}>
            <ChartNoAxesColumn size={18} />
            明天的天气是<span className="badge">下一个词元</span>
          </h2>
          <button className="btn" onClick={() => update(scores.map(() => 0))}>
            设为等分
          </button>
        </div>
        <div className="pr-probs">
          <div className="pr-label">
            <span>候选词</span>
            <span>原始分数 z</span>
            <span>减去最大值</span>
            <span>指数权重</span>
            <span>预测概率</span>
          </div>
          {vocab.map((word, i) => (
            <div key={i} className={step === i ? 'active' : ''} style={{ '--c': colors[i] }}>
              <button onClick={() => choose(i)}>{word}</button>
              <label className="mono">
                <input
                  aria-label={word + ' 分数'}
                  type="range"
                  min={-5}
                  max={5}
                  step=".1"
                  value={scores[i]}
                  onChange={(ev) => {
                    choose(i)
                    update(scores.map((a, j) => (i === j ? Number(ev.target.value) : a)))
                  }}
                />
                {fmt(z[i], 1)}
              </label>
              <span>{fmt(z[i] - max, 1)}</span>
              <span>{fmt(e[i], 4)}</span>
              <button onClick={() => choose(i)}>
                <i style={{ width: 100 * p[i] + '%' }} />
                {pc(p[i])}
              </button>
            </div>
          ))}
        </div>
        <div className="note">
          「{vocab[step]}」的概率　
          <Tex>{String.raw`\displaystyle \frac{\exp(${fmt(z[step] - max, 1)})}{${fmt(total, 4)}}\approx ${fmt(100 * p[step], 1)}\%`}</Tex>
        </div>
      </section>
      <section className="panel">
        <div className="row between">
          <b>给每个分数同时加上 {shift}</b>
          <div className="row">
            {[-1000, 0, 1000].map((x) => (
              <button key={x} className={'btn ' + (shift === x ? 'active' : '')} onClick={() => offset(x)}>
                {x > 0 ? '+' : ''}
                {x}
              </button>
            ))}
          </div>
        </div>
        <div className="lab-grid" style={{ margin: '21px 0' }}>
          {[false, true].map((stable) => {
            const a = stable ? e : z.map((x) => Math.exp(x)),
              sum = a.reduce((s, x) => s + x, 0)
            return (
              <div key={String(stable)} className="note" style={{ background: 'var(--soft)' }}>
                <b>{stable ? '稳定计算 · 先减最大值' : '直接计算 · 先取指数'}</b>
                <p>指数和　{sum === Infinity ? '∞（上溢）' : sum === 0 ? '0（下溢）' : fmt(sum, 4)}</p>
                <b style={{ color: sum === 0 || sum === Infinity ? 'var(--red)' : 'var(--green)' }}>
                  {vocab[step]}　{sum === 0 || sum === Infinity ? '无法归一化' : pc(a[step] / sum)}
                </b>
              </div>
            )
          })}
        </div>
        <p className="muted">
          所有分数同时平移不会改变概率比。试试加上 1000，观察浏览器中浮点数的表示范围如何影响结果。
        </p>
      </section>
    </div>
  )
}

export default [
  {
    id: 'attention',
    group: 3,
    title: '自注意力机制',
    en: 'Self-Attention',
    desc: '探索序列中的每个词元如何分配权重，聚合上下文信息。',
    tags: ['QKV', '因果掩码', '注意力矩阵', 'causal mask', 'heatmap', '缩放点积'],
    steps: ['全部', '查询 1', '查询 2', '查询 3', '查询 4', '查询 5', '查询 6'],
    Component: Attention,
    theory:
      '把每个词元（Token）同时当作提问者和信息源。查询向量 Q 表示它想找什么，键向量 K 表示它能匹配什么，值向量 V 携带实际传递的信息。三个矩阵来自同一序列，所以称作自注意力。\n\n连线的颜色来自查询，越粗表示分给该键的权重越高。播放会逐行聚焦，实际计算各行可以并行。默认显示双向注意力，切换因果掩码可模拟自回归解码器，禁止访问未来位置。\n\n试着将查询矩阵的一行全部改为 0。所有可见位置会得到相同权重。',
    formula: String.raw`\begin{aligned}
  S&=\frac{QK^\top}{\sqrt{d_k}}+M,\qquad d_k=4\\[5pt]
  M_{ij}&=\begin{cases}-\infty & \text{位置被遮挡}\\0 & \text{其余位置}\end{cases}\\[5pt]
  A_{ij}&=\frac{\exp(S_{ij})}{\sum_{\ell=1}^6\exp(S_{i\ell})},\qquad A\in\mathbb R^{6\times6}\\[5pt]
  O&=AV\in\mathbb R^{6\times4}
\end{aligned}`,
    pitfall:
      '注意力权重按查询逐行归一化。点击下排的键时看到的是一列，它的总和无需等于 1。权重也不能直接当作因果解释。',
    code: 'scores = Q @ K.T / (Q.size(-1) ** 0.5)\nif causal:\n    future = torch.ones_like(scores).bool().triu(1)\n    scores = scores.masked_fill(future, -torch.inf)\nA = scores.softmax(dim=-1)\noutput = A @ V',
  },
  {
    id: 'qkv',
    group: 3,
    title: 'QKV 线性投影',
    en: 'Linear Projection',
    desc: '从相同的输入向量出发，逐行计算查询、键和值，追踪每个分量的来源。',
    tags: ['矩阵乘法', '张量维度变化', 'Query', 'Key', 'Value', 'QKV'],
    Component: Projection,
    steps: names.flatMap((n) => sampleTokens.map((t) => n + '向量 · ' + t)),
    theory:
      '查询（Query）、键（Key）和值（Value）来自三组可学习的线性映射。查询和键共同决定信息如何分配，值携带要聚合的内容。这里省略偏置、归一化和位置编码。\n把输入的一行改为 0，观察三个投影的对应行。再改权重矩阵的一列，比较哪些位置会受影响。',
    formula: String.raw`\begin{aligned}
  X&\in\mathbb R^{3\times 4},\quad W_Q,W_K,W_V\in\mathbb R^{4\times4}\\[5pt]
  Q&=XW_Q,\quad K=XW_K,\quad V=XW_V\\[5pt]
  Q_{ij}&=\sum_{k=1}^{4} X_{ik}(W_Q)_{kj}
\end{aligned}`,
    pitfall: '矩阵乘法沿通道维求和。线性投影本身不会混合不同词元的信息，跨位置的信息交流发生在注意力聚合时。',
    code: 'Q = X @ Wq\nK = X @ Wk\nV = X @ Wv\nA = (Q @ K.T / 2).softmax(-1)\noutput = A @ V',
  },
  {
    id: 'softmax',
    group: 3,
    title: 'Logits 与 Softmax',
    en: 'From Scores to Probabilities',
    desc: '将未归一化分数（Logits）映射到概率分布，观察指数归一化（Softmax）的数值稳定性。',
    tags: ['预测概率', '输出层', '溢出', '归一化', '数值稳定性'],
    steps: vocab.map((t) => '候选 · ' + t),
    Component: Probability,
    theory:
      '模型最后的线性层为词表中的每个候选输出一个实数分数。取指数让结果恒正，除以总和便得到概率。两个候选的概率比仅取决于分数之差。\n把五个分数设为相同值，然后只调高一个分数，其余概率会怎样变化？',
    formula: String.raw`\begin{aligned}
  m&=\max_j z_j\\[5pt]
  p_i&=\frac{e^{z_i-m}}{\sum_j e^{z_j-m}}\\[5pt]
  \frac{p_i}{p_j}&=e^{z_i-z_j}
\end{aligned}`,
    pitfall: '负分数也可以有很大的预测概率。把所有分数同时增加相同的常量不会提升模型的置信度。',
    code: 'shifted = logits - logits.max()\nweights = shifted.exp()\nprobs = weights / weights.sum()',
  },
]
