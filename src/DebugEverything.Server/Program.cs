using Serilog;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .WriteTo.Console());

    builder.Services.AddOpenApi();
    builder.Services.AddHealthChecks();

    // 管理台：Blazor Server 组件库（DebugEverything.Console），与 API 同进程
    builder.Services.AddRazorComponents()
        .AddInteractiveServerComponents();

    var app = builder.Build();

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
    }

    app.UseSerilogRequestLogging();

    // 健康检查：部署编排与管理台探活共用
    app.MapHealthChecks("/health");

    // 冒烟端点：初始化阶段用于验证「进程能起、路由能通」
    app.MapGet("/api/v1/ping", () => Results.Ok(new
    {
        status = "ok",
        service = "debugeverything-server",
        timeUtc = DateTimeOffset.UtcNow,
    }));

    // 前端静态资源（RCL 的 wwwroot 与本地 wwwroot）
    app.UseStaticFiles();

    // Blazor Server：组件交互走 SignalR；antiforgery 是交互式渲染的前提
    app.UseAntiforgery();
    app.MapRazorComponents<DebugEverything.Console.App>()
        .AddInteractiveServerRenderMode();

    await app.RunAsync();
}
catch (Exception ex)
{
    Log.Fatal(ex, "DebugEverything.Server 启动失败");
    throw;
}
finally
{
    await Log.CloseAndFlushAsync();
}
