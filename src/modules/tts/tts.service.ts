import type {
  AudioOutput,
  SpeechProvider,
  SynthesizeSSMLInput,
  SynthesizeTextInput,
  VoiceInfo,
} from './tts.domain'
import { SSML, Voice } from './tts.domain'

export class TtsService {
  constructor(private provider: SpeechProvider) {}

  async synthesizeText(input: SynthesizeTextInput): Promise<AudioOutput> {
    const voice = Voice.create(input.voiceName, input.lang)
    return this.provider.synthesizeText(input.text, voice)
  }

  async synthesizeSSML(input: SynthesizeSSMLInput): Promise<AudioOutput> {
    const voice = Voice.create(input.voiceName, input.lang)
    const ssml = SSML.create({
      text: input.text,
      lang: input.lang,
      voiceName: input.voiceName,
      voiceStyle: input.voiceStyle,
      voiceSpeed: input.voiceSpeed,
      voicePitch: input.voicePitch,
    })
    return this.provider.synthesizeSSML(ssml, voice)
  }

  async listVoices(): Promise<VoiceInfo[]> {
    return this.provider.listVoices()
  }
}
