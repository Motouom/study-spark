-- Run with scripts/test-fapshi-db.mjs on an isolated session. No actual account records.
begin;
create temp table student_profiles(user_id uuid primary key,plan text default 'free',premium_until timestamptz);
create temp table subscriptions(like public.subscriptions including defaults including constraints including indexes);
create temp table payment_transactions(like public.payment_transactions including defaults including constraints including indexes);
create function pg_temp.fixture_uid() returns uuid language sql as $$select current_setting('test.learner')::uuid$$;
-- MIGRATION
create function pg_temp.fail_activation() returns trigger language plpgsql as $$
begin raise exception 'simulated activation error' using errcode='P7001'; end $$;
do $tests$
declare
  u uuid:=gen_random_uuid();
  tx uuid;
  r jsonb;
  target text;
  paid jsonb;
  old_end timestamptz;
  invalid jsonb;
begin
  perform set_config('test.learner',u::text,true);
  assert pg_temp.reserve_fapshi_checkout(u,'monthly','a')->>'state'='profile_required';
  insert into pg_temp.student_profiles(user_id) values(u);
  r:=pg_temp.reserve_fapshi_checkout(u,'monthly','a');
  tx:=(r#>>'{transaction,id}')::uuid;
  assert r->>'state'='new' and (r#>>'{transaction,amount_xaf}')='1500';
  assert pg_temp.reserve_fapshi_checkout(u,'monthly','b')->>'state'='busy';
  assert (select count(*) from pg_temp.subscriptions)=1;
  paid:=jsonb_build_object('transId','m1','externalId','a','amount',1500,'status','SUCCESSFUL','userId',u);
  foreach invalid in array array['{"externalId":"bad"}','{"amount":1499}','{"currency":"USD"}','{"userId":"bad"}','{"status":"OTHER"}','{"amount":null}']::jsonb[] loop
    begin
      perform pg_temp.settle_fapshi_payment(tx,paid||invalid);
      raise exception 'accepted invalid receipt' using errcode='P7002';
    exception when sqlstate 'P0001' then null; end;
  end loop;
  assert (select status='created' from pg_temp.payment_transactions where id=tx);
  perform pg_temp.settle_fapshi_payment(tx,paid||'{"status":"PENDING"}');
  assert pg_temp.reserve_fapshi_checkout(u,'monthly','b')->>'state'='existing';
  assert pg_temp.settle_fapshi_payment(tx,paid||'{"status":"CREATED"}')->>'status'='pending';
  perform pg_temp.settle_fapshi_payment(tx,paid||'{"status":"FAILED"}');
  assert (select plan='free' from pg_temp.student_profiles where user_id=u);
  foreach target in array array['subscriptions','student_profiles'] loop
    execute format('create trigger simulate before update on pg_temp.%I for each row execute function pg_temp.fail_activation()',target);
    begin
      perform pg_temp.settle_fapshi_payment(tx,paid);
      raise exception 'did not see failure';
    exception when sqlstate 'P7001' then null; end;
    execute format('drop trigger simulate on pg_temp.%I',target);
    assert (select status='failed' and verified_at is null from pg_temp.payment_transactions where id=tx);
    assert (select status='past_due' from pg_temp.subscriptions);
    assert (select plan='free' from pg_temp.student_profiles where user_id=u);
  end loop;
  perform pg_temp.settle_fapshi_payment(tx,paid);
  select premium_until into old_end from pg_temp.student_profiles where user_id=u;
  assert old_end=now()+interval '1 month';
  assert pg_temp.settle_fapshi_payment(tx,paid)->>'alreadyProcessed'='true';
  assert pg_temp.settle_fapshi_payment(tx,paid||'{"status":"FAILED"}')->>'status'='successful';
  assert pg_temp.reserve_fapshi_checkout(u,'yearly','y')->>'state'='active';
  assert (pg_temp.refresh_my_subscription_status()).premium_until=old_end;
  update pg_temp.student_profiles set plan='free',premium_until=null;
  update pg_temp.subscriptions set status='expired';
  r:=pg_temp.reserve_fapshi_checkout(u,'yearly','y');
  assert r#>>'{transaction,amount_xaf}'='12000';
  tx:=(r#>>'{transaction,id}')::uuid;
  paid:=paid||'{"transId":"y1","amount":"12000","externalId":"y"}';
  perform pg_temp.settle_fapshi_payment(tx,paid||'{"status":"EXPIRED"}');
  assert (select status='expired' from pg_temp.payment_transactions where id=tx);
  update pg_temp.student_profiles set plan='premium',premium_until='2032-02-29 12:00Z';
  perform pg_temp.settle_fapshi_payment(tx,paid);
  assert (pg_temp.refresh_my_subscription_status()).premium_until='2033-02-28 12:00Z';
  update pg_temp.student_profiles set premium_until=null;
  assert (pg_temp.refresh_my_subscription_status()).premium_until is null;
end $tests$;
select 'passed' as fapshi_rollback_suite;
rollback;
