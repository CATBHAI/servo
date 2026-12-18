-- Servo demo schema. Paste into Supabase > SQL Editor > Run.
create table public.profiles(id uuid primary key references auth.users on delete cascade, full_name text, role text not null default 'user' check (role in ('user','admin')));
create table public.providers(id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles on delete set null, name text not null,
  service text not null check (service in ('plumber','electrician','laundry','repair')), price int not null default 400, rating numeric(2,1) default 0,
  lat double precision default 23.78, lng double precision default 90.40, online boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','suspended','rejected')));
create table public.bookings(id bigint generated always as identity primary key, customer_id uuid not null references public.profiles on delete cascade,
  provider_id uuid not null references public.providers on delete cascade, issue text not null, when_text text not null default 'now',
  status text not null default 'requested' check (status in ('requested','accepted','on the way','completed','declined')), created_at timestamptz default now());

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name) values(new.id, split_part(new.email,'@',1)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create function public.is_admin() returns boolean language sql security definer set search_path=public stable as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;

alter table public.profiles enable row level security;
alter table public.providers enable row level security;
alter table public.bookings enable row level security;

create policy "own profile" on public.profiles for select using (id=auth.uid() or public.is_admin());
create policy "see approved or own providers" on public.providers for select using (status='approved' or user_id=auth.uid() or public.is_admin());
create policy "apply as provider" on public.providers for insert with check (user_id=auth.uid() and status='pending');
create policy "provider edits self" on public.providers for update using (user_id=auth.uid())
  with check (user_id=auth.uid() and status=(select p.status from public.providers p where p.id=providers.id));
create policy "admin all providers" on public.providers for all using (public.is_admin()) with check (public.is_admin());

create policy "customer reads own" on public.bookings for select using (customer_id=auth.uid());
create policy "customer books" on public.bookings for insert with check (customer_id=auth.uid()
  and exists(select 1 from public.providers p where p.id=provider_id and p.status='approved'));
create policy "provider reads jobs" on public.bookings for select using (exists(select 1 from public.providers p where p.id=bookings.provider_id and p.user_id=auth.uid()));
create policy "provider updates jobs" on public.bookings for update using (exists(select 1 from public.providers p where p.id=bookings.provider_id and p.user_id=auth.uid()));
create policy "admin all bookings" on public.bookings for all using (public.is_admin()) with check (public.is_admin());

alter publication supabase_realtime add table public.providers, public.bookings;

-- Demo providers (around Dhaka). Two are pending so the admin has something to approve.
insert into public.providers(name,service,price,rating,lat,lng,online,status) values
 ('Rafiq Hasan','plumber',500,4.9,23.8069,90.3687,true,'approved'),
 ('Nusrat Jahan','electrician',600,4.8,23.7925,90.4078,true,'approved'),
 ('FreshFold Laundry','laundry',250,4.6,23.7461,90.3742,true,'approved'),
 ('Karim Repairs','repair',450,4.7,23.8759,90.3795,true,'approved'),
 ('Imran Plumbing','plumber',450,4.5,23.7662,90.3586,true,'approved'),
 ('Sabbir Ahmed','plumber',400,0,23.78,90.40,false,'pending'),
 ('Mitu Clean','laundry',200,0,23.77,90.41,false,'pending');
