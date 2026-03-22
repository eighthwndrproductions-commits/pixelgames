import { useState, useRef, useEffect, useCallback } from 'react'
import Home from './components/Home'
import Lobby from './components/Lobby'
import Countdown from './components/Countdown'
import DrawingPhase from './components/DrawingPhase'
import GuessPhase from './components/GuessPhase'
import RatingPhase from './components/RatingPhase'
import FinalScore from './components/FinalScore'
import ResetButton from './components/ResetButton'
import { getRandomWords, scoreGuess, generateRoomCode } from './utils/words'
import { useMultiplayer } from './hooks/useMultiplayer'

const ROUNDS_TOTAL = 5
const DRAW_TIME = 30
const SAVE_KEY = 'quickdraw_state'

const RESTORABLE = new Set([
  'home', 'lobby-local', 'lobby-online',
  'pass-device', 'pass-device-guess', 'pass-device-rate',
  'guessing', 'rating', 'results', 'waiting',
])
const RESTORE_MAP = { countdown: 'pass-device', drawing: 'pass-device', 'time-up': 'pass-device' }

function loadSaved() { try { const r = sessionStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null } catch { return null } }
function initOr(s, k, fb) { return s && s[k] !== undefined ? s[k] : fb }

export default function App() {
  const saved = useRef(loadSaved()).current
  const savedScreen = saved?.screen || 'home'
  const restoreScreen = RESTORABLE.has(savedScreen) ? savedScreen : RESTORE_MAP[savedScreen] || 'home'
  const canRestore = saved && restoreScreen !== 'home'

  // ---- STATE ----
  const [screen, setScreen] = useState(canRestore ? restoreScreen : 'home')
  const [difficulty, setDifficulty] = useState(initOr(canRestore && saved, 'difficulty', 'easy'))
  const [roomCode, setRoomCode] = useState(initOr(canRestore && saved, 'roomCode', null))
  const [mode, setMode] = useState(initOr(canRestore && saved, 'mode', 'local'))

  // Players: array of { name, ready, score }
  const [players, setPlayers] = useState(initOr(canRestore && saved, 'players', []))
  const [myIndex, setMyIndex] = useState(initOr(canRestore && saved, 'myIndex', 0))

  // Game data — indexed by [playerIndex][roundIndex]
  const initWords = initOr(canRestore && saved, 'allWords', [])
  const [allWords, _setAllWords] = useState(initWords) // allWords[roundIdx][playerIdx] = word
  const allWordsRef = useRef(initWords)
  const setAllWords = (v) => {
    if (typeof v === 'function') _setAllWords(p => { const n = v(p); allWordsRef.current = n; return n })
    else { allWordsRef.current = v; _setAllWords(v) }
  }
  const [drawings, setDrawings] = useState(initOr(canRestore && saved, 'drawings', []))     // [playerIdx][roundIdx]
  const [timesLeft, setTimesLeft] = useState(initOr(canRestore && saved, 'timesLeft', []))   // [playerIdx][roundIdx]
  const [guesses, setGuesses] = useState(initOr(canRestore && saved, 'guesses', []))         // [guesserIdx][ flatIdx ] = guess string
  const [ratings, setRatings] = useState(initOr(canRestore && saved, 'ratings', []))         // [raterIdx][ flatIdx ] = 1-5
  const [roundResults, setRoundResults] = useState(initOr(canRestore && saved, 'roundResults', []))

  const [drawIndex, setDrawIndex] = useState(initOr(canRestore && saved, 'drawIndex', 0))
  const [guessIndex, setGuessIndex] = useState(initOr(canRestore && saved, 'guessIndex', 0))
  const [rateIndex, setRateIndex] = useState(initOr(canRestore && saved, 'rateIndex', 0))
  const [timeRemaining, setTimeRemaining] = useState(DRAW_TIME)
  const [countdownValue, setCountdownValue] = useState(null)

  // Local: which player is active
  const [activePlayerIdx, setActivePlayerIdx] = useState(initOr(canRestore && saved, 'activePlayerIdx', 0))
  const [localPhase, setLocalPhase] = useState(initOr(canRestore && saved, 'localPhase', 'draw'))

  const timerRef = useRef(null)
  const countdownRef = useRef(null)
  const mp = useMultiplayer()
  const isOnline = mode === 'host' || mode === 'guest'
  const playerCount = players.length

  // ---- PERSIST ----
  useEffect(() => {
    const state = {
      screen, difficulty, roomCode, mode, players, myIndex,
      allWords, drawings, timesLeft, guesses, ratings, roundResults,
      drawIndex, guessIndex, rateIndex, activePlayerIdx, localPhase,
    }
    try { sessionStorage.setItem(SAVE_KEY, JSON.stringify(state)) } catch {}
  }, [screen, difficulty, roomCode, mode, players, myIndex,
      allWords, drawings, timesLeft, guesses, ratings, roundResults,
      drawIndex, guessIndex, rateIndex, activePlayerIdx, localPhase])

  // ---- URL JOIN ----
  const pendingJoinRef = useRef(null)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search); const c = p.get('join')
    if (c?.length >= 4) { window.history.replaceState({}, '', window.location.pathname); pendingJoinRef.current = c.toUpperCase() }
  }, [])

  // ---- WAKE LOCK: prevent phone sleep during active game ----
  const wakeLockRef = useRef(null)
  useEffect(() => {
    const activeScreens = new Set([
      'countdown', 'drawing', 'time-up', 'guessing', 'rating',
      'pass-device', 'pass-device-guess', 'pass-device-rate', 'waiting',
    ])
    const shouldLock = activeScreens.has(screen)

    const requestLock = async () => {
      if (!shouldLock) {
        wakeLockRef.current?.release().catch(() => {})
        wakeLockRef.current = null
        return
      }
      if (wakeLockRef.current) return
      try {
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request('screen')
          wakeLockRef.current.addEventListener('release', () => { wakeLockRef.current = null })
        }
      } catch { /* not supported or denied */ }
    }
    requestLock()

    // Re-acquire on visibility change (browser releases it when tab hidden)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && shouldLock) requestLock()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      wakeLockRef.current?.release().catch(() => {})
      wakeLockRef.current = null
    }
  }, [screen])

  // ---- TIMERS ----
  const clearTimers = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null }
  }, [])
  useEffect(() => () => clearTimers(), [clearTimers])

  const runCountdown = useCallback((cb) => {
    setScreen('countdown'); setCountdownValue(3); let c = 3
    countdownRef.current = setInterval(() => {
      c--; if (c > 0) setCountdownValue(c)
      else { clearInterval(countdownRef.current); countdownRef.current = null; setCountdownValue(null); cb() }
    }, 1000)
  }, [])

  const startTimer = useCallback((onComplete) => {
    setTimeRemaining(DRAW_TIME)
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); timerRef.current = null; onComplete(); return 0 }
        return prev - 1
      })
    }, 1000)
  }, [])

  // ---- HELPERS ----
  const resetGame = () => {
    setAllWords([]); setDrawings([]); setTimesLeft([]); setGuesses([]); setRatings([])
    setRoundResults([]); setDrawIndex(0); setGuessIndex(0); setRateIndex(0)
    setPlayers(prev => prev.map(p => ({ ...p, score: 0, ready: false })))
    try { sessionStorage.removeItem(SAVE_KEY) } catch {}
  }

  const generateAllWords = (diff, numPlayers) => {
    const total = ROUNDS_TOTAL * numPlayers
    const words = getRandomWords(diff, total)
    // allWords[roundIdx][playerIdx] = word
    const rounds = []
    for (let r = 0; r < ROUNDS_TOTAL; r++) {
      rounds.push(words.slice(r * numPlayers, (r + 1) * numPlayers))
    }
    return rounds
  }

  const pName = (idx) => players[idx]?.name || `Player ${idx + 1}`

  // Guess/rate flat index helpers: each player guesses/rates all OTHER players' drawings
  // Flat order: round 0 opponent 0, round 0 opponent 1, ..., round 1 opponent 0, ...
  const getOpponents = (myIdx, total) => {
    const opps = []
    for (let i = 0; i < total; i++) if (i !== myIdx) opps.push(i)
    return opps
  }

  const flatToRoundOpponent = (flatIdx, myIdx, total) => {
    const opps = getOpponents(myIdx, total)
    const round = Math.floor(flatIdx / opps.length)
    const oppOffset = flatIdx % opps.length
    return { round, opponentIdx: opps[oppOffset] }
  }

  const totalGuessesPerPlayer = ROUNDS_TOTAL * (playerCount - 1)

  // Compute results
  const computeResults = (gData, rData, tData, words, pCount) => {
    const results = []
    const scores = Array(pCount).fill(0)

    for (let round = 0; round < ROUNDS_TOTAL; round++) {
      const roundData = { round: round + 1, players: [] }
      for (let drawer = 0; drawer < pCount; drawer++) {
        const word = words[round]?.[drawer] || ''
        const drawTime = tData[drawer]?.[round] || 0

        // Collect guesses and ratings from all other players
        const guessResults = []
        let totalRating = 0
        let ratingCount = 0

        for (let guesser = 0; guesser < pCount; guesser++) {
          if (guesser === drawer) continue
          const opps = getOpponents(guesser, pCount)
          const oppOffset = opps.indexOf(drawer)
          const flatIdx = round * opps.length + oppOffset
          const guess = gData[guesser]?.[flatIdx] || ''
          const rating = rData[guesser]?.[flatIdx] || 0
          const score = scoreGuess(guess, word, drawTime, DRAW_TIME)
          scores[guesser] += score.points
          if (rating > 0) { totalRating += rating; ratingCount++ }
          guessResults.push({ guesserIdx: guesser, guess, rating, ...score })
        }

        const avgRating = ratingCount > 0 ? Math.round(totalRating / ratingCount) : 0
        scores[drawer] += avgRating

        roundData.players.push({ drawerIdx: drawer, word, drawRating: avgRating, guessResults })
      }
      results.push(roundData)
    }
    return { results, scores }
  }

  // ---- PLAY AGAIN / HOME ----
  const handlePlayAgain = useCallback(() => {
    clearTimers(); resetGame()
    if (isOnline) { mp.send({ type: 'play-again' }); setScreen('lobby-online') }
    else setScreen('lobby-local')
  }, [clearTimers, isOnline, mp])

  const handleBackToHome = useCallback(() => {
    clearTimers(); mp.cleanup(); resetGame()
    setPlayers([]); setMode('local'); setScreen('home')
  }, [clearTimers, mp])

  // ---- NAME CHANGE ----
  const handleNameChange = (idx, name) => {
    setPlayers(prev => prev.map((p, i) => i === idx ? { ...p, name } : p))
    if (isOnline) mp.send({ type: 'name', playerIndex: myIndex, name })
  }

  // ============================
  //  LOCAL MODE
  // ============================
  const handleStartLocal = (diff) => {
    if (diff) setDifficulty(diff)
    setMode('local'); setRoomCode(generateRoomCode())
    setPlayers([{ name: '', ready: false, score: 0 }, { name: '', ready: false, score: 0 }])
    setMyIndex(0)
    setAllWords([]); setDrawings([]); setTimesLeft([]); setGuesses([]); setRatings([])
    setRoundResults([]); setScreen('lobby-local')
  }

  const addLocalPlayer = () => {
    setPlayers(prev => [...prev, { name: '', ready: false, score: 0 }])
  }

  const removeLocalPlayer = (idx) => {
    if (players.length <= 2) return
    setPlayers(prev => prev.filter((_, i) => i !== idx))
  }

  const handleLocalStart = () => {
    const n = players.length
    const words = generateAllWords(difficulty, n)
    setAllWords(words)
    setDrawings(Array.from({ length: n }, () => []))
    setTimesLeft(Array.from({ length: n }, () => []))
    setGuesses(Array.from({ length: n }, () => []))
    setRatings(Array.from({ length: n }, () => []))
    setActivePlayerIdx(0); setLocalPhase('draw'); setDrawIndex(0)
    setScreen('pass-device')
  }

  const handlePassReady = () => {
    runCountdown(() => { setScreen('drawing'); startTimer(() => setScreen('time-up')) })
  }

  const handleLocalDrawingSubmit = (_p, drawing, timeLeft = 0) => {
    clearTimers()
    const who = activePlayerIdx
    setDrawings(prev => { const n = [...prev]; n[who] = [...(n[who] || []), drawing]; return n })
    setTimesLeft(prev => { const n = [...prev]; n[who] = [...(n[who] || []), timeLeft]; return n })

    const nextDraw = drawIndex + 1
    if (nextDraw < ROUNDS_TOTAL) {
      setDrawIndex(nextDraw); setScreen('drawing'); startTimer(() => setScreen('time-up'))
    } else {
      // This player done drawing — next player or next phase
      const nextPlayer = activePlayerIdx + 1
      if (nextPlayer < playerCount) {
        setActivePlayerIdx(nextPlayer); setDrawIndex(0); setScreen('pass-device')
      } else {
        // All done drawing → guess phase
        setActivePlayerIdx(0); setLocalPhase('guess'); setGuessIndex(0); setScreen('pass-device-guess')
      }
    }
  }

  const handlePassGuessReady = () => setScreen('guessing')
  const handlePassRateReady = () => setScreen('rating')

  const handleLocalGuessSubmit = (_p, guess) => {
    const who = activePlayerIdx
    setGuesses(prev => { const n = [...prev]; n[who] = [...(n[who] || []), guess]; return n })

    const nextGuess = guessIndex + 1
    if (nextGuess < totalGuessesPerPlayer) {
      setGuessIndex(nextGuess); setScreen('guessing')
    } else {
      const nextPlayer = activePlayerIdx + 1
      if (nextPlayer < playerCount) {
        setActivePlayerIdx(nextPlayer); setGuessIndex(0); setScreen('pass-device-guess')
      } else {
        // All done guessing → rating phase
        setActivePlayerIdx(0); setLocalPhase('rate'); setRateIndex(0); setScreen('pass-device-rate')
      }
    }
  }

  const handleLocalRatingSubmit = (rating) => {
    const who = activePlayerIdx
    setRatings(prev => { const n = [...prev]; n[who] = [...(n[who] || []), rating]; return n })

    const nextRate = rateIndex + 1
    if (nextRate < totalGuessesPerPlayer) {
      setRateIndex(nextRate); setScreen('rating')
    } else {
      const nextPlayer = activePlayerIdx + 1
      if (nextPlayer < playerCount) {
        setActivePlayerIdx(nextPlayer); setRateIndex(0); setScreen('pass-device-rate')
      } else {
        calculateLocalResults()
      }
    }
  }

  const calculateLocalResults = () => {
    setGuesses(g => { setRatings(r => { setTimesLeft(t => {
      const { results, scores } = computeResults(g, r, t, allWordsRef.current, playerCount)
      setPlayers(prev => prev.map((p, i) => ({ ...p, score: scores[i] })))
      setRoundResults(results); setScreen('results')
      return t
    }); return r }); return g })
  }

  // ============================
  //  ONLINE MODE
  // ============================
  const onlineDataRef = useRef({ drawings: [], timesLeft: [], guesses: [], ratings: [], doneDrawing: [], doneGuessing: [], doneRating: [] })

  const resetOnlineData = (n) => {
    onlineDataRef.current = {
      drawings: Array.from({ length: n }, () => []),
      timesLeft: Array.from({ length: n }, () => []),
      guesses: Array.from({ length: n }, () => []),
      ratings: Array.from({ length: n }, () => []),
      doneDrawing: Array(n).fill(false),
      doneGuessing: Array(n).fill(false),
      doneRating: Array(n).fill(false),
    }
  }

  useEffect(() => {
    if (!isOnline) return

    mp.onMessage('_player-joined', () => {
      // Host: a new player connected — add to players list
      setPlayers(prev => {
        const updated = [...prev, { name: '', ready: false, score: 0 }]
        mp.send({ type: 'players-sync', players: updated })
        return updated
      })
    })

    mp.onMessage('_player-left', (msg) => {
      // Host: a player disconnected
      const idx = msg.playerIndex
      // Mark their phases as done so the game doesn't stall
      const d = onlineDataRef.current
      if (d.doneDrawing) d.doneDrawing[idx] = true
      if (d.doneGuessing) d.doneGuessing[idx] = true
      if (d.doneRating) d.doneRating[idx] = true
      // Remove from player list and notify others
      setPlayers(prev => {
        const updated = prev.filter((_, i) => i !== idx)
        mp.send({ type: 'player-removed', removedIndex: idx, players: updated })
        return updated
      })
    })

    mp.onMessage('player-removed', (msg) => {
      // Guest: host says a player was removed
      setPlayers(msg.players)
      // If I was removed (my index shifted or gone), go home
      if (msg.removedIndex <= myIndex) {
        if (msg.removedIndex === myIndex) {
          setScreen('home'); setMode('local')
        } else {
          setMyIndex(prev => prev - 1)
        }
      }
    })

    mp.onMessage('host-left', () => {
      setScreen('home'); setMode('local')
    })

    mp.onMessage('_host-left', () => {
      // PeerJS detected host disconnect
      setScreen('home'); setMode('local')
    })

    mp.onMessage('players-sync', (msg) => {
      setPlayers(msg.players)
    })

    mp.onMessage('joined', (msg) => {
      // Guest announced themselves with name
      if (msg.playerIndex !== undefined) {
        setPlayers(prev => prev.map((p, i) => i === msg.playerIndex ? { ...p, name: msg.name || p.name } : p))
        mp.send({ type: 'players-sync', players: players })
      }
    })

    mp.onMessage('name', (msg) => {
      setPlayers(prev => {
        const updated = prev.map((p, i) => i === msg.playerIndex ? { ...p, name: msg.name } : p)
        if (mode === 'host') mp.send({ type: 'players-sync', players: updated })
        return updated
      })
    })

    mp.onMessage('ready', (msg) => {
      setPlayers(prev => {
        const updated = prev.map((p, i) => i === msg.playerIndex ? { ...p, ready: true, name: msg.name || p.name } : p)
        if (mode === 'host') mp.send({ type: 'players-sync', players: updated })
        return updated
      })
    })

    mp.onMessage('game-start', (msg) => {
      setDifficulty(msg.difficulty)
      // Guest receives their column of words
      const words = msg.words // [roundIdx][playerIdx]
      setAllWords(words)
      setPlayers(msg.players)
      const n = msg.players.length
      setDrawings(Array.from({ length: n }, () => []))
      setTimesLeft(Array.from({ length: n }, () => []))
      setGuesses(Array.from({ length: n }, () => []))
      setRatings(Array.from({ length: n }, () => []))
      setDrawIndex(0)
      runCountdown(() => { setScreen('drawing'); startTimer(() => setScreen('time-up')) })
    })

    // Each player runs their own 30s timer — no sync needed

    mp.onMessage('drawing-done', (msg) => {
      const d = onlineDataRef.current
      if (!d.drawings[msg.playerIndex]) d.drawings[msg.playerIndex] = []
      d.drawings[msg.playerIndex][msg.index] = msg.drawing
      if (!d.timesLeft[msg.playerIndex]) d.timesLeft[msg.playerIndex] = []
      d.timesLeft[msg.playerIndex][msg.index] = msg.timeLeft
    })

    mp.onMessage('all-drawings-done', (msg) => {
      const d = onlineDataRef.current
      d.doneDrawing[msg.playerIndex] = true
      // Host checks: are ALL players done? Use slice to only check active players
      if (mode === 'host') {
        setPlayers(p => {
          const allDone = p.every((_, i) => d.doneDrawing[i])
          if (allDone) startOnlineGuessPhase()
          return p
        })
      }
    })

    mp.onMessage('guess-phase', (msg) => {
      setDrawings(msg.drawings)
      setTimesLeft(msg.timesLeft)
      setAllWords(msg.words)
      setGuessIndex(0); setScreen('guessing')
    })

    mp.onMessage('guess-done', (msg) => {
      const d = onlineDataRef.current
      if (!d.guesses[msg.playerIndex]) d.guesses[msg.playerIndex] = []
      d.guesses[msg.playerIndex][msg.index] = msg.guess
    })

    mp.onMessage('all-guesses-done', (msg) => {
      const d = onlineDataRef.current
      d.doneGuessing[msg.playerIndex] = true
      if (mode === 'host') {
        setPlayers(p => {
          const allDone = p.every((_, i) => d.doneGuessing[i])
          if (allDone) startOnlineRatingPhase()
          return p
        })
      }
    })

    mp.onMessage('rate-phase', (msg) => {
      setAllWords(msg.words)
      setRateIndex(0); setScreen('rating')
    })

    mp.onMessage('rating-done', (msg) => {
      const d = onlineDataRef.current
      if (!d.ratings[msg.playerIndex]) d.ratings[msg.playerIndex] = []
      d.ratings[msg.playerIndex][msg.index] = msg.rating
    })

    mp.onMessage('all-ratings-done', (msg) => {
      const d = onlineDataRef.current
      d.doneRating[msg.playerIndex] = true
      if (mode === 'host') {
        setPlayers(p => {
          const allDone = p.every((_, i) => d.doneRating[i])
          if (allDone) calculateOnlineResults()
          return p
        })
      }
    })

    mp.onMessage('results', (msg) => {
      setRoundResults(msg.results)
      setPlayers(prev => prev.map((p, i) => ({ ...p, score: msg.scores[i] || 0 })))
      setScreen('results')
    })

    mp.onMessage('play-again', () => {
      setPlayers(prev => prev.map(p => ({ ...p, ready: false, score: 0 })))
      setScreen('lobby-online')
    })

    mp.onMessage('_assigned', (msg) => {
      setMyIndex(msg.playerIndex)
    })

    mp.onMessage('rejoined', (msg) => {
      // A guest reconnected — update their connection mapping
      if (msg.playerIndex !== undefined && msg.name) {
        setPlayers(prev => prev.map((p, i) => i === msg.playerIndex ? { ...p, name: msg.name } : p))
      }
    })
  }, [isOnline, mode])

  // Host: create game
  const handleCreateGame = async (diff) => {
    const code = generateRoomCode()
    setDifficulty(diff); setMode('host'); setMyIndex(0); setRoomCode(code)
    setPlayers([{ name: '', ready: false, score: 0 }])
    setScreen('lobby-online')
    try { await mp.host(code) } catch {}
  }

  // Guest: join game
  const handleJoinGame = async (code) => {
    setMode('guest'); setRoomCode(code)
    setPlayers([]); setScreen('lobby-online')
    try {
      await mp.join(code)
      mp.send({ type: 'joined' })
    } catch {}
  }

  const joinTriggered = useRef(false)
  useEffect(() => {
    if (pendingJoinRef.current && !joinTriggered.current) {
      joinTriggered.current = true; handleJoinGame(pendingJoinRef.current)
    }
  }, [])

  const handleOnlineReady = () => {
    const name = players[myIndex]?.name || ''
    setPlayers(prev => prev.map((p, i) => i === myIndex ? { ...p, ready: true } : p))
    mp.send({ type: 'ready', playerIndex: myIndex, name })
  }

  const handleOnlineStart = () => {
    const n = players.length
    const words = generateAllWords(difficulty, n)
    setAllWords(words)
    resetOnlineData(n)
    setDrawings(Array.from({ length: n }, () => []))
    setTimesLeft(Array.from({ length: n }, () => []))
    setGuesses(Array.from({ length: n }, () => []))
    setRatings(Array.from({ length: n }, () => []))
    setDrawIndex(0)

    mp.send({ type: 'game-start', difficulty, words, players })

    runCountdown(() => {
      setScreen('drawing')
      startTimer(() => setScreen('time-up'))
    })
  }


  const handleOnlineDrawingSubmit = (_p, drawing, timeLeft = 0) => {
    clearTimers()
    const d = onlineDataRef.current
    if (!d.drawings[myIndex]) d.drawings[myIndex] = []
    d.drawings[myIndex].push(drawing)
    if (!d.timesLeft[myIndex]) d.timesLeft[myIndex] = []
    d.timesLeft[myIndex].push(timeLeft)
    setDrawings(prev => { const n = [...prev]; n[myIndex] = [...(n[myIndex] || []), drawing]; return n })
    setTimesLeft(prev => { const n = [...prev]; n[myIndex] = [...(n[myIndex] || []), timeLeft]; return n })
    mp.send({ type: 'drawing-done', playerIndex: myIndex, index: drawIndex, drawing, timeLeft })

    const nextIdx = drawIndex + 1
    if (nextIdx < ROUNDS_TOTAL) {
      setDrawIndex(nextIdx); setScreen('drawing')
      // Each player runs their own 30s timer per drawing
      startTimer(() => setScreen('time-up'))
    } else {
      d.doneDrawing[myIndex] = true
      mp.send({ type: 'all-drawings-done', playerIndex: myIndex })
      if (mode === 'host') {
        const allDone = players.every((_, i) => d.doneDrawing[i])
        if (allDone) { startOnlineGuessPhase(); return }
      }
      setScreen('waiting')
    }
  }

  const startOnlineGuessPhase = () => {
    const d = onlineDataRef.current
    mp.send({ type: 'guess-phase', drawings: d.drawings, timesLeft: d.timesLeft, words: allWordsRef.current })
    setDrawings(d.drawings); setTimesLeft(d.timesLeft)
    setGuessIndex(0); setScreen('guessing')
  }

  const handleOnlineGuessSubmit = (_p, guess) => {
    const d = onlineDataRef.current
    if (!d.guesses[myIndex]) d.guesses[myIndex] = []
    d.guesses[myIndex].push(guess)
    setGuesses(prev => { const n = [...prev]; n[myIndex] = [...(n[myIndex] || []), guess]; return n })
    mp.send({ type: 'guess-done', playerIndex: myIndex, index: guessIndex, guess })

    const nextIdx = guessIndex + 1
    if (nextIdx < totalGuessesPerPlayer) { setGuessIndex(nextIdx); setScreen('guessing') }
    else {
      d.doneGuessing[myIndex] = true
      mp.send({ type: 'all-guesses-done', playerIndex: myIndex })
      if (mode === 'host') {
        const allDone = players.every((_, i) => d.doneGuessing[i])
        if (allDone) { startOnlineRatingPhase(); return }
      }
      setScreen('waiting')
    }
  }

  const startOnlineRatingPhase = () => {
    mp.send({ type: 'rate-phase', words: allWordsRef.current })
    setRateIndex(0); setScreen('rating')
  }

  const handleOnlineRatingSubmit = (rating) => {
    const d = onlineDataRef.current
    if (!d.ratings[myIndex]) d.ratings[myIndex] = []
    d.ratings[myIndex].push(rating)
    setRatings(prev => { const n = [...prev]; n[myIndex] = [...(n[myIndex] || []), rating]; return n })
    mp.send({ type: 'rating-done', playerIndex: myIndex, index: rateIndex, rating })

    const nextIdx = rateIndex + 1
    if (nextIdx < totalGuessesPerPlayer) { setRateIndex(nextIdx); setScreen('rating') }
    else {
      d.doneRating[myIndex] = true
      mp.send({ type: 'all-ratings-done', playerIndex: myIndex })
      if (mode === 'host') {
        const allDone = players.every((_, i) => d.doneRating[i])
        if (allDone) { calculateOnlineResults(); return }
      }
      setScreen('waiting')
    }
  }

  const calculateOnlineResults = () => {
    const d = onlineDataRef.current
    const { results, scores } = computeResults(d.guesses, d.ratings, d.timesLeft, allWordsRef.current, playerCount)
    mp.send({ type: 'results', results, scores })
    setPlayers(prev => prev.map((p, i) => ({ ...p, score: scores[i] || 0 })))
    setRoundResults(results); setScreen('results')
  }

  // ---- ROUTING ----
  const handleDrawingSubmit = isOnline ? handleOnlineDrawingSubmit : handleLocalDrawingSubmit
  const handleGuessSubmit = isOnline ? handleOnlineGuessSubmit : handleLocalGuessSubmit
  const handleRatingSubmit = isOnline ? handleOnlineRatingSubmit : handleLocalRatingSubmit
  const me = isOnline ? myIndex : activePlayerIdx

  const currentDrawWord = () => {
    return allWords[drawIndex]?.[me] || ''
  }

  const currentGuessData = () => {
    const { round, opponentIdx } = flatToRoundOpponent(guessIndex, me, playerCount)
    const drawing = drawings[opponentIdx]?.[round] || []
    const word = allWords[round]?.[opponentIdx] || ''
    return { drawing, word, wordLength: word.replace(/\s/g, '').length, hasSpace: word.includes(' '), drawerIdx: opponentIdx }
  }

  const currentRateData = () => {
    const { round, opponentIdx } = flatToRoundOpponent(rateIndex, me, playerCount)
    const drawing = drawings[opponentIdx]?.[round] || []
    const word = allWords[round]?.[opponentIdx] || ''
    const myGuess = guesses[me]?.[rateIndex] || ''
    return { drawing, word, myGuess, drawerName: pName(opponentIdx) }
  }

  // ---- RENDER ----
  const allReady = players.length >= 2 && players.every(p => p.ready)
  const allNamed = players.length >= 2 && players.every(p => p.name?.trim())

  const renderScreen = () => { switch (screen) {
    case 'home':
      return <Home onStartLocal={handleStartLocal} onCreateGame={handleCreateGame} onJoinGame={handleJoinGame} />

    case 'lobby-local':
      return (
        <Lobby
          roomCode={roomCode} difficulty={difficulty} players={players}
          onStart={handleLocalStart} canStart={allNamed} isLocal={true}
          onNameChange={handleNameChange} onAddPlayer={addLocalPlayer} onRemovePlayer={removeLocalPlayer}
        />
      )

    case 'lobby-online':
      return (
        <Lobby
          roomCode={roomCode} difficulty={difficulty} players={players}
          onReady={handleOnlineReady} onStart={handleOnlineStart}
          canStart={allReady} isLocal={false} isHost={mode === 'host'}
          connected={mp.connectedCount > 0} connectedCount={mp.connectedCount}
          error={mp.error} myIndex={myIndex} onNameChange={handleNameChange}
        />
      )

    case 'pass-device':
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
          <div className="w-full max-w-sm text-center space-y-8 animate-fade-in">
            <span className="text-6xl font-light text-ink">{activePlayerIdx + 1}</span>
            <div className="space-y-2">
              <h1 className="text-2xl font-light text-ink tracking-tight">pass to {pName(activePlayerIdx).toLowerCase()}</h1>
              <p className="text-ink-faint text-sm">you&apos;ll draw {ROUNDS_TOTAL} words</p>
            </div>
            <button onClick={handlePassReady} className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide active:scale-[0.97]">
              I&apos;m ready
            </button>
          </div>
        </div>
      )

    case 'pass-device-guess':
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
          <div className="w-full max-w-sm text-center space-y-8 animate-fade-in">
            <span className="text-6xl font-light text-ink">{activePlayerIdx + 1}</span>
            <div className="space-y-2">
              <h1 className="text-2xl font-light text-ink tracking-tight">pass to {pName(activePlayerIdx).toLowerCase()}</h1>
              <p className="text-ink-faint text-sm">guess {totalGuessesPerPlayer} drawings</p>
            </div>
            <button onClick={handlePassGuessReady} className="w-full py-3.5 rounded-lg border border-ink text-ink text-sm font-medium tracking-wide active:scale-[0.97] hover:bg-ink hover:text-paper">
              Show the drawings
            </button>
          </div>
        </div>
      )

    case 'pass-device-rate':
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
          <div className="w-full max-w-sm text-center space-y-8 animate-fade-in">
            <span className="text-6xl font-light text-ink">{activePlayerIdx + 1}</span>
            <div className="space-y-2">
              <h1 className="text-2xl font-light text-ink tracking-tight">pass to {pName(activePlayerIdx).toLowerCase()}</h1>
              <p className="text-ink-faint text-sm">rate the drawings</p>
            </div>
            <button onClick={handlePassRateReady} className="w-full py-3.5 rounded-lg border border-ink text-ink text-sm font-medium tracking-wide active:scale-[0.97] hover:bg-ink hover:text-paper">
              Show the drawings
            </button>
          </div>
        </div>
      )

    case 'countdown':
      return <Countdown value={countdownValue} />

    case 'drawing':
      return (
        <DrawingPhase
          key={`draw-${drawIndex}`}
          word={currentDrawWord()}
          timeRemaining={timeRemaining} drawTime={DRAW_TIME}
          round={drawIndex + 1} totalRounds={ROUNDS_TOTAL}
          onSubmitDrawing={handleDrawingSubmit} player={me}
        />
      )

    case 'time-up':
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
          <div className="w-full max-w-sm text-center space-y-8 animate-fade-in">
            <h1 className="text-2xl font-light text-warm tracking-tight">time&apos;s up</h1>
            <p className="text-ink-faint text-sm">pencils down</p>
            <button onClick={() => handleDrawingSubmit(me, [], 0)} className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide active:scale-[0.97]">
              Continue
            </button>
          </div>
        </div>
      )

    case 'waiting':
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
          <p className="text-ink-faint text-sm animate-pulse">waiting for other players...</p>
        </div>
      )

    case 'guessing': {
      const gd = currentGuessData()
      return (
        <GuessPhase
          key={`guess-${guessIndex}`}
          opponentDrawing={gd.drawing} wordLength={gd.wordLength} hasSpace={gd.hasSpace}
          round={guessIndex + 1} totalRounds={totalGuessesPerPlayer}
          onSubmitGuess={handleGuessSubmit} player={me}
        />
      )
    }

    case 'rating': {
      const rd = currentRateData()
      return (
        <RatingPhase
          key={`rate-${rateIndex}`}
          drawing={rd.drawing} word={rd.word} myGuess={rd.myGuess} drawerName={rd.drawerName}
          round={rateIndex + 1} totalRounds={totalGuessesPerPlayer}
          onSubmitRating={handleRatingSubmit}
        />
      )
    }

    case 'results':
      return (
        <FinalScore
          players={players} roundResults={roundResults} drawings={drawings}
          pName={pName} onPlayAgain={handlePlayAgain} onHome={handleBackToHome}
        />
      )

    default:
      return null
  } }

  return <>{renderScreen()}<ResetButton /></>
}
