import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Post, PublicUser } from '../api'
import { formatDay } from '../lib/date'
import { Avatar } from './Avatar'
import { Menu } from './Menu'
import './PostCard.css'

const LONG_TEXT = 420

export function PostCard({
  post,
  author,
  onEdit,
  onDelete,
}: {
  post: Post
  /** Shown above the entry when it is someone else's. */
  author?: PublicUser
  onEdit?: () => void
  onDelete?: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const isLong = post.description.length > LONG_TEXT || post.description.split('\n').length > 8
  const day = formatDay(post.date)

  return (
    <article className="post-card card">
      <header className="post-card-header">
        {author ? (
          <Link to={`/explore/${author._id}`} className="post-card-author">
            <Avatar name={author.name} seed={author.username} size={38} />
            <span>
              <span className="post-card-name">{author.name}</span>
              <time className="post-card-date" dateTime={post.date}>
                {day}
              </time>
            </span>
          </Link>
        ) : (
          <time className="post-card-day" dateTime={post.date}>
            {day}
          </time>
        )}
        {(onEdit || onDelete) && (
          <Menu
            label="Entry options"
            trigger={<MoreHorizontal size={20} />}
            items={[
              ...(onEdit ? [{ label: 'Edit entry', icon: <Pencil size={16} />, onSelect: onEdit }] : []),
              ...(onDelete
                ? [{ label: 'Delete entry', icon: <Trash2 size={16} />, onSelect: onDelete, danger: true }]
                : []),
            ]}
          />
        )}
      </header>

      {post.image && (
        <div className="post-card-photo">
          <img src={post.image} alt={author ? `Photo shared by ${author.name}` : `Photo from ${day}`} loading="lazy" />
        </div>
      )}

      <div className={isLong && !expanded ? 'post-card-text post-card-text--clamped' : 'post-card-text'}>
        {post.description}
      </div>
      {isLong && (
        <button type="button" className="post-card-more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </article>
  )
}

export function PostList({ children }: { children: ReactNode }) {
  return <div className="post-list">{children}</div>
}
