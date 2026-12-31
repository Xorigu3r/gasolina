// ============================================================
//  Xoriguer · Gasolina a prop
//  Dades: API oficial del Ministeri (sense clau, CORS obert). Només es baixa la província
//  (o províncies) on és l'usuari i es guarda 30 minuts a la memòria cau «gasolina-dades».
//  Claus de localStorage pròpies: gasolina.config, gasolina.lloc
// ============================================================
const API = "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/";   // també és la clau de la memòria cau
const CACHE_DADES = "gasolina-dades";
const VERSIO = "1.3.0";
const VIDA_DADES = 30 * 60 * 1000;
const FACTOR_CARRETERA = 1.3;
const MAX_LLISTA = 40;

const FUELS = AVIS_FUELS;   // js/avis.js (el service worker també el fa servir)

const $ = id => document.getElementById(id);
const store = {
  get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const CFG = Object.assign({ fuel: "g95", cons: 6.5, litres: 40, radi: 10, zoom: 1, lang: null, ordre: "preu", obertes: true,
  mode: "fuel", endoll: "tots", pot: 0, alCents: 4 },
  store.get("gasolina.config", {}));
const desa = () => store.set("gasolina.config", CFG);

let LLOC = null;          // {lat, lon, nom?}  (nom = població triada a mà)
let ESTACIONS = [];       // de les províncies baixades
let PROVS_BAIXADES = [];  // codis
let DATA_API = "";        // "08/11/2026 21:21:18"
let VELL = false;         // dades velles (sense internet)
let COPIA = false;        // preus de la còpia de GitHub (el Ministeri no respon)
let HORA_CARREGA = 0;     // quan es van baixar les dades que tenim

// ---------------- Utilitats ----------------
const num = s => { const v = parseFloat(String(s || "").replace(",", ".")); return isFinite(v) ? v : NaN; };
const locale = () => ({ ca: "ca-ES", es: "es-ES", fr: "fr-FR", en: "en-GB" })[XLANG];
const euros = v => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" }).format(v);
const preu = v => new Intl.NumberFormat(locale(), { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(v);
const km = d => (d < 1 ? new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(Math.round(d * 100) * 10) + " m"
  : new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(d) + " km");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const majuscules = s => String(s || "").toLowerCase().replace(/(^|[\s\-/(.'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\bS\/n\b/gi, "s/n").replace(/\b(De|Del|La|Las|Los|El|Y|I|D'|L')\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase());

function distKm(a, b, c, d) {
  const R = 6371, r = Math.PI / 180;
  const x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// ---------------- Quines províncies cal baixar ----------------
function provinciesProperes(lat, lon, radi) {
  const P = PAS_GRAELLA, fi = Math.floor(lat / P), fj = Math.floor(lon / P);
  const marge = radi + 16;                      // + mitja diagonal d'un quadre
  const n = Math.ceil(marge / 17) + 1;
  const millor = {};
  for (let i = fi - n; i <= fi + n; i++) for (let j = fj - n; j <= fj + n; j++) {
    const codis = GRAELLA[`${i},${j}`];
    if (!codis) continue;
    const d = distKm(lat, lon, (i + .5) * P, (j + .5) * P);
    if (d > marge) continue;
    for (let k = 0; k < codis.length; k += 2) { const c = codis.slice(k, k + 2); if (!(c in millor) || d < millor[c]) millor[c] = d; }
  }
  return Object.entries(millor).sort((a, b) => a[1] - b[1]).slice(0, 4).map(e => e[0]);
}

// ---------------- Baixar i guardar dades ----------------
function aprima(e, prov) {
  const p = {};
  for (const [f, camps] of Object.entries(FUELS)) {
    for (const c of camps) { const v = num(e[c]); if (v > 0) { p[f] = v; break; } }
  }
  return { id: e.IDEESS, n: (e["Rótulo"] || "").trim(), a: e["Dirección"], m: e.Municipio, l: e.Localidad, cp: e["C.P."],
    lat: num(e.Latitud), lon: num(e["Longitud (WGS84)"]), h: e.Horario, p, prov };
}

async function obreCache() { try { return await caches.open(CACHE_DADES); } catch (e) { return null; } }

async function dadesProvincia(codi) {
  const url = API + codi;
  const cache = await obreCache();
  let desat = null;
  if (cache) {
    const r = await cache.match(url);
    if (r) { try { desat = await r.json(); } catch (e) {} }
    if (desat && Date.now() - desat.t < VIDA_DADES) return desat;
  }
  try {
    const { j, copia } = await baixaPreus(codi);
    // la còpia pot ser més vella que el que ja teníem guardat
    if (copia && desat && msFecha(desat.fecha) >= msFecha(j.Fecha)) { desat.vell = true; return desat; }
    // la còpia es guarda com a caducada (t: 0), perquè la propera vegada es torni a provar el Ministeri
    const nou = { t: copia ? 0 : Date.now(), fecha: j.Fecha, e: j.ListaEESSPrecio.map(e => aprima(e, codi)).filter(e => isFinite(e.lat) && isFinite(e.lon)) };
    if (cache) await cache.put(url, new Response(JSON.stringify(nou), { headers: { "Content-Type": "application/json" } }));
    if (copia) { nou.t = Date.now(); nou.copia = true; }
    return nou;
  } catch (err) {
    if (desat) { desat.vell = true; return desat; }
    throw err;
  }
}

async function carregaProvincies(codis) {
  const nomes = codis.map(c => majuscules(PROVINCIES[c] || c)).join(", ");
  estat(t("loading", { p: nomes }));
  const res = await Promise.all(codis.map(dadesProvincia));
  ESTACIONS = res.flatMap(r => r.e);
  PROVS_BAIXADES = codis.slice();
  DATA_API = res.map(r => r.fecha).sort().slice(-1)[0] || "";
  VELL = res.some(r => r.vell);
  COPIA = res.some(r => r.copia);
  HORA_CARREGA = Math.min(...res.map(r => r.t));
}

// ---------------- Missatges ----------------
// Si l'API falla, mirem si és el mòbil (sense internet) o el servidor del Ministeri.
// HEAD no passa pel service worker, o sigui que la resposta ve de la xarxa de debò.
async function motiuError() {
  if (navigator.onLine === false) return "net_fail";
  try {
    const r = await fetch("manifest.json?prova=" + Date.now(), { method: "HEAD", cache: "no-store" });
    return r.ok ? "api_down" : "net_fail";
  } catch (e) { return "net_fail"; }
}
function estat(txt) { $("status").classList.toggle("hidden", !txt); $("statusTxt").textContent = txt || ""; }
function avis(txt) { $("msg").classList.toggle("hidden", !txt); $("msg").textContent = txt || ""; }

// ---------------- Buscar ----------------
function demanaUbicacio() {
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) return ko({ code: -1 });
    navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude }), ko,
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 120000 });
  });
}

async function buscaOnSoc() {
  avis(""); estat(t("locating"));
  try {
    LLOC = await demanaUbicacio();
    store.set("gasolina.lloc", null);           // ara mana el GPS
  } catch (e) {
    estat("");
    avis(e.code === 1 ? t("geo_denied") : e.code === -1 ? t("geo_none") : t("geo_fail"));
    return;
  }
  await mostraLloc();
}

async function mostraLloc() {
  if (CFG.mode === "ev") return mostraEV();
  const codis = provinciesProperes(LLOC.lat, LLOC.lon, CFG.radi);
  if (!codis.length) { estat(""); avis(t("out_spain")); $("results").classList.add("hidden"); return; }
  try {
    if (codis.some(c => !PROVS_BAIXADES.includes(c)) || dadesCaducades()) await carregaProvincies(codis);
  } catch (e) {
    estat(""); avis(t(await motiuError())); return;
  }
  estat("");
  avis(COPIA ? t("copy_old", { h: horaApi() }) : VELL ? t("net_old", { h: horaApi() }) : "");
  pinta();
}
const dadesCaducades = () => Date.now() - HORA_CARREGA > VIDA_DADES;

function horaApi() {
  const m = DATA_API.match(/^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)/);
  if (!m) return "";
  const avui = new Date();
  const mateixDia = +m[1] === avui.getDate() && +m[2] === avui.getMonth() + 1;
  return `${m[4]}:${m[5]}` + (mateixDia ? "" : ` (${m[1]}/${m[2]})`);
}

// ---------------- Càlculs ----------------
function calcula() {
  const f = CFG.fuel;
  let llista = ESTACIONS.filter(e => e.p[f]).map(e => {
    const d = distKm(LLOC.lat, LLOC.lon, e.lat, e.lon);
    return Object.assign({}, e, { d, preu: e.p[f], est: estatHorari(e.h) });
  }).filter(e => e.d <= CFG.radi);
  if (CFG.obertes) llista = llista.filter(e => e.est.obert !== false);
  const viatge = e => 2 * e.d * FACTOR_CARRETERA * CFG.cons / 100 * e.preu;
  for (const e of llista) e.cost = CFG.litres * e.preu + viatge(e);
  const candidates = llista.filter(e => e.est.obert !== false);
  const ref = (candidates.length ? candidates : llista).slice().sort((a, b) => a.d - b.d)[0];
  const millor = candidates.slice().sort((a, b) => a.cost - b.cost)[0];
  for (const e of llista) e.estalvi = ref ? ref.cost - e.cost : 0;
  llista.sort(CFG.ordre === "dist" ? (a, b) => a.d - b.d : (a, b) => a.preu - b.preu || a.d - b.d);
  return { llista, ref, millor };
}

// ---------------- Pintar ----------------
function textHorari(est) {
  if (est.obert === true) return est.h24 ? [t("open_24"), "open"] : [t("open_until", { h: est.fins }), "open"];
  if (est.obert === false) {
    if (!est.obre) return [t("closed"), "shut"];
    if (!est.obreDia) return [t("closed_opens", { h: est.obre }), "shut"];
    if (est.obreDia === 1) return [t("closed_tom", { h: est.obre }), "shut"];
    return [t("closed_day", { d: TX.days[LI[XLANG]][est.obreDiaSetmana], h: est.obre }), "shut"];
  }
  return [t("open_unknown"), "unk"];
}
const ICO = {
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  route: '<svg viewBox="0 0 24 24"><path d="M3 11l18-8-8 18-2-8z"/></svg>',
};
function botonsRuta(e) {
  const ll = `${e.lat},${e.lon}`;
  return `<div class="go">
    <a class="gm" href="https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving" target="_blank" rel="noopener">${ICO.route}${t("go_gmaps")}</a>
    <a class="wz" href="https://waze.com/ul?ll=${ll}&navigate=yes" target="_blank" rel="noopener">${ICO.route}${t("go_waze")}</a></div>`;
}
const nomEst = e => esc(e.n || majuscules(e.l || e.m));
const adreca = e => esc(majuscules(e.a) + " · " + majuscules(e.l && e.l.toLowerCase() !== (e.m || "").toLowerCase() ? `${e.l} (${e.m})` : e.m));

function pinta() {
  if (!LLOC) return;
  if (CFG.mode === "ev") return pintaEV();
  const { llista, ref, millor } = calcula();
  $("results").classList.remove("hidden");
  $("sortSel").classList.remove("hidden"); $("evNote").classList.add("hidden");
  $("count").textContent = t("count", { n: llista.length, km: CFG.radi });
  pintaFont();

  if (!llista.length) {
    $("best").classList.add("hidden");
    $("list").innerHTML = `<div class="msg">${esc(t("none", { km: CFG.radi }))}</div>`;
    pintaAlerta();
    return;
  }
  // Targeta de la millor opció
  if (millor) {
    const estalvi = ref.cost - millor.cost;
    const [ht, hc] = textHorari(millor.est);
    $("best").classList.remove("hidden");
    $("best").innerHTML = `<h3>${t("best_title")}</h3>
      <div class="bn">${nomEst(millor)}</div>
      <div class="sm">${adreca(millor)}</div>
      <div class="bp">${preu(millor.preu)} <small>${t("per_l")}</small></div>
      <div class="meta"><span>${ICO.pin}${t("km_away", { km: km(millor.d) })}</span> · <span class="${hc}">${ht}</span></div>
      <p>${millor === ref || estalvi < 0.3 ? t("best_same") : t("best_save", { e: euros(estalvi), n: nomEst(ref), km: km(ref.d) })}</p>
      <p class="sm">${t("best_basis", { l: CFG.litres, c: String(CFG.cons).replace(".", XLANG === "en" ? "." : ",") })}</p>
      ${botonsRuta(millor)}`;
  } else $("best").classList.add("hidden");

  $("list").innerHTML = llista.slice(0, MAX_LLISTA).map(e => {
    const [ht, hc] = textHorari(e.est);
    let badge;
    if (e === ref) badge = `<div class="badge ref">${t("nearest")}</div>`;
    else if (Math.abs(e.estalvi) < 0.3) badge = `<div class="badge mid">${t("same")}</div>`;
    else if (e.estalvi > 0) badge = `<div class="badge ok">${t("worth", { e: euros(e.estalvi) })}</div>`;
    else badge = `<div class="badge bad">${t("not_worth", { e: euros(-e.estalvi) })}</div>`;
    return `<article class="st${e.est.obert === false ? " closed" : ""}">
      <div class="r1"><div class="who"><div class="nm">${nomEst(e)}</div><div class="ad">${adreca(e)}</div></div>
        <div class="pr"><b>${preu(e.preu)}</b><small>${t("per_l")}</small></div></div>
      <div class="meta"><span>${ICO.pin}${t("km_away", { km: km(e.d) })}</span><span class="${hc}">${ICO.clock}${ht}</span></div>
      ${badge}
      <details><summary>${t("hours")}</summary>${esc(e.h)}<br>${t("fill_cost", { l: CFG.litres, e: euros(CFG.litres * e.preu) })}</details>
      ${botonsRuta(e)}
    </article>`;
  }).join("");
  pintaAlerta();
}

function pintaFont() {
  if (CFG.mode === "ev") {
    const d = EV_DATA ? new Date(EV_DATA) : null;
    $("source").textContent = d && !isNaN(d) ? t("ev_source", { d: d.toLocaleDateString(locale()) }) : "";
    return;
  }
  $("source").textContent = DATA_API ? t("source", { h: horaApi() }) : "";
}

// ============================================================
//  Punts de recàrrega per a cotxes elèctrics
//  data/ev/ el genera cada dia eines/genera_electrolineres.py (GitHub Action) a partir del fitxer de la DGT.
//  Quadres d'1° × 1°: "lat_lon".json → [nom, operador, adreça, municipi, lat, lon, horari, [[endoll, kW, quants]…]]
// ============================================================
const EV_BASE = "data/ev/";
// A GitHub Pages les dades s'actualitzen cada dia (GitHub Action). Des d'una còpia (p. ex. xoriguer.dev) primer
// les agafem de GitHub Pages (té CORS obert) i, si no hi arriba, la còpia local.
const EV_GITHUB = "https://xorigu3r.github.io/gasolina/";
const EV_FONTS = location.hostname === "xorigu3r.github.io" ? [""] : [EV_GITHUB, ""];
const VIDA_EV = 12 * 60 * 60 * 1000;
const ENDOLLS_EV = ["t2", "ccs", "chademo", "schuko"];
let EV_DATA = "";
let EV_QUADRES = {};      // "41_1" → [llocs]
let EV_VELL = false;

async function jsonAmbCache(url, vida) {
  const cache = await obreCache();
  const abs = new URL(url, location.href).href;
  let desat = null;
  if (cache) {
    const r = await cache.match(abs);
    if (r) { try { desat = await r.json(); } catch (e) {} }
    if (desat && Date.now() - desat.t < vida) return desat.d;
  }
  let error;
  for (const font of EV_FONTS) {
    try {
      const r = await fetch(font ? new URL(url, font).href : url, { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (cache) await cache.put(abs, new Response(JSON.stringify({ t: Date.now(), d }), { headers: { "Content-Type": "application/json" } }));
      return d;
    } catch (err) { error = err; }
  }
  if (desat) { EV_VELL = true; return desat.d; }
  throw error;
}

function quadresNecessaris(lat, lon, radi) {
  const dl = radi / 111, dn = radi / (111 * Math.cos(lat * Math.PI / 180));
  const out = [];
  for (let a = Math.floor(lat - dl); a <= Math.floor(lat + dl); a++)
    for (let b = Math.floor(lon - dn); b <= Math.floor(lon + dn); b++) out.push(`${a}_${b}`);
  return out;
}

async function mostraEV() {
  avis(""); estat(t("ev_loading")); EV_VELL = false;
  try {
    const idx = await jsonAmbCache(EV_BASE + "index.json", VIDA_EV);
    EV_DATA = idx.data || "";
    const cal = quadresNecessaris(LLOC.lat, LLOC.lon, CFG.radi).filter(q => idx.quadres.includes(q));
    if (!cal.length && !provinciesProperes(LLOC.lat, LLOC.lon, CFG.radi).length) {
      estat(""); avis(t("out_spain")); $("results").classList.add("hidden"); return;
    }
    await Promise.all(cal.filter(q => !EV_QUADRES[q]).map(async q => { EV_QUADRES[q] = await jsonAmbCache(EV_BASE + q + ".json", VIDA_EV); }));
  } catch (e) {
    estat(""); avis(t("net_fail")); return;
  }
  estat("");
  if (EV_VELL) avis(t("net_fail"));
  pinta();
}

const pareixCodi = s => !s || /^[\s\dA-Z*_\-.#]{6,}$/.test(s) && /\d{3,}/.test(s);
const netejaOperador = s => String(s || "").replace(/[,.\s]*\b(S\.?\s?L\.?\s?U?|S\.?\s?A\.?\s?U?|S\.?\s?C\.?\s?C\.?\s?L)\.?\s*$/i, "").trim();
const velocitat = kw => kw >= 150 ? "sp_ultra" : kw >= 50 ? "sp_fast" : kw >= 11 ? "sp_semi" : "sp_slow";

function calculaEV() {
  const vist = new Set(), llista = [];
  for (const q of quadresNecessaris(LLOC.lat, LLOC.lon, CFG.radi)) {
    for (const r of (EV_QUADRES[q] || [])) {
      const [n, o, a, m, lat, lon, h, e] = r;
      const d = distKm(LLOC.lat, LLOC.lon, lat, lon);
      if (d > CFG.radi) continue;
      const bons = e.filter(([tipus, kw]) => (CFG.endoll === "tots" || tipus === CFG.endoll) && kw >= CFG.pot);
      if (!bons.length) continue;
      const clau = lat + "," + lon + "," + o;
      if (vist.has(clau)) continue; vist.add(clau);
      const est = h ? estatHorari(h) : { obert: null, sense: true };
      if (CFG.obertes && est.obert === false) continue;
      llista.push({ n, o, a, m, lat, lon, h, e, d, est, kw: Math.max(...bons.map(x => x[1])) });
    }
  }
  return llista.sort((x, y) => x.d - y.d);
}

function pintaEV() {
  const llista = calculaEV();
  $("results").classList.remove("hidden");
  $("best").classList.add("hidden");
  $("alertBox").classList.add("hidden");
  $("sortSel").classList.add("hidden");
  $("evNote").classList.remove("hidden");
  $("count").textContent = t("ev_count", { n: llista.length, km: CFG.radi });
  pintaFont();
  if (!llista.length) { $("list").innerHTML = `<div class="msg">${esc(t("ev_none", { km: CFG.radi }))}</div>`; return; }
  $("list").innerHTML = llista.slice(0, MAX_LLISTA).map((e, i) => {
    const [ht, hc] = e.est.sense ? [t("ev_nohours"), "unk"] : textHorari(e.est);
    const oper = netejaOperador(e.o);
    const nom = pareixCodi(e.n) ? (oper || t("mode_ev")) : e.n;
    const endolls = e.e.map(([tipus, kw, q]) => `<span class="plug${(CFG.endoll === "tots" || tipus === CFG.endoll) && kw >= CFG.pot ? "" : " off"}">${q} × ${esc(t("ev_" + tipus))} · ${esc(String(kw).replace(".", ","))} kW</span>`).join("");
    return `<article class="st${e.est.obert === false ? " closed" : ""}">
      <div class="r1"><div class="who"><div class="nm">${esc(nom)}</div>
        ${oper && oper !== nom ? `<div class="op">${esc(oper)}</div>` : ""}
        <div class="ad">${esc(majuscules(e.a) + (e.m ? " · " + e.m : ""))}</div></div>
        <div class="pr kw"><b>${esc(String(e.kw).replace(".", ","))}</b><small>kW · ${t(velocitat(e.kw))}</small></div></div>
      <div class="meta"><span>${ICO.pin}${t("km_away", { km: km(e.d) })}</span><span class="${hc}">${ICO.clock}${ht}</span></div>
      ${i === 0 ? `<div class="badge ref">${t("ev_nearest")}</div>` : ""}
      <div class="plugs">${endolls}</div>
      ${e.h ? `<details><summary>${t("hours")}</summary>${esc(e.h)}</details>` : ""}
      ${botonsRuta(e)}
    </article>`;
  }).join("");
}

// ============================================================
//  Avís de baixada de preu (lògica compartida a js/avis.js)
// ============================================================
let ALERTA = null;              // l'avís desat (memòria cau), o null
let ALERTA_MIRAT = 0;           // quan s'ha mirat per darrer cop des de l'app
const dataCurta = ms => new Date(ms).toLocaleDateString(locale(), { day: "numeric", month: "numeric" });
// Valors de la barra (cèntims). Menys de 4 avisaria massa sovint: els preus es mouen 1–2 cèntims gairebé cada setmana.
const CENTS_BARRA = [4, 6, 8, 10];
const ajustaCents = n => CENTS_BARRA.find(v => v >= n) || CENTS_BARRA[CENTS_BARRA.length - 1];
const textQuan = n => t("al_when", { n });

function pintaAlerta() {
  const box = $("alertBox");
  if (CFG.mode === "ev" || !LLOC) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const on = ALERTA && ALERTA.on;
  const n = ajustaCents(on ? ALERTA.cents : CFG.alCents);
  const ultim = CENTS_BARRA.length - 1;
  const marques = CENTS_BARRA.map((v, i) => `<span>${i === ultim ? v + "+" : v}</span>`).join("");
  let cos = "";
  if (on) {
    cos = `<p>${t("al_ref", { f: esc(t("f_" + ALERTA.fuel)), z: esc(ALERTA.zona || ""), p: preu(ALERTA.ref), d: dataCurta(ALERTA.refData) })}</p>
      <p id="alTarget">${t("al_target", { p: preu(Math.max(0, ALERTA.ref - n / 100)) })}</p>
      <p class="sm">${t(ALERTA.bg ? "al_how_bg" : "al_how_open")}</p>
      <div class="alBtns"><button class="linkBtn" id="alReset">${t("al_reset")}</button>
        <button class="secBtn" id="alStop">${t("al_stop")}</button></div>`;
  } else {
    cos = ESTACIONS.some(e => e.p[CFG.fuel])
      ? `<button class="bigBtn" id="alOn"><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>${t("al_on")}</button>`
      : `<p class="sm">${t("al_need")}</p>`;
  }
  box.innerHTML = `<h3><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>${t("al_title")}${on ? " ✓" : ""}</h3>
    <p class="sm">${t("al_sub")}</p>
    <input type="range" id="alRange" min="0" max="${ultim}" step="1" value="${CENTS_BARRA.indexOf(n)}" aria-label="${esc(t("al_sub"))}">
    <div class="ticks">${marques}</div>
    <p class="alWhen" id="alWhen">${textQuan(n)}</p>
    ${cos}`;
  $("alRange").oninput = e => {
    const v = CENTS_BARRA[+e.target.value];
    $("alWhen").innerHTML = textQuan(v);
    if (on && $("alTarget")) $("alTarget").innerHTML = t("al_target", { p: preu(Math.max(0, ALERTA.ref - v / 100)) });
  };
  $("alRange").onchange = async e => {
    const v = CENTS_BARRA[+e.target.value];
    CFG.alCents = v; desa();
    if (on) { ALERTA.cents = v; await desaAvis(ALERTA); }
  };
  if ($("alOn")) $("alOn").onclick = activaAlerta;
  if ($("alReset")) $("alReset").onclick = activaAlerta;
  if ($("alStop")) $("alStop").onclick = treuAlerta;
}

async function activaAlerta() {
  if (!LLOC) return;
  const a = { on: true, cents: ajustaCents(CFG.alCents), fuel: CFG.fuel, lat: LLOC.lat, lon: LLOC.lon, radi: CFG.radi,
    provs: PROVS_BAIXADES.slice(), lang: XLANG, bg: false };
  const m = mesBarata(ESTACIONS, a);
  if (!m) { pintaAlerta(); return; }
  // Zona: la població triada a mà o la de la gasolinera més propera
  const propera = ESTACIONS.filter(e => e.p[CFG.fuel]).sort((x, y) => distKm(LLOC.lat, LLOC.lon, x.lat, x.lon) - distKm(LLOC.lat, LLOC.lon, y.lat, y.lon))[0];
  Object.assign(a, { ref: m.preu, refData: Date.now(), refNom: m.n, refMun: m.m, zona: LLOC.nom || (propera && majuscules(propera.m)) || "" });
  ALERTA = a; ALERTA_MIRAT = Date.now();
  await desaAvis(a); pintaAlerta();
  a.bg = await preparaSegonPla();
  await desaAvis(a); pintaAlerta();
}

async function treuAlerta() {
  if (ALERTA) { ALERTA.on = false; await desaAvis(ALERTA); }
  try { const reg = await swPreparat(); if (reg && reg.periodicSync) await reg.periodicSync.unregister(AVIS_SYNC); } catch (e) {}
  $("drop").classList.add("hidden");
  pintaAlerta();
}

const swPreparat = () => !("serviceWorker" in navigator) ? Promise.resolve(null)
  : Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]);

// Avisos amb l'app tancada: només on el navegador ho permet (Chrome d'Android amb l'app instal·lada).
// A l'APK (finestra web) i a l'iPhone no hi ha manera sense servidor propi: l'app ho mira en obrir-se.
async function preparaSegonPla() {
  try {
    if (!("Notification" in window)) return false;
    if ((await Notification.requestPermission()) !== "granted") return false;
    const reg = await swPreparat();
    if (!reg || !("periodicSync" in reg)) return false;
    const st = await navigator.permissions.query({ name: "periodic-background-sync" });
    if (st.state !== "granted") return false;
    await reg.periodicSync.register(AVIS_SYNC, { minInterval: 4 * 60 * 60 * 1000 });
    return true;
  } catch (e) { return false; }
}

function mostraBaixada(b, fuel) {
  const d = $("drop");
  d.innerHTML = `<h3><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12l7 7 7-7"/></svg>${t("al_drop")}</h3>
    <p>${esc(textBaixada(b, fuel))}</p>
    ${isFinite(b.lat) ? botonsRuta(b) : ""}
    <button class="secBtn" id="dropOk">${t("al_ok")}</button>`;
  d.classList.remove("hidden");
  $("dropOk").onclick = () => d.classList.add("hidden");
}

// En obrir l'app (i en tornar-hi si fa més de 30 minuts): mira si ha baixat.
async function comprovaAlerta() {
  if (!ALERTA || !ALERTA.on) return;
  ALERTA_MIRAT = Date.now();
  if (ALERTA.pendent) {                      // trobada pel service worker en segon pla
    mostraBaixada(ALERTA.pendent, ALERTA.fuel);
    delete ALERTA.pendent; await desaAvis(ALERTA);
  }
  try {
    const res = await Promise.all((ALERTA.provs || []).map(dadesProvincia));
    const { a, baixada } = revisaAvis(ALERTA, res.flatMap(r => r.e));
    ALERTA = a;
    if (baixada) mostraBaixada(baixada, a.fuel);
    await desaAvis(a);
    pintaAlerta();
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Date.now() - ALERTA_MIRAT > VIDA_DADES) comprovaAlerta();
});

// ---------------- Textos i controls ----------------
function aplicaTextos() {
  document.documentElement.lang = XLANG;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $("fuels").innerHTML = Object.keys(FUELS).map(f => `<button data-f="${f}" class="${f === CFG.fuel ? "on" : ""}">${t("f_" + f)}</button>`).join("");
  $("evPlug").innerHTML = ["tots", ...ENDOLLS_EV].map(p => `<button data-e="${p}" class="${p === CFG.endoll ? "on" : ""}">${t(p === "tots" ? "ev_all" : "ev_" + p)}</button>`).join("");
  marcaSeg("modeSel", "m", CFG.mode); marcaSeg("evPow", "p", CFG.pot);
  $("fuelBox").classList.toggle("hidden", CFG.mode === "ev");
  $("evBox").classList.toggle("hidden", CFG.mode !== "ev");
  $("onlyOpenTxt").textContent = t(CFG.mode === "ev" ? "ev_only_open" : "only_open");
  $("langSel").innerHTML = LANGS.map(l => `<button data-l="${l.id}" class="${l.id === XLANG ? "on" : ""}">${l.name}</button>`).join("");
  $("btnSearchTxt").textContent = LLOC && !LLOC.nom ? t("btn_refresh") : t("btn_search");
  $("fromTxt").textContent = LLOC && LLOC.nom ? t("place_from", { m: LLOC.nom }) : "";
  marcaSeg("sortSel", "s", CFG.ordre); marcaSeg("radiusSel", "r", CFG.radi); marcaSeg("sizeSel", "z", CFG.zoom);
  $("onlyOpen").checked = CFG.obertes;
  $("inCons").value = String(CFG.cons).replace(".", ",");
  $("inLitres").value = CFG.litres;
  omplePickerProv();
}
function marcaSeg(id, attr, v) { document.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle("on", b.dataset[attr] == v)); }

$("fuels").onclick = e => { const b = e.target.closest("button"); if (!b) return; CFG.fuel = b.dataset.f; desa(); marcaSeg("fuels", "f", CFG.fuel); pinta(); };
$("modeSel").onclick = e => {
  const b = e.target.closest("button"); if (!b || b.dataset.m === CFG.mode) return;
  CFG.mode = b.dataset.m; desa(); aplicaTextos(); avis("");
  if (LLOC) mostraLloc();
};
$("evPlug").onclick = e => { const b = e.target.closest("button"); if (!b) return; CFG.endoll = b.dataset.e; desa(); marcaSeg("evPlug", "e", CFG.endoll); pinta(); };
$("evPow").onclick = e => { const b = e.target.closest("button"); if (!b) return; CFG.pot = +b.dataset.p; desa(); marcaSeg("evPow", "p", CFG.pot); pinta(); };
$("sortSel").onclick =e => { const b = e.target.closest("button"); if (!b) return; CFG.ordre = b.dataset.s; desa(); marcaSeg("sortSel", "s", CFG.ordre); pinta(); };
$("onlyOpen").onchange = e => { CFG.obertes = e.target.checked; desa(); pinta(); };
$("btnSearch").onclick = () => buscaOnSoc().then(aplicaTextos);

// El meu cotxe
$("btnCar").onclick = () => $("carSheet").classList.remove("hidden");
const tancaCotxe = () => { llegeixCotxe(); $("carSheet").classList.add("hidden"); if (LLOC) mostraLloc(); };
$("carDone").onclick = tancaCotxe;
$("carSheet").onclick = e => { if (e.target.id === "carSheet") tancaCotxe(); };
function llegeixCotxe() {
  const c = num($("inCons").value), l = num($("inLitres").value);
  if (c >= 2 && c <= 30) CFG.cons = Math.round(c * 10) / 10;
  if (l >= 5 && l <= 150) CFG.litres = Math.round(l);
  desa(); aplicaTextos();
}
document.querySelectorAll("[data-step]").forEach(b => b.onclick = ev => {
  ev.preventDefault();
  const k = b.dataset.step, d = +b.dataset.d;
  if (k === "cons") CFG.cons = Math.min(30, Math.max(2, Math.round((num($("inCons").value) || CFG.cons) * 10 + d * 10) / 10));
  else CFG.litres = Math.min(150, Math.max(5, (num($("inLitres").value) || CFG.litres) + d));
  desa(); aplicaTextos();
});
$("inCons").onchange = llegeixCotxe; $("inLitres").onchange = llegeixCotxe;
$("radiusSel").onclick = e => { const b = e.target.closest("button"); if (!b) return; CFG.radi = +b.dataset.r; desa(); marcaSeg("radiusSel", "r", CFG.radi); };
$("sizeSel").onclick = e => { const b = e.target.closest("button"); if (!b) return; CFG.zoom = +b.dataset.z; desa(); aplicaZoom(); marcaSeg("sizeSel", "z", CFG.zoom); };
$("langSel").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  CFG.lang = XLANG = b.dataset.l; desa(); aplicaTextos(); pinta();
  if (ALERTA && ALERTA.on) { ALERTA.lang = XLANG; desaAvis(ALERTA); }   // l'avís en segon pla surt en aquest idioma
};
const aplicaZoom = () => document.documentElement.dataset.z = CFG.zoom;

// Triar població a mà
let PICK_EST = [];
function omplePickerProv() {
  const sel = $("selProv"), act = sel.value;
  sel.innerHTML = `<option value="">${t("place_choose")}</option>` + Object.entries(PROVINCIES)
    .map(([c, n]) => [c, majuscules(n)]).sort((a, b) => a[1].localeCompare(b[1], locale()))
    .map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join("");
  sel.value = act;
}
$("btnPlace").onclick = () => $("placeSheet").classList.remove("hidden");
$("placeSheet").onclick = e => { if (e.target.id === "placeSheet") $("placeSheet").classList.add("hidden"); };
$("selProv").onchange = async e => {
  const c = e.target.value, m = $("selMun");
  m.disabled = true; $("placeGo").disabled = true;
  m.innerHTML = `<option>${c ? "…" : ""}</option>`;
  if (!c) return;
  try { PICK_EST = (await dadesProvincia(c)).e; } catch (err) { m.innerHTML = `<option>${esc(t(await motiuError()))}</option>`; return; }
  const muns = [...new Set(PICK_EST.map(x => x.m))].sort((a, b) => a.localeCompare(b, locale()));
  m.innerHTML = `<option value="">${t("place_choose")}</option>` + muns.map(x => `<option>${esc(x)}</option>`).join("");
  m.disabled = false;
};
$("selMun").onchange = e => { $("placeGo").disabled = !e.target.value; };
$("placeGo").onclick = async () => {
  const mun = $("selMun").value, sel = PICK_EST.filter(x => x.m === mun);
  if (!sel.length) return;
  LLOC = { lat: sel.reduce((s, x) => s + x.lat, 0) / sel.length, lon: sel.reduce((s, x) => s + x.lon, 0) / sel.length, nom: mun };
  store.set("gasolina.lloc", LLOC);
  $("placeSheet").classList.add("hidden");
  aplicaTextos(); avis("");
  await mostraLloc();
};
$("placeHere").onclick = () => { $("placeSheet").classList.add("hidden"); buscaOnSoc().then(aplicaTextos); };

// ---------------- Inici ----------------
XLANG = triaIdioma(CFG.lang);
aplicaZoom();
aplicaTextos();
(async () => {
  ALERTA = await llegeixAvis();
  comprovaAlerta();
  const desat = store.get("gasolina.lloc", null);
  if (desat && isFinite(desat.lat)) { LLOC = desat; aplicaTextos(); mostraLloc(); return; }
  // Si ja ens havia donat permís, busquem directament (la gent no ha de prémer res)
  try {
    const p = await navigator.permissions.query({ name: "geolocation" });
    if (p.state === "granted") buscaOnSoc().then(aplicaTextos);
  } catch (e) {}
})();

if ("serviceWorker" in navigator && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))) navigator.serviceWorker.register("sw.js");

// ---------------- Versió nova i «Quant a» ----------------
// Versió nova: canviar VERSIO aquí, "versio" a versio-web.json i VERSION a sw.js (els tres iguals).
// L'app mira versio-web.json en obrir-se i en tornar-hi al cap d'1 h. L'APK d'Android, a més, ja mira sola
// si hi ha una APK nova cada vegada que s'obre (XoriguerObliga); el botó «Quant a» també li ho demana.
const MIRA_VERSIO_CADA = 60 * 60 * 1000;
let VERSIO_MIRAT = 0, VERSIO_NOVA = "";
const mesNova = (a, b) => {
  const pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};
async function miraVersio() {
  VERSIO_MIRAT = Date.now();
  const r = await fetch("versio-web.json?t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error(r.status);
  const j = await r.json(), v = String(j.versio || "");
  VERSIO_NOVA = mesNova(v, VERSIO) ? v : "";
  // si ja hem recarregat per aquesta versió i encara no ha arribat (la web tarda uns minuts a canviar), no insistim
  const jaProvat = VERSIO_NOVA && sessionStorage.getItem("gasolina.recarregat") === VERSIO_NOVA;
  $("updBar").classList.toggle("hidden", !VERSIO_NOVA || jaProvat);
  if (VERSIO_NOVA) $("updTxt").textContent = t("upd_new", { v: VERSIO_NOVA });
  const nou = VERSIO_NOVA && j.millores && (j.millores[XLANG] || j.millores.ca);   // què hi ha de nou
  $("updNou").textContent = nou || ""; $("updNou").classList.toggle("hidden", !nou);
  return VERSIO_NOVA;
}
async function actualitzaAra() {
  $("updNow").disabled = true;
  sessionStorage.setItem("gasolina.recarregat", VERSIO_NOVA);
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.update(); } catch (e) {}
  location.reload();
}
$("updNow").onclick = actualitzaAra;
miraVersio().catch(() => {});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Date.now() - VERSIO_MIRAT > MIRA_VERSIO_CADA) miraVersio().catch(() => {});
});

$("btnAbout").onclick = () => {
  $("aboutVer").textContent = t("about_ver", { v: VERSIO });
  $("updMsg").classList.add("hidden");
  $("aboutSheet").classList.remove("hidden");
};
const tancaAbout = () => $("aboutSheet").classList.add("hidden");
$("aboutDone").onclick = tancaAbout;
$("aboutSheet").onclick = e => { if (e.target.id === "aboutSheet") tancaAbout(); };
$("btnCheck").onclick = async () => {
  const m = $("updMsg"), b = $("btnCheck");
  m.classList.remove("hidden"); m.textContent = t("upd_checking"); b.disabled = true;
  // a l'APK d'Android, que també miri si hi ha una APK nova (diàleg natiu d'AvisApk)
  try { const A = window.XoriguerAndroid; if (A && A.teBotoActualitza && A.teBotoActualitza()) A.buscaActualitzacio(); } catch (e) {}
  try {
    const nova = await miraVersio();
    m.textContent = nova ? t("upd_new", { v: nova }) : t("upd_ok", { v: VERSIO });
    if (nova) { tancaAbout(); $("updBar").classList.remove("hidden"); $("updBar").scrollIntoView({ behavior: "smooth" }); }
  } catch (e) { m.textContent = t("upd_err"); }
  b.disabled = false;
};
