import MCPClient from './index.js';
import path from 'path';

export interface MCPServerConfig {
    type: "stdio" | "http";
    name: string;
    command: string;
    args: string[];
    description: string;
    url?: string;
}

export default class MCPManager {
    private clients: Map<string, MCPClient> = new Map();
    private configs: MCPServerConfig[] = [];

    constructor() {
        this.setupDefaultConfigs();
    }

    private setupDefaultConfigs() {
        const projectRoot = process.cwd();
        
        this.configs = [
            {   
                type: "stdio",
                name: "crawler",
                command: "python",
                args: [path.join(projectRoot, "mcpserver", "crawler_server.py")],
                description: "网页爬虫服务器 - 提供网页抓取、链接提取、文本提取等功能"
            },
            {
                type: "stdio",
                name: "filesystem",
                command: "node",
                args: [path.join(projectRoot, "mcpserver", "filesystem_server.js")],
                description: "文件系统服务器 - 提供文件读写、目录操作、文件搜索等功能"
            },
            {
                type: "http",
                name: "mcp",
                command: "node",
                args: [path.join(projectRoot, "mcpserver", "demo.js")],
                description: "MCP服务器 - 提供MCP服务",
                url: "http://localhost:3001/sse"
            }
        ];
    }

    public async initializeAll(): Promise<void> {
        console.log("正在初始化所有MCP服务器...");
        
        for (const config of this.configs) {
            try {
                console.log(`正在连接到 ${config.name} 服务器...`);
                const client = new MCPClient(config.name, config.command, config.args, config.type, "0.0.1", config.url);
                await client.init();
                this.clients.set(config.name, client);
                console.log(`✅ ${config.name} 服务器连接成功`);
            } catch (error) {
                console.error(`❌ ${config.name} 服务器连接失败:`, error);
            }
        }
        
        console.log(`总共连接了 ${this.clients.size} 个MCP服务器`);
    }

    public async closeAll(): Promise<void> {
        console.log("正在关闭所有MCP服务器连接...");
        
        for (const [name, client] of this.clients) {
            try {
                await client.close();
                console.log(`✅ ${name} 服务器连接已关闭`);
            } catch (error) {
                console.error(`❌ 关闭 ${name} 服务器时出错:`, error);
            }
        }
        
        this.clients.clear();
    }

    public getClient(serverName: string): MCPClient | undefined {
        return this.clients.get(serverName);
    }

    public getAllClients(): Map<string, MCPClient> {
        return new Map(this.clients);
    }

    public getServerConfigs(): MCPServerConfig[] {
        return [...this.configs];
    }

    public getAvailableTools(): Array<{serverName: string, tools: any[]}> {
        const result: Array<{serverName: string, tools: any[]}> = [];
        
        for (const [serverName, client] of this.clients) {
            const tools = client.getTools();
            result.push({ serverName, tools });
        }
        
        return result;
    }

    public async callTool(serverName: string, toolName: string, params: Record<string, any>): Promise<any> {
        const client = this.clients.get(serverName);
        if (!client) {
            throw new Error(`服务器 ${serverName} 未找到或未连接`);
        }
        
        try {
            const result = await client.callTool(toolName, params);
            return result;
        } catch (error) {
            throw new Error(`调用 ${serverName}.${toolName} 失败: ${error}`);
        }
    }

    public isServerConnected(serverName: string): boolean {
        return this.clients.has(serverName);
    }

    public getConnectedServers(): string[] {
        return Array.from(this.clients.keys());
    }

    public async reconnectServer(serverName: string): Promise<void> {
        const config = this.configs.find(c => c.name === serverName);
        if (!config) {
            throw new Error(`服务器配置 ${serverName} 未找到`);
        }

        // 关闭现有连接
        const existingClient = this.clients.get(serverName);
        if (existingClient) {
            await existingClient.close();
            this.clients.delete(serverName);
        }

        // 重新连接
        const client = new MCPClient(config.name, config.command, config.args, config.type, "0.0.1", config.url);
        await client.init();
        this.clients.set(serverName, client);
        
        console.log(`✅ ${serverName} 服务器重新连接成功`);
    }

    public getServerStatus(): Array<{name: string, connected: boolean, toolCount: number, description: string}> {
        return this.configs.map(config => {
            const client = this.clients.get(config.name);
            return {
                name: config.name,
                connected: !!client,
                toolCount: client ? client.getTools().length : 0,
                description: config.description
            };
        });
    }
} 