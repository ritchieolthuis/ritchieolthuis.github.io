-- Verwijdert de 200 nagemaakte forum-artikelen (supabase-artikelen-forum.sql). De Artikelen-pagina toont de
-- forumdiscussies nu rechtstreeks van het forum (forum-topics.php), dus deze rijen zijn niet meer nodig.
-- Eigen artikelen blijven staan: alleen rijen met {{forum:<nummer>}} in de tekst worden verwijderd.
-- Uitvoeren in Supabase > SQL Editor (project vodswfyhlwvhhkqewtap).
delete from public.bible_articles where body like '%{{forum:%';

-- Controle (alleen lezen): moet 0 geven.
-- select count(*) from public.bible_articles where body like '%{{forum:%';
