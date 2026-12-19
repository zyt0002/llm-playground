import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  Map,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Check,
  FlaskConical,
  Layers3,
  LibraryBig,
  AudioLines,
  Info,
  Compass,
} from 'lucide-react'
import { paint } from './landscape.js'
import './home.css'

function Surface() {
  const ref = useRef(null)
  const [temp, change] = useState(1)
  const [show, toggle] = useState(false)
  useEffect(() => {
    const draw = () => paint(ref.current, temp)
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [temp])
  return (
    <div className="hm-surface">
      <canvas ref={ref} aria-label="不同温度下的示例概率分布曲面" />
      {show && (
        <div className="hm-explain">
          每条横线是一组独立的示例分数，经 Softmax 指数归一化得到 181
          个位置的概率。白点标出其中三组的峰值。调高温度，观察峰值如何下降。
        </div>
      )}
      <div className="hm-adjust">
        <AudioLines size={16} />
        <label>
          温度 T
          <input
            aria-label="温度 T"
            type="range"
            min=".8"
            max="2"
            step=".05"
            value={temp}
            onChange={(e) => change(+e.target.value)}
          />
          <b>{temp.toFixed(2)}</b>
        </label>
        <button aria-label="概率曲面说明" aria-expanded={show} onClick={() => toggle(!show)}>
          <Info size={15} />
        </button>
      </div>
    </div>
  )
}

function Thumb({ id }) {
  const colors = ['#8154f7', '#4f8dff', '#21bfaa', '#fb935a', '#ec66a9']
  const indexes = [0, 1, 2, 3, 4]
  const type = [
    'attention',
    'transformer',
    'sampling',
    'grpo',
    'flash',
    'engram',
    'mla',
    'rlvr',
    'reasoning',
    'rag',
    'scaling',
    'lora',
  ].indexOf(id)
  const hue = [
    '#7957ed',
    '#4289ed',
    '#18af9b',
    '#f9914e',
    '#4380dd',
    '#7853e6',
    '#e88754',
    '#8c52e9',
    '#33aaa1',
    '#467cef',
    '#369cbc',
    '#9567f0',
  ][type]
  return (
    <div className="hm-thumb" style={{ '--hue': hue }}>
      <svg viewBox="0 0 340 138" aria-hidden="true">
        {type === 0 ? (
          <g>
            {indexes.flatMap((i) =>
              indexes.map((j) => (
                <path
                  key={i + '-' + j}
                  d={
                    'M' +
                    (62 + i * 54 + j * 2) +
                    ' 32 C' +
                    (62 + i * 54 + j * 2) +
                    ' 72 ' +
                    (62 + j * 54 + i * 2) +
                    ' 66 ' +
                    (62 + j * 54 + i * 2) +
                    ' 106'
                  }
                  stroke={colors[i]}
                  fill="none"
                  strokeWidth={i === (j + 2) % 5 || i === j ? 3.3 : 1.2}
                  opacity={i === (j + 2) % 5 || i === j ? 0.85 : 0.45}
                />
              )),
            )}
            {indexes.map((i) => (
              <g key={i} fill={colors[i]}>
                {[17, 104].map((y) => (
                  <rect
                    key={y}
                    x={48 + i * 54}
                    y={y}
                    width="36"
                    height="17"
                    stroke={colors[i]}
                    fill={'color-mix(in srgb,' + colors[i] + ' 19%,white)'}
                    strokeWidth="1.4"
                    rx="5"
                  />
                ))}
              </g>
            ))}
          </g>
        ) : type === 1 || type === 6 || type === 11 ? (
          <g transform="translate(170 73)">
            {indexes.map((j) => (
              <g key={j} transform={'translate(' + (j - 2) * 57 + ' ' + (2 - j) * 4 + ') skewY(-23)'}>
                {Array.from({ length: 5 }, (_, k) => (
                  <g key={k} transform={'translate(' + -k * 4 + ' ' + -k * 3 + ')'}>
                    <rect x="-14" y="-29" width="39" height="69" rx="4" stroke={hue} fill="white" />
                    <rect
                      x="-14"
                      y="-29"
                      width="39"
                      height="69"
                      rx="4"
                      fill={hue}
                      opacity={0.16 + k * 0.11}
                    />
                    {Array.from({ length: 4 }, (_, m) => (
                      <path key={m} d={'M-9 ' + (-18 + m * 15) + ' h29'} stroke="#fff" opacity=".75" />
                    ))}
                  </g>
                ))}
                {j !== 4 && <path stroke={hue} fill="none" d="M26 0 h12 l-4 -5 m4 5 l-4 5" />}
              </g>
            ))}
          </g>
        ) : type === 2 || type === 3 || type === 7 ? (
          <g>
            {Array.from({ length: 11 }, (_, i) => {
              const heights = [14, 26, 50, 85, 61, 40, 25, 20, 12, 7, 4],
                h = heights[i]
              return (
                <rect
                  key={i}
                  x={56 + i * 21}
                  y={110 - h}
                  width="14"
                  height={h}
                  rx="4"
                  fill={hue}
                  opacity={i === 3 ? 1 : 0.32 + h / 180}
                />
              )
            })}
            <path stroke={hue} strokeWidth="1.8" fill="none" d="M48 88 C96 86 101 -4 139 24 S163 76 285 92" />
            <circle r="4.5" cx="126" cy="18" fill="white" stroke={hue} strokeWidth="2" />
            <path stroke={hue} d="M43 115 H296" opacity=".6" />
          </g>
        ) : type === 4 || type === 9 ? (
          <g>
            {Array.from({ length: 3 }, (_, k) => (
              <g key={k}>
                {Array.from({ length: 36 }, (_, i) => (
                  <rect
                    key={i}
                    x={35 + 96 * k + (i % 6) * 13}
                    y={30 + Math.floor(i / 6) * 13}
                    rx="2"
                    width="11"
                    height="11"
                    fill={k === 2 ? colors[2] : hue}
                    opacity={Math.floor(i / 6 / 2) === k % 3 ? 0.94 : 0.2 + (i % 3) * 0.05}
                  />
                ))}
              </g>
            ))}
          </g>
        ) : type === 5 || type === 8 ? (
          <g>
            {indexes.map((i) => (
              <g key={i}>
                <path
                  d={'M67 69 C110 69 100 ' + (21 + i * 24) + ' 147 ' + (21 + i * 24) + ' S227 69 265 69'}
                  fill="none"
                  strokeWidth={i % 2 ? 3 : 1.2}
                  stroke={colors[i]}
                />
                <rect x="144" y={12 + i * 24} width="52" height="18" rx="5" fill={colors[i]} />
              </g>
            ))}
            {[68, 268].map((x) => (
              <circle key={x} cx={x} cy="69" r="12" stroke={hue} strokeWidth="3" fill="white" />
            ))}
          </g>
        ) : (
          <g>
            {indexes.map((i) => (
              <path
                key={i}
                stroke={colors[i]}
                strokeWidth="2"
                fill="none"
                d={
                  'M60 ' +
                  (18 + i * 9) +
                  ' Q' +
                  (105 + i * 21) +
                  ' ' +
                  (147 - i * 19) +
                  ' 282 ' +
                  (110 - i * 12)
                }
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}
const collections = [
  ['attention', 'transformer', 'sampling', 'grpo', 'lora', 'rag'],
  ['engram', 'flash', 'rlvr', 'mla', 'reasoning', 'scaling'],
]
const blurbs = {
  attention: '改动 Q、K、V，观察词元间的联系。',
  transformer: '点开计算节点，逐层追踪张量。',
  sampling: '调节温度，决定下一个词元如何产生。',
  engram: '用局部词组查表，观察语境如何控制记忆。',
  flash: '分块读取矩阵，验证注意力结果是否相同。',
  rlvr: '改变回答长度，比较不同策略的梯度权重。',
  mla: '试着把多头键值压缩到共享的低维空间。',
  reasoning: '把计算预算分给更多路径，还是更强的验证？',
  scaling: '在固定算力下，模型和数据各该有多大？',
  grpo: '调节整组奖励，观察优势和损失。',
  lora: '修改秩，追踪两个小矩阵的乘积。',
  rag: '对比证据召回、重排与上下文预算。',
}
export default function Home({ labs, groups, go, done, recent, papers, openPaper }) {
  const [tab, choose] = useState(0),
    [offset, scroll] = useState(0)
  const collection = collections[tab]
  const pick = (id) => labs.find((l) => l.id === id)
  const next = (!done.includes(recent) && pick(recent)) || labs.find((l) => !done.includes(l.id)) || labs[0]
  return (
    <div className="home">
      <section className="hm-hero">
        <Surface />
        <div className="hm-intro">
          <div className="hm-kicker">
            <Layers3 size={17} />
            {groups.length} 个学习模块 <i />
            {labs.length} 个交互实验
          </div>
          <h1>探索大语言模型</h1>
          <p>从词元到智能体，在交互实验中看懂每一步计算。</p>
          <div className="row">
            <button className="hm-primary" onClick={() => go(next.id)}>
              {recent || done.length ? '继续学习' : '开始学习'}
              <ArrowRight size={17} />
            </button>
            <button onClick={() => go('map')}>
              <Map size={17} />
              学习地图
            </button>
          </div>
        </div>
      </section>
      <section>
        <div className="hm-heading">
          <h2>
            <FlaskConical />
            精选实验
          </h2>
          <div className="hm-tabs">
            {['基础原理', '前沿研究'].map((name, i) => (
              <button
                key={i}
                className={tab === i ? 'sel' : ''}
                onClick={() => {
                  choose(i)
                  scroll(0)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="hm-pager">
            <button title="上一组实验" onClick={() => scroll((offset + 3) % 6)}>
              <ChevronLeft size={18} />
            </button>
            <button title="下一组实验" onClick={() => scroll((offset + 3) % 6)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="hm-highlights" key={tab + '-' + offset}>
          {collection.slice(offset, offset + 3).map((id) => {
            const lab = pick(id)
            if (!lab) return null
            return (
              <button key={id} onClick={() => go(id)}>
                <Thumb id={id} />
                <div className="hm-card-info">
                  <h3>
                    {lab.title}
                    <ArrowUpRight size={17} />
                  </h3>
                  <p>{blurbs[id]}</p>
                </div>
              </button>
            )
          })}
        </div>
      </section>
      <div className="hm-lower">
        <section>
          <div className="hm-heading">
            <h2>
              <Compass />
              学习路径
            </h2>
            <button onClick={() => go('map')}>
              完整地图 <ArrowRight size={15} />
            </button>
          </div>
          <div className="hm-route panel">
            {groups.map(({ id, Icon, name, list }) => (
              <button key={id} onClick={() => go((list.find((l) => !done.includes(l.id)) || list[0]).id)}>
                <small className="mono">{String(id).padStart(2, '0')}</small>
                <Icon size={17} />
                <b>{name}</b>
                <span>
                  {list.filter((l) => done.includes(l.id)).length} / {list.length}
                </span>
                {list.every((l) => done.includes(l.id)) ? <Check size={16} /> : <ChevronRight size={16} />}
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="hm-heading">
            <h2>
              <LibraryBig />
              论文图解
            </h2>
            <button onClick={() => go('papers')}>
              全部图解 <ArrowRight size={15} />
            </button>
          </div>
          <div className="hm-reading panel">
            {papers.slice(0, 4).map((p) => (
              <button key={p.key} onClick={() => openPaper(p)}>
                <img src={p.src} alt="" />
                <div>
                  <b>{p.caption}</b>
                  <p>
                    {p.author} · {p.year}
                  </p>
                </div>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </section>
      </div>
      <footer className="hm-footer">
        <span>LLM Playground · 中文大语言模型交互实验室</span>
        <div className="hm-footer-links">
          <a href="https://github.com/zyt0002/llm-playground" target="_blank" rel="noreferrer">
            GitHub 仓库
            <ArrowUpRight size={14} />
          </a>
          <a href="https://github.com/zyt0002" target="_blank" rel="noreferrer">
            维护者主页 @zyt0002
            <ArrowUpRight size={14} />
          </a>
          <a href="./THIRD-PARTY.txt" target="_blank" rel="noreferrer">
            第三方许可
          </a>
        </div>
      </footer>
    </div>
  )
}
