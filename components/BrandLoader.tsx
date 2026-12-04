import LogoMark from './LogoMark'

export default function BrandLoader({
  label = "opening today's cycle",
  fullScreen = true,
}: {
  label?: string
  fullScreen?: boolean
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? 'min-h-dvh w-full flex-1 flex flex-col items-center justify-center bg-[#FAF9F6] dark:bg-[#09090B] px-6 select-none'
          : 'w-full py-20 flex flex-col items-center justify-center px-6 select-none'
      }
    >
      {fullScreen && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-50 h-[2px] overflow-hidden pointer-events-none"
        >
          <div className="kyt-loader-beam h-full w-1/3 bg-gradient-to-r from-transparent via-orange-500 to-transparent" />
        </div>
      )}

      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="kyt-loader-breathe absolute -inset-6 rounded-full bg-orange-500/10 dark:bg-orange-500/15 blur-2xl pointer-events-none"
        />
        <LogoMark className="relative h-8 w-auto text-zinc-950 dark:text-white" />
      </div>

      <p className="mt-4 flex items-center font-mono text-[11px] tracking-wider text-zinc-500 dark:text-zinc-400">
        <span>{label}</span>
        <span
          aria-hidden="true"
          className="kyt-loader-blink ml-0.5 text-orange-500 font-semibold"
        >
          _
        </span>
      </p>
    </div>
  )
}
