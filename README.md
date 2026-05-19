# Volpis BE Security Experiments

Fastify + TypeScript backend server.

## Prerequisites

- Node.js >= 20
- npm >= 10

## Setup

```bash
npm install
cp .env.example .env   # edit values as needed
```

## Running

```bash
# Development (watch mode with hot reload)
npm run dev

# Production
npm run build
npm start

# Type check only
npm run typecheck
```

## Routes

| Method | Path        | Description              |
|--------|-------------|--------------------------|
| GET    | /health     | Health check             |
| GET    | /api/hello  | Hello world (optional `?name=` query param) |

## Environment variables

| Variable  | Default       | Description        |
|-----------|---------------|--------------------|
| PORT      | 3000          | Server port        |
| HOST      | 0.0.0.0       | Bind address       |
| NODE_ENV  | development   | Runtime environment|
