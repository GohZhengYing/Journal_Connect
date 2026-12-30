import { BookOpen, ChevronRight, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Post } from '../api'
import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { ConfirmDialog, Modal } from '../components/Modal'
import { PostCard, PostList } from '../components/PostCard'
import { PostComposer } from '../components/PostComposer'
import { Alert, EmptyState, PageSpinner } from '../components/ui'
import { greeting } from '../lib/date'
import { useAsync } from '../lib/useAsync'
import './HomePage.css'

export function HomePage() {
  const me = useMe()
  const { isDemo } = useAuth()
  const posts = useAsync(api.myPosts)
  const friends = useAsync(api.friends)
  const [editing, setEditing] = useState<Post | null>(null)
  const [deleting, setDeleting] = useState<Post | null>(null)

  const sortNewestFirst = (list: Post[]) =>
    [...list].sort((a, b) => b.date.localeCompare(a.date) || b._id.localeCompare(a._id))

  function replacePost(saved: Post) {
    posts.setData((list) => sortNewestFirst((list ?? []).map((p) => (p._id === saved._id ? saved : p))))
    setEditing(null)
  }

  return (
    <div className="home">
      <div className="home-main">
        <header className="page-header">
          <div>
            <h1>
              {greeting()}, {me.name.split(' ')[0]}
            </h1>
            <p className="muted">Capture something from today before it slips away.</p>
          </div>
        </header>

        <section className="card card-pad home-composer" aria-labelledby="new-entry">
          <h2 id="new-entry" className="section-title">
            New entry
          </h2>
          <PostComposer onSaved={(post) => posts.setData((list) => sortNewestFirst([post, ...(list ?? [])]))} />
        </section>

        <section aria-labelledby="my-entries">
          <div className="section-heading">
            <h2 id="my-entries">My journal</h2>
            {posts.data && posts.data.length > 0 && (
              <span className="muted">
                {posts.data.length} {posts.data.length === 1 ? 'entry' : 'entries'}
              </span>
            )}
          </div>
          {posts.loading ? (
            <PageSpinner />
          ) : posts.error ? (
            <Alert tone="error">{posts.error}</Alert>
          ) : posts.data?.length === 0 ? (
            <div className="card">
              <EmptyState icon={<BookOpen size={26} />} title="Your journal is empty">
                Your first entry will appear here. Add a photo and a few words about your day above.
              </EmptyState>
            </div>
          ) : (
            <PostList>
              {posts.data?.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onEdit={isDemo ? undefined : () => setEditing(post)}
                  onDelete={isDemo ? undefined : () => setDeleting(post)}
                />
              ))}
            </PostList>
          )}
        </section>
      </div>

      <aside className="home-aside">
        <section className="card card-pad" aria-labelledby="friends-heading">
          <div className="section-heading">
            <h2 id="friends-heading" className="section-title">
              Friends
            </h2>
            <Link to="/friends" className="see-all">
              Manage <ChevronRight size={16} aria-hidden />
            </Link>
          </div>
          {friends.loading ? (
            <PageSpinner />
          ) : friends.error ? (
            <Alert tone="error">{friends.error}</Alert>
          ) : friends.data?.length === 0 ? (
            <div className="aside-empty">
              <p className="muted">Journals are better with company.</p>
              <Link to="/friends" state={{ tab: 'search' }} className="btn btn-secondary btn-sm">
                <UserPlus size={16} /> Find friends
              </Link>
            </div>
          ) : (
            <ul className="friend-list">
              {friends.data?.map((friend) => (
                <li key={friend._id}>
                  <Link to={`/explore/${friend._id}`} className="friend-list-item">
                    <Avatar name={friend.name} seed={friend.username} size={36} />
                    <span>
                      <span className="friend-list-name">{friend.name}</span>
                      <span className="muted friend-list-username">@{friend.username}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {me.pendingCount > 0 && (
          <Link to="/friends" state={{ tab: 'requests' }} className="card card-pad requests-nudge">
            <UserPlus size={20} aria-hidden />
            <span>
              {me.pendingCount} friend {me.pendingCount === 1 ? 'request is' : 'requests are'} waiting
            </span>
            <ChevronRight size={18} aria-hidden />
          </Link>
        )}
      </aside>

      {editing && (
        <Modal title="Edit entry" onClose={() => setEditing(null)} wide>
          <PostComposer initial={editing} onSaved={replacePost} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this entry?"
          message="It will be removed from your journal and your friends' feeds. This cannot be undone."
          confirmLabel="Delete entry"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api.deletePost(deleting._id)
            posts.setData((list) => list?.filter((p) => p._id !== deleting._id))
          }}
        />
      )}
    </div>
  )
}
