-- 创建或替换一个名为 match_documents 的函数
CREATE OR REPLACE FUNCTION match_documents (
-- ↓ 定义函数的输入参数 ↓
query_embedding VECTOR(1536), -- 参数1: 用户查询的向量
match_threshold FLOAT,         -- 参数2: 相似度的最低门槛
match_count INT              -- 参数3: 最多返回几条结果
)
-- ↓ 定义函数的输出格式 ↓
RETURNS TABLE (
id BIGINT,
content TEXT,
similarity FLOAT
)
-- ↓ 定义函数的编程语言和函数体 ↓
LANGUAGE plpgsql
AS $$
BEGIN
-- ↓ 函数的核心逻辑：返回一个查询结果 ↓
RETURN QUERY
SELECT
documents.id,
documents.content,
-- ↓ 这里是关键的计算 ↓
1 - (documents.embedding <=> query_embedding) AS similarity
FROM documents
WHERE 1 - (documents.embedding <=> query_embedding) > match_threshold
ORDER BY similarity DESC
LIMIT match_count;
END;

$$
;
$$
