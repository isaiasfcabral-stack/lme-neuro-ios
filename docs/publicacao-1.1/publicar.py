"""Prepara a versão 1.1 do LME Pronto TI no App Store Connect (conta TAVARES), a partir desta pasta.
Sem argumentos só confere e mostra o que faria. Nada aqui envia o app para revisão.

  python3 publicar.py            confere (somente leitura)
  python3 publicar.py --ficha    cria a versão 1.1 e grava textos, notas e capturas
  python3 publicar.py --anexar   anexa a compilação da ficha, depois do upload e do processamento
"""
import json, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parents[2] / "migracao-conta-pessoal"))
from asc import get, chamar, ok, enviar_captura

F = json.loads((AQUI / "ficha.json").read_text())
C, APP = "tavares", F["app"]
MODO = sys.argv[1] if len(sys.argv) > 1 else ""
assert MODO in ("", "--ficha", "--anexar"), "modo desconhecido"

app = get(C, f"/v1/apps/{APP}")["data"]["attributes"]
assert app["bundleId"] == "br.com.tavaresti.lmefacil", app
versoes = get(C, f"/v1/apps/{APP}/appStoreVersions?limit=10")["data"]
v = next((x for x in versoes if x["attributes"]["versionString"] == F["versao"]), None)
EDITAVEL = ("PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED")
if v:
    assert v["attributes"]["appStoreState"] in EDITAVEL, v["attributes"]["appStoreState"]
builds = [b for b in get(C, f"/v1/builds?filter[app]={APP}&sort=-uploadedDate&limit=20")["data"]
          if b["attributes"]["version"] == F["build"]]
fotos = {t: sorted((AQUI / "capturas").glob(p + "-*.png"))
         for t, p in (("APP_IPHONE_67", "iphone"), ("APP_IPAD_PRO_3GEN_129", "ipad"))}
assert all(len(x) == 6 for x in fotos.values()), {k: len(x) for k, x in fotos.items()}
print(app["name"], "| versão", F["versao"], v["attributes"]["appStoreState"] if v else "ainda não criada",
      "| compilação", F["build"], builds[0]["attributes"]["processingState"] if builds else "ainda não enviada",
      "| capturas", {k: len(x) for k, x in fotos.items()})


def patch(tipo, id_, atributos):
    return ok(chamar(C, "PATCH", f"/v1/{tipo}/{id_}", {"data": {"type": tipo, "id": id_, "attributes": atributos}}), tipo)


if MODO == "--ficha":
    attrs = {"versionString": F["versao"], "copyright": F["copyright"], "releaseType": F["releaseType"]}
    if v:
        patch("appStoreVersions", v["id"], attrs)
    else:
        v = ok(chamar(C, "POST", "/v1/appStoreVersions", {"data": {
            "type": "appStoreVersions", "attributes": {"platform": "IOS", **attrs},
            "relationships": {"app": {"data": {"type": "apps", "id": APP}}}}}), "versão")["data"]
    loc = next(l for l in get(C, f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]
               if l["attributes"]["locale"] == "pt-BR")
    patch("appStoreVersionLocalizations", loc["id"], {
        "description": F["description"], "keywords": F["keywords"],
        "promotionalText": F["promo"], "whatsNew": F["whatsNew"]})
    s, d = chamar(C, "GET", f"/v1/appStoreVersions/{v['id']}/appStoreReviewDetail")
    if s == 200 and d.get("data"):
        patch("appStoreReviewDetails", d["data"]["id"], {"notes": F["notes"]})
    else:
        print("ATENÇÃO: sem dados de contato da revisão; preencher contato e notas no site.")
    conj = {x["attributes"]["screenshotDisplayType"]: x["id"]
            for x in get(C, f"/v1/appStoreVersionLocalizations/{loc['id']}/appScreenshotSets")["data"]}
    for tipo, arqs in fotos.items():
        cid = conj.get(tipo) or ok(chamar(C, "POST", "/v1/appScreenshotSets", {"data": {
            "type": "appScreenshotSets", "attributes": {"screenshotDisplayType": tipo},
            "relationships": {"appStoreVersionLocalization": {"data": {
                "type": "appStoreVersionLocalizations", "id": loc["id"]}}}}}), "conjunto")["data"]["id"]
        for x in get(C, f"/v1/appScreenshotSets/{cid}/appScreenshots")["data"]:
            ok(chamar(C, "DELETE", f"/v1/appScreenshots/{x['id']}"), "captura antiga")
        for a in arqs:
            enviar_captura(C, cid, a.name, a.read_bytes())
    print("Ficha da 1.1 gravada. Não foi enviada para revisão.")
elif MODO == "--anexar":
    assert v, "rode --ficha antes"
    assert builds and builds[0]["attributes"]["processingState"] == "VALID", "compilação ainda não disponível"
    ok(chamar(C, "PATCH", f"/v1/appStoreVersions/{v['id']}/relationships/build",
              {"data": {"type": "builds", "id": builds[0]["id"]}}), "anexar")
    print("Compilação anexada. Não foi enviada para revisão.")
