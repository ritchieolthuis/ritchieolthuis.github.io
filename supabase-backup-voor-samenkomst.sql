-- Kopie van alle Bijbel Online-data vóór de eerste login met De Samenkomst.
-- Alleen kopiëren: er wordt niets gewijzigd of verwijderd. Opnieuw uitvoeren mag.
-- De kopie staat in een apart schema dat de website niet kan lezen.
create schema if not exists backup_sso;
revoke all on schema backup_sso from public, anon, authenticated;
do $$
declare t record;
begin
  for t in
    select 'public' as s, tablename as n from pg_tables
     where schemaname = 'public' and (tablename like 'bible\_%' or tablename = 'shared_notes')
    union all select 'auth', 'users' union all select 'auth', 'identities'
  loop
    execute format('create table if not exists backup_sso.%I as table %I.%I', t.s || '_' || t.n, t.s, t.n);
    execute format('alter table backup_sso.%I enable row level security', t.s || '_' || t.n);
  end loop;
end $$;
select count(*) as tabellen_gekopieerd from pg_tables where schemaname = 'backup_sso';
