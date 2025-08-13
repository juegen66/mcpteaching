import express, { Request, Response } from 'express';
import cors from 'cors';
import { llm_client } from './agent/llm/index.js';
import EmbeddingRetriever from './agent/rag/index.js';
import Agent from './agent/index.js';
import MCPManager from './agent/mcpclient/mcpManager.js';

import 'dotenv/config';

const app = express();

// 添加CORS支持
app.use(cors({
  origin: '*', // 允许所有源，生产环境建议指定具体域名
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false
}));

app.use(express.json());
const port = 3000;

app.get('/', async (req: Request, res: Response) => {
  const llm = new llm_client()
  const result = await llm.chat("你好");
  res.send(result);
});


app.get('/llmchat', async (req: Request, res: Response) => {
  const message = req.query.message as string;
  console.log(message);
  const service = new EmbeddingRetriever("embedding-3");
  const context = await service.retrieve(message);
  const mcpManager = new MCPManager();
  await mcpManager.initializeAll();
  const agent = new Agent("doubao-seed-1-6-250615", Array.from(mcpManager.getAllClients().values()), "你是一个助手", context?.join("\n"));
  await agent.init();
  const result = await agent.invoke(message);
  res.json({
    success: true,
    data: result,
  });
});

app.post('/embeddingdoucment', async (req: Request, res: Response) => {
  console.log("embeddingdoucment");

  const data = req.body.data;
  const service = new EmbeddingRetriever("embedding-3");
  const result = await service.embedMessage(data);
  res.json({
    success: true,
    data: result,
  });
});

app.listen(port, async () => {
  console.log(`Server is running at http://localhost:${port}`);
  console.log(`MCP API available at http://localhost:${port}/api/mcp`);
})
