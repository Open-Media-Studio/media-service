import {
  ResultReason,
  SpeechConfig,
  type SpeechSynthesisResult,
  SpeechSynthesizer,
} from 'microsoft-cognitiveservices-speech-sdk'
import { env } from '../../shared/config'
import type { SpeechProvider, SSML, Voice, VoiceInfo } from './tts.domain'
import { AudioOutput } from './tts.domain'

export class AzureSpeechProvider implements SpeechProvider {
  async synthesizeText(text: string, voice: Voice): Promise<AudioOutput> {
    const config = this.cloneConfig(voice)
    const synthesizer = new SpeechSynthesizer(config)

    try {
      const audioData = await this.synthesize((cb, errCb) =>
        synthesizer.speakTextAsync(text, cb, errCb),
      )
      return AudioOutput.wav(audioData)
    } finally {
      synthesizer.close()
    }
  }

  async synthesizeSSML(ssml: SSML, voice: Voice): Promise<AudioOutput> {
    const config = this.cloneConfig(voice)
    const synthesizer = new SpeechSynthesizer(config)

    try {
      const audioData = await this.synthesize((cb, errCb) =>
        synthesizer.speakSsmlAsync(ssml.value, cb, errCb),
      )
      return AudioOutput.wav(audioData)
    } finally {
      synthesizer.close()
    }
  }

  async listVoices(): Promise<VoiceInfo[]> {
    const endpoint = `https://${env.tts.azureRegion}.tts.speech.microsoft.com/cognitiveservices/voices/list`
    const headers = new Headers()
    headers.append('Ocp-Apim-Subscription-Key', env.tts.azureApiKey)
    const response = await fetch(endpoint, { headers })
    return response.json()
  }

  private cloneConfig(voice: Voice): SpeechConfig {
    const config = SpeechConfig.fromSubscription(env.tts.azureApiKey, env.tts.azureRegion)
    config.speechSynthesisLanguage = voice.locale
    config.speechSynthesisVoiceName = voice.name
    return config
  }

  private synthesize(
    trigger: (cb: (r: SpeechSynthesisResult) => void, e: (err: string) => void) => void,
  ): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      trigger(
        (result) => {
          if (result.reason === ResultReason.SynthesizingAudioCompleted) {
            resolve(result.audioData)
          } else {
            reject(new Error(`Speech synthesis canceled: ${result.errorDetails ?? 'unknown'}`))
          }
        },
        (err) => reject(err),
      )
    })
  }
}
