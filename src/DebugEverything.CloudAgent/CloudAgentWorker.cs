namespace DebugEverything.CloudAgent;

/// <summary>
/// 云侧作业引擎的宿主循环占位。复现/修复/出包能力在 M2 按 F011 起的规格实现。
/// </summary>
internal sealed partial class CloudAgentWorker(ILogger<CloudAgentWorker> logger) : BackgroundService
{
    private static readonly string AgentVersion =
        typeof(CloudAgentWorker).Assembly.GetName().Version?.ToString() ?? "dev";

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        LogStarted(logger, AgentVersion);

        await Task.Delay(Timeout.Infinite, stoppingToken).ConfigureAwait(false);
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "DebugEverything 云侧 Agent 启动（版本 {Version}）")]
    private static partial void LogStarted(ILogger logger, string version);
}
