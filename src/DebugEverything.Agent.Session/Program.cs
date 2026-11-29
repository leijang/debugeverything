// Windows 交互会话内辅助程序。由开机自启在用户会话中运行，通过命名管道接受 Agent 的截图请求。
// 目录约定与调用协议在 F008（本地报障 Web UI + 截图/录屏）规格中定义。
Console.WriteLine("DebugEverything.Agent.Session: 会话内辅助程序（占位，尚未实现截图管道）。");
Console.WriteLine("此程序必须运行在交互式用户会话中；Windows 服务位于 Session 0，无法截取用户桌面。");
