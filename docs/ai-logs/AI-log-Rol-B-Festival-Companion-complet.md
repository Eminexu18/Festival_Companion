# Jurnal de lucru cu AI – Festival Companion (Rol B)

> Acesta este un **rezumat structurat** al conversațiilor mele cu asistentul AI, nu exportul lor brut.
> Documentul reunește trei jurnale separate, ordonate pe etape. Am scos cheile API, valorile din `.env.local` și datele personale. Acolo unde ar fi apărut, ar fi fost înlocuite cu `***`.

- **Hackathon:** HACKSTAGE, 12–13 decembrie 2026, București, 24h, echipă de 3
- **Proiect:** Festival Companion
- **Stack:** TypeScript (strict + `erasableSyntaxOnly`), React + Vite, Tailwind CSS, Zustand, React Router, Leaflet (`L.CRS.Simple`), Firebase (Authentication, Firestore)
- **Asistent AI:** Claude (Anthropic), pe claude.ai, în conversații legate de proiectul local
- **Partea mea (rolul B):**
  - folderele `web/src/features/{program,recommendations,notifications,map,organizer}`, pagina de test `web/src/dev/DevB.tsx` (ruta `/dev/b`) și `data/`;
  - ulterior: autentificarea (email, Google, mod invitat) și roata zilnică cu premii.

## Cuprins

1. Harta festivalului (Sarcina 2)
2. Ecranul de program (Sarcina 3)
3. Recomandări + onboarding pe genuri (Sarcina 4)
4. Notificări toast + ceas de demo accelerat (Sarcina 5)
5. Harta interactivă în stil Google Maps
6. Autentificare Firebase și roata zilnică cu premii

---

## Cum am lucrat

- **Ce am cerut eu:**
  - am dat contextul, regulile și sarcina;
  - am cerut cod complet, cu calea exactă a fișierului deasupra;
  - am cerut răspunsuri scurte în română.
- **Regulile mele de cod:**
  - fără `enum`;
  - fără variabile sau importuri nefolosite;
  - tipuri doar din `@shared/types`;
  - fără biblioteci noi (excepția aprobată: `qrcode.react`, la roată);
  - lucrez doar în folderele mele;
  - componentele primesc datele prin props.
- **Ce a făcut AI-ul:**
  - a scris codul;
  - a explicat erorile pe baza screenshot-urilor mele din terminal sau consolă;
  - mi-a dat comenzile Git exacte, adăugând în commit doar fișierele mele.
- **Accesul la proiect:**
  - la Harta Google Maps (etapa 5), AI-ul a citit fișierele reale din proiect și le-a scris direct acolo, prin conexiunea cu calculatorul meu;
  - la autentificare și roată (etapa 6), a citit doar fișierele necesare pentru integrare, cu permisiunea mea explicită, fără să scaneze tot repo-ul.
- **Cum am testat:**
  - `npm run build` și `npm run lint` în `web/`;
  - verificare manuală în browser pe `http://localhost:5173/dev/b` și `/`;
  - `git status` înainte de fiecare commit.
- **Branch-uri:** am lucrat pe `b/program`, apoi pe `b/roata`. Codul a ajuns în `main` prin Pull Request.

---

## 1. Harta festivalului (Sarcina 2)

### Promptul inițial

> „SARCINA DE ACUM (Sarcina 2 - Harta): Dă-mi codul complet pentru: 1. Componenta `<FestivalMap zones crowd route onZoneClick />` în `web/src/features/map/` (Leaflet `CRS.Simple` peste un plan SVG 1000×600, cu inversarea axei `y` pentru Leaflet, colorare zone după `crowd.levels`, desenare rută dacă există). 2. `web/src/features/map/index.ts` (expune doar ce tr[ebuie]…)”

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/features/map/FestivalMap.tsx` | Hartă Leaflet cu `CRS.Simple`. Convertește coordonatele planului (`y` în jos) în coordonate Leaflet (`lat = 600 - y`). Colorează zonele după aglomerație: verde, portocaliu, roșu, iar gri pentru zonele blocate. Desenează ruta, dacă există. Trimite click-ul pe zonă prin `onZoneClick`. |
| `web/src/features/map/index.ts` | Exportă componenta. |
| `web/src/dev/DevB.tsx` | Pagina de test: harta, procentul la hover, numele zonei la click și un buton care arată sau ascunde ruta. |

### Decizii importante

- **Leaflet direct, nu react-leaflet:** ca să nu adăugăm o bibliotecă nouă.
- **Planul 1000×600** e desenat ca dreptunghi vectorial, randat de Leaflet în SVG.
- **Callback-ul de click e ținut într-un `ref`**, ca harta să nu se redeseneze la fiecare render.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Avertisment în editor la `h-[480px]` | Sugestie de stil Tailwind, nu eroare | Înlocuit cu `h-120`, cu același rezultat |
| `npm run lint` a dat eroare | Ref-ul era modificat în timpul render-ului | Atribuirea `clickRef.current = onZoneClick` mutată într-un `useEffect` |
| Nu găseam linia de modificat | Fișier lung, linie greu de identificat | AI-ul a dat fișierul complet actualizat |
| `cd web` nu făcea nimic într-un terminal | Terminalul rula deja serverul de dev | Comenzile rulate în terminalul PowerShell din `web/` |
| `git push` a cerut upstream | Branch-ul nu exista încă pe GitHub | `git push --set-upstream origin b/program` |

### Rezultat final

- Build și lint trec fără erori.
- Commit-ul `feat(map): FestivalMap cu Leaflet CRS.Simple + DevB` e urcat pe branch-ul `b/program`.

### Limitări asumate

- Planul de fundal e un dreptunghi simplu, nu o imagine a festivalului. Limitarea a fost rezolvată în etapa 5, cu `map.webp`.

---

## 2. Ecranul de program (Sarcina 3)

### Promptul inițial

> „Trecem la Sarcina 3 (Ecranul de program). […] Dă-mi codul complet pentru: 1. `web/src/features/program/filterProgram.ts` — funcția pură `filterProgram(artists, filters)` care filtrează lista de artiști după scenă (`stageId`, opțional) și după oră […] plus sortare cronologică după ora de start. 2. `web/src/features/program/ProgramView.tsx` — componenta UI curată cu Tailwind […] 3. `web/src/features/program/index.ts` […] 4. Actualizarea pentru `web/src/dev/DevB.tsx` — păstrează `<FestivalMap />` din Sarcina 2 și adaugă `<ProgramView />` sub el (sau în tab-uri simple Hartă / Program) […]”

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/features/program/filterProgram.ts` | Funcție pură. Filtrează artiștii după scenă și oră (format `"HH:mm"`) și îi sortează după ora de start. |
| `web/src/features/program/ProgramView.tsx` | Lista de artiști cu filtre pe scenă (Toate + fiecare scenă), pe oră și buton „Resetează filtrele”. Arată nume, gen, scenă, interval orar și un mesaj când nu sunt rezultate. |
| `web/src/features/program/index.ts` | Exportă `filterProgram`, tipul filtrelor și `ProgramView`. |
| `web/src/dev/DevB.tsx` | Înlocuit complet, cu tab-urile „Hartă” și „Program”. |

### Decizii importante

- **Tab-uri Hartă / Program**, în loc de program sub hartă.
- **Calea spre `data/`:** promptul meu spunea `../../../../data/`. AI-ul a observat că din `web/src/dev` sunt doar 3 niveluri și a folosit `../../../data/`.
- **Livrare ca fișiere:** chatul nu accepta JSX cu `<input>`, așa că AI-ul a pus codul în fișiere atașate.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Codul nu putea fi lipit în chat | Chatul bloca JSX cu tag-uri `input` | Cod livrat ca 4 fișiere atașate |
| Nu știam dacă păstrez vechiul `DevB.tsx` | Fișierul fusese modificat în ambele sarcini | Înlocuit complet, harta e inclusă în tab-ul „Hartă” |
| Am încercat `/dev/b` în terminal | `/dev/b` e o adresă, nu o comandă | Deschis în browser la `http://localhost:5173/dev/b` |
| Cale greșită spre `data/` în prompt | Număr greșit de niveluri | Folosit `../../../data/` |

### Rezultat final

- Lint și build trec fără erori.
- Tab-ul Program arată cei 20 de artiști, sortați după oră. Filtrele și resetarea funcționează.
- Commit-ul `feat(program): filterProgram + ProgramView cu filtre scena/ora` e urcat pe branch-ul `b/program`.

---

## 3. Recomandări + onboarding pe genuri (Sarcina 4)

### Promptul inițial (fragmente)

> „Verifică atent tipurile exacte din `shared/types.ts` (în special `Recommendation`, preferințele utilizatorului, `Artist`, `Stage` și structura `crowd`) și dă-mi codul complet pentru [...] `recommendArtists(prefs, artists, crowd)` [...] puncte de bază pentru potrivirea cu genurile preferate din `prefs`; o mică penalizare de scor dacă scena/zona artistului este aglomerată conform `crowd.levels` [...] motivul recomandării [...] formulat clar în română [...] sortare descrescătoare după scor; tratează curat și cazul în care utilizatorul nu a selectat încă niciun gen.”

Am cerut și componentele `GenreOnboarding` și `RecommendationsView`, plus un tab „Recomandări” în `DevB.tsx`. Pe tab am vrut un selector de aglomerație, ca să văd live cum se schimbă scorul.

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/features/recommendations/recommendArtists.ts` | Funcție pură de scor. Leagă artistul de zona lui prin `stages`. Penalizează sau bonifică după aglomerație. Scrie motivul în română. Sortează determinist. |
| `web/src/features/recommendations/GenreOnboarding.tsx` | Chip-uri pentru genuri, extrase din artiști, cu numărul de artiști per gen. Are selectare multiplă, Resetează și Gata / Sari peste. |
| `web/src/features/recommendations/RecommendationsView.tsx` | Afișează recomandările: nume, gen, scenă, interval orar, badge cu scorul, indicator de aglomerație și motivul. |
| `web/src/features/recommendations/index.ts` | Expune doar `recommendArtists`, `GenreOnboarding` și `RecommendationsView`. |
| `web/src/dev/DevB.tsx` | Tab nou „Recomandări”, cu un panou mock de aglomerație (Liber / Mediu / Plin / Blochează) pe fiecare scenă. |

### Decizii importante

- **Tipul preferințelor:** contractul nu avea un tip pentru preferințe. AI-ul a folosit `Pick<Player, 'genres'>`, ca să nu inventeze câmpuri.
- **Legătura artist → zonă:** `stages` a fost adăugat ca al 4-lea parametru, opțional.
- **Scorul:**
  - 10 puncte dacă genul e preferat;
  - 5 puncte dacă utilizatorul n-a ales încă genuri;
  - −2 pentru aglomerație moderată, −4 pentru zonă aglomerată, −6 pentru zonă blocată;
  - +1 dacă zona e liberă.
- **Ce se afișează:** cu genuri alese, apar doar artiștii din acele genuri. Fără genuri, apar toți, cu scor neutru.
- **Tab-ul Hartă** a rămas pe vechiul mock de aglomerație, ca să nu fie afectat.
- **Cerere a mea după test:** butoanele Liber/Mediu/Plin să se poată deselecta. AI-ul a făcut ca un click pe nivelul activ să readucă valoarea inițială din mock.

### Integrarea cu codul colegilor (Git)

- **De unde aduc codul:** AI-ul a explicat că `git merge dev` folosește branch-ul `dev` local, care poate fi vechi. Varianta recomandată: `git fetch origin`, apoi `git merge origin/dev` sau `origin/main`.
- **Ce am ales:** după ce un coleg a făcut merge în `main`, am adus `origin/main`.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| `npm run dev`: „Found another Vite dev process” | Serverul Vite rula deja pe portul 5173 | Am deschis direct `localhost:5173/dev/b`. Ca alternativă, se poate opri procesul cu `Stop-Process -Id <PID>`. |
| `git add` a eșuat cu „pathspec 'AI-USAGE.md' did not match” | `AI-USAGE.md` nu exista în proiect, iar git a oprit tot `add`-ul | Am adăugat doar fișierele mele |
| `git pull --rebase` a refuzat | Existau modificări necommise | Comenzile rulate pe rând: `add`, `commit`, `pull --rebase`, `push` |
| Merge oprit: „Your local changes [...] would be overwritten: web/package-lock.json” | `npm install` modificase local `package-lock.json` | `git restore web/package-lock.json`, apoi din nou `git merge origin/main` |
| S-a deschis un editor la merge | Git cerea mesajul pentru commit-ul de merge (editorul vim) | `Esc`, apoi `:wq` și Enter |
| Fișiere afișate cu roșu în `git status` | Nu era o eroare: fișierele erau modificate, dar încă neadăugate | Explicat: roșu înseamnă neadăugat, verde înseamnă pregătit pentru commit |

### Rezultat final

- Commit `3bf700c` pe branch-ul `b/program` (5 fișiere). Push: `ad0ba0f..3bf700c b/program -> b/program`.
- După merge cu `origin/main`, build-ul a reușit. Push: `3bf700c..a818bc2 b/program -> b/program`.
- Am adoptat o regulă: când `package-lock.json` apare modificat fără motiv, rulez `git restore`.

### Limitări asumate

- Recomandările iau în calcul doar genul și aglomerația, nu și ora concertului.

---

## 4. Notificări toast + Notification API + ceas de demo accelerat (Sarcina 5)

### Promptul inițial (fragmente)

> „`getUpcomingConcertNotifications(artists, stages, prevMinutes, currentMinutes, leadMinutes, trackedArtistIds?)` — detectează artiștii care încep în exact `leadMinutes` (ex: 15 min) în intervalul `(prevMinutes, currentMinutes]` fără duplicate [...] Un helper sigur pentru browser Notification API [...] Componenta vizuală pentru toast-urile din aplicație (poziționată fix în colțul dreapta-sus [...] `z-[1000]` ca să stea peste harta Leaflet) [...] Panou [...] pentru controlul ceasului de demo accelerat [...]”

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/features/notifications/notificationLogic.ts` | Conversii `"HH:mm"` ↔ minute. Detectează concertele care încep peste 15 minute, în intervalul `(prev, curent]`, fără duplicate. Are funcții sigure pentru Notification API, care nu aruncă erori dacă API-ul lipsește sau permisiunea e refuzată. |
| `web/src/features/notifications/ToastList.tsx` | Toast-uri fixe în dreapta-sus (`z-[1000]`), cu badge de tip, ora simulată și buton ×. Se închid singure după 6 secunde, cu `setTimeout` curățat corect. |
| `web/src/features/notifications/NotificationsDemoPanel.tsx` | Ceas demo pornit de la 13:40. Are Start/Pauză, viteză de 1/5/15 min/sec, +15 min și Reset. Mai are notificări de browser, alegerea artiștilor urmăriți și istoricul notificărilor. |
| `web/src/features/notifications/index.ts` | Expune funcțiile publice, tipurile și cele două componente. |
| `web/src/dev/DevB.tsx` | Tab nou „Notificări”. `ToastList` e montat la nivelul de sus, deci toast-urile apar pe orice tab. |

### Decizii importante

- **Tipul notificării:** contractul avea deja `AppNotification`. AI-ul l-a extins local, ca `FestivalNotification`:
  - a adăugat `title`;
  - a restrâns `kind` la `'info' | 'warning' | 'concert'`, fără `enum`.
- **Fără duplicate:** id-ul notificării e stabil (artist + oră). Panoul ține evidența notificărilor deja trimise.
- **Ceasul pe alte tab-uri:** panoul rămâne montat și doar se ascunde când schimbi tab-ul. Așa ceasul merge și pe celelalte tab-uri.
- **Permisiunea de browser** se cere doar la click, nu automat.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Textele din panou nu se vedeau | Aplicația are temă întunecată: textul alb moștenit rămânea pe fundal `bg-white` | AI-ul a refăcut panoul și toast-urile într-o temă închisă, cu culori de text explicite. Logica a rămas aceeași. |
| `npm run build`: „Could not read package.json” | Comanda a fost rulată din rădăcina proiectului | Rulare din folderul `web/` |
| `git status` arăta „working tree clean” deși lipiserem codul | Fișierele nu erau încă salvate în editor | Salvare, apoi din nou `git status` |

### Rezultat final

- Build reușit (91 de module transformate).
- Fișierele au apărut corect în `git status`: 2 modificate, 3 noi.
- Commit-ul și push-ul pentru această etapă nu apar în conversație.

### Limitări asumate

- Ceasul de demo e simulat și se oprește la 23:59.
- Notificările de browser depind de permisiunea utilizatorului. Pe unele browsere mobile nu funcționează, iar în acel caz rămân doar toast-urile.

---

## 5. Harta interactivă în stil Google Maps

### Promptul inițial (fragmente)

> „Implementează / actualizează componenta interactivă de hartă `FestivalMap.tsx` (și integrarea ei în `MapScreen.tsx`) în stil Google Maps [...] Imaginea de fundal `/map.webp` (ImageOverlay pe grid-ul `1000 x 600`) [...] Convertește toate punctele `{ x, y }` în `[600 - y, x]` și setează `bounds = [[0, 0], [600, 1000]]` cu `maxBounds` [...] Zone + Heatmap aglomerație [...] Rutare optimă pe aleile din `roads.json` (Dijkstra) [...] Navigație în timp real (iconiță albastră animată) [...] POI-uri din `pois.json` + Filtrare [...] Nu modifica `shared/types.ts`.”

Am cerut ca AI-ul să citească întâi fișierele reale din proiect.

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/features/map/FestivalMap.tsx` | Harta Leaflet cu `CRS.Simple` și `map.webp`. Desenează zonele colorate după aglomerație (gri hașurat dacă sunt blocate), cu etichete. Click pe o zonă deschide un card cu „Navighează aici”. Afișează ruta pe alei, cu contur și animație. Punctul albastru pulsează și se mișcă la navigare (`requestAnimationFrame`), cu Pornește / Oprește și progres. Are POI-uri cu filtre și markere pentru prietenii care își arată locația. |
| `web/src/features/map/mapGeometry.ts` | Funcții pure: conversia coordonatelor, găsirea aleii între două zone (în ambele sensuri, cu inversarea punctelor), lipirea poliliniei, poziția pe traseu și estimarea timpului de mers. |
| `web/src/features/map/festivalMap.css` | Stiluri pentru punctul albastru pulsant, animația rutei, markere și etichete. |
| `web/src/features/map/index.ts` | Exportă componenta, tipul props-urilor și funcțiile de geometrie. |
| `web/src/app/screens/MapScreen.tsx` | Integrarea în aplicație: aglomerația, „Sunt aici” și prietenii vin din store. La sosire, locația mea devine zona destinației. |
| `web/src/dev/DevB.tsx` | Tab-ul Hartă folosește componenta nouă, cu un selector „Sunt aici”. Celelalte tab-uri n-au fost modificate. |

### Decizii importante

- **Rutarea:** AI-ul a găsit în proiect funcția `findRoute` din `@shared/routing`, scrisă de A. Era deja un Dijkstra care primea `roads`, penaliza aglomerația și evita zonele blocate. A refolosit-o în loc să scrie un al doilea algoritm.
- **Alei duble:** între Food Court și Chill Lounge există două alei. Pentru desen se alege cea mai scurtă.
- **Alegerea destinației:** listele „de la → la” din `MapScreen.tsx` au fost scoase, pentru că destinația se alege direct pe hartă. Butonul de blocare pentru test s-a mutat în cardul zonei.
- **Punctul de plecare:** zona aleasă la „Sunt aici”. Dacă nu e aleasă, se pleacă de la intrare.
- **Zoom:** zoom-ul minim e calculat ca harta să nu poată fi micșorată sub imaginea întreagă. `maxBounds` împiedică tragerea în afara imaginii.
- **Straturi:** ruta are un strat propriu, deasupra zonelor, ca să nu fie acoperită la redesenarea heatmap-ului.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| AI-ul nu putea accesa proiectul la început | Conexiunea cu calculatorul meu era căzută | AI-ul a refuzat să scrie cod pe ghicite, pentru că contractul se schimbase. După reconectare, i-am dat acces la folderul proiectului. |
| Etichetele zonelor apăreau ca o bulină neagră (găsit la testul din browser) | Elementul-părinte din Leaflet avea lățime 0, iar pastila se strângea | `width: max-content` pe etichetă |
| Date greșite în `data/pois.json` | Burger, Pizza și Coffee aveau tipul `shop`, nu `food`. `toalete-9` și `punct-prim-ajutor-7` aveau `zoneId` greșit. | Semnalat de AI. Am primit prompturi gata făcute pentru colegi, iar datele au fost corectate în echipă (filtrul Food a ajuns la 3). |
| Id-uri vechi de zone în `store.ts` (`'poarta'`, `'dealul-ecoului'`) | Rămășiță dintr-o versiune veche a datelor | Semnalat. Am primit un prompt pentru A. |
| Avertismente „LF will be replaced by CRLF” la `git add` | Diferență de terminații de linie între Linux și Windows | Inofensive, nu necesită nimic |
| Avertisment „Some chunks are larger than 500 kB” la build | Aplicația a crescut (Leaflet, React etc.) | E doar un avertisment, nu o eroare |

### Rezultat final

- Build reușit pe calculatorul meu.
- Commit `1acba51`, push `5084fbe..1acba51 b/program -> b/program`.
- Am adus codul colegilor: `git merge origin/main`, un *fast-forward* `1acba51..d9d799c`, 32 de fișiere.
- Build-ul a reușit și după merge, apoi am făcut push `1acba51..d9d799c b/program -> b/program`.
- Am verificat în browser harta cu codul întregii echipe.

### Limitări asumate

- Locația utilizatorului este centrul zonei alese, nu GPS.
- Timpul de mers e o estimare: 1 unitate de plan ≈ 0,5 m, la o viteză de ~75 m/min.
- În timpul navigării, traseul rămâne fix și nu se recalculează când se schimbă aglomerația.
- Pe ecranele late, harta lasă benzi goale în lateral. Lângă Entrance și Medical center, etichetele se suprapun. Ambele au fost observate și propuse ca îmbunătățiri, dar nu sunt rezolvate.

---

## 6. Autentificare Firebase și roata zilnică cu premii

### 6.1 Autentificare Firebase

#### Promptul inițial

> „Nu scana repo-ul și nu rula comenzi în terminal. Am deja `firebase` instalat și `web/src/lib/firebase.ts` (exportă `auth`, `googleProvider`, `isFirebaseConfigured`).
> Creează exact 2 fișiere (cod concis, React + TypeScript + Tailwind, UI în română):
> 1. `web/src/context/AuthContext.tsx` – `onAuthStateChanged` dacă `auth` nu e null; expune `user`, `isGuest`, `loading`, `loginWithEmail`, `registerWithEmail` (cu `updateProfile` pentru nume), `loginWithGoogle`, `continueAsGuest` (salvat în `localStorage`), `logout`.
> 2. `web/src/app/screens/LoginScreen.tsx` – design dark mobile-first, tab-uri Autentificare / Creează cont, buton „Continuă cu Google”, buton „Continuă ca invitat (Demo)”, erori traduse în română.”

#### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `web/src/context/AuthContext.tsx` | `AuthProvider` și hook-ul `useAuth()`. Dacă Firebase nu e configurat, `loading` devine imediat `false`, iar metodele de login aruncă eroarea `auth/not-configured`. La login, modul invitat se șterge automat. După `updateProfile`, componenta se re-randează, ca numele să apară imediat. |
| `web/src/app/screens/LoginScreen.tsx` | Tab-uri, formular, Google, invitat și erorile Firebase uzuale traduse în română. Dacă utilizatorul închide fereastra Google, nu se afișează nicio eroare. |
| `web/src/main.tsx` (integrare) | Componenta `AuthGate` arată un ecran de încărcare, apoi `LoginScreen` (dacă nu ești logat și nici invitat), apoi `<App />`. Așa n-a fost nevoie să modific `App.tsx`. |

#### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Comenzile `git` nu răspundeau | Le scriam în terminalul în care rula serverul Vite | Terminal nou pentru git |
| `git pull` nu aducea nimic | Eram pe `b/program`, iar colegii urcaseră pe `main` | Commit local, apoi `git merge origin/main` |
| `Failed to resolve import "leaflet-rotate"` | Pachet folosit de harta unui coleg, neinstalat la mine | `npm install` |
| `Found another Vite dev process` | Serverul vechi încă rula în fundal | `Stop-Process -Id <PID>`, apoi `npm run dev` |
| „A apărut o eroare. Încearcă din nou.” la crearea contului | Cod Firebase netradus, deci mesaj generic | Am adăugat `console.error('AUTH ERROR:', err)`. În consolă a apărut `auth/api-key-not-valid`. |
| `auth/api-key-not-valid` | În `.env.local` erau doar placeholder-e (`...`). Fiind nevide, `isFirebaseConfigured` era `true`. | Am creat proiectul Firebase și aplicația web, am completat `.env.local` (valori `***`) și am repornit Vite. |
| Login-ul încă nu mergea | Providerii nu erau activați | Firebase Console → Authentication: am activat Email/Password și Google (nume public + email de suport `***`). |

#### Rezultat final

- Crearea de cont funcționează.
- Commit-uri `7a6b77c` și `e736bfe` pe branch-ul `b/program`, apoi Pull Request către `main`.

### 6.2 Roata zilnică cu premii

#### Ideea

Un spin gratuit pe zi, ca participanții să aibă un motiv să deschidă aplicația zilnic.

#### Decizii luate împreună cu AI-ul

1. **Unde se ține minte spinul zilnic:**
   - Varianta 1: `localStorage`. E rapidă, dar ușor de păcălit (ștergi datele și dai iar).
   - **Varianta 2 (aleasă): Firestore, legat de cont.** Limita ține pe orice dispozitiv și e impusă de regulile Firestore. Invitații văd roata, dar sunt îndemnați să-și creeze cont.
2. **Premiile:** am pornit de la o listă de 8 premii, toate legate de aplicație (XP, monede, zona `food-court`, POI-urile `charging`). AI-ul a semnalat că:
   - voucherele fizice aveau împreună 37% șanse pe zi, prea mult pentru un sponsor real;
   - „2× XP timp de 1 oră” ar fi cerut modificări în logica de XP a colegilor.

   **Decizia mea:** 6 premii, dintre care unul necâștigător, cu șansă mare, ca premiile să nu fie banale.

| Felie | Tip | Șansă |
|---|---|---|
| Mai încearcă mâine | nimic | 30% |
| +50 XP | in-app | 25% |
| +100 Festival Coins | in-app | 20% |
| Apă / Răcoritoare gratis | voucher QR | 10% |
| −15% la Food Court | voucher QR | 10% |
| Încărcare telefon gratis (30 min) | voucher QR | 5% |

#### Integrarea cu codul colegilor

Ca să nu dublez ce exista deja, AI-ul a citit, cu acordul meu, `gamification.ts`, `store.ts`, `useProfile.ts`, `Layout.tsx`, `App.tsx` și `firebase.ts`. Concluzii:

- XP-ul, nivelul și monedele se țin în `player`, în store-ul Zustand. Roata folosește același `setPlayer` și aceeași formulă de nivel ca provocările.
- Navigarea e o bară de tab-uri în `Layout.tsx`, iar rutele sunt în `App.tsx`. Am adăugat tab-ul **Roată** și ruta `/roata`.

#### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `features/wheel/prizes.ts` (nou) | Premiile, alegerea ponderată a premiului, calculul zilei și codul voucherului |
| `features/wheel/useDailySpin.ts` (nou) | Citirea în timp real din Firestore și tranzacția de spin |
| `features/wheel/index.ts` (nou) | Exporturile feature-ului |
| `app/screens/WheelScreen.tsx` (nou) | Roata SVG animată, numărătoarea inversă, rezultatul și secțiunea „Premiile mele”, cu QR |
| `firestore.rules` (nou) | Regulile care impun limita de un spin pe zi |
| `lib/firebase.ts` (modificat) | Exportă `db` |
| `app/Layout.tsx` (modificat) | Tab nou „Roată” |
| `App.tsx` (modificat) | Rută nouă `/roata` |
| Pachet nou | `qrcode.react` |

#### Cum e protejată limita de un spin pe zi

- Spinul se salvează în Firestore **înainte** de animație, într-o tranzacție. Un refresh în timpul animației nu mai dă un al doilea spin.
- Regulile Firestore acceptă un spin doar dacă:
  - timestamp-ul e cel al serverului (`request.time`);
  - ziua, calculată pe server după ora României, e mai mare decât ziua ultimului spin.
- Un voucher se poate crea doar în aceeași tranzacție cu un spin valid (verificare cu `getAfter`).

#### Rezultat final

- Pașii finali au fost:
  - `npm install qrcode.react`;
  - publicarea regulilor în Firestore → Rules;
  - test local: spin, apoi refresh, care arată „Următorul spin în …”;
  - commit `4acc602`, push pe `b/roata` și Pull Request către `main`.

#### Limitări asumate (pentru demo)

- Premiul se alege în browser. Limita zilnică e sigură, dar alegerea premiului nu e 100% sigură. Pentru asta ar fi nevoie de Cloud Functions, care nu sunt incluse în planul gratuit.
- Resetarea zilnică folosește UTC+2. Vara ar avea loc la 01:00.
- Nu există încă un ecran pentru staff care să scaneze QR-ul și să marcheze voucherul ca folosit, deși câmpul `redeemed` e deja în date.

---

## Observații despre lucrul cu AI-ul

- **A respectat regulile și contractul echipei.** AI-ul a folosit doar tipurile din `shared/types.ts`, fără `enum` și fără biblioteci noi neaprobate. Unde lipsea un tip, a folosit sau a extins unul existent (`Pick<Player, 'genres'>`, extinderea lui `AppNotification`). A refolosit codul colegilor în loc să-l dubleze: `findRoute` scris de A la hartă, `setPlayer` și formula de nivel la roată.
- **A semnalat singur greșeli și riscuri:**
  - calea greșită spre `data/` din promptul meu;
  - erorile din datele JSON și id-urile vechi din store;
  - procentul prea mare de vouchere și complexitatea boost-ului de XP;
  - limitările de securitate ale variantei alese pentru roată.
  
  Când nu avea acces la contractul actualizat, a refuzat să scrie cod pe ghicite. Deciziile finale le-am luat eu.
- **Cele mai multe blocaje au venit din mediu, nu din cod:** terminal ocupat, server Vite vechi pornit, comenzi rulate din folderul greșit, fișiere nesalvate, `package-lock.json` modificat, configurație Firebase incompletă. Din screenshot-uri, AI-ul a explicat cauza fiecărei erori, nu doar corectura.
- **Am cerut cod concis, pe fișiere exacte,** așa că rezultatul a putut fi integrat direct. Fiind nou în Git și terminal, m-a ajutat că AI-ul a dat comenzi exacte și a adăugat în commit doar fișierele mele.
- **La hartă, AI-ul a verificat codul înainte de livrare.** L-a compilat cu aceleași reguli TypeScript ca proiectul și l-a testat într-un browser automat, unde a găsit și reparat un defect vizual. Eu am confirmat apoi cu `npm run build` și în browser.
