#!/bin/bash

###############################################################################
# mkcert 安装和配置脚本
#
# 用途：安装 mkcert 并生成本地信任的 SSL 证书
# 使用：./scripts/setup-mkcert.sh [输出目录]
#
# 示例：
#   ./scripts/setup-mkcert.sh                # 使用默认目录
#   ./scripts/setup-mkcert.sh src/ssl/local  # 指定输出目录
###############################################################################

set -e

# 默认配置
DEFAULT_OUTPUT_DIR="src/ssl/local"
OUTPUT_DIR="${1:-$DEFAULT_OUTPUT_DIR}"
CERT_FILE="$OUTPUT_DIR/cert.pem"
KEY_FILE="$OUTPUT_DIR/key.pem"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "=========================================="
echo "  mkcert 安装和配置脚本"
echo "=========================================="
echo ""

# 检查 mkcert 是否已安装
if command -v mkcert &> /dev/null; then
    echo -e "${GREEN}✓ mkcert 已安装${NC}"
    mkcert -version
    echo ""
else
    echo -e "${YELLOW}⚠️  mkcert 未安装${NC}"
    echo ""
    echo "请根据您的操作系统安装 mkcert："
    echo ""
    echo -e "${BLUE}macOS:${NC}"
    echo "  brew install mkcert"
    echo "  brew install nss  # 如果使用 Firefox"
    echo ""
    echo -e "${BLUE}Windows (使用 Chocolatey):${NC}"
    echo "  choco install mkcert"
    echo ""
    echo -e "${BLUE}Windows (使用 Scoop):${NC}"
    echo "  scoop bucket add extras"
    echo "  scoop install mkcert"
    echo ""
    echo -e "${BLUE}Linux (Ubuntu/Debian):${NC}"
    echo "  sudo apt install libnss3-tools"
    echo "  curl -JLO \"https://dl.filippo.io/mkcert/latest?for=linux/amd64\""
    echo "  chmod +x mkcert-v*-linux-amd64"
    echo "  sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert"
    echo ""
    echo -e "${BLUE}Linux (Arch):${NC}"
    echo "  sudo pacman -S mkcert"
    echo ""
    echo "更多信息：https://github.com/FiloSottile/mkcert"
    echo ""

    read -p "是否尝试自动安装？(y/N) " -n 1 -r
    echo ""

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # 尝试自动安装
        if [[ "$OSTYPE" == "darwin"* ]]; then
            # macOS
            if command -v brew &> /dev/null; then
                echo "使用 Homebrew 安装 mkcert..."
                brew install mkcert
                brew install nss
            else
                echo -e "${RED}❌ 未找到 Homebrew，请手动安装 mkcert${NC}"
                exit 1
            fi
        elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
            # Linux
            echo "下载 mkcert..."
            curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64"
            chmod +x mkcert-v*-linux-amd64
            sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert
            echo -e "${GREEN}✓ mkcert 安装成功${NC}"
        else
            echo -e "${RED}❌ 不支持的操作系统，请手动安装 mkcert${NC}"
            exit 1
        fi
    else
        echo "请手动安装 mkcert 后重新运行此脚本"
        exit 0
    fi
fi

# 安装本地 CA
echo "正在安装本地 CA..."
mkcert -install
echo ""

# 创建输出目录
if [ ! -d "$OUTPUT_DIR" ]; then
    echo "创建输出目录: $OUTPUT_DIR"
    mkdir -p "$OUTPUT_DIR"
fi

# 检查证书是否已存在
if [ -f "$CERT_FILE" ] || [ -f "$KEY_FILE" ]; then
    echo -e "${YELLOW}⚠️  警告：证书文件已存在${NC}"
    echo "  证书: $CERT_FILE"
    echo "  私钥: $KEY_FILE"
    echo ""
    read -p "是否覆盖现有证书？(y/N) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "操作已取消"
        exit 0
    fi
fi

# 生成证书
echo "正在生成 localhost 证书..."
mkcert -key-file "$KEY_FILE" -cert-file "$CERT_FILE" localhost 127.0.0.1 ::1

# 检查生成结果
if [ -f "$CERT_FILE" ] && [ -f "$KEY_FILE" ]; then
    echo ""
    echo -e "${GREEN}✓ 证书生成成功！${NC}"
    echo ""
    echo "证书文件:"
    echo "  证书: $CERT_FILE"
    echo "  私钥: $KEY_FILE"
    echo ""

    # 设置私钥文件权限（仅 Linux/Mac）
    if [[ "$OSTYPE" != "msys" && "$OSTYPE" != "win32" ]]; then
        chmod 600 "$KEY_FILE"
        echo -e "${GREEN}✓ 私钥文件权限已设置为 600${NC}"
        echo ""
    fi

    echo -e "${GREEN}✓ 本地浏览器现在会信任此证书${NC}"
    echo ""
    echo "配置方法："
    echo "在 .env 文件中添加："
    echo "  ENABLE_HTTPS=true"
    echo "  SSL_CERT_PATH=$CERT_FILE"
    echo "  SSL_KEY_PATH=$KEY_FILE"
    echo ""

    echo -e "${BLUE}移动设备配置：${NC}"
    echo "如需在移动设备上信任此证书："
    echo "1. 找到 CA 证书位置："
    echo "   mkcert -CAROOT"
    echo "2. 将 rootCA.pem 传输到移动设备"
    echo "3. 在设备上安装该证书"
    echo ""

    echo -e "${YELLOW}⚠️  注意：${NC}"
    echo "mkcert 证书仅在本地设备上受信任"
    echo "小程序真机测试仍需使用 ngrok 或真实域名证书"
    echo ""
else
    echo -e "${RED}❌ 证书生成失败${NC}"
    exit 1
fi
