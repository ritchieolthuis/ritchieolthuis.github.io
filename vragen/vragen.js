/* Tab "Vragen" / "Questions" in het zoekpaneel. PROEF, alleen lokaal.
   Geen AI, geen kosten, geen server: alles gebeurt in de browser. Er worden ALLEEN verzen getoond, geen antwoordtekst.
   Verwijderen: deze map weghalen en het blok ONK-VRAAG aan het einde van bible.js. */
(function(){
'use strict';
var G=typeof window!=='undefined'?window:null;
var klap={},klapNr=0;

function norm(t){return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}

/* Vaste vragen: [vraag NL, vraag EN, sleutelwoorden (elke groep moet voorkomen, | = of), verwijzingen] */
var Q=[
['Wie is God?','Who is God?','god|here','EXO.3.14 EXO.34.6-7 DEU.6.4 PSA.90.2 ISA.45.5-6 JHN.4.24 1JN.4.8 1JN.1.5'],
['Wie is Jezus?','Who is Jesus?','jezus|jesus|christus|christ','JHN.1.1 JHN.1.14 REV.19.13 MAT.16.15-17 JHN.8.58 JHN.14.6 COL.1.15-17 HEB.13.8 REV.1.17-18'],
['Wat deed Jezus?','What did Jesus do?','jezus|jesus|christus|christ;deed|doet|do|did|does|werken|werken|works','MAT.4.17 MAT.4.23 MAT.9.35 MAT.14.14 JHN.2.1-11 JHN.11.43-44 MAT.14.19-21 MAT.26.26-28 JHN.19.30 MAT.28.5-7'],
/* Incarnatie: God en vlees/mens samen verwijzen naar Jezus, niet naar losse woordtreffers. */
['Wie was God in het vlees?','Who was God in the flesh?','god|here|heere|lord;vlees|flesh|mens|man|mens geworden|made flesh','JHN.1.1 JHN.1.14 1TI.3.16 1JN.4.2 COL.2.9 PHP.2.6-8'],
/* waar in de Bijbel: dezelfde vraag over een ander deel (Oude of Nieuwe Testament) krijgt een ander antwoord */
['Wie is Jezus in het Oude Testament?','Who is Jesus in the Old Testament?','jezus|jesus|christus|christ|messias|messiah;oude|oud|old|ot','GEN.3.15 GEN.22.18 GEN.49.10 NUM.21.9 DEU.18.15 PSA.2.7 PSA.22.17 PSA.110.1 ISA.7.14 ISA.9.6 ISA.53.4-5 MIC.5.2 ZEC.9.9 ZEC.12.10 DAN.7.13-14'],
['Wie is Jezus in het Nieuwe Testament?','Who is Jesus in the New Testament?','jezus|jesus|christus|christ;nieuwe|nieuw|new|nt','JHN.1.1 JHN.1.14 MAT.16.15-17 JHN.14.6 COL.1.15-17 HEB.1.1-3 PHP.2.6-11 ACT.4.12 1TI.2.5 REV.1.17-18'],
/* tijdwoorden: straks (toekomst) en vroeger/op aarde (verleden) geven een ander antwoord dan de gewone vraag */
['Wie is Jezus straks?','Who will Jesus be?','jezus|jesus|christus|christ;straks|later|toekomst|eens|uiteindelijk|future|soon|will','JHN.14.2-3 ACT.1.11 1TH.4.16-17 MAT.25.31-32 ACT.17.31 2TI.4.1 REV.19.11-16 REV.11.15 PHP.2.9-11 LUK.1.32-33'],
['Wat gaat Jezus straks doen?','What will Jesus do?','jezus|jesus|christus|christ;straks|later|toekomst|gaat|zal|doen|do|future|soon|will','JHN.14.2-3 ACT.1.11 1TH.4.16-17 MAT.25.31-32 ACT.17.31 2TI.4.1 REV.19.11-16 REV.11.15 PHP.2.9-11 LUK.1.32-33'],
['Wie was Jezus op aarde?','Who was Jesus on earth?','jezus|jesus|christus|christ;was|aarde|vroeger|toen|earth|earlier|then','JHN.1.14 PHP.2.6-8 LUK.2.11 MAT.1.21 MAT.20.28 ROM.5.8 1CO.15.3-4 HEB.4.15'],
['Welke wonderen deed Jezus?','Which miracles did Jesus do?','wonderen|wonder|mirakelen|miracles|miracle|tekenen;jezus|jesus|christus|christ','JHN.2.1-11 JHN.4.46-54 MRK.1.23-26 MAT.8.14-15 MAT.8.2-4 MAT.8.5-13 MAT.8.23-27 MAT.8.28-34 MAT.9.2-8 MAT.9.18-26 MAT.9.27-31 MAT.9.32-33 MAT.12.9-13 MAT.14.15-21 MAT.14.22-33 MAT.15.21-28 MAT.15.32-38 MAT.17.14-18 MAT.17.24-27 MAT.21.18-19 MRK.7.31-37 MRK.8.22-26 MRK.10.46-52 LUK.5.1-11 LUK.7.11-17 LUK.13.10-17 LUK.14.1-4 LUK.17.11-19 LUK.22.50-51 JHN.5.1-9 JHN.9.1-7 JHN.11.38-44 JHN.21.1-6'],
['Wie waren de twaalf apostelen?','Who were the twelve apostles?','apostelen|discipelen|apostles|disciples;twaalf|12|twelve;wie|who|namen|names','MAT.10.2-4 MRK.3.14-19 LUK.6.13-16 ACT.1.13 ACT.1.23-26'],
['Welke gelijkenissen vertelde Jezus?','Which parables did Jesus tell?','gelijkenissen|gelijkenis|parabels|parabel|parables|parable','MAT.13.3-9 MAT.13.24-30 MAT.13.31-32 MAT.13.33 MAT.13.44 MAT.13.45-46 MAT.13.47-50 MAT.18.12-14 MAT.18.23-35 MAT.20.1-16 MAT.21.28-32 MAT.21.33-44 MAT.22.1-14 MAT.25.1-13 MAT.25.14-30 MAT.25.31-46 MRK.4.26-29 LUK.10.25-37 LUK.12.16-21 LUK.15.8-10 LUK.15.11-32 LUK.16.1-13 LUK.16.19-31 LUK.18.1-8 LUK.18.9-14'],
['Wat waren de tien plagen van Egypte?','What were the ten plagues of Egypt?','plagen|plaag|plagues|plague','EXO.7.14-25 EXO.8.1-15 EXO.8.16-19 EXO.8.20-32 EXO.9.1-7 EXO.9.8-12 EXO.9.13-35 EXO.10.1-20 EXO.10.21-29 EXO.11.1-10 EXO.12.29-30'],
['Wat zijn de zaligsprekingen?','What are the Beatitudes?','zaligsprekingen|zaligspreking|beatitudes|zalig|blessed','MAT.5.3-12 LUK.6.20-23'],
['Wat is het grootste gebod?','What is the greatest commandment?','grootste|eerste|belangrijkste|greatest|first|great;gebod|geboden|commandment','MAT.22.34-40 MRK.12.28-31 DEU.6.4-5 LEV.19.18'],
['Wie zijn de twaalf zonen van Jakob?','Who are the twelve sons of Jacob?','zonen|stammen|sons|tribes;jakob|israel|israël|jacob','GEN.29.31-35 GEN.30.1-24 GEN.35.16-18 GEN.35.22-26 GEN.49.1-28 EXO.1.1-5'],
['Wat is de zonde tegen de Heilige Geest?','What is the sin against the Holy Spirit?','zonde|zonden|lastering|lasteren|sin|blasphemy;geest|spirit','MAT.12.31-32 MRK.3.28-30 LUK.12.10'],
['Waar is Jezus begraven?','Where was Jesus buried?','begraven|begrafenis|graf|buried|burial|tomb;jezus|jesus|christus|christ','MAT.27.57-61 MRK.15.42-47 LUK.23.50-56 JHN.19.38-42'],
['Wie zalfde Jezus?','Who anointed Jesus?','zalfde|zalving|gezalfd|zalven|anointed|anointing;jezus|jesus|christus|christ','MAT.26.6-13 MRK.14.3-9 LUK.7.36-50 JHN.12.1-8'],
/* benamingen: elk met verzen waarin die benaming zelf staat of direct verbonden wordt */
['Wie is het Woord?','Who is the Word?','woord|word','JHN.1.1 JHN.1.14 REV.19.13 1JN.1.1 1JN.5.7'],
['Wie is de Zoon van God?','Who is the Son of God?','zoon|son','MAT.3.17 MAT.16.16 JHN.3.16-18 JHN.20.31 HEB.1.1-3 1JN.4.15'],
['Wie is de Zoon des mensen?','Who is the Son of man?','zoon|son;mensen|man','DAN.7.13-14 MAT.16.13-16 MRK.10.45 LUK.19.10 JHN.3.13-14'],
['Wie is het Lam?','Who is the Lamb?','lam|lamb','JHN.1.29 ISA.53.7 ACT.8.32-35 1PE.1.18-19 REV.5.6 REV.5.12'],
['Wie is de goede Herder?','Who is the good Shepherd?','herder|shepherd','JHN.10.11 JHN.10.14 PSA.23.1 HEB.13.20 1PE.5.4'],
['Wie is het Licht?','Who is the Light?','licht|light','JHN.8.12 JHN.1.7-9 JHN.9.5 1JN.1.5'],
['Wie is Immanuël?','Who is Immanuel?','immanuel|emmanuel','ISA.7.14 MAT.1.21-23'],
['Wie is de Vader?','Who is the Father?','vader|father','MAT.6.9 JHN.14.8-11 JHN.17.1-3 1CO.8.6 EPH.4.6'],
['Wie is de Trooster?','Who is the Comforter?','trooster|comforter','JHN.14.16-17 JHN.14.26 JHN.15.26 JHN.16.7'],
['Wie is de Heilige Geest?','Who is the Holy Spirit?','geest|spirit|ghost','JHN.14.16-17 JHN.14.26 JHN.16.13 ACT.2.1-4 ACT.5.3-4 ROM.8.26 1CO.3.16'],
['Wie is Johannes de Doper?','Who is John the Baptist?','johannes|john;doper|baptist','LUK.1.13-17 MAT.3.1-3 JHN.1.6-8 JHN.1.29 MAT.11.11'],
['Wie is Johannes?','Who is John?','johannes|john','MAT.3.1 JHN.1.6 MAT.4.21 JHN.13.23 JHN.21.20-24 LUK.1.13 REV.1.9'],
['Wie is gans Israël?','Who is all Israel?','israel;gans','ROM.11.25 ROM.11.26 ROM.11.27 ROM.11.28 ROM.11.29 EZK.37.21-22 JER.31.35-36 ZEC.12.10 1CO.10.18'],
['Wie is Israël?','Who is Israel?','israel','GEN.32.28 GEN.35.10 EXO.1.7 DEU.7.6 ROM.9.6 ROM.11.1 GAL.3.29'],
['Wie is Abraham?','Who is Abraham?','abraham|abram','GEN.12.1-3 GEN.17.5 ROM.4.3 GAL.3.6-9 HEB.11.8 JAS.2.23'],
['Wie is Mozes?','Who is Moses?','mozes|moses','EXO.2.10 EXO.3.10 NUM.12.3 DEU.34.10 HEB.11.24-26'],
['Wie is David?','Who is David?','david','1SA.16.12-13 1SA.17.45 2SA.7.12-16 ACT.13.22 MAT.1.1'],
['Wie is Paulus?','Who is Paul?','paulus|paul|saulus','ACT.9.3-6 ACT.9.15 ACT.22.3 ROM.1.1 PHP.3.5-7 1TI.1.15'],
['Wie is Petrus?','Who is Peter?','petrus|peter|cefas|kefas|cephas','MAT.4.18-19 MAT.16.18 LUK.22.61-62 JHN.21.15-17 ACT.2.14'],
['Wie is Maria?','Who is Mary?','maria|mary','LUK.1.26-31 LUK.1.38 LUK.1.46-49 JHN.19.25-27 ACT.1.14'],
['Wie is de satan?','Who is satan?','satan|duivel|devil|draak|slang|dragon|serpent','JOB.1.6-7 MAT.4.1 JHN.8.44 2CO.11.14 1PE.5.8 REV.12.9 REV.20.10'],
['Wie is de antichrist?','Who is the antichrist?','antichrist','1JN.2.18 1JN.2.22 1JN.4.3 2JN.1.7 2TH.2.3-4'],
['Wie is de Messias?','Who is the Messiah?','messias|messiah','ISA.9.5-6 ISA.53.5 DAN.9.25 JHN.1.41 JHN.4.25-26'],
['Wat is geloof?','What is faith?','geloof|geloven|faith|believe','HEB.11.1 HEB.11.6 ROM.10.17 EPH.2.8-9 JAS.2.17 MRK.9.23'],
['Wat is liefde?','What is love?','liefde|liefhebben|love','1CO.13.4-7 1JN.4.7-10 JHN.3.16 JHN.13.34-35 ROM.5.8 MAT.22.37-39'],
['Wat is genade?','What is grace?','genade|grace','EPH.2.8-9 ROM.3.23-24 ROM.6.14 2CO.12.9 TIT.2.11-12'],
['Wat is zonde?','What is sin?','zonde|zonden|zondigen|sin|sins','1JN.3.4 ROM.3.23 ROM.6.23 JAS.4.17 ISA.59.2 1JN.1.8-9'],
['Hoe word ik behouden?','How can I be saved?','behouden|zalig|gered|redding|saved|salvation','ACT.16.30-31 ROM.10.9-13 JHN.3.16 EPH.2.8-9 ACT.2.38 JHN.14.6'],
['Hoe krijg ik vergeving?','How can I be forgiven?','vergeving|vergeven|vergeeft|forgive|forgiven|forgiveness','1JN.1.9 PSA.32.5 ISA.1.18 ACT.3.19 EPH.1.7 MAT.6.14-15'],
['Hoe vergeef ik anderen?','How do I forgive others?','vergeef|forgive;hoe|how','MAT.6.14-15 MAT.18.21-22 MAT.18.23-35 LUK.6.37 LUK.17.3-4 EPH.4.32 COL.3.13 MRK.11.25 LUK.23.34 ACT.7.60'],
['Moet ik anderen vergeven?','Must I forgive others?','vergeven|forgive;ander|anderen|iemand|others|someone','MAT.18.21-22 MAT.6.14-15 EPH.4.32 COL.3.13 MRK.11.25'],
['Hoe moet ik bidden?','How should I pray?','bidden|gebed|bid|pray|prayer','MAT.6.5-13 PHP.4.6-7 1TH.5.17 JAS.5.16 LUK.18.1 1JN.5.14'],
['Wat als ik bang ben?','What if I am afraid?','bang|angst|vrees|vrezen|afraid|fear|anxiety','ISA.41.10 PSA.23.4 PSA.56.4 JHN.14.27 2TI.1.7 1JN.4.18'],
['Wat als ik me zorgen maak?','What if I am worried?','zorg|zorgen|bezorgd|stress|piekeren|worry|worried','MAT.6.25-34 PHP.4.6-7 1PE.5.7 PSA.55.23'],
['Wat als ik verdrietig ben?','What if I am sad?','verdriet|verdrietig|rouw|troost|somber|sad|grief|comfort','PSA.34.19 MAT.5.4 MAT.11.28-30 2CO.1.3-4 REV.21.4 PSA.147.3'],
['Wat gebeurt er na de dood?','What happens after death?','dood|sterven|sterf|death|die','JHN.11.25-26 LUK.23.43 PHP.1.21-23 1TH.4.13-17 HEB.9.27 REV.20.12'],
['Wat is de hemel?','What is heaven?','hemel|heaven','JHN.14.2-3 PHP.3.20 REV.21.1-4 MAT.6.19-20 2CO.5.1'],
['Is de hel eeuwig?','Is hell eternal?','hel|hell|poel|gehenna;eeuwig|eeuwige|eeuwigheid|eternal|everlasting|forever|duren|duurt','MAT.25.41 MAT.25.46 MRK.9.43-48 2TH.1.9 JUD.1.6-7 REV.14.10-11 REV.20.10 REV.20.14-15 DAN.12.2'],
['Wat zegt de Bijbel over transgender?','What does the Bible say about transgender?','transgender|transseksueel|transvrouw|transman|transgenders|transseksuelen','GEN.1.27 GEN.5.2 MRK.10.6 MAT.19.4 DEU.22.5 MAT.19.12'],
['Wat is de hel?','What is hell?','hel|hell|bestaat|exist','MAT.10.28 MRK.9.43-48 MAT.25.41 LUK.16.22-24 REV.20.14-15'],
['Wanneer komt Jezus terug?','When will Jesus return?','terug|wederkomst|wederkomen|return|coming;jezus|jesus|christus|christ|hij|wederkomst','MAT.24.36 MAT.24.42-44 ACT.1.11 1TH.4.16-17 1TH.5.2 REV.22.12'],
['Wat is de doop?','What is baptism?','doop|dopen|gedoopt|baptism|baptized','MAT.28.19 MRK.16.16 ACT.2.38 ACT.8.36-38 ROM.6.3-4 1PE.3.21'],
['Wat zegt de Bijbel over geld?','What does the Bible say about money?','geld|rijkdom|rijk|money|riches','1TI.6.9-10 MAT.6.19-21 MAT.6.24 HEB.13.5 PRO.3.9-10 2CO.9.7'],
['Wat zegt de Bijbel over het huwelijk?','What does the Bible say about marriage?','huwelijk|trouwen|getrouwd|marriage|marry','GEN.2.24 MAT.19.4-6 EPH.5.25-33 1CO.7.2 HEB.13.4'],
['Wat zegt de Bijbel over echtscheiding?','What does the Bible say about divorce?','scheiden|scheiding|echtscheiding|divorce','MAL.2.16 MAT.5.31-32 MAT.19.8-9 MRK.10.11-12 1CO.7.10-15'],
['Wat is de sabbat?','What is the sabbath?','sabbat|sabbath','GEN.2.2-3 EXO.20.8-11 ISA.58.13-14 MRK.2.27-28 COL.2.16-17 HEB.4.9'],
['Wat zijn de tien geboden?','What are the ten commandments?','geboden|commandments','EXO.20.1-17 DEU.5.6-21 MAT.22.37-40 JHN.14.15'],
['Waarom is er lijden?','Why is there suffering?','lijden|ellende|pijn|suffering|pain','ROM.8.18 ROM.8.28 JHN.9.1-3 JHN.16.33 JAS.1.2-4 1PE.4.12-13'],
['Wat is het doel van mijn leven?','What is the purpose of my life?','doel|zin|bestemming|purpose|meaning;leven|life|bestaan','ECC.12.13 MIC.6.8 MAT.22.37-39 1CO.10.31 EPH.2.10'],
['Hoe is de wereld ontstaan?','How was the world created?','wereld|aarde|schepping|geschapen|world|earth|creation','GEN.1.1 GEN.1.26-27 JHN.1.3 PSA.33.6 COL.1.16 HEB.11.3'],
['Wat is het evangelie?','What is the gospel?','evangelie|gospel','1CO.15.1-4 ROM.1.16 MRK.1.14-15 JHN.3.16'],
['Wat is de gemeente?','What is the church?','gemeente|kerk|church','MAT.16.18 ACT.2.42-47 1CO.12.12-13 EPH.1.22-23 HEB.10.24-25'],
['Wie is Adam?','Who is Adam?','adam','GEN.2.7 GEN.3.17-19 ROM.5.12 ROM.5.19 1CO.15.22 1CO.15.45'],
['Wie is Noach?','Who is Noah?','noach|noah','GEN.6.8-9 GEN.6.13-14 GEN.7.1 GEN.9.11-13 HEB.11.7 2PE.2.5'],
['Wie is Izak?','Who is Isaac?','izak|isaac','GEN.21.1-3 GEN.22.1-2 GEN.26.2-5 GAL.4.28 HEB.11.17-20'],
['Wie is Jakob?','Who is Jacob?','jakob|jacob','GEN.25.26 GEN.28.12-15 GEN.32.28 GEN.49.1-2 HEB.11.21'],
['Wie is Jozef?','Who is Joseph?','jozef|joseph','GEN.37.3-5 GEN.37.28 GEN.39.2 GEN.41.41 GEN.45.4-8 GEN.50.20'],
['Wie is Elia?','Who is Elijah?','elia|elijah','1KI.17.1 1KI.18.36-39 2KI.2.11 MAL.4.5-6 MAT.17.3 JAS.5.17-18'],
['Wie is Salomo?','Who is Solomon?','salomo|solomon','2SA.12.24 1KI.3.9-12 1KI.6.1 1KI.8.22-23 1KI.11.4'],
['Wie is Daniël?','Who is Daniel?','daniel','DAN.1.8 DAN.2.48 DAN.6.11 DAN.6.23 EZK.14.14'],
['Wie is Jona?','Who is Jonah?','jona|jonah','JON.1.1-3 JON.2.1 JON.2.10 JON.3.1-5 MAT.12.40-41'],
['Wie is Job?','Who is Job?','job','JOB.1.1 JOB.1.21-22 JOB.2.10 JOB.42.10 JAS.5.11'],
['Wat zegt de Bijbel over alcohol?','What does the Bible say about alcohol?','alcohol|drank|drinken|wijn|dronken|dronkenschap|wine|drunk|drinking','EPH.5.18 PRO.20.1 PRO.23.29-33 GAL.5.19-21 1CO.6.10 1TI.5.23'],
['Mag ik liegen?','Is it wrong to lie?','liegen|leugen|leugens|lie|lying','EXO.20.16 LEV.19.11 PRO.12.22 EPH.4.25 COL.3.9'],
['Wat zegt de Bijbel over jaloezie?','What does the Bible say about jealousy?','jaloezie|jaloers|jaloersheid|afgunst|nijd|jealousy|jealous|envy','PRO.14.30 PRO.27.4 1CO.13.4 GAL.5.19-21 JAS.3.14-16'],
['Wat zegt de Bijbel over boosheid?','What does the Bible say about anger?','boos|boosheid|woede|kwaad|toorn|anger|angry','EPH.4.26-27 JAS.1.19-20 PRO.15.1 PRO.29.11 COL.3.8'],
['Wat zegt de Bijbel over hoogmoed?','What does the Bible say about pride?','hoogmoed|trots|hoogmoedig|pride|proud','PRO.16.18 PRO.11.2 JAS.4.6 1PE.5.5-6 PHP.2.3'],
['Hoe voed ik mijn kinderen op?','How should I raise my children?','kinderen|opvoeden|opvoeding|opvoed|voed|children|raise','DEU.6.6-7 PRO.22.6 EPH.6.4 COL.3.21 PRO.13.24'],
['Hoe ga ik om met mijn ouders?','How should I treat my parents?','ouders|parents','EXO.20.12 EPH.6.1-3 COL.3.20 PRO.23.22 1TI.5.4'],
['Hoe ga ik om met vijanden?','How should I treat enemies?','vijanden|vijand|enemies|enemy','MAT.5.43-45 LUK.6.27-28 ROM.12.17-21 PRO.25.21-22'],
['Wat als ik eenzaam ben?','What if I am lonely?','eenzaam|alleen|eenzaamheid|lonely|alone','DEU.31.6 PSA.25.16 PSA.68.7 MAT.28.20 HEB.13.5'],
['Wat als ik moe ben?','What if I am tired?','moe|vermoeid|uitgeput|rust|tired|weary|rest','MAT.11.28-30 ISA.40.29-31 PSA.23.1-3 PSA.127.2'],
['Wat als ik ziek ben?','What if I am sick?','ziek|ziekte|genezing|genezen|sick|healing','JAS.5.14-15 PSA.103.2-3 EXO.15.26 PSA.41.4 2CO.12.9'],
['Wat als ik twijfel?','What if I doubt?','twijfel|twijfelen|twijfels|doubt','MRK.9.24 JAS.1.5-6 MAT.14.31 JHN.20.27-29 JUD.1.22'],
['Wat als ik in verzoeking kom?','What about temptation?','verzoeking|verleiding|temptation|tempted','1CO.10.13 JAS.1.13-15 MAT.26.41 HEB.4.15-16'],
['Hoe krijg ik wijsheid?','How do I get wisdom?','wijsheid|wijs|wisdom|wise','JAS.1.5 PRO.9.10 PRO.2.1-6 PRO.4.7'],
['Wat is hoop?','What is hope?','hoop|hope','ROM.15.13 ROM.8.24-25 HEB.6.19 JER.29.11 1PE.1.3'],
['Hoe krijg ik vrede?','How do I find peace?','vrede|peace','JHN.14.27 PHP.4.6-7 ISA.26.3 ROM.5.1 JHN.16.33'],
['Wat zegt de Bijbel over werk?','What does the Bible say about work?','werk|werken|arbeid|work','COL.3.23 PRO.14.23 2TH.3.10 EPH.4.28 GEN.2.15'],
['Wat zegt de Bijbel over vriendschap?','What does the Bible say about friendship?','vriend|vrienden|vriendschap|friend|friends|friendship','PRO.17.17 PRO.18.24 JHN.15.13 PRO.27.17 ECC.4.9-10'],
['Wat zegt de Bijbel over de armen?','What does the Bible say about the poor?','armen|arme|armoede|poor|poverty','PRO.19.17 DEU.15.11 MAT.25.35-40 GAL.2.10 JAS.2.5'],
['Wat zegt de Bijbel over de overheid?','What does the Bible say about government?','overheid|regering|government|authorities','ROM.13.1-7 1PE.2.13-17 1TI.2.1-2 ACT.5.29 MAT.22.21'],
['Wat zegt de Bijbel over tienden?','What does the Bible say about tithing?','tienden|tiende|tithe|tithing','LEV.27.30 MAL.3.10 MAT.23.23 2CO.9.7 HEB.7.8'],
['Wat zegt de Bijbel over vasten?','What does the Bible say about fasting?','vasten|fasting|fast','MAT.6.16-18 ISA.58.6-7 JOL.2.12 ACT.13.2-3'],
['Wat zegt de Bijbel over gastvrijheid?','What does the Bible say about hospitality?','gastvrijheid|gastvrij|herbergzaamheid|hospitality','HEB.13.2 ROM.12.13 1PE.4.9 1TI.3.2 MAT.25.35 LUK.14.12-14'],
['Wie zijn de engelen?','Who are the angels?','engelen|engel|angels|angel',''],
['Wie zijn de gevallen engelen?','Who are the fallen angels?','gevallen|fallen;engelen|engel|angels|angel',''],
['Wie zijn de demonen?','Who are the demons?','demonen|demon|duivelen|demons|devils',''],
['Wie is Gabriël?','Who is Gabriel?','gabriel',''],
['Wie is Michaël?','Who is Michael?','michael',''],
['Wie is Mattheüs?','Who is Matthew?','mattheus|matteus|matthew',''],
['Wie is Marcus?','Who is Mark?','marcus|markus|mark',''],
['Wie is Lucas?','Who is Luke?','lucas|lukas|luke',''],
['Wat zijn de zeven gemeenten?','What are the seven churches?','zeven|seven;gemeenten|gemeentes|churches',''],
['Wat is de gemeente van Efeze?','What is the church of Ephesus?','gemeente|church;efeze|ephesus',''],
['Wat is de gemeente van Smyrna?','What is the church of Smyrna?','gemeente|church;smyrna',''],
['Wat is de gemeente van Pergamus?','What is the church of Pergamos?','gemeente|church;pergamus|pergamum|pergamos',''],
['Wat is de gemeente van Thyatire?','What is the church of Thyatira?','gemeente|church;thyatire|thyatira',''],
['Wat is de gemeente van Sardis?','What is the church of Sardis?','gemeente|church;sardis',''],
['Wat is de gemeente van Filadelfia?','What is the church of Philadelphia?','gemeente|church;filadelfia|philadelphia',''],
['Wat is de gemeente van Laodicea?','What is the church of Laodicea?','gemeente|church;laodicea|laodicensen|laodiceers|laodiceeers',''],
['Wat is de zondvloed?','What is the flood?','zondvloed|flood',''],
['Wat is de uittocht?','What is the exodus?','uittocht|exodus',''],
['Wat is de kruisiging?','What is the crucifixion?','kruisiging|crucifixion',''],
['Wat is de opstanding?','What is the resurrection?','opstanding|resurrection',''],
['Wat is de hemelvaart?','What is the ascension?','hemelvaart|ascension',''],
['Wat is Pinksteren?','What is Pentecost?','pinksteren|pentecost',''],
['Wat zegt de Bijbel over homoseksualiteit?','What does the Bible say about homosexuality?','homoseksualiteit|homoseksueel|homoseksuelen|homofilie|homofiel|homofielen|homo|homos|lesbisch|lesbienne|lesbian|homosexuality|homosexual|gay',''],
['Mag ik varkensvlees eten?','May I eat pork?','varkensvlees|varken|zwijn|pork',''],
['Wat zegt de Bijbel over zelfmoord?','What does the Bible say about suicide?','zelfmoord|zelfdoding|suicide',''],
['Wat als ik depressief ben?','What if I am depressed?','depressief|depressie|somber|depressed|depression',''],
['Wat als iemand is overleden?','What if someone has died?','overleden|gestorven|rouw|died|grief;vader|moeder|iemand|kind|man|vrouw|broer|zus|vriend|opa|oma|rouw|grief|someone|father|mother',''],
['Wat zegt de Bijbel over verslaving?','What does the Bible say about addiction?','verslaving|verslaafd|addiction|addicted',''],
['Is Jezus God?','Is Jesus God?','jezus|jesus|christus;god',''],
['Wat zegt de Bijbel over Vader, Zoon en Heilige Geest?','What does the Bible say about Father, Son and Holy Spirit?','drie|eenheid|drieeenheid|trinity',''],
['Wat is de opname?','What is the rapture?','opname|rapture',''],
['Mag een vrouw preken?','May a woman preach?','vrouw|vrouwen|woman|women;preken|prediken|spreken|leren|preach|teach',''],
['Wie was de eerste moordenaar?','Who was the first murderer?','eerste|first;moordenaar|moord|murderer|murder',''],
['Hoe oud werd Methusalem?','How old was Methuselah?','methusalem|methuselah|methusala',''],
['Waar werd Jezus geboren?','Where was Jesus born?','jezus|jesus|christus;geboren|born',''],
['Waarom is er kwaad?','Why is there evil?','kwaad|evil',''],
['Wie schreef de Psalmen?','Who wrote the Psalms?','psalmen|psalms;schreef|geschreven|schrijver|wrote',''],
['Hoeveel apostelen waren er?','How many apostles were there?','hoeveel|many;apostelen|apostles',''],
['Wat is het avondmaal?','What is the Lord\'s supper?','avondmaal|nachtmaal|communion',''],
['Wat zegt de Bijbel over spreken in talen?','What does the Bible say about tongues?','tongen|tongentaal|talen|tongues',''],
['Wat zegt de Bijbel over genezing?','What does the Bible say about healing?','genezing|healing',''],
['Wat zegt de Bijbel over uitverkiezing?','What does the Bible say about election?','uitverkiezing|voorbestemming|predestinatie|election|predestination',''],
['Wat zegt de Bijbel over het ongeboren leven?','What does the Bible say about the unborn?','abortus|abortion|ongeboren',''],
['Mag ik een tatoeage?','May I get a tattoo?','tatoeage|tatoeages|tattoo|tattoos',''],
['Wat zegt de Bijbel over seks en overspel?','What does the Bible say about sex and adultery?','seks|sex|samenwonen|hoererij|overspel|ontucht|porno|pornografie',''],
['Wat zegt de Bijbel over oorlog?','What does the Bible say about war?','oorlog|war',''],
['Wat zegt de Bijbel over de doodstraf?','What does the Bible say about the death penalty?','doodstraf',''],
['Wat is het duizendjarig rijk?','What is the millennium?','duizendjarig|millennium|vrederijk',''],
['Wat zegt de Bijbel over de eindtijd?','What does the Bible say about the end times?','eindtijd',''],
['Wat is bekering?','What is repentance?','bekering|repentance',''],
['Wat zegt de Bijbel over aanbidding?','What does the Bible say about worship?','aanbidding|aanbidden|worship',''],
['Wat zijn de gaven van de Geest?','What are the spiritual gifts?','geestesgaven|gaven',''],
['Wat zegt de Bijbel over roken en drugs?','What does the Bible say about smoking and drugs?','roken|drugs|smoking',''],
['Wie is Judas?','Who is Judas?','judas|iskariot|iscariot','MAT.10.4 JHN.6.70-71 JHN.12.4-6 LUK.22.3-4 JHN.13.2 JHN.13.27 MAT.26.14-16 JHN.17.12 MAT.27.3-5 ACT.1.16-20'],
['Heeft Judas Jezus verraden?','Did Judas betray Jesus?','judas|iskariot|iscariot;verraden|verraad|verraadde|verried|verrader|betray|betrayed|betrayal','MAT.26.14-16 MAT.26.47-50 LUK.22.47-48 JHN.18.2-5 MAT.27.3-4 ACT.1.16'],
['Wat zei Jezus over Judas?','What did Jesus say about Judas?','judas|iskariot|iscariot;zei|zegt|zeide|said|say','JHN.6.70-71 MAT.26.21-25 JHN.13.18-27 JHN.17.12 LUK.22.48'],
['Wanneer voer de satan in Judas?','When did Satan enter Judas?','judas|iskariot|iscariot;duivel|satan|devil','LUK.22.3-4 JHN.13.2 JHN.13.27 JHN.6.70-71'],
['Wie verraadde Jezus?','Who betrayed Jesus?','jezus|jesus;verraden|verraad|verraadde|verried|betray|betrayed','MAT.26.14-16 MAT.26.47-50 JHN.13.21-27 JHN.18.2-5 MAT.27.3-4'],
['Waarom moest Jezus sterven?','Why did Jesus have to die?','jezus|jesus|christus|christ;sterven|stierf|gestorven|kruis|die|died|cross','ISA.53.4-6 JHN.3.14-17 ROM.5.6-8 1CO.15.3 1PE.2.24 1PE.3.18'],
['Wat is de vrucht van de Geest?','What is the fruit of the Spirit?','vrucht|fruit;geest|spirit','GAL.5.22-23 JHN.15.4-5 EPH.5.9'],
['Wat is wedergeboorte?','What does born again mean?','wedergeboorte|wedergeboren|born;wedergeboorte|wedergeboren|again','JHN.3.3-8 2CO.5.17 TIT.3.5 1PE.1.23']
];

/* Woorden uit een vraag die niets zeggen over het onderwerp */
var STOP={};('wie wat waar wanneer waarom hoe welke welk is zijn was waren ben bent de het een en of in op aan van voor met om over uit bij naar door dat die dit deze er ik je jij u hij zij we wij ze mij me mijn jouw zijn haar ons onze hun moet moeten mag mogen kan kunnen kun wil willen zal zullen zou worden word wordt werd heeft hebben heb gaat gaan doe doen gebeurde gebeuren happens happened als dan ook nog meer else more wel niet geen te zo bijbel zegt zeggen staat god\'s ging voer kwam moest moesten ga om mee omgaan omga deal precies eigenlijk nou toch iets iemand '+
'who what where when why how which is are was were am the a an and or in on to of for with about from by at that this these i you he she we they me my your his her our their should must may can could will would be become becomes has have had go do does if then also not no bible says say something someone really').split(' ').forEach(function(w){STOP[w]=1;});

/* Hedendaagse woorden -> woorden uit de Statenvertaling en KJV */
var SYN={
gans:['gans','geheel'],heel:['heel','geheel','gans'],alle:['alle','gans','geheel'],
bang:['vrees','vrezen','vreest'],angst:['vrees','vrezen','verschrikt'],
verdrietig:['bedroefd','droefheid','treuren'],verdriet:['droefheid','bedroefd'],
blij:['blijdschap','verblijd','vreugde'],boos:['toorn','toornig'],boosheid:['toorn','toornigheid'],
geld:['geld','mammon','geldgierigheid','rijkdom'],trouwen:['trouwen','huwelijk','vrouw'],huwelijk:['huwelijk','bruiloft'],
vergeving:['vergeving','vergeven','vergeeft'],vergeven:['vergeven','vergeeft','vergeving'],
redding:['zaligheid','zalig','behouden'],gered:['zalig','behouden','verlost'],
liefde:['liefde','liefhebben','liefheeft','lief'],geloof:['geloof','geloven','gelooft'],
bidden:['bidden','gebed','bidt'],zorgen:['bezorgd','bekommernis'],ziek:['ziek','krankheid','genezen'],
genezing:['genezen','genezing','krankheid'],hoop:['hoop','hopen','verwachting'],
dronken:['dronken','wijn','dronkenschap'],alcohol:['dronken','dronkenschap','dronkaard','wijn'],jaloezie:['nijd','nijdigheid','jaloersheid','ijverzucht','benijden'],
liegen:['leugen','liegen','leugenaar'],stelen:['stelen','dief'],trots:['hoogmoed','hovaardij'],
kinderen:['kinderen','kind'],ouders:['ouders','vader','moeder'],vriend:['vriend','vrienden'],
jaloers:['nijd','jaloersheid','ijverzucht'],eenzaam:['eenzaam','verlaten'],moe:['vermoeid','moede','rust'],
wijsheid:['wijsheid','wijs'],vrede:['vrede'],kracht:['kracht','sterkte'],troost:['troost','vertroost'],
anxiety:['fear','afraid','careful'],worried:['careful','care','thought'],sad:['sorrow','sorrowful','mourn'],
love:['love','loveth','charity'],forgiveness:['forgive','forgiven','forgiveness'],faith:['faith','believe','believeth']
};

function content(q){return norm(q).split(' ').filter(function(w){return w.length>1&&!STOP[w];});}

/* Hoe goed past een vaste vraag bij wat getypt is? 0 = niet */
function curatedScore(item,q){
  var nq=norm(q),w=nq.split(' '),title=Math.max(norm(item[0])===nq?1000:0,norm(item[1])===nq?1000:0);
  if(title)return title;
  var groups=item[2].split(';'),hit=0;
  for(var i=0;i<groups.length;i++){
    var alts=groups[i].split('|');
    if(!w.some(function(x){return alts.indexOf(x)>=0;}))return 0;
    hit++;
  }
  /* inhoudswoorden die de vaste vraag niet kent, maken hem minder passend */
  var known=(item[0]+' '+item[1]+' '+item[2]).split(/[;|]/).join(' '),k=norm(known).split(' ');
  var extra=content(q).filter(function(x){return k.indexOf(x)<0&&!/^(heeft|hebben|gedaan|doet|doen|deed|did|does|done|have|has|alle|all|bijbel|bible|zijn|waren|were|are|koning|king|profeet|prophet|apostel|apostle|wanneer|waar|waarom|hoe|wat|welke|wie|ben|bent|wordt|worden|word|iemand|mensen|je|jij|elke|elk|iedere|when|why|how|what|which|who|someone|people)$/.test(x);}).length;
  if(extra>0)return 0;
  var first=w[0],t0=norm(item[0]).split(' ')[0],t1=norm(item[1]).split(' ')[0];
  return hit*10+((first===t0||first===t1)?2:0);
}
var STERK=[
[/\b(avondmaal|nachtmaal|communion)\b/,'Wat is het avondmaal?'],
[/\b(tongen|tongentaal|talen|tongues)\b/,'Wat zegt de Bijbel over spreken in talen?'],
[/\b(genezing|healing)\b/,'Wat zegt de Bijbel over genezing?'],
[/\b(uitverkiezing|voorbestemming|predestinatie|election|predestination)\b/,'Wat zegt de Bijbel over uitverkiezing?'],
[/\b(abortus|abortion|ongeboren)\b/,'Wat zegt de Bijbel over het ongeboren leven?'],
[/\b(tatoeage|tatoeages|tattoo|tattoos)\b/,'Mag ik een tatoeage?'],
[/\b(seks|sex|samenwonen|hoererij|overspel|ontucht|porno|pornografie)\b/,'Wat zegt de Bijbel over seks en overspel?'],
[/\b(oorlog|war)\b/,'Wat zegt de Bijbel over oorlog?'],
[/\b(doodstraf)\b/,'Wat zegt de Bijbel over de doodstraf?'],
[/\b(duizendjarig|millennium|vrederijk)\b/,'Wat is het duizendjarig rijk?'],
[/\b(eindtijd)\b/,'Wat zegt de Bijbel over de eindtijd?'],
[/\b(bekering|repentance)\b/,'Wat is bekering?'],
[/\b(aanbidding|aanbidden|worship)\b/,'Wat zegt de Bijbel over aanbidding?'],
[/\b(geestesgaven|gaven)\b/,'Wat zijn de gaven van de Geest?'],
[/\b(roken|drugs|smoking)\b/,'Wat zegt de Bijbel over roken en drugs?'],
[/\b(opname|rapture)\b/,'Wat is de opname?'],
[/\b(homoseksualiteit|homoseksueel|homoseksuelen|homofiel|homofielen|homo|homos|lesbisch|lesbienne|lesbian|gay)\b/,'Wat zegt de Bijbel over homoseksualiteit?'],
[/\b(zelfmoord|zelfdoding|suicide)\b/,'Wat zegt de Bijbel over zelfmoord?'],
[/\b(depressief|depressie)\b/,'Wat als ik depressief ben?'],
[/\b(varkensvlees|pork)\b/,'Mag ik varkensvlees eten?'],
[/\b(drie eenheid|drieeenheid|trinity)\b/,'Wat zegt de Bijbel over Vader, Zoon en Heilige Geest?'],
[/\b(verslaving|verslaafd)\b/,'Wat zegt de Bijbel over verslaving?'],
[/\b(overleden|rouw)\b/,'Wat als iemand is overleden?'],
[/\b(echtscheiding)\b/,'Wat zegt de Bijbel over echtscheiding?'],
[/\b(tienden)\b/,'Wat zegt de Bijbel over tienden?'],
[/\b(sabbat|sabbath)\b/,'Wat is de sabbat?'],
[/\b(doop|dopen|kinderdoop|baptism)\b/,'Wat is de doop?'],
[/\b(antichrist)\b/,'Wie is de antichrist?'],
[/\b(wederkomst)\b/,'Wanneer komt Jezus terug?']
];
/* Betekenisvolle combinaties krijgen voorrang op losse trefwoorden. Dit is uitbreidbaar:
   elke intentie koppelt een patroon aan een bestaande, inhoudelijk gecontroleerde vraag. */
var INTENTEN=[
[/\b(god|here|heere|lord)\b.*\b(vlees|flesh|mens|man)\b|\b(vlees|flesh|mens|man)\b.*\b(god|here|heere|lord)\b/,'Wie was God in het vlees?'],
[/^(wat|what) (was|is) (de |the )?(jezus|jesus)\b.*\b(meer|else|more)\b/,'Wie was Jezus op aarde?']
];
function intentVraag(q){
  var nq=norm(q);
  for(var i=0;i<INTENTEN.length;i++)if(INTENTEN[i][0].test(nq))return vast(INTENTEN[i][1]);
  return null;
}
/* Brede persoonsvragen zoals "wat was Jezus nog meer?" bevatten geen unieke Bijbelterm.
   Koppel ze aan de bestaande identiteitsvraag van die persoon, in plaats van naar losse
   tekstmatches te vallen. Specifieke intenties hierboven blijven altijd leidend. */
function bredePersoonsVraag(q){
  var nq=norm(q).replace(/\b(nog|meer|ook|else|more|still)\b/g,' ').replace(/\s+/g,' ').trim();
  var m=/^(wat|what|wie|who) (was|is) (?:de |het |the )?(.+)$/.exec(nq);
  if(!m)return null;
  var naam=m[3],kand=[];
  Q.forEach(function(it){
    var t=norm(it[0]),e=norm(it[1]);
    if(!/^(wie|who) (is|was) /.test(t)&&!/^(who) (is|was) /.test(e))return;
    if(t.indexOf(naam)>=0||e.indexOf(naam)>=0)kand.push(it);
  });
  return kand.length?kand[0]:null;
}
/* Een duidelijk kernwoord ("opname van de gemeente") kiest de vaste vraag, ook met extra woorden erbij. Niet bij "wie ..."-vragen. */
function sterk(q){
  var nq=norm(q);if(/^(wie|who)\b/.test(nq))return null;
  for(var i=0;i<STERK.length;i++)if(STERK[i][0].test(nq))return Q.filter(function(x){return x[0]===STERK[i][1];})[0]||null;
  return null;
}
var TERMEN=[
[/\b(gemeente|kerk|church)\b/,'Wat is de gemeente?'],
[/\b(jezus|christus|messias|jesus)\b/,'Wie is Jezus?'],
[/\b(god|here|heere)\b/,'Wie is God?'],
[/\b(heilige geest|trooster|holy spirit)\b/,'Wie is de Heilige Geest?'],
[/\b(woord gods|het woord)\b/,'Wie is het Woord?'],
[/\b(lam|lamb)\b/,'Wie is het Lam?'],
[/\b(satan|duivel|devil)\b/,'Wie is de satan?'],
[/\b(gevallen engel(en)?)\b/,'Wie zijn de gevallen engelen?'],
[/\b(engel|engelen|angels?)\b/,'Wie zijn de engelen?'],
[/\b(demon|demonen|duivelen)\b/,'Wie zijn de demonen?'],
[/\b(geloof|geloven|faith)\b/,'Wat is geloof?'],
[/\b(liefde|love)\b/,'Wat is liefde?'],
[/\b(genade|grace)\b/,'Wat is genade?'],
[/\b(zonde|zonden|sin)\b/,'Wat is zonde?'],
[/\b(hemel|heaven)\b/,'Wat is de hemel?'],
[/\b(hel|hell)\b/,'Wat is de hel?'],
[/\b(evangelie|gospel)\b/,'Wat is het evangelie?'],
[/\b(wedergeboorte|wederom geboren)\b/,'Wat is wedergeboorte?'],
[/\b(hoop|hope)\b/,'Wat is hoop?'],
[/\b(vrede|peace)\b/,'Hoe krijg ik vrede?'],
[/\b(gebed|bidden|prayer)\b/,'Hoe moet ik bidden?'],
[/\b(vergeving|vergeven|forgiveness)\b/,'Hoe krijg ik vergeving?'],
[/\b(behouden|behoud|zaligheid|redding|gered|salvation|saved)\b/,'Hoe word ik behouden?'],
[/\b(huwelijk|trouwen|marriage)\b/,'Wat zegt de Bijbel over het huwelijk?'],
[/\b(geld|rijkdom|money)\b/,'Wat zegt de Bijbel over geld?'],
[/\b(alcohol|wijn|drank)\b/,'Wat zegt de Bijbel over alcohol?'],
[/\b(lijden|suffering)\b/,'Waarom is er lijden?'],
[/\b(dood|sterven|death)\b/,'Wat gebeurt er na de dood?'],
[/\b(schepping|geschapen|creation)\b/,'Hoe is de wereld ontstaan?'],
[/\b(geboden|wet van mozes|commandments)\b/,'Wat zijn de tien geboden?'],
[/\b(israel)\b/,'Wie is Israël?'],
[/\b(zondvloed|vloed|flood)\b/,'Wat is de zondvloed?'],
[/\b(uittocht|exodus)\b/,'Wat is de uittocht?'],
[/\b(kruis|kruisiging|crucifixion)\b/,'Wat is de kruisiging?'],
[/\b(opstanding|opgestaan|resurrection)\b/,'Wat is de opstanding?'],
[/\b(hemelvaart|ascension)\b/,'Wat is de hemelvaart?'],
[/\b(pinksteren|pentecost)\b/,'Wat is Pinksteren?'],
[/\b(overheid|regering|government)\b/,'Wat zegt de Bijbel over de overheid?'],
[/\b(arm|armen|poor)\b/,'Wat zegt de Bijbel over de armen?'],
[/\b(vriendschap|friendship)\b/,'Wat zegt de Bijbel over vriendschap?'],
[/\b(werk|arbeid|work)\b/,'Wat zegt de Bijbel over werk?'],
[/\b(wijsheid|wisdom)\b/,'Hoe krijg ik wijsheid?'],
[/\b(vasten|fasting)\b/,'Wat zegt de Bijbel over vasten?']
];
/* Een Bijbelse term in een korte vraag ("wie is de gemeente", "wanneer is de opname") geeft de thema's van die term.
   Alleen als er daarnaast hooguit een inhoudswoord staat; een omschrijvende vraag blijft een vrije zoekvraag. */
function vast(titel){return Q.filter(function(x){return x[0]===titel;})[0]||null;}
function opTerm(q){
  var nq=norm(q);
  for(var i=0;i<TERMEN.length;i++){
    var m=TERMEN[i][0].exec(nq);if(!m)continue;
    /* elk ander inhoudswoord is een deel van de vraag (waar is Jezus BEGRAVEN): dan is dit niet de vraag naar de term zelf */
    var rest=content(nq.replace(m[0],' ')).filter(function(w){return !RAND[w]&&!/^(christus|christ|jezus|jesus|heere|heer|lord|koning|king|profeet|prophet|apostel|apostle|meester|heeft|hebben|gedaan|doet|doen|deed|did|does|alle|all|bijbel|bible)$/.test(w);});
    if(rest.length===0)return vast(TERMEN[i][1]);
  }
  return null;
}
function curated(q){var r=curated0(q);if(!r&&/\b(echter|toch|eigenlijk|gewoon|dan|dus|maar)\b/i.test(q)){var q2=q.replace(/\b(echter|toch|eigenlijk|gewoon|dan|dus|maar)\b/gi,' ').replace(/\s+/g,' ').replace(/\s+\?/,'?').trim();if(q2&&q2!==q)r=curated0(q2);}return r;}
function curated0(q){if(/\b(engel|aartsengel|angel|archangel) michael\b/.test(norm(q)))return vast('Wie is Michaël?');return intentVraag(q)||bredePersoonsVraag(q)||gescoord(q)||verhaal(q)||sterk(q)||opTerm(q);}
function gescoord(q){
  var best=null,s=0;
  Q.forEach(function(it){var c=curatedScore(it,q);if(c>s){s=c;best=it;}});
  return best;
}

/* Suggesties onder het tikken: "wie is" -> Wie is God, Wie is Jezus, ... */
/* vragen die bij elkaar horen (Jezus en Zijn benamingen) */
var VERWANT=['Wie is Jezus?','Wie is het Woord?','Wie is de Zoon van God?','Wie is de Zoon des mensen?','Wie is het Lam?','Wie is de goede Herder?','Wie is het Licht?','Wie is Immanuël?'];
function related(item,en){
  if(!item||VERWANT.indexOf(item[0])<0)return [];
  return Q.filter(function(it){return it!==item&&VERWANT.indexOf(it[0])>=0;}).map(function(it){return it[en?1:0];});
}
/* Namen voor voorstellen per letter bij "wie is ..." en "wie was ..."; alleen namen die in de vertaling staan. De volgorde is de volgorde van voorstellen. */
var NAMEN=[["Jezus", "God", "Abraham", "Mozes", "David", "Paulus", "Petrus", "Johannes", "Judas", "Maria", "Jozef", "Ezau", "Adam", "Eva", "Noach", "Jakob", "Izak", "Sara", "Salomo", "Elia", "Elisa", "Daniel", "Jesaja", "Jeremia", "Samuel", "Saul", "Jozua", "Aaron", "Benjamin", "Bileam", "Bilha", "Bildad", "Bathseba", "Boaz", "Barnabas", "Bartholomeus", "Barak", "Belsazar", "Bethuel", "Abel", "Abigail", "Abimelech", "Abner", "Absalom", "Achab", "Achan", "Agabus", "Agrippa", "Ahasveros", "Amos", "Ananias", "Andreas", "Anna", "Apollos", "Aquila", "Asa", "Asaf", "Kain", "Kaleb", "Kajafas", "Cornelius", "Kores", "Debora", "Delila", "Demas", "Dina", "Doeg", "Dorkas", "Eli", "Efraim", "Enoch", "Henoch", "Esther", "Ezechiel", "Ezra", "Felix", "Festus", "Filemon", "Filippus", "Gabriel", "Gad", "Gamaliel", "Gehazi", "Gideon", "Goliath", "Habakuk", "Hagar", "Haggai", "Haman", "Hanna", "Herodes", "Hizkia", "Hosea", "Jakobus", "Jafeth", "Jael", "Jairus", "Jehu", "Jerobeam", "Jethro", "Izebel", "Joab", "Job", "Joel", "Jona", "Jonathan", "Josafat", "Josia", "Juda", "Laban", "Lazarus", "Lea", "Levi", "Lot", "Lukas", "Lydia", "Manasse", "Markus", "Martha", "Mattheus", "Matthias", "Melchizedek", "Mefiboseth", "Micha", "Michael", "Mirjam", "Mordechai", "Naaman", "Nabal", "Naboth", "Nahum", "Naomi", "Nathan", "Nathanael", "Nebukadnezar", "Nehemia", "Nimrod", "Obadja", "Onesimus", "Orpa", "Othniel", "Pilatus", "Pinehas", "Potifar", "Priscilla", "Rachab", "Rachel", "Rebekka", "Rehabeam", "Ruben", "Ruth", "Samson", "Satan", "Sem", "Seth", "Silas", "Simeon", "Simon", "Stefanus", "Thamar", "Terah", "Thomas", "Timotheus", "Titus", "Uria", "Uzzia", "Zacharias", "Zacheus", "Zacharia", "Zebulon", "Zedekia", "Zefanja", "Zerubbabel", "Zippora"],["Jesus", "God", "Abraham", "Moses", "David", "Paul", "Peter", "John", "Judas", "Mary", "Joseph", "Adam", "Eve", "Noah", "Jacob", "Isaac", "Sarah", "Solomon", "Elijah", "Elisha", "Daniel", "Isaiah", "Jeremiah", "Samuel", "Saul", "Joshua", "Aaron", "Benjamin", "Balaam", "Bilhah", "Bildad", "Bathsheba", "Boaz", "Barnabas", "Barabbas", "Bartholomew", "Bartimaeus", "Barak", "Belshazzar", "Bethuel", "Abel", "Abigail", "Abimelech", "Abner", "Absalom", "Ahab", "Achan", "Agabus", "Agrippa", "Ahasuerus", "Amos", "Ananias", "Andrew", "Anna", "Apollos", "Aquila", "Asa", "Asaph", "Cain", "Caleb", "Caiaphas", "Cornelius", "Cyrus", "Deborah", "Delilah", "Demas", "Dinah", "Doeg", "Dorcas", "Eli", "Elisabeth", "Ephraim", "Enoch", "Esau", "Esther", "Ezekiel", "Ezra", "Felix", "Festus", "Philemon", "Philip", "Gabriel", "Gad", "Gamaliel", "Gehazi", "Gideon", "Goliath", "Habakkuk", "Hagar", "Haggai", "Haman", "Hannah", "Herod", "Hezekiah", "Hosea", "James", "Japheth", "Jael", "Jairus", "Jephthah", "Jehu", "Jeroboam", "Jethro", "Jezebel", "Joab", "Job", "Joel", "Jonah", "Jonathan", "Jehoshaphat", "Josiah", "Judah", "Laban", "Lazarus", "Leah", "Levi", "Lot", "Luke", "Lydia", "Manasseh", "Mark", "Martha", "Matthew", "Matthias", "Melchizedek", "Mephibosheth", "Micah", "Michael", "Miriam", "Mordecai", "Naaman", "Nabal", "Naboth", "Nahum", "Naomi", "Nathan", "Nathanael", "Nebuchadnezzar", "Nehemiah", "Nicodemus", "Nimrod", "Obadiah", "Onesimus", "Orpah", "Othniel", "Pilate", "Phinehas", "Potiphar", "Priscilla", "Rahab", "Rachel", "Rebecca", "Rehoboam", "Reuben", "Ruth", "Samson", "Satan", "Shem", "Seth", "Silas", "Simeon", "Simon", "Stephen", "Tamar", "Terah", "Thomas", "Timothy", "Titus", "Uriah", "Uzziah", "Zechariah", "Zacchaeus", "Zebulun", "Zedekiah", "Zephaniah", "Zerubbabel", "Zipporah"]];
function naamVoorstel(nq,en){
  var m=/^(wie|who) (is|was)(?: (.*))?$/.exec(nq);if(!m)return [];
  var p=m[3]||'',begin=en?'Who '+m[2]+' ':'Wie '+m[2]+' ';
  return NAMEN[en?1:0].filter(function(n){var k=norm(n);return k.indexOf(p)===0&&k!==p;}).slice(0,8).map(function(n){return begin+n+'?';});
}
/* Half getypt woord of half getypte naam: eerst vragen voorstellen die bij dat woord passen, per soort: een persoon (Wie is Jakob?), een onderwerp of woord (Wat is genade? Wat zegt de Bijbel over genade?), een boek (Wat staat er in Genesis?).
   Het laatste woord is "af" als het in de Bijbeltekst voorkomt; anders is het het begin van namen, onderwerpen of boeken. Een vraagbegin bepaalt wat er mag volgen: na "wie is" alleen personen. Geeft de voorstellen, of null als het woord af is of er niets bij past. */
var ONDP=null;
function loadOnd(){if(!ONDP)ONDP=json('/data/onderwerpen-nl.json').catch(function(){return [];});return ONDP;}
function onvolledig(q,D,O){
  if(/\s$/.test(q))return null;
  var nq=norm(q).replace(/\?+$/,'').trim();if(!nq)return null;
  var ws=nq.split(' '),last=ws[ws.length-1],idx=D.idx,en=D.en;
  if(!idx||last.length<2||last.length>14||/\d/.test(last)||STOP[last]||RAND[last])return null;
  if(idx.df[last]||idx.df[last+'s'])return null;
  var stam=ws.slice(0,-1).join(' ');
  /* een los woord dat het begin van een boeknaam is (gen, jak) kan ook een boek zijn */
  var boeken=D.data.filter(function(b){var k=norm(b.name);return k.indexOf(last)===0||k.split(' ').some(function(w){return w.length>2&&w.indexOf(last)===0;});});
  var persoonSlot=/^(wie|who) (is|was)$/.test(stam),betekSlot=/^(wat is|wat betekent|what is|what does)$/.test(stam),zegtSlot=/^(wat zegt de bijbel over|wat zegt de bijbel van|what does the bible say about)$/.test(stam),los=!stam;
  var zag=Object.create(null),namen=[];
  NAMEN[en?1:0].forEach(function(n){var k=norm(n);if(k.indexOf(last)===0&&!zag[k]){zag[k]=1;namen.push(n);}});
  if(!idx.hoofd)eigennaam('x',idx);
  var c=idx.hoofd,extra=[];
  Object.keys(c).forEach(function(w){if(w.indexOf(last)===0&&w.length>=3&&c[w][1]>=2&&c[w][0]>c[w][1]*0.9&&!STOP[w]&&!zag[w]&&!/s$/.test(w)){zag[w]=1;extra.push(w);}});
  extra.sort(function(x,y){return c[y][1]-c[x][1];});
  extra.forEach(function(w){namen.push(w.charAt(0).toUpperCase()+w.slice(1));});
  /* onderwerpen en woorden: de namen van de onderwerpen (zonder dubbele punt), de meest gelezen eerst */
  var ond=[],zo=Object.create(null);
  if(!persoonSlot&&O&&O.length){
    O.forEach(function(o){var t=(en?o.name:o.nl)||'';if(t.indexOf(':')>=0||t.indexOf(',')>=0||t.length>26)return;var k=norm(t);if(k.indexOf(last)!==0&&!k.split(' ').some(function(w){return w.length>3&&w.indexOf(last)===0;}))return;if(zo[k])return;zo[k]=1;ond.push([t,o.n||0]);});
    ond.sort(function(a,b){var s1=norm(a[0]).indexOf(last)===0?0:1,s2=norm(b[0]).indexOf(last)===0?0:1;return s1-s2||a[0].split(' ').length-b[0].split(' ').length||b[1]-a[1];});
  }
  var uit=[];
  function lc(t){return t.charAt(0).toLowerCase()+t.slice(1);}
  if(persoonSlot){namen.forEach(function(n){uit.push((en?'Who '+ws[1]+' ':'Wie '+ws[1]+' ')+n+'?');});}
  else if(betekSlot){ond.slice(0,10).forEach(function(o){uit.push(stam.replace(/^./,function(m){return m.toUpperCase();})+' '+lc(o[0])+'?');});}
  else if(zegtSlot){ond.slice(0,10).forEach(function(o){uit.push((en?'What does the Bible say about ':'Wat zegt de Bijbel over ')+lc(o[0])+'?');});}
  else if(los){
    namen.slice(0,6).forEach(function(n){uit.push((en?'Who is ':'Wie is ')+n+'?');});
    ond.slice(0,4).forEach(function(o){uit.push((en?'What is ':'Wat is ')+lc(o[0])+'?');uit.push((en?'What does the Bible say about ':'Wat zegt de Bijbel over ')+lc(o[0])+'?');});
    if(last.length>=3)boeken.slice(0,3).forEach(function(b){uit.push((en?'What is in ':'Wat staat er in ')+b.name+'?');});
  }else{
    var raw=q.trim().split(/\s+/).slice(0,-1).join(' ');
    namen.slice(0,8).concat(ond.slice(0,8).map(function(o){return lc(o[0]);})).forEach(function(n){uit.push(raw+' '+n+(/\?\s*$/.test(q)||QWORD.test(q)?'?':''));});
  }
  return uit.length?uit.slice(0,14):null;
}
/* "wat staat er in" (half getypt): alle boeken die erbij passen als vraag, tot het boek af is. */
var ENB='genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|1 samuel|2 samuel|1 kings|2 kings|1 chronicles|2 chronicles|ezra|nehemiah|esther|job|psalms|proverbs|ecclesiastes|song of solomon|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zechariah|malachi|matthew|mark|luke|john|acts|romans|1 corinthians|2 corinthians|galatians|ephesians|philippians|colossians|1 thessalonians|2 thessalonians|1 timothy|2 timothy|titus|philemon|hebrews|james|1 peter|2 peter|1 john|2 john|3 john|jude|revelation'.split('|');

/* Een vraag met twee thema's ("is elke homo verworpen?"): voor elk thema de verzen van de Bijbel zelf, zonder ja of nee.
   Het thema dat een vaste vraag kent (homoseksualiteit) komt met zijn eigen kopjes; wat overblijft (verworpen) wordt gewoon gezocht, met de lading van het woord. */
var LOS=/^(wanneer|waar|waarom|hoe|wat|welke|wie|iemand|mensen|when|why|how|what|which|who|someone|people|elke|elk|elkeen|iedere|ieder|iedereen|alle|alles|een|het|de|dat|dit|die|deze|ook|zijn|zijn|is|zijn|wordt|worden|word|ben|bent|er|je|jij|ik|wij|we|kan|kun|mag|moet|zal|zou|each|every|everyone|all|any|is|are|be|can|a|an|the|does|do|will|would|should)$/;
function deelThema(q,D){
  if(VRAAGWOORD.test(norm(q))&&/^(wie|who|waar|where|wanneer|when)\b/.test(norm(q)))return null;
  var w=content(q),best=null,bs=0;
  Q.forEach(function(it){
    if(!it[3]||!SECTIES[it[0]])return;
    var groups=it[2].split(';');if(groups.length!==1)return;
    var alts=groups[0].split('|'),hit=w.filter(function(x){return alts.indexOf(x)>=0;});
    if(!hit.length)return;
    var rest=w.filter(function(x){return alts.indexOf(x)<0&&!LOS.test(x)&&!STOP[x]&&(!D||!D.idx||(D.idx.df[x]||0)<=150);});
    if(!rest.length)return;
    /* Is het woord van de vaste vraag algemeen (geest) en het andere woord zeldzaam (verworpen), dan is het zeldzame het thema: vrij zoeken met beide woorden. */
    if(D&&D.idx){var hd=Math.min.apply(null,hit.map(function(x){return D.idx.df[x]||0;})),rd=Math.min.apply(null,rest.map(function(x){return D.idx.df[x]||0;}));if(hd>150&&rd<hd)return;}
    var sc=hit.length*10+(it[0].indexOf('Wat zegt de Bijbel over')===0?1:0);
    if(sc>bs){bs=sc;best={it:it,rest:rest};}
  });
  return best;
}
function bouwThema(th,restList,q,D){
  var i18=D.en?1:0,secs=(SECTIES[th.it[0]]||[]).slice();
  var codes=D.sv.map(function(b){return b.code;});
  function ref(v){return v.code+'.'+v.c+'.'+v.a+(v.z>v.a?'-'+v.z:'');}
  (restList||[]).slice(0,5).forEach(function(v){secs.push([v.kop||('Over '+th.rest.join(' '))+'',v.kopEn||('About '+th.rest.join(' ')),ref(v)]);});
  var key=q.charAt(0).toUpperCase()+q.slice(1)+'\u200b';SECTIES[key]=secs;
  return [key,key,'',secs.map(function(x){return x[2];}).join(' ')];
}
function boekIndex(n,D){var bi=-1;D.data.forEach(function(b,i){if(norm(b.name)===n)bi=i;});if(bi<0)D.sv.forEach(function(b,i){if(norm(b.name)===n)bi=i;});if(bi<0&&ENB.length===D.sv.length)bi=ENB.indexOf(n);if(bi<0&&n==='psalm')bi=D.sv.findIndex(function(b){return norm(b.name)==='psalmen';});return bi;}
var INBOEK=/^(wat staat er in|wat staat in|what is in)\b/;
function boekVoorstel(q,D){
  var m=/^(wat staat er in|wat staat in|what is in) ?(.*)$/.exec(norm(q).replace(/\?+$/,'').trim());if(!m)return null;
  var p=m[2].replace(/^(het boek |the book of |the )/,'').trim(),en=D.en;
  var ex=D.data.some(function(b){return norm(b.name)===p;});if(ex)return null;
  var l=D.data.filter(function(b){var k=norm(b.name);return !p||k.indexOf(p)===0||k.split(' ').some(function(w){return w.indexOf(p)===0;});});
  if(!l.length)return null;
  return l.map(function(b){return (en?'What is in ':'Wat staat er in ')+b.name+'?';});
}
/* Vragen met een exact antwoord: "welke verzen bevat Genesis 1" geeft ALLE verzen van dat hoofdstuk, "in welke verzen wordt Jezus genoemd" geeft ALLE verzen met dat woord of die naam, per boek, met aantallen. Niets weglaten, niets erbij dat er niet in past. */
function telVraag(q,D,src,ver){
  var n=norm(q).replace(/\?+$/,'').trim(),en=D.en,idx=D.idx;if(!idx)return null;
  var mb=/^(?:in )?(?:welke|alle) (?:verzen|versen|teksten) (?:wordt|worden|staat|staan|komt|komen|is|zijn) (.+?) (?:genoemd|vermeld|voor|in voor)$/.exec(n)||/^(?:waar|in welke verzen) (?:wordt|worden|staat|staan|komt|komen) (.+?) (?:genoemd|vermeld|voor)$/.exec(n)||/^(?:alle|welke) (?:verzen|versen|teksten) (?:met|waarin|over|die) (.+?)(?: (?:staat|staan|voorkomt|voorkomen))?$/.exec(n)||/^(?:which|what) verses (?:mention|contain|name|include) (.+)$/.exec(n)||/^all verses (?:with|about|mentioning|containing) (.+)$/.exec(n)||/^(?:waar|in welke verzen|in welke versen) (?:staat|staan) (?:het |de )?(?:woord |woorden )?(.+)$/.exec(n)||/^(?:welke|alle) (?:verzen|versen|teksten) (?:bevat|bevatten|hebben|met het woord|met de woorden) (?:het woord |de woorden )?(.+)$/.exec(n)||/^(?:hoe vaak|hoeveel keer|hoe veel keer) (?:komt|komen|wordt|worden|staat|staan) (?:het woord )?(.+?) (?:voor|genoemd|vermeld)(?: in de bijbel)?$/.exec(n)||/^(?:how often|how many times) (?:is|does|do|are) (?:the word )?(.+?) (?:mentioned|appear|appears|occur|occurs|used|in the bible)(?: in the bible)?$/.exec(n);
  if(mb&&/^(?:woord|woorden|word|words)$/.test(mb[1]))mb=null;
  if(mb)mb[1]=mb[1].replace(/^(?:het |de |the )?(?:woord|woorden|word|words) /,'');
  function vers(code,c,a,z,sl,bname,woorden){var bk=src[D.sv.findIndex(function(b){return b.code===code;})];var t=bk&&bk.chapters[c-1]&&bk.chapters[c-1].v.slice(a-1,z).join(' ')||'';
    return '<a class="onk-antw-v" href="/'+sl+'/'+c+'/?ref='+code+'.'+c+'.'+a+(z>a?'-'+z:'')+'&v='+ver+'"><b>'+h(bname+' '+c+':'+a+(z>a?'-'+z:''))+'</b><span>'+(woorden?markeer(t,woorden):h(t))+'</span></a>';}
  var hoeVaak=/^(?:hoe vaak|hoeveel keer|hoe veel keer|how often|how many times)/.test(n);
  var woorden=[],groepen=[],l=[];
  if(mb){woorden=content(mb[1]).filter(function(x){return !RAND[x];});groepen=woorden.map(function(x){return groep(x,idx);});if(!woorden.length||groepen.some(function(g){return !g.length;}))mb=null;else{l=metAlle(groepen,idx);if(!l.length)mb=null;}}
  if(mb){
    var per={};l.forEach(function(v){(per[v.code]=per[v.code]||[]).push(v);});
    var vormen=Object.create(null);/* alleen de getypte woorden worden geel (geen synoniemen uit de groepen) */woorden.forEach(function(x){vormen[norm(x)]=1;});
    var blokken=D.data.map(function(b,i){var lb=per[b.code];if(!lb)return '';var sl=norm(D.sv[i].name).replace(/ /g,'-');
      return blokje(b.name,lb.length,function(){return lb.map(function(v){return vers(v.code,v.c,v.a,v.a,sl,b.name,vormen);}).join('');});}).join('');
    var kop=q.trim().replace(/\?*$/,'');kop=kop.charAt(0).toUpperCase()+kop.slice(1);
    return '<div class="onk-antw"><h3>'+h(kop+'?')+'</h3><p>'+h(hoeVaak?(en?'It appears in '+l.length+' verses, in '+Object.keys(per).length+' books. All of them are listed below, per book.':'Het staat in '+l.length+' verzen, in '+Object.keys(per).length+' boeken. Hieronder staan ze allemaal, per boek.'):(en?l.length+' verses in '+Object.keys(per).length+' books. All of them are listed below, per book.':l.length+' verzen, in '+Object.keys(per).length+' boeken. Hieronder staan ze allemaal, per boek.'))+'</p>'+blokken+'</div>';
  }
  var ma=/^(?:welke |alle )?(?:verzen|versen|teksten) (?:bevat|bevatten|staan er in|zijn er in|heeft|in|van) (?:het boek )?(.+)$/.exec(n)||/^(?:which |what )?verses (?:are in|does .* contain|in) (.+)$/.exec(n);
  var wi=/^(?:wat staat er in|wat staat in|what is in) (?:het boek |the book of )?(.+? \d+.*)$/.exec(n);
  if(!ma&&wi)ma=[null,wi[1]];
  if(ma){
    var r=/^(.+?)\s+(\d+)(?:\s*(?:vers|verzen|verse|verses|:)?\s*(\d+)(?:\s*-\s*(\d+)|\s+(\d+))?)?$/.exec(ma[1]);if(!r)return null;
    var bi=boekIndex(r[1],D);if(bi<0)return null;
    var b=D.data[bi],c=+r[2],ch=src[bi]&&src[bi].chapters[c-1];if(!ch){if(!src[bi])return null;var nh=src[bi].chapters.length;var kq=q.trim().replace(/\?*$/,'');kq=kq.charAt(0).toUpperCase()+kq.slice(1);return '<div class="onk-antw"><h3>'+h(kq+'?')+'</h3><p>'+h(en?b.name+' has '+nh+(nh===1?' chapter':' chapters')+'. There is no chapter '+c+'.':b.name+' heeft '+nh+(nh===1?' hoofdstuk':' hoofdstukken')+'. Hoofdstuk '+c+' bestaat niet.')+'</p></div>';}
    var dl=D.delen&&D.delen[D.data[bi].code];
    if(wi&&!r[3]&&dl){
      var bb=D.data[bi],ch2=src[bi].chapters[c-1],nv=ch2.v.length,slg=norm(D.sv[bi].name).replace(/ /g,'-'),dek={},secs=[];
      dl.forEach(function(d){var rs=d[2].filter(function(x){return x[0]===c;});if(!rs.length)return;rs.forEach(function(x){for(var k=x[1];k<=Math.min(x[2],nv);k++)dek[k]=1;});secs.push([d,rs]);});
      secs.sort(function(x,y){return x[1][0][1]-y[1][0][1];});
      var rest=[];for(var k=1;k<=nv;k++)if(!dek[k])rest.push(k);
      function rij(rs){return rs.map(function(x){var o=[];for(var k=x[1];k<=Math.min(x[2],nv);k++)o.push(vers(bb.code,c,k,k,slg,bb.name,null));return o.join('');}).join('');}
      function lbl(rs){return rs.map(function(x){return bb.name+' '+c+':'+x[1]+(x[2]>x[1]?'-'+Math.min(x[2],nv):'');}).join(', ');}
      var html=secs.map(function(sc){var t=sc[0][en?1:0];return '<h4>'+h(t)+'</h4><p class="onk-vq-ref">'+h(lbl(sc[1]))+'</p>'+blokje(en?'View verses':'Bekijk verzen',sc[1].reduce(function(n,x){return n+Math.min(x[2],nv)-x[1]+1;},0),function(){return rij(sc[1]);});}).join('');
      if(rest.length){var rr=[];rest.forEach(function(k){var l=rr[rr.length-1];if(l&&l[2]===k-1)l[2]=k;else rr.push([c,k,k]);});html+='<h4>'+h(en?'Further in this chapter':'Verder in dit hoofdstuk')+'</h4><p class="onk-vq-ref">'+h(lbl(rr))+'</p>'+blokje(en?'View verses':'Bekijk verzen',rest.length,function(){return rij(rr);});}
      if(secs.length)return '<div class="onk-antw"><h3>'+h((en?'What is in ':'Wat staat er in ')+bb.name+' '+c+'?')+'</h3><p>'+h(en?bb.name+' '+c+' has '+nv+' verses, in '+(secs.length+(rest.length?1:0))+(secs.length+(rest.length?1:0)===1?' part:':' parts:'):bb.name+' '+c+' heeft '+nv+(nv===1?' vers, in ':' verzen, in ')+(secs.length+(rest.length?1:0))+(secs.length+(rest.length?1:0)===1?' gedeelte:':' gedeelten:'))+'</p>'+html+((secs.length+(rest.length?1:0))>1?blokje(en?'View all '+nv+' verses':'Bekijk alle '+nv+' verzen',nv,function(){return rij([[c,1,nv]]);}):'')+'</div>';
    }
    var a=r[3]?+r[3]:1,z=(r[4]||r[5])?+(r[4]||r[5]):(r[3]?+r[3]:ch.v.length);z=Math.min(z,ch.v.length);if(a>z)return null;
    var sl=norm(D.sv[bi].name).replace(/ /g,'-'),rij=[];for(var k=a;k<=z;k++)rij.push(vers(b.code,c,k,k,sl,b.name,null));
    var kop2=b.name+' '+c+(r[3]?':'+a+(z>a?'-'+z:''):'');
    return '<div class="onk-antw"><h3>'+h(wi?(en?'What is in ':'Wat staat er in ')+kop2+'?':(en?'Which verses are in ':'Welke verzen bevat ')+kop2+'?')+'</h3><p>'+h(en?kop2+' has '+rij.length+' verses:':kop2+' heeft '+rij.length+' verzen:')+'</p>'+rij.slice(0,10).join('')+(rij.length>10?blokje(en?'View all verses':'Bekijk alle verzen',rij.length-10,function(){return rij.slice(10).join('');}):'')+'</div>';
  }
  return null;
}
/* Een boek van de Bijbel is geen persoon: "genesis", "wie is genesis" en "wat staat er in genesis" krijgen allemaal het antwoord op "Wat staat er in Genesis?" (de gedeelten van het boek). */
/* Keuzelijst op de zoekpagina ('Wie bedoel je?', 'Welk boek bedoel je?'): zelfde opmaak als de lijst Vragen in de zoeklijst, een ronde vlak met vraagteken ervoor. */
function vqLijst(kop,items){return '<p class="vqk">'+h(kop)+'</p><div class="vqlijst">'+items.map(function(x){return '<button type="button" class="vqr" data-vq="'+h(x)+'"><span class="vqi">'+svg(IK,20)+'</span><span class="vqt">'+h(x)+'</span></button>';}).join('')+'</div>';}
/* Alleen een boeknaam ('mattheus', '1 johannes') zonder vraagwoord of vraagteken: geen vraag, gewoon boeken en verzen. */
function bareBoek(q,D){var raw=norm(q).replace(/\?+$/,'').trim();if(!raw||/\?\s*$/.test(q))return false;if(/^(wie|wat|wanneer|waar|waarom|hoe|welke|wie is|who|what|when|where|why|how|which)\b/.test(raw))return false;return boekIndex(raw,D)>=0;}
function boekVraag(q,D,delen,src,ver){
  var n=norm(q).replace(/\?+$/,'').trim().replace(/^(wie|wat|who|what) (is|was) /,'').replace(/^(wat staat er in|wat staat in|what is in|what does) /,'').replace(/^(het boek |het |the book of |the )/,'').replace(/ (staat er in|say)$/,'');
  var bi=boekIndex(n,D);
  if(bi<0)return null;
  var b=D.data[bi],code=b.code,en=D.en,sl=norm(D.sv[bi].name).replace(/ /g,'-'),bk=src[bi];
  var l=(delen[code]||[]).slice().sort(function(x,y){var a=x[2][0],c=y[2][0];return a[0]-c[0]||a[1]-c[1];});
  if(!l.length)return null;
  function vers(c,a,z){var t=bk&&bk.chapters[c-1]&&bk.chapters[c-1].v.slice(a-1,z).join(' ')||'';
    return '<a class="onk-antw-v" href="/'+sl+'/'+c+'/?ref='+code+'.'+c+'.'+a+(z>a?'-'+z:'')+'&v='+ver+'"><b>'+h(b.name+' '+c+':'+a+(z>a?'-'+z:''))+'</b><span>'+h(t)+'</span></a>';}
  function sectie(d){
    var rs=d[2],r=rs[0],eerste=Math.min(r[2],r[1]+2),tot=0;rs.forEach(function(x){tot+=x[2]-x[1]+1;});
    var meer=tot>eerste-r[1]+1?blokje(en?'View all verses':'Bekijk alle verzen',tot,function(){return rs.map(function(x){return vers(x[0],x[1],x[2]);}).join('');}):'';
    return '<h4>'+h(d[en?1:0])+'</h4>'+vers(r[0],r[1],eerste)+meer;
  }
  var eerst=l.slice(0,10),rest=l.slice(10);
  return '<div class="onk-antw"><h3>'+h(en?'What is in '+b.name+'?':'Wat staat er in '+b.name+'?')+'</h3><p>'+h(en?b.name+' has '+b.chapters.length+(b.chapters.length===1?' chapter':' chapters')+', in '+l.length+(l.length===1?' section:':' sections:'):b.name+' heeft '+b.chapters.length+(b.chapters.length===1?' hoofdstuk':' hoofdstukken')+', in '+l.length+(l.length===1?' gedeelte:':' gedeelten:'))+'</p>'+eerst.map(sectie).join('')+(rest.length?blokje(en?'More sections':'Meer gedeelten',rest.length,function(){return rest.map(sectie).join('');}):'')+'</div>';
}
/* Dekt de vaste vraag alles wat getypt is? "Jezus zeide" is niet "Wie is Jezus?". */
function dekt(q,fixed){
  var k=norm(fixed[0]+' '+fixed[1]+' '+fixed[2]).split(' ');
  return content(q).every(function(w){return k.indexOf(w)>=0||w==='engel'||w==='angel'||/^(echter|toch|dan|maar|nu|eigenlijk|dus|nog|wel|even|gewoon)$/.test(w);});
}
function onzeker(q,fixed){
  if(!fixed||dekt(q,fixed))return false;
  var vraag=/^(wie|wat|waar|waarom|wanneer|hoe|welke|heeft|is|zijn|moet|mag|kan|who|what|where|why|when|how|which|did|does|is|are|can|should)\b/.test(norm(q))||/\?\s*$/.test(q);
  return !vraag&&content(q).length>1;
}
/* Wat Jezus zei: alleen de woorden die in de tekst als Zijn woorden gemarkeerd zijn (rode tekst, veld j per vers). */
function jezusVraag(q){
  var n=norm(q).replace(/\b(jesus christus|jezus christus)\b/,'jezus');
  /* alles met Jezus en een vorm van zeggen of spreken, ook half getypt ("jezus z", "wat jezus ze") */
  var zeg='(?:zei|zeide|zeiden|zegt|zeggen|gezegd|sprak|spreekt|gesproken|said|saith|say|says|spoke)';
  var half=/^(?:wat )?jezus (?:z|ze|zeg|zegg|s|sp|spr|spra)$/.test(n);
  var nl=/\bjezus\b/.test(n)&&new RegExp('\\b'+zeg+'\\b').test(n),en=/\bjesus\b/.test(n)&&/\b(said|saith|say|says|spoke)\b/.test(n);
  if(!half&&!nl&&!en)return null;
  if(half)return {w:[]};
  if(Q.some(function(x){return /^Wat zei Jezus over/.test(x[0])&&(norm(x[0])===n||norm(x[1])===n);}))return null;
  var weg=new RegExp('^(?:'+zeg.slice(3,-1)+'|wat|jezus|jesus|heeft|did|does|what|over|about|van|of|de|het|een|the|a|dat|toen|tot|hij|he)$');
  return {w:n.split(' ').filter(function(w){return w&&!weg.test(w);})};
}
var JEZUSOVER=[['liefde','vergeving','bidden','geloof','hemel','hel','koninkrijk','Vader','vrede','zonde','leven','wederkomst'],['love','forgive','pray','faith','heaven','hell','kingdom','Father','peace','sin','life','coming']];
function jezusSug(en){return JEZUSOVER[en?1:0].map(function(w){return en?'What did Jesus say about '+w+'?':'Wat zei Jezus over '+(/^(hemel|hel|koninkrijk|zonde|leven|wederkomst|Vader)$/.test(w)?(w==='koninkrijk'||w==='leven'?'het ':'de '):'')+w+'?';});}
/* woordvormen per onderwerp (begin van het woord), zodat "liefde" ook "liefhebben" vindt */
var JZVORM={liefde:['liefde','liefheb','liefhad','liefgehad','liefgehadt'],vergeving:['vergeving','vergeef','vergev','vergeeft','vergaf'],bidden:['bidden','bidt','bid ','gebed','gebeden','biddende','badt'],geloof:['geloof','geloov','gelooft','geloofde','gelovig'],hemel:['hemel'],hel:['hel ','helle','helsche'],zonde:['zonde','zondig'],leven:['leven','leeft','levend'],wederkomst:['toekomst','wederkom','kom weder'],love:['love','loveth','loved'],forgive:['forgiv','forgave'],pray:['pray'],faith:['faith','believ'],sin:['sin ','sins','sinn'],life:['life','live','liveth'],coming:['coming','come again']};
function jezusWoorden(D,j){
  var zoek=j.w.map(norm),uit=[];
  D.data.forEach(function(b){b.chapters.forEach(function(c,ci){c.v.forEach(function(t,vi){
    var r=c.j&&c.j[vi];if(!r||!r.length)return;
    var w=t.split(/\s+/),rood=' ';r.forEach(function(x){rood+=norm(w.slice(x[0],x[1]).join(' '))+' ';});
    if(zoek.every(function(z){return (JZVORM[z]||[z]).some(function(x){return rood.indexOf(' '+x)>=0;});}))uit.push({b:b,c:ci+1,a:vi+1,t:t});
  });});});
  return uit;
}
function jezusHtml(D,j,ver){
  var l=jezusWoorden(D,j),en=D.en;
  function vers(v){var i=D.data.indexOf(v.b);return '<a class="onk-antw-v" href="/'+norm(D.sv[i].name).replace(/ /g,'-')+'/'+v.c+'/?ref='+v.b.code+'.'+v.c+'.'+v.a+'&v='+ver+'"><b>'+h(v.b.name+' '+v.c+':'+v.a)+'</b><span>'+markeer(v.t,j.w.map(norm))+'</span></a>';}
  var titel=j.w.length?(en?'What Jesus said about ':'Wat Jezus zei over ')+j.w.join(' '):(en?'The words of Jesus':'De woorden van Jezus');
  if(!l.length)return '<div class="onk-antw"><h3>'+h(titel)+'</h3><p>'+h(en?'No words of Jesus with this word.':'Geen woorden van Jezus met dit woord.')+'</p></div>';
  var per=D.data.map(function(b){var x=l.filter(function(v){return v.b===b;});return x.length?blokje(b.name,x.length,function(){return x.map(vers).join('');}):'';}).join('');
  return '<div class="onk-antw"><h3>'+h(titel)+'</h3><p>'+l.length+(en?' verses in which Jesus speaks':' verzen waarin Jezus spreekt')+(j.w.length?(en?' with this word':' met dit woord'):'')+'.</p>'+(j.w.length?l.slice(0,8).map(vers).join('')+'<h4>'+(en?'All verses per book':'Alle verzen per boek')+'</h4>':'')+per+'</div>';
}
/* Twee of meer namen ("Lea en Rachel", "Lea met Mozes te maken"): alleen verzen en gedeelten waarin die namen samen voorkomen.
   Bovenaan de gedeelten waar de namen in de titel staan of in twee of meer verzen samen; een enkele vermelding staat apart onder "Ook samen genoemd". */
var RELATIE=/^(heeft|hebben|maken|maak|verschil|verschillen|overeenkomst|overeenkomsten|tussen|relatie|verband|samen|gemeen|overeen|overeenkomen|overeenkomt|gelijk|lijken|lijkt|similar|alike|same|common|between|difference|differences|similarities|relationship|connection|together|do|have)$/;
function tweeNamen(q,D,delen,src,ver){
  if(!D.idx||curated(q))return null;
  var nq=norm(q);
  var w=content(q).filter(function(x){return !RAND[x];});
  var namen=[];w.forEach(function(x){if(eigennaam(x,D.idx)&&namen.indexOf(x)<0&&!/^(jezus|christus|jesus|christ|god|here|heere|lord)$/.test(x))namen.push(x);});
  if(namen.length<2)return null;
  var rest=w.filter(function(x){return namen.indexOf(x)<0&&!RELATIE.test(x);});
  if(rest.length)return null;
  var gr=namen.map(function(x){var o={};o[x]=1;o[x+'s']=1;return {o:o,l:[x,x+'s'],g:1};});
  var naam=namen.map(function(x){return x.charAt(0).toUpperCase()+x.slice(1);}),en=D.en;
  var rij=naam.slice(0,-1).join(', ')+(en?' and ':' en ')+naam[naam.length-1];
  var codes=D.sv.map(function(b){return b.code;});
  function vers(v,ex){
    if(!(ex&&typeof ex==='object'&&!Array.isArray(ex)))ex=null;
    var i=codes.indexOf(v.code),c=src[i]&&src[i].chapters[v.c-1],t=c&&c.v.slice(v.a-1,v.z).join(' ')||v.text;
    return '<a class="onk-antw-v" href="/'+norm(D.sv[i].name).replace(/ /g,'-')+'/'+v.c+'/?ref='+v.code+'.'+v.c+'.'+v.a+(v.z>v.a?'-'+v.z:'')+'&v='+ver+'"><b>'+h((en?D.data:D.sv)[i].name+' '+v.c+':'+v.a+(v.z>v.a?'-'+v.z:''))+'</b><span>'+markeer(t,namen)+'</span></a>';
  }
  var dek=function(v){var t=' '+v.k.join(' ')+' ';return gr.every(function(g){return g.l.some(function(x){return t.indexOf(' '+x+' ')>=0;});});};
  var sterk=[],zwak=[];
  secties(D,delen).forEach(function(sec){
    var samen=sec.verzen.filter(dek);if(!samen.length)return;
    var titel=' '+norm(sec.x[en?1:0])+' ';
    var inTitel=namen.some(function(x){return titel.indexOf(' '+x+' ')>=0||titel.indexOf(' '+x+'s ')>=0;});
    var rijen=[],last=null;
    samen.forEach(function(v){var a=Math.max(sec.verzen[0].a,v.a-1),z=v.a+1;
      if(last&&last.c===v.c&&a<=last.z+1)last.z=Math.max(last.z,z);else{last={code:v.code,c:v.c,a:a,z:z,text:v.text};rijen.push(last);}});
    var uit={sec:sec,rijen:rijen,n:samen.length};
    (inTitel||samen.length>=2?sterk:zwak).push(uit);
  });
  function blok(u){
    var alle=u.sec.verzen.map(function(v){return {code:v.code,c:v.c,a:v.a,z:v.a,text:v.text};});
    return '<h4>'+h(u.sec.x[en?1:0])+'</h4>'+u.rijen.map(vers).join('')+(alle.length>u.rijen.reduce(function(t,r){return t+r.z-r.a+1;},0)?blokje(en?'View all verses':'Bekijk alle verzen',alle.length,function(){return alle.map(vers).join('');}):'');
  }
  var kop=q.trim().replace(/\?*$/,'');kop=kop.split(' ').map(function(x,i){return !i||eigennaam(norm(x),D.idx)?x.charAt(0).toUpperCase()+x.slice(1):x;}).join(' ');
  if(!sterk.length&&!zwak.length){
    /* geen vers noemt ze samen: zeg dat, en toon per naam de gedeelten waar die naam in de titel staat */
    var per=namen.map(function(x){
      var l=secties(D,delen).filter(function(sec){return (' '+norm(sec.x[en?1:0])+' ').indexOf(' '+x+' ')>=0;}).slice(0,8);
      return l.length?'<h4>'+h(x.charAt(0).toUpperCase()+x.slice(1))+'</h4>'+l.map(function(sec){var r=sec.verzen[0];return blokje(sec.x[en?1:0],sec.verzen.length,function(){return sec.verzen.map(function(v){return vers({code:v.code,c:v.c,a:v.a,z:v.a,text:v.text});}).join('');});}).join(''):'';
    }).join('');
    /* gemeenschappelijke thema's: woorden die in de titels van de gedeelten van ieder voorkomen (bijvoorbeeld beiden sterven, beiden trekken weg) */
    var tw=namen.map(function(x){var o={};secties(D,delen).forEach(function(sec){var t=' '+norm(sec.x[en?1:0])+' ';if(t.indexOf(' '+x+' ')<0&&t.indexOf(' '+x+'s ')<0)return;t.trim().split(' ').forEach(function(wd){if(wd.length>=5&&!RAND[wd]&&namen.indexOf(wd)<0&&!eigennaam(wd,D.idx))(o[wd]=o[wd]||[]).push(sec.x[en?1:0]);});});return o;});
    var gem=Object.keys(tw[0]).filter(function(wd){return tw.every(function(o){return o[wd];});}).slice(0,6);
    var gemH=gem.length?'<h4>'+h(en?'What the headings have in common':'Wat de gedeelten gemeen hebben')+'</h4>'+gem.map(function(wd){return '<p><b>'+h(wd)+'</b>: '+namen.map(function(x,i){return h(x.charAt(0).toUpperCase()+x.slice(1))+' ('+h(tw[i][wd][0])+')';}).join('; ')+'</p>';}).join(''):'<p>'+h(en?'The headings of their passages share no clear theme, so the text does not show a clear similarity.':'In de titels van hun gedeelten komt geen duidelijk gemeenschappelijk thema voor. De tekst laat dus geen duidelijke overeenkomst zien.')+'</p>';
    return '<div class="onk-antw"><h3>'+h(kop)+'?</h3><p>'+h(en?'No verse names '+rij+' together.':'Geen vers noemt '+rij+' samen.')+'</p>'+(/overeen|gemeen|gelijk|lijk|similar|alike|same|common/.test(nq)?gemH:'')+'<p>'+h(en?'These are the passages about each of them:':'Dit zijn de gedeelten over ieder van hen:')+'</p>'+per+'</div>';
  }
  var namenKop=sterk.map(function(u){return u.sec.x[en?1:0];});
  return '<div class="onk-antw"><h3>'+h(kop)+'</h3><p>'+h(rij+(en?' appear together in: ':' staan samen in: ')+(sterk.length?namenKop.slice(0,6).join(', ')+(namenKop.length>6?(en?' and more.':' en meer.'):'.'):(en?'passing mentions only.':'alleen een korte vermelding.')))+'</p>'+
    sterk.map(blok).join('')+(zwak.length?'<h4>'+h(en?'Also named together':'Ook samen genoemd')+'</h4>'+blokje(en?'Passing mentions':'Korte vermeldingen',zwak.length,function(){return zwak.map(blok).join('');}):'')+'</div>';
}
function suggest(q,en,max){
  var nq=norm(q);if(!nq)return [];
  var namen=naamVoorstel(nq,en);if(namen.length)return namen;
  var words=nq.split(' ');
  var scored=Q.map(function(it,i){
    var t=norm(it[en?1:0]),tw=t.split(' '),s=0;
    if(t.indexOf(nq)===0)s=100;
    else if(words.every(function(w,k){return tw.some(function(x){return k===words.length-1?x.indexOf(w)===0:x===w;});}))s=50;
    else{var c=content(q);if(c.length&&c.some(function(w){return w.length>2&&tw.some(function(x){return x.indexOf(w)===0;});}))s=20;}
    return {s:s,i:i,t:it[en?1:0]};
  }).filter(function(x){return x.s>0&&norm(x.t)!==nq;});
  scored.sort(function(a,b){return b.s-a.s||a.i-b.i;});
  return scored.slice(0,max||5).map(function(x){return x.t;});
}

/* data = [{code,name,chapters:[{v:[..]}]}] */
function parseRefs(str,data){
  var by={};data.forEach(function(b){by[b.code]=b;});
  return str.split(' ').map(function(r){
    var p=r.split('.'),range=p[2].split('-'),a=+range[0],z=+(range[1]||range[0]),b=by[p[0]],c=b&&b.chapters[+p[1]-1];
    if(!c||!c.v[a-1]||!c.v[z-1])return null;
    return {code:p[0],c:+p[1],a:a,z:z,text:c.v.slice(a-1,z).join(' ')};
  }).filter(Boolean);
}

/* Vrije vraag: zoek in alle verzen en in de onderwerpen */
function buildIndex(data){
  var ver=[],df=Object.create(null),at=Object.create(null);
  data.forEach(function(b){b.chapters.forEach(function(c,ci){c.v.forEach(function(t,vi){
    var k=norm(t).split(' '),seen=Object.create(null);
    k.forEach(function(w){if(!seen[w]){seen[w]=1;df[w]=(df[w]||0)+1;}});
    at[b.code+'.'+(ci+1)+'.'+(vi+1)]=ver.length;
    ver.push({code:b.code,c:ci+1,a:vi+1,z:vi+1,text:t,k:k});
  });});});
  var boek=Object.create(null);data.forEach(function(b){norm(b.name).split(' ').forEach(function(w){if(w.length>2)boek[w]=1;});});
  return {ver:ver,df:df,at:at,vocab:Object.keys(df),boek:boek};
}
/* Synoniemen en woorden met dezelfde betekenis (vragen/synoniemen.json): een woord uit de vraag (homofiel, gerechtigheid, hebzucht) zoekt ook zijn gelijke woorden in de Bijbel, in SV en KJV. */
function maakSyn(lijst){
  var m=Object.create(null);
  (lijst||[]).forEach(function(c){c.nl.concat(c.en).forEach(function(w){var o=m[w]||(m[w]={nl:[],en:[]});c.nl.forEach(function(x){if(x!==w&&o.nl.indexOf(x)<0)o.nl.push(x);});c.en.forEach(function(x){if(x!==w&&o.en.indexOf(x)<0)o.en.push(x);});});});
  return m;
}
function forms(idx,w){
  /* alleen het getypte woord: geen synoniemen (gans staat niet in de tekst, dus geen geheel) */
  var base=[w],out=Object.create(null);
  base.forEach(function(b){
    if(idx.df[b])out[b]=1;
    var stem=b.length>4?b.replace(/(en|e|s|t)$/,''):b;
    if(stem.length>=4)idx.vocab.forEach(function(v){if(v.indexOf(stem)===0&&v.length<=stem.length+4)out[v]=1;});
  });
  /* De lading van het woord: woorden die in de Bijbel in dezelfde verzen voorkomen (via SV en KJV, zie lading.json), bv. verworpen, verwerpelijk, verachten. */
  var sy=idx.syn&&idx.syn[w];
  if(sy)(idx.enw?sy.nl:sy.en.concat(sy.nl)).forEach(function(x){if((idx.df[x]||0)>0&&(idx.df[x]||0)<=500)out[x]=1;});
  var lad=idx.lad&&idx.lad[w];
  if(lad&&(idx.df[w]||0)<=300)lad.forEach(function(x){if(idx.df[x])out[x]=1;});
  return Object.keys(out);
}
function search(idx,topics,q,max){
  var words=content(q);if(!words.length)return [];
  var N=idx.ver.length,terms=words.map(function(w){
    var f=forms(idx,w),n=0;f.forEach(function(x){n+=idx.df[x];});
    var set=Object.create(null);f.forEach(function(x){set[x]=1;});
    return {w:w,set:set,idf:n?Math.log(1+N/n):0};
  });
  /* onderwerpen waarvan de naam bij de vraag past geven hun verzen extra punten */
  var boost=Object.create(null);
  (topics||[]).forEach(function(t){
    var name=norm(t.n+' '+(t.e||'')).split(' ');
    var m=0,idf=0;
    terms.forEach(function(x){if(name.some(function(n){return n===x.w||x.set[n];})){m++;idf+=x.idf||1;}});
    if(!m)return;
    var head=norm(t.n).split(' ').length;
    var s=idf*(m/terms.length)*(m/Math.max(m,head))*(t.r.length>1?1:0.6);
    t.r.forEach(function(r){for(var v=r[2];v<=Math.min(r[3],r[2]+3);v++){var i=idx.at[r[0]+'.'+r[1]+'.'+v];if(i!==undefined&&!(boost[i]>=s))boost[i]=s;}});
  });
  var res=[];
  var about=/^(wie|who)\b/.test(norm(q))||/^(waar|wanneer|where|when)\b/.test(norm(q));
  var TEACH=/^(PSA|PRO|ECC|MAT|MRK|LUK|JHN|ROM|1CO|2CO|GAL|EPH|PHP|COL|1TH|2TH|1TI|2TI|TIT|HEB|JAS|1PE|2PE|1JN)$/;
  for(var i=0;i<N;i++){
    var v=idx.ver[i],score=0,matched=0;
    for(var j=0;j<terms.length;j++){
      var t=terms[j],hit=false;
      for(var k=0;k<v.k.length;k++)if(t.set[v.k[k]]){hit=true;break;}
      if(hit){score+=t.idf;matched++;}
    }
    var b=boost[i]||0;
    if(!matched&&!b)continue;
    /* woorden naast elkaar, zoals "geheel israel" */
    if(matched>1)for(var p=0;p+1<v.k.length;p++)for(var a=0;a+1<terms.length;a++)if(terms[a].set[v.k[p]]&&terms[a+1].set[v.k[p+1]])score+=3;
    var total=score*(0.4+0.6*matched/terms.length)+b*1.4;
    total*=1/(1+Math.max(0,v.k.length-30)/120);
    if(!about)total*=TEACH.test(v.code)?1.35:0.8;
    res.push({s:total,v:v});
  }
  res.sort(function(x,y){return y.s-x.s;});
  return res.slice(0,max).map(function(x){return x.v;});
}

/* Antwoorden met kopjes: elke benaming met verzen waarin die zelf zo genoemd wordt. */
var SECTIES={'Wie is Jezus?':[
['Als het Woord','As the Word','JHN.1.1 JHN.1.14 REV.19.13'],
['Als de Zoon van God','As the Son of God','MAT.16.15-17 MRK.1.1 JHN.20.31 1JN.4.15'],
['Als de Zoon des mensen','As the Son of man','MAT.8.20 MAT.16.13 LUK.19.10'],
['Als het Lam','As the Lamb','JHN.1.29 JHN.1.36 1PE.1.18-19'],
['Als de Christus','As the Christ','JHN.4.25-26 ACT.2.36'],
['Als Heere','As Lord','ROM.10.9 PHP.2.9-11'],
['Als de goede Herder','As the good Shepherd','JHN.10.11 JHN.10.14'],
['Als het Licht der wereld','As the Light of the world','JHN.8.12 JHN.9.5'],
['Als de Weg, de Waarheid en het Leven','As the Way, the Truth and the Life','JHN.14.6'],
['Als de Eerste en de Laatste','As the First and the Last','REV.1.17-18 REV.22.13']
]};
/* kopjes bij alle andere vaste vragen: #vraag, daarna kopNL~kopEN~verzen */
`#Wie is God?
Zijn Naam~His Name~EXO.3.14 EXO.34.6-7
Eén God~One God~DEU.6.4 ISA.45.5-6
Van eeuwigheid~From everlasting~PSA.90.2
Geest, licht en liefde~Spirit, light and love~JHN.4.24 1JN.1.5 1JN.4.8
#Wie is het Woord?
In den beginne~In the beginning~JHN.1.1 1JN.1.1
Het Woord is vlees geworden~The Word became flesh~JHN.1.14
Zijn naam: het Woord Gods~His name: the Word of God~REV.19.13
Het Woord in de hemel~The Word in heaven~1JN.5.7
#Wie is de Zoon van God?
De stem uit de hemel~The voice from heaven~MAT.3.17
Beleden als Zoon van God~Confessed as Son of God~MAT.16.16 JHN.20.31 1JN.4.15
Door God gegeven~Given by God~JHN.3.16-18
God heeft gesproken door de Zoon~God has spoken by the Son~HEB.1.1-3
#Wie is de Zoon des mensen?
Het gezicht van Daniël~The vision of Daniel~DAN.7.13-14
Jezus vraagt wie Hij is~Jesus asks who He is~MAT.16.13-16
Gekomen om te dienen en te zoeken~Came to serve and to seek~MRK.10.45 LUK.19.10
Uit de hemel en verhoogd~From heaven and lifted up~JHN.3.13-14
#Wie is het Lam?
Zie het Lam Gods~Behold the Lamb of God~JHN.1.29
Als een lam ter slachting~As a lamb to the slaughter~ISA.53.7 ACT.8.32-35
Het bloed van het Lam~The blood of the Lamb~1PE.1.18-19
Het Lam bij de troon~The Lamb at the throne~REV.5.6 REV.5.12
#Wie is de goede Herder?
Ik ben de goede Herder~I am the good Shepherd~JHN.10.11 JHN.10.14
De Heere is mijn Herder~The Lord is my Shepherd~PSA.23.1
De grote en overste Herder~The great and chief Shepherd~HEB.13.20 1PE.5.4
#Wie is het Licht?
Het licht der wereld~The light of the world~JHN.8.12 JHN.9.5
Johannes getuigt van het Licht~John bears witness of the Light~JHN.1.7-9
God is een Licht~God is light~1JN.1.5
#Wie is Immanuël?
De aankondiging bij Jesaja~Announced by Isaiah~ISA.7.14
Bij de geboorte van Jezus~At the birth of Jesus~MAT.1.21-23
#Wie is de Vader?
Onze Vader~Our Father~MAT.6.9
De Vader en de Zoon~The Father and the Son~JHN.14.8-11 JHN.17.1-3
Eén God, de Vader~One God, the Father~1CO.8.6 EPH.4.6
#Wie is de Trooster?
De Vader zal Hem geven~The Father will give Him~JHN.14.16-17 JHN.14.26
Door Jezus gezonden~Sent by Jesus~JHN.15.26 JHN.16.7
#Wie is de Heilige Geest?
Als Trooster~As the Comforter~JHN.14.16-17 JHN.14.26
Als Geest der waarheid~As the Spirit of truth~JHN.16.13
Uitgestort~Poured out~ACT.2.1-4
Liegen tegen de Heilige Geest~Lying to the Holy Spirit~ACT.5.3-4
Bidt voor ons~Intercedes for us~ROM.8.26
Woont in u~Dwells in you~1CO.3.16
#Wie is Johannes de Doper?
Zijn geboorte aangekondigd~His birth announced~LUK.1.13-17
Prediker in de woestijn~Preacher in the wilderness~MAT.3.1-3
Getuige van het Licht en het Lam~Witness of the Light and the Lamb~JHN.1.6-8 JHN.1.29
Wat Jezus over hem zei~What Jesus said about him~MAT.11.11
#Wie is Johannes?
Johannes de Doper~John the Baptist~LUK.1.13 MAT.3.1 JHN.1.6
Johannes, de zoon van Zebedeüs~John, the son of Zebedee~MAT.4.21
De discipel dien Jezus liefhad~The disciple whom Jesus loved~JHN.13.23 JHN.21.20-24
Johannes op Patmos~John on Patmos~REV.1.9
#Wie is gans Israël?
Geheel Israël zal zalig worden~All Israel shall be saved~ROM.11.25 ROM.11.26 ROM.11.27
Aangaande het evangelie en de verkiezing~Beloved for the fathers' sakes~ROM.11.28 ROM.11.29
Bijeenvergaderd tot één volk~Gathered as one nation~EZK.37.21-22
Israël naar het vlees~Israel after the flesh~1CO.10.18
Zo lang als zon en maan~As long as sun and moon~JER.31.35-36
Zij zullen Hem aanschouwen~They shall look upon Him~ZEC.12.10
#Wie is Israël?
De naam van Jakob~The name of Jacob~GEN.32.28 GEN.35.10
De kinderen Israëls als volk~The children of Israel as a people~EXO.1.7 DEU.7.6
In de brief aan de Romeinen~In the letter to the Romans~ROM.9.6 ROM.11.1
Abrahams zaad~Abraham's seed~GAL.3.29
#Wie is Abraham?
Geroepen door God~Called by God~GEN.12.1-3 HEB.11.8
Vader van veel volken~Father of many nations~GEN.17.5
Hij geloofde God~He believed God~ROM.4.3 GAL.3.6-9 JAS.2.23
#Wie is Mozes?
Zijn naam~His name~EXO.2.10
Geroepen en gezonden~Called and sent~EXO.3.10
Zachtmoedig profeet~Meek prophet~NUM.12.3 DEU.34.10
Zijn geloof~His faith~HEB.11.24-26
#Wie is David?
Gezalfd~Anointed~1SA.16.12-13
Tegenover Goliath~Facing Goliath~1SA.17.45
Gods belofte aan David~God's promise to David~2SA.7.12-16
Een man naar Gods hart~A man after God's heart~ACT.13.22
In het geslacht van Jezus~In the line of Jesus~MAT.1.1
#Wie is Paulus?
Bij Damascus~Near Damascus~ACT.9.3-6
Een uitverkoren vat~A chosen vessel~ACT.9.15
Zijn afkomst~His background~ACT.22.3 PHP.3.5-7
Apostel~Apostle~ROM.1.1 1TI.1.15
#Wie is Petrus?
Geroepen als visser~Called as a fisherman~MAT.4.18-19
Op deze petra~Upon this rock~MAT.16.18
Verloochening en tranen~Denial and tears~LUK.22.61-62
Weid Mijn schapen~Feed My sheep~JHN.21.15-17
Op de Pinksterdag~On the day of Pentecost~ACT.2.14
#Wie is Maria?
De aankondiging~The announcement~LUK.1.26-31 LUK.1.38
Haar lofzang~Her song of praise~LUK.1.46-49
Bij het kruis~At the cross~JHN.19.25-27
Met de discipelen in gebed~With the disciples in prayer~ACT.1.14
#Wie is de antichrist?
Vele antichristen~Many antichrists~1JN.2.18
Wie de Vader en de Zoon loochent~Who denies the Father and the Son~1JN.2.22
Wie Jezus niet belijdt~Who does not confess Jesus~1JN.4.3 2JN.1.7
De mens der zonde~The man of sin~2TH.2.3-4
#Wie is de Messias?
Aangekondigd door de profeten~Announced by the prophets~ISA.9.5-6 ISA.53.5 DAN.9.25
Wij hebben gevonden den Messias~We have found the Messiah~JHN.1.41
Ik ben het~I am He~JHN.4.25-26
#Wat is geloof?
Een vaste grond~The substance of things hoped for~HEB.11.1
God behagen~Pleasing God~HEB.11.6
Uit het gehoor~By hearing~ROM.10.17
Zalig door het geloof~Saved through faith~EPH.2.8-9
Geloof en werken~Faith and works~JAS.2.17
Alle dingen zijn mogelijk~All things are possible~MRK.9.23
#Wat is liefde?
Hoe de liefde is~What love is like~1CO.13.4-7
Gods liefde~The love of God~1JN.4.7-10 JHN.3.16 ROM.5.8
Elkander liefhebben~Loving one another~JHN.13.34-35
Het grote gebod~The great commandment~MAT.22.37-39
#Wat is genade?
Zalig uit genade~Saved by grace~EPH.2.8-9 ROM.3.23-24
Onder de genade~Under grace~ROM.6.14
Mijn genade is u genoeg~My grace is sufficient~2CO.12.9
Genade onderwijst~Grace teaches~TIT.2.11-12
#Wat is zonde?
Wat zonde genoemd wordt~What is called sin~1JN.3.4 JAS.4.17
Allen hebben gezondigd~All have sinned~ROM.3.23 1JN.1.8-9
De gevolgen~The consequences~ROM.6.23 ISA.59.2
#Hoe word ik behouden?
Geloof in den Heere Jezus~Believe on the Lord Jesus~ACT.16.30-31 JHN.3.16
Belijden en geloven~Confess and believe~ROM.10.9-13
Uit genade~By grace~EPH.2.8-9
Bekering en doop~Repentance and baptism~ACT.2.38
De weg tot den Vader~The way to the Father~JHN.14.6
#Hoe krijg ik vergeving?
Zonden belijden~Confessing sins~1JN.1.9 PSA.32.5
Wit als sneeuw~White as snow~ISA.1.18
Bekeert u~Repent~ACT.3.19
Door Zijn bloed~Through His blood~EPH.1.7
Zelf vergeven~Forgiving others~MAT.6.14-15
#Moet ik anderen vergeven?
Hoe dikwijls~How often~MAT.18.21-22
Gelijk u vergeven is~As you have been forgiven~EPH.4.32 COL.3.13
Bij het bidden~When you pray~MAT.6.14-15 MRK.11.25
#Hoe moet ik bidden?
Het onderwijs van Jezus~The teaching of Jesus~MAT.6.5-13
Met dankzegging, zonder ophouden~With thanksgiving, without ceasing~PHP.4.6-7 1TH.5.17 LUK.18.1
Voor elkander~For one another~JAS.5.16
Naar Zijn wil~According to His will~1JN.5.14
#Wat als ik bang ben?
Vrees niet, Ik ben met u~Fear not, I am with you~ISA.41.10 PSA.23.4
Op God vertrouwen~Trusting God~PSA.56.4
Vrede, kracht en liefde~Peace, power and love~JHN.14.27 2TI.1.7 1JN.4.18
#Wat als ik me zorgen maak?
Zijt niet bezorgd~Do not be anxious~MAT.6.25-34
Bidden in plaats van zorgen~Pray instead of worrying~PHP.4.6-7
Werp uw zorg op Hem~Cast your care on Him~1PE.5.7 PSA.55.23
#Wat als ik verdrietig ben?
God is nabij~God is near~PSA.34.19 PSA.147.3
Vertroost~Comforted~MAT.5.4 2CO.1.3-4
Komt tot Mij~Come to Me~MAT.11.28-30
Geen tranen meer~No more tears~REV.21.4
#Wat gebeurt er na de dood?
Opstanding en leven~Resurrection and life~JHN.11.25-26 1TH.4.13-17
Met Christus~With Christ~LUK.23.43 PHP.1.21-23
Het oordeel~The judgment~HEB.9.27 REV.20.12
#Wat is de hemel?
Het huis des Vaders~The Father's house~JHN.14.2-3 2CO.5.1
Ons burgerschap~Our citizenship~PHP.3.20
Nieuwe hemel en nieuwe aarde~New heaven and new earth~REV.21.1-4
Schatten in de hemel~Treasures in heaven~MAT.6.19-20
#Wat is de hel?
Wat Jezus erover zei~What Jesus said about it~MAT.10.28 MRK.9.43-48 MAT.25.41
De rijke man en Lazarus~The rich man and Lazarus~LUK.16.22-24
De poel des vuurs~The lake of fire~REV.20.14-15
#Wanneer komt Jezus terug?
Niemand weet dag of uur~No one knows the day or hour~MAT.24.36
Waakt~Watch~MAT.24.42-44 1TH.5.2
Hoe Hij komt~How He comes~ACT.1.11 1TH.4.16-17
Ik kom haastiglijk~I come quickly~REV.22.12
#Wat is de doop?
De opdracht~The commission~MAT.28.19 MRK.16.16
Bekering en doop~Repentance and baptism~ACT.2.38 ACT.8.36-38
Met Christus begraven~Buried with Christ~ROM.6.3-4
Behoudt door de opstanding~Saves through the resurrection~1PE.3.21
#Wat zegt de Bijbel over geld?
Geldgierigheid~Love of money~1TI.6.9-10 HEB.13.5
Schatten en twee heren~Treasures and two masters~MAT.6.19-21 MAT.6.24
Geven~Giving~PRO.3.9-10 2CO.9.7
#Wat zegt de Bijbel over het huwelijk?
Eén vlees~One flesh~GEN.2.24 MAT.19.4-6
Man en vrouw~Husband and wife~EPH.5.25-33 1CO.7.2
In ere~Held in honour~HEB.13.4
#Wat zegt de Bijbel over echtscheiding?
Bij de profeet Maleachi~In the prophet Malachi~MAL.2.16
Wat Jezus zei~What Jesus said~MAT.5.31-32 MAT.19.8-9 MRK.10.11-12
Wat Paulus schreef~What Paul wrote~1CO.7.10-15
#Wat is de sabbat?
De zevende dag~The seventh day~GEN.2.2-3
Het gebod~The commandment~EXO.20.8-11 ISA.58.13-14
Jezus over de sabbat~Jesus about the sabbath~MRK.2.27-28
In de brieven~In the letters~COL.2.16-17 HEB.4.9
#Wat zijn de tien geboden?
In Exodus~In Exodus~EXO.20.1-17
In Deuteronomium~In Deuteronomy~DEU.5.6-21
Wat Jezus zei~What Jesus said~MAT.22.37-40 JHN.14.15
#Waarom is er lijden?
Lijden en heerlijkheid~Suffering and glory~ROM.8.18 1PE.4.12-13
Medewerken ten goede~Working together for good~ROM.8.28 JAS.1.2-4
De blindgeborene~The man born blind~JHN.9.1-3
Goeden moed~Be of good cheer~JHN.16.33
#Wat is het doel van mijn leven?
God vrezen en dienen~Fear God~ECC.12.13 MIC.6.8
Liefhebben~Love~MAT.22.37-39
Tot Gods eer, tot goede werken~For God's glory, for good works~1CO.10.31 EPH.2.10
#Hoe is de wereld ontstaan?
In den beginne~In the beginning~GEN.1.1 GEN.1.26-27
Door het Woord~By the Word~JHN.1.3 PSA.33.6 HEB.11.3
Door en tot Hem~Through and for Him~COL.1.16
#Wat is het evangelie?
Gestorven, begraven, opgewekt~Died, buried, raised~1CO.15.1-4
Een kracht Gods~The power of God~ROM.1.16
Bekeert u en gelooft~Repent and believe~MRK.1.14-15 JHN.3.16
#Wat is de gemeente?
Mijn gemeente~My church~MAT.16.18
De eerste gemeente~The first church~ACT.2.42-47
Eén lichaam~One body~1CO.12.12-13 EPH.1.22-23
Samenkomen~Meeting together~HEB.10.24-25
#Wie is Adam?
Geschapen~Created~GEN.2.7
Na de val~After the fall~GEN.3.17-19
Adam en Christus~Adam and Christ~ROM.5.12 ROM.5.19 1CO.15.22 1CO.15.45
#Wie is Noach?
Rechtvaardig voor God~Righteous before God~GEN.6.8-9
De ark~The ark~GEN.6.13-14 GEN.7.1
Het verbond~The covenant~GEN.9.11-13
Prediker der gerechtigheid~Preacher of righteousness~HEB.11.7 2PE.2.5
#Wie is Izak?
De beloofde zoon~The promised son~GEN.21.1-3 GAL.4.28
Op de proef~The test~GEN.22.1-2 HEB.11.17-20
De belofte aan Izak~The promise to Isaac~GEN.26.2-5
#Wie is Jakob?
Geboorte~Birth~GEN.25.26
De droom bij Bethel~The dream at Bethel~GEN.28.12-15
Een nieuwe naam~A new name~GEN.32.28
Zijn zegen en geloof~His blessing and faith~GEN.49.1-2 HEB.11.21
#Wie is Jozef?
De dromer~The dreamer~GEN.37.3-5
Verkocht~Sold~GEN.37.28
In Egypte~In Egypt~GEN.39.2 GEN.41.41
Zijn broers~His brothers~GEN.45.4-8 GEN.50.20
#Wie is Elia?
Profeet~Prophet~1KI.17.1 1KI.18.36-39
Ten hemel~Taken up~2KI.2.11
Later genoemd~Mentioned later~MAL.4.5-6 MAT.17.3 JAS.5.17-18
#Wie is Salomo?
Zoon van David~Son of David~2SA.12.24
Gebed om wijsheid~Prayer for wisdom~1KI.3.9-12
De tempel~The temple~1KI.6.1 1KI.8.22-23
Zijn hart week af~His heart turned away~1KI.11.4
#Wie is Daniël?
Zijn voornemen~His resolve~DAN.1.8 DAN.2.48
Gebed en leeuwenkuil~Prayer and the lions' den~DAN.6.11 DAN.6.23
Bij Ezechiël~In Ezekiel~EZK.14.14
#Wie is Jona?
Geroepen en gevlucht~Called and fled~JON.1.1-3
In de vis~In the fish~JON.2.1 JON.2.10
In Nineve~In Nineveh~JON.3.1-5
Het teken van Jona~The sign of Jonah~MAT.12.40-41
#Wie is Job?
Oprecht~Upright~JOB.1.1
In het lijden~In suffering~JOB.1.21-22 JOB.2.10
Hersteld~Restored~JOB.42.10 JAS.5.11
#Wat zegt de Bijbel over alcohol?
Dronkenschap~Drunkenness~EPH.5.18 GAL.5.19-21 1CO.6.10
Waarschuwingen in Spreuken~Warnings in Proverbs~PRO.20.1 PRO.23.29-33
Een weinig wijn~A little wine~1TI.5.23
#Mag ik liegen?
Het gebod~The commandment~EXO.20.16 LEV.19.11
In Spreuken~In Proverbs~PRO.12.22
In de brieven~In the letters~EPH.4.25 COL.3.9
#Wat zegt de Bijbel over jaloezie?
In Spreuken~In Proverbs~PRO.14.30 PRO.27.4
Liefde is niet afgunstig~Love does not envy~1CO.13.4
In de brieven~In the letters~GAL.5.19-21 JAS.3.14-16
#Wat zegt de Bijbel over boosheid?
Toorn en zonde~Anger and sin~EPH.4.26-27 COL.3.8
Traag tot toorn~Slow to anger~JAS.1.19-20
In Spreuken~In Proverbs~PRO.15.1 PRO.29.11
#Wat zegt de Bijbel over hoogmoed?
Hoogmoed en val~Pride and fall~PRO.16.18 PRO.11.2
Genade aan de nederigen~Grace to the humble~JAS.4.6 1PE.5.5-6
Ootmoed~Humility~PHP.2.3
#Hoe voed ik mijn kinderen op?
Gods woorden doorgeven~Passing on God's words~DEU.6.6-7
In Spreuken~In Proverbs~PRO.22.6 PRO.13.24
Aan de vaders~To fathers~EPH.6.4 COL.3.21
#Hoe ga ik om met mijn ouders?
Eren~Honour~EXO.20.12
Gehoorzamen~Obey~EPH.6.1-3 COL.3.20
Luisteren en zorgen~Listen and care~PRO.23.22 1TI.5.4
#Hoe ga ik om met vijanden?
Wat Jezus zei~What Jesus said~MAT.5.43-45 LUK.6.27-28
Overwin het kwade door het goede~Overcome evil with good~ROM.12.17-21 PRO.25.21-22
#Wat als ik eenzaam ben?
God verlaat u niet~God will not forsake you~DEU.31.6 HEB.13.5 MAT.28.20
In de Psalmen~In the Psalms~PSA.25.16 PSA.68.7
#Wat als ik moe ben?
Rust bij Jezus~Rest with Jesus~MAT.11.28-30
Nieuwe kracht~New strength~ISA.40.29-31
Rust en slaap~Rest and sleep~PSA.23.1-3 PSA.127.2
#Wat als ik ziek ben?
Gebed voor zieken~Prayer for the sick~JAS.5.14-15
De Heere geneest~The Lord heals~PSA.103.2-3 EXO.15.26 PSA.41.4
Genoeg genade~Sufficient grace~2CO.12.9
#Wat als ik twijfel?
Roepen om hulp~Crying for help~MRK.9.24 MAT.14.31
Bidden om wijsheid~Asking for wisdom~JAS.1.5-6
Thomas~Thomas~JHN.20.27-29
Ontfermen over twijfelaars~Mercy on doubters~JUD.1.22
#Wat als ik in verzoeking kom?
Een uitkomst~A way of escape~1CO.10.13
Waar verzoeking vandaan komt~Where temptation comes from~JAS.1.13-15
Waakt en bidt~Watch and pray~MAT.26.41
Jezus is verzocht geweest~Jesus was tempted~HEB.4.15-16
#Hoe krijg ik wijsheid?
Bidden~Ask~JAS.1.5
De vreze des Heeren~The fear of the Lord~PRO.9.10
Zoeken~Seek~PRO.2.1-6 PRO.4.7
#Wat is hoop?
De God der hoop~The God of hope~ROM.15.13 JER.29.11
Wat men niet ziet~What is not seen~ROM.8.24-25
Anker der ziel~Anchor of the soul~HEB.6.19
Levende hoop~Living hope~1PE.1.3
#Hoe krijg ik vrede?
De vrede van Jezus~The peace of Jesus~JHN.14.27 JHN.16.33
Door gebed en vertrouwen~Through prayer and trust~PHP.4.6-7 ISA.26.3
Vrede bij God~Peace with God~ROM.5.1
#Wat zegt de Bijbel over werk?
Als voor den Heere~As for the Lord~COL.3.23
Arbeid~Labour~PRO.14.23 2TH.3.10 EPH.4.28
Van het begin~From the beginning~GEN.2.15
#Wat zegt de Bijbel over vriendschap?
In Spreuken~In Proverbs~PRO.17.17 PRO.18.24 PRO.27.17
De grootste liefde~The greatest love~JHN.15.13
Samen sterker~Two are better~ECC.4.9-10
#Wat zegt de Bijbel over de armen?
In de wet en Spreuken~In the law and Proverbs~DEU.15.11 PRO.19.17
Wat Jezus zei~What Jesus said~MAT.25.35-40
In de brieven~In the letters~GAL.2.10 JAS.2.5
#Wat zegt de Bijbel over de overheid?
Onderdanig zijn~Submitting~ROM.13.1-7 1PE.2.13-17
Voor haar bidden~Praying for them~1TI.2.1-2
God en de keizer~God and Caesar~ACT.5.29 MAT.22.21
#Wat zegt de Bijbel over tienden?
In de wet en de profeten~In the law and prophets~LEV.27.30 MAL.3.10
Wat Jezus zei~What Jesus said~MAT.23.23
In de brieven~In the letters~2CO.9.7 HEB.7.8
#Wat zegt de Bijbel over vasten?
Wat Jezus zei~What Jesus said~MAT.6.16-18
Bij de profeten~In the prophets~ISA.58.6-7 JOL.2.12
In de eerste gemeente~In the first church~ACT.13.2-3
#Wat zegt de Bijbel over gastvrijheid?
De opdracht~The instruction~HEB.13.2 ROM.12.13 1PE.4.9 1TI.3.2
Wat Jezus zei~What Jesus said~MAT.25.35 LUK.14.12-14
#Wie is Judas?
Een van de twaalven~One of the twelve~MAT.10.4
Een duivel van den beginne~A devil from the beginning~JHN.6.70-71
Een dief~A thief~JHN.12.4-6
De satan voer in hem~Satan entered him~LUK.22.3-4 JHN.13.2 JHN.13.27
Het verraad~The betrayal~MAT.26.14-16
De zoon des verderfs~The son of perdition~JHN.17.12
Zijn einde~His end~MAT.27.3-5 ACT.1.16-20
#Is de hel eeuwig?
Het eeuwige vuur~The eternal fire~MAT.25.41 MAT.25.46
Het vuur dat niet uitgeblust wordt~The fire that is not quenched~MRK.9.43-48
Eeuwig verderf~Everlasting destruction~2TH.1.9 JUD.1.6-7
De rook van hun pijniging~The smoke of their torment~REV.14.10-11
De poel des vuurs~The lake of fire~REV.20.10 REV.20.14-15
De opstanding ten eeuwigen smaad~Awake to everlasting contempt~DAN.12.2
#Wat zegt de Bijbel over transgender?
Schepping van man en vrouw~Creation of male and female~GEN.1.27 GEN.5.2
Van den beginne~From the beginning~MRK.10.6 MAT.19.4
Kleding~Clothing~DEU.22.5
Verminkten en gesnedenen~Eunuchs~MAT.19.12
#Heeft Judas Jezus verraden?
De afspraak~The agreement~MAT.26.14-16
In Gethsémané~In Gethsemane~MAT.26.47-50 LUK.22.47-48 JHN.18.2-5
Daarna~Afterwards~MAT.27.3-4 ACT.1.16
#Wat zei Jezus over Judas?
Een uit u is een duivel~One of you is a devil~JHN.6.70-71
Aan de maaltijd~At the supper~MAT.26.21-25 JHN.13.18-27
In Zijn gebed~In His prayer~JHN.17.12
Bij de kus~At the kiss~LUK.22.48
#Wanneer voer de satan in Judas?
Vóór het verraad~Before the betrayal~LUK.22.3-4
Aan het avondmaal~At the supper~JHN.13.2 JHN.13.27
Eerder gezegd~Said earlier~JHN.6.70-71
#Wie verraadde Jezus?
De afspraak van Judas~The agreement of Judas~MAT.26.14-16
Aan de maaltijd~At the supper~JHN.13.21-27
In de hof~In the garden~MAT.26.47-50 JHN.18.2-5
Daarna~Afterwards~MAT.27.3-4
#Waarom moest Jezus sterven?
Om onze overtredingen~For our transgressions~ISA.53.4-6 1CO.15.3 1PE.2.24
Opdat wij leven~That we may live~JHN.3.14-17
Gods liefde bewezen~God's love shown~ROM.5.6-8
Om ons tot God te brengen~To bring us to God~1PE.3.18
#Wat is de vrucht van de Geest?
De vrucht genoemd~The fruit named~GAL.5.22-23 EPH.5.9
Vrucht dragen~Bearing fruit~JHN.15.4-5
#Wat is wedergeboorte?
Wat Jezus zei~What Jesus said~JHN.3.3-8
Een nieuw schepsel~A new creature~2CO.5.17
In de brieven~In the letters~TIT.3.5 1PE.1.23
#Wie is God?
Het Woord was God~The Word was God~JHN.1.1 JHN.1.14
Jezus en God samen genoemd~Jesus and God named together~JHN.10.30 JHN.20.28 TIT.2.13 HEB.1.8
Vader, Zoon en Geest~Father, Son and Spirit~MAT.28.19 2CO.13.13
Zijn naam~His name~EXO.3.13-15 EXO.6.2
Eén God~One God~DEU.6.4 ISA.45.5-6 1CO.8.6 1TI.2.5
Als Schepper~As Creator~GEN.1.1 PSA.33.6-9 ISA.40.28 ACT.17.24-25 REV.4.11
Als Vader~As Father~PSA.103.13 MAT.6.9 2CO.6.18 EPH.4.6
Heilig~Holy~LEV.19.2 ISA.6.3 REV.4.8
Eeuwig en onveranderlijk~Eternal and unchanging~PSA.90.2 MAL.3.6 JAS.1.17
Almachtig~Almighty~GEN.17.1 JER.32.17 LUK.1.37
Alwetend en overal~All-knowing and everywhere~PSA.139.1-10 JER.23.23-24 HEB.4.13
Genadig en barmhartig~Gracious and merciful~EXO.34.6-7 PSA.103.8 JOL.2.13
Rechtvaardig~Righteous~DEU.32.4 PSA.7.12 ROM.2.5-6
Liefde~Love~JHN.3.16 ROM.5.8 1JN.4.8
Geest en licht~Spirit and light~JHN.4.24 1JN.1.5
#Wie is de satan?
Zijn namen~His names~MAT.12.24 2CO.4.4 2CO.6.15 REV.12.9 REV.9.11
In den hof~In the garden~GEN.3.1-5 2CO.11.3
Voor het aangezicht des Heeren~Before the Lord~JOB.1.6-12 JOB.2.1-7 ZEC.3.1-2
Als verzoeker~As the tempter~1CH.21.1 MAT.4.1-11 1TH.3.5
Als moordenaar en vader der leugen~As murderer and father of lies~JHN.8.44 1JN.3.8
Als engel des lichts~As an angel of light~2CO.11.14
Wat hij doet~What he does~MAT.13.19 LUK.13.16 LUK.22.31 JHN.13.2 ACT.5.3 2CO.2.10-11 1TH.2.18
Als briesende leeuw~As a roaring lion~1PE.5.8
Weerstaan~Resisting him~EPH.6.11-12 JAS.4.7 1PE.5.9
Overwonnen door Jezus~Defeated by Jesus~LUK.10.18 HEB.2.14 1JN.3.8 ROM.16.20
Zijn einde~His end~MAT.25.41 REV.20.1-3 REV.20.10
#Wie zijn de engelen?
Dienende geesten~Ministering spirits~PSA.104.4 HEB.1.7 HEB.1.14
Zij loven God~They praise God~PSA.103.20-21 PSA.148.2 NEH.9.6 REV.5.11-12
Bij de schepping~At the creation~JOB.38.4-7
Beschermen en helpen~Protect and help~PSA.34.8 PSA.91.11-12 DAN.6.23 ACT.12.7-11
Brengen boodschappen~Bring messages~GEN.22.11-12 LUK.1.11-13 LUK.1.26-33 MAT.1.20 LUK.2.9-14
Bij Jezus~With Jesus~MAT.4.11 LUK.22.43 MAT.28.2-7 ACT.1.10-11
Vreugde en aanbidding~Joy and worship~LUK.15.10 HEB.1.6
Niet aanbidden~Not to be worshipped~COL.2.18 REV.19.10 REV.22.8-9
Bij de wederkomst~At the second coming~MAT.13.39-41 MAT.25.31 2TH.1.7
Gabriël en Michaël~Gabriel and Michael~DAN.8.16 LUK.1.19 DAN.10.13 JUD.1.9 REV.12.7
#Wie zijn de gevallen engelen?
Engelen die gezondigd hebben~Angels that sinned~2PE.2.4 JUD.1.6
De draak en zijn engelen~The dragon and his angels~REV.12.7-9 MAT.25.41
De zonen Gods en de dochteren der mensen~The sons of God and daughters of men~GEN.6.1-4
Zij zullen geoordeeld worden~They will be judged~1CO.6.3
Overheden en machten der duisternis~Powers of darkness~EPH.6.12 COL.2.15
#Wie zijn de demonen?
Wat zij zijn~What they are~DEU.32.17 PSA.106.37 1CO.10.20
Zij kennen God en sidderen~They believe and tremble~JAS.2.19 MRK.1.23-24 LUK.4.41
Uitgeworpen door Jezus~Cast out by Jesus~MAT.8.16 MAT.8.28-32 MRK.5.1-13 LUK.8.2 MAT.17.18
Uitgeworpen in Zijn naam~Cast out in His name~LUK.10.17 MRK.16.17 ACT.16.16-18 ACT.19.13-16
Verleidende geesten~Deceiving spirits~1TI.4.1 REV.16.14
#Wie is Gabriël?
Bij Daniël~With Daniel~DAN.8.16 DAN.9.21-23
Bij Zacharias~With Zacharias~LUK.1.11-20
Bij Maria~With Mary~LUK.1.26-38
#Wie is Michaël?
De vorst~The prince~DAN.10.13 DAN.10.21 DAN.12.1
De aartsengel~The archangel~JUD.1.9
De strijd in den hemel~War in heaven~REV.12.7-9
#Wie is Mattheüs?
Geroepen uit het tolhuis~Called from the tax booth~MAT.9.9 MRK.2.14 LUK.5.27-28
De maaltijd in zijn huis~The feast in his house~MAT.9.10-13 LUK.5.29-32
Een van de twaalf~One of the twelve~MAT.10.2-4 MRK.3.16-19 LUK.6.13-16
Na de hemelvaart~After the ascension~ACT.1.13
#Wie is Marcus?
Het huis van zijn moeder~His mother's house~ACT.12.12
Met Barnabas en Saulus~With Barnabas and Saul~ACT.12.25 ACT.13.5 ACT.13.13
De scheiding~The parting~ACT.15.37-39
Weer bij Paulus~With Paul again~COL.4.10 2TI.4.11 PHM.1.24
Bij Petrus~With Peter~1PE.5.13
#Wie is Lucas?
De geneesheer~The physician~COL.4.14
Medearbeider van Paulus~Fellow worker of Paul~PHM.1.24 2TI.4.11
Zijn beschrijving aan Theofilus~His account to Theophilus~LUK.1.1-4 ACT.1.1
Op reis met Paulus~Travelling with Paul~ACT.16.10-13 ACT.20.5-6 ACT.27.1 ACT.28.16
#Wat zijn de zeven gemeenten?
Efeze~Ephesus~REV.2.1-7
Smyrna~Smyrna~REV.2.8-11
Pergamus~Pergamos~REV.2.12-17
Thyatire~Thyatira~REV.2.18-29
Sardis~Sardis~REV.3.1-6
Filadelfia~Philadelphia~REV.3.7-13
Laodicea~Laodicea~REV.3.14-22
#Wat is de gemeente van Efeze?
De brief aan de gemeente~The letter to the church~REV.2.1-7
Paulus te Efeze~Paul at Ephesus~ACT.19.1-10 ACT.20.17-31
De brief van Paulus~Paul's letter~EPH.1.1
#Wat is de gemeente van Smyrna?
De brief aan de gemeente~The letter to the church~REV.2.8-11
#Wat is de gemeente van Pergamus?
De brief aan de gemeente~The letter to the church~REV.2.12-17
#Wat is de gemeente van Thyatire?
De brief aan de gemeente~The letter to the church~REV.2.18-29
Lydia uit Thyatira~Lydia of Thyatira~ACT.16.14
#Wat is de gemeente van Sardis?
De brief aan de gemeente~The letter to the church~REV.3.1-6
#Wat is de gemeente van Filadelfia?
De brief aan de gemeente~The letter to the church~REV.3.7-13
#Wat is de gemeente van Laodicea?
De brief aan de gemeente~The letter to the church~REV.3.14-22
In de brief aan Kolosse~In the letter to Colossae~COL.2.1 COL.4.13-16
#Wat is de zondvloed?
God besluit de vloed~God decides on the flood~GEN.6.5-13
De ark~The ark~GEN.6.14-22
De wateren komen~The waters come~GEN.7.11-24
De wateren nemen af~The waters recede~GEN.8.1-19
Gods verbond~God's covenant~GEN.9.8-17
Later genoemd~Mentioned later~MAT.24.37-39 1PE.3.20 2PE.2.5
#Wat is de uittocht?
Het Pascha~The Passover~EXO.12.1-14
Het vertrek~The departure~EXO.12.31-42
Door de Schelfzee~Through the Red Sea~EXO.14.21-31
Later genoemd~Mentioned later~PSA.136.10-15 HEB.11.27-29
#Wat is de kruisiging?
Bij Mattheüs~In Matthew~MAT.27.32-54
Bij Marcus~In Mark~MRK.15.21-39
Bij Lukas~In Luke~LUK.23.33-47
Bij Johannes~In John~JHN.19.16-30
#Wat is de opstanding?
Het lege graf~The empty tomb~MAT.28.1-10 MRK.16.1-8 LUK.24.1-12 JHN.20.1-18
Gezien door velen~Seen by many~1CO.15.3-8
De opstanding der doden~The resurrection of the dead~JHN.11.25-26 1CO.15.20-22 1TH.4.16
#Wat is de hemelvaart?
De hemelvaart~The ascension~MRK.16.19 LUK.24.50-53 ACT.1.9-11
#Wat is Pinksteren?
De uitstorting~The outpouring~ACT.2.1-13
De rede van Petrus~Peter's sermon~ACT.2.14-21
Het feest in de wet~The feast in the law~LEV.23.15-21
#Wat zegt de Bijbel over homoseksualiteit?
In de wet~In the law~LEV.18.22 LEV.20.13
In de brieven~In the letters~ROM.1.24-27 1CO.6.9-11 1TI.1.8-11
Man en vrouw~Male and female~GEN.2.24 MAT.19.4-6
#Mag ik varkensvlees eten?
In de wet~In the law~LEV.11.7-8 DEU.14.8
Wat Jezus zei~What Jesus said~MRK.7.14-23
Het gezicht van Petrus~Peter's vision~ACT.10.9-16
In de brieven~In the letters~ROM.14.1-4 1TI.4.3-5 COL.2.16
#Wat zegt de Bijbel over zelfmoord?
Het leven is van God~Life belongs to God~DEU.32.39 1CO.6.19-20
Personen die zich het leven namen~People who took their own life~1SA.31.4-5 2SA.17.23 1KI.16.18 MAT.27.3-5
Wie niet meer wilde leven~Those who wished to die~1KI.19.4-8 JOB.3.11 JON.4.8
God is nabij~God is near~PSA.34.19 MAT.11.28
#Wat als ik depressief ben?
Roepen uit de diepte~Crying from the depths~PSA.42.6 PSA.88.1-4 PSA.130.1-6
Elia wilde niet meer~Elijah's despair~1KI.19.4-8
God is nabij~God is near~PSA.34.19 PSA.147.3 ISA.41.10
Komt tot Mij~Come to Me~MAT.11.28-30 1PE.5.7
#Wat als iemand is overleden?
Jezus weende~Jesus wept~JHN.11.32-36
Vertroosting~Comfort~PSA.34.19 MAT.5.4 2CO.1.3-4
De opstanding~The resurrection~JHN.11.25-26 1TH.4.13-18
Geen dood meer~No more death~REV.21.3-4
#Wat zegt de Bijbel over verslaving?
Overheerst worden~Being mastered~JHN.8.34-36 1CO.6.12 2PE.2.19
Wijn en sterke drank~Wine and strong drink~PRO.20.1 PRO.23.29-35 EPH.5.18
Vrij worden~Becoming free~ROM.6.12-14 GAL.5.1
Uitkomst~A way out~1CO.10.13
#Is Jezus God?
Het Woord was God~The Word was God~JHN.1.1 JHN.1.14
Wat Jezus zei~What Jesus said~JHN.8.58 JHN.10.30-33 JHN.14.9
Wat anderen zeiden~What others said~JHN.20.28 TIT.2.13 HEB.1.8
In de brieven~In the letters~PHP.2.5-11 COL.2.9
Jezus en de Vader~Jesus and the Father~JHN.14.28 JHN.17.3 1CO.8.6 1TI.2.5
#Wat zegt de Bijbel over Vader, Zoon en Heilige Geest?
Samen genoemd~Named together~MAT.28.19 2CO.13.13 1PE.1.2
Bij de doop van Jezus~At the baptism of Jesus~MAT.3.16-17
Eén God~One God~DEU.6.4 1CO.8.6
#Wat is de opname?
Opgenomen in de wolken~Caught up in the clouds~1TH.4.15-17
In een ogenblik~In a moment~1CO.15.51-52
De een aangenomen~One taken~MAT.24.37-42
Ik kom weder~I will come again~JHN.14.2-3
#Mag een vrouw preken?
Zwijgen in de gemeente~Silence in the church~1CO.14.34-35 1TI.2.11-14
Bidden en profeteren~Praying and prophesying~1CO.11.5 ACT.2.17-18 ACT.21.9
Vrouwen die spraken~Women who spoke~JDG.4.4 2KI.22.14 LUK.2.36-38 JHN.20.17-18
Medearbeiders~Fellow workers~ACT.18.26 ROM.16.1-7 GAL.3.28
#Wie was de eerste moordenaar?
Kaïn en Abel~Cain and Abel~GEN.4.8-11
Later genoemd~Mentioned later~1JN.3.12 JHN.8.44
#Hoe oud werd Methusalem?
Zijn leeftijd~His age~GEN.5.25-27
#Waar werd Jezus geboren?
In Bethlehem~In Bethlehem~MAT.2.1 LUK.2.4-7
Voorzegd~Foretold~MIC.5.1-2 MAT.2.4-6
#Waarom is er kwaad?
Door de zonde~Through sin~GEN.3.1-6 ROM.5.12
Uit het hart~From the heart~MRK.7.20-23 JAS.1.13-15
De boze~The evil one~JHN.8.44 1JN.5.19
Het einde van het kwaad~The end of evil~REV.21.3-4
#Wie schreef de Psalmen?
David~David~PSA.3.1 2SA.23.1-2
Asaf~Asaf~PSA.50.1 2CH.29.30
De kinderen van Korach~The sons of Korah~PSA.42.1
Salomo~Solomon~PSA.72.1 PSA.127.1
Mozes~Moses~PSA.90.1
Ethan en Heman~Ethan and Heman~PSA.88.1 PSA.89.1
#Hoeveel apostelen waren er?
De twaalf~The twelve~MAT.10.2-4 LUK.6.13-16
Matthias in de plaats van Judas~Matthias replaces Judas~ACT.1.23-26
Ook apostelen genoemd~Also called apostles~ACT.14.14 ROM.1.1 GAL.1.19
#Wat is het avondmaal?
Ingesteld door Jezus~Instituted by Jesus~MAT.26.26-29 MRK.14.22-25 LUK.22.14-20
In de gemeente~In the church~1CO.11.23-29 1CO.10.16-17 ACT.2.42
#Wat zegt de Bijbel over spreken in talen?
Beloofd en gebeurd~Promised and happening~MRK.16.17 ACT.2.1-11 ACT.10.44-46 ACT.19.6
Onderwijs van Paulus~Paul's teaching~1CO.12.10 1CO.13.1 1CO.14.1-5 1CO.14.27-28 1CO.14.39-40
#Wat zegt de Bijbel over genezing?
De Heere geneest~The Lord heals~EXO.15.26 PSA.103.2-3
Door de striemen~By His stripes~ISA.53.4-5 MAT.8.16-17 1PE.2.24
Gebed voor zieken~Prayer for the sick~JAS.5.14-16 MRK.16.18
Niet altijd weggenomen~Not always removed~2CO.12.7-9 2TI.4.20
#Wat zegt de Bijbel over uitverkiezing?
Uitverkoren~Chosen~EPH.1.4-5 ROM.8.29-30 ROM.9.10-18 1PE.1.1-2
God wil dat allen behouden worden~God would have all saved~1TI.2.3-4 2PE.3.9 JHN.3.16
Roeping en antwoord~Calling and response~MAT.22.14 JHN.6.37-44 REV.22.17
#Wat zegt de Bijbel over het ongeboren leven?
Gevormd in de moederschoot~Formed in the womb~PSA.139.13-16 JOB.31.15 JER.1.5
Het kind in de schoot~The child in the womb~LUK.1.41-44
In de wet~In the law~EXO.21.22-25 EXO.20.13
#Mag ik een tatoeage?
In de wet~In the law~LEV.19.28
Het lichaam~The body~1CO.6.19-20 1CO.10.31
#Wat zegt de Bijbel over seks en overspel?
Een vlees~One flesh~GEN.2.24 1CO.6.15-18 HEB.13.4
Overspel~Adultery~EXO.20.14 MAT.5.27-28 PRO.6.32
Hoererij~Sexual immorality~1CO.6.9-11 1CO.7.1-5 1TH.4.3-5
#Wat zegt de Bijbel over oorlog?
Oorlog in Israel~War in Israel~DEU.20.1-4 ECC.3.8
Vrede en vijanden~Peace and enemies~MAT.5.9 MAT.5.38-44 ROM.12.18-21
Geen oorlog meer~No more war~ISA.2.4 MIC.4.3
Oorlogen in de laatste tijd~Wars in the last days~MAT.24.6-7
#Wat zegt de Bijbel over de doodstraf?
Bij Noach en in de wet~Noah and the law~GEN.9.6 EXO.21.12-14
De overheid~Government~ROM.13.1-4
De overspelige vrouw~The woman caught in adultery~JHN.8.3-11
#Wat is het duizendjarig rijk?
Duizend jaren~A thousand years~REV.20.1-7
Bij de profeten~In the prophets~ISA.11.1-10 ISA.65.17-25 ZEC.14.9
#Wat zegt de Bijbel over de eindtijd?
Wat Jezus zei~What Jesus said~MAT.24.3-14 MAT.24.29-31
In de brieven~In the letters~2TI.3.1-5 2PE.3.3-13 1TH.5.1-6
Bij Daniel en in Openbaring~Daniel and Revelation~DAN.12.1-4 REV.21.1-5
#Wat is bekering?
De oproep~The call~MAT.3.2 MRK.1.15 ACT.2.38 ACT.17.30
Vruchten~Fruit~LUK.3.8-14 ACT.26.20
Blijdschap~Joy~LUK.15.7
#Wat zegt de Bijbel over aanbidding?
In geest en waarheid~In spirit and truth~JHN.4.23-24
Zingen en prijzen~Singing and praise~PSA.95.1-7 PSA.100.1-5 EPH.5.19
Het hele leven~All of life~ROM.12.1
#Wat zijn de gaven van de Geest?
De gaven~The gifts~1CO.12.4-11 ROM.12.6-8 EPH.4.11-13 1PE.4.10-11
Met liefde~With love~1CO.13.1-3
#Wat zegt de Bijbel over roken en drugs?
Het lichaam~The body~1CO.6.19-20 1CO.3.16-17
Niet overheerst worden~Not mastered~1CO.6.12 1PE.5.8`.split('\n').forEach(function(r){
  if(r.charAt(0)==='#'){var t=r.slice(1);this.t=t;SECTIES[t]=[];}
  else SECTIES[this.t].push(r.split('~'));
},{});
/* ---------- personen en plaatsen: alle deelonderwerpen en alle verzen met de naam ---------- */
function naamUit(q){
  var m=/^(?:wie|waar|wat) (?:is|zijn|was|waren|ligt|lag) (.+)$/.exec(norm(q))||/^(?:who|where|what) (?:is|are|was|were) (.+)$/.exec(norm(q))
    ||/^(?:wat zegt de bijbel over|alles over|vertel over|what does the bible say about|everything about) (.+)$/.exec(norm(q));
  if(!m)return '';
  var n=m[1].replace(/^(de|het|een|the|a) /,'');
  return n.length>1&&n.split(' ').length<=6?n:'';
}
/* spellingen: jacob/jakob, esau/ezau, uit het oosten/van het oosten */
function spellingen(n){
  var set={};set[n]=1;
  [[/c/g,'k'],[/k/g,'c'],[/s/,'z'],[/z/,'s'],[/ uit het /g,' van het ']].forEach(function(x){Object.keys(set).forEach(function(w){set[w.replace(x[0],x[1])]=1;});});
  return Object.keys(set);
}
var DUIDEND=/\b(type|typen|figuurlijk|zinnebeeld|symbool|symbolisch|voorbeeld van christus|figurative|typical|symbol)\b/i;
/* twee namen voor dezelfde persoon, in de Bijbeltekst zelf zo gezegd (Gen. 17, Richt. 6:32, Dan. 1:7, Joh. 1:42, Hand. 13:9) */
var ALIAS={nebukadnezar:'nebukadrezar',nebukadrezar:'nebukadnezar',abraham:'abram',abram:'abraham',sara:'sarai',sarai:'sara',paulus:'saulus',saulus:'paulus',petrus:'cefas',cefas:'petrus',gideon:'jerubbaal',jerubbaal:'gideon',daniel:'beltsazar',beltsazar:'daniel'};
/* Volledige indeling van een naam: elk vers waarin de naam staat komt in precies een deelonderwerp.
   "over": de titel noemt de naam (dan het hele gedeelte) of de naam vult het gedeelte. "ook": daar alleen genoemd (alleen die verzen). */
function volledig(dos,delen){
  var per={},over=[],ook=[],gedaan=Object.create(null),zeldzaam=dos.noemt.length<=40;
  dos.noemt.forEach(function(v){(per[v.code]=per[v.code]||[]).push(v);});
  Object.keys(delen).forEach(function(code){
    delen[code].forEach(function(x){
      var l=(per[code]||[]).filter(function(v){return !gedaan[code+v.c+':'+v.a]&&x[2].some(function(r){return v.c===r[0]&&v.a>=r[1]&&v.a<=r[2];});});
      var titel=' '+norm(x[0])+' '+norm(x[1])+' ',inTitel=dos.zoek.some(function(w){return titel.indexOf(' '+w+' ')>=0;});
      if(!l.length&&!inTitel)return;
      l.forEach(function(v){gedaan[code+v.c+':'+v.a]=1;});
      var lengte=x[2].reduce(function(t,r){return t+r[2]-r[1]+1;},0),isOver=inTitel||(l.length>=2&&l.length*4>=lengte);
      var verzen=[];
      if(inTitel)x[2].forEach(function(r){verzen.push({code:code,c:r[0],a:r[1],z:r[2],text:''});});
      else l.forEach(function(v){
        var r=x[2].filter(function(r){return v.c===r[0]&&v.a>=r[1]&&v.a<=r[2];})[0];
        var a=zeldzaam?Math.max(r[1],v.a-1):v.a,z=zeldzaam?Math.min(r[2],v.a+1):v.a,vorige=verzen[verzen.length-1];
        if(zeldzaam&&vorige&&vorige.c===v.c&&a<=vorige.z+1)vorige.z=Math.max(vorige.z,z);else verzen.push({code:code,c:v.c,a:a,z:z,text:v.text});
      });
      (isOver?over:ook).push({code:code,nl:x[0],en:x[1],verzen:verzen,n:inTitel?lengte:l.length});
    });
  });
  return {over:over,ook:ook,gedaan:Object.keys(gedaan).length};
}
function dossier(naam,topics,idx){
  var sp=spellingen(naam);if(ALIAS[naam])sp.push(ALIAS[naam]);
  var subs=[],gezien={};
  var lang=naam.indexOf(' ')>0;
  topics.forEach(function(t){
    var vol=norm(t.n),kop=norm(String(t.n).split(':')[0]),en=norm(String(t.e||'').split(':')[0]);
    var raak=sp.indexOf(kop)>=0||sp.indexOf(en)>=0||(lang&&sp.some(function(x){return (' '+vol+' ').indexOf(' '+x+' ')>=0;}));
    if(!raak||DUIDEND.test(t.n+' '+(t.e||''))||gezien[t.n]||!t.r.length)return;
    gezien[t.n]=1;subs.push(t);
  });
  subs.sort(function(a,b){return b.r.length-a.r.length;});
  var vormen=sp.concat(sp.map(function(x){return x+'s';}));
  var noemt=idx.ver.filter(function(v){var t=' '+v.k.join(' ')+' ';return vormen.some(function(x){return t.indexOf(' '+x+' ')>=0;});});
  return {subs:subs,noemt:noemt};
}
function onderwerpVerzen(t,idx){
  var uit=[];
  t.r.forEach(function(r){var i=idx.at[r[0]+'.'+r[1]+'.'+r[2]];if(i!==undefined){var v=idx.ver[i];uit.push({code:r[0],c:r[1],a:r[2],z:r[3],text:v.text});}});
  return uit;
}
/* Onderwerp van een vraag: de naam, anders alle inhoudswoorden samen, anders het zeldzaamste woord. */
var VRAAGWOORD=/^(wie|wat|waar|waarom|wanneer|hoe|welke|moet|mag|kan|is|zijn|heeft|who|what|where|why|when|how|which|can|may|did|does|is)\b/;
/* De meest voorkomende eigennaam die op een letter na gelijk is; alleen als het woord zelf nergens in de Bijbel staat. */
function bijnaam(w,idx){
  eigennaam(w,idx);
  if(idx.hoofd[w])return '';
  var best='',n=0;
  Object.keys(idx.hoofd).forEach(function(k){
    var d=k.length-w.length;if(d>1||d<-1||k.charAt(0)!==w.charAt(0))return;
    var i=0;while(i<w.length&&w.charAt(i)===k.charAt(i))i++;
    var gelijk=w.slice(i+(d<=0?1:0))===k.slice(i+(d>=0?1:0));
    var x=idx.hoofd[k];if(gelijk&&x[0]>x[1]*0.9&&x[1]>n){best=k;n=x[1];}
  });
  return best;
}
/* Elke term die in de Bijbeltekst staat: namen exact (ook met -s), gewone woorden ook in andere vormen. */
var TITEL=/^(koning|koningin|profeet|apostel|discipel|stad|dorp|land|berg|rivier|king|queen|prophet|apostle|city|village|land of) (?=.)/;
var RAND={des:1,der:1,den:1,ten:1,ter:1,zegt:1,bijbel:1,over:1,komt:1,gebeurt:1,betekent:1,term:1,alles:1,echt:1,eigenlijk:1,bedoelt:1,staat:1,vers:1,verzen:1,vertel:1,uitleg:1,about:1,bible:1,say:1,says:1,does:1,mean:1,means:1,tell:1,me:1,verses:1,verse:1};
function groep(w,idx){
  /* eerst alleen het woord zelf met zijn vormen; pas als dat niet in de tekst staat (bang, boos) komen verwante woorden uit SYN */
  if(!eigennaam(w,idx)){var e=vormenVan(w,idx,true);return e.length?e:vormenVan(w,idx);}
  var o=Object.create(null);spellingen(w).forEach(function(x){[x,x+'s'].forEach(function(y){if(idx.df[y])o[y]=1;});});return Object.keys(o);
}
/* alleen echte woordvormen (meervoud, verbuiging), zodat "stam" niet "stampte" meeneemt */
var UITGANG=/^(|e|n|s|t|d|en|es|er|ed|te|de|ene|enen|ers|ten|den|eren|ion|ing|lijk|lijke|dag|dagen)$/;
function vormenVan(w,idx,alleen){
  var o=Object.create(null),basis=alleen?[w]:(SYN[w]||[w]);
  basis.forEach(function(b){
    if(idx.df[b])o[b]=1;
    var kort=b.replace(/(en|e|s)$/,''),stam=kort.length>=3?kort:b;
    idx.vocab.forEach(function(v){
      if(v.indexOf(stam)!==0)return;
      var r=v.slice(stam.length);
      if(UITGANG.test(r)||(r.charAt(0)===stam.charAt(stam.length-1)&&UITGANG.test(r.slice(1))))o[v]=1;
    });
  });
  return Object.keys(o);
}
function termWoorden(q,idx){
  /* woorden die in meer dan 12% van de verzen staan zeggen niets (werkt in elke vertaling) */
  return content(q).filter(function(w){return !RAND[w]&&!(idx.df[w]>idx.ver.length*0.12&&!/^(god|here|heere|lord)$/.test(w));});
}
function metAlle(groepen,idx){
  return idx.ver.filter(function(v){var t=' '+v.k.join(' ')+' ';return groepen.every(function(g){return g.some(function(x){return t.indexOf(' '+x+' ')>=0;});});});
}
function onderwerp(q,topics,idx){
  var nq=norm(q),naam=naamUit(q),los=!naam&&!VRAAGWOORD.test(nq);
  if(los)naam=nq.replace(/^(de|het|een|the|a) /,'');
  var termvraag=!!naam&&naam.split(' ').length<=6;
  if(termvraag)naam=naam.replace(/^(de|het|een|the|a) /,'').replace(TITEL,'');
  if(termvraag&&naam.indexOf(' ')<0&&!STOP[naam]){
    /* een woord: een naam met alle onderwerpen, ook bij een typfout van een letter */
    var kand=[naam];
    for(var i=0;i<kand.length;i++){
      if(!eigennaam(kand[i],idx))continue;
      var d=dossier(kand[i],topics,idx);
      if(d.noemt.length){if(i)d.verbeterd=[naam,kand[i]];d.zoek=spellingen(kand[i]);d.naam=true;d.vraag=q;return d;}
    }
  }
  var woorden=termWoorden(termvraag?naam:q,idx);if(!woorden.length)return null;
  var groepen=woorden.map(function(w){return groep(w,idx);});
  var noemt=metAlle(groepen,idx),zoek=[].concat.apply([],groepen);
  var subs=woorden.length===1?dossier(woorden[0],topics,idx).subs:[];
  if(!noemt.length&&!subs.length)return null;
  /* een term (geen omschrijvende vraag): toon alle verzen ervan, ingedeeld */
  return {subs:subs,noemt:noemt,zoek:zoek,vraag:q,naam:noemt.length>0&&(termvraag||woorden.length===1)};
}
/* delen: {BOEK:[[titelNL,titelEN,[[hoofdstuk,van,tot],..]],..]}. Alleen wat echt over de vraag gaat:
   een deel telt als er een getoond vers in staat (vast), of de titel het onderwerp noemt, of het onderwerp er een flink deel van vult
   (minstens 2 verzen en een kwart). Een losse vermelding is niet genoeg. Bij zeldzame namen (hooguit 40 verzen) telt elke vermelding. */
/* Eigennaam (persoon of plaats): staat in de Statenvertaling bijna altijd met een hoofdletter. God en Heere tellen niet mee:
   die staan overal. Woorden als vader, woord, lam of licht zijn geen naam. */
function eigennaam(zin,idx){
  var c=idx.hoofd;
  if(!c){c=idx.hoofd=Object.create(null);idx.ver.forEach(function(v){(String(v.text).match(/[A-Za-zÀ-ÿ]+/g)||[]).forEach(function(w){var k=norm(w),x=c[k]||(c[k]=[0,0]);x[1]++;if(w.charAt(0)!==w.charAt(0).toLowerCase())x[0]++;});});}
  return norm(zin).split(' ').some(function(w){return !/^(god|gods|heer|here|heere|heeren)$/.test(w)&&c[w]&&c[w][0]>c[w][1]*0.9&&!STOP[w];});
}
function koppel(d,delen,vast){
  function per(l){var o={};l.forEach(function(v){(o[v.code]=o[v.code]||[]).push(v);});return o;}
  var noemt=per(d.noemt),moet=per(vast),zeldzaam=d.noemt.length<=40,uit={};
  function inDeel(v,x){return x[2].some(function(r){return v.c===r[0]&&v.a<=r[2]&&(v.z||v.a)>=r[1];});}
  Object.keys(delen).forEach(function(code){
    var l=delen[code].filter(function(x){
      if((moet[code]||[]).some(function(v){return inDeel(v,x);}))return true;
      var titel=' '+norm(x[0])+' '+norm(x[1])+' ';
      if(d.zoek.some(function(w){return titel.indexOf(' '+w+' ')>=0;}))return true;
      var n=(noemt[code]||[]).filter(function(v){return inDeel(v,x);}).length;
      if(!n)return false;
      var lengte=x[2].reduce(function(t,r){return t+r[2]-r[1]+1;},0);
      return zeldzaam||(n>=2&&n*4>=lengte);
    });
    if(l.length)uit[code]=l;
  });
  return uit;
}
/* Hoe specifieker de vraag, hoe smaller: bij een vaste of samengestelde vraag alleen de delen van de getoonde verzen;
   bij een naam ook de delen die echt over die naam gaan. */
function compleet(d,fixed,list,delen,data,idx){
  var vast=list.slice();
  if(fixed&&SECTIES[fixed[0]])SECTIES[fixed[0]].forEach(function(x){vast=vast.concat(parseRefs(x[2],data));});
  if(!d){if(!vast.length)return null;d={subs:[],noemt:[],zoek:[]};}
  var bron=d;
  if(d.naam&&fixed&&!eigennaam(naamUit(fixed[0]),idx))d.naam=false;
  if(!d.naam){
    /* samengestelde vraag: alleen verzen waarin alle woorden samen staan */
    if(!fixed)vast=vast.concat(content(d.vraag||'').length>1?d.noemt:[]);
    bron={noemt:!fixed&&content(d.vraag||'').length===1?d.noemt:[],zoek:[]};
    d.subs=fixed?[]:d.subs;
  }
  d.delen=koppel(bron,delen,vast);d.alle=delen;
  /* vaste verzen die in geen enkel deel vallen (bijv. 1 Korintiërs 10:18) worden als eigen blok getoond, anders verdwijnen ze */
  if(fixed&&list&&list.length){
    var dek=function(v){return (d.delen[v.code]||[]).some(function(x){return x[2].some(function(r){return v.c===r[0]&&v.a<=r[2]&&(v.z||v.a)>=r[1];});});};
    list.forEach(function(v){if(!dek(v)){(d.delen[v.code]=d.delen[v.code]||[]).push(['Overige verzen','',[[v.c,v.a,v.z||v.a]]]);}});
  }
  return d;
}
var OUD={duivel:'satan duivel verzoeker boze',satan:'satan duivel verzoeker boze',duivels:'satan duivelen',verzoeker:'satan duivel',messias:'christus gezalfde',christus:'messias gezalfde',heilige:'heilige heiligen',liep:'wandelde wandelende wandelen',lopen:'wandelen wandelde',boot:'schip scheepje ark',schip:'schip scheepje',storm:'storm onweder',slaapt:'sliep slapende',sliep:'sliep slapende',
reus:'goliath reus reuzen',ezel:'ezel ezelin',sprak:'sprak zeide spreken',talen:'taal spraak talen tongen',verschillende:'verwarde verwarren',vis:'vis walvis ingewand',buik:'buik ingewand',
muren:'muur muren',vielen:'viel vielen',kind:'kind kindeken knechtje',tweeen:'delen doorsnijdt',sneed:'zwaard delen doorsnijdt',oven:'oven ovens',geworpen:'geworpen wierpen',
heuvel:'berg',klom:'klom opgeklommen',veranderde:'geworden veranderd',veranderd:'geworden werd',sterk:'kracht sterk',haar:'haar haarlokken',blind:'blind niet zag',weg:'weg',
dood:'dood doden gestorven',drie:'drie driemaal',keer:'maal driemaal',lier:'harpen harp',wagen:'wagen',hemel:'hemel',stenen:'stenen stenen',tafelen:'tafelen',penningen:'penningen',
gewonde:'wonden halfdood',medemens:'naaste',zoon:'zoon',terugkwam:'wederkerende kwam',hielp:'verbond ontfermd',droom:'droom droomde',gooide:'wierp',doopte:'gedoopt doopte'};
/* Bekende verhalen: trefwoorden -> het gedeelte. Alleen verwijzingen, geen uitleg. */
var VERHALEN=[
["liep.*(water|zee)|walk.*water", "Jezus wandelt op de zee", "Jesus walks on the sea", "MAT.14.22-33"],
["ezel.*(sprak|praat|spreekt)|(sprekende|talking) (ezel|donkey)|donkey.*spoke", "De ezelin van Bileam", "Balaam's donkey", "NUM.22.21-33"],
["klom.*boom|boom.*klom|zacheus|zaccheus", "Zacheüs in de boom", "Zacchaeus in the tree", "LUK.19.1-10"],
["vurige oven|brandende oven|fiery furnace", "De drie mannen in de vurige oven", "The three men in the furnace", "DAN.3.19-28"],
["leeuwenkuil|kuil.*leeuw|lions den", "Daniël in de leeuwenkuil", "Daniel in the lions' den", "DAN.6.17-24"],
["goliath|(versloeg|doodde).*reus|killed.*giant", "David en Goliath", "David and Goliath", "1SA.17.40-51"],
["(buik|ingewand).*vis|vis.*(buik|ingeslikt|opgeslokt)|walvis|whale", "Jona in de vis", "Jonah in the fish", "JON.1.17 JON.2.1-10"],
["muren.*(viel|val|jericho)|(viel|vielen).*muren|jericho.*(viel|muur)|walls.*jericho", "De muren van Jericho", "The walls of Jericho", "JOS.6.12-20"],
["lazarus|vier dagen.*(dood|graf)|na vier dagen", "De opwekking van Lazarus", "The raising of Lazarus", "JHN.11.38-44"],
["verloochen|haan kraai|denied.*(three|jesus)", "Petrus verloochent Jezus", "Peter denies Jesus", "MAT.26.69-75"],
["water.*wijn|bruiloft.*kana|water.*wine", "De bruiloft te Kana", "The wedding at Cana", "JHN.2.1-11"],
["tien geboden|stenen tafelen|ten commandments", "De tien geboden", "The ten commandments", "EXO.20.1-17"],
["(stil|bedaar).*storm|storm.*(stil|jezus)|calm.*storm", "Jezus stilt de storm", "Jesus calms the storm", "MRK.4.35-41"],
["(bouwde|bouwt|maakte).*(ark|boot)|ark.*noach|noach", "Noach en de ark", "Noah and the ark", "GEN.6.13-22 GEN.7.17-24"],
["toren.*(babel|talen|spraak)|spraakverwarring|babel.*toren|tower.*babel", "De toren van Babel", "The tower of Babel", "GEN.11.1-9"],
["(sneed|delen|doorsnij|snijden).*kind|salomo.*(oordeel|twee vrouwen)", "Het oordeel van Salomo", "The judgment of Solomon", "1KI.3.16-28"],
["rode zee|schelfzee|zee.*(spleet|gekliefd)|red sea", "De doortocht door de Schelfzee", "Crossing the Red Sea", "EXO.14.13-31"],
["brandende (braam|bos)|braambos|burning bush", "De brandende braambos", "The burning bush", "EXO.3.1-6"],
["manna|brood uit de hemel", "Het manna", "The manna", "EXO.16.11-31"],
["gouden kalf|golden calf", "Het gouden kalf", "The golden calf", "EXO.32.1-8"],
["tien plagen|plagen.*egypte|plagues", "De plagen in Egypte", "The plagues of Egypt", "EXO.7.14-21 EXO.12.29-30"],
["pascha|paaslam|passover", "Het pascha", "The passover", "EXO.12.1-14"],
["(boom.*kennis|slang.*(eva|vrouw)|verboden vrucht|zondeval)", "De zondeval", "The fall", "GEN.3.1-19"],
["kain|abel", "Kaïn en Abel", "Cain and Abel", "GEN.4.1-16"],
["(offer|offerde).*izak|izak.*(offer|geofferd)", "Abraham offert Izak", "Abraham offers Isaac", "GEN.22.1-13"],
["sodom|gomorra|zoutpilaar", "Sodom en Gomorra", "Sodom and Gomorrah", "GEN.19.12-26"],
["jakob.*(ladder|droom)|ladder", "De droom van Jakob", "Jacob's dream", "GEN.28.10-17"],
["(worstel).*|jakob.*worstel", "Jakob worstelt", "Jacob wrestles", "GEN.32.24-30"],
["(veelkleurige|veelvervige) rok|jozef.*(verkocht|broers|kuil)", "Jozef door zijn broers verkocht", "Joseph sold", "GEN.37.23-28"],
["mozes.*(kistje|biezen|geboorte|baby)|biezen kistje", "De geboorte van Mozes", "The birth of Moses", "EXO.2.1-10"],
["(water.*rots|rots.*water|sloeg.*rots)", "Water uit de rots", "Water from the rock", "EXO.17.1-7 NUM.20.7-12"],
["koperen slang|bronze serpent", "De koperen slang", "The bronze serpent", "NUM.21.5-9 JHN.3.14-15"],
["zon.*(stil|staan)|sun stood", "De zon staat stil", "The sun stands still", "JOS.10.12-14"],
["gideon|vlies", "Gideon", "Gideon", "JDG.6.36-40 JDG.7.1-8"],
["simson|delila|samson", "Simson", "Samson", "JDG.16.15-30"],
["ruth|boaz", "Ruth en Boaz", "Ruth and Boaz", "RUT.1.16-17 RUT.4.13-17"],
["samuel.*(riep|roeping|geroepen)", "De roeping van Samuël", "The call of Samuel", "1SA.3.1-10"],
["david.*bathseba|bathseba|bathsheba", "David en Bathseba", "David and Bathsheba", "2SA.11.1-5 2SA.12.1-14"],
["(elia).*(baal|karmel|vuur)|karmel", "Elia op Karmel", "Elijah on Carmel", "1KI.18.21-39"],
["raven.*elia|elia.*(raven|vurige wagen|hemel)|vurige wagen", "Elia", "Elijah", "1KI.17.2-6 2KI.2.11"],
["naaman|melaats.*jordaan", "Naäman", "Naaman", "2KI.5.9-14"],
["(hand|schrift).*(muur|wand)|belsazar|writing.*wall", "Het schrift op de wand", "The writing on the wall", "DAN.5.5-6 DAN.5.25-28"],
["esther|haman", "Esther", "Esther", "EST.4.13-16 EST.7.1-6"],
["(verloren zoon|prodigal)", "De verloren zoon", "The prodigal son", "LUK.15.11-32"],
["barmhartige samaritaan|samaritaan|samaritan", "De barmhartige Samaritaan", "The good Samaritan", "LUK.10.30-37"],
["zaaier|sower", "De zaaier", "The sower", "MAT.13.3-9 MAT.13.18-23"],
["verloren schaap|lost sheep", "Het verloren schaap", "The lost sheep", "LUK.15.3-7"],
["talenten|talents", "De talenten", "The talents", "MAT.25.14-30"],
["(tien maagden|wijze.*dwaze|virgins)", "De tien maagden", "The ten virgins", "MAT.25.1-13"],
["mosterdzaad|mustard", "Het mosterdzaad", "The mustard seed", "MAT.13.31-32"],
["bergrede|zaligsprekingen|zalig zijn|beatitudes|sermon.*mount", "De zaligsprekingen", "The beatitudes", "MAT.5.1-12"],
["onze vader|lords prayer", "Het Onze Vader", "The Lord's prayer", "MAT.6.9-13"],
["(vijf|5) (broden|brood)|spijzig.*(duizend|schare)|five.*loaves|5000|vijfduizend", "De spijziging van vijfduizend", "Feeding the five thousand", "JHN.6.1-14"],
["(geboren|geboorte).*jezus|jezus.*(geboren|geboorte)|bethlehem|kerst|born.*jesus", "De geboorte van Jezus", "The birth of Jesus", "LUK.2.1-14 MAT.1.18-23"],
["herodes.*(kind|jongetjes)|kinderen.*bethlehem|kindermoord|herod.*(children|babies)","De kinderen te Bethlehem","The children at Bethlehem","MAT.2.16-18"],
["wijzen.*(oosten|ster)|wise men", "De wijzen uit het oosten", "The wise men", "MAT.2.1-12"],
["(doop|gedoopt|doopte).*jezus|jezus.*(doop|gedoopt)", "De doop van Jezus", "The baptism of Jesus", "MAT.3.13-17"],
["(verzoek|verzocht).*(woestijn|duivel|jezus)|jezus.*(woestijn|verzocht)", "De verzoeking in de woestijn", "The temptation", "MAT.4.1-11"],
["verheerlijk.*berg|transfiguration", "De verheerlijking op de berg", "The transfiguration", "MAT.17.1-8"],
["blind.*(zien|genas|geboren)|blindgeborene", "De blindgeborene", "The man born blind", "JHN.9.1-7"],
["samaritaanse vrouw|vrouw.*(put|bron)", "De Samaritaanse vrouw", "The woman at the well", "JHN.4.5-26"],
["overspel.*vrouw|vrouw.*overspel|eerste steen", "De overspelige vrouw", "The woman caught in adultery", "JHN.8.1-11"],
["intocht|jezus.*ezel|palmzondag", "De intocht in Jeruzalem", "The entry into Jerusalem", "MAT.21.1-11"],
["tempel.*(reinig|geldwissel|tafels)|wisselaars", "De reiniging van de tempel", "Cleansing the temple", "JHN.2.13-17 MAT.21.12-13"],
["voeten.*wass|wash.*feet", "De voetwassing", "The washing of feet", "JHN.13.3-15"],
["(judas|verraad|verraden|zilverling|penningen)", "Het verraad van Judas", "The betrayal", "MAT.26.14-16 MAT.27.3-5"],
["gethsemane|gethsemane", "Gethsemané", "Gethsemane", "MAT.26.36-46"],
["pilatus|barabbas", "Jezus voor Pilatus", "Jesus before Pilate", "MAT.27.11-26"],
["thomas.*(twijfel|geloof|vinger)|ongelovige thomas|doubting thomas", "Thomas", "Thomas", "JHN.20.24-29"],
["emmaus", "De Emmaüsgangers", "The road to Emmaus", "LUK.24.13-32"],
["(paulus|saulus).*(bekeer|bekering|damascus|licht)|damascus", "De bekering van Paulus", "Paul's conversion", "ACT.9.1-19"],
["ananias.*saffira|saffira", "Ananias en Saffira", "Ananias and Sapphira", "ACT.5.1-11"],
["(stefanus|stephen|gestenigd.*eerste|eerste martelaar)", "Stefanus", "Stephen", "ACT.7.54-60"],
["moorman|kamerling", "De kamerling uit Moorenland", "The Ethiopian", "ACT.8.26-39"],
["cornelius", "Cornelius", "Cornelius", "ACT.10.1-8 ACT.10.44-48"],
["(petrus.*(gevangen|engel)|engel.*gevangenis)", "Petrus uit de gevangenis", "Peter freed", "ACT.12.5-11"],
["(gevangenbewaarder|filippi.*gevangen|paulus.*silas)", "Paulus en Silas in de gevangenis", "Paul and Silas", "ACT.16.23-34"],
["schipbreuk|shipwreck", "De schipbreuk van Paulus", "Paul's shipwreck", "ACT.27.39-44"],
["wapenrusting|armor of god|armour", "De wapenrusting Gods", "The armour of God", "EPH.6.10-18"],
["vrucht.*geest|fruit.*spirit", "De vrucht van de Geest", "The fruit of the Spirit", "GAL.5.22-23"],
["nieuw(e)? jeruzalem|nieuwe hemel|new jerusalem", "Het nieuwe Jeruzalem", "The new Jerusalem", "REV.21.1-5"],
["antichrist", "De antichrist", "The antichrist", "1JN.2.18-22 2TH.2.3-4"],
["(666|merkteken|getal van het beest)", "Het merkteken van het beest", "The mark of the beast", "REV.13.16-18"],
["armageddon", "Armageddon", "Armageddon", "REV.16.14-16"]
].map(function(r){var it=[r[1],r[2],'',r[3]];SECTIES[r[1]]=SECTIES[r[1]]||[[r[1],r[2],r[3]]];return [new RegExp("\\b(?:"+r[0]+")"),it];});
function verhaal(q){var n=norm(q);if(/^(wie|who) (is|was) (de |the )?[a-z]+$/.test(n)&&!/(antichrist|samaritaan|zaaier)/.test(n))return null;for(var i=0;i<VERHALEN.length;i++)if(VERHALEN[i][0].test(n))return VERHALEN[i][1];return null;}
/* Aanvullingen: ook gedeeltes die het onderwerp omschrijven zonder het woord te noemen. */
(function(){var k='';"#Wie is Jezus?\nAls Schepper~As Creator~JHN.1.3 COL.1.16-17 HEB.1.2\nAls het beeld Gods~As the image of God~COL.1.15 HEB.1.3\nEer Abraham was, ben Ik~Before Abraham was, I am~JHN.8.58\nAls het Zaad~As the Seed~GEN.3.15 GAL.3.16\nAls Immanuël~As Immanuel~ISA.7.14 MAT.1.21-23\nAls de Knecht des Heeren~As the servant of the Lord~ISA.53.1-12 MAT.12.17-21\nAls de Zoon van David~As the Son of David~MAT.1.1 MAT.21.9 ROM.1.3\nAls Zaligmaker~As Saviour~LUK.2.11 JHN.4.42 ACT.4.12\nAls Profeet~As Prophet~DEU.18.15 ACT.3.22\nAls Hogepriester~As High Priest~HEB.4.14-16 HEB.7.24-27\nAls Middelaar~As Mediator~1TI.2.5\nAls Koning~As King~ZEC.9.9 JHN.18.36-37 REV.19.16\nAls het Brood des levens~As the bread of life~JHN.6.35 JHN.6.48-51\nAls de Deur~As the door~JHN.10.7-9\nAls de ware Wijnstok~As the true vine~JHN.15.1-5\nAls de Opstanding en het Leven~As the resurrection and the life~JHN.11.25-26\nAls de Rots~As the Rock~1CO.10.4\nAls de Hoeksteen~As the corner stone~EPH.2.20 1PE.2.6-7\nAls Hoofd der gemeente~As head of the church~EPH.5.23 COL.1.18\nAls de Bruidegom~As the Bridegroom~MAT.9.15 JHN.3.29\nAls de laatste Adam~As the last Adam~1CO.15.45\nAls de Leeuw uit Juda en de Morgenster~As the Lion of Judah and the morning star~REV.5.5 REV.22.16\nAls Eerstgeborene uit de doden~As firstborn from the dead~COL.1.18 REV.1.5\nAls Rechter~As Judge~ACT.10.42 2TI.4.1\n#Wat is de opname?\nEerst de doden, daarna de levenden~First the dead, then the living~1TH.4.13-18 1CO.15.50-58\nDe bazuin en de uitverkorenen~The trumpet and the elect~MAT.24.29-31\nAls in de dagen van Noach en Lot~As in the days of Noah and Lot~LUK.17.26-37\nOnze toevergadering tot Hem~Our gathering together unto Him~2TH.2.1-4\nVeranderd en Hem gelijk~Changed and like Him~PHP.3.20-21 COL.3.3-4 1JN.3.2\nZijn Zoon uit de hemelen verwachten~Waiting for His Son from heaven~1TH.1.10 TIT.2.13\nVerlost van de toorn en bewaard~Delivered from wrath and kept~1TH.5.1-11 REV.3.10\nHenoch en Elia opgenomen~Enoch and Elijah taken up~GEN.5.24 HEB.11.5 2KI.2.11\nAnderen opgenomen of opgetrokken~Others caught up~ACT.1.9-11 2CO.12.2-4 REV.11.12 REV.12.5\n#Wie is de Heilige Geest?\nBij de schepping~At the creation~GEN.1.2\nAls een duif~As a dove~MAT.3.16\nWind en levend water~Wind and living water~JHN.3.8 JHN.7.37-39\nAls onderpand en verzegeling~As earnest and seal~EPH.1.13-14\nVrucht en gaven~Fruit and gifts~GAL.5.22-23 1CO.12.4-11\n#Wat is de gemeente?\nAls bruid~As bride~EPH.5.25-27 REV.19.7-8\nAls tempel en huis Gods~As temple and house of God~1CO.3.16 EPH.2.19-22 1TI.3.15\nAls uitverkoren geslacht~As a chosen generation~1PE.2.9-10\nAls kudde~As a flock~JHN.10.16 ACT.20.28\nChristus het Hoofd~Christ the head~COL.1.18\n#Wie is het Lam?\nGod zal Zich een lam voorzien~God will provide a lamb~GEN.22.7-8\nHet paaslam~The passover lamb~EXO.12.3-13 1CO.5.7\nIn Openbaring~In Revelation~REV.7.14 REV.7.17 REV.13.8 REV.19.7 REV.21.22-23\n#Wie is het Woord?\nAlle dingen door Hetzelve~All things made by Him~JHN.1.2-3\n#Wie is de satan?\nDe overste dezer wereld~The prince of this world~JHN.12.31 JHN.14.30 EPH.2.2\n#Wanneer komt Jezus terug?\nNa de verdrukking~After the tribulation~MAT.24.29-31\nAls een dief in den nacht~As a thief in the night~1TH.5.1-3 2PE.3.10 REV.16.15\n#Wat is de hemel?\nIn het paradijs~In paradise~LUK.23.43 2CO.12.4\nDe troon Gods en des Lams~The throne of God and of the Lamb~REV.22.1-5\n#Wat is de hel?\nEeuwig verderf~Everlasting destruction~2TH.1.8-9\n#Hoe word ik behouden?\nNiet uit werken~Not by works~TIT.3.5 ROM.5.1".split('\n').forEach(function(r){if(r.charAt(0)==='#'){k=r.slice(1);return;}(SECTIES[k]=SECTIES[k]||[]).push(r.split('~'));});})();
/* Andere benamingen: [titel NL, titel EN, woorden of woordgroepen (SV en KJV), alleen Nieuwe Testament]. Elk vers met die woorden, zonder filter. */
var ALIAS={'Wie is Jezus?':[
['Christus','Christ',['christus','christi','christum','christo','christ','christs']],
['Messias','Messiah',['messias','messiah']],
['Zoon des mensen','Son of man',['zoon des mensen','zone des mensen','son of man'],1],
['Zoon van God','Son of God',['zoon van god','zoon gods','zone gods','zoons gods','son of god'],1],
['Het Lam','The Lamb',['lam gods','het lam','des lams','den lam','den lams','lamb'],1],
['Zaligmaker','Saviour',['zaligmaker','zaligmakers','saviour'],1],
['Immanuël','Immanuel',['immanuel','emmanuel']]
]};
/* Benamingen en eigenschappen, alleen met verzen die het zelf zo zeggen: [NL, EN, verwijzingen] */
var KENMERK={
'Wie is de satan?':[
['Duivel en satan, de grote draak, de oude slang','Devil and Satan, the great dragon, the old serpent','REV.12.9 REV.20.2'],
['Beëlzebul, de overste der duivelen','Beelzebub, prince of the devils','MAT.12.24'],
['De verzoeker','The tempter','MAT.4.3 1TH.3.5'],
['De overste dezer wereld','The prince of this world','JHN.12.31 JHN.14.30 JHN.16.11'],
['De god dezer eeuw','The god of this world','2CO.4.4'],
['De overste van de macht der lucht','The prince of the power of the air','EPH.2.2'],
['De boze','The wicked one','MAT.13.19 MAT.13.38-39 EPH.6.16 1JN.5.19'],
['Belial','Belial','2CO.6.15'],
['Mensenmoorder en vader der leugen','Murderer and father of lies','JHN.8.44'],
['Verklager van de broeders','Accuser of the brethren','REV.12.10'],
['Als een briesende leeuw','As a roaring lion','1PE.5.8'],
['Als een engel des lichts','As an angel of light','2CO.11.14'],
['Verleider','Deceiver','GEN.3.1 2CO.11.3 REV.20.10'],
['Aanklager voor God','Before the Lord','JOB.1.6-7 ZEC.3.1-2'],
['Weerstaan en zijn einde','Resisting him and his end','JAS.4.7 1JN.3.8 REV.20.10']],
'Wie is God?':[
['Liefde','Love','1JN.4.8'],['Licht','Light','1JN.1.5'],['Geest','Spirit','JHN.4.24'],['Eén','One','DEU.6.4'],['Heilig','Holy','ISA.6.3'],
['Rechtvaardig en waar','Just and true','DEU.32.4'],['Eeuwig','Everlasting','PSA.90.2'],['Onveranderlijk','Unchanging','MAL.3.6'],['Overal','Everywhere','PSA.139.7-10'],
['Alwetend','All-knowing','1JN.3.20'],['Niets is Hem te wonderlijk','Nothing too hard for Him','JER.32.17'],['Barmhartig en genadig','Merciful and gracious','PSA.103.8'],
['De Almachtige','The Almighty','GEN.17.1'],['IK ZAL ZIJN','I AM','EXO.3.14'],['De Heere, uw Heelmeester','The Lord that healeth','EXO.15.26'],['De Heere zal voorzien','The Lord will provide','GEN.22.14'],['De Heere is vrede','The Lord is peace','JDG.6.24'],['Herder','Shepherd','PSA.23.1']],
'Wie is de Heilige Geest?':[
['Trooster','Comforter','JHN.14.16-17 JHN.14.26 JHN.15.26'],['Geest der waarheid','Spirit of truth','JHN.15.26 JHN.16.13'],['Geest der aanneming','Spirit of adoption','ROM.8.15'],['Helpt en bidt','Helps and intercedes','ROM.8.26'],
['Verzegeling','Seal','EPH.1.13 EPH.4.30'],['Geest der heiligmaking','Spirit of holiness','ROM.1.4'],['Geest der genade','Spirit of grace','HEB.10.29'],['Geest der heerlijkheid','Spirit of glory','1PE.4.14'],['Geest der wijsheid, des raads en der sterkte','Spirit of wisdom, counsel and might','ISA.11.2'],['Liegen tegen de Heilige Geest','Lying to the Holy Ghost','ACT.5.3-4']],
'Wie zijn de engelen?':[
['Dienende geesten','Ministering spirits','HEB.1.14'],['Krachtige helden die Zijn woord doen','Mighty ones who do His word','PSA.103.20'],['Bewaren','Keeping','PSA.91.11 MAT.18.10'],['Blijdschap over bekering','Joy over repentance','LUK.15.10'],['Zij huwen niet','They do not marry','MAT.22.30'],
['Menigte rondom de troon','Around the throne','REV.5.11'],['Niet te aanbidden','Not to be worshipped','COL.2.18 REV.22.8-9'],['Begerig in te zien','Desiring to look into','1PE.1.12'],['Michaël','Michael','DAN.10.13 DAN.12.1 JUD.1.9 REV.12.7'],['Gabriël','Gabriel','DAN.8.16 DAN.9.21 LUK.1.19 LUK.1.26']],
'Wie is Michaël?':[
['Een van de eerste vorsten','One of the chief princes','DAN.10.13'],['Uw vorst','Your prince','DAN.10.21'],['Die grote vorst','The great prince','DAN.12.1'],['De archangel','The archangel','JUD.1.9'],['Strijdt tegen de draak','Fights the dragon','REV.12.7']]
};
SECTIES['Hoe vergeef ik anderen?']=[['Als gij den mensen vergeeft','If you forgive men','MAT.6.14-15'],['Hoe vaak vergeven','How often to forgive','MAT.18.21-22'],['De dienstknecht die niet vergaf','The unforgiving servant','MAT.18.23-35'],['Vergeeft, en u zal vergeven worden','Forgive, and you will be forgiven','LUK.6.37'],['Indien uw broeder zondigt','If your brother sins','LUK.17.3-4'],['Elkander vergevende','Forgiving one another','EPH.4.32 COL.3.13'],['Wanneer gij staat te bidden','When you stand praying','MRK.11.25'],['Jezus aan het kruis','Jesus on the cross','LUK.23.34'],['Stefanus bidt voor wie hem stenigen','Stephen prays for those who stone him','ACT.7.60']];
SECTIES['Wat is de zonde tegen de Heilige Geest?']=[['In Mattheüs','In Matthew','MAT.12.31-32'],['In Marcus','In Mark','MRK.3.28-30'],['In Lucas','In Luke','LUK.12.10']];
SECTIES['Waar is Jezus begraven?']=[['In Mattheüs','In Matthew','MAT.27.57-61'],['In Marcus','In Mark','MRK.15.42-47'],['In Lucas','In Luke','LUK.23.50-56'],['In Johannes','In John','JHN.19.38-42']];
SECTIES['Wie zalfde Jezus?']=[['In Mattheüs','In Matthew','MAT.26.6-13'],['In Marcus','In Mark','MRK.14.3-9'],['In Lucas','In Luke','LUK.7.36-50'],['In Johannes','In John','JHN.12.1-8']];
SECTIES['Welke wonderen deed Jezus?']=[['Water wordt wijn te Kana','Water becomes wine at Cana','JHN.2.1-11'],['De zoon van een koninklijk hoveling wordt genezen','The son of a royal official is healed','JHN.4.46-54'],['Een man met een onreinen geest in de synagoge','A man with an unclean spirit in the synagogue','MRK.1.23-26'],['De schoonmoeder van Petrus','Peter\'s mother-in-law','MAT.8.14-15'],['Een melaatse wordt gereinigd','A leper is cleansed','MAT.8.2-4'],['De knecht van den hoofdman','The centurion\'s servant','MAT.8.5-13'],['Jezus stilt de storm','Jesus calms the storm','MAT.8.23-27'],['De bezetenen in het land der Gergesenen','The demon-possessed in the country of the Gergesenes','MAT.8.28-34'],['Een geraakte wordt genezen','A paralytic is healed','MAT.9.2-8'],['De dochter van den overste en de vrouw met den vloed des bloeds','The ruler\'s daughter and the woman with the flow of blood','MAT.9.18-26'],['Twee blinden','Two blind men','MAT.9.27-31'],['Een stomme bezetene','A mute man possessed by a demon','MAT.9.32-33'],['De verdorde hand','The withered hand','MAT.12.9-13'],['De spijziging van vijfduizend','The feeding of the five thousand','MAT.14.15-21'],['Jezus wandelt op de zee','Jesus walks on the sea','MAT.14.22-33'],['De dochter van de Kananese vrouw','The Canaanite woman\'s daughter','MAT.15.21-28'],['De spijziging van vierduizend','The feeding of the four thousand','MAT.15.32-38'],['De maanzieke jongen','The boy with the spirit','MAT.17.14-18'],['De stater in den mond van de vis','The coin in the fish\'s mouth','MAT.17.24-27'],['De vijgenboom verdort','The fig tree withers','MAT.21.18-19'],['Een dove en stamelende','A deaf man with a speech impediment','MRK.7.31-37'],['Een blinde te Bethsaida','A blind man at Bethsaida','MRK.8.22-26'],['Bartimeüs, de blinde te Jericho','Bartimaeus, the blind man at Jericho','MRK.10.46-52'],['De grote vangst van vissen','The great catch of fish','LUK.5.1-11'],['De jongeling te Naïn','The young man at Nain','LUK.7.11-17'],['Een verkromde vrouw op den sabbat','A bent woman on the sabbath','LUK.13.10-17'],['Een watervochtige','A man with dropsy','LUK.14.1-4'],['Tien melaatsen','Ten lepers','LUK.17.11-19'],['Het oor van Malchus','The ear of Malchus','LUK.22.50-51'],['Een zieke bij het badwater Bethesda','A sick man at the pool of Bethesda','JHN.5.1-9'],['Een blindgeborene','A man born blind','JHN.9.1-7'],['Lazarus wordt opgewekt','Lazarus is raised','JHN.11.38-44'],['De vangst bij de zee van Tiberias','The catch at the sea of Tiberias','JHN.21.1-6']];
SECTIES['Wie waren de twaalf apostelen?']=[['De namen in Mattheüs','The names in Matthew','MAT.10.2-4'],['De namen in Marcus','The names in Mark','MRK.3.14-19'],['De namen in Lucas','The names in Luke','LUK.6.13-16'],['De namen in Handelingen','The names in Acts','ACT.1.13'],['Matthias wordt gekozen in plaats van Judas','Matthias is chosen in place of Judas','ACT.1.23-26']];
SECTIES['Welke gelijkenissen vertelde Jezus?']=[['De zaaier','The sower','MAT.13.3-9'],['Het onkruid onder de tarwe','The weeds among the wheat','MAT.13.24-30'],['Het mosterdzaad','The mustard seed','MAT.13.31-32'],['De zuurdesem','The leaven','MAT.13.33'],['De schat in den akker','The treasure in the field','MAT.13.44'],['De parel van grote waarde','The pearl of great price','MAT.13.45-46'],['Het net','The net','MAT.13.47-50'],['Het verloren schaap','The lost sheep','MAT.18.12-14'],['De dienstknecht die niet vergaf','The unforgiving servant','MAT.18.23-35'],['De arbeiders in den wijngaard','The workers in the vineyard','MAT.20.1-16'],['De twee zonen','The two sons','MAT.21.28-32'],['De wijngaardeniers','The tenants of the vineyard','MAT.21.33-44'],['De bruiloft van den koningszoon','The wedding feast','MAT.22.1-14'],['De tien maagden','The ten virgins','MAT.25.1-13'],['De talenten','The talents','MAT.25.14-30'],['De schapen en de bokken','The sheep and the goats','MAT.25.31-46'],['Het zaad dat vanzelf groeit','The seed that grows by itself','MRK.4.26-29'],['De barmhartige Samaritaan','The good Samaritan','LUK.10.25-37'],['De rijke dwaas','The rich fool','LUK.12.16-21'],['De verloren penning','The lost coin','LUK.15.8-10'],['De verloren zoon','The prodigal son','LUK.15.11-32'],['De onrechtvaardige rentmeester','The unjust steward','LUK.16.1-13'],['De rijke man en Lazarus','The rich man and Lazarus','LUK.16.19-31'],['De weduwe en de rechter','The widow and the judge','LUK.18.1-8'],['De Farizeeër en de tollenaar','The Pharisee and the tax collector','LUK.18.9-14']];
SECTIES['Wat waren de tien plagen van Egypte?']=[['Het water wordt bloed','The water becomes blood','EXO.7.14-25'],['De kikvorsen','The frogs','EXO.8.1-15'],['De luizen','The lice','EXO.8.16-19'],['De vliegen','The flies','EXO.8.20-32'],['De pest onder het vee','The plague on the livestock','EXO.9.1-7'],['De zweren','The boils','EXO.9.8-12'],['De hagel','The hail','EXO.9.13-35'],['De sprinkhanen','The locusts','EXO.10.1-20'],['De duisternis','The darkness','EXO.10.21-29'],['De eerstgeborenen','The firstborn','EXO.11.1-10 EXO.12.29-30']];
SECTIES['Wat zijn de zaligsprekingen?']=[['In Mattheüs','In Matthew','MAT.5.3-12'],['In Lucas','In Luke','LUK.6.20-23']];
SECTIES['Wat is het grootste gebod?']=[['Het grootste gebod in de wet','The greatest commandment in the law','DEU.6.4-5 LEV.19.18'],['Wat Jezus zei','What Jesus said','MAT.22.34-40 MRK.12.28-31']];
SECTIES['Wie zijn de twaalf zonen van Jakob?']=[['De geboorte van de zonen van Jakob bij Lea','The birth of Jacob\'s sons by Leah','GEN.29.31-35'],['De geboorte van de zonen bij Bilha, Zilpa, Lea en Rachel','The birth of the sons by Bilhah, Zilpah, Leah and Rachel','GEN.30.1-24'],['De geboorte van Benjamin','The birth of Benjamin','GEN.35.16-18'],['De twaalf zonen van Jakob','The twelve sons of Jacob','GEN.35.22-26'],['Jakob zegent zijn zonen','Jacob blesses his sons','GEN.49.1-28'],['De namen van de zonen van Israël','The names of the sons of Israel','EXO.1.1-5']];

var OOKWOORD={'Wie is Jezus?':[],'Wat is de opname?':['opgenomen','weggenomen','opgetrokken','caught','received'],'Wat is de gemeente?':['church','churches'],'Wie is de satan?':['duivel','devil'],'Wie is God?':['heere','lord']};
/* Typfout of half getypt woord ("nebukadadnezar", "nebukne", "nebuk") -> het woord uit de Bijbeltekst.
   Alleen voor woorden die zelf niet in de tekst voorkomen. */
function afstand(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  var v2=null,v1=[],i,j;for(j=0;j<=b.length;j++)v1[j]=j;
  for(i=1;i<=a.length;i++){
    var v=[i],min=i;
    for(j=1;j<=b.length;j++){
      var k=a.charAt(i-1)===b.charAt(j-1)?0:1,d=Math.min(v1[j]+1,v[j-1]+1,v1[j-1]+k);
      if(i>1&&j>1&&a.charAt(i-1)===b.charAt(j-2)&&a.charAt(i-2)===b.charAt(j-1))d=Math.min(d,v2[j-2]+1);
      v[j]=d;if(d<min)min=d;
    }
    if(min>max)return max+1;v2=v1;v1=v;
  }
  return v1[b.length];
}
function lijkt(w,idx){
  eigennaam(w,idx);
  var max=w.length<4?0:w.length<=8?2:3,uit=[];
  idx.vocab.forEach(function(v){
    if(v.length<3||v.indexOf(' ')>=0)return;
    var s=0,d;
    if(v.indexOf(w)===0)s=100-(v.length-w.length);
    else if(v.charAt(0)===w.charAt(0)||(w.length>=6&&Math.abs(v.length-w.length)<=2)){
      d=afstand(w,v,max);
      if(d<=max)s=95-d*14;
      else{
        var p=0;while(p<w.length&&w.charAt(p)===v.charAt(p))p++;
        var i=0;for(var j=0;j<v.length&&i<w.length;j++)if(v.charAt(j)===w.charAt(i))i++;
        if(p>=4&&i===w.length)s=50+p;
        else if(w.length>=6&&v.length>w.length&&afstand(w,v.slice(0,w.length),1)<=1)s=55;
      }
    }
    if(!s)return;
    var h=idx.hoofd[v];
    uit.push({w:v,s:s+Math.log(1+(idx.df[v]||1))*3+(h&&h[0]>h[1]*0.9?12:0)});
  });
  uit.sort(function(a,b){return b.s-a.s;});
  return uit.slice(0,4).map(function(x){return x.w;});
}
/* gewone woorden (geen typfout, geen naam): nooit voorstellen of vervangen, bijvoorbeeld "echter" is niet "Esther" */
var GEWOON={};('echter evenwel toch daarom dus namelijk immers tevens overigens trouwens bovendien derhalve hierom daarvoor daarna terwijl doordat omdat zodat hoewel indien tenzij nochtans slechts alleen eveneens bijvoorbeeld misschien waarschijnlijk meestal soms altijd nooit vaak zelfs reeds inmiddels ondertussen sinds ondanks tijdens tegenover zonder binnen buiten tussen vanwege wegens volgens betreffende want maar nog ook echt eigenlijk gewoon even toen dan nu hier daar erg veel weinig meer minder best beter goed slecht werkt werken werkte hem haar hen hun ons onze uw jouw mijn zijn however therefore moreover although whereas nevertheless thus hence indeed perhaps maybe always never often sometimes already meanwhile despite during without within between because since while though unless only also even just then than very much little more less better works worked work').split(' ').forEach(function(k){GEWOON[k]=1;});
["echt","echte","echten"].forEach(function(x){GEWOON[x]=1;});
/* een voorstel ("Bedoel je") moet kloppen: de vervangen zin moet bestaan, dus het voorgestelde woord moet samen met de overige woorden van de vraag in minstens een vers staan. Anders stellen we het niet voor. */
function passend(x,i,woorden,idx){
  var rest=[];
  woorden.forEach(function(o,j){if(j===i||o.length<3||STOP[o]||RAND[o]||GEWOON[o]||/\d/.test(o))return;var g=groep(o,idx);if(g.length)rest.push(g);});
  if(!rest.length)return true;
  var gx=groep(x,idx);if(!gx.length)gx=[x];
  return metAlle([gx].concat(rest),idx).length>0;
}
function verbeter(q,idx){
  var woorden=norm(q).split(' ');
  for(var i=woorden.length-1;i>=0;i--){
    var w=woorden[i];
    if(w.length<3||STOP[w]||RAND[w]||GEWOON[w]||OUD[w]||SYN[w]||/\d/.test(w)||TITEL.test(w+' x'))continue;
    if(idx.df[w]||vormenVan(w,idx).length){
      /* zeldzaam woord dat ook het begin van een veel vaker woord is ("nebu"): alleen voorstellen, niet vervangen */
      if(w.length<4||!(idx.df[w]<=2))continue;
      var meer=lijkt(w,idx).filter(function(x){return x!==w&&x.indexOf(w)===0&&idx.df[x]>idx.df[w]*5&&passend(x,i,woorden,idx);});
      if(!meer.length)continue;
      return {q:q,keuzes:meer.map(function(x){var c=woorden.slice();c[i]=x;return {w:x,q:c.join(' ')};})};
    }
    var k=lijkt(w,idx).filter(function(x){return passend(x,i,woorden,idx);});if(!k.length)continue;
    var met=function(x){var c=woorden.slice();c[i]=x;return c.join(' ')+(/\?\s*$/.test(q)?'?':'');};
    return {q:met(k[0]),was:w,naar:k[0],keuzes:k.map(function(x){return {w:x,q:met(x)};})};
  }
  return null;
}
/* Een losse combinatie van woorden ("jezus nazareth", "israel egypte") mag niet verdwijnen in een vaste vraag die maar een
   van de woorden kent. Staan de woorden samen in een vers en toont de vaste vraag zo'n vers niet, dan zoeken we de combinatie.
   Een echte vraag en een titel die alle woorden noemt ("David en Goliath") blijven vast. */
function combinatie(q,fixed,D){
  if(!fixed||!D.idx||VRAAGWOORD.test(norm(q))||/\?\s*$/.test(q))return fixed;
  /* Een expliciete intentie is semantisch, dus mag niet worden weggefilterd omdat
     de gebruikte formulering niet letterlijk samen in één vers voorkomt. */
  if(intentVraag(q))return fixed;
  var w=content(q);if(w.length<2)return fixed;
  if([fixed[0],fixed[1]].some(function(t){var k=norm(t).split(' ');return w.every(function(x){return k.indexOf(x)>=0;});}))return fixed;
  var woorden=termWoorden(q,D.idx);if(woorden.length<2)return fixed;
  var samen=metAlle(woorden.map(function(x){return groep(x,D.idx);}),D.idx);
  if(!samen.length)return fixed;
  var toont=parseRefs(fixed[3],D.data).some(function(r){return samen.some(function(v){return v.code===r.code&&v.c===r.c&&v.a>=r.a&&v.a<=r.z;});});
  return toont?fixed:null;
}
/* de vraag zoals hij beantwoord wordt: een vaste vraag blijft staan, anders eerst typfouten verbeteren */
function lees(q,idx){
  /* een verwijzing (genesis 1 vers 1, joh 3:16) of een boeknaam is nooit een typfout */
  if(/\d/.test(q)||(idx.boek&&norm(q).split(' ').some(function(w){return idx.boek[w];})))return {q:q,v:null};
  var v=curated(q)?null:verbeter(q,idx);
  /* nooit stilzwijgend de vraag veranderen: het antwoord hoort bij wat er staat; een mogelijke typfout wordt alleen voorgesteld (Bedoel je) */
  return v?{q:q,v:v}:{q:q,v:null};
}
function bedoel(v,en){
  if(!v)return '';
  function hoofd(w){return w.charAt(0).toUpperCase()+w.slice(1);}
  return '<div class="onk-antw onk-bedoel"><p>'+(en?'Did you mean: ':'Bedoel je: ')+v.keuzes.map(function(k){return '<button type="button" class="onk-bedoelk" data-bedoel="'+h(k.q)+'">'+h(hoofd(k.w))+'</button>';}).join(' ')+'</p></div>';
}
Q.forEach(function(it){if(!it[3]&&SECTIES[it[0]])it[3]=SECTIES[it[0]].map(function(x){return x[2];}).join(' ');});
/* Gevoelige vragen blijven beantwoordbaar als iemand ze zelf typt, maar worden nooit als voorbeeld of suggestie getoond (startpagina, lege zoekbalk). */
var GEVOELIG=/homo|seks|zelfmoord|pedofiel|abortus|prostitu|hoer|incest|verkracht|suicid|gay|sexual|rape|abortion|masturbat|erotisch|naakt|ontucht|overspel|adultery|porno|lesbi|transgender|moord|murder|self.?harm/i;
var API={vrij:vrij,load:load,loadDelen:loadDelen,loadTopics:loadTopics,lees:lees,bedoel:bedoel,antwoord:antwoord,onderwerpVan:onderwerp,context:context,combinatie:combinatie,verbeter:function(q,i){return verbeter(q,i);},kiesDelen:function(D,delen,sc,max,q,w){return kiesDelen(D,delen,sc,max,q,w);},aiTop:function(q){return aiTop(q);},volledig:volledig,compleet:compleet,onderwerp:onderwerp,koppel:koppel,naamUit:naamUit,dossier:dossier,SECTIES:SECTIES,related:related,norm:norm,content:content,curated:curated,suggest:suggest,parseRefs:parseRefs,buildIndex:buildIndex,search:search,Q:Q.filter(function(it){return !GEVOELIG.test(it[0]+' '+it[1]);})};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
if(!G||G.__onkVragen)return;G.__onkVragen=API;

/* Overzicht als antwoord: alleen vaste zinnen, de verwijzingen en de hoofdstuktitels van de site. Nooit uitleg of uitleggende tekst. */
/* vrije vraag: feitelijke kopjes, het deel van de Bijbel waar het vers staat */
function perDeel(list,data){
  var at={};data.forEach(function(b,i){at[b.code]=i;});
  var D=[['Oude Testament','Old Testament',0,38],['De Evangeliën','The Gospels',39,42],['Handelingen','Acts',43,43],['De brieven','The Letters',44,64],['Openbaring','Revelation',65,65]];
  return D.map(function(d){return [d[0],d[1],list.filter(function(v){return at[v.code]>=d[2]&&at[v.code]<=d[3];})];}).filter(function(g){return g[2].length;});
}
/* Antwoord zoals een gesprek: de vraag, een vaste zin, en per plaats het volledige vers. Nooit uitleg. */
/* De zin bovenaan noemt de kopjes van precies deze vraag, dus is bij elke vraag anders. */
function inleiding(fixed,koppen,en,origineleVraag){
  /* kleine letter midden in de zin, behalve bij namen en aanhalingen die met Ik beginnen */
  var k=koppen.map(function(t){return /^(God|Gods|Jezus|Abraham|Adam|Christus|Johannes|Thomas|Ik|I|Israel|Israël|Jesus|John|Man of|Gethsemane|Jakob|Jacob|Matthias|Lazarus|Bartimeüs|Bartimaeus|Benjamin|Petrus|Peter|Mozes|Moses|David|Maria|Mary|Paulus|Paul|Elia|Elijah|Jozef|Joseph|Noach|Noah|Izak|Isaac|Salomo|Solomon|Daniël|Daniel|Jona|Jonah|Job|Judas|Simson|Samson|Lea|Leah|Rachel|Ruth|Esther|Samuël|Samuel|Saul|Mattheüs|Matthew|Marcus|Mark|Lucas|Luke|Pilatus|Pilate|Jeruzalem|Jerusalem|Egypte|Egypt|Babel|Sodom|Bethlehem|Kana|Cana|Kapernaum|Capernaum|Malchus|Farao|Pharaoh)\b/.test(t)?t:t.charAt(0).toLowerCase()+t.slice(1);});
  var rij=k.length>1?k.slice(0,-1).join(', ')+(en?' and ':' en ')+k[k.length-1]:k[0];
  if(fixed){
    var vraag=fixed[en?1:0];
    var kaal=vraag.replace(/\?+$/,'');
    if(!en){
      var wie=/^wie (?:is|was|waren) (.+)$/i.exec(kaal);
      if(wie)return 'Over '+wie[1]+' lezen we in de Bijbel onder andere over: '+rij+'.';
      var over=/^(?:wat zegt de bijbel|wat zegt de Bijbel) over (.+)$/i.exec(kaal);
      if(over)return 'Over '+over[1]+' lezen we in de Bijbel onder andere in: '+rij+'.';
      var deed=/^wat (deed|doet|zei|zegt) (.+)$/i.exec(kaal);
      if(deed)return 'In deze gedeelten lezen we wat '+deed[2]+' '+deed[1]+': '+rij+'.';
      return 'In de Bijbel lezen we over '+kaal.toLowerCase()+' onder andere in: '+rij+'.';
    }
    var who=/^who (?:is|was|were) (.+)$/i.exec(kaal);
    if(who)return 'About '+who[1]+' the Bible says, among other things: '+rij+'.';
    return 'The Bible addresses “'+vraag+'” in: '+rij+'.';
  }
  var vrij=String(origineleVraag||'').trim().replace(/\?+$/,'');
  if(!en&&vrij){
    var wieVrij=/^wie (?:is|was|waren|zijn) (.+)$/i.exec(vrij);
    if(wieVrij){
      var onderwerp=wieVrij[1].trim();
      onderwerp=/^(de|het) /i.test(onderwerp)?onderwerp.slice(0,3).toLowerCase()+onderwerp.charAt(3).toUpperCase()+onderwerp.slice(4):onderwerp.charAt(0).toUpperCase()+onderwerp.slice(1);
      return 'Over '+onderwerp+' lezen we in de Bijbel onder andere over: '+rij+'.';
    }
    var overVrij=/^wat zegt de bijbel over (.+)$/i.exec(vrij);
    if(overVrij)return 'Over '+overVrij[1]+' lezen we in de Bijbel onder andere in: '+rij+'.';
  }
  return (en?'For this question, the Bible refers to: ':'Bij deze vraag verwijst de Bijbel naar: ')+rij+'.';
}
function versie(){
  var v=new URLSearchParams(location.search).get('v');
  if(!v){try{v=(localStorage.getItem('bible-default-version')||'').toLowerCase();}catch(e){}}
  return /^(sv|hsv|nbg51|kjv)$/.test(v||'')?v:(isEn()?'kjv':'sv');
}
var bronP={};
function bron(v){
  var u=v==='sv'?'/data/sv.json':v==='kjv'?'/data/kjv.json':'/data/seo/'+v+'.json';
  if(!bronP[v])bronP[v]=json(u);
  return bronP[v];
}
function blokje(titel,n,maak){
  var id=++klapNr;klap[id]=maak;
  return '<details class="onk-klap" data-klap="'+id+'"><summary><span>'+h(titel)+'</span><small>'+n+'</small></summary><div></div></details>';
}
function dossierHtml(dos,D,vers){
  var out='',kop=dos.delen||{},aantal=0;
  if(dos.naam&&dos.alle&&dos.noemt.length){
    var v=volledig(dos,dos.alle);
    var lijst=function(titel,groep){
      if(!groep.length)return;
      out+='<h4>'+titel+' ('+groep.length+')</h4>';
      D.data.forEach(function(b){
        var l=groep.filter(function(g){return g.code===b.code;});
        if(l.length)out+=blokje(b.name,l.length,function(){return l.map(function(g){return blokje(D.en?g.en:g.nl,g.n,function(){return g.verzen.map(vers).join('');});}).join('');});
      });
    };
    lijst(D.en?'All headings':'Alle deelonderwerpen',v.over);
    lijst(D.en?'Also mentioned in':'Ook genoemd in',v.ook);
    out+='<p class="onk-compleet">'+(D.en?v.gedaan+' of '+dos.noemt.length+' verses with this term are listed above.':v.gedaan+' van '+dos.noemt.length+' verzen met deze term staan hierboven ingedeeld.')+'</p>';
    return out;
  }
  Object.keys(kop).forEach(function(k){aantal+=kop[k].length;});
  if(aantal){
    out+='<h4>'+(D.en?'All headings':'Alle deelonderwerpen')+' ('+aantal+')</h4>';
    D.data.forEach(function(b){
      var l=kop[b.code];if(!l)return;
      out+=blokje(b.name,l.length,function(){return l.map(function(d){
        var n=d[2].reduce(function(t,r){return t+r[2]-r[1]+1;},0);
        return blokje(D.en?d[1]:d[0],n,function(){return d[2].map(function(r){return vers({code:b.code,c:r[0],a:r[1],z:r[2],text:''});}).join('');});
      }).join('');});
    });
  }
  return out;
}
/* Het gevraagde woord of de naam geel in de verzen, ook met -s (Davids, Jakobs). */
function markeer(t,woorden){
  return h(t).split(/([A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*)/).map(function(d,i){
    if(!(i%2))return d;
    var k=norm(d);
    var ok=woorden[k]||(k.charAt(k.length-1)==='s'&&woorden[k.slice(0,-1)]);
    /* alleen de woorden die je zelf typt (geen synoniemen, geen woorden uit de omringende tekst) */
    var ty=window.__onkTyped;
    if(ok&&ty&&ty.indexOf(k)<0&&!ty.some(function(t){return t.length>=5&&k.indexOf(t)===0;}))ok=false;
    return ok?'<mark>'+d+'</mark>':d;
  }).join('');
}
/* de aangehaalde woorden achter elkaar (bijv. "die niet werkt") als een geel blok, de rest zoals gewoonlijk */
function markeerRun(t,woorden,run){
  var parts=h(t).split(/([A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*)/),n=run.length,s=-1,i,j;
  for(i=1;i<parts.length&&s<0;i+=2){
    var ok=true,at=i;
    for(j=0;j<n;j++){if(at>=parts.length||norm(parts[at])!==run[j]){ok=false;break;}at+=2;}
    if(ok)s=i;
  }
  if(s<0||(window.__onkTyped&&!run.every(function(w){return window.__onkTyped.indexOf(w)>=0;})))return markeer(t,woorden);
  var e=s+2*(n-1);
  return parts.map(function(d,i){
    if(i<s||i>e){
      if(!(i%2))return d;var k=norm(d);
      return markeer(d,woorden);
    }
    return i===s?'<mark>'+parts.slice(s,e+1).join('')+'</mark>':'';
  }).join('');
}
function zoekwoorden(q,fixed,dos){
  var o=Object.create(null);
  [q].concat(fixed?[fixed[0],fixed[1]]:[],dos&&dos.naam?dos.zoek:[]).forEach(function(x){content(x).forEach(function(w){norm(w).split(' ').forEach(function(p){if(p.length>1&&!STOP[p])o[p]=1;});});});
  return o;
}
function springbaar(zin,koppen){
  var laag=zin.toLowerCase(),uit='',van=0;
  koppen.forEach(function(k,i){
    var p=laag.indexOf(k.toLowerCase(),van);if(p<0)return;
    uit+=h(zin.slice(van,p))+'<a href="#" role="button" class="onk-spring" data-spring="'+i+'">'+h(zin.slice(p,p+k.length))+'</a>';van=p+k.length;
  });
  return uit+h(zin.slice(van));
}
/* Context = een deelonderwerp (kopje met zijn verzen). Zo hoort een woord pas bij een persoon of plaats als het in hetzelfde
   gedeelte staat; het kopje telt mee, want daar wordt iemand genoemd die in de verzen alleen "Hij" heet. */
function secties(D,delen){
  if(D.secties)return D.secties;
  var per={};D.idx.ver.forEach(function(v){(per[v.code+'.'+v.c]=per[v.code+'.'+v.c]||[]).push(v);});
  var uit=[];
  D.sv.forEach(function(b){(delen[b.code]||[]).forEach(function(x){
    var verzen=[];x[2].forEach(function(r){(per[b.code+'.'+r[0]]||[]).forEach(function(v){if(v.a>=r[1]&&v.a<=r[2])verzen.push(v);});});
    var woorden=Object.create(null);
    norm(x[D.en?1:0]).split(' ').forEach(function(w){woorden[w]=1;});
    verzen.forEach(function(v){v.k.forEach(function(w){woorden[w]=1;});});
    uit.push({code:b.code,x:x,verzen:verzen,woorden:woorden});
  });});
  return D.secties=uit;
}
function inWoorden(g,woorden){return g.l.some(function(w){return woorden[w];})||Object.keys(g.o).some(function(w){return woorden[w];});}
function namenIn(t,D){return content(t).filter(function(w){return !RAND[w]&&eigennaam(w,D.idx);});}
/* Naam plus andere woorden die niet samen in een vers staan ("judas was een duivel van het begin"):
   alleen gedeelten die over die naam gaan en ook een van de andere woorden hebben, de meeste woorden eerst. */
function stam(w){var x=w.replace(/(ingen|ing|enis|en|t|d)$/,'');return x.length>=5?x:w;}
/* "waar is Jezus begraven": naast de naam staat nog een inhoudswoord dat het dossier van die naam niet beantwoordt; dan is het een vrije vraag. */
function extraBijNaam(q,dos,idx){
  var naam=Object.create(null);(dos.zoek||[]).forEach(function(x){naam[norm(x)]=1;});
  var l=content(q).filter(function(w){return !RAND[w]&&!VRAAGWOORD.test(w+' ')&&!naam[w]&&!/^(koning|koningin|king|profeet|prophet|apostel|apostle|heer|lord|christus|christ|jezus|jesus|meester|zoon|son|dochter|daughter|vrouw|man|heilige|holy|heeft|hebben|gedaan|doet|doen|deed|did|does|done|alle|all|bijbel|bible|zijn|waren|were|are|was|is|ben|de|het|een|the|van|of)$/.test(w);});
  return l.length>0;
}
function context(q,D,delen){
  if(!D.idx)return [];
  if(Q.some(function(it){return norm(it[0])===norm(q)||norm(it[1])===norm(q);}))return [];
  var w=content(q).filter(function(x){return !RAND[x]&&!VRAAGWOORD.test(x+' ')&&!/^(hij|zij|hem|haar|was|een|he|she|him|her)$/.test(x);});
  var namen=w.filter(function(x){return eigennaam(x,D.idx);}),rest=w.filter(function(x){return namen.indexOf(x)<0;});
  if(!namen.length||!rest.length)return [];
  var woorden=termWoorden(q,D.idx);
  if(woorden.length===w.length&&metAlle(woorden.map(function(x){return groep(x,D.idx);}),D.idx).length)return [];
  var vast=curated(q);
  if(vast&&dekt(q,vast))return [];
  if(vast&&[vast[0],vast[1]].some(function(t){return namen.concat(rest).every(function(x){return norm(t).indexOf(stam(x))>=0;});}))return [];
  /* een naam telt alleen letterlijk (Judas is niet Juda), eventueel met -s */
  /* naast een andere naam is Jezus niet verplicht: bij het verraad staat er "Hem" */
  var anders=namen.filter(function(x){return !/^(jezus|christus|jesus|christ)$/.test(x);});
  var ng=(anders.length?anders:namen).map(function(x){var o={};o[x]=1;o[x+'s']=1;return {o:o,l:[x,x+'s'],g:1};});
  var alle=Object.create(null);secties(D,delen).forEach(function(sec){Object.keys(sec.woorden).forEach(function(k){alle[k]=1;});});
  /* ook vormen met dezelfde stam: kruisiging, gekruisigd */
  var rg=rest.map(function(x){var g=woordGroepen(x,D.idx)[0]||{o:Object.create(null),l:[],g:4},o=Object.create(null),st=stam(x);
    Object.keys(g.o).forEach(function(k){o[k]=1;});g.l.forEach(function(k){o[k]=1;});
    /* verraden heet in de Statenvertaling ook "overleveren" */
    if(/^(verra|betray)/.test(x))'verraden verraadt verraadde verried verrader overleveren overleverde overgeleverd betray betrayed betrayeth traitor'.split(' ').forEach(function(k){if(alle[k])o[k]=1;});
    if(st.length>=5)Object.keys(alle).forEach(function(k){if(k.indexOf(st)>=0)o[k]=1;});
    return {o:o,l:Object.keys(o),g:g.g};}).filter(function(g){return g.l.length;});
  if(!rg.length)return [];
  /* Rangorde: het stukje van hooguit drie verzen waarin de meeste woorden van de vraag het dichtst bij elkaar staan, staat
     bovenaan. Daarna steeds iets minder. Alleen dat stukje wordt getoond, niet het hele gedeelte. */
  var extra=namen.filter(function(x){return anders.indexOf(x)<0&&anders.length;}).map(function(x){var o={};o[x]=1;return {o:o,l:[x],g:1};});
  var termen=ng.map(function(g){return {g:g,w:2,rest:false};}).concat(extra.map(function(g){return {g:g,w:0.5,rest:false};}),
    rg.map(function(g){return {g:g,w:2+Math.min(g.g,8)/4,rest:true};}));
  /* "een duivel" in de vraag telt zwaarder als het vers dat letterlijk zo zegt */
  var qw=norm(q).split(' '),frasen=qw.slice(1).map(function(x,i){return /^(een|a|an)$/.test(qw[i])?' '+qw[i]+' '+x+' ':'';}).filter(Boolean);
  var uit=[];
  secties(D,delen).forEach(function(sec,nr){
    if(!ng.every(function(g){return inWoorden(g,sec.woorden);}))return;
    var titel=Object.create(null);norm(sec.x[D.en?1:0]).split(' ').forEach(function(x){titel[x]=1;});
    var sets=sec.verzen.map(function(v){var k=Object.create(null);v.k.forEach(function(x){k[x]=1;});return k;});
    var beste=null;
    sec.verzen.forEach(function(v,i){
      var buren=[i-1,i,i+1].filter(function(j){return sec.verzen[j]&&sec.verzen[j].c===v.c;});
      var score=0,rest=0,raak=[],gedekt=[];
      termen.forEach(function(t,nr2){
        var hier=inWoorden(t.g,sets[i]),dichtbij=buren.filter(function(j){return inWoorden(t.g,sets[j]);});
        var kop=inWoorden(t.g,titel);
        if(t.rest&&dichtbij.length)gedekt.push(nr2);
        if(dichtbij.length){score+=t.w*(hier?1:0.7);raak=raak.concat(dichtbij);if(t.rest)rest++;}
        if(kop){score+=t.w*0.4;if(t.rest&&!dichtbij.length)rest+=0.5;}
      });
      if(!rest||!raak.length)return;
      /* de naam moet vlakbij staan (hooguit drie verzen), anders gaat het stukje over iets anders */
      if(!sets.some(function(k,j){return Math.abs(j-i)<=3&&ng.some(function(g){return inWoorden(g,k);});}))return;
      /* alle woorden samen in hetzelfde vers, en hoe korter het vers hoe specifieker (Jezus weende. gaat voor een lang vers waar Jezus en weende toevallig in staan) */
      if(termen.every(function(t){return !t.rest&&t.w<2?true:inWoorden(t.g,sets[i]);}))score+=0.5+2/(1+v.k.length/3);
      var frase=frasen.filter(function(f){return buren.some(function(j){return (' '+sec.verzen[j].k.join(' ')+' ').indexOf(f)>=0;});}).length;
      score+=frase*1.5;
      if(!beste||score>beste.s){
        raak.push(i);raak.sort(function(x,y){return x-y;});
        beste={s:score,gedekt:gedekt,frase:frase,
          kopt:termen.map(function(t,n){return t.rest&&inWoorden(t.g,titel)?n:-1;}).filter(function(n){return n>=0;}),
          kopn:ng.some(function(g){return inWoorden(g,titel);}),a:sec.verzen[raak[0]].a,z:sec.verzen[raak[raak.length-1]].a,c:v.c};
      }
    });
    if(beste)uit.push({sec:sec,b:beste,nr:nr});
  });
  uit.sort(function(x,y){return y.b.s-x.b.s||x.nr-y.nr;});
  /* De volgorde van de vraag bepaalt de volgorde van de antwoorden: eerst het beste gedeelte voor het eerste woord (een
     kopje met dat woord en de naam gaat voor), dan voor het tweede, enzovoort; daarna de rest op sterkte. */
  if(!uit.length)return [];
  var grens=uit[0].b.s*0.45,volg=[],had={};
  termen.forEach(function(t,i){
    if(!t.rest||had[i])return;
    function kop(u){return u.b.kopt.indexOf(i)>=0?(u.b.kopn?2:1):0;}
    var k=uit.filter(function(u){return volg.indexOf(u)<0&&u.b.gedekt.indexOf(i)>=0&&(u.b.s>=(volg.length?uit[0].b.s*0.7:grens)||kop(u)===2);})
      .sort(function(x,y){return (kop(y)?y.b.kopt.length:0)-(kop(x)?x.b.kopt.length:0)||kop(y)-kop(x)||y.b.frase-x.b.frase||y.b.s-x.b.s||x.nr-y.nr;})[0];
    if(!k)return;
    volg.push(k);k.b.gedekt.forEach(function(g){had[g]=1;});
  });
  var over=uit.filter(function(u){return volg.indexOf(u)<0&&u.b.s>=grens;});
  return volg.concat(over).slice(0,8).map(function(u){
    return {code:u.sec.code,c:u.b.c,a:u.b.a,z:u.b.z,text:'',kop:u.sec.x[0],kopEn:u.sec.x[1]};
  });
}
function samenZin(q,D){
  var vrij=String(q||'').trim().replace(/\?+$/,'');
  if(!D.en){
    var wie=/^wie (?:is|was|waren|zijn) (.+)$/i.exec(vrij);
    if(wie){
      var onderwerp=wie[1].trim();
      onderwerp=/^(de|het) /i.test(onderwerp)?onderwerp.slice(0,3).toLowerCase()+onderwerp.charAt(3).toUpperCase()+onderwerp.slice(4):onderwerp.charAt(0).toUpperCase()+onderwerp.slice(1);
      return 'Over '+onderwerp+' lezen we in de Bijbel onder andere over: ';
    }
    var deed=/^wat (deed|doet|zei|zegt) (.+)$/i.exec(vrij);
    if(deed)return 'In deze gedeelten lezen we wat '+deed[2]+' '+deed[1]+': ';
  }
  var w=VRAAGWOORD.test(norm(q))?[]:content(q);
  if(w.length<2||w.length>4)return D.en?'The Bible refers to: ':'In de Bijbel lezen we hierover in: ';
  w=w.map(function(x){return eigennaam(x,D.idx)?x.charAt(0).toUpperCase()+x.slice(1):x;});
  var rij=w.slice(0,-1).join(', ')+(D.en?' and ':' en ')+w[w.length-1];
  return D.en?rij+' appear together in: ':rij.charAt(0).toUpperCase()+rij.slice(1)+' staan samen in: ';
}
/* Eén kopje per thema: gelijke kopjes ("Judas verraadt Jezus" bij Mattheüs en Marcus) worden één kopje met al hun verzen. */
/* Rangschikken op betekenis: de gevonden gedeeltes blijven precies dezelfde, alleen de volgorde volgt de AI (Jezus weende: Johannes 11 eerst). Geen AI of een fout: de gewone volgorde. */
var AISC=null,AIQ='',aiCache={};
function aiRank(q,fixed,D){
  if(fixed||D.en||!D.idx||!D.idx.at)return Promise.resolve(null);
  AIQ=q;var k=norm(q);if(!aiCache[k])aiCache[k]=aiTop(q).then(function(sc){return sc;},function(){return null;});
  return aiCache[k];
}
function aiSort(delen,D){
  if(!AISC||D.en||!D.idx||!D.idx.at||!AISC.verzen)return delen;
  /* een woord van de vraag (geen naam) in de titel van het gedeelte telt mee: begraven past bij De begrafenis van Jezus */
  var tw=content(AIQ).filter(function(w){return w.length>=5&&!RAND[w]&&!eigennaam(w,D.idx);}).map(function(w){return w.slice(0,5);});
  var sc=delen.map(function(d,i){var m=-1e9;d[1].forEach(function(v){for(var n=v.a;n<=(v.z||v.a);n++){var x=D.idx.at[v.code+'.'+v.c+'.'+n];if(x!==undefined&&AISC.verzen[x]>m)m=AISC.verzen[x];}});var tt=norm(d[0]).split(' ');tw.forEach(function(w){if(tt.some(function(t){return t.slice(0,5)===w;}))m+=60;});return [m,i];});
  return sc.sort(function(a,b){return b[0]-a[0]||a[1]-b[1];}).map(function(x){return delen[x[1]];});
}
/* Psalmen en Spreuken hebben als kop hun beginwoorden ("Psalm 77: “Mijn stem is tot God…”"): in een antwoord alleen "Psalm 77" */
function schoonKop(t){return typeof t==='string'?t.replace(/^((?:Psalm|Spreuken|Psalms|Proverbs) \d+)\s*:\s*[“"„‘'].*$/,'$1'):t;}
function bundel(delen){
  var op=Object.create(null),uit=[];
  delen.forEach(function(d){
    d=[schoonKop(d[0])].concat(d.slice(1));
    var k=norm(d[0]);
    if(!op[k]){op[k]=[d[0],[]];uit.push(op[k]);}
    d[1].forEach(function(v){if(!op[k][1].some(function(x){return x.code===v.code&&x.c===v.c&&x.a===v.a&&x.z===v.z;}))op[k][1].push(v);});
  });
  return uit;
}
function antwoord(q,fixed,list,D,src,ver,dos){
  var geel=zoekwoorden(q,fixed,dos);  var codes=D.sv.map(function(b){return b.code;});
  /* ook de vormen van de getypte woorden (verwerpen: verworpen, verwerpelijk) worden geel */
  try{if(D.idx&&!(dos&&dos.naam)&&!fixed)woordGroepen(q,D.idx).forEach(function(gr){Object.keys(gr.o).forEach(function(x){if(x.length>2&&!STOP[x])geel[x]=1;});});content(q).forEach(function(w){((D.idx.lad&&D.idx.lad[w])||[]).forEach(function(x){forms(D.idx,x).concat([x]).forEach(function(f){if(f&&f.length>2&&!STOP[f]&&D.idx.df[f])geel[f]=1;});});});}catch(e){}
  try{if(D.idx&&!(dos&&dos.naam))Object.keys(geel).slice().forEach(function(w){if(w.length<4)return;(eigennaam(w,D.idx)?groep(w,D.idx):vormenVan(w,D.idx,true)).forEach(function(x){if(x&&x.length>2&&!STOP[x])geel[x]=1;});});}catch(e){}
  var kop=fixed?fixed[D.en?1:0]:q.charAt(0).toUpperCase()+q.slice(1).replace(/\??$/,VRAAGWOORD.test(norm(q))?'?':'');
  if(!fixed)kop=kop.split(' ').map(function(w,i){return i&&eigennaam(w,D.idx)?w.charAt(0).toUpperCase()+w.slice(1):w;}).join(' ');
  function vers(v,ex){
    if(!(ex&&typeof ex==='object'&&!Array.isArray(ex)))ex=null;
    var i=codes.indexOf(v.code),c=src[i]&&src[i].chapters[v.c-1],t=c&&c.v.slice(v.a-1,v.z).join(' ')||v.text;
    var at=v.c+':'+v.a+(v.z>v.a?'-'+v.z:'');
    var gl=geel;if((v.hl&&v.hl.length)||ex){gl=Object.create(null);Object.keys(geel).forEach(function(x){gl[x]=1;});(v.hl||[]).forEach(function(x){gl[x]=1;});if(ex)Object.keys(ex).forEach(function(x){gl[x]=1;});}
    return '<a class="onk-antw-v" href="/'+norm(D.sv[i].name).replace(/ /g,'-')+'/'+v.c+'/?ref='+v.code+'.'+v.c+'.'+v.a+(v.z>v.a?'-'+v.z:'')+'&v='+ver+'"><b>'+h((D.en?D.data:D.sv)[i].name+' '+at)+'</b><span>'+(v.run&&v.run.length>1?markeerRun(t,gl,v.run):markeer(t,gl))+'</span></a>';
  }
  /* Onder elk deelonderwerp: eerst de verzen die bij de vraag passen, daarachter alle verzen van dat gedeelte. */
  /* bij een vaste vraag worden ook de woorden van de kop geel in de verzen eronder (Als de Zoon van God: Zoon, God) */
  function kopw(t){if(!fixed)return null;var o=Object.create(null),n=0;content(t).forEach(function(w){if(w.length>2&&!STOP[w]){o[w]=1;n++;}});return n?o:null;}
  var sec=fixed&&SECTIES[fixed[0]];
  var i18=D.en?1:0,delen=sec?sec.map(function(x){return [x[i18],parseRefs(x[2],D.data)];}):list[0]&&list[0].kop?list.map(function(v){return [D.en?v.kopEn:v.kop,[v]];}):perDeel(list,D.data).map(function(g){return [g[i18],g[2]];});
  delen=bundel(delen);if(!sec)delen=aiSort(delen,D);
  var rows=delen.map(function(d){var lang=false,meer=lang?d[1].slice(5):[];var hk=kopw(d[0]);return '<h4>'+h(d[0])+'</h4>'+(lang?d[1].slice(0,5):d[1]).map(function(v){return vers(v,hk);}).join('')+(lang?blokje(D.en?'More verses':'Meer verzen',meer.length,function(){return meer.map(vers).join('');}):'');}).join('');
  /* "Bekijk alle verzen": alle verzen waarin de woorden van de vraag voorkomen, alleen als er meer zijn dan het antwoord al toont */
  var getoondV=delen.reduce(function(s,d){return s+d[1].length;},0);
  var alleW=content(q).filter(function(w){return !RAND[w];});
  var alleL=(alleW.length&&D.idx&&!(list&&list.lit))?metAlle(alleW.map(function(w){return groep(w,D.idx);}),D.idx):[];
  if(alleL.length>getoondV)rows+=blokje(D.en?'View all verses':'Bekijk alle verzen',alleL.length,function(){return alleL.map(function(v){return vers(v,null);}).join('');});
  var koppen=delen.map(function(d){return d[0];});
  if(!sec&&!(list[0]&&list[0].kop))koppen=koppen.map(function(t){return /^(Oude|Old)/.test(t)?(D.en?'the ':'het ')+t:t.charAt(0).toLowerCase()+t.slice(1);});
  var extra=dos?dossierHtml(dos,D,vers):'';
  if((!(dos&&dos.naam)||(fixed&&OOKWOORD[fixed[0]]))&&D.idx){
    var ws=dos&&dos.naam?[]:termWoorden(fixed?fixed[D.en?1:0]:q,D.idx);(fixed&&OOKWOORD[fixed[0]]||[]).forEach(function(w){if(D.idx.df[w]&&ws.indexOf(w)<0)ws.push(w);});
    var namen=namenIn((fixed?fixed[D.en?1:0]+' ':'')+q,D),ng=namen.length&&D.delen?woordGroepen(namen.join(' '),D.idx):[],mag=null;
    if(ng.length){mag=Object.create(null);secties(D,D.delen).forEach(function(sec){if(ng.some(function(g){return inWoorden(g,sec.woorden);}))sec.verzen.forEach(function(v){mag[v.code+'.'+v.c+'.'+v.a]=1;});});}
    /* een woord en zijn eigen vormen staan apart van verwante woorden (ziek is niet hetzelfde als krankheid of genezen): nooit samen onder één kop */
    var per=[];ws.forEach(function(w){
      var eigen=eigennaam(w,D.idx)?groep(w,D.idx):vormenVan(w,D.idx,true),l=eigen.length?metAlle([eigen],D.idx):[];
      per.push([w,mag?l.filter(function(v){return mag[v.code+'.'+v.c+'.'+v.a];}):l]);
      (SYN[w]||[]).forEach(function(b){if(b===w||ws.indexOf(b)>=0)return;var g=vormenVan(b,D.idx,true),l2=g.length?metAlle([g],D.idx):[];
        var ex={};l.forEach(function(v){ex[v.code+'.'+v.c+'.'+v.a]=1;});l2=l2.filter(function(v){return !ex[v.code+'.'+v.c+'.'+v.a]&&(!mag||mag[v.code+'.'+v.c+'.'+v.a]);});
        if(l2.length)per.push([(D.en?'related: ':'verwant: ')+b,l2]);});
    });
    per=per.filter(function(x){return x[1].length;});
    (fixed&&ALIAS[fixed[0]]||[]).forEach(function(a){
      var nt=a[3]?D.idx.at['MAT.1.1']:0,l=D.idx.ver.slice(nt).filter(function(v){var t=' '+v.k.join(' ')+' ';return a[2].some(function(p){return t.indexOf(' '+p+' ')>=0;});});
      if(l.length)per.push([D.en?a[1]:a[0],l]);
    });
    if(per.length)extra+='<h4>'+(D.en?'All verses per word':'Alle verzen per woord')+'</h4>'+per.map(function(x){
      return blokje(x[0],x[1].length,function(){return D.data.map(function(b){var l=x[1].filter(function(v){return v.code===b.code;});return l.length?blokje(b.name,l.length,function(){return l.map(vers).join('');}):'';}).join('');});
    }).join('');
  }
  /* Personen en plaatsen: elk gedeelte (kopje) waarin de naam of een benaming staat, met ALLE verzen ervan, dus ook de verzen met alleen "hij". */
  var wie=D.idx&&D.delen?namenIn((fixed?fixed[D.en?1:0]+' ':'')+q,D).filter(function(w,i,l){return l.indexOf(w)===i;}):[];
  if(wie.length===1){
    var raak=Object.create(null);
    metAlle([groep(wie[0],D.idx)],D.idx).forEach(function(v){raak[v.code+'.'+v.c+'.'+v.a]=1;});
    (fixed&&ALIAS[fixed[0]]||[]).forEach(function(a){D.idx.ver.slice(a[3]?D.idx.at['MAT.1.1']:0).forEach(function(v){var t=' '+v.k.join(' ')+' ';if(a[2].some(function(p){return t.indexOf(' '+p+' ')>=0;}))raak[v.code+'.'+v.c+'.'+v.a]=1;});});
    var gd=[];
    D.data.forEach(function(b){(D.delen[b.code]||[]).forEach(function(d){
      var alle=[],ja=false;
      d[2].forEach(function(r){for(var n=r[1];n<=r[2];n++){var i=D.idx.at[b.code+'.'+r[0]+'.'+n];if(i===undefined)continue;alle.push(D.idx.ver[i]);if(raak[b.code+'.'+r[0]+'.'+n])ja=true;}});
      if(ja)gd.push([b,D.en?d[1]:d[0],alle]);
    });});
    if(gd.length)extra+='<h4>'+(D.en?'All passages, complete':'Alle gedeelten, volledig')+'</h4>'+D.data.map(function(b){
      var l=gd.filter(function(x){return x[0]===b;});
      return l.length?blokje(b.name,l.length,function(){return l.map(function(x){return blokje(x[1],x[2].length,function(){return x[2].map(vers).join('');});}).join('');}):'';
    }).join('');
  }
  var km=fixed&&KENMERK[fixed[0]];
  if(km)extra='<h4>'+(D.en?'Names and characteristics':'Benamingen en eigenschappen')+'</h4>'+km.map(function(k){var l=parseRefs(k[2],D.data);return blokje(D.en?k[1]:k[0],l.length,function(){return l.map(vers).join('');});}).join('')+extra;
  if(!sec&&dos&&dos.naam&&!list.length){
    var kopjes=[],zeldzaam=dos.noemt.length<=40;
    var SCK=Object.create(null);
    D.data.forEach(function(b,bi){((dos.delen||{})[b.code]||[]).forEach(function(d){
      var uit=[],len=0,hits=0,bon=0;
      d[2].forEach(function(r){
        var l=dos.noemt.filter(function(v){return v.code===b.code&&v.c===r[0]&&v.a>=r[1]&&v.a<=r[2];});
        len+=r[2]-r[1]+1;hits+=l.length;
        /* verzen die zeggen wie of wat de term is ("hij is niet een Jood die het in het openbaar is") wegen zwaarder */
        l.forEach(function(v){if(/\b(niet|geen|ware|waarlijk|inwendig|uitwendig|vlees|geest|geestelijk)\b/i.test(v.text||''))bon+=1.5;});
        l.forEach(function(v){
          var a=zeldzaam?Math.max(r[1],v.a-1):v.a,z=zeldzaam?Math.min(r[2],v.a+1):v.a,vorige=uit[uit.length-1];
          if(zeldzaam&&vorige&&vorige.c===v.c&&a<=vorige.z+1)vorige.z=Math.max(vorige.z,z);
          else uit.push({code:b.code,c:v.c,a:a,z:z,text:v.text});
        });
      });
      if(uit.length){kopjes.push([D.en?d[1]:d[0],uit]);var kk=norm(schoonKop(D.en?d[1]:d[0]));SCK[kk]={sc:(hits+bon)/Math.sqrt(Math.max(len,4))+(norm(d[0]).indexOf(norm(dos.zoek&&dos.zoek[0]||'zzzz'))>=0?3:0),nt:bi>=39};}
    });});
    kopjes=aiSort(bundel(kopjes),D);
    /* zonder AI: niet de eerste gedeelten van de Bijbel, maar de gedeelten waar de term het meest en het duidelijkst staat, uit Oude en Nieuwe Testament allebei */
    if(!AISC&&kopjes.length>10){
      var rk=function(x){return (SCK[norm(x[0])]||{sc:0}).sc;},ot=kopjes.filter(function(x){return !(SCK[norm(x[0])]||{}).nt;}),nt=kopjes.filter(function(x){return (SCK[norm(x[0])]||{}).nt;});
      var keus=ot.slice().sort(function(a,b){return rk(b)-rk(a);}).slice(0,6).concat(nt.slice().sort(function(a,b){return rk(b)-rk(a);}).slice(0,6));
      kopjes=kopjes.filter(function(x){return keus.indexOf(x)>=0;}).concat(kopjes.filter(function(x){return keus.indexOf(x)<0;}));
    }
    if(kopjes.length){
      var eerste=kopjes.slice(0,12),nm=eerste.slice(0,10).map(function(x){return x[0];});
      return '<div class="onk-antw"><h3>'+h(kop)+'</h3><p>'+springbaar(samenZin(q,D)+nm.join(', ')+(kopjes.length>10?(D.en?' and more.':' en meer.'):'.'),nm)+'</p>'+
        eerste.map(function(x){var meer=zeldzaam?[]:x[1].slice(3);return '<h4>'+h(x[0])+'</h4>'+(zeldzaam?x[1]:x[1].slice(0,3)).map(vers).join('')+(meer.length?blokje(D.en?'View all verses':'Bekijk alle verzen',x[1].length,function(){return x[1].map(vers).join('');}):'');}).join('')+extra+'</div>';
    }
  }
  /* Boven het antwoord staat de vraag zoals hij getypt is; de thema's blijven die van de vaste vraag. */
  var intro=inleiding(fixed,koppen,D.en,q),getypt=norm(q);
  if(fixed&&/^(wie|wat|waar|waarom|wanneer|hoe|welke|heeft|is|who|what|where|why|when|how|did|does)\b/.test(getypt)&&getypt!==norm(fixed[0])&&getypt!==norm(fixed[1])){
    var schoon=q.trim().replace(/\?*$/,'');
    kop=schoon.split(' ').map(function(w,i){return !i||(D.idx&&eigennaam(norm(w),D.idx))?w.charAt(0).toUpperCase()+w.slice(1):w;}).join(' ')+'?';
    var nieuw=/^(?:wie|who) (?:is|was) (?:de |het |een |the )?([a-z]+)$/.exec(getypt),oud=/^(?:wie|who) (?:is|was) (?:de |het |een |the )?([a-z]+)$/.exec(norm(fixed[D.en?1:0]));
    if(nieuw&&oud&&nieuw[1]!==oud[1])intro=intro.replace(new RegExp('^((?:Over|About) )'+oud[1],'i'),'$1'+nieuw[1].charAt(0).toUpperCase()+nieuw[1].slice(1));
  }
  if(!rows){return '<div class="onk-antw"><h3>'+h(kop)+'</h3><p>'+h(D.en?'Open a Bible book and then a heading to read the verses.':'Open een bijbelboek en daarna een deelonderwerp om de verzen te lezen.')+'</p>'+extra+'</div>';}
  if(list.begin&&!sec)return '<div class="onk-antw"><h3>'+h(kop)+'</h3><p>'+h(D.en?'No verse with these words was found. These are verses to start with; you can also pick a question below.':'Bij deze woorden is geen vers gevonden. Dit zijn verzen om mee te beginnen; je kunt ook hieronder een vraag kiezen.')+'</p>'+list.map(vers).join('')+extra+'</div>';
  var vooraf='';
  if(list&&list.lit){var ph=[];list.forEach(function(v){(v.phr||[]).forEach(function(x){if(ph.indexOf(x)<0)ph.push(x);});});
    if(ph.length)vooraf+='<p>'+h(D.en?'In the Statenvertaling this word stands, in the King James we read here: ':'In de King James staat dit woord, in de Statenvertaling lezen we hier: ')+'<b>'+h(ph.join(', '))+'</b>.</p>';}
  if(!fixed){var weg=content(q).filter(function(w){return !RAND[w]&&!/^\d+$/.test(w)&&!(D.idx.boek&&D.idx.boek[w])&&!woordGroepen(w,D.idx).length;});if(weg.length)vooraf='<p>'+h(D.en?'Not found as a word in this translation: '+weg.join(', ')+'.':'Niet als woord gevonden in deze vertaling: '+weg.join(', ')+'.')+'</p>';}
  if(/zelfmoord|zelfdoding|suicide|dood willen|depress|depri/i.test(q+' '+(fixed?fixed[0]:'')))vooraf+='<p>'+h(D.en?'Thinking about suicide? In the Netherlands call 113 or 0800-0113 (113 Zelfmoordpreventie). In immediate danger call 112.':'Denk je aan zelfmoord? Bel 113 of 0800-0113 (113 Zelfmoordpreventie). Bij direct gevaar: 112.')+'</p>';
  return '<div class="onk-antw"><h3>'+h(kop)+'</h3>'+vooraf+'<p>'+springbaar(intro,koppen)+'</p>'+rows+extra+'</div>';
}

/* ---------- zoeken op betekenis (AI in de browser); valt terug op woorden zoeken als het niet kan ---------- */
var werker=null,wachten={},nr=0,aiKapot=false;
var CFURL='https://bijbel-ai.bijbel-ai-worker.workers.dev',cfIdx=null;
function cfIndex(){return cfIdx||(cfIdx=Promise.all(['cf-sv','cf-delen'].map(function(n){return fetch('/vragen/index/'+n+'.bin').then(function(r){if(!r.ok)throw new Error('index');return r.arrayBuffer();});})).then(function(a){return {sv:new Int8Array(a[0]),de:new Int8Array(a[1])};}).catch(function(e){cfIdx=null;throw e;}));}
/* nooit meer dan 40 AI-vragen per bezoeker per dag; daarboven (en bij elke fout) gelden de gewone antwoorden */
function cfLimiet(){try{var k='onk-cf-'+new Date().toISOString().slice(0,10),n=+localStorage.getItem(k)||0;if(n>=40)return false;localStorage.setItem(k,String(n+1));}catch(e){}return true;}
function cfTop(q){
  if(!cfLimiet())return Promise.reject(new Error('limiet'));
  var ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},6000);
  return Promise.all([fetch(CFURL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q:String(q).slice(0,200)}),signal:ctl?ctl.signal:undefined}).then(function(r){if(!r.ok)throw new Error('cf '+r.status);return r.json();}),cfIndex()]).then(function(a){
    clearTimeout(tm);var v=a[0].v;if(!v||v.length!==256)throw new Error('vector');var n=Math.hypot.apply(null,v)||1;v=v.map(function(x){return x/n;});
    function sc(m){var r=new Float32Array(m.length/256);for(var i=0;i<r.length;i++){var t=0,o=i*256;for(var d=0;d<256;d++)t+=v[d]*m[o+d];r[i]=t/400;}return r;}
    return {verzen:sc(a[1].sv),delen:sc(a[1].de)};
  },function(e){clearTimeout(tm);throw e;});
}
function aiTop(q){
  var modus='';try{modus=localStorage.getItem('onk-ai')||'';}catch(e){}
  var lokaal=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  if(modus==='uit'||aiKapot)return Promise.reject(new Error('geen ai'));
  /* op de live site: vector van Cloudflare (gratis plan, eigen dagelijkse limiet in de Worker en per bezoeker hier); thuis: het model in de browser */
  if(!lokaal||modus==='cf')return cfTop(q);
  if(typeof Worker==='undefined')return Promise.reject(new Error('geen ai'));
  if(!werker){
    werker=new Worker('/vragen/ai-worker.js?v='+Date.now(),{type:'module'});
    werker.onmessage=function(e){var w=wachten[e.data.id];if(!w)return;delete wachten[e.data.id];if(e.data.error){console.warn('vragen-ai:',e.data.error);w[1](new Error(e.data.error));}else w[0](e.data.best);};
    werker.onerror=function(e){aiKapot=true;Object.keys(wachten).forEach(function(k){wachten[k][1](new Error('worker'));delete wachten[k];});};
  }
  return new Promise(function(ok,nee){var id=++nr;wachten[id]=[ok,nee];werker.postMessage({id:id,q:q});});
}
/* betekenis telt het zwaarst; een vers dat ook op woorden past krijgt een kleine plus */
/* Vrije vraag: de drie gedeeltes die het best passen. Titel van het gedeelte (gewoon Nederlands) weegt 0,6, het beste vers erin 0,4.
   Lukt de AI niet (geen WebGPU), dan zoeken op woorden. */
/* hedendaagse woorden -> woorden uit de Statenvertaling */
function enkelvoud(w){
  var r=[];if(w.length<5)return r;
  if(/en$/.test(w)){var b=w.slice(0,-2);r.push(b);var m=/^(.*[^aeiou])([aeiou])([^aeiou])$/.exec(b);if(m)r.push(m[1]+m[2]+m[2]+m[3]);if(/([^aeiou])\1$/.test(b))r.push(b.slice(0,-1));}
  else if(/s$/.test(w))r.push(w.slice(0,-1));
  return r;
}
function woordGroepen(q,idx){
  return content(q).map(function(w){
    var o=Object.create(null),n=0;
    [w].concat(OUD[w]?OUD[w].split(' '):[]).forEach(function(x){forms(idx,x).forEach(function(f){o[f]=1;});if(idx.df[x])o[x]=1;});
    /* een meervoud (joden) hoort bij zijn enkelvoud (Jood), en omgekeerd: ook die verzen noemen de term */
    enkelvoud(w).forEach(function(x){if(idx.df[x]){o[x]=1;forms(idx,x).forEach(function(f){o[f]=1;});}});
    var l=Object.keys(o);l.forEach(function(f){n+=idx.df[f]||0;});
    var e=null;if(idx.syn&&idx.enw&&idx.syn[w])idx.syn[w].en.forEach(function(x){(e||(e=Object.create(null)))[x]=1;});if(idx.n2e&&idx.enw&&(idx.df[w]||0)<=120){var ks=[w].concat(idx.lad&&idx.lad[w]||[]);ks.forEach(function(k){(idx.n2e[k]||[]).slice(0,2).forEach(function(x){(e||(e=Object.create(null)))[x]=1;});});}
    /* Een Engels woord (reprobate) dat niet in de Nederlandse tekst staat maar wel in de KJV: zoek het woord zelf in de KJV-verzen. */
    if(!n&&idx.enw){
      if(!idx.enDf){idx.enDf=Object.create(null);idx.enw.forEach(function(o2){if(o2)Object.keys(o2).forEach(function(k){idx.enDf[k]=(idx.enDf[k]||0)+1;});});}
      var ef=[w,w+'s',w+'es',w+'d',w+'ed',w+'ly'],hits=0,e2=null;ef.forEach(function(x){if(idx.enDf[x]){hits+=idx.enDf[x];(e2||(e2=Object.create(null)))[x]=1;}});
      if(hits)return {e:e2,o:o,l:l,g:Math.pow(Math.log(1+idx.ver.length/Math.max(1,hits)),3)};
    }
    var dd=idx.df[w]||n;return {e:e,o:o,l:l,g:n?Math.pow(Math.log(1+idx.ver.length/Math.max(1,Math.min(n,dd))),3):0};
  }).filter(function(x){return x.g>0;});
}
/* welk deel van de vraagwoorden (zeldzame wegen zwaarder) staat in deze woorden */
function dekking(groepen,woorden,idx,eng){
  var raak=0,tot=0,zeldz=0;
  groepen.forEach(function(g){tot+=g.g;var m=woorden.filter(function(w){return g.o[w];});var em=g.e&&eng&&eng.some(function(o){return o&&Object.keys(g.e).some(function(x){return o[x];});});if(m.length||em){if(!m.length){zeldz=Math.max(zeldz,2);raak+=g.g;return;}raak+=g.g;if(idx)m.forEach(function(w){var z=Math.log(1+idx.ver.length/Math.max(1,idx.df[w]||1))/10;if(z>zeldz)zeldz=z;});}});
  /* bij gelijke dekking wint het vers met het zeldzaamste woord (verwerpelijken boven verwerpt) */
  return tot?raak/tot+0.04*zeldz:0;
}
function kiesDelen(D,delen,sc,max,q,gewicht,spreid){
  var groepen=q&&D.idx?woordGroepen(q,D.idx):[],W=gewicht===undefined?0.05:gewicht;
  var vi=0,di=0,alle=[],ntStart=D.idx.at&&D.idx.at['MAT.1.1']!==undefined?D.idx.at['MAT.1.1']:1e9;
  D.sv.forEach(function(b){
    var start=b.chapters.map(function(c){var s=vi;vi+=c.v.length;return s;});
    (delen[b.code]||[]).forEach(function(x){
      var top=-1,beste=null,lex=0,titel=groepen.length?norm(x[0]).split(' '):[],kand=[];
      x[2].forEach(function(r){for(var v=r[1];v<=r[2];v++){
        var i=start[r[0]-1]+v-1,p=sc.verzen[i],d=0;
        if(groepen.length){
          /* het vers met zijn buren: daar staan de woorden van de vraag vaak verdeeld */
          var woorden=titel.slice();for(var j=Math.max(i-1,start[r[0]-1]+r[1]-1);j<=Math.min(i+1,start[r[0]-1]+r[2]-1);j++)woorden=woorden.concat(D.idx.ver[j].k);
          d=dekking(groepen,woorden,D.idx,D.idx.enw?[D.idx.enw[i]]:null);if(d>lex)lex=d;p+=0.15*d;
        }
        var eigen=groepen.length?dekking(groepen,D.idx.ver[i].k,D.idx,D.idx.enw?[D.idx.enw[i]]:null):0;
        if(eigen>0){var kw=0,kt=' '+D.idx.ver[i].k.join(' ')+' ';['niet','geen','ware','waarlijk','inwendig','uitwendig','vlees','geest','geestelijk','verborgen','harten','openbaar'].forEach(function(z){if(kt.indexOf(' '+z+' ')>=0)kw++;});p+=0.05*Math.min(kw,3);}
        kand.push({r:r,v:v,p:p,d:d,own:eigen});
        if(p>top){top=p;beste=[r,v];}
      }});
      var tr=0,bn=0,ln=0;x[2].forEach(function(r){ln+=r[2]-r[1]+1;});
      kand.forEach(function(k){if(k.own>0){tr++;var tt=D.idx.ver[start[k.r[0]-1]+k.v-1];if(tt&&/(^| )(niet|geen|ware|waarlijk|inwendig|uitwendig|vlees|geest|geestelijk)( |$)/.test(tt.k.join(' ')))bn+=1.5;}});
      /* bij gelijke dekking wint het gedeelte waar de term het meest en het duidelijkst staat */
      var dens=groepen.length?Math.min(3,(tr+bn)/Math.sqrt(Math.max(ln,4))):0;
      if(beste)alle.push({code:b.code,x:x,beste:beste,kand:kand,top:top,nt:vi>=ntStart,s:0.6*sc.delen[di]+0.4*(top)+W*lex+0.1*dens+(groepen.some(function(g){return titel.some(function(w){return g.o[w];});})||(q&&content(q).some(function(c){return c.length>=4&&!STOP[c]&&titel.some(function(w){return w.length>=4&&w.charAt(0)===c.charAt(0)&&afstand(c,w,2)<=2;});}))?0.25:0)});
      di++;
    });
  });
  alle.sort(function(a,b){return b.s-a.s;});
  /* alleen woorden (geen betekenis-score): uit Oude en Nieuwe Testament allebei de beste gedeelten, niet alleen het begin van de Bijbel */
  if(groepen.length&&!sc.verzen.some(function(x){return x!==0;})&&alle.length){
    var half=Math.ceil(max/2),oud=alle.filter(function(d){return !d.nt;}).slice(0,half),nieuw=alle.filter(function(d){return d.nt;}).slice(0,half);
    alle=oud.concat(nieuw).sort(function(a,b){return b.s-a.s;});
  }
  /* per gedeelte de verzen die echt passen (hoogstens drie, in tekstvolgorde), niet het hele gedeelte */
  var uit=[];
  alle.slice(0,max).filter(function(d){return d.s>alle[0].s-(spreid||0.04);}).forEach(function(d){
    var gek=d.kand.filter(function(k){return groepen.length?k.own>0&&k.p>=d.top-0.15:k.p>=d.top-0.03;}).sort(function(a,b){return b.p-a.p;}).slice(0,3);
    if(!gek.length)gek=[{r:d.beste[0],v:d.beste[1]}];
    gek.sort(function(a,b){return a.r[0]-b.r[0]||a.v-b.v;}).forEach(function(k){uit.push({code:d.code,c:k.r[0],a:k.v,z:k.v,text:'',kop:d.x[0],kopEn:d.x[1]});});
  });
  return uit;
}
var BEGIN='PSA.119.105 MAT.7.7-8 JHN.3.16 MAT.11.28 2TI.3.16-17';
function altijd(D){
  return parseRefs(BEGIN,D.data);
}
/* Een aangehaalde tekst ("Tot hem echter die niet werkt"): de verzen met de langste reeks woorden achter elkaar die ook in de vraag staan.
   Woorden die niet in deze vertaling staan (echter) tellen niet mee. Alleen bij een sterke treffer; anders blijft het gewone zoeken. */
function citaat(D,q){
  if(/\?\s*$/.test(q)||QWORD.test(q))return null;
  var t=norm(q).split(' ').filter(Boolean);if(t.length<3)return null;
  var bekend=t.filter(function(w){return D.idx.df[w];}).length;if(bekend<3)return null;
  var best=0,uit=[],runs={};
  D.idx.ver.forEach(function(v,vi){
    var k=v.k,m=0,i,j,run,bi=0;
    for(i=0;i<t.length;i++){for(j=0;j<k.length;j++){
      if(t[i]!==k[j])continue;run=0;var inh=false;
      while(i+run<t.length&&j+run<k.length&&t[i+run]===k[j+run]){if(!STOP[t[i+run]])inh=true;run++;}
      if(inh&&run>m){m=run;bi=i;}
    }}
    if(m>best){best=m;uit=[vi];runs[vi]=t.slice(bi,bi+m);}else if(m===best&&m>0){uit.push(vi);runs[vi]=t.slice(bi,bi+m);}
  });
  if(best<3||best<Math.ceil(bekend/2)||uit.length>4)return null;
  return uit.map(function(vi){var v=D.idx.ver[vi];return {code:v.code,c:v.c,a:v.a,z:v.z,text:v.text,run:runs[vi]};});
}
var ENSTOP={};('through that this with from they them their have shall unto which were been will thou thee thy thine into upon also even when then than said hath doth every these those there where what your ourselves himself herself themselves because before after against among between concerning according should would could might must come came made make saith the and for but not all any one his her him our you who whom whose had are was has did does being such much many more most other some').split(' ').forEach(function(w){ENSTOP[w]=1;});
function runsVan(k,hl){var uit=[],cur=[];k.forEach(function(w){if(hl.indexOf(w)>=0)cur.push(w);else{if(cur.length)uit.push(cur.join(' '));cur=[];}});if(cur.length)uit.push(cur.join(' '));return uit;}
function kjvLetterlijk(D,q){
  var idx=D.idx;if(!idx||!idx.enw||D.en)return null;
  var ws=content(q);if(!ws.length)return null;
  if(!idx.enDf){idx.enDf=Object.create(null);idx.enw.forEach(function(o2){if(o2)Object.keys(o2).forEach(function(k){idx.enDf[k]=(idx.enDf[k]||0)+1;});});}
  var vormen=[];
  for(var i=0;i<ws.length;i++){var w=ws[i];
    if(idx.df[w])return null;
    var f=[w,w+'s',w+'es',w+'d',w+'ed',w+'ly'].filter(function(x){return idx.enDf[x];});
    if(!f.length)return null;vormen.push(f);}
  var uit=[];
  var alle=[];vormen.forEach(function(f){f.forEach(function(x){alle.push(x);});});
  var synNl={};ws.forEach(function(w){var sy=idx.syn&&idx.syn[w];if(sy&&sy.nl)sy.nl.forEach(function(x){synNl[x]=1;});});
  idx.ver.forEach(function(v,j){var o2=idx.enw[j];if(!o2)return;if(vormen.every(function(f){return f.some(function(x){return o2[x];});})){
    var hl=v.k.filter(function(w){var L=idx.lad&&idx.lad[w];return (L&&L.some(function(e){return alle.indexOf(e)>=0;}))||synNl[w];});
    /* context: het woord dat in de KJV achter de term staat (reprobate mind) zoeken we in de Nederlandse tekst van hetzelfde vers (zin); het woord ervoor hoort er dan bij (verkeerden zin). */
    var sq=idx.enSeq&&idx.enSeq[j],pp=sq?sq.findIndex(function(x){return alle.indexOf(x)>=0;}):-1;
    if(!hl.length&&pp>=0&&sq[pp+1]&&sq[pp+1].length>3&&!ENSTOP[sq[pp+1]]){var nb=sq[pp+1];
      var J=idx.enJ&&idx.enJ[nb];if(!J){J=[];idx.enw.forEach(function(o3,j3){if(o3&&o3[nb])J.push(j3);});(idx.enJ||(idx.enJ={}))[nb]=J;}
      var best=0,bq=-1;
      for(var q2=1;q2<v.k.length;q2++){var w2=v.k[q2];if(w2.length<3||!idx.df[w2])continue;
        var co=0;J.forEach(function(j3){if(idx.ver[j3].k.indexOf(w2)>=0)co++;});
        var dice=2*co/(idx.df[w2]+J.length);if(dice>best){best=dice;bq=q2;}}
      if(bq>0&&best>=0.05){hl.push(v.k[bq]);if(v.k[bq-1].length>3&&!STOP[v.k[bq-1]])hl.push(v.k[bq-1]);}}
    uit.push({code:v.code,c:v.c,a:v.a,z:v.z,text:v.text,hl:hl,k:v.k});}});
  /* het Nederlandse woord dat bij de term hoort: wat in de meeste van deze verzen voorkomt en elders weinig (verzoening bij propitiation) */
  if(uit.length){var co={};uit.forEach(function(u){var sn={};u.k.forEach(function(w){if(w.length>3&&!STOP[w]&&!sn[w]){sn[w]=1;co[w]=(co[w]||0)+1;}});});
    var tw={};Object.keys(co).filter(function(w){return co[w]>=Math.min(2,uit.length)&&co[w]/uit.length>=0.5&&(idx.df[w]||0)<=150;}).sort(function(a,b){return co[b]/uit.length-co[a]/uit.length||(idx.df[a]||0)-(idx.df[b]||0);}).slice(0,3).forEach(function(w){tw[w]=1;});
    uit.forEach(function(u){u.k.forEach(function(w){if(tw[w]&&u.hl.indexOf(w)<0)u.hl.push(w);});u.phr=runsVan(u.k,u.hl);delete u.k;});}
  if(uit.length&&uit.length<=80){uit.lit=true;return uit;}return null;
}
/* Omgekeerd: Engelse site, Nederlands woord (verworpen) dat niet in de KJV staat maar wel in de Statenvertaling: de verzen met dat woord, getoond in de KJV. */
function svLetterlijk(D,q){
  var idx=D.idx;if(!idx||!D.en||!D.sv)return null;
  var ws=content(q);if(!ws.length)return null;
  for(var a=0;a<ws.length;a++){if(idx.df[ws[a]]||ws[a].length<5)return null;}
  if(!idx.nlw){idx.nlw=new Array(idx.ver.length);idx.nlAll=Object.create(null);
    D.sv.forEach(function(b){b.chapters.forEach(function(c,ci){c.v.forEach(function(t,vi){var j=idx.at[b.code+'.'+(ci+1)+'.'+(vi+1)];if(j===undefined)return;var k=norm(t).split(' ');idx.nlw[j]=k;k.forEach(function(w){idx.nlAll[w]=1;});});});});}
  var hit=ws.map(function(w){return Object.keys(idx.nlAll).filter(function(x){return x===w||x.indexOf(w)===0;});});
  if(hit.some(function(h){return !h.length;}))return null;
  var uit=[];
  var nlh={};hit.forEach(function(h){h.forEach(function(x){nlh[x]=1;});});
  var synEn={};ws.forEach(function(w){var sy=idx.syn&&idx.syn[w];if(sy&&sy.en)sy.en.forEach(function(x){synEn[x]=1;});});
  idx.ver.forEach(function(v,j){var k=idx.nlw[j];if(!k)return;if(hit.every(function(h){return h.some(function(x){return k.indexOf(x)>=0;});})){
    var hl=v.k.filter(function(w){var L=idx.lad&&idx.lad[w];return (L&&L.some(function(d){return nlh[d];}))||synEn[w];});
    uit.push({code:v.code,c:v.c,a:v.a,z:v.z,text:v.text,hl:hl,phr:runsVan(v.k,hl)});}});
  if(uit.length&&uit.length<=80){uit.lit=true;return uit;}return null;
}
/* Geel alleen voor de woorden die je zelf typt: synoniemen en woorden uit de context vallen weg (zalig, der vaderen) */
function filtHl(list,q){
  if(!Array.isArray(list))return list;
  var typed=content(q).map(function(x){return norm(x);});
  var keep=function(w){return typed.some(function(t){return w===t||(t.length>=5&&w.indexOf(t)===0);});};
  list.forEach(function(v){
    if(!v||!v.text)return;
    v.hl=(v.hl||[]).filter(keep);
    var runs=[],cur=[];
    norm(v.text).split(' ').forEach(function(w){if(keep(w))cur.push(w);else{if(cur.length)runs.push(cur.join(' '));cur=[];}});
    if(cur.length)runs.push(cur.join(' '));
    v.phr=runs;
  });
  return list;
}
function vrij(D,q,max){window.__onkTyped=content(q).map(function(x){return norm(x);});return Promise.resolve(vrijRaw(D,q,max)).then(function(l){return filtHl(l,q);});}
function vrijRaw(D,q,max){
  var cit=citaat(D,q);if(cit)return Promise.resolve(cit);
  /* Staat het getypte (Engelse) woord zelf in de KJV maar niet in de Nederlandse tekst, dan zijn de verzen met dat woord het antwoord (reprobate: Rom 1:28, Jer 6:30, 2 Kor 13:5-7, 2 Tim 3:8, Tit 1:16), geen verwante gedachten. */
  var lit=kjvLetterlijk(D,q)||svLetterlijk(D,q);if(lit)return Promise.resolve(lit);
  return Promise.all([loadTopics(),loadDelen()]).then(function(x){
    var vraag=q.replace(/\breus\b/i,'reus Goliath').replace(/\b(grote )?boot\b/i,'ark');
    var nul=function(){var n=D.sv.reduce(function(t,b){return t+b.chapters.reduce(function(u,c){return u+c.v.length;},0);},0);return {verzen:new Float32Array(n),delen:new Float32Array(n)};};
    /* Naast de betekenis-zoektocht altijd ook de woorden met hun lading (zie lading.json): zo komen verzen die het woord zelf niet noemen maar er wel over gaan (verworpen: verwerpelijk, verachten...) er ook bij. */
    var lex=function(){return woordGroepen(vraag,D.idx).length?kiesDelen(D,x[1],nul(),14,vraag,0.6,0.4):[];};
    var voeg=function(l){var u=(l||[]).slice(),had={};u.forEach(function(d){had[d.code+d.c+'.'+d.a]=1;});lex().forEach(function(d){var k=d.code+d.c+'.'+d.a;if(!had[k]&&u.length<12){had[k]=1;u.push(d);}});return u;};
    return aiTop(vraag).then(function(sc){return voeg(kiesDelen(D,x[1],sc,3,q));},function(){aiKapot=true;return lex();}).then(function(l){
      if(l&&l.length)return l;
      var w=search(D.idx,x[0],vraag,max);
      if(w&&w.length)return w;
      var u=altijd(D);u.begin=1;return u;
    });
  });
}

function isEn(){var l=(localStorage.getItem('bible-locale')||document.documentElement.lang||'nl').toLowerCase();return l.indexOf('en')===0;}
function tx(nl,en){return isEn()?en:nl;}
function h(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
var BALK='input[placeholder^="Zoek in de Bijbel"],input[placeholder^="Search the Bible"]';
var QWORD=/^(in welke|alle|all|heeft|heb|zijn|waren|ben|wordt|did|do|are|was|wie|wat|waar|waarom|wanneer|hoe|welke|moet|mag|kan|is|who|what|where|why|when|how|which|should|can|does)\s/i;
var cache={},manual=null,timer=null;
function json(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.json();});}
/* Bijbeltekst per taal. Nieuwe taal in de app: hier een regel met het tekstbestand erbij. */
var TALEN={nl:'/data/sv.json',en:'/data/kjv.json'};
function load(){
  var en=isEn(),key=en?'en':'nl';
  if(!cache[key])cache[key]=Promise.all([json(TALEN[key]),json('/data/sv.json'),json('/vragen/lading.json?v=5').catch(function(){return {};}),json('/vragen/synoniemen.json?v=4').catch(function(){return [];}),en?Promise.resolve(null):json('/data/kjv.json').catch(function(){return null;})]).then(function(r){var ix=buildIndex(r[0]);ix.syn=maakSyn(r[3]);r[3]=r[4];ix.lad=r[2][key]||null;ix.n2e=en?null:(r[2].n2e||null);
    /* De Engelse woorden per vers (KJV) naast de Nederlandse: de lading van een woord loopt ook via de andere taal (verworpen = reprobate, Rom 1:28 in de KJV). */
    if(r[3]){ix.enw=new Array(ix.ver.length);r[3].forEach(function(b){b.chapters.forEach(function(c,ci){c.v.forEach(function(t,vi){var i=ix.at[b.code+'.'+(ci+1)+'.'+(vi+1)];if(i!==undefined){var o=Object.create(null),sq=norm(t).split(' ');sq.forEach(function(w){o[w]=1;});ix.enw[i]=o;(ix.enSeq||(ix.enSeq=new Array(ix.ver.length)))[i]=sq;}});});});}
    return {en:en,data:r[0],sv:r[1],idx:ix};}).catch(function(e){delete cache[key];throw e;});
  return cache[key];
}
var topicsP=null,delenP=null;
function loadDelen(){return delenP||(delenP=json('/vragen/delen.json'));}
function loadTopics(){
  if(!topicsP)topicsP=Promise.all('abcdefghijklmnopqrstuvwxyz'.split('').map(function(l){return json('/data/topics/seo/'+l+'.json').catch(function(){return {};});})).then(function(a){
    var out=[];a.forEach(function(o){Object.keys(o).forEach(function(k){out.push(o[k]);});});return out;});
  return topicsP;
}
var IK='<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>';
function svg(p,n){return '<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';}
/* Drie puntjes op de zoekpagina (alleen bij vragen); menu en parallel staan in /vragen/parallel.js, gedeeld met de vraagpagina's. */
function parMenu(blok){
  var wrap=document.querySelector('header .vwrap');if(!wrap)return;
  function lees(src,klaar){var s=document.createElement('script');s.src=src+'?v=q20261206p2';s.onload=klaar;document.body.appendChild(s);}
  lees('/vragen/menu.js',function(){lees('/vragen/parallel.js',function(){
    var st=document.createElement('style');
    st.textContent='.onk-dots{display:none;flex:none;width:40px;height:40px;box-sizing:border-box;border-radius:14px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.06);color:#fff;align-items:center;justify-content:center;padding:0;cursor:pointer}html.onk-vraag .onk-dots{display:flex}html.onk-vraag header .vwrap{display:none}.onk-dots svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9}.onk-dots.on{background:rgba(255,255,255,.22)}';
    document.head.appendChild(st);
    var knop=document.createElement('button');knop.type='button';knop.className='onk-dots';knop.setAttribute('aria-label',tx('Meer','More'));
    wrap.parentNode.insertBefore(knop,wrap.nextSibling);
    window.__onkParallel({knop:knop,blok:blok,en:isEn(),ver:versie,kies:function(v){var echt=document.querySelector('#vmenu [data-v="'+v+'"]');if(echt)echt.click();}});
  });});
}
function css(){
  if(document.getElementById('onk-vraag-css'))return;
  var s=document.createElement('style');s.id='onk-vraag-css';
  s.textContent='.onk-vq{display:none;text-align:left}'+
  '.vqk{margin:6px 0 10px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-muted,#9aa7af)}'+
  '.vqlijst{display:flex;flex-direction:column}'+
  '.vqr{display:flex;align-items:center;gap:16px;width:100%;padding:10px 6px;border:0;border-radius:14px;background:none;font:inherit;text-align:left;cursor:pointer;color:var(--ink,#1d2b33)}'+
  '.vqr:hover,.vqr:focus-visible{background:var(--paper-deep,#eaeef0);outline:none}'+
  '.vqi{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--paper-deep,#eaeef0);color:var(--ink,#1d2b33)}'+
  '.vqt{font-size:18px;line-height:1.3;font-weight:400}'+
  '.onk-antw{text-align:left;padding:14px 8px 6px;font-family:Inter,system-ui,sans-serif;color:#1d2b33}'+
  '.onk-antw.onk-bedoel{padding-bottom:0}.onk-antw.onk-bedoel+.onk-antw{padding-top:4px}.onk-antw .onk-bedoelk{border:1px solid rgba(29,43,51,.15);background:#fff;border-radius:999px;padding:5px 12px;margin:3px 2px;font:600 13.5px Inter,system-ui,sans-serif;color:#29546C;cursor:pointer}'+
  '.onk-antw h3{margin:0 0 6px;font:600 19px/1.3 "DM Sans",Inter,system-ui,sans-serif;color:#1d2b33}'+
  '.onk-antw h4{margin:18px 0 0;padding-top:14px;border-top:1px solid rgba(29,43,51,.1);font:600 16px/1.3 "DM Sans",Inter,system-ui,sans-serif;color:#1d2b33}'+
  '.onk-klap{border-bottom:1px solid rgba(29,43,51,.1);text-align:left}'+
  '.onk-klap summary{display:flex;align-items:center;gap:10px;padding:11px 2px;cursor:pointer;list-style:none;font-size:14.5px;font-weight:600}'+
  '.onk-klap summary::-webkit-details-marker{display:none}'+
  '.onk-klap summary span{flex:1}.onk-klap summary small{font-size:12.5px;font-weight:500;color:#9aa7af}'+
  '.onk-klap summary::after{content:"";width:7px;height:7px;border-right:2px solid #9aa7af;border-bottom:2px solid #9aa7af;transform:rotate(45deg);flex:none}'+
  '.onk-klap[open] summary::after{transform:rotate(-135deg)}'+
  '.onk-antw p{margin:0 0 8px;font-size:14.5px;line-height:1.55}'+
  '.onk-antw .onk-antw-v{display:block;padding:10px 0;text-decoration:none;color:#1d2b33}'+
  '.onk-antw .onk-antw-v b{display:block;font-size:14.5px;font-weight:700;color:#29546C;margin-bottom:3px}'+
  '.onk-antw .onk-antw-v span{display:block;font-size:15.5px;line-height:1.55}'+
  '.onk-antw .onk-antw-v mark{background:#fbe593;color:inherit;font-weight:700;border-radius:4px;padding:0 3px}'+
  /* antwoord in kaarten: een kop met zijn verzen vormt samen een blok */
  '#onkVraag .onk-antw{max-width:760px;margin:0 auto;box-sizing:border-box}'+
  '#onkVraag .onk-antw h3{font-size:24px;margin:0 0 8px}'+
  '#onkVraag .onk-antw>h3+p,.onk-antw>.onk-antw-vooraf+p{color:#29546C;font-size:15px;margin-bottom:4px}'+
  '#onkVraag .onk-antw h4{margin:18px 0 0;padding:14px 18px;background:#eaeef0;border:1px solid rgba(29,43,51,.1);border-radius:14px 14px 0 0;font-size:16.5px}'+
  '#onkVraag .onk-antw .onk-antw-v{background:#fff;border:1px solid rgba(29,43,51,.1);border-top:0;padding:14px 18px 16px}'+
  '#onkVraag .onk-antw .onk-antw-v:hover{background:#f9fbfb}'+
  '#onkVraag .onk-antw :not(h4):not(.onk-antw-v)+.onk-antw-v{margin-top:14px;border-top:1px solid rgba(29,43,51,.1);border-radius:14px 14px 0 0}'+
  '#onkVraag .onk-antw .onk-antw-v:not(:has(+.onk-antw-v)){border-radius:0 0 14px 14px}'+
  '#onkVraag .onk-antw :not(h4):not(.onk-antw-v)+.onk-antw-v:not(:has(+.onk-antw-v)){border-radius:14px}'+
  '#onkVraag .onk-antw .onk-antw-v b{display:inline-block;font-size:12.5px;background:#eaeef0;border-radius:999px;padding:3px 10px;margin-bottom:8px}'+
  '#onkVraag .onk-antw .onk-antw-v span{line-height:1.65}'+
  '.onk-sugg[data-vraag] .onk-vq{display:block}'+
  '.onk-sugg[data-vraag] .onk-view{display:none!important}'+
  '.onk-sg-vraag{background:#fde8ea!important;color:#c9566a!important}'+
  '.onk-sugg[data-vraag] .onk-sg-vraag{background:#ee8492!important;color:#fff!important}'+
  '.onk-sugg[data-vraag] .onk-tab:not([data-tab="q"]){background:transparent!important;border-color:transparent!important}'+
  /* vijf tabbladen op een rij */
  '.onk-sugg .onk-tabs{flex:0 0 auto!important;flex-wrap:nowrap!important;gap:2px!important;overflow-x:auto;scrollbar-width:none}'+
  '.onk-sugg .onk-tabs .onk-tab{flex:0 0 auto!important;padding-right:12px!important}'+
  /* smal paneel (telefoon, zoekveld in de leeskop): icoon boven de naam, breedte volgt de naam */
  '.onk-sugg .onk-tabs[data-compact]{justify-content:space-between}'+
  '.onk-sugg .onk-tabs[data-compact] .onk-tab{flex:1 1 auto!important;min-width:max-content!important;max-width:none!important;display:flex!important;flex-direction:column!important;align-items:center;gap:4px!important;padding:5px 2px!important;border-radius:12px!important}'+
  '.onk-sugg .onk-tabs[data-compact] .onk-tab-lbl{font-size:10.5px!important;white-space:nowrap;max-width:none!important;overflow:visible!important}'+
  '.onk-sugg .onk-tabs[data-compact]{gap:6px!important}'+
  '.onk-sugg .onk-all{height:auto!important;min-height:46px;padding:7px 18px;line-height:1.35}.onk-sugg .onk-all span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.onk-antw .onk-spring{border:0;background:none;padding:0;font:inherit;color:#29546C;font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer}'+
  '.onk-antw h4{scroll-margin-top:10px}.onk-antw p.onk-compleet{margin:12px 0 0;font-size:12.5px;color:#6b7a84}'+
  '@media (max-width:359px){.onk-sugg .onk-tabs[data-compact] .onk-tab-lbl{font-size:9px!important;overflow:visible!important;max-width:none!important}.onk-sugg .onk-tabs[data-compact] .onk-tab{padding-left:0!important;padding-right:0!important}}'+
  '.onk-vq .onk-vq-kop{padding:12px 8px 4px;font:700 11.5px/1.3 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9aa7af}'+
  '.onk-vq .onk-vq-leeg{padding:10px 8px;font:400 13px/1.5 Inter,system-ui,sans-serif;color:#9aa7af}';
  document.head.appendChild(s);
}
function inputOf(box){var p=box.parentElement;while(p&&p!==document.body){var i=p.querySelector(BALK);if(i)return i;p=p.parentElement;}return null;}
function render(box){
  var view=box.querySelector('.onk-vq'),inp=inputOf(box);if(!view||!inp)return;
  var q=inp.value.trim(),en=isEn();
  var fixed=curated(q),words=content(q);
  var sug=naamVoorstel(norm(q),en);if(!sug.length)sug=related(fixed,en);if(!sug.length)sug=suggest(q,en,8);
  var head=sug.length?'<div class="onk-vq-kop">'+tx('Vragen','Questions')+'</div>'+sug.map(function(s){return '<button type="button" class="onk-s" data-vq="'+h(s)+'"><span class="ic">'+svg(IK,16)+'</span><span>'+h(s)+'</span></button>';}).join(''):'';
  function put(antw,note){view.innerHTML=(antw?antw:'<div class="onk-vq-leeg">'+note+'</div>')+head;}
  /* tijdens het zoeken alleen "Verzen zoeken…": geen voorstellen of oude antwoorden die even zichtbaar zijn */
  function laad(){view.innerHTML='<div class="onk-vq-leeg">'+tx('Verzen zoeken…','Searching verses…')+'</div>';}
  window.__onkTyped=content(q).map(function(x){return norm(x);});
  var jz=jezusVraag(q);
  if(jz){
    view.setAttribute('data-stamp',q+'|'+en);laad();
    var kop=jezusSug(en).filter(function(x){return norm(x)!==norm(q);}).map(function(x){return '<button type="button" class="onk-s" data-vq="'+h(x)+'"><span class="ic">'+svg(IK,16)+'</span><span>'+h(x)+'</span></button>';}).join('');
    head=jz.w.length?'':'<div class="onk-vq-kop">'+tx('Vragen','Questions')+'</div>'+kop;
    load().then(function(D){if(view.getAttribute('data-stamp')!==q+'|'+en)return;view.innerHTML=(jz.w.length?'':head)+jezusHtml(D,jz,versie());});
    return;
  }
  /* geen duidelijke vraag: eerst voorstellen, geen antwoord raden */
  /* geen vaste vraag die dit dekt (jezus weende): eerst kijken of verzen alle getypte woorden samen bevatten; pas als die er niet zijn vragen voorstellen */
  var onz=onzeker(q,fixed);
  if(!fixed&&!words.length&&!INBOEK.test(norm(q))){put('',tx('Typ je vraag, bijvoorbeeld: wie is Jezus?','Type your question, for example: who is Jesus?'));return;}
  var stamp=q+'|'+en;view.setAttribute('data-stamp',stamp);
  laad();
  new Promise(function(ok){setTimeout(ok,fixed?0:120);}).then(function(){
    if(view.getAttribute('data-stamp')!==stamp)return;
    var ver=versie();
    return Promise.all([load(),bron(ver),loadOnd(),loadDelen()]).then(function(r){
      var D=r[0],src=r[1],O=r[2];D.delen=r[3];
      var litNu=!!(kjvLetterlijk(D,inp.value.trim())||svLetterlijk(D,inp.value.trim()));
      if(!QWORD.test(inp.value.trim())&&!/\?\s*$/.test(inp.value)&&D.idx.boek&&norm(inp.value).split(' ').some(function(w){return D.idx.boek[w];})&&/\d/.test(inp.value)){if(view.getAttribute('data-stamp')===stamp)put('',tx('Dit is een bijbelverwijzing of een boek. Kies Verzen of Boeken om het te openen.','This is a Bible reference or a book. Choose Verses or Books to open it.'));return;}
      var tv0=telVraag(inp.value.trim(),D,src,ver);if(tv0){if(view.getAttribute('data-stamp')===stamp)put(tv0);return;}
      if(onz&&!litNu){var tw0=termWoorden(q,D.idx);if(!tw0.length||!metAlle(tw0.map(function(x){return groep(x,D.idx);}),D.idx).length){if(view.getAttribute('data-stamp')===stamp)put('',tx('Welke vraag bedoel je? Kies hieronder, of typ je hele vraag.','Which question do you mean? Pick one below, or type your full question.'));return;}fixed=null;}
      var bvs=boekVoorstel(inp.value.trim(),D);if(bvs){if(view.getAttribute('data-stamp')===stamp)view.innerHTML='<div class="onk-vq-kop">'+tx('Welk boek bedoel je?','Which book do you mean?')+'</div>'+bvs.map(function(x){return '<button type="button" class="onk-s" data-vq="'+h(x)+'"><span class="ic">'+svg(IK,16)+'</span><span>'+h(x)+'</span></button>';}).join('');return;}
      var ov=litNu||fixed&&dekt(inp.value.trim(),fixed)?null:onvolledig(inp.value.trim(),D,O);if(ov){if(view.getAttribute('data-stamp')===stamp)view.innerHTML='<div class="onk-vq-kop">'+tx('Wie bedoel je?','Who do you mean?')+'</div>'+ov.map(function(x){return '<button type="button" class="onk-s" data-vq="'+h(x)+'"><span class="ic">'+svg(IK,16)+'</span><span>'+h(x)+'</span></button>';}).join('');return;}
      var l=litNu?{v:null,q:q}:lees(inp.value.trim(),D.idx),fout=l.v;if(fout){q=l.q;fixed=curated(q);}
      fixed=combinatie(q,fixed,D);
      return Promise.all([loadTopics(),loadDelen()]).then(function(x){var delen=x[1];D.delen=delen;var tv=telVraag(inp.value.trim(),D,src,ver);if(tv){if(view.getAttribute('data-stamp')===stamp)put(tv);return;}var bv=boekVraag(inp.value.trim(),D,delen,src,ver);if(bv){if(view.getAttribute('data-stamp')===stamp)put(bv);return;}var tw=tweeNamen(q,D,delen,src,ver);if(tw){if(view.getAttribute('data-stamp')===stamp)put(tw);return;}var samen=context(q,D,delen);if(samen.length)fixed=null;var dos=samen.length?null:onderwerp(fixed?fixed[0]:q,x[0],D.idx);if(dos&&dos.naam&&!fixed&&extraBijNaam(q,dos,D.idx))dos=null;
      return (samen.length?Promise.resolve(samen):fixed?Promise.resolve(parseRefs(fixed[3],D.data)):dos&&dos.naam?Promise.resolve([]):vrij(D,q,8)).then(function(list){return aiRank(q,fixed,D).then(function(sc){AISC=sc;return list;});}).then(function(list){
        dos=samen.length?null:compleet(dos,fixed,list,delen,D.data,D.idx);
        if(view.getAttribute('data-stamp')!==stamp||!view.isConnected)return;
        put((list.length||dos)&&!(fout&&list.begin&&!dos)?bedoel(fout,D.en)+antwoord(q,fixed,list,D,src,ver,dos):fout&&list.begin?bedoel(fout,D.en):'',tx('Geen verzen gevonden. Probeer andere woorden.','No verses found. Try other words.'));
      });
      });
    });
  }).catch(function(){put('',tx('De verzen konden niet geladen worden.','The verses could not be loaded.'));});
}
function open(box,on){
  if(on){box.setAttribute('data-vraag','1');}else box.removeAttribute('data-vraag');
  var k=box.querySelector('.onk-tab[data-tab="q"]');if(k)k.classList.toggle('on',on);
}
function decorate(box){
  var bar=box.querySelector('.onk-tabs');
  if(!bar){if(box.hasAttribute('data-vraag')&&!box.querySelector('.onk-vq'))box.removeAttribute('data-vraag');return;}
  var inp=inputOf(box);if(!inp)return;
  if(bar.hidden)bar.hidden=false;
  if(!bar.querySelector('[data-tab="q"]')){
    css();
    var label=tx('Vragen','Questions');
    bar.insertAdjacentHTML('beforeend','<button type="button" class="onk-tab" data-tab="q" title="'+label+'" aria-label="'+label+'"><span class="onk-sg-ic onk-sg-vraag">'+svg(IK,18)+'</span><span class="onk-tab-lbl">'+label+'</span></button>');
    box.insertAdjacentHTML('beforeend','<div class="onk-vq"></div>');
    var q=inp.value;
    var auto=QWORD.test(q.replace(/^\s+/,''))||/\?\s*$/.test(q);
    open(box,manual===null?auto:manual);
    clearTimeout(timer);timer=setTimeout(function(){if(box.hasAttribute('data-vraag'))render(box);},700);
  }
  var compact=box.clientWidth>0&&box.clientWidth<720;
  if(box.clientWidth>0&&bar.hasAttribute('data-compact')!==compact)bar.toggleAttribute('data-compact',compact);
  var on=box.hasAttribute('data-vraag');
  [].forEach.call(bar.querySelectorAll('.onk-tab'),function(k){
    var q=k.getAttribute('data-tab')==='q';
    if(q){if(k.classList.contains('on')!==on)k.classList.toggle('on',on);}
    else if(on&&k.classList.contains('on'))k.classList.remove('on');
  });
}
/* ---------- zoekpagina /zoeken/: is de invoer een vraag, dan de verzen bij de vraag tonen ---------- */
function zoekpagina(){
  var FQ={},PR={};
  var inp=document.getElementById('q'),sam=document.getElementById('samenvat'),anker=document.getElementById('boekenBlok');
  if(!inp||!sam||!anker)return;
  var blok=document.createElement('div');blok.id='onkVraag';blok.className='lijst';blok.hidden=true;
  anker.parentNode.insertBefore(blok,anker);
  /* Vragen gekozen (t=q): alleen het antwoord, met een Boek-filter dat de verzen van het antwoord filtert */
  var VRAAGMOD=new URLSearchParams(location.search).get('t')==='q';
  var NT={MAT:1,MRK:1,LUK:1,JHN:1,ACT:1,ROM:1,'1CO':1,'2CO':1,GAL:1,EPH:1,PHP:1,COL:1,'1TH':1,'2TH':1,'1TI':1,'2TI':1,TIT:1,PHM:1,HEB:1,JAS:1,'1PE':1,'2PE':1,'1JN':1,'2JN':1,'3JN':1,JUD:1,REV:1};
  var fBoek='',fSig='';
  function fLinks(){return [].slice.call(blok.querySelectorAll('a.onk-antw-v'));}
  function fNaam(a){var b=a.querySelector('b');return b?b.textContent.replace(/\s+\d+:\d+.*$/,'').trim():'';}
  function fCode(a){var m=/[?&]ref=([0-9A-Z]+)\./.exec(a.getAttribute('href')||'');return m?m[1]:'';}
  /* de verzen onder het antwoord, zonder dubbele (een vers in twee gedeelten telt één keer) */
  function fUniek(){var s={},out=[];fLinks().forEach(function(a){var k=a.getAttribute('href');if(!s[k]){s[k]=1;out.push(a);}});return out;}
  /* dichtgeklapte blokken ("Bekijk alle verzen") vullen zonder ze te openen, zodat de telling en de Boek-keuze alle verzen zien */
  function fOpenAll(){for(var r=0;r<4;r++){var leeg=[].slice.call(blok.querySelectorAll('details[data-klap]')).filter(function(d){var x=d.querySelector('div');return x&&!x.firstChild;});if(!leeg.length)break;leeg.forEach(function(d){var x=d.querySelector('div'),f=klap[d.getAttribute('data-klap')];if(x&&f)x.innerHTML=f();});}}
  /* Boek gekozen: alleen de verzen van dat boek als vlakke lijst, geen blokken en geen andere gedeelten. Alles: alles weer zoals het was. */
  function fPas(){
    var root=blok.querySelector('.onk-antw')||blok;
    var oud=blok.querySelector('.onk-fl');if(oud)oud.parentNode.removeChild(oud);
    [].slice.call(root.children).forEach(function(c){c.style.display='';});
    if(!fBoek)return;
    var lijst=document.createElement('div');lijst.className='onk-fl';
    fUniek().filter(function(a){return fNaam(a)===fBoek;}).forEach(function(a){var k=a.cloneNode(true);k.style.display='';lijst.appendChild(k);});
    root.appendChild(lijst);
    [].slice.call(root.children).forEach(function(c){if(c===lijst||c.tagName==='H3')return;c.style.display='none';});
  }
  function fBouw(){
    var f=document.getElementById('filters');if(!f)return;
    /* telling = alle verzen van het antwoord, ook die in dichtgeklapte blokken, zonder dubbele */
    fOpenAll();
    var L=fUniek(),tel={},ot=[],nt=[],tot=L.length;
    L.forEach(function(a){var n=fNaam(a),c=fCode(a);if(!n)return;if(!tel[n]){tel[n]={n:0,c:c};(NT[c]?nt:ot).push(n);}tel[n].n++;});
    var canon=window.__onkCanon||[];
    function vol(n){var i=canon.indexOf(tel[n].c);return i<0?999:i;}
    ot.sort(function(a,b){return vol(a)-vol(b);});nt.sort(function(a,b){return vol(a)-vol(b);});
    function som(l){return l.reduce(function(s,n){return s+tel[n].n;},0);}
    function knop(n){return '<button type="button" class="fb boek2'+(fBoek===n?' on':'')+'" data-boek="'+h(n)+'"><span>'+h(n)+'</span><span class="n">'+tel[n].n+'</span></button>';}
    f.innerHTML=tot?'<h3>Filters</h3><button type="button" class="fb'+(!fBoek?' on':'')+'" data-boek=""><span>'+tx('Alles','All')+'</span><span class="n">'+tot+'</span></button>'+
      (ot.length?'<div class="fgroep"><div class="ft">'+tx('Oude Testament','Old Testament')+' ('+som(ot)+')</div>'+ot.map(knop).join('')+'</div>':'')+
      (nt.length?'<div class="fgroep"><div class="ft">'+tx('Nieuwe Testament','New Testament')+' ('+som(nt)+')</div>'+nt.map(knop).join('')+'</div>':''):'';
    fPas();
    fSig=blok.innerHTML;
  }
  f_klik();
  function f_klik(){var f=document.getElementById('filters');if(!f)return;f.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.fb');if(!b)return;if(!blok.querySelector('a.onk-antw-v'))return;/* geen antwoord op de pagina: de Bijbel-filters van zoeken/index.html doen het werk */e.preventDefault();fBoek=b.getAttribute('data-boek')||'';fBouw();
    /* gekozen boek: meteen naar de eerste vondst scrollen, zodat je niet zelf omlaag of omhoog hoeft */
    if(fBoek){var lijst=blok.querySelector('.onk-fl'),eerste=lijst&&lijst.querySelector('a');if(eerste){eerste.style.scrollMarginTop='110px';eerste.scrollIntoView({behavior:'smooth',block:'start'});}}
  });}
  /* na elk nieuw antwoord (niet na ons eigen openvullen) het filter opnieuw opbouwen */
  if(VRAAGMOD)new MutationObserver(function(){if(!blok.textContent.trim()||blok.innerHTML===fSig)return;if(!blok.querySelector('a.onk-antw-v'))return;fBouw();}).observe(blok,{childList:true,subtree:true,characterData:true});
  var s=document.createElement('style');
  s.textContent='#onkVraag[hidden]{display:none}html.onk-vraag #samenvat,html.onk-vraag #boekenBlok,html.onk-vraag #topBlok,html.onk-vraag #titelBlok,html.onk-vraag #versRij,html.onk-vraag #lijst,html.onk-vraag #meer,html.onk-vraag #leeg,html.onk-vraag #filters{display:none!important}';
  document.head.appendChild(s);css();
  parMenu(blok);
  var last='';
  function toon(){
    var q=inp.value.trim(),tab=document.getElementById('tabOnd');
    window.__onkTyped=content(q).map(function(x){return norm(x);});
    var fixed=curated(q);
    /* Een herkende intentie mag ook een natuurlijk zoekfragment activeren ("God werd mens"),
       ook als de gebruiker geen vraagwoord of vraagteken typt. */
    /* Standaard zoek je verzen en boeken: een los woord of een boeknaam ('mattheus') geeft gewoon boeken en verzen. Het vraag-antwoord komt pas bij een zin, een vraagwoord of een vraagteken. */
    var kaal=!!q&&/^\S+$/.test(q)&&!/\?$/.test(q)&&!FQ[q]&&!QWORD.test(q);
    var forceQ=new URLSearchParams(location.search).get('t')==='q';var vraag=!!q&&(forceQ||(!kaal&&!(tab&&tab.classList.contains('on'))&&(!!fixed||FQ[q]||QWORD.test(q)||/\?$/.test(q))&&(!!fixed||!!naamUit(q)||content(q).length>0||INBOEK.test(norm(q)))));
    var key=vraag?q+'|'+versie()+'|'+isEn():'';
    /* Een aangehaalde tekst zonder vraagwoord ("Tot hem echter die niet werkt"): kijken of de woorden samen in een vers staan; zo ja, dan is het een vraag naar dat vers. */
    if(!vraag&&q&&!PR[q]&&q.split(/\s+/).length>=4){PR[q]=1;load().then(function(D){if(citaat(D,q)){FQ[q]=1;last=null;toon();}}).catch(function(){});}
    if(key===last)return;last=key;fBoek='';
    document.documentElement.classList.toggle('onk-vraag',vraag&&!forceQ);blok.hidden=!vraag;
    if(!vraag)return;
    blok.innerHTML='<p class="kop">'+tx('Verzen zoeken…','Searching verses…')+'</p>';
    var ver=versie();
    window.__onkTyped=content(q).map(function(x){return norm(x);});
  var jz=jezusVraag(q);
    if(jz){load().then(function(D){if(key===last)blok.innerHTML=jezusHtml(D,jz,ver);});return;}
    new Promise(function(ok){setTimeout(ok,fixed?0:300);}).then(function(){if(key!==last)return;
    return Promise.all([load(),bron(ver),loadOnd(),loadDelen()]).then(function(r){
      var D=r[0],src=r[1],O=r[2];D.delen=r[3];
      if(bareBoek(q,D)){if(key===last){blok.hidden=true;document.documentElement.classList.remove('onk-vraag');}return;}
      var litNu=!!(kjvLetterlijk(D,q)||svLetterlijk(D,q));
      var bvs=boekVoorstel(q,D);if(bvs){if(key===last)blok.innerHTML=vqLijst(tx('Welk boek bedoel je?','Which book do you mean?'),bvs);return;}
      var ov=litNu||fixed&&dekt(q,fixed)?null:onvolledig(q,D,O);if(ov){if(key===last)blok.innerHTML=vqLijst(tx('Wie bedoel je?','Who do you mean?'),ov);return;}
      var l=litNu?{v:null,q:q}:lees(q,D.idx),fout=l.v;if(fout){q=l.q;fixed=curated(q);}
      fixed=combinatie(q,fixed,D);
      return Promise.all([loadTopics(),loadDelen()]).then(function(x){var delen=x[1];D.delen=delen;var tv=telVraag(q,D,src,ver);if(tv){if(key===last)blok.innerHTML=tv;return;}var bv=fixed&&/^(wie|who) (is|was) /.test(norm(q))?null:boekVraag(q,D,delen,src,ver);if(bv){if(key===last)blok.innerHTML=bv;return;}var tw=tweeNamen(q,D,delen,src,ver);if(tw){if(key===last)blok.innerHTML=tw;return;}var th=(!fixed||!dekt(q,fixed))?deelThema(q,D):null;if(th)fixed=null;var samen=th?[]:context(q,D,delen);if(samen.length)fixed=null;var dos=th?null:samen.length?null:onderwerp(fixed?fixed[0]:q,x[0],D.idx);if(dos&&dos.naam&&!fixed&&extraBijNaam(q,dos,D.idx))dos=null;
            return (th?vrij(D,th.rest.join(' '),10).then(function(rl){rl=(rl&&!rl.begin)?rl.filter(function(v){return v.kop;}):[];fixed=bouwThema(th,rl,q,D);return parseRefs(fixed[3],D.data);}):samen.length?Promise.resolve(samen):fixed?Promise.resolve(parseRefs(fixed[3],D.data)):dos&&dos.naam?Promise.resolve([]):vrij(D,q,10)).then(function(list){return aiRank(q,fixed,D).then(function(sc){AISC=sc;return list;});}).then(function(list){
        dos=samen.length?null:compleet(dos,fixed,list,delen,D.data,D.idx);
        if(key!==last)return;
        blok.innerHTML=(list.length||dos)&&!(fout&&list.begin&&!dos)?bedoel(fout,D.en)+antwoord(q,fixed,list,D,src,ver,dos):fout&&list.begin?bedoel(fout,D.en):'<p class="kop">'+tx('Geen verzen gevonden. Probeer andere woorden.','No verses found. Try other words.')+'</p>';
      });
      });
    });
  }).catch(function(){blok.innerHTML='<p class="kop">'+tx('De verzen konden niet geladen worden.','The verses could not be loaded.')+'</p>';});
  }
  blok.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-vq]');if(!b)return;e.preventDefault();inp.value=b.getAttribute('data-vq');inp.dispatchEvent(new Event('input',{bubbles:true}));inp.focus();});
  var wacht;
  function straks(){clearTimeout(wacht);wacht=setTimeout(toon,700);}
  new MutationObserver(straks).observe(sam,{childList:true,characterData:true,subtree:true});
  /* bij typen meteen beslissen of dit een vraag is: dan zie je nooit eerst 'geen resultaten' of de gewone zoeklijst, alleen het antwoord */
  inp.addEventListener('input',function(){clearTimeout(wacht);toon();});
  document.addEventListener('click',straks);
  window.addEventListener('message',straks);
  load().then(function(D){if(!window.__onkCanon)window.__onkCanon=D.sv.map(function(b){return b.code;});}).catch(function(){});
  toon();
}
if(location.pathname.indexOf('/zoeken')===0)zoekpagina();
document.addEventListener('click',function(e){
  var k=e.target.closest&&e.target.closest('.onk-spring');if(!k)return;
  e.preventDefault();e.stopPropagation();
  var doel=k.closest('.onk-antw').querySelectorAll(':scope>h4')[k.getAttribute('data-spring')];
  if(doel)doel.scrollIntoView({block:'start',behavior:'smooth'});
},true);
window.addEventListener('click',function(e){
  var k=e.target.closest&&e.target.closest('[data-bedoel]');if(!k)return;
  e.preventDefault();e.stopPropagation();
  var box=k.closest('.onk-sugg'),inp=box?inputOf(box):document.getElementById('q');if(!inp)return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inp,k.getAttribute('data-bedoel'));
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  if(box){manual=true;open(box,true);render(box);}
},true);
document.addEventListener('toggle',function(e){
  var d=e.target;if(!d||!d.getAttribute||!d.getAttribute('data-klap')||!d.open)return;
  var doel=d.querySelector('div'),maak=klap[d.getAttribute('data-klap')];
  if(doel&&!doel.firstChild&&maak)doel.innerHTML=maak();
},true);
window.addEventListener('resize',function(){all();});
function all(){[].forEach.call(document.querySelectorAll('.onk-sugg'),decorate);}
new MutationObserver(all).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
document.addEventListener('mousedown',function(e){if(e.target.closest&&e.target.closest('.onk-vq,.onk-sugg [data-tab="q"]'))e.preventDefault();},true);
document.addEventListener('input',function(e){var t=e.target;if(t&&t.matches&&t.matches(BALK)&&!t.value.trim())manual=null;},true);
/* Zodra je typt, de data van het antwoord alvast laden: tikken op Vragen geeft dan meteen het antwoord */
var prefKey='';
function voorladen(){var ver=versie(),k=isEn()+'|'+ver;if(prefKey===k)return;prefKey=k;[load(),bron(ver),loadOnd(),loadDelen(),loadTopics()].forEach(function(p){p.catch(function(){});});}
document.addEventListener('input',function(e){var t=e.target;if(t&&t.matches&&t.matches(BALK)&&t.value.trim())voorladen();},true);
/* Enter op een vraag: de verzen blijven in het paneel staan */
window.addEventListener('keydown',function(e){
  if(e.key!=='Enter'||!e.isTrusted||!e.target.matches||!e.target.matches(BALK))return;
  var q=e.target.value.trim(),box=[].filter.call(document.querySelectorAll('.onk-sugg[data-vraag]'),function(b){return b.offsetParent!==null&&inputOf(b)===e.target;})[0];
  if(!q||!box)return;
  e.preventDefault();e.stopImmediatePropagation();render(box);
},true);
window.addEventListener('click',function(e){
  if(!e.target.closest)return;
  var tab=e.target.closest('.onk-sugg .onk-tab');
  if(tab){var box=tab.closest('.onk-sugg'),on=tab.getAttribute('data-tab')==='q';manual=on;open(box,on);if(on){e.preventDefault();e.stopPropagation();render(box);}return;}
  var s=e.target.closest('.onk-sugg [data-vq]');
  if(s){
    e.preventDefault();e.stopPropagation();
    var b=s.closest('.onk-sugg'),inp=inputOf(b);if(!inp)return;
    manual=true;
    var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    set.call(inp,s.getAttribute('data-vq'));inp.dispatchEvent(new Event('input',{bubbles:true}));
    open(b,true);render(b);
  }
},true);
all();
})();
