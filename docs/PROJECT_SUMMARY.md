# RAG PDF QA System - Project Summary

## What Was Built

A complete Retrieval-Augmented Generation system for PDF question answering using:

### Core Technologies
- **Node.js (Alpine)**: Latest Alpine-based Node.js for minimal container size
- **PostgreSQL + pgvector**: Vector database for semantic search
- **Neo4j**: Knowledge graph for entity relationships
- **OpenAI API**: Embeddings (text-embedding-ada-002) and completions (GPT-3.5-turbo)

### Architecture Components

#### Backend Services (`backend/src/services/`)
1. **openai-service.js**: Generates embeddings and answers using OpenAI API
2. **vector-store.js**: Manages PostgreSQL vector operations with pgvector
3. **graph-store.js**: Handles Neo4j knowledge graph operations
4. **pdf-processor.js**: Orchestrates PDF processing and query handling

#### Utilities (`backend/src/utils/`)
- **chunking.js**: Text splitting and entity extraction

#### API (`backend/src/server.js`)
- `POST /upload`: Upload and process PDFs
- `POST /ask`: Ask questions about uploaded PDFs
- `GET /`: Serve frontend interface
- `GET /health`: Health check endpoint

#### Frontend (`frontend/public/index.html`)
- Minimal, modern UI with drag-and-drop PDF upload
- Question input with real-time answer display
- Source citations and graph insights visualization

#### Database Setup (`db/init-postgres.sql`)
- Enables pgvector extension
- Creates pdf_chunks table with vector column
- Sets up HNSW index for fast similarity search

### Docker Configuration

All services run in containers (nothing required on host except Docker):

1. **postgres** (ankane/pgvector:latest)
   - Ports: 5432
   - Volumes: Persistent data storage

2. **neo4j** (neo4j:5)
   - Ports: 7474 (HTTP), 7687 (Bolt)
   - Volumes: Persistent graph data

3. **backend** (node:alpine)
   - Ports: 3000
   - Built from local Dockerfile

## How It Works

### PDF Ingestion Flow
1. User uploads PDF → Backend extracts text
2. Text split into ~1500 char chunks with 200 char overlap
3. OpenAI generates embeddings for each chunk
4. Chunks stored in PostgreSQL with vector embeddings
5. Entities extracted using capitalization heuristic
6. Entity nodes and relationships created in Neo4j

### Query Flow
1. User asks question → Question embedded via OpenAI
2. Vector similarity search in PostgreSQL (top 5 chunks)
3. Entity extraction from question and retrieved chunks
4. Neo4j queries for related entities and relationships
5. Context (chunks + graph facts) sent to GPT-3.5-turbo
6. Generated answer returned with sources and graph insights

## Key Features

- **Hybrid RAG**: Combines semantic search with knowledge graph reasoning
- **Source Attribution**: Shows which PDFs and chunks were used
- **Graph Insights**: Displays entity relationships discovered
- **Containerized**: Complete Docker setup, no host dependencies
- **Minimal UI**: Clean, functional interface focused on core features
- **Scalable**: Vector indexing (HNSW) and graph database handle large datasets

## Quick Start

1. Create `.env` file with your OpenAI API key
2. Run `docker compose up --build`
3. Access http://localhost:3000
4. Upload PDFs and start asking questions

## Project Structure

```
rag-vectors/
├── backend/
│   ├── Dockerfile               # Node.js Alpine container
│   ├── package.json             # Dependencies
│   └── src/
│       ├── server.js            # Express API server
│       ├── services/            # Core business logic
│       └── utils/               # Helper functions
├── frontend/
│   └── public/
│       └── index.html           # Single-page UI
├── db/
│   └── init-postgres.sql        # Database initialization
├── docker-compose.yml           # Multi-container orchestration
├── README.md                    # Documentation
├── SETUP.md                     # Setup instructions
└── PROJECT_SUMMARY.md           # This file
```

## Technical Highlights

- **Chunking Strategy**: Preserves paragraph boundaries where possible
- **Entity Extraction**: Simple but effective capitalization-based heuristic
- **Vector Search**: Cosine similarity with HNSW indexing
- **Graph Relations**: Co-occurrence based entity linking
- **RAG Prompt**: Combines structured (graph) and unstructured (text) context
- **Error Handling**: Graceful failures with informative messages
- **Health Checks**: Docker Compose waits for database readiness

## What's Unique

This implementation demonstrates:
- Graph-RAG approach (not just vector search)
- Single Docker Compose deployment (no external services needed)
- Minimal dependencies (leverages PostgreSQL instead of separate vector DB)
- Enterprise-ready architecture in a simple package
- Clear separation of concerns (services pattern)

