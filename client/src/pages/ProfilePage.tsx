import { ArrowLeft, BookOpen, Lock } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { Avatar } from '../components/Avatar'
import { PostCard, PostList } from '../components/PostCard'
import { RelationActions } from '../components/RelationActions'
import { Alert, EmptyState, PageSpinner } from '../components/ui'
import { useAsync } from '../lib/useAsync'
import './ProfilePage.css'

/** Someone's journal. Private journals are only shown to friends. */
export function ProfilePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const profile = useAsync(() => api.profile(id), [id])

  if (profile.loading) return <PageSpinner />
  if (profile.error || !profile.data) {
    return (
      <div className="page-narrow">
        <Alert tone="error">{profile.error ?? 'This journal could not be loaded'}</Alert>
      </div>
    )
  }

  const { user, canView, posts } = profile.data
  const firstName = user.name.split(' ')[0]

  return (
    <div className="page-narrow">
      <button type="button" className="btn btn-ghost btn-sm back-button" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> Back
      </button>

      <header className="profile-header card">
        <Avatar name={user.name} seed={user.username} size={72} />
        <div className="profile-identity">
          <h1>{user.name}</h1>
          <p className="muted">
            @{user.username}
            {user.private && (
              <span className="profile-private">
                <Lock size={13} aria-hidden /> Friends only
              </span>
            )}
          </p>
        </div>
        {user.relation === 'self' ? (
          <Link to="/home" className="btn btn-secondary btn-sm">
            Go to my journal
          </Link>
        ) : (
          <RelationActions
            userId={user._id}
            name={user.name}
            relation={user.relation}
            onChange={(relation) => {
              // Becoming friends may unlock a private journal, so fetch it again.
              if (relation === 'friend' || user.private) profile.reload()
              else profile.setData((data) => data && { ...data, user: { ...data.user, relation } })
            }}
          />
        )}
      </header>

      {!canView ? (
        <div className="card">
          <EmptyState icon={<Lock size={26} />} title={`${firstName}'s journal is private`}>
            {user.relation === 'sent'
              ? `Once ${firstName} accepts your request, their entries will appear here.`
              : `Add ${firstName} as a friend to read their entries.`}
          </EmptyState>
        </div>
      ) : posts.length === 0 ? (
        <div className="card">
          <EmptyState icon={<BookOpen size={26} />} title="No entries yet">
            {firstName} hasn't written anything yet.
          </EmptyState>
        </div>
      ) : (
        <PostList>
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </PostList>
      )}
    </div>
  )
}
