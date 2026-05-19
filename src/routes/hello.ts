import { FastifyInstance } from 'fastify'

export default async function helloRoutes(fastify: FastifyInstance) {
  fastify.get('/api/hello', async (request, reply) => {
    const { name } = request.query as { name?: string }
    return reply.send({
      message: `Hello, ${name ?? 'World'}!`,
    })
  })
}
