# Klaar om te runnen (De Bijbel)

Alles hieronder voer jij uit in **Supabase > SQL Editor > Run**. Elk bestand is opnieuw uitvoerbaar en verwijdert niets.

| Volgorde | Bestand | Waarvoor | Status |
|---|---|---|---|
| 1 | `supabase-buddy-van-de-maand-zonder-org.sql` | Buddy van de maand: De Samenkomst telt niet mee | Gedraaid (controle: true) |
| 2 | `supabase-buddy-ranglijst-zonder-org.sql` | Buddy-ranglijst: De Samenkomst telt niet mee | Gedraaid (controle: true) |
| 3 | `supabase-jesusbootcamp-sync.sql` | Livestreams automatisch elke 5 minuten (pg_cron). Dit lost "update niet automatisch na livestream" op | **Nog te draaien** |

## Controle na het draaien van nummer 3

```sql
select jobname, schedule, active from cron.job where jobname = 'jb-livestream-sync';
```

Verwacht: één rij met schedule `*/5 * * * *` en `active = true`.

## Nog van jou (geen SQL)

- Search Console: sitemaps indienen (Bijbel en 3D), uploadDate opnieuw valideren, dubbele pagina bevestigen.
- Offline pakket testen op je telefoon: download, vliegtuigmodus aan, hoofdstuk openen.
- Foto's sturen voor: tweekoloms/breder op pc, en "foto niet goed".
- Voortgang: beschrijf wat er fout is, of stuur een screenshot.
- Keuzes: community-teller (Melvins forum of Supabase), push-meldingen (ja/nee), score 31.100 of 31.102.
