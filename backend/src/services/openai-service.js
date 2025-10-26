const OpenAI = require('openai');

class OpenAIService {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('OpenAI API key is required');
    }
    this.client = new OpenAI({ apiKey });
  }

  /**
   * Generate embeddings for text
   * @param {string} text - Text to embed
   * @returns {Promise<Array<number>>} Embedding vector
   */
  async generateEmbedding(text) {
    try {
      const response = await this.client.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('Error generating embedding:', error.message);
      throw error;
    }
  }

  /**
   * Generate embeddings for multiple texts
   * @param {Array<string>} texts - Texts to embed
   * @returns {Promise<Array<Array<number>>>} Array of embedding vectors
   */
  async generateEmbeddings(texts) {
    try {
      const response = await this.client.embeddings.create({
        model: 'text-embedding-ada-002',
        input: texts,
      });

      return response.data.map(item => item.embedding);
    } catch (error) {
      console.error('Error generating embeddings:', error.message);
      throw error;
    }
  }

  /**
   * Generate answer using GPT with RAG context
   * @param {string} question - User question
   * @param {Array<Object>} chunks - Retrieved text chunks
   * @param {Array<Object>} graphFacts - Related facts from knowledge graph
   * @returns {Promise<string>} Generated answer
   */
  async generateAnswer(question, chunks, graphFacts) {
    try {
      const contextParts = [];
      
      if (chunks && chunks.length > 0) {
        contextParts.push('Context from documents:');
        chunks.forEach((chunk, idx) => {
          contextParts.push(`\n[${idx + 1}] From "${chunk.pdf_name}":\n${chunk.content}`);
        });
      }

      if (graphFacts && graphFacts.length > 0) {
        contextParts.push('\n\nKnowledge Graph Facts:');
        graphFacts.forEach(fact => {
          contextParts.push(`- ${fact}`);
        });
      }

      const context = contextParts.join('\n');

      const prompt = `${context}

Question: ${question}

Instructions: Answer the question based only on the provided context above. If the context does not contain enough information to answer the question, say so. Be concise and cite which document the information comes from when possible.`;

      const response = await this.client.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that answers questions based strictly on the provided context. Do not use external knowledge.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      return response.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating answer:', error.message);
      throw error;
    }
  }
}

module.exports = OpenAIService;

