# Quick Start Guide

## Prerequisites
- Docker and Docker Compose installed
- OpenAI API key

## Setup (2 minutes)

### Option 1: Automated Setup
```bash
./setup-env.sh
```
Enter your OpenAI API key when prompted.

### Option 2: Manual Setup
Create a `.env` file in the project root:
```bash
echo "OPENAI_API_KEY=sk-your-key-here" > .env
```

## Run the Application

```bash
docker compose up --build
```

Wait for all services to start (typically 30-60 seconds). You'll see:
```
backend-1   | Server running on port 3000
backend-1   | Access the application at http://localhost:3000
```

## Access the UI

Open your browser: http://localhost:3000

## Usage

1. **Upload PDF**: Click or drag a PDF file to upload
2. **Wait**: Processing takes a few seconds (embedding generation)
3. **Ask**: Type your question and click "Ask"
4. **View**: See the answer with sources and graph insights

## Example Questions

After uploading a PDF:
- "What is the main topic of this document?"
- "Summarize the key points"
- "What relationship exists between X and Y?"
- "What are the main entities mentioned?"

## Stop the Application

Press `Ctrl+C` or:
```bash
docker compose down
```

## Architecture

All running in Docker containers:
- **PostgreSQL + pgvector**: Semantic search (port 5432)
- **Neo4j**: Knowledge graph (ports 7474, 7687)
- **Node.js Backend**: API + UI (port 3000)

Nothing installed on your host machine except Docker.

## Troubleshooting

**Issue**: Services won't start
```bash
docker compose down -v
docker compose up --build
```

**Issue**: "OpenAI API key is required"
- Check `.env` file exists
- Verify API key is valid
- Restart: `docker compose restart backend`

**Issue**: Port already in use
- Change port in `docker-compose.yml`: `"3001:3000"`
- Access at http://localhost:3001

## What's Happening Under the Hood

1. **PDF Upload**:
   - Text extraction
   - Chunking (1500 chars, 200 overlap)
   - OpenAI embedding generation
   - PostgreSQL storage with vectors
   - Entity extraction
   - Neo4j graph creation

2. **Question Answering**:
   - Question embedding
   - Vector similarity search (top 5 chunks)
   - Entity detection
   - Graph traversal
   - Context assembly
   - GPT-3.5-turbo generation
   - Answer with citations

## Next Steps

- See **README.md** for detailed documentation
- See **PROJECT_SUMMARY.md** for technical details
- See **SETUP.md** for troubleshooting

## Support

Check logs if something goes wrong:
```bash
docker compose logs backend
docker compose logs postgres
docker compose logs neo4j
```

