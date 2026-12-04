import { createFileRoute } from '@tanstack/react-router'

const disabledResponse = () =>
  Response.json(
    {
      ok: false,
      error: 'lead_intake_disabled',
      message: 'O cadastro pelo servidor foi desativado. Use o formulário do site para abrir o WhatsApp.',
    },
    { status: 410, headers: { 'Cache-Control': 'no-store' } },
  )

export const Route = createFileRoute('/api/public/leads')({
  server: {
    handlers: {
      POST: () => disabledResponse(),
    },
  },
})
