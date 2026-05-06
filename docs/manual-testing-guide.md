# 手动测试指南

本文档提供认证鉴权系统的手动测试步骤和示例。

## 前置条件

1. 确保 Redis 服务运行正常
2. 确保 MongoDB 服务运行正常
3. 确保服务器已启动：`pnpm run dev`
4. 推荐使用 Postman、Thunder Client 或 curl 进行测试

## 测试场景

### 1. 发送验证码

**请求**
```bash
curl -X POST http://localhost:3000/api/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "13800138000"
  }'
```

**预期响应**
```json
{
  "success": true,
  "message": "验证码已发送",
  "data": {
    "expiresIn": 300
  }
}
```

**测试要点**
- ✓ 验证码发送成功
- ✓ 60秒内不能重复发送（频率限制）
- ✓ 1小时内最多发送5次（次数限制）
- ✓ 无效手机号应返回错误

---

### 2. 手机号登录

**请求**
```bash
curl -X POST http://localhost:3000/api/auth/login/phone \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "13800138000",
    "code": "123456",
    "deviceInfo": {
      "platform": "ios",
      "deviceName": "iPhone 13",
      "appVersion": "1.0.0"
    }
  }'
```

**预期响应**
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "phone": "138****8000",
      "nickname": "用户_8000",
      "avatar": null,
      "globalRole": "user",
      "projectRoles": {}
    }
  }
}
```

**测试要点**
- ✓ 正确的验证码可以登录
- ✓ 错误的验证码返回401错误
- ✓ 过期的验证码返回401错误
- ✓ 首次登录自动创建用户
- ✓ 返回 accessToken 和 refreshToken

---

### 3. 获取当前用户信息

**请求**
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer {accessToken}"
```

**预期响应**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "phone": "138****8000",
      "nickname": "用户_8000",
      "avatar": null,
      "globalRole": "user",
      "projectRoles": {},
      "status": "active"
    }
  }
}
```

**测试要点**
- ✓ 有效 token 可以获取用户信息
- ✓ 无效 token 返回401错误
- ✓ 过期 token 返回401错误
- ✓ 手机号已脱敏

---

### 4. 刷新 Token

**请求**
```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

**预期响应**
```json
{
  "success": true,
  "message": "Token 刷新成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**测试要点**
- ✓ 有效 refreshToken 可以获取新的 accessToken
- ✓ 无效 refreshToken 返回401错误
- ✓ 已撤销的 refreshToken 返回401错误

---

### 5. 获取登录设备列表

**请求**
```bash
curl -X GET http://localhost:3000/api/devices \
  -H "Authorization: Bearer {accessToken}"
```

**预期响应**
```json
{
  "success": true,
  "data": {
    "devices": [
      {
        "deviceId": "550e8400-e29b-41d4-a716-446655440000",
        "platform": "ios",
        "deviceName": "iPhone 13",
        "appVersion": "1.0.0",
        "createdAt": 1640000000000,
        "lastUsedAt": 1640001000000,
        "isCurrent": true
      },
      {
        "deviceId": "660e8400-e29b-41d4-a716-446655440001",
        "platform": "android",
        "deviceName": "Samsung S21",
        "appVersion": "1.0.0",
        "createdAt": 1640000000000,
        "lastUsedAt": 1640001000000,
        "isCurrent": false
      }
    ]
  }
}
```

**测试要点**
- ✓ 返回用户所有登录设备
- ✓ 当前设备标记为 isCurrent: true
- ✓ 显示设备信息和最后使用时间

---

### 6. 踢出指定设备

**请求**
```bash
curl -X DELETE http://localhost:3000/api/devices/{deviceId} \
  -H "Authorization: Bearer {accessToken}"
```

**预期响应**
```json
{
  "success": true,
  "message": "设备已移除"
}
```

**测试要点**
- ✓ 成功移除指定设备
- ✓ 被移除设备的 refreshToken 失效
- ✓ 不能移除当前设备

---

### 7. 踢出所有其他设备

**请求**
```bash
curl -X DELETE http://localhost:3000/api/devices \
  -H "Authorization: Bearer {accessToken}"
```

**预期响应**
```json
{
  "success": true,
  "message": "已移除 2 个设备"
}
```

**测试要点**
- ✓ 移除所有其他设备
- ✓ 保留当前设备
- ✓ 其他设备的 refreshToken 失效

---

### 8. 登出

**请求**
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

**预期响应**
```json
{
  "success": true,
  "message": "登出成功"
}
```

**测试要点**
- ✓ 登出成功
- ✓ refreshToken 被撤销
- ✓ 无法再使用该 refreshToken 刷新 token

---

### 9. 微信小程序登录

**请求**
```bash
curl -X POST http://localhost:3000/api/auth/login/wechat \
  -H "Content-Type: application/json" \
  -d '{
    "code": "081xYz000...",
    "deviceInfo": {
      "platform": "wechat-miniprogram",
      "deviceName": "微信小程序",
      "appVersion": "1.0.0"
    }
  }'
```

**预期响应**（同手机号登录）

**测试要点**
- ✓ 有效 code 可以登录
- ✓ 无效 code 返回错误
- ✓ 首次登录创建用户
- ✓ 已有用户直接登录

---

## 多设备登录场景测试

### 场景1：同一用户多设备登录

1. 使用手机号在设备A登录
2. 使用同一手机号在设备B登录
3. 获取设备列表，应该看到2个设备
4. 两个设备的 token 都有效

### 场景2：踢出其他设备

1. 同一用户在3个设备登录
2. 在设备A调用"踢出所有其他设备"
3. 设备B和设备C的 refreshToken 失效
4. 设备A的 token 仍然有效

### 场景3：Token 过期和刷新

1. 登录获取 accessToken（15分钟有效）
2. 等待 accessToken 过期
3. 使用过期的 accessToken 访问接口，返回401
4. 使用 refreshToken 获取新的 accessToken
5. 使用新的 accessToken 访问接口，成功

---

## 错误场景测试

### 1. 无效手机号
```bash
curl -X POST http://localhost:3000/api/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{"phone": "invalid"}'
```
预期：400 错误，提示手机号格式错误

### 2. 验证码错误
```bash
curl -X POST http://localhost:3000/api/auth/login/phone \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "13800138000",
    "code": "000000",
    "deviceInfo": {...}
  }'
```
预期：401 错误，提示验证码错误

### 3. 未认证访问
```bash
curl -X GET http://localhost:3000/api/auth/me
```
预期：401 错误，提示未登录

### 4. 无效 Token
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer invalid-token"
```
预期：401 错误，提示 token 无效

---

## 性能测试

### 并发登录测试
使用工具（如 Apache Bench）测试并发登录：
```bash
ab -n 100 -c 10 -p login.json -T application/json \
  http://localhost:3000/api/auth/login/phone
```

### Token 验证性能
测试 token 验证的性能：
```bash
ab -n 1000 -c 50 -H "Authorization: Bearer {token}" \
  http://localhost:3000/api/auth/me
```

---

## 安全测试

### 1. SQL 注入测试
尝试在手机号字段注入 SQL：
```json
{"phone": "13800138000' OR '1'='1"}
```
预期：被参数验证拦截

### 2. XSS 测试
尝试在昵称等字段注入脚本：
```json
{"nickname": "<script>alert('xss')</script>"}
```
预期：被转义或过滤

### 3. 暴力破解测试
连续尝试多个验证码：
预期：5次失败后锁定

---

## 测试检查清单

- [ ] 发送验证码成功
- [ ] 验证码频率限制生效
- [ ] 手机号登录成功
- [ ] 错误验证码被拒绝
- [ ] 获取当前用户信息成功
- [ ] Token 刷新成功
- [ ] 登出成功
- [ ] 获取设备列表成功
- [ ] 踢出指定设备成功
- [ ] 踢出所有其他设备成功
- [ ] 微信登录成功（需要有效 code）
- [ ] 多设备登录场景正常
- [ ] Token 过期后无法访问
- [ ] 刷新 token 后可以继续访问
- [ ] 错误处理正确
- [ ] 日志记录完整
- [ ] 性能满足要求
- [ ] 安全防护有效

---

## 注意事项

1. **开发环境**：短信服务使用 mock 模式，验证码固定为 `123456`
2. **Token 有效期**：accessToken 15分钟，refreshToken 7天
3. **验证码有效期**：5分钟
4. **发送限制**：60秒内只能发送一次，1小时内最多5次
5. **手机号脱敏**：返回的手机号中间4位显示为 `****`
6. **设备管理**：每个用户最多同时登录的设备数量没有限制，但可以手动管理

---

## 常见问题

### Q: 验证码收不到？
A: 开发环境使用 mock 模式，验证码固定为 `123456`，不会真实发送短信。

### Q: Token 过期怎么办？
A: 使用 refreshToken 调用 `/api/auth/refresh` 接口获取新的 accessToken。

### Q: 如何测试多设备登录？
A: 使用不同的 deviceInfo 参数多次登录，每次登录会创建一个新设备。

### Q: 如何清理测试数据？
A: 可以直接删除 Redis 中的测试数据，或者重启 Redis 服务。
