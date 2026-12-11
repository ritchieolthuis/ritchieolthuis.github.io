-- EENMALIG, AL UITGEVOERD op 10-12-2026. NIET opnieuw draaien: daarna zijn 6 rijen bewust weer verwijderd
-- (geen nieuw gelezen verzen, of mogelijk testlezen); opnieuw draaien zet ze terug.
-- Geeft leesdagen terug die door de fout niet zijn opgeslagen (vanaf 21-11-2026). Alleen als er die dag echt
-- verzen als gelezen zijn gemeten (bible_settings 'read-cover', minstens 2 verzen). Verwijdert niets; opnieuw uitvoerbaar.
-- Terugdraaien: delete from public.bible_history where meta->>'backfill' = '2026-12-10';
with cov as (
  select s.user_id u,
         (to_timestamp(d.key::bigint/1000.0) at time zone 'Europe/Amsterdam' + interval '2 hours')::date dag,
         split_part(c.key,':',1) code, split_part(c.key,':',2) ch,
         (x->>0)::int a, (x->>1)::int b
  from public.bible_settings s,
       jsonb_each((s.value::jsonb)->'c') c, jsonb_each(c.value) d, jsonb_array_elements(d.value) x
  where s.key = 'read-cover' and s.value like '{%'
), tot as (
  select u, dag from cov group by 1,2 having sum(b-a+1) >= 2
), best as (
  select distinct on (u, dag) u, dag, code, ch, a, b from cov order by u, dag, (b-a) desc, code, ch
), miss as (
  select b.* from best b join tot t on t.u = b.u and t.dag = b.dag
  where b.dag between date '2026-11-21' and (now() at time zone 'Europe/Amsterdam')::date
    and not exists (select 1 from public.bible_history h
                    where h.user_id = b.u and h.action in ('chapter_read','verse_read')
                      and (h.created_at at time zone 'Europe/Amsterdam')::date = b.dag)
)
insert into public.bible_history (user_id, action, ref, label, meta, created_at)
select m.u, 'verse_read',
       m.code || ':' || m.ch || ':' || m.a || case when m.b > m.a then '-' || m.b else '' end,
       coalesce((select regexp_replace(h.label, ':.*$', '') from public.bible_history h
                 where h.label is not null and (h.ref = m.code || ':' || m.ch or h.ref like m.code || ':' || m.ch || ':%')
                 limit 1), m.code || ' ' || m.ch)
         || ':' || m.a || case when m.b > m.a then '-' || m.b else '' end,
       jsonb_build_object('source','streak','backfill','2026-12-10'),
       least(now(), (m.dag + time '12:00') at time zone 'Europe/Amsterdam')
from miss m
returning left(user_id::text, 8) as gebruiker, created_at::date as dag, ref, label;
