import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { config } from './config'
import { HttpError } from './lib/http'
import { readOnlyForDemo, requireAuth } from './middleware/auth'
import { accountRouter } from './routes/account'
import { authRouter } from './routes/auth'
import { friendsRouter } from './routes/friends'
import { postsRouter } from './routes/posts'
import { usersRouter } from './routes/users'

const app = express()

// Render puts a proxy in front of the app. The rate limiter needs each visitor's own IP,
// which Express reads from X-Forwarded-For once it knows how many proxies to trust.
app.set('trust proxy', config.trustProxy)
app.use(helmet())
app.use(cors(config.clientOrigins ? { origin: config.clientOrigins } : undefined))
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }))
// Photos travel as base64 inside the JSON body.
app.use(express.json({ limit: '5mb' }))

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
})

app.get('/', (_req, res) => {
  res.json({ status: 'ok' })
})
app.use('/auth/login', authLimiter)
app.use('/auth/signup', authLimiter)
app.use('/auth', authRouter)
app.use('/account', requireAuth, readOnlyForDemo, accountRouter)
app.use('/posts', requireAuth, readOnlyForDemo, postsRouter)
app.use('/friends', requireAuth, readOnlyForDemo, friendsRouter)
app.use('/users', requireAuth, usersRouter)

app.use((_req, _res, next) => {
  next(new HttpError(404, 'Not found'))
})

// Express recognises error handlers by their four parameters.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, field: err.field })
    return
  }
  if (typeof err === 'object' && err !== null) {
    const e = err as { type?: string; code?: number; keyPattern?: Record<string, unknown> }
    if (e.type === 'entity.too.large') {
      res.status(413).json({ message: 'That photo is too large. Please choose a smaller one.' })
      return
    }
    if (e.type === 'entity.parse.failed') {
      res.status(400).json({ message: 'The request could not be read' })
      return
    }
    if (e.code === 11000) {
      const field = Object.keys(e.keyPattern ?? {})[0]
      res.status(409).json({ message: `That ${field ?? 'value'} is already in use`, field })
      return
    }
  }
  console.error(err)
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' })
})

async function start(): Promise<void> {
  await mongoose.connect(config.mongoUri)
  console.log('Connected to database')
  app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`)
  })
}

start().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
