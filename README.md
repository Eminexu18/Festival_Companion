<h1 align="center">🎪 Festival Companion</h1>

<p align="center">
  <b>Știi unde e lume înainte să ajungi acolo.</b><br>
  Hartă cu aglomerație în timp real, rute care ocolesc înghesuiala, recomandări de concerte și un panou pentru organizatori.
</p>

<p align="center">
  <a href="https://festival-companion-4985d.web.app/?demo=1"><b>▶ Încearcă demo-ul live</b></a>
  &nbsp;·&nbsp;
  <a href="#cum-arată">Capturi</a>
  &nbsp;·&nbsp;
  <a href="#rulare-locală">Rulare locală</a>
  &nbsp;·&nbsp;
  <a href="AI-USAGE.md">Utilizarea AI</a>
</p>

<p align="center">
  <img src="docs/screens/harta.png" width="260" alt="Harta festivalului cu aglomerația pe zone">
  <img src="docs/screens/ruta.png" width="260" alt="Ruta recomandată, colorată după aglomerație">
  <img src="docs/screens/program.png" width="260" alt="Program și recomandări">
</p>

> Proiect realizat în 24 de ore la **HACKSTAGE** (SELLY MEDIA NETWORK, București, 12–13 decembrie 2026) de echipa **Stage Three**.

---

## Problema

La un festival de zeci de mii de oameni, două lucruri merg prost, mereu:

- **participanții** stau în cozi și în zone sufocante, ratează concerte pentru că nu știu cât de plină e scena și nu-și găsesc prietenii;
- **organizatorii** află de o aglomerație abia când devine o problemă de siguranță.

## Soluția

Festival Companion pune aceeași informație în mâna ambelor părți: **cât de plină e fiecare zonă acum și peste o oră**.

- Participantul vede harta colorată după aglomerație, primește **ruta cea mai liberă** (nu cea mai scurtă) și află ce concert merită acum.
- Organizatorul vede aceleași date, primește alerte și poate **bloca o zonă** sau **trimite un mesaj tuturor**, cu un singur click. Cine e deja pe drum primește imediat o rută nouă.
- Când semnalul cade (des, într-o mulțime), aplicația **nu se oprește**: continuă navigarea și aglomerația din ultimele date primite.

## Cum arată

<table>
  <tr>
    <td align="center"><img src="docs/screens/prognoze.png" width="240"><br><b>Prognoze</b><br><sub>ce urmează în 3 ore, pe zone</sub></td>
    <td align="center"><img src="docs/screens/provocari.png" width="240"><br><b>Provocări</b><br><sub>XP automat când ajungi în zonă</sub></td>
    <td align="center"><img src="docs/screens/shop.png" width="240"><br><b>Premii</b><br><sub>monede → vouchere și tombolă</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screens/profil.png" width="240"><br><b>Profil</b><br><sub>cod de prieten, cont în cloud</sub></td>
    <td colspan="2" align="center"><img src="docs/screens/organizator.png" width="520"><br><b>Panou organizator</b><br><sub>alerte, blocare zone, mesaje, pilot automat</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screens/recalculare.png" width="240"><br><b>Recalculare din mers</b><br><sub>zona de pe drum s-a blocat: ocolim</sub></td>
    <td align="center"><img src="docs/screens/fara-semnal.png" width="240"><br><b>Fără semnal</b><br><sub>poziție și aglomerație estimate</sub></td>
    <td align="center"><img src="docs/screens/ruta.png" width="240"><br><b>Ruta</b><br><sub>colorată după aglomerație</sub></td>
  </tr>
</table>

## Ce poate face

| | Funcție | Detalii |
|---|---|---|
| 🗺️ | **Hartă live** | zone și drumuri colorate după aglomerație (liber / aglomerat / foarte aglomerat); zoom pe locația ta; rotire |
| 🧭 | **Rută inteligentă** | Dijkstra cu cost dependent de aglomerație; ocolește zonele blocate; avertizează dacă traseul trece printr-o zonă plină; estimare de timp |
| 🔄 | **Recalculare din mers** | dacă o zonă de pe drumul rămas se blochează sau trece de 70% în timpul deplasării, traseul se recalculează din poziția curentă și ocolește zona |
| 📡 | **Fără semnal** | în mulțime semnalul cade des: navigarea continuă cu poziția estimată din viteza de mers și traseu, iar aglomerația e dusă mai departe din ultimele date reale plus prognoză; la reconectare revin datele live |
| 🔮 | **Prognoze** | „ce urmează în 3 ore”, cea mai liberă scenă acum, ce zone să eviți și când; ceas de festival accelerat (1 min = 30 min) |
| 🎤 | **Program și recomandări** | scor din gusturile tale muzicale și aglomerarea scenei; „Du-mă la scenă” pornește ruta; alarme pentru concerte |
| 👥 | **Prieteni** | cod de prieten, găsit pe hartă, navigare până la ei, locație partajată doar cu cine accepți |
| 🎯 | **Provocări și clasament** | XP și niveluri; recompense colectate automat când rămâi 10 s într-o zonă; provocări sponsorizate și bonusuri dinamice (de ex. zonă liberă) |
| 🎁 | **Premii** | magazin cu monede, vouchere cu cod de revendicat, tombolă cu email, **roata norocului** zilnică |
| 🚨 | **SOS** | buton de asistență pentru urgențe, disponibil pe orice ecran |
| 🛠️ | **Panou organizator** | cu PIN: alerte automate, blocare zone, mesaje către toți participanții, pilot automat |
| ☁️ | **Cont în cloud** | email sau Google; progresul și setările se sincronizează între telefon și PC |

## Cum funcționează

```mermaid
flowchart LR
  P["📱 Participant<br/>(React + Leaflet)"] -- "zona mea" --> S
  V["🧑‍🤝‍🧑 36 persoane virtuale<br/>gusturi, program, drumuri"] --> S
  S["⚙️ Server Node<br/>Express + Socket.IO<br/>ceas de festival"] -- "aglomerație pe zone,<br/>ceas, alerte" --> P
  O["🛠️ Organizator<br/>(/organizator + PIN)"] <-- "alerte, blocări, mesaje" --> S
  P <-- "cont, progres, premii" --> F[("☁️ Firebase<br/>Auth + Firestore")]
  H["🌐 Firebase Hosting"] -. "servește aplicația" .-> P
```

1. **Telefoanele raportează doar zona** în care se află, nu coordonate exacte.
2. **Serverul simulează 36 de persoane virtuale** cu gusturi muzicale, care aleg concerte după gen și popularitate și se plimbă pe drumurile festivalului. Fără ele, harta ar fi goală când aplicația are puțini utilizatori.
3. Din toate astea serverul calculează **nivelul de aglomerare pe zonă**, îl netezește și îl trimite tuturor în timp real. Are propriul **ceas de festival** (14:00–24:00, accelerat), deci toți văd aceeași situație.
4. **Fără semnal**, aplicația păstrează ultimele date reale primite și le duce mai departe cu prognoza (programul artiștilor și ceasul festivalului); navigarea continuă pe traseu cu viteza de mers, iar poziția apare ca estimată.
5. **În timpul navigării**, fiecare actualizare de aglomerație verifică drumul rămas; dacă o zonă se blochează sau devine foarte aglomerată, ruta se recalculează din poziția curentă.
6. Codul comun (`shared/`) conține tipurile, rutarea, prognoza și simularea, folosite identic de aplicație și de server.

## De ce credem că merită

| Criteriu | Ce arătăm |
|---|---|
| **Impact** | reduce cozile și riscul din zonele aglomerate pentru participanți, dă organizatorilor vizibilitate și acțiuni imediate (blocare, mesaj), plus buton SOS |
| **Funcționalitate** | aplicație completă și publicată: hartă, rutare, prognoze, program, prieteni, gamificare, premii, conturi, panou organizator, sincronizare între dispozitive |
| **Originalitate** | ruta se alege după aglomerație, nu după distanță, și se recalculează din mers; funcționează și fără semnal, din ultimele date; prognoze pe un ceas accelerat; recomandări care combină gusturile tale cu aglomerarea scenei; sponsorii intră în joc prin provocări, nu prin reclame |
| **Aplicabilitate** | funcționează în browser, fără instalare; sursa aglomerației e interschimbabilă (azi simulare, mâine senzori, bilete scanate sau rapoarte din aplicație); sponsorii și premiile sunt configurabile din date |
| **Prezentare** | demo cu un singur link, `?demo=1`, care pornește de fiecare dată de la zero |

## Date și reguli

- **Toate datele sunt fictive:** artiști, scene, sponsori (Frostelle, Grill Orbit, Ampera Labs), utilizatori și cele 36 de persoane virtuale sunt inventate. Nu folosim artiști, mărci sau imagini reale și nu introducem date personale reale în unelte AI (Art. 9.1 și 9.5).
- Harta festivalului este o imagine **generată cu AI** (detalii în [`AI-USAGE.md`](AI-USAGE.md)).
- În demo, aglomerația vine din persoane simulate, nu din oameni reali. O rulare reală ar folosi rapoartele din aplicație sau alți senzori.

## Tehnologii

| Zonă | Tehnologii |
|---|---|
| Frontend | TypeScript, React, Vite, Tailwind CSS v4, Zustand, React Router, Leaflet (plan propriu, `CRS.Simple`) |
| Backend | Node.js, Express, Socket.IO |
| Cloud | Firebase Authentication, Firestore (cu reguli de securitate), Firebase Hosting; server pe Render |
| Comun | `shared/` (tipuri, aglomerație, rutare Dijkstra, prognoze, simulare) |

## Structura repository-ului

```
data/      date fictive: artiști, scene, zone, drumuri, provocări, magazin
shared/    tipuri, aglomerație, rutare, prognoze, simulare (web + server)
server/    Express + Socket.IO, persoane virtuale, ceas de festival, panou organizator
web/       aplicația React; fiecare funcție e un folder în src/features
docs/      capturi de ecran și jurnalele de lucru cu AI
```

## Rulare locală

Cerințe: Node.js 20+.

```bash
# 1. server (http://localhost:3001)
cd server
npm install
npm run dev

# 2. aplicația, în alt terminal (http://localhost:5173/?demo=1)
cd web
npm install
npm run dev
```

- `?demo=1` pornește fără cont, mereu de la zero. Fără el poți crea cont (email sau Google).
- Conturile au nevoie de un proiect Firebase propriu: creează `web/.env.local` cu variabilele `VITE_FIREBASE_*`. Fără ele aplicația rulează în modul demo / invitat.
- Adresa serverului se setează cu `VITE_SERVER_URL` (implicit `http://localhost:3001`).
- Panoul organizatorului: `/organizator`, PIN de demo `2026` (se schimbă cu variabila `ORGANIZER_PIN` pe server).

> Serverul public rulează pe un plan gratuit și adoarme: la prima deschidere poate dura ~30–60 s până se conectează.

## Echipa (Stage Three)

| Membru | Contribuții principale |
|---|---|
| **Vilcu Liviu-Mihaita** (căpitan) | arhitectură și integrare, `shared/`, server, simulare și persoane virtuale, prognoze, panou organizator, conturi și sincronizare cloud, premii și sponsori, interfață |
| **Mario Lazureanu** | harta interactivă, program, recomandări, notificări, autentificare Firebase, roata norocului zilnică |
| **Cristina Bodescu** | gamificare (recompense automate în zone, notificări), Festival SOS, prezentarea |

## Utilizarea AI

Am folosit AI (Claude și ChatGPT) pentru cod, depanare și documentație, iar tot ce a ieșit a fost integrat, testat și corectat de noi. Declarația completă e în [`AI-USAGE.md`](AI-USAGE.md); jurnalele de lucru ale tuturor membrilor sunt în [`docs/ai-logs/`](docs/ai-logs/).

## Ce urmează

- GPS real pentru poziție, cu estimare din ultima poziție, viteză și direcție când semnalul cade;
- sursă reală de aglomerație (bilete scanate la intrări, senzori, rapoarte din aplicație) în locul simulării;
- notificări push pentru alerte și concerte;
- editor de hartă și de program pentru organizator;
- alegerea premiilor pe server (Cloud Functions) și ecran pentru personal care validează voucherele.
