// Mirrors server/src/lib/serialize.ts.

/** How the signed-in user is connected to someone. */
export type Relation = 'self' | 'friend' | 'sent' | 'pending' | 'none'

export interface PublicUser {
  _id: string
  name: string
  username: string
}

export interface Me extends PublicUser {
  email: string
  /** true: only friends can see this user's entries. */
  privacy: boolean
  friendCount: number
  pendingCount: number
}

export interface Post {
  _id: string
  user_id: string
  /** Base64 data URL, or empty when the entry has no photo. */
  image: string
  /** YYYY-MM-DD */
  date: string
  description: string
}

export interface FeedPost extends Post {
  author: PublicUser
}

export interface PersonResult extends PublicUser {
  relation: Relation
}

export interface Profile {
  user: PublicUser & { relation: Relation; private: boolean }
  canView: boolean
  posts: Post[]
}

export interface PostInput {
  image: string
  date: string
  description: string
}

export interface SignupInput {
  name: string
  username: string
  email: string
  password: string
  privacy: boolean
}
