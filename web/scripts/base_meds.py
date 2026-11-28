import json, re, sys, unicodedata
from collections import defaultdict
sig_path, lme_path, out_path = sys.argv[1:4]
sig = [p for p in json.load(open(sig_path)) if p['codigo'].startswith('0604')]
lme = [x for x in json.load(open(lme_path)) if isinstance(x,str) and x.strip()]
SAIS = r'\b(cloridrato|bromidrato|maleato|mesilato|fumarato|succinato|acetato|sulfato|tartarato|hemitartarato|besilato|citrato|sodico|sodica|potassico|calcico|dipropionato|furoato|bromento|bromento|bromide|monoidratado|hidratada|hidratado|di-hidratado|sodio|de|do|da|e|a)\b'
def ascii(s): return unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode().lower()
def norm(s):
    s=ascii(s); s=re.sub(r'(\d)\.(\d{3})',r'\1\2',s); s=re.sub(r'(\d),(\d)',r'\1.\2',s)
    s=re.sub(r'\(.*?\)',' ',s)
    return re.sub(r'\s+',' ',re.sub(r'[^a-z0-9. ]',' ',s)).strip()
def substancia_tokens(s):
    n=norm(s); n=re.sub(r'\d.*','',n)  # tudo antes do primeiro numero
    n=re.sub(SAIS,' ',n)
    return frozenset(t for t in n.split() if len(t)>2 and t not in ('injetavel','solucao','oral','po','para'))
def numeros(s):
    s=ascii(s); s=re.sub(r'(\d)\.(\d{3})',r'\1\2',s); s=re.sub(r'(\d),(\d)',r'\1.\2',s)
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?',s)]
UNIDADES=[('seringa','seringa preenchida'),('caneta','caneta'),('tubete','tubete'),('frasco-ampola','frasco-ampola'),('frasco ampola','frasco-ampola'),('frasco','frasco'),('ampola','ampola'),('capsula','cápsula'),('comprimido','comprimido'),('drágea','drágea'),('dragea','drágea'),('sache','sachê'),('envelope','envelope'),('bisnaga','bisnaga'),('pomada','bisnaga'),('creme','bisnaga'),('aerossol','frasco aerossol'),('inalante','inalador'),('inalacao','inalador'),('lata','lata'),('adesivo','adesivo'),('implante','implante'),('kit','kit'),('embalagem','embalagem'),('unidade','unidade')]
def unidade(nome):
    a=ascii(nome)
    m=re.search(r'\(\s*(?:por|com)\s+([^)]*)\)',a)
    alvo=m.group(1) if m else a
    for k,v in UNIDADES:
        if k in alvo: return v
    for k,v in UNIDADES:
        if k in a: return v
    return 'unidade'
def titulo(nome):
    pequenas={'de','da','do','das','dos','e','com','por','para','em','a','o'}
    out=[]
    for i,w in enumerate(nome.lower().split()):
        if re.match(r'^\d',w) or w in ('mg','ml','mcg','g','ui','u','mg/ml','ui/ml','mg/g'): out.append(w.replace('ui','UI') if w.startswith('ui') or w.endswith('ui/ml') else w)
        elif i>0 and w in pequenas: out.append(w)
        elif i==0: out.append(w[:1].upper()+w[1:])
        else: out.append(w)
    s=' '.join(out)
    return re.sub(r'\b(\d+(?:[.,]\d+)?)\s*ui\b',r'\1 UI',s)
lme_idx=[(substancia_tokens(n),numeros(n),n) for n in lme]
itens=[]; cid_idx=defaultdict(lambda:{'nome':'','meds':[]})
for p in sig:
    st=substancia_tokens(p['nome']); nums=numeros(p['nome'])
    cands=[n for (t,ns,n) in lme_idx if t and (t<=st or st<=t) and ns[:len(nums)]==nums[:len(ns)] and ns and nums and ns[0]==nums[0]]
    exibicao = cands[0] if len(cands)==1 else titulo(p['nome'])
    item={
      'codigo':p['codigo'],
      'nomeSigtap':p['nome'],
      'nome':exibicao,
      'nomeOficialLME': cands[0] if len(cands)==1 else None,
      'substancia':' '.join(sorted(st)),
      'unidade':unidade(p['nome']),
      'qtMaxMes':p['qtMaxExecucao'] if p['qtMaxExecucao']!='' else None,
      'idadeMin':p['idadeMin'] if p['idadeMin']!='' else None,
      'idadeMax':p['idadeMax'] if p['idadeMax']!='' else None,
      'sexo':p['sexo'],
      'classe':p['formaOrg'].split(' - ',1)[-1],
      'cids':[c['code'] for c in p['cid']],
    }
    itens.append(item)
    for c in p['cid']:
        cid_idx[c['code']]['nome']=c['name']; cid_idx[c['code']]['meds'].append(p['codigo'])
comp=sig[0]['dtCompetencia']
json.dump({'schemaVersion':1,'competenciaSigtap':comp,'fonte':'SIGTAP/DATASUS, subgrupo 0604 (CEAF)','medicamentos':itens,
           'cids':{k:{'nome':v['nome'],'medicamentos':v['meds']} for k,v in sorted(cid_idx.items())}},
          open(out_path,'w'),ensure_ascii=False,indent=1)
print('medicamentos',len(itens),'cids',len(cid_idx),'com nome oficial LME',sum(1 for i in itens if i['nomeOficialLME']))
from collections import Counter
print(Counter(i['unidade'] for i in itens))
for i in itens:
    if i['codigo'] in ('0604130015','0604540078','0604500130','0604230010','0604390106','0604780052'): print(json.dumps({k:i[k] for k in ('codigo','nome','nomeOficialLME','unidade','qtMaxMes','idadeMin','sexo')},ensure_ascii=False), len(i['cids']))
