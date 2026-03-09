import { useState } from 'react'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import './profile-page.css'

function ProfilePage({ user, onSaveProfile, onNavigate, onLogout }) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
  })
  const [saved, setSaved] = useState(false)

  const handleSave = (event) => {
    event.preventDefault()
    onSaveProfile(formData)
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <div className="profile-page">
      <Navbar activePage="profile" onNavigate={onNavigate} isAuthenticated onLogout={onLogout} />

      <main className="profile-main">
        <section className="profile-head">
          <div className="avatar">{(formData.name || 'U').charAt(0).toUpperCase()}</div>
          <div>
            <h1>{formData.name || 'Your Profile'}</h1>
            <p>@{formData.username || 'rtmwave-user'}</p>
          </div>
        </section>

        <section className="profile-card">
          <h2>Account Details</h2>
          <form onSubmit={handleSave}>
            <label htmlFor="profile-name">Full Name</label>
            <input
              id="profile-name"
              value={formData.name}
              onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
            />

            <label htmlFor="profile-username">Username</label>
            <input
              id="profile-username"
              value={formData.username}
              onChange={(event) =>
                setFormData((current) => ({ ...current, username: event.target.value }))
              }
            />

            <label htmlFor="profile-email">Email</label>
            <input
              id="profile-email"
              type="email"
              value={formData.email}
              onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
            />

            <button type="submit">Save Changes</button>
            {saved && <p className="save-note">Profile updated</p>}
          </form>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default ProfilePage
