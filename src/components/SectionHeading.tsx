import type { ReactNode } from 'react'

export function SectionHeading({
  id,
  eyebrow,
  title,
  subtitle,
  light = false,
  compactOnMobile = false,
}: {
  id?: string
  eyebrow: string
  title: ReactNode
  subtitle?: string
  light?: boolean
  compactOnMobile?: boolean
}) {
  return (
    <div className={`mx-auto max-w-2xl text-center ${compactOnMobile ? 'mb-10 sm:mb-14' : 'mb-14'}`}>
      <span
        className={`inline-flex w-max max-w-none flex-nowrap items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.2em] uppercase ${
          light ? 'bg-primary-foreground/10 text-primary-foreground' : 'bg-primary/10 text-primary'
        }`}
      >
        <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
        <span className="whitespace-nowrap">{eyebrow}</span>
      </span>
      <h2
        id={id}
        className={`mt-4 font-display font-extrabold tracking-tight text-balance ${
          compactOnMobile ? 'text-2xl leading-tight sm:text-3xl md:text-5xl' : 'text-3xl md:text-5xl'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className={`mx-auto mt-4 max-w-xl leading-relaxed ${
          compactOnMobile ? 'text-base sm:text-lg' : 'text-lg'
        } ${light ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
          {subtitle}
        </p>
      )}
    </div>
  )
}
