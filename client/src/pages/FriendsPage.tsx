import { Inbox, Search, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, errorMessage, type PersonResult, type PublicUser, type Relation } from '../api'
import { useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { RelationActions } from '../components/RelationActions'
import { Alert, EmptyState, PageSpinner, Spinner, Tabs } from '../components/ui'
import { useAsync } from '../lib/useAsync'
import './FriendsPage.css'

type Tab = 'friends' | 'requests' | 'search'

export function FriendsPage() {
  const me = useMe()
  const location = useLocation()
  const initial = (location.state as { tab?: Tab } | null)?.tab ?? 'friends'
  const [tab, setTab] = useState<Tab>(initial)

  return (
    <div className="page-narrow">
      <header className="page-header">
        <div>
          <h1>Friends</h1>
          <p className="muted">Friends can read each other's journals, even private ones.</p>
        </div>
      </header>
      <Tabs
        label="Friends"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'friends', label: 'My friends' },
          { key: 'requests', label: 'Requests', count: me.pendingCount },
          { key: 'search', label: 'Find people' },
        ]}
      />
      <div className="friends-panel" role="tabpanel">
        {tab === 'friends' && <FriendsTab onFind={() => setTab('search')} />}
        {tab === 'requests' && <RequestsTab />}
        {tab === 'search' && <SearchTab />}
      </div>
    </div>
  )
}

function PersonRow({
  person,
  relation,
  onChange,
}: {
  person: PublicUser
  relation: Relation
  onChange: (relation: Relation) => void
}) {
  return (
    <li className="person-row">
      <Link to={`/explore/${person._id}`} className="person-link">
        <Avatar name={person.name} seed={person.username} size={44} />
        <span>
          <span className="person-name">{person.name}</span>
          <span className="muted person-username">@{person.username}</span>
        </span>
      </Link>
      <RelationActions userId={person._id} name={person.name} relation={relation} onChange={onChange} />
    </li>
  )
}

function FriendsTab({ onFind }: { onFind: () => void }) {
  const friends = useAsync(api.friends)
  if (friends.loading) return <PageSpinner />
  if (friends.error) return <Alert tone="error">{friends.error}</Alert>
  if (!friends.data?.length) {
    return (
      <div className="card">
        <EmptyState
          icon={<Users size={26} />}
          title="No friends yet"
          action={
            <button className="btn btn-primary" onClick={onFind}>
              Find people
            </button>
          }
        >
          Search for people you know and send them a friend request.
        </EmptyState>
      </div>
    )
  }
  return (
    <ul className="people card">
      {friends.data.map((friend) => (
        <PersonRow
          key={friend._id}
          person={friend}
          relation="friend"
          onChange={() => friends.setData((list) => list?.filter((f) => f._id !== friend._id))}
        />
      ))}
    </ul>
  )
}

function RequestsTab() {
  const requests = useAsync(api.requests)
  if (requests.loading) return <PageSpinner />
  if (requests.error) return <Alert tone="error">{requests.error}</Alert>
  const { received = [], sent = [] } = requests.data ?? {}

  const drop = (key: 'received' | 'sent', id: string) =>
    requests.setData((data) => data && { ...data, [key]: data[key].filter((p) => p._id !== id) })

  if (received.length === 0 && sent.length === 0) {
    return (
      <div className="card">
        <EmptyState icon={<Inbox size={26} />} title="No requests">
          Friend requests you send or receive will appear here.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="request-groups">
      {received.length > 0 && (
        <section>
          <h2 className="group-title">Waiting for you</h2>
          <ul className="people card">
            {received.map((person) => (
              <PersonRow key={person._id} person={person} relation="pending" onChange={() => drop('received', person._id)} />
            ))}
          </ul>
        </section>
      )}
      {sent.length > 0 && (
        <section>
          <h2 className="group-title">Sent by you</h2>
          <ul className="people card">
            {sent.map((person) => (
              <PersonRow key={person._id} person={person} relation="sent" onChange={() => drop('sent', person._id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function SearchTab() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PersonResult[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults(null)
      setLoading(false)
      return
    }
    let current = true
    setLoading(true)
    const timer = window.setTimeout(() => {
      api.searchPeople(q).then(
        (users) => {
          if (!current) return
          setResults(users)
          setError(null)
          setLoading(false)
        },
        (err: unknown) => {
          if (!current) return
          setError(errorMessage(err))
          setLoading(false)
        },
      )
    }, 300)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [query])

  return (
    <div className="search">
      <label className="search-box">
        <Search size={18} aria-hidden />
        <span className="visually-hidden">Search by name or username</span>
        <input
          className="input"
          type="search"
          placeholder="Search by name or username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {loading && <Spinner small label="Searching" />}
      </label>

      {error && <Alert tone="error">{error}</Alert>}
      {results && results.length === 0 && !loading && (
        <p className="muted search-none">Nobody matches “{query.trim()}”.</p>
      )}
      {results && results.length > 0 && (
        <ul className="people card">
          {results.map((person) => (
            <PersonRow
              key={person._id}
              person={person}
              relation={person.relation}
              onChange={(relation) =>
                setResults((list) => list?.map((p) => (p._id === person._id ? { ...p, relation } : p)) ?? null)
              }
            />
          ))}
        </ul>
      )}
    </div>
  )
}
