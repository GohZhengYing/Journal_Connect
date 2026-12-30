import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose'

const accountSchema = new Schema({
  name: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, trim: true },
  /** bcrypt hash. Never selected unless asked for with .select('+password'). */
  password: { type: String, required: true, select: false },
  email: { type: String, required: true, unique: true, trim: true },
  /** Ids of this account's posts, kept for compatibility with existing data. */
  posts_id: { type: [String], default: [] },
  friends_id: { type: [String], default: [] },
  /** Friend requests this account has sent and are awaiting an answer. */
  sent_id: { type: [String], default: [] },
  /** Friend requests this account has received and not yet answered. */
  pending_id: { type: [String], default: [] },
  /** true: only friends can see this account's posts. */
  privacy: { type: Boolean, default: false },
})

export type Account = InferSchemaType<typeof accountSchema>
export type AccountDoc = HydratedDocument<Account>

export const AccountModel = model('Account', accountSchema)
