import { LOGO_MARK } from '@/lib/logoMark'

export default function LogoMark({
  className,
  'aria-label': ariaLabel,
}: {
  className?: string
  'aria-label'?: string
}) {
  const accessibilityProps = ariaLabel
    ? { role: 'img' as const, 'aria-label': ariaLabel }
    : { 'aria-hidden': true as const }

  return (
    <svg
      viewBox={`${LOGO_MARK.minX} ${LOGO_MARK.minY} ${LOGO_MARK.width} ${LOGO_MARK.height}`}
      fill="currentColor"
      className={className}
      {...accessibilityProps}
    >
      {LOGO_MARK.paths.map((path, index) => (
        <path
          key={index}
          d={path.d}
          fill={path.fill}
          fillRule={path.fillRule ?? 'nonzero'}
        />
      ))}
    </svg>
  )
}
