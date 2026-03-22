export default function Countdown({ value }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <div key={value} className="animate-countdown">
        <span className="text-[120px] font-light text-ink leading-none tracking-tighter">
          {value}
        </span>
      </div>
      <p className="text-ink-faint text-sm mt-6 font-light italic">get ready to draw</p>
    </div>
  )
}
