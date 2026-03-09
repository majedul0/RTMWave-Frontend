export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

async function apiRequest(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    })
  } catch {
    throw new Error(`Cannot connect to backend at ${API_BASE_URL}. Please start the server.`)
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : { message: await response.text() }

  if (!response.ok) {
    const error = new Error(payload?.message || 'Request failed')
    error.status = response.status
    throw error
  }

  return payload
}

async function authRequest(paths, body) {
  let lastError = null

  for (const path of paths) {
    try {
      return await apiRequest(path, {
        method: 'POST',
        body: JSON.stringify(body),
      })
    } catch (error) {
      lastError = error
      if (error.status !== 404) {
        break
      }
    }
  }

  throw lastError || new Error('Authentication request failed')
}

export function registerUser(userData) {
  return authRequest(['/register', '/api/users/register'], userData)
}

export function loginUser(credentials) {
  return authRequest(['/login', '/api/users/login'], credentials)
}

export function listMeetings() {
  return apiRequest('/api/meetings')
}

export function createMeeting(meetingData) {
  return apiRequest('/api/meetings', {
    method: 'POST',
    body: JSON.stringify(meetingData),
  })
}

export function joinMeetingByCode(meetingCode, userId) {
  return apiRequest(`/api/meetings/${meetingCode}/join`, {
    method: 'POST',
    body: JSON.stringify(userId ? { userId } : {}),
  })
}

export function getMeetingByCode(meetingCode) {
  return apiRequest(`/api/meetings/${meetingCode}`)
}
