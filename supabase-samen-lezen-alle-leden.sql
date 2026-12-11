-- Samen lezen: uitnodigen mag nu naar elk account op De Bijbel (niet alleen vrienden).
-- Toegepast op 2026-12-09 als migratie samen_lezen_alle_leden. Vervangt alleen de voorwaarde
-- "bible_is_friend(u)" in onk_pg_invite door: bestaat in bible_profiles en is niet het account De Samenkomst.
do $m$
declare d text; o text := 'if u <> me and public.bible_is_friend(u) then allu := allu || u; end if;';
  n text := 'if u <> me and u <> ''c5de1da8-aa8e-47ae-b51c-76d44651a9e7''::uuid and exists (select 1 from public.bible_profiles bp where bp.user_id = u) then allu := allu || u; end if;';
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid=p.pronamespace
   where s.nspname='public' and p.proname='onk_pg_invite' and p.pronargs=5;
  if d is null or position(o in d)=0 then raise exception 'onk_pg_invite niet zoals verwacht'; end if;
  execute replace(d, o, n);
end $m$;

-- Toegepast op 2026-12-09 (migratie samen_lezen_uitgenodigden_prive): in onk_pg_members zijn uitgenodigden
-- (status invited) alleen zichtbaar voor degene die ze uitnodigde (invited_by = auth.uid()). Geaccepteerde leden en hun
-- voortgang blijven zichtbaar voor alle geaccepteerde leden. Migratie samen_lezen_invited_telling_prive: de teller
-- "invited" in onk_pg_invite telt alleen eigen uitnodigingen.
-- where m.group_id in (select id from mine) and (m.status = 'accepted' or (m.status = 'invited' and m.invited_by = auth.uid()))
