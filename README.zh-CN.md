# Meeting Mocker

[English](README.md)

把 Markdown 或纯文本会议纪要转换为可编辑、可追溯的产品草案：低保真页面、导航、表单
schema、ticket 与 Given/When/Then 验收标准。

[![CI](https://github.com/KanadeK/meeting-mocker/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/meeting-mocker/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/KanadeK/meeting-mocker)](https://github.com/KanadeK/meeting-mocker/releases/latest)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Status: v0.1.0](https://img.shields.io/badge/status-v0.1.0-b5523b.svg)](CHANGELOG.md)

![Meeting Mocker 使用合成退款样例生成的工作台](docs/assets/meeting-mocker-workbench.png)

- 确定性规则让每次生成都可检查、可复现。
- 同一份可编辑模型同步驱动 mock、schema、ticket 和验收文本。
- 纪要留在浏览器内，无需托管 AI、遥测或账号。

```bash
npm ci
npm run dev
```

打开 `http://localhost:3000`，选择仓库内置样例或粘贴纪要，然后点击 **Generate
artifacts**。

## 真实输入与输出

输入：

```markdown
# Refund review

Roles: Customer, Support agent.
Customer submits a refund request with order number and refund reason.
Support agent reviews the refund request.
Constraint: Refund requests require an order number.
Open question: Can a customer edit a submitted request?
```

输出摘要：

```text
项目：Refund Review
页面：Workflow overview、Refund request
表单：Order Number [必填]、Refund Reason [必填]
Ticket：Customer: Submit Refund Request
Given：Customer can access an existing refund request workflow.
When：Customer chooses to submit the refund request.
Then：Refund Request is recorded and available for review.
证据：每个生成项保留来源行
未决问题：保留为 “Not confirmed”
```

仓库内置的电商退款样例会生成 2 个页面、4 个 ticket 和 1 个未决问题。导出包包含完整项目
JSON、页面/表单 schema、独立 prototype HTML、ticket Markdown 与 Mermaid 导航图。

隐私边界：系统会在生成前遮盖常见 token、凭据、邮箱和电话号码模式。规则式遮盖不能替代
DLP，浏览器存储也不是密码库；分享前必须人工检查导出文件。当前版本：**v0.1.0**。

## 功能

- 导入不超过 100,000 个字符的 `.md`、`.markdown` 和 `.txt` 文件。
- 提取显式角色、对象、动作、约束和未决问题。
- 从同一份 Zod 校验模型生成可导航低保真页面与表单 schema。
- 生成可编辑 issue 草案和 Given/When/Then 验收标准。
- 为来源明确的结果标注句子与行号；推断项会明确显示 `Inference`。
- 修改实体后同步更新 prototype 与 ticket，同时保持原始来源文本不变。
- 只有用户明确保存时才写入 IndexedDB。
- 导出包含 JSON、HTML、Markdown 和 Mermaid 的真实 ZIP。
- 提供电商退款、团队请假、活动报名三份完全虚构的离线样例。
- 支持键盘标签切换、窄屏、深色模式和减少动画偏好。

## 非目标

Meeting Mocker 不做音频转写、不概括任意对话、不调用 LLM、不替代产品判断，也不生成生产
应用代码。它输出的是待评审的规划草案；含糊内容不会被静默升级为已确认需求。

## 架构

```mermaid
flowchart LR
  N[Markdown 或纯文本纪要] --> R[遮盖与句子提取]
  R --> E[确定性规则引擎]
  E --> P[通过 Zod 校验的项目模型]
  P --> W[可编辑工作台]
  W --> I[IndexedDB]
  W --> X[ZIP: JSON、HTML、Markdown、Mermaid]
```

领域核心不依赖 React、浏览器存储或网络。UI 与适配器都围绕经过校验的项目模型工作，该模型是
唯一事实源。详细边界和不变量见 [架构文档](docs/ARCHITECTURE.md)。

## 安装

要求：

- Node.js 24 或更新版本
- npm 11 或更新版本
- 本地执行 Playwright E2E 时需要 Chromium

```bash
git clone https://github.com/KanadeK/meeting-mocker.git
cd meeting-mocker
npm ci
```

依赖版本全部锁定在 `package-lock.json`。应用不需要 API key 或独立数据库服务。

## 使用界面

```bash
npm run dev
```

1. 选择合成工作流、粘贴纪要或导入支持的文件。
2. 生成 artifacts。输入无效时保留上一份有效项目，并显示具体错误。
3. 在 Prototype、Schema、Tickets、Evidence 四个视图中评审。
4. 编辑页面、实体、表单字段和验收文本；离开输入框时提交修改。
5. 保存到本机浏览器，或导出便携 ZIP。

公开 Pages 版本有意设计为仅当前会话可用，只包含合成样例，不持久化项目。

## 仓库命令、API 与 UI

仓库任务入口：

```bash
npm run demo          # 为三份样例生成可人工检查的 artifacts
npm run benchmark     # 测量确定性生成延迟
npm run verify        # 执行完整本地质量门
npm run package       # 构建并验证发布包
npm run release-check # 校验发布状态、制品、作者和仓库卫生
```

纯 TypeScript API 可以脱离浏览器运行：

```ts
import { createProjectZip } from "./src/adapters/index";
import { generateProject } from "./src/domain/index";

const project = generateProject(markdown, {
  now: () => "2026-07-23T00:00:00.000Z",
});
const zipBytes = createProjectZip(project);
```

找不到显式“角色 + 动作”需求时，`generateProject` 会抛出 `DomainInputError`。
`ProjectSchema` 可用于边界校验。浏览器界面调用的就是测试与演示脚本使用的同一套函数。

## 样例与导出

[examples](examples) 目录只包含为本仓库创作的虚构内容：

| 样例     | 角色                                      | 核心对象           | 展示的规则                   |
| -------- | ----------------------------------------- | ------------------ | ---------------------------- |
| 电商退款 | Customer、Support agent、Finance reviewer | Refund request     | 时限、金额审批、证据缺失     |
| 团队请假 | Employee、Team lead、People partner       | Leave request      | 审批时限、工作交接、日期顺序 |
| 活动报名 | Attendee、Organizer、Program reviewer     | Event registration | 容量、邮箱有效性、取消       |

每个导出 ZIP 都包含：

- `project.json`：带来源证据的完整模型；
- `schema.json`：导航、页面与表单投影；
- `prototype.html`：独立低保真 prototype；
- `tickets.md`：issue 与验收草案；
- `navigation.mmd`：Mermaid 源文件；
- `README.txt`：制品说明与人工评审提醒。

## 测试与证据

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run test:e2e
npm run build
```

v0.1.0 源码门禁包含 25 个通过的单元/集成测试和 4 条 Playwright 路径，覆盖生成与无效
输入、同步编辑、IndexedDB 与 ZIP 导出、键盘/响应式/基础无障碍检查。当前测得全局行覆盖率
95.34%，领域核心行覆盖率 98.98%。Linux CI 负责真实执行 Playwright 并生成产品截图。运行时
证据见 [Benchmark](docs/BENCHMARK.md) 与 CI badge 对应的工作流。

也可使用 `make verify`、`make demo`、`make package`、`make release-check`，或 `scripts/`
目录内等价的 PowerShell / shell 包装脚本。

## 隐私与安全

- 解析和编辑在浏览器本地完成。
- 只有明确保存后才写入 IndexedDB。
- 默认应用不发送纪要、遥测或标识符。
- 在构建来源句和 artifacts 前替换常见敏感值模式。
- 已识别并遮盖的原值不会进入生成模型或导出包。

模式检测可能漏掉不常见的秘密，也可能误遮盖普通文本。完整威胁模型和数据生命周期见
[隐私与安全](docs/PRIVACY_AND_SECURITY.md)。安全问题请按 [SECURITY.md](SECURITY.md)
中的私密渠道报告。

## 公开仓库对比

2026-07-23 对 10 个相邻公开 GitHub 仓库的抽样未发现同名且 MVP 高度同构的活跃项目。
这是有范围的检索结果，不是“唯一性”声明。

Meeting Mocker 的边界保持克制：确定性提取、句子级证据、同步产品草案、未决问题安全和离线优先
浏览器工作流。来源与重叠分析见 [竞品扫描](docs/COMPETITOR_SCAN.md)。

## 路线图

v0.1 之后的候选方向：

- 用户可配置的提取词典与字段规则；
- 未决问题的显式解决状态；
- schema 版本之间的导入/导出迁移；
- 可打印评审模式与更丰富的 prototype 组件；
- 保持确定性离线核心的可选适配器。

## 贡献

提交 PR 前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。领域变更必须保持确定性并添加回归
测试；样例只能使用合成数据。项目采用 [Contributor Covenant](CODE_OF_CONDUCT.md)。

## FAQ

### 使用 AI 吗？

不使用。v0.1.0 采用显式、可检查的 TypeScript 规则；相同输入和 clock 会得到相同模型。

### 纪要会上传吗？

不会。默认应用没有纪要上传端点。Pages 仅当前会话可用；本地运行时可把校验后的项目保存到该
浏览器的 IndexedDB。

### 为什么某句话没有生成 artifact？

解析器要求显式角色和受支持动作，例如 “Customer submits a refund request.”。请把模糊讨论
改写成可测试需求。

### 可以把生成 ticket 当成已批准需求吗？

不可以。它们是可编辑草案。来源证据和推断标签便于评审，但范围、行为与未决问题仍需人工确认。

### 不运行 Meeting Mocker 也能打开导出结果吗？

可以。prototype 是独立 HTML，ticket 是 Markdown，图是 Mermaid 文本，JSON 文件带明确的
schema 版本。

## 许可证

[MITNC-1.0](LICENSE) © KanadeK
