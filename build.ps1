#!/usr/bin/env pwsh
# 一键构建 + 测试。CI 与本地使用同一参数，避免「本地能过、CI 不过」。
# 为什么不并行：受限环境（禁止多进程命名管道）下 MSBuild 多节点会静默失败，单节点是确定性选择。
# 为什么不用 dotnet test：见 tools/test.ps1 顶部说明（xUnit v3 + MTP，直接跑测试可执行）。
[CmdletBinding()]
param(
    [switch]$Release,
    [switch]$SkipTests
)

$ErrorActionPreference = 'Stop'
$configuration = if ($Release) { 'Release' } else { 'Debug' }
$root = $PSScriptRoot

Write-Host "== 构建 ($configuration) ==" -ForegroundColor Cyan
dotnet build "$root/DebugEverything.slnx" -c $configuration -m:1
if ($LASTEXITCODE -ne 0) { throw "构建失败（exit $LASTEXITCODE）" }

if (-not $SkipTests) {
    Write-Host '== 测试 ==' -ForegroundColor Cyan
    & (Join-Path $root 'tools/test.ps1') -SkipBuild
    if ($LASTEXITCODE -ne 0) { throw "测试失败（exit $LASTEXITCODE）" }
}

Write-Host '== 完成 ==' -ForegroundColor Green
