Building a PDF QA System with Vector Search and Knowledge Graph
Overview
We will design a Retrieval-Augmented Generation (RAG) system that lets users upload PDFs and ask questions about their content. The system will use a hybrid approach combining a vector database (for semantic text search) and a graph database (for relational knowledge) to retrieve context, then employ an OpenAI large language model (LLM) to generate answers. This approach ensures both semantic relevance and structured reasoning, resulting in more accurate answers
neo4j.com
medium.com
. The entire solution – including a minimal Node.js frontend/backend, a PostgreSQL database (with pgvector for embeddings), and a Neo4j graph database – will be containerized for easy deployment.
System Architecture
Components:
PDF Ingestion Pipeline: Extract text from uploaded PDFs, split into chunks, generate embeddings, and store data.
Vector Store (Postgres + pgvector): Stores embedding vectors for each text chunk, enabling fast semantic similarity search.
Knowledge Graph (Neo4j): Stores extracted entities and relationships from the documents, enabling relational queries and context linking.
LLM Backend (OpenAI API): Generates answers from retrieved context (text chunks + graph insights) using a GPT model.
Minimal Frontend: A simple webpage to upload PDFs and ask questions, interacting with the backend via HTTP.
Flow:
Upload PDF: User uploads one or more PDF files via the frontend.
Ingestion: Backend extracts text (e.g. using a PDF parsing library), splits text into manageable chunks (to handle very large PDFs), and generates an embedding vector for each chunk (using OpenAI’s embedding model or similar). These chunks are stored in Postgres with their embeddings (via pgvector) and also indexed into Neo4j as part of the knowledge graph (more on this below).
Question Query: User asks a question. The backend embeds the query (using the same embedding model) and performs a vector similarity search in Postgres to find the most relevant text chunks.
Graph Augmentation: The system uses Neo4j to enrich the context. For example, it can find entities in the question or in the retrieved chunks and fetch related facts/nodes (capturing connections the vector search might miss). By combining vector search with graph traversal, we capture both semantic context and structured relationships, improving answer accuracy
neo4j.com
.
LLM Answer Generation: The relevant text chunks (from Postgres) plus any relational context (from Neo4j) are concatenated into a prompt for the OpenAI LLM. The LLM (e.g. GPT-4) then produces a final answer that is grounded in the retrieved information.
Response: The answer is returned to the user, potentially with references to source PDFs or confidence scores for transparency.
このハイブリッドプロセスにより、LLMは意味的に関連する内容と関係性に基づく文脈の両方を取得でき、より正確で説明可能な回答を生成できます
neo4j.com
medium.com
. (Translation: "Through this hybrid process, the LLM can obtain both semantically relevant content and relationship-based context, enabling it to generate more accurate and explainable answers
neo4j.com
medium.com
.")
Document Ingestion and Vector Storage
Text Extraction: For each uploaded PDF, the backend will extract text. In Node.js, you can use libraries like pdf-parse or pdfjs-dist to get PDF text. Given PDFs can be very large, we will split the text into chunks (e.g. by paragraphs or a fixed token size) to ensure each piece is of manageable length for embedding and LLM context windows. Embedding Generation: Each chunk of text will be converted to an embedding vector using OpenAI’s embedding model (e.g. text-embedding-ada-002). We use OpenAI here for convenience and quality, since the user approved using OpenAI’s model. (Alternatively, open-source models like SentenceTransformers could be used, but OpenAI’s API offers a simple and effective solution.) Postgres + pgvector: We store each text chunk in a PostgreSQL table, along with its vector embedding (using the pgvector extension). This effectively turns Postgres into a vector database that can index and search high-dimensional embeddings
zilliz.com
. Using pgvector is advantageous because it avoids needing a separate vector DB system – we can manage semantic search inside Postgres itself
zilliz.com
. We will create a vector index on the embedding column (e.g. an approximate index like HNSW or IVF) to allow fast nearest-neighbor searches even for large datasets
zilliz.com
zilliz.com
. Vector Search Query: When a question comes in, we compute its embedding and run a similarity search SQL query, for example:
SELECT content, similarity(embedding, query_embedding) AS score 
FROM pdf_chunks 
ORDER BY embedding <-> query_embedding 
LIMIT 5;
This retrieves the top 5 chunk texts most semantically similar to the query. The vector similarity search semantically matches the question with relevant pieces of text (even if they don’t share keywords)
medium.com
.
Knowledge Graph Integration (Neo4j)
Building the Graph: Alongside storing chunks in Postgres, we will build a knowledge graph in Neo4j to capture relationships in the PDF content. Each chunk or document can be represented in the graph, but more importantly we can create nodes for key entities (people, organizations, concepts, etc.) and edges for their relationships as mentioned in the text. For example, if a PDF sentence says “Alice collaborates with Bob at Acme Corp.”, we could create nodes: Alice, Bob, Acme Corp and relationships: Alice -[:WORKS_WITH]-> Bob, Alice -[:EMPLOYED_BY]-> Acme Corp, etc. Even simpler, we might link entities that co-occur in the same chunk or document. Automating Relation Extraction: We can use NLP techniques or the LLM itself to extract such entities and relations when ingesting the PDFs. A basic approach might use a named-entity recognition library (SpaCy, or for Node, libraries like compromise or an API) to find entities. For relationships, one can use heuristics (e.g. co-occurrence in a sentence implies a generic relation) or more advanced relation extraction models. Given the project is minimal in UI but focused on reasoning, we could start with a simple heuristic: if two entities are mentioned in the same chunk, create an undirected "related" link between their nodes in the graph. This at least connects concepts that appear together. Graph Usage at Query Time: When the user asks a question, we identify any entity mentions in the question (using the same approach as above). We can then query Neo4j for those entities or for any relationships that might involve the concepts found in the top retrieved chunks. For instance: if the question is “What is the relationship between X and Y?”, the graph can directly be queried to find paths or connections between X and Y. If the question is about a single topic, we can retrieve that node and its immediate neighbors (related entities/facts). These graph results (additional context or relationships) will be combined with the text chunks from the vector search. This ensures that if an answer requires connecting dots (spread across different parts of the PDFs or across multiple PDFs), the graph can supply that structured linkage
medium.com
medium.com
. By combining semantic search with graph traversal, the system captures both the unstructured info (actual passages from PDFs) and structured info (facts like “X is related to Y”)
neo4j.com
. Neo4j excels at exploring multi-hop connections (e.g., find how two entities are connected through a chain) which pure vector search cannot do
medium.com
medium.com
. Meanwhile, the vector database excels at finding relevant text even when exact terms aren’t matched
medium.com
. This hybrid yields a more complete picture.
Retrieval-Augmented Generation Pipeline
Once we have:
Top relevant text chunks from Postgres (semantic matches to the query), and
Related facts or linked context from Neo4j (graph-based insights),
we construct a prompt for the LLM. A prompt might look like:
Context:
Excerpt from Document A: "… text from chunk 42 …"
Excerpt from Document B: "… text from chunk 7 …"
Knowledge Graph facts: "X is Y's supervisor. X started at Acme Corp in 2020."
Question: Given the above context, answer the user’s question: "… user question …"
We would then call the OpenAI API (e.g., GPT-4) with this prompt. The model’s task is much easier now: it doesn’t have to rely on its own training knowledge (which might be outdated or not domain-specific); instead it generates the answer based on the provided context from the PDFs and graph. This is the essence of RAG – retrieving external knowledge at query time to ground the generation
neo4j.com
neo4j.com
. Because our context is targeted, the model’s answer will be specific to the PDFs’ content and more trustworthy (less prone to hallucination). We can also program the prompt to ask the model to explain its reasoning or cite which document a fact came from, if needed, to further improve transparency. OpenAI Model Choice: We would likely use GPT-3.5 Turbo for fast, cost-effective responses, or GPT-4 if higher accuracy is required for complex queries. The OpenAI Node.js SDK (openai npm package) can be used to send the prompt and receive the completion. The model’s answer is then returned to the frontend. (Note: If using OpenAI for embeddings as well, we’d make an API call to createEmbedding for the text chunks and queries. This does add latency for large documents, so in a production scenario one might use local embedding models or batch the operations. But for simplicity, OpenAI’s API is fine.)
Backend Implementation (Node.js)
We will implement the backend in Node.js (per preference). Key aspects of the implementation:
Server Framework: We can use a minimal setup with Express or Fastify to handle HTTP requests (file uploads and query requests). The server will expose endpoints like POST /upload for PDFs and POST /ask for questions.
PDF Processing: On file upload, the server uses a PDF parsing library to extract text. For large PDFs, stream processing might be ideal (to avoid loading entire file in memory). After extraction, perform the chunking and embedding as described.
Database Integration: Use a PostgreSQL client (like node-postgres or Prisma) to store chunks and run vector similarity queries. Ensure pgvector extension is enabled on the Postgres instance (we might use an official Postgres image and run CREATE EXTENSION vector;). For Neo4j, use the official Neo4j JavaScript driver (neo4j-driver package) to connect and run Cypher queries. During ingestion, for each chunk or entity discovered, we will create nodes/relationships in Neo4j via Cypher CREATE queries. At query time, use Cypher MATCH queries to retrieve relevant subgraphs or facts (possibly using full-text search on node properties or parameterized queries for specific entities).
Combining Results: The Node backend will orchestrate the retrieval: first get vector hits from Postgres, then get graph data from Neo4j. It will then format the prompt and call the OpenAI API. All these steps can be done sequentially in the ask endpoint handler. Because the steps involve I/O (DB calls, API calls), using async/await with proper error handling will be important.
Reasoning and Answering: The heavy “reasoning” is largely delegated to the LLM, but our system ensures the LLM gets relevant info. We might also include some lightweight reasoning in code – for example, merging graph results with text (avoiding duplicates, etc.) or if the question is very graph-centric (like asking for a path between two entities), we could have Neo4j compute that path and just return it without even needing the LLM. However, generally we’ll feed everything to the LLM for a natural language answer.
Scalability Considerations: While this is a minimal prototype, it’s worth noting that both Postgres and Neo4j can handle a decent volume of data. pgvector supports approximate indexes (like HNSW) for speed on large vector sets
zilliz.com
. Neo4j can handle quite large graphs, though if PDFs are extremely large, extracting every entity might make the graph huge. We might prioritize certain types of nodes (like only Person/Organization entities, etc., depending on use case). Caching frequent query results or using in-memory caches could improve performance for repeated questions.
Minimal Frontend
The frontend will be extremely simple – just enough to interact with our backend:
An Upload button (or drag-and-drop area) for PDF files. This will send files to the /upload endpoint (likely using a form submission or AJAX request).
A Text input and Ask button for questions. The question will be sent to the /ask endpoint, and the answer text will be displayed on the page.
We can implement this as a single HTML page served by the Node backend (maybe using a template or just a static HTML file with a bit of JavaScript). For example, the page might use a basic form: one form for upload (which on submit displays a success message once processed), and another form or section for asking questions and showing answers. No fancy frameworks are needed – just plain HTML/JS is fine, since the focus is not on frontend. Note: Because the user will likely upload a PDF and then ask questions about it, the system should probably maintain some session or context of which PDFs have been uploaded. In a simple approach, we might just ingest all uploaded PDFs into the databases and assume all questions refer to the combined content of all uploaded PDFs. If multi-user or session isolation were needed, we’d have to tag data by user or session. But for a minimal single-user demo, we can skip that complexity.
Containerization (Docker)
We will use Docker to containerize the entire application stack for easy deployment. The simplest approach is to use Docker Compose, which can define multiple services (containers) for each component and network them together:
A Node.js service for the backend (and serving the minimal frontend).
A PostgreSQL service with pgvector extension. We might base this on the official postgres image and use an init SQL script to enable pgvector (e.g., run CREATE EXTENSION IF NOT EXISTS vector; on startup).
A Neo4j service for the graph database (using the official neo4j image). We will configure it to allow Bolt protocol connections from the Node container (for the Neo4j driver). We might also need to set environment variables for Neo4j (like NEO4J_AUTH for credentials, or memory configs if needed).
All these services can run within a single compose file, making it effectively one deployable unit. The Node backend will connect to Postgres and Neo4j via hostnames provided by Docker Compose (e.g., postgres and neo4j if those are service names). The frontend will likely be served on the Node container’s port (say 3000) which we’ll expose. Why not a single container? While it is possible to run Postgres, Neo4j, and Node all in one container by installing all services in one OS image, it’s cleaner and more standard to use separate containers. Each database has different runtime requirements, so isolating them is beneficial. However, from the user’s point of view, using Docker Compose is still essentially “one command to run everything”. This approach is easier to develop and maintain. If absolutely needed, one could create a custom Dockerfile that starts Postgres and Neo4j as background processes and then starts the Node app (for example, using a process manager or a script). But this complicates the setup. The recommended path is a single Docker Compose setup with three containers working in unison.
Justification of Choices
Postgres with pgvector: We choose this for the vector database because it allows leveraging a familiar SQL database to store and query embeddings
zilliz.com
. It avoids introducing a separate vector DB system, simplifying the stack. pgvector supports efficient similarity search and can be indexed for large data
zilliz.com
. Given our use case (embedding chunks of PDF text), pgvector provides a good balance of ease-of-use and performance. If down the line the data grows massively, we could switch to a dedicated vector DB (like Milvus or Pinecone), but starting with Postgres is perfectly fine for a minimal project.
Neo4j Graph DB: Neo4j is used to capture structured relationships that the vector store can’t easily represent. This hybrid approach makes the RAG system more powerful than using vectors alone
neo4j.com
. Neo4j is a natural choice for graph traversal and finding multi-hop connections between entities. It complements the semantic search by adding contextual insights and relationships to the retrieved content
medium.com
. We specifically use Neo4j (as opposed to, say, RDF or another graph model) because it’s developer-friendly (Cypher query language) and now even supports vector indexing if we ever wanted to experiment with vector search inside Neo4j too.
OpenAI LLM (GPT) for QA: Using OpenAI’s GPT model ensures high-quality answers with minimal effort on our part to train or fine-tune a model. The LLM can take the retrieved context and formulate a coherent answer. Since the question explicitly allowed using OpenAI, we leverage it to handle the heavy lifting of natural language generation. This saves development time and taps into state-of-the-art language understanding.
Node.js Backend: The user prefers Node.js, and it can certainly handle the orchestration between databases and API calls. While Python has well-established libraries (LangChain, etc.) for RAG, a Node solution is feasible and keeps everything in one language (especially if the frontend is also served by Node). We will justify Node by its non-blocking I/O (good for handling multiple calls in parallel, e.g., fetching from DB and API), and the fact that we only need to use a few libraries (pg, neo4j-driver, openai SDK) which all have good Node support. For any heavy ML tasks (like embedding generation), we are offloading to external services, so Node’s performance is not a bottleneck.
RAG Approach: Retrieval-Augmented Generation is chosen because it directly addresses answering questions from documents. The PDFs may contain a lot of information, and an LLM alone (without RAG) cannot reliably access that info unless it was trained on it. By using RAG, we ensure the model’s answers are grounded in the uploaded documents’ content, greatly reducing hallucination and increasing accuracy
neo4j.com
neo4j.com
. The combination of vector and graph retrieval (sometimes called Graph-RAG when used with knowledge graphs
neo4j.com
neo4j.com
) is cutting-edge and provides semantic matching plus symbolic reasoning, improving the quality of answers
neo4j.com
neo4j.com
.
Minimal All-in-One Deployment: Dockerizing the entire stack makes it easy to run anywhere. With a single command (e.g., docker compose up), one can start the Postgres+pgvector service, Neo4j service, and Node service together. This suits the requirement of having “everything in one Docker” — effectively a self-contained environment for the project. It simplifies testing and sharing the project (no need to install DBs separately).
Conclusion
In this project, we built a streamlined question-answering system over PDF documents by integrating:
pgvector (Postgres) for semantic text retrieval,
Neo4j for knowledge graph relations, and
OpenAI’s GPT model for generating answers from retrieved evidence.
This hybrid RAG system will allow users to ask natural language questions and get accurate, context-rich answers grounded in their PDF data. The use of a vector database ensures relevant information is found, while the graph database ensures the answer can include connected facts and explanations, yielding trustworthy and comprehensive results. By containerizing the solution, we make it easy to deploy and use as a single package. Overall, this design offers a powerful yet minimalistic proof-of-concept for AI-assisted document querying, demonstrating how classic database tools and modern AI can be combined to great effect
medium.com
