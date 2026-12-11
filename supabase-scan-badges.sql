-- Scan-badges: laat de geschiedenis-actie 'scan' toe (Bijbel scannen). Opnieuw uitvoerbaar.
alter table public.bible_history drop constraint if exists bible_history_action_check;
alter table public.bible_history add constraint bible_history_action_check check (action = any (array['highlight_add','highlight_remove','favorite_add','favorite_remove','chapter_read','verse_read','topic_read','share','parallel_view','scan']));
