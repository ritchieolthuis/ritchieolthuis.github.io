-- Livestreams horen niet onder "Artikelen" (ze zijn aankondigingen).
-- Eenmalig uitvoeren in de Supabase SQL Editor. Haalt de 8 livestreams van 2026-10-11 uit bible_articles.
-- Terugzetten kan met het back-upbestand dat naast dit bestand is bewaard
-- (bible_articles-livestreams-2026-10-11.sql).

delete from public.bible_articles
where id in (
  '773fda21-0590-4c52-9100-86eee8540d70',  -- Live stream 150 | Wie gaat tot het licht
  'd87cd708-a11a-423e-ba24-5cd5971610a4',  -- Live stream 148 | Christenen voor Israël EXPOSED
  'f27a3c0c-9ca9-4eac-87a0-f81770b1c8e3',  -- Live stream 144 | De talmoed en de Bijbel
  '77066469-777f-4aae-bf2c-2b06d2593904',  -- Live stream 18 | Jehovah (valse) getuiges
  'b6bda5cb-8857-4f43-ab68-d8f09c5daac7',  -- Live stream 143 | De 5 verbonden
  'f001413b-6c25-4073-a12a-239949144c1f',  -- Live stream 118 | Geloven + belijden = totaalpakket
  '7a9e3684-efc7-485f-851c-cfb729f5761b',  -- Live stream 74 | Calvinisme Exposed
  '747c56ec-c59b-406a-822f-7c3c7d84cdac'   -- Live stream 126 | Romeinen 11, gans Israël zal behouden worden
);
