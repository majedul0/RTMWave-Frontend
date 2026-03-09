import { useState } from 'react'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import { loginUser, registerUser } from '../services/api'
import './auth-page.css'

const defaultRegister = {
  name: '',
  username: '',
  email: '',
  password: '',
}

function AuthPage({ mode = 'login', onAuthenticated, onNavigate }) {
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [registerForm, setRegisterForm] = useState(defaultRegister)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleRegister = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    setMessage('')

    try {
      await registerUser(registerForm)
      setMessage('Registration successful. You can login now.')
      onNavigate('login')
      setLoginForm({ email: registerForm.email, password: '' })
      setRegisterForm(defaultRegister)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    setMessage('')

    try {
      const response = await loginUser(loginForm)
      onAuthenticated({
        token: response.token,
        email: loginForm.email,
        name: loginForm.email.split('@')[0],
        username: loginForm.email.split('@')[0],
      })
      onNavigate('home')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <Navbar activePage={mode} onNavigate={onNavigate} isAuthenticated={false} />

      <main className="auth-main">
        <section className="auth-card">
          <h1>Welcome to RTMWave</h1>
          <p>Cinematic collaboration starts here.</p>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => onNavigate('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => onNavigate('register')}
            >
              Register
            </button>
          </div>

          {mode === 'login' ? (
            <form className="auth-form" onSubmit={handleLogin}>
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                value={loginForm.email}
                onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                required
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((current) => ({ ...current, password: event.target.value }))
                }
                required
              />

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegister}>
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                value={registerForm.name}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, name: event.target.value }))
                }
                required
              />

              <label htmlFor="register-username">Username</label>
              <input
                id="register-username"
                type="text"
                value={registerForm.username}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, username: event.target.value }))
                }
                required
              />

              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                type="email"
                value={registerForm.email}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, email: event.target.value }))
                }
                required
              />

              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, password: event.target.value }))
                }
                required
              />

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {message && <p className="auth-message">{message}</p>}
          {error && <p className="auth-error">{error}</p>}
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default AuthPage
