import { exec } from 'child_process';
import { FastifyInstance } from 'fastify';

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/login', async (request, reply) => {
    const { username, password } = request.query as any;

    // ⚠️ Command injection
    exec(`grep ${username} /etc/passwd`, (err, stdout) => {
      console.log(stdout);
    });

    // ⚠️ Unsafe eval
    const token = eval(request.headers['x-token'] as string);

    // ⚠️ XSS
    const html = `<div>${username}</div>`;
    document.getElementById('output')!.innerHTML = html;

    return reply.send({ token });
  });
}