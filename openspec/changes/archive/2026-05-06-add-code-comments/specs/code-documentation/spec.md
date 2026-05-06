## ADDED Requirements

### Requirement: 文件头注释
每个源代码文件和配置文件的开头必须包含文件头注释，说明文件的用途和主要功能。

#### Scenario: TypeScript 源文件包含文件头注释
- **WHEN** 开发者打开任何 TypeScript 源文件（.ts 文件）
- **THEN** 文件开头应包含多行注释，说明该文件的用途和主要功能

#### Scenario: 配置文件包含文件头注释
- **WHEN** 开发者打开任何配置文件（如 tsconfig.json, package.json, .env.example）
- **THEN** 文件开头应包含注释，说明配置文件的用途和主要配置项

### Requirement: 类和接口注释
所有类和接口必须包含 JSDoc/TSDoc 格式的注释，说明其职责和使用场景。

#### Scenario: 类定义包含 JSDoc 注释
- **WHEN** 开发者查看类定义
- **THEN** 类定义前应有 JSDoc 注释块，说明类的职责、主要功能和使用场景

#### Scenario: 接口定义包含 JSDoc 注释
- **WHEN** 开发者查看接口定义
- **THEN** 接口定义前应有 JSDoc 注释块，说明接口的用途和使用场景

### Requirement: 方法和函数注释
所有公共方法和导出函数必须包含 JSDoc/TSDoc 格式的注释，说明功能、参数、返回值和可能的异常。

#### Scenario: 公共方法包含完整的 JSDoc 注释
- **WHEN** 开发者查看公共方法定义
- **THEN** 方法前应有 JSDoc 注释，包含功能描述、@param 参数说明、@returns 返回值说明和 @throws 异常说明（如适用）

#### Scenario: 导出函数包含完整的 JSDoc 注释
- **WHEN** 开发者查看导出的函数定义
- **THEN** 函数前应有 JSDoc 注释，包含功能描述、参数说明、返回值说明和异常说明（如适用）

#### Scenario: 私有方法可选注释
- **WHEN** 开发者查看私有方法定义
- **THEN** 如果方法逻辑复杂或不明显，应包含简要注释说明其用途

### Requirement: 复杂业务逻辑注释
复杂的业务逻辑、算法实现和非显而易见的代码段必须包含行内注释说明。

#### Scenario: 复杂算法包含注释
- **WHEN** 代码中包含复杂的算法或数据处理逻辑
- **THEN** 应在关键步骤前添加行内注释，说明该步骤的目的和逻辑

#### Scenario: 业务规则包含注释
- **WHEN** 代码实现特定的业务规则或约束
- **THEN** 应添加注释说明业务规则的来源和原因

#### Scenario: 魔法数字和常量包含注释
- **WHEN** 代码中使用魔法数字或特殊常量
- **THEN** 应添加注释说明该数值的含义和来源

### Requirement: 配置项注释
所有配置文件中的配置项必须包含注释，说明配置项的用途、可选值和默认值。

#### Scenario: TypeScript 配置对象包含注释
- **WHEN** 开发者查看 TypeScript 配置对象（如 config.ts）
- **THEN** 每个配置项应有行内注释，说明其用途、可选值和默认值

#### Scenario: JSON 配置文件包含注释
- **WHEN** 开发者查看 JSON 配置文件（如 tsconfig.json）
- **THEN** 应在适当位置添加 JSON 注释（如果格式支持）或在相关文档中说明

#### Scenario: 环境变量示例文件包含注释
- **WHEN** 开发者查看 .env.example 文件
- **THEN** 每个环境变量应有注释，说明其用途、格式要求和示例值

### Requirement: 注释语言一致性
所有注释必须使用中文，保持项目文档的语言一致性。

#### Scenario: 代码注释使用中文
- **WHEN** 开发者查看任何代码文件的注释
- **THEN** 所有注释内容应使用中文书写

#### Scenario: 配置注释使用中文
- **WHEN** 开发者查看任何配置文件的注释
- **THEN** 所有注释内容应使用中文书写

### Requirement: 注释格式规范
注释必须遵循 JSDoc/TSDoc 标准格式，确保 IDE 和文档生成工具能够正确解析。

#### Scenario: JSDoc 标签正确使用
- **WHEN** 开发者使用 JSDoc 注释
- **THEN** 应正确使用标准标签（@param, @returns, @throws, @example 等）

#### Scenario: 注释格式符合 TSDoc 规范
- **WHEN** 开发者在 TypeScript 文件中编写注释
- **THEN** 注释格式应符合 TSDoc 规范，确保 IDE 能够提供智能提示

#### Scenario: 多行注释使用正确的语法
- **WHEN** 开发者编写多行注释
- **THEN** 应使用 /** ... */ 格式用于文档注释，使用 /* ... */ 或 // 用于普通注释
