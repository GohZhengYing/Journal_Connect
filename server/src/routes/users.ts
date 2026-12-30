import { Router } from 'express'
import { isValidObjectId } from 'mongoose'
import { HttpError, asyncHandler } from '../lib/http'
import { relationTo, toPost, toPublicUser } from '../lib/serialize'
import { escapeRegex } from '../lib/validation'
import { currentUser } from '../middleware/auth'
import { AccountModel } from '../models/Account'
import { PostModel } from '../models/Post'

export const usersRouter = Router()

/** Finds people by username or name. */
usersRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : ''
    if (!q) return res.json({ users: [] })

    const pattern = { $regex: escapeRegex(q), $options: 'i' }
    const users = await AccountModel.find({
      _id: { $ne: me._id },
      $or: [{ username: pattern }, { name: pattern }],
    })
      .select('name username')
      .limit(20)
    res.json({
      users: users.map((u) => ({ ...toPublicUser(u), relation: relationTo(me, String(u._id)) })),
    })
  }),
)

/** A person's profile, with their entries if the viewer may see them. */
usersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const { id } = req.params
    const user = isValidObjectId(id) ? await AccountModel.findById(id) : null
    if (!user) throw new HttpError(404, 'This person does not exist')

    const relation = relationTo(me, id)
    const canView = relation === 'self' || relation === 'friend' || !user.privacy
    const posts = canView
      ? (await PostModel.find({ user_id: id }).sort({ date: -1, _id: -1 })).map(toPost)
      : []

    res.json({
      user: { ...toPublicUser(user), relation, private: user.privacy ?? false },
      canView,
      posts,
    })
  }),
)
