-- Leesactiviteit delen staat standaard aan (nieuwe profielen). Opnieuw uitvoerbaar.
-- De app behandelt een ontbrekende rij of lege waarde al als "aan"; dit zet ook de standaardwaarde in de database.
alter table public.bible_forum_profile alter column share_activity set default true;

-- Optioneel (niet uitvoeren zonder te kijken): leden die het nooit zelf hebben gezet staan nu op uit.
-- Controle, alleen aantallen:
--   select share_activity, count(*) from public.bible_forum_profile group by 1;
-- Wil je ze allemaal aanzetten (wie het bewust uitzette gaat dan ook weer aan, dus liever niet):
--   update public.bible_forum_profile set share_activity = true where share_activity is distinct from true;
