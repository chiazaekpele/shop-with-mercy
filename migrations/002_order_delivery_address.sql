-- Delivery address the customer enters at checkout.
-- Nullable so orders placed before this column existed stay valid.
alter table public.orders
  add column if not exists delivery_address text;
