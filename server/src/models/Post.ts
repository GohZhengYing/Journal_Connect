import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose'

const postSchema = new Schema({
  user_id: { type: String, required: true, index: true },
  /** A base64 data URL, or empty for an entry without a photo. */
  image: { type: String, default: '' },
  /** The day the entry is about, as YYYY-MM-DD. */
  date: { type: String, required: true },
  description: { type: String, required: true },
})

export type Post = InferSchemaType<typeof postSchema>
export type PostDoc = HydratedDocument<Post>

export const PostModel = model('Post', postSchema)
