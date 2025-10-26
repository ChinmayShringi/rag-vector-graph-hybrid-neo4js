-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create pdf_chunks table with vector embeddings
CREATE TABLE IF NOT EXISTS pdf_chunks (
    id SERIAL PRIMARY KEY,
    pdf_name VARCHAR(255) NOT NULL,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    embedding vector(1536),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create HNSW index for fast similarity search
CREATE INDEX IF NOT EXISTS pdf_chunks_embedding_idx 
ON pdf_chunks 
USING hnsw (embedding vector_cosine_ops);

-- Create index on pdf_name for filtering
CREATE INDEX IF NOT EXISTS pdf_chunks_pdf_name_idx 
ON pdf_chunks (pdf_name);

