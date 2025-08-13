import { logTitle } from "../utils/log.js";
import MCPClient from "./mcpclient/index.js";
import { llm_client } from "./llm/index.js";

export default class Agent {
    private model: string;
    private systemPrompt: string;
    private context: string;
    private mcpClients: MCPClient[];
    private llm: llm_client | null = null;

    constructor(model: string, mcpClients: MCPClient[], systemPrompt: string = '', context: string = '') {
        this.mcpClients = mcpClients;
        this.model = model;
        this.systemPrompt = systemPrompt;
        this.context = context;
    }

    async init() {
        logTitle('TOOLS');
        for await (const client of this.mcpClients) {
            await client.init();
        }
        const tools = this.mcpClients.flatMap(client => client.getTools());
        this.llm = new llm_client(tools, this.model, this.systemPrompt, this.context);
    }


    async close() {
        for await (const client of this.mcpClients) {
            await client.close();
        }
    }

    async invoke(input: string) {
        if (!this.llm) throw new Error('Agent not initialized');
        let response =  await this.llm.chat(input);
        while(true){

            if (response.toolCalls.length > 0) {
                console.log("有工具调用");
                for (const toolCall of response.toolCalls) {
                    const mcp = this.mcpClients.find(client => client.getTools().some((t: any) => t.name === toolCall.function.name));
                    if (mcp) {
                        logTitle(`TOOL USE`);
                        console.log(`Calling tool: ${toolCall.function.name}`);
                        console.log(`Arguments: ${toolCall.function.arguments}`);
                        const result = await mcp.callTool(toolCall.function.name, JSON.parse(toolCall.function.arguments));
                        console.log(`Result: ${JSON.stringify(result)}`);
                        this.llm.appendToolResult(toolCall.id, JSON.stringify(result));
                    } else {
                        this.llm.appendToolResult(toolCall.id, 'Tool not found');
                    }
                }
                // 工具调用后,继续对话
                response = await this.llm.chat();
                continue
            }
            break;
        }
        await this.close();
        return response.content;
    }
}
