#!/usr/bin/env pwsh
# 运行全部测试项目。
#
# 为什么不用 `dotnet test`：
#   测试项目已迁到 xUnit v3 + Microsoft.Testing.Platform。`dotnet test` 的新体验要通过命名管道
#   与测试进程通信，在某些受限环境（本机就是）会被拒绝；直接运行测试可执行文件则完全进程内，稳定。
#   CI 里两种方式都可以，但为了「本地与 CI 同口径」，统一走本脚本。
param(
    [string]$Filter = '',
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

$projects = @(
    'tests/DebugHelper.Contracts.Tests/DebugHelper.Contracts.Tests.csproj',
    'tests/DebugHelper.Domain.Tests/DebugHelper.Domain.Tests.csproj',
    'tests/DebugHelper.Application.Tests/DebugHelper.Application.Tests.csproj',
    'tests/DebugHelper.Agent.Tests/DebugHelper.Agent.Tests.csproj',
    'tests/DebugHelper.Server.Tests/DebugHelper.Server.Tests.csproj',
    'tests/DebugHelper.E2E/DebugHelper.E2E.csproj'
)

if (-not $SkipBuild) {
    Write-Host '== 构建测试项目 ==' -ForegroundColor Cyan
    dotnet build (Join-Path $root 'DebugHelper.slnx') -c Debug -m:1 | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "构建失败（exit $LASTEXITCODE）" }
}

$failed = @()
foreach ($rel in $projects) {
    $proj = Join-Path $root $rel
    if (-not (Test-Path $proj)) { continue }
    Write-Host "== $([System.IO.Path]::GetFileNameWithoutExtension($proj)) ==" -ForegroundColor Cyan
    $args = @('run', '--project', $proj, '--no-build', '--configuration', 'Debug')
    if ($Filter) { $args += @('--', '--filter', $Filter) }
    & dotnet @args | Out-Host
    if ($LASTEXITCODE -ne 0) { $failed += $rel }
}

if ($failed.Count -gt 0) {
    Write-Host "测试失败：$($failed -join ', ')" -ForegroundColor Red
    exit 1
}

Write-Host '== 全部测试通过 ==' -ForegroundColor Green
