import React, { useState } from 'react'
import {
  FileSearch,
  Library,
  Network,
  ChartNoAxesColumn,
  GitFork,
  MousePointerClick,
  Check,
  X,
  Equal,
} from 'lucide-react'
import { Tex } from '../Tex.jsx'
import { choosePaths, correct, paths, methods, retrieve } from './reason.js'
import './reason.css'

const hues = ['#df8229', '#407dec', '#0fa48a', '#9c62df', '#da5a8e']
const hue = (id) => hues[id.charCodeAt(0) - 65]
const num = (x, n = 2) => x.toFixed(n)
const pct = (x) => Math.round(x * 100) + '%'
function Knob({ label, value, min, max, step = 1, on }) {
  return (
    <label className="rs-knob">
      <span>
        {label}
        <b className="mono accent">{value}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => on(Number(e.target.value))}
      />
    </label>
  )
}
function Links({ n, links }) {
  return (
    <svg className="rs-links" viewBox={'0 0 100 ' + n * 100} preserveAspectRatio="none" aria-hidden="true">
      {links.map(({ from, to, key, c, active }) => (
        <path
          key={key}
          d={
            'M0 ' +
            (from * 100 + 50) +
            ' C 58 ' +
            (from * 100 + 50) +
            ' 42 ' +
            (to * 100 + 50) +
            ' 100 ' +
            (to * 100 + 50)
          }
          stroke={c}
          strokeWidth={active ? 4 : 2.5}
          opacity={active ? 0.92 : 0.32}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

const stages = ['编码问题', '余弦召回', '候选重排', '预算筛选', '核实回答']
function Retriever({ step, setStep, setPlaying }) {
  const [time, weight] = useState(0.75),
    [k, limit] = useState(3),
    [rerank, enable] = useState(true),
    [budget, cap] = useState(28)
  const [selected, pick] = useState('B')
  const { query, docs, top, ranked, context, used, recall, coverage, price, discount, naive, grounded } =
    retrieve(time, k, rerank, budget)
  const selectedDoc = docs.find((d) => d.id === selected)
  const columns = [docs, top, ranked, context]
  const headers = ['知识库', '召回 ' + k + ' 篇', rerank ? '重排' : '原顺序', '上下文']
  const status = [
    '查询向量的三个分量依次表示票价、周六、场馆。调节第二维，检查问题的侧重点怎样影响相关性。',
    '按余弦相似度从高到低选取前 ' +
      k +
      ' 篇，命中两条必要证据中的 ' +
      recall * 2 +
      ' 条。点击任一节点可验算。',
    rerank
      ? '按规则降低旧规 A 和其他场馆 E 的得分，候选之外的材料无法再被找回。'
      : '重排已关闭。旧规定可能与问题高度相似，因而挤占有效证据的位置。',
    '按顺序逐篇放入，放不下就跳过。共使用 ' + used + ' / ' + budget + ' 个字符，不计提示和分隔符。',
    grounded !== null
      ? '票价与折扣都在上下文中，可以逐条标注依据，再计算合计。'
      : '上下文缺少必要证据。比较下方两种回答，猜中金额能说明依据完整吗？',
  ]
  const at = (i) => {
    setPlaying(false)
    setStep(i)
  }
  return (
    <div className="lab-stack rs">
      <section className="panel">
        <div className="row between rs-head">
          <h2 className="panel-title">
            <Library size={18} />
            两名成人周六参观星河馆，票价合计多少？
          </h2>
          <span className="badge">虚构知识库 · 机制模拟</span>
        </div>
        <div className="rs-controls">
          <Knob label="周六权重" value={time} min={0} max={2} step={0.05} on={weight} />
          <Knob label="召回数量 k" value={k} min={1} max={5} on={limit} />
          <Knob label="字符预算" value={budget} min={10} max={68} on={cap} />
          <button
            className={'btn' + (rerank ? ' active' : '')}
            onClick={() => enable(!rerank)}
            aria-pressed={rerank}
          >
            {rerank ? <Check size={15} /> : <X size={15} />}规则重排
          </button>
        </div>
        <div className="rs-pipeline">
          {columns.map((list, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <div className="rs-cables">
                  <Links
                    n={5}
                    links={list.map((d, j) => ({
                      from: columns[i - 1].indexOf(d),
                      to: j,
                      c: hue(d.id),
                      key: d.id,
                      active: d.id === selected,
                    }))}
                  />
                </div>
              )}
              <div className={'rs-stack ' + (step === i ? 'rs-now' : '')}>
                <button className="rs-col-title" onClick={() => at(i)}>
                  {headers[i]}
                </button>
                <div className="rs-lanes">
                  {list.map((d, j) => (
                    <button
                      key={d.id}
                      style={{ '--c': hue(d.id), top: j * 20 + '%' }}
                      aria-label={headers[i] + ' ' + d.id + ' ' + d.title}
                      aria-pressed={selected === d.id}
                      onClick={() => {
                        pick(d.id)
                        at(i)
                      }}
                    >
                      <b>{d.id}</b>
                      {i === 0 ? (
                        <span>{d.title}</span>
                      ) : (
                        <span className="mono">
                          {i === 3 ? d.size + ' 字' : num(i === 1 ? d.sim : d.score, 3)}
                        </span>
                      )}
                    </button>
                  ))}
                  {list.length === 0 && <span className="rs-empty">无片段</span>}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="row between rs-legend small muted">
          <span className="row">
            <MousePointerClick size={15} />
            选择片段追踪流向
          </span>
          <span>
            证据召回率 <b>{pct(recall)}</b>　入选覆盖率 <b>{pct(coverage)}</b>
          </span>
        </div>
        <div className="note">
          <b className="accent">{stages[step]}　</b>
          {status[step]}
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <h3 className="panel-title">
            <FileSearch size={18} />
            片段 {selected} · {selectedDoc.title}
            <span className="badge">{selectedDoc.size} 字</span>
          </h3>
          <p className="rs-doc" style={{ '--c': hue(selected) }}>
            {selectedDoc.text}
          </p>
          <div className="rs-vector">
            <span>手设嵌入</span>
            <span>票价</span>
            <span>周六</span>
            <span>场馆</span>
          </div>
          {[query, selectedDoc.vector].map((v, i) => (
            <div key={i} className="rs-vector">
              <span>{i ? '片段 ' + selected : '问题 q'}</span>
              {v.map((x, j) => (
                <b key={j} style={{ '--c': i ? hue(selected) : 'var(--accent)', '--tone': 7 + 18 * x + '%' }}>
                  {num(x)}
                </b>
              ))}
            </div>
          ))}
          <div className="rs-eq">
            <Tex
              block
            >{String.raw`\frac{${query.map((x, i) => x + '\\cdot ' + selectedDoc.vector[i]).join('+')}}{${num(Math.hypot(...query), 3)}\times${num(Math.hypot(...selectedDoc.vector), 3)}}\approx ${num(selectedDoc.sim, 3)}`}</Tex>
          </div>
          <p className="small muted">
            {top.includes(selectedDoc)
              ? '重排分数 = ' +
                num(selectedDoc.sim, 3) +
                ' − ' +
                num(rerank ? selectedDoc.penalty : 0) +
                ' ≈ ' +
                num(selectedDoc.score, 3)
              : '未进入候选列表，不参与重排。'}
            　旧规扣 0.35 分，其他场馆扣 0.25 分。
          </p>
        </section>
        <section className={'panel ' + (step === 4 ? 'rs-focus' : '')}>
          <h3 className="panel-title">
            <Network size={18} />
            从证据到回答 <span className="badge">规则生成</span>
          </h3>
          <div className="rs-budget">
            {context.map((d) => (
              <span key={d.id} style={{ width: (100 * d.size) / budget + '%', background: hue(d.id) }}>
                {d.id}
              </span>
            ))}
            <span className="muted">{budget - used > 5 ? '余 ' + (budget - used) : ''}</span>
          </div>
          <p className="small muted">
            占用 {used} / {budget} 字 · 必需证据 B 现价与 C 折扣
          </p>
          <div className="rs-output">
            <b>直接套用</b>
            <strong>{naive} 元</strong>
          </div>
          <p className="small muted">
            按首次出现的票价 {price?.price ?? 60} 元{price ? ' [' + price.id + ']' : '（默认）'} 和折扣{' '}
            {pct(discount?.discount ?? 1)}
            {discount ? ' [' + discount.id + ']' : '（默认）'} 计算，忽略有效期和场馆。
          </p>
          <div className="rs-output">
            <b>逐条核实</b>
            <strong className="accent">{grounded === null ? '证据不足' : grounded + ' 元'}</strong>
          </div>
          <p className="small muted">
            {grounded === null
              ? '缺少 ' +
                ['B', 'C'].filter((id) => !context.some((d) => d.id === id)).join(' 和 ') +
                '。需要补充检索或调整预算。'
              : '2 人 × 60 元 [B] × 80% [C] = 96 元。'}
          </p>
          <p className="note rs-tip">
            试试关闭重排，再把字符预算调到 41。观察召回率、证据覆盖率与最终金额能否同时改善。
          </p>
        </section>
      </div>
    </div>
  )
}

const rules = [
  ['min', '最小值'],
  ['last', '末步值'],
  ['avg', '平均值'],
]
const labels = { count: '多数票', max: '最高分', sum: '加权票' }
const votes = { count: '每条路径计一票。', max: '取单条路径的最高分。', sum: '对相同答案的路径分数求和。' }
const groups = [32, 24, 48]
const color = (a) => hues[groups.indexOf(a) === 0 ? 0 : a === 24 ? 2 : 3]
const resultClass = (xs) => (xs.length > 1 ? 'rs-tie' : xs[0] === correct ? 'rs-good' : 'rs-bad')
function Outcome({ answers }) {
  return answers.length > 1 ? (
    <Equal size={14} />
  ) : answers[0] === correct ? (
    <Check size={14} />
  ) : (
    <X size={14} />
  )
}
function Reasoning({ step, setStep, setPlaying }) {
  const n = step + 1
  const [rule, reduce] = useState('min'),
    [method, combine] = useState('sum'),
    [marks, edit] = useState(paths.map((p) => p.marks))
  const [[forStep, selected, focus], select] = useState([4, 4, 2])
  const index = forStep === step ? selected : step
  const { rows, totals, winners } = choosePaths(n, rule, marks)
  const row = rows[index]
  const maxScore = Math.max(...totals.map((t) => t[method]))
  const history = paths.map((_, i) => choosePaths(i + 1, rule, marks).winners)
  const outcome = winners[method]
  function seek(i) {
    setPlaying(false)
    setStep(i)
    select([i, i, focus])
  }
  return (
    <div className="rs lab-stack">
      <section className="panel">
        <div className="row between rs-head">
          <h2 className="panel-title">
            <GitFork size={18} />
            12 人报名，4 人退出，余下每人买 3 张票。共需几张？
          </h2>
          <span className="badge">固定路径 · 评分模拟</span>
        </div>
        <div className="rs-controls rs-config">
          <Knob label="路径预算 N" min={1} max={paths.length} value={n} on={(v) => seek(v - 1)} />
          <div className="row">
            <span className="small muted">路径评分</span>
            {rules.map(([key, name]) => (
              <button
                key={key}
                aria-pressed={rule === key}
                className={'btn ' + (rule === key ? 'active' : '')}
                onClick={() => reduce(key)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="rs-race">
          <div className="rs-paths">
            <div className="rs-path rs-heading">
              <span>路径</span>
              <span>步骤 1</span>
              <span>步骤 2</span>
              <span>步骤 3</span>
              <span>路径分</span>
            </div>
            {paths.map(({ answer }, i) => {
              const path = rows[i]
              return (
                <div
                  key={i}
                  className={'rs-path ' + (i === index ? 'rs-current' : '') + (path ? '' : ' rs-later')}
                  style={{ '--c': color(answer) }}
                >
                  <button onClick={() => seek(i)} title={'把预算调到 ' + (i + 1)}>
                    P{i + 1}
                  </button>
                  {path ? (
                    <>
                      {path.marks.map((s, j) => (
                        <button
                          className="rs-reward"
                          key={j}
                          style={{ '--tone': 5 + s * 0.41 + '%' }}
                          aria-label={'路径 ' + (i + 1) + ' 步骤 ' + (j + 1) + ' 评分 ' + num(s / 100)}
                          aria-pressed={i === index && j === focus}
                          onClick={() => {
                            setPlaying(false)
                            select([step, i, j])
                          }}
                        >
                          {num(s / 100)}
                        </button>
                      ))}
                      <b>{num(path.score)}</b>
                    </>
                  ) : (
                    <button onClick={() => seek(i)} className="rs-grow">
                      加入至 P{i + 1}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          <div className="rs-cables">
            <Links
              n={8}
              links={rows.map(({ answer, index: i }) => ({
                from: i,
                to: groups.indexOf(answer) * 3 + 0.5,
                c: color(answer),
                key: i,
                active: i === index,
              }))}
            />
          </div>
          <div className="rs-answers">
            <div className="rs-heading">{labels[method]}</div>
            {groups.map((answer) => {
              const entry = totals.find((t) => t.answer === answer),
                v = entry?.[method]
              return (
                <div
                  key={answer}
                  className={'rs-answer ' + (outcome.includes(answer) ? 'rs-winner' : '')}
                  style={{ '--c': color(answer) }}
                >
                  <b>{entry ? answer + ' 张' : '—'}</b>
                  <div>{entry ? (method === 'count' ? v + ' 票' : num(v)) : '未出现'}</div>
                  <span style={{ width: (entry && maxScore > 0 ? (100 * v) / maxScore : 0) + '%' }} />
                </div>
              )
            })}
          </div>
        </div>
        <div className="row between rs-legend">
          <span className="row small muted">
            <MousePointerClick size={15} />
            点击热力格调整步骤评分
          </span>
          <span className="small muted">
            已评 {3 * n} 步 · {rows.filter((p) => p.answer === correct).length} 条答对
          </span>
        </div>
        <div className="rs-toggle">
          {methods.map((key) => (
            <button
              className={'btn ' + (method === key ? 'active' : '')}
              key={key}
              aria-pressed={key === method}
              onClick={() => combine(key)}
            >
              {labels[key]}{' '}
              <span className={resultClass(winners[key])}>
                {winners[key].length === 1 ? winners[key][0] : '平票'}
                <Outcome answers={winners[key]} />
              </span>
            </button>
          ))}
        </div>
        <div className="note rs-tip">
          <b>{labels[method]}　</b>
          {votes[method]}
          {outcome.length === 1
            ? '选出 ' + outcome[0] + ' 张，' + (outcome[0] === correct ? '与答案一致。' : '未选对。')
            : '并列候选 ' + outcome.join('、') + '，无法唯一决策。'}
          标准答案为 (12 − 4) × 3 = 24 张。
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <h3 className="panel-title">
            <FileSearch size={18} />
            检查路径 P{index + 1}
            <span className="badge">答案 {row.answer} 张</span>
          </h3>
          <div className="rs-parts">
            {row.parts.map((text, j) => (
              <button
                key={j}
                onClick={() => {
                  setPlaying(false)
                  select([step, index, j])
                }}
                aria-pressed={j === focus}
              >
                <b>{j + 1}</b>
                <span>{text}</span>
                <span className="mono">{num(row.marks[j] / 100)}</span>
              </button>
            ))}
          </div>
          <Knob
            label={'步骤 ' + (focus + 1) + ' 的模拟奖励'}
            min={0}
            max={1}
            step={0.01}
            value={row.marks[focus] / 100}
            on={(x) => {
              setPlaying(false)
              edit(
                marks.map((xs, i) =>
                  i === index ? xs.map((v, j) => (j === focus ? Math.round(100 * x) : v)) : xs,
                ),
              )
            }}
          />
          <div className="rs-eq">
            <Tex block>{pathEquation(row, rule)}</Tex>
          </div>
          <div className="rs-stage-score">
            <b>
              {row.answer} 张 · {labels[method]}
            </b>
            　{aggregateExample(rows, row.answer, method)}
          </div>
          <p className="small muted">
            分数越高表示验证器越认可。分数可错，验证器看不到标准答案。决策用完整精度，界面显示两位小数。
          </p>
        </section>
        <section className="panel">
          <h3 className="panel-title">
            <ChartNoAxesColumn size={18} />
            更多路径一定更好吗？
          </h3>
          <div className="rs-history">
            <span>预算</span>
            {history.map((_, i) => (
              <button key={i} onClick={() => seek(i)}>
                {i + 1}
              </button>
            ))}
            {methods.map((key) => (
              <React.Fragment key={key}>
                <span>{labels[key]}</span>
                {history.map((w, i) => (
                  <button
                    key={i}
                    className={resultClass(w[key])}
                    aria-label={labels[key] + ' 预算 ' + (i + 1) + ' ' + w[key].join(' 与 ')}
                    aria-pressed={i === step}
                    title={w[key].join('、') + ' 张'}
                    onClick={() => {
                      combine(key)
                      seek(i)
                    }}
                  >
                    <Outcome answers={w[key]} />
                  </button>
                ))}
              </React.Fragment>
            ))}
          </div>
          <div className="row small muted rs-legend">
            <span className="rs-good">
              <Check size={15} />
              选对
            </span>
            <span className="rs-bad">
              <X size={15} />
              选错
            </span>
            <span className="rs-tie">
              <Equal size={15} />
              并列
            </span>
          </div>
          <div className="note">
            默认用最小分。对照预算 5 与 6，P6 全程获高分却答错。点选 P6
            的第一步，降低它的分数，哪种汇总方式会改变？
          </div>
          <p className="small muted rs-tip">
            每列独立回放前 N 条路径，展示同题的一次选择结果。未估算总体准确率或真实硬件耗时。
          </p>
        </section>
      </div>
    </div>
  )
}
function aggregateExample(rows, answer, method) {
  const values = rows.filter((p) => p.answer === answer).map((p) => p.score)
  if (method === 'count') return values.length + ' 条路径，共 ' + values.length + ' 票'
  const terms = values.map((v) => num(v))
  return method === 'sum'
    ? terms.join(' + ') + ' ≈ ' + num(values.reduce((a, b) => a + b, 0))
    : 'max(' + terms.join(', ') + ') ≈ ' + num(Math.max(...values))
}
function pathEquation(row, rule) {
  const terms = row.marks.map((v) => num(v / 100))
  const value =
    rule === 'last'
      ? terms[2]
      : rule === 'min'
        ? String.raw`\min(${terms.join(',')})`
        : String.raw`\frac{${terms.join('+')}}{3}`
  return String.raw`s_{${row.index + 1}}=${value} \approx ${num(row.score)}`
}

export default [
  {
    id: 'rag',
    group: 9,
    title: '检索增强生成',
    en: 'Retrieval-Augmented Generation',
    desc: '把知识库里的片段送入模型上下文。追踪相似度、重排和长度限制怎样影响回答的证据。',
    tags: [
      'RAG',
      '检索',
      '召回率',
      '重排序',
      '重排',
      '上下文预算',
      '幻觉',
      '证据',
      '余弦相似度',
      '向量库',
      '知识库',
      'embedding',
      'rerank',
      'Recall@k',
      'Lewis',
    ],
    steps: stages,
    Component: Retriever,
    theory:
      '检索增强生成（RAG）让模型在作答前利用外部资料。第一轮用快速相似度检索缩小候选范围，再用更细的信号重排，最后把选中的片段与问题拼在一起。这里用三个手设特征模拟嵌入，用明确的扣分规则模拟重排器，用两套取值规则代替语言模型。\n\n把召回数调到 2，再开启重排。即使能准确识别旧票价，漏掉的现行票价也无法凭空补回。把召回数恢复到 3，逐渐增加字符预算，找出放下两条证据的最小长度。真实系统一般按词元计费。\n\nLewis 等人（2020）的 RAG 原论文图 1 采用最大内积检索，并对不同文档条件下的生成概率做边际化。本例采用余弦检索与片段拼接，便于单独检查上下文。两个覆盖指标都对照人工标注的必要证据集合 G。',
    formula: String.raw`\begin{aligned}
s_i &= \frac{q^\top d_i}{\lVert q\rVert_2\,\lVert d_i\rVert_2} \\
T &= \operatorname{TopK}(s,k),\quad G=\{B,C\} \\
s'_i &= s_i - \delta_i,\quad i\in T \\
\operatorname{Recall}@k &= \frac{|G\cap T|}{|G|} \\
\operatorname{Coverage}(C_{\rm ctx}) &=\frac{|G\cap C_{\rm ctx}|}{|G|}
\end{aligned}`,
    pitfall:
      '相关片段可能已经失效，召回的证据也可能因预算不足而被丢弃。即使最后报出的金额正确，也要检查价格和优惠能否分别追溯到有效来源。',
    code: `q = normalize(query)
sim = {i: normalize(docs[i]) @ q for i in ids}
top = sorted(ids, key=lambda i: -sim[i])[:k]
penalty = {"A": .35, "E": .25} if rerank else {}
order = sorted(top, key=lambda i: penalty.get(i, 0) - sim[i])
ctx = []
for i in order:
    if len(text[i]) <= budget:
        ctx.append(i)
        budget -= len(text[i])

required = {"B", "C"}
recall = len(required.intersection(top)) / len(required)
coverage = len(required.intersection(ctx)) / len(required)
answer = 2 * price["B"] * discount["C"] if required.issubset(ctx) else None`,
  },
  {
    id: 'reasoning',
    group: 7,
    title: '测试时计算扩展',
    en: 'Test-Time Scaling',
    desc: '为同一道题增加并行解题路径，比较多数投票、最高分选择与加权投票何时会选错。',
    tags: [
      '推理扩展',
      '推理时计算',
      '思维链',
      '多数投票',
      'Best-of-N',
      'TTS',
      'PRM',
      '过程奖励模型',
      '过程监督',
      '验证器',
      '推理预算',
      'self-consistency',
      '自洽性',
      '验证器偏差',
      '奖励模型',
      '多路径推理',
    ],
    steps: paths.map((p, i) => '检查前 ' + (i + 1) + ' 条路径'),
    initial: 4,
    Component: Reasoning,
    theory:
      '测试时计算扩展（TTS）在模型参数固定后增加解题计算。这里研究并行采样，用固定的八条模拟输出隔离选择策略的影响。假设每条路径的三步都由过程奖励模型（PRM）打分，验证器也会犯错。\n\n先在路径内取最小值、最后一步或平均值，将三个步骤压成一个分数。再在路径间按答案聚合，比较票数、单条最高分和分数总和。并列时保留全部并列解。参照 2025 年《Rethinking Compute-Optimal Test-Time Scaling》§4.1 的评分与投票定义，没有复现论文基准成绩。\n\n把预算调到 3，切换末步与最小值，看能否发现中间犯错的 P3。再看到 P6，检查高置信度错误怎样影响最高分法。这里预算只统计完整候选数量，未模拟逐步束搜索、不同长度和验证器成本。',
    formula: String.raw`\begin{aligned}
s_i &\in\left\{\min_t r_{it},\ r_{i3},\ \frac{1}{3}\sum_{t=1}^3 r_{it}\right\} \\
I_a &= \{i\le N:y_i=a\} \\
V_{\rm count}(a)&=|I_a|,\quad V_{\rm max}(a)=\max_{i\in I_a}s_i \\
V_{\rm sum}(a)&=\sum_{i\in I_a}s_i \\
\hat{A} &= \underset{a:\, I_a\ne\varnothing}{\arg\max}\ V(a)
\end{aligned}`,
    pitfall:
      '候选中有正确解与成功选出正确解是两件事。多条路径可能重复同一个错误，增加预算也可能引入被验证器高估的错误路径。',
    code: `from collections import defaultdict
from statistics import mean

pool = defaultdict(list)
for answer, rewards in candidates[:N]:
    score = {"min": min(rewards), "last": rewards[-1],
             "avg": mean(rewards)}[rule]
    pool[answer].append(score)

aggregate = {"count": len, "max": max, "sum": sum}[method]
scores = {a: aggregate(v) for a, v in pool.items()}
winners = [a for a, v in scores.items() if v == max(scores.values())]`,
  },
]
