import OpenAI from "openai";
import { logTitle } from "../../utils/log.js";

/**
 * @interface ToolCall
 * @description 定义了大型语言模型（LLM）请求的工具调用（Tool Call）的数据结构。
 */
export interface ToolCall {
    /** @property {string} 工具调用的唯一标识符。 */
    id: string;
    /** @property {{ name: string, arguments: string }} 调用的函数信息。 */
    function: {
        /** @property {string} 被调用的函数名称。 */
        name: string;
        /** @property {string} 以JSON字符串形式表示的函数参数。 */
        arguments: string;
    };
}

/**
 * @class llm_client
 * @description 一个用于与大型语言模型（LLM）进行交互的客户端。
 * 它负责管理对话历史、处理工具调用（Tool Calls）以及与LLM API的流式通信。
 */
export class llm_client {
    /** @private OpenAI SDK 的实例，用于与API进行通信 */
    private llm: OpenAI;
    /** @private 存储用户传入的原始工具对象列表 */
    private tools: any;
    /** @private 当前使用的语言模型的名称 */
    private model: string;
    /** @private 存储整个对话的消息历史记录 */
    private messages: any[];
    /** @private 缓存的、符合OpenAI API格式的工具定义，避免重复计算 */
    private toolDefinitions: OpenAI.Chat.Completions.ChatCompletionTool[];

    /**
     * @constructor
     * @description 初始化 llm_client 实例。
     * @param {any[]} [tools] - (可选) 提供给模型使用的工具函数列表。
     * @param {string} [model] - (可选) 要使用的模型ID，默认为 'deepseek-v3-250324'。
     * @param {string} [system_prompt] - (可选) 设置系统的初始指令（System Prompt）。
     * @param {string} [context] - (可选) 提供给对话的初始上下文。
     */
    constructor(tools?: any, model?: string, system_prompt?: string, context?: string) {
        this.llm = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
            baseURL: process.env.OPENAI_BASE_URL,
        });

        this.tools = tools || [];
        this.model = model || "deepseek-v3-250324";
        this.messages = [];

        if (system_prompt) this.messages.push({ role: "system", content: system_prompt });
        if (context) this.messages.push({ role: "user", content: context });

        // 在构造时即生成并缓存工具定义，提高后续调用的效率
        this.toolDefinitions = this.getToolsDefinition();
    }

    /**
     * @async
     * @method chat
     * @description 向LLM发送提示（prompt），并以流式方式获取响应。
     * 此方法会处理模型的文本输出和工具调用请求。
     * @param {string} [prompt] - (可选) 用户的输入。如果为空，将基于现有对话历史继续生成。
     * @returns {Promise<{ content: string, toolCalls: ToolCall[] }>} 一个Promise，解析后返回包含模型回复内容和工具调用列表的对象。
     */
    async chat(prompt?: string): Promise<{ content: string; toolCalls: ToolCall[] }> {
        logTitle('CHAT');
        // 如果有新的用户输入，则将其添加到消息历史中
        if (prompt) {
            this.messages.push({ role: "user", content: prompt });
        }

        // 创建并发送流式补全请求
        const stream = await this.llm.chat.completions.create({
            model: this.model,
            messages: this.messages,
            stream: true,
            // 仅在存在工具时才传递该参数
            tools: this.toolDefinitions.length > 0 ? this.toolDefinitions : undefined,
        });

        let content = "";
        let toolCalls: ToolCall[] = [];
        logTitle('RESPONSE');
        
        // 异步遍历响应流，逐步构建完整的回复
        for await (const chunk of stream) {
            const delta = chunk.choices[0].delta;
            
            // 处理文本内容块
            if (delta.content) {
                const contentChunk = delta.content || "";
                content += contentChunk;
                process.stdout.write(contentChunk);
            }

            // 处理工具调用块 (Tool Call Chunks)
            if (delta.tool_calls) {
                for (const toolCallChunk of delta.tool_calls) {
                    // 当一个工具调用信息分块到达时，如果是新的则创建，否则追加到现有对象
                    if (toolCalls.length <= toolCallChunk.index) {
                        toolCalls.push({ id: '', function: { name: '', arguments: '' } });
                    }
                    let currentCall = toolCalls[toolCallChunk.index];
                    if (toolCallChunk.id) currentCall.id += toolCallChunk.id;
                    if (toolCallChunk.function?.name) currentCall.function.name += toolCallChunk.function.name;
                    if (toolCallChunk.function?.arguments) currentCall.function.arguments += toolCallChunk.function.arguments;
                }
            }
        }
        
        // 将助手的完整回复（包括文本和工具调用）添加到消息历史中，以备后续对话使用
        this.messages.push({
            role: "assistant",
            content: content,
            tool_calls: toolCalls.map(call => ({ id: call.id, type: "function", function: call.function }))
        });

        return {
            content: content,
            toolCalls: toolCalls,
        };
    }

    /**
     * @method appendToolResult
     * @description 将工具执行的结果追加到消息历史中。
     * 这使得模型可以在下一轮对话中知道工具调用的产出。
     * @param {string} toolCallId - 要关联的工具调用的ID。
     * @param {string} toolOutput - 工具执行后返回的字符串结果。
     */
    public appendToolResult(toolCallId: string, toolOutput: string) {
        this.messages.push({
            role: "tool",
            content: toolOutput,
            tool_call_id: toolCallId
        });
    }

    /**
     * @private
     * @method getToolsDefinition
     * @description 将用户提供的原始工具列表转换为OpenAI API要求的标准格式。
     * 此方法仅在构造函数中调用一次，以提高效率。
     * @returns {OpenAI.Chat.Completions.ChatCompletionTool[]} 格式化后的工具定义数组。
     */
    private getToolsDefinition(): OpenAI.Chat.Completions.ChatCompletionTool[] {
        if (!this.tools || this.tools.length === 0) {
            return [];
        }
        return this.tools.map((tool: any) => ({
            type: "function",
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.inputSchema,
            },
        }));
    }
}