import json,re,os,sys
from collections import defaultdict, Counter
base=json.load(open(sys.argv[1])); cat=json.load(open('catalogo.json'))
txt={}
for c in cat['pcdts']:
    if c['texto']: txt[c['slug']]=re.sub(r'\s+',' ',open(f"txt/{c['slug']}.txt").read())
def fmt(c): return c[:3]+('.'+c[3:] if len(c)>3 else '')
mapa={}
for cid in base['cids']:
    sec=cat['cid2pcdt'].get(cid) or cat['cid2pcdt'].get(cid[:3])
    if sec: mapa[cid]={'pcdts':sec,'metodo':'secao-cid'}; continue
    pat=re.compile(r'\b'+re.escape(fmt(cid))+r'\b') if len(cid)>3 else re.compile(r'\b'+cid+r'(?:\.\d)?\b')
    cont=Counter({s:len(pat.findall(t)) for s,t in txt.items()})
    cont={s:n for s,n in cont.items() if n>0}
    if cont:
        top=max(cont.values()); mapa[cid]={'pcdts':sorted(s for s,n in cont.items() if n==top),'metodo':'mencao-texto','mencoes':cont}
    else: mapa[cid]={'pcdts':[],'metodo':'sem-pcdt'}
sem=[c for c,v in mapa.items() if not v['pcdts']]
print('total',len(mapa),'secao',sum(v['metodo']=='secao-cid' for v in mapa.values()),'mencao',sum(v['metodo']=='mencao-texto' for v in mapa.values()),'sem',len(sem))
print('SEM PCDT:',' | '.join(f"{c} {base['cids'][c]['nome'][:35]}" for c in sem))
print('\nMENCAO (amostra):')
for c,v in mapa.items():
    if v['metodo']=='mencao-texto': print(c,base['cids'][c]['nome'][:35],'->',v['pcdts'])
json.dump(mapa,open('cid_para_pcdt.json','w'),ensure_ascii=False,indent=1)
