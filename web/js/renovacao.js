/* Renovações: até quando cada LME emitido cobre o tratamento e quando avisar. Só funções puras, testadas em node. */
(function (g) {
  'use strict';
  const DIA = 86400000;
  const meiaNoite = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  /* 31/08 + 6 meses = 28/02: o dia é limitado ao último do mês de destino. */
  function somarMeses(d, n) {
    const alvo = new Date(d.getFullYear(), d.getMonth() + n, 1), ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
    return new Date(alvo.getFullYear(), alvo.getMonth(), Math.min(d.getDate(), ultimo));
  }
  function inicio(guia) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(guia.dataEmissao || ''); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : meiaNoite(new Date(guia.emitidaEm)); }
  /* Guia sem data com 2 ou 3 conjuntos cobre períodos seguidos; a data é sempre estimada nesse caso. */
  const fim = guia => somarMeses(inicio(guia), (+guia.snap.meses || 6) * (guia.semData ? Math.max(1, +guia.vias || 1) : 1));
  const dias = (a, b) => Math.round((meiaNoite(a) - meiaNoite(b)) / DIA);

  /* Uma linha por paciente e diagnóstico: vale a guia mais recente. */
  function ativas(guias) {
    const por = new Map();
    for (const x of guias) {
      const k = `${x.pacienteId}|${x.snap.cid}`, a = por.get(k);
      if (!a || String(x.emitidaEm) >= String(a.emitidaEm)) por.set(k, x);
    }
    return [...por.values()].filter(x => !x.semRenovacao);
  }
  function painel(guias, hoje = new Date(), antes = 30, depois = 90) {
    return ativas(guias).map(x => ({ guia: x, fim: fim(x), faltam: dias(fim(x), hoje), estimada: !!x.semData }))
      .filter(x => x.faltam <= antes && x.faltam >= -depois).sort((a, b) => a.fim - b.fim);
  }
  /* Um aviso por dia, sem nome de paciente: o texto aparece na tela bloqueada. O iOS guarda no máximo 64. */
  function avisos(guias, diasAntes, agora = new Date()) {
    if (!diasAntes) return [];
    const por = new Map();
    for (const x of ativas(guias)) {
      const f = fim(x), q = new Date(f.getFullYear(), f.getMonth(), f.getDate() - diasAntes, 9, 0, 0);
      if (q > agora) por.set(q.getTime(), (por.get(q.getTime()) || 0) + 1);
    }
    return [...por.entries()].sort((a, b) => a[0] - b[0]).slice(0, 50).map(([t, n], i) => ({
      id: 7000 + i, title: 'LME para renovar', body: `${n === 1 ? '1 LME termina' : n + ' LMEs terminam'} em ${diasAntes} dias. Abra o app para ver quem é.`, schedule: { at: new Date(t) }
    }));
  }
  /* Guia da versão 1.0 não tem os campos da folha do paciente: ao renovar, vale o ajuste atual do médico. */
  const completar = (snap, incluirRelacao) => ({ incluirRelacao, levar: {}, levarOutros: '', ...snap });
  const plugin = () => { const C = g.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.LocalNotifications) || null; };
  /* Refaz a agenda inteira: cancela os avisos deste app e marca os atuais. Devolve 'ok', 'negado' ou 'indisponivel'. */
  async function agendar(guias, diasAntes, pedir) {
    const p = plugin(); if (!p) return 'indisponivel';
    try {
      const pend = ((await p.getPending()).notifications || []).filter(n => n.id >= 7000 && n.id < 7100).map(n => ({ id: n.id }));
      if (pend.length) await p.cancel({ notifications: pend });
      if (!diasAntes) return 'ok';
      let perm = (await p.checkPermissions()).display;
      if (perm !== 'granted' && pedir) perm = (await p.requestPermissions()).display;
      if (perm !== 'granted') return 'negado';
      const l = avisos(guias, diasAntes); if (l.length) await p.schedule({ notifications: l });
      return 'ok';
    } catch (e) { return 'indisponivel'; }
  }
  const M = { somarMeses, fim, ativas, painel, avisos, completar, agendar };
  if (typeof module === 'object' && module.exports) module.exports = M; else g.LMERenovacao = M;
})(typeof window !== 'undefined' ? window : globalThis);
