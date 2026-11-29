#!/usr/bin/env bash
# 一键构建 + 测试（与 build.ps1 同口径）。
# 单节点：受限环境下 MSBuild 多节点会静默失败。
set -euo pipefail

CONFIG="${1:-Debug}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "== 构建 ($CONFIG) =="
dotnet build "$ROOT/DebugEverything.slnx" -c "$CONFIG" -m:1

echo "== 测试 =="
dotnet test "$ROOT/DebugEverything.slnx" -c "$CONFIG" -m:1 --no-build

echo "== 完成 =="
