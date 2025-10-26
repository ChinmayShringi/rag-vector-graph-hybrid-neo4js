/**
 * Split text into chunks with overlap
 * @param {string} text - Text to chunk
 * @param {number} chunkSize - Target chunk size in characters
 * @param {number} overlap - Overlap between chunks in characters
 * @returns {Array<string>} Array of text chunks
 */
function chunkText(text, chunkSize = 4000, overlap = 400) {
  if (!text || text.length === 0) {
    return [];
  }

  const chunks = [];
  let start = 0;

  while (start < text.length) {
    let end = start + chunkSize;
    
    if (end < text.length) {
      const nextPeriod = text.indexOf('.', end);
      const nextNewline = text.indexOf('\n', end);
      
      if (nextPeriod !== -1 && nextPeriod < end + 100) {
        end = nextPeriod + 1;
      } else if (nextNewline !== -1 && nextNewline < end + 100) {
        end = nextNewline + 1;
      }
    } else {
      end = text.length;
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    start = end - overlap;
    if (start >= text.length) break;
  }

  return chunks;
}

/**
 * Extract potential entities from text using simple heuristics
 * @param {string} text - Text to extract entities from
 * @returns {Array<string>} Array of entity names
 */
function extractEntities(text) {
  const entities = new Set();
  
  const capitalizedPattern = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g;
  const matches = text.match(capitalizedPattern) || [];
  
  matches.forEach(match => {
    const cleaned = match.trim();
    if (cleaned.length > 2 && !isCommonWord(cleaned)) {
      entities.add(cleaned);
    }
  });

  return Array.from(entities);
}

/**
 * Check if a word is a common word to filter out
 * @param {string} word - Word to check
 * @returns {boolean} True if common word
 */
function isCommonWord(word) {
  const commonWords = new Set([
    'The', 'This', 'That', 'These', 'Those', 'There', 'Then', 'When', 'Where',
    'What', 'Which', 'Who', 'Why', 'How', 'However', 'Therefore', 'Thus',
    'Meanwhile', 'Furthermore', 'Moreover', 'Nevertheless', 'Nonetheless',
    'Additionally', 'Consequently', 'Subsequently', 'Accordingly', 'Hence'
  ]);
  
  return commonWords.has(word);
}

module.exports = {
  chunkText,
  extractEntities
};

