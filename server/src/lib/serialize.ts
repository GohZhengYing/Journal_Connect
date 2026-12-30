import { isValidObjectId } from 'mongoose'
import type { AccountDoc } from '../models/Account'
import type { PostDoc } from '../models/Post'

// The JSON shapes the API returns. client/src/api/types.ts mirrors them.

export type Relation = 'self' | 'friend' | 'sent' | 'pending' | 'none'

export interface PublicUser {
  _id: string
  name: string
  username: string
}

export interface Me extends PublicUser {
  email: string
  privacy: boolean
  friendCount: number
  pendingCount: number
}

export interface PostJson {
  _id: string
  user_id: string
  image: string
  date: string
  description: string
}

type UserLike = Pick<AccountDoc, '_id' | 'name' | 'username'>

export function toPublicUser(user: UserLike): PublicUser {
  return { _id: String(user._id), name: user.name, username: user.username }
}

export function toMe(user: AccountDoc): Me {
  return {
    ...toPublicUser(user),
    email: user.email,
    privacy: user.privacy ?? false,
    friendCount: user.friends_id.length,
    pendingCount: user.pending_id.length,
  }
}

export function toPost(post: PostDoc): PostJson {
  return {
    _id: String(post._id),
    user_id: post.user_id,
    image: post.image ?? '',
    date: post.date,
    // Older entries were saved padded with blank lines.
    description: post.description.trim(),
  }
}

export function relationTo(me: AccountDoc, otherId: string): Relation {
  if (String(me._id) === otherId) return 'self'
  if (me.friends_id.includes(otherId)) return 'friend'
  if (me.sent_id.includes(otherId)) return 'sent'
  if (me.pending_id.includes(otherId)) return 'pending'
  return 'none'
}

/** Drops ids that would make a Mongo query throw. Old data is not always clean. */
export function validIds(ids: readonly string[]): string[] {
  return ids.filter((id) => isValidObjectId(id))
}
