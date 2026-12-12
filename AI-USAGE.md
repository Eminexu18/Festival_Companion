# Utilizare AI

## Instrumente
- Claude (Anthropic), prin claude.ai, plan Pro: planificare, structură de proiect, cod generat și explicații.

## Biblioteci și date
- Biblioteci: React, Vite, TypeScript, Tailwind CSS, React Router, Zustand, Leaflet.
- Date: exclusiv fictive (zone, scene, artiști, provocări, utilizatori).

## Jurnal

| Ora | Ce am cerut | Instrument | Ce am modificat manual |
|---|---|---|---|
| 10:11–11:00 | Structura repository-ului, fișierele de context (CLAUDE.md, AI-CONTEXT.md), configurarea proiectului Vite, Tailwind și a importurilor din shared/ | Claude | Am creat folderele și fișierele în editor și am corectat tsconfig.app.json (virgulă lipsă) |
| ~10:30 | Contractul de date shared/types.ts | Claude | Am verificat că se potrivește cu structura proiectului |
| ~11:00 | Scheletul aplicației: patru ecrane, navigare, store Zustand | Claude | Am creat fișierele și am corectat locul folderelor dev și features |
| ~11:25 | Simularea aglomerației (shared/simulation.ts), hook-ul useCrowdSimulation, date mock | Claude | Am testat în browser |
| ~11:30 | Rutarea cu Dijkstra (shared/routing.ts) și ecranul de test | Claude | Am testat în browser |
| ~11:40 | „Mod demo" cu scenariu, butonul de demo și notificările toast | Claude | Am testat în browser |