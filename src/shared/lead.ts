/**
 * Client-side validation for the Qualimix contact form. Data is used to
 * compose a WhatsApp message and is not persisted by this application.
 */
import { z } from 'zod'

export const SERVICES = ['Concreto usinado', 'Piso polido', 'Piso sarrafeado', 'Outro / ainda não sei'] as const
export type Service = (typeof SERVICES)[number]

export const LIMITS = {
  nome: 60,
  empresa: 120,
  regiao: 160,
  mensagem: 1500,
} as const

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const optionalText = (max: number, label: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string({ error: `${label} inválido.` })
      .trim()
      .max(max, { error: `${label} deve ter no máximo ${max} caracteres.` })
      .optional(),
  )

const personName = (max: number, label: string) =>
  z
    .string({ error: `Informe o ${label.toLowerCase()}.` })
    .trim()
    .min(2, { error: `${label} deve ter pelo menos 2 letras.` })
    .max(max, { error: `${label} deve ter no máximo ${max} caracteres.` })
    .regex(/^[\p{L}\p{M}' .-]+$/u, { error: `${label} deve conter apenas letras.` })
    .transform((v) => v.replace(/\s+/g, ' '))

const optionalPersonName = (max: number, label: string) =>
  z.preprocess(emptyToUndefined, personName(max, label).optional())

/** Fields filled in by the visitor. */
export const leadFormSchema = z.object({
  nome: optionalPersonName(LIMITS.nome, 'Nome'),
  empresa: optionalText(LIMITS.empresa, 'Empresa'),
  regiao: optionalText(LIMITS.regiao, 'Região ou local da obra'),
  servico: z.enum(SERVICES, { error: 'Selecione o serviço de interesse.' }),
  mensagem: z
    .string({ error: 'Descreva sua necessidade.' })
    .trim()
    .min(10, { error: 'Conte um pouco mais sobre sua obra (mínimo de 10 caracteres).' })
    .max(LIMITS.mensagem, { error: `A mensagem deve ter no máximo ${LIMITS.mensagem} caracteres.` }),
  consentimento: z.literal(true, { error: 'É necessário concordar com o aviso de privacidade para enviar.' }),
})

export type LeadFormInput = z.input<typeof leadFormSchema>
export type LeadFormData = z.output<typeof leadFormSchema>

/** Builds the WhatsApp message from the validated form data. */
export function buildWhatsAppMessage(data: LeadFormData): string {
  const greeting =
    data.servico === 'Outro / ainda não sei'
      ? 'Olá, Qualimix! Gostaria de conversar sobre um serviço e solicitar um orçamento.'
      : `Olá, Qualimix! Gostaria de solicitar um orçamento de ${data.servico.toLowerCase()}.`

  return [
    greeting,
    '',
    data.nome ? `*Nome:* ${data.nome}` : '',
    data.empresa ? `*Empresa:* ${data.empresa}` : '',
    data.regiao ? `*Região / local da obra:* ${data.regiao}` : '',
    `*Serviço de interesse:* ${data.servico}`,
    '',
    '*Detalhes da obra:*',
    data.mensagem,
  ].filter(Boolean).join('\n')
}

export type FieldErrors = Partial<Record<string, string>>

/** Converts zod issues to `{ field: firstMessage }`. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_')
    if (!out[key]) out[key] = issue.message
  }
  return out
}
