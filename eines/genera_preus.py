"""Còpia de seguretat dels preus del Ministeri (per quan el seu servei no respon).

Baixa els preus de tota Espanya de l'API del MITECO i en fa un fitxer per província a `sortida/`
(preus/08.json...), amb el mateix format que dona l'API per província (Fecha, ListaEESSPrecio,
ResultadoConsulta) però només amb els camps que fa servir l'app. La tasca de GitHub
(.github/workflows/preus.yml) ho desa cada hora a la branca «preus», i l'app ho llegeix de
https://raw.githubusercontent.com/Xorigu3r/gasolina/preus/<codi>.json si el Ministeri falla.

Si el Ministeri no respon o dona dades estranyes, no escriu res (la branca es queda amb la còpia d'abans).

    python -I eines/genera_preus.py [carpeta_sortida] [--fitxer dades.json]
"""
import json
import os
import sys
import time
import urllib.request

# primer l'adreça nova del Ministeri (des de desembre de 2026); la vella, per si de cas
APIS = ["https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/",
        "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"]
MINIM = 8000   # Espanya en té unes 11.500: si en surten menys, alguna cosa va malament

CAMPS = ["IDEESS", "Rótulo", "Dirección", "Municipio", "Localidad", "C.P.", "Latitud", "Longitud (WGS84)",
         "Horario", "IDProvincia",
         # carburants (els mateixos que js/avis.js, AVIS_FUELS)
         "Precio Gasolina 95 E5", "Precio Gasolina 95 E10", "Precio Gasolina 98 E5", "Precio Gasolina 98 E10",
         "Precio Gasoleo A", "Precio Gasoleo Premium", "Precio Gases licuados del petróleo"]


def baixa():
    darrer = None
    for intent, api in enumerate(APIS * 2):
        try:
            req = urllib.request.Request(api, headers={"User-Agent": "XoriguerGasolina/1.0 (copia de preus)",
                                                       "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode("utf-8-sig"))
        except Exception as e:   # noqa: BLE001 - qualsevol error: tornar-hi
            darrer = e
            print(f"Intent {intent + 1}: {e}")
            time.sleep(20)
    print(f"Darrer error: {darrer}")
    return None


def main():
    args = [a for a in sys.argv[1:]]
    fitxer = None
    if "--fitxer" in args:
        i = args.index("--fitxer")
        fitxer = args[i + 1]
        del args[i:i + 2]
    sortida = args[0] if args else "sortida"

    if fitxer:
        with open(fitxer, encoding="utf-8-sig") as f:
            dades = json.load(f)
    else:
        dades = baixa()
    if not dades:
        print("El Ministeri no respon: no es toca la còpia d'abans.")
        return
    llista = dades.get("ListaEESSPrecio") or []
    if dades.get("ResultadoConsulta") != "OK" or len(llista) < MINIM:
        print(f"Dades estranyes ({dades.get('ResultadoConsulta')}, {len(llista)} gasolineres): no es toca la còpia.")
        return

    per_prov = {}
    for e in llista:
        codi = (e.get("IDProvincia") or "").strip()
        if not codi:
            continue
        per_prov.setdefault(codi, []).append({k: e[k] for k in CAMPS if e.get(k)})

    os.makedirs(sortida, exist_ok=True)
    for codi, est in per_prov.items():
        with open(os.path.join(sortida, f"{codi}.json"), "w", encoding="utf-8") as f:
            json.dump({"Fecha": dades.get("Fecha", ""), "ListaEESSPrecio": est, "ResultadoConsulta": "OK"},
                      f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(sortida, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"Fecha": dades.get("Fecha", ""), "copiat": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                   "gasolineres": len(llista), "provincies": sorted(per_prov)}, f, ensure_ascii=False)
    print(f"{len(llista)} gasolineres, {len(per_prov)} províncies, dades del Ministeri de {dades.get('Fecha')}")


if __name__ == "__main__":
    main()
