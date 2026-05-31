-- Feature: payment tracking on documents
alter table public.documents
  add column if not exists paid_amount  numeric(12,2) default 0,
  add column if not exists paid_at      timestamptz   default null,
  add column if not exists payment_method text         default null;

-- Feature: Stripe / PayPal links on profiles
alter table public.profiles
  add column if not exists stripe_payment_link text default null,
  add column if not exists paypal_email         text default null,
  add column if not exists paypal_me_link       text default null;
