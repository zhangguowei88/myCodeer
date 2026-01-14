# ai-agent-vscode

一个集成 DeepSeek 大模型的 VSCode 智能助手插件，支持在编辑器内与 AI 对话，并自动将生成的代码写入指定文件。

## 功能简介

- 支持与 DeepSeek 模型多轮对话
- 可将 AI 生成的代码一键写入指定文件
- 支持自定义目标文件路径
- 适用于代码生成、智能问答、辅助开发等场景

## 安装与依赖

1. 克隆本项目到本地
2. 安装依赖（需 Node.js 环境）：
   ```bash
   npm install
   ```
3. 依赖说明：
   - `node-fetch` 用于主进程 API 调用

## DeepSeek API Key 配置

请在 [`src/extension.ts`](ai-agent-vscode/src/extension.ts:135) 中将 `DEEPSEEK_API_KEY` 替换为你的 DeepSeek API Key。

如需更灵活配置，可扩展为 VSCode 设置项。

## 使用方法

1. 在 VSCode 命令面板（Cmd+Shift+P）输入并运行：
   ```
   AI Agent: 打开对话窗口
   ```
2. 在弹出的对话窗口输入问题，与 AI 进行交流。
3. 若 AI 回复为代码，可填写目标文件路径，点击“写入代码”按钮，自动写入指定文件。

## 常见问题

- **API Key 未配置或错误**：请确保已正确填写 DeepSeek API Key。
- **写入失败**：请检查目标文件路径是否正确，或有无写入权限。
- **依赖缺失**：请确保已执行 `npm install` 并安装所有依赖。

## 版本说明

- v0.0.1 初始版本，支持对话与代码写入

## 支持与反馈

如有问题或建议，请在项目仓库提交 Issue。

---

**Enjoy AI Coding!**
