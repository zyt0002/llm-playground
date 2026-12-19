import React, { useState } from 'react'
import { ArrowRight, Database, SlidersHorizontal, Combine, ListTree } from 'lucide-react'
import { Tex } from '../Tex.jsx'
import { memory, phrases, retrieve } from './engram.js'
import './engram.css'

const steps = ['提取局部后缀', '按编号查表', '拼接与投影', '语境门控', '缩放记忆值']
const descriptions = [
  '观察以「果」结尾的连续片段。将「看苹果」换成「买苹果」，二元组不变，三元组发生变化。',
  '每一行使用独立的表。比较「看苹果」和「看结果」，两种输入在 A 头都查到了相同的地址。',
  '把四次读取按行拼起来，再用固定的线性投影得到记忆键和值。关闭 B 头，检查冲突会不会传到输出。',
  '保持后缀不动，切换语境。隐状态与记忆键越同向，门控系数越高，读取的表项仍保持不变。',
  '门控系数乘以值向量的每个分量，得到进入局部卷积之前的记忆信号。这里到此为止。',
]
const fmt = (x, n = 2) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n)
const vec = (xs, n = 2) => '[' + xs.map((x) => fmt(x, n)).join(', ') + ']'
const latexVec = (xs) =>
  String.raw`\begin{bmatrix}` + xs.map((x) => fmt(x, 1)).join(String.raw`\\`) + String.raw`\end{bmatrix}`
const reference = retrieve(0)

function Arrow({ vector, color }) {
  const angle = (Math.atan2(-vector[1], vector[0]) * 180) / Math.PI
  return (
    <g transform={'rotate(' + angle + ')'} fill={color}>
      <path d="M0,0 H65" stroke={color} strokeWidth="3.3" strokeLinecap="round" />
      <path d="M60,-5 L72,0 L60,5 Z" />
    </g>
  )
}

function Gate({ k, hidden, gate }) {
  return (
    <div className="eng-gate">
      <svg role="img" viewBox="-90 -90 180 180" aria-label="隐状态和记忆键的方向对照">
        <circle r={72} stroke="var(--border)" fill="var(--panel)" strokeWidth="1.5" />
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d="M74,0 H78" stroke="var(--light)" transform={'rotate(' + i * 15 + ')'} />
        ))}
        <path d="M-72,0H72 M0,-72V72" stroke="var(--border)" strokeDasharray="4 4" />
        <Arrow vector={k} color="var(--green)" />
        <Arrow vector={hidden} color="var(--accent)" />
        <circle r={3.5} fill="var(--ink)" />
      </svg>
      <div className="eng-legend">
        <div>
          <i />
          隐状态 h
        </div>
        <b>{vec(hidden)}</b>
        <div>
          <i />
          记忆键 k
        </div>
        <b>{vec(k, 1)}</b>
        <small className="muted">箭头只表示方向</small>
      </div>
      <div className="eng-gauge">
        <div className="row between">
          <b>门控系数 α</b>
          <b className="mono accent">{fmt(gate, 4)}</b>
        </div>
        <div>
          <i style={{ width: 100 * gate + '%' }} />
        </div>
        <div className="row between small muted">
          <span>0 · 抑制</span>
          <span>0.5</span>
          <span>1 · 放行</span>
        </div>
      </div>
    </div>
  )
}

function Engram({ step, setStep, setPlaying, go }) {
  const [index, pick] = useState(0),
    [dual, switchHeads] = useState(true)
  const [angle, rotate] = useState(0),
    [inspect, inspectRow] = useState(0)
  const { heads, e, k, v, hidden, gate, score, output } = memory(index, angle, dual)
  const see = (stage) => {
    setPlaying(false)
    setStep(stage)
  }
  const row = heads[inspect]
  const term = row.suffix
    .map((id, i) => {
      const power = row.order - i - 1
      return power === 0
        ? String(id)
        : id + String.raw`\cdot` + ' ' + row.base + (power === 1 ? '' : '^' + power)
    })
    .join('+')
  const cue = angle === 0 ? '在果园里' : Math.abs(angle) === 180 ? '在发布会上' : '自定语境'
  return (
    <div className="lab-stack eng-lab">
      <section className="panel">
        <div className="row between eng-heading">
          <h2 className="panel-title">
            <ListTree size={18} />
            最后一个词元的记忆读取
          </h2>
          <div className="row">
            {phrases.map(({ text }, i) => (
              <button
                key={text}
                aria-pressed={index === i}
                className={'btn ' + (index === i ? 'active' : '')}
                onClick={() => {
                  pick(i)
                  see(0)
                }}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
        <div className={'eng-input ' + (step === 0 ? 'eng-focus' : '')}>
          <span>{cue}，我正在</span>
          <div>
            {[...phrases[index].text].map((character, i) => (
              <div key={i} className={i === 2 ? 'current' : ''}>
                {character}
                <small>{phrases[index].ids[i]}</small>
              </div>
            ))}
          </div>
          <span className="small muted">数字为压缩后的词元编号</span>
        </div>
        <div className="eng-split">
          <div>
            <div className="row between eng-heading">
              <h3 className="panel-title">
                <Database size={17} />
                局部后缀查表
              </h3>
              <label className="row">
                <input
                  type="checkbox"
                  checked={dual}
                  onChange={(ev) => {
                    switchHeads(ev.target.checked)
                    inspectRow(0)
                    see(1)
                  }}
                />
                启用 B 头
              </label>
            </div>
            <p className="muted small">点击行查看地址。底色标出命中的表项，列号从 0 开始。</p>
            <div className="eng-lookup">
              <div className="eng-lookup-row">
                <span>后缀</span>
                <span>头</span>
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span key={i}>{i}</span>
                ))}
              </div>
              {heads.map(({ word, active, address, values }, i) => {
                const collision = active && word !== reference[i].word && reference[i].address === address
                return (
                  <button
                    key={i}
                    disabled={!active}
                    className={
                      'eng-lookup-row ' +
                      (step === 1 && inspect === i ? 'selected ' : '') +
                      (collision ? 'eng-collision' : '')
                    }
                    onClick={() => {
                      inspectRow(i)
                      see(1)
                    }}
                    aria-pressed={inspect === i}
                    aria-label={
                      word + ' ' + (i % 2 ? 'B' : 'A') + ' 头' + (active ? ' 命中地址 ' + address : ' 已关闭')
                    }
                  >
                    <span>{word}</span>
                    <strong>{i % 2 ? 'B' : 'A'}</strong>
                    {values.map((value, j) => (
                      <i key={j} className={active && j === address ? 'eng-hit' : ''}>
                        {fmt(value, 1)}
                      </i>
                    ))}
                  </button>
                )
              })}
            </div>
            <div className="eng-equation">
              <Tex
                block
              >{String.raw`z_{${row.order},\mathrm{${inspect % 2 ? 'B' : 'A'}}}=(${term})\bmod ${row.values.length}=${row.address}`}</Tex>
              <p className="small muted">
                该行第 {row.address} 号位置存储 <b className="mono">{row.entry}</b>
                。示例用简单多项式计算地址。
              </p>
            </div>
            <p className={'eng-tip ' + (index === 2 ? 'alert' : '')}>
              {index === 2
                ? '橙色代表冲突。「苹」和「结」的编号相差 5，对 5 取余后，A 头无法区分两个后缀。' +
                  (dual ? 'B 头用 7 个位置，这次可以区分。' : '此时两句的记忆完全相同。')
                : '试一试「看结果」。两个不同的后缀有可能读出相同的记忆。'}
            </p>
          </div>
          <div>
            <div className="row between eng-heading">
              <h3 className="panel-title">
                <SlidersHorizontal size={17} />
                语境门控
              </h3>
              <div className="row">
                {[0, 180].map((v) => (
                  <button
                    key={v}
                    className={'btn ' + (Math.abs(angle) === v ? 'active' : '')}
                    onClick={() => {
                      rotate(v)
                      see(3)
                    }}
                  >
                    {v ? '发布会' : '果园'}
                  </button>
                ))}
              </div>
            </div>
            <p className="small muted">保留当前后缀，用两个人工设定的隐状态代表不同的远端语境。</p>
            <div className={step === 3 ? 'eng-focus' : ''}>
              <Gate {...{ k, hidden, gate }} />
            </div>
            <label className="eng-rotate">
              <span>隐状态方向</span>
              <b className="mono accent">{angle}°</b>
              <input
                type="range"
                aria-label="隐状态方向"
                min={-180}
                max={180}
                step={1}
                value={angle}
                onChange={(ev) => {
                  rotate(+ev.target.value)
                  see(3)
                }}
              />
            </label>
          </div>
        </div>
        <div className="eng-strip">
          <button onClick={() => see(2)} className={step === 2 ? 'eng-focus' : ''}>
            <small>读取向量 e</small>
            <b>{vec(e, 1)}</b>
          </button>
          <ArrowRight size={16} />
          <button onClick={() => see(2)} className={step === 2 ? 'eng-focus' : ''}>
            <small>记忆值 v</small>
            <b>{vec(v, 1)}</b>
          </button>
          <span>×</span>
          <button onClick={() => see(3)} className={step === 3 ? 'eng-focus' : ''}>
            <small>门控 α</small>
            <b>{fmt(gate, 4)}</b>
          </button>
          <span>=</span>
          <button onClick={() => see(4)} className={step === 4 ? 'eng-focus' : ''}>
            <small>门控后的记忆值</small>
            <b>{vec(output, 3)}</b>
          </button>
        </div>
        <div className="note">
          <b>{steps[step]}　</b>
          {descriptions[step]}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">
          <Combine size={18} />
          从查表到输出
        </h2>
        <div className="eng-math">
          <div>
            <b>拼接与线性投影</b>
            <p className="small muted">
              按二元 A、二元 B、三元 A、三元 B 的顺序拼接。关闭 B 时，其分量填 0，投影权重保持不变。
            </p>
            <Tex block>{String.raw`\begin{aligned}
     k & = \begin{bmatrix}e_1+e_2\\e_3+e_4\end{bmatrix} = ${latexVec(k)}\\[5pt]
     v & = \begin{bmatrix}e_1-e_4\\e_2-e_3\end{bmatrix} = ${latexVec(v)}
     \end{aligned}`}</Tex>
          </div>
          <div>
            <b>归一化与门控</b>
            <p className="small muted">
              先做均方根归一化，增益为 1，稳定项为 0.00001。再把缩放点积输入 S 形函数。
            </p>
            <Tex block>{String.raw`\begin{aligned}
      s&=\frac{\mathrm{RMSNorm}(h)^\top\mathrm{RMSNorm}(k)}{\sqrt{2}}\\
      &\approx ${fmt(score, 4)}\\
      \alpha&=\frac{1}{1+\exp(-s)}\approx ${fmt(gate, 4)}
     \end{aligned}`}</Tex>
          </div>
        </div>
        <p className="muted small">
          据 Cheng 等（2026）第 2.2–2.3 节，式
          (1)–(4)。表值和权重由手工设定，省略原文的词表压缩过程、乘法异或哈希、后续短卷积与残差注入。显示值经舍入。
        </p>
        <div className="row eng-next">
          <button className="btn" onClick={() => go('moe')}>
            对比混合专家路由 <ArrowRight size={14} />
          </button>
          <button className="btn" onClick={() => go('rag')}>
            对比检索增强生成 <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </div>
  )
}

export default [
  {
    id: 'engram',
    group: 2,
    title: 'Engram 条件记忆',
    en: 'Conditional Memory',
    desc: '让常见短语直接查表，再用远端语境调节记忆信号，观察查表冲突如何影响最终读数。',
    tags: [
      'DeepSeek',
      'Engram',
      '稀疏检索',
      '条件记忆',
      '局部记忆',
      'N-gram',
      '哈希',
      '查表',
      '记忆门控',
      'RMSNorm',
      '碰撞',
      '条件计算',
      '2026',
    ],
    steps,
    Component: Engram,
    theory:
      '让深层网络反复计算熟悉的局部模式会消耗计算资源。Engram（条件记忆）为连续的 N 个词元构成的片段（N-gram）分配可训练表项。多个查表头用不同的地址函数，降低两个片段在所有表中同时冲突的可能性。\n\n对同一局部短语，读取的向量 e 是固定的。前层产生的隐状态 h 带有上下文信息，负责控制应该保留多少记忆。试着让 h 与记忆键 k 垂直，此时点积为 0，门控系数为 0.5。\n\n混合专家（MoE）根据路由分数选择要执行的网络。检索增强生成（RAG）查询外部文档。Engram 的局部表项则是模型自身参数的一部分。',
    formula: String.raw`\begin{aligned}
 z_{n,j}&=\varphi_{n,j}(g_{t,n}),\quad e_{n,j}=E_{n,j}[z_{n,j}]\\
 e&=\operatorname{concat}_{n,j}(e_{n,j})\\
 k&=W_K e,\qquad v=W_Ve\\
 \alpha&=\sigma\!\left(\frac{\mathrm{RMSNorm}(h)^\top\mathrm{RMSNorm}(k)}{\sqrt d}\right)\\
 \tilde v&=\alpha v
 \end{aligned}`,
    pitfall:
      '多个查表头只能缓解冲突。若两段文字命中完全相同的表项，且输入隐状态也相同，门控无法凭空分辨它们。门控系数也不代表事实正确率。',
    code: `# ids 已经映射为规范编号，每个表项为标量
e = []
for n, head, base, table in tables:
    address = 0
    for token_id in ids[-n:]:
        address = (base * address + token_id) % len(table)
    e.append(table[address] if dual or head == 'A' else 0.)
k = tensor([e[0]+e[1], e[2]+e[3]])
v = tensor([e[0]-e[3], e[1]-e[2]])
h = tensor([cos(theta), sin(theta)])  # 弧度

def norm(x):
    return x / sqrt((x*x).mean() + 1e-5)

gate = sigmoid(dot(norm(h), norm(k)) / sqrt(2.))
gated_value = gate * v`,
  },
]
