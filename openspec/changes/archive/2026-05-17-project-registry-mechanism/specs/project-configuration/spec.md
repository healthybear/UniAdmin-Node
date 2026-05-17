## ADDED Requirements

### Requirement: 配置文件格式
系统 SHALL 使用 TypeScript 格式的配置文件 (project.config.ts)。

#### Scenario: 标准配置文件
- **WHEN** 项目目录包含 project.config.ts 文件
- **THEN** 系统能够动态导入并解析该配置

#### Scenario: 默认导出
- **WHEN** 配置文件使用 export default 导出配置对象
- **THEN** 系统正确读取配置

#### Scenario: 命名导出
- **WHEN** 配置文件使用命名导出
- **THEN** 系统能够识别并使用配置

### Requirement: 必需字段验证
系统 SHALL 验证配置包含所有必需字段。

#### Scenario: 缺少 projectName
- **WHEN** 配置缺少 projectName 字段
- **THEN** 系统抛出验证错误 "projectName is required"

#### Scenario: 缺少 database.name
- **WHEN** 配置缺少 database.name 字段
- **THEN** 系统抛出验证错误 "database.name is required"

#### Scenario: 缺少 routes.prefix
- **WHEN** 配置缺少 routes.prefix 字段
- **THEN** 系统抛出验证错误 "routes.prefix is required"

#### Scenario: 缺少 routes.factory
- **WHEN** 配置缺少 routes.factory 字段
- **THEN** 系统抛出验证错误 "routes.factory is required"

### Requirement: 格式验证
系统 SHALL 验证配置字段的格式正确性。

#### Scenario: projectName 格式验证
- **WHEN** projectName 包含大写字母或特殊字符
- **THEN** 系统抛出验证错误 "projectName must contain only lowercase letters, numbers, hyphens and underscores"

#### Scenario: routes.prefix 格式验证
- **WHEN** routes.prefix 不以 / 开头
- **THEN** 系统抛出验证错误 "routes.prefix must start with /"

#### Scenario: priority 范围验证
- **WHEN** priority 为负数
- **THEN** 系统抛出验证错误 "priority must be non-negative"

#### Scenario: 自引用依赖检测
- **WHEN** 项目的 dependencies 包含自己的名称
- **THEN** 系统抛出验证错误 "project cannot depend on itself"

### Requirement: 类型安全
系统 SHALL 提供完整的 TypeScript 类型定义。

#### Scenario: ProjectConfig 接口
- **WHEN** 开发者编写配置文件
- **THEN** IDE 提供类型提示和自动完成

#### Scenario: 编译时类型检查
- **WHEN** 配置文件类型不匹配
- **THEN** TypeScript 编译器报告类型错误

#### Scenario: 运行时类型验证
- **WHEN** 配置对象不符合接口定义
- **THEN** 系统在注册时检测并报告错误

### Requirement: 配置字段支持
系统 SHALL 支持所有定义的配置字段。

#### Scenario: 基本信息字段
- **WHEN** 配置包含 displayName、description、version、author
- **THEN** 系统正确存储和使用这些信息

#### Scenario: 数据库配置字段
- **WHEN** 配置包含 database.authSource 和 database.options
- **THEN** 系统使用这些选项创建数据库连接

#### Scenario: 路由中间件字段
- **WHEN** 配置包含 routes.middlewares 数组
- **THEN** 系统将这些中间件应用到项目路由

#### Scenario: 健康检查配置
- **WHEN** 配置包含 health.enabled 和 health.checker
- **THEN** 系统启用健康检查并使用自定义检查函数

#### Scenario: 自定义配置字段
- **WHEN** 配置包含 custom 对象
- **THEN** 系统保存该对象供项目代码访问

### Requirement: 配置模板
系统 SHALL 提供配置文件模板和示例。

#### Scenario: 最小配置示例
- **WHEN** 开发者需要创建新项目
- **THEN** 文档提供包含所有必需字段的最小配置示例

#### Scenario: 完整配置示例
- **WHEN** 开发者需要了解所有可用选项
- **THEN** 文档提供包含所有可选字段的完整配置示例

#### Scenario: 配置注释说明
- **WHEN** 开发者查看配置示例
- **THEN** 每个字段都有清晰的注释说明其用途和可选值
