const neo4j = require('neo4j-driver');

class GraphStore {
  constructor(uri, user, password) {
    this.driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }

  /**
   * Initialize and verify connection
   */
  async initialize() {
    try {
      await this.driver.verifyConnectivity();
      console.log('Graph store initialized successfully');
    } catch (error) {
      console.error('Error initializing graph store:', error.message);
      throw error;
    }
  }

  /**
   * Create a document node
   * @param {string} pdfName - Name of the PDF document
   * @returns {Promise<void>}
   */
  async createDocument(pdfName) {
    const session = this.driver.session();
    try {
      await session.run(
        `MERGE (d:Document {name: $pdfName})
         ON CREATE SET d.created_at = datetime()
         RETURN d`,
        { pdfName }
      );
    } finally {
      await session.close();
    }
  }

  /**
   * Create entity nodes and relationships
   * @param {string} pdfName - Name of the PDF document
   * @param {Array<string>} entities - List of entity names
   * @param {number} chunkIndex - Index of the chunk
   */
  async createEntitiesAndRelations(pdfName, entities, chunkIndex) {
    if (!entities || entities.length === 0) return;

    const session = this.driver.session();
    try {
      await session.run(
        `MATCH (d:Document {name: $pdfName})
         WITH d
         UNWIND $entities AS entityName
         MERGE (e:Entity {name: entityName})
         MERGE (e)-[:MENTIONED_IN {chunk_index: $chunkIndex}]->(d)`,
        { pdfName, entities, chunkIndex }
      );

      if (entities.length > 1) {
        for (let i = 0; i < entities.length - 1; i++) {
          for (let j = i + 1; j < entities.length; j++) {
            await session.run(
              `MATCH (e1:Entity {name: $entity1})
               MATCH (e2:Entity {name: $entity2})
               MERGE (e1)-[r:RELATED_TO]-(e2)
               ON CREATE SET r.co_occurrences = 1
               ON MATCH SET r.co_occurrences = r.co_occurrences + 1`,
              { entity1: entities[i], entity2: entities[j] }
            );
          }
        }
      }
    } finally {
      await session.close();
    }
  }

  /**
   * Find entities mentioned in text
   * @param {string} text - Text to search for entities
   * @returns {Promise<Array<string>>} List of matching entity names
   */
  async findEntitiesInText(text) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (e:Entity)
         WHERE toLower($text) CONTAINS toLower(e.name)
         RETURN DISTINCT e.name AS name
         LIMIT 10`,
        { text }
      );

      return result.records.map(record => record.get('name'));
    } finally {
      await session.close();
    }
  }

  /**
   * Get related entities and their relationships
   * @param {Array<string>} entityNames - List of entity names
   * @returns {Promise<Array<string>>} List of relationship facts
   */
  async getRelatedFacts(entityNames) {
    if (!entityNames || entityNames.length === 0) return [];

    const session = this.driver.session();
    try {
      const result = await session.run(
        `UNWIND $entityNames AS entityName
         MATCH (e:Entity {name: entityName})
         OPTIONAL MATCH (e)-[r:RELATED_TO]-(related:Entity)
         WHERE r.co_occurrences >= 2
         RETURN DISTINCT e.name AS entity, 
                collect(DISTINCT related.name)[0..5] AS relatedEntities
         LIMIT 10`,
        { entityNames }
      );

      const facts = [];
      for (const record of result.records) {
        const entity = record.get('entity');
        const related = record.get('relatedEntities');
        
        if (related && related.length > 0) {
          facts.push(`${entity} is related to: ${related.join(', ')}`);
        }
      }

      return facts;
    } finally {
      await session.close();
    }
  }

  /**
   * Get graph statistics
   * @returns {Promise<Object>} Statistics about the graph
   */
  async getStats() {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (d:Document) 
         WITH count(d) AS docCount
         MATCH (e:Entity)
         WITH docCount, count(e) AS entityCount
         MATCH ()-[r:RELATED_TO]-()
         RETURN docCount, entityCount, count(DISTINCT r) AS relationCount`
      );

      if (result.records.length > 0) {
        const record = result.records[0];
        return {
          documents: record.get('docCount').toNumber(),
          entities: record.get('entityCount').toNumber(),
          relations: record.get('relationCount').toNumber()
        };
      }

      return { documents: 0, entities: 0, relations: 0 };
    } finally {
      await session.close();
    }
  }

  /**
   * Close the driver
   */
  async close() {
    await this.driver.close();
  }
}

module.exports = GraphStore;

