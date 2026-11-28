import json,re,sys,unicodedata
from collections import Counter
base=json.load(open(sys.argv[1])); cat=json.load(open('catalogo.json')); mapa=json.load(open('cid_para_pcdt.json'))
def a(s): return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().upper()
txt={}; pag={}
for c in cat['pcdts']:
    if not c['texto']: continue
    raw=open(f"txt/{c['slug']}.txt").read()
    txt[c['slug']]=raw
# 3a passagem: CID sem ponto (ex.: M070)
for cid,v in mapa.items():
    if v['pcdts']: continue
    pat=re.compile(r'\b'+cid+r'\b')
    cont={s:len(pat.findall(t)) for s,t in txt.items()}; cont={s:n for s,n in cont.items() if n}
    if cont: top=max(cont.values()); v.update(pcdts=sorted(s for s,n in cont.items() if n==top),metodo='mencao-sem-ponto')
# PCDT por nome do medicamento (fallback)
def raiz(m):
    s=a(m['nome']).split('(')[0]
    s=re.sub(r'\b(CLORIDRATO|BROMIDRATO|MALEATO|MESILATO|FUMARATO|SUCCINATO|ACETATO|SULFATO|TARTARATO|HEMITARTARATO|CITRATO|DE|DO|DA)\b',' ',s)
    s=re.split(r'\d',s)[0].strip()
    return s
med_pcdt={}
TXTA={k:a(v) for k,v in txt.items()}
for m in base['medicamentos']:
    r=raiz(m)
    if len(r)<5: continue
    cont={s:t.count(r) for s,t in TXTA.items()}; cont={s:n for s,n in cont.items() if n>=3}
    med_pcdt[m['codigo']]=sorted(cont,key=lambda s:-cont[s])[:6]
# secoes
HEADS={'inclusao':r'CRITERIOS? DE INCLUSAO|ELEGIBILIDADE','exclusao':r'CRITERIOS? DE EXCLUSAO','diagnostico':r'DIAGNOSTICO','monitoramento':r'MONITORIZACAO|MONITORAMENTO','gestor':r'REGULACAO.{0,40}GESTOR|CONTROLE E AVALIACAO PELO GESTOR','casos_especiais':r'CASOS ESPECIAIS'}
def secoes(raw):
    bruto=raw.split('\n'); linhas=[]
    i=0
    while i<len(bruto):
        l=bruto[i]
        if re.match(r'^\s*\d{1,2}(?:\.\d{1,2})*\.?\s*$',l) and i+1<len(bruto) and bruto[i+1].strip() and not bruto[i+1].startswith('<<<'):
            linhas.append(l.strip()+' '+bruto[i+1].strip()); linhas.append(''); i+=2; continue
        linhas.append(l); i+=1
    out={}; pagina=1; idx=[]
    for i,l in enumerate(linhas):
        mm=re.match(r'<<<PAGINA (\d+)>>>',l)
        if mm: pagina=int(mm.group(1)); continue
        L=a(l.strip())
        hm=re.match(r'^(\d{1,2}(?:\.\d{1,2})*)\.?\s+([A-Z][A-Z0-9 ,/\-\(\)]{3,90}?)\s*$',L)
        if hm and (l.strip()==l.strip().upper() or hm.group(1).count('.')>=1): idx.append((i,pagina,hm.group(1),hm.group(2).strip()))
    for k,(i,p,num,tit) in enumerate(idx):
        for chave,rx in HEADS.items():
            if re.search(rx,tit) and chave not in out:
                fim=idx[k+1][0] if k+1<len(idx) else len(linhas)
                # pula subtitulos do mesmo nivel/abaixo
                nivel=num.count('.')
                for j in range(k+1,len(idx)):
                    if idx[j][2].count('.')<=nivel: fim=idx[j][0]; break
                bloco=[]; pg=p; pgs={p}
                for l in linhas[i+1:fim]:
                    mm=re.match(r'<<<PAGINA (\d+)>>>',l)
                    if mm: pg=int(mm.group(1)); pgs.add(pg); continue
                    bloco.append(l)
                texto=re.sub(r'[ \t]+',' ','\n'.join(bloco)).strip()
                out[chave]={'titulo':f'{num}. {tit}','paginas':[min(pgs),max(pgs)],'texto':texto[:12000],'truncado':len(texto)>12000}
    return out
res={}
for c in cat['pcdts']:
    if not c['texto']: continue
    s=secoes(txt[c['slug']])
    ter=re.search(r'TERMO DE ESCLARECIMENTO E RESPONSABILIDADE',txt[c['slug']])
    res[c['slug']]={'titulo':c['titulo'],'url':c['url'],'portaria':c.get('portaria'),'cids':c.get('cidsSecao'),'temTER':c.get('temTER'),'secoes':s}
usados=set()
for v in mapa.values(): usados|=set(v['pcdts'])
for l in med_pcdt.values(): usados|=set(l[:1])
print('PCDTs ligados a medicamentos CEAF:',len(usados))
cob=Counter()
for s in usados:
    for k in res.get(s,{}).get('secoes',{}): cob[k]+=1
print('cobertura de secoes nesses PCDTs:',dict(cob))
falt=[s for s in usados if 'inclusao' not in res.get(s,{}).get('secoes',{})]
print('sem secao de inclusao detectada:',falt)
json.dump(res,open('secoes_pcdt.json','w'),ensure_ascii=False,indent=1)
json.dump(mapa,open('cid_para_pcdt.json','w'),ensure_ascii=False,indent=1)
json.dump(med_pcdt,open('med_para_pcdt.json','w'),ensure_ascii=False,indent=1)
print('sem pcdt por CID:',sum(1 for v in mapa.values() if not v['pcdts']))
