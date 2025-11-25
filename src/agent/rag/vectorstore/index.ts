/**
 * @file Supabase向量数据库封装
 * @description 使用Supabase作为向量存储后端，提供文档的增删改查与相似度检索功能
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * 文档接口，对应数据库中的documents表
 */
interface Document {
    id?: string; 
    embedding: number[];
    content: string;

}

/**
 * 向量查询结果的类型定义
 */
export interface MatchedDocument {
    content: string;
    similarity: number;

}

/**
 * VectorStore 类
 * 负责管理向量数据的持久化与检索，通过Supabase的向量扩展实现相似度匹配
 */
class VectorStore {
    private supabase: SupabaseClient;

    constructor() {
        // 确保环境变量已加载且存在
        if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
            throw new Error('SUPABASE_URL 和 SUPABASE_KEY 环境变量是必需的。');
        }
        this.supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!);
    }

    /**
     * 将单个嵌入及其关联内容添加到 'documents' 表
     * @param embedding 向量嵌入（数字数组）
     * @param content 原始文本内容
     * @returns 插入的数据，或抛出错误
     */
    async addEmbedding(embedding: number[], content: string): Promise<Document | null> {
        try {
            console.log('开始添加嵌入:', content.substring(0, 50) + '...');
            const { data, error } = await this.supabase
                .from('documents')
                .insert({ embedding, content })
                .select() // 使用 select() 返回插入的数据
                .single(); // 期望返回单个记录

            if (error) {
                console.error('Supabase 添加嵌入时出错:', error.message);
                throw error;
            }
            if (!data) {
                console.warn('添加嵌入后没有返回数据，但也没有错误。');
                return null;
            }
            console.log('成功为内容添加嵌入:', content.substring(0, 50) + '...');
            return data;
        } catch (error) {
            console.error('addEmbedding 中出错:', error);
            throw error; // 重新抛出，由调用者处理
        }
    }

    /**
     * 以批量方式向 'documents' 表添加多个嵌入及其关联内容
     * @param documents 包含嵌入和内容的对象的数组
     * @returns 插入的数据数组，或抛出错误
     */
    async addEmbeddingsBatch(documents: { embedding: number[], content: string }[]): Promise<Document[] | null> {
        if (documents.length === 0) {
            console.log('没有要批量添加的文档。');
            return [];
        }
        try {
            console.log(`尝试批量添加 ${documents.length} 个嵌入。`);
            const { data, error } = await this.supabase
                .from('documents')
                .insert(documents)
                .select('*'); // 选择所有列以获取插入的行

            if (error) {
                console.error('Supabase 批量添加嵌入时出错:', error.message);
                throw error;
            }
            if (!data) {
                console.warn('批量添加嵌入后没有返回数据，但也没有错误。');
                return null;
            }
            console.log(`成功批量添加 ${data.length} 个嵌入。`);
            return data;
        } catch (error) {
            console.error('addEmbeddingsBatch 中出错:', error);
            throw error;
        }
    }

    /**
     * 查询 Supabase 向量存储以获取相似文档
     * @param embedding 查询向量嵌入
     * @param topK 返回最相似文档的数量
     * @param threshold 相似度阈值（例如，余弦相似度）
     * @returns 匹配文档的数组，如果发生错误则为 null
     * @description 通过RPC调用数据库函数match_documents实现向量相似度搜索
     */
    async queryVectors(embedding: number[], topK: number = 5, threshold: number = 0.3): Promise<MatchedDocument[] | null> {
        try {
            console.log(`正在查询向量，topK: ${topK}, 阈值: ${threshold}`);
            const { data, error } = await this.supabase.rpc('match_documents', {
                query_embedding: embedding,
                match_threshold: threshold,
                match_count: topK
            });

            if (error) {
                console.error('Supabase 查询向量时出错:', error.message);
                // 根据您的错误处理策略，您可以在此处重新抛出
                return null;
            }
            if (!data) {
                console.warn('向量查询没有返回数据。');
                return null;
            }
            console.log(`找到 ${data.length} 个匹配文档。`);
            return data as MatchedDocument[]; // 根据您的 RPC 函数的返回类型进行类型断言
        } catch (error) {
            console.error('queryVectors 中出错:', error);
            return null ; // 在处理过程中发生一般错误时返回 null
        }
    }

    /**
     * 根据 ID 删除文档
     * @param id 要删除的文档的 ID
     * @returns 删除的数据，或抛出错误
     */
    async deleteEmbedding(id: string): Promise<Document | null> {
        try {
            console.log(`尝试删除 ID 为 ${id} 的文档。`);
            const { data, error } = await this.supabase
                .from('documents')
                .delete()
                .eq('id', id)
                .select()
                .single();

            if (error) {
                console.error('Supabase 删除嵌入时出错:', error.message);
                throw error;
            }
            if (!data) {
                console.warn(`未删除 ID 为 ${id} 的数据，但也没有错误。它可能不存在。`);
                return null;
            }
            console.log(`成功删除 ID 为 ${id} 的文档。`);
            return data;
        } catch (error) {
            console.error('deleteEmbedding 中出错:', error);
            throw error;
        }
    }

  
}

export default VectorStore;
