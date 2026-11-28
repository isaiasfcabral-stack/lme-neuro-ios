"""Preenchedor de referência do LME oficial (6 meses). Uso: preencher_lme.py modelo.pdf campos.json dados.json saida.pdf"""
import json, sys, pymupdf
modelo, campos_p, dados_p, saida = sys.argv[1:5]
C = json.load(open(campos_p))['campos']; R = json.load(open(campos_p))['remover']; D = json.load(open(dados_p))
doc = pymupdf.open(modelo); pg = doc[0]
texto, radio, mostrar, ocultar = {}, {}, set(), set()
def t(chave, valor):
    if valor not in (None, ''): texto[C[chave]['pdf']] = str(valor)
for k in ('1_cnes','2_estabelecimento','3_paciente_nome','4_mae_nome','5_peso_kg','6_altura_cm','9_cid','10_diagnostico','11_anamnese','14_medico_nome','15_medico_cns','16_data','22_email'):
    t(k, D.get(k))
for i, med in enumerate(D.get('medicamentos', [])[:6]):
    texto[C['7_medicamentos']['pdf'][i]] = med['nome']
    for m, q in enumerate(med['quantidades'][:6]):
        if q not in (None, ''): texto[C['8_quantidades']['grade'][i][m]] = str(q)
def r(chave, valor, extra=None):
    c = C[chave]; radio[c['pdf']] = c['estados'][valor]
    for sub in (extra or []):
        s = c[sub]
        if s.get('mostrarQuando') == valor:
            mostrar.add(s['pdf']); texto[s['pdf']] = D.get(chave + '_' + sub, '')
            if 'ocultar' in s: ocultar.add(s['ocultar'])
r('12_tratamento_previo', D['12_tratamento_previo'], ['relato'])
r('13_incapaz', D['13_incapaz'], ['responsavel'])
r('18_preenchido_por', D['18_preenchido_por'], ['outroNome', 'outroCpf'])
r('19_raca_cor', D['19_raca_cor'], ['etnia'])
if D.get('21_documento'): r('21_documento', D['21_documento'], ['cpf', 'cns'])
for i, tel in enumerate(D.get('20_telefones', [])[:2]): texto[C['20_telefones']['pdf'][i]] = tel
for w in list(pg.widgets()):
    n = w.field_name
    if n in R: pg.delete_widget(w); continue
    if n in ocultar: w.field_display = pymupdf.PDF_FIELD_IS_HIDDEN if hasattr(pymupdf,'PDF_FIELD_IS_HIDDEN') else 1; w.update(); continue
    if n in mostrar: w.field_display = 0
    if n in texto: w.field_value = texto[n]; w.update()
    elif n in radio and str(w.on_state()) == radio[n]: w.field_value = w.on_state(); w.update()
    elif n in mostrar: w.update()
if D.get('achatar', True): doc.bake()
doc.save(saida, garbage=3, deflate=True)
print('ok', saida)
