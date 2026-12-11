# Xoriguer · Gasolina a prop (app web)

PWA que, amb la ubicació del mòbil, mostra les gasolineres properes ordenades pel preu del carburant triat
(gasolina 95, 98, gasoil, gasoil Premium, GLP) i diu **si val la pena desviar-se**. Sense anuncis.
Català, castellà, francès i anglès. Creat per Xavier Musté.

Adreça prevista: **https://xorigu3r.github.io/gasolina/** (GitHub Pages, branca `main`).

## Com funciona
- **Dades**: API oficial i gratuïta del Ministeri (MITECO), sense clau i amb CORS obert:
  `…/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/{codi}`.
  Només es baixa la província (o les 2–4 províncies, a prop d'una frontera) on és l'usuari: uns 0,8 MB cadascuna.
  Es guarden 30 minuts a la memòria cau `gasolina-dades`; sense internet es fan servir les últimes guardades (amb avís).
- **Quina província**: `js/provincies.js` porta una graella de quadres de 0,2° amb les províncies que hi tenen gasolineres.
- **Val la pena?**: per a cada gasolinera es compta `litres × preu + anada i tornada × consum × preu`, amb la distància
  en línia recta × 1,3. Es compara amb la més propera. Menys de 0,30 € de diferència = «gairebé igual».
- **Horari**: `js/horari.js` llegeix el format del Ministeri (`L-V: 06:00-22:00; S-D: 07:00-22:00`, `24H`, trams amb `y`,
  horaris que passen la mitjanit). Si l'horari només parla d'un dia (p. ex. `L: 06:00-22:00`, força habitual), els altres
  dies surt «Mira l'horari» en lloc de dir que és tancada.
- **Ruta**: botons per obrir Google Maps o Waze.
- **Sense permís d'ubicació**: «Tria una població» (província + població; es fa servir el centre de les seves gasolineres).

## Dades que guarda a l'aparell
`localStorage`: `gasolina.config` (carburant, consum, litres, distància, idioma, mida de lletra) i `gasolina.lloc`
(població triada a mà). Llegeix (no escriu) `xoriguer_idioma` de la pàgina de descàrregues.

## Manteniment
- **Versió nova**: canviar `VERSIO` a `js/app.js`, `"versio"` a `versio-web.json` i `VERSION` a `sw.js` (`gasolina-1.2.0`), els tres iguals.
  L'app mira `versio-web.json` en obrir-se (i en tornar-hi al cap d'1 h) i, si n'hi ha una de nova, surt «Hi ha una versió nova · Actualitza ara».
  «Quant a» ensenya la versió i té «Mira si hi ha actualitzacions» (a l'APK també obre la comprovació nativa d'APK nova, AvisApk).
- `sw.js`: **puja `VERSION` a cada canvi**. Només esborra memòries cau que comencen per `gasolina-` (les altres apps
  Xoriguer comparteixen l'origen `xorigu3r.github.io`).
- `py -I eines\genera_provincies.py` – torna a fer `js/provincies.js` (baixa 12 MB; rarament cal).
- `py -I eines\genera_icones.py` – torna a fer les icones.

## Còpia de seguretat dels preus (si el Ministeri no respon)
- **Adreça del Ministeri**: des de desembre de 2026 és `https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/...`
  (la llista oficial és al Geoportal, «Descargar ficheros» → «Información actualizada de precios» → «Servicios REST»).
  La vella, `sedeaplicaciones.minetur.gob.es`, tornava 503 l'11/12/2026; l'app la prova només si la nova falla.
- L'11/12/2026 l'API del Ministeri tornava 503 tot el dia. Perquè l'app no es quedi sense preus:
  `.github/workflows/preus.yml` executa `eines/genera_preus.py` cada hora i desa els preus de tota Espanya,
  un fitxer per província, a la branca **`preus`** (sense historial: es reescriu cada vegada).
- L'app (i l'avís de preu en segon pla) sempre prova primer el Ministeri; només si falla llegeix
  `https://raw.githubusercontent.com/Xorigu3r/gasolina/preus/<codi>.json` i ho diu: «preus de la còpia de les 21:30».
- Si el Ministeri no respon quan toca fer la còpia, no es toca res: queda la darrera còpia bona.
- Si tampoc hi ha còpia, l'app distingeix «el Ministeri no respon» de «no tens internet».

## Punts de càrrega per a cotxes elèctrics (pestanya «Elèctric»)
- **Font**: fitxer oficial de la DGT / MITECO (Punt d'Accés Nacional, llicència CC BY, s'actualitza cada 24 h):
  `https://nap.dgt.es/datex2/v3/miterd/EnergyInfrastructureTablePublication/electrolineras.xml`.
  Fa uns 84 MB (DATEX II) i no té CORS: el navegador no el pot llegir directament.
- **Per això** `eines/genera_electrolineres.py` el converteix en quadres d'1° × 1° a `data/ev/` (uns 2 MB en total, ~90 KB
  per quadre) i l'app només baixa els quadres que toquen la distància triada (memòria cau de 12 h).
  Ajunta els punts del mateix operador a menys de ~100 m (el mateix aparcament).
- **Cada dia** el GitHub Action `.github/workflows/electrolineres.yml` torna a generar `data/ev/` i fa commit si ha canviat.
  Es pot llançar a mà: Actions → Punts de recàrrega → Run workflow.
- **No porta preus ni si el punt està lliure ara**: la DGT no els publica en aquest fitxer. L'app ho diu clarament.

## Avís de baixada de preu
- Targeta «Avisa’m si baixa el preu» (mode carburant): una barra amb 4, 6, 8 o 10+ cèntims (menys de 4 avisaria massa sovint). Desa el carburant, el lloc, la
  distància i el preu de la més barata d'aquell moment (preu de referència). Avisa quan n'hi ha una que és almenys
  aquells cèntims més barata; llavors el preu nou passa a ser la referència.
- L'avís es guarda a la memòria cau `gasolina-dades` (clau `…/avis.json`) perquè també el pugui llegir el service worker.
  La lògica és a `js/avis.js` (la fan servir l'app i `sw.js`).
- **Quan es mira**: sempre en obrir l'app (i en tornar-hi al cap de 30 minuts). A més, a Chrome d'Android amb l'app
  instal·lada, `periodicsync` ho mira sol unes quantes vegades al dia i envia una notificació.
  A l'APK (finestra web de Capacitor) i a l'iPhone només es mira en obrir l'app: per avisar amb l'app tancada caldria
  un plugin natiu a l'APK o un servidor de notificacions.
