import { describe, expect, it } from 'vitest'
import { LIMITS, buildWhatsAppMessage, leadFormSchema, toFieldErrors } from './lead'

const valid = {
  nome: '  João ',
  empresa: ' Construtora Exemplo ',
  regiao: '  Taguatinga - DF ',
  servico: 'Concreto usinado',
  mensagem: 'Preciso de 12 m³ para uma laje.',
  consentimento: true,
}

describe('leadFormSchema', () => {
  it('normaliza os dados preenchidos no navegador', () => {
    const result = leadFormSchema.parse(valid)
    expect(result.nome).toBe('João')
    expect(result.empresa).toBe('Construtora Exemplo')
    expect(result.regiao).toBe('Taguatinga - DF')
  })

  it('exige somente serviço, descrição da obra e consentimento', () => {
    const result = leadFormSchema.safeParse({})
    expect(result.success).toBe(false)

    const fields = toFieldErrors(result.error!)
    expect(fields.servico).toBeTruthy()
    expect(fields.mensagem).toBeTruthy()
    expect(fields.consentimento).toBeTruthy()
    expect(fields.nome).toBeUndefined()
    expect(fields.empresa).toBeUndefined()
    expect(fields.regiao).toBeUndefined()
  })

  it('mantém nome, empresa e região opcionais', () => {
    const result = leadFormSchema.safeParse({
      ...valid,
      nome: '',
      empresa: '',
      regiao: '',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.nome).toBeUndefined()
      expect(result.data.empresa).toBeUndefined()
      expect(result.data.regiao).toBeUndefined()
    }
  })

  it('limita o tamanho dos campos opcionais e da descrição', () => {
    expect(leadFormSchema.safeParse({ ...valid, nome: 'x'.repeat(LIMITS.nome + 1) }).success).toBe(false)
    expect(leadFormSchema.safeParse({ ...valid, empresa: 'x'.repeat(LIMITS.empresa + 1) }).success).toBe(false)
    expect(leadFormSchema.safeParse({ ...valid, regiao: 'x'.repeat(LIMITS.regiao + 1) }).success).toBe(false)
    expect(leadFormSchema.safeParse({ ...valid, mensagem: 'x'.repeat(LIMITS.mensagem + 1) }).success).toBe(false)
  })

  it('rejeita consentimento ausente e serviço desconhecido', () => {
    const result = leadFormSchema.safeParse({
      ...valid,
      consentimento: false,
      servico: 'Asfalto',
    })
    const fields = toFieldErrors(result.error!)
    expect(fields.consentimento).toBeTruthy()
    expect(fields.servico).toBeTruthy()
  })

  it('rejeita nome com números ou marcação', () => {
    const result = leadFormSchema.safeParse({ ...valid, nome: '<script>' })
    expect(toFieldErrors(result.error!).nome).toBeTruthy()
  })
})

describe('buildWhatsAppMessage', () => {
  it('inclui apenas os dados atuais do formulário e separa as linhas corretamente', () => {
    const data = leadFormSchema.parse(valid)
    const message = buildWhatsAppMessage(data)

    expect(message).toContain('Olá, Qualimix! Gostaria de solicitar um orçamento de concreto usinado.')
    expect(message).toContain('*Nome:* João')
    expect(message).toContain('*Empresa:* Construtora Exemplo')
    expect(message).toContain('*Região / local da obra:* Taguatinga - DF')
    expect(message).toContain('*Serviço de interesse:* Concreto usinado')
    expect(message).toContain('*Detalhes da obra:*\nPreciso de 12 m³ para uma laje.')
    expect(message).not.toMatch(/telefone|e-mail|sobrenome/i)
  })

  it('não adiciona linhas vazias para os campos opcionais não preenchidos', () => {
    const data = leadFormSchema.parse({
      nome: '',
      empresa: '',
      regiao: '',
      servico: 'Piso polido',
      mensagem: 'Preciso fazer o piso de um galpão.',
      consentimento: true,
    })
    const message = buildWhatsAppMessage(data)

    expect(message).toContain('orçamento de piso polido')
    expect(message).not.toMatch(/Nome:|Empresa:|Região \/ local da obra:/)
    expect(message).toContain('*Serviço de interesse:* Piso polido')
  })

  it('usa uma saudação genérica quando o cliente ainda não sabe o serviço', () => {
    const data = leadFormSchema.parse({
      ...valid,
      servico: 'Outro / ainda não sei',
    })

    expect(buildWhatsAppMessage(data)).toContain(
      'Olá, Qualimix! Gostaria de conversar sobre um serviço e solicitar um orçamento.',
    )
  })
})
