# AGENTS.md · DebugEverything 协作总入口

> **任何 AI 或人类在动手前，先读完本文件，再按顺序读下面「必读清单」。**
> 违反本文件第 9 节红线 = 交付无效。

## 1. 这个项目是什么

DebugEverything 是一个**开源、企业自行部署**的现场故障闭环平台：现场 Agent 发现异常并取证上传，
云侧 Agent 凭源码复现、修复、出包，现场 Agent 升级并回滚。技术基座 .NET 10 + Blazor Server。
**不做 SaaS、不做商业版、不引入重型框架。**

一句话事实见 [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md)；产品目标见 [specs/产品概述.md](specs/产品概述.md)。

## 2. 必读清单（按顺序）

| 顺序 | 文档 | 读到什么程度 |
|---|---|---|
| 1 | 本文件 | 全部 |
| 2 | [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md) | 全部（尤其 §3 决策、§4 技术事实、§5 变量表） |
| 3 | [specs/GUARDRAILS.md](specs/GUARDRAILS.md) | 当前阶段的准入/准出与禁止项 |
| 4 | [specs/开发规范.md](specs/开发规范.md) | 编码、提交、测试、AI 协议 |
| 5 | [specs/规格创建规范.md](specs/规格创建规范.md) | 新建或更新规格、领号、worktree 命名时 |
| 6 | [specs/design/架构.md](specs/design/架构.md) | 全局模块职责、数据流与依赖方向 |
| 7 | 当前需求 `specs/features/<编号>/` 下 `需求说明.md`、`技术方案.md`、`任务规划.md` | 全部 |
| 8 | [specs/项目结构.md](specs/项目结构.md) | 文件放哪、依赖方向 |
| 9 | 同目录 ≥ 3 个同类现有文件 | 保持写法一致 |
| 10 | 涉及的框架官方文档（见 PROJECT-CONTEXT §7） | 禁止凭记忆臆测 API |

## 3. 标准工作流（一个需求的十阶段生命周期）

```text
① 需求分析 → ② UI 设计稿(涉及 UI 时) → ③ 技术设计 → ④ 任务规划 → ⑤ 实现(TDD)
→ ⑥ 代码复核 → ⑦ 黑盒验收 → ⑧ 合并前检查 → ⑨ 复盘收口 → ⑩ 提交与推送（一次性合并 develop）
```

**默认连续推进**：阶段间衔接不设节奏门，当前阶段满足准出证据后直接进入下一阶段；
只在「② 设计定稿、⑦ 验收结论、C2/C3 方案或缺陷裁决、多方案权衡、用户明确叫停」时停下来问。
纯后端/CLI 需求跳过 ②（在会话中留痕）。

**每个阶段的准出证据**（缺一不可）见 [specs/GUARDRAILS.md](specs/GUARDRAILS.md) §2。

## 4. 命令速查

```bash
# 构建与测试
dotnet build DebugEverything.slnx -c Debug
pwsh ./tools/test.ps1                                  # 跑全部测试（xUnit v3 进程内，不用 dotnet test）

# 服务端 + 管理台（同一个进程，Blazor Server）
dotnet run --project src/DebugEverything.Server            # http://localhost:5080（管理台在 /）

# 一键（与 CI 同口径）
pwsh ./build.ps1        # 或 bash ./build.sh

# 整套
docker compose -f deploy/docker-compose.yml up -d

# 数据库迁移
dotnet ef migrations add <Name> -p src/DebugEverything.Infrastructure -s src/DebugEverything.Server
```

## 5. 领号、Worktree 与提交纪律（强制）

1. **领号制**：选号前先 `git fetch`，以 `origin/develop` 上的 [specs/编号登记册.md](specs/编号登记册.md) 为准，追加登记并立即提交推送，推送成功即持有；领号后立即更新会话标题为 `编号-名称-日期`。
2. **Worktree 隔离**：每个需求从 `develop`（冷启动无 `develop` 时先从 `main` 创建）切出独立分支与 worktree，统一置于 `.agents/worktrees/<需求编号>-<中文主题>/`（分支名 = 目录名；并行粒度升级时用 `<需求编号>-CR<XXX>-<中文主题>` 或 `<需求编号>-Task<XX>-<中文主题>`）。**禁止**在主工作目录或 `develop`/`main` 上直接开发。
3. **并行隔离**：复用 worktree 前必须做占用检查；并行需求隔离端口、输出目录与专属数据库（`debugeverything_feat_<编号>`）。
4. **分提交纪律**：交付前只暂存本需求关联文件，不动无关改动；**业务代码与测试代码分开提交**，交付记录分别登记哈希。
5. **合并与发布模型（唯一定义处 = speceverything skill）**：直接按 `speceverything-feature-release-deploy` 执行——⑧ 只做合并前检查（验收通过、对齐 `origin/develop`），**不合并**；发布（集成环境批次发布，或按需生产上线、只从 `main` 发）是管道外独立动作。
6. **合并与清理时序**：不自定规则，直接按 `speceverything-feature-commit-push` §4.1 执行——⑩ 提交推送收口产物后，将需求分支**一次性合并**回 `develop`（本需求唯一一次合并），再清理 worktree 与需求数据库（需保留的数据先备份到 `.local/archives/`）。

## 6. 强制闭环步骤

| 步骤 | 时机 | 产物 | 缺失后果 |
|---|---|---|---|
| 执行反省（七问量化） | 每个 Task 提交前 | 写在 `任务规划.md` 该任务小节 | 不得提交 |
| 代码复核（三维度） | 编码完成、黑盒验收前 | `编码复核.md`（C1/C2/C3 处置） | 不得进入黑盒验收 |
| 黑盒验收与截图 | 涉及 UI/交互的实现后 | `测试用例.md` + `验收截图/`（落盘 + 会话渲染双轨）+ 原型对比 | 保持「已实现/待验收」 |
| 发布互斥与发布记录 | 管道外发布动作执行时 | 发布互斥三查（release-deploy §2.3）+ `交付记录.md` 发布记录 | 不得发布 / 不得声明上线完成 |
| 种子数据评估 | 复盘收口时 | 写在 `交付记录.md` | 不得关闭交付 |
| 过程复盘与知识沉淀 | 合并发布后 | `过程复盘.md`（含效率排查与两级沉淀清单） | 不得关闭交付 |
| 会话交接 | 交付完成且建议换会话时 | `docs/开发记录/<需求目录名>/交接-*.md` | 不得声称「全部完成」 |
| 错题本 | 任何违规/错误假设/构建问题 | [specs/错题本.md](specs/错题本.md)（文件尾部追加） | 同类问题复发 |

## 7. 技能路由（该用哪个 Skill）

| 场景 | Skill |
|---|---|
| 项目启动与治理 | `speceverything-project-requirements-clarification` → `speceverything-project-product-overview` → `speceverything-project-tech-stack` → `speceverything-project-structure` → `speceverything-project-roadmap-planning` → `speceverything-project-dev-standards` → `speceverything-project-initialization` |
| 规格目录/编号/索引规范 | `speceverything-spec-standards`（唯一定义处） |
| 新功能十阶段全流程 | `speceverything-feature-requirements-clarification` → `speceverything-feature-hifi-design` → `speceverything-feature-tech-design` → `speceverything-feature-task-planning` → `speceverything-feature-implementation` → `speceverything-feature-code-review` → `speceverything-feature-blackbox-test` → `speceverything-feature-release-deploy` → `speceverything-feature-summary` → `speceverything-feature-commit-push` |
| 已规划/已交付功能变更 | `speceverything-feature-evolution`（CR-XXX） |
| 行为与规格不符的缺陷 | `speceverything-bugfix-workflow`（BUG-XXX） |

## 8. 文档事实单一来源

- 技术事实、术语、变量表 → [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md)
- 全局系统架构与模块依赖 → [specs/design/架构.md](specs/design/架构.md)
- 目录骨架与放置规则 → [specs/项目结构.md](specs/项目结构.md)
- 编码/提交/测试/AI 协议 → [specs/开发规范.md](specs/开发规范.md)
- 阶段边界与越级拦截 → [specs/GUARDRAILS.md](specs/GUARDRAILS.md)
- 规格目录、编号与命名规则 → [specs/规格创建规范.md](specs/规格创建规范.md)
- 编号领取 → [specs/编号登记册.md](specs/编号登记册.md)
- 需求状态索引 → [specs/features/index.md](specs/features/index.md)

## 9. 红线（违反即返工）

1. 没有项目上下文不编码；业务规则、协议、版本、权限不明先问，**禁止臆测**。
2. 不在需求阶段写代码，不在设计阶段直接实现，不跳过任务规划、代码复核与黑盒验收。
3. 没有失败的测试不写实现；测试通过 ≠ 验收完成；动手前必须先检索现有实现并留痕，禁止兜底式实现。
4. 涉及 UI 必须有真实浏览器截图证据（落盘 + 会话当即渲染双轨），缺证据不得标记完成。
5. 只做任务直接要求的最小改动；未经确认不引入依赖（见开发规范 §11.2）。
6. 密钥、连接串、仓库凭据、模型 Key 不得进入代码/配置/日志/提交。
7. 提交前只暂存本任务文件；不 `--force` 推送或强删 worktree；不绕过发布互斥门禁。
8. 需求变更走 `feature-evolution`（CR），Bug 走 `bugfix-workflow`（BUG），两者不混用。
9. 证据包 / 升级包格式变更必须向后兼容，并同步更新协议文档与测试。
10. 升级脚本、回滚脚本必须在受限权限下执行，且回滚脚本强制存在。
