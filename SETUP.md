# Quick Setup Instructions

## Step 1: Create Environment File

Create a `.env` file in the root directory with the following content:

```
OPENAI_API_KEY=your_openai_api_key_here
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=ragvectors
POSTGRES_USER=raguser
POSTGRES_PASSWORD=ragpass
NEO4J_URI=bolt://neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=neo4jpass
PORT=3000
```

Replace `your_openai_api_key_here` with your actual OpenAI API key.

## Step 2: Build and Run

From the project root directory, run:

```bash
docker compose up --build
```

This will:
- Build the Node.js backend container (using node:alpine)
- Start PostgreSQL with pgvector extension
- Start Neo4j graph database
- Initialize all services and databases

## Step 3: Access the Application

Once all containers are running, access the application at:

```
http://localhost:3000
```

## Step 4: Use the System

1. Upload a PDF file using the interface
2. Wait for processing to complete
3. Ask questions about the uploaded content
4. View answers with source citations and graph insights

## Stopping the Application

Press `Ctrl+C` or run:

```bash
docker compose down
```

To remove all data (volumes):

```bash
docker compose down -v
```

## Troubleshooting

If you encounter issues:

1. Check logs: `docker compose logs backend`
2. Verify OpenAI API key is set correctly in `.env`
3. Ensure ports 3000, 5432, 7474, 7687 are not in use
4. Try rebuilding: `docker compose up --build --force-recreate`

