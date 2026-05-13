#!/bin/bash

###############################################################################
# 自签名证书生成脚本
#
# 用途：为本地开发生成自签名 SSL 证书
# 使用：./scripts/generate-cert.sh [输出目录] [有效期天数]
#
# 示例：
#   ./scripts/generate-cert.sh                    # 使用默认配置
#   ./scripts/generate-cert.sh src/ssl/local 365  # 指定目录和有效期
###############################################################################

set -e

# 默认配置
DEFAULT_OUTPUT_DIR="src/ssl/local"
DEFAULT_DAYS=365
DEFAULT_SUBJECT="/C=CN/ST=Guangdong/L=Shenzhen/O=Development/CN=localhost"

# 解析参数
OUTPUT_DIR="${1:-$DEFAULT_OUTPUT_DIR}"
DAYS="${2:-$DEFAULT_DAYS}"
CERT_FILE="$OUTPUT_DIR/cert.pem"
KEY_FILE="$OUTPUT_DIR/key.pem"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "  自签名证书生成脚本"
echo "=========================================="
echo ""

# 检查 openssl 是否安装
if ! command -v openssl &> /dev/null; then
    echo -e "${RED}❌ 错误：未找到 openssl 命令${NC}"
    echo "请先安装 OpenSSL："
    echo "  - macOS: brew install openssl"
    echo "  - Ubuntu/Debian: sudo apt-get install openssl"
    echo "  - Windows: 下载并安装 OpenSSL (https://slproweb.com/products/Win32OpenSSL.html)"
    exit 1
fi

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
echo "正在生成自签名证书..."
echo "  输出目录: $OUTPUT_DIR"
echo "  有效期: $DAYS 天"
echo "  主题: $DEFAULT_SUBJECT"
echo ""

openssl req -x509 \
    -newkey rsa:4096 \
    -keyout "$KEY_FILE" \
    -out "$CERT_FILE" \
    -days "$DAYS" \
    -nodes \
    -subj "$DEFAULT_SUBJECT" \
    -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:0.0.0.0"

# 检查生成结果
if [ -f "$CERT_FILE" ] && [ -f "$KEY_FILE" ]; then
    echo -e "${GREEN}✓ 证书生成成功！${NC}"
    echo ""
    echo "证书文件:"
    echo "  证书: $CERT_FILE"
    echo "  私钥: $KEY_FILE"
    echo ""

    # 显示证书信息
    echo "证书信息:"
    openssl x509 -in "$CERT_FILE" -noout -subject -dates
    echo ""

    # 设置私钥文件权限（仅 Linux/Mac）
    if [[ "$OSTYPE" != "msys" && "$OSTYPE" != "win32" ]]; then
        chmod 600 "$KEY_FILE"
        echo -e "${GREEN}✓ 私钥文件权限已设置为 600${NC}"
        echo ""
    fi

    echo -e "${YELLOW}⚠️  注意事项：${NC}"
    echo "1. 这是自签名证书，浏览器会显示安全警告"
    echo "2. 仅用于本地开发和测试"
    echo "3. 小程序真机无法使用自签名证书"
    echo "4. 如需浏览器信任，请使用 mkcert（运行 npm run cert:setup-mkcert）"
    echo ""
    echo "配置方法："
    echo "在 .env 文件中添加："
    echo "  ENABLE_HTTPS=true"
    echo "  SSL_CERT_PATH=$CERT_FILE"
    echo "  SSL_KEY_PATH=$KEY_FILE"
    echo ""
else
    echo -e "${RED}❌ 证书生成失败${NC}"
    exit 1
fi
