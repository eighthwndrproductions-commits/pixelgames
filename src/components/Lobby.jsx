import { useState } from 'react'

export default function Lobby({
  roomCode, difficulty, players, onReady, onStart, canStart,
  isLocal, isHost, connected, error, myIndex, onNameChange,
  onAddPlayer, onRemovePlayer,
}) {
  const [copied, setCopied] = useState(false)
  const shareLink = `${window.location.origin}?join=${roomCode}`

  const copyCode = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Quick Draw', text: `Join my game! Code: ${roomCode}`, url: shareLink })
      else { await navigator.clipboard.writeText(shareLink); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    } catch {
      try { await navigator.clipboard.writeText(roomCode) } catch {}
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    }
  }

  // Local mode
  if (isLocal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm text-center space-y-8">
          <div className="space-y-1">
            <h1 className="text-3xl font-light text-ink tracking-tight">local game</h1>
            <p className="text-ink-faint text-sm capitalize">{difficulty} mode</p>
          </div>

          <div className="h-px bg-stroke" />

          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.15em] text-ink-faint">players</p>
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  value={p.name}
                  onChange={e => onNameChange(i, e.target.value)}
                  placeholder={`Player ${i + 1}`}
                  maxLength={12}
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border border-stroke bg-transparent text-sm text-center placeholder:text-ink-faint/40 focus:border-ink focus:outline-none transition-colors"
                />
                {players.length > 2 && (
                  <button
                    onClick={() => onRemovePlayer(i)}
                    className="w-9 h-9 flex items-center justify-center rounded-lg text-ink-faint hover:text-warm hover:bg-warm/5 transition-colors shrink-0"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={onAddPlayer}
              className="w-full py-2 rounded-lg border border-dashed border-stroke text-ink-faint text-xs hover:border-ink-faint hover:text-ink transition-colors"
            >
              + add player
            </button>
          </div>

          <button
            onClick={onStart}
            disabled={!canStart}
            className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] disabled:opacity-20"
          >
            Start Game
          </button>
        </div>
      </div>
    )
  }

  // Online mode
  const meReady = players[myIndex]?.ready
  const myName = players[myIndex]?.name || ''
  const canReady = myName.trim().length > 0

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm text-center space-y-8">
        <div className="space-y-1">
          <h1 className="text-3xl font-light text-ink tracking-tight">
            {isHost ? 'your game' : 'joining'}
          </h1>
          <p className="text-ink-faint text-sm capitalize">{difficulty} mode</p>
        </div>

        {/* Room code */}
        <div className="space-y-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-ink-faint">game code</p>
          <div className="flex items-center justify-center gap-3">
            <span className="text-2xl font-mono font-light tracking-[0.4em] text-ink">{roomCode}</span>
            <button onClick={copyCode} className="text-xs text-ink-faint hover:text-ink border border-stroke hover:border-ink-faint rounded-md px-3 py-1.5 transition-colors">
              {copied ? 'copied' : 'share'}
            </button>
          </div>
        </div>

        <div className="h-px bg-stroke" />

        {error && <p className="text-warm text-xs">{error}</p>}

        {!connected && !error && (
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-ink-faint animate-pulse" />
              <span className="text-ink-faint text-sm">{isHost ? 'waiting for players...' : 'connecting...'}</span>
            </div>
            {isHost && <p className="text-ink-faint text-xs">share the code above</p>}
          </div>
        )}

        {(connected || players.length > 1) && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-good" />
              <span className="text-good text-xs">{players.length} player{players.length !== 1 ? 's' : ''}</span>
            </div>

            <div className="space-y-2">
              {players.map((p, i) => {
                const isMe = i === myIndex
                return (
                  <div key={i} className={`flex items-center justify-between py-2.5 px-3 rounded-lg text-sm gap-2 ${p.ready ? 'bg-good/5' : ''}`}>
                    {isMe && !meReady ? (
                      <input
                        type="text" value={myName}
                        onChange={e => onNameChange(myIndex, e.target.value)}
                        placeholder="your name" maxLength={12} autoFocus
                        className="flex-1 min-w-0 px-2 py-1 rounded-md border border-stroke bg-transparent text-sm placeholder:text-ink-faint/40 focus:border-ink focus:outline-none transition-colors"
                      />
                    ) : (
                      <span className={`text-ink-light ${isMe ? 'text-ink' : ''}`}>
                        {p.name || (isMe ? 'you' : `Player ${i + 1}`)}
                        {isMe && <span className="text-ink-faint text-xs ml-1">(you)</span>}
                      </span>
                    )}
                    {p.ready ? (
                      <span className="text-good text-xs shrink-0">ready</span>
                    ) : isMe ? (
                      <button
                        onClick={() => onReady(i)} disabled={!canReady}
                        className="text-xs bg-ink text-paper px-3 py-1 rounded-md active:scale-95 transition-all shrink-0 disabled:opacity-20"
                      >
                        Ready
                      </button>
                    ) : (
                      <span className="text-ink-faint text-xs">waiting...</span>
                    )}
                  </div>
                )
              })}
            </div>

            {isHost && canStart && (
              <button onClick={onStart} className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] animate-fade-in">
                Start Game
              </button>
            )}

            {!isHost && canStart && (
              <p className="text-ink-faint text-xs animate-pulse">waiting for host to start...</p>
            )}

            {!canStart && meReady && (
              <p className="text-ink-faint text-xs animate-pulse">waiting for everyone to ready up...</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
