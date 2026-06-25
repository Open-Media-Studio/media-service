import assert from 'node:assert'

function required(key: string): string {
  const value = process.env[key]
  assert(value, `${key} is not set`)
  return value
}

function optional(key: string): string | undefined {
  return process.env[key]
}

export const env = {
  tts: {
    azureRegion: required('TTS_AZURE_REGION'),
    azureApiKey: required('TTS_AZURE_API_KEY'),
  },
  storage: {
    accountId: optional('ACCOUNT_ID'),
    accessKeyId: optional('ACCESS_KEY_ID'),
    secretAccessKey: optional('SECRET_ACCESS_KEY'),
  },
  server: {
    port: Number(optional('PORT') ?? 3000),
  },
} as const
