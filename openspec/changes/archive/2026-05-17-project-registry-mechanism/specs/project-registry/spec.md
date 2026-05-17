## ADDED Requirements

### Requirement: 项目自动发现
系统 SHALL 自动扫描 projects 目录并发现所有包含 project.config.ts 的项目。

#### Scenario: 发现多个项目
- **WHEN** projects 目录下存在多个项目子目录，每个都包含 project.config.ts
- **THEN** 系统成功发现并注册所有项目

#### Scenario: 跳过无配置文件的目录
- **WHEN** projects 目录下存在没有 project.config.ts 的子目录
- **THEN** 系统跳过该目录并记录调试日志

#### Scenario: 配置文件格式错误
- **WHEN** project.config.ts 存在但格式不正确或无法导入
- **THEN** 系统记录错误并跳过该项目

### Requirement: 项目注册
系统 SHALL 验证并注册项目配置到注册表中。

#### Scenario: 注册有效配置
- **WHEN** 项目配置包含所有必需字段且格式正确
- **THEN** 系统成功注册项目并记录信息日志

#### Scenario: 拒绝无效配置
- **WHEN** 项目配置缺少必需字段或格式不正确
- **THEN** 系统抛出验证错误并拒绝注册

#### Scenario: 重复注册
- **WHEN** 尝试注册已存在的项目名称
- **THEN** 系统记录警告并覆盖旧配置

### Requirement: 依赖关系解析
系统 SHALL 解析项目间的依赖关系并确定正确的加载顺序。

#### Scenario: 线性依赖链
- **WHEN** 项目 A 依赖 B，B 依赖 C
- **THEN** 系统确定加载顺序为 C -> B -> A

#### Scenario: 多个独立项目
- **WHEN** 存在多个无依赖关系的项目
- **THEN** 系统按优先级排序加载顺序

#### Scenario: 检测循环依赖
- **WHEN** 项目 A 依赖 B，B 依赖 A
- **THEN** 系统抛出循环依赖错误并显示依赖链

#### Scenario: 依赖项不存在
- **WHEN** 项目声明的依赖项不存在
- **THEN** 系统抛出依赖缺失错误

### Requirement: 优先级排序
系统 SHALL 支持通过 priority 字段控制项目加载顺序。

#### Scenario: 按优先级排序
- **WHEN** 多个项目设置了不同的 priority 值
- **THEN** 系统按优先级从高到低排序（数字越大越先加载）

#### Scenario: 优先级相同
- **WHEN** 多个项目的 priority 值相同
- **THEN** 系统按项目名称字母顺序排序

#### Scenario: 未设置优先级
- **WHEN** 项目未设置 priority 字段
- **THEN** 系统使用默认优先级 0

### Requirement: 项目查询
系统 SHALL 提供查询已注册项目的接口。

#### Scenario: 获取所有启用的项目
- **WHEN** 调用 getEnabledProjects()
- **THEN** 系统返回所有 enabled 为 true 的项目配置数组

#### Scenario: 获取单个项目
- **WHEN** 调用 getProject(name) 且项目存在
- **THEN** 系统返回该项目的配置

#### Scenario: 查询不存在的项目
- **WHEN** 调用 getProject(name) 且项目不存在
- **THEN** 系统返回 undefined

#### Scenario: 获取运行时信息
- **WHEN** 调用 getRuntimeInfo(name)
- **THEN** 系统返回项目的运行时状态信息（加载状态、连接、路由等）

### Requirement: 项目统计
系统 SHALL 提供项目统计信息。

#### Scenario: 获取统计数据
- **WHEN** 调用 getStatistics()
- **THEN** 系统返回总数、启用数、禁用数、已加载数、失败数
