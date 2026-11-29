# 项目上下文（PROJECT-CONTEXT）

> 本文件是项目的**事实基线**。任何人（人或 AI）在本仓库动手之前必须先读它。
> 事实变更时同步更新本文件；不要在别处复制同一份事实。

## 1. 项目身份

| 项 | 值 |
|---|---|
| 项目名 | DebugEverything |
| 一句话定位 | 多现场部署软件的「故障取证 → 云端复现 → 修复 → 发布 → 回滚」闭环平台 |
| 形态 | **开源、企业自行部署**的软件产品（Apache-2.0），**不做 SaaS、不做商业版** |
| 规模目标 | 数十个现场，每现场 1~3 个被监控程序 |
| 当前阶段 | 初始化（脚手架阶段，尚无功能代码） |

## 2. 产品目标（已确认）

现场程序出问题（崩溃、异常日志、用户报障）时，由**现场 Agent** 自动取证并上传，
**云侧 Agent** 凭源码复现问题、定位根因、提交修复、产出升级包，经人工或策略确认后，
**现场 Agent** 拉包升级、健康检查、失败回滚，并提醒现场用户。

核心信念：把「现场报障 → 人工远程 → 猜问题 → 改代码 → 挨个现场发版」这条靠人扛的链路，
压成一条可审计、可回滚的自动流水线。人只保留「审核 / 放行」。

完整需求见 [产品概述](产品概述.md)；交付纪律见 [GUARDRAILS](GUARDRAILS.md)。

## 3. 已锁定的产品决策

| 维度 | 决策 | 来源 |
|---|---|---|
| 产品形态 | 企业内部自部署的开源程序，非 SaaS、不考虑商业化 | 需求澄清 |
| 接入方式 | 旁路采集保底 + SDK 增强双轨；现场指定程序目录，Agent 自动分析 | 需求澄清 |
| 操作系统 | Windows 与 Linux 双向支持 | 需求澄清 |
| 目标程序形态 | **WindowsUI 与 WebUI 两种模式**；模式是「程序（App）」的属性，同一现场可混合存在 | 需求澄清 |
| 现场程序数据库 | 接入契约 v1 **只支持 SQLite**（文件型快照）；其他数据库类型保留扩展位，v1 不实现 | 需求澄清 |
| 现场网络 | 可直连公网，Agent 直接上传 | 需求澄清 |
| 数据边界 | 原始数据（日志/DB 快照/截图/转储/状态）全量上传，**本地不做脱敏** | 需求澄清 |
| AI 能力 | 依赖公有云大模型 API（OpenAI 兼容 / Anthropic），私有化部署需可出外网 | 需求澄清 |
| 版本策略 | 精准回补：按现场上报的 commit/tag 拉修复分支，只发给同版本现场；映射缺失时人工指定 | 需求澄清 |
| 自动化 | 全自动能力，但按「现场 × 程序 × 严重级别」逐段可配置自动/人工；健康检查 + 回滚窗口强制开启 | 需求澄清 |
| 升级方式 | 平台定义标准升级包（zip + manifest），Agent 编排执行/健康检查/回滚 | 需求澄清 |
| 确认入口 | Web 管理台 | 需求澄清 |

## 4. 技术事实

| 项 | 值 |
|---|---|
| 技术基座 | **.NET 10（LTS）+ C# 14**，同一套语言覆盖云侧与现场 Agent（2026-11-19 确认） |
| 框架策略 | **不使用 ABP**；使用原生 ASP.NET Core + EF Core，避免开源使用者被重型框架版本绑定 |
| 云侧后端 | ASP.NET Core（Web API 控制器）+ EF Core 10 + Npgsql |
| 数据库 | PostgreSQL 16 |
| 后台任务 | Hangfire（PostgreSQL 存储），承载取证调度、复现/修复作业、通知重试 |
| 实时推送 | SignalR（复现过程日志、任务进度） |
| 前端 | **Blazor Server**（Razor 组件，与后端同进程）+ Ant Design Blazor |
| 现场 Agent | .NET 10 Worker Service，自包含单文件发布（win-x64 / linux-x64 / linux-arm64） |
| 现场 Agent UI | 本地 Kestrel 只监听 127.0.0.1，带访问令牌 |
| 对象存储 | 本地磁盘目录为默认；S3 兼容（MinIO）为可选项 |
| Git 操作 | 调用 `git` CLI（worktree / clone / commit），不引 LibGit2Sharp（其 worktree 支持不足） |
| 日志 | Serilog（结构化，JSON 落盘 + 控制台） |
| 测试 | xUnit + 集成测试用 Testcontainers（PostgreSQL）；管理台用 bUnit；浏览器验收用 Playwright |
| 部署 | 云侧 Docker Compose 优先 + 裸机安装脚本（Windows/Linux 服务） |
| 开源协议 | Apache-2.0 |

### 4.1 由此派生的硬约束

1. **云端复现需要 Windows 执行环境**：Windows 桌面程序无法装进 Linux 容器。复现执行被抽象为
   **Runner（执行节点）**：Linux Runner 跑容器，Windows Runner 跑宿主进程/Windows 沙箱。详见技术栈文档。
2. **截图必须来自交互会话**：Windows 服务运行在 Session 0，无法截取用户桌面。
   截图由随 Agent 安装的「会话内辅助程序」采集（开机自启，托盘常驻）。
3. **构建依赖必须在云侧机器就位**：云侧 Runner 需要目标项目的 SDK/运行时/构建工具，无法对任意技术栈开箱即用。
   第一版只承诺 .NET / Java / Node / Python / Go 五类，其余靠自定义脚本。
4. **不接受**：K8s 作为必需依赖、云厂商专有服务、任何形式的 SaaS 多租户。

## 5. 项目变量表

> 各 `speceverything-*` skill 引用的项目级变量，本表是唯一来源。

| 占位符 | 本项目取值 |
|---|---|
| `{{目标集成分支}}` | `develop`（生产发布分支为 `main`，仅按需由 `develop → main` 发布） |
| `{{worktree 路径与分支命名}}` | `.agents/worktrees/<需求编号>-<中文主题>/`（分支名 = 目录名；详见 [规格创建规范](规格创建规范.md) §3.3） |
| `{{构建命令}}` | `dotnet build DebugEverything.slnx -c Debug` |
| `{{测试命令}}` | `pwsh ./tools/test.ps1`（逐项目 `dotnet run`，xUnit v3 + MTP；不用 `dotnet test`） |
| `{{宿主启动方式}}` | `dotnet run --project src/DebugEverything.Server`（默认 http://localhost:5080，管理台在 `/`，API 在 `/api/v1`）；整套 `docker compose -f deploy/docker-compose.yml up` |
| `{{框架文档路径}}` | 见「权威文档入口」 |
| `{{需求数据库隔离方式}}` | 每个需求一个 PostgreSQL 数据库 `debugeverything_feat_<需求编号>`，连接串走环境变量 `DEBUGEVERYTHING_DB_CONNECTION`（开发期用 `dotnet user-secrets`），禁止写进仓库 |
| `{{归档目录}}` | `.local/archives/`（已进 .gitignore） |

## 6. 术语表

| 术语 | 含义 |
|---|---|
| 现场（Site） | 一套运行环境（一个客户工厂 / 一个机房），是一个 Agent 实例的归属单元 |
| 程序（App） | 被监控的现场程序单元，有独立目录、版本、启动方式与升级脚本 |
| 现场 Agent（Site Agent） | 装在现场机器上的常驻服务：发现异常、采集证据、执行升级与回滚 |
| 云侧 Agent（Cloud Agent） | 跑在云侧的作业执行器：拉源码、开 worktree、复现、修复、提交、构建升级包 |
| Runner（执行节点） | 实际执行复现/构建的机器抽象（Linux Runner / Windows Runner），Cloud Agent 向它派活 |
| 证据包（Evidence Bundle） | 现场采集产物的统一封装：`tar.zst` + `manifest.json`，含哈希与采集元数据 |
| 升级包（Release Bundle） | 平台定义的可发布单元：`zip` + `manifest.json`，含安装/健康检查/回滚脚本 |
| 问题工单（Incident） | 一次故障从上报到关闭的全生命周期记录 |
| 版本映射（Version Map） | 「程序 + 版本/commit → 源码分支 / 升级包」的映射关系，可人工修正 |
| 自动化等级（Autonomy Policy） | 按现场 × 程序 × 严重级别配置的逐段自动/人工策略 |

## 7. 权威文档入口

| 文档 | 用途 |
|---|---|
| [AGENTS.md](../AGENTS.md) | AI 与人类的协作总入口、强制流程 |
| [产品概述](产品概述.md) | 愿景、板块、用户、场景、验收 |
| [开发路线图](开发路线图.md) | 功能编号、里程碑、开发顺序 |
| [技术栈](技术栈.md) | 选型与理由、禁选清单 |
| [项目结构](项目结构.md) | 目录骨架与依赖方向 |
| [全局系统架构](design/架构.md) | 全局 Mermaid 架构图、模块职责与依赖方向（唯一事实源） |
| [两个 Agent 的技术方案](../docs/架构/两个Agent的技术方案.md) | 现场/云侧 Agent 的进程模型、协作边界与难点解法 |
| [开发规范](开发规范.md) | 编码、测试、Git、AI 协作规则 |
| [规格创建规范](规格创建规范.md) | 规格目录、AC 编号、worktree 命名、索引状态 |
| [编号登记册](编号登记册.md) | 领号制（F00X/CR/BUG/AC）与发布互斥锁唯一登记处 |
| [GUARDRAILS](GUARDRAILS.md) | 十阶段边界与禁止越级 |
| [features/index](features/index.md) | 全部需求规格索引与状态（固定五列） |
| [错题本](错题本.md) | 已发生的违规、失效模式与预防措施（尾部追加） |

### 外部框架文档

- .NET 10：https://learn.microsoft.com/zh-cn/dotnet/
- ASP.NET Core：https://learn.microsoft.com/zh-cn/aspnet/core/
- EF Core：https://learn.microsoft.com/zh-cn/ef/core/
- Hangfire：https://docs.hangfire.io/
- Blazor：https://learn.microsoft.com/zh-cn/aspnet/core/blazor/
- Ant Design Blazor：https://antblazor.com/
- PostgreSQL 16：https://www.postgresql.org/docs/16/
- Apache-2.0：https://www.apache.org/licenses/LICENSE-2.0
