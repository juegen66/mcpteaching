#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const readline = __importStar(require("readline"));
const fs_1 = require("fs");
class FileSystemMCPServer {
    constructor() {
        this.allowedPaths = [];
        // 设置允许访问的路径（出于安全考虑）
        this.allowedPaths = [
            process.cwd(),
            path.join(process.cwd(), 'data'),
            path.join(process.cwd(), 'temp'),
            path.join(process.cwd(), 'uploads')
        ];
    }
    isPathAllowed(targetPath) {
        const resolvedPath = path.resolve(targetPath);
        return this.allowedPaths.some(allowedPath => resolvedPath.startsWith(path.resolve(allowedPath)));
    }
    getTools() {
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
    readFile(filePath_1) {
        return __awaiter(this, arguments, void 0, function* (filePath, encoding = 'utf8') {
            if (!this.isPathAllowed(filePath)) {
                throw new Error(`Access denied: ${filePath}`);
            }
            const content = yield fs.readFile(filePath, encoding);
            const stats = yield fs.stat(filePath);
            return {
                path: filePath,
                content: content,
                size: stats.size,
                modified: stats.mtime,
                encoding: encoding
            };
        });
    }
    writeFile(filePath_1, content_1) {
        return __awaiter(this, arguments, void 0, function* (filePath, content, encoding = 'utf8') {
            if (!this.isPathAllowed(filePath)) {
                throw new Error(`Access denied: ${filePath}`);
            }
            // 确保目录存在
            const dir = path.dirname(filePath);
            yield fs.mkdir(dir, { recursive: true });
            yield fs.writeFile(filePath, content, encoding);
            const stats = yield fs.stat(filePath);
            return {
                path: filePath,
                size: stats.size,
                modified: stats.mtime,
                message: "File written successfully"
            };
        });
    }
    appendFile(filePath_1, content_1) {
        return __awaiter(this, arguments, void 0, function* (filePath, content, encoding = 'utf8') {
            if (!this.isPathAllowed(filePath)) {
                throw new Error(`Access denied: ${filePath}`);
            }
            yield fs.appendFile(filePath, content, encoding);
            const stats = yield fs.stat(filePath);
            return {
                path: filePath,
                size: stats.size,
                modified: stats.mtime,
                message: "Content appended successfully"
            };
        });
    }
    listDirectory(dirPath_1) {
        return __awaiter(this, arguments, void 0, function* (dirPath, recursive = false) {
            if (!this.isPathAllowed(dirPath)) {
                throw new Error(`Access denied: ${dirPath}`);
            }
            const items = [];
            const scanDirectory = (currentPath_1, ...args_1) => __awaiter(this, [currentPath_1, ...args_1], void 0, function* (currentPath, depth = 0) {
                const entries = yield fs.readdir(currentPath);
                for (const entry of entries) {
                    const fullPath = path.join(currentPath, entry);
                    const stats = yield fs.stat(fullPath);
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
                        yield scanDirectory(fullPath, depth + 1);
                    }
                }
            });
            yield scanDirectory(dirPath);
            return {
                directory: dirPath,
                recursive: recursive,
                total_items: items.length,
                items: items
            };
        });
    }
    createDirectory(dirPath_1) {
        return __awaiter(this, arguments, void 0, function* (dirPath, recursive = true) {
            if (!this.isPathAllowed(dirPath)) {
                throw new Error(`Access denied: ${dirPath}`);
            }
            yield fs.mkdir(dirPath, { recursive });
            return {
                path: dirPath,
                message: "Directory created successfully"
            };
        });
    }
    deleteFile(filePath_1) {
        return __awaiter(this, arguments, void 0, function* (filePath, recursive = false) {
            if (!this.isPathAllowed(filePath)) {
                throw new Error(`Access denied: ${filePath}`);
            }
            const stats = yield fs.stat(filePath);
            if (stats.isDirectory()) {
                yield fs.rmdir(filePath, { recursive });
            }
            else {
                yield fs.unlink(filePath);
            }
            return {
                path: filePath,
                type: stats.isDirectory() ? 'directory' : 'file',
                message: "Deleted successfully"
            };
        });
    }
    getFileStats(filePath) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.isPathAllowed(filePath)) {
                throw new Error(`Access denied: ${filePath}`);
            }
            const stats = yield fs.stat(filePath);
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
        });
    }
    copyFile(source_1, destination_1) {
        return __awaiter(this, arguments, void 0, function* (source, destination, overwrite = false) {
            if (!this.isPathAllowed(source) || !this.isPathAllowed(destination)) {
                throw new Error(`Access denied`);
            }
            if (!overwrite && (0, fs_1.existsSync)(destination)) {
                throw new Error(`Destination file already exists: ${destination}`);
            }
            // 确保目标目录存在
            const dir = path.dirname(destination);
            yield fs.mkdir(dir, { recursive: true });
            yield fs.copyFile(source, destination);
            return {
                source: source,
                destination: destination,
                message: "File copied successfully"
            };
        });
    }
    moveFile(source, destination) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.isPathAllowed(source) || !this.isPathAllowed(destination)) {
                throw new Error(`Access denied`);
            }
            // 确保目标目录存在
            const dir = path.dirname(destination);
            yield fs.mkdir(dir, { recursive: true });
            yield fs.rename(source, destination);
            return {
                source: source,
                destination: destination,
                message: "File moved successfully"
            };
        });
    }
    searchFiles(directory, pattern, content) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.isPathAllowed(directory)) {
                throw new Error(`Access denied: ${directory}`);
            }
            const results = [];
            const globPattern = new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.'));
            const searchDirectory = (currentPath) => __awaiter(this, void 0, void 0, function* () {
                try {
                    const entries = yield fs.readdir(currentPath);
                    for (const entry of entries) {
                        const fullPath = path.join(currentPath, entry);
                        const stats = yield fs.stat(fullPath);
                        if (stats.isDirectory()) {
                            yield searchDirectory(fullPath);
                        }
                        else if (globPattern.test(entry)) {
                            const result = {
                                path: fullPath,
                                name: entry,
                                size: stats.size,
                                modified: stats.mtime
                            };
                            // 如果指定了内容搜索
                            if (content) {
                                try {
                                    const fileContent = yield fs.readFile(fullPath, 'utf8');
                                    if (fileContent.includes(content)) {
                                        result.contentMatch = true;
                                        // 找到匹配行
                                        const lines = fileContent.split('\n');
                                        const matchingLines = lines
                                            .map((line, index) => ({ line: line.trim(), number: index + 1 }))
                                            .filter(item => item.line.includes(content));
                                        result.matches = matchingLines;
                                    }
                                }
                                catch (e) {
                                    // 忽略无法读取的文件
                                }
                            }
                            if (!content || result.contentMatch) {
                                results.push(result);
                            }
                        }
                    }
                }
                catch (e) {
                    // 忽略无法访问的目录
                }
            });
            yield searchDirectory(directory);
            return {
                directory: directory,
                pattern: pattern,
                content_search: content,
                total_results: results.length,
                results: results
            };
        });
    }
    handleToolCall(name, args) {
        return __awaiter(this, void 0, void 0, function* () {
            switch (name) {
                case 'read_file':
                    return yield this.readFile(args.path, args.encoding);
                case 'write_file':
                    return yield this.writeFile(args.path, args.content, args.encoding);
                case 'append_file':
                    return yield this.appendFile(args.path, args.content, args.encoding);
                case 'list_directory':
                    return yield this.listDirectory(args.path, args.recursive);
                case 'create_directory':
                    return yield this.createDirectory(args.path, args.recursive);
                case 'delete_file':
                    return yield this.deleteFile(args.path, args.recursive);
                case 'file_stats':
                    return yield this.getFileStats(args.path);
                case 'copy_file':
                    return yield this.copyFile(args.source, args.destination, args.overwrite);
                case 'move_file':
                    return yield this.moveFile(args.source, args.destination);
                case 'search_files':
                    return yield this.searchFiles(args.directory, args.pattern, args.content);
                default:
                    throw new Error(`Unknown tool: ${name}`);
            }
        });
    }
    start() {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, e_1, _b, _c;
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout,
                terminal: false
            });
            try {
                for (var _d = true, rl_1 = __asyncValues(rl), rl_1_1; rl_1_1 = yield rl_1.next(), _a = rl_1_1.done, !_a; _d = true) {
                    _c = rl_1_1.value;
                    _d = false;
                    const line = _c;
                    try {
                        const request = JSON.parse(line);
                        let response = {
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
                                    const result = yield this.handleToolCall(request.params.name, request.params.arguments);
                                    response.result = {
                                        content: [{
                                                type: "text",
                                                text: JSON.stringify(result, null, 2)
                                            }]
                                    };
                                }
                                catch (error) {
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
                    }
                    catch (error) {
                        const errorResponse = {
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
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (!_d && !_a && (_b = rl_1.return)) yield _b.call(rl_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
        });
    }
}
// 启动服务器
const server = new FileSystemMCPServer();
server.start().catch(console.error);
