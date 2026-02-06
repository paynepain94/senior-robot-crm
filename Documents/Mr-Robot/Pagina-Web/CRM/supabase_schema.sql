-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Leads Table
create table public.leads (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc', now()) not null,
  nombre text not null,
  telefono text not null,
  plataforma text check (plataforma in ('WA', 'IG')) not null,
  status text check (status in ('Nuevo', 'Cotizado', 'Cita Agendada', 'Finalizado')) default 'Nuevo',
  foto_referencia_url text,
  notas text
);

-- Config Table (for API Key)
create table public.config (
  key text primary key,
  value text not null
);

-- Insert initial Webhook API Key (Change this value!)
insert into public.config (key, value) values ('webhook_api_key', 'cambia_esta_clave_segura_123');

-- RLS Policies (Security)
alter table public.leads enable row level security;

-- Allow read/write only to authenticated users (Dashboard usage)
create policy "Authenticated users can select leads" on public.leads for select to authenticated using (true);
create policy "Authenticated users can update leads" on public.leads for update to authenticated using (true);

-- Note: Webhook ingestion will be handled via server-side code (Service Role or verified insertion),
-- so we don't strictly need an INSERT policy for 'anon' if we don't use the client-side SDK for that.

-- STORAGE SETUP (For Images)
insert into storage.buckets (id, name, public) 
values ('leads-images', 'leads-images', true)
on conflict (id) do nothing;

-- Allow public read access to images
create policy "Public Access" 
on storage.objects for select 
using ( bucket_id = 'leads-images' );

-- Allow authenticated uploads (or Service Role)
create policy "Authenticated Upload" 
on storage.objects for insert 
with check ( bucket_id = 'leads-images' );
