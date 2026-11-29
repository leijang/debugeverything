#!/usr/bin/env pwsh
# 推送 Gitee（gitee.com:codeness/debugeverything.git）。
#
# 为什么需要这个脚本而不是直接 git push：
#   1. 本机受限环境里 HTTPS 走 schannel 会报 SEC_E_NO_CREDENTIALS（TLS 层拿不到凭证）；
#   2. Git for Windows 自带的 MSYS 程序（sh.exe / usr/bin/ssh.exe）在本环境无法创建信号管道，
#      而 git 执行 core.sshCommand 时要经过 sh，所以必须让 git 直接调用系统的原生 OpenSSH；
#   3. 原生 OpenSSH 读取的是 $HOME/.ssh/known_hosts，所以把 HOME 指到工作区内，不改用户目录。
#
# 普通终端（无上述限制）里直接 `git push` 即可，本脚本只是兜底。
param(
    [string]$Branch = 'main'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

# 1) HOME 指向工作区，避免写入用户目录（受限环境会拒绝）
$env:HOME = Join-Path $root '.local\home'
$homeSsh = Join-Path $env:HOME '.ssh'
New-Item -ItemType Directory -Force -Path $homeSsh | Out-Null

# 2) 保留用户全局 git 配置（HOME 改了就找不到 ~/.gitconfig）
if (Test-Path (Join-Path $env:USERPROFILE '.gitconfig')) {
    $env:GIT_CONFIG_GLOBAL = Join-Path $env:USERPROFILE '.gitconfig'
}

# 3) 首次运行时抓取 gitee 主机指纹
$knownHosts = Join-Path $homeSsh 'known_hosts'
if (-not (Test-Path $knownHosts)) {
    ssh-keyscan -t ed25519 gitee.com 2>$null | Set-Content -Path $knownHosts -Encoding utf8
}

# 4) 让 git 直接调用原生 OpenSSH（不经过 sh）
$env:GIT_SSH = 'C:/Windows/System32/OpenSSH/ssh.exe'

Push-Location $root
try {
    git push -u origin $Branch
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
