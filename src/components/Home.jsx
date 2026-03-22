import { useState } from 'react'

const difficulties = [
  { key: 'easy', label: 'Easy', desc: 'cat, tree, car, sun' },
  { key: 'medium', label: 'Medium', desc: 'bicycle, castle, astronaut' },
  { key: 'hard', label: 'Hard', desc: 'friendship, music, windy' },
]

export default function Home({ onStartLocal, onCreateGame, onJoinGame }) {
  const [difficulty, setDifficulty] = useState('easy')
  const [mode, setMode] = useState(null) // null | 'local' | 'online'
  const [joinCode, setJoinCode] = useState('')

  const handleJoinSubmit = (e) => {
    e.preventDefault()
    if (joinCode.length === 6) onJoinGame(joinCode)
  }

  return (
    <div className="min-h-screen flex flex-col items-center px-6 py-10">
      <div className="w-full max-w-sm space-y-10">

        {/* Join bar — always visible at top */}
        <form onSubmit={handleJoinSubmit} className="flex gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="join game"
            maxLength={6}
            className="flex-1 min-w-0 px-4 py-2.5 rounded-lg border border-stroke bg-transparent text-sm tracking-[0.15em] font-mono placeholder:text-ink-faint/40 focus:border-ink focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={joinCode.length !== 6}
            className="px-4 py-2.5 rounded-lg text-sm bg-ink text-paper font-medium tracking-wide transition-all active:scale-[0.97] disabled:opacity-20 shrink-0"
          >
            Join
          </button>
        </form>

        {/* Logo */}
        <div className="text-center space-y-1">
          <h1 className="text-4xl font-light text-ink tracking-tight">
            quick draw
          </h1>
          <p className="text-ink-faint text-sm font-light italic">
            draw, guess, laugh
          </p>
        </div>

        {/* Mode selector */}
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-ink-faint text-center">new game</p>

          <button
            onClick={() => setMode(mode === 'local' ? null : 'local')}
            className={`w-full text-left px-5 py-4 rounded-lg border transition-all duration-200 ${
              mode === 'local'
                ? 'border-ink bg-ink text-paper'
                : 'border-stroke hover:border-ink-faint'
            }`}
          >
            <div className="text-sm font-medium tracking-wide">same device</div>
            <div className={`text-xs mt-0.5 ${mode === 'local' ? 'text-paper/60' : 'text-ink-faint'}`}>
              share one phone &middot; take turns drawing
            </div>
          </button>

          <button
            onClick={() => setMode(mode === 'online' ? null : 'online')}
            className={`w-full text-left px-5 py-4 rounded-lg border transition-all duration-200 ${
              mode === 'online'
                ? 'border-ink bg-ink text-paper'
                : 'border-stroke hover:border-ink-faint'
            }`}
          >
            <div className="text-sm font-medium tracking-wide">remote</div>
            <div className={`text-xs mt-0.5 ${mode === 'online' ? 'text-paper/60' : 'text-ink-faint'}`}>
              two devices &middot; draw at the same time
            </div>
          </button>
        </div>

        {/* Difficulty + action — after mode selected */}
        {mode && (
          <div className="space-y-6 animate-fade-in">
            <div className="h-px bg-stroke" />

            <div className="space-y-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ink-faint text-center">difficulty</p>
              <div className="flex gap-1">
                {difficulties.map(d => (
                  <button
                    key={d.key}
                    onClick={() => setDifficulty(d.key)}
                    className={`flex-1 py-2.5 text-sm tracking-wide transition-all duration-200 active:scale-[0.97] border ${
                      difficulty === d.key
                        ? 'border-ink bg-ink text-paper'
                        : 'border-stroke text-ink-light hover:border-ink-faint'
                    } ${d.key === 'easy' ? 'rounded-l-lg' : d.key === 'hard' ? 'rounded-r-lg' : ''}`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="text-ink-faint text-xs text-center italic">
                {difficulties.find(d => d.key === difficulty)?.desc}
              </p>
            </div>

            <button
              onClick={() => mode === 'local' ? onStartLocal(difficulty) : onCreateGame(difficulty)}
              className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] hover:bg-ink/90"
            >
              {mode === 'local' ? 'Start Game' : 'Create Game'}
            </button>
          </div>
        )}

        {/* How to play */}
        <div className="text-center text-ink-faint text-xs leading-relaxed space-y-0.5 pt-2">
          <p>both players draw &middot; then guess what the other drew</p>
          <p>5 rounds &middot; highest score wins</p>
        </div>
      </div>
    </div>
  )
}
