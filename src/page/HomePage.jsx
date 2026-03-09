import { useState } from 'react'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import './home-page.css'

function HomePage({
  onNavigate,
  onCreateMeeting,
  onJoinMeeting,
  statusMessage,
  isAuthenticated,
  isCreatingMeeting,
  onLogout,
}) {
  const [meetingCode, setMeetingCode] = useState('RTM-2026-START')

  const randomCode = () => {
    const partA = Math.random().toString(36).slice(2, 6).toUpperCase()
    const partB = Math.random().toString(36).slice(2, 6).toUpperCase()
    setMeetingCode(`RTM-${partA}-${partB}`)
  }

  return (
    <div className="home-page">
      <Navbar
        activePage="home"
        onNavigate={onNavigate}
        isAuthenticated={isAuthenticated}
        onLogout={onLogout}
      />

      <main className="hero-section">
        <section className="hero-content">
          <h1>
            Premium video meetings.
            <br />
            <span>Now free for everyone.</span>
          </h1>

          <p>
            Experience high-energy, cinematic collaboration with RTMWave&apos;s professional-grade
            video conferencing, built for modern teams.
          </p>

          <div className="hero-actions">
            <button
              className="primary-btn"
              type="button"
              onClick={() => onCreateMeeting({ title: 'Instant RTMWave Meeting' })}
              disabled={isCreatingMeeting}
            >
              {isCreatingMeeting ? 'Creating...' : 'New Meeting'}
            </button>

            <input
              type="text"
              value={meetingCode}
              onChange={(event) => setMeetingCode(event.target.value)}
              placeholder="Enter a code or link"
            />
          </div>

          <div className="quick-tools">
            <button type="button" onClick={randomCode}>
              Generate Meeting Code
            </button>
            <button type="button" onClick={() => onJoinMeeting(meetingCode)}>
              Join with Code
            </button>
            <button type="button" onClick={() => onNavigate('meetings')} disabled={!isAuthenticated}>
              Open Analytics
            </button>
            <button type="button" onClick={() => onNavigate('profile')} disabled={!isAuthenticated}>
              Open Profile
            </button>
            <span>End-to-end encryption enabled</span>
          </div>

          {!isAuthenticated && (
            <section className="home-auth-box">
              <h3>Login or Signup</h3>
              <p>Continue as guest with a meeting code, or create an account for full features.</p>

              <div className="home-auth-links">
                <button type="button" onClick={() => onNavigate('login')}>
                  Go to Login
                </button>
                <button type="button" onClick={() => onNavigate('register')}>
                  Go to Register
                </button>
              </div>
            </section>
          )}

          {isAuthenticated && <p className="home-signed-in">You are signed in.</p>}

          {statusMessage && <p className="home-status">{statusMessage}</p>}
        </section>

        <section className="hero-media" aria-label="Meeting preview panel">
          <img
            src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80"
            alt="Team collaborating in a video meeting"
          />

          <div className="live-pill">
            <strong>Live Session</strong>
            <span>+12 participants</span>
          </div>
        </section>
      </main>

      <section className="feature-strip">
        <article>
          <h3>Secure by Design</h3>
          <p>Enterprise-grade encryption and privacy controls out of the box.</p>
        </article>
        <article>
          <h3>Seamless Collaboration</h3>
          <p>Connect your team workflows across chat, docs, and design tools.</p>
        </article>
        <article>
          <h3>Multi-Device Sync</h3>
          <p>Join instantly from desktop, tablet, or phone with optimized quality.</p>
        </article>
      </section>

      <Footer />
    </div>
  )
}

export default HomePage