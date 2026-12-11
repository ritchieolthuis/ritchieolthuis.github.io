-- De Bijbel Online: livestreams van het YouTube-kanaal @jesusbootcamp in Aankondigingen.
-- Vervangt supabase-jesusbootcamp-live.sql (die stond op een edge function, niet nodig).
--
-- Eén script, in de SQL Editor in één keer uitvoeren (Run). Opnieuw uitvoerbaar.
--   1. Eenmalig: alle 157 streams (154 t/m 158 behalve 156 die niet op het kanaal staat; 159 is nog niet live) van het kanaal (Live stream 01 t/m 153) die nog ontbreken, als ingesloten video.
--   2. Blijvend: elke 5 minuten het kanaal controleren (pure SQL, geen edge function).
--        - Live en nog niet gemeld  -> aankondiging met knop "Kijk live" (link).
--        - Video insluitbaar (oEmbed 200) -> dezelfde aankondiging wordt de ingesloten video.
--        - Stream staat al als live:<id> (forum-sync) -> niets dubbel.
--      Werkt via pg_net: een verzoek in de ene ronde, het antwoord in de volgende.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Opslag voor de lopende verzoeken (alleen de functie gebruikt deze tabel).
create table if not exists public.bible_jb_sync (
  kind text primary key,          -- 'channel' of 'oembed:<videoId>'
  req_id bigint,                  -- id van het pg_net-verzoek
  updated_at timestamptz not null default now()
);
alter table public.bible_jb_sync enable row level security;  -- geen policies: alleen de functie

-- 1. Eenmalig: alle streams van het kanaal (oud naar nieuw), als ingesloten video. Al gemelde (live:/jb-live:) worden overgeslagen.
-- De datum is de datum van de video op YouTube (datePublished). Stream 153 staat bovenaan.
insert into public.bible_forum_topics (category_id, author, title, body, activity_ref, is_activity, created_at, last_activity_at)
select
  '7fb7b034-389b-464e-af1e-0c2eaba5929c'::uuid,
  'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid,
  v.title,
  jsonb_build_object('v', 1, 'nodes', jsonb_build_array(
    jsonb_build_object('type', 'embed', 'provider', 'youtube', 'id', v.vid))),
  'jb-stream:' || v.vid,
  false,
  d.ts,
  d.ts
from (values
  ('1', 'htraiGx1NNs', 'Live stream 01 | lgbt terroristen | Barbie film | zelfmoord bij een gelovige | onze familie ongered'),
  ('2', 'JaHemJNkQ58', 'Live stream 02 | OSAS | gered door geloof | goede daden | Bijbel lezen!'),
  ('3', 'QWSCTg3xksc', 'Live stream 03 | Oordelen als Christen en goed zijn met God'),
  ('4', 'RfFkquayxqM', 'Live stream 04 | Live stream 104 | Mattheus 7 | de opstanding | Heer Heer | spuitjes en Christenen'),
  ('5', 'rg1qclJo3sk', 'Live stream 05 | Zoek EERST Zijn wil en alles komt goed | wapenuitrusting God''s'),
  ('6', '0dMgKNfgYao', 'Live stream 06 | Stiffnecked people, eigenwijze mensen!'),
  ('7', 'gUvqk4f2l5s', 'Live stream 07 | Over de lijn'),
  ('8', 'Shtx0YBjaQo', 'Live stream 08 | Israel is niet israel'),
  ('9', 'gN8eM2uL2No', 'Live stream 09 | Narcisme en de Bijbel'),
  ('10', 'MuEo0z-BDcg', 'Live stream 10 | Eens Gered altijd gered PART 2'),
  ('11', 'ZsO8DT-4pXA', 'Live stream 11 | pinkstergemeentes charismatische kerken'),
  ('12', '2lr_gzSjBxM', 'Live stream 12 | Jezelf vervloeken'),
  ('13', 'kL-JCuwlTqk', 'Live stream 13 | De nieuwe wereld orde en de Bijbel'),
  ('14', 'tyRsGeA2wOA', 'Live stream 14 | Eindtijd Tijdlijn'),
  ('15', 'HPrNHalpXvg', 'Live stream 15 | De Katholieke kerk'),
  ('16', 'kePPIEPPo_A', 'Live stream 16 | Vrije wil'),
  ('17', 'H9V1T2ypESY', 'Live stream 17 | Leren Incasseren'),
  ('18', '5jO2erwdGPc', 'Live stream 18 | Jehovah (valse) getuiges'),
  ('19', 'l29aTbRqkdc', 'Live stream 19 | Angst'),
  ('20', '0KoByMeFL0k', 'Live stream 20 | Haat & Liefde'),
  ('21', '0etmuJZ8PCE', 'Live stream 21 | Oordeel niet! ... of wel? ... Oordeel zelf'),
  ('22', '0zPGWthLlDk', 'Live stream 22 | Probleem | Reactie | Oplossing (pasen)'),
  ('23', 'V1RFz3Hx3K8', 'Live stream 23 | De menigte'),
  ('24', '77_Mtbv6bdw', 'Live stream 24 | ZIEKTE, GENEZING EN GOD’S WIL'),
  ('25', 'OaVn2QuoCXk', 'Live stream 25 | Een stukje rust in een wereld die vergaat'),
  ('25', 'n8m2FCPsOPI', 'Live stream 25 | Een stukje rust in een wereld die vergaat (deel 2)'),
  ('26', '3DJhOuwqYb0', 'Live stream 26 | Hel'),
  ('27', 'jsutsTysmaM', 'Live stream 27 | Stemmen als Christen en politiek'),
  ('28', 'UNvsE2r8lbQ', 'Live stream 28 | Depressie en midlife crisis'),
  ('29', 'BvsKkcZIubk', 'Live stream 29 | Een andere Jezus'),
  ('30', '2mG1oGBAwrs', 'Live stream 30 | Waarom oordelen Christenen?'),
  ('31', 'PQTGlHfoRCE', 'Live stream 31 | Spiritueel Preppen'),
  ('32', '119QGIQePgA', 'Live stream 32 | Leren schakelen'),
  ('32', 'tDpl8t6aDpU', 'Live stream 32 | Leren schakelen'),
  ('33', 'k3OWfpDpOzg', 'Live stream 33 | LGBTQP een vervroegde straf'),
  ('34', 'sVO96cAQ-dQ', 'Live stream 34 | De Joden hebben Jezus vermoord'),
  ('35', 'nj1Im3NwfzI', 'Live stream 35 | Een veilig gevangenschap'),
  ('36', 'ak0gf-bZAFM', 'Live stream 36 | IN de wereld niet VAN de wereld'),
  ('37', 'D0KHAmoiFrY', 'Live stream 37 | Christen... doe normaal'),
  ('38', 'HN4jGI_9wN4', 'Live stream 38 | De oude man en de nieuwe man'),
  ('39', 'Xt_eMajUbQU', 'Live stream 39 | De Nephilim en de Bijbel (boek van henoch)'),
  ('40', 'oKFiaX5iOfY', 'Live stream 40 | God voorziet'),
  ('41', 'tkEx67pYtNg', 'Live stream 41 | Knoop in de tong (tongentaal)'),
  ('42', 'qCtBMbTsLME', 'Live stream 42 | Waarom gaat het goed met slechte mensen'),
  ('43', 'JE850RIZilI', 'Live stream 43 | De streken van de duivel'),
  ('44', 'D9DSKaYmn-o', 'Live stream 44 | Free 4 all (1)'),
  ('45', 'SVrhcZvRwZ4', 'Live stream 45 | Demonisch Bezeten'),
  ('46', 'bkkF_OOSYFA', 'Live stream 46 | God''s Woord'),
  ('47', 'gDP7khiIJ9s', 'Live stream 47 | De schapen en de geiten'),
  ('48', '4mjtibKmnWw', 'Live stream 48 | Valse Profeten'),
  ('49', 'p2uH-JbjYGA', 'Live stream 49 | Free 4 all (2) | Pastor Anderson | Trouwen | Kinderen | Kleding | Het oude leven'),
  ('50', 'MKYtwlSsNkw', 'Live stream 50 | Geld en de liefde voor geld'),
  ('51', 'A7UyOANx8wc', 'Live stream 51 | Vrouwlijke predikanten en rebellige vrouwen'),
  ('52', 'psEUSNf0aUE', 'Live stream 52 | "Een andere keer"'),
  ('53', 'Dg41hKUkikg', 'Live stream 53 | Free 4 all (3) Evangelisatie'),
  ('54', 'LHAX3P_XOLY', 'Live stream 54 | De arrogantie van Lordship salvation'),
  ('55', 'OQlOsfaSO0A', 'Live stream 55 | Yeshua Tamagotchi ( De namen van God)'),
  ('56', 'u2Y6RZ5pc4I', 'Live stream 56 | Hin doe maar niet (Hindoeïsme exposed)'),
  ('57', 'UiBdg7SGtOs', 'Live stream 57 | Free 4 All (4) | Geweldige ongeplande RESPECTVOLLE discussie over Israel!'),
  ('58', '_f4FXevb1LU', 'Live stream 58 | Is lam of DE Lam (islam exposed)'),
  ('59', '90ImODi-cx4', 'Live stream 59 | De dood overwonnen'),
  ('60', 'GacmyeRSMMU', 'Live stream 60 | Wie is Ishmaël'),
  ('61', 'Ko8KMWou0pw', 'Live stream 61 | Free 4 all (5) kerst en nieuwjaar thema'),
  ('62', 'uqUBsOM3BaA', 'Live stream 62 | Zonder excuus'),
  ('63', 'XwhBsAxKqKg', '🔴 Live stream 63 | Romans Road Verdedigd (Mark van der made exposed)'),
  ('64', 'OksUk1Ms0q4', '🔴 Live stream 64 | De grote verdrukking (reactie op Christelijke Apologeet)'),
  ('65', 'a-9M8InaERo', '🔴 Live stream 65 | Free For All (6)'),
  ('66', '8CUPQoqZ938', '🔴 Live stream 66 | Wie kan je nog vertrouwen, twijfel en verdeling'),
  ('67', '1_03Ker702Q', '🔴 Live stream 67 | Wilco Vos is niet gered (Eens behouden altijd behouden)'),
  ('68', 'm2tjWJUzGe4', '🔴 Live stream 68 | Bestraf ze scherp (de afval)'),
  ('69', '80sFGqxm38o', '🔴 Live stream 69 | Free 4 all (7)'),
  ('70', '7L0a8gT7FQ8', '🔴 Live stream 70 | Wie is de anti christ en Nero'),
  ('71', 'jryVcoD6qyU', '🔴 Live stream 71 | Steun aan de natie Israël, Waar ben je mee bezig?'),
  ('72', 'VMmzJuhF6qs', '🔴 Live stream 72 | Een gezelschap van dwazen'),
  ('73', 'MJaOJJsSA2o', '🔴 Live stream 73 | Free 4 All (8)'),
  ('74', 'Y6eCjz-LhQQ', '🔴 Live stream 74 | Calvinisme Exposed'),
  ('75', 'i04D20FFUdA', '🔴 Live stream 75 | Werk je redding uit'),
  ('76', '7_teW0syG14', '🔴 Live stream 76 | Comfort Zone Christen'),
  ('77', 'q5gt44Gu_7E', '🔴 Live stream 77 | Free 4 all (9) Pasen| Isa kriens | David Vos | Geloof & werken | kabbalah | Islam'),
  ('78', 'sG0RnUful7E', '🔴 Live stream 78 | Ja? Heeft God gezegd? (Chris verhagen de σκληροτράχηλος)'),
  ('79', 'SgQejoKqB1E', '🔴 Live stream 79 | Dode zee rollen en dode Bijbels'),
  ('80', 'tr8OV5qAkX0', '🔴 Live stream 80 | Is wilke Stuij verworpen'),
  ('81', 'byeFdMWNPD8', '🔴 Live stream 81 | FREE 4 ALL (10) | Paus | Johan Toet | Need God | Poppencast | Spilling the faith'),
  ('82', '9GYIE7M44C8', '🔴 Live stream 82 | FRUSTREER ZIJN GENADE NIET!'),
  ('83', 'wr8eegWDxCo', '🔴 Live stream 83 | DE GEEST VAN INFILTRATIE (pinksteren, charismatisch)'),
  ('84', 'abKP4cUgMLA', '🔴 Live stream 84 | De New age en de Bijbel'),
  ('85', 'Wgn284iLlKQ', '🔴 Live stream 85 | Free (4) alll Sessie 11'),
  ('86', 'dst5gmccQ-k', '🔴 Live stream 86 | De eersten zullen de laatsten zijn'),
  ('87', 'Wr4cOktBoxE', '🔴 Live stream 87 | ISRAEL SPECIAL: DE BELOFTE'),
  ('88', '9h1ONEdVde8', '🔴 Live stream 88 | Mormoonse Mormels'),
  ('89', 'eF79_i_bWC4', '🔴 Live stream 89 | Free (4) All, Sessie 12'),
  ('90', 'jtrB8ipeJqA', '🔴 Live stream 90 | Tijdelijk VS Eeuwig'),
  ('91', '1kxP6oZ8mGk', '🔴 Live stream 91 | Leren evangeliseren 2.0'),
  ('92', 'CpS6bQfExE8', '🔴 Live stream 92 | Het gevecht met God'),
  ('93', 'tMZ1H5q9NvA', '🔴 Live stream 93 | Free (4) All, Sessie 13'),
  ('94', 'bBzZ3zqCkGI', '🔴 Live stream 94 | De man met vele hoeden'),
  ('95', 'OUA_uySWTsk', '🔴 Live stream 95 | Met blindheid geslagen'),
  ('96', 'iqeYAk6jB6s', '🔴 Live stream 96 | Bijbelse vloeken'),
  ('97', 'bt-4VUAt8yI', '🔴 Live stream 97 | Free 4 All (14)'),
  ('98', 'qOFBz9ckYIE', '🔴 Live stream 98 | Wanneer het geld faalt | (a)sociaal krediet score'),
  ('99', 'hqfqZV7JMyg', '🔴 Live stream 99 | De bekering in jip en janneke taal'),
  ('100', '5HMtkHGsQvY', '🔴 Live stream 100 | De schokkende waarheid over Jezus’ 2e komst'),
  ('101', 'suLXbPNUWos', '🔴 Live stream 101 | Free 4 All (15)'),
  ('102', 'XQsTlsURIEU', '🔴 Live stream 102 | De liefde voor de leugen'),
  ('103', 'jZE5HRW2Thw', '🔴 Live stream 103 | Vurige fabeltjes in de hel'),
  ('104', 'cBXRv7Vuf6Y', '🔴 Live stream 104 | Kabbalah Christen'),
  ('105', 'yhAj5vSvFx8', '🔴 Live stream 105 | Free 4 All (16)'),
  ('107', 'z__MhZ7KfCg', '🔴 Live stream 107 | Vijanden van het kruis (David de Vos)'),
  ('108', 'TKKGp9K5yzo', '🔴 Live stream 108 | Fout, Superfout, Hyperfout (calvinisme & arminianisme)'),
  ('109', 'YRwaG9ElTCE', '🔴 Live stream 109 | Free 4 All (17)'),
  ('110', 'KbECGLy_Et0', '🔴 Live stream 110 | Noodpakket voor de ziel'),
  ('111', 'vkNux3qKwEc', '🔴 Live stream 111 | Wat zou Jezus doen?'),
  ('112', 'sgBf6YMmDEg', '🔴 Live stream 112 | Laat kerst niet los!'),
  ('113', '9Y-uCemfAaA', '🔴 Live stream 113 | Free 4 All (18)'),
  ('114', '3zBHCuWcujE', '🔴 Live stream 114 | Volharden in dwaasheid (Elbert Pogosjan)'),
  ('115', 'GfEIf1mS3BE', '🔴 Live stream 115 | Het gevaar van de afwijzing'),
  ('116', 'dx6F3bSyjhg', '🔴 Live stream 116 | Bedelingenleer is valsleer (dispensationalism)'),
  ('117', 'hm9W9V4UbeY', '🔴 Live stream 117 | Free 4 All (19)'),
  ('118', 'S5iEGIUh3S0', '🔴 Live stream 118 | Geloven + belijden = totaalpakket'),
  ('119', 'nUYAfDnnykw', '🔴 Live stream 119 | De Samenkomst, The Assembling'),
  ('120', 'GMGJelCeMlI', '🔴 Live stream 120 | De sekte en de kerk'),
  ('121', 'RrQ4KRRLTUY', '🔴 Live stream 121 | Free 4 All (20)'),
  ('122', 'u2iRDkAPZKg', '🔴 Live stream 122 | De vruchten van bedelingenleer'),
  ('123', 'vylyNcI3itU', '🔴 Live stream 123 | Dus.. Wie houdt je tegen?'),
  ('124', 'D5D_9ErSzu4', '🔴 Live stream 124 | De universele kerk'),
  ('125', 'MKvlSi10RLs', '🔴 Live stream 125 | Free 4 All (21)'),
  ('126', 'jApDttLH540', '🔴 Live stream 126 | Romeinen 11, gans Israël zal behouden worden'),
  ('127', '7wxO02vLezQ', '🔴 Live stream 127 | Van pasen tot paashaas'),
  ('128', 'u1nuaLROCyo', '🔴 Live stream 128 | Het einde van de wereld'),
  ('129', 'hdeG2a1oqAE', '🔴 Live stream 129 | Free 4 All (22)'),
  ('130', 'EIn4VZpPbUs', '🔴 Live stream 130 | Preterisme is (achter)lijk'),
  ('131', 'o4fIhROee5A', '🔴 Live stream 131 | Wat is waarheid'),
  ('132', 'bd9Sr5C8jOg', '🔴 Live stream 132 | Vrijmetselarij en de Bijbel'),
  ('133', 'GmBUeQxSWbA', '🔴 Live stream 133 | Free 4 All (23)'),
  ('134', '_-SUBR0bSCQ', '🔴 Live stream 134 | ZOMBIE-MODUS UIT!'),
  ('135', 'FBHjMzUGAcs', '🔴 Live stream 135 | Israël als brute beesten'),
  ('136', 'HgzA3uc_6KE', '🔴 Live stream 136 | Een kind of discipel'),
  ('137', 'gnyYozkvhA8', '🔴 Live stream 137 | Free 4 All (24)'),
  ('138', 'YqjMPdUMki8', '🔴 Live stream 138 | VRUCHTINSPECTIE: De joden in Matteus'),
  ('139', 'DLe-inUzjM0', '🔴 Live stream 139 | De Wannabe Apologeet'),
  ('140', 'tOdUa883Dlw', '🔴 Live stream 140 | Wat gebeurt er na de dood'),
  ('141', 'o7FTosuVbgw', '🔴 Live stream 141 | Free 4 All (25)'),
  ('142', 'E9ETaIL3KjQ', '🔴 Live stream 142 | De Verdrukkingsheiligen (Tribulation saints)'),
  ('143', 'VhHZixmThCQ', '🔴 Live stream 143 | De 5 verbonden'),
  ('144', '3TV1cTHGGu4', '🔴 Live stream 144 | De talmoed en de Bijbel'),
  ('145', 't1hY3t9oDcc', '🔴 Live stream 145 | Free 4 All (26)'),
  ('146', 'z4oRG4K9XTc', '🔴 Live stream 146 | De weg De waarheid'),
  ('147', 'G0aJMs_cdck', '🔴 Live stream 147 | Spotters van de laatste dagen'),
  ('148', 'rh6Kawi1H9M', '🔴 Live stream 148 | Christenen voor Israël EXPOSED'),
  ('149', 'zVCmfr8RXPg', '🔴 Live stream 149 | Free 4 All (27)'),
  ('150', 'kQHJyeMpg9g', '🔴 Live stream 150 | Wie gaat tot het licht'),
  ('151', '9AabkfuCqWM', '🔴 Live stream 151 | Satan , een idee of een persoon'),
  ('153', 'z-ytW1b4cIc', '🔴 Live stream 153 | Free 4 All (28)'),
  ('154', 'wg4fHiRYgjo', '🔴 Live stream 154 | De Sabbat'),
  ('155', 'j8M8HRR4tpY', '🔴 Live stream 155 | Evangelisatie, wat wel, wat niet'),
  ('157', 'I9zZ8BivnB4', '🔴 Live stream 157 | Free 4 All (29)'),
  ('158', 'j1B0dYUOwjI', '🔴 Live stream 158 | Hoe herken je infiltratie')
) as v(nr, vid, title)
join (values
  ('htraiGx1NNs', timestamptz '2023-07-24T00:05:29-07:00'),
  ('JaHemJNkQ58', timestamptz '2023-07-30T12:19:32-07:00'),
  ('QWSCTg3xksc', timestamptz '2023-08-13T22:35:51-07:00'),
  ('RfFkquayxqM', timestamptz '2023-09-03T23:46:38-07:00'),
  ('rg1qclJo3sk', timestamptz '2023-09-11T00:04:04-07:00'),
  ('0dMgKNfgYao', timestamptz '2023-09-17T23:36:33-07:00'),
  ('gUvqk4f2l5s', timestamptz '2023-10-01T23:41:18-07:00'),
  ('Shtx0YBjaQo', timestamptz '2023-11-06T00:05:19-08:00'),
  ('gN8eM2uL2No', timestamptz '2023-12-24T23:42:09-08:00'),
  ('MuEo0z-BDcg', timestamptz '2024-01-08T01:10:47-08:00'),
  ('ZsO8DT-4pXA', timestamptz '2024-01-14T23:57:59-08:00'),
  ('2lr_gzSjBxM', timestamptz '2024-01-21T23:31:35-08:00'),
  ('kL-JCuwlTqk', timestamptz '2024-01-29T00:18:47-08:00'),
  ('tyRsGeA2wOA', timestamptz '2024-02-04T12:10:00-08:00'),
  ('HPrNHalpXvg', timestamptz '2024-02-11T12:07:35-08:00'),
  ('kePPIEPPo_A', timestamptz '2024-02-18T23:30:44-08:00'),
  ('H9V1T2ypESY', timestamptz '2024-02-26T00:11:58-08:00'),
  ('5jO2erwdGPc', timestamptz '2024-03-03T13:07:05-08:00'),
  ('l29aTbRqkdc', timestamptz '2024-03-11T01:41:41-07:00'),
  ('0KoByMeFL0k', timestamptz '2024-03-18T00:33:51-07:00'),
  ('0etmuJZ8PCE', timestamptz '2024-03-25T01:03:54-07:00'),
  ('0zPGWthLlDk', timestamptz '2024-03-31T23:43:36-07:00'),
  ('V1RFz3Hx3K8', timestamptz '2024-04-08T00:11:47-07:00'),
  ('77_Mtbv6bdw', timestamptz '2024-04-15T00:00:34-07:00'),
  ('OaVn2QuoCXk', timestamptz '2024-04-21T23:26:25-07:00'),
  ('n8m2FCPsOPI', timestamptz '2024-04-22T00:12:08-07:00'),
  ('3DJhOuwqYb0', timestamptz '2024-04-29T00:35:18-07:00'),
  ('jsutsTysmaM', timestamptz '2024-05-06T00:06:40-07:00'),
  ('UNvsE2r8lbQ', timestamptz '2024-05-13T00:12:49-07:00'),
  ('BvsKkcZIubk', timestamptz '2024-05-19T23:26:01-07:00'),
  ('2mG1oGBAwrs', timestamptz '2024-05-26T23:54:46-07:00'),
  ('PQTGlHfoRCE', timestamptz '2024-06-03T00:07:51-07:00'),
  ('119QGIQePgA', timestamptz '2024-06-09T23:07:02-07:00'),
  ('tDpl8t6aDpU', timestamptz '2024-06-09T11:23:04-07:00'),
  ('k3OWfpDpOzg', timestamptz '2024-06-17T00:22:29-07:00'),
  ('sVO96cAQ-dQ', timestamptz '2024-06-23T23:38:28-07:00'),
  ('nj1Im3NwfzI', timestamptz '2024-06-30T23:26:38-07:00'),
  ('ak0gf-bZAFM', timestamptz '2024-07-07T23:29:19-07:00'),
  ('D0KHAmoiFrY', timestamptz '2024-07-14T23:57:09-07:00'),
  ('HN4jGI_9wN4', timestamptz '2024-07-21T12:06:10-07:00'),
  ('Xt_eMajUbQU', timestamptz '2024-07-29T00:24:21-07:00'),
  ('oKFiaX5iOfY', timestamptz '2024-08-05T01:28:17-07:00'),
  ('tkEx67pYtNg', timestamptz '2024-08-12T00:18:01-07:00'),
  ('qCtBMbTsLME', timestamptz '2024-08-19T00:03:27-07:00'),
  ('JE850RIZilI', timestamptz '2024-08-25T23:41:51-07:00'),
  ('D9DSKaYmn-o', timestamptz '2024-09-02T00:31:58-07:00'),
  ('SVrhcZvRwZ4', timestamptz '2024-09-09T00:04:30-07:00'),
  ('bkkF_OOSYFA', timestamptz '2024-09-15T23:45:08-07:00'),
  ('gDP7khiIJ9s', timestamptz '2024-09-22T23:55:29-07:00'),
  ('4mjtibKmnWw', timestamptz '2024-09-30T01:01:51-07:00'),
  ('p2uH-JbjYGA', timestamptz '2024-10-06T12:12:44-07:00'),
  ('MKYtwlSsNkw', timestamptz '2024-10-13T23:56:00-07:00'),
  ('A7UyOANx8wc', timestamptz '2024-10-20T23:57:12-07:00'),
  ('psEUSNf0aUE', timestamptz '2024-10-28T01:13:40-07:00'),
  ('Dg41hKUkikg', timestamptz '2024-11-03T12:20:37-08:00'),
  ('LHAX3P_XOLY', timestamptz '2024-11-10T23:50:58-08:00'),
  ('OQlOsfaSO0A', timestamptz '2024-11-17T23:28:16-08:00'),
  ('u2Y6RZ5pc4I', timestamptz '2024-11-25T00:13:10-08:00'),
  ('UiBdg7SGtOs', timestamptz '2024-12-01T12:41:12-08:00'),
  ('_f4FXevb1LU', timestamptz '2024-12-08T12:09:47-08:00'),
  ('90ImODi-cx4', timestamptz '2024-12-15T23:46:20-08:00'),
  ('GacmyeRSMMU', timestamptz '2024-12-22T23:37:28-08:00'),
  ('Ko8KMWou0pw', timestamptz '2024-12-30T00:08:34-08:00'),
  ('uqUBsOM3BaA', timestamptz '2025-01-05T23:51:19-08:00'),
  ('XwhBsAxKqKg', timestamptz '2025-01-12T12:24:08-08:00'),
  ('OksUk1Ms0q4', timestamptz '2025-01-19T12:47:07-08:00'),
  ('a-9M8InaERo', timestamptz '2025-01-26T12:08:48-08:00'),
  ('8CUPQoqZ938', timestamptz '2025-02-02T12:15:25-08:00'),
  ('1_03Ker702Q', timestamptz '2025-02-09T13:12:29-08:00'),
  ('m2tjWJUzGe4', timestamptz '2025-02-16T12:16:24-08:00'),
  ('80sFGqxm38o', timestamptz '2025-02-23T12:17:49-08:00'),
  ('7L0a8gT7FQ8', timestamptz '2025-03-02T12:21:28-08:00'),
  ('jryVcoD6qyU', timestamptz '2025-03-09T13:14:36-07:00'),
  ('VMmzJuhF6qs', timestamptz '2025-03-17T01:47:54-07:00'),
  ('MJaOJJsSA2o', timestamptz '2025-03-23T13:15:39-07:00'),
  ('Y6eCjz-LhQQ', timestamptz '2025-03-30T12:32:11-07:00'),
  ('i04D20FFUdA', timestamptz '2025-04-06T12:13:06-07:00'),
  ('7_teW0syG14', timestamptz '2025-04-13T23:59:28-07:00'),
  ('q5gt44Gu_7E', timestamptz '2025-04-20T12:16:44-07:00'),
  ('sG0RnUful7E', timestamptz '2025-04-28T00:05:23-07:00'),
  ('SgQejoKqB1E', timestamptz '2025-05-04T12:09:02-07:00'),
  ('tr8OV5qAkX0', timestamptz '2025-05-11T12:32:57-07:00'),
  ('byeFdMWNPD8', timestamptz '2025-05-18T12:19:23-07:00'),
  ('9GYIE7M44C8', timestamptz '2025-05-25T12:12:24-07:00'),
  ('wr8eegWDxCo', timestamptz '2025-06-01T12:13:21-07:00'),
  ('abKP4cUgMLA', timestamptz '2025-06-08T12:18:31-07:00'),
  ('Wgn284iLlKQ', timestamptz '2025-06-15T12:16:44-07:00'),
  ('dst5gmccQ-k', timestamptz '2025-06-23T00:15:41-07:00'),
  ('Wr4cOktBoxE', timestamptz '2025-06-29T12:39:02-07:00'),
  ('9h1ONEdVde8', timestamptz '2025-07-06T12:11:19-07:00'),
  ('eF79_i_bWC4', timestamptz '2025-07-13T12:21:20-07:00'),
  ('jtrB8ipeJqA', timestamptz '2025-07-20T12:12:41-07:00'),
  ('1kxP6oZ8mGk', timestamptz '2025-07-27T12:34:40-07:00'),
  ('CpS6bQfExE8', timestamptz '2025-08-03T12:10:16-07:00'),
  ('tMZ1H5q9NvA', timestamptz '2025-08-11T00:07:21-07:00'),
  ('bBzZ3zqCkGI', timestamptz '2025-08-17T12:13:40-07:00'),
  ('OUA_uySWTsk', timestamptz '2025-08-24T12:28:27-07:00'),
  ('iqeYAk6jB6s', timestamptz '2025-09-01T00:54:49-07:00'),
  ('bt-4VUAt8yI', timestamptz '2025-09-07T12:10:53-07:00'),
  ('qOFBz9ckYIE', timestamptz '2025-09-15T00:17:58-07:00'),
  ('hqfqZV7JMyg', timestamptz '2025-09-22T00:02:49-07:00'),
  ('5HMtkHGsQvY', timestamptz '2025-09-29T00:04:36-07:00'),
  ('suLXbPNUWos', timestamptz '2025-10-05T12:08:13-07:00'),
  ('XQsTlsURIEU', timestamptz '2025-10-12T12:06:48-07:00'),
  ('jZE5HRW2Thw', timestamptz '2025-10-19T12:06:24-07:00'),
  ('cBXRv7Vuf6Y', timestamptz '2025-10-27T01:09:07-07:00'),
  ('yhAj5vSvFx8', timestamptz '2025-11-02T12:07:11-08:00'),
  ('z__MhZ7KfCg', timestamptz '2025-11-16T12:23:50-08:00'),
  ('TKKGp9K5yzo', timestamptz '2025-11-23T12:15:34-08:00'),
  ('YRwaG9ElTCE', timestamptz '2025-11-30T12:08:32-08:00'),
  ('KbECGLy_Et0', timestamptz '2025-12-08T01:18:01-08:00'),
  ('vkNux3qKwEc', timestamptz '2025-12-14T12:08:22-08:00'),
  ('sgBf6YMmDEg', timestamptz '2025-12-22T00:17:39-08:00'),
  ('9Y-uCemfAaA', timestamptz '2025-12-28T12:11:53-08:00'),
  ('3zBHCuWcujE', timestamptz '2026-01-04T12:20:20-08:00'),
  ('GfEIf1mS3BE', timestamptz '2026-01-12T01:39:21-08:00'),
  ('dx6F3bSyjhg', timestamptz '2026-01-18T12:07:30-08:00'),
  ('hm9W9V4UbeY', timestamptz '2026-01-25T12:09:22-08:00'),
  ('S5iEGIUh3S0', timestamptz '2026-02-02T00:37:32-08:00'),
  ('nUYAfDnnykw', timestamptz '2026-02-09T01:33:41-08:00'),
  ('GMGJelCeMlI', timestamptz '2026-02-15T12:10:27-08:00'),
  ('RrQ4KRRLTUY', timestamptz '2026-02-22T12:06:24-08:00'),
  ('u2iRDkAPZKg', timestamptz '2026-03-01T12:33:13-08:00'),
  ('vylyNcI3itU', timestamptz '2026-03-09T01:22:59-07:00'),
  ('D5D_9ErSzu4', timestamptz '2026-03-16T01:24:47-07:00'),
  ('MKvlSi10RLs', timestamptz '2026-03-22T13:08:13-07:00'),
  ('jApDttLH540', timestamptz '2026-03-29T12:46:40-07:00'),
  ('7wxO02vLezQ', timestamptz '2026-04-06T00:09:06-07:00'),
  ('u1nuaLROCyo', timestamptz '2026-04-12T12:20:34-07:00'),
  ('hdeG2a1oqAE', timestamptz '2026-04-19T12:05:47-07:00'),
  ('EIn4VZpPbUs', timestamptz '2026-04-27T00:13:25-07:00'),
  ('o4fIhROee5A', timestamptz '2026-05-03T12:10:34-07:00'),
  ('bd9Sr5C8jOg', timestamptz '2026-05-17T12:55:16-07:00'),
  ('GmBUeQxSWbA', timestamptz '2026-05-24T12:12:04-07:00'),
  ('_-SUBR0bSCQ', timestamptz '2026-05-31T12:06:38-07:00'),
  ('FBHjMzUGAcs', timestamptz '2026-06-07T12:18:56-07:00'),
  ('HgzA3uc_6KE', timestamptz '2026-06-14T12:37:06-07:00'),
  ('gnyYozkvhA8', timestamptz '2026-06-21T12:12:05-07:00'),
  ('YqjMPdUMki8', timestamptz '2026-06-28T12:50:22-07:00'),
  ('DLe-inUzjM0', timestamptz '2026-07-05T12:43:53-07:00'),
  ('tOdUa883Dlw', timestamptz '2026-07-12T12:38:26-07:00'),
  ('o7FTosuVbgw', timestamptz '2026-07-19T12:13:04-07:00'),
  ('E9ETaIL3KjQ', timestamptz '2026-07-26T12:25:10-07:00'),
  ('VhHZixmThCQ', timestamptz '2026-08-02T12:28:23-07:00'),
  ('3TV1cTHGGu4', timestamptz '2026-08-09T12:30:14-07:00'),
  ('t1hY3t9oDcc', timestamptz '2026-08-16T12:10:10-07:00'),
  ('z4oRG4K9XTc', timestamptz '2026-08-24T00:20:07-07:00'),
  ('G0aJMs_cdck', timestamptz '2026-08-30T12:13:30-07:00'),
  ('rh6Kawi1H9M', timestamptz '2026-09-06T12:17:30-07:00'),
  ('zVCmfr8RXPg', timestamptz '2026-09-13T12:12:43-07:00'),
  ('kQHJyeMpg9g', timestamptz '2026-09-20T12:17:23-07:00'),
  ('9AabkfuCqWM', timestamptz '2026-09-27T12:35:31-07:00'),
  ('z-ytW1b4cIc', timestamptz '2026-10-04T12:08:52-07:00'),
  ('wg4fHiRYgjo', timestamptz '2026-10-18T20:26:58Z'),
  ('j8M8HRR4tpY', timestamptz '2026-10-25T21:36:01Z'),
  ('I9zZ8BivnB4', timestamptz '2026-11-15T20:55:14Z'),
  ('j1B0dYUOwjI', timestamptz '2026-11-22T21:34:01Z')
) as d(vid, ts) on d.vid = v.vid
where not exists (
  select 1 from public.bible_forum_topics t
  where t.category_id = '7fb7b034-389b-464e-af1e-0c2eaba5929c'::uuid
    and t.activity_ref in ('live:' || v.vid, 'jb-live:' || v.vid, 'jb-stream:' || v.vid)
)
order by v.nr::int;

-- 1b. Datums zetten op bestaande jb-live-rijen (van een vorige run). Herhaalbaar.
update public.bible_forum_topics t
set created_at = d.ts, last_activity_at = d.ts
from (values
  ('htraiGx1NNs', timestamptz '2023-07-24T00:05:29-07:00'),
  ('JaHemJNkQ58', timestamptz '2023-07-30T12:19:32-07:00'),
  ('QWSCTg3xksc', timestamptz '2023-08-13T22:35:51-07:00'),
  ('RfFkquayxqM', timestamptz '2023-09-03T23:46:38-07:00'),
  ('rg1qclJo3sk', timestamptz '2023-09-11T00:04:04-07:00'),
  ('0dMgKNfgYao', timestamptz '2023-09-17T23:36:33-07:00'),
  ('gUvqk4f2l5s', timestamptz '2023-10-01T23:41:18-07:00'),
  ('Shtx0YBjaQo', timestamptz '2023-11-06T00:05:19-08:00'),
  ('gN8eM2uL2No', timestamptz '2023-12-24T23:42:09-08:00'),
  ('MuEo0z-BDcg', timestamptz '2024-01-08T01:10:47-08:00'),
  ('ZsO8DT-4pXA', timestamptz '2024-01-14T23:57:59-08:00'),
  ('2lr_gzSjBxM', timestamptz '2024-01-21T23:31:35-08:00'),
  ('kL-JCuwlTqk', timestamptz '2024-01-29T00:18:47-08:00'),
  ('tyRsGeA2wOA', timestamptz '2024-02-04T12:10:00-08:00'),
  ('HPrNHalpXvg', timestamptz '2024-02-11T12:07:35-08:00'),
  ('kePPIEPPo_A', timestamptz '2024-02-18T23:30:44-08:00'),
  ('H9V1T2ypESY', timestamptz '2024-02-26T00:11:58-08:00'),
  ('5jO2erwdGPc', timestamptz '2024-03-03T13:07:05-08:00'),
  ('l29aTbRqkdc', timestamptz '2024-03-11T01:41:41-07:00'),
  ('0KoByMeFL0k', timestamptz '2024-03-18T00:33:51-07:00'),
  ('0etmuJZ8PCE', timestamptz '2024-03-25T01:03:54-07:00'),
  ('0zPGWthLlDk', timestamptz '2024-03-31T23:43:36-07:00'),
  ('V1RFz3Hx3K8', timestamptz '2024-04-08T00:11:47-07:00'),
  ('77_Mtbv6bdw', timestamptz '2024-04-15T00:00:34-07:00'),
  ('OaVn2QuoCXk', timestamptz '2024-04-21T23:26:25-07:00'),
  ('n8m2FCPsOPI', timestamptz '2024-04-22T00:12:08-07:00'),
  ('3DJhOuwqYb0', timestamptz '2024-04-29T00:35:18-07:00'),
  ('jsutsTysmaM', timestamptz '2024-05-06T00:06:40-07:00'),
  ('UNvsE2r8lbQ', timestamptz '2024-05-13T00:12:49-07:00'),
  ('BvsKkcZIubk', timestamptz '2024-05-19T23:26:01-07:00'),
  ('2mG1oGBAwrs', timestamptz '2024-05-26T23:54:46-07:00'),
  ('PQTGlHfoRCE', timestamptz '2024-06-03T00:07:51-07:00'),
  ('119QGIQePgA', timestamptz '2024-06-09T23:07:02-07:00'),
  ('tDpl8t6aDpU', timestamptz '2024-06-09T11:23:04-07:00'),
  ('k3OWfpDpOzg', timestamptz '2024-06-17T00:22:29-07:00'),
  ('sVO96cAQ-dQ', timestamptz '2024-06-23T23:38:28-07:00'),
  ('nj1Im3NwfzI', timestamptz '2024-06-30T23:26:38-07:00'),
  ('ak0gf-bZAFM', timestamptz '2024-07-07T23:29:19-07:00'),
  ('D0KHAmoiFrY', timestamptz '2024-07-14T23:57:09-07:00'),
  ('HN4jGI_9wN4', timestamptz '2024-07-21T12:06:10-07:00'),
  ('Xt_eMajUbQU', timestamptz '2024-07-29T00:24:21-07:00'),
  ('oKFiaX5iOfY', timestamptz '2024-08-05T01:28:17-07:00'),
  ('tkEx67pYtNg', timestamptz '2024-08-12T00:18:01-07:00'),
  ('qCtBMbTsLME', timestamptz '2024-08-19T00:03:27-07:00'),
  ('JE850RIZilI', timestamptz '2024-08-25T23:41:51-07:00'),
  ('D9DSKaYmn-o', timestamptz '2024-09-02T00:31:58-07:00'),
  ('SVrhcZvRwZ4', timestamptz '2024-09-09T00:04:30-07:00'),
  ('bkkF_OOSYFA', timestamptz '2024-09-15T23:45:08-07:00'),
  ('gDP7khiIJ9s', timestamptz '2024-09-22T23:55:29-07:00'),
  ('4mjtibKmnWw', timestamptz '2024-09-30T01:01:51-07:00'),
  ('p2uH-JbjYGA', timestamptz '2024-10-06T12:12:44-07:00'),
  ('MKYtwlSsNkw', timestamptz '2024-10-13T23:56:00-07:00'),
  ('A7UyOANx8wc', timestamptz '2024-10-20T23:57:12-07:00'),
  ('psEUSNf0aUE', timestamptz '2024-10-28T01:13:40-07:00'),
  ('Dg41hKUkikg', timestamptz '2024-11-03T12:20:37-08:00'),
  ('LHAX3P_XOLY', timestamptz '2024-11-10T23:50:58-08:00'),
  ('OQlOsfaSO0A', timestamptz '2024-11-17T23:28:16-08:00'),
  ('u2Y6RZ5pc4I', timestamptz '2024-11-25T00:13:10-08:00'),
  ('UiBdg7SGtOs', timestamptz '2024-12-01T12:41:12-08:00'),
  ('_f4FXevb1LU', timestamptz '2024-12-08T12:09:47-08:00'),
  ('90ImODi-cx4', timestamptz '2024-12-15T23:46:20-08:00'),
  ('GacmyeRSMMU', timestamptz '2024-12-22T23:37:28-08:00'),
  ('Ko8KMWou0pw', timestamptz '2024-12-30T00:08:34-08:00'),
  ('uqUBsOM3BaA', timestamptz '2025-01-05T23:51:19-08:00'),
  ('XwhBsAxKqKg', timestamptz '2025-01-12T12:24:08-08:00'),
  ('OksUk1Ms0q4', timestamptz '2025-01-19T12:47:07-08:00'),
  ('a-9M8InaERo', timestamptz '2025-01-26T12:08:48-08:00'),
  ('8CUPQoqZ938', timestamptz '2025-02-02T12:15:25-08:00'),
  ('1_03Ker702Q', timestamptz '2025-02-09T13:12:29-08:00'),
  ('m2tjWJUzGe4', timestamptz '2025-02-16T12:16:24-08:00'),
  ('80sFGqxm38o', timestamptz '2025-02-23T12:17:49-08:00'),
  ('7L0a8gT7FQ8', timestamptz '2025-03-02T12:21:28-08:00'),
  ('jryVcoD6qyU', timestamptz '2025-03-09T13:14:36-07:00'),
  ('VMmzJuhF6qs', timestamptz '2025-03-17T01:47:54-07:00'),
  ('MJaOJJsSA2o', timestamptz '2025-03-23T13:15:39-07:00'),
  ('Y6eCjz-LhQQ', timestamptz '2025-03-30T12:32:11-07:00'),
  ('i04D20FFUdA', timestamptz '2025-04-06T12:13:06-07:00'),
  ('7_teW0syG14', timestamptz '2025-04-13T23:59:28-07:00'),
  ('q5gt44Gu_7E', timestamptz '2025-04-20T12:16:44-07:00'),
  ('sG0RnUful7E', timestamptz '2025-04-28T00:05:23-07:00'),
  ('SgQejoKqB1E', timestamptz '2025-05-04T12:09:02-07:00'),
  ('tr8OV5qAkX0', timestamptz '2025-05-11T12:32:57-07:00'),
  ('byeFdMWNPD8', timestamptz '2025-05-18T12:19:23-07:00'),
  ('9GYIE7M44C8', timestamptz '2025-05-25T12:12:24-07:00'),
  ('wr8eegWDxCo', timestamptz '2025-06-01T12:13:21-07:00'),
  ('abKP4cUgMLA', timestamptz '2025-06-08T12:18:31-07:00'),
  ('Wgn284iLlKQ', timestamptz '2025-06-15T12:16:44-07:00'),
  ('dst5gmccQ-k', timestamptz '2025-06-23T00:15:41-07:00'),
  ('Wr4cOktBoxE', timestamptz '2025-06-29T12:39:02-07:00'),
  ('9h1ONEdVde8', timestamptz '2025-07-06T12:11:19-07:00'),
  ('eF79_i_bWC4', timestamptz '2025-07-13T12:21:20-07:00'),
  ('jtrB8ipeJqA', timestamptz '2025-07-20T12:12:41-07:00'),
  ('1kxP6oZ8mGk', timestamptz '2025-07-27T12:34:40-07:00'),
  ('CpS6bQfExE8', timestamptz '2025-08-03T12:10:16-07:00'),
  ('tMZ1H5q9NvA', timestamptz '2025-08-11T00:07:21-07:00'),
  ('bBzZ3zqCkGI', timestamptz '2025-08-17T12:13:40-07:00'),
  ('OUA_uySWTsk', timestamptz '2025-08-24T12:28:27-07:00'),
  ('iqeYAk6jB6s', timestamptz '2025-09-01T00:54:49-07:00'),
  ('bt-4VUAt8yI', timestamptz '2025-09-07T12:10:53-07:00'),
  ('qOFBz9ckYIE', timestamptz '2025-09-15T00:17:58-07:00'),
  ('hqfqZV7JMyg', timestamptz '2025-09-22T00:02:49-07:00'),
  ('5HMtkHGsQvY', timestamptz '2025-09-29T00:04:36-07:00'),
  ('suLXbPNUWos', timestamptz '2025-10-05T12:08:13-07:00'),
  ('XQsTlsURIEU', timestamptz '2025-10-12T12:06:48-07:00'),
  ('jZE5HRW2Thw', timestamptz '2025-10-19T12:06:24-07:00'),
  ('cBXRv7Vuf6Y', timestamptz '2025-10-27T01:09:07-07:00'),
  ('yhAj5vSvFx8', timestamptz '2025-11-02T12:07:11-08:00'),
  ('z__MhZ7KfCg', timestamptz '2025-11-16T12:23:50-08:00'),
  ('TKKGp9K5yzo', timestamptz '2025-11-23T12:15:34-08:00'),
  ('YRwaG9ElTCE', timestamptz '2025-11-30T12:08:32-08:00'),
  ('KbECGLy_Et0', timestamptz '2025-12-08T01:18:01-08:00'),
  ('vkNux3qKwEc', timestamptz '2025-12-14T12:08:22-08:00'),
  ('sgBf6YMmDEg', timestamptz '2025-12-22T00:17:39-08:00'),
  ('9Y-uCemfAaA', timestamptz '2025-12-28T12:11:53-08:00'),
  ('3zBHCuWcujE', timestamptz '2026-01-04T12:20:20-08:00'),
  ('GfEIf1mS3BE', timestamptz '2026-01-12T01:39:21-08:00'),
  ('dx6F3bSyjhg', timestamptz '2026-01-18T12:07:30-08:00'),
  ('hm9W9V4UbeY', timestamptz '2026-01-25T12:09:22-08:00'),
  ('S5iEGIUh3S0', timestamptz '2026-02-02T00:37:32-08:00'),
  ('nUYAfDnnykw', timestamptz '2026-02-09T01:33:41-08:00'),
  ('GMGJelCeMlI', timestamptz '2026-02-15T12:10:27-08:00'),
  ('RrQ4KRRLTUY', timestamptz '2026-02-22T12:06:24-08:00'),
  ('u2iRDkAPZKg', timestamptz '2026-03-01T12:33:13-08:00'),
  ('vylyNcI3itU', timestamptz '2026-03-09T01:22:59-07:00'),
  ('D5D_9ErSzu4', timestamptz '2026-03-16T01:24:47-07:00'),
  ('MKvlSi10RLs', timestamptz '2026-03-22T13:08:13-07:00'),
  ('jApDttLH540', timestamptz '2026-03-29T12:46:40-07:00'),
  ('7wxO02vLezQ', timestamptz '2026-04-06T00:09:06-07:00'),
  ('u1nuaLROCyo', timestamptz '2026-04-12T12:20:34-07:00'),
  ('hdeG2a1oqAE', timestamptz '2026-04-19T12:05:47-07:00'),
  ('EIn4VZpPbUs', timestamptz '2026-04-27T00:13:25-07:00'),
  ('o4fIhROee5A', timestamptz '2026-05-03T12:10:34-07:00'),
  ('bd9Sr5C8jOg', timestamptz '2026-05-17T12:55:16-07:00'),
  ('GmBUeQxSWbA', timestamptz '2026-05-24T12:12:04-07:00'),
  ('_-SUBR0bSCQ', timestamptz '2026-05-31T12:06:38-07:00'),
  ('FBHjMzUGAcs', timestamptz '2026-06-07T12:18:56-07:00'),
  ('HgzA3uc_6KE', timestamptz '2026-06-14T12:37:06-07:00'),
  ('gnyYozkvhA8', timestamptz '2026-06-21T12:12:05-07:00'),
  ('YqjMPdUMki8', timestamptz '2026-06-28T12:50:22-07:00'),
  ('DLe-inUzjM0', timestamptz '2026-07-05T12:43:53-07:00'),
  ('tOdUa883Dlw', timestamptz '2026-07-12T12:38:26-07:00'),
  ('o7FTosuVbgw', timestamptz '2026-07-19T12:13:04-07:00'),
  ('E9ETaIL3KjQ', timestamptz '2026-07-26T12:25:10-07:00'),
  ('VhHZixmThCQ', timestamptz '2026-08-02T12:28:23-07:00'),
  ('3TV1cTHGGu4', timestamptz '2026-08-09T12:30:14-07:00'),
  ('t1hY3t9oDcc', timestamptz '2026-08-16T12:10:10-07:00'),
  ('z4oRG4K9XTc', timestamptz '2026-08-24T00:20:07-07:00'),
  ('G0aJMs_cdck', timestamptz '2026-08-30T12:13:30-07:00'),
  ('rh6Kawi1H9M', timestamptz '2026-09-06T12:17:30-07:00'),
  ('zVCmfr8RXPg', timestamptz '2026-09-13T12:12:43-07:00'),
  ('kQHJyeMpg9g', timestamptz '2026-09-20T12:17:23-07:00'),
  ('9AabkfuCqWM', timestamptz '2026-09-27T12:35:31-07:00'),
  ('z-ytW1b4cIc', timestamptz '2026-10-04T12:08:52-07:00'),
  ('wg4fHiRYgjo', timestamptz '2026-10-18T20:26:58Z'),
  ('j8M8HRR4tpY', timestamptz '2026-10-25T21:36:01Z'),
  ('I9zZ8BivnB4', timestamptz '2026-11-15T20:55:14Z'),
  ('j1B0dYUOwjI', timestamptz '2026-11-22T21:34:01Z')
) as d(vid, ts)
where t.activity_ref = 'jb-stream:' || d.vid;

-- 2. Blijvende controle.
create or replace function public.jb_sync_tick()
returns void
language plpgsql
security definer
set search_path = public, net
as $fn$
declare
  cat_id    constant uuid := '7fb7b034-389b-464e-af1e-0c2eaba5929c';  -- Aankondigingen
  author_id constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';  -- De Samenkomst
  ua        constant text := 'Mozilla/5.0 (compatible; de-bijbel-live-sync/1)';
  rid   bigint;
  sc    integer;
  html  text;
  vid   text;
  ttl   text;
  t     record;
begin
  -- a. Antwoord van de vorige kanaal-controle verwerken.
  select req_id into rid from public.bible_jb_sync where kind = 'channel';
  if rid is not null then
    select status_code, content into sc, html from net._http_response where id = rid;
    if found and sc = 200 and html ~ '"isLiveNow":\s*true' then
      vid := substring(html from '<link rel="canonical" href="https://www\.youtube\.com/watch\?v=([A-Za-z0-9_-]{11})"');
      if vid is not null then
        ttl := btrim(regexp_replace(coalesce(substring(html from '<title>(.*?)</title>'), ''), '\s*-\s*YouTube\s*$', ''));
        ttl := replace(replace(replace(ttl, '&amp;', '&'), '&quot;', '"'), '&#39;', '''');
        if ttl = '' then ttl := 'Live'; end if;

        if not exists (
          select 1 from public.bible_forum_topics
          where category_id = cat_id and activity_ref in ('live:' || vid, 'jb-live:' || vid, 'jb-stream:' || vid)
        ) then
          insert into public.bible_forum_topics (category_id, author, title, body, activity_ref, is_activity)
          values (
            cat_id, author_id, ttl,
            jsonb_build_object('v', 1, 'nodes', jsonb_build_array(
              jsonb_build_object('type', 'p', 'text', 'Jesus Bootcamp is nu live op YouTube. Kijk mee.'),
              jsonb_build_object('type', 'link', 'url', 'https://www.youtube.com/watch?v=' || vid,
                                 'label', 'Bekijk de livestream', 'style', 'join'))),
            'jb-live:' || vid, false
          );
        end if;
      end if;
    end if;
  end if;

  -- b. Nieuwe kanaal-controle klaarzetten (antwoord volgt bij de volgende ronde).
  rid := net.http_get(
    url := 'https://www.youtube.com/@jesusbootcamp/live',
    headers := jsonb_build_object('user-agent', ua),
    timeout_milliseconds := 15000
  );
  insert into public.bible_jb_sync (kind, req_id, updated_at) values ('channel', rid, now())
  on conflict (kind) do update set req_id = excluded.req_id, updated_at = now();

  -- c. Aankondigingen met alleen de knop: zodra de video insluitbaar is, wordt het de video.
  for t in
    select id, activity_ref from public.bible_forum_topics
    where category_id = cat_id
      and activity_ref like 'jb-live:%'
      and created_at > now() - interval '7 days'
      and not exists (
        select 1 from jsonb_array_elements(body -> 'nodes') n where n ->> 'type' = 'embed'
      )
  loop
    vid := substring(t.activity_ref from 'jb-live:(.*)$');
    select req_id into rid from public.bible_jb_sync where kind = 'oembed:' || vid;
    if rid is null then
      rid := net.http_get(
        url := 'https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D' || vid,
        headers := jsonb_build_object('user-agent', ua),
        timeout_milliseconds := 15000
      );
      insert into public.bible_jb_sync (kind, req_id, updated_at) values ('oembed:' || vid, rid, now())
      on conflict (kind) do update set req_id = excluded.req_id, updated_at = now();
    else
      select status_code into sc from net._http_response where id = rid;
      if found then
        if sc = 200 then
          update public.bible_forum_topics
          set body = jsonb_build_object('v', 1, 'nodes', jsonb_build_array(
                jsonb_build_object('type', 'embed', 'provider', 'youtube', 'id', vid)))
          where id = t.id;
        else
          -- nog niet insluitbaar: volgende ronde opnieuw vragen
          update public.bible_jb_sync set req_id = null, updated_at = now() where kind = 'oembed:' || vid;
        end if;
      end if;
    end if;
  end loop;
end;
$fn$;

-- Planning: elke 5 minuten. Opnieuw uitvoeren mag: de oude planning wordt eerst weggehaald.
select cron.unschedule(jobid) from cron.job where jobname = 'jb-livestream-sync';
select cron.schedule('jb-livestream-sync', '*/5 * * * *', $$select public.jb_sync_tick();$$);

-- Controle (read-only), na de eerste paar rondes:
-- select jobname, schedule, active from cron.job where jobname = 'jb-livestream-sync';
-- select count(*) from bible_forum_topics where category_id = '7fb7b034-389b-464e-af1e-0c2eaba5929c' and activity_ref like 'jb-live:%';
-- select kind, req_id, updated_at from bible_jb_sync order by updated_at desc;
