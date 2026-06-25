import { AzureSpeechProvider } from './azure-speech'
import type { SpeechProvider } from './tts.domain'
import { ttsRouter } from './tts.router'
import { TtsService } from './tts.service'

export function createTtsPlugin(provider?: SpeechProvider) {
  const service = new TtsService(provider ?? new AzureSpeechProvider())
  return ttsRouter(service)
}

export type { SpeechProvider, VoiceInfo } from './tts.domain'
