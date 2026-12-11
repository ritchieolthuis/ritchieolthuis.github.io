-- Kanaalbeschrijving mag zo lang zijn als je wilt: de limiet van 300 tekens weghalen. Idempotent.
do $$
declare r record;
begin
  for r in
    select conname from pg_constraint
     where conrelid = 'public.bible_channels'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%char_length(description)%'
  loop
    execute format('alter table public.bible_channels drop constraint %I', r.conname);
  end loop;
end $$;

-- Controle (alleen lezen): moet 0 rijen geven
select conname from pg_constraint
 where conrelid = 'public.bible_channels'::regclass and contype = 'c'
   and pg_get_constraintdef(oid) ilike '%char_length(description)%';
