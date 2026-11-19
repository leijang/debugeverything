# DebugHelper

> 多现场部署软件的「故障取证 → 云端复现 → 修复 → 发布 → 回滚」闭环平台。
> 开源（Apache-2.0）、企业自行部署，**不做 SaaS**。

## 它解决什么

现场部署了几十套程序，出了问题只能打电话、远程连、靠经验猜、改完挨个现场发版。
DebugHelper 把这条链路变成：

```
现场异常/用户报障 → 现场 Agent 自动取证并上传
  → 云侧 Agent 凭源码开 worktree 复现、定位、修复、出包
  → 人（或策略）确认 → 灰度发布 → 现场 Agent 升级、健康检查、失败回滚
```

## 当前状态

**初始化阶段**：规格体系与解决方案骨架已就绪，业务功能尚未开始（M1 未启动）。
需求与计划见 [specs/开发路线图.md](specs/开发路线图.md)。

## 技术基座

.NET 10（LTS）+ ASP.NET Core + EF Core/PostgreSQL + **Blazor Server**（管理台，与后端同进程）。
现场 Agent 与云侧服务同一套语言；Agent 自包含发布，现场无需装运行时。
详见 [specs/技术栈.md](specs/技术栈.md)。

## 环境要求

| 依赖 | 版本 | 说明 |
|---|---|---|
| .NET SDK | 10.0.x | `global.json` 已锁定 |
| PostgreSQL | 16 | 开发期可用 `deploy/docker-compose.yml` |
| git | 2.x | 云侧 Agent 需要 `git` CLI |

## 快速开始

```bash
# 1. 数据库（可选，用容器起一个本地实例）
docker compose -f deploy/docker-compose.yml up -d postgres

# 2. 后端
dotnet build DebugHelper.slnx -c Debug -m:1
dotnet run --project src/DebugHelper.Server      # http://localhost:5080

# 3. 服务端 + 管理台（同一进程）
dotnet run --project src/DebugHelper.Server      # 管理台 http://localhost:5080/
```

健康检查：`GET /health`；冒烟：`GET /api/v1/ping`。

> 受限环境（例如禁止多进程命名管道的沙箱）里请给 MSBuild 加 `-m:1`，
> 否则多节点构建会静默失败；`build.ps1` 已默认单节点。

## 目录

```
specs/            项目定义与需求规格（先读 AGENTS.md）
docs/             过程记录、架构决策、接入指南
src/              .NET 解决方案（Contracts/Domain/Application/Infrastructure/Server/Console/CloudAgent/Agent/Agent.Desktop/Agent.Session）
tests/            单元与集成测试
samples/SampleApp 被监控的示例程序
deploy/           docker-compose 与安装脚本
```

## 文档地图

| 文档 | 内容 |
|---|---|
| [AGENTS.md](AGENTS.md) | 协作与交付流程总入口（必读） |
| [specs/产品概述.md](specs/产品概述.md) | 愿景、板块、用户、场景、验收标准 |
| [specs/开发路线图.md](specs/开发路线图.md) | 里程碑与功能编号 |
| [specs/技术栈.md](specs/技术栈.md) | 选型、协议、风险 |
| [specs/项目结构.md](specs/项目结构.md) | 目录与依赖方向 |
| [specs/开发规范.md](specs/开发规范.md) | 编码、测试、Git、AI 协作 |
| [specs/features/index.md](specs/features/index.md) | 需求规格索引 |

## 许可

[Apache License 2.0](LICENSE)。
