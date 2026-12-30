import { Compass, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { PostCard, PostList } from '../components/PostCard'
import { Alert, EmptyState, PageSpinner, Tabs } from '../components/ui'
import { useAsync } from '../lib/useAsync'

type Tab = 'friends' | 'discover'

export function FeedPage() {
  const [tab, setTab] = useState<Tab>('friends')
  const posts = useAsync(tab === 'friends' ? api.feed : api.explore, [tab])

  return (
    <div className="page-narrow">
      <header className="page-header">
        <div>
          <h1>Feed</h1>
          <p className="muted">
            {tab === 'friends' ? 'The latest entries from your friends.' : 'Public journals from people you may want to know.'}
          </p>
        </div>
        <Tabs
          label="Feed"
          value={tab}
          onChange={setTab}
          items={[
            { key: 'friends', label: 'Friends' },
            { key: 'discover', label: 'Discover' },
          ]}
        />
      </header>

      <div role="tabpanel" aria-label={tab === 'friends' ? 'Friends' : 'Discover'}>
        {posts.loading ? (
          <PageSpinner />
        ) : posts.error ? (
          <Alert tone="error">{posts.error}</Alert>
        ) : posts.data?.length === 0 ? (
          <div className="card">
            {tab === 'friends' ? (
              <EmptyState
                icon={<Users size={26} />}
                title="Nothing from your friends yet"
                action={
                  <Link to="/friends" state={{ tab: 'search' }} className="btn btn-primary">
                    Find friends
                  </Link>
                }
              >
                When your friends write entries, they will show up here.
              </EmptyState>
            ) : (
              <EmptyState icon={<Compass size={26} />} title="No public journals to discover">
                Check back later to find new people to follow.
              </EmptyState>
            )}
          </div>
        ) : (
          <PostList>
            {posts.data?.map((post) => <PostCard key={post._id} post={post} author={post.author} />)}
          </PostList>
        )}
      </div>
    </div>
  )
}
