using DebugEverything.Agent;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddHostedService<AgentWorker>();

var host = builder.Build();

await host.RunAsync();
