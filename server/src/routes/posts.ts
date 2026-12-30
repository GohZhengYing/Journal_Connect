import { Router } from 'express'
import { isValidObjectId } from 'mongoose'
import { HttpError, asyncHandler } from '../lib/http'
import { toPost, toPublicUser, validIds, type PublicUser } from '../lib/serialize'
import { validDescription, validImage, validPostDate } from '../lib/validation'
import { currentUser } from '../middleware/auth'
import { AccountModel } from '../models/Account'
import { PostModel, type PostDoc } from '../models/Post'

export const postsRouter = Router()

const NEWEST_FIRST = { date: -1, _id: -1 } as const
const FEED_LIMIT = 100

/** Posts by the given accounts, newest first, each with its author. */
async function postsWithAuthors(authorIds: string[], limit: number) {
  const ids = validIds(authorIds)
  if (ids.length === 0) return []
  const [authors, posts] = await Promise.all([
    AccountModel.find({ _id: { $in: ids } }).select('name username'),
    PostModel.find({ user_id: { $in: ids } }).sort(NEWEST_FIRST).limit(limit),
  ])
  const byId = new Map<string, PublicUser>(authors.map((a) => [String(a._id), toPublicUser(a)]))
  return posts.flatMap((post) => {
    const author = byId.get(post.user_id)
    return author ? [{ ...toPost(post), author }] : []
  })
}

async function ownPost(userId: string, postId: string): Promise<PostDoc> {
  const post = isValidObjectId(postId) ? await PostModel.findById(postId) : null
  if (!post || post.user_id !== userId) throw new HttpError(404, 'That entry no longer exists')
  return post
}

postsRouter.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const posts = await PostModel.find({ user_id: String(currentUser(req)._id) }).sort(NEWEST_FIRST)
    res.json({ posts: posts.map(toPost) })
  }),
)

/** Entries from friends. */
postsRouter.get(
  '/feed',
  asyncHandler(async (req, res) => {
    res.json({ posts: await postsWithAuthors(currentUser(req).friends_id, FEED_LIMIT) })
  }),
)

/** Entries from public accounts the user is not friends with yet. */
postsRouter.get(
  '/explore',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const exclude = validIds([String(me._id), ...me.friends_id])
    const publicAccounts = await AccountModel.find({
      privacy: { $ne: true },
      _id: { $nin: exclude },
    })
      .select('_id')
      .limit(500)
    res.json({ posts: await postsWithAuthors(publicAccounts.map((a) => String(a._id)), 60) })
  }),
)

postsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const post = await PostModel.create({
      user_id: String(me._id),
      image: validImage(req.body.image),
      date: validPostDate(req.body.date),
      description: validDescription(req.body.description),
    })
    await AccountModel.updateOne({ _id: me._id }, { $addToSet: { posts_id: String(post._id) } })
    res.status(201).json({ post: toPost(post) })
  }),
)

postsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const post = await ownPost(String(currentUser(req)._id), req.params.id)
    if (req.body.image !== undefined) post.image = validImage(req.body.image)
    if (req.body.date !== undefined) post.date = validPostDate(req.body.date)
    if (req.body.description !== undefined) post.description = validDescription(req.body.description)
    await post.save()
    res.json({ post: toPost(post) })
  }),
)

postsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const me = currentUser(req)
    const post = await ownPost(String(me._id), req.params.id)
    await post.deleteOne()
    await AccountModel.updateOne({ _id: me._id }, { $pull: { posts_id: String(post._id) } })
    res.status(204).end()
  }),
)
