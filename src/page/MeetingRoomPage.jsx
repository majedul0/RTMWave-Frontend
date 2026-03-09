import { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { API_BASE_URL } from '../services/api'
import './meeting-room-page.css'

const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

function RemoteVideoTile({ participant, stream, isPinned, isActiveSpeaker, onTogglePin }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null
    }
  }, [stream])

  return (
    <article
      className={`participant-card ${isPinned ? 'pinned' : ''} ${isActiveSpeaker ? 'active-speaker' : ''}`}
      role="button"
      tabIndex={0}
      onDoubleClick={onTogglePin}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onTogglePin()
        }
      }}
    >
      <div className="participant-video-shell">
        {stream ? (
          <video ref={videoRef} autoPlay playsInline className="participant-video" />
        ) : (
          <div className="participant-video-placeholder">No Video</div>
        )}
      </div>
      <button type="button" className="pin-btn" onClick={(event) => {
        event.stopPropagation()
        onTogglePin()
      }}>
        {isPinned ? 'Unpin' : 'Pin'}
      </button>
      <h4>{participant?.user?.name || 'Participant'}</h4>
      <p>{participant?.user?.email || participant?.socketId || ''}</p>
    </article>
  )
}

function MeetingRoomPage({ meetingCode, meetingTitle, user, onLeave }) {
  const localVideoRef = useRef(null)
  const stageVideoRef = useRef(null)
  const screenVideoRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const socketRef = useRef(null)
  const peersRef = useRef(new Map())
  const audioAnalyzersRef = useRef(new Map())
  const outgoingVideoTrackRef = useRef(null)

  const [participants, setParticipants] = useState([])
  const [remoteStreams, setRemoteStreams] = useState({})
  const [messages, setMessages] = useState([])
  const [draftMessage, setDraftMessage] = useState('')
  const [isMicOn, setIsMicOn] = useState(true)
  const [isCamOn, setIsCamOn] = useState(true)
  const [isSharingScreen, setIsSharingScreen] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isCodeCopied, setIsCodeCopied] = useState(false)
  const [pinnedSocketId, setPinnedSocketId] = useState(null)
  const [manualPinnedSocketId, setManualPinnedSocketId] = useState(null)
  const [activeSpeakerSocketId, setActiveSpeakerSocketId] = useState(null)
  const [isAutoPinEnabled, setIsAutoPinEnabled] = useState(true)

  const pinnedParticipant = useMemo(() => {
    if (!pinnedSocketId) {
      return null
    }
    return participants.find((participant) => participant.socketId === pinnedSocketId) || null
  }, [participants, pinnedSocketId])

  const pinnedStream = pinnedParticipant ? remoteStreams[pinnedParticipant.socketId] : null
  const pinSourceLabel = useMemo(() => {
    if (!pinnedParticipant) {
      return ''
    }

    if (manualPinnedSocketId && manualPinnedSocketId === pinnedParticipant.socketId) {
      return '👤 Pinned by: Manual'
    }

    return '🎤 Pinned by: Auto'
  }, [manualPinnedSocketId, pinnedParticipant])

  const pinSourceClass = useMemo(() => {
    if (!pinnedParticipant) {
      return ''
    }

    if (manualPinnedSocketId && manualPinnedSocketId === pinnedParticipant.socketId) {
      return 'pin-source-manual'
    }

    return 'pin-source-auto'
  }, [manualPinnedSocketId, pinnedParticipant])
  const remoteParticipants = useMemo(
    () => participants.filter((participant) => participant.socketId !== socketRef.current?.id),
    [participants],
  )

  const visibleParticipants = useMemo(() => {
    if (!pinnedParticipant) {
      return remoteParticipants
    }

    return remoteParticipants.filter(
      (participant) => participant.socketId !== pinnedParticipant.socketId,
    )
  }, [remoteParticipants, pinnedParticipant])

  useEffect(() => {
    if (!stageVideoRef.current) {
      return
    }

    if (pinnedStream) {
      stageVideoRef.current.srcObject = pinnedStream
      return
    }

    stageVideoRef.current.srcObject = mediaStreamRef.current || null
  }, [pinnedStream])

  useEffect(() => {
    if (!isSharingScreen || !screenVideoRef.current || !screenStreamRef.current) {
      return
    }

    screenVideoRef.current.srcObject = screenStreamRef.current
    screenVideoRef.current.play().catch(() => {})
  }, [isSharingScreen])

  const displayName = useMemo(() => {
    return user?.name || user?.username || user?.email || 'Guest User'
  }, [user])

  const cleanupAudioAnalyzer = (socketId) => {
    const analyzerEntry = audioAnalyzersRef.current.get(socketId)
    if (!analyzerEntry) {
      return
    }

    try {
      analyzerEntry.source.disconnect()
      analyzerEntry.analyzer.disconnect()
      analyzerEntry.audioContext.close()
    } catch {
      // no-op
    }

    audioAnalyzersRef.current.delete(socketId)
  }

  const setupAudioAnalyzer = (socketId, stream) => {
    if (!stream || audioAnalyzersRef.current.has(socketId)) {
      return
    }

    const hasAudio = stream.getAudioTracks().length > 0
    if (!hasAudio) {
      return
    }

    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext
      if (!AudioContextCtor) {
        return
      }

      const audioContext = new AudioContextCtor()
      const source = audioContext.createMediaStreamSource(stream)
      const analyzer = audioContext.createAnalyser()
      analyzer.fftSize = 256
      source.connect(analyzer)
      const dataArray = new Uint8Array(analyzer.frequencyBinCount)
      audioAnalyzersRef.current.set(socketId, { audioContext, source, analyzer, dataArray })
    } catch {
      // no-op
    }
  }

  const getAudioLevel = (analyzerEntry) => {
    if (!analyzerEntry) {
      return 0
    }

    analyzerEntry.analyzer.getByteFrequencyData(analyzerEntry.dataArray)
    let total = 0
    for (let index = 0; index < analyzerEntry.dataArray.length; index += 1) {
      total += analyzerEntry.dataArray[index]
    }

    return total / analyzerEntry.dataArray.length
  }

  const replaceOutgoingVideoTrack = (track) => {
    peersRef.current.forEach((peerConnection) => {
      const videoSender = peerConnection
        .getSenders()
        .find((sender) => sender.track && sender.track.kind === 'video')
      if (videoSender) {
        videoSender.replaceTrack(track)
      }
    })
  }

  const attachLocalStream = () => {
    if (localVideoRef.current && mediaStreamRef.current) {
      localVideoRef.current.srcObject = mediaStreamRef.current
    }
  }

  const createPeerConnection = (remoteSocketId) => {
    if (peersRef.current.has(remoteSocketId)) {
      return peersRef.current.get(remoteSocketId)
    }

    const peerConnection = new RTCPeerConnection(rtcConfig)

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((track) => {
        peerConnection.addTrack(track, mediaStreamRef.current)
      })
    }

    if (outgoingVideoTrackRef.current) {
      const sourceStream = screenStreamRef.current || mediaStreamRef.current
      peerConnection.addTrack(outgoingVideoTrackRef.current, sourceStream || mediaStreamRef.current)
    }

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('webrtc-ice-candidate', {
          to: remoteSocketId,
          from: socketRef.current?.id,
          meetingCode,
          candidate: event.candidate,
        })
      }
    }

    peerConnection.ontrack = (event) => {
      const [stream] = event.streams
      if (!stream) {
        return
      }

      setRemoteStreams((current) => ({
        ...current,
        [remoteSocketId]: stream,
      }))
    }

    peerConnection.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(peerConnection.connectionState)) {
        peerConnection.close()
        peersRef.current.delete(remoteSocketId)
        setRemoteStreams((current) => {
          const next = { ...current }
          delete next[remoteSocketId]
          return next
        })
      }
    }

    peersRef.current.set(remoteSocketId, peerConnection)
    return peerConnection
  }

  const callExistingParticipants = async (roomUsers = []) => {
    for (const participant of roomUsers) {
      const remoteSocketId = participant?.socketId
      if (!remoteSocketId || remoteSocketId === socketRef.current?.id) {
        continue
      }

      const peerConnection = createPeerConnection(remoteSocketId)
      const offer = await peerConnection.createOffer()
      await peerConnection.setLocalDescription(offer)

      socketRef.current?.emit('webrtc-offer', {
        to: remoteSocketId,
        from: socketRef.current?.id,
        meetingCode,
        offer,
      })
    }
  }

  const cleanupConnections = () => {
    peersRef.current.forEach((peerConnection) => {
      peerConnection.close()
    })
    peersRef.current.clear()
    audioAnalyzersRef.current.forEach((_value, socketId) => {
      cleanupAudioAnalyzer(socketId)
    })
    setRemoteStreams({})
  }

  useEffect(() => {
    Object.entries(remoteStreams).forEach(([socketId, stream]) => {
      setupAudioAnalyzer(socketId, stream)
    })

    Array.from(audioAnalyzersRef.current.keys()).forEach((socketId) => {
      if (!remoteStreams[socketId]) {
        cleanupAudioAnalyzer(socketId)
      }
    })
  }, [remoteStreams])

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!isAutoPinEnabled || manualPinnedSocketId) {
        return
      }

      let loudestSocketId = null
      let loudestLevel = 0

      audioAnalyzersRef.current.forEach((entry, socketId) => {
        const level = getAudioLevel(entry)
        if (level > loudestLevel) {
          loudestLevel = level
          loudestSocketId = socketId
        }
      })

      if (!loudestSocketId || loudestLevel < 20) {
        setActiveSpeakerSocketId(null)
        return
      }

      setActiveSpeakerSocketId(loudestSocketId)
      setPinnedSocketId((current) => (current === loudestSocketId ? current : loudestSocketId))
    }, 900)

    return () => clearInterval(intervalId)
  }, [isAutoPinEnabled, manualPinnedSocketId])

  useEffect(() => {
    let timer
    let isMounted = true

    const setupMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        mediaStreamRef.current = stream
        outgoingVideoTrackRef.current = stream.getVideoTracks()[0] || null
        attachLocalStream()
      } catch {
        setMessages((current) => [
          ...current,
          {
            id: Date.now(),
            type: 'system',
            text: 'Camera/microphone access not available.',
          },
        ])
      }
    }

    setupMedia()

    const socket = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
    })

    socketRef.current = socket

    socket.on('connect', () => {
      socket.emit('join-room', {
        meetingCode,
        user: {
          name: displayName,
          email: user?.email || null,
        },
      })
    })

    socket.on('room-users', (roomUsers) => {
      setParticipants(roomUsers || [])
      callExistingParticipants(roomUsers || [])
    })

    socket.on('user-joined', ({ socketId, user: joinedUser }) => {
      setParticipants((current) => {
        const exists = current.some((participant) => participant.socketId === socketId)
        if (exists) {
          return current
        }
        return [...current, { socketId, user: joinedUser }]
      })
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'system',
          text: `${joinedUser?.name || 'A user'} joined the meeting.`,
        },
      ])
    })

    socket.on('user-left', ({ socketId }) => {
      setParticipants((current) => current.filter((participant) => participant.socketId !== socketId))
      setPinnedSocketId((current) => (current === socketId ? null : current))
      setManualPinnedSocketId((current) => (current === socketId ? null : current))
      setActiveSpeakerSocketId((current) => (current === socketId ? null : current))
      const peerConnection = peersRef.current.get(socketId)
      if (peerConnection) {
        peerConnection.close()
        peersRef.current.delete(socketId)
      }
      cleanupAudioAnalyzer(socketId)
      setRemoteStreams((current) => {
        const next = { ...current }
        delete next[socketId]
        return next
      })
    })

    socket.on('webrtc-offer', async ({ from, offer }) => {
      if (!from || !offer) {
        return
      }

      const peerConnection = createPeerConnection(from)
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await peerConnection.createAnswer()
      await peerConnection.setLocalDescription(answer)

      socket.emit('webrtc-answer', {
        to: from,
        from: socket.id,
        meetingCode,
        answer,
      })
    })

    socket.on('webrtc-answer', async ({ from, answer }) => {
      if (!from || !answer) {
        return
      }

      const peerConnection = peersRef.current.get(from)
      if (!peerConnection) {
        return
      }

      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer))
    })

    socket.on('webrtc-ice-candidate', async ({ from, candidate }) => {
      if (!from || !candidate) {
        return
      }

      const peerConnection = peersRef.current.get(from) || createPeerConnection(from)

      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
      } catch {
        setMessages((current) => [
          ...current,
          {
            id: Date.now() + Math.random(),
            type: 'system',
            text: 'Network candidate exchange delayed.',
          },
        ])
      }
    })

    socket.on('chat-message', ({ message, sender, sentAt }) => {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'chat',
          sender: sender?.name || sender?.email || 'Participant',
          text: message,
          sentAt,
        },
      ])
    })

    socket.on('screen-share-started', ({ by }) => {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'system',
          text: `${by || 'A participant'} started screen sharing.`,
        },
      ])
    })

    socket.on('screen-share-stopped', ({ by }) => {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'system',
          text: `${by || 'A participant'} stopped screen sharing.`,
        },
      ])
    })

    timer = setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1)
    }, 1000)

    return () => {
      isMounted = false
      if (timer) {
        clearInterval(timer)
      }
      if (socketRef.current) {
        socketRef.current.emit('leave-room', { meetingCode })
        socketRef.current.disconnect()
      }
      cleanupConnections()
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop())
      }
      outgoingVideoTrackRef.current = null
    }
  }, [meetingCode, displayName, user])

  const updateTrackState = (kind, enabled) => {
    if (!mediaStreamRef.current) {
      return
    }

    mediaStreamRef.current.getTracks().forEach((track) => {
      if (track.kind === kind) {
        track.enabled = enabled
      }
    })
  }

  const toggleMic = () => {
    setIsMicOn((current) => {
      const next = !current
      updateTrackState('audio', next)
      return next
    })
  }

  const toggleCam = () => {
    setIsCamOn((current) => {
      const next = !current
      updateTrackState('video', next)
      return next
    })
  }

  const stopScreenShare = ({ emitEvent = true } = {}) => {
    const currentScreenStream = screenStreamRef.current

    if (currentScreenStream) {
      currentScreenStream.getVideoTracks().forEach((track) => {
        track.onended = null
      })
      currentScreenStream.getTracks().forEach((track) => track.stop())
    }

    screenStreamRef.current = null

    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null
    }

    const localVideoTrack = mediaStreamRef.current
      ?.getVideoTracks()
      ?.find((track) => track.readyState === 'live')

    outgoingVideoTrackRef.current = localVideoTrack || null
    replaceOutgoingVideoTrack(localVideoTrack || null)

    if (emitEvent) {
      socketRef.current?.emit('screen-share-stopped', { meetingCode, by: displayName })
    }

    setIsSharingScreen(false)
  }

  const toggleScreenShare = async () => {
    if (isSharingScreen) {
      stopScreenShare({ emitEvent: true })
      return
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      screenStreamRef.current = stream
      const sharedVideoTrack = stream.getVideoTracks()[0]
      if (sharedVideoTrack) {
        outgoingVideoTrackRef.current = sharedVideoTrack
        replaceOutgoingVideoTrack(sharedVideoTrack)
        sharedVideoTrack.onended = () => {
          stopScreenShare({ emitEvent: true })
        }
      }
      socketRef.current?.emit('screen-share-started', { meetingCode, by: displayName })
      setIsSharingScreen(true)
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'system',
          text: 'Screen sharing was cancelled or blocked.',
        },
      ])
    }
  }

  const sendMessage = (event) => {
    event.preventDefault()
    const trimmed = draftMessage.trim()
    if (!trimmed) {
      return
    }

    socketRef.current?.emit('chat-message', {
      meetingCode,
      message: trimmed,
      sender: {
        name: displayName,
        email: user?.email || null,
      },
    })

    setDraftMessage('')
  }

  const copyMeetingCode = async () => {
    try {
      await navigator.clipboard.writeText(meetingCode)
      setIsCodeCopied(true)
      setTimeout(() => setIsCodeCopied(false), 1400)
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + Math.random(),
          type: 'system',
          text: 'Unable to copy meeting code on this browser.',
        },
      ])
    }
  }

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`
    }

    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleManualPinToggle = (socketId) => {
    setManualPinnedSocketId((currentManualPinned) => {
      if (currentManualPinned === socketId) {
        setPinnedSocketId((currentPinned) => (currentPinned === socketId ? null : currentPinned))
        return null
      }

      setPinnedSocketId(socketId)
      return socketId
    })
  }

  return (
    <div className="meeting-room-page">
      <header className="meeting-topbar">
        <div className="meeting-topbar-left">
          <button type="button" className="back-btn" onClick={onLeave}>
            ← Back
          </button>

          <div>
            <h1>{meetingTitle || 'RTMWave Meeting'}</h1>
            <p>Code: {meetingCode}</p>
          </div>
        </div>

        <div className="meeting-topbar-right">
          <span className="topbar-chip">{participants.length + 1} participants</span>
          <span className="topbar-chip">{formatDuration(elapsedSeconds)}</span>
          <button
            type="button"
            className={`auto-pin-btn ${isAutoPinEnabled ? 'enabled' : ''}`}
            onClick={() => {
              setIsAutoPinEnabled((current) => !current)
              setManualPinnedSocketId(null)
            }}
          >
            Auto Pin {isAutoPinEnabled ? 'On' : 'Off'}
          </button>
          <button type="button" className="copy-btn" onClick={copyMeetingCode}>
            {isCodeCopied ? 'Copied' : 'Copy Code'}
          </button>
        </div>
      </header>

      <main className="meeting-layout">
        <section className="meeting-stage">
          <div className="video-card">
            <video ref={pinnedParticipant && pinnedStream ? stageVideoRef : localVideoRef} autoPlay playsInline muted={!pinnedParticipant} />
            <div className="video-meta">
              <span className="stage-user-meta">
                <span>
                  {pinnedParticipant
                    ? `${pinnedParticipant.user?.name || 'Pinned participant'} (Pinned${
                        pinnedParticipant.socketId === activeSpeakerSocketId ? ', Active Speaker' : ''
                      })`
                    : `${displayName} (You)`}
                </span>
                {pinnedParticipant && (
                  <span className={`pin-source-badge ${pinSourceClass}`}>{pinSourceLabel}</span>
                )}
              </span>
              <span>
                {pinnedParticipant
                  ? 'Remote stream'
                  : `${isMicOn ? 'Mic On' : 'Mic Off'} · ${isCamOn ? 'Cam On' : 'Cam Off'}`}
              </span>
            </div>
          </div>

          <div className="participants-grid">
            {pinnedParticipant && (
              <article className="participant-card self-tile" key="self-tile">
                <div className="participant-video-shell">
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(node) => {
                      if (node && mediaStreamRef.current) {
                        node.srcObject = mediaStreamRef.current
                      }
                    }}
                    className="participant-video"
                  />
                </div>
                <h4>{displayName} (You)</h4>
                <p>{isMicOn ? 'Mic On' : 'Mic Off'} · {isCamOn ? 'Cam On' : 'Cam Off'}</p>
              </article>
            )}
            {visibleParticipants.map((participant) => (
                <RemoteVideoTile
                  key={participant.socketId}
                  participant={participant}
                  stream={remoteStreams[participant.socketId]}
                  isPinned={pinnedSocketId === participant.socketId}
                  isActiveSpeaker={activeSpeakerSocketId === participant.socketId}
                  onTogglePin={() => handleManualPinToggle(participant.socketId)}
                />
              ))}
            {visibleParticipants.length === 0 && (
              <article className="participant-card empty">
                <h4>No participants yet</h4>
                <p>Share the meeting code to invite others.</p>
              </article>
            )}
          </div>

          {isSharingScreen && (
            <div className="screen-preview">
              <h3>Your Screen Share Preview</h3>
              <video ref={screenVideoRef} autoPlay muted playsInline />
            </div>
          )}

          <div className="meeting-controls">
            <button type="button" className={!isMicOn ? 'control-muted' : ''} onClick={toggleMic}>
              {isMicOn ? 'Mute' : 'Unmute'}
            </button>
            <button type="button" className={!isCamOn ? 'control-muted' : ''} onClick={toggleCam}>
              {isCamOn ? 'Stop Cam' : 'Start Cam'}
            </button>
            <button
              type="button"
              className={isSharingScreen ? 'control-active' : ''}
              onClick={toggleScreenShare}
            >
              {isSharingScreen ? 'Stop Share' : 'Share Screen'}
            </button>
            <button type="button" className="leave-btn" onClick={onLeave}>
              Leave Meeting
            </button>
          </div>
        </section>

        <aside className="meeting-chat">
          <h3>In-Meeting Chat</h3>
          <div className="chat-list">
            {messages.map((item) => (
              <article key={item.id} className={item.type === 'system' ? 'chat-system' : 'chat-item'}>
                {item.type === 'chat' ? (
                  <>
                    <h4>{item.sender}</h4>
                    <p>{item.text}</p>
                  </>
                ) : (
                  <p>{item.text}</p>
                )}
              </article>
            ))}
          </div>

          <form className="chat-input" onSubmit={sendMessage}>
            <input
              type="text"
              placeholder="Send a message"
              value={draftMessage}
              onChange={(event) => setDraftMessage(event.target.value)}
            />
            <button type="submit">Send</button>
          </form>
        </aside>
      </main>
    </div>
  )
}

export default MeetingRoomPage
