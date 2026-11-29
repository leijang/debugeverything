# DebugEverything

[![License](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![.NET](https://img.shields.io/badge/.NET-10.0%20LTS-512BD4.svg)](global.json)
[![UI](https://img.shields.io/badge/UI-Blazor%20Server-512BD4.svg)](specs/技术栈.md)
[![Database](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](deploy/docker-compose.yml)

> 多现场部署软件的**「故障取证 → 云端复现 → 修复 → 发布 → 回滚」**闭环平台。
> **开源（Apache-2.0）、企业自行部署，不做 SaaS、不做商业版。**

---

## 为什么做 DebugEverything

当一套软件部署在几十个客户现场时，传统排障高度依赖人力：打电话问现象、远程连桌面、凭经验猜原因、改完代码再挨个现场手动发版。

DebugEverything 将这条链路压缩为一条**可审计、可回滚的自动流水线**，人只需保留「审核与放行」：

```text
[自动发现 / 现场用户报障]
        │
        ▼
  现场 Agent（Site Agent）
  采集日志 / SQLite 快照 / 截图 / 进程与系统状态 → 封装证据包（tar.zst + manifest）→ 断点续传
        │
        ▼
  云侧服务端（Server + Console）
  建工单 → 版本映射（程序 + 版本/commit → 源码分支）→ 派发 Runner
        │
        ▼
  云侧 Agent（Cloud Agent + Runner）
  独立 git worktree 检出 → 还原复现 → LLM 根因分析 → 生成补丁并跑测试 → 产出标准升级包（zip + manifest）
        │
        ▼
  管理台审阅 / 策略放行 → 灰度发布 → 现场 Agent 升级 & 健康检查 → 通过全量 / 失败自动回滚
```

---

## 核心能力

| 模块 | 职责与特性 |
|---|---|
| **现场 Agent**（`DebugEverything.Agent`） | Windows 服务 / Linux systemd 常驻进程，自包含单文件发布（无需现场预装运行时）；旁路采集保底 + 可选 SDK 增强；支持本地 `127.0.0.1` 报障页、断网离线队列与断点续传、受限权限下的升级与强制回滚。 |
| **云侧 Agent + Runner**（`DebugEverything.CloudAgent`） | 按现场版本精准拉取修复分支（每个问题独立 `git worktree`）；通过 Linux Runner / Windows Runner 分别承载 WebUI 与 WindowsUI 复现；调用公有云大模型 API（OpenAI 兼容 / Anthropic）分析根因并生成可验证补丁，全流程留痕且支持预算上限控制。 |
| **管理控制台**（`DebugEverything.Console`） | Blazor Server 应用，与 `DebugEverything.Server` 同进程托管；提供现场与程序清单、工单流转、证据包浏览、版本映射、修复 diff 审阅、灰度发布与一键回滚、自动化等级策略配置（按「现场 × 程序 × 严重级别」逐段配置自动或人工）。 |
| **开放接入契约**（`DebugEverything.Contracts`） | 统一的程序接入清单、版本化且向后兼容的证据包（`tar.zst + manifest.json`）与升级包（`zip + manifest.json`）协议；同一现场可混合管理 **WebUI** 与 **WindowsUI** 两类程序。 |

> **部署边界说明**：平台支持完全内网自部署（不依赖 K8s 或云厂商专有服务），但 AI 根因分析与自动修复需调用公有云大模型 API，启用该能力时云侧需允许出外网。

---

## 当前状态与路线图

> 进度严格以 `specs/features/index.md` 中的真实交付与验收证据为准。

当前处于 **M1 进行中** 阶段：M0 工程基线（规格体系、15 项目解决方案骨架、Docker Compose 基线与服务端启动壳）已完成；`F002 接入契约与领域模型` 需求已确认，`F003 管理台 UI 设计基线` 规划中。

| 里程碑 | 目标版本 | 主题 | 关键出口 | 状态 |
|---|---|---|---|---|
| **M0** | — | 项目基线 | 规格体系 + 可构建骨架 + 部署基线 | 已完成 |
| **M1** | v0.1 | 证据闭环（WebUI） | 现场 WebUI 程序自动取证、上传、管理台可见与流转 | 进行中 |
| **M2** | v0.2 | 管理台 UI 设计基线 | 全量页面可点击高保真 HTML 原型与五态交互规范定稿 | 规划中 |
| **M3** | v0.5 | 自动闭环（WebUI） | 自动复现 → LLM 修复 → 灰度发布 → 失败回滚全链路跑通 | 未开始 |
| **M4** | v0.8 | WindowsUI 模式 | 桌面客户端取证与复现、同工单聚合端云证据、Windows 托盘控制台 | 未开始 |
| **M5** | v1.0 | 发行与分发 | Windows / Web 双通道独立安装包、校验和与兼容矩阵、官方下载站 | 未开始 |

详细规划见 [specs/开发路线图.md](specs/开发路线图.md) 与 [specs/features/index.md](specs/features/index.md)。

---

## 技术栈与架构

### 技术基座

| 层级 | 选型 | 说明 |
|---|---|---|
| 语言与运行时 | **.NET 10（LTS）+ C# 14** | 同一套语言覆盖服务端、云侧 Agent 与现场 Agent |
| 服务端 | **ASP.NET Core + EF Core + Npgsql** | 原生框架，不引入重型封装（如 ABP） |
| 管理台 | **Blazor Server + Ant Design Blazor** | 与服务端同进程发布，简化自部署运维 |
| 数据库与任务 | **PostgreSQL 16 + Hangfire + SignalR** | 持久化、后台作业调度与实时进度推送 |
| 现场 Agent | **.NET 10 Worker Service** | 自包含单文件（`win-x64` / `linux-x64` / `linux-arm64`） |
| 存储与日志 | **本地磁盘（默认）/ S3 兼容 + Serilog** | 结构化 JSON 日志；证据包与升级包可落本地或 MinIO |
| 测试 | **xUnit v3（MTP）+ Testcontainers + bUnit + Playwright** | 单元、集成、组件与浏览器端到端验证 |

完整选型理由与禁选清单见 [specs/技术栈.md](specs/技术栈.md)。

### 分层与依赖方向

```text
                ┌──────────────────┐
                │  Contracts       │  协议 DTO / manifest 模型（零业务依赖）
                └────────┬─────────┘
                         │
      ┌──────────────────┼──────────────────┐
      │                  │                  │
┌─────▼─────┐    ┌───────▼───────┐   ┌──────▼──────┐
│  Domain   │◄───│  Application  │───►│ Agent /     │
│ (领域模型) │    │  (用例编排)   │   │ CloudAgent  │
└─────▲─────┘    └───────▲───────┘   └──────┬──────┘
      │                  │                  │
      │           ┌──────┴───────┐          │
      └───────────│Infrastructure│◄─────────┘
                  │(EF/HTTP/文件)│
                  └──────▲───────┘
                         │
                  ┌──────┴──────┐      ┌──────────────────┐
                  │   Server    │◄─────│  Console         │
                  │ (API+Hub)   │ 引用 │  (Blazor 组件库)  │
                  └─────────────┘      └──────────────────┘
```

---

## 快速开始

### 环境要求

| 依赖 | 版本 | 说明 |
|---|---|---|
| .NET SDK | `10.0.x` | 由 [global.json](global.json) 锁定（当前 `10.0.404`） |
| PostgreSQL | `16` | 开发期可直接用 Docker Compose 启动 |
| Git | `2.x` | 云侧 Agent 依赖 `git` CLI（worktree / clone / commit） |
| Docker / Compose | 可选 | 用于本地起数据库或一键部署服务端 |

### 1. 准备环境变量

```bash
cp .env.example .env
# 按需修改 .env 中的数据库连接串、存储路径及大模型 API 配置
# 注意：.env 已被 .gitignore 忽略，禁止提交真实密钥
```

完整环境变量清单见 [.env.example](.env.example)。

### 2. 本地开发构建与运行

```bash
# （可选）启动本地 PostgreSQL 16
docker compose -f deploy/docker-compose.yml up -d postgres

# 一键构建 + 运行全部测试（与 CI 同口径）
pwsh ./build.ps1          # Windows / PowerShell
# bash ./build.sh         # Linux / macOS

# 单独构建或测试
dotnet build DebugEverything.slnx -c Debug -m:1
pwsh ./tools/test.ps1

# 启动服务端与管理台（同进程，默认监听 http://localhost:5080）
dotnet run --project src/DebugEverything.Server
```

启动后可验证：

- 管理台：`http://localhost:5080/`
- 健康检查：`GET http://localhost:5080/health`
- 冒烟接口：`GET http://localhost:5080/api/v1/ping`

> **提示**：
> - 测试项目采用 **xUnit v3 + Microsoft.Testing.Platform**，请使用 `pwsh ./tools/test.ps1`（逐项目进程内运行），不要直接用 `dotnet test`。
> - 在禁止多进程命名管道的受限环境中，MSBuild 需加 `-m:1`；`build.ps1` 与 `tools/test.ps1` 已默认采用单节点构建。

### 3. Docker Compose 部署

```bash
# 启动 PostgreSQL + Server（管理台映射到宿主机 5080 端口）
docker compose -f deploy/docker-compose.yml up -d

# 如需同时启动云侧 Agent（默认关闭，通过 profile 启用）
docker compose -f deploy/docker-compose.yml --profile agent up -d
```

---

## 仓库目录

```text
DebugEverything/
├─ AGENTS.md                      # AI 与人类协作总入口（动手前必读）
├─ DebugEverything.slnx               # .NET 10 解决方案
├─ build.ps1 / build.sh           # 一键构建 + 测试脚本
├─ .env.example                   # 环境变量示例
├─ specs/                         # 项目定义、架构规范、需求规格与错题本
├─ docs/                          # 开发记录、架构方案、UI 原型与接入指南
├─ src/
│  ├─ DebugEverything.Contracts/      # 线协议 DTO、证据包/升级包 manifest 模型
│  ├─ DebugEverything.Domain/         # 领域实体、聚合与状态机
│  ├─ DebugEverything.Application/    # 用例编排与接口定义
│  ├─ DebugEverything.Infrastructure/ # EF Core、存储、Git CLI、LLM、通知与加密
│  ├─ DebugEverything.Server/         # Web API、SignalR Hub 与宿主组合根
│  ├─ DebugEverything.Console/        # Blazor Server 管理台组件库（RCL）
│  ├─ DebugEverything.CloudAgent/     # 云侧作业引擎与 Runner 调度
│  ├─ DebugEverything.Agent/          # 现场 Agent 常驻服务与采集/升级执行器
│  ├─ DebugEverything.Agent.Desktop/  # Windows 桌面托盘控制台（M4）
│  └─ DebugEverything.Agent.Session/  # Windows 会话内截图/录屏辅助进程（M4）
├─ tests/                         # 单元测试、集成测试与端到端测试
├─ samples/SampleApp/             # 被监控示例程序（用于接入文档与 E2E）
├─ deploy/                        # Dockerfile、docker-compose.yml 与安装脚本
└─ tools/                         # 测试与开发辅助脚本
```

---

## 文档地图

| 文档 | 内容 |
|---|---|
| [AGENTS.md](AGENTS.md) | 协作与交付流程总入口（人类与 AI 动手前必读） |
| [specs/PROJECT-CONTEXT.md](specs/PROJECT-CONTEXT.md) | 项目事实基线、产品决策、术语表与变量表 |
| [specs/产品概述.md](specs/产品概述.md) | 愿景、核心板块、目标用户、场景与验收标准 |
| [specs/开发路线图.md](specs/开发路线图.md) | M0–M5 里程碑、功能清单与依赖关系 |
| [specs/技术栈.md](specs/技术栈.md) | 技术选型、理由与禁选清单 |
| [specs/项目结构.md](specs/项目结构.md) | 目录骨架、分层依赖方向与放置/命名规则 |
| [specs/开发规范.md](specs/开发规范.md) | 编码规范、测试纪律、Git 提交与安全规范 |
| [specs/GUARDRAILS.md](specs/GUARDRAILS.md) | 各阶段准入/准出条件与禁止项 |
| [specs/features/index.md](specs/features/index.md) | 全部需求规格索引与当前状态 |
| [docs/架构/两个Agent的技术方案.md](docs/架构/两个Agent的技术方案.md) | 现场/云侧 Agent 进程模型、协作边界与难点解法 |

---

## 参与贡献

本项目遵循**规格驱动交付（Spec-Driven Delivery）**流程。在提交代码或文档前，请先阅读 [AGENTS.md](AGENTS.md) 与 [specs/开发规范.md](specs/开发规范.md)：

1. 需求变更走规格流程，Bug 走 Bug 流程，不跨阶段越级。
2. 每个需求在独立分支与 worktree 下开发，业务代码与测试代码分开提交。
3. 严禁将密钥、数据库连接串、仓库凭据或模型 API Key 提交到仓库。

---

## 开源协议

本项目基于 [Apache License 2.0](LICENSE) 开源。
