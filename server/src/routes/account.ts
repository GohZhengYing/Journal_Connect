import bcrypt from 'bcryptjs'
import { Router, type Request } from 'express'
import { HttpError, asyncHandler } from '../lib/http'
import { toMe } from '../lib/serialize'
import { validEmail, validName, validPassword, validUsername } from '../lib/validation'
import { currentUser } from '../middleware/auth'
import { AccountModel } from '../models/Account'
import { PostModel } from '../models/Post'
import { ensureEmailFree, ensureUsernameFree } from './auth'

export const accountRouter = Router()

/** Checks the password the user typed to confirm a sensitive change. */
async function confirmPassword(req: Request): Promise<void> {
  const password: unknown = req.body.password
  if (typeof password !== 'string' || !password) {
    throw new HttpError(400, 'Please enter your current password', 'password')
  }
  const user = await AccountModel.findById(currentUser(req)._id).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(403, 'That password is not correct', 'password')
  }
}

accountRouter.patch(
  '/profile',
  asyncHandler(async (req, res) => {
    const user = currentUser(req)
    if (req.body.name !== undefined) user.name = validName(req.body.name)
    if (req.body.username !== undefined) {
      const username = validUsername(req.body.username)
      await ensureUsernameFree(username, String(user._id))
      user.username = username
    }
    await user.save()
    res.json({ user: toMe(user) })
  }),
)

accountRouter.patch(
  '/email',
  asyncHandler(async (req, res) => {
    const user = currentUser(req)
    const email = validEmail(req.body.email)
    await confirmPassword(req)
    await ensureEmailFree(email, String(user._id))
    user.email = email
    await user.save()
    res.json({ user: toMe(user) })
  }),
)

accountRouter.patch(
  '/password',
  asyncHandler(async (req, res) => {
    const user = currentUser(req)
    const newPassword = validPassword(req.body.newPassword, 'newPassword')
    await confirmPassword(req)
    await AccountModel.updateOne(
      { _id: user._id },
      { password: await bcrypt.hash(newPassword, 10) },
    )
    res.json({ user: toMe(user) })
  }),
)

accountRouter.patch(
  '/privacy',
  asyncHandler(async (req, res) => {
    const user = currentUser(req)
    if (typeof req.body.private !== 'boolean') throw new HttpError(400, 'Please choose a setting')
    user.privacy = req.body.private
    await user.save()
    res.json({ user: toMe(user) })
  }),
)

accountRouter.delete(
  '/',
  asyncHandler(async (req, res) => {
    const user = currentUser(req)
    await confirmPassword(req)
    const id = String(user._id)
    await PostModel.deleteMany({ user_id: id })
    await AccountModel.updateMany(
      { $or: [{ friends_id: id }, { sent_id: id }, { pending_id: id }] },
      { $pull: { friends_id: id, sent_id: id, pending_id: id } },
    )
    await AccountModel.deleteOne({ _id: user._id })
    res.status(204).end()
  }),
)
