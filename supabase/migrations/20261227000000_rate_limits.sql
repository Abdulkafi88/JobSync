-- Usage limits for the analyze-resume Edge Function.
-- Only the function (service_role) can read or change this data.

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Counts one request. Returns false when a limit has been reached.
create or replace function public.check_rate_limit(
  p_client text,
  p_client_hourly integer,
  p_total_daily integer
) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';

  insert into public.rate_limits as r (key, window_start)
  values ('client:' || p_client, date_trunc('hour', now()))
  on conflict (key, window_start) do update set request_count = r.request_count + 1
  returning r.request_count into v_count;

  -- Stop here so a blocked visitor doesn't use up everyone's daily total.
  if v_count > p_client_hourly then
    return false;
  end if;

  insert into public.rate_limits as r (key, window_start)
  values ('total', date_trunc('day', now()))
  on conflict (key, window_start) do update set request_count = r.request_count + 1
  returning r.request_count into v_count;

  return v_count <= p_total_daily;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
