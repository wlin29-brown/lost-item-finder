# Lost Item Finder — Local Matching Integration

从 partner 仓库提交 `552b54d` 的 TypeScript 骨架接入本地 OpenCLIP only。
算法支持文字、图片、纯图片与纯文字双向匹配、缺失元数据、空结果和不可用图片。
默认 OpenCLIP 在本机 CPU 上推理；可选 Qwen 使用本机 Ollama/GPU，没有远程模型 API、API key 或云端推理费用。

默认使用 **CLIP + 明确细节冲突检查**：此模式的唯一模型为 `ViT-B-32 / laion2b_s34b_b79k`，text/image encoder 各输出 512 维归一化向量。
本地英文规则核对品牌、部位颜色、贴纸等细节；双方明确冲突才扣分，缺失信息不扣分。
原困难文字回归集的无匹配误报从 11/12 降到 0/12，召回仍为 12/12；新样例中的不可区分物品仍会误报。
详见 [第二轮测试与更强模型方案](evaluation/DETAIL_REPORT.md) 和 [CLIP-only 基线](evaluation/REPORT.md)。这仍是候选检索原型。

## 本机直接运行

本机已安装依赖、缓存 OpenCLIP 模型，并下载测试图片。PowerShell：

```powershell
cd 'D:\work_space\CSCI 1340\lost-item-finder-matching'
npm run dev
```

打开 <http://127.0.0.1:5173>，默认进入 partner 的新版 **Browse** 搜索页面。
导航栏 **Report an item** 使用原创建表单；发布后回到 Browse，可以搜索新物品并点击自己物品卡片的 **Find matches**。
导航栏 **Find matches** 保留之前的匹配演示：选择示例 Listing，点击 **Find Matches**。
可试文字背包、纯图片鸭子、纯文字汽车和无匹配瑜伽垫。新阈值下，汽车的正确跨模态候选也会被拒绝；这是降低误报的漏召回代价，详见报告。
新增两个 AirPods 示例：蓝鲸贴纸描述可匹配；绿色恐龙贴纸且无正确候选时会因细节冲突返回无匹配。
首个请求加载模型会较慢，后续复用同一 Python 进程和向量缓存。
退出使用 Ctrl+C。API 监听 `127.0.0.1:3001`。

这是**明确启用的本地 demo 模式**，未登录时使用 `demo-user` 和 mock listings；提交 Firebase token 时仍必须验证真实用户，不会退回 demo 身份。
发布表单现在调用 demo API，搜索和匹配共同读取后端内存数据；浏览器刷新不会丢失，**重启后端会清空新增记录**。
Firebase 登录已接入，需按下节配置；持久化、文件上传和编辑接口仍未接入。图片链接不是文件上传，远程图片是否能参与模型匹配仍受下文的存储域名白名单限制。

## 登录与统一 Report 界面

已合入 `origin/jon/auth` / `fcf1953` 的 Brown Google 登录和退出功能。搜索页正文及顶部导航均有 **Report an item** 按钮。
Report 保留原字段和提交逻辑，复用搜索页的字体、红色按钮、白色面板及输入框样式；桌面双列、手机单列。
默认仍为 `clip_rules`，CLIP 模型、规则和阈值未改，Qwen 配置保留。

当前机器没有 Firebase 配置，登录按钮会禁用并说明原因，`npm run dev` 的本地 demo 仍可使用。启用真实登录：

1. 将根目录 `.env.example` 复制为 `.env.local`，填写 Firebase Web 应用的 `VITE_FIREBASE_*` 配置。
2. 将 `backend/.env.example` 复制为 `backend/.env`，填写同一项目的 Firebase Admin 服务账号配置。私钥只放后端，不使用 `VITE_` 前缀。
3. 在 Firebase Authentication 启用 Google 登录，并将使用的本地开发主机加入授权域名。
4. 运行 `npm run dev:auth`，通过 **Sign in with Brown** 登录，再 Report / Find matches。

根目录命令读取根目录的 Vite 环境文件；如果单独运行 `frontend`，将 Web 配置放在 `frontend/.env.local`。
根目录固定 Firebase Web SDK 12.0.0，以适配本机 Node 22；上游的 13.4.0 安装时要求 Node 24.12+。本轮没有升级本机 Node。

发布、读取自己的物品和匹配请求会自动携带 Firebase ID token。服务端验证 token、已验证的 `@brown.edu` 邮箱以及物品归属，ownerId 不由客户端决定。
`GET /api/my/listings` 只返回当前用户的未解决物品，账号切换会清除旧匹配页面；搜索仍可公开使用。
`dev:auth` 不允许匿名发布/匹配；`dev` 仅在无 Authorization 头时允许 demo 身份。两种模式都仍使用内存数据，重启后端会丢失新增物品。

认证测试使用注入的 token verifier 和模拟 Firebase popup 验证成功/失败分支；由于缺少真实项目配置，尚未完成真实 Google 账号的端到端登录验证。
本轮验证：86 项自动化测试、7 项浏览器测试、根目录构建及前后端独立类型检查通过。浏览器覆盖搜索到 Report 的跳转、桌面/手机布局、未登录拦截和真实本地 CLIP 发布匹配。

## 2026-12-02 远端分支整合

远端 `main` 仍是 `552b54d`。本地 `integrate/latest-matching` 合入：

- `origin/search` / `4ad185d`：搜索 API、筛选、搜索页面及样式。
- `origin/dwayne/create-listing-page` / `77f132b`：创建表单和输入验证。

保留现有 Listing 字段和搜索响应结构。Browse 仅增加自己物品的匹配按钮；创建表单保留字段和布局，服务层从浏览器 mock 改为 `POST /api/listings`，补充提交失败提示。
`createApp` 挂载新版搜索/详情路由；ownerId 由服务端决定（后续登录整合已允许认证用户 POST）。匹配 repository 每次读取当前数据，避免只读取启动快照导致新物品不可见。
前后端共用 `shared/listingValidation.ts`，原前端验证文件保留为转导出入口。修复新版关键词分词的转义问题，并纳入其 `*.test.ts` 测试。

默认仍为 `clip_rules`，CLIP、细节冲突规则、阈值保持原配置，Qwen 开关保留。原本的 `feat/local-matching` 分支仍可用于对照。
统一启动继续使用根目录 `npm run dev`。若单独从 `frontend` 启动 Vite，后端仍需根目录 `npm run dev:api`；开发代理会转发 `/api` 到本机 3001。

该轮验证：70 项 Vitest 测试、5 项 Playwright 浏览器测试、根目录构建及前后端独立 TypeScript 检查通过。
浏览器测试使用真实本地 CLIP，包含原有图文样例、细节冲突拒绝、发布后刷新/搜索/匹配及发布失败重试。未修改匹配打分，也未重新进行质量基准调参或 Qwen 性能评估。

## 切换匹配方案与超参数

两种方案都已接入 API 和现有页面。配置文件为 [`backend/src/matching/hyperparameters.json`](backend/src/matching/hyperparameters.json)。

| `mode` | 行为 |
|---|---|
| `clip_rules`（默认） | 原 CLIP + 细节规则 + profile 阈值；不启动或连接 Qwen |
| `clip_qwen` | 原始 CLIP 内容分召回 Top-K → Qwen 读取原始图文复核 → 返回兼容候选；不用规则扣分或 CLIP 接受阈值提前过滤 |

将文件中的 `"mode": "clip_rules"` 改成 `"mode": "clip_qwen"`，重启 `npm run dev` 即可。
默认 `qwen.autoStart=true`：首次有效匹配请求会自动启动项目内 Ollama 并加载已缓存模型，不必另开终端启动服务。
首次加载较慢；收到结果后再切换查询。关闭后端时会卸载并停止它自己启动的 Ollama；如果服务原本由你手动启动，后端不会将它停止。
未启用 Qwen、查询无权限、已解决或没有可比较内容时，不会加载 Qwen。

也可以临时使用环境变量，**环境变量优先于 JSON**：

```powershell
$env:MATCH_MODE = 'clip_qwen'
npm run dev
# Ctrl+C 退出后，清除此临时覆盖，再按 JSON 配置启动
Remove-Item Env:MATCH_MODE
```

| Qwen 超参数 | 默认值 | 说明 |
|---|---|---|
| `candidateK` | `5` | CLIP 召回后最多复核多少个候选，允许 1–20；API `topK` 是最终返回上限，两者不同 |
| `model` | `qwen3-vl:8b-instruct` | 已下载的本地模型 tag |
| `baseUrl` | `http://127.0.0.1:11435` | 仅支持本机 HTTP 服务，避免意外上传图文到远程 API |
| `autoStart` | `true` | 服务不存在时自动启动；设为 false 时需要自行启动 Ollama |
| `numContext` | `8192` | 上下文 token 数，允许 2048–32768，改变后需重新评估显存 |
| `numPredict` | `384` | 单次复核最大输出 token，允许 128–2048 |
| `temperature` / `seed` | `0` / `42` | 生成参数 |
| `timeoutMs` | `180000` | 单个候选的模型 HTTP 请求超时，不是整次多候选查询的总超时 |
| `keepAlive` | `5m` | 模型空闲驻留时间 |
| `runtimePath` / `modelCache` | 项目 `.cache` 下路径 | 自动启动使用的便携运行时与模型缓存 |

所有配置在后端启动时读取，修改配置或替换模型权重后应重启后端。非法 mode/超参数会报错，不会默默回退。
自动启动不会下载新模型或升级系统 Ollama；缺少运行时/权重时按下方准备命令安装。
Qwen 目前支持 `public` / `MATCH_IMAGE_ROOT` 内的本地图片（包括 `/demo/...`、`/uploads/...`）；不直接读取远程图片 URL。
原 CLIP 模式的存储规则不变。坏图会继续沿用文本回退；无法完成 Qwen 复核时整次请求返回明确 HTTP 503，不伪装成无匹配或悄悄使用另一方案。

`GET /api/health` 的 `matchingMode` 可核对当前模式；匹配响应也返回 `mode`。
Qwen 模式额外返回 `reviewed` 和每个候选的 `verification`；此时 `score` 是 CLIP 召回分，**不是 Qwen 置信度**，`threshold=null`、`acceptance="qwen_verdict"`。
如果全部候选都被 Qwen 判为信息不足，则返回 `insufficient_evidence`；明确拒绝且无结果则为 `no_matches`。
默认规则模式仍按原阈值筛选，`acceptance="score_threshold"`。

Qwen 模式沿用之前的实验策略，尤其混合模态排序和无匹配误报仍需注意 [实测报告](evaluation/QWEN_REPORT.md) 中的限制。
这里提供主动切换，并不改变默认方案或宣称 Qwen 质量更高。

## 测试命令

```powershell
npm test
npm run build
.\.venv\Scripts\python.exe -m unittest discover -s backend/python -p 'test_*.py' -v
npm run matching:evaluate
npm run matching:evaluate-details
npm run matching:smoke
npm run matching:smoke-modes
npm run test:e2e
```

- `matching:evaluate`：460 个 CLIP-only 基线检索场景，显式禁用细节规则；只在 validation 选择阈值。
- `matching:evaluate-details`：496 个检索场景对照，保留基础阈值，只在 validation 选择冲突扣分；另加部分描述和不可区分物品测试。
- `matching:smoke`：真实 HTTP → Node → Python → 模型 → 排名；测试纯图文双向、无匹配和坏图片。
- `matching:smoke-modes`：使用已缓存真实 Qwen，在独立临时端口验证自动启动/停止、两种方案、图文匹配与模型不可用的 503；输出 `evaluation/results/matching-modes-smoke.json`。
- `test:e2e`：使用本机 Chrome 的无界面模式，自动启动独立测试端口 3171 / 5177，检查页面完整流程。
- 结果：`evaluation/REPORT.md`、`evaluation/results/*.json`。
- `matching:evaluate` 只输出建议阈值文件，不自动覆盖运行配置 `backend/src/matching/calibration.json`。

## 新机器安装

### 可选：本地 Qwen3-VL-8B-Instruct 对照实验

以下是独立质量评估脚本的运行方式；日常 demo 切换模式可使用上面的自动启动开关。

此实验使用本地 Ollama HTTP API（不是远程推理 API），不改变默认 CLIP + 规则匹配流程。
本机已完成 140 个场景测试：量化模型可稳定运行，但图片/跨模态误报增加；详见 [Qwen 实测报告](evaluation/QWEN_REPORT.md)。
独立运行时与 Q4_K_M 模型存放在项目 `.cache`，使用 `127.0.0.1:11435`，不替换系统已有 Ollama。

```powershell
# 首次准备：官方便携运行时约 1.7GB，模型包约 6.2GB
powershell -ExecutionPolicy Bypass -File scripts/setupQwenRuntime.ps1
powershell -ExecutionPolicy Bypass -File scripts/startQwenRuntime.ps1
$env:OLLAMA_HOST = '127.0.0.1:11435'
& '.\.cache\ollama-0.40.19\ollama.exe' pull qwen3-vl:8b-instruct
npm run matching:evaluate-qwen

# 测试完毕，卸载模型并停止本项目服务
powershell -ExecutionPolicy Bypass -File scripts/stopQwenRuntime.ps1
Remove-Item Env:OLLAMA_HOST
```

已完成下载后可跳过 setup/pull，直接 start → evaluate → stop。
测试会缓存每个候选对的判定，支持中断后继续。默认重复执行会复用结果，不能当作新的推理速度测量。
需要全新运行时，在 evaluate 前设置 `$env:QWEN_RUN_ID = 'fresh-20261128'` 等未使用标识，之后 `Remove-Item Env:QWEN_RUN_ID`。
报告会区分新推理与历史缓存；每查询耗时估计使用实际候选对推理时间，不把缓存读取伪装成模型速度。
测试协议见 `evaluation/qwen-protocol.json`，结果保存于 `evaluation/results/qwen-comparison.json`。

### 基础 CLIP 环境

需要 Node 22、Python 3.12；此例使用 uv 安装 Python 依赖。

```powershell
npm ci
python -m venv --without-pip .venv
uv pip install --python .venv\Scripts\python.exe torch==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install --python .venv\Scripts\python.exe -r backend/python/requirements.txt
.\.venv\Scripts\python.exe scripts/downloadModels.py
.\.venv\Scripts\python.exe scripts/prepareFixtures.py
npm run dev
```

`prepareFixtures.py` 下载哥伦比亚大学 COIL-20 图片，选出 80 张用于评估、8 张用于 demo。
下载的图片、模型权重、虚拟环境不提交到 Git。图片来源和实验限制见 `evaluation/REPORT.md`。
依赖固定版本；完整 Node 依赖由 `package-lock.json` 锁定。

## 架构与接口

```text
MatchingResultsPage → frontend/services/matchingService
  → GET /api/matches/:listingId?topK=3
  → auth middleware → ownership check → visible opposite-kind active listings
  → persistent Python JSONL worker (CLIP only, local CPU)
  → TypeScript scoring / explicit detail conflicts / threshold / ranking → typed JSON → result cards
```

Python 是 Node 的私有子进程，不监听额外网络端口。模型只加载一次；文本缓存按内容、图片缓存按文件内容 SHA256，编辑不会复用过期向量。
两种缓存各限制 1024 项；请求最多 500 条记录，最多 8 个并发等待请求，超时后重启 worker。
进程重启后内存缓存清空。

`shared/types/Listing.ts` 保留 partner 的数据契约（`status` 表示 lost/found，`isResolved` 表示完成状态）。
匹配输入 `MatchableListing` 允许文字、图片和元数据缺失，不强迫更改原有发布表单。
`title` 是可比较的内容；只有图片的记录应省略标题/描述，不能添加会被误当内容的占位标题。

相似度证据选择：

| 可用内容 | profile | 内容分数 |
|---|---|---|
| 双方都有文字和图片 | `text_image` | 0.65 CLIP 文字余弦 + 0.35 CLIP 图片余弦 |
| 双方有文字，至少一方无图 | `text` | CLIP 文字余弦 |
| 双方有图片，至少一方无文字 | `image` | CLIP 图片余弦 |
| 只有图片 ↔ 只有文字 | `cross` | 同一个 CLIP 的 image/text encoder 余弦 |
| 没有可比较内容 | 无 | 返回 insufficient_evidence，不用元数据强行匹配 |

同模态证据优先；有文字—文字或图片—图片证据时，不额外重复加入相关的跨模态分数。
非 cross profile 的元数据最多占最终分的 10%。其内部类别/日期/地点权重为 0.3/0.3/0.4，缺项动态归一化。
类别 `other` 当作未知；日期 `exp(-abs(days)/7)`，地点使用别名 + token Jaccard。
cross profile 不加入元数据，使用独立阈值。

随后对双方文字执行细节检查：`score = max(-1, baseScore - min(0.4, 0.2 × 明确冲突数))`。
只有同一部位/属性的单一明确值不同才扣分；未知、缺失、多值、不确定表述不作冲突。
规则不从图片提取属性，因此纯图片/纯跨模态结果不受这层检查改善。
接口通过 `baseScore` 和 `detailEvidence` 返回基础分、扣分及冲突原文，`score` 为调整后分数。

过滤低于对应 profile 阈值的候选后，按 `(score-threshold)/(1-threshold)` 排序，再取 Top-K。
这是跨 profile 排序的透明启发式，并非概率校准；混合模态的统一排序还需更多真实样本验证。
四种阈值已在各自 validation 上选择；`text_image` 使用 COIL 图片与人工改写描述，仍需真实用户图文验证。
默认 `text/image/text_image/cross` 阈值分别为 `0.78/0.82/0.80/0.32`，按 validation 候选 F1 选择。
保守配置 `calibration-conservative.json` 将文字阈值提高到 `0.93`，代价和使用方式见报告。
CLIP 文本最多 77 token（包括特殊 token），超长描述会截断；关键识别细节应放在前面。

返回结构示意：

```json
{
  "queryId": "demo-image-only",
  "state": "matches",
  "matches": [{"listing": {"id": "..."}, "profile": "cross", "score": 0.4, "threshold": 0.32, "rankingScore": 0.118, "components": {}, "weights": {}}],
  "considered": 8,
  "unscorable": 0,
  "warnings": []
}
```

`state` 包括 `matches`、`no_matches`、`insufficient_evidence`、`resolved`。
模型进程失败返回 HTTP 503，不会伪装成无匹配。无权限/不存在/参数错误分别为 401或403 / 404 / 400。
返回 score 是相似度，不是“属于同一物品”的概率。

## Partner 后续接入点

在真实 Express 应用中，使用已配置的 Firebase Admin 和真实 listing repository：

```typescript
const encoder = new LocalEmbeddingClient();
const service = new MatchingService({
  get: id => firestoreListingRepository.get(id),
  listVisible: uid => firestoreListingRepository.listVisible(uid),
}, encoder);

app.use('/api/matches', matchingRoutes(
  service,
  verifyFirebaseToken(token => admin.auth().verifyIdToken(token)),
));
```

这个片段中的 `firestoreListingRepository` 是 partner 需要提供的真实数据访问实现。
验证中间件要求有效 token、已验证 `@brown.edu` 邮箱；服务再次检查用户拥有查询记录。
候选可见性由 repository 保证。前端 `findMatches(id,{token})` 和 `MatchingResultsPage` 已支持传入 ID token。
独立 `npm run start:api` 已使用 Firebase Admin 认证；缺少 token 返回 401，缺少服务端配置时携带 token 的请求返回 503，不会自动使用 demo 身份。

## 图片和运行配置

- 本地 `imageUrl: '/uploads/example.jpg'` 对应 `public/uploads/example.jpg`。
- 本地图片必须位于 `MATCH_IMAGE_ROOT` 内，默认是 `public`；路径越界会被拒绝。
- HTTPS 图片默认禁用。需要时设置 `MATCH_IMAGE_HOSTS` 为可信存储主机的逗号分隔白名单，例如实际使用的 Firebase Storage 主机。只允许 HTTPS/443，禁止重定向和内嵌凭证。
- 图片上限 8MB、1600 万像素；坏图记录 warning，有文字时回退使用文字，无其他证据则标记信息不足。
- 远程图片读取会联网下载文件；模型推理仍在本地进行。
- `MATCH_PYTHON`：自定义 Python 路径；默认 `.venv/Scripts/python.exe`（Windows）。
- `MATCH_MODEL_CACHE`：模型缓存根目录；默认 `.cache`。
- `MATCH_OFFLINE=1`：默认只使用缓存；首次下载使用 `scripts/downloadModels.py`。
- `PORT`：API 端口；`MATCH_API_URL`：Vite 代理目标。

## 原仓库的必要修复

补充 package.json、TypeScript/Vite/Vitest 配置和本地启动入口。
原有多处 `../../../../shared` 相对路径多退了一级，已修正，使 partner 的搜索代码和测试可以直接运行。
现有关键词 Jaccard baseline 保留，正式匹配改用本地向量。
