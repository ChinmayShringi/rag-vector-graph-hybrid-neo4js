#!/bin/bash

echo "Testing RAG PDF QA System..."
echo ""

# Upload test.pdf
echo "1. Uploading test.pdf..."
curl -X POST -F "pdf=@test.pdf" http://localhost:3000/upload -s | jq '.'
echo ""

echo "2. Waiting 5 seconds for processing to complete..."
sleep 5
echo ""

# Ask a question
echo "3. Asking: 'What is the main topic of this document?'"
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the main topic of this document?"}' \
  -s | jq '.'
echo ""

echo "4. Asking: 'Summarize the key points'"
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Summarize the key points"}' \
  -s | jq '.'
echo ""

echo "Test complete!"

