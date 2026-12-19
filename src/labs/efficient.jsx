import React, { useEffect, useState } from 'react'
import { ArrowRight, Blocks, CheckCheck, Split, Sigma, Plus } from 'lucide-react'
import { Tex } from '../Tex.jsx'
import { scores, values, flashRow, latent, words } from './efficient.js'
import './efficient.css'

const fmt = (x, n = 3) => (Number.isFinite(x) ? (+x.toFixed(n)).toFixed(n) : '−∞')
const vec = (x, n) => '[' + x.map((v) => fmt(v, n)).join(', ') + ']'
const error = (x, y) => Math.max(...x.map((v, j) => Math.abs(v - y[j])))
const precision = (x) => (x === 0 ? '0' : x.toExponential(2))
const blockLabels = (width) =>
  Array.from(
    { length: 8 / width },
    (_, i) => '第 ' + (i + 1) + ' 块 · 键 ' + (i * width + 1) + (width === 1 ? '' : '–' + (i + 1) * width),
  )
function Options({ label, values, labels = values, active, set }) {
  return (
    <div className="row ef-options" role="group" aria-label={label}>
      <span className="small muted">{label}</span>
      {values.map((v, i) => (
        <button
          key={v}
          className={'btn' + (active === v ? ' active' : '')}
          aria-pressed={active === v}
          onClick={() => set(v)}
        >
          {labels[i]}
        </button>
      ))}
    </div>
  )
}
function Heading({ icon: Icon, children, aside }) {
  return (
    <div className="row between ef-top">
      <h3 className="panel-title">
        <Icon size={18} />
        {children}
      </h3>
      {aside}
    </div>
  )
}
function Flash({ step, setStep, setSteps, setPlaying }) {
  const [width, resize] = useState(2),
    [raw, change] = useState(scores),
    [offset, shift] = useState(false)
  const [selected, select] = useState(0)
  useEffect(() => setSteps(blockLabels(width)), [width, setSteps])
  const z = raw.map((x) => x + (offset ? 1000 : 0))
  const { trace, dense, naive, output } = flashRow(z, values, width)
  const frame = trace[Math.min(step, trace.length - 1)]
  const { before, start, end, m, l, u, factor, p, peak, partial } = frame
  useEffect(() => {
    if (selected < start || selected >= end) select(start)
  }, [start, end, selected])
  const goto = (i) => {
    setPlaying(false)
    setStep(Math.floor(i / width))
    select(i)
  }
  return (
    <div className="lab-stack ef">
      <section className="panel">
        <Heading
          icon={Blocks}
          aside={
            <Options
              label="每块键数"
              values={[1, 2, 4, 8]}
              active={width}
              set={(v) => {
                resize(v)
                setStep(0)
                setPlaying(false)
              }}
            />
          }
        >
          沿一行读取键和值
        </Heading>
        <div className="ef-legend small muted">
          <span style={{ '--tone': 'var(--green)' }}>已累计</span>
          <span style={{ '--tone': 'var(--accent)' }}>当前块</span>
          <span style={{ '--tone': 'var(--light)' }}>未读取</span>
          <b>已覆盖 {end} / 8</b>
        </div>
        <div className="ef-strips" style={{ '--w': width }}>
          {trace.map((tile, b) => (
            <div className={'ef-tile ' + (b === step ? 'ef-current' : b < step ? 'ef-past' : '')} key={b}>
              {raw.slice(tile.start, tile.end).map((v, j) => {
                const i = tile.start + j
                return (
                  <button
                    key={j}
                    aria-pressed={selected === i}
                    onClick={() => goto(i)}
                    aria-label={'修改键 ' + (i + 1) + ' 的分数'}
                  >
                    <strong>k{1 + i}</strong>
                    <span className="ef-bar">
                      <i
                        style={{ bottom: (v < 0 ? 50 + 12 * v : 50) + '%', height: Math.abs(v * 12) + '%' }}
                      />
                    </span>
                    <b>{fmt(v, 1)}</b>
                    <span>{values[i][0]}</span>
                    <span>{values[i][1]}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <p className="muted small">
          柱高表示基础分数，下面两行是值向量的两个分量。点击任一列，跳至对应块并编辑分数。
        </p>
        <div className="ef-dial">
          <label>
            <span>键 {selected + 1} 的分数</span>
            <input
              aria-label="基础分数"
              type="range"
              min="-4"
              max="4"
              step=".1"
              value={raw[selected]}
              onChange={(e) => {
                goto(selected)
                change(raw.map((v, i) => (selected === i ? +e.target.value : v)))
              }}
            />
            <b className="mono accent">{fmt(z[selected], 1)}</b>
          </label>
          <label>
            <input type="checkbox" checked={offset} onChange={() => shift(!offset)} /> 全部加 1000
          </label>
        </div>
        <div className="ef-registers">
          <div>
            <b>旧状态</b>
            <span>m = {fmt(before.m, 1)}</span>
            <span>ℓ = {fmt(before.l)}</span>
            <span>u = {vec(before.u)}</span>
          </div>
          <ArrowRight size={18} />
          <div>
            <b>
              本块 · 键 {start + 1}
              {end > start + 1 ? '–' + end : ''}
            </b>
            <span>最大值 {fmt(peak, 1)}</span>
            <span>指数和 {fmt(p.reduce((a, b) => a + b, 0))}</span>
            <span>贡献 {vec(partial)}</span>
          </div>
          <ArrowRight size={18} />
          <div key={step}>
            <b>更新后</b>
            <span>m′ = {fmt(m, 1)}</span>
            <span>ℓ′ = {fmt(l)}</span>
            <span>u′ = {vec(u)}</span>
          </div>
        </div>
        <div className="note">
          {offset ? '直接取指数会溢出。先减最大值时，平移量被抵消。 ' : ''}
          {step === 0
            ? '从空状态开始，旧分母和分子都为零。'
            : factor < 1
              ? '新最大值更高。旧分母和分子都要乘以 ' + fmt(factor, 5) + '，才能与本块相加。'
              : '最大值没有增加，旧累积量保留原尺度。'}
          {end === 8 ? ' 所有块已处理，可以用分子除以分母得到最终输出。' : ''}
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <Heading icon={Sigma}>当前块的归一化</Heading>
          <div className="ef-algebra">
            <Tex block>
              {String.raw`m'=\max(${fmt(before.m, 1)},${fmt(peak, 1)})=${fmt(m, 1)}`.replaceAll(
                '−∞',
                '-\\infty',
              )}
            </Tex>
            <Tex block>{String.raw`\alpha=e^{m-m'}\approx ${fmt(factor, 5)}`}</Tex>
            <Tex block>{String.raw`p_j=e^{s_j-m'},\quad \ell'=\alpha\ell+\sum_{j\in B}p_j`}</Tex>
            <Tex block>{String.raw`u'=\alpha u+\sum_{j\in B}p_jv_j`}</Tex>
          </div>
          <div className="ef-exps">
            {p.map((x, j) => (
              <div key={j}>
                <small>p{start + j + 1}</small>
                <i>
                  <i style={{ width: x * 100 + '%' }} />
                </i>
                <span>{fmt(x, 5)}</span>
              </div>
            ))}
          </div>
          <p className="small muted">
            B 表示当前块。p
            是相对新最大值的指数权重，尚未除以分母。全部块处理完成后，可直接将前缀输出与完整归一化结果对照。
          </p>
          <div className="ef-check">
            <span>前 {end} 个键的输出</span>
            <b>{vec(frame.output, 4)}</b>
          </div>
        </section>
        <section className="panel">
          <Heading icon={CheckCheck}>全部 8 个键 · 最终对照</Heading>
          <div className="ef-compare">
            {[
              [dense, '完整归一化', 'var(--blue)'],
              [output, '在线分块', 'var(--green)'],
              [naive, '各块输出取平均', 'var(--orange)'],
            ].map(([value, name, tone]) => (
              <div key={name} style={{ '--tone': tone }}>
                <div className="row between">
                  <b>{name}</b>
                  <span className="mono">{vec(value, 4)}</span>
                </div>
                {value.map((x, i) => (
                  <div key={i} className="ef-rail">
                    <i style={{ left: 50 + Math.min(0, x) * 32 + '%', width: Math.abs(x) * 32 + '%' }} />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="ef-check">
            <span>在线法最大绝对误差</span>
            <b>{precision(error(output, dense))}</b>
          </div>
          <p className="muted small">
            独立归一化后取平均的误差为 {fmt(error(naive, dense), 5)}
            。这种做法给每块相同的总权重，通常会高估低分块的贡献。
          </p>
          <div className="note ef-gap">
            处理一行时，每次只需保留 {width} 个块内分数和 4
            个跨块状态分量。为便于回看，网页另外保存了每步的计算记录。
          </div>
        </section>
      </div>
      <p className="small muted">
        参考 FlashAttention（2022）`3.1 和 FlashAttention-2（2023）`3.1.1 算法
        1。此处直接给定缩放点积分数，演示单行前向计算，未模拟显存延迟、线程调度和反向重算。
      </p>
    </div>
  )
}

const stages = ['压缩与缓存', '吸收键投影', '计算注意力', '吸收值投影', '合并两个头']
function Matrix({ name, rows, tone = 'var(--accent)', labels = false, precision = 2 }) {
  return (
    <div className="ef-matrix" style={{ '--tone': tone }}>
      <div className="row between">
        <Tex>{name}</Tex>
        <small>
          {rows.length} × {rows[0].length}
        </small>
      </div>
      {rows.map((r, i) => (
        <div
          key={i}
          style={{ gridTemplateColumns: (labels ? '20px ' : '') + 'repeat(' + r.length + ',minmax(0,1fr))' }}
        >
          {labels && <b>{words[i]}</b>}
          {r.map((x, j) => (
            <span
              key={j}
              title={String(x)}
              style={{
                background:
                  'color-mix(in srgb, ' +
                  (x < 0 ? 'var(--orange)' : 'var(--tone)') +
                  ' ' +
                  Math.min(49, 7 + Math.abs(x) * 26) +
                  '%, var(--panel))',
              }}
            >
              {fmt(x, precision)}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
function Product({ items }) {
  return (
    <div className="ef-product">
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && <strong>{i === items.length - 1 ? '=' : '×'}</strong>}
          <Matrix {...item} />
        </React.Fragment>
      ))}
    </div>
  )
}
function MLA({ step, setStep, setPlaying }) {
  const [rank, change] = useState(2),
    [rope, position] = useState(true),
    [head, choose] = useState(0)
  const model = latent(rank, rope)
  const { C, X, down, heads, direct, absorbed, cache, full } = model
  const h = heads[head]
  const select = (i) => {
    setPlaying(false)
    setStep(i)
  }
  const details = [
    [
      '键和值共用一份潜变量',
      '每个词元都有 4 个输入分量。用同一组权重降维，两个头以后都从这份潜变量中读取信息。',
    ],
    [
      '把键的上投影并入查询权重',
      '利用乘法结合律，内容点积中与键相关的上投影可以提前并入查询端。只需要将最后一个查询投影到潜空间。',
    ],
    [
      '比较两条路径的注意力',
      '用最后一个词元「书」查询四个位置。两条路径都保留相同的位置项，并按原始查询的维度缩放。',
    ],
    [
      '把值的上投影并入输出权重',
      '先对潜变量加权求和，再乘合并后的输出权重，免去为每个历史词元显式构造值向量。',
    ],
    [
      '把两头的贡献加回隐藏空间',
      '每个头使用输出投影中对应的两行。把两头贡献相加，等于先拼接各头结果再做一次完整的输出投影。',
    ],
  ]
  const proof = [
    String.raw`C=XD,\qquad K^C=CU_K,\quad V^C=CU_V`,
    String.raw`\widetilde W_Q=W_QU_K^\top,\qquad q(CU_K)^\top=(qU_K^\top)C^\top`,
    String.raw`a=\operatorname{softmax}\!\left(\frac{\tilde q C^\top${rope ? '+q^R(K^R)^\\top' : ''}}{\sqrt{${rope ? 4 : 2}}}\right)`,
    String.raw`\widetilde W_O=U_VW_O,\qquad a(CU_V)W_O=(aC)\widetilde W_O`,
    String.raw`y=\sum_{i=1}^2(a_i C)\widetilde W_{O,i}`,
  ]
  const diffs = error(direct, absorbed)
  const diagram = [
    { name: '共享潜变量', v: C.at(-1) },
    { name: '潜空间查询', v: h.query },
    { name: '注意力权重', v: h.fusedWeights },
    { name: '汇聚潜变量', v: h.pooled },
    { name: '两头输出', v: absorbed },
  ]
  return (
    <div className="lab-stack ef">
      <section className="panel">
        <Heading
          icon={Split}
          aside={
            <Options label="查看" values={[0, 1]} active={head} set={choose} labels={['头 1', '头 2']} />
          }
        >
          「书」如何读取「我 爱 读 书」
        </Heading>
        <div className="row between ef-controls">
          <Options label="潜变量维度" values={[1, 2, 3]} active={rank} set={change} />
          <label>
            <input type="checkbox" checked={rope} onChange={() => position(!rope)} /> 解耦旋转位置编码（RoPE）
          </label>
        </div>
        <div className="ef-stages">
          {diagram.map(({ name, v }, i) => (
            <React.Fragment key={name}>
              {i === 1 ? <Plus size={15} /> : i > 1 && <ArrowRight size={15} />}
              <button onClick={() => select(i)} aria-pressed={step === i}>
                <span>{name}</span>
                <div>
                  {v.map((x, j) => (
                    <i
                      key={j}
                      style={{
                        height: 14 + Math.abs(x) * 30 + 'px',
                        background: x < 0 ? 'var(--orange)' : i === 2 ? 'var(--green)' : 'var(--accent)',
                      }}
                    />
                  ))}
                </div>
                <small className="mono">{v.map((x) => fmt(x, 2)).join(' ')}</small>
              </button>
            </React.Fragment>
          ))}
        </div>
        <p className="small muted ef-hint">
          点击上方步骤查看矩阵。潜变量和查询由输入分别投影而来，前者只展示末行。橘色柱表示负分量。
        </p>
        <div className="row between ef-module">
          <b>每层每词元的缓存</b>
          <span className="badge">节省 {fmt((1 - cache / full) * 100, 1)}%</span>
        </div>
        <div className="ef-banks">
          {[
            [
              ['内容键', 4, 'var(--blue)'],
              ['值', 4, 'var(--green)'],
            ],
            [['潜变量', rank, 'var(--accent)']],
          ].map((bank, i) => (
            <div key={i}>
              <b>{i ? '潜变量缓存' : '显式展开'}</b>
              <div>
                {bank.concat(rope ? [['位置键', 2, 'var(--orange)']] : []).map(([label, n, tone]) => (
                  <span
                    key={label}
                    style={{ gridColumn: 'span ' + n, '--tone': tone }}
                    title={label + ' ' + n + ' 维'}
                  >
                    {Array.from({ length: n }, (_, j) => (
                      <i key={j} />
                    ))}
                  </span>
                ))}
              </div>
              <span>{i ? cache : full} 格</span>
            </div>
          ))}
        </div>
        <div className="ef-legend small muted">
          <span style={{ '--tone': 'var(--blue)' }}>内容键 4</span>
          <span style={{ '--tone': 'var(--green)' }}>值 4</span>
          <span style={{ '--tone': 'var(--accent)' }}>潜变量 {rank}</span>
          {rope && <span style={{ '--tone': 'var(--orange)' }}>位置键 2</span>}
        </div>
        <p className="muted small">
          一格为一个标量。对照使用相同的 MLA（多头潜变量注意力）权重，两头各保留二维内容键与值。
          {rope ? '位置键由两头共享，单独存一份。' : '关闭位置分支后不再存储位置键，注意力分布也会变化。'}
        </p>
      </section>
      <section className="panel">
        <Heading icon={Sigma} aside={<span className="badge">第 {step + 1} 步</span>}>
          {details[step][0]}
        </Heading>
        <p className="muted">{details[step][1]}</p>
        <div className="ef-proof">
          <Tex block>{proof[step]}</Tex>
        </div>
        {step === 0 && (
          <Product
            items={[
              { name: 'X', rows: X, labels: true, tone: 'var(--blue)' },
              { name: 'D', rows: down },
              { name: 'C', rows: C, labels: true },
            ]}
          />
        )}
        {step === 1 && (
          <>
            <Product
              items={[
                { name: 'W_Q', rows: h.Wq, tone: 'var(--blue)' },
                { name: 'U_K^\\top', rows: h.uk[0].map((_, i) => h.uk.map((r) => r[i])) },
                { name: '\\widetilde W_Q', rows: h.qMerged },
              ]}
            />
            <div className="ef-check">
              <span>原查询 {vec(h.q)}</span>
              <b>潜空间查询 {vec(h.query)}</b>
            </div>
          </>
        )}
        {step === 2 && (
          <div className="ef-scores">
            {words.map((word, j) => (
              <div key={j}>
                <b>{word}</b>
                <div>
                  <small>内容点积</small>
                  <span>{fmt(h.logits[j] * model.scaleDim - h.pos[j])}</span>
                </div>
                <div>
                  <small>位置点积</small>
                  <span>{fmt(h.pos[j])}</span>
                </div>
                <div>
                  <small>缩放分数</small>
                  <span>{fmt(h.fusedScores[j])}</span>
                </div>
                <div>
                  <small>权重</small>
                  <span>{fmt(h.fusedWeights[j] * 100, 1)}%</span>
                  <i style={{ width: h.fusedWeights[j] * 100 + '%' }} />
                </div>
              </div>
            ))}
          </div>
        )}
        {step === 3 && (
          <>
            <Product
              items={[
                { name: 'U_V', rows: h.uv, tone: 'var(--green)' },
                { name: 'W_O', rows: h.Wo },
                { name: '\\widetilde W_O', rows: h.oMerged },
              ]}
            />
            <div className="ef-check">
              <span>加权潜变量 {vec(h.pooled)}</span>
              <b>本头贡献 {vec(h.absorbed)}</b>
            </div>
          </>
        )}
        {step === 4 && (
          <div className="ef-sum">
            {heads.map((a, i) => (
              <div key={i}>
                <span>头 {i + 1}</span>
                <b>{vec(a.absorbed, 4)}</b>
              </div>
            ))}
            <div>
              <span>相加</span>
              <b className="accent">{vec(absorbed, 4)}</b>
            </div>
          </div>
        )}
        <details className="ef-gap">
          <summary>核对第 {head + 1} 头的中间矩阵与分数</summary>
          <div className="ef-inspect ef-gap">
            <Matrix name="C" rows={C} labels />
            <Matrix name="K^C" rows={h.expandK} labels tone="var(--blue)" />
            <Matrix name="V^C" rows={h.expandV} labels tone="var(--green)" />
            {rope && <Matrix name="K^R" rows={model.position} labels tone="var(--orange)" />}
          </div>
          <div className="ef-sum ef-gap">
            {rope && (
              <div>
                <span>位置查询</span>
                <b>{vec(h.qr, 4)}</b>
              </div>
            )}
            <div>
              <span>展开分数</span>
              <b>{vec(h.logits, 4)}</b>
            </div>
            <div>
              <span>吸收分数</span>
              <b>{vec(h.fusedScores, 4)}</b>
            </div>
            <div>
              <span>最大绝对误差</span>
              <b>{precision(error(h.logits, h.fusedScores))}</b>
            </div>
          </div>
        </details>
      </section>
      <section className="panel">
        <Heading icon={CheckCheck} aside={<span className="badge">最大绝对误差 {precision(diffs)}</span>}>
          两条路径的最终输出
        </Heading>
        <div className="ef-sum">
          <div>
            <span>显式展开键和值</span>
            <b>{vec(direct, 5)}</b>
          </div>
          <div>
            <span>吸收权重</span>
            <b className="accent">{vec(absorbed, 5)}</b>
          </div>
        </div>
        <div className="note ef-gap">
          保持维度不变，两条路径只改变乘法顺序。改动潜变量维度时，我们截取对应的权重通道，模型本身也跟着改变。试试切换维度，对比两次输出。
        </div>
      </section>
      <p className="small muted">
        参考 DeepSeek-V2（2024）`2.1.2–2.1.4、图
        3。使用行向量、手设权重和两头单层模型，合并查询侧的线性映射，仅计算末词元。位置分支每步旋转 1
        弧度。缓存统计忽略权重与临时激活。
      </p>
    </div>
  )
}

export default [
  {
    id: 'flash',
    group: 3,
    title: '分块注意力',
    en: 'FlashAttention',
    desc: '分块读取注意力分数，用在线归一化保留全局权重，再和完整计算对照。',
    tags: [
      'FlashAttention-2',
      'Flash Attention',
      '分块计算',
      '在线 Softmax',
      'Online Softmax',
      '显存带宽',
      '内存访问',
      '算子融合',
      '长上下文',
      'Dao',
    ],
    Component: Flash,
    steps: blockLabels(2),
    theory:
      '标准实现可能把整个分数矩阵和概率矩阵写回显存。FlashAttention（分块注意力）让片上存储一次处理一小块，通过在线 Softmax（指数归一化）把各块的贡献合并，减少大矩阵的读写。完整注意力仍会计算所有相关点积。\n\n观察同一查询的一行分数。跨块只传递三个量：最大值 m、指数和 ℓ、加权分子 u。遇到更高的最大值，旧的指数基准就需要一起平移。新分母与新分子按同一倍数缩放旧贡献。\n\n把第 6 个分数调高，观察第三块的重缩放系数。再把每块键数改为 8，比较错误基线的误差。此处采用 FlashAttention-2 在最后才做除法的形式。',
    formula: String.raw`\begin{aligned}
   m'&=\max(m,\max_{j\in B}s_j)\\
   \alpha&=e^{m-m'},\quad p_j=e^{s_j-m'}\\
   \ell'&=\alpha\ell+\sum_{j\in B}p_j\\
   u'&=\alpha u+\sum_{j\in B}p_jv_j\\
   o&=u_{\mathrm{final}}/\ell_{\mathrm{final}}
  \end{aligned}`,
    pitfall:
      '完整分块注意力在实数运算下与稠密注意力等价。分块节省的是中间存储和读写量，标准全注意力的算术复杂度仍随序列长度平方增长。',
    code: `# 输入为一行缩放点积分数 scores 和对应的值 V
m, l = -float("inf"), 0.
u = V.new_zeros(V.size(1))
for s, v in zip(scores.split(width), V.split(width)):
    new_m = max(m, s.max().item())
    alpha = math.exp(m - new_m)
    p = (s - new_m).exp()
    u = alpha * u + p @ v
    l = alpha * l + p.sum()
    m = new_m
output = u / l
dense = scores.softmax(dim=-1) @ V`,
  },
  {
    id: 'mla',
    group: 2,
    title: '多头潜变量注意力',
    en: 'Multi-Head Latent Attention',
    desc: '在 DeepSeek-V2 的多头潜变量注意力（MLA）中，比较显式展开和权重吸收两条等价路径。',
    tags: [
      'MLA',
      'DeepSeek',
      'DeepSeek-V2',
      'KV Cache',
      '潜在注意力',
      '缓存压缩',
      '解耦 RoPE',
      '联合低秩压缩',
      '矩阵吸收',
      '权重吸收',
    ],
    steps: stages,
    Component: MLA,
    theory:
      '自回归解码需要重复读取历史键和值。MLA 用一次降维产生两者共享的潜变量 C。每个注意力头仍有独立的上投影矩阵，可以从 C 恢复它自己的内容键和值。\n\n在推理时，键的上投影可以并入查询投影，值的上投影可以并入输出投影。对每个历史位置都显式恢复键和值的步骤便可省去。这里使用行向量，Wₒ 代表一个头对应的输出权重切片。\n\n若对内容键直接做位置相关的旋转，就不能把中间变换简单提前合并。DeepSeek-V2 另外使用共享的位置键和每头的位置查询，两部分点积相加。试试关闭这个分支，观察缓存与分数的变化。',
    formula: String.raw`\begin{aligned}
  C&=XD,\quad q=x_t W_Q\\
  K^C&=CU_K,\quad V^C=CU_V\\
  \widetilde q&=x_t(W_Q U_K^\top)\\
  a&=\operatorname{softmax}\!\left(\frac{\widetilde q C^\top+q^R(K^R)^\top}{\sqrt{d_h+d_R}}\right)\\
  y_i&=a(CU_V)W_O=(aC)(U_V W_O)
  \end{aligned}`,
    pitfall:
      '等价性成立在同一组低秩权重的两种计算顺序之间。将任意已有多头注意力改成低秩结构，通常需要重新训练或近似。缓存还要计入解耦的位置键。',
    code: `# 行向量。RoPE 分支关闭时令 pos = 0, d_r = 0
C = X @ D
y = 0
for i in range(2):
    q = X[-1] @ Wq[i]
    pos = qr[i] @ Kr.T if rope else 0
    scale = math.sqrt(d_head + d_r)
    k, v = C @ Uk[i], C @ Uv[i]
    a = ((q @ k.T + pos) / scale).softmax(-1)
    explicit = (a @ v) @ Wo[i]

    merged_q = Wq[i] @ Uk[i].T
    merged_o = Uv[i] @ Wo[i]
    score = (X[-1] @ merged_q) @ C.T + pos
    weights = (score / scale).softmax(-1)
    absorbed = (weights @ C) @ merged_o
    torch.testing.assert_close(explicit, absorbed)
    y = y + absorbed`,
  },
]
