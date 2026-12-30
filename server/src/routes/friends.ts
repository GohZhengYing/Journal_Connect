import { Router, type Request } from 'express'
import { isValidObjectId } from 'mongoose'
import { HttpError, asyncHandler } from '../lib/http'
import { relationTo, toPublicUser, validIds } from '../lib/serialize'
import { currentUser } from '../middleware/auth'
import { AccountModel, type AccountDoc } from '../models/Account'

export const friendsRouter = Router()

async function people(ids: string[]) {
  const valid = validIds(ids)
  if (valid.length === 0) return []
  const users = await AccountModel.find({ _id: { $in: valid } })
    .select('name username')
    .sort({ name: 1 })
  return users.map(toPublicUser)
}

/** The signed-in user and the account named in the URL, which must be someone else. */
async function pair(req: Request): Promise<{ me: AccountDoc; myId: string; theirId: string }> {
  const me = currentUser(req)
  const theirId = req.params.userId
  if (!isValidObjectId(theirId) || !(await AccountModel.exists({ _id: theirId }))) {
    throw new HttpError(404, 'This person does not exist')
  }
  if (theirId === String(me._id)) throw new HttpError(400, 'You cannot befriend yourself')
  return { me, myId: String(me._id), theirId }
}

async function accept(myId: string, theirId: string): Promise<void> {
  await AccountModel.updateOne(
    { _id: myId },
    { $pull: { pending_id: theirId, sent_id: theirId }, $addToSet: { friends_id: theirId } },
  )
  await AccountModel.updateOne(
    { _id: theirId },
    { $pull: { sent_id: myId, pending_id: myId }, $addToSet: { friends_id: myId } },
  )
}

friendsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json({ friends: await people(currentUser(req).friends_id) })
  }),
)

friendsRouter.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const [sent, received] = await Promise.all([people(me.sent_id), people(me.pending_id)])
    res.json({ sent, received })
  }),
)

/** Sends a friend request; if they already asked, this accepts theirs. */
friendsRouter.post(
  '/requests/:userId',
  asyncHandler(async (req, res) => {
    const { me, myId, theirId } = await pair(req)
    switch (relationTo(me, theirId)) {
      case 'friend':
        return res.json({ relation: 'friend' })
      case 'pending':
        await accept(myId, theirId)
        return res.json({ relation: 'friend' })
      default:
        await AccountModel.updateOne({ _id: myId }, { $addToSet: { sent_id: theirId } })
        await AccountModel.updateOne({ _id: theirId }, { $addToSet: { pending_id: myId } })
        return res.json({ relation: 'sent' })
    }
  }),
)

/** Withdraws a request the user sent. */
friendsRouter.delete(
  '/requests/:userId',
  asyncHandler(async (req, res) => {
    const { myId, theirId } = await pair(req)
    await AccountModel.updateOne({ _id: myId }, { $pull: { sent_id: theirId } })
    await AccountModel.updateOne({ _id: theirId }, { $pull: { pending_id: myId } })
    res.json({ relation: 'none' })
  }),
)

friendsRouter.post(
  '/requests/:userId/accept',
  asyncHandler(async (req, res) => {
    const { me, myId, theirId } = await pair(req)
    if (relationTo(me, theirId) !== 'pending') {
      throw new HttpError(404, 'That request is no longer waiting')
    }
    await accept(myId, theirId)
    res.json({ relation: 'friend' })
  }),
)

friendsRouter.post(
  '/requests/:userId/decline',
  asyncHandler(async (req, res) => {
    const { myId, theirId } = await pair(req)
    await AccountModel.updateOne({ _id: myId }, { $pull: { pending_id: theirId } })
    await AccountModel.updateOne({ _id: theirId }, { $pull: { sent_id: myId } })
    res.json({ relation: 'none' })
  }),
)

friendsRouter.delete(
  '/:userId',
  asyncHandler(async (req, res) => {
    const { myId, theirId } = await pair(req)
    await AccountModel.updateOne({ _id: myId }, { $pull: { friends_id: theirId } })
    await AccountModel.updateOne({ _id: theirId }, { $pull: { friends_id: myId } })
    res.json({ relation: 'none' })
  }),
)
