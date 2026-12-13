# Jurnal de lucru cu AI – Festival Companion (Rol C)

> Notă: Acest document este un rezumat structurat al conversației cu AI, nu exportul brut. Cheile, parolele, tokenurile, valorile din `.env`, adresele de email și datele personale sunt excluse sau mascate cu `***`. Informațiile care nu pot fi confirmate sunt marcate explicit.

## Context

- **Hackathon:** HACKSTAGE, 12–13 decembrie 2026, București, 24h.
- **Echipă:** Stage Three, 3 membri.
- **Proiect:** Festival Companion – aplicație web pentru festivaluri, cu hartă, aglomerație, rute, program, recomandări, provocări și premii.
- **Stack declarat:** TypeScript, React + Vite, Tailwind, Zustand, React Router, Leaflet, Express + Socket.IO, Firebase.
- **Rol C:** gamificare, provocări, XP, monede, recompense automate, notificări și Festival SOS.
- **Asistent AI:** ChatGPT (OpenAI), platforma ChatGPT.

## Cum am lucrat

Am solicitat explicații pas cu pas, comenzi pentru terminalul PowerShell din VS Code, cod complet pentru copiere și verificarea capturilor de ecran. Am preferat să lucrez direct în terminal și să nu instalez GitHub CLI. AI-ul a propus implementări, a analizat codul pe care i l-am transmis și a interpretat rezultatele comenzilor. Eu am editat și salvat fișierele, am executat comenzile și am verificat aplicația.

Am utilizat `npm.cmd run build` pentru compilare și browserul la `http://localhost:5173` pentru testarea interfeței. Testarea pe telefon: nu apare în conversație ca rezultat confirmat. Am lucrat pe `c/gamification`, apoi pe `feature/festival-sos`, preluând actualizări din `main` și `dev`. Am evitat modificarea directă a branch-ului principal.

## 1. Gamificare: provocări, XP, monede și magazin

**Promptul inițial:** nu apare în conversație în formulare exactă recuperabilă. Cerința documentată este implementarea gamificării și a recompenselor pentru participanți.

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `src/app/screens/ChallengesScreen.tsx` | Interfața provocărilor și a recompenselor; ulterior eliminarea butoanelor manuale de demonstrație. |
| `data/challenges.json` | Definirea provocărilor și asocierea lor cu zonele festivalului. |
| Alte fișiere pentru magazin și monede | Numele exacte și modificările inițiale nu apar în conversație în detaliu. |

### Decizii importante

- Utilizarea XP, nivelurilor, monedelor virtuale și magazinului de recompense pentru a motiva explorarea festivalului.
- Păstrarea magazinului ca funcționalitate distinctă.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Recompensele depindeau de acțiuni manuale | Mecanism demonstrativ de colectare | Trecerea la colectarea automată, descrisă în secțiunea următoare. |

### Rezultat final

Gamificarea și magazinul au fost integrate în proiect. Un commit separat pentru implementarea inițială a magazinului nu apare în conversație.

### Limitări asumate

Recompensele sunt virtuale; parteneriatele comerciale reale nu sunt confirmate. Clasamentul demonstrativ nu dovedește existența unui clasament multiplayer validat.

## 2. Colectarea automată a recompenselor

**Promptul inițial:** nu apare în conversație în formulare exactă recuperabilă. Cerința documentată: recompense automate după prezența în zonă, fără QR, cu notificare și durată demonstrativă de 5–10 secunde.

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `src/app/useAutoChallenges.ts` | Verifică zona participantului și timpul petrecut acolo; acordă automat XP și monede și generează notificarea. |
| `src/app/Layout.tsx` | Apelează `useAutoChallenges()` la nivelul aplicației. |
| `data/challenges.json` | Aliniază provocările cu identificatorii zonelor de pe hartă. |
| `src/app/screens/ChallengesScreen.tsx` | Elimină butoanele manuale de colectare din demonstrație. |

### Decizii importante

- Am ales colectarea automată în locul scanării QR sau apăsării unui buton de recompensă.
- Codul transmis ulterior în conversație utilizează `REQUIRED_TIME = 10000` și verificare la fiecare 1000 ms.
- Se verifică identitatea jucătorului, zona curentă și provocările deja finalizate, pentru a evita acordarea repetată.
- Notificarea afișează XP și monedele câștigate.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Colectarea automată nu funcționa în toate cazurile | Logica inițială de temporizare și diferențe între tipurile provocărilor | Verificare periodică și alinierea provocărilor eligibile. |
| Unele provocări nu corespundeau hărții | Identificatori vechi ai scenelor și zonelor | Actualizarea datelor provocărilor conform hărții colegilor. |
| Posibilă neeligibilitate a unei provocări | Filtrarea în funcție de aglomerație | Verificarea eligibilității prin `activeChallenges`. |

### Rezultat final

Utilizatorul a confirmat funcționarea. Build-ul a reușit, cu 106 module și avertisment de dimensiune a bundle-ului. Modificările celor patru fișiere au fost publicate pe `c/gamification`; actualizarea `73670d9` → `f0ec64c` este consemnată în istoricul disponibil. Starea Git era curată.

### Limitări asumate

Poziția este selectată/simulată, nu validată prin GPS real. Codul transmis filtrează provocările de tip `visit_zone`; nu rezultă că toate tipurile de provocări sunt colectate automat.

## 3. Sincronizarea cu echipa și pregătirea pitch-ului

**Promptul inițial:** „pai hai sa ti arat in ce stadiu se afla proidectul pana in mom de fata ca au mai lucrat si baietii”

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| Niciun fișier nou confirmat | AI-ul a oferit comenzi Git, un plan de testare și texte pentru prezentare. |

### Decizii importante

- Preluarea actualizărilor colegilor înainte de prezentare.
- Prezentarea valorii pentru participanți, organizatori, comercianți și sponsori, nu doar enumerarea funcțiilor.
- Separarea funcționalităților implementate de oportunitățile comerciale viitoare.

Prompturi ulterioare exacte: „fa mi asa o prezentare cat sa ne punem valoarea aplicatiei si sa ne vindem frumos aratand ce pot castiga ceilalti pt ca ideea e buna dar sa sti  sa ne vindem”; „nu cu o intrebare, ci o constatare dar mai pe scurt”; „ce intrebari posibile am putea primmi din partea lor?”

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Branch-ul local era în urmă | Actualizări publicate de colegi | `git fetch` și `git pull --ff-only origin c/gamification`. |
| Mai existau două commit-uri din `main` | Integrarea PR-ului #6 și actualizarea ecranului de bun venit | AI-ul a indicat `git merge origin/main --ff-only`, urmat de build. |
| Pitch prea lung | Prima versiune conținea prea multe detalii | Am cerut scurtarea și o introducere bazată pe o constatare. |

### Rezultat final

Pull-ul a preluat 20 de fișiere, 456 inserări și 89 ștergeri. Branch-ul remote `c/gamification` ajunsese la `131d762`; `main` și `dev` la `88afd39`, tag `VPrez20`. Utilizatorul a confirmat ulterior „GATA E BINE”. AI-ul a pregătit pitch-ul și întrebări posibile ale juriului. Rezultatul efectiv al prezentării nu apare în conversație.

### Limitări asumate

Monetizarea, reducerea aglomerației în condiții reale și parteneriatele comerciale sunt propuneri, nu rezultate validate.

## 4. Festival SOS: proiectare și implementare

**Promptul inițial:** „mai da mi o idee care ar putea sa ajute cv si sa fie uau”

După propunerea unei alte idei, am cerut „altcv”. AI-ul a propus Festival SOS, iar eu am confirmat „da, imi place ideea” și „da asta vreau”.

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `src/app/FestivalSOS.tsx` | Buton SOS permanent, fereastră de confirmare, zona selectată, alertă demonstrativă, navigare către centrul medical și link `tel:112`. |
| `src/app/Layout.tsx` | Importă și afișează componenta SOS pe toate paginile. |

AI-ul a analizat și `store.ts`, `zones.ts`, `data/zones.json` și `MapScreen.tsx`, fără a propune modificarea lor pentru această implementare.

### Decizii importante

- Branch separat: `git switch -c feature/festival-sos origin/main`.
- Reutilizarea stării Zustand: `myZone`, `setMapTarget`, `pushNotification`.
- Destinația medicală identificată din date: `medical-center`.
- Reutilizarea navigării existente prin `requestedDestination` și React Router.
- Alertarea medicală este explicit simulată; nu se pretinde contactarea unei echipe reale.
- Am cerut codul complet pentru `Layout.tsx` când editarea pe fragmente a devenit confuză.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| Cod incomplet transmis AI-ului | Capturile afișau doar finalul fișierelor; clipboard-ul nu fusese lipit în chat | Copierea integrală a fișierelor ca text. |
| Build nereușit | Comanda a fost rulată din directorul principal, nu din `web` | `cd web`, apoi `npm.cmd run build`. |
| Comanda `web` nu funcționa | Lipsea `cd` | Corectarea comenzii. |
| Biblioteca `leaflet-rotate` lipsea | Dependențe neactualizate după preluarea codului colegilor | `npm.cmd install`, apoi build. |

### Rezultat final

- Build reușit: 111 module, fără erori de compilare; avertisment de dimensiune a bundle-ului.
- În browser a fost afișată fereastra SOS, cu zona participantului și traseu medical de aproximativ 379 m / 6 minute, conform capturii interpretate în conversație.
- Commit: `Add Festival SOS emergency assistance feature`.
- Push: `git push -u origin feature/festival-sos`, confirmat reușit.
- Hash-ul commit-ului SOS: nu apare în conversație în formă textuală confirmată.

### Limitări asumate

Nu există alertare medicală reală sau GPS validat. Alertarea unui prieten a fost propusă, dar nu este implementată în codul SOS prezentat. Apelul real la 112 nu a fost testat. Confirmarea separată a fiecărui test din checklist nu apare în conversație.

## 5. Rezolvarea conflictelor și publicarea versiunii SOS actualizate

**Promptul inițial:** „ok da i push si ce mai e nev”

### Ce a generat AI-ul

| Fișier | Ce face |
|---|---|
| `src/app/Layout.tsx` | Versiune completă reconciliată, păstrând Festival SOS, `useAccountSync()`, `useFestivalClock()` și gamificarea. |
| `package-lock.json` | Modificat local de instalarea dependențelor; modificarea locală nu a fost inclusă intenționat în push-ul final. |

### Decizii importante

- Integrarea `origin/main` în branch-ul SOS, nu modificarea directă a `main`.
- Păstrarea noii structuri de sincronizare a conturilor și a ceasului festivalului.
- Eliminarea vechiului `useEffect` de restaurare a zonei, conform structurii noi din `main`; persistența poziției după reîncărcare rămâne de verificat.
- Nu am instalat GitHub CLI și am lăsat integrarea finală în `main` colegilor.

### Probleme întâlnite

| Problemă | Cauză | Rezolvare |
|---|---|---|
| GitHub afișa `Can't automatically merge` | Modificări concurente în `main` | `git fetch origin`, apoi `git merge origin/main`. |
| Merge blocat | Modificare locală în `package-lock.json` | `git stash push -m "Local npm changes" -- package-lock.json`. |
| Conflict în `Layout.tsx` | Modificări concurente ale importurilor și hook-urilor | Înlocuirea manuală cu varianta reconciliată generată de AI și `git add src/app/Layout.tsx`. |
| `tsc` indisponibil și numeroase probleme în editor | `npm ci` nu s-a finalizat corect | Reinstalarea cu `npm.cmd install`. |
| Instalare lentă | Cauza exactă nu apare în conversație | AI-ul a propus așteptare și, dacă era necesar, instalare cu `--prefer-offline --no-audit --no-fund --verbose`. |
| Build nu pornea | Comanda lipită repetat sau tastată `buil` | Rularea corectă a `npm.cmd run build`. |
| `gh` nu era recunoscut | GitHub CLI indisponibil | Am refuzat instalarea și am delegat integrarea finală colegilor. |

### Rezultat final

- Instalarea a raportat 196 de pachete și 0 vulnerabilități.
- Build reușit: 130 de module, fără erori; avertisment de dimensiune a bundle-ului.
- Commit: `Merge latest main into Festival SOS`.
- Push: `git push origin feature/festival-sos`, confirmat reușit.
- GitHub a afișat `Able to merge` pentru `main` ← `feature/festival-sos`.
- Crearea efectivă a unui Pull Request SOS și merge-ul în `main`: nu apar în conversație ca operațiuni finalizate. Am decis ca echipa să se ocupe de integrare.

### Limitări asumate

Modificarea locală din `package-lock.json` nu a fost publicată și necesită verificare separată. Stash-ul nu apare ca restaurat. Retestarea completă a SOS după ultimul merge nu apare confirmată. Build-ul reușit nu garantează singur funcționarea tuturor scenariilor.

## Observații despre lucrul cu AI-ul

- **Unde a ajutat:** explicarea Git și PowerShell, generarea codului React/TypeScript, integrarea cu structura existentă, interpretarea erorilor, rezolvarea conflictelor și pregătirea pitch-ului.
- **Greșeli semnalate:** director de lucru incorect, comenzi tastate greșit, dependențe lipsă, conflict Git și modificări locale neincluse în commit.
- **Ce am decis eu:** colectarea automată fără QR, acceptarea ideii SOS, preferința pentru cod complet și terminal, refuzul instalării GitHub CLI și delegarea merge-ului final.
- **Ce am corectat manual:** am copiat codul în VS Code, am salvat fișierele, am înlocuit `Layout.tsx` pentru rezolvarea conflictului și am executat comenzile de instalare, build, commit și push.
- **Limitele AI-ului:** nu a executat direct comenzile pe laptop și nu a verificat independent repository-ul privat. A lucrat pe baza codului, capturilor și confirmărilor mele. Unele prompturi inițiale și rezultate istorice nu sunt disponibile integral, de aceea nu au fost reconstruite ca citate exacte.

**Concluzie:** AI-ul a fost utilizat ca asistent de dezvoltare, depanare și comunicare. Implementarea, verificarea locală și publicarea au necesitat intervenția mea, iar integrarea finală rămâne responsabilitatea echipei.
