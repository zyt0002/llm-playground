import { Tex } from '../Tex.jsx'
import React, { useMemo, useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  ChevronRight,
  ScanText,
  ChartNoAxesColumn,
  Layers,
  Table2,
  Route,
  LockKeyhole,
  Plus,
  X,
} from 'lucide-react'
import { adapt, traceBPE, buildBatch, conversation, initA, initB, W } from './data.js'
import './data.css'

const corpora = ['low lower lowest low', '学习模型 学习数学 模型学习', 'banana bandana', 'aaaaa']
function BPE({ step, setStep, setSteps, setPlaying }) {
  const [input, setInput] = useState(corpora[0])
  const frames = useMemo(() => traceBPE(input), [input])
  useEffect(() => {
    setSteps(
      frames.map(({ rules }) =>
        rules.length ? '合并 ' + rules.at(-1).a + ' + ' + rules.at(-1).b : '初始化字符词表',
      ),
    )
  }, [frames, setSteps])
  const change = (v) => {
    setInput(v)
    setStep(0)
    setPlaying(false)
  }
  const { words, vocab, pairs, marks, rules } = frames[Math.min(step, frames.length - 1)]
  const best = pairs[0]
  return (
    <div className="lab-stack dp-bpe">
      <section className="panel">
        <div className="row between">
          <label className="row dp-words">
            <ScanText size={18} /> 训练语料
            <input
              type="text"
              value={input}
              maxLength={40}
              onChange={(e) => change(e.target.value)}
              placeholder="输入短语，用空格分词"
            />
          </label>
          <select
            aria-label="切换语料"
            value={corpora.indexOf(input)}
            onChange={(e) => change(corpora[e.target.value])}
          >
            <option value={-1} disabled>
              自定义语料
            </option>
            {['英文词根', '中文短语', '重复音节', '重叠词对'].map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="dp-merge">
          {best ? (
            <>
              <div className="row dp-equation">
                <span className="dp-part">{best.a}</span>
                <Plus size={15} />
                <span className="dp-part">{best.b}</span>
                <ArrowRight size={25} className="accent" />
                <b className="dp-join">{best.a + best.b}</b>
              </div>
              <div className="small muted">
                出现 {best.count} 次 · 可合并 {marks.flat().length} 处
              </div>
              <button
                className="btn primary"
                onClick={() => {
                  setPlaying(false)
                  setStep(step + 1)
                }}
              >
                合并词对 <ChevronRight size={15} />
              </button>
            </>
          ) : (
            <span>
              {words.length
                ? '所有词已合并完毕，可以查看完整的词表与合并规则。'
                : '输入至少两个连续字符，发现相邻词对。'}
            </span>
          )}
        </div>
        <div className="row between dp-sub">
          <strong>
            当前切分 <span className="badge">{words.flat().length} 个词元</span>
          </strong>
          <span className="small muted">下方数字为 Token ID（词元编号）</span>
        </div>
        <div className="dp-splits" key={step}>
          {words.map((word, k) => (
            <div className="dp-word" key={k}>
              {word.map((token, j) => {
                if (marks[k].includes(j - 1)) return null
                if (marks[k].includes(j))
                  return (
                    <div className="dp-pair" key={j}>
                      <div className="dp-chip dp-first">
                        <b>{token}</b>
                        <small>{vocab.indexOf(token)}</small>
                      </div>
                      <div className="dp-chip dp-second">
                        <b>{word[j + 1]}</b>
                        <small>{vocab.indexOf(word[j + 1])}</small>
                      </div>
                    </div>
                  )
                return (
                  <div key={j} className={'dp-chip ' + (token === vocab.at(-1) && step ? 'dp-new' : '')}>
                    <b>{token}</b>
                    <small>{vocab.indexOf(token)}</small>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </section>
      <div className="lab-grid">
        <section className="panel">
          <h3 className="panel-title">
            <ChartNoAxesColumn size={18} /> 相邻词对频次
          </h3>
          {best && (
            <Tex block>{String.raw`\begin{aligned}
             \max_{a,b} C(a,b)&=${best.count}\\
             N_{\text{合并后}}&=${words.flat().length}-${marks.flat().length}=${words.flat().length - marks.flat().length}
          \end{aligned}`}</Tex>
          )}
          <div className="dp-freq">
            {pairs.map(({ a, b, count }, i) => (
              <div className="dp-freq-row" key={JSON.stringify([a, b])}>
                <span className="mono">
                  {a} + {b}
                </span>
                <span className="dp-track">
                  <i style={{ width: (count / best.count) * 100 + '%' }} />
                </span>
                <b>{count}</b>
              </div>
            ))}
          </div>
          <p className="muted small">
            {best ? '统计包括重叠位置。同频时取最先出现的词对，合并时从左到右跳过重叠。' : '没有待合并词对。'}
          </p>
        </section>
        <section className="panel">
          <h3 className="panel-title">
            <Layers size={18} /> 词表 <span className="badge">{vocab.length}</span>
          </h3>
          <div className="dp-vocab">
            {vocab.map((token, i) => (
              <span key={token} className={i >= frames[0].vocab.length ? 'dp-added' : ''}>
                <small>{i}</small> {token}
              </span>
            ))}
          </div>
          <p className="small muted">
            {rules.length
              ? '紫色为新增词元。点击下方规则可回到该次合并。'
              : '首次出现的字符依次编号。选择「合并词对」，看看下一位编号分给谁。'}
          </p>
          <div className="row dp-log">
            {rules.map(({ a, b }, i) => (
              <button
                className="btn"
                onClick={() => {
                  setPlaying(false)
                  setStep(i + 1)
                }}
                key={i}
              >
                {a} + {b} → {a + b}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

const phases = ['基础清洗与填充', '精确去重', '打包独立样本']
function Packing({ step, setStep, setPlaying }) {
  const [width, setWidth] = useState(8)
  const [cursor, setCursor] = useState(null)
  const batch = buildBatch(step > 0, step === 2, width)
  const { rows, docs, slots, count } = batch
  const active =
    cursor && cursor[2] === step && rows[cursor[0]]?.[cursor[1]]
      ? cursor
      : [0, rows[0].filter(Boolean).length - 1]
  const current = rows[active[0]][active[1]]
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="row">
            {phases.map((s, i) => (
              <button
                key={i}
                className={'btn ' + (step === i ? 'active' : '')}
                onClick={() => {
                  setStep(i)
                  setPlaying(false)
                  setCursor(null)
                }}
              >
                {i + 1}. {s}
              </button>
            ))}
          </div>
          <label className="row">
            序列长度
            <select
              value={width}
              onChange={(e) => {
                setCursor(null)
                setWidth(+e.target.value)
              }}
            >
              {[5, 6, 8, 10].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="dp-docs">
          {docs.map(({ raw, skip, i }) => (
            <div className={'dp-doc dp-d' + i + (skip ? ' dp-skip' : '')} key={i}>
              <b>{'ABCDEF'[i]}</b> <span>{raw.replaceAll(' ', '·')}</span> {skip && <small>{skip}</small>}
            </div>
          ))}
        </div>
        <p className="muted small">
          · 表示空格。去掉首尾空格和空行，每字一个词元，追加 EOS（结束符），空位用 PAD（填充符）补齐。
        </p>
        <div className="dp-sub row between">
          <strong>
            批次布局{' '}
            <span className="badge">
              {rows.length} × {width}
            </span>
          </strong>
          <span className="small muted">点击词元查看可见范围 · 数字为样本内位置</span>
        </div>
        <div className="scroll-x">
          <div className="dp-batch" style={{ '--width': width }} key={step + '-' + width}>
            {rows.map((row, k) => (
              <div className="dp-seq" key={k}>
                {row.map((v, j) => {
                  const visible = v && k === active[0] && j <= active[1] && v.i === current.i
                  const selected = k === active[0] && j === active[1]
                  return v ? (
                    <button
                      className={
                        'dp-token dp-d' + v.i + (selected ? ' dp-cursor' : visible ? ' dp-visible' : '')
                      }
                      key={j}
                      onClick={() => setCursor([k, j, step])}
                    >
                      {v.token}
                      <small>{v.pos}</small>
                    </button>
                  ) : (
                    <span className="dp-pad" key={j}>
                      PAD
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="note">
          样本 {'ABCDEF'[current.i]} 的「{current.token}」能看到 {current.pos + 1} 个词元 「
          {docs[current.i].tokens.slice(0, current.pos + 1).join(' ')}
          」。每个样本独立使用因果掩码，跨样本注意力被屏蔽。
        </div>
      </section>
      <section className="panel">
        <h3 className="panel-title">
          词元利用率{' '}
          <span className="badge">
            {count} / {slots}
          </span>
        </h3>
        <Tex
          block
        >{String.raw`\text{当前利用率}=\frac{${count}}{${rows.length}\times ${width}}\approx ${((100 * count) / slots).toFixed(1)}\%`}</Tex>
        {phases.map((s, i) => {
          const b = buildBatch(i > 0, i === 2, width)
          return (
            <div key={s} className={'dp-freq-row dp-ratio ' + (step === i ? 'accent' : 'muted')}>
              <span>{s}</span>
              <span className="dp-track">
                <i style={{ width: (100 * b.count) / b.slots + '%' }} />
              </span>
              <b>{((100 * b.count) / b.slots).toFixed(1)}%</b>
            </div>
          )
        })}
        <p className="muted small">
          统计包含结束符。去重会减少数据量，不保证提高利用率。打包时按原顺序放入首个空间足够的序列。
        </p>
      </section>
    </div>
  )
}

// Keep the numeric expansions readable on narrow screens.
function sumLines(parts, width) {
  const rows = []
  for (let i = 0; i < parts.length; i += width) rows.push(parts.slice(i, i + width).join('+'))
  return rows.length <= 1
    ? rows.join('')
    : String.raw`\begin{aligned}&${rows.join(String.raw`\\&+`)}\end{aligned}`
}

function SFT({ step, setStep, setPlaying }) {
  const [only, setOnly] = useState(true)
  const [alt, setAlt] = useState(false)
  const { tokens, ids, mask, labels, targets, probs, start, losses, mean } = conversation(only, alt)
  const scroll = useRef(null)
  useEffect(() => {
    const container = scroll.current
    const picked = container.querySelector('.dp-picked')
    const offset = picked.getBoundingClientRect().left - container.getBoundingClientRect().left
    const goal = container.scrollLeft + offset - container.clientWidth / 2
    container.scrollLeft = Math.max(0, goal)
  }, [step])
  const choose = (j) => {
    setStep(j)
    setPlaying(false)
  }
  const format = (name, values, style = '') => (
    <div className={'dp-sft-row ' + style}>
      <span>{name}</span>
      {values.map((v, j) => (
        <button
          key={j}
          onClick={() => choose(j)}
          className={
            (j === step && style !== 'dp-labels' ? 'dp-picked ' : '') +
            (v === -100 || v === '—' ? 'dp-ignored ' : '') +
            (style === 'dp-labels' && j === step + 1 ? 'dp-source ' : '') +
            (style === 'dp-masks' && j <= step && v && mask[step] ? 'dp-seen ' : '') +
            (style === 'dp-target' && v !== -100 ? 'dp-loss ' : '') +
            (style === 'dp-template' && mask[j] ? (j >= start ? 'dp-ans' : 'dp-pr') : '')
          }
        >
          {v}
        </button>
      ))}
    </div>
  )
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="row">
            <Table2 size={18} />
            <b>对话模板</b>
            <select
              aria-label="切换示例"
              value={+alt}
              onChange={(e) => {
                setAlt(!!+e.target.value)
                choose(+e.target.value ? 3 : 4)
              }}
            >
              <option value="0">算术问答</option>
              <option value="1">日常问候</option>
            </select>
          </div>
          <div className="row">
            {['仅监督回答', '监督全文'].map((name, i) => (
              <button
                key={name}
                onClick={() => setOnly(!i)}
                className={'btn ' + (only === !i ? 'active' : '')}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="scroll-x" ref={scroll} role="region" aria-label="词元标签及预测目标，可横向滚动">
          <div className="dp-sft">
            <div className="dp-sft-row">
              <span>位置 t</span>
              {tokens.map((_, j) => (
                <small key={j}>{j}</small>
              ))}
            </div>
            {format('词元', tokens, 'dp-template')}
            {format('输入编号', ids)}
            {format('注意力掩码', mask, 'dp-masks')}
            {format('标签', labels, 'dp-labels')}
            <div className="dp-sft-row dp-shift">
              <span>向左移一位</span>
              <svg viewBox="0 0 800 46" preserveAspectRatio="none">
                {targets.slice(0, -1).map((target, j) => (
                  <path
                    className={j === step ? 'dp-arr' : ''}
                    d={`M${150 + j * 100},2 l-100,40 l17,0 m-17,0 l10,-11`}
                    fill="none"
                    stroke={j === step ? 'var(--accent)' : 'var(--muted)'}
                    strokeWidth={j === step ? 3 : 1.5}
                    strokeDasharray={target === -100 ? '4 4' : undefined}
                    opacity={j === step ? 1 : 0.42}
                    key={j}
                  />
                ))}
              </svg>
            </div>
            {format('预测目标', targets, 'dp-target')}
            {format(
              '损失掩码',
              targets.map((t) => +(t !== -100)),
            )}
            {format(
              '单项损失',
              losses.map((v) => (v === null ? '—' : v.toFixed(3))),
            )}
          </div>
        </div>
        <div className="row small muted dp-key">
          <span>
            <i />
            提示（Prompt）
          </span>
          <span>
            <i />
            回答（Completion）
          </span>
          <span>EOS 结束符</span>
          <span>PAD 填充符</span>
        </div>
        <div className="note" key={step}>
          {mask[step] ? (
            <>
              位置 {step}「{tokens[step]}」可见 {tokens.slice(0, step + 1).join('、')}。
              {losses[step] !== null ? (
                <>
                  预测「{tokens[step + 1]}」的示例概率为 {probs[step]}，损失{' '}
                  <Tex>{String.raw`-\ln(${probs[step]})\approx ${losses[step].toFixed(4)}`}</Tex>。
                </>
              ) : (
                <>下一位置的标签为 −100，此处输出不计损失。</>
              )}
            </>
          ) : (
            '填充位置没有下一个标签，输出直接丢弃。注意力掩码也阻止其他位置读取此填充词元。'
          )}
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">
          <Route size={18} /> 平均交叉熵 <span className="badge">{mean.toFixed(4)}</span>
        </div>
        <div className="dp-average">
          <Tex block>{String.raw`\mathcal L \approx \frac{${sumLines(
            losses.filter((v) => v !== null).map((v) => v.toFixed(4)),
            3,
          )}}{${losses.filter((v) => v !== null).length}}\approx ${mean.toFixed(4)}`}</Tex>
        </div>
        <p className="small muted">
          假设每个真实后继词元的概率固定。点击任意列检查计算，切换监督策略，观察损失分母如何变化。
        </p>
      </section>
    </div>
  )
}

function Lora() {
  const [a, setA] = useState(initA),
    [b, setB] = useState(initB)
  const [rank, setRank] = useState(1),
    [alpha, setAlpha] = useState(2)
  const [quantized, setQuantized] = useState(false)
  const [[r, c], select] = useState([1, 2])
  const { base, A, B, delta, out, quant } = adapt(rank, alpha, a, b, quantized)
  function matrix(name, values, setter) {
    return (
      <div className="dp-matrix">
        <div className="row">
          <strong>{name}</strong>
          <small className="mono muted">
            {values.length} × {values[0].length}
          </small>
        </div>
        <div className="dp-cells" style={{ gridTemplateColumns: 'repeat(' + values[0].length + ',1fr)' }}>
          {values.map((row, i) =>
            row.map((v, j) => {
              const active = name === 'B' ? i === r : name === 'A' ? j === c : i === r && j === c
              const stamp = i + 1 + '，' + (j + 1)
              const params = {
                'aria-label': name + ' 第 ' + (i + 1) + ' 行第 ' + (j + 1) + ' 列',
                className: active ? 'dp-point' : '',
                style: {
                  '--ink': v < 0 ? 'var(--orange)' : 'var(--accent)',
                  '--tone': Math.min(Math.abs(v) * 30 + 7, 42) + '%',
                },
              }
              return setter ? (
                <input
                  key={stamp}
                  {...params}
                  type="number"
                  min="-2"
                  max="2"
                  step="0.1"
                  defaultValue={v}
                  onFocus={() => select(name === 'B' ? [i, c] : [r, j])}
                  onChange={(e) => {
                    if (!Number.isFinite(e.target.valueAsNumber)) return
                    const next = Math.max(-2, Math.min(2, Math.round(+e.target.value * 10) / 10))
                    setter((old) =>
                      old.map((rho, t) => (t !== i ? rho : rho.map((val, l) => (l === j ? next : val)))),
                    )
                  }}
                  onBlur={(e) => {
                    e.currentTarget.value = String(v)
                  }}
                />
              ) : (
                <button key={stamp} {...params} onClick={() => select([i, j])} title={String(v)}>
                  {+v.toFixed(3)}
                </button>
              )
            }),
          )}
        </div>
      </div>
    )
  }
  return (
    <div className="lab-stack">
      <section className="panel">
        <div className="row between">
          <div className="row">
            {['LoRA', 'QLoRA · 量化基座'].map((s, i) => (
              <button
                key={i}
                className={'btn ' + (quantized === !!i ? 'active' : '')}
                onClick={() => setQuantized(!!i)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="row">
              秩 r{' '}
              <select value={rank} onChange={(e) => setRank(+e.target.value)}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label className="row">
              缩放 α{' '}
              <select value={alpha} onChange={(e) => setAlpha(+e.target.value)}>
                {[1, 2, 4, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="dp-sub row between">
          <strong>
            可训练分支 <span className="badge">{rank * 8} 个参数</span>
          </strong>
          <span className="small muted">
            编辑 B、A（−2 至 2，保留一位小数），点击 ΔW 查看展开式。行列从 1 计数。
          </span>
        </div>
        <div className="scroll-x">
          <div className="dp-matrices">
            <div className="dp-operands">
              <span className="dp-scale">
                <Tex>{String.raw`\displaystyle\frac{${alpha}}{${rank}}`}</Tex>
              </span>
              <X size={16} />
              {matrix('B', B, setB)}
              <X size={16} />
              {matrix('A', A, setA)}
            </div>
            <span>=</span>
            {matrix('ΔW', delta)}
          </div>
        </div>
        <div className="note dp-average">
          <Tex block>{String.raw`\begin{aligned}
            \Delta W_{${r + 1},${c + 1}}&=\frac{${alpha}}{${rank}}\left[${sumLines(
              B[r].map((x, k) => String.raw`(${x}\cdot ${A[k][c]})`),
              2,
            )}\right]\\
            &\approx ${delta[r][c].toFixed(4)}
          \end{aligned}`}</Tex>
        </div>
        <p className="small muted dp-hint">
          全量微调需要 16 个参数。
          {rank === 1 ? '此处适配器节省 50% 的可训练参数。' : '这个微型示例中 r ≥ 2 已无法节省参数。'}
        </p>
      </section>
      <section className="panel">
        <div className="panel-title">
          <LockKeyhole size={17} /> 冻结的基座与等效权重
        </div>
        <div className="scroll-x">
          <div className="dp-matrices dp-base">
            {matrix(quantized ? '反量化 W' : '基座 W', base)}
            <Plus size={16} />
            <span className="dp-scale">ΔW</span>
            <span>=</span>
            {matrix('W′', out)}
          </div>
        </div>
        <div className="note dp-average">
          <Tex
            block
          >{String.raw`W'_{${r + 1},${c + 1}}\approx ${+base[r][c].toFixed(5)}+(${+delta[r][c].toFixed(5)})\approx ${+out[r][c].toFixed(5)}`}</Tex>
        </div>
        <p className="small muted dp-hint">
          {quantized
            ? `NF4（4 位正态浮点量化）以整块最大绝对值 ${quant.scale} 缩放。原值 ${W[r][c]} → 码本索引 ${quant.codes[r][c]} → 还原值 ${base[r][c].toFixed(5)}。16 个码占 8 字节，另计缩放系数。`
            : '切换到 QLoRA，观察冻结权重的量化误差如何传入等效权重。两种模式都只更新低秩分支。'}
        </p>
      </section>
    </div>
  )
}

export default [
  {
    id: 'bpe',
    group: 1,
    title: 'BPE 词表合并',
    en: 'Byte Pair Encoding',
    desc: '用字节对编码（BPE）的合并规则，把频繁出现的相邻符号压缩成一个词元。',
    tags: ['Token ID', '词元编号', '词元化', '分词器', 'Tokenizer', '语料', '词表'],
    steps: ['初始化字符词表'],
    Component: BPE,
    theory:
      '这里的基础单元是字符，空格只划分词边界，不会参与合并。每轮统计词内相邻词对的出现次数，合并最高频的一对，为新词元分配编号。实际的字节级 BPE 会从字节开始。\n切换到重叠词对示例。五个 a 组成四个相邻词对，但第一轮只能合并两处。试着在合并完之前停下，比较词表大小与序列长度。',
    formula: String.raw`\begin{aligned}
  C(a,b)&=\sum_i\sum_{j=1}^{|w_i|-1}\mathbf{1}\!\left[w_{i,j}=a,\ w_{i,j+1}=b\right]\\[5pt]
  (a^*,b^*)&=\underset{(a,b)}{\arg\max}\ C(a,b)
\end{aligned}`,
    pitfall:
      '这是学习合并规则的阶段。分词时按已经学到的规则优先级编码新文本，不会在每段新文本上重新训练。编号只是词表索引。',
    code: `from collections import Counter

def merge(word, a, b):
    out, j = [], 0
    while j < len(word):
        if word[j:j+2] == [a, b]:
            out.append(a+b)
            j += 2
        else:
            out.append(word[j])
            j += 1
    return out

words = [list(w) for w in text.split()]
vocab = list(dict.fromkeys(t for w in words for t in w))
for step in range(budget):
    counts = Counter(p for w in words
                     for p in zip(w, w[1:]))
    if not counts:
        break
    a, b = max(counts, key=counts.get)
    words = [merge(w,a,b) for w in words]
    if a+b not in vocab:
        vocab.append(a+b)`,
  },
  {
    id: 'packing',
    group: 1,
    title: '清洗与序列打包',
    en: 'Padding & Packing',
    desc: '比较填充（Padding）和打包（Packing）的空间利用率，查看不同样本如何隔离注意力。',
    tags: ['去重', '数据清洗', '序列长度', '数据构建', '批次', 'EOS', 'PAD', 'Attention Mask'],
    steps: phases,
    Component: Packing,
    theory:
      '同批次序列常需对齐长度。填充符可以补齐空位，但也可能占用计算预算。将多条短样本拼进一行可以减少浪费。\n这里先按文本精确去重，再用首次适应算法打包。试着改变序列长度，观察哪些样本还能共享一行。点击拼接后第二个样本中的词元，检查能否看到第一个样本。',
    formula: String.raw`\begin{aligned}
  \text{利用率}&=\frac{\text{有效词元数}}{\text{行数}\times\text{序列长度}}\\[5pt]
  \text{可见}(i,j)&=\mathbf 1[\text{同一样本}]\cdot\mathbf 1[j\le i]\\[5pt]
  &\quad\cdot\mathbf 1[i,j\ \text{均非填充}]
\end{aligned}`,
    pitfall:
      '单独插入 EOS 不能隔离样本。此处采用分块因果掩码并重置位置编号，训练时还需屏蔽跨样本的预测目标。利用率并不直接等于吞吐量。',
    code: `seen, rows = set(), []
for raw in samples:
    text = raw.strip()
    if not text or text in seen:
        continue
    seen.add(text)
    doc = list(text) + ["EOS"]
    assert len(doc) <= width
    for row in rows:
        if len(row) + len(doc) <= width:
            row.extend(doc)
            break
    else:
        rows.append(doc)
for row in rows:
    row.extend(["PAD"] * (width - len(row)))`,
  },
  {
    id: 'sft',
    group: 5,
    title: 'SFT 标签移位',
    en: 'Supervised Fine-Tuning',
    desc: '逐列检查监督微调（SFT）中的下一词元目标，分清注意力掩码和损失掩码。',
    tags: [
      '提示',
      '回答',
      'Prompt',
      'Completion',
      'Input IDs',
      'Labels',
      'Attention Mask',
      '-100',
      '标签移位',
      '对话模板',
      '损失掩码',
      '监督微调',
    ],
    steps: Array.from({ length: 8 }, (_, i) => '检查位置 ' + i),
    initial: 4,
    Component: SFT,
    theory:
      '对话模板把角色、提示与回答串成词元。输入编号（Input IDs）送入模型，注意力掩码（Attention Mask）标记有效输入，再叠加因果限制。在仅监督回答时，提示和填充对应的标签（Labels）设置成 −100。\n位置 t 的输出预测位置 t+1 的词元。观察「助手」这一列，即使本列标签为 −100，它的输出也可以预测回答的首个词元。这里的词表和后继概率是内置教学示例。',
    formula: String.raw`\begin{aligned}
  y_t&=\mathrm{Labels}[t+1],\quad m_t=\mathbf1[y_t\ne-100]\\[5pt]
  \mathcal L&=-\frac{\sum_{t:\,m_t=1}\ln p_t(y_t)}{\sum_t m_t}
\end{aligned}`,
    pitfall:
      '−100 是交叉熵的忽略标记，不能作为输入编号。许多因果语言模型已在内部移位标签，手动再移一次会错位。最后一列没有目标，用 −100 占位。',
    code: `import torch.nn.functional as F
labels = input_ids.clone()
labels[attention_mask == 0] = -100
if answer_only:
    labels[:, :answer_start] = -100
# 这里直接使用未移位的模型输出
loss = F.cross_entropy(
    logits[:, :-1].reshape(-1, logits.size(-1)),
    labels[:, 1:].reshape(-1),
    ignore_index=-100,
)`,
  },
  {
    id: 'lora',
    group: 5,
    title: 'LoRA 低秩适配',
    en: 'Low-Rank Adaptation',
    desc: '编辑两个小矩阵，观察低秩权重增量如何改变冻结的线性层，并比较量化基座。',
    tags: ['QLoRA', 'NF4', '参数高效微调', '低秩分解', '秩', '适配器', '量化微调'],
    Component: Lora,
    theory:
      '将输入视作列向量。A 先把它投影到 r 维，B 再投回输出空间。两者乘积的秩最多为 r。保持基座 W 冻结，优化 A 和 B。示例展示训练中的非零矩阵，常见初始化则会把 B 置零。\n试试把 r 从 1 调到 2。新增通道改变了乘积，原通道也会随 α/r 一起缩放。切换 QLoRA（量化低秩适配）可观察单块 NF4 最近邻量化与反量化，这里没有模拟双重量化或训练优化器。',
    formula: String.raw`\begin{aligned}
  \Delta W&=\frac{\alpha}{r}BA\\[5pt]
  y&=Wx+\frac{\alpha}{r}B(Ax)\\[5pt]
  \text{可训练参数量}&=r\left(d_{\rm in}+d_{\rm out}\right)
\end{aligned}`,
    pitfall:
      '低秩约束只施加在增量上。QLoRA 量化冻结基座，低秩适配器依然可以使用更高精度，等效权重在这里展开仅用于观察。',
    code: `# x: [batch, d_in]
# A: [r, d_in], B: [d_out, r]
W = base.detach()
if qlora:
    scale = W.abs().max().clamp_min(1e-12)
    distance = (W[...,None] / scale - nf4).abs()
    codes = distance.argmin(-1)
    W = scale * nf4[codes]
delta = (alpha / r) * (B @ A)
y = x @ W.T + x @ delta.T`,
  },
]
