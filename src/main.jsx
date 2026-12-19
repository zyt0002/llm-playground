import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  LibraryBig,
  ZoomIn,
  FlaskConical,
  Map,
  Search,
  Moon,
  Sun,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronRight,
  Database,
  Boxes,
  Workflow,
  ChartNoAxesCombined,
  SlidersHorizontal,
  Scale,
  Sparkles,
  Cpu,
  Bot,
  BookOpen,
  CodeXml,
  X,
  ArrowRight,
  Check,
  ArrowLeft,
  Menu,
  GraduationCap,
  RotateCcw,
  Play,
  Pause,
  StepForward,
  StepBack,
  Lightbulb,
  Compass,
  Copy,
  BookMarked,
  CheckCircle2,
} from 'lucide-react'
import './theme.css'
import './shell.css'
import Home from './Home.jsx'
import { Tex } from './Tex.jsx'
import { papers, Gallery, Figure, Sources } from './Papers.jsx'
const modules = import.meta.glob('./labs/*.jsx', { eager: true })
const order = [
  'bpe',
  'packing',
  'transformer',
  'rope',
  'moe',
  'mla',
  'engram',
  'qkv',
  'attention',
  'gqa',
  'flash',
  'softmax',
  'cross-entropy',
  'backprop',
  'adamw',
  'scaling',
  'sft',
  'lora',
  'rlhf',
  'dpo',
  'grpo',
  'rlvr',
  'sampling',
  'kv-cache',
  'speculative',
  'batching',
  'reasoning',
  'quantization',
  'distill',
  'memory',
  'parallel',
  'rag',
  'agent',
  'evaluation',
]
const labs = Object.values(modules)
  .flatMap((m) => m.default)
  .sort((a, b) => a.group - b.group || order.indexOf(a.id) - order.indexOf(b.id))
const groups = [
  '数据与分词',
  '模型架构',
  '前向传播',
  '基础训练',
  '监督微调',
  '偏好对齐与强化学习',
  '推理与生成',
  '模型压缩与训练系统',
  '智能体与评测',
].map((name, index) => ({
  name,
  id: index + 1,
  Icon: [Database, Boxes, Workflow, ChartNoAxesCombined, SlidersHorizontal, Scale, Sparkles, Cpu, Bot][index],
  list: labs.filter((l) => l.group === index + 1),
}))
const read = (key, otherwise) => {
  try {
    return JSON.parse(localStorage.getItem('llm-' + key)) ?? otherwise
  } catch {
    return otherwise
  }
}
const save = (key, v) => {
  try {
    localStorage.setItem('llm-' + key, JSON.stringify(v))
  } catch {}
}
const href = () => location.hash.slice(1) || 'home'
function Modal({ title, children, close }) {
  const ref = useRef()
  useEffect(() => {
    let d = ref.current
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      d.close()
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className="modal"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      onCancel={close}
    >
      <div>
        <header className="row between">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="关闭" onClick={close}>
            <X size={21} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
function SearchLabs({ go }) {
  const [q, query] = useState(''),
    [sel, select] = useState(0)
  const results = labs.filter((l) =>
    [l.title, l.en, l.id, l.desc, l.tags, groups[l.group - 1].name, l.group === 4 ? '预训练 pretraining' : '']
      .flat()
      .join(' ')
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  )
  return (
    <div className="search-labs">
      <label className="row">
        <Search size={18} />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            query(e.target.value)
            select(0)
          }}
          onKeyDown={(e) => {
            if (!e.nativeEvent.isComposing && e.key === 'Enter' && results[sel]) go(results[sel].id)
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault()
              let i = Math.max(0, Math.min(results.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)))
              select(i)
              document.getElementById('match-' + i)?.scrollIntoView({ block: 'nearest' })
            }
          }}
          placeholder="搜索实验、术语或模块…"
        />
      </label>
      <div>
        {results.map((l, i) => (
          <button
            id={'match-' + i}
            key={l.id}
            className={i === sel ? 'sel' : ''}
            onMouseMove={() => select(i)}
            onClick={() => go(l.id)}
          >
            <span>
              {l.title} <small className="muted">{l.en}</small>
            </span>
            <small className="muted">{groups[l.group - 1].name}</small>
          </button>
        ))}
        {!results.length && <p className="muted">没有匹配的实验，试试「注意力」或「BPE」。</p>}
      </div>
    </div>
  )
}
function Detail({ lab: l, mode, openPaper }) {
  const [copied, setCopied] = useState(false)
  return mode === 'code' ? (
    <div className="reading">
      <div className="row between">
        <b>{l.title} · Python 伪代码</b>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(l.code)
              setCopied('已复制')
            } catch {
              setCopied('请选中代码手动复制')
            }
          }}
        >
          <Copy size={15} />
          {copied || '复制'}
        </button>
      </div>
      <pre>{l.code}</pre>
      <p className="small muted">
        代码用于对照核心计算，省略了环境与部分变量定义。网页中的实验由浏览器本地运行。
      </p>
    </div>
  ) : (
    <div className="reading">
      <h3>
        {l.title} <span className="muted">{l.en}</span>
      </h3>
      <p>{l.theory}</p>
      <div className="math-panel">
        <div className="math-label">
          核心公式
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(l.formula)
                setCopied('已复制')
              } catch {
                setCopied('请选取下方 LaTeX')
              }
            }}
          >
            {copied || '复制 LaTeX'}
          </button>
        </div>
        <Tex block>{l.formula}</Tex>
        {copied === '请选取下方 LaTeX' && <pre>{l.formula}</pre>}
      </div>
      <h4 className="row">
        <Lightbulb className="accent" size={18} />
        常见误区
      </h4>
      <p>{l.pitfall}</p>
      <Sources lab={l} openPaper={openPaper} />
    </div>
  )
}
const questions = [
  '相同的文本，如何用更少的词元和填充位表示？',
  '词元编号经过哪些变换，才带上位置与上下文信息？',
  '从查询、键和值出发，怎样得到下一词元的概率分布？',
  '预训练时，预测误差怎样沿计算图传回模型参数？',
  '如何只学习回答部分，并缩小需要更新的参数集合？',
  '当人类只给出偏好或打分，模型如何得到训练信号？',
  '如何改变生成的多样性，并减少解码时的重复计算？',
  '如何让模型在有限显存下运行，在多张卡间分配计算？',
  '如何让模型借助工具完成任务，又如何判断它真的成功？',
]
function StudyMap({ go, done }) {
  return (
    <div className="map-page">
      <h1>学习地图</h1>
      <p className="muted">从词元到智能体，沿推荐路线逐步探索。每个实验都可以单独开始。</p>
      <section className="panel">
        <div className="row between">
          <h3 className="row">
            <Compass className="accent" size={20} />
            推荐路线
          </h3>
          <button
            className="btn primary"
            onClick={() => go((labs.find((l) => !done.includes(l.id)) || labs[0]).id)}
          >
            {done.length && done.length < labs.length ? '继续学习' : '从头开始'}
            <ArrowRight size={16} />
          </button>
        </div>
        {groups.map(({ name, id, list, Icon }) => (
          <div className="map-row" key={id}>
            <div className="row">
              <span className="map-icon">
                <Icon size={19} />
              </span>
              <b>
                <small className="muted mono">0{id}</small>　{name}
              </b>
            </div>
            <div>
              <p className="muted" style={{ marginBottom: 10, fontSize: 13 }}>
                {questions[id - 1]}
              </p>
              <div className="row">
                {list.map((l) => (
                  <button
                    className={'btn ' + (done.includes(l.id) ? 'active' : '')}
                    key={l.id}
                    onClick={() => go(l.id)}
                  >
                    {l.title}
                    {done.includes(l.id) ? <Check size={14} /> : <ChevronRight size={14} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
function Player({ steps, step, setStep, speed, setSpeed, playing, setPlaying, reset, compact }) {
  const n = steps.length - 1
  function seek(i) {
    setPlaying(false)
    setStep(Math.min(n, Math.max(0, i)))
  }
  return (
    <div className={'player ' + (compact ? 'compact' : '')}>
      <div className="row transport">
        <button className="icon-btn" title="上一步" disabled={!step} onClick={() => seek(step - 1)}>
          <StepBack size={18} fill="currentColor" />
        </button>
        <button
          className="playbtn"
          title={playing ? '暂停' : '播放'}
          disabled={!n}
          onClick={() => {
            if (step === n) setStep(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>
        <button className="icon-btn" title="下一步" disabled={step >= n} onClick={() => seek(step + 1)}>
          <StepForward size={18} fill="currentColor" />
        </button>
      </div>
      <div className="seek">
        <input
          type="range"
          aria-label="调整步骤"
          value={step}
          min={0}
          max={n}
          disabled={!n}
          style={{ '--progress': (n ? (100 * step) / n : 0) + '%' }}
          onChange={(e) => seek(+e.target.value)}
        />
      </div>
      <span className="step-read">
        <span>{compact ? step : step + 1}</span> / {compact ? n : n + 1}
      </span>
      {!compact && <b className="stage-name">{steps[step]}</b>}
      <label className="speed">
        <select value={speed} aria-label="播放速度" onChange={(e) => setSpeed(+e.target.value)}>
          {[0.5, 1, 1.5, 2, 3].map((s) => (
            <option value={s} key={s}>
              {s}×
            </option>
          ))}
        </select>
        <ChevronDown size={14} />
      </label>
      <i className="sep" />
      <button className="icon-btn" title="重置参数" onClick={reset}>
        <RotateCcw size={17} />
      </button>
    </div>
  )
}
function Lesson({ lab, go, open, reset, speed, setSpeed, done, mark, paused, openPaper }) {
  const { steps: original = [], Component, id, title, en, desc } = lab
  const [steps, setSteps] = useState(original),
    [step, setStep] = useState(lab.initial || 0),
    [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (paused) setPlaying(false)
  }, [paused])
  useEffect(() => {
    if (!playing) return
    if (step >= steps.length - 1) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 1650 / speed)
    return () => clearTimeout(timer)
  }, [step, steps, playing, speed])
  const i = labs.indexOf(lab),
    prev = labs[i - 1],
    next = labs[i + 1]
  const props = { step, setStep, setSteps, playing, setPlaying, speed, go }
  const player =
    steps.length > 0 ? (
      <Player {...props} compact={id === 'attention'} {...{ steps, setSpeed, reset }} />
    ) : null
  return (
    <>
      <div className="lesson-head">
        <div>
          <div className="row titleline">
            <h1>{title}</h1>
            <span>{en}</span>
          </div>
          <p>{desc}</p>
        </div>
        <div className="row actions">
          <button className="btn" onClick={() => open('theory')}>
            <BookOpen size={16} />
            原理讲解
          </button>
          <button className="btn" onClick={() => open('code')}>
            <CodeXml size={17} />
            查看代码
          </button>
          {!player && (
            <button className="btn" title="重置参数" onClick={reset}>
              <RotateCcw size={15} />
            </button>
          )}
        </div>
      </div>
      {id !== 'attention' && player}
      <Component {...props} player={player} />
      <div className="review-point">
        <Lightbulb size={17} />
        <div>
          <b>常见误区</b>
          <p>{lab.pitfall}</p>
        </div>
      </div>
      {papers.some((p) => p.ids.includes(id)) && (
        <div className="pp-links">
          <span>
            <LibraryBig size={16} />
            对照原图
          </span>
          {papers
            .filter((p) => p.ids.includes(id))
            .map((p) => (
              <button key={p.key} onClick={() => openPaper(p)}>
                {p.caption}
                <ZoomIn size={15} />
              </button>
            ))}
        </div>
      )}
      <footer className="row between">
        <button className="lesson-link" disabled={!prev} onClick={() => go(prev.id)}>
          <ArrowLeft size={16} />
          {prev?.title || '已是第一节'}
        </button>
        <button className={'btn ' + (done ? 'active' : '')} onClick={mark}>
          <CheckCircle2 size={17} />
          {done ? '已学完' : '标记为已学'}
        </button>
        <button className="lesson-link" onClick={() => go(next?.id || 'map')}>
          {next?.title || '学习地图'}
          <ArrowRight size={16} />
        </button>
      </footer>
    </>
  )
}
function App() {
  const [route, setRoute] = useState(href),
    [modal, open] = useState(''),
    [theme, change] = useState(() => read('theme', 'light')),
    [speed, setSpeed] = useState(1),
    [rev, refresh] = useState(0)
  const [done, record] = useState(() => read('done', []).filter((id) => labs.some((l) => l.id === id)))
  const lab = labs.find((l) => l.id === route) || labs.find((l) => l.id === 'attention') || labs[0],
    map = route === 'map',
    gallery = route === 'papers',
    home = route === 'home',
    landing = home || gallery
  const [expanded, expand] = useState([lab.group]),
    [collapsed, collapse] = useState(false),
    [mobile, show] = useState(false)
  const last = useRef(read('recent', ''))
  const [paper, setPaper] = useState(null)
  function openPaper(p) {
    setPaper(p)
    open('figure')
  }
  useEffect(() => {
    document.querySelector('.children .here')?.scrollIntoView({ block: 'nearest' })
  }, [lab.id, mobile, collapsed])
  function go(id) {
    location.hash = id
    open('')
    show(false)
    if (id === route) window.scrollTo(0, 0)
  }
  useEffect(() => {
    const hash = () => {
      setRoute(href())
      open('')
      show(false)
    }
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
        show(false)
      }
      if (e.key === 'Escape') show(false)
    }
    window.addEventListener('hashchange', hash)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    if (!map && !landing) {
      last.current = lab.id
      save('recent', lab.id)
      expand([lab.group])
    }
    document.title =
      (home ? '首页' : gallery ? '论文图解' : map ? '学习地图' : lab.title) + ' · LLM Playground'
    window.scrollTo(0, 0)
  }, [route])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    save('theme', theme)
  }, [theme])
  const mark = () => {
    let d = done.includes(lab.id) ? done.filter((id) => id !== lab.id) : [...done, lab.id]
    record(d)
    save('done', d)
  }
  return (
    <div
      className={
        (landing ? 'landing ' : '') + (collapsed && !landing ? 'fold ' : '') + (mobile ? 'show-menu' : '')
      }
    >
      <header className="topbar">
        <button className="icon-btn mobilemenu" aria-label="课程导航" onClick={() => show(!mobile)}>
          <Menu size={22} />
        </button>
        <button className="brand" onClick={() => go('home')}>
          <img src="./mark.svg" alt="" />
          LLM Playground
        </button>
        <nav>
          <button className={home ? 'on' : ''} onClick={() => go('home')}>
            <House size={17} />
            首页
          </button>
          <button className={!map && !landing ? 'on' : ''} onClick={() => go(last.current || 'attention')}>
            <FlaskConical size={17} />
            交互实验
          </button>
          <button className={map ? 'on' : ''} onClick={() => go('map')}>
            <Map size={18} />
            学习地图
          </button>
          <button className={gallery ? 'on' : ''} onClick={() => go('papers')}>
            <LibraryBig size={17} />
            论文图解
          </button>
        </nav>
        <div className="top-actions">
          <button className="find" aria-label="搜索知识点" onClick={() => open('search')}>
            <Search size={17} />
            <span>搜索知识点...</span>
            <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <i className="sep" />
          <button
            className="icon-btn"
            title={theme === 'light' ? '切换深色模式' : '切换浅色模式'}
            onClick={() => change(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <button className="icon-btn" title="使用指南" onClick={() => open('help')}>
            <CircleHelp size={20} />
          </button>
        </div>
      </header>
      {mobile && <button className="backdrop" aria-label="关闭导航" onClick={() => show(false)} />}
      <aside>
        <div className="sidebar-top">
          <span>学习模块</span>
          <button
            className="icon-btn"
            title="收起导航"
            onClick={() => (mobile ? show(false) : collapse(true))}
          >
            <PanelLeftClose size={17} />
          </button>
        </div>
        <div className="catalog">
          <button className="group mobile-map" onClick={() => go('home')}>
            <House size={18} />
            首页
          </button>
          <button className="group mobile-map" onClick={() => go('papers')}>
            <LibraryBig size={18} />
            论文图解
          </button>
          <button className="group mobile-map" onClick={() => go('map')}>
            <Map size={18} />
            学习地图
          </button>
          {groups.map(({ Icon, id, name, list }) => (
            <div className="chapter" key={id}>
              <button
                aria-expanded={expanded.includes(id)}
                className={'group ' + (lab.group === id && !map && !landing ? 'active' : '')}
                onClick={() =>
                  expand((old) => (old.includes(id) ? old.filter((t) => t !== id) : [...old, id]))
                }
              >
                <Icon size={18} />
                {name}
                <ChevronRight size={15} />
              </button>
              {expanded.includes(id) && (
                <div className="children">
                  {list.map((l) => (
                    <button
                      key={l.id}
                      className={lab.id === l.id && !map && !landing ? 'here' : ''}
                      onClick={() => go(l.id)}
                    >
                      {l.title}
                      {done.includes(l.id) && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <button className="progress" onClick={() => go('map')}>
          <span className="row between">
            <span className="row">
              <GraduationCap size={18} />
              学习进度
            </span>
            <small>
              {done.length} / {labs.length}
            </small>
          </span>
          <div>
            <div style={{ width: (done.length * 100) / labs.length + '%' }} />
          </div>
        </button>
      </aside>
      <main>
        {collapsed && (
          <button className="icon-btn reopen" title="展开导航" onClick={() => collapse(false)}>
            <PanelLeftOpen size={19} />
          </button>
        )}
        <div className="content">
          {home ? (
            <Home {...{ labs, groups, done, go, papers, openPaper }} recent={last.current} />
          ) : gallery ? (
            <Gallery openPaper={openPaper} />
          ) : map ? (
            <StudyMap {...{ go, done }} />
          ) : (
            <Lesson
              key={lab.id + rev}
              {...{ lab, go, open, mark, speed, setSpeed, openPaper }}
              done={done.includes(lab.id)}
              reset={() => refresh((r) => r + 1)}
              paused={!!modal || mobile}
            />
          )}
        </div>
      </main>
      {modal && (
        <Modal
          key={modal}
          title={
            {
              figure: '论文图解',
              search: '搜索知识点',
              help: '使用指南',
              theory: '原理讲解',
              code: '查看代码',
            }[modal]
          }
          close={() => open('')}
        >
          {modal === 'figure' ? (
            <Figure paper={paper} labs={labs} go={go} />
          ) : modal === 'search' ? (
            <SearchLabs go={go} />
          ) : modal === 'help' ? (
            <div className="reading">
              <h3>如何探索大语言模型（LLM）</h3>
              <p>从学习地图选择实验，或用 Ctrl / ⌘ + K 搜索术语。每节都配有小型示例，可独立操作。</p>
              <h4 className="row">
                <Play size={16} />
                单步追踪
              </h4>
              <p>
                对有多个步骤的实验，点击播放或拖动进度条，调节倍速。圆形箭头会恢复当前实验的初始参数。切换实验后，参数也会重置。
              </p>
              <h4 className="row">
                <BookMarked size={16} />
                核对计算
              </h4>
              <p>
                用「原理讲解」核对公式、辨析误区，再打开「查看代码」对照伪代码。数值通常只在显示时取近似值，模型、工具与系统行为均为教学示例。
              </p>
              <p>在页尾标记已学，进度和主题保存在此浏览器。</p>
              <button className="btn primary" onClick={() => go('map')}>
                打开学习地图
                <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <Detail lab={lab} mode={modal} openPaper={openPaper} />
          )}
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
