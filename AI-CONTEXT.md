# Festival Companion – context pentru AI

## Ce e
Aplicație web pentru festivaluri: hartă cu aglomerație, rute alternative, program de artiști, recomandări, notificări, prieteni, provocări cu XP și clasament. Hackathon HACKSTAGE, 24 de ore, echipă de 3.

## Stack
TypeScript, React + Vite, Tailwind, Zustand, Leaflet (CRS.Simple), Express + Socket.IO.

## Foldere și responsabili
- A: shared/, server/, web/src/app, web/src/features/friends
- B: web/src/features/{program,recommendations,notifications,map,organizer}
- C: web/src/features/gamification

## Reguli
- Contractul de date e shared/types.ts. Nu inventa și nu redenumi câmpuri.
- Funcții pure și tipate; componentele primesc date prin props.
- Lucrezi doar în folderul tău. Pentru schimbări în shared/ sau data/, spune-mi să-i cer lui A.
- Fără biblioteci noi sau schimbări de versiuni fără acord.
- Doar date fictive: artiști, festival și utilizatori inventați. Fără nume, imagini sau muzică reale.
- Fiecare feature expune doar ce e în index.ts.
- `npm run build` trebuie să treacă fără erori înainte de commit.
- La fiecare sarcină, adaugă o linie în AI-USAGE.md: ce s-a cerut, ce instrument, ce s-a modificat manual.
- Răspunde în română, cu cod simplu și comentarii scurte.

## Comenzi
npm run dev · npm run build

## Contract
@shared/types.ts

## STATUS (actualizat după fiecare pas)
- Gata: structura de foldere
- În lucru: shared/types.ts
- Urmează: scheletul cu 4 ecrane

Context: hackathonul HACKSTAGE, 24h, echipă de 3. Proiect: Festival Companion, aplicație web pentru festivaluri (hartă cu aglomerație, rute alternative, program, recomandări, notificări, prieteni, provocări cu XP și clasament). Stack: TypeScript, React + Vite, Tailwind, Zustand, React Router, Leaflet (CRS.Simple), Express + Socket.IO. Sunt A: nucleul și integrarea. B face programul, recomandările, notificările, harta (componentă) și ecranul de organizator; C face gamificarea.

Unde lucrez:
- shared/ (types.ts, simulation.ts, routing.ts), server/, web/src/app, web/src/features/friends și web/src/App.tsx. Lucrez pe ramura dev.
- NU modific folderele lui B și C (web/src/features/{program,recommendations,notifications,map,organizer,gamification}, web/src/dev/DevB.tsx, DevC.tsx, data/*.json), decât la integrare, când le conectez prin importuri din index.ts.
- shared/types.ts e contractul comun. Orice schimbare o fac eu și o anunț în grup.

Reguli de cod:
- Importuri de tipuri: import type { Zone } from '@shared/types'. Fără enum (folosește 'a' | 'b'). Variabilele sau parametrii neutilizați dau eroare la build.
- Funcții pure, tipate. Componentele primesc date prin props. Fiecare feature expune doar ce e în index.ts.
- Fără biblioteci noi fără să-mi spui. Doar date fictive.
- npm run build (în web/) trebuie să treacă fără erori înainte de orice commit. Spune-mi cum testez fiecare bucată.
- Mă ajuți să țin ordinea de integrare: după pașii 3, 6, 9 și 12 fac merge dev -> main, cu tag Git, după test pe telefon.
- La fiecare sarcină îmi dai o linie pentru AI-USAGE.md: ce am cerut, ce instrument, ce am modificat manual.
- Răspunde în română, cu cod simplu și comentarii scurte.

Sarcini, în ordine:
1. Scheletul în App.tsx: patru ecrane (Hartă, Program, Provocări, Profil) cu navigare jos, păstrând rutele /dev/b și /dev/c. Ecranele sunt placeholder-uri care vor importa componentele din features/*/index.ts.
2. Store Zustand (web/src/app/store.ts): crowd (CrowdState), player (Player), notifications, setere simple.
3. shared/simulation.ts: createInitialCrowd(zones), stepCrowd(crowd, zones, tick) (valori între 0 și 1, cu drift lent, nu zgomot), blockZone(crowd, zoneId), unblockZone. Pe urmă hook-ul useCrowd() care rulează simularea la câteva secunde.
4. shared/routing.ts: findRoute(from, to, zones, crowd): Route | null, Dijkstra pe graful din Zone.neighbors, cost = distanță euclidiană între centre × (1 + crowd.levels[zonă]); zonele din crowd.blocked sunt excluse.
5. „Mod demo" (?demo=1): buton ascuns care resetează totul la o stare fixă și rulează un scenariu de 60 de secunde (aglomerația crește la scena principală, ruta se schimbă, apare provocarea dinamică), cu un ceas de demo accelerat.
6. Integrarea componentelor lui B și C în ecrane, apoi merge-urile din pull request-uri, doar după npm run build.
7. server/ (Express + Socket.IO): aglomerația și clasamentul sincronizate între dispozitive, cu fallback local dacă serverul nu răspunde.
8. features/friends: cod de grup, poziții simulate pe hartă.
9. Deploy: web pe Vercel (Root Directory = web, ramura main), server pe Render (Web Service).