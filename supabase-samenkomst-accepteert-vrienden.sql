-- De Samenkomst (bot-account) accepteert automatisch elk vriendverzoek (2026-11-26). Idempotent.
-- Een vriend = wederzijds volgen in bible_forum_member_follows. Wie De Samenkomst volgt, wordt direct teruggevolgd.
-- 1) Trigger voor nieuwe verzoeken, 2) eenmalig alle bestaande openstaande verzoeken accepteren.

create or replace function public.onk_samenkomst_volgt_terug() returns trigger
language plpgsql security definer set search_path = public as $$
declare org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if new.followee_id = org and new.follower_id <> org then
    insert into public.bible_forum_member_follows (follower_id, followee_id)
    select org, new.follower_id
    where not exists (
      select 1 from public.bible_forum_member_follows f
      where f.follower_id = org and f.followee_id = new.follower_id
    );
  end if;
  return new;
end $$;

drop trigger if exists onk_samenkomst_volgt_terug on public.bible_forum_member_follows;
create trigger onk_samenkomst_volgt_terug
  after insert on public.bible_forum_member_follows
  for each row execute function public.onk_samenkomst_volgt_terug();

-- Bestaande openstaande verzoeken (ze volgen De Samenkomst, De Samenkomst volgt nog niet terug)
insert into public.bible_forum_member_follows (follower_id, followee_id)
select 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid, f.follower_id
from public.bible_forum_member_follows f
where f.followee_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid
  and f.follower_id <> 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid
  and not exists (
    select 1 from public.bible_forum_member_follows g
    where g.follower_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid and g.followee_id = f.follower_id
  );

-- Controle (alleen lezen): aantal wederzijdse vrienden van De Samenkomst en aantal nog openstaand (moet 0 zijn)
select
  (select count(*) from public.bible_forum_member_follows where follower_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7') as volgt,
  (select count(*) from public.bible_forum_member_follows f where f.followee_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'
     and not exists (select 1 from public.bible_forum_member_follows g where g.follower_id = f.followee_id and g.followee_id = f.follower_id)) as openstaand;
