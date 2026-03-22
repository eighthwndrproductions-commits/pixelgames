import { useState } from 'react'
import DrawingCanvas from './DrawingCanvas'

export default function FinalScore({ players, roundResults, drawings, pName, onPlayAgain, onHome }) {
  const [expanded, setExpanded] = useState(null)
  const sorted = [...players].map((p, i) => ({ ...p, idx: i })).sort((a, b) => b.score - a.score)
  const topScore = sorted[0]?.score || 0
  const isTie = sorted.filter(s => s.score === topScore).length > 1

  const scoreColor = (r) => {
    const base = r.basePoints ?? r.points
    if (base >= 10) return 'text-good'
    if (base >= 5) return 'text-accent'
    return 'text-warm'
  }

  return (
    <div className="min-h-screen flex flex-col items-center px-6 py-8">
      <div className="w-full max-w-sm space-y-8 text-center">
        {/* Winner */}
        <div className="space-y-2 animate-scale-in">
          <h1 className="text-3xl font-light text-ink tracking-tight">
            {isTie ? 'a tie' : `${pName(sorted[0].idx)} wins`}
          </h1>
          <p className="text-ink-faint text-xs">{roundResults.length} rounds complete</p>
        </div>

        {/* Scoreboard */}
        <div className="space-y-2 py-2">
          {sorted.map((p, rank) => (
            <div key={p.idx} className={`flex items-center justify-between py-2 px-3 rounded-lg ${rank === 0 && !isTie ? 'bg-ink/5' : ''}`}>
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink-faint w-4">{rank + 1}.</span>
                <span className="text-sm text-ink">{pName(p.idx)}</span>
              </div>
              <span className={`text-lg font-light ${rank === 0 && !isTie ? 'text-ink' : 'text-ink-light'}`}>{p.score}</span>
            </div>
          ))}
        </div>

        <div className="h-px bg-stroke" />

        {/* Per-round breakdown */}
        <div className="space-y-3 text-left">
          {roundResults.map((r, ri) => {
            const isOpen = expanded === ri
            return (
              <div key={ri} className="animate-fade-in" style={{ animationDelay: `${ri * 0.06}s` }}>
                <button onClick={() => setExpanded(isOpen ? null : ri)} className="w-full text-left py-2 flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.15em] text-ink-faint">round {r.round}</span>
                  <span className="text-xs text-ink-faint hover:text-ink transition-colors">{isOpen ? 'hide drawings' : 'view drawings'}</span>
                </button>

                <div className="space-y-3">
                  {r.players.map((pd, di) => (
                    <div key={di} className="space-y-1">
                      <div className="flex items-baseline justify-between text-sm">
                        <div>
                          <span className="text-ink-light">{pName(pd.drawerIdx)} drew </span>
                          <span className="text-ink lowercase font-medium">{pd.word}</span>
                        </div>
                        {pd.drawRating > 0 && <span className="text-xs text-ink-faint">{pd.drawRating}/3</span>}
                      </div>

                      {/* Each guesser's result */}
                      {pd.guessResults.map((gr, gi) => (
                        <div key={gi} className="text-xs text-ink-faint pl-2 flex items-center justify-between">
                          <span>
                            {pName(gr.guesserIdx)} guessed &ldquo;
                            <span className={scoreColor(gr)}>{gr.guess || '—'}</span>
                            &rdquo;
                          </span>
                          <span className={`${scoreColor(gr)}`}>
                            {gr.points > 0 ? `+${gr.points}` : 'miss'}
                          </span>
                        </div>
                      ))}

                      {/* Drawing preview */}
                      {isOpen && drawings[pd.drawerIdx]?.[ri]?.length > 0 && (
                        <div className="animate-fade-in pl-2 pt-1">
                          <DrawingCanvas readOnly drawingData={drawings[pd.drawerIdx][ri]} className="h-36 w-full" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {ri < roundResults.length - 1 && <div className="h-px bg-stroke/50 mt-3" />}
              </div>
            )
          })}
        </div>

        <div className="space-y-2">
          <button onClick={onPlayAgain} className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97]">
            Play Again
          </button>
          {onHome && (
            <button onClick={onHome} className="w-full py-3 text-sm text-ink-faint hover:text-ink transition-colors">
              back to home
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
