/* Escalas, índices e fichas que acompanham o LME.
   Cada instrumento traz os itens, o cálculo do escore e a fonte. Cada regra liga um PCDT (e, quando o protocolo
   exige só para alguns medicamentos, as substâncias) aos instrumentos, com o critério do PCDT e a página.
   Os textos dos itens de DN4, LANSS, BASDAI, Harvey-Bradshaw e Ashworth modificada são os publicados nos PCDTs.
   MEEM, CDR, EDSS e BPRS aparecem como folhas de registro por domínio: o app não reproduz o texto das perguntas
   desses instrumentos, que têm direitos autorais próprios.
   Levantamento feito nos 108 PCDTs da base em 28/11/2026. Precisa de conferência clínica antes da publicação. */
(function () {
  const n = v => (v === '' || v == null || Number.isNaN(+String(v).replace(',', '.'))) ? null : +String(v).replace(',', '.');
  const fmt = (v, d = 1) => v == null ? '—' : String(+v.toFixed(d)).replace('.', ',');
  const zeroA = (a, b, rot = {}) => Array.from({ length: b - a + 1 }, (_, i) => [String(a + i), rot[a + i] ? `${a + i} · ${rot[a + i]}` : String(a + i)]);
  const simNao = (sim = 1) => [['0', 'Não'], [String(sim), 'Sim']];
  const tudo = (r, ids) => ids.every(id => n(r[id]) !== null);
  const soma = (r, ids) => ids.reduce((s, id) => s + (n(r[id]) || 0), 0);

  const I = {};

  /* ---------------- Dor crônica (PCDT Dor Crônica, Apêndice A) ---------------- */
  I.eva = {
    sigla: 'EVA', nome: 'Escala de intensidade da dor (visual analógica ou numérica)',
    fonte: { pcdt: 'dor-cronica', onde: 'Apêndice A, p. 37' },
    instrucao: 'Peça ao paciente que indique a intensidade da dor, de 0 (sem dor) a 10 (a pior dor imaginável).',
    itens: [
      { id: 'dor', rot: 'Intensidade da dor', tipo: 'opcoes', opcoes: zeroA(0, 10, { 0: 'sem dor', 10: 'pior dor imaginável' }) },
      { id: 'local', rot: 'Local da dor', tipo: 'texto', opcional: true },
      { id: 'periodo', rot: 'Período avaliado', tipo: 'opcoes', opcional: true, opcoes: [['agora', 'Agora'], ['24h', 'Últimas 24 horas'], ['semana', 'Última semana']] }
    ],
    calcular(r) { const v = n(r.dor); return v == null ? null : { escore: v, max: 10, texto: `${fmt(v, 0)}/10` }; }
  };
  I.dn4 = {
    sigla: 'DN4', nome: 'Questionário para diagnóstico de dor neuropática (DN4)',
    fonte: { pcdt: 'dor-cronica', onde: 'Apêndice A, p. 38' },
    instrucao: 'Questões 1 e 2: entrevista com o paciente. Questões 3 e 4: exame do paciente. 1 ponto para cada sim.',
    itens: [
      { grupo: 'Questão 1. A sua dor tem uma ou mais das seguintes características?' },
      { id: 'q1a', rot: 'Queimação', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q1b', rot: 'Sensação de frio dolorosa', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q1c', rot: 'Choque elétrico', tipo: 'opcoes', opcoes: simNao() },
      { grupo: 'Questão 2. Há presença de um ou mais dos seguintes sintomas na mesma área da sua dor?' },
      { id: 'q2a', rot: 'Formigamento', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q2b', rot: 'Alfinetada e agulhada', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q2c', rot: 'Adormecimento', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q2d', rot: 'Coceira', tipo: 'opcoes', opcoes: simNao() },
      { grupo: 'Questão 3. A dor está localizada numa área onde o exame físico pode revelar uma ou mais das seguintes características?' },
      { id: 'q3a', rot: 'Hipoestesia ao toque', tipo: 'opcoes', opcoes: simNao() },
      { id: 'q3b', rot: 'Hipoestesia à picada de agulha', tipo: 'opcoes', opcoes: simNao() },
      { grupo: 'Questão 4. Na área dolorosa, a dor pode ser causada ou aumentada por:' },
      { id: 'q4a', rot: 'Escovação', tipo: 'opcoes', opcoes: simNao() }
    ],
    calcular(r) {
      const ids = ['q1a', 'q1b', 'q1c', 'q2a', 'q2b', 'q2c', 'q2d', 'q3a', 'q3b', 'q4a'];
      if (!tudo(r, ids)) return null; const s = soma(r, ids);
      return { escore: s, max: 10, texto: `${s}/10`, faixa: s >= 4 ? 'dor neuropática (escore a partir de 4)' : 'dor nociceptiva (escore abaixo de 4)', neuropatica: s >= 4 };
    }
  };
  I.lanss = {
    sigla: 'LANSS', nome: 'Escala de dor LANSS (Leeds Assessment of Neuropathic Symptoms and Signs)',
    fonte: { pcdt: 'dor-cronica', onde: 'Apêndice A, p. 39–40' },
    instrucao: 'Parte A: pense na dor da última semana e responda sim ou não. Parte B: exame da sensibilidade, feito pelo médico.',
    itens: [
      { grupo: 'A. Questionário de dor' },
      { id: 'a1', rot: '1) A sua dor se parece com uma sensação estranha e desagradável na pele? Palavras como “agulhadas”, “choques elétricos” e “formigamento” são as que melhor descrevem estas sensações.', tipo: 'opcoes', opcoes: [['0', 'Não [0]'], ['5', 'Sim, com frequência [5]']] },
      { id: 'a2', rot: '2) A sua dor faz com que a cor da pele dolorida mude de cor? Palavras como “manchada” ou “avermelhada ou rosada” descrevem a aparência da sua pele.', tipo: 'opcoes', opcoes: [['0', 'Não [0]'], ['5', 'Sim [5]']] },
      { id: 'a3', rot: '3) A sua dor faz com que a pele afetada fique sensível ao toque? Sensações desagradáveis ou dolorosas ao toque leve ou mesmo ao toque da roupa ao vestir-se descrevem esta sensibilidade anormal.', tipo: 'opcoes', opcoes: [['0', 'Não [0]'], ['3', 'Sim [3]']] },
      { id: 'a4', rot: '4) A sua dor inicia de repente ou em crises, sem nenhuma razão aparente, quando você está parado? Palavras como “choques elétricos”, “dor em pontada” ou “dor explosiva” descrevem estas sensações.', tipo: 'opcoes', opcoes: [['0', 'Não [0]'], ['2', 'Sim, com muita frequência [2]']] },
      { id: 'a5', rot: '5) A sua dor faz com que a temperatura da sua pele na área dolorida mude? Palavras como “calor” e “queimação” descrevem estas sensações.', tipo: 'opcoes', opcoes: [['0', 'Não [0]'], ['1', 'Sim, com frequência [1]']] },
      { grupo: 'B. Exame da sensibilidade (preenchido pelo médico)' },
      { id: 'b6', rot: '6) Alodinia: toque leve com algodão na área não dolorida e, a seguir, na área dolorida.', tipo: 'opcoes', opcoes: [['0', 'Não: sensação normal nas duas áreas [0]'], ['5', 'Sim: alodinia só na área dolorida [5]']] },
      { id: 'b7', rot: '7) Alteração do limiar por estímulo de agulha (agulha 23 em seringa de 2 mL sem o êmbolo).', tipo: 'opcoes', opcoes: [['0', 'Não: sensação igual nas duas áreas [0]'], ['3', 'Sim: limiar alterado no lado dolorido [3]']] }
    ],
    calcular(r) {
      const ids = ['a1', 'a2', 'a3', 'a4', 'a5', 'b6', 'b7'];
      if (!tudo(r, ids)) return null; const s = soma(r, ids);
      return { escore: s, max: 24, texto: `${s}/24`, faixa: s >= 12 ? 'mecanismos neuropáticos prováveis (12 ou mais)' : 'mecanismos neuropáticos improváveis (menos de 12)', neuropatica: s >= 12 };
    }
  };

  /* ---------------- Demência (PCDT Doença de Alzheimer) ---------------- */
  I.meem = {
    sigla: 'MEEM', nome: 'Miniexame do Estado Mental (folha de registro por domínio)',
    fonte: { pcdt: 'doenca-de-alzheimer', onde: 'Quadro 1, p. 4; faixas de escore, p. 8' },
    instrucao: 'Aplique o MEEM na versão brasileira que você usa e registre os pontos de cada domínio. O app soma o total e confere a faixa do PCDT pela escolaridade.',
    itens: [
      { id: 'escolaridade', rot: 'Escolaridade', tipo: 'opcoes', opcoes: [['mais4', 'Mais de 4 anos de estudo'], ['ate4', 'Até 4 anos de estudo']] },
      { id: 'anos', rot: 'Anos de estudo', tipo: 'numero', min: 0, max: 30, opcional: true },
      { grupo: 'Pontos por domínio' },
      { id: 'ot', rot: 'Orientação temporal (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'oe', rot: 'Orientação espacial (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'reg', rot: 'Memória imediata / registro (0 a 3)', tipo: 'opcoes', opcoes: zeroA(0, 3) },
      { id: 'at', rot: 'Atenção e cálculo (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'ev', rot: 'Evocação (0 a 3)', tipo: 'opcoes', opcoes: zeroA(0, 3) },
      { id: 'nom', rot: 'Nomeação (0 a 2)', tipo: 'opcoes', opcoes: zeroA(0, 2) },
      { id: 'rep', rot: 'Repetição (0 a 1)', tipo: 'opcoes', opcoes: zeroA(0, 1) },
      { id: 'com', rot: 'Comando de três estágios (0 a 3)', tipo: 'opcoes', opcoes: zeroA(0, 3) },
      { id: 'lei', rot: 'Leitura (0 a 1)', tipo: 'opcoes', opcoes: zeroA(0, 1) },
      { id: 'esc', rot: 'Escrita de uma frase (0 a 1)', tipo: 'opcoes', opcoes: zeroA(0, 1) },
      { id: 'cop', rot: 'Cópia do desenho (0 a 1)', tipo: 'opcoes', opcoes: zeroA(0, 1) }
    ],
    calcular(r) {
      const ids = ['ot', 'oe', 'reg', 'at', 'ev', 'nom', 'rep', 'com', 'lei', 'esc', 'cop'];
      if (!tudo(r, ids) || !r.escolaridade) return null; const s = soma(r, ids);
      return { escore: s, max: 30, texto: `${s}/30 (${r.escolaridade === 'mais4' ? 'mais de 4 anos de estudo' : 'até 4 anos de estudo'})`, escolaridade: r.escolaridade };
    }
  };
  // Regras de Morris (1993) para o CDR global a partir da memória (M) e das cinco categorias secundárias.
  function cdrGlobal(M, sc) {
    if (M === 0) return sc.filter(x => x >= 0.5).length >= 2 ? 0.5 : 0;
    if (M === 0.5) return sc.filter(x => x >= 1).length >= 3 ? 1 : 0.5;
    const iguais = sc.filter(x => x === M).length, acima = sc.filter(x => x > M), abaixo = sc.filter(x => x < M);
    let cdr = M;
    if (iguais < 3 && (acima.length >= 3 || abaixo.length >= 3) && !(acima.length === 3 && abaixo.length === 2) && !(abaixo.length === 3 && acima.length === 2)) {
      const lado = acima.length > abaixo.length ? acima : abaixo, cont = {};
      lado.forEach(x => { cont[x] = (cont[x] || 0) + 1; });
      const maior = Math.max(...Object.values(cont));
      cdr = Object.keys(cont).filter(k => cont[k] === maior).map(Number).sort((a, b) => Math.abs(a - M) - Math.abs(b - M))[0];
    }
    if (M >= 1 && cdr === 0) cdr = 0.5;
    return cdr;
  }
  const CDR5 = [['0', '0'], ['0.5', '0,5'], ['1', '1'], ['2', '2'], ['3', '3']];
  I.cdr = {
    sigla: 'CDR', nome: 'Clinical Dementia Rating (folha de registro por categoria)',
    fonte: { pcdt: 'doenca-de-alzheimer', onde: 'Quadro 3, p. 5; faixas de escore, p. 8' },
    instrucao: 'Registre a pontuação de cada categoria, obtida na entrevista com o paciente e o informante. O CDR global é calculado pelas regras de Morris (1993); confira com o seu julgamento.',
    itens: [
      { id: 'mem', rot: 'Memória', tipo: 'opcoes', opcoes: CDR5 },
      { id: 'ori', rot: 'Orientação', tipo: 'opcoes', opcoes: CDR5 },
      { id: 'jul', rot: 'Julgamento e solução de problemas', tipo: 'opcoes', opcoes: CDR5 },
      { id: 'com', rot: 'Assuntos comunitários', tipo: 'opcoes', opcoes: CDR5 },
      { id: 'lar', rot: 'Lar e passatempos', tipo: 'opcoes', opcoes: CDR5 },
      { id: 'cui', rot: 'Cuidados pessoais', tipo: 'opcoes', opcoes: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] },
      { id: 'informante', rot: 'Informante (nome e vínculo)', tipo: 'texto', opcional: true }
    ],
    calcular(r) {
      const sec = ['ori', 'jul', 'com', 'lar', 'cui'];
      if (!tudo(r, ['mem', ...sec])) return null;
      const g = cdrGlobal(n(r.mem), sec.map(k => n(r[k]))), sb = soma(r, ['mem', ...sec]);
      const rot = { 0: 'sem demência', 0.5: 'demência questionável', 1: 'demência leve', 2: 'demência moderada', 3: 'demência grave' };
      return { escore: g, texto: `CDR global ${fmt(g)} (${rot[g]}); soma das caixas ${fmt(sb)}`, cdr: String(g) };
    }
  };

  /* ---------------- Espondiloartrites (PCDT Espondilite Ancilosante, Apêndice 1; Artrite Psoríaca) ---------------- */
  const VAS = zeroA(0, 10, { 0: 'nenhum', 10: 'intenso' });
  I.espondilo = {
    sigla: 'BASDAI/ASDAS', nome: 'Atividade da espondiloartrite: BASDAI, ASDAS e dor na coluna (EVA)',
    fonte: { pcdt: 'espondilite-ancilosante', onde: 'Apêndice 1, p. 15 (BASDAI); critério dos biológicos, p. 6' },
    instrucao: 'Questões 1 a 6 do BASDAI referem-se à semana passada. Informe PCR ou VHS para calcular o ASDAS.',
    itens: [
      { grupo: 'BASDAI (versão validada para o português)' },
      { id: 'b1', rot: '1. Como você descreveria o grau de fadiga ou cansaço que você tem tido?', tipo: 'opcoes', opcoes: VAS },
      { id: 'b2', rot: '2. Como você descreveria o grau total de dor no pescoço, nas costas e no quadril relacionada à sua doença?', tipo: 'opcoes', opcoes: VAS },
      { id: 'b3', rot: '3. Como você descreveria o grau total de dor e edema (inchaço) nas outras articulações sem contar com pescoço, costas e quadril?', tipo: 'opcoes', opcoes: VAS },
      { id: 'b4', rot: '4. Como você descreveria o grau total de desconforto que você teve ao toque ou à compressão em regiões do corpo doloridas?', tipo: 'opcoes', opcoes: VAS },
      { id: 'b5', rot: '5. Como você descreveria a intensidade da rigidez matinal que você tem tido a partir da hora em que você acorda?', tipo: 'opcoes', opcoes: VAS },
      { id: 'b6', rot: '6. Quanto tempo dura a rigidez matinal a partir do momento em que você acorda?', tipo: 'opcoes', opcoes: [['0', '0 h'], ['2.5', '30 min'], ['5', '1 h'], ['7.5', '1 h 30 min'], ['10', '2 h ou mais']] },
      { grupo: 'Para o ASDAS e para o critério dos biológicos' },
      { id: 'global', rot: 'Avaliação global da atividade da doença pelo paciente (0 a 10)', tipo: 'opcoes', opcoes: VAS },
      { id: 'pcr', rot: 'PCR (mg/L)', tipo: 'numero', min: 0, max: 500, opcional: true },
      { id: 'vhs', rot: 'VHS (mm/h), se não houver PCR', tipo: 'numero', min: 0, max: 200, opcional: true },
      { id: 'evaColuna', rot: 'Dor na coluna pela EVA (0 a 10)', tipo: 'opcoes', opcoes: zeroA(0, 10) }
    ],
    calcular(r) {
      const b = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
      const basdai = tudo(r, b) ? (n(r.b1) + n(r.b2) + n(r.b3) + n(r.b4) + (n(r.b5) + n(r.b6)) / 2) / 5 : null;
      let asdas = null, base = '';
      if (tudo(r, ['b2', 'b6', 'b3', 'global'])) {
        if (n(r.pcr) !== null) { asdas = 0.12 * n(r.b2) + 0.06 * n(r.b6) + 0.11 * n(r.global) + 0.07 * n(r.b3) + 0.58 * Math.log(Math.max(n(r.pcr), 2) + 1); base = 'PCR'; }
        else if (n(r.vhs) !== null) { asdas = 0.08 * n(r.b2) + 0.07 * n(r.b6) + 0.11 * n(r.global) + 0.09 * n(r.b3) + 0.29 * Math.sqrt(n(r.vhs)); base = 'VHS'; }
      }
      if (basdai == null && asdas == null) return null;
      return { basdai, asdas, evaColuna: n(r.evaColuna), escore: basdai, texto: [basdai != null ? `BASDAI ${fmt(basdai)}` : '', asdas != null ? `ASDAS-${base} ${fmt(asdas)}` : '', n(r.evaColuna) != null ? `dor na coluna ${r.evaColuna}/10` : ''].filter(Boolean).join(' · ') };
    }
  };

  /* ---------------- Psoríase (PCDT Psoríase, critérios de inclusão p. 6) ---------------- */
  const REG = [['cab', 'Cabeça e pescoço', 0.1], ['mmss', 'Membros superiores', 0.2], ['tronco', 'Tronco', 0.3], ['mmii', 'Membros inferiores', 0.4]];
  const AREA = [['0', '0 · nenhuma'], ['1', '1 · menos de 10%'], ['2', '2 · 10–29%'], ['3', '3 · 30–49%'], ['4', '4 · 50–69%'], ['5', '5 · 70–89%'], ['6', '6 · 90–100%']];
  I.pasi = {
    sigla: 'PASI', nome: 'Gravidade da psoríase: PASI, superfície corporal e DLQI',
    fonte: { pcdt: 'psoriase', onde: 'Critérios de inclusão, p. 6' },
    instrucao: 'Para cada região, gradue eritema, infiltração e descamação (0 a 4) e a área acometida (0 a 6). Informe também a superfície corporal e o DLQI, se aplicado.',
    itens: [
      ...REG.flatMap(([k, nome]) => [
        { grupo: nome },
        { id: k + 'E', rot: 'Eritema', tipo: 'opcoes', opcoes: zeroA(0, 4) },
        { id: k + 'I', rot: 'Infiltração', tipo: 'opcoes', opcoes: zeroA(0, 4) },
        { id: k + 'D', rot: 'Descamação', tipo: 'opcoes', opcoes: zeroA(0, 4) },
        { id: k + 'A', rot: 'Área acometida', tipo: 'opcoes', opcoes: AREA }
      ]),
      { grupo: 'Outros critérios do PCDT' },
      { id: 'bsa', rot: 'Superfície corporal acometida (%)', tipo: 'numero', min: 0, max: 100, opcional: true },
      { id: 'dlqi', rot: 'DLQI, escore total (0 a 30), se aplicado', tipo: 'numero', min: 0, max: 30, opcional: true },
      { id: 'unha', rot: 'Acometimento extenso do aparelho ungueal (onicólise ou onicodistrofia em ao menos duas unhas)', tipo: 'opcoes', opcoes: simNao(), opcional: true },
      { id: 'palmo', rot: 'Psoríase palmo-plantar resistente a tratamento tópico padrão', tipo: 'opcoes', opcoes: simNao(), opcional: true }
    ],
    calcular(r) {
      const ok = REG.every(([k]) => tudo(r, [k + 'E', k + 'I', k + 'D', k + 'A']));
      const pasi = ok ? REG.reduce((s, [k, , w]) => s + w * (n(r[k + 'E']) + n(r[k + 'I']) + n(r[k + 'D'])) * n(r[k + 'A']), 0) : null;
      if (pasi == null && n(r.bsa) == null && n(r.dlqi) == null) return null;
      return { pasi, bsa: n(r.bsa), dlqi: n(r.dlqi), unha: r.unha === '1', palmo: r.palmo === '1', escore: pasi, texto: [pasi != null ? `PASI ${fmt(pasi)}` : '', n(r.bsa) != null ? `superfície ${fmt(n(r.bsa), 0)}%` : '', n(r.dlqi) != null ? `DLQI ${fmt(n(r.dlqi), 0)}` : ''].filter(Boolean).join(' · ') };
    }
  };

  /* ---------------- Artrite reumatoide (PCDT AR, Quadro 2, p. 7) ---------------- */
  function faixaAR(indice, v) {
    const c = { SDAI: [3.3, 11, 26], CDAI: [2.8, 10, 22], DAS28: [2.6, 3.2, 5.1] }[indice];
    return v <= c[0] ? 'remissão' : v <= c[1] ? 'baixa' : v <= c[2] ? 'moderada' : 'alta';
  }
  I.atividadeAR = {
    sigla: 'DAS28/CDAI/SDAI', nome: 'Atividade da artrite reumatoide: DAS28, CDAI e SDAI',
    fonte: { pcdt: 'artrite-reumatoide', onde: 'Quadro 2, p. 7' },
    instrucao: 'Conte as articulações dolorosas e edemaciadas entre as 28 do índice. As avaliações globais vão de 0 a 10.',
    itens: [
      { id: 'dol', rot: 'Articulações dolorosas (0 a 28)', tipo: 'numero', min: 0, max: 28 },
      { id: 'ede', rot: 'Articulações edemaciadas (0 a 28)', tipo: 'numero', min: 0, max: 28 },
      { id: 'pac', rot: 'Avaliação global da atividade pelo paciente (0 a 10)', tipo: 'opcoes', opcoes: zeroA(0, 10) },
      { id: 'med', rot: 'Avaliação global da atividade pelo médico (0 a 10)', tipo: 'opcoes', opcoes: zeroA(0, 10) },
      { id: 'vhs', rot: 'VHS (mm/h)', tipo: 'numero', min: 0, max: 200, opcional: true },
      { id: 'pcr', rot: 'PCR (mg/dL)', tipo: 'numero', min: 0, max: 50, opcional: true }
    ],
    calcular(r) {
      if (!tudo(r, ['dol', 'ede', 'pac'])) return null;
      const t = n(r.dol), s = n(r.ede), p = n(r.pac), out = {};
      if (n(r.med) !== null) { out.CDAI = t + s + p + n(r.med); if (n(r.pcr) !== null) out.SDAI = out.CDAI + n(r.pcr); }
      if (n(r.vhs) !== null && n(r.vhs) > 0) out.DAS28 = 0.56 * Math.sqrt(t) + 0.28 * Math.sqrt(s) + 0.70 * Math.log(n(r.vhs)) + 0.014 * p * 10;
      else if (n(r.pcr) !== null) out.DAS28 = 0.56 * Math.sqrt(t) + 0.28 * Math.sqrt(s) + 0.36 * Math.log(n(r.pcr) * 10 + 1) + 0.014 * p * 10 + 0.96;
      const ks = Object.keys(out); if (!ks.length) return null;
      const faixas = Object.fromEntries(ks.map(k => [k, faixaAR(k, out[k])]));
      return { indices: out, faixas, escore: out.DAS28 ?? out.CDAI ?? out.SDAI, texto: ks.map(k => `${k === 'DAS28' ? (n(r.vhs) ? 'DAS28-VHS' : 'DAS28-PCR') : k} ${fmt(out[k], k === 'DAS28' ? 2 : 1)} (${faixas[k]})`).join(' · ') };
    }
  };

  /* ---------------- Doença de Crohn (PCDT, Quadro 1, p. 4) ---------------- */
  I.ihb = {
    sigla: 'IHB', nome: 'Índice de Harvey-Bradshaw',
    fonte: { pcdt: 'pcdt-doenca-de-crohn.pdf', onde: 'Quadro 1, p. 4–5' },
    instrucao: 'Considere o dia anterior à avaliação.',
    itens: [
      { id: 'bem', rot: 'Bem-estar geral', tipo: 'opcoes', opcoes: [['0', '0 · muito bom'], ['1', '1 · bom'], ['2', '2 · ruim'], ['3', '3 · muito ruim'], ['4', '4 · péssimo']] },
      { id: 'dor', rot: 'Dor abdominal', tipo: 'opcoes', opcoes: [['0', '0 · nenhuma'], ['1', '1 · leve'], ['2', '2 · moderada'], ['3', '3 · grave']] },
      { id: 'evac', rot: 'Número de evacuações líquidas por dia', tipo: 'numero', min: 0, max: 40 },
      { id: 'massa', rot: 'Massa abdominal', tipo: 'opcoes', opcoes: [['0', '0 · nenhuma'], ['1', '1 · duvidosa'], ['2', '2 · bem definida'], ['3', '3 · bem definida e dolorosa']] },
      { grupo: 'Complicações (1 ponto por item)' },
      ...[['art', 'Artralgia'], ['uve', 'Uveíte'], ['eri', 'Eritema nodoso'], ['ulc', 'Úlceras aftoides'], ['pio', 'Pioderma gangrenoso'], ['fis', 'Fissura anal'], ['fist', 'Nova fístula'], ['abs', 'Abscesso']].map(([id, rot]) => ({ id, rot, tipo: 'opcoes', opcoes: simNao() }))
    ],
    calcular(r) {
      const comp = ['art', 'uve', 'eri', 'ulc', 'pio', 'fis', 'fist', 'abs'];
      if (!tudo(r, ['bem', 'dor', 'evac', 'massa', ...comp])) return null;
      const s = soma(r, ['bem', 'dor', 'evac', 'massa', ...comp]);
      return { escore: s, texto: `IHB ${s}`, faixa: s <= 4 ? 'remissão clínica (4 ou menos)' : s <= 7 ? 'leve a moderada (5 a 7)' : s === 8 ? 'escore 8' : 'moderada a grave (acima de 8)' };
    }
  };

  /* ---------------- Retocolite ulcerativa (escore de Mayo) ---------------- */
  I.mayo = {
    sigla: 'Mayo', nome: 'Escore de Mayo da retocolite ulcerativa',
    fonte: { pcdt: 'retocolite-ulcerativa', onde: 'Escore citado no PCDT (p. 4 e Apêndice, p. 45)' },
    instrucao: 'Cada subescore vai de 0 a 3. O subescore endoscópico exige colonoscopia ou retossigmoidoscopia recente.',
    itens: [
      { id: 'freq', rot: 'Frequência evacuatória', tipo: 'opcoes', opcoes: [['0', '0 · normal'], ['1', '1 · 1–2 a mais que o habitual'], ['2', '2 · 3–4 a mais'], ['3', '3 · 5 ou mais a mais']] },
      { id: 'sang', rot: 'Sangramento retal', tipo: 'opcoes', opcoes: [['0', '0 · nenhum'], ['1', '1 · estrias em menos da metade das evacuações'], ['2', '2 · sangue evidente na maioria'], ['3', '3 · só sangue']] },
      { id: 'endo', rot: 'Achado endoscópico', tipo: 'opcoes', opcoes: [['0', '0 · normal ou inativa'], ['1', '1 · leve'], ['2', '2 · moderada'], ['3', '3 · grave']] },
      { id: 'glob', rot: 'Avaliação global do médico', tipo: 'opcoes', opcoes: [['0', '0 · normal'], ['1', '1 · leve'], ['2', '2 · moderada'], ['3', '3 · grave']] },
      { id: 'dataEndo', rot: 'Data da endoscopia', tipo: 'data', opcional: true }
    ],
    calcular(r) { if (!tudo(r, ['freq', 'sang', 'endo', 'glob'])) return null; const s = soma(r, ['freq', 'sang', 'endo', 'glob']); return { escore: s, max: 12, texto: `Mayo ${s}/12 (subescore endoscópico ${r.endo})` }; }
  };

  /* ---------------- Espasticidade (PCDT, Quadro 2, p. 4) ---------------- */
  const ASH = [['0', '0'], ['1', '1'], ['1+', '1+'], ['2', '2'], ['3', '3'], ['4', '4']];
  const ASH_TXT = { '0': 'tônus normal', '1': 'leve aumento do tônus, com mínima resistência no fim do movimento', '1+': 'leve aumento do tônus, com mínima resistência em menos da metade do movimento', '2': 'aumento mais marcado do tônus na maior parte do movimento, mobilização passiva fácil', '3': 'considerável aumento do tônus, movimento passivo difícil', '4': 'segmento rígido em flexão ou extensão' };
  I.ashworth = {
    sigla: 'Ashworth', nome: 'Escala de Ashworth modificada',
    fonte: { pcdt: 'espasticidade', onde: 'Quadro 2, p. 4' },
    instrucao: 'Registre o grau em cada grupo muscular que será tratado.',
    itens: [1, 2, 3, 4, 5, 6].flatMap(k => [
      { grupo: `Grupo muscular ${k}`, opcional: k > 1 },
      { id: 'm' + k, rot: 'Músculo ou grupo muscular', tipo: 'texto', opcional: k > 1 },
      { id: 'l' + k, rot: 'Lado', tipo: 'opcoes', opcoes: [['D', 'Direito'], ['E', 'Esquerdo']], opcional: k > 1 },
      { id: 'g' + k, rot: 'Grau', tipo: 'opcoes', opcoes: ASH, opcional: k > 1, ajuda: g => ASH_TXT[g] }
    ]),
    calcular(r) {
      const linhas = [1, 2, 3, 4, 5, 6].filter(k => (r['m' + k] || '').trim() && r['g' + k] != null && r['g' + k] !== '').map(k => `${r['m' + k].trim()}${r['l' + k] ? ' ' + r['l' + k] : ''}: ${r['g' + k]}`);
      return linhas.length ? { escore: null, texto: linhas.join('; ') } : null;
    }
  };

  /* ---------------- Esclerose múltipla (PCDT, regulação p. 29) ---------------- */
  I.edss = {
    sigla: 'EDSS', nome: 'Escala Expandida do Estado de Incapacidade (EDSS de Kurtzke), folha de registro',
    fonte: { pcdt: 'esclerose-multipla', onde: 'Regulação, controle e avaliação pelo gestor, p. 29' },
    instrucao: 'Registre os sistemas funcionais e o EDSS final do exame neurológico.',
    itens: [
      { grupo: 'Sistemas funcionais' },
      { id: 'vis', rot: 'Visual (0 a 6)', tipo: 'opcoes', opcoes: zeroA(0, 6) },
      { id: 'tro', rot: 'Tronco encefálico (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'pir', rot: 'Piramidal (0 a 6)', tipo: 'opcoes', opcoes: zeroA(0, 6) },
      { id: 'cer', rot: 'Cerebelar (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'sen', rot: 'Sensitivo (0 a 6)', tipo: 'opcoes', opcoes: zeroA(0, 6) },
      { id: 'vi', rot: 'Vesical e intestinal (0 a 6)', tipo: 'opcoes', opcoes: zeroA(0, 6) },
      { id: 'cer2', rot: 'Cerebral / mental (0 a 5)', tipo: 'opcoes', opcoes: zeroA(0, 5) },
      { id: 'deamb', rot: 'Deambulação', tipo: 'opcoes', opcoes: [['irrestrita', 'Irrestrita'], ['500', '≥ 500 m sem ajuda'], ['300', '300–499 m'], ['200', '200–299 m'], ['100', '100–199 m'], ['apoio1', 'Apoio unilateral'], ['apoio2', 'Apoio bilateral'], ['cadeira', 'Cadeira de rodas'], ['leito', 'Restrito ao leito']] },
      { grupo: 'Resultado' },
      { id: 'edss', rot: 'EDSS final', tipo: 'opcoes', opcoes: [['0', '0'], ...[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(v => [String(v), fmt(v)])] }
    ],
    calcular(r) { const v = n(r.edss); return v == null ? null : { escore: v, max: 10, texto: `EDSS ${fmt(v)}` }; }
  };

  /* ---------------- Esquizofrenia e transtorno esquizoafetivo (BPRS) ---------------- */
  const BPRS_IT = ['Preocupações somáticas', 'Ansiedade', 'Retraimento emocional', 'Desorganização conceitual', 'Sentimentos de culpa', 'Tensão', 'Maneirismos e postura', 'Ideias de grandeza', 'Humor depressivo', 'Hostilidade', 'Desconfiança', 'Comportamento alucinatório', 'Retardo motor', 'Falta de cooperação', 'Conteúdo incomum do pensamento', 'Afeto embotado', 'Excitação', 'Desorientação'];
  I.bprs = {
    sigla: 'BPRS', nome: 'Escala Breve de Avaliação Psiquiátrica (BPRS), folha de registro',
    fonte: { pcdt: 'esquizofrenia', onde: 'Clozapina: melhora menor que 30% na BPRS, p. 5' },
    instrucao: 'Pontue cada item de 0 (ausente) a 6 (muito grave). Para avaliar refratariedade, informe também o total da BPRS no início do antipsicótico anterior.',
    itens: [
      ...BPRS_IT.map((t, i) => ({ id: 'i' + (i + 1), rot: `${i + 1}. ${t}`, tipo: 'opcoes', opcoes: zeroA(0, 6) })),
      { grupo: 'Comparação' },
      { id: 'antes', rot: 'BPRS total no início do antipsicótico anterior', tipo: 'numero', min: 0, max: 108, opcional: true },
      { id: 'semanas', rot: 'Semanas de uso desse antipsicótico em dose adequada', tipo: 'numero', min: 0, max: 520, opcional: true }
    ],
    calcular(r) {
      const ids = BPRS_IT.map((_, i) => 'i' + (i + 1)); if (!tudo(r, ids)) return null;
      const s = soma(r, ids), antes = n(r.antes); const melhora = antes ? (antes - s) / antes * 100 : null;
      return { escore: s, max: 108, melhora, texto: `BPRS ${s}/108${melhora != null ? ` · variação de ${fmt(melhora, 0)}% em relação a ${antes}` : ''}` };
    }
  };

  /* ---------------- Registros simples com critério do PCDT ---------------- */
  I.nyha = {
    sigla: 'NYHA', nome: 'Classe funcional da New York Heart Association',
    fonte: { pcdt: 'insuficiencia-cardiaca-com-fracao-de-ejecao-reduzida', onde: 'Quadro 4, p. 7; critérios do sacubitril valsartana, p. 8' },
    itens: [
      { id: 'classe', rot: 'Classe funcional', tipo: 'opcoes', opcoes: [['1', 'I'], ['2', 'II'], ['3', 'III'], ['4', 'IV']] },
      { id: 'fe', rot: 'Fração de ejeção (%)', tipo: 'numero', min: 5, max: 80, opcional: true },
      { id: 'bnp', rot: 'BNP (pg/mL)', tipo: 'numero', min: 0, max: 50000, opcional: true },
      { id: 'ntprobnp', rot: 'NT-proBNP (pg/mL)', tipo: 'numero', min: 0, max: 100000, opcional: true }
    ],
    calcular(r) { if (!r.classe) return null; return { escore: n(r.classe), texto: [`NYHA ${['', 'I', 'II', 'III', 'IV'][r.classe]}`, n(r.fe) != null ? `FE ${r.fe}%` : '', n(r.bnp) != null ? `BNP ${r.bnp}` : '', n(r.ntprobnp) != null ? `NT-proBNP ${r.ntprobnp}` : ''].filter(Boolean).join(' · ') }; }
  };
  I.tc6 = {
    sigla: 'TC6M', nome: 'Teste da caminhada de 6 minutos',
    fonte: { pcdt: 'mucopolissacaridose-tipo-vi', onde: 'Critérios para galsulfase, p. 4' },
    itens: [
      { id: 'dist', rot: 'Distância percorrida sem ajuda (metros)', tipo: 'numero', min: 0, max: 1000 },
      { id: 'data', rot: 'Data do teste', tipo: 'data', opcional: true }
    ],
    calcular(r) { const v = n(r.dist); return v == null ? null : { escore: v, texto: `${fmt(v, 0)} m em 6 minutos` }; }
  };
  I.hurley = {
    sigla: 'Hurley', nome: 'Estágio de Hurley da hidradenite supurativa',
    fonte: { pcdt: 'hidradenite-supurativa', onde: 'Quadro 2, p. 7; tratamento, p. 10–11' },
    itens: [{ id: 'est', rot: 'Estágio', tipo: 'opcoes', opcoes: [['1', 'I'], ['2', 'II'], ['3', 'III']] }],
    calcular(r) { return r.est ? { escore: n(r.est), texto: `Hurley ${['', 'I', 'II', 'III'][r.est]}` } : null; }
  };

  /* ---------------- Ficha do SINAN (hepatites virais) ---------------- */
  I.sinanHepatites = {
    sigla: 'SINAN', nome: 'Ficha de Investigação das Hepatites Virais (SINAN)',
    fonte: { pcdt: 'hepatite-c-coinfeccoes', onde: 'Notificação compulsória, p. 3' },
    ficha: 'sinan-hepatites',
    instrucao: 'O app preenche a página de identificação da ficha oficial com os dados abaixo e com os do paciente. Os demais campos são preenchidos à mão.',
    itens: [
      { grupo: 'Notificação' },
      { id: 'dataNot', rot: 'Data da notificação', tipo: 'data' },
      { id: 'ufNot', rot: 'UF de notificação', tipo: 'texto', max: 2 },
      { id: 'munNot', rot: 'Município de notificação', tipo: 'texto' },
      { id: 'ibgeNot', rot: 'Código IBGE do município', tipo: 'texto', max: 7, opcional: true },
      { id: 'dataSint', rot: 'Data dos primeiros sintomas', tipo: 'data', opcional: true },
      { grupo: 'Paciente' },
      { id: 'nasc', rot: 'Data de nascimento', tipo: 'data' },
      { id: 'sexo', rot: 'Sexo', tipo: 'opcoes', opcoes: [['M', 'Masculino'], ['F', 'Feminino'], ['I', 'Ignorado']] },
      { id: 'gestante', rot: 'Gestante', tipo: 'opcoes', opcoes: [['5', 'Não'], ['1', '1º trimestre'], ['2', '2º trimestre'], ['3', '3º trimestre'], ['4', 'Idade gestacional ignorada'], ['6', 'Não se aplica'], ['9', 'Ignorado']] },
      { id: 'escol', rot: 'Escolaridade', tipo: 'opcoes', opcional: true, opcoes: [['0', 'Analfabeto'], ['1', '1ª a 4ª série incompleta'], ['2', '4ª série completa'], ['3', '5ª a 8ª série incompleta'], ['4', 'Fundamental completo'], ['5', 'Médio incompleto'], ['6', 'Médio completo'], ['7', 'Superior incompleto'], ['8', 'Superior completo'], ['9', 'Ignorado'], ['10', 'Não se aplica']] },
      { grupo: 'Residência' },
      { id: 'ufRes', rot: 'UF', tipo: 'texto', max: 2 },
      { id: 'munRes', rot: 'Município de residência', tipo: 'texto' },
      { id: 'ibgeRes', rot: 'Código IBGE do município', tipo: 'texto', max: 7, opcional: true },
      { id: 'bairro', rot: 'Bairro', tipo: 'texto', opcional: true },
      { id: 'logradouro', rot: 'Logradouro (rua, avenida…)', tipo: 'texto', opcional: true },
      { id: 'numero', rot: 'Número', tipo: 'texto', opcional: true },
      { id: 'complemento', rot: 'Complemento', tipo: 'texto', opcional: true },
      { id: 'cep', rot: 'CEP', tipo: 'texto', max: 9, opcional: true },
      { id: 'zona', rot: 'Zona', tipo: 'opcoes', opcional: true, opcoes: [['1', 'Urbana'], ['2', 'Rural'], ['3', 'Periurbana'], ['9', 'Ignorado']] },
      { grupo: 'Conclusão (página 2)' },
      { id: 'forma', rot: 'Forma clínica', tipo: 'opcoes', opcional: true, opcoes: [['1', 'Hepatite aguda'], ['2', 'Hepatite crônica / portador assintomático'], ['3', 'Hepatite fulminante'], ['4', 'Inconclusivo']] },
      { id: 'etio', rot: 'Classificação etiológica', tipo: 'opcoes', opcional: true, opcoes: [['02', 'Vírus B'], ['03', 'Vírus C'], ['04', 'Vírus B e D'], ['06', 'Vírus B e C']] }
    ],
    calcular(r) { return (r.nasc && r.sexo && r.munNot) ? { escore: null, texto: 'Identificação preenchida' } : null; }
  };

  /* ================= Regras: o que cada PCDT exige ================= */
  const st = (ok, txt) => ({ status: ok ? 'atende' : 'fora', texto: txt });
  /* ---------------- Miastenia, ELA e DPOC ---------------- */
  const CLASSES_MG = { I: 'I: só fraqueza ocular', IIa: 'IIa: leve, mais em membros ou tronco', IIb: 'IIb: leve, mais em orofaringe ou respiração', IIIa: 'IIIa: moderada, mais em membros ou tronco', IIIb: 'IIIb: moderada, mais em orofaringe ou respiração',
    IVa: 'IVa: acentuada, mais em membros ou tronco', IVb: 'IVb: acentuada, mais em orofaringe ou respiração, ou uso de sonda nasogástrica sem intubação', V: 'V: intubação, com ou sem ventilação mecânica' };
  I.mgfa = {
    sigla: 'MGFA', nome: 'Classificação clínica da miastenia gravis (MGFA)', fonte: { pcdt: 'miastenia-gravis', onde: 'Quadro 1, p. 2–4' },
    instrucao: 'Classe V: não considerar a intubação de rotina no pós-operatório.',
    itens: [{ id: 'classe', rot: 'Classe', tipo: 'opcoes', opcoes: Object.entries(CLASSES_MG) }],
    calcular(r) { return CLASSES_MG[r.classe] ? { escore: r.classe, texto: 'MGFA classe ' + r.classe } : null; }
  };
  const ELA = { definitiva: 'ELA definitiva', provavel: 'ELA provável', provavelLab: 'ELA provável com suporte laboratorial', possivel: 'ELA possível', suspeita: 'ELA suspeita' };
  I.escorial = {
    sigla: 'El Escorial', nome: 'Critérios de El Escorial revisados (esclerose lateral amiotrófica)', fonte: { pcdt: 'esclerose-lateral-amiotrofica', onde: 'item 3, p. 4–6; critérios de inclusão, p. 6' },
    instrucao: 'Registre a categoria definida pelo neurologista. O PCDT pede laudo médico detalhado.',
    itens: [{ id: 'cat', rot: 'Categoria', tipo: 'opcoes', opcoes: Object.entries(ELA) },
      { id: 'especial', rot: 'Caso especial do item 6 (atrofia muscular progressiva, esclerose lateral primária, paralisia bulbar progressiva ou doença de Kennedy)', tipo: 'opcoes', opcoes: simNao(), opcional: true }],
    calcular(r) { return ELA[r.cat] ? { escore: r.cat, especial: r.especial === '1', texto: ELA[r.cat] } : null; }
  };
  I.dpocSintomas = {
    sigla: 'mMRC e CAT', nome: 'Sintomas da DPOC: grau de dispneia mMRC e escore CAT', fonte: { pcdt: 'doenca-pulmonar-obstrutiva-cronica', onde: 'monitoramento, p. 26–27' },
    instrucao: 'Folha de registro: aplique os questionários originais e anote aqui os resultados.',
    itens: [{ id: 'mmrc', rot: 'Grau mMRC', tipo: 'opcoes', opcoes: zeroA(0, 4) }, { id: 'cat', rot: 'Escore CAT (0 a 40)', tipo: 'numero', min: 0, max: 40, opcional: true }],
    calcular(r) { if (n(r.mmrc) == null) return null; const c = n(r.cat); return { escore: n(r.mmrc), texto: ['mMRC ' + r.mmrc, c != null && c >= 0 && c <= 40 ? `CAT ${c}/40` : ''].filter(Boolean).join(' · ') }; }
  };

  const REGRAS = {
    'miastenia-gravis': [{ inst: 'mgfa', tipo: 'recomendado', motivo: 'Avaliação clínica pela classificação MGFA, com reavaliação pelo menos a cada três meses (p. 12).' }],
    'esclerose-lateral-amiotrofica': [{ inst: 'escorial', tipo: 'obrigatorio', subs: ['riluzol'], motivo: 'Inclusão: ELA definitiva, provável ou provável com suporte laboratorial; ou suspeita, nos casos especiais do item 6 (p. 6).',
      criterio: res => { if (!res) return null; const ok = ['definitiva', 'provavel', 'provavelLab'].includes(res.escore) || (res.escore === 'suspeita' && res.especial); return st(ok, `${res.texto}${ok ? ': categoria incluída no PCDT.' : ': fora dos critérios de inclusão do PCDT, salvo os casos especiais do item 6.'}`); } }],
    'doenca-pulmonar-obstrutiva-cronica': [{ inst: 'dpocSintomas', tipo: 'recomendado', motivo: 'O PCDT cita a mMRC e o CAT para medir os sintomas e acompanhar o tratamento (p. 26).' }],
    'dor-cronica': [
      { inst: 'eva', tipo: 'farmacia', motivo: 'Intensidade da dor documentada com escala validada (Apêndice A). Muitas farmácias do CEAF pedem a EVA junto do LME de opioides e gabapentina.' },
      { inst: 'lanss', tipo: 'farmacia', subs: ['gabapentina'], motivo: 'Diferenciar dor neuropática de nociceptiva com DN4 e LANSS (p. 5). A gabapentina é indicada para dor neuropática.',
        criterio: res => res ? st(res.neuropatica, res.neuropatica ? `LANSS ${res.escore}: mecanismos neuropáticos prováveis (corte 12).` : `LANSS ${res.escore}: abaixo do corte de 12 para dor neuropática.`) : null },
      { inst: 'dn4', tipo: 'recomendado', subs: ['gabapentina'], motivo: 'O PCDT recomenda aplicar o DN4 junto com a LANSS (p. 5).',
        criterio: res => res ? st(res.neuropatica, `DN4 ${res.escore}/10: ${res.faixa}.`) : null }
    ],
    'doenca-de-alzheimer': [
      { inst: 'meem', tipo: 'obrigatorio', motivo: 'Faixa de escore do MEEM exigida para cada esquema de tratamento (critérios de inclusão, p. 8).' },
      { inst: 'cdr', tipo: 'obrigatorio', motivo: 'Valor do CDR exigido para cada esquema de tratamento (critérios de inclusão, p. 8).' }
    ],
    'espondilite-ancilosante': [
      { inst: 'espondilo', tipo: 'obrigatorio', subs: ['etanercepte', 'golimumabe', 'secuquinumabe', 'adalimumabe', 'infliximabe', 'certolizumabe'],
        motivo: 'Biológicos: doença ativa e grave, ASDAS acima de 2,1 ou BASDAI a partir de 4 e dor na coluna acima de 4 pela EVA, com falha de AINE (p. 6).',
        criterio: res => { if (!res) return null; const a = res.asdas != null && res.asdas > 2.1, b = res.basdai != null && res.basdai >= 4 && res.evaColuna != null && res.evaColuna > 4; return st(a || b, a || b ? `${res.texto}: atende ao critério de doença ativa e grave do PCDT.` : `${res.texto}: abaixo do critério do PCDT (ASDAS > 2,1 ou BASDAI ≥ 4 com dor na coluna > 4).`); } },
      { inst: 'espondilo', tipo: 'recomendado', subs: ['sulfassalazina', 'naproxeno'], motivo: 'Atividade da doença pelo BASDAI ou ASDAS (p. 3).' }
    ],
    'artrite-psoriasica': [
      { inst: 'espondilo', tipo: 'obrigatorio', motivo: 'Forma axial: ASDAS acima de 2,1 ou BASDAI a partir de 4 para iniciar biológico (p. 9).',
        criterio: res => { if (!res) return null; const ok = (res.asdas != null && res.asdas > 2.1) || (res.basdai != null && res.basdai >= 4); return st(ok, `${res.texto}${ok ? ': doença axial ativa pelo critério do PCDT.' : ': abaixo do critério do PCDT para a forma axial.'}`); } },
      { inst: 'atividadeAR', tipo: 'recomendado', motivo: 'Forma periférica: contagem articular e índices compostos (p. 14).' }
    ],
    'artrite-reativa': [{ inst: 'espondilo', tipo: 'recomendado', motivo: 'BASDAI e BASFI descritos no PCDT (Tabelas 2 e 3, p. 22).' }],
    'artrite-reumatoide': [
      { inst: 'atividadeAR', tipo: 'obrigatorio', subs: ['abatacepte', 'tofacitinibe', 'baricitinibe', 'upadacitinibe', 'certolizumabe', 'golimumabe', 'tocilizumabe', 'adalimumabe', 'etanercepte', 'infliximabe', 'rituximabe'],
        motivo: 'Terapia avançada: atividade moderada ou alta por SDAI, CDAI ou DAS28 (Quadro 2, p. 7).',
        criterio: res => { if (!res) return null; const ativa = Object.values(res.faixas).some(f => f === 'moderada' || f === 'alta'); return st(ativa, `${res.texto}${ativa ? ': atividade moderada ou alta.' : ': atividade baixa ou remissão.'}`); } },
      { inst: 'atividadeAR', tipo: 'recomendado', motivo: 'Atividade da doença em todas as consultas (p. 7).' }
    ],
    'psoriase': [
      { inst: 'pasi', tipo: 'obrigatorio', subs: ['ciclosporina', 'acitretina', 'metotrexato', 'adalimumabe', 'etanercepte', 'infliximabe', 'secuquinumabe', 'ustequinumabe', 'risanquizumabe'],
        motivo: 'Tratamento sistêmico: psoríase moderada a grave por PASI, superfície corporal ou DLQI acima de 10, ou acometimento ungueal ou palmo-plantar (p. 6).',
        criterio: res => { if (!res) return null; const ok = (res.pasi != null && res.pasi > 10) || (res.bsa != null && res.bsa > 10) || (res.dlqi != null && res.dlqi > 10) || res.unha || res.palmo; return st(ok, `${res.texto || 'Critérios clínicos'}${ok ? ': psoríase moderada a grave pelo critério do PCDT.' : ': psoríase leve pelo critério do PCDT.'}`); } },
      { inst: 'pasi', tipo: 'recomendado', motivo: 'Classificação da gravidade (p. 6).' }
    ],
    'pcdt-doenca-de-crohn.pdf': [
      { inst: 'ihb', tipo: 'obrigatorio', subs: ['adalimumabe', 'infliximabe', 'certolizumabe', 'vedolizumabe', 'ustequinumabe'],
        motivo: 'Biológicos: doença com atividade moderada a grave, IHB acima de 8 (item 6.2, p. 7).',
        criterio: res => res ? st(res.escore > 8, `IHB ${res.escore}: ${res.faixa}.`) : null },
      { inst: 'ihb', tipo: 'recomendado', motivo: 'Gravidade pelo Índice de Harvey-Bradshaw (p. 4).' }
    ],
    'retocolite-ulcerativa': [
      { inst: 'mayo', tipo: 'recomendado', motivo: 'Biológicos e tofacitinibe: retocolite ativa moderada a grave (p. 6–7). Os estudos citados pelo PCDT usam escore de Mayo de 6 a 12.',
        criterio: res => res ? { status: 'info', texto: `Mayo ${res.escore}${res.escore >= 6 ? ': na faixa de 6 a 12 usada nos estudos de doença moderada a grave.' : ': abaixo da faixa de 6 a 12 usada nos estudos de doença moderada a grave.'}` } : null }
    ],
    'espasticidade': [{ inst: 'ashworth', tipo: 'obrigatorio', motivo: 'Intensidade da hipertonia e resposta ao tratamento pela Escala de Ashworth modificada (Quadro 2, p. 4).' }],
    'esclerose-multipla': [{ inst: 'edss', tipo: 'obrigatorio', motivo: '“A EDSS devidamente respondida também deve ser fornecida” (p. 29).', criterio: res => res ? { status: 'atende', texto: `${res.texto} registrado.` } : null }],
    'esquizofrenia': [{ inst: 'bprs', tipo: 'obrigatorio', subs: ['clozapina'], motivo: 'Clozapina: falha de dois antipsicóticos por pelo menos 6 semanas, sem melhora de pelo menos 30% na BPRS (p. 5).',
      criterio: res => { if (!res) return null; if (res.melhora == null) return { status: 'info', texto: `${res.texto}. Informe a BPRS anterior para conferir a melhora.` }; return st(res.melhora < 30, `${res.texto}: ${res.melhora < 30 ? 'melhora menor que 30%, compatível com refratariedade.' : 'melhora de 30% ou mais.'}`); } }],
    'transtorno-esquizoafetivo': [{ inst: 'bprs', tipo: 'recomendado', motivo: 'Avaliação pela BPRS (p. 10, Apêndice 1); interromper ou modificar sem melhora de 30% (p. 13).' }],
    'insuficiencia-cardiaca-com-fracao-de-ejecao-reduzida': [{ inst: 'nyha', tipo: 'obrigatorio', subs: ['sacubitril'], motivo: 'Sacubitril valsartana: classe funcional NYHA II, FE até 35% e BNP acima de 150 pg/mL ou NT-proBNP acima de 600 pg/mL (p. 8).',
      criterio: res => { if (!res) return null; return { status: 'info', texto: `${res.texto}. O PCDT exige NYHA II, FE ≤ 35% e BNP > 150 ou NT-proBNP > 600.` }; } }],
    'mucopolissacaridose-tipo-vi': [{ inst: 'tc6', tipo: 'recomendado', subs: ['galsulfase'], motivo: 'A partir de 7 anos: percorrer sem ajuda pelo menos 5 metros nos 6 minutos do TC6M, ou conseguir fazer espirometria (p. 4).',
      criterio: res => res ? st(res.escore >= 5, `${res.texto}${res.escore >= 5 ? ': atende ao mínimo de 5 metros.' : ': abaixo de 5 metros; confira a alternativa da espirometria.'}`) : null }],
    'hidradenite-supurativa': [{ inst: 'hurley', tipo: 'recomendado', motivo: 'Estágio de Hurley orienta o tratamento (p. 7, 10–11).' }],
    'hepatite-c-coinfeccoes': [{ inst: 'sinanHepatites', tipo: 'obrigatorio', motivo: 'Hepatite viral é agravo de notificação compulsória: todo caso confirmado é registrado no SINAN pela Ficha de Investigação das Hepatites Virais (p. 3). Farmácias do CEAF costumam pedir a cópia da ficha.' }],
    'hepatite-b-e-coinfeccoes': [{ inst: 'sinanHepatites', tipo: 'obrigatorio', motivo: 'Hepatite viral é agravo de notificação compulsória (p. 4).' }]
  };

  window.LME_INSTRUMENTOS = { I, REGRAS, cdrGlobal, numero: n, fmt };
})();
