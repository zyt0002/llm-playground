import React, { useState } from 'react'
import { ArrowUpRight, LibraryBig, ZoomIn, ZoomOut, ArrowRight, BookOpen } from 'lucide-react'
import './papers.css'
const library = {
  book: ['2501.09223v4', 'Tong Xiao & Jingbo Zhu', 2026, 'Foundations of Large Language Models'],
  eng: [
    '2601.07372v2',
    'Cheng et al.',
    2026,
    'Conditional Memory via Scalable Lookup: A New Axis of Sparsity for Large Language Models',
  ],
  group: [
    '2305.13245v3',
    'Ainslie et al.',
    2023,
    'GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints',
  ],
  dpo: [
    '2305.18290v3',
    'Rafailov et al.',
    2023,
    'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
  ],
  bias: ['2503.20783v2', 'Liu et al.', 2025, 'Understanding R1-Zero-Like Training: A Critical Perspective'],
  paged: [
    '2309.06180v1',
    'Kwon et al.',
    2023,
    'Efficient Memory Management for Large Language Model Serving with PagedAttention',
  ],
}
export const papers = [
  [
    'decoder',
    'book',
    '2.1',
    49,
    'Transformer 解码器的两条残差路径',
    '模型架构',
    ['transformer', 'qkv', 'rope', 'moe'],
    '顺着右侧自下而上的箭头，先找自注意力，再找前馈网络。两条旁路分别绕过一个子层。原图并列标注了归一化放在子层之前和之后的两种选择。',
    '在解码器实验中关闭残差连接，比较第二次归一化前的矩阵。实验采用前置归一化。',
  ],
  [
    'engram',
    'eng',
    '1',
    3,
    'Engram 如何让记忆和计算分工',
    '模型架构',
    ['engram'],
    '从右下角的二元组和三元组开始，沿着查表、拼接、投影、门控一路向上。静态的短语向量先与当前隐状态匹配，再决定有多少信息传回主干。',
    '选择局部词组相同的两段语境，分别核对表项和门控值。实验聚焦查表与门控，原图还包含卷积。',
  ],
  [
    'gqa',
    'group',
    '2',
    2,
    '多头、分组查询与多查询的区别',
    '模型架构',
    ['gqa', 'mla'],
    '从下向上数连线。三组都有相同数量的查询头，中间一组中多个查询头共享一对键值头，右侧所有查询头共享一对。',
    '保持查询头数不变，切换分组数，比较每个词元的缓存量。图中的共享键值和 MLA 的低秩压缩是两种不同机制。',
  ],
  [
    'dpo',
    'dpo',
    '1',
    2,
    'DPO 省去了哪一个训练环节',
    '训练与对齐',
    ['dpo', 'rlhf'],
    '左半边先拟合奖励模型，再用强化学习更新语言模型。右半边直接在偏好对上更新语言模型。两条路线都需要偏好样本。',
    '把当前策略与参考策略设为相同。观察隐式偏好概率，再提高被采纳回答的概率。',
  ],
  [
    'mask',
    'book',
    '1.3',
    21,
    '三种预训练目标能看到哪些词元',
    '训练与对齐',
    ['attention', 'cross-entropy', 'sft'],
    '每一行表示一个查询位置，蓝色是能够读取的键。上图的下三角对应因果预测，中间和下图展示遮盖与排列预测的可见范围。',
    '在自注意力实验打开因果掩码，核对第一行。再到监督微调实验，辨别可见的输入和真正计入损失的位置。',
  ],
  [
    'grpo',
    'bias',
    '4',
    6,
    '组内标准化的长度和难度偏差',
    '训练与对齐',
    ['rlvr', 'grpo'],
    '观察左右两组中红色和灰色序列的长度及比例。按每条回答的长度取平均会改变每个词元的权重，除以组内标准差又会改变不同题目间的相对权重。',
    '分别只改回答长度和组内通过率，分开检查这两种影响，避免把梯度系数误当作最终准确率。',
  ],
  [
    'cache',
    'book',
    '5.2',
    217,
    '解码时，哪些键和值可以复用',
    '推理系统',
    ['kv-cache'],
    '上下两图相差一个解码步。新查询会读取历史键值，当前词元产生的新键值再写回缓存。历史位置不能看见未来，因而不必重新计算。',
    '切换有无缓存，两种方式的最后一行输出应一致。比较的是投影数量，注意力读取成本仍随前缀增长。',
  ],
  [
    'speculative',
    'book',
    '5.7',
    229,
    '从草稿提议到一次并行验证',
    '推理系统',
    ['speculative'],
    '从上往下看草稿模型提出的词元和目标模型对同一前缀的验证。第一个被拒绝的位置改变后续条件，所以本轮余下草稿要丢弃。',
    '调整验收用的均匀数，观察首次拒绝后如何从修正分布采样。',
  ],
  [
    'paged',
    'paged',
    '5',
    5,
    '分页注意力如何读取不连续的块',
    '推理系统',
    ['kv-cache', 'memory'],
    '右侧几个物理块的编号并不连续。逻辑上的句子顺序由块表保存，因此查询可以按逻辑顺序访问不同物理页。',
    '缓存实验展示的是逻辑上的词元顺序。对照图中每个块的空白槽位，思考块变大时，尾块浪费会怎样改变。',
  ],
  [
    'batch',
    'book',
    '5.8',
    233,
    '预填充和逐词解码如何排队',
    '推理系统',
    ['batching'],
    '红色表示预填充，蓝色表示解码。先看单个请求，再比较同时装入多个请求后的空白格，最后观察把两个阶段交给不同引擎的做法。',
    '调节请求长度，对比静态批和连续批的空槽。实验只模拟解码，图中还列出预填充分离方案。',
  ],
  [
    'vllm',
    'paged',
    '4',
    5,
    'vLLM 调度器与缓存管理器',
    '推理系统',
    ['batching', 'parallel'],
    '沿着调度器分出的两条路径看，左侧负责缓存块的映射和分配，右侧的执行单元持有模型分片与缓存。调度请求与执行矩阵计算发生在不同层面。',
    '对照推理调度与分布式训练两个实验。前者改变批次组成，后者改变计算如何跨设备切分。',
  ],
].map(([key, ref, num, page, caption, category, ids, read, tryIt]) => {
  const [arxiv, author, year, title] = library[ref],
    file = key + '.png'
  return {
    key,
    ref,
    num,
    page,
    caption,
    category,
    ids,
    read,
    tryIt,
    arxiv,
    author,
    year,
    title,
    src: globalThis.inlineFigures?.[file] || './figures/' + file,
  }
})
const refs = {
  bpe: [['1508.07909', 'Sennrich 等 · 子词单元与 BPE，§3.2']],
  packing: [['2107.02027', 'Krell 等 · 序列打包与样本隔离']],
  transformer: [
    ['1706.03762', 'Vaswani 等 · Transformer 原始架构，图 1'],
    ['1910.07467', 'Zhang 与 Sennrich · 均方根归一化'],
  ],
  rope: [['2104.09864', 'Su 等 · RoFormer 旋转位置编码，§3']],
  moe: [
    ['2401.04088', 'Jiang 等 · Mixtral 的稀疏专家路由'],
    ['2401.06066', 'Dai 等 · DeepSeekMoE 细粒度专家与共享专家'],
  ],
  mla: [['2405.04434', 'DeepSeek-V2 · 潜在注意力，图 3 与式 9–19']],
  qkv: [['1706.03762', 'Vaswani 等 · 线性投影与注意力，§3.2']],
  attention: [['1706.03762', 'Vaswani 等 · 缩放点积注意力，图 2 与式 1']],
  flash: [
    ['2205.14135', 'Dao 等 · FlashAttention，图 1 与算法 1'],
    ['2307.08691', 'Dao · FlashAttention-2，§3.1.1'],
  ],
  softmax: [['1909.03469', 'Blanchard 等 · 对数求和指数与 Softmax 的稳定计算']],
  'cross-entropy': [['2501.09223', 'Xiao 与 Zhu · 语言模型预训练，第 2 章']],
  backprop: [['1502.05767', 'Baydin 等 · 自动微分与反向模式']],
  adamw: [['1711.05101', 'Loshchilov 与 Hutter · 解耦权重衰减']],
  scaling: [
    ['2203.15556', 'Hoffmann 等 · 计算最优训练，§3.3 图 4'],
    ['2404.10102', 'Besiroglu 等 · Chinchilla 拟合复核，表 1'],
  ],
  sft: [['2203.02155', 'Ouyang 等 · 监督微调与人类反馈，图 2']],
  lora: [
    ['2106.09685', 'Hu 等 · LoRA 低秩适配，图 1'],
    ['2305.14314', 'Dettmers 等 · QLoRA 与 NF4'],
  ],
  rlhf: [
    ['2203.02155', 'Ouyang 等 · InstructGPT，图 2'],
    ['1707.06347', 'Schulman 等 · PPO 裁剪目标，式 7'],
  ],
  grpo: [['2402.03300', 'Shao 等 · DeepSeekMath 中的 GRPO，§4']],
  rlvr: [['2503.14476', 'Yu 等 · DAPO 词元级损失，§3.3']],
  sampling: [['1904.09751', 'Holtzman 等 · 核采样与生成退化']],
  speculative: [['2211.17192', 'Leviathan 等 · 推测解码，算法 1']],
  reasoning: [['2502.06703', '推理时计算扩展 · 搜索与验证策略，§4.1 和图 4']],
  quantization: [['2106.08295', 'Nagel 等 · 神经网络量化白皮书']],
  distill: [['1503.02531', 'Hinton 等 · 温度与知识蒸馏']],
  memory: [['1710.03740', 'Micikevicius 等 · 混合精度训练']],
  parallel: [
    ['1811.06965', 'Huang 等 · GPipe 流水线并行'],
    ['1909.08053', 'Shoeybi 等 · Megatron-LM 张量并行'],
  ],
  rag: [['2005.11401', 'Lewis 等 · 检索增强生成，图 1']],
  agent: [['2210.03629', 'Yao 等 · ReAct 交互轨迹']],
  evaluation: [
    ['2107.03374', 'Chen 等 · HumanEval 与 Pass@k'],
    ['2306.05685', 'Zheng 等 · 大模型裁判的偏差'],
  ],
}
export function Sources({ lab, openPaper }) {
  const links = refs[lab.id] || []
  const related = papers.filter((p) => p.ids.includes(lab.id))
  return (
    <section className="pp-sources">
      <h4 className="row">
        <BookOpen size={17} />
        论文与延伸阅读
      </h4>
      {related.map((p) => (
        <button key={p.key} onClick={() => openPaper(p)}>
          <img loading="lazy" src={p.src} alt="" />
          <span>
            {p.caption}
            <small>
              {p.author} · 图 {p.num}
            </small>
          </span>
          <ZoomIn size={16} />
        </button>
      ))}
      {links.map(([id, label]) => (
        <a key={id} href={'https://arxiv.org/abs/' + id} target="_blank" rel="noreferrer">
          {label}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </section>
  )
}
export function Gallery({ openPaper }) {
  const [filter, set] = useState('全部')
  return (
    <div className="pp-list">
      <h1>论文图解</h1>
      <p className="muted">从论文和专著的原图出发，对照实验理解模型设计。选择图片可放大阅读。</p>
      <div className="row">
        {['全部', '模型架构', '训练与对齐', '推理系统'].map((x) => (
          <button key={x} className={'btn ' + (filter === x ? 'active' : '')} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="pp-grid">
        {papers
          .filter((p) => filter === '全部' || p.category === filter)
          .map((p) => (
            <button key={p.key} className="panel" onClick={() => openPaper(p)}>
              <img loading="lazy" alt={p.caption} src={p.src} />
              <h3>{p.caption}</h3>
              <p className="muted">
                {p.author} · {p.year} · 图 {p.num}
              </p>
            </button>
          ))}
      </div>
    </div>
  )
}
export function Figure({ paper: p, labs, go }) {
  const [big, zoom] = useState(false)
  return (
    <div className="pp-detail">
      <div className="row between">
        <h3>{p.caption}</h3>
        <button className="btn" onClick={() => zoom(!big)}>
          {big ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          {big ? '适应窗口' : '放大原图'}
        </button>
      </div>
      <div className="pp-figure">
        <img src={p.src} className={big ? 'zoom' : ''} alt={p.caption} />
      </div>
      <div className="pp-cite">
        <a target="_blank" rel="noreferrer" href={'https://arxiv.org/pdf/' + p.arxiv + '#page=' + p.page}>
          {p.title} <ArrowUpRight size={13} />
        </a>
        <p>
          {p.author} · {p.year} · 图 {p.num} · PDF 第 {p.page} 页 ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>{' '}
          · 从原页裁出，图内未改绘
        </p>
      </div>
      <h4>读图提示</h4>
      <p>{p.read}</p>
      <h4>对照实验</h4>
      <p>{p.tryIt}</p>
      <div className="row">
        {p.ids.map((id) => (
          <button key={id} className="btn active" onClick={() => go(id)}>
            {labs.find((l) => l.id === id)?.title}
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}
