import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CircleAlert, Send } from 'lucide-react'
import {
  LIMITS,
  SERVICES,
  buildWhatsAppMessage,
  leadFormSchema,
  toFieldErrors,
  type FieldErrors,
  type Service,
} from '@/shared/lead'
import { PHONE_DISPLAY, whatsappLink } from '../content/site'

type FieldName = 'nome' | 'empresa' | 'regiao' | 'servico' | 'mensagem' | 'consentimento'
const FIELD_ORDER: FieldName[] = ['nome', 'servico', 'empresa', 'regiao', 'mensagem', 'consentimento']

interface Values {
  nome: string
  empresa: string
  regiao: string
  servico: Service | ''
  mensagem: string
  consentimento: boolean
}

const EMPTY: Values = {
  nome: '',
  empresa: '',
  regiao: '',
  servico: '',
  mensagem: '',
  consentimento: false,
}

type Banner = { tone: 'error' | 'warning'; text: ReactNode }

function validateField(name: FieldName, value: Values[FieldName]): string | undefined {
  const result = leadFormSchema.shape[name].safeParse(value)
  return result.success ? undefined : result.error.issues[0]?.message
}

export function LeadForm({
  preselect,
  onOpenPrivacy,
}: {
  /** Service chosen elsewhere on the page ("Quero ser chamado" on a service card). */
  preselect: { service: Service; token: number } | null
  onOpenPrivacy: () => void
}) {
  const uid = useId()
  const [values, setValues] = useState<Values>(EMPTY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [banner, setBanner] = useState<Banner | null>(null)

  const fieldRefs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({})
  const bannerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!preselect) return
    setValues((v) => ({ ...v, servico: preselect.service }))
    setErrors((e) => ({ ...e, servico: undefined }))
  }, [preselect])

  const id = (name: string) => `${uid}-${name}`
  const set = <K extends FieldName>(name: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [name]: value }))
    // Re-validate as the user fixes an error.
    if (errors[name]) setErrors((e) => ({ ...e, [name]: validateField(name, value) }))
  }
  const blur = (name: FieldName) => {
    const value = values[name]
    const isEmptyOptional = (name === 'nome' || name === 'empresa' || name === 'regiao') && value === ''
    if (value === '' && !isEmptyOptional && !errors[name]) return // don't nag on untouched empty fields
    setErrors((e) => ({ ...e, [name]: validateField(name, value) }))
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = leadFormSchema.safeParse(values)
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error)
      setErrors(fieldErrors)
      setBanner({ tone: 'error', text: 'Revise os campos destacados para continuar.' })
      const first = FIELD_ORDER.find((field) => fieldErrors[field])
      if (first) fieldRefs.current[first]?.focus()
      requestAnimationFrame(() => bannerRef.current?.focus())
      return
    }

    setBanner(null)
    const whatsappMessage = buildWhatsAppMessage(parsed.data)

    // O visitante revisa e envia a mensagem dentro do WhatsApp.
    window.location.assign(whatsappLink(whatsappMessage))
  }

  const err = (name: FieldName) =>
    errors[name] ? (
      <p id={id(`${name}-erro`)} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-destructive">
        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
        {errors[name]}
      </p>
    ) : null
  const a11y = (name: FieldName, hint?: string) => ({
    id: id(name),
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': [errors[name] ? id(`${name}-erro`) : '', hint ?? ''].filter(Boolean).join(' ') || undefined,
    ref: (el: HTMLElement | null) => {
      fieldRefs.current[name] = el
    },
  })

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby={id('titulo')}>
      <h3 id={id('titulo')} className="font-display text-2xl font-extrabold">
        Solicite um orçamento
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Informe o serviço e conte sobre sua obra. Nome, empresa e região são opcionais. Não precisa digitar seu telefone nem e-mail.
      </p>

      {banner && (
        <div
          ref={bannerRef}
          tabIndex={-1}
          role="alert"
          className={`mt-5 flex gap-3 rounded-2xl border p-4 text-sm outline-none ${
            banner.tone === 'error'
              ? 'border-destructive/30 bg-destructive/5 text-destructive'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">{banner.text}</p>
            {banner.tone === 'error' && (
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block font-semibold underline underline-offset-2"
              >
                Prefere falar agora? WhatsApp {PHONE_DISPLAY}
              </a>
            )}
          </div>
        </div>
      )}

      <fieldset className="mt-6 grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Informações para o orçamento</legend>
        <div>
          <Label htmlFor={id('nome')}>
            Nome
          </Label>
          <input
            {...a11y('nome')}
            className="field"
            type="text"
            autoComplete="given-name"
            maxLength={LIMITS.nome}
            value={values.nome}
            onChange={(e) => set('nome', e.target.value)}
            onBlur={() => blur('nome')}
          />
          {err('nome')}
        </div>

        <div>
          <Label htmlFor={id('servico')} required>
            Serviço de interesse
          </Label>
          <select
            {...a11y('servico')}
            className="field appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:1.1rem] bg-[right_0.9rem_center] bg-no-repeat pr-10"
            required
            value={values.servico}
            onChange={(e) => set('servico', e.target.value as Service | '')}
            onBlur={() => blur('servico')}
          >
            <option value="">Selecione…</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {err('servico')}
        </div>
        <div>
          <Label htmlFor={id('empresa')}>Empresa</Label>
          <input
            {...a11y('empresa')}
            className="field"
            type="text"
            autoComplete="organization"
            maxLength={LIMITS.empresa}
            value={values.empresa}
            onChange={(e) => set('empresa', e.target.value)}
            onBlur={() => blur('empresa')}
          />
          {err('empresa')}
        </div>

        <div>
          <Label htmlFor={id('regiao')}>Região / local da obra</Label>
          <input
            {...a11y('regiao', id('regiao-dica'))}
            className="field"
            type="text"
            autoComplete="off"
            maxLength={LIMITS.regiao}
            placeholder="Ex.: Taguatinga - DF ou região do Entorno"
            value={values.regiao}
            onChange={(e) => set('regiao', e.target.value)}
            onBlur={() => blur('regiao')}
          />
          <p id={id('regiao-dica')} className="mt-1.5 text-xs text-muted-foreground">
            Bairro, cidade ou ponto de referência da obra.
          </p>
          {err('regiao')}
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor={id('mensagem')} required>
            Conte sobre sua obra
          </Label>
          <textarea
            {...a11y('mensagem', id('mensagem-dica'))}
            className="field min-h-28 resize-y"
            rows={4}
            maxLength={LIMITS.mensagem}
            required
            placeholder="Ex.: laje de 60 m², volume aproximado de 12 m³ e aplicação prevista para o próximo mês."
            value={values.mensagem}
            onChange={(e) => set('mensagem', e.target.value)}
            onBlur={() => blur('mensagem')}
          />
          <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground">
            <span id={id('mensagem-dica')}>Tipo de serviço, metragem ou volume aproximado e prazo desejado.</span>
            <span aria-hidden="true">
              {values.mensagem.length}/{LIMITS.mensagem}
            </span>
          </div>
          {err('mensagem')}
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-start gap-3">
            <input
              {...a11y('consentimento')}
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-primary"
              checked={values.consentimento}
              onChange={(e) => set('consentimento', e.target.checked)}
            />
            <label htmlFor={id('consentimento')} className="text-sm leading-relaxed text-foreground/85">
              Autorizo que os dados informados sejam incluídos na mensagem pré-preenchida do WhatsApp para solicitar atendimento da Qualimix, conforme o{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="font-semibold text-primary underline underline-offset-2"
              >
                aviso de privacidade
              </button>
              . <span className="text-primary">*</span>
            </label>
          </div>
          {err('consentimento')}
        </div>
      </fieldset>

      <button
        type="submit"
        className="bg-red-gradient mt-7 inline-flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-4 font-display text-sm font-bold tracking-wide text-primary-foreground uppercase shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:shadow-xl"
      >
        <Send className="size-5" aria-hidden="true" /> Continuar para o WhatsApp
      </button>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        A mensagem será aberta pronta para revisão. O envio só acontece quando você tocar em Enviar no WhatsApp.
      </p>
    </form>
  )
}

function Label({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
      {children}
      {required ? (
        <span className="text-primary" aria-hidden="true">
          {' '}
          *
        </span>
      ) : (
        <span className="font-normal text-muted-foreground"> (opcional)</span>
      )}
    </label>
  )
}
