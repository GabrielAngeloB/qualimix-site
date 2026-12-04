-- Registra leads públicos diretamente no fluxo de clientes e oportunidades do CRM.
-- A função só pode ser chamada pelo service_role através da Edge Function.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.landing_lead_submissions (
  idempotency_key uuid primary key,
  payload_hash text not null,
  ip_hash text not null,
  cliente_id text not null references public.clientes(id) on delete restrict,
  oportunidade_id text not null references public.oportunidades(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists landing_lead_submissions_ip_created_idx
  on private.landing_lead_submissions (ip_hash, created_at desc);

alter table private.landing_lead_submissions enable row level security;
revoke all on table private.landing_lead_submissions from public, anon, authenticated;
grant select, insert, update, delete on table private.landing_lead_submissions to service_role;

create or replace function public.capture_landing_lead(
  p jsonb,
  p_idempotency_key uuid,
  p_ip_hash text,
  p_payload_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $function$
declare
  v_existing private.landing_lead_submissions%rowtype;
  v_phone text;
  v_email text;
  v_nome text;
  v_sobrenome text;
  v_empresa text;
  v_servico text;
  v_mensagem text;
  v_cliente_id text;
  v_oportunidade_id text;
  v_historico jsonb;
begin
  if p is null
    or p_idempotency_key is null
    or p_ip_hash is null
    or length(p_ip_hash) <> 64
    or p_payload_hash is null
    or length(p_payload_hash) <> 64 then
    raise exception 'invalid_request' using errcode = '22023';
  end if;

  v_phone := regexp_replace(coalesce(p->>'telefone', ''), '[^0-9]', '', 'g');
  v_email := nullif(lower(btrim(coalesce(p->>'email', ''))), '');
  v_nome := btrim(coalesce(p->>'nome', ''));
  v_sobrenome := btrim(coalesce(p->>'sobrenome', ''));
  v_empresa := btrim(coalesce(p->>'empresa', ''));
  v_servico := btrim(coalesce(p->>'servico', ''));
  v_mensagem := btrim(coalesce(p->>'mensagem', ''));

  if v_phone !~ '^[0-9]{10,11}$'
    or length(v_nome) > 60
    or length(v_sobrenome) > 80
    or length(v_empresa) > 120
    or (v_email is not null and length(v_email) > 160)
    or v_servico not in ('Concreto usinado', 'Piso polido', 'Piso sarrafeado', 'Outro / ainda não sei')
    or length(v_mensagem) < 10
    or length(v_mensagem) > 1500
    or coalesce(p->>'consentimento', 'false') <> 'true'
    or length(coalesce(p->>'consentimento_versao', '')) = 0 then
    raise exception 'invalid_lead_data' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key::text, 0));

  select * into v_existing
  from private.landing_lead_submissions
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.payload_hash <> p_payload_hash then
      return jsonb_build_object('ok', false, 'conflict', true);
    end if;
    return jsonb_build_object('ok', true, 'id', v_existing.oportunidade_id, 'client_id', v_existing.cliente_id, 'duplicate', true);
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_ip_hash, 0));

  if (
    select count(*)
    from private.landing_lead_submissions
    where ip_hash = p_ip_hash
      and created_at > pg_catalog.now() - interval '1 minute'
  ) >= 5 then
    return jsonb_build_object('ok', false, 'rate_limited', true);
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('phone:' || v_phone, 0)
  );

  select c.id into v_cliente_id
  from public.clientes c
  where regexp_replace(coalesce(c.telefone, ''), '[^0-9]', '', 'g') in (v_phone, '55' || v_phone)
     or regexp_replace(coalesce(c.whatsapp, ''), '[^0-9]', '', 'g') in (v_phone, '55' || v_phone)
     or (v_email is not null and lower(c.email) = v_email)
  order by c.created_at desc
  limit 1
  for update;

  if v_cliente_id is null then
    insert into public.clientes (
      nome, nome_fantasia, telefone, whatsapp, email,
      tipo, origem, observacoes, ativo, is_demo
    )
    values (
      coalesce(nullif(concat_ws(' ', nullif(v_nome, ''), nullif(v_sobrenome, '')), ''), nullif(v_empresa, ''), 'Contato via Landing Page'),
      v_empresa,
      v_phone,
      v_phone,
      coalesce(v_email, ''),
      'Outro',
      'Landing Page',
      'Lead recebido pela landing page. Serviço: ' || v_servico || E'\\n' || v_mensagem,
      true,
      false
    )
    returning id into v_cliente_id;
  end if;

  v_historico := jsonb_build_array(
    jsonb_build_object(
      'tipo', 'lead_landing_page',
      'recebido_em', pg_catalog.now(),
      'servico', v_servico,
      'mensagem', v_mensagem,
      'empresa', nullif(v_empresa, ''),
      'email', v_email,
      'telefone', v_phone,
      'pagina', nullif(p->>'pagina', ''),
      'utm_source', nullif(p->>'utm_source', ''),
      'utm_medium', nullif(p->>'utm_medium', ''),
      'utm_campaign', nullif(p->>'utm_campaign', ''),
      'utm_term', nullif(p->>'utm_term', ''),
      'utm_content', nullif(p->>'utm_content', ''),
      'consentimento', true,
      'consentimento_versao', p->>'consentimento_versao'
    )
  );

  insert into public.oportunidades (
    titulo, cliente_id, etapa, origem, proxima_acao, historico, is_demo
  )
  values (
    'Lead landing page — ' || v_servico,
    v_cliente_id,
    'novo',
    'Landing Page',
    'Entrar em contato pelo WhatsApp',
    v_historico,
    false
  )
  returning id into v_oportunidade_id;

  insert into private.landing_lead_submissions (
    idempotency_key, payload_hash, ip_hash, cliente_id, oportunidade_id
  )
  values (
    p_idempotency_key, p_payload_hash, p_ip_hash, v_cliente_id, v_oportunidade_id
  );

  return jsonb_build_object('ok', true, 'id', v_oportunidade_id, 'client_id', v_cliente_id, 'duplicate', false);
end;
$function$;

revoke all on function public.capture_landing_lead(jsonb, uuid, text, text) from public, anon, authenticated;
grant execute on function public.capture_landing_lead(jsonb, uuid, text, text) to service_role;

comment on function public.capture_landing_lead(jsonb, uuid, text, text) is
  'Cria/associa cliente e oportunidade originados da landing page; execução restrita ao service_role via Edge Function.';
