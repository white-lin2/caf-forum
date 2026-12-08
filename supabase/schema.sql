-- CAF schema: moderated anonymous campus forum.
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
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
drop policy if exists "Admins can read own admin membership" on public.admin_users;
create policy "Admins can read own admin membership" on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_caf_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_caf_admin() from public;
grant execute on function public.is_caf_admin() to anon, authenticated;

drop policy if exists "Anyone can read approved posts" on public.posts;
drop policy if exists "Public and admins can read posts" on public.posts;
create policy "Public and admins can read posts" on public.posts for select to anon, authenticated
  using (status = 'approved' or (select public.is_caf_admin()));
drop policy if exists "Anyone can submit posts for review" on public.posts;
create policy "Anyone can submit posts for review" on public.posts for insert to anon, authenticated
  with check (status = 'pending' and author = '匿名同學');
drop policy if exists "Admins can review posts" on public.posts;
create policy "Admins can review posts" on public.posts for update to authenticated
  using ((select public.is_caf_admin())) with check ((select public.is_caf_admin()));
grant select on public.posts to anon, authenticated;
grant insert (category,title,body,author,status) on public.posts to anon, authenticated;
grant update (status) on public.posts to authenticated;

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  author text not null default '匿名同學' check (author = '匿名同學'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.post_comments enable row level security;
revoke all on public.post_comments from anon, authenticated;
grant select on public.post_comments to anon, authenticated;
grant insert (post_id,body,author,status) on public.post_comments to anon, authenticated;
grant update (status) on public.post_comments to authenticated;
drop policy if exists "Public and admins can read comments" on public.post_comments;
create policy "Public and admins can read comments" on public.post_comments for select to anon, authenticated
  using (status = 'approved' or (select public.is_caf_admin()));
drop policy if exists "Anyone can submit comments for review" on public.post_comments;
create policy "Anyone can submit comments for review" on public.post_comments for insert to anon, authenticated
  with check (status = 'pending' and author = '匿名同學' and exists (
    select 1 from public.posts p where p.id = post_id and p.status = 'approved'
  ));
drop policy if exists "Admins can review comments" on public.post_comments;
create policy "Admins can review comments" on public.post_comments for update to authenticated
  using ((select public.is_caf_admin())) with check ((select public.is_caf_admin()));
create index if not exists post_comments_post_created_idx on public.post_comments (post_id,created_at desc);

create or replace function public.refresh_post_comment_count()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare affected_post_id uuid;
begin
  if tg_op = 'DELETE' then affected_post_id := old.post_id;
  else affected_post_id := new.post_id;
  end if;
  update public.posts p set comments = (
    select count(*)::integer from public.post_comments c
    where c.post_id = affected_post_id and c.status = 'approved'
  ) where p.id = affected_post_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.refresh_post_comment_count() from public, anon, authenticated;
drop trigger if exists post_comment_count_trigger on public.post_comments;
create trigger post_comment_count_trigger after insert or update of status or delete
  on public.post_comments for each row execute function public.refresh_post_comment_count();

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('post','comment')),
  target_id uuid not null,
  reason text not null check (reason in ('霸凌或人身攻擊','個人資料或隱私','仇恨或歧視','不實或誤導內容','垃圾訊息','其他')),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  unique (target_type,target_id,reason)
);
alter table public.post_reports enable row level security;
revoke all on public.post_reports from anon, authenticated;
grant insert (target_type,target_id,reason) on public.post_reports to anon, authenticated;
grant select, update (status) on public.post_reports to authenticated;
drop policy if exists "Anyone can submit reports" on public.post_reports;
create policy "Anyone can submit reports" on public.post_reports for insert to anon, authenticated
  with check (status = 'open' and (
    (target_type = 'post' and exists (select 1 from public.posts p where p.id = target_id and p.status = 'approved'))
    or (target_type = 'comment' and exists (select 1 from public.post_comments c where c.id = target_id and c.status = 'approved'))
  ));
drop policy if exists "Admins can read reports" on public.post_reports;
create policy "Admins can read reports" on public.post_reports for select to authenticated
  using ((select public.is_caf_admin()));
drop policy if exists "Admins can process reports" on public.post_reports;
create policy "Admins can process reports" on public.post_reports for update to authenticated
  using ((select public.is_caf_admin())) with check ((select public.is_caf_admin()));
create index if not exists post_reports_open_created_idx on public.post_reports (created_at desc) where status = 'open';
create index if not exists posts_approved_created_at_idx on public.posts (created_at desc) where status = 'approved';
