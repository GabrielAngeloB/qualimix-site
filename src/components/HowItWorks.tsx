import { CircleCheck, FileText, MessageCircle, Truck } from 'lucide-react'
import { STEPS } from '../content/site'
import { WhatsAppButton } from './Buttons'
import { SectionHeading } from './SectionHeading'

const ICONS = { message: MessageCircle, file: FileText, truck: Truck, check: CircleCheck }

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="como-funciona-title"
      className="relative scroll-mt-20 overflow-hidden bg-secondary px-4 py-16 text-primary-foreground sm:px-5 sm:py-20 lg:py-24"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
        aria-hidden="true"
      />
      <div className="bg-red-gradient absolute -bottom-28 -left-28 size-[22rem] rounded-full opacity-20 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-content">
        <SectionHeading
          id="como-funciona-title"
          light
          compactOnMobile
          eyebrow={'Como\u00A0funciona'}
          title={
            <>
              Do orçamento à entrega em <span className="text-primary">4 passos</span>
            </>
          }
          subtitle="Simples, rápido e transparente — do jeito que sua obra merece."
        />
        <ol className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {STEPS.map(({ icon, title, text }, i) => {
            const Icon = ICONS[icon]
            return (
              <li
                key={title}
                className="relative rounded-3xl border border-primary-foreground/10 bg-primary-foreground/5 p-5 backdrop-blur transition hover:border-primary/60 hover:bg-primary-foreground/10 sm:p-6 lg:p-7"
              >
                <span className="absolute top-5 right-6 hidden font-display text-5xl font-black text-primary-foreground/10 sm:block" aria-hidden="true">
                  0{i + 1}
                </span>
                <div className="flex items-center gap-3 sm:block">
                  <div className="bg-red-gradient grid size-11 shrink-0 place-items-center rounded-2xl shadow-lg shadow-primary/40 sm:size-12">
                    <Icon className="size-5 sm:size-6" aria-hidden="true" />
                  </div>
                  <h3 className="min-w-0 font-display text-base leading-snug font-bold sm:mt-5 sm:text-lg">
                    <span className="sr-only">Passo {i + 1}: </span>
                    {title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-primary-foreground/70 sm:mt-2">{text}</p>
              </li>
            )
          })}
        </ol>
        <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:mt-12 sm:flex-row sm:gap-3">
          <WhatsAppButton>Começar agora</WhatsAppButton>
          <a
            href="#cadastro"
            className="inline-flex items-center justify-center rounded-full px-6 py-3.5 font-display text-sm font-bold tracking-wide text-primary-foreground/80 uppercase underline-offset-4 hover:text-primary-foreground hover:underline"
          >
            ou deixe seu contato
          </a>
        </div>
      </div>
    </section>
  )
}
