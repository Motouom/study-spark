-- Empty, disposable PostgreSQL instance only. No customer data or credentials.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create function auth.uid() returns uuid language sql as $$ select current_setting('test.learner',true)::uuid $$;
create table public.student_profiles(user_id uuid primary key,plan text default 'free',premium_until timestamptz);
create table public.subscriptions(
 id uuid primary key default gen_random_uuid(),user_id uuid not null,billing_interval text not null,amount_xaf integer not null,
 status text not null,current_period_start timestamptz,current_period_end timestamptz,last_payment_transaction_id uuid);
create table public.payment_transactions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null,subscription_id uuid references public.subscriptions,
 amount_xaf integer not null,external_id text unique,provider text default 'fapshi',currency text default 'XAF',
 billing_interval text,provider_transaction_id text unique,checkout_url text,status text default 'created',
 created_at timestamptz default now(),verified_at timestamptz,provider_financial_transaction_id text,provider_payload jsonb default '{}');
grant select,insert,update on all tables in schema public to service_role;
