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