import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. See .env.example.`)
  }
  return value
}

const origins = (process.env.CLIENT_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const config = {
  mongoUri: required('MONGO_URI'),
  jwtSecret: required('JWT_SECRET'),
  port: Number(process.env.PORT) || 5000,
  /** Origins allowed by CORS; null allows any origin. */
  clientOrigins: origins.length > 0 ? origins : null,
  /** The shared demo account can be browsed but never changed. */
  demoUsername: process.env.DEMO_USERNAME || 'username',
  tokenLifetime: '7d',
  /** How many proxies sit between visitors and the app. */
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
} as const
