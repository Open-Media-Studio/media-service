export class Voice {
  private constructor(
    public readonly name: string,
    public readonly locale: string,
  ) {}

  static create(name?: string, locale?: string): Voice {
    return new Voice(name ?? 'zh-CN-XiaoxiaoNeural', locale ?? 'zh-CN')
  }
}

export interface SSMLProps {
  text: string
  lang?: string
  voiceName?: string
  voiceStyle?: string
  voiceSpeed?: number
  voicePitch?: string
}

export class SSML {
  private constructor(public readonly value: string) {}

  static create(props: SSMLProps): SSML {
    const {
      text,
      lang = 'zh-CN',
      voiceName = 'zh-CN-XiaoxiaoNeural',
      voiceStyle = 'gentle',
      voiceSpeed = 50,
      voicePitch = 'default',
    } = props

    const rate = voiceSpeed / 50

    const value = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${lang}">
    <voice name="${voiceName}">
      <prosody pitch="${voicePitch}" rate="${rate}">
        <mstts:express-as style="${voiceStyle}">
          ${text}
        </mstts:express-as>
      </prosody>
    </voice>
  </speak>`

    return new SSML(value)
  }
}

export class AudioOutput {
  private constructor(
    public readonly data: ArrayBuffer,
    public readonly mimeType: string,
  ) {}

  static wav(data: ArrayBuffer): AudioOutput {
    return new AudioOutput(data, 'audio/wav')
  }

  toResponse(): Response {
    return new Response(this.data, {
      headers: { 'Content-Type': this.mimeType },
    })
  }
}

export interface VoiceInfo {
  name: string
  locale: string
  gender: string
  voiceType: string
}

export interface SynthesizeTextInput {
  text: string
  lang?: string
  voiceName?: string
}

export interface SynthesizeSSMLInput {
  text: string
  lang?: string
  voiceName?: string
  voiceStyle?: string
  voiceSpeed?: number
  voicePitch?: string
}

export interface SpeechProvider {
  synthesizeText(text: string, voice: Voice): Promise<AudioOutput>
  synthesizeSSML(ssml: SSML, voice: Voice): Promise<AudioOutput>
  listVoices(): Promise<VoiceInfo[]>
}
