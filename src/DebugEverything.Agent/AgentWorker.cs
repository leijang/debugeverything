namespace DebugEverything.Agent;

/// <summary>
/// 现场 Agent 的宿主循环占位。真正的采集/上报逻辑在 M1 按 F003 起的规格实现。
/// </summary>
internal sealed partial class AgentWorker(ILogger<AgentWorker> logger) : BackgroundService
{
    private static readonly string AgentVersion =
        typeof(AgentWorker).Assembly.GetName().Version?.ToString() ?? "dev";

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        LogStarted(logger, AgentVersion);

        // 占位：保持进程存活，等待后续接入心跳与任务循环
        await Task.Delay(Timeout.Infinite, stoppingToken).ConfigureAwait(false);
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "DebugEverything 现场 Agent 启动（版本 {Version}）")]
    private static partial void LogStarted(ILogger logger, string version);
}
