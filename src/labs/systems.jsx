import { Tex } from '../Tex.jsx'
import React, { useState, useEffect } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  BadgeCheck,
  Bot,
  Calculator,
  Check,
  CircuitBoard,
  Database,
  GitFork,
  GraduationCap,
  HardDrive,
  Layers,
  ListChecks,
  MessagesSquare,
  Network,
  PackageOpen,
  Scale,
  Sigma,
  Target,
  TriangleAlert,
  User,
  Workflow,
} from 'lucide-react'
import {
  quantize,
  distillationTrace,
  memoryBytes,
  pipeline,
  passAtK,
  policyUpdate,
  replicaBatch,
  twoLayer,
  shopTrace,
} from './systems.js'
import './systems.css'

const palette = ['accent', 'blue', 'green', 'orange', 'red']
const pct = (x) => (100 * x).toFixed(1) + '%'
const fix = (x, n = 3) => (+x.toFixed(n)).toFixed(n)
const sum = (xs) => xs.reduce((x, y) => x + y, 0)
const color = (c) => 'var(--' + c + ')'

function Range({ label, min, max, value, on, step = 1, unit = '' }) {
  return (
    <label className="sys-slider">
      <span className="row between">
        {label}
        <b className="mono accent">
          {value}
          {unit}
        </b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => on(+e.target.value)}
      />
    </label>
  )
}

function Options({ values, labels, value, on, name }) {
  return (
    <div role="group" aria-label={name} className="row sys-options">
      {values.map((v, i) => (
        <button
          key={v}
          className={'btn' + (value === v ? ' active' : '')}
          aria-pressed={value === v}
          onClick={() => on(v)}
        >
          {labels?.[i] ?? v}
        </button>
      ))}
    </div>
  )
}

function Bar({ value, shade = 'accent', label }) {
  return (
    <div className="sys-track" aria-label={label} role="img">
      <div style={{ width: value * 100 + '%', background: color(shade) }} />
    </div>
  )
}

function Metric({ label, children, shade = 'accent' }) {
  return (
    <div className="sys-metric">
      <span className="muted small">{label}</span>
      <strong className="mono" style={{ color: color(shade) }}>
        {children}
      </strong>
    </div>
  )
}

function Key({ shade, children }) {
  return (
    <span className="sys-key">
      <i style={{ background: color(shade) }} />
      {children}
    </span>
  )
}

function Quantization() {
  const [bits, setBits] = useState(4)
  const [group, setGroup] = useState(8)
  const [w, setW] = useState([0.31, -0.52, 0.8, -0.19, -1.8, 1.2, -0.4, 2.7])
  const [idx, setIdx] = useState(7)
  const { rows, mse, baseline, metadata, payload, limit } = quantize(w, bits, group)
  const r = rows[idx]
  const size = payload + metadata
  const max = Math.max(1, ...w.map(Math.abs))
  const y = (x) => 118 - 85 * (x / max)
  const field = (key, name, n) => (
    <tr>
      <th>{name}</th>
      {rows.map((r, i) => (
        <td className={i === idx ? 'sys-picked' : ''} key={i}>
          <button onClick={() => setIdx(i)}>{fix(r[key], n)}</button>
        </td>
      ))}
    </tr>
  )
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <CircuitBoard size={18} />
            量化前后对比
          </div>
          <div className="row small muted">
            <Key shade="blue">原始权重</Key>
            <Key shade="accent">反量化</Key>
          </div>
        </div>
        <div className="row between">
          <div className="row">
            <span className="muted small">整数位宽</span>
            <Options
              name="位宽"
              values={[2, 3, 4, 8]}
              labels={['2 位', '3 位', '4 位', '8 位']}
              value={bits}
              on={setBits}
            />
          </div>
          <div className="row">
            <span className="muted small">共享缩放因子</span>
            <Options
              name="共享缩放因子"
              values={[8, 4, 2]}
              labels={['整组', '每 4 个', '每 2 个']}
              value={group}
              on={setGroup}
            />
          </div>
        </div>
        <div className="scroll-x">
          <svg viewBox="0 0 800 253" className="sys-quant" role="group" aria-label="点击柱组以编辑权重">
            {[max, max / 2, 0, -max / 2, -max].map((x) => (
              <g key={x}>
                <line
                  x1="62"
                  x2="794"
                  y1={y(x)}
                  y2={y(x)}
                  stroke={color(x ? 'line' : 'muted')}
                  strokeDasharray={x ? '4 4' : undefined}
                />
                <text x="52" y={y(x) + 4} textAnchor="end" fill={color('muted')}>
                  {fix(x, 2)}
                </text>
              </g>
            ))}
            {rows.map(({ w, restored }, i) => (
              <g
                key={i}
                role="button"
                tabIndex="0"
                aria-label={'编辑权重 ' + (i + 1)}
                onClick={() => setIdx(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setIdx(i)
                  }
                }}
                transform={'translate(' + (107 + i * 91) + ',0)'}
              >
                <rect
                  x="-42"
                  y="10"
                  width="84"
                  height="232"
                  rx="9"
                  fill={i === idx ? color('tint') : 'transparent'}
                  fillOpacity=".65"
                />
                {[w, restored].map((v, j) => (
                  <rect
                    key={j}
                    x={j ? 2 : -22}
                    y={y(Math.max(v, 0))}
                    width="20"
                    height={Math.abs(y(v) - 118)}
                    rx="3"
                    fill={color(j ? 'accent' : 'blue')}
                  />
                ))}
                <text
                  textAnchor="middle"
                  y={w < 0 ? y(Math.min(w, restored)) + 16 : y(Math.max(w, restored)) - 8}
                  fill={color('text')}
                >
                  {fix(restored, 2)}
                </text>
                <text textAnchor="middle" y="235" fill={color(i === idx ? 'accent' : 'muted')}>
                  w{i + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <div className="sys-editor">
          <Range
            label={'权重 w' + (idx + 1)}
            min={-5}
            max={5}
            step={0.01}
            value={r.w}
            on={(v) => setW(w.map((a, i) => (idx === i ? v : a)))}
          />
          <div className="sys-eq">
            <Tex block>{String.raw`\begin{aligned}
            \frac{w}{s}&\approx\frac{${r.w}}{${fix(r.scale, 5)}}\approx ${fix(r.w / r.scale, 2)}
            \xrightarrow{\text{舍入}}${r.q}\\[3pt]
            \hat w&\approx ${r.q}\times ${fix(r.scale, 5)}\approx ${fix(r.restored, 4)}\\
            \hat w-w&\approx ${fix(r.error, 4)}
            \end{aligned}`}</Tex>
          </div>
        </div>
        <p className="small muted sys-gap">
          选中柱组或数值后拖动滑块。把 w8 调大，观察其他权重是否也受到影响。编码区间为 [−{limit}, {limit}]。
        </p>
        <div className="scroll-x sys-gap">
          <table className="sys-grid">
            <tbody>
              {field('w', '原值', 2)}
              {field('scale', '缩放', 4)}
              {field('q', '整数', 0)}
              {field('restored', '还原', 3)}
              {field('error', '误差', 3)}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">
          <HardDrive size={18} />
          存储与失真
        </div>
        <div className="sys-metrics">
          <Metric label="FP32 基准" shade="blue">
            {baseline} B
          </Metric>
          <Metric label="压缩后">{size} B</Metric>
          <Metric label="压缩倍数" shade="green">
            {fix(baseline / size, 2)}×
          </Metric>
          <Metric label="均方误差" shade="orange">
            {mse.toPrecision(3)}
          </Metric>
        </div>
        <div className="sys-stackbar sys-gap">
          <div style={{ width: pct(payload / baseline), background: color('accent') }} />
          <div style={{ width: pct(metadata / baseline), background: color('orange') }} />
        </div>
        <div className="row muted small sys-gap">
          <Key shade="accent">整数打包 {payload} B</Key>
          <Key shade="orange">缩放因子 {metadata} B</Key>
          <span>节省 {baseline - size} B，忽略对齐与文件头</span>
        </div>
      </section>
    </div>
  )
}

const distillSteps = 12
function Distillation({ step, setStep, setPlaying }) {
  const [temp, setTemp] = useState(2)
  const [alpha, setAlpha] = useState(0.8)
  const trace = distillationTrace(temp, alpha, distillSteps)
  const { p, q, ce, kl, loss, grad, logits } = trace[step]
  const point = (d, i) => [36 + i * 32, 119 - (96 * d.loss) / trace[0].loss]
  function update(setter) {
    return (v) => {
      setPlaying(false)
      setStep(0)
      setter(v)
    }
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <GraduationCap size={19} />
            下一词元 · 小猫在 ___
          </div>
          <div className="row muted small">
            <Key shade="green">教师</Key>
            <Key shade="accent">学生</Key>
          </div>
        </div>
        <div className="lab-grid">
          <Range label="蒸馏温度 T" value={temp} on={update(setTemp)} min={0.5} max={6} step={0.1} />
          <Range label="软目标权重 α" value={alpha} on={update(setAlpha)} min={0} max={1} step={0.05} />
        </div>
        <div className="sys-bars">
          {['睡觉', '玩耍', '下雨'].map((name, i) => (
            <div key={i} className="sys-duo">
              <strong>
                {name}
                {!i && <span className="badge">标签</span>}
              </strong>
              <Bar value={p[i]} shade="green" label={'教师预测' + name} />
              <span className="mono">{pct(p[i])}</span>
              <Bar value={q[i]} label={'学生预测' + name} />
              <span className="mono">{pct(q[i])}</span>
            </div>
          ))}
        </div>
        <p className="small muted">
          两组概率均使用温度 T。硬标签损失始终使用 T = 1。调节参数会从相同的学生分数重新开始。
        </p>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <div className="panel-title">
            <Target size={18} />
            拟合轨迹
          </div>
          <div className="row between">
            <Metric label="总损失">{fix(loss)}</Metric>
            <Metric label="硬标签交叉熵" shade="blue">
              {fix(ce)}
            </Metric>
            <Metric label="软目标 KL 散度" shade="green">
              {fix(kl)}
            </Metric>
          </div>
          <svg
            viewBox="0 0 442 148"
            className="sys-loss"
            role="img"
            aria-label="总损失随拟合步数变化，虚线为后续计算"
          >
            {[23, 71, 119].map((y, i) => (
              <g key={i}>
                <line x1="36" y1={y} x2="420" y2={y} stroke={color('line')} />
                <text x="30" y={y + 4} textAnchor="end" fill={color('muted')}>
                  {fix((trace[0].loss * (2 - i)) / 2, 1)}
                </text>
              </g>
            ))}
            <polyline
              fill="none"
              stroke={color('muted')}
              strokeDasharray="4 5"
              points={trace.map(point).join(' ')}
            />
            <polyline
              fill="none"
              stroke={color('accent')}
              strokeWidth="3"
              points={trace
                .slice(0, step + 1)
                .map(point)
                .join(' ')}
            />
            {trace.map((d, i) => (
              <g key={i} onClick={() => setStep(i)} style={{ cursor: 'pointer' }}>
                <circle
                  cx={point(d, i)[0]}
                  cy={point(d, i)[1]}
                  r={i === step ? 6 : 3}
                  fill={color(i <= step ? 'accent' : 'muted')}
                />
                <text x={point(d, i)[0]} y="140" textAnchor="middle" fill={color('muted')}>
                  {i}
                </text>
              </g>
            ))}
          </svg>
          <div className="small muted">横轴为已更新次数，虚线展示后续计算。</div>
        </section>
        <section className="panel">
          <div className="panel-title">
            <Sigma size={18} />
            学生分数的梯度
          </div>
          <div className="scroll-x">
            <table className="sys-grid">
              <thead>
                <tr>
                  <th>词元</th>
                  <th>教师</th>
                  <th>学生 z</th>
                  <th>
                    <Tex>{String.raw`\partial\mathcal L/\partial z`}</Tex>
                  </th>
                </tr>
              </thead>
              <tbody>
                {['睡觉', '玩耍', '下雨'].map((x, i) => (
                  <tr key={i}>
                    <th>{x}</th>
                    <td>{[3, 0.6, -1.4][i]}</td>
                    <td>{fix(logits[i])}</td>
                    <td className="sys-picked">{fix(grad[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Tex block>{String.raw`\begin{aligned}
            \mathcal L&=(1-\alpha)\operatorname{CE}+\alpha T^2 D_{\rm KL}\\
            &\approx ${fix(1 - alpha, 2)}\cdot ${fix(ce)}\\
            &\quad +${alpha}\cdot ${temp}^2\cdot ${fix(kl, 5)}\\
            &\approx ${fix(loss)}
          \end{aligned}`}</Tex>
          <p className="note sys-gap">
            直接优化三个学生分数，学习率 0.6。每一步将学生分数减去对应梯度的 0.6 倍，教师保持不变。
          </p>
        </section>
      </div>
    </div>
  )
}

function Memory() {
  const [precision, setPrecision] = useState('FP16')
  const [params, setParams] = useState(1)
  const [batch, setBatch] = useState(4)
  const [seq, setSeq] = useState(2048)
  const elements = batch * seq * 2048 * 24 * 6
  const base = memoryBytes(params * 1e9, elements, false)
  const parts = memoryBytes(params * 1e9, elements, precision !== 'FP32')
  const format = (x) => fix(x / 2 ** 30, 2) + ' GiB'
  const capacity = 24 * 2 ** 30
  const max = Math.max(sum(base), capacity)
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <HardDrive size={18} />
            单卡显存预算 <span className="badge">估算</span>
          </div>
          <Options name="训练精度" values={['FP32', 'FP16', 'BF16']} value={precision} on={setPrecision} />
        </div>
        <div className="sys-memory-controls">
          <Range label="模型参数" unit=" 十亿" value={params} on={setParams} min={0.1} max={8} step={0.1} />
          <Range label="批大小" value={batch} on={setBatch} min={1} max={16} />
          <Range label="序列长度" value={seq} on={setSeq} min={256} max={8192} step={256} />
        </div>
        <div className="sys-budget">
          {[base, parts].map((p, i) => (
            <div key={i}>
              <div className="row between">
                <b>{i ? '当前 · ' + precision : '基准 · FP32'}</b>
                <span className="mono">{format(sum(p))}</span>
              </div>
              <div className="sys-stackbar sys-gap">
                {p.map((s, j) => (
                  <div key={j} style={{ width: pct(s / max), background: color(palette[j]) }} />
                ))}
              </div>
            </div>
          ))}
          <div className="sys-limit" style={{ left: pct(capacity / max) }}>
            <span>24 GiB</span>
          </div>
        </div>
        <div className="scroll-x">
          <table className="sys-grid">
            <thead>
              <tr>
                <th>显存项</th>
                <th>FP32 基准</th>
                <th>当前</th>
                <th>当前分配</th>
              </tr>
            </thead>
            <tbody>
              {['模型权重', '梯度', 'FP32 主副本', 'AdamW 一阶与二阶矩', '中间激活'].map((label, i) => (
                <tr key={label}>
                  <th>
                    <Key shade={palette[i]}>{label}</Key>
                  </th>
                  <td>{format(base[i])}</td>
                  <td>{format(parts[i])}</td>
                  <td>
                    {i === 4
                      ? (precision === 'FP32' ? 4 : 2) + ' B / 元素'
                      : Math.round(parts[i] / (params * 1e9)) + ' B / 参数'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="row between sys-gap">
          <b style={{ color: color(sum(parts) > capacity ? 'red' : 'green') }}>
            {sum(parts) > capacity ? '超出预算 ' : '预算剩余 '}
            {format(Math.abs(capacity - sum(parts)))}
          </b>
          <span className="muted">比基准节省 {format(sum(base) - sum(parts))}</span>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">
          <Layers size={18} />
          精度如何影响预算
        </div>
        <p>
          {precision === 'FP16'
            ? '半精度浮点数含 5 位指数、10 位小数。小梯度容易下溢，常在反传前放大损失，再还原梯度。'
            : precision === 'BF16'
              ? '脑浮点数含 8 位指数、7 位小数。与 FP16 存储相同，动态范围更大，小数精度更低。'
              : '单精度浮点数含 8 位指数、23 位小数。模型权重本身用于更新，无需额外主副本。'}
        </p>
        <Tex block>{String.raw`\begin{aligned}
          A&=6\times24\times ${batch}\times ${seq}\times 2048\\
          \text{激活显存}&=\frac{${precision === 'FP32' ? 4 : 2}A}{2^{30}}\,\mathrm{GiB}
          \approx ${fix(parts[4] / 2 ** 30, 2)}\,\mathrm{GiB}
        \end{aligned}`}</Tex>
        <p className="small muted sys-gap">
          固定每层保存 6 份 [批大小, 序列长度, 2048] 激活，共 24
          层。为便于单独对比，模型参数量与激活规模独立设置。未计通信、临时工作区、显存碎片和额外注意力缓存。
        </p>
      </section>
    </div>
  )
}

const dpSteps = ['按样本分发', '独立预测', '本地反向传播', '归约并取平均', '同步更新']
const tpSteps = ['共享输入', '按列切分', '按行计算局部贡献', '求和归约', '反向传回各分片', '输入梯度归约']
const ppSteps = (m) =>
  Array.from({ length: 2 * (m + 1) }, (_, i) => (i <= m ? '前向' : '反向') + ' · 时隙 ' + (i + 1))
const hardware = ['显卡 A', '显卡 B']

function WorkerFlow({ mode, x, step, setStep }) {
  const d = replicaBatch(x)
  const t = twoLayer(x)
  const dp = mode === 'DP'
  const labels = dp ? dpSteps : tpSteps
  const nodes = dp
    ? d.local.map((r) => [
        'x = ' + r.x + '　目标 ' + r.target,
        '2 × ' + r.x + ' = ' + r.pred,
        '梯度 ' + r.grad,
        '均值 ' + d.grad,
        'w = ' + fix(d.updated, 2),
      ])
    : hardware.map((_, i) => [
        'x = ' + x,
        'h' + (i + 1) + ' = ' + t.hidden[i],
        '贡献 ' + t.contributions[i],
        'ŷ = ' + t.prediction,
        <Tex>{String.raw`\frac{\partial\mathcal L}{\partial h_{${i + 1}}}=${t.dH[i]}`}</Tex>,
        <Tex>{String.raw`\frac{\partial\mathcal L}{\partial x}=${t.dX}`}</Tex>,
      ])
  const info = dp
    ? [
        '两张显卡都保存完整的 w = 2，各自处理一个样本。目标值为 3x。',
        <>
          每张卡独立计算 <Tex>{String.raw`\hat y=wx`}</Tex>，损失为{' '}
          <Tex>{String.raw`\tfrac12(\hat y-3x)^2`}</Tex>。此时尚未传输梯度。
        </>,
        <>
          本地梯度 <Tex>{String.raw`g=(\hat y-3x)x`}</Tex>。两张卡可能计算出不同的更新方向或大小。
        </>,
        <>
          两张卡执行全归约（All-Reduce），再除以 2。
          <Tex block>{String.raw`\bar g=\frac{${d.local[0].grad}+(${d.local[1].grad})}{2}=${d.grad}`}</Tex>
        </>,
        <>
          采用相同的学习率 0.1 更新参数。两份权重保持一致。
          <Tex block>{String.raw`w'=2-0.1\times (${d.grad})=${fix(d.updated, 2)}`}</Tex>
        </>,
      ]
    : [
        '两张卡共享一个输入 x，各自只保存两层权重的一部分。监督目标为 9x，求导时视作固定标签。',
        <>
          第一层按输出维度拆分，<Tex>{String.raw`h_1=2x,\quad h_2=3x`}</Tex>，无需先拼接成完整向量。
        </>,
        <>
          第二层按输入维度拆分。显卡 A 算 <Tex>{String.raw`1\times h_1`}</Tex>，显卡 B 算{' '}
          <Tex>{String.raw`2\times h_2`}</Tex>。
        </>,
        <>
          全归约将局部贡献相加并广播。两张卡都拿到完整输出。
          <Tex block>{String.raw`\hat y=${t.contributions.join('+')}=${t.prediction}`}</Tex>
        </>,
        <>
          损失为 <Tex>{String.raw`\tfrac12(\hat y-9x)^2`}</Tex>。每张卡用相同的上游梯度{' '}
          <Tex>{String.raw`\hat y-9x=${t.dY}`}</Tex>，分别乘以 1、2 得到隐藏层梯度。
        </>,
        <>
          两个分片对输入梯度的贡献相加。
          <Tex
            block
          >{String.raw`\frac{\partial\mathcal L}{\partial x}=2\cdot (${t.dH[0]})+3\cdot (${t.dH[1]})=${t.dX}`}</Tex>
        </>,
      ]
  const sharing = step === 3 || step === 5
  return (
    <>
      <div className="scroll-x sys-gap">
        <div
          className="sys-phases"
          style={{ gridTemplateColumns: 'repeat(' + labels.length + ', minmax(100px,1fr))' }}
        >
          {labels.map((name, i) => (
            <button
              className={i === step ? 'sys-current' : i < step ? 'sys-past' : ''}
              key={name}
              onClick={() => setStep(i)}
              aria-pressed={i === step}
            >
              <span className="mono">{String(i + 1).padStart(2, '0')}</span>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="sys-racks">
        {hardware.map((name, i) => (
          <div key={i} className={'sys-worker sys-worker-' + i}>
            <div className="row">
              <CircuitBoard size={22} />
              <strong>{name}</strong>
            </div>
            <div className="sys-memory">
              {dp
                ? step === 4
                  ? 'w = ' + fix(d.updated, 2)
                  : 'w = 2'
                : 'W₁ = ' + (2 + i) + '　W₂ = ' + (i + 1)}
            </div>
            <div className="sys-state" key={step}>
              {nodes[i][step]}
            </div>
            <span className="small muted">{dp ? '完整模型副本' : '第 ' + (i + 1) + ' 个隐藏通道'}</span>
          </div>
        ))}
        <div key={step} className={'sys-wire' + (sharing ? ' sys-live' : '')}>
          <span>{sharing ? '全归约' : '独立计算'}</span>
          <svg viewBox="0 0 160 54" aria-hidden="true">
            <path
              d="M 3 16 H 157 l -10 -7 M157 16 l -10 7 M157 38 H3 l 10 -7 M3 38 l 10 7"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
            {sharing && (
              <>
                <circle cy="16" cx="5" r="5" fill={color('accent')} />
                <circle cy="38" cx="155" r="5" fill={color('blue')} />
              </>
            )}
          </svg>
          <span className="small">
            {sharing ? (dp ? '梯度均值' : step === 3 ? '部分和' : '梯度和') : '无卡间通信'}
          </span>
        </div>
      </div>
      <div className="note">{info[step]}</div>
    </>
  )
}

function Pipeline({ step, m, setStep }) {
  const schedule = pipeline(m)
  const n = schedule[0].length
  const describe = (item, gpu) => {
    if (!item) return '气泡 · 等待相邻阶段'
    const { batch, forward } = item
    const { hidden, prediction, dH, dX } = twoLayer(batch)
    if (forward)
      return gpu
        ? '接收 h = [' + hidden + ']，预测 ' + prediction
        : 'x = ' + batch + '，发送 h = [' + hidden + ']'
    return gpu ? '发送 ∂L/∂h = [' + dH + ']' : '接收 [' + dH + ']，∂L/∂x = ' + dX
  }
  return (
    <>
      <p className="muted small sys-gap">
        微批 i 的输入 x = i。A 计算 <Tex>{String.raw`h=[2x,3x]`}</Tex>，B 计算{' '}
        <Tex>{String.raw`\hat y=h_1+2h_2`}</Tex>，损失为 <Tex>{String.raw`\tfrac12(\hat y-9x)^2`}</Tex>。标签
        9x 在求导时固定。
      </p>
      <div className="scroll-x sys-gap">
        <div
          className="sys-schedule"
          style={{ gridTemplateColumns: '60px repeat(' + n + ',minmax(45px,1fr))' }}
        >
          <span className="muted small">时隙</span>
          {schedule[0].map((_, t) => (
            <button key={t} className={t === step ? 'accent' : ''} onClick={() => setStep(t)}>
              {t + 1}
            </button>
          ))}
          {schedule.map((row, r) => (
            <React.Fragment key={r}>
              <b>{hardware[r]}</b>
              {row.map((item, t) => (
                <button
                  key={t}
                  aria-pressed={t === step}
                  onClick={() => setStep(t)}
                  className={
                    'sys-slot ' +
                    (!item ? 'sys-idle' : item.forward ? 'sys-front' : 'sys-back') +
                    (t === step ? ' sys-now' : '')
                  }
                >
                  {item ? (item.forward ? 'F' : 'B') + item.batch : '–'}
                </button>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="row muted small sys-gap">
        <Key shade="accent">F 前向</Key>
        <Key shade="green">B 反向</Key>
        <Key shade="line">空闲气泡</Key>
      </div>
      <div className="sys-pipe-info sys-gap">
        {schedule.map((row, i) => (
          <div key={i} className="sys-cell">
            <div className="row">
              <CircuitBoard size={18} />
              <b>{hardware[i]}</b>
              <span className="badge">{row[step] ? '微批 ' + row[step].batch : '空闲'}</span>
            </div>
            <p key={step}>{describe(row[step], i)}</p>
          </div>
        ))}
      </div>
      <div className="note sys-gap">
        忽略通信耗时，每次计算占一个时隙。每卡忙碌 {2 * m} / {n} 个时隙，利用率为 {pct(m / (m + 1))}
        。增加微批数可以降低流水线填充与排空产生的气泡占比。
      </div>
    </>
  )
}

function Parallel({ step, setStep, setSteps, setPlaying }) {
  const [mode, setMode] = useState('DP')
  const [x, setX] = useState(3)
  const [m, setM] = useState(3)
  const pp = mode === 'PP'
  useEffect(() => {
    setSteps(mode === 'DP' ? dpSteps : mode === 'TP' ? tpSteps : ppSteps(m))
  }, [mode, m, setSteps])
  function reset(setter) {
    return (v) => {
      setPlaying(false)
      setStep(0)
      setter(v)
    }
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <Network size={19} />
            双卡训练 <span className="badge">机制模拟</span>
          </div>
          <Options
            name="并行方式"
            values={['DP', 'TP', 'PP']}
            labels={['数据并行', '张量并行', '流水线并行']}
            value={mode}
            on={reset(setMode)}
          />
        </div>
        <div className="sys-editor sys-gap">
          {pp ? (
            <Range label="微批数" value={m} min={1} max={6} on={reset(setM)} />
          ) : (
            <Range
              label={mode === 'DP' ? '显卡 B 的样本 x' : '共享输入 x'}
              value={x}
              min={1}
              max={5}
              on={setX}
            />
          )}
          <div>
            {mode === 'DP'
              ? '数据并行（DP）让不同样本通过相同模型，同步梯度后一起更新。'
              : pp
                ? '流水线并行（PP）按层分段。先完成全部前向，再按逆序反向，跨卡传递激活和激活梯度。'
                : '张量并行（TP）把同一矩阵分片。跟踪一个样本在两个线性层间的局部贡献与梯度。'}
          </div>
        </div>
        {pp ? (
          <Pipeline step={step} m={m} setStep={setStep} />
        ) : (
          <WorkerFlow mode={mode} x={x} step={step} setStep={setStep} />
        )}
      </section>
      <p className="note">
        这里只展示最能区分三种并行方式的环节。数据并行给出一次完整的标量权重更新，张量和流水线并行追踪前向值与反向输入梯度，省略参数梯度与优化器。
      </p>
    </div>
  )
}

const actors = {
  user: [User, '用户', 'muted'],
  agent: [Bot, '智能体', 'accent'],
  catalog: [Database, '商品库', 'blue'],
  calc: [Calculator, '计算器', 'green'],
  env: [BadgeCheck, '环境', 'orange'],
}

function Agent({ step, setStep, setSteps, setPlaying }) {
  const [qty, setQty] = useState(4)
  const [path, setPath] = useState(0)
  const [p, setP] = useState(0.6)
  const [baseline, setBaseline] = useState(0.5)
  const tool = path !== 2
  const { steps, reward } = shopTrace(qty, tool, path === 1)
  const { advantage, delta, next } = policyUpdate(tool, p, reward, baseline)
  const final = step === steps.length - 1
  useEffect(() => {
    setSteps(shopTrace(1, path !== 2, path === 1).steps.map((s) => s[1]))
  }, [path, setSteps])
  const selectPath = (x) => {
    setPlaying(false)
    setStep(0)
    setPath(x)
  }
  const [active, title, details] = steps[step]
  const [Icon, actor, shade] = actors[active]
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <Workflow size={18} />
            智能体循环 <span className="badge">本地规则模拟</span>
          </div>
          <Options
            name="决策轨迹"
            values={[0, 1, 2]}
            labels={['调用工具', '超时重试', '直接回答']}
            value={path}
            on={selectPath}
          />
        </div>
        <div className="sys-editor sys-gap">
          <Range label="购买数量" unit=" 本" min={1} max={8} value={qty} on={setQty} />
          <div className="row">
            <User size={18} />
            {steps[0][2]}
          </div>
        </div>
        <div className="sys-flow">
          {Object.entries(actors).map(([key, [Glyph, label, c]], i) => (
            <div key={key} style={{ '--sys-hue': color(c) }} className={active === key ? 'sys-present' : ''}>
              {i > 0 && <span className="sys-divider" />}
              <div>
                <Glyph size={24} />
              </div>
              {label}
            </div>
          ))}
        </div>
        <div className="sys-call" key={step} style={{ '--sys-hue': color(shade) }}>
          <Icon size={25} />
          <div>
            <b>
              {actor} · {title}
            </b>
            <p>{details}</p>
          </div>
        </div>
        <div className="small muted sys-gap">
          角色栏标记当前事件的发出方。下方轨迹可回看每次动作和工具返回的观察结果。
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <div className="panel-title">
            <MessagesSquare size={18} />
            交互轨迹{' '}
            <span className="badge">
              {step + 1} / {steps.length}
            </span>
          </div>
          <div className="sys-trace">
            {steps.slice(0, step + 1).map(([key, t, d], i) => {
              const [Glyph, label, c] = actors[key]
              return (
                <button key={i} className={i === step ? 'sys-selected' : ''} onClick={() => setStep(i)}>
                  <Glyph size={17} color={color(c)} />
                  <span>
                    <strong>
                      {label} · {t}
                    </strong>
                    <br />
                    {d}
                  </span>
                </button>
              )
            })}
          </div>
          {!final && (
            <button className="btn sys-gap" onClick={() => setStep(step + 1)}>
              推进一轮事件 <ArrowRight size={15} />
            </button>
          )}
        </section>
        <section className="panel">
          <div className="panel-title">
            <GitFork size={18} />
            用回报调整策略
          </div>
          <div className="lab-stack">
            <Range label="调用工具的概率 p" value={p} min={0.05} max={0.95} step={0.05} on={setP} />
            <Range label="期望回报基线" value={baseline} min={0} max={1} step={0.05} on={setBaseline} />
            <div>
              <div className="row between small muted">
                更新前 <span className="mono">{pct(p)}</span>
              </div>
              <Bar value={p} label="调用工具的初始概率" />
            </div>
            {final ? (
              <>
                <div>
                  <div className="row between small muted">
                    更新后 <span className="mono">{pct(next)}</span>
                  </div>
                  <Bar value={next} shade="green" label="更新后调用工具的概率" />
                </div>
                <div className="row between">
                  <Metric label="回报 R">{fix(reward, 2)}</Metric>
                  <Metric label="优势 A">{fix(advantage, 2)}</Metric>
                  <Metric label="分数变化 Δz">{fix(delta, 3)}</Metric>
                </div>
                <div className="note">
                  选中的轨迹{tool ? '调用' : '未调用'}工具。调用工具的概率
                  {delta > 0 ? '上升' : delta < 0 ? '下降' : '不变'}。
                  <Tex
                    block
                  >{String.raw`\Delta z=${fix(advantage, 2)}\cdot(${Number(tool)}-${p})\approx ${fix(delta, 3)}`}</Tex>
                </div>
              </>
            ) : (
              <button
                className="btn active"
                onClick={() => {
                  setPlaying(false)
                  setStep(steps.length - 1)
                }}
              >
                跳至环境评分，查看策略更新 <ArrowRight size={15} />
              </button>
            )}
            <p className="muted small">
              正确得 1 分，每次调用扣 0.05
              分，含重试。手动指定一条轨迹，只对首次是否调用工具做单样本策略梯度演示，学习率为 1。调节 p
              不会重新抽样。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

function Evaluation() {
  const n = 20
  const [samples, setSamples] = useState(Array.from({ length: n }, (_, i) => [1, 5, 8, 16].includes(i)))
  const [k, setK] = useState(4)
  const [hard, setHard] = useState(true)
  const [leak, setLeak] = useState(4)
  const [bias, setBias] = useState(2)
  const [swap, setSwap] = useState(false)
  const c = samples.filter(Boolean).length
  const rate = passAtK(n, c, k)
  // Same 10 easy questions for all settings. Hard cases are ordered from lowest base success.
  const total = hard ? 20 : 10
  const leaked = hard ? leak : 0
  const correct = [3, 6].map((base) => (hard ? 10 + Math.min(10, base + leaked) : 10))
  const judge = (first) => {
    const diff = (first ? 1 : -1) * bias - 1
    return diff === 0 ? '平局' : diff > 0 ? 'A 胜' : 'B 胜'
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="panel-title">
            <ListChecks size={18} />
            至少一次命中 · Pass@k
          </div>
          <span className="small muted">同一题的 {n} 个候选解</span>
        </div>
        <div className="lab-grid">
          <div>
            <div className="sys-attempts">
              {samples.map((v, i) => (
                <button
                  key={i}
                  onClick={() => setSamples(samples.map((b, j) => (i === j ? !b : b)))}
                  aria-pressed={v}
                  aria-label={'候选 ' + (i + 1) + ' 通过'}
                  className={v ? 'sys-pass' : ''}
                >
                  {v && <Check size={14} />}
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="small muted sys-gap">
              点击候选解切换测试结果，绿色表示通过。当前有 {c} 个通过，{n - c} 个失败。
            </p>
            <div className="sys-gap">
              <Range label="不放回抽取 k 个" min={1} max={n} value={k} on={setK} />
            </div>
            <div className="note sys-gap mono">
              <Tex
                block
              >{String.raw`1-\frac{\binom{${n - c}}{${k}}}{\binom{${n}}{${k}}}\approx ${fix(100 * rate, 1)}\%`}</Tex>
            </div>
          </div>
          <div>
            <div className="row between">
              <Metric label="单次通过率" shade="green">
                {pct(c / n)}
              </Metric>
              <Metric label={'Pass@' + k}>{pct(rate)}</Metric>
            </div>
            <div className="sys-probability">
              {samples.map((_, i) => {
                const p = passAtK(n, c, i + 1)
                return (
                  <button
                    key={i}
                    className={k === i + 1 ? 'sys-current' : ''}
                    onClick={() => setK(i + 1)}
                    aria-label={'k = ' + (i + 1) + '，通过率 ' + pct(p)}
                    title={pct(p)}
                  >
                    <span style={{ height: pct(p) }} />
                    <small>{i + 1}</small>
                  </button>
                )
              })}
            </div>
            <p className="small muted sys-gap">
              横轴 k，柱高为至少命中一次的概率。候选数量相同，k 越大，区分度可能越低。
            </p>
          </div>
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <div className="panel-title">
            <TriangleAlert size={18} />
            污染与饱和 <span className="badge">模拟</span>
          </div>
          <div className="lab-stack">
            <Options
              name="评测题库"
              values={[false, true]}
              labels={['仅基础题', '加入进阶题']}
              value={hard}
              on={setHard}
            />
            {hard && (
              <Range label="训练中泄露的进阶题" value={leak} on={setLeak} min={0} max={10} unit=" 题" />
            )}
            {correct.map((v, i) => (
              <div key={i}>
                <div className="row between">
                  模型 {i ? 'B' : 'A'}
                  <b className="mono">
                    {v} / {total} · {pct(v / total)}
                  </b>
                </div>
                <Bar value={v / total} shade={i ? 'green' : 'accent'} />
              </div>
            ))}
            <p className="note">
              {correct[0] === correct[1]
                ? '两者都达到满分，评测饱和，无法分出高下。'
                : '当前分差为 ' +
                  (correct[1] - correct[0]) * 5 +
                  ' 个百分点。把泄露数调为 0，比较干净题库上的结果。'}
            </p>
            <p className="small muted">
              两者均答对 10 道基础题。10 道进阶题由难到易，A 原本能答对最后 3 道，B 答对最后 6
              道。假设从最难的题开始泄露，见过就能答对。
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-title">
            <Scale size={18} />
            大模型裁判 <span className="badge">位置偏差模拟</span>
          </div>
          <div className="lab-stack">
            <Range label="首位加分" min={0} max={3} step={0.5} value={bias} on={setBias} />
            <div>
              {(swap ? [1, 0] : [0, 1]).map((i, pos) => (
                <div className="row between sys-answer" key={i}>
                  <b>回答 {i ? 'B' : 'A'}</b>
                  <span className="mono">
                    {7 + i} + {pos ? 0 : bias} = {7 + i + (pos ? 0 : bias)}
                  </span>
                </div>
              ))}
            </div>
            <div className="row between">
              <button className="btn" onClick={() => setSwap(!swap)}>
                <ArrowRightLeft size={15} />
                交换顺序
              </button>
              <strong className="accent">{judge(!swap)}</strong>
            </div>
            <div className="note">
              正序 {judge(true)}，反序 {judge(false)}。
              {judge(true) === judge(false) ? '二次评判一致。' : '顺序影响判定，需独立复核。'}
            </div>
            <p className="small muted">
              LLM-as-a-Judge 指让语言模型给回答打分或排序。这里以基础分 7、8
              和一个可调偏差代替真实裁判。交换顺序无法排查所有偏差。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

export default [
  {
    id: 'quantization',
    group: 8,
    title: '权重量化',
    en: 'Weight Quantization',
    desc: '把浮点权重映射到有限的整数刻度，比较位宽和分组对存储、还原误差的影响。',
    tags: ['压缩', 'INT4', 'INT8', '对称量化', 'FP32', 'scale', 'MSE'],
    theory:
      '浮点权重在大模型中占用大量存储。对称量化让一组权重共享一个缩放因子 s。先除以 s 并舍入得到整数，再乘回 s 得到近似权重。采用窄范围编码，正负刻度数相等，全零组令 s = 1。\n把 w8 调到 5，切换整组与每 2 个权重共享缩放因子，比较均方误差和实际节省的字节。示例按单精度浮点数（FP32）存储缩放因子，舍入正好居中时远离零。',
    formula: String.raw`\begin{aligned}
  Q&=2^{b-1}-1,\quad s=\frac{\max_i|w_i|}{Q}\\[5pt]
  q_i&=\operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{w_i}{s}\right),-Q,Q\right)\\[5pt]
  \hat w_i&=s q_i,\qquad\operatorname{MSE}=\frac1n\sum_{i=1}^n(\hat w_i-w_i)^2
\end{aligned}`,
    pitfall: '4 位权重不一定把模型压缩到原先的八分之一。还要存缩放因子，且低均方误差不能保证生成质量不变。',
    code: `Q = 2 ** (bits - 1) - 1
for g in groups:
    peak = max(abs(w) for w in g)
    s = float32(peak / Q if peak else 1)
    q = [sign(w) * min(Q, floor(abs(w/s)+.5))
         for w in g]
    restored = [u*s for u in q]`,
    Component: Quantization,
  },
  {
    id: 'distill',
    group: 8,
    title: '知识蒸馏',
    en: 'Knowledge Distillation',
    desc: '让学生模仿教师的完整预测分布，逐步追踪软目标与真实标签如何共同影响梯度。',
    tags: ['蒸馏温度', 'KL 散度', '软标签', '教师模型', '学生模型', 'distillation'],
    steps: Array.from({ length: distillSteps + 1 }, (_, i) => (i ? '更新学生分数 ' + i : '初始分布')),
    theory:
      '教师的非首选词也含有信息。提高温度 T 会让较小概率更明显。用相对熵（KL 散度）衡量学生与教师的差异，同时用交叉熵鼓励学生预测正确标签。\n此处直接优化学生输出的三个原始分数 z。设 α = 1，观察拟合教师时“玩耍”和“下雨”的差异。再设 α = 0，看学生是否仍要模仿教师。',
    formula: String.raw`\begin{aligned}
  p&=\operatorname{softmax}\left(\frac{z_{\rm teacher}}{T}\right),\quad q=\operatorname{softmax}\left(\frac{z}{T}\right)\\[5pt]
  \mathcal L&=(1-\alpha)\operatorname{CE}(z,y)+\alpha T^2D_{\rm KL}(p\Vert q)\\[5pt]
  \nabla_z\mathcal L&=(1-\alpha)\bigl(\operatorname{softmax}(z)-\operatorname{onehot}(y)\bigr)\\[5pt]
  &\quad+\alpha T(q-p)
\end{aligned}`,
    pitfall:
      '比较温度时，单看蒸馏 KL 值变小可能产生误导。高温会同时压平两组分布，常乘以 T² 补偿梯度尺度变化。',
    code: `p = softmax(teacher.detach() / T)
q = softmax(z / T)
kl = (p * (p.log() - q.log())).sum()
ce = -log_softmax(z)[0]
loss = (1 - alpha) * ce + alpha * T**2 * kl
grad = autograd.grad(loss, z)[0]
z = z - 0.6 * grad`,
    Component: Distillation,
  },
  {
    id: 'memory',
    group: 8,
    title: '混合精度与显存',
    en: 'Mixed Precision',
    desc: '拆解权重、梯度、优化器和激活占用，检查不同精度和序列长度下的单卡显存预算。',
    tags: ['训练系统', '显存构成', 'AdamW', 'FP32', 'FP16', 'BF16', '半精度', '显存估算'],
    theory:
      '混合精度在部分计算中使用 16 位浮点数，配合高精度更新来节省显存和计算。示例的 AdamW 优化器保留两个单精度矩估计，低精度权重另外保留一份单精度主副本。\n保持其他条件不变，切换 32 位和 16 位，观察减少的是哪一项。这里 1 GiB = 2³⁰ 字节。',
    formula: String.raw`\begin{aligned}
  N&=\text{参数量},\quad A=\text{激活元素数}\\[5pt]
  b&=\text{每个模型元素的字节数}\\[5pt]
  \text{权重和梯度}&=2bN,\qquad\text{优化器两矩}=8N\\[5pt]
  \text{额外主权重}&=4N\cdot\mathbf1[\text{混合精度}],\qquad\text{激活}=bA
\end{aligned}`,
    pitfall:
      '权重减半不代表总显存减半。真实训练的峰值还取决于分片、重计算、注意力实现与分配器。示例采用显式主权重、低精度梯度这一种实现。',
    code: `b = 4 if precision == "FP32" else 2
weights = gradients = b * N
master = 4 * N if b == 2 else 0
moments = 2 * 4 * N
acts = 6 * 24 * batch * length * 2048 * b
GiB = (weights + gradients + master
       + moments + acts) / 2**30`,
    Component: Memory,
  },
  {
    id: 'parallel',
    group: 8,
    title: '分布式训练',
    en: 'Distributed Training',
    desc: '在两张显卡上分别切分样本、矩阵和网络层，观察必须跨卡传递的数据。',
    tags: [
      '数据并行',
      '张量并行',
      '流水线并行',
      'DP',
      'PP',
      'TP',
      'All-Reduce',
      '全归约',
      'GPipe',
      'Megatron',
      '通信',
    ],
    steps: dpSteps,
    theory:
      '数据并行复制模型，分配不同样本，再同步梯度。张量并行将同一层切成分片，只在需要完整结果时通信。流水线并行让两张卡各负责一段网络，交接激活与梯度。\n张量和流水线使用同一个两层线性网络。张量并行输入设为 3，再到流水线模式定位第 3 个微批，比较两边的前向结果和梯度。',
    formula: String.raw`\begin{aligned}
  \text{数据并行}\quad w'&=w-\eta\frac{g_1+g_2}{2}\\[5pt]
  \text{张量并行}\quad h&=[2x,3x],\quad\hat y=h_1+2h_2\\[5pt]
  \text{两阶段利用率}&=\frac{m}{m+1},\quad m=\text{微批数}
\end{aligned}`,
    pitfall:
      '全归约会把归约结果发给每张卡。数据并行常按样本数求平均，张量并行合并局部贡献时要用求和。这里数据并行每卡样本数相同。',
    code: `# 数据并行，每张卡有一个样本
grad = (w*x - 3*x) * x
w = w - 0.1 * all_reduce_sum(grad) / 2

# 张量并行，两卡各保留一条通道
h = x * [2, 3][rank]
pred = all_reduce_sum(h * [1, 2][rank])
dh = (pred - 9*x) * [1, 2][rank]
dx = all_reduce_sum(dh * [2, 3][rank])

# 流水线，stage 为 0 或 1
for t in range(2 * (m+1)):
    if t < m + 1:
        i = t - stage + 1
        if 1 <= i <= m: forward(stage, i)
    else:
        i = m - (t - (m+1) - (1-stage))
        if 1 <= i <= m: backward(stage, i)`,
    Component: Parallel,
  },
  {
    id: 'agent',
    group: 9,
    title: '智能体与工具',
    en: 'Agent Loop',
    desc: '跟踪智能体查询价格、处理超时、调用计算器的完整轨迹，用环境回报更新决策概率。',
    tags: [
      '工具调用',
      '智能体强化学习',
      '环境',
      '交互轨迹',
      'REINFORCE',
      '策略梯度',
      'Agent Loop',
      'tool calling',
      'ReAct',
    ],
    steps: shopTrace(4, true, false).steps.map((s) => s[1]),
    theory:
      '智能体循环在当前观察下选择动作，工具返回新的观察，直到智能体提交答案或预算耗尽。本实验用确定性规则模拟商品库和计算器。策略学习仅对首次是否调用工具进行建模。\n在“直接回答”轨迹里，如果回报低于基线，即使没选工具，下一次调用工具的概率也会增加。切到“超时重试”观察扣分如何传递回初始决策。',
    formula: String.raw`\begin{aligned}
  R&=\mathbf1[\text{正确}]-0.05\times\text{调用次数}\\[5pt]
  A&=R-\text{基线},\quad a=\mathbf1[\text{选择调用工具}]\\[5pt]
  p&=\sigma(z),\qquad \pi(a)=p^a(1-p)^{1-a}\\[5pt]
  \Delta z&=\eta A\frac{\partial\ln\pi(a)}{\partial z}=\eta A(a-p)
\end{aligned}`,
    pitfall:
      '每条轨迹只给出一种可能的梯度。这里手动选择动作以检查条件更新，重复挑选喜欢的轨迹会改变抽样分布，不能直接当作无偏的在线学习。',
    code: `if action == 1:
    item = lookup_with_retry("笔记本")
    answer = checkout(item, qty)
else:
    answer = checkout(stale_item, qty)

reward = float(answer == expected) - .05 * calls
advantage = reward - baseline
z = log(p / (1-p))
z += advantage * (action - p)
new_p = sigmoid(z)`,
    Component: Agent,
  },
  {
    id: 'evaluation',
    group: 9,
    title: '评测与偏差',
    en: 'Model Evaluation',
    desc: '从候选解的通过情况估计 Pass@k，再检查评测污染、饱和和大模型裁判的位置偏差。',
    tags: [
      'pass@k',
      '通过率',
      '评测污染',
      '评测饱和',
      '位置偏差',
      '大模型裁判',
      'LLM-as-a-Judge',
      'HumanEval',
    ],
    theory:
      'Pass@k 是抽取 k 个候选解至少一个通过全部测试的概率。对同一题已有 n 个独立同分布生成的候选解，其中 c 个通过，可在候选集上用无放回组合估计。多题评测通常对各题结果取平均。\n点击候选解修改通过数，比较 k = 1 与 k = 10。试试加入泄露题和对调回答顺序，观察评分如何失去区分度。',
    formula: String.raw`\begin{aligned}
  \operatorname{Pass@k}&=1-\frac{\binom{n-c}{k}}{\binom{n}{k}}\\[5pt]
  &=1\quad\text{当 } n-c<k
\end{aligned}`,
    pitfall:
      '不能直接把观测通过率 c/n 代入 1 − (1 − c/n)ᵏ 作为相同的无偏估计。更大的 k 还意味着更高的采样预算，比较模型时应统一预算。',
    code: `from math import comb

def pass_at_k(n, c, k):
    assert 1 <= k <= n and 0 <= c <= n
    return 1 - comb(n-c, k) / comb(n, k)

# 将两次裁判的结果映射回原始回答
first = judge(A, B)
second = judge(B, A)
if winner_id(first) != winner_id(second):
    flag_for_review()`,
    Component: Evaluation,
  },
]
