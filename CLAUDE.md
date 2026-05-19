# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # development server with hot reload (ts-node-dev)
npm run build      # compile TypeScript to dist/
npm start          # run compiled output
npm run typecheck  # type-check without emitting
```

There is no test runner configured yet. When adding tests, wire the `test` script in `package.json`.

## Architecture

The app is split into three layers registered on the Fastify instance in `src/app.ts` via `buildApp()`:

1. **Plugins** (`src/plugins/`) — cross-cutting concerns loaded before routes. Wrapped with `fastify-plugin` so their decorations escape the plugin scope. `env.ts` loads `.env` via `@fastify/env`, validates required vars against a JSON Schema, and exposes them as `fastify.config` (TypeScript augmentation lives in the same file).

2. **Routes** (`src/routes/`) — plain async functions that accept a `FastifyInstance` and register handlers. No `fastify-plugin` wrapper, so each route module gets its own isolated scope.

3. **Entry point** (`src/index.ts`) — calls `buildApp()`, waits for `app.ready()` so all plugins finish registering, reads `PORT`/`HOST` from `fastify.config`, and attaches `SIGTERM`/`SIGINT` handlers for graceful shutdown via `app.close()`.

## Key conventions

- **Adding a new route**: create `src/routes/<name>.ts` exporting a default `async function(fastify)`, then `app.register()` it in `src/app.ts`.
- **Adding a new plugin**: create `src/plugins/<name>.ts`, wrap with `fp(...)`, and if it decorates `fastify.*` add the type augmentation in the same file under `declare module 'fastify'`. Register it in `src/app.ts` before routes.
- **New env vars**: add to the JSON Schema in `src/plugins/env.ts`, the `FastifyInstance.config` interface declaration, and `.env.example`.
- Error responses follow `{ error: string, statusCode: number }`. The global error handler in `src/app.ts` masks 5xx bodies as `"Internal Server Error"`.
- `pino-pretty` is active only when `NODE_ENV !== 'production'`; production emits raw JSON to stdout.
