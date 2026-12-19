import { Tex } from '../Tex.jsx'
import React, { useId, useState } from 'react'
import {
  ArrowRight,
  ChartNoAxesCombined,
  GitBranch,
  SlidersHorizontal,
  Sigma,
  ListChecks,
  MessagesSquare,
  Scale,
} from 'lucide-react'
import {
  classification,
  backprop,
  fit,
  sigmoid,
  softplus,
  dpo,
  clipped,
  grpo,
  trainRate,
  valRate,
} from './training.js'
import './training.css'

const f = (v, n = 3) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n)
const pct = (v) => f(100 * v, 1) + '%'
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const V = 'var(--accent)',
  G = 'var(--green)',
  O = 'var(--orange)',
  B = 'var(--blue)'
function Panel({ icon: Icon = ChartNoAxesCombined, title, aside, children }) {
  return (
    <section className="panel tr-panel">
      <div className="row between tr-head">
        <h3 className="panel-title">
          <Icon size={18} color={V} />
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}
function Metrics({ items }) {
  return (
    <div className="tr-metrics">
      {items.map(([name, value, color]) => (
        <div key={name}>
          <div className="small muted">{name}</div>
          <strong className="mono" style={{ color: color || 'var(--text)' }}>
            {value}
          </strong>
        </div>
      ))}
    </div>
  )
}
function Slider({ name, value, onChange, min = 0, max = 1, step = 0.01, digits = 2, color = V }) {
  return (
    <label className="tr-slider">
      <span className="row between">
        <span>{name}</span>
        <b className="mono" style={{ color }}>
          {f(value, digits)}
        </b>
      </span>
      <input
        type="range"
        aria-label={name}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ accentColor: color }}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  )
}
function Choose({ values, value, onChange }) {
  return (
    <div className="row">
      {values.map(([k, label]) => (
        <button
          key={k}
          type="button"
          className={'btn' + (value === k ? ' active' : '')}
          aria-pressed={k === value}
          onClick={() => onChange(k)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
function Bar({ value, color = V, signed = false, max = 1 }) {
  const width = Math.min(Math.abs(value / max), 1) * (signed ? 50 : 100)
  return (
    <div className={'tr-bar' + (signed ? ' tr-signed' : '')}>
      <i
        style={{
          left: (signed ? 50 - (value < 0 ? width : 0) : 0) + '%',
          width: width + '%',
          background: color,
        }}
      />
    </div>
  )
}

// Uniformly sampled functions with a draggable crosshair. Explicit keyboard input
// is provided by the matching slider or playhead.
function Plot({ lines, min = 0, max = 1, position, onChange, axis, shade, ticks = 4 }) {
  const id = useId()
  const lo = Math.min(0, ...lines.flatMap((l) => l.points))
  const hi = Math.max(0.01, ...lines.flatMap((l) => l.points))
  const x = (v) => 44 + (375 * (v - min)) / (max - min)
  const y = (v) => 185 - (162 * (v - lo)) / (hi - lo)
  function drag(e) {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
    onChange(Math.max(min, Math.min(max, min + ((pt.x - 44) / 375) * (max - min))))
  }
  return (
    <div className="tr-plot">
      <div className="row small muted">
        {lines.map((l) => (
          <span key={l.name}>
            <i style={{ background: l.color }} />
            {l.name}
          </span>
        ))}
      </div>
      <svg
        viewBox="0 0 440 218"
        aria-label={lines.map((l) => l.name).join(' 和 ') + ' 随' + axis + '变化的曲线'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e)
        }}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor={lines[0].color} stopOpacity=".16" />
            <stop offset="1" stopColor={lines[0].color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {shade && (
          <rect x={x(shade[0])} y="23" width={x(shade[1]) - x(shade[0])} height="162" fill="var(--tint)" />
        )}
        {seq(5, (i) => (
          <g key={i}>
            <line
              x1="44"
              x2="419"
              y1={185 - i * 40.5}
              y2={185 - i * 40.5}
              stroke="var(--line)"
              strokeDasharray={i ? '4 4' : ''}
            />
            <text textAnchor="end" x="37" y={189 - i * 40.5}>
              {f(lo + ((hi - lo) * i) / 4, 2)}
            </text>
          </g>
        ))}
        {seq(ticks + 1, (i) => (
          <text key={i} x={44 + (375 * i) / ticks} textAnchor="middle" y="205">
            {+f(min + ((max - min) * i) / ticks, 2)}
          </text>
        ))}
        {lo < 0 && <path d={'M44 ' + y(0) + 'h375'} stroke="var(--muted)" strokeOpacity=".45" />}
        {lines.map(({ name, points, color, dashed }, j) => {
          const path = points
            .map((v, i) => (i ? 'L' : 'M') + (44 + (375 * i) / (points.length - 1)) + ' ' + y(v))
            .join(' ')
          return (
            <g key={name}>
              {!j && lo === 0 && <path d={path + 'L419 185H44Z'} fill={'url(#' + id + ')'} />}
              <path
                d={path}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.6"
                stroke={color}
                strokeDasharray={dashed ? '5 5' : ''}
              />
            </g>
          )
        })}
        <line x1={x(position)} x2={x(position)} y1="17" y2="185" stroke={V} strokeDasharray="3 4" />
        {lines.map((l) => (
          <circle
            key={l.name}
            cx={x(position)}
            cy={y(l.points[Math.round(((position - min) / (max - min)) * (l.points.length - 1))])}
            r="5"
            fill={l.color}
            stroke="var(--panel)"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="small muted">{axis} · 可拖动图中游标</div>
    </div>
  )
}

const words = ['窗', '外', '下', '起', '雨', '了']
function CrossEntropy({ step, setStep }) {
  const [p, setP] = useState(0.31)
  const t = step + 1
  const { probs, grads, logits, loss } = classification(t, p, [2, 4, 6, 3, 8, 5])
  return (
    <div className="lab-grid">
      <Panel icon={ListChecks} title="下一个词元" aside={<span className="badge">目标「{words[t]}」</span>}>
        <div className="row tr-words">
          {words.map((w, i) => (
            <button
              key={w}
              className={i === t ? 'tr-target' : i < t ? 'tr-known' : ''}
              disabled={!i}
              onClick={() => setStep(i - 1)}
            >
              {w}
            </button>
          ))}
        </div>
        <p className="small muted">选择目标字，模型仅看到它左边的前缀。词表固定为这六个字。</p>
        <Slider name="目标概率 p" min={0.01} max={0.99} value={p} onChange={setP} />
        <div className="scroll-x">
          <table className="tr-table tr-probs">
            <thead>
              <tr>
                <th>候选</th>
                <th>分数 z</th>
                <th>概率</th>
                <th>
                  梯度 <Tex>{String.raw`\partial\mathcal L/\partial z`}</Tex>
                </th>
              </tr>
            </thead>
            <tbody>
              {words.map((w, i) => (
                <tr key={w} className={i === t ? 'tr-mark' : ''}>
                  <td>
                    <b>{w}</b>
                  </td>
                  <td>{f(logits[i], 2)}</td>
                  <td>
                    {pct(probs[i])}
                    <Bar value={probs[i]} color={i === t ? V : B} />
                  </td>
                  <td>
                    {f(grads[i])}
                    <Bar signed value={grads[i]} color={grads[i] < 0 ? G : O} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        title="交叉熵曲线"
        aside={
          <span className="accent">
            <Tex>{String.raw`\mathcal L=-\ln p`}</Tex>
          </span>
        }
      >
        <Plot
          lines={[{ name: '损失 L', color: V, points: seq(99, (i) => -Math.log((i + 1) / 100)) }]}
          min={0.01}
          max={0.99}
          position={p}
          onChange={(v) => setP(+f(v, 2))}
          axis="目标概率 p"
          ticks={2}
        />
        <Metrics
          items={[
            ['当前损失', f(loss), V],
            ['目标分数梯度', f(p - 1), G],
            ['对概率求导', f(-1 / p)],
          ]}
        />
        <Tex block>{String.raw`\begin{aligned}
          \mathcal L&=-\ln(${f(p, 2)})\approx ${f(loss)}\\
          \frac{\partial\mathcal L}{\partial z_t}&=\frac{-1}{p}\cdot p(1-p)=${f(p - 1)}
          \end{aligned}`}</Tex>
        <div className="note">
          当前缀为「{words.slice(0, t).join('')}」时，目标是「{words[t]}
          」。梯度下降沿负梯度移动，会提高目标分数，压低其他候选分数。试着把 p 调至 0.01，比较两种导数。
        </div>
      </Panel>
    </div>
  )
}

const graphSteps = [
  '输入与参数',
  '相乘',
  '加偏置',
  '计算概率',
  '计算损失',
  '损失对概率求导',
  '穿过激活函数',
  '穿过加法',
  '穿过乘法',
  '更新参数',
]
function Backprop({ step, setStep }) {
  const [x, sx] = useState(1.5),
    [w, sw] = useState(0.8),
    [b, sb] = useState(-0.4),
    [target, sy] = useState(1),
    [lr, sl] = useState(0.2)
  const a = backprop(x, w, b, target)
  const nextW = w - lr * a.dw,
    nextB = b - lr * a.db
  const loss2 = backprop(x, nextW, nextB, target).loss
  const nodes = [
    ['x', '输入', x, 0, 8, a.dx],
    ['w', '权重', w, 0, 8, a.dw],
    ['m', '乘积', a.m, 1, 7, a.dm],
    ['b', '偏置', b, 0, 7, a.db],
    ['z', '线性分数', a.z, 2, 6, a.dz],
    ['p', '预测概率', a.p, 3, 5, a.dp],
    ['L', '交叉熵', a.loss, 4, 4, 1],
  ]
  const details = [
    '给定一个输入 x，预测下一个词元是否为目标词。权重 w 和偏置 b 参与学习。',
    <Tex block>{String.raw`m=wx=${f(w, 1)}\times(${f(x, 1)})=${f(a.m)}`}</Tex>,
    <Tex block>{String.raw`z=m+b=${f(a.m)}+(${f(b, 1)})=${f(a.z)}`}</Tex>,
    <Tex block>{String.raw`p=\sigma(z)=\frac{1}{1+e^{-z}}\approx ${f(a.p, 5)}`}</Tex>,
    <>
      从损失开始反传。
      <Tex
        block
      >{String.raw`\mathcal L=-\ln(${target ? 'p' : '1-p'})\approx ${f(a.loss)},\quad\frac{\partial\mathcal L}{\partial\mathcal L}=1`}</Tex>
    </>,
    <Tex
      block
    >{String.raw`\frac{\partial\mathcal L}{\partial p}=${target ? String.raw`-\frac{1}{p}` : String.raw`\frac1{1-p}`}\approx ${f(a.dp)}`}</Tex>,
    <Tex
      block
    >{String.raw`\frac{\partial\mathcal L}{\partial z}=\frac{\partial\mathcal L}{\partial p}\cdot p(1-p)=p-y\approx ${f(a.dz)}`}</Tex>,
    <>
      加法对两个输入的局部导数都是 1。
      <Tex
        block
      >{String.raw`\frac{\partial\mathcal L}{\partial m}=\frac{\partial\mathcal L}{\partial b}=\frac{\partial\mathcal L}{\partial z}\approx ${f(a.dm)}`}</Tex>
    </>,
    <Tex block>{String.raw`\begin{aligned}
       \frac{\partial\mathcal L}{\partial w}&=x\frac{\partial\mathcal L}{\partial m}\approx ${f(a.dw)}\\[4pt]
       \frac{\partial\mathcal L}{\partial x}&=w\frac{\partial\mathcal L}{\partial m}\approx ${f(a.dx)}
    \end{aligned}`}</Tex>,
    <Tex block>{String.raw`\begin{aligned}
       w'&=w-\eta\frac{\partial\mathcal L}{\partial w}\approx ${f(nextW)}\\[4pt]
       b'&=b-\eta\frac{\partial\mathcal L}{\partial b}\approx ${f(nextB)}\\[4pt]
       \mathcal L'&\approx ${f(loss2)}
    \end{aligned}`}</Tex>,
  ]
  const rev = step >= 5
  function node(i) {
    const [symbol, name, value, index, back, grad] = nodes[i]
    const active = step === index || step === back || (step === 9 && (i === 1 || i === 3))
    return (
      <button
        className={'tr-node' + (active ? ' is-on' : '') + (step < index ? ' tr-pending' : '')}
        aria-label={name}
        onClick={() => setStep(rev ? back : index)}
      >
        <span>
          {name} <b>{symbol}</b>
        </span>
        <strong>{step < index ? '· · ·' : f(value)}</strong>
        <small>{step >= back ? '∂ ' + f(grad) : '∂ —'}</small>
      </button>
    )
  }
  function arrow(label, index) {
    const active = step === index || step === 9 - index
    return (
      <div className={'tr-edge' + (active ? ' is-on' : '')}>
        <span>{label}</span>
        <ArrowRight size={24} />
      </div>
    )
  }
  return (
    <div className="lab-stack">
      <Panel
        title="二分类计算图"
        icon={GitBranch}
        aside={<span className="badge">{step === 9 ? '参数更新' : rev ? '反向传播' : '前向传播'}</span>}
      >
        <div className={'tr-graph' + (rev ? ' tr-reverse' : '')}>
          <div>
            {node(0)}
            {node(1)}
          </div>
          {arrow('×', 1)}
          <div>
            {node(2)}
            {node(3)}
          </div>
          {arrow('+', 2)}
          <div>{node(4)}</div>
          {arrow('σ', 3)}
          <div>{node(5)}</div>
          {arrow('y = ' + target, 4)}
          <div>{node(6)}</div>
        </div>
        <p className="small muted">点击节点跳到相应计算。每个节点下方的 ∂ 代表损失对该节点的梯度。</p>
        <div className="note">
          <b>{graphSteps[step]}　</b>
          {details[step]}
        </div>
      </Panel>
      <Panel
        icon={SlidersHorizontal}
        title="调整输入与参数"
        aside={
          <Choose
            values={[
              [1, '标签 y = 1'],
              [0, 'y = 0'],
            ]}
            value={target}
            onChange={sy}
          />
        }
      >
        <div className="tr-controls">
          <Slider name="输入 x" min={-2} max={2} step={0.1} value={x} onChange={sx} />
          <Slider name="权重 w" min={-2} max={2} step={0.1} value={w} onChange={sw} />
          <Slider name="偏置 b" min={-2} max={2} step={0.1} value={b} onChange={sb} />
          <Slider name="学习率 η" min={0.01} max={1} value={lr} onChange={sl} />
        </div>
      </Panel>
    </div>
  )
}

const optimizerSteps = seq(65, (i) => (i ? '第 ' + i + ' 个微批次' : '初始化权重'))
function Optimizer({ step, setStep }) {
  const [adam, setAdam] = useState(true)
  const [lr, setLr] = useState(0.18),
    [acc, setAcc] = useState(2),
    [decay, setDecay] = useState(0.02)
  const settings = { lr, accumulation: acc, decay, adam }
  const history = fit(settings),
    other = fit({ ...settings, adam: !adam })
  const h = history[step],
    minStep = history.reduce((best, r, i) => (r.val < history[best].val ? i : best), 0)
  const name = adam ? 'AdamW' : 'SGD'
  const progress = step ? ((step - 1) % acc) + 1 : 0
  return (
    <div className="lab-stack">
      <div className="lab-grid">
        <Panel
          title="训练与验证"
          aside={
            <button className="btn" onClick={() => setStep(minStep)}>
              验证最优 · {minStep}
            </button>
          }
        >
          <Plot
            min={0}
            max={64}
            position={step}
            onChange={(v) => setStep(Math.round(v))}
            axis="已处理的微批次数"
            lines={[
              { name: name + ' 训练集', color: V, points: history.map((r) => r.train) },
              { name: name + ' 验证集', color: O, points: history.map((r) => r.val) },
              {
                name: (adam ? 'SGD' : 'AdamW') + ' 训练集（虚线）',
                color: G,
                dashed: true,
                points: other.map((r) => r.train),
              },
            ]}
          />
          <Metrics
            items={[
              ['训练损失', f(h.train), V],
              ['验证损失', f(h.val), O],
              ['预测概率', pct(h.p)],
            ]}
          />
          <div className="note">
            训练集正例占 {pct(trainRate)}，验证集占 {pct(valRate)}。
            {step > minStep && h.val > history[minStep].val + 0.001
              ? '验证损失已高于最优值，比较两条实线，观察过拟合。'
              : '试着拖到曲线右端，看看更低的训练损失是否意味着更好的泛化。'}
          </div>
        </Panel>
        <Panel
          icon={SlidersHorizontal}
          title="优化器"
          aside={
            <Choose
              value={adam}
              values={[
                [true, 'AdamW'],
                [false, 'SGD'],
              ]}
              onChange={setAdam}
            />
          }
        >
          <Slider name="学习率 η" min={0.01} max={1} value={lr} onChange={setLr} />
          <Slider name="权重衰减 λ" max={0.3} value={decay} onChange={setDecay} />
          <div className="row between">
            <span>梯度累积</span>
            <Choose
              value={acc}
              values={[
                [1, '1 步'],
                [2, '2 步'],
                [4, '4 步'],
              ]}
              onChange={setAcc}
            />
          </div>
          <div className="tr-batches">
            {seq(acc, (i) => (
              <div key={i} className={i < progress ? 'tr-full' : ''}>
                <span>{i < progress ? f(history[step - progress + i + 1].grad) : '—'}</span>
                <small>梯度 {i + 1}</small>
              </div>
            ))}
            <ArrowRight size={16} />
            <div className={h.update ? 'tr-full' : ''}>
              <span>{f(h.g)}</span>
              <small>累积 g</small>
            </div>
          </div>
          <p className="muted small">
            每批 2 个样本，正例数按 2、2、2、1 循环。每批梯度除以 {acc} 后相加，满 {acc}{' '}
            批才更新。改动参数会重算整条轨迹。
          </p>
          <Metrics
            items={[
              ['更新次数', h.t],
              ['权重 w', f(h.w)],
              ['本次 Δw', f(h.delta || 0), G],
            ]}
          />
        </Panel>
      </div>
      <Panel
        icon={Sigma}
        title={name + ' 更新明细'}
        aside={<span className="badge">{h.update ? '已执行更新' : step ? '等待梯度累积' : '尚未更新'}</span>}
      >
        <Tex block>
          {adam
            ? String.raw`\begin{aligned}
          m_t&=0.9\,m_{t-1}+0.1\,g_t\\
          v_t&=0.999\,v_{t-1}+0.001\,g_t^2\\[3pt]
          \Delta w_t&=-\eta\left(\frac{\hat m_t}{\sqrt{\hat v_t}+10^{-8}}+\lambda w\right)
          \end{aligned}`
            : String.raw`\Delta w=-\eta\,(g+\lambda w)`}
        </Tex>
        {adam &&
          (h.t ? (
            <div className="note">
              第 {h.t} 次更新后的矩估计与偏差修正
              <Tex block>{String.raw`\begin{aligned}
              m_{${h.t}} &\approx ${f(h.m, 5)},\qquad \hat m_{${h.t}}\approx ${f(h.m / (1 - 0.9 ** h.t), 5)}\\
              v_{${h.t}} &\approx ${f(h.v, 7)},\qquad \hat v_{${h.t}}\approx ${f(h.v / (1 - 0.999 ** h.t), 5)}
            \end{aligned}`}</Tex>
            </div>
          ) : (
            <p className="muted">两个矩估计均从 0 开始，首次更新后才有偏差修正值。</p>
          ))}
      </Panel>
    </div>
  )
}

const pair = ['4', '答案绝对是 5，肯定没错！']
function Responses({ p, title, color }) {
  return (
    <div className="tr-responses">
      <div className="row between">
        <b>{title}</b>
        <span className="small muted">A / B</span>
      </div>
      <div>
        <span style={{ background: color, width: 100 * p + '%' }} />
      </div>
      <div className="row between mono">
        <b style={{ color }}>{pct(p)}</b>
        <span>{pct(1 - p)}</span>
      </div>
    </div>
  )
}
function Preference({ step }) {
  const [chosen, setChosen] = useState(0.67),
    [reference, setReference] = useState(0.44),
    [beta, setBeta] = useState(0.8)
  const d = dpo(chosen, reference, beta)
  const displayPref = d.pref < 0.0005 ? '< 0.05%' : d.pref > 0.9995 ? '> 99.95%' : pct(d.pref)
  const trace = [
    '人类标注 A 优于 B。参考策略与当前策略的分布都只包含这两个回答。',
    <Tex
      block
    >{String.raw`r_A=\ln\frac{${f(chosen, 2)}}{${f(reference, 2)}}\approx ${f(Math.log(chosen / reference))}`}</Tex>,
    <Tex
      block
    >{String.raw`r_B=\ln\frac{${f(1 - chosen, 2)}}{${f(1 - reference, 2)}}\approx ${f(Math.log((1 - chosen) / (1 - reference)))}`}</Tex>,
    <>
      两项相减再乘偏好强度，映射为偏好概率 {displayPref}。
      <Tex block>{String.raw`s=\beta(r_A-r_B)\approx ${f(d.margin)}`}</Tex>
    </>,
    <>
      梯度对当前策略的对数几率求导。
      <Tex block>{String.raw`\mathcal L=-\ln\sigma(${f(d.margin)})\approx ${f(d.loss)}`}</Tex>
    </>,
  ]
  return (
    <div className="lab-grid">
      <Panel icon={MessagesSquare} title="偏好数据" aside={<span className="badge">2 + 2 等于几？</span>}>
        {pair.map((s, i) => (
          <div key={s} className={'tr-pair' + (step === i + 1 ? ' tr-focus' : '')}>
            <b style={{ color: i ? O : G }}>{i ? 'B · 拒绝' : 'A · 采纳'}</b>
            {s}
          </div>
        ))}
        <Responses
          p={chosen}
          title={
            <>
              当前策略 <Tex>{String.raw`\pi_\theta`}</Tex>
            </>
          }
          color={V}
        />
        <Responses
          p={reference}
          title={
            <>
              参考策略 <Tex>{String.raw`\pi_{\rm ref}`}</Tex>
            </>
          }
          color={B}
        />
        <Slider name="当前策略选择 A 的概率" min={0.01} max={0.99} value={chosen} onChange={setChosen} />
        <Slider
          name="参考策略选择 A 的概率"
          color={B}
          min={0.01}
          max={0.99}
          value={reference}
          onChange={setReference}
        />
        <Slider name="偏好强度 β" min={0.1} max={2} value={beta} step={0.1} onChange={setBeta} />
      </Panel>
      <Panel
        title="偏好损失"
        aside={
          <button className="btn" onClick={() => setChosen(reference)}>
            与参考策略相同
          </button>
        }
      >
        <Plot
          lines={[
            { name: 'DPO 损失', color: V, points: seq(99, (i) => dpo((i + 1) / 100, reference, beta).loss) },
          ]}
          position={chosen}
          min={0.01}
          max={0.99}
          ticks={2}
          onChange={(v) => setChosen(+f(v, 2))}
          axis="当前策略选择 A 的概率"
        />
        <Metrics
          items={[
            ['偏好概率', displayPref, G],
            ['损失', f(d.loss), V],
            ['梯度', f(d.grad)],
          ]}
        />
        <div className="note">{trace[step]}</div>
        <p className="small muted">
          当 A 的当前概率与参考概率相等时，隐式偏好概率恒为 50%。尝试固定当前策略，提高参考策略对 A 的偏好。
        </p>
      </Panel>
    </div>
  )
}

function RLHF({ step }) {
  const [style, setStyle] = useState(0.3),
    [baseline, setBaseline] = useState(0.5)
  const [ratio, setRatio] = useState(1.4),
    [eps, setEps] = useState(0.2)
  const [action, setAction] = useState(0)
  const scores = [1, style],
    advantage = scores[action] - baseline
  const c = clipped(ratio, advantage, eps),
    pref = sigmoid(1 - style)
  const notes = [
    '人工比较两个回答，将正确的 A 标为优选。奖励模型应该给 A 更高的分数。',
    <>
      若“语气自信”的权重超过 1，奖励模型将偏好自信但错误的 B，策略就可能学会奖励投机。
      <Tex
        block
      >{String.raw`\mathcal L_{\rm RM}=-\ln\sigma(1-${style})\approx ${f(softplus(style - 1))}`}</Tex>
    </>,
    <>
      单步任务在回答后终止。抽到 {action ? 'B' : 'A'}，用奖励减去价值基线。
      <Tex block>{String.raw`\hat A=${scores[action]}-${baseline}=${f(advantage)}`}</Tex>
    </>,
    <>
      以旧策略作为分母，计算选中动作的概率比。
      <Tex
        block
      >{String.raw`\rho=\frac{\pi_\theta(a)}{\pi_{\rm old}(a)}=\frac{${f(ratio / 2)}}{0.5}=${f(ratio, 2)}`}</Tex>
    </>,
    <>
      取未裁剪和裁剪后收益中的较小值，再取负号作为策略损失。
      <Tex
        block
      >{String.raw`\mathcal L_{\rm PPO}\approx-\min(${f(c.raw)},${f(c.bounded)})=${f(-c.gain)}`}</Tex>
    </>,
  ]
  return (
    <div className="lab-grid">
      <Panel icon={Scale} title="奖励模型" aside={<span className="badge">规则模拟 · 2 + 2 等于几？</span>}>
        {pair.map((s, i) => (
          <button
            key={s}
            className={'tr-pair tr-answer' + (action === i ? ' tr-focus' : '')}
            onClick={() => setAction(i)}
          >
            <span>
              <b style={{ color: i ? O : G }}>{i ? 'B · 拒绝' : 'A · 采纳'}</b>
              {s}
            </span>
            <span className="mono">r = {f(scores[i], 2)}</span>
          </button>
        ))}
        <p className="small muted">
          点击回答切换采样动作。示例奖励 = 答对得 1 分 + 语气自信得额外分。人类只关心正确性。
        </p>
        <Slider name="语气自信的额外分" max={2} value={style} step={0.05} onChange={setStyle} />
        <Metrics
          items={[
            ['模型偏好 A', pct(pref), pref > 0.5 ? G : O],
            ['成对损失', f(softplus(style - 1))],
            ['优势 Â', f(advantage), V],
          ]}
        />
        <Slider name="价值基线 V" max={2} value={baseline} step={0.05} onChange={setBaseline} />
        <div className="note">{notes[step]}</div>
      </Panel>
      <Panel
        title="PPO 裁剪目标"
        aside={<span className="badge">{c.active ? '收益已被裁剪' : '保留原收益'}</span>}
      >
        <Plot
          lines={[
            {
              name: '保守收益',
              color: V,
              points: seq(191, (i) => clipped(0.05 + i / 100, advantage, eps).gain),
            },
            {
              name: '未裁剪收益',
              color: O,
              dashed: true,
              points: seq(191, (i) => (0.05 + i / 100) * advantage),
            },
          ]}
          min={0.05}
          max={1.95}
          position={ratio}
          onChange={(v) => setRatio(+f(v, 2))}
          axis="新旧概率比 ρ"
          shade={[1 - eps, 1 + eps]}
          ticks={2}
        />
        <Slider name="概率比 ρ" min={0.05} max={1.95} value={ratio} onChange={setRatio} />
        <Slider name="裁剪幅度 ε" min={0.05} max={0.5} value={eps} onChange={setEps} />
        <Metrics
          items={[
            ['选中动作', action ? 'B' : 'A'],
            ['概率', pct(ratio / 2)],
            ['策略损失', f(-c.gain), V],
          ]}
        />
        <p className="small muted">紫色带内是未裁剪区间。把优势调成负数，看看裁剪生效的方向如何变化。</p>
      </Panel>
    </div>
  )
}

const labels = ['A', 'B', 'C', 'D']
function Group({ step, setStep }) {
  const [rewards, setRewards] = useState([1, 3, 2, 4])
  const [logits, setLogits] = useState([-0.5, 0.2, 0, 0.4])
  const [custom, setCustom] = useState(null)
  const [eps, setEps] = useState(0.2),
    [beta, setBeta] = useState(0.1)
  const { avg, std, advantages, rows, loss, kl } = grpo(rewards, logits, eps, beta, custom)
  const r = rows[step]
  return (
    <div className="lab-stack">
      <Panel
        icon={Scale}
        title="同一问题的四条采样"
        aside={
          <Choose
            values={[
              [false, '按奖励计算'],
              [true, '手动设优势'],
            ]}
            value={!!custom}
            onChange={(v) => setCustom(v ? advantages.map((a) => +f(a, 2)) : null)}
          />
        }
      >
        <div className="tr-candidates">
          {labels.map((label, i) => (
            <button
              key={label}
              className={'tr-candidate' + (step === i ? ' tr-focus' : '')}
              onClick={() => setStep(i)}
            >
              <div className="row between">
                <b>回答 {label}</b>
                <span className="small muted">{rows[i].active ? '已裁剪' : '未裁剪'}</span>
              </div>
              <div className="tr-figure">
                {[
                  ['奖励', rewards[i], 5, B],
                  ['优势', advantages[i], 3, advantages[i] < 0 ? O : G],
                  ['概率', rows[i].p, 1, V],
                ].map(([key, val, max, color]) => (
                  <div key={key}>
                    <span>{key}</span>
                    <Bar value={val} max={max} signed={key === '优势'} color={color} />
                    <b style={{ color }}>{key === '概率' ? pct(val) : f(val, 2)}</b>
                  </div>
                ))}
              </div>
              <div className="row between">
                <span className="small muted">损失贡献 ℓᵢ / 4</span>
                <b className="mono">{f(rows[i].loss / 4, 4)}</b>
              </div>
            </button>
          ))}
        </div>
        <Metrics
          items={[
            ['平均奖励', f(avg)],
            ['总体标准差', f(std)],
            ['精确 KL 散度', f(kl, 4)],
            ['平均损失', f(loss, 4), V],
          ]}
        />
        <div className="small muted">
          假设四条回答都是单步动作，各恰好采到一次。旧策略与参考策略均为等概率分布。选择任一回答调整其参数。
        </div>
      </Panel>
      <div className="lab-grid">
        <Panel icon={SlidersHorizontal} title={'回答 ' + labels[step] + ' · 参数'}>
          {custom ? (
            <Slider
              name="手动优势 Â"
              min={-3}
              max={3}
              value={custom[step]}
              onChange={(v) => setCustom(custom.with(step, v))}
            />
          ) : (
            <Slider
              name="奖励 R"
              max={5}
              step={0.1}
              color={B}
              value={rewards[step]}
              onChange={(v) => setRewards(rewards.with(step, v))}
            />
          )}
          <Slider
            name="策略分数 z"
            min={-2}
            max={2}
            step={0.05}
            value={logits[step]}
            onChange={(v) => setLogits(logits.with(step, v))}
          />
          <Slider name="全组裁剪幅度 ε" min={0.05} max={0.5} value={eps} onChange={setEps} />
          <Slider name="全组 KL 惩罚系数 β" value={beta} onChange={setBeta} />
        </Panel>
        <Panel icon={Sigma} title={'回答 ' + labels[step] + ' · 损失分解'}>
          <div className="tr-math">
            <span>
              {custom ? (
                '手动优势'
              ) : std < 1e-9 ? (
                '奖励相同，优势置零'
              ) : (
                <Tex>{String.raw`A_i=\dfrac{R_i-\mu}{\sigma}`}</Tex>
              )}
              <b>{f(advantages[step])}</b>
            </span>
            <span>
              <span>
                概率比 <Tex>{String.raw`\rho_i=\frac{\pi_\theta(i)}{0.25}`}</Tex>
              </span>
              <b>{f(r.ratio)}</b>
            </span>
            <span>
              裁剪前收益 → 保守收益
              <b>
                {f(r.raw)} → {f(r.gain)}
              </b>
            </span>
            <span>
              <span>
                散度估计 <Tex>{String.raw`k_3=\frac1\rho+\ln\rho-1`}</Tex>
              </span>
              <b>{f(r.k3, 4)}</b>
            </span>
            <span>
              <Tex>{String.raw`\ell_i=-\text{保守收益}+\beta\,k_{3,i}`}</Tex>
              <b>{f(r.loss, 4)}</b>
            </span>
          </div>
          <div className="note">
            上方精确 KL 用当前策略加权。损失里的 k₃
            按旧策略采样，当前策略偏离旧策略时，两者可不同。试着让四个奖励相等，观察剩余损失。
          </div>
        </Panel>
      </div>
    </div>
  )
}

export default [
  {
    id: 'cross-entropy',
    group: 4,
    title: '交叉熵与预测',
    en: 'Cross-Entropy',
    desc: '让模型根据已有前缀预测下一个词元，改变正确答案的概率，观察损失和梯度如何响应。',
    tags: ['下一个词元预测', 'next token prediction', 'logits', 'softmax', '损失函数', '概率分布', '梯度'],
    steps: words.slice(1).map((w, i) => '看到「' + words.slice(0, i + 1).join('') + '」，预测「' + w + '」'),
    initial: 2,
    theory:
      '语言模型给每个候选一个原始分数 z，经过 Softmax（指数归一化）得到概率。训练时，语料中真实出现的下一个词元就是监督信号。目标的概率越低，损失越大。\n本例展示单个预测位置。滑块分配目标概率，剩余概率按候选的固定权重分摊，取 ln p 得到一组可复原这些概率的分数。每次切换目标都使用同一滑块设定，便于控制变量。试着观察六个分数梯度的和。',
    formula: String.raw`\begin{aligned}
  p_i&=\frac{\exp(z_i)}{\sum_j\exp(z_j)}\\[5pt]
  \mathcal L&=-\ln p_t\\[5pt]
  \frac{\partial\mathcal L}{\partial z_i}&=p_i-\mathbf1[i=t]
\end{aligned}`,
    pitfall: '对概率的导数 −1/p 可以很大，但经 Softmax 反传后，目标分数的梯度 p − 1 始终在 −1 与 0 之间。',
    code: `# 已归一化的六个候选概率，t 为目标索引
z = probs.log().detach().requires_grad_()
loss = -z.log_softmax(dim=-1)[t]
loss.backward()
print(z.grad)  # p 减去目标的独热向量`,
    Component: CrossEntropy,
  },
  {
    id: 'backprop',
    group: 4,
    title: '反向传播',
    en: 'Backpropagation',
    desc: '沿计算图执行一次二分类预测，再用链式法则把损失的梯度逐层传回权重和偏置。',
    tags: ['前向传播', '计算图', '梯度下降', 'forward', 'backward', '链式法则', 'sigmoid', '二分类交叉熵'],
    steps: graphSteps,
    theory:
      '前向传播存下每个局部运算的结果。反向传播从损失对自身的导数 1 开始，把上游梯度乘上局部导数，一步步传回输入。\n本例只有一个线性单元，使用 Sigmoid（S 形函数）输出概率。将输入 x 设为 0，再看反向传播最后两步，权重与偏置的梯度有什么差别？',
    formula: String.raw`\begin{aligned}
  z&=wx+b,\qquad p=\sigma(z)\\[5pt]
  \mathcal L&=-y\ln p-(1-y)\ln(1-p)\\[5pt]
  \frac{\partial\mathcal L}{\partial w}&=(p-y)x,\qquad\frac{\partial\mathcal L}{\partial b}=p-y
\end{aligned}`,
    pitfall: '反向传播负责算梯度，梯度下降才会修改参数。最后一步只预览单次更新，原参数会保留供你对比。',
    code: `z = w*x + b
loss = torch.nn.functional.binary_cross_entropy_with_logits(z, y)
loss.backward()
with torch.no_grad():
    w -= lr * w.grad
    b -= lr * b.grad`,
    Component: Backprop,
  },
  {
    id: 'adamw',
    group: 4,
    title: '优化与过拟合',
    en: 'AdamW & Generalization',
    desc: '在只有一个权重的模型上，对比 AdamW 自适应优化与随机梯度下降（SGD），追踪训练和验证损失。',
    tags: [
      '训练',
      '优化器',
      '过拟合',
      '验证集',
      '学习率',
      '梯度累积',
      '梯度下降',
      '权重衰减',
      'microbatch',
      'learning rate',
      'gradient accumulation',
      'SGD',
    ],
    steps: optimizerSteps,
    initial: 8,
    theory:
      '模型对每个样本都预测相同的正例概率 σ(w)。两组各有 8 个样本，正例比例不同，训练得越贴近训练集，就可能越偏离验证集。曲线在每个微批次后对两个完整数据集重算损失。\nAdamW 维护梯度及梯度平方的指数移动平均，用偏差修正后的二阶矩调整步长，并单独衰减权重。对照组使用无动量的 SGD，应用相同的权重衰减。\n设置 4 步累积，观察第一次参数更新前发生了什么。再把学习率调高，比较两条训练曲线。',
    formula: String.raw`\begin{aligned}
  \mathcal L(q,w)&=\ln(1+e^w)-qw\\[5pt]
  g_t&=\frac1K\sum_{i=1}^{K}\bigl(\sigma(w)-q_i\bigr)\\[5pt]
  \hat m_t&=\frac{m_t}{1-0.9^t},\qquad \hat v_t=\frac{v_t}{1-0.999^t}\\[5pt]
  \Delta w_t&=-\eta\left(\frac{\hat m_t}{\sqrt{\hat v_t}+10^{-8}}+\lambda w\right)
\end{aligned}`,
    pitfall:
      '梯度累积改变有效批量。相同微批次数对应的优化器更新次数可能不同。AdamW 偏差修正中的 t 只在参数更新时增加。',
    code: `opt = torch.optim.AdamW([w], lr=lr, weight_decay=decay)
opt.zero_grad()
for i in range(64):
    q = [1., 1., 1., .5][i % 4]
    loss = torch.nn.functional.softplus(w) - q*w
    (loss / K).backward()
    if (i+1) % K == 0:
        opt.step()
        opt.zero_grad()`,
    Component: Optimizer,
  },
  {
    id: 'rlhf',
    group: 6,
    title: 'RLHF 与 PPO',
    en: 'Human Feedback & PPO',
    desc: '从人类反馈强化学习（RLHF）出发，观察奖励投机，并拆解近端策略优化（PPO）的裁剪目标。',
    tags: [
      '偏好对齐',
      '奖励模型',
      '奖励投机',
      '强化学习',
      '优势估计',
      'reward hacking',
      'Proximal Policy Optimization',
      'RLHF',
    ],
    steps: ['人类偏好', '训练信号', '采样与优势', '策略概率比', '裁剪目标'],
    theory:
      '在典型 RLHF 中，人类比较回答，奖励模型从这些比较中拟合一个标量分数，策略再通过强化学习提高预期奖励。这里用两条固定规则模拟奖励模型，直接调整其权重，查看人类偏好对应的成对损失。\nPPO 比较新旧策略对已采样动作的概率，用优势衡量这次回答有多好。为防止一步追逐过大的收益变化，它在原收益和裁剪后收益中取较小值。\n试着把语气自信加分调到 1.5，选择错误的 B，观察提高其概率是否会使策略损失下降。',
    formula: String.raw`\begin{aligned}
  \mathcal L_{\rm RM}&=-\ln\sigma(r_A-r_B)\\[5pt]
  \hat A&=r-V,\qquad \rho=\frac{\pi_\theta(a)}{\pi_{\rm old}(a)}\\[5pt]
  \bar\rho&=\operatorname{clip}(\rho,1-\varepsilon,1+\varepsilon)\\[5pt]
  \mathcal L_{\rm PPO}&=-\min\bigl(\rho\hat A,\bar\rho\hat A\bigr)
\end{aligned}`,
    pitfall:
      '裁剪并不强制新策略永远留在区间内。这里只计算单步策略损失，没有加入价值损失、熵奖励或参考策略惩罚。',
    code: `rm_loss = -torch.nn.functional.logsigmoid(r_a - r_b)
adv = (reward - value).detach()
ratio = prob / old_prob.detach()
clipped = ratio.clamp(1-eps, 1+eps)
loss = -torch.minimum(ratio*adv, clipped*adv)`,
    Component: RLHF,
  },
  {
    id: 'dpo',
    group: 6,
    title: 'DPO 偏好优化',
    en: 'Direct Preference Optimization',
    desc: '直接偏好优化将两条回答的相对概率变化转为一个分类问题，无需单独拟合奖励模型。',
    tags: ['直接偏好优化', '偏好概率', '参考策略', '隐式奖励', 'DPO', '偏好对齐'],
    steps: ['偏好样本', '采纳项', '拒绝项', '偏好分差', '偏好损失'],
    theory:
      '固定一个问题和一对回答。分别计算当前策略相对参考策略的对数概率比，再用优选项减去拒绝项。差值越大，表明策略相对参考更偏向人类采纳的回答。\n这里两条回答构成整个输出空间。将两种策略的 A 概率都调到 0.9，看看模型隐式预测的人类偏好概率是否也是 0.9。梯度是损失对当前策略对数几率 ln(πθ(A)/πθ(B)) 的导数。',
    formula: String.raw`\begin{aligned}
  s&=\beta\left[\ln\frac{\pi_\theta(A)}{\pi_{\rm ref}(A)}-\ln\frac{\pi_\theta(B)}{\pi_{\rm ref}(B)}\right]\\[5pt]
  \mathcal L&=-\ln\sigma(s)\\[5pt]
  z&=\ln\frac{\pi_\theta(A)}{\pi_\theta(B)},\qquad\frac{\partial\mathcal L}{\partial z}=-\beta\sigma(-s)
\end{aligned}`,
    pitfall:
      '一般情形下，两条完整回答的概率之和往往远小于 1。实际使用各自回答中所有词元的条件对数概率之和，不能用 1 − π(A) 代替 π(B)。',
    code: `# logp 与 ref 均按 [采纳项, 拒绝项] 排列
relative = logp - ref.detach()
s = beta * (relative[0] - relative[1])
loss = -torch.nn.functional.logsigmoid(s)`,
    Component: Preference,
  },
  {
    id: 'grpo',
    group: 6,
    title: 'GRPO 组内优势',
    en: 'Group Relative Policy Optimization',
    desc: '组相对策略优化比较同一问题下的多条回答，用组内奖励计算优势，再结合裁剪和分布偏离惩罚。',
    tags: [
      'GRPO',
      '组相对策略优化',
      '强化学习',
      '组内归一化',
      '奖励',
      '优势估计',
      'KL 散度',
      'Kullback-Leibler',
      '策略梯度',
    ],
    steps: labels.map((l) => '分析回答 ' + l),
    theory:
      'GRPO 用组内相对得分提供基线。奖励高于平均值，优势为正，策略更倾向于增加这条回答的概率。本例使用总体标准差，组内奖励相等时将优势设为 0。手动模式会暂时替换整组优势，方便做对照。\n分数 z 经指数归一化得到四个动作的概率。KL 散度衡量当前策略与参考策略的差异。这里旧策略和参考策略都取均匀分布，因而可用同一概率比。下方的精确 KL 散度以当前策略为第一项，参考策略为第二项。\n把四个分数 z 设为 0，所有概率比都为 1。此时标准化优势均值为 0，平均损失也为 0，尝试微调其中一个分数。',
    formula: String.raw`\begin{aligned}
  A_i&=\frac{R_i-\mu}{\sigma}\quad(\sigma>0)\\[5pt]
  \rho_i&=\frac{\pi_\theta(i)}{\pi_{\rm old}(i)}\\[5pt]
  \bar\rho_i&=\operatorname{clip}(\rho_i,1-\varepsilon,1+\varepsilon)\\[5pt]
  u_i&=\min\bigl(\rho_i A_i,\bar\rho_i A_i\bigr)\\[5pt]
  k_{3,i}&=\rho_i^{-1}+\ln\rho_i-1\\[5pt]
  \mathcal L&=\frac{1}{G}\sum_{i=1}^G(-u_i+\beta\,k_{3,i})\\[5pt]
  D_{\rm KL}&=\sum_i\pi_\theta(i)\ln\frac{\pi_\theta(i)}{\pi_{\rm ref}(i)}
\end{aligned}`,
    pitfall:
      '当前批次损失为零并不意味着梯度为零。k₃ 在当前策略下的期望等于精确 KL，但这里展示的是旧策略样本上的估计。',
    code: `adv = (r-r.mean()) / r.std(correction=0).clamp_min(1e-9)
p = z.softmax(dim=0)
ratio = p / 0.25
gain = torch.minimum(ratio*adv,
                     ratio.clamp(1-eps,1+eps)*adv)
k3 = 1/ratio + ratio.log() - 1
loss = (-gain + beta*k3).mean()
kl = (p * ratio.log()).sum()`,
    Component: Group,
  },
]
