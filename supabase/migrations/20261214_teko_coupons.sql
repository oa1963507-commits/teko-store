begin;
set local lock_timeout='4s';
create table public.teko_coupon_manager(uid uuid primary key references auth.users(id));
alter table public.teko_coupon_manager enable row level security;
revoke all on public.teko_coupon_manager from public,anon,authenticated;
-- Pin this project's sole confirmed account once. Never admit future registrations.
do $$
begin
 if (select count(*) from auth.users)<>1 then raise exception 'Verify owner first'; end if;
 insert into public.teko_coupon_manager select id from auth.users
 where email_confirmed_at is not null and deleted_at is null and not is_anonymous;
 if not found then raise exception 'No confirmed owner'; end if;
end $$;
create table public.teko_coupons(
 code text primary key check(code ~ '^[A-Z0-9_-]{3,32}$'),
 kind text not null check(kind in ('percent','fixed')),
 amount numeric(10,2) not null check(amount>0 and (kind='fixed' or amount<=100)),
 minimum numeric(10,2) not null default 0 check(minimum>=0),
 starts timestamptz not null default now(),
 ends timestamptz check(ends>starts),
 cap integer check(cap>0),
 uses integer not null default 0,
 enabled boolean not null default false,
 created timestamptz not null default now()
);
create table public.teko_coupon_uses(
 order_id uuid primary key,
 code text not null references public.teko_coupons(code),
 saving numeric(12,2) not null,
 total numeric(12,2) not null
);
create index teko_coupon_by_code on public.teko_coupon_uses(code);
alter table public.teko_coupons enable row level security;
alter table public.teko_coupon_uses enable row level security;
revoke all on public.teko_coupons,public.teko_coupon_uses from public,anon,authenticated;
create function public.teko_coupon_admin(op text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare k text:=upper(trim(payload->>'code'));
begin
 if not exists(select 1 from public.teko_coupon_manager where uid=auth.uid()) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 if op='create' then
  insert into public.teko_coupons(code,kind,amount,minimum,starts,ends,cap,enabled)
  values(k,payload->>'kind',(payload->>'amount')::numeric,coalesce((payload->>'minimum')::numeric,0),
   coalesce((payload->>'starts')::timestamp at time zone 'Africa/Cairo',now()),
   (payload->>'ends')::timestamp at time zone 'Africa/Cairo',(payload->>'cap')::integer,coalesce((payload->>'enabled')::boolean,false));
 elsif op='switch' then
  update public.teko_coupons set enabled=(payload->>'enabled')::boolean where code=k;
  if not found then raise exception 'Unknown coupon'; end if;
 elsif op is distinct from 'list' then raise exception 'Unknown operation';
 end if;
 return (select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object('sales',a.sales,'orders',a.orders,'saved',a.saved) order by c.created desc),'[]')
  from public.teko_coupons c cross join lateral (
   select coalesce(sum(u.total) filter(where o.status='delivered'),0) sales,
    coalesce(sum(u.total) filter(where o.status<>'cancelled'),0) orders,
    coalesce(sum(u.saving) filter(where o.status<>'cancelled'),0) saved
   from public.teko_coupon_uses u join public.teko_orders o on o.id=u.order_id where u.code=c.code
  ) a);
end $$;
revoke all on function public.teko_coupon_admin(text,jsonb) from public,anon,authenticated;
grant execute on function public.teko_coupon_admin(text,jsonb) to authenticated;
create function public.teko_coupon_quote(p_code text) returns jsonb
language sql security definer set search_path='' as $$
 select jsonb_build_object('code',code,'kind',kind,'amount',amount,'minimum',minimum,'until',ends)
 from public.teko_coupons where code=upper(trim(p_code)) and enabled
 and starts<=now() and (ends is null or ends>now()) and (cap is null or uses<cap)
$$;
revoke all on function public.teko_coupon_quote(text) from public;
grant execute on function public.teko_coupon_quote(text) to anon,authenticated;
create function public.teko_coupon_record() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 p jsonb:=new.order_payload->'coupon';
 k text:=p->>'code';
 c public.teko_coupons;
 base numeric:=650*new.quantity;
 discount numeric;
begin
 update public.teko_coupons set uses=uses+1 where code=k and enabled and starts<=now()
 and (ends is null or ends>now()) and (cap is null or uses<cap) and minimum<=base returning * into c;
 if not found then raise exception 'Coupon not available'; end if;
 discount:=least(base,case when c.kind='fixed' then c.amount else round(base*c.amount/100,2) end);
 if new.unit_quote_egp<>650 or new.total_quote_egp<>base-discount
 or (p->>'savings')::numeric is distinct from discount or (p->>'subtotal')::numeric is distinct from base
 or (p->>'total')::numeric is distinct from base-discount or p->>'kind' is distinct from c.kind
 or (p->>'amount')::numeric is distinct from c.amount then raise exception 'Coupon quote mismatch'; end if;
 insert into public.teko_coupon_uses values(new.id,k,discount,base-discount);
 return new;
end $$;
revoke all on function public.teko_coupon_record() from public,anon,authenticated;
create trigger teko_coupon_registration after insert on public.teko_orders
for each row when (new.order_payload ? 'coupon') execute function public.teko_coupon_record();
notify pgrst,'reload schema';
commit;
select count(*) as active_coupons from public.teko_coupons where enabled;
