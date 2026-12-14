-- Categoria dei prodotti del merchandising: felpa, polo, t-shirt, altro.
alter table public.merch_products
  add column if not exists category text not null default 'altro'
  check (category in ('felpa','polo','tshirt','altro'));
