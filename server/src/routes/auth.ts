import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { HttpError, asyncHandler } from '../lib/http'
import { toMe } from '../lib/serialize'
import {
  escapeRegex,
  validEmail,
  validName,
  validPassword,
  validUsername,
} from '../lib/validation'
import { currentUser, requireAuth, signToken } from '../middleware/auth'
import { AccountModel } from '../models/Account'

export const authRouter = Router()

export async function ensureUsernameFree(username: string, exceptId?: string): Promise<void> {
  const taken = await AccountModel.exists({ username })
  if (taken && String(taken._id) !== exceptId) {
    throw new HttpError(409, 'That username is taken', 'username')
  }
}

export async function ensureEmailFree(email: string, exceptId?: string): Promise<void> {
  const taken = await AccountModel.exists({
    email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' },
  })
  if (taken && String(taken._id) !== exceptId) {
    throw new HttpError(409, 'That email is already registered', 'email')
  }
}

authRouter.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const name = validName(req.body.name)
    const username = validUsername(req.body.username)
    const email = validEmail(req.body.email)
    const password = validPassword(req.body.password)
    const privacy = req.body.privacy === true

    await ensureUsernameFree(username)
    await ensureEmailFree(email)

    const user = await AccountModel.create({
      name,
      username,
      email,
      privacy,
      password: await bcrypt.hash(password, 10),
    })
    res.status(201).json({ token: signToken(String(user._id)), user: toMe(user) })
  }),
)

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username: identifier, password } = req.body as Record<string, unknown>
    if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim()) {
      throw new HttpError(400, 'Please enter your username and password')
    }
    const login = identifier.trim()
    const query = login.includes('@')
      ? { email: { $regex: `^${escapeRegex(login)}$`, $options: 'i' } }
      : { username: login }

    const user = await AccountModel.findOne(query).select('+password')
    const matches = user ? await bcrypt.compare(password, user.password) : false
    if (!user || !matches) throw new HttpError(401, 'That username and password do not match')

    res.json({ token: signToken(String(user._id)), user: toMe(user) })
  }),
)

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: toMe(currentUser(req)) })
  }),
)
