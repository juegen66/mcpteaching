"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var express = require("express");
var mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
var sse_js_1 = require("@modelcontextprotocol/sdk/server/sse.js");
var zod_1 = require("zod");
// 1. 封装 MCP 服务配置
// 为了代码整洁和复用，我们创建一个函数来注册所有的工具和资源。
function configureMcpServer(server) {
    var _this = this;
    // 注册一个工具：加法计算器
    server.registerTool("add", {
        title: "Addition Tool",
        description: "Add two numbers",
        inputSchema: { a: zod_1.z.number(), b: zod_1.z.number() }
    }, function (_a) { return __awaiter(_this, [_a], void 0, function (_b) {
        var a = _b.a, b = _b.b;
        return __generator(this, function (_c) {
            return [2 /*return*/, ({
                    content: [{ type: "text", text: String(a + b) }]
                })];
        });
    }); });
    // 注册一个资源：动态问候语
    server.registerResource("greeting", new mcp_js_1.ResourceTemplate("greeting://{name}", { list: undefined }), {
        title: "Greeting Resource",
        description: "Dynamic greeting generator"
    }, function (uri_1, _a) { return __awaiter(_this, [uri_1, _a], void 0, function (uri, _b) {
        var name = _b.name;
        return __generator(this, function (_c) {
            return [2 /*return*/, ({
                    contents: [{
                            uri: uri.href,
                            text: "Hello, ".concat(name, "!")
                        }]
                })];
        });
    }); });
}
// 2. 初始化 Express 应用
function initExpress() {
    var _this = this;
    var app = express();
    var PORT = process.env.PORT || 3000;
    // 存储活跃的服务器实例
    var activeServer = null;
    // 使用 express.json() 中间件来解析传入的 JSON 请求体
    app.use(express.json());
    app.get('/', function (req, res) {
        res.send('Hello World');
    });
    // 3. 创建处理 MCP SSE 连接的路由
    app.get('/mcp/sse', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var server, transport_1, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log("Received MCP SSE connection request.");
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    server = new mcp_js_1.McpServer({
                        name: "http-mcp-server",
                        version: "1.0.0"
                    });
                    // 应用我们的工具和资源配置
                    configureMcpServer(server);
                    transport_1 = new sse_js_1.SSEServerTransport("/messages", res);
                    // 存储服务器实例
                    activeServer = server;
                    // 当客户端关闭连接时，确保我们的传输也被关闭，以释放资源
                    req.on('close', function () {
                        console.log("Client SSE connection closed. Closing transport.");
                        transport_1.close();
                        activeServer = null;
                    });
                    req.on('error', function (error) {
                        console.error("SSE request error:", error);
                        transport_1.close();
                        activeServer = null;
                    });
                    // 将服务器与传输连接起来
                    return [4 /*yield*/, server.connect(transport_1)];
                case 2:
                    // 将服务器与传输连接起来
                    _a.sent();
                    console.log("Successfully established MCP SSE connection.");
                    return [3 /*break*/, 4];
                case 3:
                    error_1 = _a.sent();
                    console.error("Error establishing MCP SSE connection:", error_1);
                    activeServer = null;
                    if (!res.headersSent) {
                        res.status(500).end();
                    }
                    return [3 /*break*/, 4];
                case 4: return [2 /*return*/];
            }
        });
    }); });
    // 4. 创建处理 POST 消息的路由（SSE 传输需要）
    app.post('/messages', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var request;
        return __generator(this, function (_a) {
            console.log("Received MCP POST message:", req.body);
            try {
                if (activeServer) {
                    request = req.body;
                    // 这里需要根据请求类型处理不同的 MCP 消息
                    // 由于 SSE 传输的复杂性，我们简化处理
                    res.status(200).json({
                        jsonrpc: "2.0",
                        id: request.id,
                        result: { message: "Request received" }
                    });
                }
                else {
                    res.status(503).json({ error: "No active MCP server available" });
                }
            }
            catch (error) {
                console.error("Error processing MCP POST message:", error);
                res.status(500).json({ error: "Internal Server Error" });
            }
            return [2 /*return*/];
        });
    }); });
    // 5. 启动服务器
    app.listen(PORT, function () {
        console.log("HTTP MCP Server is running on http://localhost:".concat(PORT));
        console.log("SSE endpoint available at http://localhost:".concat(PORT, "/mcp/sse"));
        console.log("POST message endpoint available at http://localhost:".concat(PORT, "/messages"));
    });
}
initExpress();
