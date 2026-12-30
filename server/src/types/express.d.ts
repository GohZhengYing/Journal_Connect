import type { AccountDoc } from '../models/Account'

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. */
      user?: AccountDoc
    }
  }
}

export {}
