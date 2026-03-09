import { useMemo, useState } from 'react'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import './meetings-page.css'

function MeetingsPage({ meetings, onRefresh, onNavigate, onJoinMeeting, isLoading, onLogout }) {
  const [search, setSearch] = useState('')

  const visibleMeetings = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) {
      return meetings
    }

    return meetings.filter((meeting) => {
      return (
        meeting.title?.toLowerCase().includes(query) ||
        meeting.meetingCode?.toLowerCase().includes(query) ||
        meeting.description?.toLowerCase().includes(query)
      )
    })
  }, [meetings, search])

  const stats = useMemo(() => {
    const totalMeetings = meetings.length
    const participants = meetings.reduce(
      (count, meeting) => count + (meeting.participants?.length || 0),
      0,
    )
    const avgParticipants = totalMeetings ? (participants / totalMeetings).toFixed(1) : '0.0'

    return {
      totalMeetings,
      participants,
      avgParticipants,
    }
  }, [meetings])

  return (
    <div className="meetings-page">
      <Navbar
        activePage="meetings"
        onNavigate={onNavigate}
        isAuthenticated
        onLogout={onLogout}
      />

      <main className="meetings-main">
        <div className="meetings-head">
          <div>
            <h1>Meeting Analytics</h1>
            <p>Performance overview and recent RTMWave sessions.</p>
          </div>

          <button type="button" onClick={onRefresh}>
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <section className="meetings-stats">
          <article>
            <p>Total Meetings</p>
            <h3>{stats.totalMeetings}</h3>
          </article>
          <article>
            <p>Total Participants</p>
            <h3>{stats.participants}</h3>
          </article>
          <article>
            <p>Avg Participants</p>
            <h3>{stats.avgParticipants}</h3>
          </article>
        </section>

        <section className="meetings-table-card">
          <div className="table-header">
            <h2>Recent Meetings</h2>
            <input
              type="text"
              placeholder="Search by title or code"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Code</th>
                  <th>Date</th>
                  <th>Participants</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleMeetings.map((meeting) => (
                  <tr key={meeting._id || meeting.meetingCode}>
                    <td>{meeting.title}</td>
                    <td>{meeting.meetingCode}</td>
                    <td>{new Date(meeting.createdAt || meeting.scheduledAt).toLocaleString()}</td>
                    <td>{meeting.participants?.length || 0}</td>
                    <td>
                      <button type="button" onClick={() => onJoinMeeting(meeting.meetingCode)}>
                        Join
                      </button>
                    </td>
                  </tr>
                ))}
                {!visibleMeetings.length && (
                  <tr>
                    <td colSpan={5} className="empty-cell">
                      No meetings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default MeetingsPage
