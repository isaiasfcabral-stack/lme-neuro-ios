const test = require('node:test'), assert = require('node:assert');
const R = require('../web/js/renovacao.js'), BS = require('../web/js/base-sigtap.js'), BK = require('../web/js/backup.js'), N = require('../web/js/nativo.js');
global.window = global; for (const f of ['medicamentos', 'pcdts', 'curados', 'instrumentos']) require('../web/dados/' + f + '.js');
const g = (id, pac, cid, data, meses, x = {}) => { const [d, m, a] = data.split('/'); return { id, pacienteId: pac, dataEmissao: data, emitidaEm: `${a}-${m}-${d}T12:00:00Z`, snap: { cid, meses }, ...x }; };
const br = d => [d.getDate(), d.getMonth() + 1, d.getFullYear()].join('/');

test('fim da cobertura: fim de mês, virada de ano e conjuntos sem data', () => {
  assert.strictEqual(br(R.fim(g(1, 'a', 'G301', '31/08/2026', 6))), '28/2/2027');
  assert.strictEqual(br(R.fim(g(1, 'a', 'G301', '10/07/2026', 6))), '10/1/2027');
  assert.strictEqual(br(R.fim(g(1, 'a', 'G301', '10/07/2026', 6, { semData: true, vias: 2 }))), '10/7/2027');
});
test('painel: só a guia mais recente de cada paciente e diagnóstico, dentro da janela', () => {
  const hoje = new Date(2027, 0, 1);
  const l = R.painel([g(1, 'a', 'G301', '10/01/2026', 6), g(2, 'a', 'G301', '10/07/2026', 6), g(3, 'b', 'G35', '20/06/2026', 6), g(4, 'c', 'G35', '20/12/2026', 6), g(5, 'd', 'G20', '05/07/2026', 6, { semRenovacao: true })], hoje);
  assert.deepStrictEqual(l.map(x => [x.guia.id, x.faltam]), [[3, -12], [2, 9]]);
});
test('avisos: agrupados por dia, só no futuro, sem nome de paciente', () => {
  const a = R.avisos([g(1, 'a', 'G301', '10/12/2026', 6), g(2, 'b', 'G35', '10/12/2026', 6), g(3, 'c', 'G35', '10/07/2026', 6)], 15, new Date(2027, 0, 1));
  assert.strictEqual(a.length, 1); assert.match(a[0].body, /^2 LMEs terminam em 15 dias/); assert.strictEqual(br(a[0].schedule.at), '26/5/2027');
  assert.deepStrictEqual(R.avisos([g(1, 'a', 'G301', '10/12/2026', 6)], 0), []);
});
const novo = mexe => { const B = LME_BASE, n = { v: 1, competencia: '202701', itens: Object.fromEntries(B.medicamentos.map(m => [m.c, [m.max || null, m.cids.slice()]])), cids: Object.fromEntries(Object.entries(B.cids).map(([k, v]) => [k, v.n])) }; mexe(n); return n; };
test('base SIGTAP: aplica máximo, CID novo e retirada; medicamento novo fica de fora', () => {
  const [a, b] = LME_BASE.medicamentos;
  const r = BS.aplicar(LME_BASE, novo(n => { n.itens[a.c][0] = 999; n.itens[a.c][1].push('Z999'); n.cids.Z999 = 'CID de teste'; delete n.itens[b.c]; n.itens['0604999999'] = [1, ['Z999']]; }));
  assert.strictEqual(r.novos, 1); assert.strictEqual(r.retirados, 1); assert.strictEqual(r.base.medicamentos.find(m => m.c === a.c).max, 999);
  assert.ok(!r.base.medicamentos.some(m => m.c === '0604999999' || m.c === b.c));
  assert.deepStrictEqual(r.base.cids.Z999, { f: 'Z99.9', n: 'CID de teste', m: [a.c], p: a.pn }); assert.strictEqual(LME_BASE.cids.Z999, undefined);
});
test('base SIGTAP: recusa arquivo antigo, estranho ou que retira demais', () => {
  assert.strictEqual(BS.aplicar(LME_BASE, novo(n => { n.competencia = '202611'; })), null);
  for (const m of [n => { n.v = 2; }, n => { n.itens[Object.keys(n.itens)[0]][0] = '<b>'; }, n => { n.itens = {}; }, n => { delete n.cids[LME_BASE.medicamentos[0].cids[0]]; }]) assert.ok(BS.problema(novo(m), LME_BASE));
});
test('base embutida: todo CID e medicamento se correspondem', () => {
  for (const m of LME_BASE.medicamentos) for (const c of m.cids) assert.ok(LME_BASE.cids[c].m.includes(m.c), m.n);
});
const st = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
test('backup: ida e volta, senha errada e arquivo de outro app não alteram nada', async () => {
  const K = ['lme.guias.v2', 'lme.pacientes.v2'], de = st({ 'lme.guias.v2': JSON.stringify([{ id: 1, snap: { meds: [], paciente: {} } }]), 'lme.pacientes.v2': '{"a":{"nome":"José"}}' });
  const b = await BK.exportar(K, 'senha-forte', de); assert.ok(!new TextDecoder().decode(b).includes('José'));
  const para = st({ 'lme.guias.v2': '[]' });
  await assert.rejects(BK.restaurar(K, b, 'errada', para), /Senha incorreta/); assert.strictEqual(para.getItem('lme.guias.v2'), '[]');
  await assert.rejects(BK.restaurar(K, new TextEncoder().encode('{"app":"consentimento","v":1}'), 'x', para), /não é um backup/);
  assert.deepStrictEqual(await BK.restaurar(K, b, 'senha-forte', para), { guias: 1, pacientes: 1 }); assert.strictEqual(para.getItem('lme.pacientes.v2'), de.getItem('lme.pacientes.v2'));
});
// A frase da EDSS (p. 29) foi conferida no PDF do PCDT; o trecho não está na seção extraída.
test('conteúdo estruturado: PCDT existe, citações literais estão no texto e as substâncias existem na base', () => {
  const limpo = s => s.replace(/[\s\uf0b7]+/g, ' ').replace(/(\p{L})- (?=\p{Ll})/gu, '$1-').trim(); // o PDF quebra "Deve- se" na linha
  for (const [k, c] of Object.entries(LME_CURADOS)) {
    assert.ok(LME_PCDTS[k], k); const texto = limpo(Object.values(LME_PCDTS[k].secoes).map(x => x.texto).join(' ')), ids = new Set(c.perguntas.map(p => p.id));
    for (const a of c.anamnese) for (const m of a.texto.matchAll(/\{(\w+)/g)) assert.ok(ids.has(m[1]), k + ' ' + m[1]);
    const meds = LME_BASE.medicamentos.filter(m => m.pn.includes(k)).map(m => m.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
    for (const s of Object.values(c.substancias)) assert.ok(meds.some(n => n.includes(s)), k + ' ' + s);
    if (k !== 'doenca-de-alzheimer') for (const x of c.checklist) for (const q of x.fonte.matchAll(/"([^"]+)"/g)) for (const parte of q[1].split('; ')) if (!/^A EDSS devidamente/.test(parte)) assert.ok(texto.includes(limpo(parte).replace(/[.,]$/, '')), k + ': ' + parte);
  }
});
test('escalas novas: registro e critério', () => {
  const { I, REGRAS } = LME_INSTRUMENTOS, c = r => REGRAS['esclerose-lateral-amiotrofica'][0].criterio(I.escorial.calcular(r)).status;
  assert.deepStrictEqual([c({ cat: 'definitiva' }), c({ cat: 'provavelLab' }), c({ cat: 'possivel' }), c({ cat: 'suspeita' }), c({ cat: 'suspeita', especial: '1' })], ['atende', 'atende', 'fora', 'fora', 'atende']);
  assert.strictEqual(I.mgfa.calcular({}), null); assert.strictEqual(I.mgfa.calcular({ classe: 'IIb' }).texto, 'MGFA classe IIb');
  assert.strictEqual(I.dpocSintomas.calcular({ mmrc: '2', cat: '18' }).texto, 'mMRC 2 · CAT 18/40');
});
test('pedido de avaliação só nos marcos', () => assert.deepStrictEqual([1, 3, 4, 15, 40].filter(N.devePedir), [3, 15, 40]));
test('renovar guia da versão 1.0: a folha do paciente entra conforme o ajuste; escolha já feita é mantida', () => {
  const antiga = { cid: 'G301', meses: 6 };
  assert.deepStrictEqual(R.completar(antiga, true), { incluirRelacao: true, levar: {}, levarOutros: '', cid: 'G301', meses: 6 });
  assert.strictEqual(R.completar(antiga, false).incluirRelacao, false);
  assert.strictEqual(R.completar({ incluirRelacao: false }, true).incluirRelacao, false);
  assert.deepStrictEqual(antiga, { cid: 'G301', meses: 6 });
});
