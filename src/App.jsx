import { useEffect, useState } from 'react'
import AuthPage from './page/AuthPage'
import HomePage from './page/HomePage'
import MeetingRoomPage from './page/MeetingRoomPage'
import MeetingsPage from './page/MeetingsPage'
import ProfilePage from './page/ProfilePage'
import { createMeeting, joinMeetingByCode, listMeetings } from './services/api'

const AUTH_STORAGE_KEY = 'rtmwave_auth'

const pathToPage = {
  '/': 'home',
  '/login': 'login',
  '/register': 'register',
  '/meeting': 'meeting-room',
  '/meetings': 'meetings',
  '/profile': 'profile',
}

const pageToPath = {
  home: '/',
  login: '/login',
  register: '/register',
  'meeting-room': '/meeting',
  meetings: '/meetings',
  profile: '/profile',
}

const resolvePageFromPath = () => pathToPage[window.location.pathname] || 'home'

function App() {
  const [activePage, setActivePage] = useState(resolvePageFromPath)
  const [auth, setAuth] = useState(() => {
    const cached = localStorage.getItem(AUTH_STORAGE_KEY)
    return cached ? JSON.parse(cached) : null
  })
  const [meetings, setMeetings] = useState([])
  const [activeMeeting, setActiveMeeting] = useState(null)
  const [isMeetingsLoading, setIsMeetingsLoading] = useState(false)
  const [isCreatingMeeting, setIsCreatingMeeting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (auth) {
      refreshMeetings()
    }
  }, [auth])

  useEffect(() => {
    const onPopState = () => {
      setActivePage(resolvePageFromPath())
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const handleNavigate = (nextPage) => {
    let targetPage = nextPage

    if (!auth && (nextPage === 'profile' || nextPage === 'meetings')) {
      setStatusMessage('Please login to access this page.')
      targetPage = 'login'
    }

    if (nextPage === 'auth') {
      targetPage = 'login'
    }

    const targetPath = pageToPath[targetPage] || '/'
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
    }

    setActivePage(targetPage)
  }

  const navigateToPage = (nextPage) => {
    if (!auth && (nextPage === 'profile' || nextPage === 'meetings')) {
      setStatusMessage('Please login to access this page.')
      handleNavigate('login')
      return
    }

    handleNavigate(nextPage)
  }

  const refreshMeetings = async () => {
    setIsMeetingsLoading(true)
    try {
      const response = await listMeetings()
      setMeetings(response.meetings || [])
    } catch {
      setStatusMessage('Unable to fetch meetings right now.')
    } finally {
      setIsMeetingsLoading(false)
    }
  }

  const handleCreateMeeting = async ({ title }) => {
    setIsCreatingMeeting(true)
    setStatusMessage('Creating meeting on server...')

    try {
      const response = await createMeeting({
        title,
        description: 'Created from RTMWave frontend',
      })

      const meetingCode = response?.meeting?.meetingCode
      if (meetingCode) {
        setStatusMessage(`Meeting ${meetingCode} created. Joining via server...`)
        const joinResponse = await joinMeetingByCode(meetingCode)
        setActiveMeeting(joinResponse?.meeting || response?.meeting)
      }

      await refreshMeetings()
      setStatusMessage(`Meeting ready: ${meetingCode}`)
      handleNavigate('meeting-room')
    } catch (error) {
      setStatusMessage(error.message || 'Failed to create meeting on server.')
    } finally {
      setIsCreatingMeeting(false)
    }
  }

  const handleJoinMeeting = async (meetingCode) => {
    if (!meetingCode?.trim()) {
      setStatusMessage('Please enter a valid meeting code.')
      return
    }

    try {
      const response = await joinMeetingByCode(meetingCode.trim().toUpperCase())
      setActiveMeeting(response?.meeting || null)
      setStatusMessage(`Joined meeting: ${response.meeting.meetingCode}`)
      await refreshMeetings()
      handleNavigate('meeting-room')
    } catch (error) {
      setStatusMessage(error.message)
    }
  }

  const handleAuthenticated = (userAuth) => {
    setAuth(userAuth)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userAuth))
    setStatusMessage('Welcome to RTMWave.')
  }

  const handleRegisterFromHome = async (formData) => {
    setIsAuthLoading(true)
    try {
      await registerUser(formData)
      setStatusMessage('Signup complete. You can now log in from Home.')
      return true
    } catch (error) {
      setStatusMessage(error.message)
      return false
    } finally {
      setIsAuthLoading(false)
    }
  }

  const handleLoginFromHome = async (credentials) => {
    setIsAuthLoading(true)
    try {
      const response = await loginUser(credentials)
      handleAuthenticated({
        token: response.token,
        email: credentials.email,
        name: credentials.email.split('@')[0],
        username: credentials.email.split('@')[0],
      })
      return true
    } catch (error) {
      setStatusMessage(error.message)
      return false
    } finally {
      setIsAuthLoading(false)
    }
  }

  const handleSaveProfile = (profileData) => {
    const next = { ...auth, ...profileData }
    setAuth(next)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
  }

  const handleLogout = () => {
    setAuth(null)
    setActiveMeeting(null)
    localStorage.removeItem(AUTH_STORAGE_KEY)
    setStatusMessage('You have signed out.')
    handleNavigate('home')
  }

  const handleAuthSuccess = (userAuth) => {
    setAuth(userAuth)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userAuth))
    setStatusMessage('Welcome to RTMWave.')
    handleNavigate('home')
  }

  if (activePage === 'login' || activePage === 'register') {
    return (
      <AuthPage
        mode={activePage === 'register' ? 'register' : 'login'}
        onAuthenticated={handleAuthSuccess}
        onNavigate={navigateToPage}
      />
    )
  }

  if (activePage === 'meeting-room' && activeMeeting?.meetingCode) {
    return (
      <MeetingRoomPage
        meetingCode={activeMeeting.meetingCode}
        meetingTitle={activeMeeting.title}
        user={auth}
        onLeave={() => {
          setStatusMessage('You left the meeting.')
          handleNavigate(auth ? 'meetings' : 'home')
        }}
      />
    )
  }

  if (auth && activePage === 'meetings') {
    return (
      <MeetingsPage
        meetings={meetings}
        onRefresh={refreshMeetings}
        onJoinMeeting={handleJoinMeeting}
        onNavigate={navigateToPage}
        isLoading={isMeetingsLoading}
        onLogout={handleLogout}
      />
    )
  }

  if (auth && activePage === 'profile') {
    return (
      <ProfilePage
        user={auth}
        onSaveProfile={handleSaveProfile}
        onNavigate={navigateToPage}
        onLogout={handleLogout}
      />
    )
  }

  return (
    <HomePage
      onNavigate={navigateToPage}
      onCreateMeeting={handleCreateMeeting}
      onJoinMeeting={handleJoinMeeting}
      statusMessage={statusMessage}
      isAuthenticated={Boolean(auth)}
      isCreatingMeeting={isCreatingMeeting}
      onLogout={handleLogout}
    />
  )
}

export default App
