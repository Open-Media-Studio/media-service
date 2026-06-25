import { type Elysia, t } from 'elysia'
import type { TtsService } from './tts.service'

export function ttsRouter(service: TtsService) {
  return (app: Elysia) =>
    app.group('/tts', (group) =>
      group
        .get('/voices', async () => {
          return service.listVoices()
        })
        .post(
          '/simple',
          async ({ body }) => {
            const audio = await service.synthesizeText({
              text: body.text,
              lang: body.language,
              voiceName: body.voiceName,
            })
            return audio.toResponse()
          },
          {
            body: t.Object({
              text: t.String(),
              language: t.Optional(t.String()),
              voiceName: t.Optional(t.String()),
            }),
          },
        )
        .post(
          '/ssml',
          async ({ body }) => {
            const audio = await service.synthesizeSSML(body)
            return audio.toResponse()
          },
          {
            body: t.Object({
              text: t.String(),
              lang: t.Optional(t.String()),
              voiceName: t.Optional(t.String()),
              voiceStyle: t.Optional(t.String()),
              voiceSpeed: t.Optional(t.Number()),
              voicePitch: t.Optional(t.String()),
            }),
          },
        ),
    )
}
