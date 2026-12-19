import React, { useState, useId } from 'react'
import {
  ChartSpline,
  Scale,
  Target,
  FlaskConical,
  ChartNoAxesColumn,
  CircleCheck,
  CircleX,
  MoveHorizontal,
} from 'lucide-react'
import { Tex } from '../Tex.jsx'
import { fits, estimate, optimum, maxLength, reductions, samples, signal } from './frontier.js'
import './frontier.css'

const t = String.raw
const colors = ['var(--accent)', 'var(--green)', 'var(--blue)']
const budgets = [19, 20, 21, 22, 23, 24]
const fixed = (x, k = 3) => x.toFixed(k)
function count(x) {
  if (x >= 1e12) return +(x / 1e12).toPrecision(3) + ' T'
  if (x >= 1e9) return +(x / 1e9).toPrecision(3) + ' B'
  return +(x / 1e6).toPrecision(3) + ' M'
}
function Options({ labels, value, onChange }) {
  return (
    <div className="fr-options">
      {labels.map((label, i) => (
        <button key={label} aria-pressed={i === value} onClick={() => onChange(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}
function Readout({ name, value, shade = 'var(--text)' }) {
  return (
    <div>
      <span className="muted small">{name}</span>
      <strong className="mono" style={{ color: shade }}>
        {value}
      </strong>
    </div>
  )
}
const ratioAt = (x) => 320 / 256 ** x
const position = (r) => Math.log2(320 / r) / 8
function Profile({ compute, values, best, change, selected }) {
  const id = useId()
  const W = 546,
    H = 284,
    left = 54,
    top = 18,
    width = 460,
    height = 204
  const curves = fits.map((fit) =>
    Array.from({ length: 129 }, (_, i) => estimate(fit, compute, ratioAt(i / 128))),
  )
  const low = Math.min(...best.map((s) => s.loss))
  const span = Math.max(...curves.flat().map((s) => s.loss)) - low
  const x = (r) => left + width * position(r)
  const y = (v) => top + height * (1 - ((v - low) / span) * 0.84 - 0.07)
  const path = (points) =>
    points.map(({ ratio, loss }, i) => (i ? 'L' : 'M') + x(ratio) + ' ' + y(loss)).join(' ')
  const here = x(values[0].ratio)
  function point(e) {
    const svg = e.currentTarget,
      coords = svg.createSVGPoint()
    coords.x = e.clientX
    coords.y = e.clientY
    const local = coords.matrixTransform(svg.getScreenCTM().inverse())
    change(ratioAt(Math.min(1, Math.max(0, (local.x - left) / width))))
  }
  return (
    <svg
      className="fr-profile"
      viewBox={'0 0 ' + W + ' ' + H}
      role="img"
      aria-label="两种缩放律预测的损失随参数量先降后升，可拖动或使用参数量滑块"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        point(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e)
      }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors[selected]} stopOpacity=".2" />
          <stop offset="100%" stopColor={colors[selected]} stopOpacity=".025" />
        </linearGradient>
      </defs>
      <text x={left} y="12">
        预测损失
      </text>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = low + (span * i) / 4
        return (
          <g key={i}>
            <line
              x1={left}
              y1={y(v)}
              x2={left + width}
              y2={y(v)}
              stroke="var(--line)"
              strokeDasharray="4 4"
            />
            <text x={left - 8} y={y(v) + 4} textAnchor="end">
              {fixed(v, 2)}
            </text>
          </g>
        )
      })}
      <path
        d={path(curves[selected]) + ' V ' + (top + height) + ' H ' + left + 'Z'}
        fill={'url(#' + id + ')'}
      />
      <line x1={left} y1={top + height} x2={left + width} y2={top + height} stroke="var(--border)" />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <text key={v} x={left + v * width} y={top + height + 22} textAnchor="middle">
          {count(estimate(fits[0], compute, ratioAt(v)).n)}
        </text>
      ))}
      <text x={left + width / 2} y="275" textAnchor="middle">
        参数量 N（对数轴）
      </text>
      <line x1={here} x2={here} y1={top} y2={top + height} stroke="var(--muted)" strokeDasharray="4 3" />
      {curves.map((points, i) => {
        const bx = x(best[i].ratio),
          by = y(best[i].loss)
        return (
          <g key={i}>
            <path
              d={path(points)}
              fill="none"
              stroke={colors[i]}
              strokeWidth={i === selected ? 3.5 : 2}
              strokeDasharray={i === selected ? 'none' : '5 4'}
            />
            <rect
              x={bx - 5}
              y={by - 5}
              width="10"
              height="10"
              fill={colors[i]}
              stroke="var(--panel)"
              strokeWidth="1.5"
              transform={'rotate(45 ' + bx + ' ' + by + ')'}
            >
              <title>
                {fits[i].label}最低点 {count(best[i].n)}
              </title>
            </rect>
            <circle
              cx={here}
              cy={y(values[i].loss)}
              r={i === selected ? 7 : 5}
              fill="var(--panel)"
              stroke={colors[i]}
              strokeWidth="3"
            />
          </g>
        )
      })}
    </svg>
  )
}
function Scaling({ step, setStep, setPlaying }) {
  const [ratio, change] = useState(5),
    [key, pick] = useState(0)
  const exponent = budgets[step],
    compute = 10 ** exponent
  const best = fits.map((fit) => optimum(fit, compute))
  const values = fits.map((fit) => estimate(fit, compute, ratio))
  const cur = values[key],
    opt = best[key],
    f = fits[key]
  const atBest = Math.abs(Math.log(ratio / opt.ratio)) < 0.001
  const knobs = (v) => {
    setPlaying(false)
    change(v)
  }
  return (
    <div className="lab-stack fr-lab">
      <div className="panel">
        <div className="row between fr-head">
          <div className="panel-title">
            <ChartSpline size={18} />
            等算力损失曲线
          </div>
          <span className="badge">经验拟合 · {exponent > 21 ? '外推区间' : '训练预算估算'}</span>
        </div>
        <div className="fr-split">
          <div>
            <div className="row between fr-key">
              <div className="row">
                {fits.map((f, i) => (
                  <button key={i} style={{ color: colors[i] }} onClick={() => pick(i)}>
                    <i />
                    {f.label}
                  </button>
                ))}
              </div>
              <span>◆ 各自最低点　○ 当前配置</span>
            </div>
            <Profile compute={compute} values={values} best={best} selected={key} change={knobs} />
            <div className="fr-hint">
              <MoveHorizontal size={15} />
              拖动图中竖线，观察固定预算下的两条曲线
            </div>
          </div>
          <div className="fr-controls">
            <div>
              <div className="row between">
                <b>浮点运算预算 C</b>
                <Tex>{t`10^{${exponent}}\;\mathrm{FLOPs}`}</Tex>
              </div>
              <input
                aria-label="计算量的十进制指数"
                type="range"
                min={0}
                max={budgets.length - 1}
                step="1"
                value={step}
                onChange={(e) => {
                  setPlaying(false)
                  setStep(+e.target.value)
                }}
              />
              <div className="row between muted small">
                <span>10¹⁹</span>
                <span>10²⁴</span>
              </div>
            </div>
            <div>
              <div className="row between">
                <b>参数量 N</b>
                <b className="mono accent">{count(cur.n)}</b>
              </div>
              <input
                aria-label="对数参数量"
                type="range"
                min={0}
                max={1}
                step=".0001"
                value={position(ratio)}
                onChange={(e) => knobs(ratioAt(+e.target.value))}
              />
              <div className="row between muted small">
                <span>小模型 · 多数据</span>
                <span>大模型 · 少数据</span>
              </div>
            </div>
            <div className="fr-stats">
              <Readout name="训练词元 D" value={count(cur.d)} />
              <Readout name="每参数词元数 D/N" value={fixed(ratio, 1)} />
            </div>
            <div className="row">
              <button className="btn" onClick={() => knobs(5)}>
                5 词元 / 参数
              </button>
              <button className="btn" onClick={() => knobs(20)}>
                20 词元 / 参数
              </button>
            </div>
          </div>
        </div>
        <p className="small muted fr-sub">
          M、B、T 分别表示百万、十亿、万亿。切换运算预算会保持 D/N
          不变。实线为下方正在拆解的拟合，图中所有点均由经验公式计算。
        </p>
      </div>
      <div className="panel">
        <div className="row between fr-head">
          <div className="panel-title">
            <Scale size={18} />
            同一份预算，两种最佳分配
          </div>
          <Options labels={fits.map((f) => f.label)} value={key} onChange={pick} />
        </div>
        <div className="fr-compare">
          {fits.map((fit, i) => (
            <button
              key={i}
              className={key === i ? 'fr-active' : ''}
              style={{ '--fr-c': colors[i] }}
              onClick={() => {
                pick(i)
                knobs(best[i].ratio)
              }}
            >
              <b>
                {fit.label} · {i ? '2024' : '2022'}
              </b>
              <span>
                <Tex>N_*</Tex>　{count(best[i].n)}
              </span>
              <span>
                <Tex>D_*</Tex>　{count(best[i].d)}
              </span>
              <span>
                <Tex>D_* / N_*</Tex>　{fixed(best[i].ratio, 1)}
              </span>
              <strong>
                <Target size={15} />
                定位最低点
              </strong>
            </button>
          ))}
        </div>
        <div className="fr-stats">
          <Readout name="当前预测损失" value={fixed(cur.loss, 4)} shade={colors[key]} />
          <Readout name="可达最低损失" value={fixed(opt.loss, 4)} />
          <Readout name="额外损失" value={'+' + fixed(Math.max(0, cur.loss - opt.loss), 4)} />
        </div>
        <Tex block>{t`\widehat L=${f.E}+\frac{${f.A}}{N^{${f.alpha}}}+\frac{${f.B}}{D^{${f.beta}}}`}</Tex>
        <div className="fr-bars">
          {[
            ['模型项', cur.parameterTerm, 'var(--blue)'],
            ['数据项', cur.dataTerm, 'var(--orange)'],
          ].map(([name, v, c]) => (
            <div key={name}>
              <span>{name}</span>
              <div>
                <i style={{ width: (100 * v) / (cur.parameterTerm + cur.dataTerm) + '%', background: c }} />
              </div>
              <b className="mono">{fixed(v, 4)}</b>
            </div>
          ))}
        </div>
        <div className="note">
          {atBest
            ? '已接近最低点。此时两项对参数量对数的边际影响互相抵消。'
            : ratio < opt.ratio
              ? '当前模型参数偏多。保持预算，减少参数、增加训练词元，可向最低点靠近。'
              : '当前模型参数偏少。保持预算，增加参数、减少训练词元，可向最低点靠近。'}{' '}
          在此拟合下，预算翻倍时最优参数量乘以 {fixed(2 ** (f.beta / (f.alpha + f.beta)), 2)}。
        </div>
        <p className="small muted fr-sub">
          模型项和数据项的条长表示它们在可约损失中的占比，不含常数项。原始拟合来自 Chinchilla
          第三种方法。两套系数均按 Besiroglu 等（2024）式 3、4，复现数据从原文图中重建。预算超过 10²¹
          时尤其注意外推风险。
        </p>
      </div>
    </div>
  )
}

const letters = ['A', 'B', 'C', 'D']
function Coefficients({ rows, step, totals, pick }) {
  const values = rows.map((row) => row.coeff.map((c) => c * (totals ? row.length : 1)))
  const peak = Math.max(1e-8, ...values.flat().map(Math.abs))
  return (
    <div className="fr-coeff">
      <div className="fr-coeff-row">
        <b />
        {reductions.map((s, i) => (
          <b style={{ color: colors[i] }} key={s}>
            {s}
          </b>
        ))}
      </div>
      {values.map((v, i) => (
        <button className={'fr-coeff-row ' + (step === i ? 'fr-pick' : '')} key={i} onClick={() => pick(i)}>
          <b>{letters[i]}</b>
          {v.map((c, j) => (
            <div key={j}>
              <div className="fr-axis">
                <i
                  style={{
                    background: c < 0 ? 'var(--orange)' : 'var(--green)',
                    width: (Math.abs(c) / peak) * 49 + '%',
                    left: c < 0 ? 50 + (c / peak) * 49 + '%' : '50%',
                  }}
                />
              </div>
              <span className="mono">
                {c > 0 ? '+' : ''}
                {fixed(c, 4)}
              </span>
            </div>
          ))}
        </button>
      ))}
      <div className="fr-hint">以 0 为中心，左侧为负，右侧为正。每种视图内部共用刻度。</div>
    </div>
  )
}
function RLVR({ step, setStep, setPlaying }) {
  const [group, setGroup] = useState(samples)
  const [inspect, check] = useState(false)
  const [total, aggregate] = useState(0)
  const { rows, count, sigma, wins, mean } = signal(group, inspect)
  const current = rows[step],
    sample = group[step],
    letter = letters[step]
  function pick(i) {
    setPlaying(false)
    setStep(i)
  }
  function update(field, value) {
    setPlaying(false)
    setGroup(group.map((r, i) => (i === step ? { ...r, [field]: value } : r)))
  }
  function preset(n) {
    check(false)
    pick(n === 3 ? 3 : 0)
    setGroup(
      samples.map((r, i) => ({
        ...r,
        final: (n === 3 ? i !== 2 : i < n) ? 14 : 20,
        middle: i === 2 ? 10 : i === 3 && n === 3 ? 10 : 12,
      })),
    )
  }
  const relative = rows.find(
    (r, i) => i !== step && r.reward === current.reward && r.length !== current.length,
  )
  const numer = fixed(current.advantage, 4),
    delta = fixed(current.delta)
  return (
    <div className="lab-stack fr-lab">
      <section className="panel">
        <div className="row between fr-head">
          <div className="panel-title">
            <FlaskConical size={18} />
            同一道题，四条回答
          </div>
          <span className="badge">可验证奖励 · 机制模拟</span>
        </div>
        <div className="fr-task row between">
          <div className="row">
            <b>题目</b>
            <Tex>{t`2+3\times4\;=\;?`}</Tex>
          </div>
          <Options labels={['只验答案', '加验已写步骤']} value={+inspect} onChange={(v) => check(!!v)} />
        </div>
        <div className="fr-list">
          {rows.map((r, i) => (
            <button
              className={'fr-record ' + (i === step ? 'fr-pick' : '')}
              onClick={() => pick(i)}
              key={i}
              aria-pressed={i === step}
              aria-label={'查看回答 ' + letters[i]}
            >
              <strong>{letters[i]}</strong>
              <div className="fr-tokens">
                {r.tokens.map((x, j) => (
                  <span
                    className={
                      j === r.length - 2
                        ? 'fr-answer'
                        : !r.consistent && (j === 4 || j === 8) && x !== 12
                          ? 'fr-error'
                          : ''
                    }
                    key={j}
                  >
                    {x}
                  </span>
                ))}
              </div>
              <span className="small muted">{r.length} 词元</span>
              <strong style={{ color: r.reward ? 'var(--green)' : 'var(--red)' }}>
                {r.reward ? <CircleCheck size={16} /> : <CircleX size={16} />} R={r.reward}
              </strong>
            </button>
          ))}
        </div>
        <div className="fr-edit">
          <b>回答 {letter}</b>
          <Options labels={['短答', '长答']} value={+sample.long} onChange={(v) => update('long', !!v)} />
          {sample.long && (
            <label>
              中间乘积{' '}
              <select value={sample.middle} onChange={(e) => update('middle', +e.target.value)}>
                <option>10</option>
                <option>12</option>
              </select>
            </label>
          )}
          <label>
            最终答案{' '}
            <select value={sample.final} onChange={(e) => update('final', +e.target.value)}>
              <option>14</option>
              <option>20</option>
            </select>
          </label>
        </div>
        <div className="row fr-examples">
          <span className="small muted">对照组</span>
          <button
            className="btn"
            onClick={() => {
              setGroup(samples)
              check(false)
              pick(0)
            }}
          >
            初始样本
          </button>
          <button className="btn" onClick={() => preset(1)}>
            仅 A 答对
          </button>
          <button className="btn" onClick={() => preset(3)}>
            D 算错却答对
          </button>
          <button className="btn" onClick={() => preset(4)}>
            全部答对
          </button>
        </div>
        <p className="small muted fr-sub">
          每个色块算一个词元，含结束符 EOS，最多 12 个。标准答案为
          14。加验模式还要求长答中的两步等式都成立，短答没有可检查的中间步骤。
        </p>
      </section>
      <section className="panel">
        <div className="row between fr-head">
          <div className="panel-title">
            <ChartNoAxesColumn size={18} />
            梯度信号如何分配
          </div>
          <Options labels={['每个词元', '整条系数之和']} value={total} onChange={aggregate} />
        </div>
        <div className="fr-stats">
          <Readout name="通过数" value={wins + ' / 4'} />
          <Readout name="平均奖励" value={fixed(mean, 2)} />
          <Readout name="总体标准差" value={fixed(sigma)} />
          <Readout name="总词元数" value={count} />
        </div>
        <div className="fr-signal">
          <Coefficients {...{ rows, step, pick }} totals={total} />
          <div className="fr-calc">
            <b>
              回答 {letter} 的{total ? '整条系数之和' : '单词元系数'}
            </b>
            <div className="fr-delta">
              <Tex>{t`R_{${letter}}-\bar R=${current.reward}-${fixed(mean, 2)}=${fixed(current.delta, 2)}`}</Tex>
            </div>
            {sigma !== 0 ? (
              <div>
                {[
                  t`\frac{${numer}}{4\times ${current.length}}`,
                  t`\frac{${numer}}{${count}}`,
                  t`\frac{${delta}}{4\times ${maxLength}}`,
                ].map((expression, i) => (
                  <div className="row between fr-expression" key={i}>
                    <b style={{ color: colors[i] }}>{reductions[i]}</b>
                    <Tex>{t`\displaystyle ${expression}${total ? t`\times ${current.length}` : ''}\approx ${fixed(current.coeff[i] * (total ? current.length : 1), 4)}`}</Tex>
                  </div>
                ))}
                <p className="small muted">
                  前两行分子为中心化奖励除以标准差，即 {fixed(current.advantage, 4)}
                  。第三行保留中心化奖励并使用固定长度上限。{total ? '每行再乘以本回答的词元数。' : ''}
                </p>
              </div>
            ) : (
              <p className="muted">
                奖励全相同，组内没有相对信号。标准差为零时本例将标准化优势设为零。DAPO 会筛掉这组并重新采样。
              </p>
            )}
          </div>
        </div>
        <div className="note">
          {!sigma
            ? '所有系数均为 0。哪怕全组都答错，单靠这组奖励也分不出优劣。'
            : relative
              ? '同样的奖励下，长答词元数是短答的 6 倍。GRPO 给短答每个词元的系数绝对值是长答的 6 倍。另两种方式对同奖励的单个词元分配相同系数。'
              : '选择「初始样本」，对比同样答对的 A 和 B。切到整条系数之和，观察哪些方案会给长答更大的总权重。'}
          {rows.some((r) => !r.consistent && r.reward === 1)
            ? ' 当前有错误步骤获得了满分，切换到加验模式观察奖励变化。'
            : ''}
        </div>
        <p className="small muted fr-sub">
          这里计算最大化目标中，抽样词元对数概率梯度前的系数。设新旧策略相同，概率比为 1，忽略 KL
          散度惩罚。不同词元的梯度方向可能不同，系数相加不能给出真实更新幅度。
        </p>
      </section>
    </div>
  )
}

export default [
  {
    id: 'scaling',
    group: 4,
    title: '预训练缩放律',
    en: 'Compute-Optimal Scaling',
    desc: '固定训练算力，比较把预算花在更多参数或更多词元时的损失，并检验每个参数配 20 个词元的经验法则。',
    tags: [
      'Scaling Laws',
      'Chinchilla',
      '缩放定律',
      '规模法则',
      '计算最优',
      '训练数据量',
      '算力预算',
      'FLOPs',
      '预训练',
    ],
    steps: budgets.map(
      (e) =>
        '运算预算 · 10' +
        String(e)
          .split('')
          .map((x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+x])
          .join('') +
        ' FLOPs',
    ),
    initial: 2,
    theory:
      '稠密模型每个参数处理一个词元约需 6 次浮点运算，其中前向约 2 次，反向约 4 次。把预算 C 固定后，模型参数量 N 翻倍，训练词元数 D 就要减半。\nChinchilla 的第三种方法把损失近似为不可约项 E、模型项与数据项的和。代入预算关系，对 N 的对数求导，令两项的边际变化相抵，即可求出该拟合下的最优参数量。\n先定位原始拟合的最低点，再切换至复现拟合。随着预算扩大，不同指数会导出不同的最优词元配比。',
    formula: t`\begin{aligned}
    C&\simeq 6ND,\qquad D=\frac{C}{6N}\\[4pt]
    \widehat L&=E+\frac{A}{N^\alpha}+\frac{B}{D^\beta}\\[4pt]
    N_*&=\left[\frac{\alpha A}{\beta B}\left(\frac{C}{6}\right)^\beta\right]^{\!1/(\alpha+\beta)}
    \end{aligned}`,
    pitfall:
      '20 个词元只是特定实验下的经验量级。这个简化模型没有考虑数据质量、长上下文注意力成本、数据重复或部署时的推理费用。两条曲线是同一训练设定的不同估计，损失预测更低并不表示拟合更可靠。',
    code: `# N、D 均使用原始计数
N = (alpha*A/(beta*B) * (C/6)**beta)**(1/(alpha+beta))
D = C / (6*N)
loss = E + A/N**alpha + B/D**beta
tokens_per_param = D / N`,
    Component: Scaling,
  },
  {
    id: 'rlvr',
    group: 6,
    title: '可验证奖励强化学习',
    en: 'RLVR & Dr. GRPO',
    desc: '让算术验证器给回答打分，再检查长短回答在 GRPO、DAPO 和 Dr. GRPO 中获得的梯度信号。',
    tags: [
      '可验证奖励',
      'RLVR',
      'Reinforcement Learning with Verifiable Rewards',
      'DAPO',
      'Dr. GRPO',
      'Dr.GRPO',
      '推理模型',
      '长度偏差',
      '难度偏差',
      '过程奖励',
      '奖励投机',
    ],
    steps: letters.map((s) => '追踪回答 ' + s),
    theory:
      '对可自动核对结果的题目，验证器能给出明确奖励。只检查最终数值，可能给错误过程打满分。尝试「D 算错却答对」并切换检查方式，观察其他回答的优势也随之改变。\n令 G 为组大小，Lᵢ 为回答长度，M 为固定长度上限。对比同一批样本上的梯度归约方式。GRPO 先在每个回答内部平均。DAPO（解耦裁剪与动态采样策略优化）按整组总词元数平均。Dr. GRPO 去除组内标准差归一化，用固定长度上限缩放。切换到「仅 A 答对」，还可以观察标准差变化怎样重加权奖励。\n对应 Liu 等（2025）图 4 和 Yu 等（2025）式 12。本例只比较局部策略梯度中的权重，不实现完整的训练算法。',
    formula: t`\begin{aligned}
    d_i&=R_i-\bar R,\qquad A_i=d_i/\sigma_R\\
    \nabla J&=\sum_{i,t} c_i\nabla\log\pi_\theta(o_{i,t}\mid q,o_{i,<t})\\[4pt]
    c_i&=\begin{cases}
    A_i/(G L_i)&\text{GRPO}\\
    A_i/\sum_j L_j &\text{DAPO}\\
    d_i/(G M) &\text{Dr. GRPO}
    \end{cases}
    \end{aligned}`,
    pitfall:
      '验证器只保证它实际检查的条件。单个词元的权重还取决于优势归一化和长度分母。实际更新还受到策略概率比、裁剪、梯度方向和优化器的影响。',
    code: `# 新旧策略相同，仅比较一组的策略梯度
delta = reward - reward.mean()
sigma = reward.std(correction=0)
adv = delta / sigma if sigma > 0 else 0 * delta
L = mask.sum(-1)
G = len(L)
weights = {
    "GRPO": adv / (G * L),
    "DAPO": adv / L.sum(),  # 无差异组在采样时筛除
    "Dr. GRPO": delta / (G * max_length),
}
# 固定样本时，下面的局部目标给出所示梯度
c = weights[method].detach()
loss = -(c[:, None] * log_probs * mask).sum()`,
    Component: RLVR,
  },
]
