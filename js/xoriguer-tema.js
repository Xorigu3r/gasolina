/* Xoriguer · tria de l'estil: «Blau pissarra» (de sèrie) o «Grafit». Original: Xoriguer-Eines/comu/tema-grafit/xoriguer-tema.js.
   Va al <head>, abans de pintar:  <script src="xoriguer-tema.js" data-lloc="#a-idioma"></script>
   data-lloc: on surt el selector (es torna a posar sol si l'app repinta els ajustos).
   data-com: "despres" (de sèrie, després del camp que conté l'element), "dins" (al principi de l'element) o "menu" (un botó de menú). */
(function () {
  'use strict';
  var CLAU = 'xoriguer-tema', arrel = document.documentElement, jo = document.currentScript;
  var lloc = jo && jo.dataset.lloc, com = (jo && jo.dataset.com) || 'despres';
  var TXT = { ca: ['Estil', 'Blau pissarra', 'Grafit'], es: ['Estilo', 'Azul pizarra', 'Grafito'], fr: ['Style', 'Bleu ardoise', 'Graphite'], en: ['Style', 'Slate blue', 'Graphite'],
    pt: ['Estilo', 'Azul ardósia', 'Grafite'], it: ['Stile', 'Blu ardesia', 'Grafite'], eu: ['Estiloa', 'Arbel urdina', 'Grafitoa'], gl: ['Estilo', 'Azul lousa', 'Grafito'] };
  var tema = 'blau', barra = '';
  try { if (/^(grafit|blanc)$/.test(localStorage.getItem(CLAU))) tema = 'grafit'; /* «blanc»: el que hi havia abans */ } catch (e) { /* sense memòria: blau */ }

  function txt() { return TXT[(arrel.lang || 'ca').slice(0, 2)] || TXT.ca; }
  function meta() {
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = tema === 'grafit' ? '#2B3036' : '#1E2A3B';
    m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = 'dark';
  }
  // Android: si la web arriba a dalt de tot, les icones segueixen l'estil; si la franja és del mòbil, les decideix el mòbil
  function posaBarra() {
    var C = window.Capacitor, B = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.SystemBars;
    if (!B || !B.setStyle) return;
    var dalt = parseFloat(arrel.style.getPropertyValue('--safe-area-inset-top')) || 0;
    var s = dalt > 0 ? 'DARK' : 'DEFAULT';
    if (s !== barra) { barra = s; try { Promise.resolve(B.setStyle({ style: s })).catch(function () {}); } catch (e) { /* res */ } }
  }
  function marca() {
    document.querySelectorAll('.xtema [data-xtema]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.xtema === tema)); });
    document.querySelectorAll('.xtema-menu').forEach(function (b) { var t = txt(); b.lastChild.textContent = t[0] + ': ' + t[tema === 'grafit' ? 2 : 1]; });
  }
  function posa(t, desa) {
    tema = t === 'grafit' || t === 'blanc' ? 'grafit' : 'blau';
    if (tema === 'grafit') arrel.dataset.tema = 'grafit'; else delete arrel.dataset.tema;
    if (desa) try { localStorage.setItem(CLAU, tema); } catch (e) { /* res */ }
    meta(); posaBarra(); marca();
    if (desa) window.dispatchEvent(new CustomEvent('xoriguer-tema', { detail: tema }));
  }
  function fes(tipus) {
    var t = txt(), d, b;
    if (tipus === 'menu') {
      b = document.createElement('button'); b.type = 'button'; b.className = 'xtema-menu'; b.setAttribute('data-no-t', '');
      b.appendChild(document.createElement('span')).className = 'ic'; b.appendChild(document.createElement('span'));
      b.addEventListener('click', function (e) { e.stopPropagation(); posa(tema === 'grafit' ? 'blau' : 'grafit', true); });
      return b;
    }
    d = document.createElement('div'); d.className = 'xtema'; d.setAttribute('data-no-t', ''); d.setAttribute('role', 'group'); d.setAttribute('aria-label', t[0]);
    b = document.createElement('div'); b.className = 'xtema-t'; b.textContent = t[0]; d.appendChild(b);
    ['blau', 'grafit'].forEach(function (k, i) {
      var x = document.createElement('button'); x.type = 'button'; x.dataset.xtema = k;
      x.appendChild(document.createElement('i')).className = 'xtema-m xtema-m-' + k;
      x.appendChild(document.createElement('span')).textContent = t[i + 1];
      x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); posa(k, true); });
      d.appendChild(x);
    });
    return d;
  }
  function munta() {
    if (!lloc) return;
    document.querySelectorAll(lloc).forEach(function (a) {
      var on = com === 'despres' ? (a.closest('label, .camp, .fld, .opt, .opcio') || a) : a;
      var ja = com === 'dins' ? on.querySelector(':scope > .xtema') : on.nextElementSibling;
      if (ja && /\bxtema/.test(ja.className)) { if (ja.dataset.l === arrel.lang) return; ja.remove(); }
      var w = fes(com); w.dataset.l = arrel.lang;
      if (com === 'dins') on.insertBefore(w, on.firstChild); else on.parentNode.insertBefore(w, on.nextSibling);
      marca();
    });
  }
  posa(tema, false);
  var espera = 0;
  function aviat() { if (!espera) espera = setTimeout(function () { espera = 0; munta(); }, 60); }
  document.addEventListener('DOMContentLoaded', function () {
    meta(); munta(); posaBarra();
    new MutationObserver(aviat).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(function () { posaBarra(); aviat(); }).observe(arrel, { attributes: true, attributeFilter: ['style', 'lang'] });
  });
  window.addEventListener('load', posaBarra);
  window.addEventListener('storage', function (e) { if (e.key === CLAU) posa(e.newValue, false); });
  window.XTema = { ara: function () { return tema; }, posa: function (t) { posa(t, true); } };
})();
