# ngrok 集成指南

本文档详细介绍如何使用 ngrok 进行内网穿透，实现小程序真机测试和外网访问。

## 目录

- [什么是 ngrok](#什么是-ngrok)
- [安装和配置](#安装和配置)
- [使用流程](#使用流程)
- [小程序配置](#小程序配置)
- [高级配置](#高级配置)
- [替代方案](#替代方案)
- [常见问题](#常见问题)

## 什么是 ngrok

ngrok 是一个内网穿透工具，可以将本地服务暴露到公网，提供临时的公网访问地址。

### 主要特性

- **HTTPS 支持**：自动提供 HTTPS 访问，无需配置证书
- **稳定可靠**：连接稳定，延迟低
- **易于使用**：一条命令即可启动
- **Web 界面**：提供请求监控和调试界面
- **多协议支持**：支持 HTTP、HTTPS、TCP、TLS

### 使用场景

- **小程序真机测试**：小程序要求 HTTPS 和公网域名
- **移动应用测试**：在真实设备上测试 API
- **Webhook 调试**：接收第三方服务的回调
- **演示和分享**：临时分享本地开发的应用

### 免费版限制

- 每次启动域名会变化（例如：`https://abc123.ngrok.io`）
- 连接数限制：40 个/分钟
- 带宽限制：1GB/月
- 会话超时：8 小时
- 无自定义域名

### 付费版优势

- 固定域名（例如：`https://myapp.ngrok.io`）
- 更高的连接数和带宽
- 无会话超时
- 自定义域名支持
- IP 白名单
- 更多并发隧道

## 安装和配置

### 1.1 安装 ngrok

项目提供了自动化脚本，会检查 ngrok 是否安装：

```bash
npm run ngrok
```

如果未安装，脚本会提示安装方法。

### 1.2 手动安装

**方法 1：官方网站下载**

1. 访问 https://ngrok.com/download
2. 下载适合你操作系统的版本
3. 解压到任意目录
4. 将 ngrok 添加到 PATH

**macOS**：
```bash
brew install ngrok/ngrok/ngrok
```

**Windows（Chocolatey）**：
```bash
choco install ngrok
```

**Windows（Scoop）**：
```bash
scoop install ngrok
```

**Linux（Snap）**：
```bash
snap install ngrok
```

**方法 2：npm 全局安装**

```bash
npm install -g ngrok
```

### 1.3 注册账号

1. 访问 https://dashboard.ngrok.com/signup
2. 使用 GitHub、Google 或邮箱注册
3. 免费账号即可满足基本需求

### 1.4 配置 authtoken

注册后需要配置 authtoken：

1. 登录 ngrok 控制台：https://dashboard.ngrok.com/
2. 获取 authtoken：https://dashboard.ngrok.com/get-started/your-authtoken
3. 配置 token：

```bash
ngrok config add-authtoken <your-token>
```

示例：
```bash
ngrok config add-authtoken 2abc123def456ghi789jkl0mn
```

配置文件位置：
- **macOS/Linux**：`~/.config/ngrok/ngrok.yml`
- **Windows**：`%USERPROFILE%\.ngrok2\ngrok.yml`

### 1.5 验证安装

```bash
# 查看版本
ngrok version

# 查看配置
ngrok config check

# 查看帮助
ngrok help
```

## 使用流程

### 2.1 基本流程

完整的使用流程包括三个步骤：

1. 启动 ngrok 隧道
2. 启动 Node.js 服务
3. 配置小程序域名

### 2.2 启动 ngrok

**方式 1：使用项目脚本（推荐）**

```bash
npm run ngrok
```

这会启动 ngrok 并转发到默认端口 3000。

**方式 2：手动启动**

```bash
# 转发到端口 3000
ngrok http 3000

# 转发到其他端口
ngrok http 3443

# 指定区域（降低延迟）
ngrok http 3000 --region=ap  # 亚太地区
```

### 2.3 查看 ngrok 信息

启动后，ngrok 会显示类似以下信息：

```
ngrok

Session Status                online
Account                       your-email@example.com
Version                       3.3.0
Region                        Asia Pacific (ap)
Latency                       45ms
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123.ngrok.io -> http://localhost:3000

Connections                   ttl     opn     rt1     rt5     p50     p90
                              0       0       0.00    0.00    0.00    0.00
```

重要信息：
- **Forwarding**：公网访问地址（例如：`https://abc123.ngrok.io`）
- **Web Interface**：本地监控界面（`http://127.0.0.1:4040`）

### 2.4 启动 Node.js 服务

在另一个终端窗口启动服务：

```bash
npm run dev:ngrok
```

或者手动设置环境变量：

```bash
SERVER_MODE=ngrok npm run dev
```

### 2.5 更新环境变量

复制 ngrok 提供的 HTTPS URL，更新 `.env.ngrok` 文件：

```bash
# .env.ngrok
SERVER_MODE=ngrok
ENABLE_HTTPS=false  # Node.js 使用 HTTP，ngrok 提供 HTTPS
PUBLIC_URL=https://abc123.ngrok.io  # 替换为你的 ngrok URL
```

如果服务已启动，需要重启以加载新配置。

### 2.6 测试访问

在浏览器中访问 ngrok URL：

```
https://abc123.ngrok.io/api/health
```

应该能看到 API 响应。

### 2.7 监控请求

访问 ngrok Web 界面：

```
http://127.0.0.1:4040
```

可以看到：
- 所有请求和响应
- 请求详情（headers、body）
- 响应时间
- 重放请求功能

## 小程序配置

### 3.1 配置服务器域名

1. 登录微信公众平台：https://mp.weixin.qq.com/
2. 进入"开发" > "开发管理" > "开发设置"
3. 找到"服务器域名"
4. 点击"修改"
5. 在"request 合法域名"中添加 ngrok URL：

```
https://abc123.ngrok.io
```

**注意**：
- 必须使用 HTTPS
- 不要包含端口号
- 不要包含路径
- 每月只能修改 5 次

### 3.2 小程序代码配置

在小程序代码中配置 API 基础地址：

```javascript
// config.js
const config = {
  // 开发环境
  development: {
    apiBaseUrl: 'https://abc123.ngrok.io'
  },
  // 生产环境
  production: {
    apiBaseUrl: 'https://api.yourdomain.com'
  }
};

// 根据环境选择配置
const env = process.env.NODE_ENV || 'development';
export default config[env];
```

```javascript
// api/request.js
import config from '../config';

function request(url, options = {}) {
  return wx.request({
    url: `${config.apiBaseUrl}${url}`,
    ...options
  });
}

export default request;
```

### 3.3 测试小程序

1. 在微信开发者工具中打开小程序项目
2. 确保"不校验合法域名"未勾选（测试真实环境）
3. 编译并运行小程序
4. 测试 API 调用

### 3.4 真机测试

1. 在微信开发者工具中点击"预览"
2. 使用微信扫描二维码
3. 在真机上测试小程序功能

### 3.5 域名变化处理

ngrok 免费版每次启动域名会变化，需要：

1. 重新配置小程序服务器域名
2. 更新 `.env.ngrok` 中的 `PUBLIC_URL`
3. 重启 Node.js 服务

**建议**：
- 开发阶段使用免费版
- 频繁测试时考虑付费版（固定域名）
- 或使用国内替代方案（见下文）

## 高级配置

### 4.1 自定义域名（付费版）

付费版可以使用固定的子域名：

```bash
ngrok http 3000 --subdomain=myapp
# 访问地址：https://myapp.ngrok.io
```

### 4.2 配置文件

创建 `ngrok.yml` 配置文件：

```yaml
version: "2"
authtoken: your-authtoken-here

tunnels:
  api:
    proto: http
    addr: 3000
    subdomain: myapp  # 付费版
    inspect: true
    bind_tls: true
  
  api-dev:
    proto: http
    addr: 3000
    region: ap
```

使用配置文件启动：

```bash
# 启动指定隧道
ngrok start api

# 启动所有隧道
ngrok start --all
```

### 4.3 基本认证

为 ngrok 隧道添加密码保护：

```bash
ngrok http 3000 --basic-auth="username:password"
```

访问时需要输入用户名和密码。

### 4.4 IP 白名单（付费版）

限制只有特定 IP 可以访问：

```yaml
tunnels:
  api:
    proto: http
    addr: 3000
    ip_restriction:
      allow_cidrs:
        - 1.2.3.4/32
        - 5.6.7.8/32
```

### 4.5 自定义响应头

添加自定义响应头：

```yaml
tunnels:
  api:
    proto: http
    addr: 3000
    response_headers:
      add:
        - "X-Custom-Header: value"
```

### 4.6 请求重写

重写请求路径：

```yaml
tunnels:
  api:
    proto: http
    addr: 3000
    request_header:
      add:
        - "X-Forwarded-Proto: https"
```

## 替代方案

如果 ngrok 不满足需求，可以考虑以下替代方案：

### 5.1 cpolar（国内）

**优势**：
- 国内服务，速度快
- 中文界面
- 免费版提供固定域名
- 支持微信小程序

**安装**：
```bash
# 访问 https://www.cpolar.com/
# 下载并安装客户端
```

**使用**：
```bash
cpolar http 3000
```

**配置**：
- 注册账号：https://dashboard.cpolar.com/signup
- 获取 authtoken
- 配置固定域名

### 5.2 frp（自建）

**优势**：
- 完全自主控制
- 无流量限制
- 固定域名
- 免费（需要服务器）

**缺点**：
- 需要有公网服务器
- 配置较复杂
- 需要自己维护

**服务端配置**（在公网服务器上）：

```ini
# frps.ini
[common]
bind_port = 7000
vhost_http_port = 80
vhost_https_port = 443
```

**客户端配置**（在本地）：

```ini
# frpc.ini
[common]
server_addr = your-server-ip
server_port = 7000

[web]
type = http
local_port = 3000
custom_domains = api.yourdomain.com
```

**启动**：
```bash
# 服务端
./frps -c frps.ini

# 客户端
./frpc -c frpc.ini
```

### 5.3 localtunnel

**优势**：
- 完全免费
- 无需注册
- npm 安装

**缺点**：
- 不够稳定
- 速度较慢
- 域名随机

**安装**：
```bash
npm install -g localtunnel
```

**使用**：
```bash
lt --port 3000
```

### 5.4 Cloudflare Tunnel

**优势**：
- 免费
- 稳定可靠
- 固定域名
- 无流量限制

**缺点**：
- 需要域名
- 配置较复杂

**安装**：
```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# Windows
# 下载：https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/
```

**使用**：
```bash
cloudflared tunnel --url http://localhost:3000
```

### 5.5 方案对比

| 方案 | 免费版 | 固定域名 | 速度 | 稳定性 | 配置难度 |
|------|--------|----------|------|--------|----------|
| ngrok | ✅ | ❌ | 快 | 高 | 简单 |
| ngrok 付费 | ❌ | ✅ | 快 | 高 | 简单 |
| cpolar | ✅ | ✅ | 很快（国内） | 高 | 简单 |
| frp | ✅ | ✅ | 取决于服务器 | 中 | 复杂 |
| localtunnel | ✅ | ❌ | 慢 | 低 | 简单 |
| Cloudflare | ✅ | ✅ | 快 | 高 | 中等 |

**推荐**：
- **快速测试**：ngrok 免费版
- **频繁测试**：cpolar 或 ngrok 付费版
- **长期使用**：frp 或 Cloudflare Tunnel
- **预算有限**：cpolar 或 Cloudflare Tunnel

## 常见问题

### Q1: ngrok 启动失败

**错误信息**：
```
ERROR:  authentication failed: Your account is limited to 1 simultaneous ngrok agent session.
```

**原因**：免费账号只能同时运行一个 ngrok 实例。

**解决方案**：
```bash
# 查找并终止其他 ngrok 进程
# macOS/Linux
ps aux | grep ngrok
kill -9 <PID>

# Windows
tasklist | findstr ngrok
taskkill /PID <PID> /F
```

### Q2: 域名每次都变化

**原因**：ngrok 免费版每次启动分配随机域名。

**解决方案**：
- 升级到付费版获得固定域名
- 使用 cpolar（免费版提供固定域名）
- 使用自建 frp

### Q3: 小程序提示"不在以下 request 合法域名列表中"

**原因**：未在小程序后台配置服务器域名。

**解决方案**：
1. 登录微信公众平台
2. 配置服务器域名（见上文"小程序配置"）
3. 注意每月只能修改 5 次

### Q4: 连接速度慢

**原因**：
- 使用了非最优区域
- 网络问题
- 免费版限制

**解决方案**：
```bash
# 指定亚太区域
ngrok http 3000 --region=ap

# 可用区域：
# us - 美国
# eu - 欧洲
# ap - 亚太
# au - 澳大利亚
# sa - 南美
# jp - 日本
# in - 印度
```

### Q5: 请求超时

**错误信息**：
```
ERR_NGROK_108: The ngrok agent is not online.
```

**原因**：
- ngrok 进程已停止
- 网络连接中断
- 会话超时（免费版 8 小时）

**解决方案**：
```bash
# 重启 ngrok
npm run ngrok

# 检查网络连接
ping ngrok.com

# 升级到付费版（无会话超时）
```

### Q6: 无法访问 Web 界面

**问题**：访问 `http://127.0.0.1:4040` 无响应。

**原因**：
- ngrok 未启动
- 端口被占用
- 防火墙阻止

**解决方案**：
```bash
# 检查 ngrok 是否运行
ps aux | grep ngrok  # macOS/Linux
tasklist | findstr ngrok  # Windows

# 检查端口占用
lsof -i :4040  # macOS/Linux
netstat -ano | findstr :4040  # Windows

# 使用其他端口
ngrok http 3000 --web-addr=127.0.0.1:4041
```

### Q7: 小程序真机无法访问

**可能原因**：
1. 域名未配置
2. 使用了 HTTP 而非 HTTPS
3. ngrok 隧道已断开
4. 服务未启动

**排查步骤**：

```bash
# 1. 检查 ngrok 状态
# 查看 ngrok 终端，确认 "Session Status: online"

# 2. 测试 ngrok URL
curl https://abc123.ngrok.io/api/health

# 3. 检查 Node.js 服务
# 查看服务日志，确认服务正在运行

# 4. 检查小程序配置
# 确认服务器域名已正确配置

# 5. 查看 ngrok Web 界面
# 访问 http://127.0.0.1:4040 查看请求日志
```

### Q8: 提示"authtoken 未配置"

**错误信息**：
```
ERROR:  authentication required: use the 'authtoken' command to configure your authtoken
```

**解决方案**：
```bash
# 1. 获取 authtoken
# 访问：https://dashboard.ngrok.com/get-started/your-authtoken

# 2. 配置 authtoken
ngrok config add-authtoken <your-token>

# 3. 验证配置
ngrok config check
```

### Q9: 带宽超限

**错误信息**：
```
ERR_NGROK_105: Traffic limit exceeded
```

**原因**：免费版每月 1GB 流量限制。

**解决方案**：
- 升级到付费版
- 使用其他方案（cpolar、frp）
- 优化请求，减少流量

### Q10: 证书错误

**错误信息**：
```
SSL certificate problem: unable to get local issuer certificate
```

**原因**：ngrok 证书验证问题。

**解决方案**：
```bash
# Node.js 中信任 ngrok 证书
# 在代码中添加（仅开发环境）
if (process.env.SERVER_MODE === 'ngrok') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

# 或在启动时设置
NODE_TLS_REJECT_UNAUTHORIZED=0 npm run dev:ngrok
```

**注意**：仅在开发环境使用，生产环境不要禁用证书验证。

## 最佳实践

1. **开发阶段**：
   - 使用 ngrok 免费版快速测试
   - 每次启动记录新域名
   - 使用 Web 界面监控请求

2. **频繁测试**：
   - 考虑付费版或 cpolar（固定域名）
   - 避免频繁修改小程序域名配置

3. **团队协作**：
   - 使用固定域名方案
   - 配置访问控制
   - 记录配置文档

4. **安全考虑**：
   - 不要公开分享 ngrok 链接
   - 使用基本认证保护敏感接口
   - 测试完成后及时停止 ngrok
   - 生产环境不要使用 ngrok

5. **性能优化**：
   - 选择最近的区域
   - 减少不必要的请求
   - 压缩响应数据
   - 使用缓存

6. **调试技巧**：
   - 使用 ngrok Web 界面查看请求
   - 利用重放功能调试问题
   - 检查请求和响应详情
   - 监控响应时间

## 下一步

- 准备生产部署：阅读 [生产环境部署指南](./production-deployment.md)
- 遇到问题：查看 [HTTPS 故障排查指南](./troubleshooting-https.md)
- 返回总览：[HTTPS 配置总览](./https-configuration.md)
- 开发环境配置：[开发环境 HTTPS 配置指南](./development-https-setup.md)

## 相关资源

- [ngrok 官网](https://ngrok.com/)
- [ngrok 文档](https://ngrok.com/docs)
- [ngrok 定价](https://ngrok.com/pricing)
- [cpolar 官网](https://www.cpolar.com/)
- [frp GitHub](https://github.com/fatedier/frp)
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
