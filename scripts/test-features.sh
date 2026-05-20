#!/bin/bash

# 功能测试脚本 - 测试 waisik 项目的社交互动和数据分析功能
# 使用方法: ./scripts/test-features.sh

BASE_URL="http://localhost:3000/api/v1/waisik"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "Waisik 功能测试"
echo "=========================================="
echo ""

# 测试函数
test_endpoint() {
    local method=$1
    local endpoint=$2
    local description=$3
    local data=$4

    echo -n "测试: $description ... "

    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" -H "Content-Type: application/json" -d "$data" "$BASE_URL$endpoint")
    fi

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')

    if [ "$http_code" = "200" ]; then
        echo -e "${GREEN}✓ 通过${NC} (HTTP $http_code)"
        echo "$body" | jq -C '.' 2>/dev/null || echo "$body"
    else
        echo -e "${RED}✗ 失败${NC} (HTTP $http_code)"
        echo "$body" | jq -C '.' 2>/dev/null || echo "$body"
    fi
    echo ""
}

# 1. 健康检查
echo "=========================================="
echo "1. 系统健康检查"
echo "=========================================="
test_endpoint "GET" "/../../health" "健康检查"

# 2. 搜索功能
echo "=========================================="
echo "2. 搜索功能"
echo "=========================================="
test_endpoint "GET" "/search?keyword=test" "综合搜索"
test_endpoint "GET" "/search?keyword=test&type=shop" "店铺搜索"
test_endpoint "GET" "/search?keyword=test&type=record" "探店记录搜索"
test_endpoint "GET" "/search?keyword=test&type=user" "用户搜索"
test_endpoint "GET" "/search/hot-keywords" "热门搜索关键词"

# 3. 探索功能
echo "=========================================="
echo "3. 探索功能"
echo "=========================================="
test_endpoint "GET" "/explore/feed?page=1&limit=10" "探索动态流"
test_endpoint "GET" "/explore/hot/shops?limit=10" "热门店铺"
test_endpoint "GET" "/explore/hot/records?limit=10" "热门探店记录"
test_endpoint "GET" "/explore/nearby/shops?latitude=23.1291&longitude=113.2644&radius=5000" "附近店铺"
test_endpoint "GET" "/explore/nearby/records?latitude=23.1291&longitude=113.2644&radius=5000" "附近探店记录"

# 4. 关注功能
echo "=========================================="
echo "4. 关注功能"
echo "=========================================="
test_endpoint "GET" "/follows/followers?page=1&limit=10" "粉丝列表"
test_endpoint "GET" "/follows/following?page=1&limit=10" "关注列表"

# 5. 通知功能（需要认证）
echo "=========================================="
echo "5. 通知功能"
echo "=========================================="
echo "跳过 - 需要用户认证"

# 6. 评论功能
echo "=========================================="
echo "6. 评论功能"
echo "=========================================="
test_endpoint "GET" "/comments?recordId=000000000000000000000001" "评论列表"
test_endpoint "GET" "/comments/replies?commentId=000000000000000000000001" "评论回复"

# 7. 举报功能（需要认证）
echo "=========================================="
echo "7. 举报功能"
echo "=========================================="
echo "跳过 - 需要用户认证"

# 8. 统计功能 - 平台统计
echo "=========================================="
echo "8. 平台统计"
echo "=========================================="
test_endpoint "GET" "/stats/platform/overview" "平台概览"
test_endpoint "GET" "/stats/platform/users" "用户统计"
test_endpoint "GET" "/stats/platform/shops" "店铺统计"
test_endpoint "GET" "/stats/platform/records" "探店记录统计"
test_endpoint "GET" "/stats/platform/categories" "分类统计"
test_endpoint "GET" "/stats/platform/growth" "增长趋势"

# 9. 统计功能 - 用户统计
echo "=========================================="
echo "9. 用户统计"
echo "=========================================="
test_endpoint "GET" "/stats/user/overview" "用户概览"
test_endpoint "GET" "/stats/user/trend" "用户趋势"
test_endpoint "GET" "/stats/user/category" "用户分类偏好"
test_endpoint "GET" "/stats/user/rating" "用户评分分布"
test_endpoint "GET" "/stats/user/price" "用户价格偏好"
test_endpoint "GET" "/stats/user/tags" "用户标签偏好"
test_endpoint "GET" "/stats/user/top-shops" "用户常去店铺"
test_endpoint "GET" "/stats/user/time-heatmap" "用户时间热力图"
test_endpoint "GET" "/stats/user/geo-heatmap" "用户地理热力图"

# 10. 统计功能 - 店铺统计
echo "=========================================="
echo "10. 店铺统计"
echo "=========================================="
# 需要一个真实的 shopId，这里使用占位符
SHOP_ID="000000000000000000000001"
test_endpoint "GET" "/stats/shop/$SHOP_ID/overview" "店铺概览"
test_endpoint "GET" "/stats/shop/$SHOP_ID/trend" "店铺趋势"
test_endpoint "GET" "/stats/shop/$SHOP_ID/rating-distribution" "店铺评分分布"
test_endpoint "GET" "/stats/shop/$SHOP_ID/rating-trend" "店铺评分趋势"
test_endpoint "GET" "/stats/shop/$SHOP_ID/top-visitors" "店铺热门访客"
test_endpoint "GET" "/stats/shop/$SHOP_ID/top-records" "店铺热门探店记录"

# 11. 管理员功能
echo "=========================================="
echo "11. 管理员功能"
echo "=========================================="
test_endpoint "POST" "/admin/sync-indexes" "同步数据库索引"

echo "=========================================="
echo "测试完成"
echo "=========================================="
