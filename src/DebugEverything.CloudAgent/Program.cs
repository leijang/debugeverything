using DebugEverything.CloudAgent;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddHostedService<CloudAgentWorker>();

var host = builder.Build();

await host.RunAsync();
