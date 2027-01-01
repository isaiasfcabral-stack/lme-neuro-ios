/* Atualização mensal da base SIGTAP sem nova versão do app.
   O arquivo publicado muda só quantidade máxima, CIDs aceitos e medicamentos retirados. Medicamento novo NÃO entra por
   aqui: ele precisa da classificação da receita (Portaria 344/1998), conferida a cada versão do app. */
(function (g) {
  'use strict';
  const URL_BASE = 'https://isaiasfcabral-stack.github.io/sigtap-dados/lme/base.json', CHAVE = 'lme.base.v1';
  const fmtCid = c => (c.length > 3 ? c.slice(0, 3) + '.' + c.slice(3) : c);

  /* Devolve a mensagem do problema, ou null se o arquivo serve para esta base. */
  function problema(n, base) {
    if (!n || n.v !== 1 || !/^20\d{2}(0[1-9]|1[0-2])$/.test(n.competencia || '') || !n.itens || !n.cids) return 'Arquivo de atualização inválido.';
    for (const [c, x] of Object.entries(n.itens)) {
      if (!/^0604\d{6}$/.test(c) || !Array.isArray(x) || !(x[0] === null || (Number.isInteger(x[0]) && x[0] > 0)) || !Array.isArray(x[1]) || !x[1].length || !x[1].every(k => /^[A-Z]\d{2}[0-9X]?$/.test(k) && typeof n.cids[k] === 'string')) return 'Arquivo de atualização inválido.';
    }
    const ficam = base.medicamentos.filter(m => n.itens[m.c]).length;
    if (ficam < base.medicamentos.length * .8) return 'A atualização retira medicamentos demais e foi recusada.';
    return null;
  }
  function aplicar(base, n) {
    if (problema(n, base) || n.competencia <= base.competencia) return null;
    const conhecidos = new Set(base.medicamentos.map(m => m.c));
    const meds = base.medicamentos.filter(m => n.itens[m.c]).map(m => ({ ...m, max: n.itens[m.c][0], cids: n.itens[m.c][1].slice() }));
    const cids = {};
    for (const m of meds) for (const k of m.cids) {
      const x = cids[k] = cids[k] || { ...(base.cids[k] || { f: fmtCid(k), n: n.cids[k] }), m: [], p: ((base.cids[k] || {}).p || []).slice() };
      x.m.push(m.c);
      if (!base.cids[k]) for (const p of m.pn || []) if (!x.p.includes(p)) x.p.push(p);
    }
    return { base: { ...base, competencia: n.competencia, medicamentos: meds, cids }, novos: Object.keys(n.itens).filter(c => !conhecidos.has(c)).length, retirados: base.medicamentos.length - meds.length };
  }
  function carregar(base) {
    try { const n = JSON.parse(g.localStorage.getItem(CHAVE) || 'null'); const r = n && aplicar(base, n); return r ? r.base : base; } catch (e) { return base; }
  }
  async function verificar(embutida, atual) {
    let n;
    try { const r = await fetch(URL_BASE, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; n = await r.json(); }
    catch (e) { return { ok: false, msg: 'Não foi possível verificar agora. Confira a internet e tente mais tarde.' }; }
    const p = problema(n, embutida); if (p) return { ok: false, msg: p };
    if (n.competencia <= atual.competencia) return { ok: true, igual: true, msg: 'A base já é a mais recente.' };
    const r = aplicar(embutida, n);
    try { g.localStorage.setItem(CHAVE, JSON.stringify(n)); } catch (e) { return { ok: false, msg: 'O armazenamento do aparelho está cheio.' }; }
    return { ok: true, igual: false, novos: r.novos, retirados: r.retirados, competencia: n.competencia };
  }
  const M = { problema, aplicar, carregar, verificar, CHAVE };
  if (typeof module === 'object' && module.exports) module.exports = M; else g.LMEBaseSigtap = M;
})(typeof window !== 'undefined' ? window : globalThis);
