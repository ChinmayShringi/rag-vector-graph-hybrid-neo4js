require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');

const OpenAIService = require('./services/openai-service');
const VectorStore = require('./services/vector-store');
const GraphStore = require('./services/graph-store');
const PDFProcessor = require('./services/pdf-processor');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());
app.use(express.static('/app/frontend/public'));

let pdfProcessor;

async function initializeServices() {
  try {
    console.log('Initializing services...');

    const openaiService = new OpenAIService(process.env.OPENAI_API_KEY);

    const vectorStore = new VectorStore({
      host: process.env.POSTGRES_HOST,
      port: parseInt(process.env.POSTGRES_PORT),
      database: process.env.POSTGRES_DB,
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD
    });
    await vectorStore.initialize();

    const graphStore = new GraphStore(
      process.env.NEO4J_URI,
      process.env.NEO4J_USER,
      process.env.NEO4J_PASSWORD
    );
    await graphStore.initialize();

    pdfProcessor = new PDFProcessor(openaiService, vectorStore, graphStore);

    console.log('All services initialized successfully');
  } catch (error) {
    console.error('Failed to initialize services:', error.message);
    process.exit(1);
  }
}

app.get('/', (req, res) => {
  res.sendFile('/app/frontend/public/index.html');
});

app.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'File must be a PDF' });
    }

    console.log(`Received upload: ${req.file.originalname}`);

    const result = await pdfProcessor.processPDF(
      req.file.buffer,
      req.file.originalname
    );

    res.json({
      success: true,
      message: 'PDF processed successfully',
      details: result
    });
  } catch (error) {
    console.error('Upload error:', error.message);
    res.status(500).json({
      error: 'Failed to process PDF',
      message: error.message
    });
  }
});

app.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({ error: 'Question is required' });
    }

    console.log(`Received question: ${question}`);

    const result = await pdfProcessor.query(question);

    res.json({
      success: true,
      answer: result.answer,
      sources: result.sources,
      graph_facts: result.graph_facts
    });
  } catch (error) {
    console.error('Query error:', error.message);
    res.status(500).json({
      error: 'Failed to process question',
      message: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;

initializeServices().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Access the application at http://localhost:${PORT}`);
  });
});

