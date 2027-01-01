/* LME Pronto — guia do Componente Especializado (LME + receituário) em um único formulário.
   Funciona offline. Os dados ficam somente neste aparelho. */
(function () {
  'use strict';
  const BASE_APP = window.LME_BASE, REN = window.LMERenovacao, NAT = window.LMENativo;
  const B = window.LMEBaseSigtap.carregar(BASE_APP), P = window.LME_PCDTS, CUR = window.LME_CURADOS || {}, INS = window.LME_INSTRUMENTOS || { I: {}, REGRAS: {} };
  const MED = Object.fromEntries(B.medicamentos.map(m => [m.c, m]));
  const $app = document.getElementById('app');

  /* ================= utilidades ================= */
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const so = s => String(s || '').replace(/\D/g, '');
  const dataBr = d => [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n, i) => String(n).padStart(i < 2 ? 2 : 4, '0')).join('/');
  const hoje = () => dataBr(new Date());
  const isoParaBr = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (s || ''); };
  const cidFmt = c => c ? (c.length > 3 ? c.slice(0, 3) + '.' + c.slice(3) : c) : '';
  const copia = o => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const store = {
    ler(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    apagar(k) { try { localStorage.removeItem(k); } catch (e) { /* indisponível */ } }
  };
  const K = { perfil: 'lme.perfil.v2', ajustes: 'lme.ajustes.v2', rascunho: 'lme.rascunho.v2', pacientes: 'lme.pacientes.v2', guias: 'lme.guias.v2', modelos: 'lme.modelos.v2', posologias: 'lme.posologias.v2', modelosLme: 'lme.modelosLme.v1' };
  function cpfValido(v) {
    const c = so(v); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
    for (const t of [9, 10]) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if ((s * 10) % 11 % 10 !== +c[t]) return false; }
    return true;
  }
  function cnsValido(v) { const c = so(v); if (c.length !== 15 || !/^[1-2789]/.test(c)) return false; let s = 0; for (let i = 0; i < 15; i++) s += +c[i] * (15 - i); return s % 11 === 0; }
  const mascaras = {
    cpf: v => so(v).slice(0, 11).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'),
    cns: v => so(v).slice(0, 15).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{4})(\d)/, '$1.$2.$3').replace(/^(\d{3})\.(\d{4})\.(\d{4})(\d)/, '$1.$2.$3.$4'),
    tel: v => { const d = so(v).slice(0, 11); if (d.length <= 2) return d; if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`; if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`; return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; },
    cnes: v => so(v).slice(0, 7), int3: v => so(v).slice(0, 3), qtd: v => so(v).slice(0, 4), meem: v => so(v).slice(0, 2)
  };
  // Confirmação em dois toques (confirm() não funciona em todos os ambientes)
  function confirmar(el, msg) {
    if (el.dataset.armado === '1') return true;
    el.dataset.armado = '1'; const orig = el.textContent; el.textContent = msg; el.classList.add('confirmar');
    setTimeout(() => { if (el.isConnected) { el.dataset.armado = ''; el.textContent = orig; el.classList.remove('confirmar'); } }, 4000);
    return false;
  }
  const downloadsP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); }

  /* ================= estado ================= */
  const perfilPadrao = { nome: '', crm: '', uf: '', rqe: '', especialidade: '', endereco: '', cidade: '', ufEndereco: '', telefone: '', cns: '', estabelecimentos: [{ cnes: '', nome: '' }], estabAtual: 0 };
  const ajustesPadrao = { diasMes: 30, mesesPadrao: 6, incluirTer: true, incluirRelacao: true, avisoDias: 0, trava: true };
  let perfil = Object.assign({}, perfilPadrao, store.ler(K.perfil, {}));
  let ajustes = Object.assign({}, ajustesPadrao, store.ler(K.ajustes, {}));
  let pacientes = store.ler(K.pacientes, {});
  let guias = store.ler(K.guias, []);
  let modelos = store.ler(K.modelos, { cid: {}, med: {} });
  let posologias = store.ler(K.posologias, {});
  // Modelos de LME: guia emitida salva sem o paciente (CID, medicamentos, posologia, meses e informações clínicas).
  let modelosLme = store.ler(K.modelosLme, []);
  guias.forEach(g => g.snap.meds.forEach(it => { if (!MED[it.c] && it.info) MED[it.c] = it.info; }));
  const pacienteVazio = () => ({ nome: '', mae: '', peso: '', altura: '', endereco: '', docTipo: 'cpf', doc: '', raca: '', etnia: '', tel1: '', tel2: '', email: '', incapaz: 'nao', responsavel: '', preenchidoPor: 'medico', outroNome: '', outroCpf: '' });
  const novaGuia = () => ({ id: uid(), pacienteId: null, paciente: pacienteVazio(), cid: null, meds: [], meses: ajustes.mesesPadrao, clinica: { diagnostico: '', anamnese: '', autoTexto: '', tratPrevio: '', tratRelato: '', respostas: {} }, instrumentos: {}, semData: false, vias: 1, incluirTer: ajustes.incluirTer, incluirRelacao: ajustes.incluirRelacao, levar: {}, levarOutros: '' });
  const descModelo = m => [cidFmt(m.snap.cid), m.snap.meds.map(i => (MED[i.c] || i.info || { n: '' }).n.split(' (')[0]).join(', ')].filter(Boolean).join(' · ');
  function nomeModeloPadrao() {
    const cid = R.cid && B.cids[R.cid];
    return [R.meds.map(i => MED[i.c].n.split(' (')[0]).join(' + '), cid ? cid.n.split(/[,(]/)[0].trim() : ''].filter(Boolean).join(' – ').slice(0, 80);
  }
  function salvarModeloLme(nome) {
    const snap = copia(R); ['id', 'pacienteId', 'paciente', 'instrumentos', 'semData', 'levarOutros'].forEach(k => delete snap[k]);
    const m = { id: uid(), nome: (nome || '').trim() || nomeModeloPadrao(), criadoEm: new Date().toISOString(), usadoEm: null, origem: R.id, snap };
    modelosLme = modelosLme.filter(x => x.origem !== R.id); modelosLme.unshift(m); store.gravar(K.modelosLme, modelosLme); return m;
  }
  function usarModeloLme(id) {
    const m = modelosLme.find(x => x.id === id); if (!m) return;
    const snap = copia(m.snap), antes = snap.meds.length;
    snap.meds = snap.meds.filter(it => MED[it.c]);
    // Se o médico já digitou o paciente na guia vazia, ele continua lá.
    const pac = tela === 'guia' && R && R.paciente.nome.trim() ? { paciente: R.paciente, pacienteId: R.pacienteId } : { paciente: pacienteVazio(), pacienteId: null };
    R = Object.assign(novaGuia(), snap, { id: uid(), instrumentos: {}, semData: false }, pac);
    m.usadoEm = new Date().toISOString(); store.gravar(K.modelosLme, modelosLme);
    salvar(); historico = ['inicio']; ir('guia', false);
    toast(snap.meds.length < antes ? 'Modelo carregado, mas um medicamento saiu do SIGTAP: confira os medicamentos.' : 'Modelo carregado. Preencha o paciente e confira a posologia e as informações clínicas.');
    setTimeout(() => { const n = document.querySelector('[data-bind="paciente.nome"]'); if (n) n.focus(); }, 50);
  }
  const ordenarModelos = () => modelosLme.slice().sort((a, b) => (b.usadoEm || b.criadoEm).localeCompare(a.usadoEm || a.criadoEm));
  const linhaModelo = (m, comRemover) => `<div class="item modelo-linha"><button class="corpo modelo-usar" data-acao="usarModeloLme" data-mid="${esc(m.id)}"><span class="t">${esc(m.nome)}</span><span class="s">${esc(descModelo(m))}</span></button>${comRemover ? `<button class="link perigo-txt" data-acao="removerModelo" data-mid="${esc(m.id)}">Remover</button>` : '<span class="seta"></span>'}</div>`;
  let R = store.ler(K.rascunho, null);
  // A atualização mensal pode retirar um CID ou um medicamento que estava na guia em andamento.
  if (R) { R = REN.completar(R, ajustes.incluirRelacao); if (R.cid && !B.cids[R.cid]) R.cid = null; R.meds = (R.meds || []).filter(it => MED[it.c]); }
  let tela = 'inicio', historico = [], ui = { buscaCnes: '', buscaPac: '', buscaCid: '', modoDiag: 'cid', medAberto: null, buscaMed: '', dadosAbertos: false, pacienteVer: null, pdf: null, pdfNome: '' };
  const salvar = () => { if (R) store.gravar(K.rascunho, R); };
  let tSalvar; const salvarDepois = () => { clearTimeout(tSalvar); tSalvar = setTimeout(salvar, 250); };
  const pegar = (o, cam) => cam.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const por = (o, cam, v) => { const ks = cam.split('.'); const u = ks.pop(); const alvo = ks.reduce((x, k) => (x[k] = x[k] || {}), o); alvo[u] = v; };
  function setar(cam, v) {
    const [r, ...resto] = cam.split('.');
    if (r === 'perfil') { por(perfil, resto.join('.'), v); store.gravar(K.perfil, perfil); }
    else if (r === 'ajustes') { por(ajustes, resto.join('.'), v); store.gravar(K.ajustes, ajustes); }
    else { por(R, cam, v); salvarDepois(); }
  }
  const ler = cam => { const [r, ...resto] = cam.split('.'); return r === 'perfil' ? pegar(perfil, resto.join('.')) : r === 'ajustes' ? pegar(ajustes, resto.join('.')) : pegar(R, cam); };
  function faltasPerfil() {
    const f = [], est = perfil.estabelecimentos[perfil.estabAtual] || {};
    if (!perfil.nome.trim()) f.push('nome completo');
    if (!so(perfil.crm)) f.push('CRM');
    if (perfil.uf.trim().length !== 2) f.push('UF do CRM (2 letras)');
    if (!so(perfil.cns)) f.push('CNS do médico'); else if (!cnsValido(perfil.cns)) f.push('CNS do médico (número inválido)');
    if (!perfil.endereco.trim()) f.push('endereço do consultório');
    if (so(est.cnes).length !== 7) f.push('CNES (7 dígitos)');
    return f;
  }
  const perfilOk = () => faltasPerfil().length === 0;
  /* Lê para o estado o que está nos campos da tela. O preenchimento automático do iOS pode
     preencher campos sem disparar 'input'; sem isso, o botão Concluído ficava preso. */
  function sincronizarCampos() {
    document.querySelectorAll('input[data-bind], textarea[data-bind], select[data-bind]').forEach(el => {
      let v = el.value; if (el.dataset.mascara && mascaras[el.dataset.mascara]) v = mascaras[el.dataset.mascara](v);
      if (String(ler(el.dataset.bind) ?? '') !== v) { el.value = v; setar(el.dataset.bind, v); }
    });
  }

  /* ================= domínio: medicamentos e posologia ================= */
  const pcdtsDoCid = cid => (cid && B.cids[cid] ? B.cids[cid].p : []);
  function pcdtPrincipal() {
    const pc = pcdtsDoCid(R.cid); if (pc.length) return pc[0];
    for (const it of R.meds) { const m = MED[it.c]; if (m && m.pn && m.pn.length) return m.pn[0]; }
    return null;
  }
  const medsDoCid = cid => (B.cids[cid] ? B.cids[cid].m.map(c => MED[c]).filter(Boolean) : []);
  function forma(m) {
    const n = norm(m.n);
    if (/oftalm|colirio/.test(n)) return 'oftalmica';
    if (/inalat|inalac|aerossol|po inal/.test(n) || m.u === 'inalador' || m.u === 'frasco aerossol') return 'inalatoria';
    if (/pomada|creme|gel\b|locao/.test(n) || m.u === 'bisnaga') return 'topica';
    if (m.u === 'adesivo') return 'transdermica';
    if (/solucao oral|suspensao oral|xarope|gotas|po para solucao oral/.test(n)) return 'liquido_oral';
    if (['comprimido', 'cápsula', 'drágea', 'sachê'].includes(m.u)) return 'oral_unidade';
    if (['seringa preenchida', 'caneta', 'frasco-ampola', 'ampola', 'tubete'].includes(m.u) || /injet/.test(n)) return 'injetavel';
    return 'outro';
  }
  const volumeFrasco = m => { const x = /frasco (?:de|com) (\d+(?:[.,]\d+)?)\s*ml/i.exec(m.n); return x ? parseFloat(x[1].replace(',', '.')) : null; };
  const FREQ = [
    ['1d', '1 vez ao dia', 1], ['2d', '2 vezes ao dia', 2], ['3d', '3 vezes ao dia', 3], ['4d', '4 vezes ao dia', 4],
    ['1s', '1 vez por semana', 1 / 7], ['2s', '2 vezes por semana', 2 / 7], ['3s', '3 vezes por semana', 3 / 7],
    ['14d', 'a cada 14 dias', 1 / 14], ['21d', 'a cada 21 dias', 1 / 21], ['28d', 'a cada 28 dias', 1 / 28],
    ['1m', '1 vez por mês', 'm1'], ['2m', 'a cada 2 meses', 'm2'], ['3m', 'a cada 3 meses', 'm3'], ['6m', 'a cada 6 meses', 'm6']
  ];
  const FREQ_MAP = Object.fromEntries(FREQ.map(f => [f[0], f]));
  const VIAS = { oral: 'oral', sublingual: 'sublingual', subcutanea: 'subcutânea', intramuscular: 'intramuscular', intravenosa: 'intravenosa', transdermica: 'transdérmica', inalatoria: 'inalatória', oftalmica: 'oftálmica', topica: 'tópica', nasal: 'nasal' };
  function viaPadrao(m) { const f = forma(m); return { oral_unidade: 'oral', liquido_oral: 'oral', transdermica: 'transdermica', inalatoria: 'inalatoria', oftalmica: 'oftalmica', topica: 'topica', injetavel: '' }[f] ?? ''; }
  function calculavel(m) { const f = forma(m); return f === 'oral_unidade' || f === 'transdermica' || f === 'injetavel' || (f === 'liquido_oral' && !!volumeFrasco(m)); }
  function novoItem(c) {
    const m = MED[c]; const salvas = posologias[c] || [];
    const base = salvas[0] ? copia(salvas[0]) : { dose: forma(m) === 'liquido_oral' ? '5' : '1', freq: '1d', via: viaPadrao(m) };
    const it = Object.assign({ c, manual: !calculavel(m), quantidades: [] }, base);
    if (it.manual) it.quantidades = Array(6).fill('1');
    return it;
  }
  const fmtNum = n => String(+(+n).toFixed(2)).replace('.', ',');
  function unidadeTexto(m, n) {
    const f = forma(m); const u = f === 'liquido_oral' ? 'frasco' : m.u;
    const pl = { 'comprimido': 'comprimidos', 'cápsula': 'cápsulas', 'drágea': 'drágeas', 'sachê': 'sachês', 'adesivo': 'adesivos', 'seringa preenchida': 'seringas preenchidas', 'caneta': 'canetas', 'frasco-ampola': 'frascos-ampola', 'ampola': 'ampolas', 'tubete': 'tubetes', 'frasco': 'frascos', 'bisnaga': 'bisnagas', 'inalador': 'inaladores', 'frasco aerossol': 'frascos aerossol', 'embalagem': 'embalagens', 'unidade': 'unidades' };
    return n === 1 ? u : (pl[u] || u + 's');
  }
  const feminino = m => /^(cápsula|drágea|seringa|caneta|ampola|bisnaga|embalagem|unidade)/.test(forma(m) === 'liquido_oral' ? 'frasco' : m.u);
  function quantidades(it) {
    const m = MED[it.c], n = R.meses;
    if (it.manual) return Array.from({ length: n }, (_, i) => it.quantidades[i] == null ? '' : String(it.quantidades[i]));
    const f = FREQ_MAP[it.freq]; const dose = parseFloat(String(it.dose).replace(',', '.'));
    if (!f || !(dose > 0)) return Array(n).fill('');
    if (typeof f[2] === 'string') { const k = +f[2].slice(1); return Array.from({ length: n }, (_, i) => i % k === 0 ? String(Math.ceil(dose - 1e-9)) : '0'); }
    const dias = +ajustes.diasMes || 30;
    let unid = dose * f[2] * dias;
    if (forma(m) === 'liquido_oral') unid = unid / volumeFrasco(m);
    return Array(n).fill(String(Math.ceil(unid - 1e-9)));
  }
  function textoPosologia(it) {
    const m = MED[it.c], f = forma(m), fr = FREQ_MAP[it.freq] ? FREQ_MAP[it.freq][1] : '';
    const dose = fmtNum(it.dose || 1), d1 = parseFloat(String(it.dose).replace(',', '.')) === 1 || dose === '0,5';
    const via = it.via ? VIAS[it.via] : '';
    const uni = (sing, plur) => d1 ? sing : plur;
    switch (f) {
      case 'oral_unidade': return `Tomar ${dose} ${uni(m.u, unidadeTexto(m, 2))} por via ${via || 'oral'}, ${fr}.`;
      case 'liquido_oral': return `Tomar ${dose} mL por via oral, ${fr}.`;
      case 'transdermica': return `Aplicar ${dose} ${uni('adesivo transdérmico', 'adesivos transdérmicos')} na pele, ${fr}, trocando o local de aplicação.`;
      case 'injetavel': return `Aplicar ${dose} ${uni(m.u, unidadeTexto(m, 2))}${via ? ' por via ' + via : ''}, ${fr}.`;
      case 'inalatoria': return `Inalar ${dose} ${uni('dose', 'doses')} por via inalatória, ${fr}.`;
      case 'oftalmica': return `Instilar ${dose} ${uni('gota', 'gotas')} no(s) olho(s) indicado(s), ${fr}.`;
      case 'topica': return `Aplicar camada fina na área afetada, ${fr}.`;
      default: return `Usar ${dose} ${uni(m.u, unidadeTexto(m, 2))}${via ? ' por via ' + via : ''}, ${fr}.`;
    }
  }
  const rotuloPos = p => { const m = MED[p.c] || null; void m; return `${fmtNum(p.dose)} · ${FREQ_MAP[p.freq] ? FREQ_MAP[p.freq][1] : ''}${p.via ? ' · ' + VIAS[p.via] : ''}`; };
  const REC = { simples: ['Receita simples', ''], especial: ['Receita de Controle Especial, 2 vias', 'alerta'], notifA: ['Notificação de Receita A', 'alerta'], notifB: ['Notificação de Receita B', 'alerta'], notifEspecial: ['Notificação de Receita Especial', 'alerta'] };
  const recDe = m => (m.ctl ? m.ctl.rec : 'simples');

  /* ================= domínio: PCDT estruturado ================= */
  function substanciasSelecionadas(cur) {
    const out = new Set();
    for (const it of R.meds) { const n = norm(MED[it.c].n); for (const [k, v] of Object.entries(cur.substancias)) if (n.includes(v)) out.add(k); }
    return [...out];
  }
  function avaliarCurado(cur, resp) {
    if (!cur.esquemas) return null;
    const sel = substanciasSelecionadas(cur); if (!sel.length) return null;
    const esquema = cur.esquemas.find(e => {
      const q = e.quando;
      if (q.somente) return sel.length === q.somente.length && q.somente.every(s => sel.includes(s));
      const todas = (q.todas || []).every(s => sel.includes(s)); const alguma = !q.algumaDe || q.algumaDe.some(s => sel.includes(s));
      const extras = sel.filter(s => !(q.todas || []).includes(s) && !(q.algumaDe || []).includes(s));
      return todas && alguma && !extras.length;
    });
    if (!esquema) return { status: 'sem_esquema' };
    const faixas = esquema.faixas.map(f => cur.faixas[f]);
    const descr = faixas.map(f => `MEEM ${f.mais4[0]}–${f.mais4[1]} (mais de 4 anos de estudo) ou ${f.ate4[0]}–${f.ate4[1]} (até 4 anos), com CDR ${f.cdr.join(' ou ')} (${f.rotulo})`).join('; ou ');
    const meem = resp.meem === '' || resp.meem == null ? null : +resp.meem;
    if (!resp.escolaridade || meem == null || !resp.cdr) return { status: 'incompleto', esquema, descr };
    const ok = faixas.some(f => { const [a, b] = f[resp.escolaridade]; return meem >= a && meem <= b && f.cdr.includes(resp.cdr); });
    return { status: ok ? 'atende' : 'fora', esquema, descr };
  }
  function textoCurado(cur, resp) {
    const rotulo = (id, v, minus) => {
      const pq = cur.perguntas.find(p => p.id === id); if (!pq) return v;
      if (pq.tipo === 'escolha') { const o = pq.opcoes.find(o => o.v === v); const t = o ? o.t : v; return minus ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
      return pq.tipo === 'data' ? isoParaBr(v) : v;
    };
    const tem = k => resp[k] !== undefined && resp[k] !== '' && resp[k] !== null;
    return cur.anamnese.filter(a => tem(a.se)).map(a => a.texto
      .replace(/\{(\w+)\?((?:[^{}]|\{\w+\})*)\}/g, (m, k, dentro) => tem(k) ? dentro : '')
      .replace(/(\(?)\{(\w+)\}/g, (m, par, k, pos, tudo) => par + rotulo(k, resp[k], par === '(' || /[\p{L},] $/u.test(tudo.slice(0, pos))))
      .replace(/\s+\./g, '.').replace(/\s{2,}/g, ' ')).join(' ');
  }

  /* ================= pendências ================= */
  /* ---- escalas, índices e fichas exigidos pelo PCDT (dados/instrumentos.js) ---- */
  const nomeSubst = n => norm(n).replace(/^(cloridrato|bromidrato|maleato|mesilato|fumarato|succinato|acetato|sulfato|citrato|hemitartarato|tartarato|besilato) de /, '').split(/[ (]/)[0];
  const subsSel = () => R.meds.map(it => nomeSubst(MED[it.c] ? MED[it.c].n : (it.info || {}).n || ''));
  // Instrumentos que o PCDT do diagnóstico pede para os medicamentos escolhidos. Uma regra obrigatória vence a recomendada.
  function exigidos() {
    const pc = pcdtPrincipal(); const regras = (pc && INS.REGRAS[pc]) || []; const sel = subsSel(); const out = {};
    for (const rg of regras) {
      if (!INS.I[rg.inst]) continue;
      if (rg.subs && !rg.subs.some(s => sel.includes(s))) continue;
      if (out[rg.inst] && !(out[rg.inst].regra.tipo === 'recomendado' && rg.tipo !== 'recomendado')) continue;
      out[rg.inst] = { id: rg.inst, def: INS.I[rg.inst], regra: rg };
    }
    return Object.values(out).map(x => {
      const reg = (R.instrumentos || {})[x.id] || {}; const r = reg.r || {};
      const res = x.def.calcular(r); const crit = res && x.regra.criterio ? x.regra.criterio(res) : null;
      return Object.assign(x, { r, data: reg.data || '', res, crit });
    }).sort((a, b) => (a.regra.tipo === 'recomendado' ? 1 : 0) - (b.regra.tipo === 'recomendado' ? 1 : 0));
  }
  // O MEEM e o CDR preenchidos alimentam as perguntas estruturadas do Alzheimer.
  function sincronizarCurados() {
    const pc = pcdtPrincipal(); if (!pc || !CUR[pc] || !R.instrumentos) return;
    const ins = R.instrumentos, resp = R.clinica.respostas = R.clinica.respostas || {};
    const m = ins.meem && INS.I.meem.calcular(ins.meem.r || {}); if (m) { resp.meem = String(m.escore); resp.escolaridade = m.escolaridade; if (ins.meem.data) resp.meemData = ins.meem.data; }
    const c = ins.cdr && INS.I.cdr.calcular(ins.cdr.r || {}); if (c && ['0.5', '1', '2', '3'].includes(c.cdr)) resp.cdr = c.cdr;
  }
  const rotuloOpcao = (it, v) => { const o = (it.opcoes || []).find(x => String(x[0]) === String(v)); return o ? o[1] : v; };
  function linhasInstrumento(def, r) {
    return def.itens.filter(it => it.grupo || (r[it.id] != null && r[it.id] !== '') || !it.opcional).map(it => it.grupo ? { grupo: it.grupo }
      : { rot: it.rot, valor: it.tipo === 'opcoes' ? rotuloOpcao(it, r[it.id]) : it.tipo === 'data' ? isoParaBr(r[it.id]) : r[it.id] });
  }
  function idadeEm(nascIso, ref = new Date()) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nascIso || ''); if (!m) return null; let a = ref.getFullYear() - +m[1]; if (ref.getMonth() + 1 < +m[2] || (ref.getMonth() + 1 === +m[2] && ref.getDate() < +m[3])) a--; return a >= 0 && a < 130 ? a : null; }
  function dadosSinan(r) {
    const pa = R.paciente, est = perfil.estabelecimentos[perfil.estabAtual] || {};
    const raca = { branca: '1', preta: '2', amarela: '3', parda: '4', indigena: '5', sem_informacao: '9' }[pa.raca] || '';
    const etio = r.etio || (/^B18[2]|^B171/.test(R.cid || '') ? '03' : '');
    const d8 = iso => (iso || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3$2$1');
    return {
      dataNot: d8(r.dataNot), ufNot: (r.ufNot || '').toUpperCase(), munNot: r.munNot, ibgeNot: so(r.ibgeNot).slice(0, 6), unidade: est.nome, cnes: so(est.cnes), dataSint: d8(r.dataSint),
      nome: pa.nome.trim(), nasc: d8(r.nasc), idade: idadeEm(r.nasc), sexo: r.sexo, gestante: r.gestante, raca, escol: r.escol, cns: pa.docTipo === 'cns' ? so(pa.doc) : '', mae: pa.mae.trim(),
      ufRes: (r.ufRes || '').toUpperCase(), munRes: r.munRes, ibgeRes: so(r.ibgeRes).slice(0, 6), bairro: r.bairro, logradouro: r.logradouro || pa.endereco, numero: r.numero, complemento: r.complemento, cep: r.cep,
      telefone: pa.tel1, zona: r.zona, dataInvest: d8(r.dataNot), forma: r.forma || (/^B18/.test(R.cid || '') ? '2' : ''), etio,
      unidadeInvest: [r.munNot, est.nome].filter(Boolean).join(' / '), investigador: perfil.nome
    };
  }
  function anexosDaGuia(dataGuia) {
    const pa = R.paciente;
    return exigidos().filter(x => x.res).map(x => {
      if (x.def.ficha === 'sinan-hepatites') return { tipo: 'sinan-hepatites', dados: dadosSinan(x.r) };
      const p = P[x.def.fonte.pcdt];
      return {
        titulo: x.def.nome, fonte: `Fonte: ${p ? 'PCDT ' + p.titulo + (p.portaria ? ' (' + p.portaria + ')' : '') : 'PCDT'}, ${x.def.fonte.onde}.`,
        instrucao: x.def.instrucao || '', paciente: pa.nome.trim(), data: x.data ? isoParaBr(x.data) : dataGuia,
        medico: { nome: perfil.nome, crm: perfil.crm, uf: perfil.uf.toUpperCase() },
        linhas: linhasInstrumento(x.def, x.r), resultado: [x.res.texto, x.res.faixa].filter(Boolean).join(' · '), criterio: x.crit
      };
    });
  }
  function precisaEndereco() { return R.meds.some(it => recDe(MED[it.c]) === 'especial'); }
  function pendencias() {
    const p = [], a = [];
    const pa = R.paciente, c = R.clinica;
    if (!pa.nome.trim()) p.push({ t: 'Nome do paciente', alvo: 'sec-paciente' });
    if (!R.cid) p.push({ t: 'Diagnóstico (CID-10)', alvo: 'sec-diag' });
    if (!R.meds.length) p.push({ t: 'Pelo menos um medicamento', alvo: 'sec-med' });
    R.meds.forEach(it => {
      const m = MED[it.c], q = quantidades(it);
      if (q.some(x => x === '')) p.push({ t: `Posologia ou quantidades de ${m.n}`, alvo: 'sec-med' });
      if (forma(m) === 'injetavel' && !it.manual && !it.via) p.push({ t: `Via de administração de ${m.n}`, alvo: 'sec-med' });
      if (m.max && q.some(x => +x > m.max)) a.push({ t: `${m.n}: quantidade acima do máximo mensal aceito no SIGTAP (${m.max}).`, alvo: 'sec-med' });
    });
    if (!c.anamnese.trim()) p.push({ t: 'Anamnese', alvo: 'sec-anamnese' });
    if (!c.tratPrevio) p.push({ t: 'Tratamento prévio (sim ou não)', alvo: 'sec-anamnese' });
    if (c.tratPrevio === 'sim' && !c.tratRelato.trim()) p.push({ t: 'Relato do tratamento prévio', alvo: 'sec-anamnese' });
    if (!pa.mae.trim()) p.push({ t: 'Nome da mãe do paciente', alvo: 'sec-dados' });
    if (!so(pa.peso)) p.push({ t: 'Peso do paciente', alvo: 'sec-dados' });
    if (!so(pa.altura)) p.push({ t: 'Altura do paciente', alvo: 'sec-dados' });
    if (pa.incapaz === 'sim' && !pa.responsavel.trim()) p.push({ t: 'Nome do responsável', alvo: 'sec-dados' });
    if (!pa.raca) p.push({ t: 'Raça/cor/etnia', alvo: 'sec-dados' });
    if (pa.preenchidoPor === 'outro' && (!pa.outroNome.trim() || !cpfValido(pa.outroCpf))) p.push({ t: 'Nome e CPF de quem preenche', alvo: 'sec-dados' });
    if (pa.doc && (pa.docTipo === 'cpf' ? !cpfValido(pa.doc) : !cnsValido(pa.doc))) p.push({ t: `${pa.docTipo === 'cpf' ? 'CPF' : 'CNS'} do paciente inválido`, alvo: 'sec-dados' });
    if (precisaEndereco() && !pa.endereco.trim()) p.push({ t: 'Endereço do paciente (exigido na receita de controle especial)', alvo: 'sec-dados' });
    // O cadastro vem por último: dá para montar a guia inteira antes de preenchê-lo.
    if (!perfilOk()) p.push({ t: 'Complete seu cadastro (nome, CRM, UF, endereço do consultório, CNS e CNES)', alvo: 'perfil' });
    if (c.anamnese.length > 900) a.push({ t: 'Anamnese longa: a letra ficará pequena no formulário.', alvo: 'sec-anamnese' });
    const pc = pcdtPrincipal(), cur = pc && CUR[pc];
    if (cur) { const av = avaliarCurado(cur, c.respostas || {}); if (av && av.status === 'fora') a.push({ t: `Escores fora da faixa do PCDT para ${av.esquema.nome} (p. ${av.esquema.pagina}).`, alvo: 'sec-anamnese' }); }
    const c1 = new Set(R.meds.filter(it => { const m = MED[it.c]; return m.ctl && m.ctl.rec === 'especial'; }).map(it => MED[it.c].ctl.sub));
    if (c1.size > 3) a.push({ t: 'Mais de 3 substâncias de controle especial: serão geradas receitas separadas (art. 57 da Portaria 344/1998).', alvo: 'sec-med' });
    return { p, a };
  }

  /* ---- andamento da guia e documentos que o paciente leva ---- */
  const ETAPAS = [['sec-paciente', 'Paciente'], ['sec-diag', 'Diagnóstico'], ['sec-med', 'Medicamento'], ['sec-anamnese', 'Anamnese'], ['sec-dados', 'Dados do paciente'], ['perfil', 'Seu cadastro']];
  function andamento(pend) {
    const faltam = ETAPAS.filter(([id]) => pend.some(x => x.alvo === id));
    return { feitas: ETAPAS.length - faltam.length, total: ETAPAS.length, proxima: faltam.length ? faltam[0][1] : '' };
  }
  function opcoesLevar() {
    const pc = pcdtPrincipal(), cur = pc && CUR[pc], sel = cur ? substanciasSelecionadas(cur) : [];
    if (cur) return cur.checklist.filter(x => x.levar && (!x.substancia || sel.includes(x.substancia))).map(x => ({ t: x.levar, padrao: x.tipo === 'obrigatorio' || x.tipo === 'condicional' }));
    return pc && P[pc] ? P[pc].termos.map(x => ({ t: x.termo, padrao: false })) : [];
  }
  const levaMarcado = o => { const v = (R.levar || {})[o.t]; return v == null ? o.padrao : v; };
  function relacaoDaGuia(semData, data) {
    const pc = pcdtPrincipal(), p = pc && P[pc], recs = receitasDaGuia(), pa = R.paciente;
    const notif = R.meds.filter(it => recDe(MED[it.c]).startsWith('notif'));
    const guia = ['LME assinado e carimbado pelo médico', ...(recs.length ? ['Receita médica' + (recs.some(r => r.tipo === 'especial') ? ', nas 2 vias quando for de controle especial' : '')] : []), ...notif.map(it => REC[recDe(MED[it.c])][0] + ' de ' + MED[it.c].n.split(' (')[0]),
      ...(p && p.ter && R.incluirTer !== false ? ['Termo de Esclarecimento assinado'] : []), ...exigidos().filter(x => x.res || x.regra.tipo !== 'recomendado').map(x => x.def.nome)];
    const exames = [...opcoesLevar().filter(levaMarcado).map(o => o.t), ...String(R.levarOutros || '').split(/\n|;/).map(s => s.trim()).filter(Boolean)];
    const notas = ['A lista de documentos pessoais e de exames pode mudar em cada estado. Confirme com a farmácia antes de ir.', `Este LME vale para ${R.meses} ${R.meses === 1 ? 'mês' : 'meses'} de tratamento. Marque a consulta de renovação antes de terminar.`];
    if (!semData && data) notas.push('Previsão de término: ' + dataBr(REN.fim({ dataEmissao: data, snap: { meses: R.meses } })) + '.');
    return { paciente: pa.nome.trim(), blocos: [{ titulo: 'Papéis desta consulta', itens: guia }, { titulo: 'Exames e laudos', itens: exames }, { titulo: 'Documentos pessoais', itens: ['Documento com foto e CPF', 'Cartão Nacional de Saúde (cartão SUS)', 'Comprovante de residência'] }], notas };
  }

  /* ================= componentes ================= */
  function campo({ rot, bind, tipo = 'text', obrig, ajuda, mascara, placeholder = '', max, valido, modo, auto = 'off' }) {
    const v = ler(bind) ?? ''; const inv = valido && v && !valido(v);
    return `<label class="campo"><span class="rot">${esc(rot)}${obrig ? ' <em aria-hidden="true">*</em>' : ''}</span>
      <input type="${tipo}" data-bind="${bind}" value="${esc(v)}" ${mascara ? `data-mascara="${mascara}"` : ''} ${placeholder ? `placeholder="${esc(placeholder)}"` : ''}
       ${max ? `maxlength="${max}"` : ''} ${modo ? `inputmode="${modo}"` : ''} ${obrig ? 'aria-required="true"' : ''} class="${inv ? 'invalido' : ''}" autocomplete="${auto}">
      ${inv ? '<span class="msg-erro" role="alert">Número inválido. Confira os dígitos.</span>' : ''}${ajuda ? `<span class="ajuda">${ajuda}</span>` : ''}</label>`;
  }
  function chips(bind, opcoes, rot, extraCls = '') {
    const v = ler(bind);
    return `${rot ? `<span class="rotulo-mini">${esc(rot)}</span>` : ''}<div class="chips ${extraCls}" role="group" aria-label="${esc(rot || '')}">${opcoes.map(([val, t]) => `<button type="button" data-set="${bind}" data-valor="${esc(val)}" aria-pressed="${String(v) === String(val)}">${esc(t)}</button>`).join('')}</div>`;
  }
  const selo = (t, cl = '') => `<span class="selo ${cl}">${esc(t)}</span>`;
  const secTitulo = (n, t, ok, extra = '') => `<div class="sec-titulo"><span class="num ${ok ? 'ok' : ''}" aria-hidden="true">${ok ? '✓' : n}</span><h3>${esc(t)}</h3>${extra}</div>`;

  /* ================= telas ================= */
  const T = {};

  T.inicio = () => {
    const temRasc = R && (R.paciente.nome || R.cid || R.meds.length);
    const recentes = guias.slice(-8).reverse();
    return {
      titulo: 'LME Pronto', raiz: true,
      html: `<div class="titulo-grande">Guias do Componente Especializado</div>
        <p class="subtitulo">LME no modelo oficial, com o receituário pronto e as exigências do PCDT.</p>
        ${!perfilOk() ? `<div class="aviso info">Você já pode montar uma guia. O cadastro só é pedido na hora de gerar o PDF.<div style="display:flex;gap:20px;flex-wrap:wrap"><button class="link" data-acao="exemplo">Ver um exemplo pronto</button><button class="link" data-ir="perfil">Fazer cadastro</button></div></div>` : ''}
        ${temRasc ? `<div class="cartao"><span class="mini">Guia em andamento</span><p style="margin:4px 0 12px">${esc([R.paciente.nome, R.cid && cidFmt(R.cid), R.meds.map(i => MED[i.c].n.split(' (')[0]).join(', ')].filter(Boolean).join(' · '))}</p>
          <div style="display:flex;gap:10px"><button class="botao" data-ir="guia">Continuar</button><button class="botao perigo" data-acao="descartar">Descartar</button></div></div>` : ''}
        <button class="botao" data-acao="nova" style="margin-bottom:18px">+ Nova guia</button>
        ${painelRenovacoes()}
        ${modelosLme.length ? `<h2>Modelos de LME</h2><p class="mini" style="margin:-4px 4px 8px">Toque para começar a guia já preenchida. Falta só o paciente.</p><div class="lista">${ordenarModelos().slice(0, 5).map(m => linhaModelo(m)).join('')}${modelosLme.length > 5 ? '<button class="item" data-ir="modelosLme"><span class="corpo"><span class="t">Ver todos os modelos (' + modelosLme.length + ')</span></span><span class="seta"></span></button>' : ''}</div>` : ''}
        <h2>Paciente que voltou</h2>
        <div class="ac"><label class="campo" style="margin:0"><span class="sr">Buscar paciente</span><input type="search" id="buscaPacInicio" data-ac="pacInicio" placeholder="Buscar paciente pelo nome" value="${esc(ui.buscaPac)}" autocomplete="off"></label>
        <div class="ac-lista" id="ac-pacInicio">${listaPacientes(ui.buscaPac, 'verPaciente')}</div></div>
        ${recentes.length ? `<h2>Guias recentes</h2><div class="lista">${recentes.map(linhaGuia).join('')}</div>` : ''}
        <h2>Ajustes</h2><div class="lista">
          ${modelosLme.length ? `<button class="item" data-ir="modelosLme"><span class="corpo"><span class="t">Modelos de LME</span><span class="s">${modelosLme.length} salvo${modelosLme.length > 1 ? 's' : ''} · ver e remover</span></span><span class="seta"></span></button>` : ''}
          <button class="item" data-ir="perfil"><span class="corpo"><span class="t">Cadastro do médico</span><span class="s">${esc(perfil.nome || 'não cadastrado')}</span></span><span class="seta"></span></button>
          <button class="item" data-ir="ajustes"><span class="corpo"><span class="t">Segurança, avisos e backup</span><span class="s">Face ID, lembrete de renovação, cópia dos dados</span></span><span class="seta"></span></button>
          <button class="item" data-ir="ajustes"><span class="corpo"><span class="t">Base SIGTAP ${esc(B.competencia.slice(4))}/${esc(B.competencia.slice(0, 4))}</span><span class="s">${B.medicamentos.length} apresentações · ${Object.keys(P).length} PCDTs · listas de controle da RDC 999/2025</span></span><span class="seta"></span></button></div>
        <p class="mini" style="padding:0 4px">Ferramenta de apoio ao preenchimento. Não substitui o julgamento clínico nem a conferência do PCDT vigente.</p>`
    };
  };
  function painelRenovacoes() {
    const l = REN.painel(guias); if (!l.length) return '';
    const quando = x => x.faltam < 0 ? `terminou há ${-x.faltam} dia${x.faltam === -1 ? '' : 's'}` : x.faltam === 0 ? 'termina hoje' : `termina em ${x.faltam} dia${x.faltam === 1 ? '' : 's'}`;
    return `<h2>Renovações (${l.length})</h2><div class="lista">${l.slice(0, ui.todasRenov ? 200 : 5).map(x => `<div class="item renov"><span class="corpo"><span class="t">${esc(x.guia.snap.paciente.nome)}</span><span class="s">${esc(cidFmt(x.guia.snap.cid))} · ${esc(x.guia.snap.meds.map(i => (MED[i.c] || i.info || { n: '' }).n.split(' (')[0]).join(', '))}</span>
        <span class="s ${x.faltam < 0 ? 'perigo-txt' : ''}">${quando(x)}${x.estimada ? ' (estimado: guia sem data)' : ''}</span>
        <span class="renov-acoes"><button class="link" data-acao="repetir" data-gid="${esc(x.guia.id)}">Renovar</button><button class="link" data-acao="naoRenovar" data-gid="${esc(x.guia.id)}">Não vai renovar</button></span></span></div>`).join('')}
      ${l.length > 5 && !ui.todasRenov ? `<button class="item" data-acao="todasRenov"><span class="corpo"><span class="t">Ver todas (${l.length})</span></span><span class="seta"></span></button>` : ''}</div>`;
  }
  T.ajustes = () => ({
    titulo: 'Ajustes',
    html: `<h2>Segurança</h2><div class="cartao">${NAT.temTrava() ? chips('ajustes.trava', [['true', 'Ligada'], ['false', 'Desligada']], 'Pedir ' + NAT.nomeTrava() + ' ao abrir') : '<p class="pequeno" style="margin:0">A trava de abertura funciona no iPhone e no iPad com Face ID, Touch ID ou código ativado.</p>'}</div>
      <h2>Lembrete de renovação</h2><div class="cartao">${chips('ajustes.avisoDias', [[0, 'Desligado'], [15, '15 dias antes'], [30, '30 dias antes']], 'Avisar no iPhone quando um LME estiver terminando')}<p class="mini" style="margin:0">O aviso não mostra o nome do paciente.</p></div>
      <h2>Backup</h2><div class="cartao"><p class="pequeno">O arquivo sai cifrado com a senha que você escolher. Guarde a senha: sem ela, não é possível recuperar os dados.</p>
        <label class="campo"><span class="rot">Senha do backup</span><input type="password" id="senhaBackup" autocomplete="off" placeholder="Pelo menos 8 caracteres"></label>
        <button class="botao sec" data-acao="fazerBackup">Fazer backup</button>
        <button class="botao sec" data-acao="restaurarBackup" style="margin-top:10px">Restaurar backup</button></div>
      <h2>Base SIGTAP</h2><div class="cartao"><p class="pequeno">Em uso: ${esc(B.competencia.slice(4))}/${esc(B.competencia.slice(0, 4))}. A atualização muda as quantidades máximas, os CIDs aceitos e os medicamentos retirados. Medicamento novo entra com a próxima versão do app. Nenhum dado seu é enviado.</p>
        <button class="botao sec" data-acao="atualizarBase">Verificar atualização</button></div>
      <h2>Outros apps do autor</h2><div class="lista">${NAT.APPS.map(a => `<a class="item" href="${a[2]}" target="_blank" rel="noopener"><span class="corpo"><span class="t">${esc(a[0])}</span><span class="s">${esc(a[1])}</span></span><span class="seta"></span></a>`).join('')}</div>`
  });
  function linhaGuia(g) {
    const s = g.snap; const meds = s.meds.map(i => (MED[i.c] ? MED[i.c].n.split(' (')[0] : '')).join(', ');
    return `<button class="item guia-linha" data-acao="verPaciente" data-pid="${esc(g.pacienteId)}"><span class="corpo"><span class="t">${esc(s.paciente.nome)}</span><span class="s"><b>${esc(cidFmt(s.cid))}</b> · ${esc(meds)} · ${esc(new Date(g.emitidaEm).toLocaleDateString('pt-BR'))}${g.semData ? ' (sem data)' : ''}</span></span><span class="seta"></span></button>`;
  }
  function listaPacientes(q, acao) {
    const n = norm(q).trim(); if (n.length < 2) return '';
    const res = Object.entries(pacientes).filter(([, p]) => n.split(/\s+/).every(t => norm(p.nome).includes(t))).slice(0, 8);
    if (!res.length) return acao === 'verPaciente' ? '<p class="vazio" style="padding:14px">Nenhum paciente salvo com esse nome.</p>' : '';
    return res.map(([id, p]) => { const ult = guias.filter(g => g.pacienteId === id).slice(-1)[0];
      return `<button class="item" data-acao="${acao}" data-pid="${esc(id)}"><span class="corpo"><span class="t">${esc(p.nome)}</span><span class="s">${ult ? 'Última guia: ' + esc(cidFmt(ult.snap.cid)) + ' · ' + new Date(ult.emitidaEm).toLocaleDateString('pt-BR') : 'Sem guias'}${p.mae ? ' · mãe: ' + esc(p.mae) : ''}</span></span><span class="seta"></span></button>`; }).join('');
  }

  T.paciente = () => {
    const id = ui.pacienteVer, p = pacientes[id]; if (!p) return T.inicio();
    const gs = guias.filter(g => g.pacienteId === id).slice().reverse();
    return {
      titulo: p.nome,
      html: `<div class="cartao"><h3>${esc(p.nome)}</h3><p class="pequeno">${[p.mae && 'Mãe: ' + p.mae, p.peso && p.peso + ' kg', p.altura && p.altura + ' cm'].filter(Boolean).map(esc).join(' · ')}</p>
        <button class="botao sec" data-acao="novaParaPaciente" data-pid="${esc(id)}">Nova guia para este paciente</button></div>
        <h2>Guias emitidas (${gs.length})</h2>
        ${gs.map(g => `<div class="cartao"><span class="mini">${new Date(g.emitidaEm).toLocaleDateString('pt-BR')}${g.semData ? ' · emitida sem data' : ''}${g.vias > 1 ? ' · ' + g.vias + ' conjuntos' : ''}</span>
          <p style="margin:4px 0"><b>${esc(cidFmt(g.snap.cid))}</b> ${esc(g.snap.clinica.diagnostico)}</p>
          <p class="pequeno">${g.snap.meds.map(it => esc(MED[it.c] ? MED[it.c].n : it.c) + ' — ' + esc(textoPosologiaDe(g.snap, it))).join('<br>')}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="botao" style="flex:2" data-acao="repetir" data-gid="${esc(g.id)}">Repetir esta guia</button>
          <button class="botao sec" style="flex:1" data-acao="reabrir" data-gid="${esc(g.id)}">PDF</button>
          <button class="botao perigo" style="flex:1" data-acao="excluirGuia" data-gid="${esc(g.id)}">Excluir</button></div></div>`).join('') || '<p class="vazio">Nenhuma guia emitida.</p>'}`
    };
  };
  function textoPosologiaDe(snap, it) { const salvo = R; R = snap; try { return textoPosologia(it); } finally { R = salvo; } }

  T.perfil = () => {
    const i = perfil.estabAtual || 0; carregarCnes();
    return {
      titulo: 'Cadastro do médico',
      html: `<p class="subtitulo">Preenchido uma vez. Estes dados entram no LME (nome, CNS e CNES) e no cabeçalho das receitas (nome, CRM, RQE e endereço).</p>
        <h2>Identificação</h2><div class="cartao">
        ${campo({ rot: 'Nome completo', bind: 'perfil.nome', obrig: true, auto: 'name' })}
        <div class="linha2">${campo({ rot: 'CRM', bind: 'perfil.crm', obrig: true, modo: 'numeric' })}${campo({ rot: 'UF do CRM', bind: 'perfil.uf', obrig: true, max: 2, placeholder: 'AP' })}</div>
        <div class="linha2">${campo({ rot: 'RQE', bind: 'perfil.rqe', modo: 'numeric', ajuda: 'Registro de Qualificação de Especialista.' })}${campo({ rot: 'Especialidade', bind: 'perfil.especialidade' })}</div>
        ${campo({ rot: 'CNS do médico', bind: 'perfil.cns', obrig: true, mascara: 'cns', modo: 'numeric', valido: cnsValido, ajuda: 'Campo 15 do LME.' })}</div>
        <h2>Endereço do consultório (receitas)</h2><div class="cartao">
        ${campo({ rot: 'Endereço completo', bind: 'perfil.endereco', obrig: true, placeholder: 'Rua, número, sala, bairro', auto: 'street-address' })}
        <div class="linha2">${campo({ rot: 'Cidade', bind: 'perfil.cidade', obrig: true })}${campo({ rot: 'UF', bind: 'perfil.ufEndereco', max: 2 })}</div>
        ${campo({ rot: 'Telefone do consultório', bind: 'perfil.telefone', tipo: 'tel', mascara: 'tel' })}</div>
        <h2>Estabelecimento de saúde (LME, campos 1 e 2)</h2><div class="cartao">
        ${perfil.estabelecimentos.length > 1 ? chips('perfil.estabAtual', perfil.estabelecimentos.map((e, k) => [k, e.nome || 'Estabelecimento ' + (k + 1)]), 'Estabelecimento em uso') : ''}
        <div class="ac" style="margin-bottom:14px"><label class="campo" style="margin:0"><span class="rot">Buscar hospital no CNES</span><input type="search" id="buscaCnes" data-ac="cnes" value="${esc(ui.buscaCnes)}" placeholder="Nome, cidade ou número do CNES" autocomplete="off"></label>
          <div class="ac-lista" id="ac-cnes">${listaCnes(ui.buscaCnes)}</div><span class="ajuda mini" style="display:block;margin:6px 2px 0">Toque no hospital para preencher o CNES e o nome. Consultório ou ambulatório fora da lista: digite abaixo.</span></div>
        ${campo({ rot: 'Número do CNES', bind: `perfil.estabelecimentos.${i}.cnes`, obrig: true, mascara: 'cnes', modo: 'numeric', ajuda: '7 dígitos.' })}
        <p class="mini" id="cnes-confere" style="margin:-6px 2px 14px">${confereCnes(perfil.estabelecimentos[i] || {})}</p>
        ${campo({ rot: 'Nome do estabelecimento', bind: `perfil.estabelecimentos.${i}.nome` })}
        <button class="link" data-acao="addEstab">Adicionar outro estabelecimento</button></div>
        <h2>Padrões</h2><div class="cartao">
        ${chips('ajustes.mesesPadrao', [[3, '3 meses'], [6, '6 meses']], 'Duração padrão do LME')}
        ${chips('ajustes.diasMes', [[30, '30 dias'], [31, '31 dias']], 'Dias por mês no cálculo das quantidades')}</div>
        <h2>Privacidade</h2><div class="cartao"><p class="pequeno">Pacientes, guias e modelos ficam somente neste aparelho. Nada é enviado a servidores.</p>
        <button class="botao perigo" data-acao="apagarTudo">Apagar todos os dados deste aparelho</button></div>`,
      rodape: `<button class="botao${perfilOk() ? '' : ' apagado'}" data-acao="concluirPerfil">${perfilOk() ? 'Concluído' : 'Concluído (faltam campos)'}</button>`
    };
  };

  /* Base do CNES (hospitais), carregada só quando o cadastro abre: ~500 KB que o início do app não precisa. */
  let CNES = window.LME_CNES || null, cnesPedido = false;
  function carregarCnes() {
    if (CNES || cnesPedido) return; cnesPedido = true;
    const s = document.createElement('script'); s.src = 'dados/cnes-hospitais.js';
    s.onload = () => { CNES = window.LME_CNES; CNES.porCodigo = new Map(CNES.h.map(x => [x[0], x])); if (tela === 'perfil') rerender(); };
    s.onerror = () => { cnesPedido = false; };
    document.head.appendChild(s);
  }
  const hospCnes = c => (CNES && CNES.porCodigo ? CNES.porCodigo.get(so(c)) : null);
  function listaCnes(q) {
    const n = norm(q).trim(), dig = so(q);
    if (n.length < 3) return '';
    if (!CNES) return '<p class="vazio" style="padding:14px">Carregando a base do CNES…</p>';
    const uf = (perfil.ufEndereco || perfil.uf || '').toUpperCase();
    let res;
    if (/^[\d\s.-]+$/.test(n)) res = CNES.h.filter(x => x[0].startsWith(dig));
    else { const t = n.split(/\s+/); res = CNES.h.filter(x => { const a = norm(x[1] + ' ' + x[2] + ' ' + x[3] + ' ' + x[0]); return t.every(s => a.includes(s)); }); }
    res = res.sort((a, b) => (b[3] === uf) - (a[3] === uf) || a[1].localeCompare(b[1])).slice(0, 15);
    if (!res.length) return '<p class="vazio" style="padding:14px">Nenhum hospital encontrado. Se for consultório ou ambulatório, digite o CNES e o nome nos campos abaixo.</p>';
    return res.map(x => `<button class="item" data-acao="escolherCnes" data-cnes="${x[0]}"><span class="codigo">${x[0]}</span><span class="corpo"><span class="t">${esc(x[1])}</span><span class="s">${esc(x[2])} – ${x[3]}</span></span></button>`).join('');
  }
  function confereCnes(est) {
    const c = so(est.cnes); if (c.length !== 7 || !CNES) return '';
    const x = hospCnes(c);
    return x ? `✓ No CNES: ${esc(x[1])}, ${esc(x[2])} – ${x[3]}` : 'Este número não está na lista de hospitais do CNES. Confira se é o CNES do consultório ou ambulatório.';
  }

  function blocoInstrumentos(lista) {
    const cl = { atende: 'ok', fora: 'alerta', info: 'info' };
    return lista.map(x => `<div class="check"><span class="marca ${x.res ? 'feito' : x.regra.tipo !== 'recomendado' ? 'obrigatorio' : 'criterio_medico'}" aria-hidden="true">${x.res ? '✓' : x.regra.tipo !== 'recomendado' ? '!' : 'i'}</span>
      <div style="flex:1"><b>${esc(x.def.nome)}</b><br><span class="mini">${x.regra.tipo === 'obrigatorio' ? 'Exigido pelo PCDT' : x.regra.tipo === 'farmacia' ? 'Pedido pela farmácia do CEAF' : 'Recomendado pelo PCDT'} · ${esc(x.def.fonte.onde)}</span>
      <p class="pequeno" style="margin:4px 0 0">${esc(x.regra.motivo)}</p>
      ${x.res ? `<p class="pequeno" style="margin:6px 0 0"><b>${esc([x.res.texto, x.res.faixa].filter(Boolean).join(' · '))}</b>${x.data ? ' · ' + esc(isoParaBr(x.data)) : ''}</p>` : ''}
      ${x.crit ? `<div class="aviso ${cl[x.crit.status] || 'info'}" style="margin:6px 0 0">${esc(x.crit.texto)}</div>` : ''}
      <button class="botao sec" style="margin-top:8px" data-acao="abrirInst" data-inst="${x.id}">${x.res ? 'Revisar' : 'Preencher'} ${esc(x.def.sigla)}</button></div></div>`).join('');
  }
  T.instrumento = () => {
    const id = ui.inst, def = INS.I[id]; if (!def || !R) return T.guia();
    R.instrumentos = R.instrumentos || {}; const reg = R.instrumentos[id] = R.instrumentos[id] || { r: {}, data: '' };
    if (!reg.data) reg.data = new Date().toISOString().slice(0, 10);
    if (def.ficha && !Object.keys(reg.r).length) Object.assign(reg.r, { dataNot: reg.data, ufNot: (perfil.ufEndereco || perfil.uf || '').toUpperCase(), munNot: perfil.cidade || '' });
    const r = reg.r, x = exigidos().find(e => e.id === id), b = `instrumentos.${id}.r.`;
    const res = def.calcular(r), crit = res && x && x.regra.criterio ? x.regra.criterio(res) : null;
    const cl = { atende: 'ok', fora: 'alerta', info: 'info' };
    const p = P[def.fonte.pcdt];
    let h = `<p class="pequeno">${p ? 'PCDT ' + esc(p.titulo) + ' · ' : ''}${esc(def.fonte.onde)}</p>
      ${def.instrucao ? `<div class="aviso info">${esc(def.instrucao)}</div>` : ''}
      ${def.ficha ? `<div class="cartao"><span class="mini">Vem do cadastro da guia</span><p class="pequeno" style="margin:4px 0 0">Paciente: <b>${esc(R.paciente.nome || '—')}</b> · Mãe: ${esc(R.paciente.mae || '—')} · ${R.paciente.docTipo === 'cns' ? 'CNS: ' + esc(R.paciente.doc || '—') : 'CNS não informado'} · Telefone: ${esc(R.paciente.tel1 || '—')}<br>Unidade: ${esc((perfil.estabelecimentos[perfil.estabAtual] || {}).nome || '—')} (CNES ${esc((perfil.estabelecimentos[perfil.estabAtual] || {}).cnes || '—')}) · Investigador: ${esc(perfil.nome)}</p></div>` : ''}
      <section class="sec">${campo({ rot: def.ficha ? 'Data de preenchimento' : 'Data da avaliação', bind: `instrumentos.${id}.data`, tipo: 'date' })}`;
    for (const it of def.itens) {
      if (it.grupo) { h += `</section><section class="sec"><h3 style="margin:0 0 8px">${esc(it.grupo)}</h3>`; continue; }
      if (it.tipo === 'opcoes') { h += chips(b + it.id, it.opcoes, it.rot + (it.opcional ? ' (opcional)' : ''), it.opcoes.some(o => o[1].length > 14) ? 'modelo' : ''); if (it.ajuda && r[it.id] != null && r[it.id] !== '') h += `<p class="mini" style="margin:-4px 0 10px">${esc(it.ajuda(r[it.id]))}</p>`; }
      else h += campo({ rot: it.rot + (it.opcional ? ' (opcional)' : ''), bind: b + it.id, tipo: it.tipo === 'data' ? 'date' : 'text', modo: it.tipo === 'numero' ? 'decimal' : '', max: it.max });
    }
    h += '</section>';
    h += `<div class="cartao" id="res-inst"><b>Resultado</b><p class="pequeno" style="margin:4px 0 0">${res ? esc([res.texto, res.faixa].filter(Boolean).join(' · ')) : 'Responda aos itens obrigatórios para calcular.'}</p>
      ${crit ? `<div class="aviso ${cl[crit.status] || 'info'}">${esc(crit.texto)}</div>` : ''}
      ${x ? `<p class="mini" style="margin-top:8px">${esc(x.regra.motivo)}</p>` : ''}
      <p class="mini">${res ? 'A folha preenchida vai junto no PDF da guia.' : 'Enquanto estiver incompleto, não entra no PDF.'}</p></div>
      <button class="link" data-acao="limparInst" data-inst="${id}">Apagar as respostas</button>`;
    return { titulo: def.sigla, html: h, rodape: `<span class="pend">${res ? 'Completo' : 'Incompleto'}</span><button class="botao" data-acao="voltar">Concluir</button>` };
  };
  T.modelosLme = () => ({
    titulo: 'Modelos de LME',
    html: `<p class="subtitulo">Cada modelo guarda o CID, os medicamentos com a posologia e as quantidades, a duração e as informações clínicas. O paciente, as escalas e a data não entram.</p>
      ${modelosLme.length ? `<div class="lista">${ordenarModelos().map(m => linhaModelo(m, true)).join('')}</div>` : '<p class="vazio">Nenhum modelo salvo. Depois de gerar uma guia, toque em "Salvar como modelo".</p>'}`
  });

  T.guia = () => {
    if (R && !R.instrumentos) R.instrumentos = {};
    sincronizarCurados();
    const pa = R.paciente, c = R.clinica, cid = R.cid && B.cids[R.cid];
    const pc = pcdtPrincipal(), p = pc && P[pc], cur = pc && CUR[pc];
    const { p: pend } = pendencias(), and = andamento(pend);
    const okPac = !!pa.nome.trim(), okDiag = !!R.cid, okMed = R.meds.length && R.meds.every(it => !quantidades(it).some(x => x === ''));
    const okAn = !!c.anamnese.trim() && !!c.tratPrevio && (c.tratPrevio === 'nao' || c.tratRelato.trim());
    const okDados = !pendencias().p.some(x => x.alvo === 'sec-dados');
    let h = '';
    if (modelosLme.length && !R.cid && !R.meds.length) h += `<div class="cartao"><span class="mini">Começar de um modelo</span><div class="chips" style="margin-top:6px">${ordenarModelos().slice(0, 6).map(m => `<button type="button" data-acao="usarModeloLme" data-mid="${esc(m.id)}">${esc(m.nome)}</button>`).join('')}</div>${modelosLme.length > 6 ? '<button class="link" data-ir="modelosLme">Ver todos</button>' : ''}</div>`;
    // 1. paciente
    h += `<section class="sec" id="sec-paciente">${secTitulo(1, 'Paciente', okPac)}
      <div class="ac"><label class="campo" style="margin:0"><span class="sr">Nome do paciente</span><input type="text" data-bind="paciente.nome" data-ac="pac" value="${esc(pa.nome)}" placeholder="Nome completo do paciente" autocomplete="off" aria-required="true"></label>
      <div class="ac-lista" id="ac-pac"></div></div>
      ${R.pacienteId && guias.some(g => g.pacienteId === R.pacienteId) ? `<p class="mini" style="margin-top:8px">Paciente com guias anteriores. <button class="link" data-acao="verPaciente" data-pid="${esc(R.pacienteId)}">Ver e repetir</button></p>` : ''}</section>`;
    // 2. diagnóstico
    h += `<section class="sec" id="sec-diag">${secTitulo(2, 'Diagnóstico', okDiag)}
      ${cid ? `<div class="escolhido"><span class="codigo">${esc(cid.f)}</span><span class="corpo"><span class="t">${esc(cid.n)}</span><span class="s">${p ? esc(p.titulo) : 'PCDT não identificado'}</span></span><button class="link" data-acao="trocarCid">Trocar</button></div>`
      : `<div class="ac"><label class="campo" style="margin:0"><span class="sr">Diagnóstico ou CID</span><input type="search" id="buscaCid" data-ac="${ui.modoDiag === 'cid' ? 'cid' : 'medDiag'}" value="${esc(ui.buscaCid)}" placeholder="${ui.modoDiag === 'cid' ? 'Digite o diagnóstico ou o CID (ex.: Alzheimer, G30.1)' : 'Digite o nome do medicamento'}" autocomplete="off"></label>
         <div class="ac-lista" id="ac-${ui.modoDiag === 'cid' ? 'cid' : 'medDiag'}">${ui.modoDiag === 'cid' ? listaCid(ui.buscaCid) : listaMedDiag(ui.buscaCid)}</div></div>
         <button class="link" data-acao="modoDiag">${ui.modoDiag === 'cid' ? 'Não lembra o CID? Buscar pelo medicamento' : 'Voltar a buscar pelo diagnóstico ou CID'}</button>`}</section>`;
    // 3. medicamentos e posologia
    if (cid) {
      const disp = medsDoCid(R.cid).filter(m => !R.meds.some(it => it.c === m.c));
      const nb = norm(ui.buscaMed).trim();
      const filtrados = disp.filter(m => !nb || nb.split(/\s+/).every(t => norm(m.n).includes(t)));
      h += `<section class="sec" id="sec-med">${secTitulo(3, 'Medicamento e posologia', okMed)}
        ${chips('meses', [1, 2, 3, 4, 5, 6].map(n => [n, n + (n === 1 ? ' mês' : ' meses')]), 'Duração deste LME')}
        ${R.meds.map((it, i) => blocoMed(it, i)).join('')}
        ${R.meds.length < 6 ? `<span class="rotulo-mini">${R.meds.length ? 'Adicionar outro medicamento' : 'Escolha o medicamento'} (${disp.length} disponíveis para ${esc(cid.f)})</span>
          ${disp.length > 8 ? `<label class="campo" style="margin:6px 0 0"><span class="sr">Filtrar</span><input type="search" id="buscaMed" data-ac="med" value="${esc(ui.buscaMed)}" placeholder="Filtrar pelo nome" autocomplete="off"></label>` : ''}
          <div class="ac-lista" id="ac-med">${listaMedsDisp(filtrados)}</div>` : '<div class="aviso info">O LME tem 6 linhas de medicamento.</div>'}</section>`;
    }
    // 4. anamnese
    if (R.meds.length) {
      const doCid = (modelos.cid[R.cid] || []), doMed = R.meds.flatMap(it => (modelos.med[it.c] || []).map(x => Object.assign({ med: it.c }, x)));
      const vistos = new Set(); const todos = [...doCid.map(x => Object.assign({ de: 'diagnóstico ' + cidFmt(R.cid) }, x)), ...doMed.map(x => Object.assign({ de: MED[x.med].n.split(' (')[0] }, x))].filter(x => !vistos.has(x.texto) && vistos.add(x.texto)).slice(0, 6);
      let blocoCur = '';
      if (cur) {
        const resp = c.respostas, vis = q => !q.mostrarSe || Object.entries(q.mostrarSe).every(([k, vs]) => vs.includes(resp[k]));
        const av = avaliarCurado(cur, resp);
        blocoCur = `<div class="cartao" style="background:var(--fundo);box-shadow:none"><b>O PCDT pede</b>
          ${cur.perguntas.filter(vis).map(q => q.tipo === 'escolha' ? chips(`clinica.respostas.${q.id}`, q.opcoes.map(o => [o.v, o.t]), q.rotulo)
            : campo({ rot: q.rotulo, bind: `clinica.respostas.${q.id}`, tipo: q.tipo === 'data' ? 'date' : 'text', modo: q.tipo === 'numero' ? 'numeric' : '', mascara: q.tipo === 'numero' ? 'meem' : '' })).join('')}
          ${av ? (av.status === 'atende' ? `<div class="aviso ok"><b>Compatível com o PCDT</b> para ${esc(av.esquema.nome)}: ${esc(av.descr)} (p. ${av.esquema.pagina}).</div>`
            : av.status === 'fora' ? `<div class="aviso alerta"><b>Fora da faixa do PCDT</b> para ${esc(av.esquema.nome)}. Exige ${esc(av.descr)} (p. ${av.esquema.pagina}).</div>`
            : av.status === 'incompleto' ? `<div class="aviso info">Para ${esc(av.esquema.nome)}, o PCDT exige ${esc(av.descr)} (p. ${av.esquema.pagina}).</div>`
            : '<div class="aviso alerta">A combinação escolhida não corresponde a nenhum esquema do PCDT.</div>') : ''}
          <button class="botao sec" data-acao="inserirCurado">Inserir na anamnese</button></div>`;
      }
      const tratOpc = [...new Set([...(R.pacienteId ? guias.filter(g => g.pacienteId === R.pacienteId).flatMap(g => g.snap.meds.map(it => MED[it.c] && MED[it.c].n.split(' (')[0])) : []), ...R.meds.map(it => MED[it.c].n.split(' (')[0])])].filter(Boolean);
      h += `<section class="sec" id="sec-anamnese">${secTitulo(4, 'Anamnese', okAn)}
        ${todos.length ? `<span class="rotulo-mini">Modelos que você já usou</span><div class="chips modelo">${todos.map((x, k) => `<button type="button" data-acao="usarModelo" data-k="${k}" title="${esc(x.texto)}">${esc(x.de)}: “${esc(x.texto.slice(0, 70))}${x.texto.length > 70 ? '…' : ''}”</button>`).join('')}</div>` : ''}
        ${blocoCur}
        <label class="campo"><span class="rot">Anamnese (campo 11) <em aria-hidden="true">*</em><span class="contador" id="cont">${c.anamnese.length} caracteres</span></span>
          <textarea data-bind="clinica.anamnese" aria-required="true" placeholder="Resumo clínico que justifica a solicitação. Fica salvo como modelo para este diagnóstico e medicamento.">${esc(c.anamnese)}</textarea></label>
        ${p && p.secoes.inclusao ? `<details class="secao" style="box-shadow:none;background:var(--fundo)"><summary>Critérios de inclusão do PCDT</summary><div class="dentro"><div class="literal">${esc(p.secoes.inclusao.texto)}</div><p class="fonte">Texto literal do PCDT, p. ${p.secoes.inclusao.paginas.join('–')}.</p></div></details>` : ''}
        ${chips('clinica.tratPrevio', [['nao', 'Não'], ['sim', 'Sim']], 'Realizou tratamento prévio ou está em tratamento da doença? (campo 12)')}
        ${c.tratPrevio === 'sim' ? `${tratOpc.length ? `<div class="chips">${tratOpc.map(n => `<button type="button" data-acao="addTrat" data-n="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}${campo({ rot: 'Relato do tratamento prévio', bind: 'clinica.tratRelato' })}` : ''}</section>`;
      // 5. escalas, índices e fichas exigidos pelo PCDT
      const exig = exigidos(); let nSec = 5;
      if (exig.length) {
        const faltam = exig.filter(x => x.regra.tipo !== 'recomendado' && !x.res).length;
        h += `<section class="sec" id="sec-inst">${secTitulo(nSec++, 'Escalas e fichas do PCDT', !faltam)}
          <p class="mini">O PCDT ou a farmácia do Componente Especializado pedem estes documentos junto do LME. Preencha aqui: o app calcula o escore, confere com o critério do PCDT e anexa a folha preenchida ao PDF.</p>
          ${blocoInstrumentos(exig)}</section>`;
      }
      // dados do paciente
      const aberto = ui.dadosAbertos || !okDados;
      h += `<section class="sec" id="sec-dados">${secTitulo(nSec++, 'Dados do paciente para o LME', okDados, okDados && !aberto ? '<button class="link" data-acao="abrirDados">Editar</button>' : '')}
        ${!aberto ? `<p class="pequeno">${esc([pa.mae && 'Mãe: ' + pa.mae, pa.peso + ' kg', pa.altura + ' cm', pa.incapaz === 'sim' ? 'Incapaz (resp.: ' + pa.responsavel + ')' : 'Capaz', pa.endereco].filter(Boolean).join(' · '))}</p>` : `
        ${campo({ rot: 'Nome da mãe', bind: 'paciente.mae', obrig: true })}
        <div class="linha2">${campo({ rot: 'Peso (kg)', bind: 'paciente.peso', obrig: true, mascara: 'int3', modo: 'numeric' })}${campo({ rot: 'Altura (cm)', bind: 'paciente.altura', obrig: true, mascara: 'int3', modo: 'numeric' })}</div>
        ${precisaEndereco() ? campo({ rot: 'Endereço completo do paciente', bind: 'paciente.endereco', obrig: true, ajuda: 'Exigido na Receita de Controle Especial (art. 55 da Portaria 344/1998).' }) : ''}
        ${chips('paciente.incapaz', [['nao', 'Capaz'], ['sim', 'Incapaz']], 'Atestado de capacidade (campo 13)')}
        ${pa.incapaz === 'sim' ? campo({ rot: 'Nome do responsável', bind: 'paciente.responsavel', obrig: true }) : ''}
        ${chips('paciente.raca', [['branca', 'Branca'], ['preta', 'Preta'], ['parda', 'Parda'], ['amarela', 'Amarela'], ['indigena', 'Indígena'], ['sem_informacao', 'Sem informação']], 'Raça/cor/etnia (campo 19)')}
        ${pa.raca === 'indigena' ? campo({ rot: 'Etnia', bind: 'paciente.etnia' }) : ''}
        ${chips('paciente.docTipo', [['cpf', 'CPF'], ['cns', 'CNS']], 'Documento do paciente (campo 21, opcional)')}
        ${campo({ rot: pa.docTipo === 'cpf' ? 'CPF' : 'CNS', bind: 'paciente.doc', mascara: pa.docTipo, modo: 'numeric', valido: pa.docTipo === 'cpf' ? cpfValido : cnsValido })}
        <div class="linha2">${campo({ rot: 'Telefone', bind: 'paciente.tel1', tipo: 'tel', mascara: 'tel' })}${campo({ rot: 'Outro telefone', bind: 'paciente.tel2', tipo: 'tel', mascara: 'tel' })}</div>
        ${campo({ rot: 'E-mail', bind: 'paciente.email', tipo: 'email' })}
        ${chips('paciente.preenchidoPor', [['medico', 'Médico'], ['paciente', 'Paciente'], ['mae', 'Mãe'], ['responsavel', 'Responsável'], ['outro', 'Outro']], 'Campos 19 a 23 preenchidos por (campo 18)')}
        ${pa.preenchidoPor === 'outro' ? campo({ rot: 'Nome de quem preenche', bind: 'paciente.outroNome' }) + campo({ rot: 'CPF de quem preenche', bind: 'paciente.outroCpf', mascara: 'cpf', modo: 'numeric', valido: cpfValido }) : ''}
        ${okDados ? '<button class="link" data-acao="fecharDados">Recolher</button>' : ''}`}</section>`;
      // 6. emissão
      h += `<section class="sec" id="sec-emissao">${secTitulo(nSec, 'Emissão', true)}
        ${chips('semData', [['false', 'Com a data de hoje (' + hoje() + ')'], ['true', 'Sem data']], 'Data no LME e na receita')}
        ${R.semData ? `<p class="mini">A data fica em branco para ser preenchida à mão. A receita de controle especial vale 30 dias a partir da data (art. 52 da Portaria 344/1998).</p>
          ${chips('vias', [[1, '1 conjunto'], [2, '2 conjuntos'], [3, '3 conjuntos']], 'Quantos conjuntos de LME e receita (para os próximos semestres)')}` : ''}
        ${p && p.ter ? chips('incluirTer', [['true', 'Incluir o Termo de Esclarecimento'], ['false', 'Sem o Termo']], 'Termo de Esclarecimento e Responsabilidade') : ''}
        ${chips('incluirRelacao', [['true', 'Incluir'], ['false', 'Não incluir']], 'Folha para o paciente: o que levar à farmácia')}
        ${R.incluirRelacao !== false ? `${opcoesLevar().length ? `<span class="rotulo-mini">Exames e laudos que ele deve levar</span><div class="chips">${opcoesLevar().map((o, k) => `<button type="button" data-acao="levar" data-k="${k}" aria-pressed="${!!levaMarcado(o)}">${esc(o.t)}</button>`).join('')}</div>` : ''}
          ${campo({ rot: 'Outros documentos ou exames', bind: 'levarOutros', placeholder: 'Separe com ponto e vírgula' })}` : ''}</section>`;
    }
    return {
      titulo: 'Nova guia',
      html: h,
      rodape: `<div class="andamento" role="status"><div class="barra"><i style="width:${Math.round(and.feitas / and.total * 100)}%"></i></div><span>${pend.length ? 'Falta: ' + esc(and.proxima) : 'Tudo preenchido'}</span></div><button class="botao" data-acao="gerar">${pend.length ? 'Continuar' : 'Gerar guia em PDF'}</button>`
    };
  };
  function blocoMed(it, i) {
    const m = MED[it.c], f = forma(m), q = quantidades(it), rec = recDe(m), b = `meds.${i}`;
    const salvas = (posologias[it.c] || []).filter(p => !(p.dose === it.dose && p.freq === it.freq && p.via === it.via)).slice(0, 3);
    const doses = f === 'liquido_oral' ? [['1', '1 mL'], ['2', '2 mL'], ['2.5', '2,5 mL'], ['5', '5 mL'], ['10', '10 mL']]
      : f === 'oftalmica' ? [['1', '1 gota'], ['2', '2 gotas']] : f === 'topica' ? [] : [['0.5', '½'], ['1', '1'], ['1.5', '1½'], ['2', '2'], ['3', '3'], ['4', '4']];
    const principais = f === 'injetavel' ? ['1d', '1s', '14d', '28d', '1m', '3m'] : ['1d', '2d', '3d', '4d'];
    const todas = f === 'injetavel' ? FREQ : FREQ.filter(x => !['2m', '6m'].includes(x[0]));
    const verTodas = (ui.maisFreq || {})[i] || !principais.includes(it.freq);
    const freqs = verTodas ? todas : todas.filter(x => principais.includes(x[0]));
    const acima = m.max && q.some(x => +x > m.max);
    return `<div class="med-bloco"><div class="topo-med"><b>${esc(m.n)}</b><button class="link" data-acao="removerMed" data-i="${i}" aria-label="Remover ${esc(m.n)}">Remover</button></div>
      <div>${selo(REC[rec][0], REC[rec][1])}${m.max ? selo('máx. ' + m.max + '/mês no SIGTAP', 'cinza') : ''}</div>
      ${rec.startsWith('notif') ? `<div class="aviso alerta">Exige ${esc(REC[rec][0])} (talonário da Vigilância Sanitária). O LME sai normalmente; esta receita não é gerada pelo app.${m.ctl && m.ctl.nota ? ' ' + esc(m.ctl.nota) : ''}</div>` : (m.ctl && m.ctl.nota ? `<p class="mini">${esc(m.ctl.nota)}</p>` : '')}
      ${salvas.length ? `<span class="rotulo-mini">Posologias que você já usou</span><div class="chips">${salvas.map((p, k) => `<button type="button" data-acao="usarPos" data-i="${i}" data-k="${k}">${esc(rotuloPos(p))}</button>`).join('')}</div>` : ''}
      ${doses.length ? chips(`${b}.dose`, doses, f === 'liquido_oral' ? 'Dose por tomada' : f === 'oftalmica' ? 'Gotas por aplicação' : `Dose por tomada (${unidadeTexto(m, 2)})`) : ''}
      ${chips(`${b}.freq`, freqs.map(x => [x[0], x[1]]), 'Frequência')}${verTodas ? '' : `<button class="link" data-acao="maisFreq" data-i="${i}" style="margin-top:-6px">Outras frequências</button>`}
      ${f === 'injetavel' ? chips(`${b}.via`, [['subcutanea', 'Subcutânea'], ['intramuscular', 'Intramuscular'], ['intravenosa', 'Intravenosa']], 'Via') : ''}
      <div class="resumo-pos"><b>Receita:</b> ${esc(textoPosologia(it))}<br><b>LME:</b> ${q.map(x => x === '' ? '—' : x).join(' · ')} ${esc(unidadeTexto(m, 2))} por mês</div>
      <div class="chips" style="margin-top:8px"><button type="button" data-acao="manual" data-i="${i}" aria-pressed="${!!it.manual}">${it.manual ? 'Quantidades ajustadas mês a mês' : 'Ajustar quantidade mês a mês (titulação)'}</button></div>
      ${it.manual ? `<div class="meses" role="group" aria-label="Quantidade por mês">${Array.from({ length: 6 }, (_, k) => k < R.meses ? `<div><label for="q${i}_${k}">${k + 1}º mês</label><input id="q${i}_${k}" inputmode="numeric" data-qtd="${i}" data-mes="${k}" value="${esc(q[k])}" class="${m.max && +q[k] > m.max ? 'invalido' : ''}"></div>` : `<div><label>${k + 1}º mês</label><input disabled aria-label="fora da duração"></div>`).join('')}</div>` : ''}
      ${acima ? `<div class="aviso alerta">Acima do máximo mensal do SIGTAP (${m.max}).</div>` : ''}</div>`;
  }
  function listaCid(q) {
    const n = norm(q).replace(/\./g, '').trim(); if (n.length < 2) return '';
    const termos = n.split(/\s+/);
    const res = Object.entries(B.cids).filter(([c, v]) => { const alvo = norm(c + ' ' + v.n); return termos.every(t => alvo.includes(t)); })
      .sort((a, b) => (norm(a[0]).startsWith(n) ? 0 : 1) - (norm(b[0]).startsWith(n) ? 0 : 1) || a[0].localeCompare(b[0])).slice(0, 12);
    if (!res.length) return '<p class="vazio" style="padding:14px">Nenhum CID com medicamento no Componente Especializado. Tente outro termo ou busque pelo medicamento.</p>';
    return res.map(([c, v]) => `<button class="item" data-acao="escolherCid" data-cid="${c}"><span class="codigo">${esc(v.f)}</span><span class="corpo"><span class="t">${esc(v.n)}</span><span class="s">${v.m.length} apresentaç${v.m.length === 1 ? 'ão' : 'ões'}${v.p.length ? ' · ' + esc(P[v.p[0]].titulo) : ''}</span></span></button>`).join('');
  }
  function listaMedDiag(q) {
    const n = norm(q).trim(); if (n.length < 2) return '';
    if (ui.medDiag) { const m = MED[ui.medDiag]; return `<p class="mini" style="padding:10px 14px 0">CIDs aceitos para ${esc(m.n)}:</p>` + m.cids.map(c => { const v = B.cids[c]; return `<button class="item" data-acao="escolherCid" data-cid="${c}" data-med="${m.c}"><span class="codigo">${esc(v.f)}</span><span class="corpo"><span class="t">${esc(v.n)}</span></span></button>`; }).join(''); }
    const res = B.medicamentos.filter(m => n.split(/\s+/).every(t => norm(m.n).includes(t))).slice(0, 12);
    return res.length ? res.map(m => `<button class="item" data-acao="medDiag" data-med="${m.c}"><span class="corpo"><span class="t">${esc(m.n)}</span><span class="s">${m.cids.length} CID${m.cids.length > 1 ? 's' : ''}</span></span></button>`).join('') : '<p class="vazio" style="padding:14px">Medicamento não encontrado no Componente Especializado.</p>';
  }
  const listaMedsDisp = l => l.length ? l.slice(0, 40).map(m => `<button class="item" data-acao="addMed" data-med="${m.c}"><span class="corpo"><span class="t">${esc(m.n)}</span><span class="s">${esc(REC[recDe(m)][0])}</span></span><span aria-hidden="true" style="color:var(--acento);font-size:24px">+</span></button>`).join('') : '<p class="vazio" style="padding:14px">Nada encontrado com esse filtro.</p>';

  T.pronto = () => {
    const pc = pcdtPrincipal(), p = pc && P[pc], cur = pc && CUR[pc];
    const sel = cur ? substanciasSelecionadas(cur) : [];
    const cl = cur ? cur.checklist.filter(x => !x.substancia || sel.includes(x.substancia)) : [];
    const marca = { obrigatorio: '!', criterio_medico: 'i', condicional: '?', monitoramento: '↻' };
    const rotTipo = { obrigatorio: 'Exigido pelo PCDT', criterio_medico: 'A critério do médico', condicional: 'Conforme o medicamento', monitoramento: 'Acompanhamento' };
    const fora = R.meds.filter(it => recDe(MED[it.c]).startsWith('notif'));
    return {
      titulo: 'Guia pronta', semVoltar: true,
      html: `<div class="aviso ok"><b>PDF gerado e guia salva no histórico.</b> ${esc(ui.pdfResumo || '')}</div>
        <button class="botao" data-acao="abrirPdf" style="margin:6px 0 10px">Abrir ou compartilhar o PDF</button>
        ${(() => { const salvo = modelosLme.find(x => x.origem === R.id);
          return salvo ? `<div class="cartao"><span class="mini">Modelo de LME</span><p class="pequeno" style="margin:4px 0 0">✓ Salvo como <b>${esc(salvo.nome)}</b>. Aparece na tela inicial para a próxima guia.</p></div>`
            : `<div class="cartao"><span class="mini">Modelo de LME</span><p class="pequeno" style="margin:4px 0 10px">Salve esta guia como modelo. Na próxima, ela já vem com o CID, os medicamentos, a posologia e as informações clínicas: falta só o paciente.</p>
              <label class="campo" style="margin-bottom:10px"><span class="rot">Nome do modelo</span><input type="text" id="nomeModelo" value="${esc(nomeModeloPadrao())}" maxlength="80" autocomplete="off"></label>
              <button class="botao sec" data-acao="salvarModelo">Salvar como modelo</button></div>`; })()}
        <p class="pequeno">Assine e carimbe o LME (campo 17) e a receita. O paciente ou responsável assina o campo 23 do LME${p && p.ter && R.incluirTer ? ' e o Termo de Esclarecimento' : ''}.</p>
        ${(() => { const falta = exigidos().filter(x => !x.res && x.regra.tipo !== 'recomendado'); return falta.length ? `<div class="aviso alerta"><b>Documento exigido não incluído:</b> ${falta.map(x => esc(x.def.nome)).join('; ')}. Leve preenchido à mão ou volte à guia para preencher.</div>` : ''; })()}
        ${fora.length ? `<div class="aviso alerta"><b>Receita não incluída:</b> ${fora.map(it => esc(MED[it.c].n) + ' exige ' + esc(REC[recDe(MED[it.c])][0])).join('; ')}. Use o talonário numerado fornecido pela Vigilância Sanitária.</div>` : ''}
        <div class="titulo-grande" style="font-size:24px">O que o PCDT pede</div>
        ${p ? `<div class="cartao"><span class="mini">Protocolo Clínico e Diretrizes Terapêuticas</span><h3>${esc(p.titulo)}</h3><p class="pequeno">${esc(p.portaria || '')}</p><a class="link" href="${esc(p.url)}" target="_blank" rel="noopener">Abrir o PCDT oficial</a></div>` : '<div class="aviso alerta">PCDT não identificado automaticamente para este CID.</div>'}
        ${cur ? `<div class="cartao">${cl.map(x => `<div class="check"><span class="marca ${x.tipo}" aria-hidden="true">${marca[x.tipo]}</span><div><b>${esc(x.item)}</b><br><span class="mini">${rotTipo[x.tipo]} · ${/^\d/.test(String(x.pagina)) ? 'p. ' : ''}${x.pagina}</span><p class="pequeno" style="margin:4px 0 0">${esc(x.fonte)}</p></div></div>`).join('')}<p class="mini" style="margin-top:8px">${esc(cur.revisao.status)}.</p></div>` : ''}
        ${p ? blocoAutomatico(p, !!cur) : ''}
        <p class="mini">A documentação pessoal exigida pela farmácia (documento com foto, comprovante de residência, cartão SUS) varia entre os estados.</p>`,
      rodape: `<button class="botao sec" data-acao="irInicio">Início</button><button class="botao" data-acao="nova">Nova guia</button>`
    };
  };
  function blocoAutomatico(p, temCurado) {
    const secs = [['inclusao', 'Critérios de inclusão'], ['exclusao', 'Critérios de exclusão'], ['monitoramento', 'Monitoramento'], ['casos_especiais', 'Casos especiais']];
    return `${!temCurado && p.termos.length ? `<h2>Exames e escalas citados no PCDT</h2><div class="cartao"><p class="pequeno">Termos encontrados nas seções de diagnóstico, inclusão e monitoramento. Toque para ver o trecho.</p>
      ${p.termos.map(t => `<details class="secao" style="box-shadow:none;margin:6px 0;background:var(--fundo)"><summary>${esc(t.termo)}</summary><div class="dentro"><div class="literal">${esc(t.trecho)}</div></div></details>`).join('')}</div>` : ''}
      <h2>Texto do PCDT</h2>${secs.filter(([k]) => p.secoes[k]).map(([k, r]) => `<details class="secao"><summary>${r}</summary><div class="dentro"><div class="literal">${esc(p.secoes[k].texto)}</div><p class="fonte">Texto literal do PCDT, p. ${p.secoes[k].paginas.join('–')}.</p></div></details>`).join('')}`;
  }

  /* ================= render ================= */
  function ir(nova, empilhar = true) { if (empilhar && tela !== nova) historico.push(tela); tela = nova; render(); window.scrollTo(0, 0); }
  function voltar() { tela = historico.pop() || 'inicio'; render(); }
  let atual = null;
  function render() {
    if (tela === 'guia' && !R) R = novaGuia();
    const t = T[tela](); atual = t;
    const foco = document.activeElement && (document.activeElement.dataset.bind || document.activeElement.id);
    const pos = document.activeElement && document.activeElement.selectionStart;
    $app.innerHTML = `<header class="topo"><div class="topo-linha"><div class="lado">${!t.raiz && !t.semVoltar ? '<button class="link" data-acao="voltar" aria-label="Voltar">‹ Voltar</button>' : ''}</div>
      <h1>${esc(t.titulo)}</h1><div class="lado dir">${!t.raiz ? '<button class="link" data-acao="irInicio">Início</button>' : ''}</div></div></header>
      <main class="conteudo">${t.html}</main>${t.rodape ? `<div class="rodape"><div>${t.rodape}</div></div>` : ''}`;
    if (foco) { const el = document.querySelector(`[data-bind="${foco}"]`) || document.getElementById(foco); if (el && el.tagName !== 'BUTTON') { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (e) { /* tipo sem seleção */ } } }
  }
  const rerender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

  /* ================= ações ================= */
  function carregarPaciente(pid) { const p = pacientes[pid]; if (!p) return; R.pacienteId = pid; R.paciente = Object.assign(pacienteVazio(), copia(p)); salvar(); }
  function escolherCid(c, medInicial) {
    R.cid = c; R.clinica.diagnostico = B.cids[c].n;
    const aceitos = new Set(B.cids[c].m); const antes = R.meds.length; R.meds = R.meds.filter(it => aceitos.has(it.c));
    if (R.meds.length < antes) toast('Medicamentos não aceitos para este CID foram retirados.');
    if (medInicial && !R.meds.some(it => it.c === medInicial)) R.meds.push(novoItem(medInicial));
    ui.buscaCid = ''; ui.medDiag = null; ui.modoDiag = 'cid'; ui.buscaMed = ''; salvar(); rerender();
  }
  function rolarPara(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  document.addEventListener('click', async ev => {
    const el = ev.target.closest('[data-ir],[data-acao],[data-set]'); if (!el) return;
    if (el.dataset.set) {
      let v = el.dataset.valor; const cam = el.dataset.set;
      if (/^(meses|vias|ajustes\.diasMes|ajustes\.mesesPadrao|ajustes\.avisoDias|perfil\.estabAtual)$/.test(cam)) v = +v;
      if (/^(semData|incluirTer|incluirRelacao|ajustes\.trava)$/.test(cam)) v = v === 'true';
      setar(cam, v);
      if (/^meds\.\d+\.(dose|freq|via)$/.test(cam)) { const it = R.meds[+cam.split('.')[1]]; it.manual = it.manual && !calculavel(MED[it.c]); }
      if (cam === 'paciente.docTipo') setar('paciente.doc', '');
      if (cam === 'incluirRelacao') setar('ajustes.incluirRelacao', v);
      if (cam === 'ajustes.avisoDias') {
        rerender(); const r = await REN.agendar(guias, v, true);
        if (r === 'negado') { setar('ajustes.avisoDias', 0); rerender(); toast('Permita as notificações do LME Pronto nos Ajustes do iPhone.'); }
        else if (r === 'indisponivel' && v) { setar('ajustes.avisoDias', 0); rerender(); toast('O lembrete só funciona no app instalado no iPhone.'); }
        return;
      }
      rerender(); return;
    }
    if (el.dataset.ir) { ir(el.dataset.ir); return; }
    const a = el.dataset.acao;
    switch (a) {
      case 'voltar': voltar(); break;
      case 'concluirPerfil': {
        sincronizarCampos(); const f = faltasPerfil();
        if (!f.length) { voltar(); break; }
        atualizarRodape(); toast('Falta preencher: ' + f.join(', ') + '.'); break;
      }
      case 'irInicio': historico = []; ir('inicio', false); break;
      case 'nova': R = novaGuia(); salvar(); historico = ['inicio']; ir('guia', false); setTimeout(() => { const n = document.querySelector('[data-bind="paciente.nome"]'); if (n) n.focus(); }, 50); break;
      case 'descartar': if (confirmar(el, 'Toque de novo para descartar')) { R = null; store.apagar(K.rascunho); rerender(); } break;
      case 'verPaciente': ui.pacienteVer = el.dataset.pid; ui.buscaPac = ''; ir('paciente'); break;
      case 'novaParaPaciente': R = novaGuia(); carregarPaciente(el.dataset.pid); historico = ['inicio']; ir('guia', false); break;
      case 'escolherPaciente': carregarPaciente(el.dataset.pid); rerender(); toast('Dados do paciente carregados.'); break;
      case 'repetir': { const g = guias.find(x => x.id === el.dataset.gid); R = Object.assign(REN.completar(copia(g.snap), ajustes.incluirRelacao), { id: uid(), semData: g.semData, vias: g.vias || 1 }); if (pacientes[g.pacienteId]) R.paciente = Object.assign(pacienteVazio(), copia(pacientes[g.pacienteId])); R.pacienteId = g.pacienteId; if (!B.cids[R.cid]) R.cid = null; salvar(); historico = ['inicio']; ir('guia', false); toast('Guia copiada. Confira e gere o PDF.'); break; }
      case 'reabrir': { const g = guias.find(x => x.id === el.dataset.gid); const salvo = R; R = copia(g.snap); try { const bytes = await montarPdf(g.semData, g.vias || 1, g.dataEmissao); entregar(bytes, nomeArquivo(g.snap.paciente.nome, g.dataEmissao)); } catch (e) { toast('Erro ao gerar o PDF: ' + e.message); } finally { R = salvo; } break; }
      case 'naoRenovar': if (confirmar(el, 'Toque de novo')) { const g = guias.find(x => x.id === el.dataset.gid); if (g) { g.semRenovacao = true; store.gravar(K.guias, guias); REN.agendar(guias, ajustes.avisoDias); } rerender(); } break;
      case 'todasRenov': ui.todasRenov = true; rerender(); break;
      case 'levar': { const o = opcoesLevar()[+el.dataset.k]; R.levar = R.levar || {}; R.levar[o.t] = !levaMarcado(o); salvar(); rerender(); break; }
      case 'exemplo': await gerarExemplo(el); break;
      case 'fazerBackup': {
        const s = document.getElementById('senhaBackup').value; if (s.length < 8) { toast('Use uma senha com pelo menos 8 caracteres.'); break; }
        salvar(); el.disabled = true;
        try { const b = await window.LMEBackup.exportar(Object.values(K), s); await entregar(b, `Backup_LME_Pronto_${hoje().split('/').reverse().join('-')}.lmebackup`, 'application/octet-stream'); }
        catch (e) { toast('Não foi possível fazer o backup.'); } finally { el.disabled = false; }
        break;
      }
      case 'restaurarBackup': {
        const s = document.getElementById('senhaBackup').value; if (!s) { toast('Digite a senha do backup primeiro.'); break; }
        if ((guias.length || Object.keys(pacientes).length) && el.dataset.armado !== '1') { confirmar(el, 'Toque de novo: substitui os dados atuais'); break; }
        const ent = document.createElement('input'); ent.type = 'file'; ent.className = 'sr';
        ent.onchange = async () => {
          const f = ent.files[0]; ent.remove(); if (!f) return;
          try { clearTimeout(tSalvar); await window.LMEBackup.restaurar(Object.values(K), new Uint8Array(await f.arrayBuffer()), s); location.reload(); } catch (e) { toast(e.message); }
        };
        document.body.append(ent); ent.click(); break;
      }
      case 'atualizarBase': {
        el.disabled = true; el.textContent = 'Verificando…';
        const r = await window.LMEBaseSigtap.verificar(BASE_APP, B); el.disabled = false; el.textContent = 'Verificar atualização';
        if (!r.ok || r.igual) { toast(r.msg); break; }
        salvar(); toast(`Base ${r.competencia.slice(4)}/${r.competencia.slice(0, 4)} instalada.`); setTimeout(() => location.reload(), 1200); break;
      }
      case 'excluirGuia': if (confirmar(el, 'Confirmar')) { guias = guias.filter(x => x.id !== el.dataset.gid); store.gravar(K.guias, guias); REN.agendar(guias, ajustes.avisoDias); rerender(); } break;
      case 'modoDiag': ui.modoDiag = ui.modoDiag === 'cid' ? 'med' : 'cid'; ui.buscaCid = ''; ui.medDiag = null; rerender(); setTimeout(() => { const b = document.getElementById('buscaCid'); if (b) b.focus(); }, 30); break;
      case 'medDiag': { const m = MED[el.dataset.med]; if (m.cids.length === 1) escolherCid(m.cids[0], m.c); else { ui.medDiag = m.c; document.getElementById('ac-medDiag').innerHTML = listaMedDiag(ui.buscaCid); } break; }
      case 'escolherCid': escolherCid(el.dataset.cid, el.dataset.med); setTimeout(() => rolarPara('sec-med'), 60); break;
      case 'trocarCid': R.cid = null; salvar(); rerender(); setTimeout(() => { const b = document.getElementById('buscaCid'); if (b) b.focus(); }, 30); break;
      case 'addMed': if (R.meds.length < 6) { R.meds.push(novoItem(el.dataset.med)); ui.buscaMed = ''; salvar(); rerender(); } break;
      case 'removerMed': R.meds.splice(+el.dataset.i, 1); salvar(); rerender(); break;
      case 'usarPos': { const it = R.meds[+el.dataset.i]; const salvas = (posologias[it.c] || []).filter(p => !(p.dose === it.dose && p.freq === it.freq && p.via === it.via)); Object.assign(it, copia(salvas[+el.dataset.k])); salvar(); rerender(); break; }
      case 'manual': { const it = R.meds[+el.dataset.i]; if (!it.manual) { it.quantidades = quantidades(it); it.manual = true; } else if (calculavel(MED[it.c])) it.manual = false; salvar(); rerender(); break; }
      case 'usarModelo': {
        const doCid = (modelos.cid[R.cid] || []), doMed = R.meds.flatMap(it => modelos.med[it.c] || []); const vistos = new Set();
        const todos = [...doCid, ...doMed].filter(x => !vistos.has(x.texto) && vistos.add(x.texto));
        R.clinica.anamnese = todos[+el.dataset.k].texto; R.clinica.autoTexto = ''; salvar(); rerender(); toast('Modelo aplicado. Ajuste se precisar.'); break;
      }
      case 'inserirCurado': {
        const cur = CUR[pcdtPrincipal()], txt = textoCurado(cur, R.clinica.respostas); if (!txt) { toast('Responda às perguntas primeiro.'); break; }
        const c = R.clinica; let resto = c.anamnese; if (c.autoTexto && resto.startsWith(c.autoTexto)) resto = resto.slice(c.autoTexto.length).replace(/^\s+/, '');
        c.anamnese = txt + (resto ? '\n' + resto : ''); c.autoTexto = txt; salvar(); rerender(); break;
      }
      case 'addTrat': { const c = R.clinica; const n = el.dataset.n; if (!norm(c.tratRelato).includes(norm(n))) c.tratRelato = c.tratRelato ? c.tratRelato.replace(/[.\s]+$/, '') + ', ' + n : n; salvar(); rerender(); break; }
      case 'maisFreq': ui.maisFreq = Object.assign(ui.maisFreq || {}, { [el.dataset.i]: true }); rerender(); break;
      case 'abrirInst': ui.inst = el.dataset.inst; ir('instrumento'); break;
      case 'limparInst': if (confirmar(el, 'Toque de novo para apagar')) { delete R.instrumentos[el.dataset.inst]; salvar(); rerender(); } break;
      case 'abrirDados': ui.dadosAbertos = true; rerender(); break;
      case 'fecharDados': ui.dadosAbertos = false; rerender(); break;
      case 'gerar': await gerar(); break;
      case 'abrirPdf': await entregar(ui.pdf, ui.pdfNome); NAT.pedirAvaliacao(guias.length); break;
      case 'escolherCnes': {
        const x = hospCnes(el.dataset.cnes); const est = perfil.estabelecimentos[perfil.estabAtual || 0];
        if (x && est) { est.cnes = x[0]; est.nome = x[1]; store.gravar(K.perfil, perfil); ui.buscaCnes = ''; rerender(); toast('CNES ' + x[0] + ' preenchido.'); }
        break;
      }
      case 'salvarModelo': { const n = document.getElementById('nomeModelo'); const m = salvarModeloLme(n ? n.value : ''); rerender(); toast('Modelo "' + m.nome + '" salvo.'); break; }
      case 'usarModeloLme': {
        // Rascunho com dados e ainda não emitido: pede um segundo toque antes de substituir.
        const pendente = tela === 'inicio' && R && (R.paciente.nome || R.cid || R.meds.length) && !guias.some(g => g.snap.id === R.id);
        const alvo = el.querySelector('.s') || el;
        if (pendente && alvo.dataset.armado !== '1') { alvo.dataset.armado = '1'; const o = alvo.textContent; alvo.textContent = 'Toque de novo: substitui a guia em andamento'; setTimeout(() => { if (alvo.isConnected) { alvo.dataset.armado = ''; alvo.textContent = o; } }, 4000); break; }
        usarModeloLme(el.dataset.mid); break;
      }
      case 'removerModelo': if (confirmar(el, 'Toque de novo')) { modelosLme = modelosLme.filter(x => x.id !== el.dataset.mid); store.gravar(K.modelosLme, modelosLme); rerender(); toast('Modelo removido.'); } break;
      case 'addEstab': perfil.estabelecimentos.push({ cnes: '', nome: '' }); perfil.estabAtual = perfil.estabelecimentos.length - 1; store.gravar(K.perfil, perfil); rerender(); break;
      case 'apagarTudo': if (confirmar(el, 'Toque de novo para apagar tudo')) { Object.values(K).forEach(store.apagar); perfil = copia(perfilPadrao); ajustes = copia(ajustesPadrao); pacientes = {}; guias = []; modelos = { cid: {}, med: {} }; posologias = {}; modelosLme = []; R = null; REN.agendar([], 0); historico = []; ir('inicio', false); toast('Dados apagados.'); } break;
    }
  });
  let tRender;
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.ac === 'cnes') { ui.buscaCnes = el.value; document.getElementById('ac-cnes').innerHTML = listaCnes(el.value); return; }
    if (el.dataset.ac === 'pacInicio') { ui.buscaPac = el.value; document.getElementById('ac-pacInicio').innerHTML = listaPacientes(el.value, 'verPaciente'); return; }
    if (el.dataset.ac === 'cid' || el.dataset.ac === 'medDiag') { ui.buscaCid = el.value; ui.medDiag = null; document.getElementById('ac-' + el.dataset.ac).innerHTML = el.dataset.ac === 'cid' ? listaCid(el.value) : listaMedDiag(el.value); return; }
    if (el.dataset.ac === 'med') { ui.buscaMed = el.value; const nb = norm(el.value).trim(); const disp = medsDoCid(R.cid).filter(m => !R.meds.some(it => it.c === m.c)); document.getElementById('ac-med').innerHTML = listaMedsDisp(disp.filter(m => !nb || nb.split(/\s+/).every(t => norm(m.n).includes(t)))); return; }
    if (el.dataset.qtd != null) { const it = R.meds[+el.dataset.qtd]; el.value = mascaras.qtd(el.value); it.quantidades[+el.dataset.mes] = el.value; salvarDepois(); clearTimeout(tRender); tRender = setTimeout(atualizarRodape, 300); return; }
    if (!el.dataset.bind) return;
    if (el.dataset.mascara && mascaras[el.dataset.mascara]) el.value = mascaras[el.dataset.mascara](el.value);
    setar(el.dataset.bind, el.value);
    if (el.dataset.ac === 'pac') {
      R.pacienteId = null;
      const n = norm(el.value).trim(); const lista = document.getElementById('ac-pac');
      if (lista) lista.innerHTML = n.length >= 2 ? listaPacientes(el.value, 'escolherPaciente') : '';
    }
    const mCnes = /^perfil\.estabelecimentos\.(\d+)\.cnes$/.exec(el.dataset.bind);
    if (mCnes) {
      const est = perfil.estabelecimentos[+mCnes[1]], x = so(el.value).length === 7 && hospCnes(el.value);
      if (x && !est.nome.trim()) { est.nome = x[1]; store.gravar(K.perfil, perfil); const n = document.querySelector(`[data-bind="perfil.estabelecimentos.${mCnes[1]}.nome"]`); if (n) n.value = x[1]; }
      const cf = document.getElementById('cnes-confere'); if (cf) cf.innerHTML = confereCnes(est);
    }
    if (el.dataset.bind === 'clinica.anamnese') { const c = document.getElementById('cont'); if (c) c.textContent = el.value.length + ' caracteres'; }
    clearTimeout(tRender); tRender = setTimeout(/^(clinica\.respostas|instrumentos\.)/.test(el.dataset.bind) ? rerender : atualizarRodape, 400);
  });
  // Validação ao sair do campo, sem redesenhar a tela (redesenhar roubaria o foco do próximo campo).
  document.addEventListener('change', ev => {
    const el = ev.target; const b = el.dataset.bind; if (!b) return;
    if (el.matches('input, textarea, select')) { let v = el.value; if (el.dataset.mascara && mascaras[el.dataset.mascara]) v = mascaras[el.dataset.mascara](v); if (String(ler(b) ?? '') !== v) { el.value = v; setar(b, v); } }
    const val = /cns$/.test(b) || (b === 'paciente.doc' && R && R.paciente.docTipo === 'cns') ? cnsValido : /(outroCpf)$/.test(b) || b === 'paciente.doc' ? cpfValido : null;
    if (val) {
      const inv = el.value && !val(el.value); el.classList.toggle('invalido', !!inv);
      let msg = el.parentElement.querySelector('.msg-erro');
      if (inv && !msg) { msg = document.createElement('span'); msg.className = 'msg-erro'; msg.setAttribute('role', 'alert'); msg.textContent = 'Número inválido. Confira os dígitos.'; el.insertAdjacentElement('afterend', msg); }
      if (!inv && msg) msg.remove();
    }
    atualizarRodape();
  });
  document.addEventListener('focusout', () => { if (tela === 'perfil') { sincronizarCampos(); setTimeout(atualizarRodape, 0); } });
  function atualizarRodape() { const r = document.querySelector('.rodape > div'); if (!r || !T[tela]) return; const t = T[tela](); if (!t.rodape || r.innerHTML === t.rodape) return;
    // Troca o texto sem recriar o botão: recriá-lo ao sair de um campo fazia o primeiro toque se perder.
    const novo = document.createElement('div'); novo.innerHTML = t.rodape; const a = [...r.children], b = [...novo.children];
    if (a.length !== b.length || a.some((x, i) => x.tagName !== b[i].tagName || x.dataset.acao !== b[i].dataset.acao)) { r.innerHTML = t.rodape; return; }
    a.forEach((x, i) => { if (x.className !== b[i].className) x.className = b[i].className; if (x.innerHTML !== b[i].innerHTML) x.innerHTML = b[i].innerHTML; });
  }

  /* ================= geração ================= */
  function nomeArquivo(nome, data) { const n = (nome || 'paciente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, ''); return `Guia_LME_${n}_${(data || hoje()).replace(/\//g, '-')}.pdf`; }
  function dadosLME(semData, data) {
    const est = perfil.estabelecimentos[perfil.estabAtual] || {}, pa = R.paciente;
    return {
      cnes: so(est.cnes), estabelecimento: est.nome, paciente: pa.nome.trim(), mae: pa.mae.trim(), peso: so(pa.peso), altura: so(pa.altura),
      medicamentos: R.meds.map(it => ({ nome: MED[it.c].n, quantidades: quantidades(it) })),
      cid: cidFmt(R.cid), diagnostico: R.clinica.diagnostico, anamnese: R.clinica.anamnese.trim(), tratPrevio: R.clinica.tratPrevio, tratRelato: R.clinica.tratRelato,
      incapaz: pa.incapaz, responsavel: pa.responsavel, medico: perfil.nome, cnsMedico: mascaras.cns(perfil.cns), data: semData ? '' : data,
      preenchidoPor: pa.preenchidoPor, outroNome: pa.outroNome, outroCpf: pa.outroCpf, raca: pa.raca, etnia: pa.etnia, tel1: pa.tel1, tel2: pa.tel2,
      docTipo: pa.docTipo, doc: pa.doc, email: pa.email
    };
  }
  function receitasDaGuia() {
    const X = window.LMEPDF.extenso;
    const itemRec = it => {
      const m = MED[it.c], q = quantidades(it).reduce((s, x) => s + (+x || 0), 0);
      const qs = quantidades(it); const variavel = new Set(qs).size > 1;
      const titulacao = variavel ? ` Quantidade por mês, conforme o LME: ${qs.slice(0, -1).join(', ')} e ${qs[qs.length - 1]} ${unidadeTexto(m, 2)}.` : '';
      return { nome: m.n, qtd: q, extenso: X(q, feminino(m)), unidadeTxt: unidadeTexto(m, q), posologia: textoPosologia(it) + titulacao, continuo: true, m };
    };
    const simples = R.meds.filter(it => recDe(MED[it.c]) === 'simples').map(itemRec);
    const especiais = R.meds.filter(it => recDe(MED[it.c]) === 'especial').map(itemRec);
    const out = [];
    if (simples.length) out.push({ tipo: 'simples', itens: simples });
    for (let i = 0; i < especiais.length; i += 3) {             // art. 57: até 3 substâncias C1 por receita
      const grupo = especiais.slice(i, i + 3);
      const precisaJust = R.meses > 2 && grupo.some(x => !(x.m.ctl && x.m.ctl.cl));   // art. 59: até 60 dias, exceto antiparkinsonianos e anticonvulsivantes
      const just = precisaJust ? `Justificativa (art. 60 da Portaria SVS/MS nº 344/1998): quantidade para ${R.meses} meses de tratamento contínuo pelo Componente Especializado da Assistência Farmacêutica. CID-10: ${cidFmt(R.cid)} - ${R.clinica.diagnostico}. Posologia conforme descrita acima.` : '';
      out.push({ tipo: 'especial', itens: grupo, justificativa: just });
    }
    return out;
  }
  async function montarPdf(semData, vias, data) {
    const pc = pcdtPrincipal(), p = pc && P[pc], cur = pc && CUR[pc];
    const subs = cur ? substanciasSelecionadas(cur) : R.meds.map(it => norm(MED[it.c].n).replace(/^(cloridrato|bromidrato|maleato|mesilato|fumarato|succinato|acetato|sulfato|citrato|hemitartarato|tartarato) de /, '').split(/[ (]/)[0]);
    const pa = R.paciente;
    return window.LMEPDF.gerarPacote({
      vias: semData ? vias : 1,
      lme: dadosLME(semData, data),
      receitas: receitasDaGuia(),
      anexos: anexosDaGuia(semData ? '' : data),
      relacao: R.incluirRelacao ? relacaoDaGuia(semData, data) : null,   // guias antigas, sem este campo, saem como foram emitidas
      receitaDados: { data: semData ? '' : data, paciente: { nome: pa.nome.trim(), endereco: pa.endereco }, medico: { nome: perfil.nome, crm: perfil.crm, uf: perfil.uf.toUpperCase(), rqe: perfil.rqe, especialidade: perfil.especialidade, endereco: perfil.endereco, cidade: perfil.cidade, ufEndereco: (perfil.ufEndereco || '').toUpperCase(), telefone: perfil.telefone } },
      ter: p && p.ter && R.incluirTer !== false ? { texto: p.ter, dados: { paciente: pa.nome.trim(), medico: perfil.nome, crm: perfil.crm, uf: perfil.uf.toUpperCase(), cnsPaciente: pa.docTipo === 'cns' ? pa.doc : '', responsavel: pa.incapaz === 'sim' ? pa.responsavel : '', substancias: subs }, meta: { titulo: p.titulo, portaria: p.portaria } } : null
    });
  }
  function lembrar() {
    // paciente
    const pid = R.pacienteId || uid(); R.pacienteId = pid;
    pacientes[pid] = Object.assign(copia(R.paciente), { atualizadoEm: new Date().toISOString() }); store.gravar(K.pacientes, pacientes);
    // modelos de anamnese por diagnóstico e por medicamento
    const txt = R.clinica.anamnese.trim();
    const add = (mapa, chave) => { const l = (mapa[chave] || []).filter(x => x.texto !== txt); l.unshift({ texto: txt, usadoEm: new Date().toISOString() }); mapa[chave] = l.slice(0, 5); };
    add(modelos.cid, R.cid); R.meds.forEach(it => add(modelos.med, it.c)); store.gravar(K.modelos, modelos);
    // posologias por medicamento
    R.meds.forEach(it => { if (it.manual) return; const p = { dose: it.dose, freq: it.freq, via: it.via }; const l = (posologias[it.c] || []).filter(x => !(x.dose === p.dose && x.freq === p.freq && x.via === p.via)); l.unshift(p); posologias[it.c] = l.slice(0, 5); });
    store.gravar(K.posologias, posologias);
  }
  async function gerarExemplo(bt) {
    const salvo = { R, perfil }; bt.disabled = true;
    try {
      const cid = B.cids.G301 ? 'G301' : Object.keys(B.cids)[0], med = medsDoCid(cid).find(m => /donepezila/i.test(m.n)) || medsDoCid(cid)[0];
      perfil = Object.assign(copia(perfilPadrao), { nome: 'Nome do Médico', crm: '0000', uf: 'AP', endereco: 'Rua de Exemplo, 100', cidade: 'Macapá', ufEndereco: 'AP', estabelecimentos: [{ cnes: '0000000', nome: 'Hospital de Exemplo' }] });
      R = Object.assign(novaGuia(), { cid, meses: 6, incluirTer: false, incluirRelacao: true });
      Object.assign(R.paciente, { nome: 'Paciente de Exemplo', mae: 'Mãe de Exemplo', peso: '70', altura: '165', raca: 'sem_informacao' });
      R.meds = [Object.assign({ c: med.c, manual: false, quantidades: [] }, { dose: '1', freq: '1d', via: 'oral' })];
      Object.assign(R.clinica, { diagnostico: B.cids[cid].n, anamnese: 'Texto de demonstração. Aqui entra o resumo clínico escrito pelo médico.', tratPrevio: 'nao' });
      await entregar(await window.LMEPDF.carimbarExemplo(await montarPdf(false, 1, hoje())), 'Exemplo_LME_Pronto.pdf');
    } catch (e) { toast('Não foi possível gerar o exemplo.'); } finally { R = salvo.R; perfil = salvo.perfil; bt.disabled = false; }
  }
  async function gerar() {
    const { p } = pendencias();
    if (p.length) { toast(p[0].t); if (p[0].alvo === 'perfil') ir('perfil'); else { if (p[0].alvo === 'sec-dados') { ui.dadosAbertos = true; rerender(); } rolarPara(p[0].alvo); } return; }
    const bt = document.querySelector('[data-acao="gerar"]'); if (bt) { bt.disabled = true; bt.textContent = 'Gerando…'; }
    try {
      const data = hoje();
      ui.pdf = await montarPdf(R.semData, R.vias, data); ui.pdfNome = nomeArquivo(R.paciente.nome, data);
      lembrar();
      const snap = copia(R); snap.meds.forEach(it => { it.info = copia(MED[it.c]); });   // guarda o medicamento junto, caso o código saia do SIGTAP
      const g = { id: uid(), pacienteId: R.pacienteId, emitidaEm: new Date().toISOString(), dataEmissao: data, semData: !!R.semData, vias: R.semData ? R.vias : 1, snap };
      guias.push(g); if (!store.gravar(K.guias, guias)) toast('Armazenamento cheio: exclua guias antigas.');
      REN.agendar(guias, ajustes.avisoDias);
      const recs = receitasDaGuia();
      ui.pdfResumo = `O PDF contém ${g.vias > 1 ? g.vias + ' conjuntos de ' : ''}LME${recs.length ? ' + ' + recs.map(r => r.tipo === 'especial' ? 'receita de controle especial (2 vias)' : 'receita').join(' + ') : ''}${pcdtPrincipal() && P[pcdtPrincipal()].ter && R.incluirTer !== false ? ' + Termo de Esclarecimento' : ''}${R.incluirRelacao ? ' + folha do paciente' : ''}${exigidos().filter(x => x.res).map(x => ' + ' + x.def.sigla).join('')}.`;
      salvar(); ir('pronto');
    } catch (e) { console.error(e); toast('Não foi possível gerar o PDF: ' + e.message); if (bt) { bt.disabled = false; bt.textContent = 'Gerar guia em PDF'; } }
  }
  // No app iOS (Capacitor): grava o PDF no cache e abre a planilha de compartilhamento nativa (imprimir, AirDrop, WhatsApp, Arquivos).
  async function entregarNativo(bytes, nome) {
    const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return false;
    const { Filesystem, Share } = C.Plugins; if (!Filesystem || !Share) return false;
    let s = ''; const u = new Uint8Array(bytes); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    const r = await Filesystem.writeFile({ path: nome, data: btoa(s), directory: 'CACHE' });
    try { await Share.share({ title: nome, files: [r.uri] }); } catch (e) { /* compartilhamento cancelado */ }
    return true;
  }
  async function entregar(bytes, nome, tipo = 'application/pdf') {
    if (!bytes) { toast('Gere o documento novamente.'); return; }
    try { if (await entregarNativo(bytes, nome)) return; } catch (e) { toast('Não foi possível abrir o compartilhamento: ' + e.message); return; }
    const dl = await downloadsP;
    if (dl) {
      try { await dl.save({ filename: nome, data: new Blob([bytes], { type: tipo }) }); toast('Arquivo pronto.'); }
      catch (e) { const c = e && e.code; if (c === 'declined') toast('Salvamento cancelado.'); else if (c === 'rate_limited') toast('Aguarde um instante e toque de novo.'); else if (c === 'host_unavailable') toast('Este app não salva arquivos. Abra o link no navegador para salvar o PDF.'); else toast('Não foi possível entregar o PDF (' + (c || 'erro') + ').'); }
      return;
    }
    try {
      const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.compartilharPDF;
      if (h && tipo === 'application/pdf') { let s = ''; const u = new Uint8Array(bytes); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); h.postMessage({ nome, base64: btoa(s) }); return; }
    } catch (e) { /* segue para o compartilhamento web */ }
    const blob = new Blob([bytes], { type: tipo });
    const arq = typeof File === 'function' ? new File([blob], nome, { type: tipo }) : null;
    if (arq && navigator.canShare && navigator.canShare({ files: [arq] })) { navigator.share({ files: [arq], title: nome }).catch(() => { /* cancelado */ }); return; }
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  window.LMEApp = { estado: () => ({ R, perfil, ajustes, tela, guias, pacientes, modelos, posologias, modelosLme }), quantidades: it => quantidades(it), textoPosologia, receitasDaGuia, pendencias, pdf: () => ui.pdf, cnsValido };
  render();
  REN.agendar(guias, ajustes.avisoDias);
  NAT.iniciarTrava(() => ajustes.trava !== false && Object.keys(pacientes).length > 0).then(() => { if (tela === 'ajustes') rerender(); });
})();
