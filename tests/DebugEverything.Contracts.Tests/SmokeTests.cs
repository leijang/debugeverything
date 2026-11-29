namespace DebugEverything.Contracts.Tests;

/// <summary>环境冒烟：确认 xUnit v3 + MTP 能在本机进程内跑起来（不依赖 vstest testhost）。</summary>
public class SmokeTests
{
    [Fact]
    public void Runner_Works_InProcess()
    {
        Assert.True(true);
    }
}
