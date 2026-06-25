import { cors } from '@elysiajs/cors'
import { html } from '@elysiajs/html'
import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'

import { createTtsPlugin } from './modules/tts'
import { env } from './shared/config'

const app = new Elysia()
  .use(cors())
  .use(html())
  .use(swagger())
  .group('/api/v1', (app) => app.use(createTtsPlugin()))
  .get('/', ({ html }) => html(`<h1>Media Service</h1>`))
  .listen(env.server.port)

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`)
