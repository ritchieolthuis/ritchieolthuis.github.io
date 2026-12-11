-- Uitnodigingen ook als privé-chatbericht (2026-12-06).
-- De trigger werkt voor zowel personen als kanaalgroepen en is opnieuw uitvoerbaar.
-- De bestaande client rendert {{plan:key|titel}} als de klikbare systeembubbel.

create or replace function public.onk_pg_invite_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  g record;
  body text;
begin
  if new.status <> 'invited' or new.user_id is null or new.invited_by is null
     or new.user_id = new.invited_by then
    return new;
  end if;

  select plan_key, title into g
  from public.bible_plan_groups
  where id = new.group_id;

  if g.plan_key is null then
    return new;
  end if;

  body := '{{plan:' || g.plan_key || '|' || coalesce(g.title, '') || '}}';

  insert into public.bible_forum_messages (sender_id, recipient_id, body)
  select new.invited_by, new.user_id, body
  where not exists (
    select 1
    from public.bible_forum_messages m
    where m.sender_id = new.invited_by
      and m.recipient_id = new.user_id
      and m.body = body
  );

  return new;
end;
$$;

drop trigger if exists onk_pg_invite_message on public.bible_plan_group_members;
create trigger onk_pg_invite_message
  after insert or update of status on public.bible_plan_group_members
  for each row
  when (new.status = 'invited')
  execute function public.onk_pg_invite_message();

revoke all on function public.onk_pg_invite_message() from public, anon, authenticated;

-- Eenmalig herstel voor uitnodigingen die al bestonden vóór deze trigger.
insert into public.bible_forum_messages (sender_id, recipient_id, body)
select m.invited_by, m.user_id,
       '{{plan:' || g.plan_key || '|' || coalesce(g.title, '') || '}}'
from public.bible_plan_group_members m
join public.bible_plan_groups g on g.id = m.group_id
where m.status = 'invited'
  and m.invited_by is not null
  and m.user_id <> m.invited_by
  and not exists (
    select 1
    from public.bible_forum_messages x
    where x.sender_id = m.invited_by
      and x.recipient_id = m.user_id
      and x.body = '{{plan:' || g.plan_key || '|' || coalesce(g.title, '') || '}}'
  );
