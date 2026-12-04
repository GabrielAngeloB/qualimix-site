import { createFileRoute } from '@tanstack/react-router'

const disabledResponse = () =>
  Response.json(
    { ok: false, error: 'admin_api_disabled' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } },
  )

export const Route = createFileRoute('/api/public/admin/$')({
  server: {
    handlers: {
      GET: () => disabledResponse(),
      POST: () => disabledResponse(),
    },
  },
})
