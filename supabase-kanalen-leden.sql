-- Kanalen: lidmaatschap met aanvraag (besluit 2026-11-20). Idempotent.
-- Een lid vraagt aan ("Lid worden" -> "Aangevraagd"); de eigenaar (of beheerder) keurt goed of wijst af.
-- Lidmaatschap geeft geen extra rechten op berichten: dat blijft bepaald door zichtbaarheid en post_mode.

create table if not exists public.bible_channel_members (
  channel_id uuid not null references public.bible_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);
alter table public.bible_channel_members enable row level security;

create or replace function public.onk_channel_owner(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bible_channels c where c.id = cid and (c.owner_id = auth.uid() or public.onk_is_admin()))
$$;

-- Lezen: wie het kanaal ziet, ziet de leden
drop policy if exists onk_members_select on public.bible_channel_members;
create policy onk_members_select on public.bible_channel_members for select to anon, authenticated
  using (public.onk_channel_visible(channel_id));

-- Aanvragen: alleen jezelf, alleen als pending, alleen als je het kanaal ziet
drop policy if exists onk_members_insert on public.bible_channel_members;
create policy onk_members_insert on public.bible_channel_members for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and public.onk_channel_visible(channel_id));

-- Goedkeuren/afwijzen: alleen eigenaar of beheerder
drop policy if exists onk_members_update on public.bible_channel_members;
create policy onk_members_update on public.bible_channel_members for update to authenticated
  using (public.onk_channel_owner(channel_id))
  with check (public.onk_channel_owner(channel_id));

-- Verwijderen: jezelf (annuleren/verlaten) of de eigenaar
drop policy if exists onk_members_delete on public.bible_channel_members;
create policy onk_members_delete on public.bible_channel_members for delete to authenticated
  using (user_id = auth.uid() or public.onk_channel_owner(channel_id));

-- Meld De Samenkomst in de chat wanneer iemand daadwerkelijk lid wordt.
-- Dit werkt zowel voor een directe uitnodiging (insert met status approved)
-- als voor de normale flow pending -> approved.
create or replace function public.onk_channel_member_chat_notice()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  kanaal text;
  marker text;
begin
  if new.user_id is null or new.user_id = org or new.status <> 'approved' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'approved' then
    return new;
  end if;

  select c.name into kanaal from public.bible_channels c where c.id = new.channel_id;
  if kanaal is null then return new; end if;

  marker := '[[channel-member:' || new.channel_id::text || ':' || new.user_id::text || ']]';
  if not exists (
    select 1 from public.bible_forum_messages m
     where m.sender_id = new.user_id and m.recipient_id = org and m.body = marker
  ) then
    insert into public.bible_forum_messages (sender_id, recipient_id, body)
    values (new.user_id, org, 'Ik ben lid geworden van het kanaal "' || kanaal || '". ' || marker);
  end if;
  return new;
end
$$;

drop trigger if exists onk_channel_member_chat_notice on public.bible_channel_members;
create trigger onk_channel_member_chat_notice
after insert or update of status on public.bible_channel_members
for each row execute function public.onk_channel_member_chat_notice();

-- Eenmalig herstel voor bestaande goedgekeurde leden. Idempotent door dezelfde marker.
do $$
declare
  m record;
  org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  marker text;
begin
  for m in
    select cm.channel_id, cm.user_id, c.name
      from public.bible_channel_members cm
      join public.bible_channels c on c.id = cm.channel_id
     where cm.status = 'approved' and cm.user_id <> org
  loop
    marker := '[[channel-member:' || m.channel_id::text || ':' || m.user_id::text || ']]';
    if not exists (
      select 1 from public.bible_forum_messages x
       where x.sender_id = m.user_id and x.recipient_id = org and x.body = marker
    ) then
      insert into public.bible_forum_messages (sender_id, recipient_id, body)
      values (m.user_id, org, 'Ik ben lid geworden van het kanaal "' || m.name || '". ' || marker);
    end if;
  end loop;
end
$$;
