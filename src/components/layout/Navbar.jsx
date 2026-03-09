import { useEffect, useState } from 'react'
import Logo from '../logo/Logo'
import './navbar.css'

const navItems = [
  { id: 'home', label: 'Home' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'profile', label: 'Profile' },
]

function Navbar({ activePage, onNavigate, isAuthenticated, onLogout }) {
  const [currentTime, setCurrentTime] = useState('')
  const [currentDate, setCurrentDate] = useState('')

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      )
      setCurrentDate(
        now.toLocaleDateString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
      )
    }

    updateDateTime()
    const timer = setInterval(updateDateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <header className="top-nav">
      <div className="top-nav-left">
        <button className="logo-action" type="button" onClick={() => onNavigate?.('home')}>
          <Logo size="sm" withTitle />
        </button>

        <nav className="top-nav-links" aria-label="Primary">
          {(isAuthenticated
            ? navItems
            : [
                { id: 'login', label: 'Login' },
                { id: 'register', label: 'Register' },
              ]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === activePage ? 'is-active' : ''}
              onClick={() => onNavigate?.(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="top-nav-right">
        <div className="date-time">
          <span>{currentTime}</span>
          <span>•</span>
          <span>{currentDate}</span>
        </div>
        {isAuthenticated && (
          <button className="icon-btn" type="button" aria-label="Logout" onClick={onLogout}>
            ⎋
          </button>
        )}
      </div>
    </header>
  )
}

export default Navbar