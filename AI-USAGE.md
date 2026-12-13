# Utilizare AI

Declarație pentru HACKSTAGE (Art. 9). Echipa a folosit AI pe parcursul întregului proiect, iar acest document spune ce, unde și cum a fost verificat.

## Instrumente
- **Claude (Anthropic)**, prin claude.ai (A și B): planificare, structura proiectului, generare de cod, depanare, scrierea documentației și pregătirea prezentării.
- **ChatGPT (OpenAI)** (C): gamificare, colectarea automată a recompenselor, Festival SOS, rezolvarea conflictelor Git și pregătirea pitch-ului.
- **Generator de imagini AI** pentru imaginea de fundal a hărții festivalului: *[instrumentul și promptul folosit]*. Imaginea nu reproduce locuri, logo-uri sau opere existente.
- **Gemini -generare cod

## Jurnalele membrilor
- [`docs/ai-logs/AI-log-Rol-A-Festival-Companion-conversatie.md`](docs/ai-logs/AI-conversatie-Festival-CompanionVilcu.md): **conversația completă** a căpitanului (A) cu Claude, din exportul oficial claude.ai, de la alegerea temei (11 decembrie) până la predare: arhitectură, server, simulare, prognoze, conturi și cloud, premii, panou organizator, temă, depanare. Cheile, emailurile, linkul de predare și identificatorii de cont au fost eliminate.
- [`docs/ai-logs/AI-log-Rol-B-Festival-Companion-complet.md`](docs/ai-logs/AI-log-Lazureanu-Festival-Companion-complet.md): jurnalul structurat al lui B (Claude): hartă, program, recomandări, notificări, autentificare, roata zilnică, cu prompturile folosite, erorile întâlnite și deciziile luate.
- [`docs/ai-logs/AI-log-Rol-C-Festival-Companion.md`](docs/ai-logs/AI-log-Bodescu-Festival-Companion.md): jurnalul structurat al lui C (ChatGPT): gamificare, colectarea automată a recompenselor, Festival SOS, conflicte Git și pregătirea pitch-ului.

Jurnalele lui B și C sunt rezumate structurate ale conversațiilor (nu exporturi brute), cu cheile și datele personale scoase.

## Reguli pe care le-am respectat
- **Date exclusiv fictive:** artiști, scene, sponsori (Frostelle, Grill Orbit, Ampera Labs), utilizatori și cele 36 de persoane virtuale sunt inventate. Nu am folosit artiști, mărci sau imagini reale (Art. 9.1).
- **Fără date personale reale în unelte AI** (Art. 9.5). Conversațiile exportate nu conțin parole sau chei; cheile Firebase sunt în variabile de mediu și nu sunt în repository.
- **Stilul interfeței:** direcția vizuală (negru, accent roz, carduri rotunjite) a fost inspirată de un site de festival, dar culorile, fonturile și componentele sunt scrise de noi; nu am copiat texte, imagini sau structură.

## Cum am lucrat
- Fișierele `CLAUDE.md` și `AI-CONTEXT.md` descriu stack-ul, regulile și împărțirea pe foldere, ca AI-ul să lucreze la fel pentru toți trei.
- Contractul de date comun e `shared/types.ts`; fiecare membru a lucrat în folderul lui, iar integrarea s-a făcut prin pull request-uri și `npm run build` înainte de fiecare merge.
- Tot ce a generat AI-ul a fost rulat și testat de noi în browser și pe telefon; erorile (de build, de hartă, de sincronizare) au fost depistate și corectate în conversație, cu ieșirea reală din consolă.

## Biblioteci și servicii
- React, Vite, TypeScript, Tailwind CSS, React Router, Zustand, Leaflet, leaflet-rotate, Express, Socket.IO.
- Firebase Authentication, Firestore, Firebase Hosting; Render pentru server.

## Jurnal

| Etapă | Ce am cerut | Instrument | Ce am modificat / verificat manual |
|---|---|---|---|
| 10:11–11:00 | Structura repository-ului, fișierele de context (CLAUDE.md, AI-CONTEXT.md), configurarea proiectului Vite, Tailwind și a importurilor din shared/ | Claude | Am creat folderele și fișierele în editor și am corectat tsconfig.app.json (virgulă lipsă) |
| ~10:30 | Contractul de date shared/types.ts | Claude | Am verificat că se potrivește cu structura proiectului |
| ~11:00 | Scheletul aplicației: patru ecrane, navigare, store Zustand | Claude | Am creat fișierele și am corectat locul folderelor dev și features |
| ~11:25 | Simularea aglomerației (shared/simulation.ts), hook-ul useCrowdSimulation, date mock | Claude | Am testat în browser |
| ~11:30 | Rutarea cu Dijkstra (shared/routing.ts) și ecranul de test | Claude | Am testat în browser |
| ~11:40 | „Mod demo" cu scenariu, butonul de demo și notificările toast | Claude | Am testat în browser |
| Sâmbătă | Server Express + Socket.IO pentru aglomerație sincronizată între dispozitive, ecran de bun venit | Claude | Am pornit local și am verificat pe telefon |
| Sâmbătă | Harta reală (plan 1000×600, Leaflet CRS.Simple), drumuri colorate după aglomerație, ruta recomandată; zoom pe locația mea și rotație | Claude | Am reparat erori de inițializare Leaflet (StrictMode) și revenirea hărții la același zoom la schimbarea tab-ului |
| Sâmbătă | Program pe scene, recomandări, „Du-mă la scenă"; prieteni cu cod și „Găsește pe hartă" | Claude | Am testat fluxurile pe telefon |
| Sâmbătă | Provocări automate, provocări sponsorizate (câmpul `sponsor`, insignă), provocare dinamică de bonus | Claude | Am ales sponsori fictivi și am verificat să nu încalce Art. 9.1 |
| Sâmbătă | Prognoze de aglomerație: ceas accelerat (1 min = 30 min), popularitatea artiștilor, ecran de prognoze | Claude | Am stabilit raportul de timp și am testat vizual |
| Duminică, noaptea | Autentificare reală (email + Google), deconectare, profil separat pe cont, salvare în Firestore și reguli de securitate | Claude | Am configurat proiectul Firebase, domeniile autorizate și regulile în consolă; am verificat documentele în Firestore |
| Duminică, noaptea | Magazin și premii: voucher cu cod, tombolă cu email; roata norocului și Festival SOS (integrate din pull request-urile colegilor) | Claude | Am rezolvat conflictele de merge și am verificat build-ul |
| Duminică, noaptea | Panou de organizator cu PIN: alerte, blocare zone, mesaje către participanți, pilot automat | Claude | Am testat local și pe serverul publicat |
| Duminică, noaptea | 36 de persoane virtuale cu gusturi muzicale și ceas de festival pe server, ca sursă a aglomerației | Claude | Am verificat în aplicația publicată că aglomerația se schimbă; am ajustat parametrii |
| Duminică dimineața | Reparat sincronizarea între dispozitive: scrieri în cloud doar la schimbări reale, preluarea modificărilor de pe alt dispozitiv | Claude | Am depanat cu log-uri în consolă pe două dispozitive; am verificat consumul în Firebase |
| Duminică dimineața | Temă vizuală nouă (negru + roz), roata în aceeași temă; trecerea pe Firebase Hosting | Claude | Am ales paleta, am verificat pe telefon, am făcut deploy-ul |
| Duminică dimineața | README, AI-USAGE, descrierea proiectului, curățarea repository-ului, verificarea că nu există chei sau fișiere `.env` | Claude | Am căutat chei în cod și în istoric și am șters fișierele rătăcite |
| Duminică dimineața | Navigare fără semnal (poziție și aglomerație estimate din ultimele date + prognoză, buton de test) și recalcularea traseului din mers când o zonă de pe drum se blochează sau se aglomerează | Claude | Ideea și comportamentul dorit au fost ale noastre; am testat build-ul și scenariile (pierderea semnalului, blocarea unei zone în timpul navigării) în browser și pe telefon |

## Cum separăm munca noastră de cea generată
- **Deciziile de produs și de arhitectură sunt ale echipei:** ideea, funcțiile, împărțirea pe module, simularea cu persoane virtuale, regulile de scor și modelul de date.
- **AI-ul a scris o mare parte din cod** pe baza cerințelor noastre. Noi am integrat, testat, depanat și corectat acest cod, am configurat serviciile (Firebase, Render) și am decis ce intră în versiunea finală.
