-- Back-up van het oude welkomstbericht (verwijderd en uitgezet op 2026-11-18, op verzoek van Ritchie, om het te herschrijven).
-- Het bericht werd automatisch gestuurd door de trigger trg_bible_forum_send_welcome (tabel bible_profiles) via de functie bible_forum_send_welcome.
-- De trigger staat nu UIT. Nieuwe tekst: pas de functie hieronder aan, voer hem uit, en zet daarna de trigger weer aan met:
--   alter table public.bible_profiles enable trigger trg_bible_forum_send_welcome;

CREATE OR REPLACE FUNCTION public.bible_forum_send_welcome()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  bot_id uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if new.user_id = bot_id then
    return new;
  end if;
  if exists (
    select 1 from public.bible_forum_messages m
    where m.sender_id = bot_id and m.recipient_id = new.user_id
      and m.body like 'Welkom bij de online community%'
  ) then
    return new;
  end if;
  insert into public.bible_forum_messages (sender_id, recipient_id, body)
  values (
    bot_id,
    new.user_id,
    'Welkom bij de online community van De Samenkomst! 🙏

Wat fijn dat je meeleest en deel uitmaakt van onze gemeenschap rondom Gods Woord.

Hier op de Tijdlijn kun je:
• Leesvoortgang & mijlpalen volgen: Zie welke hoofdstukken, leesplannen en badges andere broeders en zusters voltooien onder het tabblad ''Voortgang''.
• Vragen stellen & meepraten: In kanalen zoals ''Vragen bij het lezen'', ''Bijbelse onderwerpen'', ''Vers dat me raakte'' en ''Getuigenissen & gebed'' kun je eenvoudig een bericht plaatsen of reageren.
• Verzen & notities delen: Spreekt een vers je aan tijdens het lezen? Deel het direct op de tijdlijn met je eigen gedachte erbij.
• Persoonlijke berichten: Chat 1-op-1 met andere leden via Berichten.

Heb je vragen over het gebruik van de Bijbel of de tijdlijn? Stuur gerust een berichtje terug in deze chat!

Veel zegen en inspiratie bij het lezen van Gods Woord gewenst!

— Team De Samenkomst'
  );
  return new;
end;
$function$;
