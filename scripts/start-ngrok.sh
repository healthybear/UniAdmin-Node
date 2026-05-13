#!/bin/bash

###############################################################################
# ngrok 启动脚本
#
# 用途：启动 ngrok 内网穿透，用于小程序真机测试
# 使用：./scripts/start-ngrok.sh [端口]
#
# 示例：
#   ./scripts/start-ngrok.sh       # 使用默认端口 3000
#   ./scripts/start-ngrok.sh 3443  # 指定端口 3443
###############################################################################

set -e

# 默认配置
DEFAULT_PORT=3000
PORT="${1:-$DEFAULT_PORT}"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "=========================================="
echo "  ngrok 启动脚本"
echo "=========================================="
echo ""

# 检查 ngrok 是否已安装
if ! command -v ngrok &> /dev/null; then
    echo -e "${RED}❌ 错误：未找到 ngrok 命令${NC}"
    echo ""
    echo "请先安装 ngrok："
    echo ""
    echo -e "${BLUE}方法 1：官方网站下载${NC}"
    echo "  1. 访问 https://ngrok.com/download"
    echo "  2. 下载适合您操作系统的版本"
    echo "  3. 解压并将 ngrok 添加到 PATH"
    echo ""
    echo -e "${BLUE}方法 2：包管理器安装${NC}"
    echo "  macOS:   brew install ngrok/ngrok/ngrok"
    echo "  Windows: choco install ngrok"
    echo "  Linux:   snap install ngrok"
    echo ""
    echo -e "${BLUE}方法 3：npm 全局安装${NC}"
    echo "  npm install -g ngrok"
    echo ""
    echo "安装后需要配置 authtoken："
    echo "  1. 注册账号：https://dashboard.ngrok.com/signup"
    echo "  2. 获取 authtoken：https://dashboard.ngrok.com/get-started/your-authtoken"
    echo "  3. 配置 token：ngrok config add-authtoken <your-token>"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ ngrok 已安装${NC}"
ngrok version
echo ""

# 检查 authtoken 是否已配置
if ! ngrok config check &> /dev/null; then
    echo -e "${YELLOW}⚠️  警告：ngrok authtoken 未配置${NC}"
    echo ""
    echo "请先配置 authtoken："
    echo "  1. 注册账号：https://dashboard.ngrok.com/signup"
    echo "  2. 获取 authtoken：https://dashboard.ngrok.com/get-started/your-authtoken"
    echo "  3. 运行命令：ngrok config add-authtoken <your-token>"
    echo ""
    read -p "是否继续？(y/N) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
fi

# 启动 ngrok
echo "正在启动 ngrok..."
echo "  本地端口: $PORT"
echo "  协议: http"
echo ""
echo -e "${YELLOW}⚠️  注意事项：${NC}"
echo "1. ngrok 免费版每次启动域名会变化"
echo "2. 需要在小程序后台配置新的服务器域名"
echo "3. 按 Ctrl+C 停止 ngrok"
echo ""
echo -e "${BLUE}启动后请：${NC}"
echo "1. 复制 ngrok 提供的 HTTPS URL"
echo "2. 更新 .env.ngrok 中的 PUBLIC_URL"
echo "3. 在小程序开发者工具中配置该域名"
echo ""
echo "=========================================="
echo ""

# 启动 ngrok
ngrok http "$PORT"
