// ============================================================
//  Xoriguer · Gasolina a prop · TEXTOS EN 4 IDIOMES
//  Ordre de cada fila: [català, castellà, francès, anglès]
//  {n}, {km}… es substitueixen.
// ============================================================
const LANGS = [
  { id: "ca", name: "Català" }, { id: "es", name: "Español" },
  { id: "fr", name: "Français" }, { id: "en", name: "English" },
];
const LI = { ca: 0, es: 1, fr: 2, en: 3 };

const TX = {
  app_name:     ["Gasolina a prop", "Gasolina cerca", "Carburant à proximité", "Fuel nearby"],
  app_sub:      ["Les més barates del teu voltant", "Las más baratas a tu alrededor", "Les moins chères autour de vous", "The cheapest around you"],

  fuel_title:   ["Què hi poses?", "¿Qué le pones?", "Quel carburant ?", "Which fuel?"],
  f_g95:        ["Gasolina 95", "Gasolina 95", "Essence 95", "Petrol 95"],
  f_g98:        ["Gasolina 98", "Gasolina 98", "Essence 98", "Petrol 98"],
  f_ga:         ["Gasoil", "Gasóleo A", "Gazole", "Diesel"],
  f_gp:         ["Gasoil Premium", "Gasóleo Premium", "Gazole Premium", "Premium diesel"],
  f_glp:        ["GLP (autogàs)", "GLP (autogás)", "GPL", "LPG (autogas)"],

  btn_search:   ["Busca on sóc", "Buscar donde estoy", "Chercher autour de moi", "Search where I am"],
  btn_refresh:  ["Torna a buscar", "Volver a buscar", "Rechercher à nouveau", "Search again"],
  btn_place:    ["Tria una població", "Elegir una población", "Choisir une commune", "Choose a town"],
  locating:     ["Buscant on ets…", "Buscando dónde estás…", "Localisation en cours…", "Finding your location…"],
  loading:      ["Baixant els preus de {p}…", "Descargando los precios de {p}…", "Téléchargement des prix ({p})…", "Downloading prices for {p}…"],
  geo_denied:   ["No has donat permís per saber on ets. Pots triar la població a mà.", "No has dado permiso para saber dónde estás. Puedes elegir la población a mano.", "Vous n’avez pas autorisé la localisation. Vous pouvez choisir la commune.", "Location permission was not given. You can choose the town by hand."],
  geo_fail:     ["No s’ha pogut saber on ets. Prova-ho a fora o tria la població a mà.", "No se ha podido saber dónde estás. Prueba en el exterior o elige la población a mano.", "Impossible de vous localiser. Essayez dehors ou choisissez la commune.", "Could not find your location. Try outdoors or choose the town by hand."],
  geo_none:     ["Aquest aparell no pot donar la ubicació. Tria la població a mà.", "Este aparato no puede dar la ubicación. Elige la población a mano.", "Cet appareil ne fournit pas la localisation. Choisissez la commune.", "This device can’t give its location. Choose the town by hand."],
  out_spain:    ["Sembla que no ets a Espanya: aquí només hi ha les gasolineres d’Espanya.", "Parece que no estás en España: aquí solo están las gasolineras de España.", "Vous ne semblez pas être en Espagne : seules les stations espagnoles sont disponibles.", "You don’t seem to be in Spain: only Spanish stations are available."],
  net_fail:     ["No s’han pogut baixar els preus. Mira que tinguis internet i torna-ho a provar.", "No se han podido descargar los precios. Comprueba que tienes internet y vuelve a probar.", "Impossible de télécharger les prix. Vérifiez la connexion et réessayez.", "Couldn’t download the prices. Check your internet connection and try again."],
  api_down:     ["El servei de preus del Ministeri no respon ara mateix. No és el teu mòbil: torna-ho a provar d’aquí a una estona.", "El servicio de precios del Ministerio no responde ahora mismo. No es tu móvil: vuelve a probar dentro de un rato.", "Le service des prix du Ministère espagnol ne répond pas pour l’instant. Ce n’est pas votre téléphone : réessayez plus tard.", "The Ministry’s price service isn’t responding right now. It’s not your phone: try again in a while."],
  copy_old:     ["El servei del Ministeri no respon: preus de la còpia de les {h}.", "El servicio del Ministerio no responde: precios de la copia de las {h}.", "Le service du Ministère ne répond pas : prix de la copie de {h}.", "The Ministry’s service isn’t responding: prices from the {h} backup copy."],
  net_old:      ["No s’han pogut actualitzar: preus guardats de les {h}.", "No se han podido actualizar: precios guardados de las {h}.", "Mise à jour impossible : prix enregistrés à {h}.", "Couldn’t update: prices saved at {h}."],

  place_title:  ["Tria la població", "Elige la población", "Choisissez la commune", "Choose the town"],
  place_prov:   ["Província", "Provincia", "Province", "Province"],
  place_mun:    ["Població", "Población", "Commune", "Town"],
  place_go:     ["Mostra les gasolineres", "Mostrar las gasolineras", "Afficher les stations", "Show the stations"],
  place_choose: ["— Tria —", "— Elige —", "— Choisir —", "— Choose —"],
  place_from:   ["Des de: {m}", "Desde: {m}", "Depuis : {m}", "From: {m}"],
  place_here:   ["Des d’on ets ara", "Desde donde estás", "Depuis votre position", "From where you are"],

  best_title:   ["La millor opció", "La mejor opción", "Le meilleur choix", "Best choice"],
  best_same:    ["És també la més propera. No cal anar més lluny.", "Es también la más cercana. No hace falta ir más lejos.", "C’est aussi la plus proche. Inutile d’aller plus loin.", "It’s also the nearest one. No need to go further."],
  best_save:    ["Comptant el viatge, estalvies <b>{e}</b> respecte a la més propera ({n}, a {km}).", "Contando el viaje, ahorras <b>{e}</b> respecto a la más cercana ({n}, a {km}).", "Trajet compris, vous économisez <b>{e}</b> par rapport à la plus proche ({n}, à {km}).", "Counting the trip, you save <b>{e}</b> compared with the nearest one ({n}, {km} away)."],
  best_basis:   ["Per a {l} litres i un cotxe que gasta {c} l/100 km.", "Para {l} litros y un coche que gasta {c} l/100 km.", "Pour {l} litres et une voiture qui consomme {c} l/100 km.", "For {l} litres and a car using {c} l/100 km."],

  sort_price:   ["Més barates", "Más baratas", "Moins chères", "Cheapest"],
  sort_dist:    ["Més a prop", "Más cerca", "Plus proches", "Nearest"],
  only_open:    ["Només les obertes ara", "Solo las abiertas ahora", "Seulement ouvertes", "Open now only"],
  count:        ["{n} gasolineres a menys de {km} km", "{n} gasolineras a menos de {km} km", "{n} stations à moins de {km} km", "{n} stations within {km} km"],
  none:         ["No hi ha cap gasolinera amb aquest carburant a menys de {km} km. Prova d’ampliar la distància a «El meu cotxe».", "No hay ninguna gasolinera con este carburante a menos de {km} km. Prueba a ampliar la distancia en «Mi coche».", "Aucune station avec ce carburant à moins de {km} km. Augmentez la distance dans « Ma voiture ».", "No station with this fuel within {km} km. Try a larger distance under “My car”."],

  km_away:      ["a {km}", "a {km}", "à {km}", "{km} away"],
  per_l:        ["€/litre", "€/litro", "€/litre", "€/litre"],
  nearest:      ["La més propera", "La más cercana", "La plus proche", "Nearest"],
  worth:        ["Val la pena: estalvies {e}", "Vale la pena: ahorras {e}", "Ça vaut le coup : {e} d’économie", "Worth it: you save {e}"],
  not_worth:    ["No compensa: et costaria {e} més", "No compensa: te costaría {e} más", "Pas rentable : {e} de plus", "Not worth it: {e} more"],
  same:         ["Gairebé igual que la més propera", "Casi igual que la más cercana", "Presque pareil que la plus proche", "About the same as the nearest"],
  open_24:      ["Oberta 24 hores", "Abierta 24 horas", "Ouverte 24 h/24", "Open 24 hours"],
  open_until:   ["Oberta fins a les {h}", "Abierta hasta las {h}", "Ouverte jusqu’à {h}", "Open until {h}"],
  closed_opens: ["Tancada · obre a les {h}", "Cerrada · abre a las {h}", "Fermée · ouvre à {h}", "Closed · opens at {h}"],
  closed_tom:   ["Tancada · obre demà a les {h}", "Cerrada · abre mañana a las {h}", "Fermée · ouvre demain à {h}", "Closed · opens tomorrow at {h}"],
  closed_day:   ["Tancada · obre {d} a les {h}", "Cerrada · abre el {d} a las {h}", "Fermée · ouvre {d} à {h}", "Closed · opens {d} at {h}"],
  closed:       ["Tancada", "Cerrada", "Fermée", "Closed"],
  open_unknown: ["Mira l’horari", "Mira el horario", "Voir les horaires", "Check the hours"],
  hours:        ["Horari", "Horario", "Horaires", "Hours"],
  days:         [["dilluns", "dimarts", "dimecres", "dijous", "divendres", "dissabte", "diumenge"],
                 ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
                 ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
                 ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]],
  go_gmaps:     ["Google Maps", "Google Maps", "Google Maps", "Google Maps"],
  go_waze:      ["Waze", "Waze", "Waze", "Waze"],
  fill_cost:    ["{l} litres: {e}", "{l} litros: {e}", "{l} litres : {e}", "{l} litres: {e}"],

  car_title:    ["El meu cotxe", "Mi coche", "Ma voiture", "My car"],
  car_cons:     ["Quant gasta (litres cada 100 km)", "Cuánto gasta (litros cada 100 km)", "Consommation (litres aux 100 km)", "Consumption (litres per 100 km)"],
  car_litres:   ["Quants litres hi poses normalment", "Cuántos litros pones normalmente", "Litres mis d’habitude", "Litres you usually put in"],
  car_radius:   ["Fins a quina distància buscar", "Hasta qué distancia buscar", "Distance de recherche", "Search distance"],
  car_note:     ["Per saber si val la pena desviar-se, l’app compta l’anada i la tornada a cada gasolinera (la distància en línia recta × 1,3, perquè les carreteres fan voltes) i el que gastaria el cotxe en aquest viatge.", "Para saber si vale la pena desviarse, la app cuenta la ida y la vuelta a cada gasolinera (la distancia en línea recta × 1,3, porque las carreteras dan vueltas) y lo que gastaría el coche en ese viaje.", "Pour savoir si le détour vaut le coup, l’app compte l’aller-retour jusqu’à chaque station (distance à vol d’oiseau × 1,3, car les routes font des détours) et ce que la voiture consommerait.", "To tell whether a detour is worth it, the app counts the round trip to each station (straight-line distance × 1.3, because roads wind) and the fuel the car would use on it."],
  text_size:    ["Mida de la lletra", "Tamaño de la letra", "Taille du texte", "Text size"],
  ts_1:         ["Normal", "Normal", "Normale", "Normal"],
  ts_2:         ["Gran", "Grande", "Grande", "Large"],
  ts_3:         ["Molt gran", "Muy grande", "Très grande", "Extra large"],
  lang_title:   ["Idioma", "Idioma", "Langue", "Language"],
  opt_title:    ["Opcions", "Opciones", "Options", "Options"],
  about_title:  ["Quant a", "Acerca de", "À propos", "About"],
  about_ver:    ["Versió {v}", "Versión {v}", "Version {v}", "Version {v}"],
  about_txt:    ["Troba les gasolineres més barates a prop teu i et diu si val la pena desviar-se. També hi ha els punts de càrrega per a cotxes elèctrics.", "Encuentra las gasolineras más baratas cerca de ti y te dice si vale la pena desviarse. También están los puntos de carga para coches eléctricos.", "Trouve les stations les moins chères près de vous et vous dit si le détour vaut le coup. Avec aussi les bornes de recharge pour voitures électriques.", "Finds the cheapest fuel stations near you and tells you whether a detour is worth it. It also lists charging points for electric cars."],
  about_data:   ["Preus: Ministeri per a la Transició Ecològica (cada mitja hora). Punts de càrrega: DGT. L’app no guarda res fora del teu aparell.", "Precios: Ministerio para la Transición Ecológica (cada media hora). Puntos de carga: DGT. La app no guarda nada fuera de tu aparato.", "Prix : ministère espagnol de la Transition écologique (toutes les demi-heures). Bornes : DGT. L’appli ne garde rien en dehors de votre appareil.", "Prices: Spanish Ministry for the Ecological Transition (every half hour). Charging points: DGT. The app keeps nothing outside your device."],
  about_check:  ["⟳ Mira si hi ha actualitzacions", "⟳ Buscar actualizaciones", "⟳ Rechercher des mises à jour", "⟳ Check for updates"],
  upd_checking: ["Mirant si hi ha una versió nova…", "Mirando si hay una versión nueva…", "Recherche d’une nouvelle version…", "Checking for a new version…"],
  upd_ok:       ["Ja tens la darrera versió ({v}).", "Ya tienes la última versión ({v}).", "Vous avez déjà la dernière version ({v}).", "You already have the latest version ({v})."],
  upd_new:      ["Hi ha una versió nova de l’app ({v}).", "Hay una versión nueva de la app ({v}).", "Une nouvelle version de l’appli est disponible ({v}).", "A new version of the app is available ({v})."],
  upd_now:      ["Actualitza ara", "Actualizar ahora", "Mettre à jour", "Update now"],
  upd_err:      ["No s’ha pogut mirar. Tens internet?", "No se ha podido mirar. ¿Tienes internet?", "Impossible de vérifier. Êtes-vous connecté ?", "Couldn’t check. Are you online?"],
  done:         ["Fet", "Hecho", "OK", "Done"],

  source:       ["Preus oficials del Ministeri per a la Transició Ecològica, actualitzats a les {h}. Els preus poden canviar: el que val és el del sortidor.", "Precios oficiales del Ministerio para la Transición Ecológica, actualizados a las {h}. Los precios pueden cambiar: lo que vale es el del surtidor.", "Prix officiels du ministère espagnol de la Transition écologique, mis à jour à {h}. Les prix peuvent changer : seul compte celui de la pompe.", "Official prices from Spain’s Ministry for the Ecological Transition, updated at {h}. Prices can change: the pump price is what counts."],
  // ---------- Punts de recàrrega (cotxe elèctric) ----------
  mode_fuel:    ["Carburant", "Carburante", "Carburant", "Fuel"],
  mode_ev:      ["Elèctric", "Eléctrico", "Électrique", "Electric"],
  ev_plug:      ["Quin endoll?", "¿Qué enchufe?", "Quelle prise ?", "Which plug?"],
  ev_all:       ["Tots", "Todos", "Toutes", "All"],
  ev_t2:        ["Tipus 2", "Tipo 2", "Type 2", "Type 2"],
  ev_ccs:       ["CCS", "CCS", "CCS", "CCS"],
  ev_chademo:   ["CHAdeMO", "CHAdeMO", "CHAdeMO", "CHAdeMO"],
  ev_schuko:    ["Endoll de casa", "Enchufe doméstico", "Prise domestique", "Household plug"],
  ev_t1:        ["Tipus 1", "Tipo 1", "Type 1", "Type 1"],
  ev_altres:    ["Altres", "Otros", "Autres", "Other"],
  ev_power:     ["Quina velocitat?", "¿Qué velocidad?", "Quelle vitesse ?", "How fast?"],
  ev_any:       ["Qualsevol", "Cualquiera", "Toutes", "Any"],
  ev_fast:      ["Ràpida (50 kW o més)", "Rápida (50 kW o más)", "Rapide (50 kW et +)", "Fast (50 kW+)"],
  ev_ultra:     ["Ultraràpida (150 kW o més)", "Ultrarrápida (150 kW o más)", "Ultra-rapide (150 kW et +)", "Ultra-fast (150 kW+)"],
  sp_ultra:     ["Ultraràpida", "Ultrarrápida", "Ultra-rapide", "Ultra-fast"],
  sp_fast:      ["Ràpida", "Rápida", "Rapide", "Fast"],
  sp_semi:      ["Semiràpida", "Semirrápida", "Accélérée", "Medium"],
  sp_slow:      ["Lenta", "Lenta", "Lente", "Slow"],
  ev_loading:   ["Baixant els punts de càrrega…", "Descargando los puntos de carga…", "Téléchargement des bornes…", "Downloading charging points…"],
  ev_count:     ["{n} punts de càrrega a menys de {km} km", "{n} puntos de carga a menos de {km} km", "{n} bornes à moins de {km} km", "{n} charging points within {km} km"],
  ev_none:      ["No hi ha cap punt de càrrega amb aquest endoll a menys de {km} km. Prova d’ampliar la distància a «El meu cotxe» o tria «Tots».", "No hay ningún punto de carga con este enchufe a menos de {km} km. Prueba a ampliar la distancia en «Mi coche» o elige «Todos».", "Aucune borne avec cette prise à moins de {km} km. Augmentez la distance dans « Ma voiture » ou choisissez « Toutes ».", "No charging point with this plug within {km} km. Try a larger distance under “My car” or choose “All”."],
  ev_only_open: ["Només els oberts ara", "Solo los abiertos ahora", "Seulement ouvertes", "Open now only"],
  ev_nohours:   ["Horari no informat", "Horario no informado", "Horaires non indiqués", "Hours not given"],
  ev_nearest:   ["El més proper", "El más cercano", "La plus proche", "Nearest"],
  ev_noprice:   ["La DGT no publica el preu ni si el punt està lliure ara. Mira-ho a l’app de l’operador abans d’anar-hi.", "La DGT no publica el precio ni si el punto está libre ahora. Míralo en la app del operador antes de ir.", "La DGT ne publie ni le prix ni la disponibilité. Vérifiez dans l’appli de l’opérateur avant d’y aller.", "The DGT doesn’t publish the price or whether the point is free right now. Check the operator’s app before you go."],
  ev_source:    ["Punts de càrrega oficials de la DGT i el Ministeri per a la Transició Ecològica (CC BY), del {d}.", "Puntos de carga oficiales de la DGT y el Ministerio para la Transición Ecológica (CC BY), del {d}.", "Bornes officielles de la DGT et du ministère de la Transition écologique (CC BY), du {d}.", "Official charging points from the DGT and the Ministry for the Ecological Transition (CC BY), dated {d}."],

  // ---------- Avís de baixada de preu ----------
  al_title:     ["Avisa’m si baixa el preu", "Avísame si baja el precio", "Prévenez-moi si le prix baisse", "Tell me when the price drops"],
  al_sub:       ["Tria quants cèntims ha de baixar:", "Elige cuántos céntimos tiene que bajar:", "Choisissez de combien de centimes il doit baisser :", "Choose how many cents it has to drop:"],
  al_on:        ["Activa l’avís", "Activar el aviso", "Activer l’alerte", "Turn on the alert"],
  al_stop:      ["Treu l’avís", "Quitar el aviso", "Supprimer l’alerte", "Turn off the alert"],
  al_when:      ["T’avisarem quan baixi <b>{n} cèntims</b> o més", "Te avisaremos cuando baje <b>{n} céntimos</b> o más", "Alerte dès qu’il baisse de <b>{n} centimes</b> ou plus", "Alert when it drops <b>{n} cents</b> or more"],
  al_ref:       ["{f} (zona: {z}): ara la més barata val <b>{p} €</b> (preu del {d}).", "{f} en la zona de {z}: ahora la más barata cuesta <b>{p} €</b> (precio del {d}).", "{f} près de {z} : la moins chère est à <b>{p} €</b> (prix du {d}).", "{f} around {z}: the cheapest costs <b>{p} €</b> (price on {d})."],
  al_target:    ["Sortirà l’avís quan n’hi hagi una a <b>{p} €</b> o menys.", "Saldrá el aviso cuando haya una a <b>{p} €</b> o menos.", "Vous serez prévenu dès qu’une station sera à <b>{p} €</b> ou moins.", "You’ll be told when one is at <b>{p} €</b> or less."],
  al_reset:     ["Torna a començar des d’aquí i ara", "Volver a empezar desde aquí y ahora", "Recommencer d’ici et maintenant", "Start again from here and now"],
  al_how_bg:    ["L’app ho mira cada vegada que l’obres i, a més, sola unes quantes vegades al dia: et sortirà un avís al mòbil.", "La app lo mira cada vez que la abres y, además, sola unas cuantas veces al día: te saldrá un aviso en el móvil.", "L’appli vérifie à chaque ouverture et aussi toute seule quelques fois par jour : vous recevrez une notification.", "The app checks every time you open it and also by itself a few times a day: you’ll get a notification."],
  al_how_open:  ["L’app ho mira cada vegada que l’obres. En aquest aparell no ho pot mirar sola quan està tancada.", "La app lo mira cada vez que la abres. En este aparato no lo puede mirar sola cuando está cerrada.", "L’appli vérifie à chaque ouverture. Sur cet appareil, elle ne peut pas vérifier quand elle est fermée.", "The app checks every time you open it. On this device it can’t check by itself while closed."],
  al_drop:      ["Ha baixat el preu!", "¡Ha bajado el precio!", "Le prix a baissé !", "The price has dropped!"],
  al_drop_txt:  ["{f}: {n} ({m}) la ven a {p} €, {c} cèntims menys que el {d}.", "{f}: {n} ({m}) la vende a {p} €, {c} céntimos menos que el {d}.", "{f} : {n} ({m}) la vend à {p} €, {c} centimes de moins que le {d}.", "{f}: {n} ({m}) sells it at {p} €, {c} cents less than on {d}."],
  al_need:      ["Primer busca les gasolineres i després activa l’avís.", "Primero busca las gasolineras y después activa el aviso.", "Cherchez d’abord les stations, puis activez l’alerte.", "First search for stations, then turn on the alert."],
  al_ok:        ["D’acord", "De acuerdo", "OK", "OK"],

  credit:       ["Sense anuncis. Fet per Xoriguer.", "Sin anuncios. Hecho por Xoriguer.", "Sans publicité. Réalisé par Xoriguer.", "No ads. Made by Xoriguer."],
};

let XLANG = "ca";
function t(k, vars) {
  const row = TX[k];
  let s = row ? (row[LI[XLANG]] ?? row[0]) : k;
  if (vars && typeof s === "string") for (const [n, v] of Object.entries(vars)) s = s.split(`{${n}}`).join(v);
  return s;
}
function triaIdioma(desat) {
  if (desat && LI[desat] !== undefined) return desat;
  let comu = ""; try { comu = localStorage.getItem("xoriguer_idioma") || ""; } catch (e) {}   // el de la pàgina de descàrregues (només el llegim)
  if (LI[comu] !== undefined) return comu;
  for (const l of (navigator.languages || [navigator.language])) { const c = String(l || "").slice(0, 2); if (LI[c] !== undefined) return c; }
  return "ca";
}
