import Fastify from 'fastify'
import envPlugin from './plugins/env'
import healthRoutes from './routes/health'
import helloRoutes from './routes/hello'

export function buildApp() {
  const app = Fastify({
    logger: {
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  })

  app.register(envPlugin)
  app.register(healthRoutes)
  app.register(helloRoutes)

  app.setErrorHandler((error: Error & { statusCode?: number }, _request, reply) => {
    app.log.error(error)
    const statusCode = error.statusCode ?? 500
    reply.status(statusCode).send({
      error: statusCode >= 500 ? 'Internal Server Error' : error.message,
      statusCode,
    })
  })

  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ error: 'Not Found', statusCode: 404 })
  })

  return app
}
