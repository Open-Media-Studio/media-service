import { S3Client } from '@aws-sdk/client-s3'
import { env } from './config'

function createS3Client(): S3Client | null {
  const { accountId, accessKeyId, secretAccessKey } = env.storage
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  })
}

export const s3 = createS3Client()
