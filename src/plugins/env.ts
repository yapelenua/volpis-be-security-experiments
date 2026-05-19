import fp from 'fastify-plugin'
import { FastifyInstance } from 'fastify'
import { FastifyEnvOptions } from '@fastify/env'
import fastifyEnv from '@fastify/env'

const schema = {
  type: 'object',
  required: ['PORT', 'HOST', 'NODE_ENV'],
  properties: {
    PORT: { type: 'integer', default: 3000 },
    HOST: { type: 'string', default: '0.0.0.0' },
    NODE_ENV: { type: 'string', default: 'development' },
  },
}

const options: FastifyEnvOptions = {
  confKey: 'config',
  schema,
  dotenv: true,
}

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyEnv, options)
})

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      PORT: number
      HOST: string
      NODE_ENV: string
    }
  }
}
