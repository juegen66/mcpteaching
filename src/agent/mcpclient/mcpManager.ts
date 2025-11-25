/**
 * @file MCP服务器管理器
 * @description 负责集中管理多个MCP服务器的连接、工具信息与调用流程，
 * 提供统一的初始化、关闭、状态查询与工具调用接口。
 */
import MCPClient from './index.js';
import path from 'path';

/**
 * MCP服务器配置
 * 描述了连接单个MCP服务器所需的元信息
 */
export interface MCPServerConfig {
    type: "stdio" | "http";
    name: string;
    command: string;
    args: string[];
    description: string;
    url?: string;
}

/**
 * MCPManager
 * 用于批量管理本地的多个MCP服务器：
 *  - 预置默认配置
 *  - 维护服务器连接实例
 *  - 提供工具调用和状态查询
 */
export default class MCPManager {
    private clients: Map<string, MCPClient> = new Map();
    private configs: MCPServerConfig[] = [];

    constructor() {
        this.setupDefaultConfigs();
    }

    /**
     * 初始化默认服务器配置
     * 根据当前项目根目录拼接脚本路径，方便跨平台运行
     */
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

    /**
     * 初始化所有MCP服务器连接
     * - 遍历配置并尝试连接
     * - 将成功的客户端保存到内存
     */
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

    /**
     * 关闭所有服务器连接并清空缓存
     */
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

    /**
     * 根据名称获取指定服务器客户端
     */
    public getClient(serverName: string): MCPClient | undefined {
        return this.clients.get(serverName);
    }

    /**
     * 获取所有客户端的副本，避免外部直接修改内部map
     */
    public getAllClients(): Map<string, MCPClient> {
        return new Map(this.clients);
    }

    /**
     * 返回所有服务器的配置快照
     */
    public getServerConfigs(): MCPServerConfig[] {
        return [...this.configs];
    }

    /**
     * 获取当前连接服务器的工具信息
     * @returns {Array<{serverName: string, tools: any[]}>} 工具列表
     */
    public getAvailableTools(): Array<{serverName: string, tools: any[]}> {
        const result: Array<{serverName: string, tools: any[]}> = [];
        
        for (const [serverName, client] of this.clients) {
            const tools = client.getTools();
            result.push({ serverName, tools });
        }
        
        return result;
    }

    /**
     * 调用指定服务器上的工具
     * @param serverName 目标服务器名称
     * @param toolName 要调用的工具名称
     * @param params 工具参数
     */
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

    /**
     * 判断指定服务器是否已连接
     */
    public isServerConnected(serverName: string): boolean {
        return this.clients.has(serverName);
    }

    /**
     * 获取所有已连接服务器的名称列表
     */
    public getConnectedServers(): string[] {
        return Array.from(this.clients.keys());
    }

    /**
     * 断线重连流程
     * - 若已连接则先关闭
     * - 重新实例化并连接
     */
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

    /**
     * 汇总服务器状态信息，用于展示或调试
     */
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