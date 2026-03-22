export default function ResetButton() {
  return (
    <button
      onClick={() => { try { sessionStorage.clear() } catch {} window.location.reload() }}
      className="fixed bottom-3 right-3 text-ink-faint/30 hover:text-ink-faint text-[10px] transition-colors z-50"
    >
      reset
    </button>
  )
}
