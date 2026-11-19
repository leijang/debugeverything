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
        service = "debughelper-server",
        timeUtc = DateTimeOffset.UtcNow,
    }));

    // 前端静态资源：web 构建产物由 scripts/ 拷入 wwwroot（M1 前端落地后启用）
    app.UseDefaultFiles();
    app.UseStaticFiles();

    await app.RunAsync();
}
catch (Exception ex)
{
    Log.Fatal(ex, "DebugHelper.Server 启动失败");
    throw;
}
finally
{
    await Log.CloseAndFlushAsync();
}
