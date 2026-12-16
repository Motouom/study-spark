-- Checkout reservations and settlements share a per-learner lock.
-- No network calls are made while a database transaction is open.
create or replace function public.reserve_fapshi_checkout(p_user uuid, p_interval text, p_external text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  learner public.student_profiles%rowtype;
  tx public.payment_transactions%rowtype;
  sub_id uuid;
  price integer := case p_interval when 'monthly' then 1500 when 'yearly' then 12000 end;
begin
  if price is null or nullif(p_external,'') is null then raise exception 'Invalid checkout'; end if;
  select * into learner from public.student_profiles where user_id=p_user for update;
  if not found then return jsonb_build_object('state','profile_required'); end if;
  if (learner.plan='premium' and (learner.premium_until is null or learner.premium_until>now()))
     or exists(select 1 from public.subscriptions where user_id=p_user and status='active' and current_period_end>now())
  then return jsonb_build_object('state','active'); end if;
  select * into tx from public.payment_transactions where user_id=p_user and provider='fapshi'
    and status in ('created','pending') order by created_at desc limit 1 for update;
  if found then
    if tx.provider_transaction_id is not null then
      return jsonb_build_object('state','existing','transaction',to_jsonb(tx)-'provider_payload');
    end if;
    if tx.created_at>now()-interval '2 minutes' then return jsonb_build_object('state','busy'); end if;
    -- No link was handed out. A later verified callback can still recover it.
    update public.payment_transactions set status='failed' where id=tx.id;
    update public.subscriptions set status='past_due' where id=tx.subscription_id and user_id=p_user and status='pending';
  end if;
  insert into public.subscriptions(user_id,billing_interval,amount_xaf,status)
    values(p_user,p_interval,price,'pending') returning id into sub_id;
  insert into public.payment_transactions(user_id,subscription_id,external_id,billing_interval,amount_xaf)
    values(p_user,sub_id,p_external,p_interval,price) returning * into tx;
  return jsonb_build_object('state','new','transaction',to_jsonb(tx)-'provider_payload');
end $$;

create or replace function public.settle_fapshi_payment(p_id uuid, p_receipt jsonb)
returns jsonb language plpgsql security invoker set search_path = '' set timezone='UTC' as $$
declare
  tx public.payment_transactions%rowtype;
  sub public.subscriptions%rowtype;
  learner public.student_profiles%rowtype;
  target_user uuid;
  result text := lower(p_receipt->>'status');
  provider_id text := p_receipt->>'transId';
  starts timestamptz;
  ends timestamptz;
  unlimited boolean;
begin
  select user_id into strict target_user from public.payment_transactions where id=p_id;
  select * into strict learner from public.student_profiles where user_id=target_user for update;
  select * into strict tx from public.payment_transactions where id=p_id and user_id=target_user for update;
  select * into strict sub from public.subscriptions where id=tx.subscription_id and user_id=target_user for update;
  if result is null or result not in ('created','pending','successful','failed','expired')
    or tx.provider<>'fapshi' or tx.currency<>'XAF' or nullif(provider_id,'') is null
    or (tx.provider_transaction_id is not null and provider_id<>tx.provider_transaction_id)
    or (tx.provider_transaction_id is null and (p_receipt->>'externalId') is distinct from tx.external_id)
    or coalesce(p_receipt->>'externalId',tx.external_id)<>tx.external_id
    or coalesce(p_receipt->>'userId',target_user::text)<>target_user::text
    or coalesce(p_receipt->>'currency','XAF')<>'XAF'
    or sub.billing_interval<>tx.billing_interval or sub.amount_xaf<>tx.amount_xaf
    or (result='successful' and (p_receipt->>'amount') is distinct from tx.amount_xaf::text)
    or (p_receipt->>'amount' is not null and p_receipt->>'amount'<>tx.amount_xaf::text)
  then raise exception 'Payment reference or amount mismatch'; end if;

  if tx.status='successful' then
    -- Never mint another entitlement on replay, even after expiry or cancellation.
    if sub.last_payment_transaction_id is distinct from tx.id or sub.current_period_end is null then
      raise exception 'Settlement needs reconciliation';
    end if;
    return jsonb_build_object('status','successful','alreadyProcessed',true,'premiumUntil',sub.current_period_end);
  end if;
  if (tx.status='expired' and result<>'successful')
    or (tx.status in ('pending','failed') and result='created') then
    return jsonb_build_object('status',tx.status);
  end if;
  if sub.status not in ('pending','past_due','expired') then raise exception 'Unexpected subscription state'; end if;
  update public.payment_transactions set status=result,provider_transaction_id=provider_id,
    provider_financial_transaction_id=nullif(p_receipt->>'financialTransId',''),
    provider_payload=p_receipt,verified_at=case when result='successful' then now() end
    where id=tx.id;
  if not found then raise exception 'Payment update missing'; end if;
  if result='successful' then
    unlimited := learner.plan='premium' and learner.premium_until is null;
    starts := greatest(now(),case when learner.plan='premium' then learner.premium_until end,
      (select max(current_period_end) from public.subscriptions where user_id=target_user and status='active'));
    ends := starts + case tx.billing_interval when 'monthly' then interval '1 month' else interval '1 year' end;
    update public.subscriptions set status='active',current_period_start=starts,current_period_end=ends,
      last_payment_transaction_id=tx.id where id=sub.id;
    if not found then raise exception 'Subscription update missing'; end if;
    update public.student_profiles set plan='premium',premium_until=case when unlimited then null else ends end
      where user_id=target_user;
    if not found then raise exception 'Profile update missing'; end if;
  else
    update public.subscriptions set status=case result when 'expired' then 'expired' when 'failed' then 'past_due' else 'pending' end
      where id=sub.id;
  end if;
  return jsonb_build_object('status',result,'premiumUntil',case when unlimited then null else ends end);
end $$;

revoke all on function public.reserve_fapshi_checkout(uuid,text,text), public.settle_fapshi_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.reserve_fapshi_checkout(uuid,text,text), public.settle_fapshi_payment(uuid,jsonb) to service_role;

-- Serialize refresh with settlement. Preserve manual grants and unlimited plans.
create or replace function public.refresh_my_subscription_status()
returns public.student_profiles language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  saved public.student_profiles%rowtype;
  latest timestamptz;
  desired text;
begin
  if uid is null then raise exception 'authentication required'; end if;
  select * into saved from public.student_profiles where user_id=uid for update;
  if not found or (saved.plan='premium' and saved.premium_until is null) then return saved; end if;
  select max(current_period_end) into latest from public.subscriptions
    where user_id=uid and status='active' and current_period_end>now();
  if saved.plan='premium' and saved.premium_until>now() and not exists(
    select 1 from public.subscriptions where user_id=uid and current_period_end=saved.premium_until
  ) then latest:=greatest(latest,saved.premium_until); end if;
  desired:=case when latest is null then 'free' else 'premium' end;
  if saved.plan is distinct from desired or saved.premium_until is distinct from latest then
    update public.student_profiles set plan=desired,premium_until=latest where user_id=uid returning * into saved;
  end if;
  return saved;
end $$;
revoke all on function public.refresh_my_subscription_status() from public,anon;
grant execute on function public.refresh_my_subscription_status() to authenticated;

create index if not exists payment_transactions_subscription_lookup_idx on public.payment_transactions(subscription_id);
