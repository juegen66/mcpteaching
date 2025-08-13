import { logTitle } from "../../utils/log.js";
import 'dotenv/config';
import VectorStore from './vectorstore/index.js';
import fs from 'fs/promises'; // 用于文件系统操作
import pdf from 'pdf-parse-debugging-disabled'; // 用于解析PDF文件
import MarkdownIt from 'markdown-it'; // 用于解析Markdown文件
import { MatchedDocument } from './vectorstore/index.js';

// 辅助函数：将文本分割成块
function chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
    const chunks: string[] = [];
    let i = 0;
    while (i < text.length) {
        const end = Math.min(i + chunkSize, text.length);
        let chunk = text.substring(i, end);

        // 如果不是最后一个块，确保在单词边界分割
        if (end < text.length) {
            const lastSpace = chunk.lastIndexOf(' ');
            if (lastSpace !== -1 && lastSpace > chunkSize * 0.8) { // 避免过早截断
                chunk = chunk.substring(0, lastSpace);
            }
        }
        chunks.push(chunk);
        i += (chunk.length - overlap);
        if (i < 0) i = 0; // 避免负数索引，虽然一般不会发生
    }
    return chunks;
}


export default class EmbeddingRetriever {
    private embeddingModel: string = "embedding-3";
    private vectorStore: VectorStore;

    constructor(embeddingModel: string) {
        this.embeddingModel = embeddingModel;
        this.vectorStore = new VectorStore();
    }

    async embedMessage(document: string) {
        logTitle('EMBEDDING MESSAGE');
        const embedding = await this.embed(document);
        await this.vectorStore.addEmbedding(embedding, document);
        return embedding;
    }

    async embedQuery(query: string) {
        logTitle('EMBEDDING QUERY');
        const embedding = await this.embed(query);
        return embedding;
    }

    /**
     * 读取并嵌入文件内容（支持PDF, Markdown, TXT）
     * @param filePath 文件的路径
     * @returns 嵌入的文本块及其原始文本
     */
    async embedFile(filePath: string): Promise<{ embedding: number[], text: string }[]> {
        logTitle(`EMBEDDING FILE: ${filePath}`);
        let fileContent = '';
        const fileExtension = filePath.split('.').pop()?.toLowerCase();

        try {
            if (fileExtension === 'pdf') {
                const dataBuffer = await fs.readFile(filePath);
                const data = await pdf(dataBuffer);
                fileContent = data.text;
            } else if (fileExtension === 'md' || fileExtension === 'markdown') {
                fileContent = await fs.readFile(filePath, 'utf-8');
                const md = new MarkdownIt();
                fileContent = fileContent.replace(/[`*_\-\[\]()#+\.!]/g, ''); // 移除一些常见Markdown符号
                fileContent = fileContent.replace(/\n\s*\n/g, '\n'); // 移除多余空行
            } else if (fileExtension === 'txt') {
                fileContent = await fs.readFile(filePath, 'utf-8');
            } else {
                throw new Error(`Unsupported file type: ${fileExtension}`);
            }
        } catch (error) {
            console.error(`Error reading file ${filePath}:`, error);
            throw error;
        }

        // 将文件内容分割成块
        const textChunks = chunkText(fileContent);
        const embeddedChunks: { embedding: number[], text: string }[] = [];

        for (const chunk of textChunks) {
            if (chunk.trim().length > 0) { // 确保块不是空的
                const embedding = await this.embed(chunk);
                await this.vectorStore.addEmbedding(embedding, chunk); // 将每个块及其嵌入添加到向量存储
                embeddedChunks.push({ embedding, text: chunk });
            }
        }
        return embeddedChunks;
    }

    private async embed(document: string): Promise<number[]> {
        const response = await fetch(`${process.env.EMBEDDING_BASE_URL}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.EMBEDDING_KEY}`,
            },
            body: JSON.stringify({
                model: this.embeddingModel,
                input: document,
            }),
        });
        const data = await response.json();
        if (data.data && data.data[0] && data.data[0].embedding) {
            console.log("Embedding data received. Length:", data.data[0].embedding.length);
            return data.data[0].embedding;
        } else {
            console.error("Invalid embedding response:", data);
            throw new Error("Failed to get embedding from API response.");
        }
    }

    async retrieve(query: string, topK: number = 5): Promise<string[] | null> {
        const queryEmbedding = await this.embedQuery(query);
        const result = await this.vectorStore.queryVectors(queryEmbedding, topK);
        return result?.map(item => item.content) || [];
    }
}