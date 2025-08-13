import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { Tool } from "@modelcontextprotocol/sdk/types.js";

export default class MCPClient {
    private mcp: Client;
    private command: string;
    private args: string[]
    private transport: StdioClientTransport | SSEClientTransport | null = null;
    private tools: Tool[] = [];
    private type: "stdio" | "http";
    private url?: string;

    constructor(name: string, command: string, args: string[], type: "stdio" | "http", version?: string, url?: string) {
        this.mcp = new Client({ name, version: version || "0.0.1" });
        this.command = command;
        this.args = args;
        this.type = type;
        this.url = url;
    }

    public async init() {
        await this.connectToServer();
    }

    public async close() {
        await this.mcp.close();
    }

    public getTools() {
        return this.tools;
    }

    public callTool(name: string, params: Record<string, any>) {
        return this.mcp.callTool({
            name,
            arguments: params,
        });
    }

    private async connectToServer() {
        try {
            if (this.type === "stdio") {
            this.transport = new StdioClientTransport({
                command: this.command,
                args: this.args,
            });
            } else if (this.type === "http") {
                
              this.transport = new SSEClientTransport(new URL(this.url!));
            }
            await this.mcp.connect(this.transport as StdioClientTransport | SSEClientTransport);

            const toolsResult = await this.mcp.listTools();
            this.tools = toolsResult.tools.map((tool) => {
                return {
                    name: tool.name,
                    description: tool.description,
                    inputSchema: tool.inputSchema,
                };
            });
            console.log(
                "Connected to server with tools:",
                this.tools.map(({ name }) => name)
            );
        } catch (e) {
            console.log("Failed to connect to MCP server: ", e);
            throw e;
        }
    }
}