import { useRef, useState, useCallback, useEffect } from 'react'
import Peer from 'peerjs'

const PEER_PREFIX = 'quickdraw-'

export function useMultiplayer() {
  const peerRef = useRef(null)
  const connsRef = useRef([]) // array of { conn, playerIndex }
  const hostConnRef = useRef(null) // guest's connection to host
  const [connectedCount, setConnectedCount] = useState(0)
  const [error, setError] = useState(null)
  const handlersRef = useRef({})
  const roleRef = useRef('host') // 'host' | 'guest'
  const myIndexRef = useRef(0)

  const cleanup = useCallback(() => {
    connsRef.current.forEach(c => c.conn?.close())
    hostConnRef.current?.close()
    peerRef.current?.destroy()
    connsRef.current = []
    hostConnRef.current = null
    peerRef.current = null
    setConnectedCount(0)
    setError(null)
  }, [])

  useEffect(() => () => cleanup(), [cleanup])

  const onMessage = useCallback((type, handler) => {
    handlersRef.current[type] = handler
  }, [])

  const dispatch = (msg, senderIndex) => {
    const handler = handlersRef.current[msg.type]
    if (handler) handler(msg, senderIndex)
  }

  // Send to all connected peers (host broadcasts, guest sends to host)
  const send = useCallback((msg) => {
    if (roleRef.current === 'host') {
      connsRef.current.forEach(c => { if (c.conn?.open) c.conn.send(msg) })
    } else if (hostConnRef.current?.open) {
      hostConnRef.current.send(msg)
    }
  }, [])

  // Host: send to a specific player index
  const sendTo = useCallback((playerIndex, msg) => {
    const entry = connsRef.current.find(c => c.playerIndex === playerIndex)
    if (entry?.conn?.open) entry.conn.send(msg)
  }, [])

  // Host: create peer, accept connections
  const host = useCallback((roomCode) => {
    return new Promise((resolve, reject) => {
      cleanup()
      roleRef.current = 'host'
      myIndexRef.current = 0
      const peer = new Peer(PEER_PREFIX + roomCode)
      peerRef.current = peer

      peer.on('open', () => resolve())
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') setError('Room code in use')
        else setError(err.message || 'Connection failed')
        reject(err)
      })

      peer.on('connection', (conn) => {
        const playerIndex = connsRef.current.length + 1 // host is 0
        const entry = { conn, playerIndex }
        connsRef.current.push(entry)

        conn.on('open', () => {
          // Tell this guest their player index
          conn.send({ type: '_assign', playerIndex })
          setConnectedCount(connsRef.current.length)
          dispatch({ type: '_player-joined' }, playerIndex)
        })

        conn.on('data', (msg) => dispatch(msg, playerIndex))

        conn.on('close', () => {
          connsRef.current = connsRef.current.filter(c => c !== entry)
          setConnectedCount(connsRef.current.length)
          dispatch({ type: '_player-left', playerIndex }, playerIndex)
        })

        conn.on('error', () => {
          connsRef.current = connsRef.current.filter(c => c !== entry)
          setConnectedCount(connsRef.current.length)
        })
      })
    })
  }, [cleanup])

  // Guest: connect to host
  const join = useCallback((roomCode) => {
    return new Promise((resolve, reject) => {
      cleanup()
      roleRef.current = 'guest'
      const peer = new Peer()
      peerRef.current = peer

      peer.on('open', () => {
        const conn = peer.connect(PEER_PREFIX + roomCode, { reliable: true })
        hostConnRef.current = conn

        conn.on('open', () => {
          setConnectedCount(1)
          resolve()
        })

        conn.on('data', (msg) => {
          if (msg.type === '_assign') {
            myIndexRef.current = msg.playerIndex
            dispatch({ type: '_assigned', playerIndex: msg.playerIndex }, 0)
          } else {
            dispatch(msg, 0)
          }
        })

        conn.on('close', () => {
          setConnectedCount(0)
          setError('Disconnected from host')
          dispatch({ type: '_host-left' }, -1)
        })

        conn.on('error', (err) => {
          setError(err.message || 'Connection failed')
          reject(err)
        })
      })

      peer.on('error', (err) => {
        setError(err.message || 'Connection failed')
        reject(err)
      })
    })
  }, [cleanup])

  return {
    host, join, send, sendTo, onMessage,
    connectedCount, error, cleanup,
    get myIndex() { return myIndexRef.current },
    get isHost() { return roleRef.current === 'host' },
  }
}
