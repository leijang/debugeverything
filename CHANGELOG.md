# 变更日志

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布]

### 变更
- 管理台前端由 React 19 + Vite 改为 **Blazor Server**（`src/DebugEverything.Console`，Razor 类库，与 Server 同进程）。
  移除 Node/pnpm/Vite/TypeScript 工具链，整套产品只需 .NET SDK。

### 新增
- 项目初始化：规格体系（specs/）、.NET 10 解决方案骨架、Docker Compose 部署基线、React 管理台骨架。
- 服务端健康检查 `/health` 与冒烟端点 `/api/v1/ping`，Serilog 请求日志。
- 现场 Agent 与云侧 Agent 的宿主进程骨架（仅启动日志，功能待 M1/M2）。

### 说明
- 初始化环境无法访问 NuGet 公网源，`Microsoft.Data.Sqlite`、`Microsoft.EntityFrameworkCore.Design`、
  `Serilog` 以外的若干依赖尚未引入，见 `docs/开发记录/初始化记录.md` 的遗留清单。
