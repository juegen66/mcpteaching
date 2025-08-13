#!/usr/bin/env node

import * as fs from 'fs/promises';
import * as path from 'path';
import * as readline from 'readline';
import { createReadStream, createWriteStream, existsSync } from 'fs';
import { pipeline } from 'stream/promises';

interface MCPRequest {
    jsonrpc: string;
    id?: string | number;
    method: string;
    params?: any;
}

interface MCPResponse {
    jsonrpc: string;
    id?: string | number;
    result?: any;
    error?: {
        code: number;
        message: string;
    };
}

interface Tool {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: Record<string, any>;
        required: string[];
    };
}

class FileSystemMCPServer {
    private allowedPaths: string[] = [];
    
    constructor() {
        // 设置允许访问的路径（出于安全考虑）
        this.allowedPaths = [
            process.cwd(),
            path.join(process.cwd(), 'data'),
            path.join(process.cwd(), 'temp'),
            path.join(process.cwd(), 'uploads')
        ];
    }

    private isPathAllowed(targetPath: string): boolean {
        const resolvedPath = path.resolve(targetPath);
        return this.allowedPaths.some(allowedPath => 
            resolvedPath.startsWith(path.resolve(allowedPath))
        );
    }

    private getTools(): Tool[] {
        return [
            {
                name: "read_file",
                description: "读取文件内容",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要读取的文件路径"
                        },
                        encoding: {
                            type: "string",
                            description: "文件编码",
                            default: "utf8"
                        }
                    },
                    required: ["path"]
                }
            },
            {
                name: "write_file",
                description: "写入文件内容",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要写入的文件路径"
                        },
                        content: {
                            type: "string",
                            description: "要写入的内容"
                        },
                        encoding: {
                            type: "string",
                            description: "文件编码",
                            default: "utf8"
                        }
                    },
                    required: ["path", "content"]
                }
            },
            {
                name: "append_file",
                description: "追加内容到文件",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要追加内容的文件路径"
                        },
                        content: {
                            type: "string",
                            description: "要追加的内容"
                        },
                        encoding: {
                            type: "string",
                            description: "文件编码",
                            default: "utf8"
                        }
                    },
                    required: ["path", "content"]
                }
            },
            {
                name: "list_directory",
                description: "列出目录内容",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要列出的目录路径"
                        },
                        recursive: {
                            type: "boolean",
                            description: "是否递归列出子目录",
                            default: false
                        }
                    },
                    required: ["path"]
                }
            },
            {
                name: "create_directory",
                description: "创建目录",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要创建的目录路径"
                        },
                        recursive: {
                            type: "boolean",
                            description: "是否递归创建父目录",
                            default: true
                        }
                    },
                    required: ["path"]
                }
            },
            {
                name: "delete_file",
                description: "删除文件或目录",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要删除的文件或目录路径"
                        },
                        recursive: {
                            type: "boolean",
                            description: "如果是目录，是否递归删除",
                            default: false
                        }
                    },
                    required: ["path"]
                }
            },
            {
                name: "file_stats",
                description: "获取文件或目录信息",
                inputSchema: {
                    type: "object",
                    properties: {
                        path: {
                            type: "string",
                            description: "要获取信息的文件或目录路径"
                        }
                    },
                    required: ["path"]
                }
            },
            {
                name: "copy_file",
                description: "复制文件",
                inputSchema: {
                    type: "object",
                    properties: {
                        source: {
                            type: "string",
                            description: "源文件路径"
                        },
                        destination: {
                            type: "string",
                            description: "目标文件路径"
                        },
                        overwrite: {
                            type: "boolean",
                            description: "是否覆盖已存在的文件",
                            default: false
                        }
                    },
                    required: ["source", "destination"]
                }
            },
            {
                name: "move_file",
                description: "移动或重命名文件",
                inputSchema: {
                    type: "object",
                    properties: {
                        source: {
                            type: "string",
                            description: "源文件路径"
                        },
                        destination: {
                            type: "string",
                            description: "目标文件路径"
                        }
                    },
                    required: ["source", "destination"]
                }
            },
            {
                name: "search_files",
                description: "搜索文件",
                inputSchema: {
                    type: "object",
                    properties: {
                        directory: {
                            type: "string",
                            description: "搜索目录"
                        },
                        pattern: {
                            type: "string",
                            description: "搜索模式（支持通配符）"
                        },
                        content: {
                            type: "string",
                            description: "搜索文件内容（可选）"
                        }
                    },
                    required: ["directory", "pattern"]
                }
            }
        ];
    }

    private async readFile(filePath: string, encoding: string = 'utf8'): Promise<any> {
        if (!this.isPathAllowed(filePath)) {
            throw new Error(`Access denied: ${filePath}`);
        }
        
        const content = await fs.readFile(filePath, encoding as BufferEncoding);
        const stats = await fs.stat(filePath);
        
        return {
            path: filePath,
            content: content,
            size: stats.size,
            modified: stats.mtime,
            encoding: encoding
        };
    }

    private async writeFile(filePath: string, content: string, encoding: string = 'utf8'): Promise<any> {
        if (!this.isPathAllowed(filePath)) {
            throw new Error(`Access denied: ${filePath}`);
        }
        
        // 确保目录存在
        const dir = path.dirname(filePath);
        await fs.mkdir(dir, { recursive: true });
        
        await fs.writeFile(filePath, content, encoding as BufferEncoding);
        const stats = await fs.stat(filePath);
        
        return {
            path: filePath,
            size: stats.size,
            modified: stats.mtime,
            message: "File written successfully"
        };
    }

    private async appendFile(filePath: string, content: string, encoding: string = 'utf8'): Promise<any> {
        if (!this.isPathAllowed(filePath)) {
            throw new Error(`Access denied: ${filePath}`);
        }
        
        await fs.appendFile(filePath, content, encoding as BufferEncoding);
        const stats = await fs.stat(filePath);
        
        return {
            path: filePath,
            size: stats.size,
            modified: stats.mtime,
            message: "Content appended successfully"
        };
    }

    private async listDirectory(dirPath: string, recursive: boolean = false): Promise<any> {
        if (!this.isPathAllowed(dirPath)) {
            throw new Error(`Access denied: ${dirPath}`);
        }
        
        const items: any[] = [];
        
        const scanDirectory = async (currentPath: string, depth: number = 0) => {
            const entries = await fs.readdir(currentPath);
            
            for (const entry of entries) {
                const fullPath = path.join(currentPath, entry);
                const stats = await fs.stat(fullPath);
                
                const item = {
                    name: entry,
                    path: fullPath,
                    type: stats.isDirectory() ? 'directory' : 'file',
                    size: stats.size,
                    modified: stats.mtime,
                    depth: depth
                };
                
                items.push(item);
                
                if (recursive && stats.isDirectory()) {
                    await scanDirectory(fullPath, depth + 1);
                }
            }
        };
        
        await scanDirectory(dirPath);
        
        return {
            directory: dirPath,
            recursive: recursive,
            total_items: items.length,
            items: items
        };
    }

    private async createDirectory(dirPath: string, recursive: boolean = true): Promise<any> {
        if (!this.isPathAllowed(dirPath)) {
            throw new Error(`Access denied: ${dirPath}`);
        }
        
        await fs.mkdir(dirPath, { recursive });
        
        return {
            path: dirPath,
            message: "Directory created successfully"
        };
    }

    private async deleteFile(filePath: string, recursive: boolean = false): Promise<any> {
        if (!this.isPathAllowed(filePath)) {
            throw new Error(`Access denied: ${filePath}`);
        }
        
        const stats = await fs.stat(filePath);
        
        if (stats.isDirectory()) {
            await fs.rmdir(filePath, { recursive });
        } else {
            await fs.unlink(filePath);
        }
        
        return {
            path: filePath,
            type: stats.isDirectory() ? 'directory' : 'file',
            message: "Deleted successfully"
        };
    }

    private async getFileStats(filePath: string): Promise<any> {
        if (!this.isPathAllowed(filePath)) {
            throw new Error(`Access denied: ${filePath}`);
        }
        
        const stats = await fs.stat(filePath);
        
        return {
            path: filePath,
            type: stats.isDirectory() ? 'directory' : 'file',
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime,
            accessed: stats.atime,
            permissions: stats.mode,
            isReadable: true,
            isWritable: true
        };
    }

    private async copyFile(source: string, destination: string, overwrite: boolean = false): Promise<any> {
        if (!this.isPathAllowed(source) || !this.isPathAllowed(destination)) {
            throw new Error(`Access denied`);
        }
        
        if (!overwrite && existsSync(destination)) {
            throw new Error(`Destination file already exists: ${destination}`);
        }
        
        // 确保目标目录存在
        const dir = path.dirname(destination);
        await fs.mkdir(dir, { recursive: true });
        
        await fs.copyFile(source, destination);
        
        return {
            source: source,
            destination: destination,
            message: "File copied successfully"
        };
    }

    private async moveFile(source: string, destination: string): Promise<any> {
        if (!this.isPathAllowed(source) || !this.isPathAllowed(destination)) {
            throw new Error(`Access denied`);
        }
        
        // 确保目标目录存在
        const dir = path.dirname(destination);
        await fs.mkdir(dir, { recursive: true });
        
        await fs.rename(source, destination);
        
        return {
            source: source,
            destination: destination,
            message: "File moved successfully"
        };
    }

    private async searchFiles(directory: string, pattern: string, content?: string): Promise<any> {
        if (!this.isPathAllowed(directory)) {
            throw new Error(`Access denied: ${directory}`);
        }
        
        const results: any[] = [];
        const globPattern = new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.'));
        
        const searchDirectory = async (currentPath: string) => {
            try {
                const entries = await fs.readdir(currentPath);
                
                for (const entry of entries) {
                    const fullPath = path.join(currentPath, entry);
                    const stats = await fs.stat(fullPath);
                    
                    if (stats.isDirectory()) {
                        await searchDirectory(fullPath);
                    } else if (globPattern.test(entry)) {
                        const result: any = {
                            path: fullPath,
                            name: entry,
                            size: stats.size,
                            modified: stats.mtime
                        };
                        
                        // 如果指定了内容搜索
                        if (content) {
                            try {
                                const fileContent = await fs.readFile(fullPath, 'utf8');
                                if (fileContent.includes(content)) {
                                    result.contentMatch = true;
                                    // 找到匹配行
                                    const lines = fileContent.split('\n');
                                    const matchingLines = lines
                                        .map((line, index) => ({ line: line.trim(), number: index + 1 }))
                                        .filter(item => item.line.includes(content));
                                    result.matches = matchingLines;
                                }
                            } catch (e) {
                                // 忽略无法读取的文件
                            }
                        }
                        
                        if (!content || result.contentMatch) {
                            results.push(result);
                        }
                    }
                }
            } catch (e) {
                // 忽略无法访问的目录
            }
        };
        
        await searchDirectory(directory);
        
        return {
            directory: directory,
            pattern: pattern,
            content_search: content,
            total_results: results.length,
            results: results
        };
    }

    private async handleToolCall(name: string, args: any): Promise<any> {
        switch (name) {
            case 'read_file':
                return await this.readFile(args.path, args.encoding);
            case 'write_file':
                return await this.writeFile(args.path, args.content, args.encoding);
            case 'append_file':
                return await this.appendFile(args.path, args.content, args.encoding);
            case 'list_directory':
                return await this.listDirectory(args.path, args.recursive);
            case 'create_directory':
                return await this.createDirectory(args.path, args.recursive);
            case 'delete_file':
                return await this.deleteFile(args.path, args.recursive);
            case 'file_stats':
                return await this.getFileStats(args.path);
            case 'copy_file':
                return await this.copyFile(args.source, args.destination, args.overwrite);
            case 'move_file':
                return await this.moveFile(args.source, args.destination);
            case 'search_files':
                return await this.searchFiles(args.directory, args.pattern, args.content);
            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    }

    public async start(): Promise<void> {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            terminal: false
        });

        for await (const line of rl) {
            try {
                const request: MCPRequest = JSON.parse(line);
                let response: MCPResponse = {
                    jsonrpc: "2.0",
                    id: request.id
                };

                switch (request.method) {
                    case 'initialize':
                        response.result = {
                            protocolVersion: "2024-11-05",
                            capabilities: {
                                tools: {}
                            },
                            serverInfo: {
                                name: "filesystem-server",
                                version: "1.0.0"
                            }
                        };
                        break;

                    case 'tools/list':
                        response.result = {
                            tools: this.getTools()
                        };
                        break;

                    case 'tools/call':
                        try {
                            const result = await this.handleToolCall(
                                request.params.name,
                                request.params.arguments
                            );
                            response.result = {
                                content: [{
                                    type: "text",
                                    text: JSON.stringify(result, null, 2)
                                }]
                            };
                        } catch (error) {
                            response.error = {
                                code: -32603,
                                message: `Tool execution failed: ${error instanceof Error ? error.message : String(error)}`
                            };
                        }
                        break;

                    case 'notifications/initialized':
                        continue; // 忽略初始化通知
                        
                    default:
                        response.error = {
                            code: -32601,
                            message: `Method not found: ${request.method}`
                        };
                        break;
                }

                console.log(JSON.stringify(response));
            } catch (error) {
                const errorResponse: MCPResponse = {
                    jsonrpc: "2.0",
                    error: {
                        code: -32700,
                        message: `Parse error: ${error instanceof Error ? error.message : String(error)}`
                    }
                };
                console.log(JSON.stringify(errorResponse));
            }
        }
    }
}

// 启动服务器
const server = new FileSystemMCPServer();
server.start().catch(console.error); 