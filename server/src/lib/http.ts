import type { NextFunction, Request, RequestHandler, Response } from 'express'

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    /** The form field the error belongs to, when there is one. */
    public readonly field?: string,
  ) {
    super(message)
  }
}

/** Lets async route handlers throw; Express 4 does not catch rejected promises itself. */
export function asyncHandler(
  handler: (req: Request, res: Response) => Promise<unknown>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next)
  }
}
