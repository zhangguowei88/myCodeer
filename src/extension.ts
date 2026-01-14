// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
// @ts-ignore
import fetch from 'node-fetch';
// @ts-ignore
import { HttpsProxyAgent } from 'https-proxy-agent';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "ai-agent-vscode" is now active!');

	// helloWorld 示例命令
	const helloDisposable = vscode.commands.registerCommand('ai-agent-vscode.helloWorld', () => {
		vscode.window.showInformationMessage('Hello World from ai-agent-vscode!');
	});
	context.subscriptions.push(helloDisposable);

	// AI Agent 对话窗口命令
	const chatDisposable = vscode.commands.registerCommand('ai-agent-vscode.openChat', () => {
		const panel = vscode.window.createWebviewPanel(
			'aiAgentChat', // 标识
			'AI Agent 对话', // 标题
			vscode.ViewColumn.One, // 显示位置
			{
				enableScripts: true,
			}
		);

		// Webview HTML 内容
		panel.webview.html = getWebviewContent();

		// 监听 Webview 消息
		panel.webview.onDidReceiveMessage(
			async message => {
				if (message.command === 'writeCode') {
					const { code, filePath } = message;
					writeCodeToFile(code, filePath, panel);
				}
				if (message.command === 'askAI') {
					const userInput = message.text;
					const reply = await callDeepSeekAPI(userInput);
					panel.webview.postMessage({ command: 'aiReply', reply });
					// 自动写入到文件（如已填写路径）
					// 自动写入到 src/ai_reply.txt
					await writeCodeToFile(reply, 'src/ai_reply.txt', panel);
				}
			},
			undefined,
			context.subscriptions
		);
	});
	context.subscriptions.push(chatDisposable);
}

// 生成 Webview HTML
function getWebviewContent(): string {
	return `
		<!DOCTYPE html>
		<html lang="zh-CN">
		<head>
			<meta charset="UTF-8">
			<title>AI Agent 对话</title>
			<style>
			body { font-family: sans-serif; margin: 0; padding: 10px; }
			#chat { height: 300px; overflow-y: auto; border: 1px solid #ccc; margin-bottom: 10px; padding: 5px; }
			#input { width: 80%; }
			#send { width: 18%; }
			</style>
		</head>
		<body>
			<div id="chat"></div>
			<input id="input" type="text" placeholder="请输入问题..." />
			<button id="send">发送</button>
			<button id="writeCode">写入代码</button>
			<input id="filePath" type="text" placeholder="写入文件路径，如 src/demo.ts" style="width:60%;margin-left:10px;" />
			<script>
			const chat = document.getElementById('chat');
			const input = document.getElementById('input');
			const send = document.getElementById('send');
			const writeCode = document.getElementById('writeCode');
			const filePath = document.getElementById('filePath');
			let lastAIReply = '';

				send.onclick = () => {
					const text = input.value;
					if (!text) return;
					chat.innerHTML += '<div><b>用户：</b>' + text + '</div>';
					input.value = '';
					window.vscodeApi = window.vscodeApi || acquireVsCodeApi();
					window.vscodeApi.postMessage({ command: 'askAI', text });
				};

				writeCode.onclick = () => {
					if (!lastAIReply) {
						alert('请先与 AI 对话，获取代码内容');
						return;
					}
					const path = filePath.value.trim();
					if (!path) {
						alert('请输入要写入的文件路径');
						return;
					}
					window.vscodeApi = window.vscodeApi || acquireVsCodeApi();
					window.vscodeApi.postMessage({ command: 'writeCode', code: lastAIReply, filePath: path });
					alert('已请求写入代码到 ' + path);
				};

				window.addEventListener('message', event => {
					const message = event.data;
					if (message.command === 'aiReply') {
						chat.innerHTML += '<div><b>AI：</b>' + message.reply + '</div>';
						chat.scrollTop = chat.scrollHeight;
						lastAIReply = message.reply;
					}
				});
			</script>
					}
					
				});
			</script>
		</body>
		</html>
	`;
}

export async function writeCodeToFile(code: string, filePath: string, panel?: vscode.WebviewPanel) {
	const fs = require('fs');
	const path = require('path');
	const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
	const normalizedWorkspaceRoot = path.normalize(workspaceRoot);
	const sanitizedInput = path.isAbsolute(filePath)
		? path.relative(path.parse(filePath).root, filePath)
		: filePath;
	const absFilePath = path.normalize(path.join(normalizedWorkspaceRoot, sanitizedInput));
	const dir = path.dirname(absFilePath);
	// 只在 dir 不是 '.' 且不是空字符串且不是根目录时创建目录
	if (
		dir &&
		dir !== '.' &&
		dir !== '/' &&
		!fs.existsSync(dir)
	) {
		try {
			fs.mkdirSync(dir, { recursive: true });
		} catch (err: any) {
			if (panel) {
				panel.webview.postMessage({
					command: 'writeResult',
					success: false,
					filePath,
					message: `目录创建失败: ${err.message}`
				});
			}
			return;
		}
	}
	// 直接用 Node.js 写入文件，避免 WorkspaceEdit 异步和权限问题
	try {
		fs.writeFileSync(absFilePath, code + '\n', { encoding: 'utf8' });
		if (panel) {
			panel.webview.postMessage({
				command: 'writeResult',
				success: true,
				filePath,
				message: `代码已成功写入 ${filePath}`
			});
		}
	} catch (err: any) {
		if (panel) {
			panel.webview.postMessage({
				command: 'writeResult',
				success: false,
				filePath,
				message: `写入异常: ${err.message}`
			});
		}
	}
}
// DeepSeek API Key（建议后续用 VSCode配置项管理）
const DEEPSEEK_API_KEY = 'XXX'; // TODO: 替换为你的真实API Key

// 主进程调用 DeepSeek API
async function callDeepSeekAPI(userInput: string): Promise<string> {
	const endpoint = 'https://api.deepseek.com/v1/chat/completions';
	const payload = {
		model: 'deepseek-chat',
		messages: [
			{ role: 'user', content: userInput }
		]
	};
	try {
		// 检查并禁用环境代理
		// 强制不使用代理
		const res = await fetch(endpoint, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
			},
			body: JSON.stringify(payload),
			agent: false,
		});
		console.log(res,'resss')
		if (!res.ok) {
			return `API 请求失败: ${res.status}`;
		}
		const data = await res.json() as {
			choices?: Array<{ message?: { content?: string } }>
		};
		return data.choices?.[0]?.message?.content || '未获取到有效回复';
	} catch (err: any) {
		return `API 调用异常sss: ${err.message}`;
	}
}

// This method is called when your extension is deactivated
function deactivate() {}

// 调试 VSCode 插件的步骤如下（已结合你的 launch.json 配置）：

// 1. 在项目根目录运行 `npm install && npm run compile`，确保依赖和编译无误。
// 2. 打开 VSCode，按 `F5` 或点击“运行和调试”→“Run Extension”，会自动使用 [`.vscode/launch.json`](.vscode/launch.json:1) 配置，启动“扩展开发主机”窗口。
// 3. 在 [`src/extension.ts`](src/extension.ts:1) 代码中设置断点，触发插件功能即可断点调试。
// 4. 日志输出可在“扩展开发主机”窗口的“输出”面板（选择“Extension Host”）查看。

// 你的 launch.json 已正确配置了 extensionHost 类型调试，支持源码断点和自动编译。按照上述流程即可高效调试你的 VSCode 插件。
