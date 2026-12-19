# LLM Playground

![LLM Playground · 9 个模块、34 个交互实验、11 张学术原图](docs/images/hero.jpg)

[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://zyt0002.github.io/llm-playground/)
[![交互实验](https://img.shields.io/badge/交互实验-9%20大模块%20·%2034%20个实验-1f6feb?style=for-the-badge)](#实验索引)
[![纯前端运行](https://img.shields.io/badge/纯前端-免显卡%20·%20免%20API-8957e5?style=for-the-badge)](#快速开始)
[![离线支持](https://img.shields.io/badge/离线版-单文件%20HTML%20可运行-f59e0b?style=for-the-badge)](#从源码运行)

**如果只改一个数字，模型会改变对下一个词的预测吗？**

LLM Playground 是一个中文大语言模型交互实验室。你可以改矩阵、拖滑块、暂停计算图，也可以从一张论文原图直接跳进实验。所有计算都在浏览器里完成，示例小到可以用纸笔复核。无需上传数据、下载模型、配置显卡或申请 API 密钥。

👉 **立即在线体验**：**[https://zyt0002.github.io/llm-playground/](https://zyt0002.github.io/llm-playground/)**

[快速开始](#快速开始) · [先做三个实验](#先做三个实验) · [从论文到实验](#从论文到实验) · [换个问题，继续探索](#换个问题继续探索) · [实验索引](#实验索引) · [从源码运行](#从源码运行) · [测试报告](TESTS.md)

## 快速开始

| 使用方式 | 怎么打开 |
| --- | --- |
| **在线访问（推荐）** | 直接打开 [https://zyt0002.github.io/llm-playground/](https://zyt0002.github.io/llm-playground/)，免安装、免显卡、免 API Key。 |
| **单文件离线版** | 运行 `npm run offline` 生成 `LLM-Playground.html`，直接用浏览器打开，断网也可以操作。 |
| **本地源码运行** | 使用 Node.js 22.12+ 或 24，依次运行 `npm ci` 和 `npm run dev`，访问终端显示的地址。 |
| **静态部署包** | 构建后在 `dist/`（含 `index.html`）目录运行 `python3 -m http.server 3000 --bind 127.0.0.1`，打开 <http://127.0.0.1:3000/>。 |

![深色首页，右侧为可调温度的概率曲面，下方是精选实验](docs/images/home.jpg)

**第一步，试试首页曲面图右下方的温度滑块。** 把温度从 1 拉到 2，亮点所在的峰会降低。曲面由 61 条分布叠成，每条都在 181 个位置上做 Softmax（指数归一化）。拖回 0.8，峰会重新变尖。进入「[自回归采样](https://zyt0002.github.io/llm-playground/#sampling)」还能检验 Top-k 和 Top-p 如何改变候选集合。

- **找一个原理**　用 `Ctrl + K` 或 `⌘ + K` 搜索。手机可点放大镜，左上角菜单可展开课程导航。
- **追一个数值**　30 个实验可以单步、播放、变速或拖动进度。点击「原理讲解」核对公式，再打开「查看代码」对照 Python 或 PyTorch 风格伪代码。
- **接着上次学**　在实验末尾标记已学，回到学习地图继续。进度与主题保存在当前浏览器。切换实验会重置参数，方便复现实验初值。

## 先做三个实验

### 01　自注意力，改了 V，为什么热力图没变？

打开「[自注意力机制](https://zyt0002.github.io/llm-playground/#attention)」（或按 `Ctrl + K` 搜索「自注意力」），切到「热力图」。每一行对应一个发起查询的词元，每一列对应它可以读取的位置。现在打开因果掩码，让每个词元只能看见自己和前面的词元。

![关系图切换到热力图，再开启因果掩码，上三角权重变成零](docs/images/attention.gif)

六个位置原本有 36 条连接。加上掩码后只剩 **1 + 2 + 3 + 4 + 5 + 6 = 21** 条。此时第一行的权重是 `[1, 0, 0, 0, 0, 0]`。

把值矩阵 V 左上角的 `0.9` 改成 `1.9`。第一行输出的第一个分量会增加 **1**，权重却一格都没有变。查询矩阵 Q 和键矩阵 K 决定注意力权重，V 提供被加权的内容。重置后改动 Q，再看一次热力图。

想核对计算过程，可以直接读 [`attend` 函数](src/labs/attention.js)。

### 02　解码器，为什么两次都显示 0.39？

打开「[Transformer 解码器](https://zyt0002.github.io/llm-playground/#transformer)」，保留默认输入「我 / 喜欢 / 语言 / 模型」。沿着图点开任意节点，查看右侧张量。选择末端的「预测概率」，再点第 4 行、第 5 列。它给出模型在这个前缀之后再次预测「模型」的概率。

![解码器的 20 个计算节点与选中单元格的 Softmax 展开式](docs/images/decoder.jpg)

关闭 RoPE（旋转位置编码）。矩阵格子只显示两位小数，看上去两次都是 `0.39`。**点开同一个格子，展开式里的数值从 `0.389714` 变成了 `0.388458`。**

![相同输入和权重，RoPE 打开时约为 38.97%，关闭时约为 38.85%](docs/images/comparison.jpg)

这个手设权重的单层模型用来追踪位置如何影响注意力。一次预测的微小差异无法衡量真实大模型关闭 RoPE 后的质量。可以回到「旋转 Q」和「注意力权重」两个节点，找一找差异最早从哪里出现。

### 03　BPE 分词，四对相邻字符能合并几次？

打开「[BPE 词表合并](https://zyt0002.github.io/llm-playground/#bpe)」，使用默认语料 `low lower lowest low`。点三次下一步，观察词表里增加了什么，序列又短了多少。

![BPE 前三次合并，词元数从 17 依次变为 13、9、7](docs/images/bpe.gif)

把语料切到「重叠词对」。`aaaaa` 有四对相邻的 `aa`，但同一个字符不能在一轮中使用两次，因此只能合并两处，得到 `aa | aa | a`。这个例子从字符开始，真实的字节级 BPE 从字节开始。

## 从论文到实验

### MLA 的缓存省在哪里？

打开「[多头潜变量注意力](https://zyt0002.github.io/llm-playground/#mla)」，保留潜变量维度 2 和位置分支。显式展开时每层每词元需要保存 4 个内容键分量、4 个值分量和 2 个位置键分量。压缩后只保存 2 个潜变量分量和 2 个位置键分量。

![MLA 缓存对比，显式展开 10 格，潜变量缓存 4 格](docs/images/mla.jpg)

从 **10 格到 4 格**，这个示例减少了 **60%** 的缓存标量。调高潜变量维度再试一次。最后一步比较两条计算路径的输出，检查同一组低秩权重在改变计算顺序后能否得到一致的结果。

### GRPO 的奖励都相等时，还剩什么？

在「[GRPO 组内优势](https://zyt0002.github.io/llm-playground/#grpo)」里依次选择回答 A、B、C、D，将四个奖励都设为 `2`，其他参数保持默认。此时组内没有高低之分，四个优势都置为 `0`。

![GRPO 四条回答同分，优势归零，平均损失仍有 KL 惩罚项](docs/images/grpo.jpg)

为什么平均损失还在？当前策略依然偏离参考策略。把 KL（相对熵）惩罚系数调到 `0`，检验你的推断。

### Engram 怎么决定要不要用一条记忆？

在「[论文图解](https://zyt0002.github.io/llm-playground/#papers)」打开 Engram 条目。从图中的短语查表开始，沿箭头追到门控，再点下方的「[Engram 条件记忆](https://zyt0002.github.io/llm-playground/#engram)」进入实验。

| 论文中的结构 | 实验里的数值 |
| --- | --- |
| ![Engram 原图及对应实验入口](docs/images/paper.jpg) | ![内置短语的双头查表、语境门控与输出向量](docs/images/engram.jpg) |

保持局部词组相同，切换远端语境。表项可以相同，模型读回的信号强度却能随语境变化。实验复现了小型查表与门控机制，原图中的卷积和系统卸载未实现。

> 图源为 Xin Cheng 等人，[Conditional Memory via Scalable Lookup](https://arxiv.org/abs/2601.07372v2)，2026，图 1。按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 裁取并缩放。全部学术图和第三方组件的授权见 [`THIRD-PARTY.txt`](public/THIRD-PARTY.txt)。

## 换个问题，继续探索

| 想弄清楚的问题 | 推荐实验顺序 | 对照方法 |
| --- | --- | --- |
| 模型怎样学会预测下一个词？ | [交叉熵与预测](https://zyt0002.github.io/llm-playground/#cross-entropy) → [反向传播](https://zyt0002.github.io/llm-playground/#backprop) → [AdamW](https://zyt0002.github.io/llm-playground/#adamw) | 把目标概率设为 `0.5`，检查损失约为 `0.693`，目标分数梯度为 `−0.5`。 |
| 提示词为什么不计入回答损失？ | [SFT 标签移位](https://zyt0002.github.io/llm-playground/#sft) → [LoRA](https://zyt0002.github.io/llm-playground/#lora) → [DPO](https://zyt0002.github.io/llm-playground/#dpo) | 分别查看注意力掩码、原始标签和移位标签，找出负责预测回答首个词元的位置。 |
| 长上下文为什么消耗显存？ | [KV Cache](https://zyt0002.github.io/llm-playground/#kv-cache) → [GQA](https://zyt0002.github.io/llm-playground/#gqa) → [MLA](https://zyt0002.github.io/llm-playground/#mla) → [FlashAttention](https://zyt0002.github.io/llm-playground/#flash) | 先数缓存分量，再改分块长度，区分持久缓存和计算时的临时空间。 |
| 智能体多试一次值得吗？ | [RAG](https://zyt0002.github.io/llm-playground/#rag) → [智能体与工具](https://zyt0002.github.io/llm-playground/#agent) → [评测](https://zyt0002.github.io/llm-playground/#evaluation) | 对照直接回答、正常调用和超时重试的轨迹，比较答案、调用成本与回报。 |

## 实验索引

| 模块 | 在线直达路由 | 观察重点 |
| --- | --- | --- |
| **01 数据与分词** | [#bpe](https://zyt0002.github.io/llm-playground/#bpe) · [#packing](https://zyt0002.github.io/llm-playground/#packing) | 相邻对合并、编号、去重、填充和分块掩码 |
| **02 模型架构** | [#transformer](https://zyt0002.github.io/llm-playground/#transformer) · [#rope](https://zyt0002.github.io/llm-playground/#rope) · [#moe](https://zyt0002.github.io/llm-playground/#moe) · [#mla](https://zyt0002.github.io/llm-playground/#mla) · [#engram](https://zyt0002.github.io/llm-playground/#engram) | 解码器 20 个节点、旋转、专家路由、潜变量注意力和条件记忆 |
| **03 前向传播** | [#qkv](https://zyt0002.github.io/llm-playground/#qkv) · [#attention](https://zyt0002.github.io/llm-playground/#attention) · [#gqa](https://zyt0002.github.io/llm-playground/#gqa) · [#flash](https://zyt0002.github.io/llm-playground/#flash) · [#softmax](https://zyt0002.github.io/llm-playground/#softmax) | 投影、加权求和、分组查询、分块在线归一化、数值稳定性 |
| **04 基础训练** | [#cross-entropy](https://zyt0002.github.io/llm-playground/#cross-entropy) · [#backprop](https://zyt0002.github.io/llm-playground/#backprop) · [#adamw](https://zyt0002.github.io/llm-playground/#adamw) · [#scaling](https://zyt0002.github.io/llm-playground/#scaling) | 下一个词元、梯度、优化器、过拟合、算力分配与缩放律 |
| **05 监督微调** | [#sft](https://zyt0002.github.io/llm-playground/#sft) · [#lora](https://zyt0002.github.io/llm-playground/#lora) | 模板与标签移位、低秩增量、NF4 |
| **06 偏好对齐** | [#rlhf](https://zyt0002.github.io/llm-playground/#rlhf) · [#dpo](https://zyt0002.github.io/llm-playground/#dpo) · [#grpo](https://zyt0002.github.io/llm-playground/#grpo) · [#rlvr](https://zyt0002.github.io/llm-playground/#rlvr) | 奖励投机、PPO 裁剪、偏好损失、组内优势、可验证奖励 |
| **07 推理与生成** | [#sampling](https://zyt0002.github.io/llm-playground/#sampling) · [#kv-cache](https://zyt0002.github.io/llm-playground/#kv-cache) · [#speculative](https://zyt0002.github.io/llm-playground/#speculative) · [#batching](https://zyt0002.github.io/llm-playground/#batching) · [#reasoning](https://zyt0002.github.io/llm-playground/#reasoning) | 采样、缓存、推测解码、连续批处理、推理时计算 |
| **08 压缩与系统** | [#quantization](https://zyt0002.github.io/llm-playground/#quantization) · [#distill](https://zyt0002.github.io/llm-playground/#distill) · [#memory](https://zyt0002.github.io/llm-playground/#memory) · [#parallel](https://zyt0002.github.io/llm-playground/#parallel) | 位宽与误差、蒸馏、显存、三种并行 |
| **09 智能体与评测** | [#rag](https://zyt0002.github.io/llm-playground/#rag) · [#agent](https://zyt0002.github.io/llm-playground/#agent) · [#evaluation](https://zyt0002.github.io/llm-playground/#evaluation) | 检索增强、工具轨迹、策略更新、Pass@k、污染、饱和与裁判偏差 |

## 如何读前沿实验

- `#flash` 可修改块长，检验在线归一化结果与稠密计算的误差。实验体现算法等价性，未运行真实 GPU 内核。
- `#mla` 对比同一组低秩权重在展开与吸收后的计算结果。`#engram` 参照 Cheng 等人 2026 年论文式 1–4，使用小型多项式索引和双头查表，止于门控，未实现完整卷积与系统卸载。
- `#scaling` 展示两套研究拟合系数给出的预测，避免将拟合曲线当成实测或普遍规律。
- `#rlvr` 以算术题检验最终答案与步骤，比较 GRPO、DAPO、Dr. GRPO 的梯度权重。为隔离归一化效果，策略比固定为 1，省略 KL 项。
- `#reasoning` 比较 8 条内置路径在多种验证与投票规则下的选择结果。`#rag` 使用人工构造的向量和片段，区分检索召回、上下文覆盖与证据充分性。

## 从源码运行

使用 Node.js 22.12+ 或 24 和 npm。本次构建使用 Node.js 24。安装开发依赖时需要连接 npm 仓库。构建完成后的学习与计算无需联网。

```sh
npm ci
npm run dev
```

终端会显示 Vite 开发地址。执行 `npm run build` 生成 `dist/`，或执行 `npm run offline` 同时生成静态目录与单文件版。

```sh
npm test
npm run offline
CHROMIUM=/usr/bin/chromium npm run browser
```

浏览器测试使用 Playwright Core，`CHROMIUM` 应指向已安装的 Chromium 兼容浏览器。默认用断网浏览器拦截文档请求并载入单文件内容。要检查已部署静态包，可用 `TEST_URL=http://127.0.0.1:3000/ npm run browser`。[测试报告](TESTS.md) 记录了 71 项单元测试，以及桌面、移动视口和断网文档的浏览器检查。

### 部署到 GitHub Pages

本项目已内置 GitHub Actions 自动部署工作流（[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)）：

1. Fork 或推送代码至你的仓库默认分支（`main`）。
2. 打开仓库的 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。
3. 工作流完成后即可通过 `https://<你的用户名>.github.io/<仓库名>/` 在线访问。

## 发布清单

- 从源代码构建时使用 Node.js 22.12+ 或 24，安装命令为 `npm ci`，构建命令为 `npm run build`，发布目录为 `dist`。已包含依赖锁文件，生产环境只需静态文件。
- 从静态包发布时，解压后应能在站点根目录直接找到 `index.html`。保留图片和字体的相对路径。JavaScript 模块使用正确的 MIME 类型，建议让 `index.html` 每次重新验证，带有内容哈希的脚本和字体可以长期缓存。
- 用站点根路径以及 `#transformer`、`#papers`、`#engram` 验收，检查「原理讲解」里的公式和「论文图解」中的图片。若启用严格 CSP，留意 React 内联样式与 KaTeX 的样式需求。应用随包提供全部学习资源，只有点击原论文与许可链接时才会访问外部站点。
- 分发时保留 `THIRD-PARTY.txt` 和界面中的署名与许可链接。11 张原图来自 6 份按 CC BY 4.0 许可的论文或专著，逐图来源、版本、页码、裁取说明见该文件。第三方素材各自的授权适用范围独立于项目代码。
- 项目通过哈希路径进行导航，首页为 `#home`，原有 27 个实验的链接仍然可用。无需环境变量、密钥或外部推理服务。

## 数学与模拟边界

- 采用自然对数、行向量和小型内置数据。网页显示按位数取近似值，聚合时保留内部精度。自注意力默认双向，解码器启用因果掩码。关系图颜色代表查询位置，线宽反映权重，播放逐行聚焦。独立实验之间不共享已修改的参数。
- BPE 从字符开始并把空白当作词边界。Transformer 使用手设权重、单层单头、位置旋转和共享嵌入。反向传播展示小型二分类图，优化器使用标量模型。没有真实大模型的端到端训练、推理或自动微分引擎。
- SFT 使用固定后继概率。QLoRA 展示单块 NF4 与低秩增量，未实现双重量化和分页优化器。偏好优化采用少量离散回答，PPO 展示策略裁剪项，GRPO 区分采样惩罚与精确散度。没有训练完整的奖励模型。
- 自回归示例使用条件词表和可复现种子。推测解码演示一个提议块。显存估算基于明确的副本与激活假设。并行、调度和工具交互使用确定性机制模拟，不连接 GPU 集群、外部工具或真实裁判。展示的耗时与回报不能用作产品性能结论。
- 「查看代码」提供用于教学的 Python / PyTorch 风格伪代码。可运行实现位于 `src/labs`。无账户、云同步、模型管理或任意代码执行。

## 扩展

首页、学术图解和公式组件分别位于 `src/Home.jsx`、`src/Papers.jsx` 与 `src/Tex.jsx`。每个实验的 `formula` 属性使用 `String.raw` 模板形式的 LaTeX。主入口 `src/main.jsx` 管理哈希路由、目录、搜索、进度与播放状态。`src/theme.css` 和 `src/shell.css` 提供主题和外壳样式。每个主题的纯函数、React 组件、局部样式分别放在 `src/labs/` 下同名 `js`、`jsx`、`css` 文件中。新增实验时，在 `jsx` 默认导出的描述对象数组中增加唯一 `id`、`group`、标题、检索标签、教学内容和组件，把 `id` 加入主入口的 `order`，并添加单元测试。步骤可使用静态 `steps` 字符串数组或在输入变化后调用 `setSteps`。

## 设计与算法资料

交互设计参考 [Transformer Explainer](https://poloclub.github.io/transformer-explainer/) 的逐层追踪、[TensorFlow Playground](https://playground.tensorflow.org/) 的参数对照和 [3Blue1Brown](https://www.3blue1brown.com/lessons/attention) 的词元关系讲解。图形与交互为本项目实现。

- [BPE 词表学习](https://huggingface.co/learn/llm-course/en/chapter6/5) · [The Annotated Transformer](https://nlp.seas.harvard.edu/annotated-transformer/) · [RoPE](https://arxiv.org/abs/2104.09864) · [GQA](https://arxiv.org/abs/2305.13245)
- [AdamW](https://arxiv.org/abs/1711.05101) · [SFT Trainer](https://huggingface.co/docs/trl/en/sft_trainer) · [LoRA](https://arxiv.org/abs/2106.09685) · [QLoRA](https://arxiv.org/abs/2305.14314)
- [PPO](https://arxiv.org/abs/1707.06347) · [DPO](https://arxiv.org/abs/2305.18290) · [DeepSeekMath / GRPO](https://arxiv.org/abs/2402.03300)
- [核采样](https://arxiv.org/abs/1904.09751) · [推测解码](https://arxiv.org/abs/2211.17192) · [知识蒸馏](https://arxiv.org/abs/1503.02531) · [GPipe](https://arxiv.org/abs/1811.06965)
- [ReAct](https://arxiv.org/abs/2210.03629) · [HumanEval / Pass@k](https://arxiv.org/abs/2107.03374) · [LLM-as-a-Judge](https://arxiv.org/abs/2306.05685)

第三方前端组件声明见 [THIRD-PARTY.txt](public/THIRD-PARTY.txt)。

## 在线部署与更多项目

- **在线体验**：[https://zyt0002.github.io/llm-playground/](https://zyt0002.github.io/llm-playground/)
- **项目仓库**：[zyt0002/llm-playground](https://github.com/zyt0002/llm-playground)（欢迎 Star 或提交 Issue 交流）
- **维护者主页**：[https://zyt0002.github.io/](https://zyt0002.github.io/) · GitHub [@zyt0002](https://github.com/zyt0002)

