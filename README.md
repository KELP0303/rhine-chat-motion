# Rhine Chat Motion

让莱茵生命的折片动画在发出第一条消息后继续播放。

A Windows patch for [Galaxy-2001/Rhine-Lab-Codex-Theme v1.2.2](https://github.com/Galaxy-2001/Rhine-Lab-Codex-Theme/tree/v1.2.2). Keeps the animated watermark in existing conversations and handles the App + Skydive manifest layout. This is an independent community tool.

| 页面 | 原版 1.2.2 | 应用补丁后 |
| --- | --- | --- |
| 空白新聊天 | 动画 | 动画 |
| 已有聊天 | 静态 | 动画 |
| 设置 | 静态 | 静态 |

从托盘菜单取消勾选 **折片与缺口动画**，新旧聊天都会切换成静态背景。持续播放动画可能增加功耗。

> **安装前请了解**　上游主题运行时使用本机调试端口 `127.0.0.1:9436`。其他本机进程也可能控制主题会话，包含其他 Windows 用户的进程。只在可信的个人电脑上运行。暂停动画不会关闭调试端口。请阅读[上游说明](https://github.com/Galaxy-2001/Rhine-Lab-Codex-Theme/tree/v1.2.2#工作方式与兼容范围)。

## 在 Windows 上使用

需要 Windows x64、商店版 `OpenAI.Codex`、Node.js 22 或更新版本、Windows PowerShell 5.1 和 .NET Framework 自带的 x64 C# 编译器。只适配上游 **v1.2.2**。

1. 分别下载[本工具](https://github.com/KELP0303/rhine-chat-motion/archive/refs/heads/main.zip)与[上游 v1.2.2 源码](https://github.com/Galaxy-2001/Rhine-Lab-Codex-Theme/archive/refs/tags/v1.2.2.zip)，解压到两个独立目录。先查看脚本及来源。
2. 将包含 `VERSION`、`runtime`、`scripts` 的整个上游源码文件夹拖到本工具的 **Build.cmd**。也可在工具目录运行 `node prepare.cjs "D:\Projects\Rhine-Lab-Codex-Theme-1.2.2"`。
3. 工具会在源码旁新建工作副本，应用补丁，调用上游构建及安装前检查。看到 **CHECK PASSED**，解压新打开的 dist 中的 **Rhine-ChatMotion-v3-Windows.zip**。此时还未安装。
4. 保存工作。更新旧版时先右键托盘图标，选择 **退出主题管理**。完全退出客户端，再双击新包中的 **安装主题.cmd**。通过桌面上的 **莱茵生命 Codex** 启动。
5. 打开一段已有对话并检查托盘动画开关。恢复官方外观可用安装包中的 **恢复与卸载.cmd**。保留旧安装包即可按上面的退出流程装回之前的版本。

## 兼容性与排错

- 两个清单入口都指向同一个 ChatGPT.exe 时，仅识别恰好一对 App 和 Skydive，并要求开始菜单中存在该包的 `!App`。其他不明确的组合仍会停止。原商店签名、路径和清单检查保留。
- 工具核对 13 个关键源文件的 SHA-256，计算时统一换行、去掉 UTF-8 BOM 和末尾空白。校验范围有限，不能替代对完整源码的审查。请勿使用修改过的源码、之前生成的工作副本或仅供安装的 Windows 包。
- 仅在所有策略范围均未配置且默认策略为 Restricted 时，两个 PowerShell 子进程临时使用 RemoteSigned。不会永久修改策略。若看到 STOP、签名或组织策略错误，停止安装并检查来源与策略，不要关闭系统防护。
- 本仓库只分发补丁工具。安装包由上游构建脚本在本机生成。客户端升级后，清单或页面结构变化可能导致补丁失效。

## 测试

在本工具目录运行 `node --test test.cjs`。测试使用合成样例，覆盖动画条件、入口匹配保护和执行策略选择。Windows 构建和视觉效果需要在本机验收。提交问题时请附版本和错误文本，隐去用户名、聊天内容和凭据。

## 致谢与许可

由 KELP0303 发起并在 Windows 上验证，OpenAI Codex 协助开发与测试。原主题、视觉设计和动画来自 [Galaxy-2001 及上游贡献者](https://github.com/Galaxy-2001/Rhine-Lab-Codex-Theme)。本项目与 OpenAI、游戏版权方及原主题团队无官方隶属关系。

代码采用 [MIT 许可](LICENSE)。图标、品牌和第三方组件遵循[上游权利说明](https://github.com/Galaxy-2001/Rhine-Lab-Codex-Theme/blob/v1.2.2/THIRD_PARTY_NOTICES.md)，不随本工具分发。
