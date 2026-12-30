import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { isValidObjectId } from 'mongoose'
import { config } from '../config'
import { HttpError } from '../lib/http'
import { AccountModel, type AccountDoc } from '../models/Account'

export function signToken(userId: string): string {
  return jwt.sign({}, config.jwtSecret, { subject: userId, expiresIn: config.tokenLifetime })
}

async function userFromHeader(header: string | undefined): Promise<AccountDoc> {
  const [scheme, token] = (header ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in')

  let userId: string | undefined
  try {
    const payload = jwt.verify(token, config.jwtSecret)
    userId = typeof payload === 'object' ? payload.sub : undefined
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.')
  }
  if (!userId || !isValidObjectId(userId)) throw new HttpError(401, 'Please log in')

  const user = await AccountModel.findById(userId)
  if (!user) throw new HttpError(401, 'This account no longer exists')
  return user
}

/** Loads the account named by the Bearer token into req.user, or answers 401. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  userFromHeader(req.headers.authorization).then((user) => {
    req.user = user
    next()
  }, next)
}

/** The signed-in account. Only call inside routes mounted behind requireAuth. */
export function currentUser(req: Request): AccountDoc {
  if (!req.user) throw new HttpError(401, 'Please log in')
  return req.user
}

/** The demo account is shared, so anything that would change data is refused. */
export function readOnlyForDemo(req: Request, _res: Response, next: NextFunction): void {
  if (req.method !== 'GET' && req.user?.username === config.demoUsername) {
    next(new HttpError(403, 'The demo account is read-only. Sign up to post and add friends.'))
    return
  }
  next()
}
