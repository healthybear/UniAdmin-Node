## ADDED Requirements

### Requirement: 加载前钩子
系统 SHALL 支持在项目加载前执行自定义逻辑。

#### Scenario: 执行 onBeforeLoad
- **WHEN** 项目配置包含 onBeforeLoad 函数
- **THEN** 系统在初始化数据库前执行该函数

#### Scenario: onBeforeLoad 失败
- **WHEN** onBeforeLoad 函数抛出错误
- **THEN** 系统终止该项目的加载并记录错误

#### Scenario: 异步 onBeforeLoad
- **WHEN** onBeforeLoad 返回 Promise
- **THEN** 系统等待 Promise 完成后继续加载

### Requirement: 加载后钩子
系统 SHALL 支持在项目加载后执行自定义逻辑。

#### Scenario: 执行 onAfterLoad
- **WHEN** 项目配置包含 onAfterLoad 函数
- **THEN** 系统在路由创建后执行该函数

#### Scenario: onAfterLoad 失败
- **WHEN** onAfterLoad 函数抛出错误
- **THEN** 系统终止该项目的加载并记录错误

#### Scenario: 在 onAfterLoad 中启动定时任务
- **WHEN** onAfterLoad 中启动定时任务或后台服务
- **THEN** 系统允许这些任务在后台运行

### Requirement: 卸载前钩子
系统 SHALL 支持在项目卸载前执行清理逻辑。

#### Scenario: 执行 onBeforeUnload
- **WHEN** 项目配置包含 onBeforeUnload 函数
- **THEN** 系统在关闭数据库连接前执行该函数

#### Scenario: onBeforeUnload 失败
- **WHEN** onBeforeUnload 函数抛出错误
- **THEN** 系统记录错误但继续卸载流程

#### Scenario: 在 onBeforeUnload 中清理资源
- **WHEN** onBeforeUnload 中停止定时任务或关闭连接
- **THEN** 系统等待清理完成后继续卸载

### Requirement: 卸载后钩子
系统 SHALL 支持在项目卸载后执行清理逻辑。

#### Scenario: 执行 onAfterUnload
- **WHEN** 项目配置包含 onAfterUnload 函数
- **THEN** 系统在数据库连接关闭后执行该函数

#### Scenario: onAfterUnload 失败
- **WHEN** onAfterUnload 函数抛出错误
- **THEN** 系统记录错误但标记项目为已卸载

### Requirement: 钩子执行顺序
系统 SHALL 按正确的顺序执行生命周期钩子。

#### Scenario: 加载流程顺序
- **WHEN** 项目加载
- **THEN** 执行顺序为 onBeforeLoad -> 数据库初始化 -> 路由创建 -> onAfterLoad

#### Scenario: 卸载流程顺序
- **WHEN** 项目卸载
- **THEN** 执行顺序为 onBeforeUnload -> 关闭数据库 -> onAfterUnload

#### Scenario: 重载流程顺序
- **WHEN** 项目重载
- **THEN** 先执行完整的卸载流程，再执行完整的加载流程

### Requirement: 钩子错误处理
系统 SHALL 妥善处理生命周期钩子中的错误。

#### Scenario: 加载钩子错误隔离
- **WHEN** 某个项目的加载钩子失败
- **THEN** 系统不影响其他项目的加载

#### Scenario: 卸载钩子错误容忍
- **WHEN** 卸载钩子失败
- **THEN** 系统继续完成卸载流程以避免资源泄漏

#### Scenario: 错误日志记录
- **WHEN** 任何钩子抛出错误
- **THEN** 系统记录详细的错误日志包括项目名称和堆栈信息

### Requirement: 钩子超时保护
系统 SHALL 防止生命周期钩子无限期阻塞。

#### Scenario: 钩子执行时间记录
- **WHEN** 钩子执行完成
- **THEN** 系统记录执行时间到日志

#### Scenario: 长时间运行警告
- **WHEN** 钩子执行超过 5 秒
- **THEN** 系统记录警告日志

#### Scenario: 钩子中访问运行时信息
- **WHEN** 钩子函数需要访问项目配置或运行时状态
- **THEN** 钩子可以通过闭包或全局注册表访问这些信息
