import { http } from './client'
import type {
  FeedPost,
  Me,
  PersonResult,
  Post,
  PostInput,
  Profile,
  PublicUser,
  Relation,
  SignupInput,
} from './types'

export * from './types'
export { errorField, errorMessage, setUnauthorizedHandler, tokenStore } from './client'

interface Session {
  token: string
  user: Me
}

const data = <T>(promise: Promise<{ data: T }>) => promise.then((response) => response.data)

export const api = {
  login: (username: string, password: string) =>
    data(http.post<Session>('/auth/login', { username, password })),
  signup: (input: SignupInput) => data(http.post<Session>('/auth/signup', input)),
  me: () => data(http.get<{ user: Me }>('/auth/me')).then((r) => r.user),

  myPosts: () => data(http.get<{ posts: Post[] }>('/posts/mine')).then((r) => r.posts),
  feed: () => data(http.get<{ posts: FeedPost[] }>('/posts/feed')).then((r) => r.posts),
  explore: () => data(http.get<{ posts: FeedPost[] }>('/posts/explore')).then((r) => r.posts),
  createPost: (input: PostInput) =>
    data(http.post<{ post: Post }>('/posts', input)).then((r) => r.post),
  updatePost: (id: string, input: PostInput) =>
    data(http.patch<{ post: Post }>(`/posts/${id}`, input)).then((r) => r.post),
  deletePost: (id: string) => http.delete(`/posts/${id}`).then(() => undefined),

  profile: (userId: string) => data(http.get<Profile>(`/users/${userId}`)),
  searchPeople: (q: string) =>
    data(http.get<{ users: PersonResult[] }>('/users/search', { params: { q } })).then(
      (r) => r.users,
    ),

  friends: () => data(http.get<{ friends: PublicUser[] }>('/friends')).then((r) => r.friends),
  requests: () => data(http.get<{ sent: PublicUser[]; received: PublicUser[] }>('/friends/requests')),
  sendRequest: (userId: string) => relation(http.post(`/friends/requests/${userId}`)),
  cancelRequest: (userId: string) => relation(http.delete(`/friends/requests/${userId}`)),
  acceptRequest: (userId: string) => relation(http.post(`/friends/requests/${userId}/accept`)),
  declineRequest: (userId: string) => relation(http.post(`/friends/requests/${userId}/decline`)),
  unfriend: (userId: string) => relation(http.delete(`/friends/${userId}`)),

  updateProfile: (changes: { name?: string; username?: string }) => me(http.patch('/account/profile', changes)),
  updateEmail: (email: string, password: string) => me(http.patch('/account/email', { email, password })),
  updatePassword: (password: string, newPassword: string) =>
    me(http.patch('/account/password', { password, newPassword })),
  updatePrivacy: (isPrivate: boolean) => me(http.patch('/account/privacy', { private: isPrivate })),
  deleteAccount: (password: string) =>
    http.delete('/account', { data: { password } }).then(() => undefined),
}

function relation(promise: Promise<{ data: { relation: Relation } }>): Promise<Relation> {
  return promise.then((response) => response.data.relation)
}

function me(promise: Promise<{ data: { user: Me } }>): Promise<Me> {
  return promise.then((response) => response.data.user)
}
