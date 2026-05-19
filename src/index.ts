import { buildApp } from './app'

const app = buildApp()

async function start() {
  await app.ready()

  const { PORT, HOST } = app.config
  await app.listen({ port: PORT, host: HOST })
}

async function shutdown(signal: string) {
  app.log.info(`Received ${signal}, shutting down gracefully`)
  await app.close()
  process.exit(0)
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

start().catch((err) => {
  console.error(err)
  process.exit(1)
})
