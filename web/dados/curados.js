/* Conteúdo estruturado e revisável por PCDT.
   Cada item cita a página do PCDT de onde veio. Os textos entre aspas são transcrições literais.
   PCDT sem entrada aqui é exibido pelo modo automático (trechos literais das seções). */
window.LME_CURADOS = {
  "doenca-de-alzheimer": {
    "revisao": { "status": "transcrito do PCDT, aguardando revisão por especialista", "versaoPcdt": "Portaria Conjunta SAES/SCTIE nº 27, de 27 de novembro de 2025" },
    "perguntas": [
      { "id": "escolaridade", "tipo": "escolha", "rotulo": "Escolaridade do paciente",
        "opcoes": [ { "v": "mais4", "t": "Mais de 4 anos de estudo" }, { "v": "ate4", "t": "Até 4 anos de estudo" } ] },
      { "id": "meem", "tipo": "numero", "rotulo": "Escore no Miniexame do Estado Mental (MEEM)", "min": 0, "max": 30, "sufixo": "pontos" },
      { "id": "meemData", "tipo": "data", "rotulo": "Data de aplicação do MEEM" },
      { "id": "cdr", "tipo": "escolha", "rotulo": "Escala CDR (Clinical Dementia Rating)",
        "opcoes": [ { "v": "0.5", "t": "0,5" }, { "v": "1", "t": "1 (leve)" }, { "v": "2", "t": "2 (moderada)" }, { "v": "3", "t": "3 (grave)" } ] },
      { "id": "neuroimagem", "tipo": "escolha", "rotulo": "Neuroimagem de crânio",
        "opcoes": [ { "v": "RM", "t": "Ressonância magnética" }, { "v": "TC", "t": "Tomografia computadorizada" }, { "v": "nao", "t": "Ainda não realizada" } ] },
      { "id": "neuroimagemData", "tipo": "data", "rotulo": "Data da neuroimagem", "mostrarSe": { "neuroimagem": ["RM", "TC"] } },
      { "id": "neuroimagemLaudo", "tipo": "texto", "rotulo": "Principais achados do laudo", "mostrarSe": { "neuroimagem": ["RM", "TC"] } }
    ],
    "anamnese": [
      { "se": "meem", "texto": "MEEM: {meem} pontos{meemData? em {meemData}} ({escolaridade})." },
      { "se": "cdr", "texto": "CDR: {cdr}." },
      { "se": "neuroimagem", "texto": "Neuroimagem de crânio: {neuroimagem}{neuroimagemData? em {neuroimagemData}}{neuroimagemLaudo?: {neuroimagemLaudo}}." }
    ],
    "faixas": {
      "leve_moderada": { "mais4": [12, 24], "ate4": [8, 21], "cdr": ["1", "2"], "rotulo": "demência leve ou moderada" },
      "moderada":      { "mais4": [12, 19], "ate4": [8, 15], "cdr": ["2"],      "rotulo": "demência moderada" },
      "grave":         { "mais4": [5, 11],  "ate4": [3, 7],  "cdr": ["3"],      "rotulo": "demência grave" }
    },
    "substancias": { "donepezila": "donepezila", "galantamina": "galantamina", "rivastigmina": "rivastigmina", "memantina": "memantina" },
    "esquemas": [
      { "quando": { "todas": ["memantina"], "algumaDe": ["galantamina", "rivastigmina"] }, "faixas": ["moderada"], "nome": "memantina combinada à galantamina ou à rivastigmina", "pagina": 8 },
      { "quando": { "todas": ["memantina", "donepezila"] }, "faixas": ["moderada", "grave"], "nome": "memantina combinada à donepezila", "pagina": 8 },
      { "quando": { "somente": ["galantamina"] }, "faixas": ["leve_moderada"], "nome": "galantamina em monoterapia", "pagina": 8 },
      { "quando": { "somente": ["rivastigmina"] }, "faixas": ["leve_moderada"], "nome": "rivastigmina em monoterapia", "pagina": 8 },
      { "quando": { "somente": ["donepezila"] }, "faixas": ["leve_moderada", "grave"], "nome": "donepezila em monoterapia", "pagina": 8 },
      { "quando": { "somente": ["memantina"] }, "faixas": ["grave"], "nome": "memantina em monoterapia", "pagina": 8 }
    ],
    "checklist": [
      { "item": "Miniexame do Estado Mental (MEEM), com o escore e a escolaridade do paciente", "tipo": "obrigatorio", "pagina": 8,
        "fonte": "Critérios de inclusão: faixa de escore do MEEM exigida para cada esquema de tratamento." },
      { "item": "Escala CDR (Clinical Dementia Rating)", "tipo": "obrigatorio", "pagina": 8,
        "fonte": "Critérios de inclusão: valor de CDR exigido para cada esquema de tratamento." },
      { "item": "Tomografia ou, preferencialmente, ressonância magnética de crânio", "tipo": "obrigatorio", "pagina": 6,
        "fonte": "Quadro 4, critério D: \"Tomografia ou, preferencialmente, ressonância magnética de crânio deve ser realizada para excluir outras possibilidades diagnósticas ou comorbidades, principalmente a doença vascular cerebral.\"" },
      { "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico", "tipo": "obrigatorio", "pagina": 19,
        "fonte": "Anexo do PCDT." },
      { "item": "Exames laboratoriais para diagnóstico diferencial: hemograma completo, sódio, potássio, cálcio, glicemia, ureia e creatinina, TSH, ALT/TGP, AST/TGO, vitamina B12, ácido fólico, VDRL e sorologia anti-HIV", "tipo": "criterio_medico", "pagina": 7,
        "fonte": "\"Os seguintes exames podem ser utilizados para diagnóstico diferencial, mediante avaliação clínica e a critério do médico.\" Confirme com a farmácia do Componente Especializado do seu estado quais destes ela exige na abertura do processo." },
      { "item": "Para memantina: função renal (depuração de creatinina)", "tipo": "condicional", "substancia": "memantina", "pagina": 8,
        "fonte": "Critério de exclusão para memantina: \"Clearance de creatinina abaixo de 5 mL/minuto/1,73 m2.\" Ajuste de dose quando a depuração for menor que 50 mL/min (p. 16)." },
      { "item": "Reavaliação 3 a 4 meses após o início e, depois, a cada 6 meses, com MEEM e CDR", "tipo": "monitoramento", "pagina": 15,
        "fonte": "\"Após três a quatro meses do início do tratamento, o paciente deve ser submetido a uma reavaliação. Após esse período, o acompanhamento deve ocorrer a cada seis meses [...] pela avaliação clínica e aplicação do MEEM e da Escala CDR.\"" }
    ]
  }
};
