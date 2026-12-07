-- CAF initial schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('校園日常','課業求救','求推薦','心情樹洞','活動情報','閒聊')),
  title text not null check (char_length(title) between 1 and 90),
  body text not null check (char_length(body) between 1 and 1200),
  author text not null default '匿名同學',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  likes integer not null default 0 check (likes >= 0),
  comments integer not null default 0 check (comments >= 0),
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;
drop policy if exists "Anyone can read approved posts" on public.posts;
create policy "Anyone can read approved posts" on public.posts for select using (status = 'approved');
drop policy if exists "Anyone can submit posts for review" on public.posts;
create policy "Anyone can submit posts for review" on public.posts for insert to anon, authenticated
  with check (status = 'pending' and author = '匿名同學');

-- Do not grant public update/delete permissions. Review pending posts in Supabase Table Editor.
grant select on public.posts to anon, authenticated;
grant insert (category,title,body,author,status) on public.posts to anon, authenticated;

create index if not exists posts_approved_created_at_idx on public.posts (created_at desc) where status = 'approved';
