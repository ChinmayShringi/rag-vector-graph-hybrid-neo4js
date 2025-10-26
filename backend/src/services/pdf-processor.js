const pdfParse = require('pdf-parse');
const { chunkText, extractEntities } = require('../utils/chunking');

class PDFProcessor {
  constructor(openaiService, vectorStore, graphStore) {
    this.openaiService = openaiService;
    this.vectorStore = vectorStore;
    this.graphStore = graphStore;
  }

  /**
   * Process a PDF file: extract, chunk, embed, and store
   * @param {Buffer} pdfBuffer - PDF file buffer
   * @param {string} filename - Original filename
   * @returns {Promise<Object>} Processing results
   */
  async processPDF(pdfBuffer, filename) {
    try {
      console.log(`Processing PDF: ${filename}`);

      const data = await pdfParse(pdfBuffer);
      const text = data.text;

      if (!text || text.trim().length === 0) {
        throw new Error('No text content found in PDF');
      }

      console.log(`Extracted ${text.length} characters from PDF`);

      await this.graphStore.createDocument(filename);

      // Process text in streaming chunks to avoid memory issues
      const chunkSize = 8000;
      const overlap = 200;
      const textLength = text.length;
      let chunkIndex = 0;
      let start = 0;
      
      console.log(`Processing text in ${Math.ceil(textLength / (chunkSize - overlap))} chunks...`);
      
      while (start < textLength) {
        let end = Math.min(start + chunkSize, textLength);
        
        // Try to end at a sentence boundary
        if (end < textLength && end - start > 1000) {
          const searchStart = end - 100;
          const searchEnd = end + 100;
          const segment = text.slice(searchStart, Math.min(searchEnd, textLength));
          const periodIndex = segment.lastIndexOf('.');
          if (periodIndex !== -1) {
            end = searchStart + periodIndex + 1;
          }
        }

        const chunk = text.slice(start, end).trim();
        
        if (chunk.length > 100) {
          // Generate embedding and store immediately
          const embedding = await this.openaiService.generateEmbedding(chunk);
          await this.vectorStore.insertChunk(filename, chunkIndex, chunk, embedding);
          
          // Extract and store entities
          const entities = extractEntities(chunk);
          if (entities.length > 0) {
            await this.graphStore.createEntitiesAndRelations(filename, entities, chunkIndex);
          }
          
          chunkIndex++;
          
          if (chunkIndex % 2 === 0 || end >= textLength) {
            console.log(`Processed ${chunkIndex} chunks`);
            if (global.gc) global.gc();
          }
        }

        // Move forward by (chunkSize - overlap), ensuring progress
        start += (chunkSize - overlap);
        if (start >= textLength) break;
      }
      
      console.log(`Completed processing ${chunkIndex} chunks`);
      console.log('Created entities and relationships in graph database');

      return {
        filename,
        chunks: chunkIndex,
        characters: textLength,
        success: true
      };
    } catch (error) {
      console.error('Error processing PDF:', error.message);
      throw error;
    }
  }

  /**
   * Query the system with a question
   * @param {string} question - User question
   * @returns {Promise<Object>} Answer and context
   */
  async query(question) {
    try {
      console.log(`Processing query: ${question}`);

      const queryEmbedding = await this.openaiService.generateEmbedding(question);
      
      const similarChunks = await this.vectorStore.searchSimilar(queryEmbedding, 5);
      console.log(`Found ${similarChunks.length} similar chunks`);

      const entitiesInQuery = await this.graphStore.findEntitiesInText(question);
      console.log(`Found ${entitiesInQuery.length} entities in query`);

      const entitiesFromChunks = [];
      for (const chunk of similarChunks) {
        const entities = await this.graphStore.findEntitiesInText(chunk.content);
        entitiesFromChunks.push(...entities);
      }

      const allEntities = [...new Set([...entitiesInQuery, ...entitiesFromChunks])];
      
      const graphFacts = await this.graphStore.getRelatedFacts(allEntities);
      console.log(`Retrieved ${graphFacts.length} graph facts`);

      const answer = await this.openaiService.generateAnswer(
        question,
        similarChunks,
        graphFacts
      );

      return {
        answer,
        sources: similarChunks.map(chunk => ({
          pdf_name: chunk.pdf_name,
          chunk_index: chunk.chunk_index,
          distance: chunk.distance
        })),
        graph_facts: graphFacts
      };
    } catch (error) {
      console.error('Error processing query:', error.message);
      throw error;
    }
  }
}

module.exports = PDFProcessor;

