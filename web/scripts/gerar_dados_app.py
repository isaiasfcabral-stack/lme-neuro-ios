"""Gera os arquivos de dados do app (dados/*.js) a partir de:
  - base de medicamentos (medicamentos_ceaf.json, gerada por base_meds.py a partir do SIGTAP 0604)
  - catálogo e seções dos PCDTs (catalogo.json, secoes_pcdt.json, cid_para_pcdt.json, med_para_pcdt.json)
  - textos dos PCDTs (pasta txt/), para extrair o Termo de Esclarecimento e Responsabilidade
Uso: gerar_dados_app.py <medicamentos_ceaf.json> <pasta_pcdt> <pasta_saida_dados> <modelo_lme.pdf>
"""
import json, re, sys, os, base64, unicodedata
meds_p, pdir, out, modelo = sys.argv[1:5]
B = json.load(open(meds_p))
cat = json.load(open(f'{pdir}/catalogo.json'))
sec = json.load(open(f'{pdir}/secoes_pcdt.json'))
c2p = json.load(open(f'{pdir}/cid_para_pcdt.json'))
m2p = json.load(open(f'{pdir}/med_para_pcdt.json'))
def a(s): return unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode().lower()
def nome_limpo(n):
    n = re.sub(r'\(\s*por\s+', '(', n, flags=re.I)
    n = re.sub(r'\s+', ' ', n).strip()
    return n[:1].upper() + n[1:]
def cid_fmt(c): return c[:3] + ('.' + c[3:] if len(c) > 3 else '')
# termos de exames/escalas procurados nas seções (exibidos como "citados no PCDT", sempre com o trecho)
TERMOS = [
 ('MEEM', r'\bMEEM\b|mini-?exame do estado mental'), ('CDR', r'\bCDR\b'), ('EDSS', r'\bEDSS\b'), ('UPDRS', r'\bUPDRS\b'),
 ('Hoehn e Yahr', r'hoehn'), ('Escala de Ashworth', r'ashworth'), ('Eletroencefalograma', r'eletroencefalogra|\bEEG\b'),
 ('Ressonância magnética', r'resson[aâ]ncia magn'), ('Tomografia computadorizada', r'tomografia'), ('Eletroneuromiografia', r'eletroneuromiograf|\bENMG\b'),
 ('Hemograma', r'hemograma'), ('Creatinina', r'creatinina'), ('Ureia', r'\bureia\b'), ('TGO/AST e TGP/ALT', r'\bALT\b|\bAST\b|TGO|TGP|aminotransferase'),
 ('TSH', r'\bTSH\b'), ('Glicemia', r'glicemia'), ('Hemoglobina glicada', r'hemoglobina glicada|HbA1c'), ('Perfil lipídico', r'colesterol|lipidograma|triglic'),
 ('Vitamina B12', r'vitamina B12'), ('Vitamina D', r'vitamina D|25-?OH'), ('Cálcio', r'\bc[aá]lcio\b'), ('Fósforo', r'f[oó]sforo'), ('PTH', r'\bPTH\b|paratorm'),
 ('Sódio e potássio', r'\bs[oó]dio\b|pot[aá]ssio'), ('Ferritina', r'ferritina'), ('Saturação de transferrina', r'transferrina'), ('Ácido úrico', r'[aá]cido [uú]rico'),
 ('VHS', r'\bVHS\b|hemossedimenta'), ('Proteína C reativa', r'prote[ií]na C reativa|\bPCR\b'), ('Fator reumatoide', r'fator reumat'), ('Anti-CCP', r'anti-?CCP'), ('FAN', r'\bFAN\b'),
 ('Beta-hCG / teste de gravidez', r'beta-?hcg|teste de gravidez'), ('HBsAg / hepatite B', r'HBsAg|anti-?HBc'), ('Anti-HCV / hepatite C', r'anti-?HCV'), ('Anti-HIV', r'anti-?HIV'),
 ('Sífilis (VDRL)', r'VDRL|s[ií]filis'), ('Tuberculose latente (PPD/IGRA)', r'\bPPD\b|tuberculin|\bIGRA\b|tuberculose latente'), ('Raio X de tórax', r'radiografia de t[oó]rax|raio[- ]?x de t[oó]rax|RX de t[oó]rax'),
 ('Eletrocardiograma', r'eletrocardiogra|\bECG\b'), ('Ecocardiograma', r'ecocardiogra'), ('Espirometria', r'espirometr'), ('Densitometria óssea', r'densitometr'),
 ('Ultrassonografia', r'ultrassonogra|ecografia'), ('Endoscopia / colonoscopia', r'endoscopia|colonoscopia'), ('Biópsia / anatomopatológico', r'bi[oó]psia|anatomopatol|histopatol'),
 ('Exame genético / molecular', r'gen[eé]tic|molecular|mutação|muta[cç][aã]o'), ('Dosagem enzimática', r'atividade enzim|dosagem (da )?enzim'), ('Carga viral', r'carga viral'),
 ('Campimetria', r'campimetr|campo visual'), ('Tonometria / PIO', r'tonometr|press[aã]o intraocular'), ('PASI', r'\bPASI\b'), ('DAS28', r'DAS ?28'), ('BASDAI', r'BASDAI'),
 ('Anticorpo antirreceptor de acetilcolina', r'receptor de acetilcolina'), ('Peso e altura / IMC', r'\bIMC\b|[ií]ndice de massa corp'),
]
TERMOS = [(n, re.compile(p, re.I)) for n, p in TERMOS]
def termos(texto):
    achados = []
    frases = re.split(r'(?<=[.;:])\s+|\n(?=[-•]|\s*\d+\.)', texto)
    for nome, rx in TERMOS:
        for f in frases:
            if rx.search(f):
                achados.append({'termo': nome, 'trecho': re.sub(r'\s+', ' ', f).strip()[:400]}); break
    return achados
def limpar(t):
    t = re.sub(r'\n\s*\d{1,3}\s*\n', '\n', t)       # números de página soltos
    t = re.sub(r'[ \t]+\n', '\n', t); t = re.sub(r'\n{3,}', '\n\n', t)
    return t.strip()
def ter(slug):
    f = f'{pdir}/txt/{slug}.txt'
    if not os.path.exists(f): return None
    raw = open(f).read()
    ms = [m.start() for m in re.finditer(r'TERMO DE ESCLARECIMENTO E RESPONSABILIDADE', raw)]
    if not ms: return None
    ini = ms[-1] if len(ms) > 1 and ms[-1] - ms[0] > 2000 else ms[0]
    trecho = raw[ini: ini + 40000]
    fim = re.search(r'\n\s*(AP[ÊE]NDICE|ANEXO\s+[IVX\d]+|REFER[ÊE]NCIAS|TERMO DE ESCLARECIMENTO E RESPONSABILIDADE)\b', trecho[200:])
    if fim: trecho = trecho[:200 + fim.start()]
    ass = list(re.finditer(r'Assinatura (?:e carimbo )?do m[ée]dico[^\n]*(?:\n(?:\s*\n)*\s*Data:[^\n]*)?', trecho))
    if ass:
        corte = ass[-1].end()
        nota = re.match(r'\s*\n\s*(Nota[^\n]*(?:\n(?!\s*\d+\s*$)[^\n]+){0,5})', trecho[corte:])
        trecho = trecho[:corte] + ('\n' + nota.group(1) if nota else '')
    trecho = re.sub(r'<<<PAGINA \d+>>>', '', trecho)
    trecho = trecho.replace('\uf0b7', '•').replace('\uf0a7', '•').replace('\uf02d', '-')
    trecho = re.sub(r'\n\s*\d{1,3}\s*$', '', limpar(trecho))
    return trecho.strip()
MESES = 'janeiro fevereiro março marco abril maio junho julho agosto setembro outubro novembro dezembro'.split()
SIGLAS = {'SAES','SCTIE','SECTICS','SAS','MS','SVS','SE','GM','SCTIE/MS','SAS/MS'}
def fmt_portaria(p):
    if not p: return None
    out = []
    for i, w in enumerate(re.sub(r'\s+', ' ', p).split(' ')):
        partes = w.split('/')
        if all(x.upper().strip(',') in SIGLAS for x in partes if x): out.append(w.upper())
        elif w.lower() in MESES or w.lower() in ('de', 'do', 'da'): out.append(w.lower())
        elif w.upper() in ('Nº', 'N°', 'NO'): out.append('nº')
        else: out.append(w[:1].upper() + w[1:].lower())
    return ' '.join(out)
usados = set()
for v in c2p.values(): usados |= set(v['pcdts'])
for l in m2p.values(): usados |= set(l[:3])
pcdts = {}
info = {c['slug']: c for c in cat['pcdts']}
for slug in sorted(usados):
    s = sec.get(slug)
    if not s: continue
    secs = {}
    for k in ('inclusao', 'exclusao', 'monitoramento', 'casos_especiais', 'diagnostico'):
        if k in s['secoes']:
            v = s['secoes'][k]
            secs[k] = {'titulo': v['titulo'].title(), 'paginas': v['paginas'], 'texto': limpar(v['texto'])[: 9000 if k != 'diagnostico' else 6000]}
    alvo = ' \n'.join(secs[k]['texto'] for k in ('inclusao', 'diagnostico', 'monitoramento') if k in secs)
    pcdts[slug] = {'titulo': s['titulo'], 'url': s['url'], 'portaria': fmt_portaria(s['portaria']),
                   'temTER': bool(s.get('temTER')), 'ter': ter(slug) if s.get('temTER') else None, 'secoes': secs, 'termos': termos(alvo)}
# Controle especial (Portaria SVS/MS 344/1998, listas da RDC 999/2025): tipo de receita por apresentação
CTL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelo', 'ceaf_controlados.json')))
ANTIPARK = {'amantadina', 'pramipexol', 'rasagilina', 'selegilina', 'entacapona', 'tolcapona', 'triexifenidil', 'biperideno'}
ANTICONV = {'etossuximida', 'gabapentina', 'lamotrigina', 'levetiracetam', 'primidona', 'topiramato', 'vigabatrina', 'clobazam'}
def controle(cod, nome):
    if cod not in CTL: return None
    listas = sorted({l for l, _ in CTL[cod]['listas']}); sub = CTL[cod]['listas'][0][1]
    l = listas[0]; nota = None
    if l in ('C1', 'C5'): rec = 'especial'
    elif l == 'A2' and 'codeina' in a(nome):
        mg = re.search(r'(\d+)\s*mg/ml', a(nome)); conc = float(mg.group(1)) / 10 if mg else 0
        if 'ampola' in a(nome) and conc > 2.5:
            rec = 'notifA'; nota = 'Concentração acima de 2,5%: não se enquadra no adendo da lista A2.'
        else:
            rec = 'especial'; nota = 'Adendo da lista A2: preparações com até 100 mg de codeína por unidade posológica são prescritas em Receita de Controle Especial.'
    elif l.startswith('A'): rec = 'notifA'
    elif l.startswith('B'): rec = 'notifB'
    else: rec = 'notifEspecial'
    sa = a(sub)
    classe = 'antiparkinsoniano' if any(x in sa for x in ANTIPARK) else 'anticonvulsivante' if any(x in sa for x in ANTICONV) else None
    return {'l': l, 'rec': rec, 'sub': sub, 'nota': nota, 'cl': classe}
meds = []
for m in B['medicamentos']:
    pc = []
    for c in m['cids']:
        for p in c2p.get(c, {}).get('pcdts', []):
            if p not in pc and p in pcdts: pc.append(p)
    meds.append({'c': m['codigo'], 'n': nome_limpo(m['nomeOficialLME'] or m['nome']), 'u': m['unidade'], 'max': m['qtMaxMes'],
                 'imin': m['idadeMin'], 'imax': m['idadeMax'], 'sx': m['sexo'], 'cl': m['classe'], 'cids': m['cids'],
                 'pn': [p for p in m2p.get(m['codigo'], []) if p in pcdts][:3], 'ctl': controle(m['codigo'], m['nome'])})
EPONIMOS = ['Alzheimer', 'Parkinson', 'Crohn', 'Gaucher', 'Fabry', 'Wilson', 'Paget', 'Pompe', 'Niemann-Pick', 'Turner', 'Guillain-Barré', 'Hodgkin',
            'Ménière', 'Huntington', 'Behçet', 'Sjögren', 'Addison', 'Cushing', 'Graves', 'Hashimoto', 'Kawasaki', 'Wegener', 'Lennox', 'Down', 'Tourette',
            'Still', 'Raynaud', 'Reiter', 'Kaposi', 'Hunter', 'Hurler', 'Scheie', 'Morquio', 'Maroteaux-Lamy', 'Sly', 'Duchenne', 'Becker', 'Gilles', 'West', 'Willebrand', 'Glanzmann', 'Bechterew', 'Nezelof', 'Wiskott-Aldrich', 'George']
def eponimos(n):
    for e in EPONIMOS:
        n = re.sub(r'\b(de|do|da|von|di)\s+' + re.escape(e.lower()) + r'\b', lambda m: m.group(1) + ' ' + e, n)
    return n
cids = {}
for c, v in B['cids'].items():
    cids[c] = {'f': cid_fmt(c), 'n': eponimos(v['nome']), 'm': v['medicamentos'], 'p': [p for p in c2p.get(c, {}).get('pcdts', []) if p in pcdts]}
os.makedirs(out, exist_ok=True)
def js(nome, var, obj):
    with open(f'{out}/{nome}', 'w') as f:
        f.write(f'/* Gerado por scripts/gerar_dados_app.py — não editar à mão */\nwindow.{var} = ')
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':')); f.write(';\n')
js('medicamentos.js', 'LME_BASE', {'competencia': B['competenciaSigtap'], 'fonte': B['fonte'], 'medicamentos': meds, 'cids': cids})
js('pcdts.js', 'LME_PCDTS', pcdts)
with open(f'{out}/modelo-lme.js', 'w') as f:
    f.write('/* Formulário oficial LME (6 meses) do Ministério da Saúde, em base64 */\nwindow.LME_MODELO_B64 = "')
    f.write(base64.b64encode(open(modelo, 'rb').read()).decode()); f.write('";\n')
print('medicamentos', len(meds), 'cids', len(cids), 'pcdts', len(pcdts), 'com TER', sum(1 for p in pcdts.values() if p['ter']))
for k in ('doenca-de-alzheimer', 'doenca-de-parkinson', 'epilepsia'):
    p = pcdts[k]; print(k, p['portaria'], [t['termo'] for t in p['termos']], (p['ter'] or '')[:160].replace('\n', ' '))
