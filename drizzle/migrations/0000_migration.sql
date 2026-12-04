CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','received','pending_sync','synced','sync_failed')),
  nome text NOT NULL CHECK (char_length(nome) BETWEEN 1 AND 60),
  sobrenome text NOT NULL CHECK (char_length(sobrenome) BETWEEN 1 AND 80),
  telefone text NOT NULL CHECK (telefone ~ '^\+55[0-9]{10,11}$'),
  empresa text CHECK (char_length(empresa) <= 120),
  email text CHECK (char_length(email) <= 160),
  servico text NOT NULL CHECK (char_length(servico) <= 60),
  mensagem text NOT NULL CHECK (char_length(mensagem) <= 1500),
  origem text NOT NULL DEFAULT 'Landing Page',
  pagina text, utm_source text, utm_medium text, utm_campaign text, utm_term text, utm_content text,
  consentimento boolean NOT NULL,
  consentimento_versao text NOT NULL,
  consentimento_em timestamptz NOT NULL,
  ip_hash text,
  idempotency_key text UNIQUE,
  content_hash text NOT NULL,
  crm_external_id text,
  synced_at timestamptz,
  received_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.leads TO service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE INDEX leads_status_idx ON public.leads (status);
CREATE INDEX leads_telefone_created_idx ON public.leads (telefone, created_at DESC);
CREATE INDEX leads_ip_hash_created_idx ON public.leads (ip_hash, created_at DESC) WHERE ip_hash IS NOT NULL;
CREATE INDEX leads_content_hash_created_idx ON public.leads (content_hash, created_at DESC);
CREATE TRIGGER leads_set_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.crm_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL UNIQUE REFERENCES public.leads (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','done','failed')),
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.crm_outbox TO service_role;
ALTER TABLE public.crm_outbox ENABLE ROW LEVEL SECURITY;
CREATE INDEX crm_outbox_due_idx ON public.crm_outbox (status, next_attempt_at);
CREATE TRIGGER crm_outbox_set_updated_at BEFORE UPDATE ON public.crm_outbox FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.crm_sync_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lead_id uuid NOT NULL REFERENCES public.leads (id) ON DELETE CASCADE,
  outbox_id uuid NOT NULL REFERENCES public.crm_outbox (id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('success','retryable_error','permanent_error')),
  http_status integer, error_code text, error_detail text, crm_external_id text,
  duration_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.crm_sync_attempts TO service_role;
ALTER TABLE public.crm_sync_attempts ENABLE ROW LEVEL SECURITY;

-- Lead + outbox in one transaction.
CREATE OR REPLACE FUNCTION public.create_lead_with_outbox(p jsonb)
RETURNS TABLE (id uuid, status text, created boolean)
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_id uuid; v_status text;
BEGIN
  INSERT INTO leads (status, nome, sobrenome, telefone, empresa, email, servico, mensagem, origem, pagina,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content, consentimento, consentimento_versao,
    consentimento_em, ip_hash, idempotency_key, content_hash)
  VALUES ('pending_sync', p->>'nome', p->>'sobrenome', p->>'telefone', p->>'empresa', p->>'email', p->>'servico',
    p->>'mensagem', COALESCE(p->>'origem','Landing Page'), p->>'pagina', p->>'utm_source', p->>'utm_medium',
    p->>'utm_campaign', p->>'utm_term', p->>'utm_content', (p->>'consentimento')::boolean, p->>'consentimento_versao',
    (p->>'consentimento_em')::timestamptz, p->>'ip_hash', p->>'idempotency_key', p->>'content_hash')
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING leads.id, leads.status INTO v_id, v_status;
  IF v_id IS NULL THEN
    SELECT l.id, l.status INTO v_id, v_status FROM leads l WHERE l.idempotency_key = p->>'idempotency_key';
    RETURN QUERY SELECT v_id, v_status, false; RETURN;
  END IF;
  INSERT INTO crm_outbox (lead_id) VALUES (v_id);
  RETURN QUERY SELECT v_id, v_status, true;
END; $$;

-- Lease due outbox jobs (SKIP LOCKED so concurrent runs never deliver the same lead).
CREATE OR REPLACE FUNCTION public.claim_crm_jobs(p_batch int, p_lease_seconds int)
RETURNS TABLE (outbox_id uuid, lead_id uuid, attempts int)
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RETURN QUERY
  WITH due AS (
    SELECT o.id FROM crm_outbox o
    WHERE o.status IN ('pending','processing') AND o.next_attempt_at <= now()
      AND (o.locked_until IS NULL OR o.locked_until < now())
    ORDER BY o.next_attempt_at LIMIT p_batch FOR UPDATE SKIP LOCKED
  )
  UPDATE crm_outbox o SET status = 'processing', attempts = o.attempts + 1,
    locked_until = now() + make_interval(secs => p_lease_seconds)
  FROM due WHERE o.id = due.id
  RETURNING o.id, o.lead_id, o.attempts;
END; $$;

REVOKE ALL ON FUNCTION public.create_lead_with_outbox(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_crm_jobs(int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_lead_with_outbox(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_crm_jobs(int, int) TO service_role;