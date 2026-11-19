# AGENTS.md · DebugHelper 协作总入口

> **任何 AI 或人类在动手前，先读完本文件，再按顺序读下面「必读清单」。**
> 违反本文件第 9 节红线 = 交付无效。

## 1. 这个项目是什么

DebugHelper 是一个**开源、企业自行部署**的现场故障闭环平台：现场 Agent 发现异常并取证上传，
云侧 Agent 凭源码复现、修复、出包，现场 Agent 升级并回滚。技术基座 .NET 10 + React。
**不做 SaaS、不做商业版、不引入重型框架。**

一句话事实见 [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md)；产品目标见 [specs/产品概述.md](specs/产品概述.md)。

## 2. 必读清单（按顺序）

| 顺序 | 文档 | 读到什么程度 |
|---|---|---|
| 1 | 本文件 | 全部 |
| 2 | [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md) | 全部（尤其 §3 决策、§4 技术事实、§5 变量表） |
| 3 | [specs/GUARDRAILS.md](specs/GUARDRAILS.md) | 当前阶段的准入/准出与禁止项 |
| 4 | [specs/开发规范.md](specs/开发规范.md) | 编码、提交、测试、AI 协议 |
| 5 | [specs/规格创建规范.md](specs/规格创建规范.md) | 新建规格时 |
| 6 | 当前需求 `specs/features/<编号>/` 下 `需求说明.md`、`技术方案.md`、`任务规划.md` | 全部 |
| 7 | [specs/项目结构.md](specs/项目结构.md) | 文件放哪、依赖方向 |
| 8 | 同目录 ≥ 3 个同类现有文件 | 保持写法一致 |
| 9 | 涉及的框架官方文档（见 PROJECT-CONTEXT §7） | 禁止凭记忆臆测 API |

## 3. 标准工作流（一个需求的生命周期）

```
① 需求分析 → ② UI 草图(涉及 UI 时) → ③ 技术设计 → ④ 任务规划 → ⑤ 实现(TDD)
→ ⑥ 浏览器验收 → ⑦ 归档 + 种子数据评估 → ⑧ 过程复盘 → ⑨ 会话交接评估
```

**默认连续推进**：在用户已授权范围内，当前阶段产出满足准出条件后直接进入下一阶段，不逐阶段等确认；
只在「业务歧义、重大范围变更、需要新授权」时停下来问。

**每个阶段的准出证据**（缺一不可）见 GUARDRAILS §2。

## 4. 命令速查

```bash
# 后端
dotnet build DebugHelper.slnx -c Debug
dotnet test DebugHelper.slnx
dotnet run --project src/DebugHelper.Server            # http://localhost:5080

# 前端
pnpm -C web install
pnpm -C web dev                                        # http://localhost:5173
pnpm -C web lint && pnpm -C web test && pnpm -C web build

# 一键（与 CI 同口径）
pwsh ./build.ps1        # 或 bash ./build.sh

# 整套
docker compose -f deploy/docker-compose.yml up -d

# 数据库迁移
dotnet ef migrations add <Name> -p src/DebugHelper.Infrastructure -s src/DebugHelper.Server
```

## 5. Worktree 与提交纪律（强制）

1. 每个需求从 `main` 切 `codex/<需求编号>-<简述>`，并为其建独立 worktree；**禁止**在主工作目录开发。
2. 并行需求隔离端口、输出目录、数据库（`debughelper_feat_<编号>`）。
3. 交付前只在需求分支暂存**本需求关联文件**；不撤销、不覆盖无关改动。
4. **业务代码与测试代码分开提交**；交付记录写两个提交哈希。
5. 合并用 Squash；合并后跑一次受影响范围 + 必要全量测试。
6. 合并、验收、归档完成后立即清理 worktree 与需求数据库（先备份需保留的数据到 `.local/archives/`）。

## 6. 强制闭环步骤

| 步骤 | 时机 | 产物 | 缺失后果 |
|---|---|---|---|
| 执行反省（3~8 行量化） | 每个 Task 提交前 | 写在 `任务规划.md` 该任务小节 | 不得提交 |
| 种子数据评估 | 归档前 | 写在 `需求说明.md` 或交付记录 | 不得标记完成 |
| 浏览器验收截图 | 涉及 UI 的实现后 | `验收截图/` + 验收记录 | 保持「待验收」 |
| 过程复盘 | 需求归档后 | `过程复盘.md`（模板见 skill assets） | 不得关闭交付 |
| 会话交接 | 交付流程全部结束且建议换会话时 | `docs/开发记录/交接-*.md` | 不得声称「全部完成」 |
| 错题本 | 任何违规/错误假设/构建问题 | [specs/错题本.md](specs/错题本.md) | 同类问题复发 |

## 7. 技能路由（该用哪个 Skill）

| 场景 | Skill |
|---|---|
| 从零启动 / 需求模糊 | `project-requirements-clarification` → `project-product-overview` |
| 新功能从想法到代码 | `feature-requirements-clarification` → `feature-tech-design` → `feature-task-planning` → `feature-implementation` |
| 已交付功能要改 | `feature-evolution` |
| 行为与规格不符 | `bugfix-workflow` |
| 全流程交付纪律 | `spec-driven-delivery`（本项目的流程骨架） |
| 需要 DSH 自身知识 / 插件 | `dsh-doc`、`official-plugins` |

## 8. 文档事实单一来源

- 技术事实、术语、变量表 → `PROJECT-CONTEXT.md`（不要在别处复制）
- 目录与依赖方向 → `项目结构.md`
- 编码/提交/测试规则 → `开发规范.md`
- 阶段边界 → `GUARDRAILS.md`
- 规格与 AC 规则 → `规格创建规范.md`
- 需求状态 → `features/index.md`（必须与真实证据一致）

## 9. 红线（违反即返工）

1. 没有项目上下文不编码；业务规则、协议、版本、权限不明先问，**禁止臆测**。
2. 不在需求阶段写代码，不在设计阶段直接实现，不跳过任务规划。
3. 没有失败的测试不写实现；测试通过 ≠ 验收完成。
4. 涉及 UI 必须有真实浏览器截图证据，缺证据不得标记完成。
5. 只做任务直接要求的最小改动；未经确认不引入依赖（见开发规范 §11.2）。
6. 密钥、连接串、仓库凭据、模型 Key 不得进入代码/配置/日志/提交。
7. 提交前只暂存本任务文件；不 force 删除 worktree，不用 `--force` 绕过门禁。
8. 需求变更走变更流程，Bug 走 Bug 流程，两者不混用。
9. 证据包 / 升级包格式变更必须向后兼容，并同步更新协议文档与测试。
10. 升级脚本、回滚脚本必须在受限权限下执行，且回滚脚本强制存在。
