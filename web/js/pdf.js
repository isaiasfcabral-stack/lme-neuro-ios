/* Geração dos PDFs no aparelho, sem servidor.
   - LME: preenche o formulário oficial do Ministério da Saúde (6 meses) e achata os campos.
   - Receituário: simples, ou de Controle Especial em 2 vias (Portaria SVS/MS 344/1998, arts. 52, 55, 57, 59 e 60).
   - TER: reproduz o texto do Termo de Esclarecimento e Responsabilidade do PCDT com os dados preenchidos.
   - Pacote: junta tudo num único PDF. */
(function () {
  'use strict';
  const { PDFDocument, PDFName, PDFNumber, StandardFonts, rgb } = window.PDFLib;
  const PRETO = rgb(0, 0, 0), CINZA = rgb(.38, .38, .38), LINHA = rgb(.55, .55, .55);

  /* ---------- utilidades ---------- */
  function seguro(t) {
    return String(t == null ? '' : t).normalize('NFC')
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
      .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/ /g, ' ').replace(/…/g, '...')
      .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•€]/g, '');
  }
  const UN = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const DZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const CT = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function extenso(n, feminino) {
    n = Math.round(+n); if (!(n >= 0)) return '';
    if (n === 0) return 'zero';
    const fem = s => feminino ? s.replace(/\bum\b/g, 'uma').replace(/\bdois\b/g, 'duas').replace(/entos\b/g, 'entas') : s;
    const ate999 = x => {
      if (x === 100) return 'cem';
      const c = Math.floor(x / 100), r = x % 100, p = [];
      if (c) p.push(CT[c]);
      if (r) p.push(r < 20 ? UN[r] : DZ[Math.floor(r / 10)] + (r % 10 ? ' e ' + UN[r % 10] : ''));
      return p.join(' e ');
    };
    const mil = Math.floor(n / 1000), resto = n % 1000;
    let s = '';
    if (mil) s = (mil === 1 ? 'mil' : fem(ate999(mil)) + ' mil');
    if (resto) s += (s ? ((resto < 100 || resto % 100 === 0) ? ' e ' : ' ') : '') + fem(ate999(resto));
    return s;
  }
  function bytesModelo() {
    const bin = atob(window.LME_MODELO_B64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function quebrar(txt, fonte, tam, larg) {
    const out = [];
    for (const par of seguro(txt).split('\n')) {
      let atual = '';
      for (const p of par.split(' ')) {
        const teste = atual ? atual + ' ' + p : p;
        if (fonte.widthOfTextAtSize(teste, tam) > larg && atual) { out.push(atual); atual = p; } else atual = teste;
      }
      out.push(atual);
    }
    return out;
  }

  /* ---------- LME oficial ---------- */
  const CAMPOS = {
    cnes: 'CNES', estabelecimento: 'Nome do estabelecimento de saúde', paciente: 'Nome do paciente', mae: 'Nome da mãe do paciente',
    peso: 'Peso', altura: 'Altura', cid: 'CID', diagnostico: 'Diagnóstico', anamnese: 'Anamnese',
    medico: 'Text46', cnsMedico: 'TextCNS', data: 'Today', email: 'email', tel1: 'Telefone I', tel2: 'Telefone II',
    tratRelato: 'tratamentos prévios', responsavel: 'Nome do Responsável', outroNome: 'Nome do preencher', outroCpf: 'CPF preencher',
    etnia: 'Etnia', docCpf: 'Text25a', docCns: 'Text25b'
  };
  const MEDS = ['Selecao med 1', 'Selecao med 2', 'Selecao med 3', 'Selecao med 4', 'Selecao med 5', 'Selecao med 6'];
  const GRADE = [
    ['Text6', 'Text7', 'Text8', 'Text6a', 'Text7a', 'Text8a'],
    ['Text10', 'Text11', 'Text12', 'Text10a', 'Text11a', 'Text12a'],
    ['Text14', 'Text15', 'Text16', 'Text14a', 'Text15a', 'Text16a'],
    ['Text18', 'Text19', 'Text20', 'Text6b', 'Text7b', 'Text8b'],
    ['Text22', 'Text23', 'Text24', 'Text10b', 'Text11b', 'Text12b'],
    ['Text22a', 'Text23a', 'Text24a', 'Text14b', 'Text15b', 'Text16b']
  ];
  const RADIOS = {
    tratPrevio: { campo: 'Tratamentos prévios?', v: { nao: '1', sim: '0' } },
    incapaz: { campo: 'Incapaz?', v: { nao: '0', sim: '1' } },
    preenchidoPor: { campo: 'dados complementares', v: { paciente: '0', mae: '1', responsavel: '2', medico: '3', outro: '4' } },
    raca: { campo: 'Radio Button1', v: { branca: '0', amarela: '1', preta: '2', indigena: '3', parda: '4', sem_informacao: '5' } },
    docTipo: { campo: 'Documentos', v: { cpf: 'CPF', cns: 'CNS' } }
  };
  const REMOVER = ['MENU', 'Salvar como', 'Limpar todos os campos digitados no LME',
    'Limpar somente os dados do paciente mantendo as informações de quem preencheu o LME',
    'PCDT publicados em versão final pelo Ministério da Saúde', 'Busca CNES', 'Text2', 'Digitar manualmente',
    'Listar medicamentos', 'Hoje', 'suporte', 'med1', 'med2', 'med3', 'med4', 'med5', 'med6'];
  const visivel = c => { for (const w of c.acroField.getWidgets()) w.dict.set(PDFName.of('F'), PDFNumber.of(4)); };
  const oculto = c => { for (const w of c.acroField.getWidgets()) w.dict.set(PDFName.of('F'), PDFNumber.of(6)); };

  async function gerarLME(d) {
    const doc = await PDFDocument.load(bytesModelo());
    const form = doc.getForm();
    const helv = await doc.embedFont(StandardFonts.Helvetica);
    try { doc.catalog.delete(PDFName.of('OpenAction')); doc.catalog.delete(PDFName.of('Names')); } catch (e) { /* opcional */ }
    for (const n of REMOVER) { try { form.removeField(form.getField(n)); } catch (e) { /* ausente */ } }
    // No modelo oficial, os campos de texto trazem /AP sem /N; remove para gerar aparências novas.
    for (const f of form.getFields()) for (const w of f.acroField.getWidgets()) {
      const ap = w.dict.lookup(PDFName.of('AP'));
      if (ap && !ap.get(PDFName.of('N'))) w.dict.delete(PDFName.of('AP'));
    }
    const tocados = new Set();
    function ajustarFonte(f, v) {
      if (!f.acroField.getDefaultAppearance()) f.acroField.setDefaultAppearance('/Helv 10 Tf 0 g');
      const r = f.acroField.getWidgets()[0].getRectangle();
      const larg = r.width - 4, alt = r.height - 2;
      const multi = typeof f.isMultiline === 'function' && f.isMultiline();
      for (let t = 10; t >= 5; t -= 0.5) {
        if (!multi) { if (helv.widthOfTextAtSize(v, t) <= larg) { f.setFontSize(t); return; } continue; }
        if (quebrar(v, helv, t, larg).length * t * 1.18 <= alt) { f.setFontSize(t); return; }
      }
      f.setFontSize(5);
    }
    const texto = (nome, valor) => {
      if (valor == null || valor === '') return;
      const f = form.getTextField(nome); tocados.add(f);
      let v = seguro(valor); const max = f.getMaxLength();
      if (max && v.length > max) v = v.slice(0, max);
      f.setText(v); ajustarFonte(f, v);
    };
    // O formulário declara o mesmo valor de exportação em todas as opções: marca pelo estado de aparência.
    const radio = (chave, valor) => {
      if (!valor) return;
      const alvo = RADIOS[chave].v[valor];
      const af = form.getRadioGroup(RADIOS[chave].campo).acroField;
      let marcado = null;
      for (const w of af.getWidgets()) {
        const on = w.getOnValue(); const nome = on ? on.decodeText() : null;
        if (nome === alvo) { w.setAppearanceState(on); marcado = on; } else w.setAppearanceState(PDFName.of('Off'));
      }
      if (!marcado) throw new Error('Opção não encontrada no formulário: ' + RADIOS[chave].campo);
      af.dict.set(PDFName.of('V'), marcado);
    };
    texto(CAMPOS.cnes, d.cnes); texto(CAMPOS.estabelecimento, d.estabelecimento);
    texto(CAMPOS.paciente, d.paciente); texto(CAMPOS.mae, d.mae);
    texto(CAMPOS.peso, d.peso); texto(CAMPOS.altura, d.altura);
    d.medicamentos.slice(0, 6).forEach((m, i) => {
      const dd = form.getDropdown(MEDS[i]); const nome = seguro(m.nome);
      dd.select(nome); tocados.add(dd); ajustarFonte(dd, nome);
      m.quantidades.slice(0, 6).forEach((q, mes) => { if (q !== '' && q != null) texto(GRADE[i][mes], String(q)); });
    });
    texto(CAMPOS.cid, d.cid); texto(CAMPOS.diagnostico, d.diagnostico); texto(CAMPOS.anamnese, d.anamnese);
    radio('tratPrevio', d.tratPrevio);
    if (d.tratPrevio === 'sim') { visivel(form.getTextField(CAMPOS.tratRelato)); texto(CAMPOS.tratRelato, d.tratRelato); }
    radio('incapaz', d.incapaz);
    if (d.incapaz === 'sim') { visivel(form.getTextField(CAMPOS.responsavel)); texto(CAMPOS.responsavel, d.responsavel); }
    texto(CAMPOS.medico, d.medico); texto(CAMPOS.cnsMedico, d.cnsMedico);
    if (d.data) texto(CAMPOS.data, d.data);
    radio('preenchidoPor', d.preenchidoPor);
    if (d.preenchidoPor === 'outro') {
      visivel(form.getTextField(CAMPOS.outroNome)); visivel(form.getTextField(CAMPOS.outroCpf));
      texto(CAMPOS.outroNome, d.outroNome); texto(CAMPOS.outroCpf, d.outroCpf);
    }
    radio('raca', d.raca);
    if (d.raca === 'indigena') { visivel(form.getTextField(CAMPOS.etnia)); texto(CAMPOS.etnia, d.etnia); }
    texto(CAMPOS.tel1, d.tel1); texto(CAMPOS.tel2, d.tel2);
    if (d.docTipo && d.doc) {
      radio('docTipo', d.docTipo);
      const cpf = form.getTextField(CAMPOS.docCpf), cns = form.getTextField(CAMPOS.docCns);
      if (d.docTipo === 'cpf') { visivel(cpf); oculto(cns); texto(CAMPOS.docCpf, d.doc); }
      else { visivel(cns); oculto(cpf); texto(CAMPOS.docCns, d.doc); }
    }
    texto(CAMPOS.email, d.email);
    for (const f of tocados) f.updateAppearances(helv);
    for (const f of form.getFields()) {           // campos vazios: aparência vazia para o achatamento
      if (tocados.has(f)) continue;
      const sem = f.acroField.getWidgets().some(w => { try { return !w.getNormalAppearance(); } catch (e) { return true; } });
      if (sem && typeof f.updateAppearances === 'function') { try { f.updateAppearances(helv); } catch (e) { /* ignora */ } }
    }
    form.flatten({ updateFieldAppearances: false });
    doc.catalog.delete(PDFName.of('AcroForm'));
    for (const pg of doc.getPages()) pg.node.delete(PDFName.of('Annots'));
    doc.catalog.delete(PDFName.of('StructTreeRoot'));
    return doc;
  }

  /* ---------- Receituário ---------- */
  function cabecalhoEmitente(pg, f, fb, x, y, larg, m) {
    pg.drawText(seguro(m.nome), { x, y, size: 13, font: fb, color: PRETO }); y -= 15;
    const reg = ['CRM-' + (m.uf || '') + ' ' + (m.crm || ''), m.rqe ? 'RQE ' + m.rqe : '', m.especialidade || ''].filter(Boolean).join('   ·   ');
    pg.drawText(seguro(reg), { x, y, size: 9.5, font: f, color: PRETO }); y -= 12;
    for (const l of quebrar([m.endereco, [m.cidade, m.ufEndereco].filter(Boolean).join(' - '), m.telefone].filter(Boolean).join('   ·   '), f, 9, larg)) {
      pg.drawText(l, { x, y, size: 9, font: f, color: CINZA }); y -= 11;
    }
    return y;
  }
  function itensPrescricao(itens) {
    return itens.map((it, i) => ({
      linha1: `${i + 1}. ${it.nome}`,
      qtd: `${it.qtd} (${it.extenso}) ${it.unidadeTxt}`,
      linha2: it.posologia + (it.continuo ? ' Uso contínuo.' : '')
    }));
  }
  function desenharItens(pg, f, fb, x, y, larg, itens, tam = 10.5) {
    for (const it of itensPrescricao(itens)) {
      const qW = f.widthOfTextAtSize(seguro(it.qtd), tam);
      const nomeL = quebrar(it.linha1, fb, tam, larg - qW - 16);
      nomeL.forEach((l, k) => { pg.drawText(l, { x, y, size: tam, font: fb, color: PRETO }); if (k === 0) pg.drawText(seguro(it.qtd), { x: x + larg - qW, y, size: tam, font: f, color: PRETO }); y -= tam + 3; });
      for (const l of quebrar(it.linha2, f, tam, larg - 14)) { pg.drawText(l, { x: x + 14, y, size: tam, font: f, color: PRETO }); y -= tam + 3; }
      y -= 6;
    }
    return y;
  }
  function linhaData(d) { return d.data ? `${d.medico.cidade ? d.medico.cidade + ', ' : ''}${d.data}` : `${d.medico.cidade ? d.medico.cidade + ', ' : ''}______ / ______ / __________`; }

  async function receitaSimples(doc, d, itens) {
    const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const pg = doc.addPage([595.28, 841.89]); const M = 56, larg = 595.28 - 2 * M;
    let y = 841.89 - M - 13;
    y = cabecalhoEmitente(pg, f, fb, M, y, larg, d.medico) - 6;
    pg.drawLine({ start: { x: M, y }, end: { x: M + larg, y }, thickness: .8, color: LINHA }); y -= 30;
    const tit = 'RECEITUÁRIO'; pg.drawText(tit, { x: (595.28 - fb.widthOfTextAtSize(tit, 14)) / 2, y, size: 14, font: fb }); y -= 30;
    pg.drawText(seguro('Paciente: ' + d.paciente.nome), { x: M, y, size: 11, font: fb }); y -= 26;
    y = desenharItens(pg, f, fb, M, y, larg, itens, 11);
    // rodapé: data e assinatura
    let yb = 150;
    pg.drawText(seguro(linhaData(d)), { x: M, y: yb, size: 10.5, font: f }); yb -= 50;
    pg.drawLine({ start: { x: 595.28 / 2 - 120, y: yb }, end: { x: 595.28 / 2 + 120, y: yb }, thickness: .8, color: PRETO }); yb -= 13;
    const ass = seguro(`${d.medico.nome} · CRM-${d.medico.uf || ''} ${d.medico.crm || ''}`);
    pg.drawText(ass, { x: (595.28 - f.widthOfTextAtSize(ass, 9.5)) / 2, y: yb, size: 9.5, font: f });
    void y;
  }

  async function receitaControleEspecial(doc, d, itens, justificativa) {
    const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const W = 595.28, H = 841.89, M = 30, larg = W - 2 * M;
    const pg = doc.addPage([W, H]);
    const via = (topo, rotuloVia) => {
      let y = topo - 22;
      pg.drawText('RECEITUÁRIO DE CONTROLE ESPECIAL', { x: M, y, size: 12, font: fb });
      const rv = seguro(rotuloVia), rw = fb.widthOfTextAtSize(rv, 9);
      pg.drawRectangle({ x: W - M - rw - 12, y: y - 4, width: rw + 12, height: 16, borderColor: PRETO, borderWidth: .8 });
      pg.drawText(rv, { x: W - M - rw - 6, y, size: 9, font: fb }); y -= 12;
      // emitente
      const hE = 62;
      pg.drawRectangle({ x: M, y: y - hE, width: larg, height: hE, borderColor: PRETO, borderWidth: .6 });
      pg.drawText('IDENTIFICAÇÃO DO EMITENTE', { x: M + 6, y: y - 11, size: 7.5, font: fb });
      const m = d.medico;
      pg.drawText(seguro('Nome completo: ' + m.nome), { x: M + 6, y: y - 23, size: 9, font: f });
      pg.drawText(seguro(`CRM: ${m.crm || ''}    UF: ${m.uf || ''}${m.rqe ? '    RQE: ' + m.rqe : ''}`), { x: M + 6, y: y - 35, size: 9, font: f });
      const end = quebrar('Endereço completo e telefone: ' + [m.endereco, [m.cidade, m.ufEndereco].filter(Boolean).join(' - '), m.telefone].filter(Boolean).join(', '), f, 9, larg - 12);
      end.slice(0, 2).forEach((l, k) => pg.drawText(l, { x: M + 6, y: y - 47 - k * 11, size: 9, font: f }));
      y -= hE + 14;
      pg.drawText(seguro('Paciente: ' + d.paciente.nome), { x: M, y, size: 9.5, font: fb }); y -= 12;
      for (const l of quebrar('Endereço: ' + (d.paciente.endereco || ''), f, 9, larg).slice(0, 2)) { pg.drawText(l, { x: M, y, size: 9, font: f }); y -= 11; }
      y -= 4; pg.drawText('Prescrição:', { x: M, y, size: 9.5, font: fb }); y -= 14;
      y = desenharItens(pg, f, fb, M + 4, y, larg - 8, itens, 9.5);
      if (justificativa) for (const l of quebrar(justificativa, f, 8, larg)) { pg.drawText(l, { x: M, y, size: 8, font: f, color: CINZA }); y -= 10; }
      // data e assinatura
      const base = topo - 420 + 96;
      pg.drawText(seguro('Data: ' + (d.data || '______ / ______ / __________')), { x: M, y: base + 14, size: 9.5, font: f });
      pg.drawLine({ start: { x: W - M - 220, y: base + 12 }, end: { x: W - M, y: base + 12 }, thickness: .7 });
      pg.drawText('Assinatura do prescritor', { x: W - M - 160, y: base + 2, size: 8, font: f });
      // comprador e fornecedor
      const yb = base - 8, hB = 74, lc = larg * 0.6 - 4;
      pg.drawRectangle({ x: M, y: yb - hB, width: lc, height: hB, borderColor: PRETO, borderWidth: .6 });
      pg.drawText('IDENTIFICAÇÃO DO COMPRADOR', { x: M + 5, y: yb - 10, size: 7.5, font: fb });
      ['Nome:', 'Ident.:                                  Órg. emissor:', 'End.:', 'Cidade:                                  UF:', 'Telefone:'].forEach((t, k) => pg.drawText(t, { x: M + 5, y: yb - 22 - k * 11, size: 8, font: f }));
      const xf = M + lc + 8, lf = larg - lc - 8;
      pg.drawRectangle({ x: xf, y: yb - hB, width: lf, height: hB, borderColor: PRETO, borderWidth: .6 });
      pg.drawText('IDENTIFICAÇÃO DO FORNECEDOR', { x: xf + 5, y: yb - 10, size: 7.5, font: fb });
      pg.drawLine({ start: { x: xf + 8, y: yb - 44 }, end: { x: xf + lf - 8, y: yb - 44 }, thickness: .6 });
      pg.drawText('Assinatura do farmacêutico', { x: xf + 8, y: yb - 54, size: 7.5, font: f });
      pg.drawText('Data: ____/____/______', { x: xf + 8, y: yb - 68, size: 8, font: f });
    };
    via(H - 4, '1ª via - Retenção da Farmácia ou Drogaria');
    pg.drawLine({ start: { x: 10, y: H / 2 }, end: { x: W - 10, y: H / 2 }, thickness: .5, color: LINHA, dashArray: [4, 4] });
    via(H / 2 - 4, '2ª via - Orientação ao Paciente');
  }

  /* ---------- TER ---------- */
  function preencherTer(texto, d) {
    let t = texto.replace(/\r/g, '');
    t = t.replace(/Eu,\s*_{3,}[\s_]*\(?\s*nome\s*\n?\s*do\s*\(?\[?a\]?\)?\s*paciente\s*\)?/i, 'Eu, ' + d.paciente + ' (nome do(a) paciente)');
    t = t.replace(/(m[ée]dico\(a\)\s*)_{3,}[\s_]*(\(nome do\(a\) m[ée]dico\(a\)[^)]*\))/i, '$1' + d.medico + ' $2');
    const subs = d.substancias.map(s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase());
    t = t.replace(/\(\s{1,8}\)\s*([^\n(]{2,80})/g, (m, nome) => {
      const n = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
      if (/^(sim|nao)\b/.test(n)) return m;
      return subs.some(s => s && (n.startsWith(s) || n.includes(s))) ? '( X ) ' + nome : m;
    });
    const rotulo = (r, v) => { if (!v) return; t = t.replace(new RegExp('(^|\\n)(\\s*' + r + ':)[ \\t]*(?=\\n)', 'i'), '$1$2 ' + v); };
    rotulo('Nome do paciente', d.paciente); rotulo('Cart[ãa]o Nacional de Sa[úu]de', d.cnsPaciente);
    rotulo('Nome do respons[áa]vel legal', d.responsavel); rotulo('M[ée]dico respons[áa]vel', d.medico);
    rotulo('CRM', d.crm); rotulo('UF', d.uf);
    return t;
  }
  function paragrafos(t) {
    const linhas = t.split('\n').map(l => l.replace(/\s+$/, ''));
    const out = [];
    const inicioBloco = /^\s*(\(|•|-|–|[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç ]{1,40}:|_{3,}|Assinatura|Data:|Nota|Local:|TERMO|[A-ZÁÉÍÓÚÂÊÔÃÕÇ ,\/+]{12,}$)/;
    for (const l of linhas) {
      if (!l.trim()) { out.push(''); continue; }
      const ant = out.length ? out[out.length - 1] : '';
      if (ant && !inicioBloco.test(l) && !/[.:;]$/.test(ant) && !/^\s*(Local:|Nome|Cart|CRM|UF|Data|Médico|Documento|_{3,}|Assinatura|\()/.test(ant)) out[out.length - 1] = ant + ' ' + l.trim();
      else out.push(l.trim());
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n');
  }
  async function termo(doc, textoTer, d, meta) {
    const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const A4 = [595.28, 841.89], M = 56, larg = A4[0] - 2 * M;
    const paginas = []; let pg = doc.addPage(A4); paginas.push(pg); let y = A4[1] - M;
    const escrever = (txt, { fonte = f, tam = 10.5, cor = PRETO, centro = false } = {}) => {
      for (const l of quebrar(txt, fonte, tam, larg)) {
        if (y < M + tam) { pg = doc.addPage(A4); paginas.push(pg); y = A4[1] - M; }
        const x = centro ? (A4[0] - fonte.widthOfTextAtSize(l, tam)) / 2 : M;
        pg.drawText(l, { x, y: y - tam, size: tam, font: fonte, color: cor }); y -= tam + 3;
      }
    };
    paragrafos(preencherTer(textoTer, d)).split('\n').forEach((l, i) => {
      if (!l.trim()) { y -= 6; return; }
      const titulo = i < 3 && l === l.toUpperCase() && /[A-Z]/.test(l);
      escrever(l, titulo ? { fonte: fb, tam: 11.5, centro: true } : {});
    });
    if (!/Assinatura/i.test(textoTer)) {
      y -= 10;
      ['Nome do paciente: ' + (d.paciente || ''), 'Cartão Nacional de Saúde: ' + (d.cnsPaciente || ''), 'Nome do responsável legal: ' + (d.responsavel || ''),
        'Documento de identificação do responsável legal:'].forEach(l => escrever(l));
      y -= 18; escrever('_____________________________________'); escrever('Assinatura do paciente ou do responsável legal');
      escrever('Médico responsável: ' + (d.medico || '')); escrever('CRM: ' + (d.crm || '')); escrever('UF: ' + (d.uf || ''));
      y -= 18; escrever('___________________________'); escrever('Assinatura e carimbo do médico'); escrever('Data: ____________________');
      y -= 6; escrever('Bloco de identificação e assinaturas acrescentado no padrão dos demais PCDTs, pois não consta no texto extraído deste Protocolo.', { tam: 8, cor: CINZA });
    }
    paginas.forEach((p, i) => {
      const rod = 'Termo reproduzido do PCDT ' + meta.titulo + (meta.portaria ? ' (' + meta.portaria + ')' : '') + ' · página ' + (i + 1) + ' de ' + paginas.length;
      quebrar(rod, f, 7.5, larg).forEach((l, k) => p.drawText(l, { x: M, y: 28 - k * 9, size: 7.5, font: f, color: CINZA }));
    });
  }

  /* ---------- Escalas e índices anexos ao LME ---------- */
  // f = { titulo, fonte, instrucao, paciente, data, medico: {nome, crm, uf}, linhas: [{grupo} | {rot, valor}], resultado, criterio: {status, texto} | null }
  async function folhaInstrumento(doc, f) {
    const fn = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const A4 = [595.28, 841.89], M = 50, larg = A4[0] - 2 * M, colV = larg * 0.36;
    const paginas = []; let pg, y;
    const nova = () => { pg = doc.addPage(A4); paginas.push(pg); y = A4[1] - M; };
    const garantir = h => { if (y - h < M + 40) nova(); };
    const linha = (txt, { fonte = fn, tam = 10, cor = PRETO, x = M, w = larg } = {}) => { for (const l of quebrar(txt, fonte, tam, w)) { garantir(tam + 3); pg.drawText(l, { x, y: y - tam, size: tam, font: fonte, color: cor }); y -= tam + 3; } };
    nova();
    linha(f.titulo, { fonte: fb, tam: 13 }); y -= 2;
    linha(f.fonte, { tam: 8.5, cor: CINZA }); y -= 6;
    linha(`Paciente: ${f.paciente || ''}`, { fonte: fb, tam: 10.5 });
    linha(`Data da avaliação: ${f.data || '______ / ______ / __________'}`, { tam: 10 }); y -= 4;
    if (f.instrucao) { linha(f.instrucao, { tam: 8.5, cor: CINZA }); y -= 4; }
    pg.drawLine({ start: { x: M, y }, end: { x: M + larg, y }, thickness: .6, color: LINHA }); y -= 8;
    for (const it of f.linhas) {
      if (it.grupo) { y -= 4; linha(it.grupo, { fonte: fb, tam: 9.5 }); continue; }
      const rl = quebrar(it.rot, fn, 9, larg - colV - 10), vl = quebrar(it.valor == null || it.valor === '' ? '—' : String(it.valor), fb, 9, colV);
      const h = Math.max(rl.length, vl.length) * 12; garantir(h);
      rl.forEach((l, k) => pg.drawText(l, { x: M, y: y - 9 - k * 12, size: 9, font: fn, color: PRETO }));
      vl.forEach((l, k) => pg.drawText(l, { x: M + larg - colV, y: y - 9 - k * 12, size: 9, font: fb, color: PRETO }));
      y -= h + 2;
      pg.drawLine({ start: { x: M, y: y + 1 }, end: { x: M + larg, y: y + 1 }, thickness: .3, color: rgb(.85, .85, .85) });
    }
    y -= 8;
    if (f.resultado) { garantir(40); linha('Resultado', { fonte: fb, tam: 10.5 }); linha(f.resultado, { fonte: fb, tam: 10.5 }); }
    if (f.criterio && f.criterio.texto) { y -= 4; linha('Critério do PCDT', { fonte: fb, tam: 9.5 }); linha(f.criterio.texto, { tam: 9.5 }); }
    garantir(90); y -= 46;
    pg.drawLine({ start: { x: A4[0] / 2 - 120, y }, end: { x: A4[0] / 2 + 120, y }, thickness: .8, color: PRETO }); y -= 12;
    const ass = seguro(`${f.medico.nome || ''} · CRM-${f.medico.uf || ''} ${f.medico.crm || ''}`);
    pg.drawText(ass, { x: (A4[0] - fn.widthOfTextAtSize(ass, 9)) / 2, y, size: 9, font: fn });
    paginas.forEach((p, i) => {
      const rod = `Folha gerada pelo LME Pronto para acompanhar o LME. Confira as respostas antes de assinar. Página ${i + 1} de ${paginas.length}.`;
      p.drawText(seguro(rod), { x: M, y: 26, size: 7.5, font: fn, color: CINZA });
    });
  }

  /* ---------- Folha do paciente: o que levar à farmácia ---------- */
  // f = { paciente, blocos: [{ titulo, itens: [] }], notas: [] }
  async function folhaRelacao(doc, f) {
    const fn = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const A4 = [595.28, 841.89], M = 56, larg = A4[0] - 2 * M; let pg, y;
    const nova = () => { pg = doc.addPage(A4); y = A4[1] - M; }; nova();
    const garantir = h => { if (y - h < M) nova(); };
    const texto = (t, fonte, tam, x = M) => { for (const l of quebrar(t, fonte, tam, larg - (x - M))) { garantir(tam + 5); pg.drawText(l, { x, y: y - tam, size: tam, font: fonte, color: PRETO }); y -= tam + 5; } };
    texto('O que levar à farmácia', fb, 20); y -= 4; texto('Paciente: ' + (f.paciente || ''), fn, 13); y -= 10;
    for (const b of f.blocos.filter(x => x.itens.length)) {
      garantir(60); texto(b.titulo, fb, 14); y -= 4;
      for (const it of b.itens) { garantir(24); pg.drawRectangle({ x: M, y: y - 13, width: 12, height: 12, borderColor: PRETO, borderWidth: 1 }); texto(it, fn, 13, M + 22); y -= 5; }
      y -= 10;
    }
    for (const t of f.notas) { texto(t, fn, 13); y -= 6; }
  }
  /* Carimba todas as páginas da guia de demonstração. */
  async function carimbarExemplo(bytes) {
    const d = await PDFDocument.load(bytes), fb = await d.embedFont(StandardFonts.HelveticaBold);
    for (const p of d.getPages()) { const { width: w, height: h } = p.getSize(); p.drawText('EXEMPLO SEM VALIDADE', { x: w * .14, y: h * .24, size: Math.min(w, h) * .085, font: fb, color: rgb(.75, .1, .1), opacity: .28, rotate: PDFLib.degrees(Math.atan2(h * .55, w) * 180 / Math.PI) }); }
    return d.save();
  }

  /* ---------- Ficha de Investigação das Hepatites Virais (SINAN), preenchida sobre o formulário oficial ---------- */
  function bytesB64(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  async function fichaSinanHepatites(doc, d) {
    const base = await PDFDocument.load(bytesB64(window.LME_MODELO_SINAN_HEPATITES));
    const [p1, p2] = await doc.copyPages(base, [0, 1]); doc.addPage(p1); doc.addPage(p2);
    const f = await doc.embedFont(StandardFonts.Helvetica);
    const H = 841;   // altura da página da ficha (coordenadas medidas de cima para baixo)
    const txt = (pg, s, x, yTopo, tam = 9, larg) => { if (!s) return; let t = seguro(s); while (larg && t.length > 1 && f.widthOfTextAtSize(t, tam) > larg) t = t.slice(0, -1); pg.drawText(t, { x, y: H - yTopo, size: tam, font: f, color: PRETO }); };
    // células de dígitos: limites das células medidos na ficha oficial
    const cel = (pg, s, limites, yTopo, tam = 9, letras = false) => { const dg = String(s || '').replace(letras ? /[^A-Za-z0-9]/g : /\D/g, ''); for (let i = 0; i < dg.length && i < limites.length - 1; i++) { const cx = (limites[i] + limites[i + 1]) / 2; pg.drawText(dg[i], { x: cx - f.widthOfTextAtSize(dg[i], tam) / 2, y: H - yTopo, size: tam, font: f, color: PRETO }); } };
    const caixa = (pg, s, x0, yTopo) => { if (s == null || s === '') return; const t = String(s); const tam = t.length > 1 ? 7 : 9; pg.drawText(t, { x: x0 + 5.4 - f.widthOfTextAtSize(t, tam) / 2, y: H - yTopo, size: tam, font: f, color: PRETO }); };
    const DATA = { not: [442.2, 456.6, 472.2, 485.4, 500.6, 514.2, 528.6, 543.0, 557.4], sint: [441.0, 455.4, 471.4, 484.2, 499.8, 513.0, 527.4, 541.9, 556.3], nasc: [444.6, 459.0, 474.2, 487.9, 504.0, 516.7, 531.1, 545.5, 559.9], invest: [56.9, 71.3, 87.4, 100.2, 115.7, 129.0, 143.4, 157.9, 172.3] };
    const passo = (x0, n, p) => Array.from({ length: n + 1 }, (_, i) => +(x0 + i * p).toFixed(1));
    // 3 a 7: notificação
    cel(p1, d.dataNot, DATA.not, 288);
    cel(p1, d.ufNot, [52.5, 65.0, 77.5], 320, 9, true);
    txt(p1, d.munNot, 95, 318, 9, 380);
    cel(p1, d.ibgeNot, passo(475.9, 6, 14.47), 321);
    txt(p1, d.unidade, 66, 346, 8.5, 265);
    cel(p1, d.cnes, passo(334.2, 7, 14.47), 350);
    cel(p1, d.dataSint, DATA.sint, 348);
    // 8 a 16: paciente
    txt(p1, d.nome, 67, 374, 10, 370);
    cel(p1, d.nasc, DATA.nasc, 377);
    if (d.idade != null) { cel(p1, String(d.idade), [60.6, 74.3, 88.0, 101.7].slice(String(d.idade).length === 3 ? 0 : 1), 408); caixa(p1, '4', 108.2, 397.4); }
    caixa(p1, d.sexo, 230.8, 390.7); caixa(p1, d.gestante, 425.3, 390.8); caixa(p1, d.raca, 550.4, 391.5); caixa(p1, d.escol, 550.8, 420.6);
    cel(p1, d.cns, passo(51.05, 15, 11.457), 469, 8.5);
    txt(p1, d.mae, 246, 467, 9, 310);
    // 17 a 29: residência
    cel(p1, d.ufRes, [52.5, 65.6, 78.7], 496, 9, true);
    txt(p1, d.munRes, 95, 494, 9, 225);
    cel(p1, d.ibgeRes, passo(322.8, 6, 14.47), 500);
    txt(p1, d.bairro, 67, 519, 8.5, 130); txt(p1, d.logradouro, 206, 519, 8.5, 245);
    txt(p1, d.numero, 67, 544, 8.5, 48); txt(p1, d.complemento, 121, 544, 8.5, 260);
    // CEP: cinco células antes do hífen impresso e três depois
    String(d.cep || '').replace(/\D/g, '').slice(0, 8).split('').forEach((c, i) => { const cx = [460, 474.6, 489, 503.5, 515.5, 529.5, 542.4, 556.9][i]; p1.drawText(c, { x: cx - f.widthOfTextAtSize(c, 9) / 2, y: H - 575, size: 9, font: f, color: PRETO }); });
    // telefone: DDD + 8 dígitos cabem nas células; celular com 9 dígitos vai por extenso acima das células
    { const t = String(d.telefone || '').replace(/\D/g, ''); if (t.length && t.length <= 10) cel(p1, t, passo(51.5, 10, 14.47), 598); else txt(p1, d.telefone, 56, 591, 8); }
    caixa(p1, d.zona, 331.5, 585);
    // 31: data da investigação
    cel(p1, d.dataInvest, DATA.invest, 652);
    // página 2: conclusão e investigador
    caixa(p2, d.forma, 352.5, 493.3);
    if (d.etio) { caixa(p2, d.etio[0], 542.9, 492.5); caixa(p2, d.etio[1], 554.1, 492.5); }
    txt(p2, d.unidadeInvest, 64, 767, 8.5, 390);
    cel(p2, d.cnes, passo(459.5, 7, 14.44), 776);
    txt(p2, d.investigador, 62, 800, 9, 195); txt(p2, 'Médico(a)', 263, 800, 9);
  }

  /* ---------- pacote ---------- */
  // conjunto = { lme: dadosLME, receitas: [{tipo:'simples'|'especial', itens, justificativa}], ter: {texto, dados, meta} | null }
  async function gerarPacote(p) {
    const final = await PDFDocument.create();
    const vias = Math.max(1, p.vias || 1);
    for (let v = 0; v < vias; v++) {
      const lme = await gerarLME(p.lme);
      const pags = await final.copyPages(lme, lme.getPageIndices());
      pags.forEach(x => final.addPage(x));
      const rec = await PDFDocument.create();
      for (const r of p.receitas) {
        if (r.tipo === 'especial') await receitaControleEspecial(rec, p.receitaDados, r.itens, r.justificativa);
        else await receitaSimples(rec, p.receitaDados, r.itens);
      }
      if (rec.getPageCount()) (await final.copyPages(rec, rec.getPageIndices())).forEach(x => final.addPage(x));
      if (p.ter && v === 0) {
        const t = await PDFDocument.create(); await termo(t, p.ter.texto, p.ter.dados, p.ter.meta);
        (await final.copyPages(t, t.getPageIndices())).forEach(x => final.addPage(x));
      }
      if (v === 0 && p.anexos && p.anexos.length) {
        const a = await PDFDocument.create();
        for (const x of p.anexos) { if (x.tipo === 'sinan-hepatites') await fichaSinanHepatites(a, x.dados); else await folhaInstrumento(a, x); }
        (await final.copyPages(a, a.getPageIndices())).forEach(x => final.addPage(x));
      }
    }
    if (p.relacao) {
      const r = await PDFDocument.create(); await folhaRelacao(r, p.relacao);
      (await final.copyPages(r, r.getPageIndices())).forEach(x => final.addPage(x));
    }
    final.setTitle(seguro('LME - ' + (p.lme.paciente || 'paciente'))); final.setProducer('LME Pronto'); final.setCreator('LME Pronto');
    return await final.save();
  }

  window.LMEPDF = { gerarPacote, extenso, seguro, preencherTer, paragrafos, folhaInstrumento, fichaSinanHepatites, carimbarExemplo };
})();
