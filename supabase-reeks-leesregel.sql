-- Een leesregel die alleen voor de Bijbelreeks is (meta.source = 'streak') komt niet als bericht in de Gemeenschap.
-- Verwijdert niets, opnieuw uitvoerbaar. Terugdraaien: dezelfde functie zonder de eerste if.
create or replace function public.bible_forum_mirror_history()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  wants boolean;
  kind text;
  recent_exists boolean;
begin
  if coalesce(new.meta->>'source', '') = 'streak' then
    return new;
  end if;

  kind := case new.action
            when 'highlight_add' then 'highlight'
            when 'favorite_add'  then 'favorite'
            when 'chapter_read'  then 'chapter_read'
            when 'verse_read'    then 'verse_read'
            else null
          end;
  if kind is null then
    return new;
  end if;

  select share_activity into wants from public.bible_forum_profile where user_id = new.user_id;
  if not coalesce(wants, true) then
    return new;
  end if;

  -- one activity post per user per ref per kind per day
  select exists(
    select 1 from public.bible_forum_topics
    where author = new.user_id and is_activity = true and activity_kind = kind
      and activity_ref = new.ref
      and created_at >= date_trunc('day', now())
  ) into recent_exists;
  if recent_exists then
    return new;
  end if;

  insert into public.bible_forum_topics
    (author, category_id, title, body, is_activity, activity_kind, activity_ref)
  values
    (new.user_id, null, coalesce(new.label, ''),
     jsonb_build_object('kind', kind, 'ref', new.ref, 'label', new.label),
     true, kind, new.ref);
  return new;
end;
$function$;
