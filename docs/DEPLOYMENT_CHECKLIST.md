# Deployment Checklist

## Pre-Deployment

- [ ] Docker and Docker Compose installed
- [ ] OpenAI API key obtained
- [ ] Ports 3000, 5432, 7474, 7687 available

## Initial Setup

- [ ] Create `.env` file with OpenAI API key
  ```bash
  ./setup-env.sh
  # or manually create .env
  ```

## Build and Deploy

- [ ] Build containers
  ```bash
  docker compose build
  ```

- [ ] Start services
  ```bash
  docker compose up -d
  ```

- [ ] Verify services are running
  ```bash
  docker compose ps
  ```

- [ ] Check backend health
  ```bash
  curl http://localhost:3000/health
  ```

## Verification

- [ ] Access UI at http://localhost:3000
- [ ] Upload a test PDF
- [ ] Verify processing completes
- [ ] Ask a test question
- [ ] Verify answer is returned with sources

## Service Checks

### PostgreSQL + pgvector
```bash
docker compose exec postgres psql -U raguser -d ragvectors -c "SELECT COUNT(*) FROM pdf_chunks;"
```

### Neo4j
Access Neo4j Browser: http://localhost:7474
- Username: neo4j
- Password: neo4jpass

Run Cypher query:
```cypher
MATCH (n) RETURN count(n);
```

### Backend
```bash
docker compose logs backend | tail -20
```

Should show:
```
Vector store initialized successfully
Graph store initialized successfully
Server running on port 3000
```

## Production Considerations

If deploying to production:

- [ ] Change default passwords in `docker-compose.yml`
- [ ] Set strong `POSTGRES_PASSWORD`
- [ ] Set strong `NEO4J_PASSWORD`
- [ ] Enable HTTPS/TLS
- [ ] Configure proper backup strategy
- [ ] Set resource limits in docker-compose.yml
- [ ] Enable authentication on backend
- [ ] Configure CORS properly
- [ ] Add rate limiting
- [ ] Set up monitoring and logging
- [ ] Configure volume backup schedule

## Monitoring

### Check disk usage
```bash
docker system df
```

### View logs
```bash
docker compose logs -f
```

### Check resource usage
```bash
docker stats
```

## Backup

### Backup PostgreSQL
```bash
docker compose exec postgres pg_dump -U raguser ragvectors > backup_postgres.sql
```

### Backup Neo4j
```bash
docker compose exec neo4j neo4j-admin dump --database=neo4j --to=/data/backup.dump
```

## Troubleshooting Commands

### Restart single service
```bash
docker compose restart backend
```

### View specific service logs
```bash
docker compose logs -f backend
```

### Rebuild specific service
```bash
docker compose up -d --build backend
```

### Clean slate restart
```bash
docker compose down -v
docker compose up --build
```

### Check network connectivity
```bash
docker compose exec backend ping postgres
docker compose exec backend ping neo4j
```

## Maintenance

### Update dependencies
```bash
cd backend
npm update
docker compose build backend
docker compose up -d backend
```

### Clean unused Docker resources
```bash
docker system prune -a
```

### View database sizes
```bash
docker compose exec postgres psql -U raguser -d ragvectors -c "\dt+ pdf_chunks"
```

## Shutdown

### Graceful shutdown
```bash
docker compose down
```

### Remove all data
```bash
docker compose down -v
```

## Success Criteria

✅ All containers running (`docker compose ps` shows all healthy)
✅ UI accessible at http://localhost:3000
✅ PDF upload works
✅ Questions return answers
✅ Sources shown in response
✅ Graph facts displayed when relevant
✅ No errors in logs

