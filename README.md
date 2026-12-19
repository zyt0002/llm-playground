<div align="center">

# LLM Playground

**中文大语言模型交互实验室**  
从词元到智能体，在浏览器里亲手调参数，看懂大模型的每一步计算。

[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://zyt0002.github.io/llm-playground/)
[![交互实验](https://img.shields.io/badge/交互实验-9%20大模块%20·%2034%20个实验-1f6feb?style=for-the-badge)](#完整实验地图)
[![纯前端运行](https://img.shields.io/badge/纯前端-免显卡%20·%20免%20API-8957e5?style=for-the-badge)](#项目特点)
[![离线支持](https://img.shields.io/badge/离线版-单文件%20HTML%20可运行-f59e0b?style=for-the-badge)](#本地运行与构建)

</div>

---

## 在线访问

👉 **直接打开浏览器即可免费体验**：**[https://zyt0002.github.io/llm-playground/](https://zyt0002.github.io/llm-playground/)**

无需注册账号、无需 GPU、无需配置 API Key，打开网页就能交互式调试参数、实时查看张量数值与公式变化。

---

## 项目特点

- **9 大模块 · 34 个独立交互实验**：覆盖从分词、Transformer 架构、预训练、微调对齐、推理加速、压缩并行到智能体与评测的完整链路。
- **紧跟前沿技术**：除经典原理外，还内置 **MoE、GQA、MLA、FlashAttention、LoRA/QLoRA、DPO、GRPO、RLVR（DAPO / Dr. GRPO）、推测解码、连续批处理、Engram 条件记忆** 等实验。
- **11 张学术论文原图联动**：支持从「论文图解」直接跳转至对应交互实验，对照论文原图与本地 KaTeX 公式加深理解。
- **真正动手可玩**：支持滑块实时调参、点击计算图节点与张量单元格、步骤播放/前进/后退/倍速控制、学习进度本地记录、深浅色主题切换及 `Ctrl / ⌘ + K` 全局知识点搜索。
- **纯前端零依赖部署**：内置全部字体、公式与静态资源，支持静态站点托管（如 GitHub Pages），也可一键构建为单文件 `LLM-Playground.html` 离线打开。

---

## 推荐先玩这 6 个实验

打开在线站点后，可以直接点击下面任意入口体验：

1. **[首页 3D 概率曲面](https://zyt0002.github.io/llm-playground/#home)**：拖动温度 `T` 滑块，实时观察采样概率分布从尖锐到平坦的立体变化。
2. **[自注意力机制](https://zyt0002.github.io/llm-playground/#attention)**：切换「热力图」并开启因果掩码，观察第一个查询只能看见第一个键（权重 = 1）；修改 `V` 矩阵，对比输出变化与热力图不变的现象。
3. **[Transformer 解码器](https://zyt0002.github.io/llm-playground/#transformer)**：点击计算图中的 20 个核心节点与张量单元格，尝试关闭 **RoPE 旋转位置编码** 或 **残差连接**，实时查看中间数值与最终输出如何变化。
4. **[交叉熵与预测](https://zyt0002.github.io/llm-playground/#cross-entropy)**：将目标概率调至 `0.5`，观察损失约为 `0.693`、目标分数梯度为 `-0.5`，并与 **[反向传播](https://zyt0002.github.io/llm-playground/#backprop)** 中的链式求导相互对照。
5. **[DPO 偏好优化](https://zyt0002.github.io/llm-playground/#dpo) & [GRPO 组内优势](https://zyt0002.github.io/llm-playground/#grpo)**：在 DPO 中点击「与参考策略相同」验证 50% 偏好概率与 `ln 2` 损失；在 GRPO 中将四个奖励调成一致，观察优势归零后留下的惩罚项。
6. **[智能体与工具](https://zyt0002.github.io/llm-playground/#agent)**：对比直接回答、正常工具调用与超时重试，查看每条轨迹的答案、调用次数、回报及一次策略更新。

---

## 完整实验地图

| 模块 | 包含实验（点击直达） | 观察重点 |
| :--- | :--- | :--- |
| **01 数据与分词** | [BPE 分词](https://zyt0002.github.io/llm-playground/#bpe) · [序列打包](https://zyt0002.github.io/llm-playground/#packing) | 相邻对合并、编号、去重、填充与分块掩码 |
| **02 模型架构** | [Transformer 解码器](https://zyt0002.github.io/llm-playground/#transformer) · [RoPE](https://zyt0002.github.io/llm-playground/#rope) · [MoE](https://zyt0002.github.io/llm-playground/#moe) · [MLA](https://zyt0002.github.io/llm-playground/#mla) · [Engram](https://zyt0002.github.io/llm-playground/#engram) | 解码器 20 个节点、位置旋转、专家路由、潜变量注意力与条件记忆 |
| **03 前向传播** | [QKV 投影](https://zyt0002.github.io/llm-playground/#qkv) · [自注意力](https://zyt0002.github.io/llm-playground/#attention) · [GQA](https://zyt0002.github.io/llm-playground/#gqa) · [FlashAttention](https://zyt0002.github.io/llm-playground/#flash) · [Softmax](https://zyt0002.github.io/llm-playground/#softmax) | 投影、加权求和、分组查询、分块在线归一化与数值稳定性 |
| **04 基础训练** | [交叉熵](https://zyt0002.github.io/llm-playground/#cross-entropy) · [反向传播](https://zyt0002.github.io/llm-playground/#backprop) · [AdamW](https://zyt0002.github.io/llm-playground/#adamw) · [缩放律](https://zyt0002.github.io/llm-playground/#scaling) | 下一个词元预测、梯度、优化器、过拟合、算力分配与缩放律 |
| **05 监督微调** | [SFT 标签移位](https://zyt0002.github.io/llm-playground/#sft) · [LoRA / QLoRA](https://zyt0002.github.io/llm-playground/#lora) | 对话模板与标签移位（`-100` 掩码）、低秩增量与 NF4 量化 |
| **06 偏好对齐** | [RLHF / PPO](https://zyt0002.github.io/llm-playground/#rlhf) · [DPO](https://zyt0002.github.io/llm-playground/#dpo) · [GRPO](https://zyt0002.github.io/llm-playground/#grpo) · [RLVR](https://zyt0002.github.io/llm-playground/#rlvr) | 奖励投机、PPO 裁剪、偏好损失、组内优势与可验证奖励 |
| **07 推理与生成** | [自回归采样](https://zyt0002.github.io/llm-playground/#sampling) · [KV Cache](https://zyt0002.github.io/llm-playground/#kv-cache) · [推测解码](https://zyt0002.github.io/llm-playground/#speculative) · [连续批处理](https://zyt0002.github.io/llm-playground/#batching) · [推理时计算](https://zyt0002.github.io/llm-playground/#reasoning) | 温度/核采样、缓存复用、提议块验证、批调度与多路径投票 |
| **08 压缩与系统** | [量化](https://zyt0002.github.io/llm-playground/#quantization) · [知识蒸馏](https://zyt0002.github.io/llm-playground/#distill) · [显存估算](https://zyt0002.github.io/llm-playground/#memory) · [分布式并行](https://zyt0002.github.io/llm-playground/#parallel) | 位宽与误差、蒸馏、权重/激活显存、数据/张量/流水线并行 |
| **09 智能体与评测** | [RAG](https://zyt0002.github.io/llm-playground/#rag) · [智能体与工具](https://zyt0002.github.io/llm-playground/#agent) · [模型评测](https://zyt0002.github.io/llm-playground/#evaluation) | 检索增强、工具调用轨迹、策略更新、Pass@k、数据污染与裁判偏差 |

---

## 本地运行与构建

建议使用 **Node.js 22.12+ 或 24**。

```bash
# 1. 安装依赖
npm ci

# 2. 启动本地开发服务器
npm run dev

# 3. 构建静态部署包（输出至 dist/）
npm run build

# 4. 同时构建静态包与单文件离线版（LLM-Playground.html）
npm run offline
```

运行单元测试与浏览器测试：

```bash
npm test
# 离线与静态页面浏览器回归测试详见 TESTS.md
```

### 部署到 GitHub Pages

本项目已内置 GitHub Actions 自动部署工作流（`.github/workflows/deploy.yml`）：

1. 将代码推送至仓库默认分支（`main`）。
2. 打开仓库的 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。
3. 等待工作流运行完成后，即可通过 `https://<你的用户名>.github.io/<仓库名>/` 访问。

---

## 数学与模拟边界说明

- 本平台为**纯前端教学与数值模拟实验室**，采用自然对数、行向量与内置小型权重/数据集演示核心算法机理，**不运行真实大模型的端到端训练、GPU 内核或外部推理服务**。
- 网页显示按位数取近似值，内部计算保留浮点精度；独立实验之间不共享修改参数，所有进度与主题偏好仅存储在当前浏览器本地（`localStorage`），不收集或外发任何用户输入。
- 实验内的「查看代码」提供用于理解原理的 Python / PyTorch 风格伪代码；页面可运行的前端实现位于 `src/labs/`。
- 前沿实验说明：
  - `#flash` 体现分块在线归一化与稠密计算的算法等价性，未调用真实 GPU 内核。
  - `#mla` 对比低秩权重展开与吸收后的计算结果；`#engram` 参照 Cheng et al. (2026) 论文式 1–4，止于门控演示。
  - `#rlvr` 在算术题场景下固定策略比为 1 并省略 KL 项，用于直观对比 GRPO、DAPO、Dr. GRPO 的梯度归一化权重。

---

## 目录结构

```text
├── .github/workflows/   # GitHub Pages 自动构建与部署配置
├── public/              # 静态资源、论文图解原图 (figures/) 与第三方许可声明
├── scripts/             # 单文件离线版打包脚本 (offline.js)
├── src/
│   ├── labs/            # 34 个独立交互实验的计算逻辑 (.js)、组件 (.jsx) 与样式 (.css)
│   ├── Home.jsx         # 首页与 3D 概率分布曲面交互
│   ├── Papers.jsx       # 11 张学术论文图解页面
│   ├── Tex.jsx          # 本地 KaTeX 公式渲染组件
│   └── main.jsx         # 哈希路由、目录、全局搜索、进度与播放状态管理
└── tests/               # 单元测试与 Playwright 浏览器自动化测试
```

---

## 设计参考与开源许可

- **交互设计参考**：[Transformer Explainer](https://poloclub.github.io/transformer-explainer/) 的逐层追踪、[TensorFlow Playground](https://playground.tensorflow.org/) 的参数对照以及 [3Blue1Brown](https://www.3blue1brown.com/lessons/attention) 的词元关系可视化讲解。
- **核心算法参考**：
  - [BPE 词表学习](https://huggingface.co/learn/llm-course/en/chapter6/5) · [The Annotated Transformer](https://nlp.seas.harvard.edu/annotated-transformer/) · [RoPE](https://arxiv.org/abs/2104.09864) · [GQA](https://arxiv.org/abs/2305.13245) · [AdamW](https://arxiv.org/abs/1711.05101)
  - [SFT Trainer](https://huggingface.co/docs/trl/en/sft_trainer) · [LoRA](https://arxiv.org/abs/2106.09685) · [QLoRA](https://arxiv.org/abs/2305.14314) · [PPO](https://arxiv.org/abs/1707.06347) · [DPO](https://arxiv.org/abs/2305.18290) · [DeepSeekMath / GRPO](https://arxiv.org/abs/2402.03300)
  - [核采样](https://arxiv.org/abs/1904.09751) · [推测解码](https://arxiv.org/abs/2211.17192) · [知识蒸馏](https://arxiv.org/abs/1503.02531) · [GPipe](https://arxiv.org/abs/1811.06965) · [ReAct](https://arxiv.org/abs/2210.03629) · [HumanEval / Pass@k](https://arxiv.org/abs/2107.03374) · [LLM-as-a-Judge](https://arxiv.org/abs/2306.05685)
- **第三方组件与图解许可**：本项目代码采用 **ISC License**。所引用的 11 张学术论文原图均按 **CC BY 4.0** 许可使用，第三方前端组件许可与逐图来源、页码及裁取说明详见 [`public/THIRD-PARTY.txt`](public/THIRD-PARTY.txt)。分发时请保留该文件及界面中的署名与许可链接。
