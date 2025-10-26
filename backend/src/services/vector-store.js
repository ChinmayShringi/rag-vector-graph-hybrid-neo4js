const { Pool } = require('pg');
const pgvector = require('pgvector/pg');

class VectorStore {
  constructor(config) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });
  }

  /**
   * Initialize connection and register vector type
   */
  async initialize() {
    const client = await this.pool.connect();
    try {
      await pgvector.registerType(client);
      console.log('Vector store initialized successfully');
    } catch (error) {
      console.error('Error initializing vector store:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Insert a chunk with its embedding
   * @param {string} pdfName - Name of the PDF
   * @param {number} chunkIndex - Index of the chunk
   * @param {string} content - Text content
   * @param {Array<number>} embedding - Embedding vector
   */
  async insertChunk(pdfName, chunkIndex, content, embedding) {
    try {
      const query = `
        INSERT INTO pdf_chunks (pdf_name, chunk_index, content, embedding)
        VALUES ($1, $2, $3, $4)
        RETURNING id
      `;
      
      const result = await this.pool.query(query, [
        pdfName,
        chunkIndex,
        content,
        pgvector.toSql(embedding)
      ]);

      return result.rows[0].id;
    } catch (error) {
      console.error('Error inserting chunk:', error.message);
      throw error;
    }
  }

  /**
   * Insert multiple chunks in batch
   * @param {Array<Object>} chunks - Array of chunk objects
   */
  async insertChunks(chunks) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      for (const chunk of chunks) {
        await client.query(
          'INSERT INTO pdf_chunks (pdf_name, chunk_index, content, embedding) VALUES ($1, $2, $3, $4)',
          [chunk.pdfName, chunk.chunkIndex, chunk.content, pgvector.toSql(chunk.embedding)]
        );
      }

      await client.query('COMMIT');
      console.log(`Inserted ${chunks.length} chunks successfully`);
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error inserting chunks:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Search for similar chunks using vector similarity
   * @param {Array<number>} queryEmbedding - Query embedding vector
   * @param {number} limit - Maximum number of results
   * @returns {Promise<Array<Object>>} Similar chunks
   */
  async searchSimilar(queryEmbedding, limit = 5) {
    try {
      const query = `
        SELECT 
          id,
          pdf_name,
          chunk_index,
          content,
          embedding <-> $1 AS distance
        FROM pdf_chunks
        ORDER BY distance
        LIMIT $2
      `;

      const result = await this.pool.query(query, [
        pgvector.toSql(queryEmbedding),
        limit
      ]);

      return result.rows;
    } catch (error) {
      console.error('Error searching similar chunks:', error.message);
      throw error;
    }
  }

  /**
   * Get all PDF names in the database
   * @returns {Promise<Array<string>>} List of PDF names
   */
  async getPdfNames() {
    try {
      const query = 'SELECT DISTINCT pdf_name FROM pdf_chunks ORDER BY pdf_name';
      const result = await this.pool.query(query);
      return result.rows.map(row => row.pdf_name);
    } catch (error) {
      console.error('Error getting PDF names:', error.message);
      throw error;
    }
  }

  /**
   * Close the connection pool
   */
  async close() {
    await this.pool.end();
  }
}

module.exports = VectorStore;

