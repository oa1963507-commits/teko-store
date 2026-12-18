-- TEKO STORE: private operational monitoring. No writes to customer orders.
begin;
create schema if not exists teko_monitor;
revoke all on schema teko_monitor from public, anon, authenticated;
create table if not exists teko_monitor.order_health (
  checked_at timestamptz primary key default clock_timestamp(),
  total_orders bigint not null,
  new_orders bigint not null,
  reviewing_orders bigint not null,
  production_orders bigint not null,
  ready_orders bigint not null,
  delivered_orders bigint not null,
  cancelled_orders bigint not null,
  awaiting_review_48h bigint not null,
  last_order_at timestamptz,
  oldest_open_order_at timestamptz
);
alter table teko_monitor.order_health enable row level security;
revoke all on table teko_monitor.order_health from public, anon, authenticated;
create or replace function teko_monitor.capture()
returns void
language sql
security invoker
set search_path = ''
as $fn$
  insert into teko_monitor.order_health (
    total_orders, new_orders, reviewing_orders, production_orders,
    ready_orders, delivered_orders, cancelled_orders, awaiting_review_48h,
    last_order_at, oldest_open_order_at
  )
  select count(*),
    count(*) filter (where status = 'new'),
    count(*) filter (where status = 'reviewing'),
    count(*) filter (where status = 'in_production'),
    count(*) filter (where status = 'ready'),
    count(*) filter (where status = 'delivered'),
    count(*) filter (where status = 'cancelled'),
    count(*) filter (where status in ('new','reviewing') and created_at < now() - interval '48 hours'),
    max(created_at),
    min(created_at) filter (where status in ('new','reviewing','in_production','ready'))
  from public.teko_orders;
$fn$;
revoke all on function teko_monitor.capture() from public, anon, authenticated;
-- Externally callable heartbeat: one boolean, no order counts, dates or customer records.
create or replace function public.teko_monitor_health()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select coalesce(
    (select checked_at >= now() - interval '9 hours'
     from teko_monitor.order_health order by checked_at desc limit 1),
    false
  );
$fn$;
revoke all on function public.teko_monitor_health() from public, anon, authenticated;
grant execute on function public.teko_monitor_health() to anon, authenticated;
select teko_monitor.capture();
select cron.schedule('teko-orders-health-v1','17 */6 * * *','select teko_monitor.capture();');
commit;
-- Verification: no PII.
select jobname, schedule, active, public.teko_monitor_health() as health_ok
from cron.job where jobname='teko-orders-health-v1';
