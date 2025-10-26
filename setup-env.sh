#!/bin/bash

# Setup script for RAG PDF QA System

echo "==================================="
echo "RAG PDF QA System - Environment Setup"
echo "==================================="
echo ""

if [ -f .env ]; then
    echo "⚠️  .env file already exists."
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Setup cancelled."
        exit 0
    fi
fi

read -p "Enter your OpenAI API key: " openai_key

if [ -z "$openai_key" ]; then
    echo "❌ Error: OpenAI API key cannot be empty."
    exit 1
fi

cat > .env << EOF
OPENAI_API_KEY=$openai_key
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=ragvectors
POSTGRES_USER=raguser
POSTGRES_PASSWORD=ragpass
NEO4J_URI=bolt://neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=neo4jpass
PORT=3000
EOF

echo ""
echo "✅ .env file created successfully!"
echo ""
echo "Next steps:"
echo "1. Run: docker compose up --build"
echo "2. Access: http://localhost:3000"
echo ""
echo "For more information, see README.md or SETUP.md"

