# HTTPS 配置实施任务清单

## 1. 配置模块创建

- [x] 1.1 创建 `src/config/ssl.config.ts` - SSL 配置接口和类型定义
- [x] 1.2 创建 `src/config/server.config.ts` - 服务器配置模块，支持多运行模式
- [x] 1.3 实现配置加载函数 `loadServerConfig()`，支持三种模式
- [x] 1.4 实现配置验证函数 `validateSSLConfig()`
- [x] 1.5 添加配置日志记录功能

## 2. 服务器模块重构

- [x] 2.1 创建 `src/server/` 目录
- [x] 2.2 创建 `src/server/http.server.ts` - HTTP 服务器模块
- [x] 2.3 创建 `src/server/https.server.ts` - HTTPS 服务器模块
- [x] 2.4 创建 `src/server/index.ts` - 统一服务器启动入口
- [x] 2.5 修改 `src/server.ts` 使用新的服务器模块
- [x] 2.6 实现优雅关闭逻辑（HTTP 和 HTTPS）

## 3. SSL 证书目录和脚本

- [x] 3.1 创建 `src/ssl/` 目录结构
- [x] 3.2 创建 `src/ssl/local/` 和 `src/ssl/production/` 子目录
- [x] 3.3 添加 `.gitignore` 规则，忽略证书文件
- [x] 3.4 创建 `src/ssl/README.md` - 证书生成说明文档
- [x] 3.5 创建 `scripts/` 目录
- [x] 3.6 创建 `scripts/generate-cert.sh` - 自签名证书生成脚本
- [x] 3.7 创建 `scripts/setup-mkcert.sh` - mkcert 安装和配置脚本
- [x] 3.8 为脚本添加执行权限

## 4. ngrok 集成

- [x] 4.1 创建 `scripts/start-ngrok.sh` - ngrok 启动脚本
- [x] 4.2 添加 ngrok 检查逻辑（检测是否已安装）
- [x] 4.3 在 `package.json` 中添加 ngrok 相关脚本
- [x] 4.4 安装 `concurrently` 依赖（用于同时运行多个命令）

## 5. 环境配置文件

- [x] 5.1 创建 `.env.development` - 本地开发配置
- [x] 5.2 创建 `.env.ngrok` - ngrok 模式配置
- [x] 5.3 更新 `.env.example` - 添加 HTTPS 相关配置说明
- [x] 5.4 更新 `.gitignore` - 添加 `.env.local` 和 `.env.*.local`
- [x] 5.5 在 `src/config/index.ts` 中集成新的配置模块

## 6. 文档编写

- [x] 6.1 创建 `docs/https-configuration.md` - HTTPS 配置总览
- [x] 6.2 创建 `docs/development-https-setup.md` - 开发环境配置指南
- [x] 6.3 创建 `docs/ngrok-integration-guide.md` - ngrok 集成指南
- [x] 6.4 创建 `docs/production-deployment.md` - 生产环境部署指南
- [x] 6.5 创建 `docs/troubleshooting-https.md` - HTTPS 故障排查
- [x] 6.6 更新 `README.md` - 添加 HTTPS 配置章节链接

## 7. 测试验证

- [ ] 7.1 测试 HTTP 模式（默认行为，确保无回归）
- [ ] 7.2 生成自签名证书并测试 HTTPS 模式
- [ ] 7.3 测试 mkcert 证书生成和使用（如果环境支持）
- [ ] 7.4 测试配置验证逻辑（缺少证书、证书路径错误等）
- [ ] 7.5 测试 HTTP 和 HTTPS 同时运行
- [ ] 7.6 测试 ngrok 脚本和集成
- [ ] 7.7 测试环境切换（local、ngrok、production）
- [ ] 7.8 测试优雅关闭功能
- [ ] 7.9 验证日志记录是否完整

## 8. uniapp 集成测试

- [ ] 8.1 在 uniapp 中配置 API 基础地址切换逻辑
- [ ] 8.2 测试 uniapp H5 端调用本地 HTTPS API
- [ ] 8.3 测试 uniapp 通过 ngrok 调用 API
- [ ] 8.4 测试小程序开发者工具（勾选"不校验域名"）
- [ ] 8.5 测试小程序真机（使用 ngrok）

## 9. 代码质量和文档完善

- [x] 9.1 为所有新增代码添加注释（遵循项目注释规范）
- [x] 9.2 检查 TypeScript 类型定义的完整性
- [x] 9.3 检查错误处理的完整性
- [x] 9.4 审查文档的完整性和准确性
- [x] 9.5 添加配置示例到文档中

## 10. 提交和归档

- [ ] 10.1 提交代码并创建 Git commit
- [ ] 10.2 更新 CHANGELOG（如果有）
- [ ] 10.3 验证所有文件都已正确提交
- [ ] 10.4 归档 OpenSpec 变更
