import json,re,os,glob,sys
from collections import defaultdict
base=json.load(open(sys.argv[1]))  # medicamentos_ceaf.json
pages=json.load(open('paginas.json'))
cat=[]; cid2pcdt=defaultdict(set)
CIDRE=re.compile(r'\b([A-TV-Z][0-9]{2})(?:\.([0-9X]))?\b')
for url,titulo in pages:
    slug=re.sub(r'/view$','',url).rstrip('/').split('/')[-1]
    f=f'txt/{slug}.txt'
    if not os.path.exists(f): cat.append({'slug':slug,'titulo':titulo,'url':url,'texto':False}); continue
    t=open(f).read()
    tn=re.sub(r'\s+',' ',t)
    port=re.search(r'(PORTARIA[^.]{0,40}?N[º°o]\s*[\d\.]+\s*,?\s*DE\s*\d{1,2}\s*DE\s*[A-ZÇa-zç]+\s*DE\s*\d{4})',tn,re.I)
    # secao de CID: procura bloco apos "CLASSIFICAÇÃO ESTATÍSTICA INTERNACIONAL"
    sec=re.search(r'CLASSIFICA[ÇC][ÃA]O ESTAT[ÍI]STICA INTERNACIONAL.{0,3000}',tn,re.I)
    alvo=sec.group(0)[:3000] if sec else ''
    cids=set()
    for m in CIDRE.finditer(alvo):
        a,b=m.group(1),m.group(2)
        cids.add(a+(b or ''))
    # TER presente?
    ter=bool(re.search(r'TERMO DE ESCLARECIMENTO E RESPONSABILIDADE',tn,re.I))
    rec={'slug':slug,'titulo':titulo,'url':re.sub(r'/view$','',url),'texto':True,'portaria':port.group(1) if port else None,'cidsSecao':sorted(cids),'temTER':ter,'paginasTxt':t.count('<<<PAGINA')}
    cat.append(rec)
    for c in cids: cid2pcdt[c].add(slug)
# cobertura dos CIDs dos medicamentos
cidsMeds=set(base['cids'].keys())
cobertos={c for c in cidsMeds if c in cid2pcdt or c[:3] in cid2pcdt}
print('pcdts',len(cat),'com texto',sum(1 for c in cat if c['texto']),'com portaria',sum(1 for c in cat if c.get('portaria')),'com secao CID',sum(1 for c in cat if c.get('cidsSecao')),'com TER',sum(1 for c in cat if c.get('temTER')))
print('CIDs dos medicamentos',len(cidsMeds),'cobertos por algum PCDT',len(cobertos))
nc=sorted(cidsMeds-cobertos); print('nao cobertos',len(nc)); print(' '.join(f"{c}:{base['cids'][c]['nome'][:30]}" for c in nc[:80]))
json.dump({'pcdts':cat,'cid2pcdt':{k:sorted(v) for k,v in sorted(cid2pcdt.items())}},open('catalogo.json','w'),ensure_ascii=False,indent=1)
for c in cat:
    if any(k in c['slug'] for k in ('alzheimer','parkinson','epilepsia','esclerose-multipla','espasticidade','distonia')): print(c['slug'],c.get('portaria'),c.get('cidsSecao'),c.get('temTER'))
