import { Tex } from '../Tex.jsx'
import React, { useState } from 'react'
import { ArrowRight, ArrowRightLeft, ChartNoAxesColumn, GitFork, Network, Workflow } from 'lucide-react'
import {
  E,
  Wq,
  Wk,
  Wv,
  Wo,
  Wup,
  Wdown,
  transpose,
  vocabulary,
  decode,
  rms,
  frequency,
  rotate,
  dot,
  router,
  experts,
  route,
} from './architecture.js'
import './architecture.css'

const num = (x, places = 3) => (x === -Infinity ? '−∞' : Number(x.toFixed(places)).toString())
const vector = (row, places = 3) => '[' + row.map((x) => num(x, places)).join(', ') + ']'
const pct = (x) => (x * 100).toFixed(1) + '%'
const shape = (m) => m.length + ' × ' + m[0].length
const ink = (name) => 'var(--' + name + ')'
const tint = (name, strength = 9) => 'color-mix(in srgb, ' + ink(name) + ' ' + strength + '%, var(--panel))'

function Matrix({ m, rows, cols, sel, onSelect, color = 'accent' }) {
  const max = Math.max(0.001, ...m.flat().filter(Number.isFinite).map(Math.abs))
  const Cell = onSelect ? 'button' : 'span'
  return (
    <div className="scroll-x ax-matrix">
      <table>
        {cols && (
          <thead>
            <tr>
              {rows && <th />}
              {cols.map((name, j) => (
                <th key={j}>{name}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {m.map((row, i) => (
            <tr key={i}>
              {rows && <th>{rows[i]}</th>}
              {row.map((v, j) => {
                const selected = sel?.[0] === i && sel?.[1] === j
                const hue = v < 0 ? 'orange' : color
                return (
                  <td key={j}>
                    <Cell
                      aria-label={onSelect ? `第 ${i + 1} 行第 ${j + 1} 列 ${num(v, 6)}` : undefined}
                      aria-pressed={onSelect ? selected : undefined}
                      title={num(v, 8)}
                      onClick={onSelect && (() => onSelect([i, j]))}
                      style={{
                        background: Number.isFinite(v) ? tint(hue, 4 + Math.abs(v / max) * 33) : ink('soft'),
                      }}
                    >
                      {num(v, 2)}
                    </Cell>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Weight({ label, m, rows }) {
  return (
    <div>
      <div className="small muted">
        {label} · <span className="mono">{shape(m)}</span>
      </div>
      <Matrix m={m} rows={rows} />
    </div>
  )
}

// [tensor, compact name, stage, expression, explanation, center x, row, width, color]
const nodes = [
  [
    'x',
    '词嵌入',
    'Embedding · 词嵌入',
    String.raw`X=E[\mathrm{ids}]`,
    '用词元编号查找嵌入表 E（6 × 4）。相同词元在不同位置会取到相同的初始向量。',
    126,
    0,
    174,
    'blue',
  ],
  [
    'n1',
    'RMSNorm ①',
    'RMSNorm · 均方根归一化',
    String.raw`N_1=\frac{X}{\sqrt{\operatorname{mean}_{\rm row}(X^2)+\epsilon}}`,
    '对每行的 4 个特征求均方根，稳定进入注意力层的尺度。此处增益为 1，ε = 10⁻⁵。',
    126,
    1,
    174,
    'blue',
  ],
  [
    'q',
    'Q 查询',
    'Query · 查询向量',
    String.raw`Q=N_1 W_Q`,
    '每个位置用查询向量描述它希望从上下文中检索什么。',
    56,
    2,
    67,
    'accent',
  ],
  [
    'k',
    'K 键',
    'Key · 键向量',
    String.raw`K=N_1 W_K`,
    '每个位置生成一个键，供其他位置的查询向量匹配。',
    131,
    2,
    67,
    'accent',
  ],
  [
    'v',
    'V 值',
    'Value · 值向量',
    String.raw`V=N_1 W_V`,
    '值向量携带要传递的内容。这个解码器只旋转查询和键，值向量直接传给加权求和节点。',
    206,
    2,
    67,
    'accent',
  ],
  [
    'qr',
    '旋转 Q',
    'RoPE · 旋转查询',
    String.raw`Q'_i=Q_i R(i)^\top`,
    '每行按相邻两维分组，以该词元的位置决定旋转角度。位置从 0 开始。',
    56,
    3,
    67,
    'accent',
  ],
  [
    'kr',
    '旋转 K',
    'RoPE · 旋转键',
    String.raw`K'_j=K_j R(j)^\top`,
    '对键使用与查询相同的旋转规则。旋转后两者的点积可以感知相对距离。',
    131,
    3,
    67,
    'accent',
  ],
  [
    'scores',
    '因果分数',
    '缩放点积与因果掩码',
    String.raw`S=\frac{Q'(K')^\top}{\sqrt 4}+M`,
    '第 i 行只能读取当前和之前的键。将未来位置填为负无穷，它们在归一化后权重为零。',
    94,
    4,
    140,
    'accent',
  ],
  [
    'a',
    '注意力权重',
    'Softmax · 注意力权重',
    String.raw`A=\operatorname{softmax}_{\rm row}(S)`,
    '对每行独立做指数归一化，权重之和为 1。行对应查询，列对应键。',
    94,
    5,
    140,
    'accent',
  ],
  [
    'z',
    '加权求和',
    '聚合上下文',
    String.raw`Z=A V`,
    '沿序列维度，用这一行权重混合各词元的值向量，得到该位置的上下文。',
    126,
    6,
    155,
    'accent',
  ],
  [
    'o',
    '输出投影',
    '注意力输出投影',
    String.raw`O=Z W_O`,
    '把注意力聚合的特征投影回隐藏空间，为下一步逐元素相加做准备。',
    126,
    7,
    174,
    'accent',
  ],
  [
    'h',
    '⊕  残差 ①',
    '第一条残差连接',
    String.raw`H=X+O`,
    '绕过注意力层的路径保留了输入，注意力只需学习对原表示的修正。',
    126,
    8,
    174,
    'orange',
  ],
  [
    'n2',
    'RMSNorm ②',
    '前馈层输入归一化',
    String.raw`N_2=\frac{H}{\sqrt{\operatorname{mean}_{\rm row}(H^2)+\epsilon}}`,
    '再次按行缩放。归一化操作位于分支内部，旁路仍传递未缩放的 H。',
    370,
    0,
    178,
    'blue',
  ],
  [
    'up',
    '前馈升维',
    'FFN · 前馈网络升维',
    String.raw`U=N_2 W_{\uparrow}`,
    '用同一组参数独立地把每个词元从 4 维映射到 6 维。这里不会混合不同位置。',
    370,
    1,
    178,
    'green',
  ],
  [
    'activation',
    'ReLU 激活',
    'ReLU · 修正线性激活',
    String.raw`B=\max(U,0)`,
    '负值被截为零。若去掉非线性，两次线性变换就相当于一次矩阵乘法。',
    370,
    2,
    178,
    'green',
  ],
  [
    'f',
    '前馈降维',
    'FFN · 前馈网络降维',
    String.raw`F=B W_{\downarrow}`,
    '将 6 维激活投影回 4 维，才能与旁路的 H 相加。',
    370,
    3,
    178,
    'green',
  ],
  [
    'y',
    '⊕  残差 ②',
    '第二条残差连接',
    String.raw`Y=H+F`,
    '把前馈分支的修正量加回 H，得到这一层解码器的输出。',
    370,
    4,
    178,
    'orange',
  ],
  [
    'n3',
    '最终归一化',
    '输出前的均方根归一化',
    String.raw`N_3=\frac{Y}{\sqrt{\operatorname{mean}_{\rm row}(Y^2)+\epsilon}}`,
    '最后一次按行归一化，控制词表投影的输入幅度。',
    370,
    5.35,
    178,
    'blue',
  ],
  [
    'logits',
    '词表投影',
    'Logits · 词表原始分数',
    String.raw`L=N_3 E^\top`,
    '输出层复用输入嵌入权重。每行与全部 6 个词向量做点积，获得下一个词元的候选分数。',
    370,
    6.67,
    178,
    'blue',
  ],
  [
    'p',
    '预测概率',
    'Softmax · 下一个词元分布',
    String.raw`P=\operatorname{softmax}_{\rm row}(L)`,
    '每一行预测该行之后的词元。最后一行给出整个输入序列的续写分布。',
    370,
    8,
    178,
    'blue',
  ],
]
const index = Object.fromEntries(nodes.map(([id], i) => [id, i]))
const yOf = (row) => 28 + 58 * row
const matrixInputs = {
  q: ['n1', 'Wq', Wq],
  k: ['n1', 'Wk', Wk],
  v: ['n1', 'Wv', Wv],
  o: ['z', 'Wo', Wo],
  up: ['n2', 'W↑', Wup],
  f: ['activation', 'W↓', Wdown],
  logits: ['n3', 'Eᵀ', transpose(E)],
}
const disabledBy = {
  n1: 'norm',
  n2: 'norm',
  n3: 'norm',
  qr: 'rotary',
  kr: 'rotary',
  h: 'residual',
  y: 'residual',
}
const isOff = (id, opts) => !!disabledBy[id] && !opts[disabledBy[id]]

function Graph({ step, select, opts }) {
  const current = nodes[step][0]
  const edges = []
  function wire(from, to, path, skip = false) {
    const [, , , , , x0, r0] = nodes[index[from]]
    const [, , , , , x1, r1] = nodes[index[to]]
    const active = current === to && (!skip || opts.residual)
    edges.push(
      <path
        key={from + to}
        d={path || `M${x0} ${yOf(r0) + 18} L${x1} ${yOf(r1) - 19}`}
        className={active ? 'ax-pulse' : undefined}
        markerEnd={active ? 'url(#ax-arrow-on)' : 'url(#ax-arrow)'}
        opacity={skip && !opts.residual ? 0.2 : 1}
        stroke={active ? ink('accent') : tint('muted', 55)}
        strokeWidth={active ? 2.8 : 1.6}
        fill="none"
        strokeLinejoin="round"
      />,
    )
  }
  function chain(...ids) {
    ids.slice(1).forEach((to, i) => wire(ids[i], to))
  }
  chain('x', 'n1')
  wire('n1', 'q', 'M56 104 V125')
  wire('n1', 'k', 'M131 104 V125')
  wire('n1', 'v', 'M206 104 V125')
  chain('q', 'qr')
  chain('k', 'kr')
  wire('qr', 'scores', 'M56 220 V241')
  wire('kr', 'scores', 'M131 220 V241')
  wire('v', 'z', 'M206 162 V335 Q206 345 196 345 H181 V357')
  wire('a', 'z', 'M94 336 V357')
  chain('scores', 'a')
  chain('z', 'o', 'h')
  wire('x', 'h', 'M39 28 H18 Q8 28 8 38 V482 Q8 492 18 492 H38', true)
  wire('h', 'n2', 'M213 492 H239 Q253 492 253 478 V42 Q253 28 267 28 H280')
  wire('h', 'y', 'M253 42 V16 Q253 4 265 4 H469 Q484 4 484 19 V246 Q484 260 470 260 H460', true)
  chain('n2', 'up', 'activation', 'f', 'y', 'n3', 'logits', 'p')
  return (
    <svg className="ax-graph" viewBox="0 0 498 520" aria-label="可交互的解码器计算图">
      <defs>
        {[false, true].map((on) => (
          <marker
            key={String(on)}
            id={on ? 'ax-arrow-on' : 'ax-arrow'}
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3.5"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path d="M0 0 L7 3.5 L0 7Z" fill={on ? ink('accent') : tint('muted', 60)} />
          </marker>
        ))}
      </defs>
      {edges}
      {nodes.map(([id, label, title, , , x, row, w, color], i) => {
        const active = current === id
        const disabled = isOff(id, opts)
        const choose = () => select(i)
        return (
          <g
            key={id}
            transform={`translate(${x} ${yOf(row)})`}
            role="button"
            aria-label={title}
            aria-pressed={active}
            className="ax-node"
            tabIndex={0}
            onClick={choose}
            onKeyDown={(e) => {
              if ([' ', 'Enter'].includes(e.key)) {
                e.preventDefault()
                choose()
              }
            }}
          >
            <rect
              x={-w / 2}
              y={-18}
              width={w}
              height="36"
              rx="9"
              stroke={active ? ink('accent') : tint(color, 42)}
              strokeDasharray={disabled ? '4 3' : undefined}
              fill={active ? ink('accent') : disabled ? ink('soft') : tint(color)}
            />
            <text
              textAnchor="middle"
              dy="5.5"
              fontSize={w < 70 ? 15 : 16}
              fontWeight="600"
              fill={active ? '#fff' : disabled ? ink('muted') : ink('text')}
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function unpack(id, t, i, j, ids, opts) {
  const texNum = (x, places = 5) => (x === -Infinity ? String.raw`-\infty` : num(x, places))
  const entry = `[${i},${j}]`
  const value = texNum(t[id][i][j], 6)
  if (isOff(id, opts)) return String.raw`${entry} = ${value}\quad\text{已旁路}`
  const pair = j >> 1
  const showDot = (left, right, scaled = false) => {
    const terms = left.map((x, k) => String.raw`(${num(x)}\cdot ${num(right[k])})`)
    const lines = []
    for (let k = 0; k < terms.length; k += 2) lines.push(terms.slice(k, k + 2).join('+'))
    const product = lines.join(String.raw`\\&\quad +`)
    return scaled ? String.raw`\frac{1}{2}\left[\begin{aligned}&${product}\end{aligned}\right]` : product
  }
  function expression() {
    if (matrixInputs[id]) {
      const [src, , weight] = matrixInputs[id]
      return showDot(t[src][i], transpose(weight)[j])
    }
    if (id === 'x') return `E_{${ids[i]},${j}}`
    if (id === 'scores')
      return i < j ? String.raw`-\infty\quad\text{未来位置被遮蔽}` : showDot(t.qr[i], t.kr[j], true)
    if (id === 'z') return showDot(t.a[i], transpose(t.v)[j])
    if (id === 'activation') return String.raw`\max(${num(t.up[i][j], 5)},0)`
    if (id === 'h' || id === 'y') {
      const [a, b] = id === 'h' ? [t.x, t.o] : [t.h, t.f]
      return `${num(a[i][j], 5)} + (${num(b[i][j], 5)})`
    }
    if (id === 'a' || id === 'p') {
      const row = (id === 'a' ? t.scores : t.logits)[i]
      return String.raw`\frac{\exp(${texNum(row[j])})}{${num(
        row.reduce((s, v) => s + Math.exp(v), 0),
        5,
      )}}`
    }
    if (id === 'qr' || id === 'kr') {
      const [x, y] = (id === 'qr' ? t.q : t.k)[i].slice(2 * pair)
      const angle = num(i * frequency(pair))
      return String.raw`${num(x)} ${j % 2 ? '\\sin' : '\\cos'}(${angle}) ${j % 2 ? '+' : '-'} (${num(y)}) ${j % 2 ? '\\cos' : '\\sin'}(${angle})`
    }
    const row = { n1: t.x, n2: t.h, n3: t.y }[id][i]
    return String.raw`\frac{${num(row[j], 5)}}{${num(rms(row), 5)}}`
  }
  if (id === 'scores' && i < j) return String.raw`${entry}=${expression()}`
  return String.raw`\begin{aligned}${entry}&\approx ${expression()}\\&\approx ${value}\end{aligned}`
}

function TensorInspector({ step, t, ids, opts, go }) {
  const [id, , title, formula, desc, , , , color] = nodes[step]
  const [cell, setCell] = useState([3, 0])
  const words = ids.map((i) => vocabulary[i])
  const cols = ['a', 'scores'].includes(id)
    ? words
    : ['p', 'logits'].includes(id)
      ? vocabulary
      : t[id][0].map((_, j) => j)
  const off = isOff(id, opts)
  return (
    <div className="ax-inspector">
      <div className="panel-title row between">
        <span>{title}</span>
        <span className="badge mono">{shape(t[id])}</span>
      </div>
      <div className="ax-equation mono" style={{ background: tint(color) }}>
        {off ? '已关闭 · 直接传递输入' : <Tex block>{formula}</Tex>}
      </div>
      <p>{off ? '该节点显示跳过此操作后的数值。重新勾选开关，即可对比变化。' : desc}</p>
      <Matrix m={t[id]} rows={words} cols={cols} sel={cell} onSelect={setCell} color="accent" />
      <div className="small muted row between">
        <span>点选格子查看计算 · 索引从 0 开始</span>
        <span>
          <b className="accent">■</b> 正值　<b style={{ color: ink('orange') }}>■</b> 负值
        </span>
      </div>
      <div className="ax-equation mono">
        <Tex block>{unpack(id, t, ...cell, ids, opts)}</Tex>
      </div>
      {id === 'x' && <Weight label="嵌入表 E" m={E} rows={vocabulary} />}
      {matrixInputs[id] && <Weight label={'权重 ' + matrixInputs[id][1]} m={matrixInputs[id][2]} />}
      {['qr', 'kr'].includes(id) && (
        <button className="btn" onClick={() => go('rope')}>
          探索旋转位置编码 <ArrowRight size={15} />
        </button>
      )}
      {id === 'f' && (
        <button className="btn" onClick={() => go('moe')}>
          把前馈层换成混合专家 <ArrowRight size={15} />
        </button>
      )}
    </div>
  )
}

function Decoder({ step, setStep, setPlaying, go }) {
  const [ids, setIds] = useState([0, 1, 3, 4])
  const [opts, setOpts] = useState({ norm: true, rotary: true, residual: true })
  const t = decode(ids, opts)
  const base = decode(ids).p.at(-1)
  const p = t.p.at(-1)
  function select(i) {
    setPlaying(false)
    setStep(i)
  }
  return (
    <div className="lab-stack ax-root">
      <section className="panel">
        <div className="row between ax-controls">
          <div className="row">
            <strong>输入序列</strong>
            {ids.map((id, i) => (
              <select
                key={i}
                aria-label={'词元 ' + (i + 1)}
                value={id}
                onChange={(e) => setIds(ids.map((v, j) => (j === i ? +e.target.value : v)))}
              >
                {vocabulary.map((s, j) => (
                  <option key={j} value={j}>
                    {s}
                  </option>
                ))}
              </select>
            ))}
          </div>
          <div className="row">
            {[
              ['norm', '均方根归一化'],
              ['rotary', '旋转位置编码'],
              ['residual', '残差连接'],
            ].map(([key, label]) => (
              <label className="ax-check" key={key}>
                <input
                  type="checkbox"
                  checked={opts[key]}
                  onChange={() => setOpts({ ...opts, [key]: !opts[key] })}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="ax-columns">
          <div>
            <div className="panel-title row between">
              <span className="row">
                <Workflow size={17} />
                解码器计算图
              </span>
              <span className="small muted">单层 · 单头 · 点击节点</span>
            </div>
            <Graph step={step} opts={opts} select={select} />
            <div className="small muted ax-caption">
              输入编号 <span className="mono">{vector(ids)}</span>　·　实线为计算路径，虚线框表示旁路
            </div>
          </div>
          <TensorInspector key={step} step={step} t={t} opts={opts} ids={ids} go={go} />
        </div>
      </section>
      <section className="panel">
        <div className="panel-title row between">
          <span className="row">
            <ChartNoAxesColumn size={18} />「{ids.map((i) => vocabulary[i]).join('')}」之后
          </span>
          <span className="small muted">手设权重 · 未经训练</span>
        </div>
        <div className="ax-distribution">
          {p.map((v, i) => (
            <div key={i}>
              <div className="row between">
                <b>{vocabulary[i]}</b>
                <span className="mono accent">{pct(v)}</span>
              </div>
              <div className="ax-track">
                <div style={{ width: pct(v) }} />
                <span style={{ left: pct(base[i]) }} />
              </div>
              <div className="muted small">全开 {pct(base[i])}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const q = [1, 0],
  k = [0.8, 0.6]
function RotationPlot({ m, n, w, shift }) {
  const a = (m + shift) * w,
    b = (n + shift) * w
  const rq = rotate(q, a),
    rk = rotate(k, b)
  const phi = Math.atan2(k[1], k[0])
  const d = Math.atan2(Math.sin(b + phi - a), Math.cos(b + phi - a))
  const xy = (angle, r) => [r * Math.cos(angle), -r * Math.sin(angle)].join(' ')
  return (
    <div className="ax-plot">
      <div className="row between">
        <b>{shift === 0 ? '原始位置' : '共同平移 +' + shift}</b>
        <span className="mono small muted">
          m = {m + shift}　n = {n + shift}
        </span>
      </div>
      <svg viewBox="-140 -135 280 270" aria-label="旋转后查询和键的单位圆">
        {[0.5, 1].map((r) => (
          <circle
            key={r}
            r={100 * r}
            fill="none"
            stroke={ink('border')}
            strokeDasharray={r < 1 ? '3 4' : undefined}
          />
        ))}
        {Array.from({ length: 36 }, (_, i) => (
          <path
            key={i}
            d={`M${xy((i * Math.PI) / 18, 97)} L${xy((i * Math.PI) / 18, 103)}`}
            stroke={ink('border')}
          />
        ))}
        <path d="M-114 0H114 M0 -114 V114" stroke={ink('line')} />
        <g className="ax-spin" style={{ transform: `rotate(${-a}rad)` }}>
          <path d={`M0 0 L56 0 A56 56 0 0 ${d < 0 ? 1 : 0} ${xy(d, 56)} Z`} fill={tint('accent', 14)} />
          <path
            d={`M56 0 A56 56 0 0 ${d < 0 ? 1 : 0} ${xy(d, 56)}`}
            stroke={ink('accent')}
            strokeWidth="1.4"
            fill="none"
          />
        </g>
        {[
          [a, 'accent', 'Q'],
          [b + phi, 'green', 'K'],
        ].map(([angle, hue, key]) => (
          <g className="ax-spin" key={key} style={{ transform: `rotate(${-angle}rad)` }} fill={ink(hue)}>
            <path d="M0 0H90" stroke={ink(hue)} strokeWidth="3" strokeLinecap="round" />
            <path d="M87 -5L101 0L87 5Z" />
            <g transform={`translate(${key === 'Q' ? 119 : 81} ${key === 'Q' ? 0 : -13})`}>
              <text
                className="ax-spin"
                style={{ transform: `rotate(${angle}rad)` }}
                textAnchor="middle"
                dy="5"
                fontWeight="bold"
                fontSize="14"
              >
                {key}′
              </text>
            </g>
          </g>
        ))}
        <circle r="3.8" fill={ink('text')} />
      </svg>
      <div className="ax-vectors mono">
        <span className="accent">
          <Tex>{String.raw`Q'=${vector(rq)}`}</Tex>
        </span>
        <span style={{ color: ink('green') }}>
          <Tex>{String.raw`K'=${vector(rk)}`}</Tex>
        </span>
      </div>
      <div className="ax-equation row between">
        <span>
          点积 <Tex>{String.raw`Q'\cdot K'`}</Tex>
        </span>
        <b className="mono">{num(dot(rq, rk), 6)}</b>
      </div>
    </div>
  )
}

function Slider({ label, min = 0, max = 20, step = 1, value, set }) {
  return (
    <label className="ax-slider">
      <span className="row between">
        {label}
        <b className="mono accent">{value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  )
}

function Rotary({ step }) {
  const [m, setM] = useState(3),
    [n, setN] = useState(1)
  const [pair, setPair] = useState(0)
  const w = frequency(pair)
  const addPe = ([x, y], pos) => [x + Math.sin(w * pos), y + Math.cos(w * pos)]
  const absolute = (shift) => dot(addPe(q, m + shift), addPe(k, n + shift))
  return (
    <div className="lab-stack ax-root">
      <section className="panel">
        <div className="ax-controls row between">
          <Slider label="查询位置 m" value={m} set={setM} />
          <Slider label="键位置 n" value={n} set={setN} />
          <div className="row">
            {[0, 1].map((i) => (
              <button
                className={'btn' + (i === pair ? ' active' : '')}
                onClick={() => setPair(i)}
                aria-pressed={i === pair}
                key={i}
              >
                第 {i + 1} 对维度 · ω = {frequency(i)}
              </button>
            ))}
          </div>
        </div>
        <div className="ax-columns">
          <RotationPlot m={m} n={n} w={w} shift={0} />
          <RotationPlot m={m} n={n} w={w} shift={step} />
        </div>
        <p className="note">
          播放时两根向量一起旋转。查询 <b className="accent">Q = [1, 0]</b> 和键{' '}
          <b style={{ color: ink('green') }}>K = [0.8, 0.6]</b> 的相对转角增量始终为
          <Tex>{String.raw`(n-m)\,\omega=${num((n - m) * w)}`}</Tex>弧度。两者范数不变，点积也就保持不变。
        </p>
      </section>
      <section className="panel">
        <div className="panel-title">
          <ArrowRightLeft size={17} />
          对照实验 · 绝对位置编码
        </div>
        <p>
          如果给同样的输入直接加上 <Tex>{String.raw`[\sin(p\omega),\cos(p\omega)]`}</Tex>
          ，再做恒等投影，平移后点积通常会改变。
        </p>
        <div className="ax-equation mono row">
          原位置 {num(absolute(0), 5)} <ArrowRight size={15} /> 平移后 {num(absolute(step), 5)}　
          <span className="muted">差值 {num(absolute(step) - absolute(0), 5)}</span>
        </div>
        <span className="small muted">
          这里单独研究位置编码对点积的作用，未施加因果掩码。实际因果层会屏蔽 n &gt; m 的键。
        </span>
      </section>
    </div>
  )
}

const hues = ['blue', 'accent', 'green']
const tokenVectors = [
  [0.6, 0.8],
  [-0.7, 0.2],
  [0.4, -0.6],
  [0.8, 0.1],
  [-0.6, 0.8],
  [0.1, -0.6],
]
function RoutingFlow({ point, r, sel, setSel }) {
  const ys = [51, 170, 289]
  return (
    <svg viewBox="0 0 620 340" className="ax-flow" aria-label="混合专家路由图，点击不同专家查看内部计算">
      {ys.map((y, i) => {
        const weight = r.weights[i]
        const enabled = weight > 0
        const hue = hues[i]
        const width = enabled ? 4 + 18 * weight : 1.6
        const path = `M125 170 C206 170 171 ${y} 245 ${y} M384 ${y} C450 ${y} 420 170 488 170`
        const choose = () => setSel(i)
        return (
          <g key={i}>
            <path
              d={path}
              fill="none"
              stroke={enabled ? tint(hue, 28) : ink('border')}
              strokeWidth={width}
              strokeDasharray={enabled ? undefined : '5 5'}
            />
            {enabled && (
              <path d={path} fill="none" stroke={ink(hue)} strokeWidth={1.7} className="ax-pulse" />
            )}
            <g
              className="ax-node"
              role="button"
              tabIndex={0}
              aria-label={'查看专家 ' + (i + 1)}
              aria-pressed={i === sel}
              onClick={choose}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  choose()
                }
              }}
            >
              <rect
                x="242"
                y={y - 43}
                width="144"
                height="86"
                rx="14"
                fill={enabled ? tint(hue, 10) : ink('soft')}
                stroke={sel === i ? ink(hue) : enabled ? tint(hue, 46) : ink('border')}
                strokeWidth={sel === i ? 2.4 : 1.1}
              />
              <text x="314" y={y - 15} textAnchor="middle" fontWeight="600" fontSize="17" fill={ink('text')}>
                专家 {i + 1}
              </text>
              <text x="314" y={y + 7} textAnchor="middle" fontSize="15" fill={ink('muted')}>
                概率 {pct(r.probs[i])}
              </text>
              <text
                x="314"
                y={y + 29}
                textAnchor="middle"
                fontSize="16"
                fontWeight="600"
                fill={enabled ? ink(hue) : ink('muted')}
              >
                {enabled ? '权重 ' + pct(weight) : '跳过'}
              </text>
            </g>
          </g>
        )
      })}
      {[
        [68, '输入', vector(point), '路由器'],
        [552, '加权和', vector(r.output, 2), '输出'],
      ].map(([cx, label, v, op]) => (
        <g key={label}>
          <rect
            x={cx - 66}
            y="120"
            width="132"
            height="100"
            rx="16"
            stroke={ink('border')}
            fill={ink('panel')}
          />
          <text x={cx} y="148" textAnchor="middle" fill={ink('muted')} fontSize="16">
            {label}
          </text>
          <text x={cx} y="173" textAnchor="middle" fill={ink('text')} fontWeight="600" fontSize="16">
            {v}
          </text>
          <text x={cx} y="202" textAnchor="middle" fill={ink('accent')} fontWeight="600" fontSize="17">
            {op}
          </text>
        </g>
      ))}
    </svg>
  )
}

function Mixture({ step }) {
  const [points, setPoints] = useState(tokenVectors)
  const [top, setTop] = useState(2)
  const [focus, setFocus] = useState(null)
  const batch = points.map((v) => route(v, top))
  const r = batch[step],
    point = points[step]
  const sel = focus ?? r.picks[0]
  const hidden = r.hidden[sel]
  function update(i, v) {
    setPoints(points.map((row, t) => (t === step ? row.map((x, j) => (j === i ? v : x)) : row)))
  }
  return (
    <div className="lab-stack ax-root">
      <section className="panel">
        <div className="row between ax-controls">
          <strong>「{vocabulary[step]}」的输入向量</strong>
          {[0, 1].map((i) => (
            <Slider
              key={i}
              label={'x' + (i ? '₂' : '₁')}
              min={-1}
              max={1}
              step={0.05}
              value={point[i]}
              set={(v) => update(i, v)}
            />
          ))}
          <div className="row">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                className={'btn' + (top === n ? ' active' : '')}
                onClick={() => setTop(n)}
                aria-pressed={top === n}
              >
                选 {n} 个
              </button>
            ))}
          </div>
        </div>
        <div className="ax-columns ax-moe">
          <div>
            <div className="panel-title row between">
              <span className="row">
                <Network size={18} />
                稀疏路由
              </span>
              <span className="small muted">点击专家查看计算</span>
            </div>
            <RoutingFlow point={point} r={r} sel={sel} setSel={setFocus} />
            <div className="ax-equation mono">
              <Tex
                block
              >{String.raw`\begin{aligned}y&\approx ${r.picks.map((i) => String.raw`${num(r.weights[i])}\,${vector(r.outputs[i])}`).join(String.raw`\\&\quad +`)}\\&\approx ${vector(r.output, 5)}\end{aligned}`}</Tex>
            </div>
          </div>
          <div className="ax-inspector">
            <div className="panel-title row between">
              <span>专家 {sel + 1} · 前馈网络</span>
              <button className={'btn' + (focus === null ? ' active' : '')} onClick={() => setFocus(null)}>
                跟随最高分
              </button>
            </div>
            <div className="ax-weightpair">
              <Weight label="升维矩阵 U" m={experts[sel].u} />
              <Weight label="降维矩阵 D" m={experts[sel].d} />
            </div>
            <div className="ax-equation mono">
              {hidden ? (
                <Tex
                  block
                >{String.raw`\begin{aligned}h&=\operatorname{ReLU}(xU)\\&\approx ${vector(hidden)}\\hD&\approx ${vector(r.outputs[sel], 5)}\end{aligned}`}</Tex>
              ) : (
                '未选中该专家，跳过矩阵计算。'
              )}
            </div>
            <p className="small muted">ReLU 将负数置零。改变输入，观察哪些专家会被激活。</p>
          </div>
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <div className="panel-title">
            <GitFork size={18} />
            从分数到权重
          </div>
          <Weight m={router} label="路由矩阵 W" />
          <div className="ax-equation mono">
            <Tex block>{String.raw`\begin{aligned}
              xW&=${vector(r.logits)}\\
              \operatorname{softmax}(xW)&\approx ${vector(r.probs)}\\
              g_{\rm top\,${top}}&\approx ${vector(r.weights)}
            \end{aligned}`}</Tex>
          </div>
          <p className="small muted">
            先用归一化指数函数算出概率。截断后剩余权重之和仍须为 1，同分时优先较小编号。
          </p>
        </section>
        <section className="panel">
          <div className="panel-title">
            <ChartNoAxesColumn size={18} />
            专家负载 · 全部 6 个词元
          </div>
          {experts.map((_, i) => {
            const tokens = vocabulary.filter((_, j) => batch[j].picks.includes(i))
            return (
              <div key={i} className="ax-load">
                <div className="row between">
                  <b>专家 {i + 1}</b>
                  <span className="small muted">
                    {tokens.join(' / ')}　{tokens.length} / 6
                  </span>
                </div>
                <div className="ax-track">
                  <div style={{ background: ink(hues[i]), width: pct(tokens.length / 6) }} />
                </div>
              </div>
            )
          })}
          <p className="small muted">逐个调整输入，让所有词元都选中同一个专家，观察负载失衡。</p>
        </section>
      </div>
    </div>
  )
}

export default [
  {
    id: 'transformer',
    group: 2,
    title: 'Transformer 解码器',
    en: 'Transformer Decoder',
    desc: '沿着单层解码器追踪 4 个词元，从词嵌入到预测概率，点击任意节点查看中间张量。',
    tags: [
      'Embedding',
      '词嵌入',
      '位置编码',
      'RMSNorm',
      '均方根归一化',
      '残差连接',
      'Residual',
      'FFN',
      '前馈网络',
      'ReLU',
      'Logits',
      'Softmax',
      '注意力',
      '前向传播',
      '张量维度',
    ],
    steps: nodes.map((n) => n[2]),
    theory:
      '这是一层预归一化解码器，省略了批次维度。四个位置并行计算，因果掩码保证当前位置看不到后文。注意力跨位置传递信息，前馈网络则独立变换每个位置的特征。\n把最后一个词换掉，检查注意力权重的前三行是否不变。随后关掉残差连接，比较底部概率条和全开时的基准刻度。所有参数均手工设定，仅用于追踪算术。',
    formula: String.raw`\begin{aligned}
  H&=X+\operatorname{Attention}(\operatorname{RMSNorm}(X))\\[5pt]
  Y&=H+\operatorname{ReLU}(\operatorname{RMSNorm}(H)W_{\uparrow})W_{\downarrow}\\[5pt]
  P&=\operatorname{softmax}(\operatorname{RMSNorm}(Y)E^\top)
\end{aligned}`,
    pitfall:
      '均方根归一化按行缩放，不会减去均值。残差路径保留归一化之前的表示。张量展示值经过舍入，实际计算使用完整浮点值。',
    code: `# E 是 6 × 4 的词嵌入表，省略批次轴
def norm(x):
    return x * torch.rsqrt(x.square().mean(-1, keepdim=True) + 1e-5)

x = E[ids]
n = norm(x)
q, k, v = rope(n @ Wq), rope(n @ Wk), n @ Wv
scores = q @ k.T / 2
mask = torch.ones_like(scores, dtype=torch.bool).triu(1)
a = scores.masked_fill(mask, -torch.inf).softmax(-1)
h = x + a @ v @ Wo
y = h + torch.relu(norm(h) @ Wup) @ Wdown
p = (norm(y) @ E.T).softmax(-1)`,
    Component: Decoder,
  },
  {
    id: 'rope',
    group: 2,
    title: '旋转位置编码',
    en: 'Rotary Position Embedding',
    desc: '将查询和键放在单位圆上，观察 RoPE 如何用旋转角度保留相对位置。',
    tags: ['RoPE', '绝对位置编码', '正弦位置编码', '相对位置', '旋转矩阵', '旋转位置嵌入'],
    steps: Array.from({ length: 13 }, (_, i) => '共同平移 ' + i + ' 个位置'),
    initial: 2,
    theory:
      '注意力的点积本身没有距离信息。旋转位置编码把特征分成二维对子，第 i 对以频率 ωᵢ 旋转，位置 p 决定转角 pωᵢ。这里维数 d = 4，基数为 10000，两对维度使用相同的示例向量以便比较。\n选择第二对维度，它每移动一个位置只转 0.01 弧度。尝试保持键不动，改变查询的位置，再播放共同平移。',
    formula: String.raw`\begin{aligned}
  \omega_i&=10\,000^{-2i/d}\\[5pt]
  R(\theta)&=\begin{bmatrix}\cos\theta&-\sin\theta\\ \sin\theta&\cos\theta\end{bmatrix}\\[5pt]
  \big(R(m\omega)q\big)^\top R(n\omega)k&=q^\top R\big((n-m)\omega\big)k
\end{aligned}`,
    pitfall:
      '旋转保持向量长度。共同平移保持点积的前提是旋转前的查询和键保持固定。距离更远也不保证单个维度对的点积更小。',
    code: `# x: [序列长度, 特征维度]，pos 从 0 开始
def rope(x):
    d = x.size(-1)
    pos = torch.arange(len(x), device=x.device)
    i = torch.arange(0, d, 2, device=x.device)
    theta = pos[:, None] * (10000.0 ** (-i / d))
    c, s = theta.cos(), theta.sin()
    a, b = x[:, 0::2], x[:, 1::2]
    return torch.stack((a*c-b*s, a*s+b*c), dim=-1).flatten(-2)`,
    Component: Rotary,
  },
  {
    id: 'moe',
    group: 2,
    title: '混合专家路由',
    en: 'Mixture of Experts',
    desc: '在 MoE（混合专家）层中，为每个词元选择一部分前馈网络，按路由权重合并输出。',
    tags: ['MoE', '混合专家模型', '专家并行', '稀疏激活', 'Router', '负载均衡', 'FFN', 'Top-k'],
    steps: vocabulary.map((word, i) => '词元 ' + (i + 1) + ' · ' + word),
    theory:
      '在稀疏混合专家层里，每个词元先经过小型路由器。这里路由器把二维输入投影成三个分数，取分数最高的 k 个专家。每个专家都是独立的两层前馈网络。\n从选 1 个切换到选 2 个，观察最高分专家的权重变化。选 3 个时所有专家都要参与计算。这里输入为手工设定的隐藏向量，不含负载均衡正则项或容量上限。',
    formula: String.raw`\begin{aligned}
  s&=xW,\qquad I=\operatorname{TopK}(s)\\[5pt]
  g_i&=\frac{\exp(s_i)}{\sum_{j\in I}\exp(s_j)},\quad i\in I\\[5pt]
  y&=\sum_{i\in I}g_i\,\operatorname{ReLU}(xU_i)D_i
\end{aligned}`,
    pitfall:
      '稀疏激活能减少每个词元的专家计算量，模型仍需保存所有专家的权重。路由过度集中也会让部分设备等待。',
    code: `scores = x @ W
ids = torch.argsort(scores, descending=True, stable=True)[:k]
g = scores[ids].softmax(-1)
y = sum(w * (torch.relu(x @ U[i]) @ D[i])
        for w, i in zip(g, ids))`,
    Component: Mixture,
  },
]
