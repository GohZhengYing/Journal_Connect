import { BookOpen, LogOut, Newspaper, Settings, Users } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { Menu } from './Menu'
import { PageSpinner } from './ui'
import './AppLayout.css'

/** Sends signed-out visitors to the login page, remembering where they were going. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <PageSpinner />
  if (status === 'signedOut') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <AppLayout />
}

const links = [
  { to: '/home', label: 'My journal', icon: BookOpen },
  { to: '/explore', label: 'Feed', icon: Newspaper, end: true },
  { to: '/friends', label: 'Friends', icon: Users },
]

function AppLayout() {
  const { user, isDemo, signOut } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/home" className="topbar-logo" aria-label="Journal Connect home">
            <Logo size={34} compact />
          </Link>

          <nav className="nav" aria-label="Main">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="nav-link">
                <Icon size={20} aria-hidden />
                <span>{label}</span>
                {to === '/friends' && user.pendingCount > 0 && (
                  <span className="badge nav-badge" aria-label={`${user.pendingCount} friend requests`}>
                    {user.pendingCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <Menu
            label="Account menu"
            triggerClassName="account-trigger"
            trigger={<Avatar name={user.name} seed={user.username} size={36} />}
            header={
              <>
                <div className="account-name">{user.name}</div>
                <div className="muted account-username">@{user.username}</div>
              </>
            }
            items={[
              { label: 'Settings', icon: <Settings size={16} />, onSelect: () => navigate('/settings') },
              {
                label: 'Log out',
                icon: <LogOut size={16} />,
                onSelect: () => {
                  signOut()
                  navigate('/login')
                },
              },
            ]}
          />
        </div>
      </header>

      {isDemo && (
        <div className="demo-banner" role="status">
          You're exploring the demo account. Everything is read-only —{' '}
          <Link
            to="/login"
            onClick={() => signOut()}
            state={{ signup: true }}
          >
            create your own journal
          </Link>{' '}
          to post and add friends.
        </div>
      )}

      <main className="page">
        <Outlet />
      </main>
    </div>
  )
}
