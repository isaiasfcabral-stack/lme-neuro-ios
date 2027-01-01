/* Conteúdo estruturado e revisável por PCDT.
   Cada item cita a página do PCDT de onde veio. Os textos entre aspas são transcrições literais.
   PCDT sem entrada aqui é exibido pelo modo automático (trechos literais das seções). */
window.LME_CURADOS = {
 "doenca-de-alzheimer": {
  "revisao": {
   "status": "transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta SAES/SCTIE nº 27, de 27 de novembro de 2025"
  },
  "perguntas": [
   {
    "id": "escolaridade",
    "tipo": "escolha",
    "rotulo": "Escolaridade do paciente",
    "opcoes": [
     {
      "v": "mais4",
      "t": "Mais de 4 anos de estudo"
     },
     {
      "v": "ate4",
      "t": "Até 4 anos de estudo"
     }
    ]
   },
   {
    "id": "meem",
    "tipo": "numero",
    "rotulo": "Escore no Miniexame do Estado Mental (MEEM)",
    "min": 0,
    "max": 30,
    "sufixo": "pontos"
   },
   {
    "id": "meemData",
    "tipo": "data",
    "rotulo": "Data de aplicação do MEEM"
   },
   {
    "id": "cdr",
    "tipo": "escolha",
    "rotulo": "Escala CDR (Clinical Dementia Rating)",
    "opcoes": [
     {
      "v": "0.5",
      "t": "0,5"
     },
     {
      "v": "1",
      "t": "1 (leve)"
     },
     {
      "v": "2",
      "t": "2 (moderada)"
     },
     {
      "v": "3",
      "t": "3 (grave)"
     }
    ]
   },
   {
    "id": "neuroimagem",
    "tipo": "escolha",
    "rotulo": "Neuroimagem de crânio",
    "opcoes": [
     {
      "v": "RM",
      "t": "Ressonância magnética"
     },
     {
      "v": "TC",
      "t": "Tomografia computadorizada"
     },
     {
      "v": "nao",
      "t": "Ainda não realizada"
     }
    ]
   },
   {
    "id": "neuroimagemData",
    "tipo": "data",
    "rotulo": "Data da neuroimagem",
    "mostrarSe": {
     "neuroimagem": [
      "RM",
      "TC"
     ]
    }
   },
   {
    "id": "neuroimagemLaudo",
    "tipo": "texto",
    "rotulo": "Principais achados do laudo",
    "mostrarSe": {
     "neuroimagem": [
      "RM",
      "TC"
     ]
    }
   }
  ],
  "anamnese": [
   {
    "se": "meem",
    "texto": "MEEM: {meem} pontos{meemData? em {meemData}} ({escolaridade})."
   },
   {
    "se": "cdr",
    "texto": "CDR: {cdr}."
   },
   {
    "se": "neuroimagem",
    "texto": "Neuroimagem de crânio: {neuroimagem}{neuroimagemData? em {neuroimagemData}}{neuroimagemLaudo?: {neuroimagemLaudo}}."
   }
  ],
  "faixas": {
   "leve_moderada": {
    "mais4": [
     12,
     24
    ],
    "ate4": [
     8,
     21
    ],
    "cdr": [
     "1",
     "2"
    ],
    "rotulo": "demência leve ou moderada"
   },
   "moderada": {
    "mais4": [
     12,
     19
    ],
    "ate4": [
     8,
     15
    ],
    "cdr": [
     "2"
    ],
    "rotulo": "demência moderada"
   },
   "grave": {
    "mais4": [
     5,
     11
    ],
    "ate4": [
     3,
     7
    ],
    "cdr": [
     "3"
    ],
    "rotulo": "demência grave"
   }
  },
  "substancias": {
   "donepezila": "donepezila",
   "galantamina": "galantamina",
   "rivastigmina": "rivastigmina",
   "memantina": "memantina"
  },
  "esquemas": [
   {
    "quando": {
     "todas": [
      "memantina"
     ],
     "algumaDe": [
      "galantamina",
      "rivastigmina"
     ]
    },
    "faixas": [
     "moderada"
    ],
    "nome": "memantina combinada à galantamina ou à rivastigmina",
    "pagina": 8
   },
   {
    "quando": {
     "todas": [
      "memantina",
      "donepezila"
     ]
    },
    "faixas": [
     "moderada",
     "grave"
    ],
    "nome": "memantina combinada à donepezila",
    "pagina": 8
   },
   {
    "quando": {
     "somente": [
      "galantamina"
     ]
    },
    "faixas": [
     "leve_moderada"
    ],
    "nome": "galantamina em monoterapia",
    "pagina": 8
   },
   {
    "quando": {
     "somente": [
      "rivastigmina"
     ]
    },
    "faixas": [
     "leve_moderada"
    ],
    "nome": "rivastigmina em monoterapia",
    "pagina": 8
   },
   {
    "quando": {
     "somente": [
      "donepezila"
     ]
    },
    "faixas": [
     "leve_moderada",
     "grave"
    ],
    "nome": "donepezila em monoterapia",
    "pagina": 8
   },
   {
    "quando": {
     "somente": [
      "memantina"
     ]
    },
    "faixas": [
     "grave"
    ],
    "nome": "memantina em monoterapia",
    "pagina": 8
   }
  ],
  "checklist": [
   {
    "item": "Miniexame do Estado Mental (MEEM), com o escore e a escolaridade do paciente",
    "tipo": "obrigatorio",
    "pagina": 8,
    "fonte": "Critérios de inclusão: faixa de escore do MEEM exigida para cada esquema de tratamento."
   },
   {
    "item": "Escala CDR (Clinical Dementia Rating)",
    "tipo": "obrigatorio",
    "pagina": 8,
    "fonte": "Critérios de inclusão: valor de CDR exigido para cada esquema de tratamento."
   },
   {
    "item": "Tomografia ou, preferencialmente, ressonância magnética de crânio",
    "tipo": "obrigatorio",
    "pagina": 6,
    "fonte": "Quadro 4, critério D: \"Tomografia ou, preferencialmente, ressonância magnética de crânio deve ser realizada para excluir outras possibilidades diagnósticas ou comorbidades, principalmente a doença vascular cerebral.\"",
    "levar": "Laudo da tomografia ou da ressonância magnética de crânio"
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": 19,
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Exames laboratoriais para diagnóstico diferencial: hemograma completo, sódio, potássio, cálcio, glicemia, ureia e creatinina, TSH, ALT/TGP, AST/TGO, vitamina B12, ácido fólico, VDRL e sorologia anti-HIV",
    "tipo": "criterio_medico",
    "pagina": 7,
    "fonte": "\"Os seguintes exames podem ser utilizados para diagnóstico diferencial, mediante avaliação clínica e a critério do médico.\" Confirme com a farmácia do Componente Especializado do seu estado quais destes ela exige na abertura do processo.",
    "levar": "Exames de sangue pedidos pelo médico"
   },
   {
    "item": "Para memantina: função renal (depuração de creatinina)",
    "tipo": "condicional",
    "substancia": "memantina",
    "pagina": 8,
    "fonte": "Critério de exclusão para memantina: \"Clearance de creatinina abaixo de 5 mL/minuto/1,73 m2.\" Ajuste de dose quando a depuração for menor que 50 mL/min (p. 16).",
    "levar": "Exame de função renal (creatinina)"
   },
   {
    "item": "Reavaliação 3 a 4 meses após o início e, depois, a cada 6 meses, com MEEM e CDR",
    "tipo": "monitoramento",
    "pagina": 15,
    "fonte": "\"Após três a quatro meses do início do tratamento, o paciente deve ser submetido a uma reavaliação. Após esse período, o acompanhamento deve ocorrer a cada seis meses [...] pela avaliação clínica e aplicação do MEEM e da Escala CDR.\""
   }
  ]
 },
 "esclerose-multipla": {
  "revisao": {
   "status": "Transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta SAES/SECTICS nº 08, de 12 de setembro de 2024"
  },
  "substancias": {
   "natalizumabe": "natalizumabe",
   "fingolimode": "fingolimode",
   "alentuzumabe": "alentuzumabe",
   "cladribina": "cladribina",
   "betainterferona": "betainterferona"
  },
  "perguntas": [
   {
    "id": "forma",
    "tipo": "escolha",
    "rotulo": "Forma clínica",
    "opcoes": [
     {
      "v": "EMRR",
      "t": "Remitente recorrente (EMRR)"
     },
     {
      "v": "EMSP",
      "t": "Secundariamente progressiva (EMSP)"
     }
    ]
   },
   {
    "id": "atividade",
    "tipo": "escolha",
    "rotulo": "Atividade da EMRR",
    "opcoes": [
     {
      "v": "baixa",
      "t": "Baixa ou moderada"
     },
     {
      "v": "alta",
      "t": "Alta"
     }
    ],
    "mostrarSe": {
     "forma": [
      "EMRR"
     ]
    }
   },
   {
    "id": "surtos",
    "tipo": "numero",
    "rotulo": "Surtos nos últimos 12 meses"
   },
   {
    "id": "rmData",
    "tipo": "data",
    "rotulo": "Data da ressonância magnética"
   },
   {
    "id": "rmLaudo",
    "tipo": "texto",
    "rotulo": "Principais achados da ressonância"
   },
   {
    "id": "falha",
    "tipo": "texto",
    "rotulo": "Falha ou contraindicação a medicamento anterior"
   }
  ],
  "anamnese": [
   {
    "se": "forma",
    "texto": "Esclerose múltipla, forma {forma}, pelos critérios de McDonald."
   },
   {
    "se": "atividade",
    "texto": "Atividade da doença: {atividade}."
   },
   {
    "se": "surtos",
    "texto": "Surtos nos últimos 12 meses: {surtos}."
   },
   {
    "se": "rmLaudo",
    "texto": "Ressonância magnética{rmData? em {rmData}}: {rmLaudo}."
   },
   {
    "se": "falha",
    "texto": "Falha ou contraindicação anterior: {falha}."
   }
  ],
  "checklist": [
   {
    "item": "Ressonância magnética com lesões desmielinizantes",
    "tipo": "obrigatorio",
    "pagina": "5",
    "fonte": "\"com evidência de lesões desmielinizantes comprovadas por neuroimagem (ressonância magnética) e diagnóstico diferencial com exclusão de outras causas.\"",
    "levar": "Laudo da ressonância magnética"
   },
   {
    "item": "EDSS preenchida",
    "tipo": "obrigatorio",
    "pagina": 29,
    "fonte": "\"A EDSS devidamente respondida também deve ser fornecida.\""
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": "anexo",
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Hemograma com contagem de linfócitos e enzimas hepáticas com bilirrubinas",
    "tipo": "criterio_medico",
    "pagina": "6",
    "fonte": "Critérios de exclusão: limites de linfócitos, ALT/TGP, AST/TGO, Gama GT e bilirrubina total. Confirme com a farmácia quais exames ela pede.",
    "levar": "Hemograma e exames do fígado"
   },
   {
    "item": "Para betainterferona: hemograma, enzimas hepáticas, bilirrubina total e TSH",
    "tipo": "condicional",
    "pagina": "20–29",
    "fonte": "\"Os seguintes exames básicos devem ser solicitados: hemograma completo (eritrograma, leucograma e plaquetas), enzimas hepáticas (AST/TGO, ALT/TGP e fosfatase alcalina), bilirrubina total e TSH.\"",
    "levar": "Exame de TSH",
    "substancia": "betainterferona"
   },
   {
    "item": "Para fingolimode: EMRR de baixa ou moderada atividade e falha a medicamento da primeira linha",
    "tipo": "condicional",
    "pagina": "5–6",
    "fonte": "\"Ocorrência prévia de falha a qualquer medicamento da primeira linha de tratamento.\"",
    "substancia": "fingolimode"
   },
   {
    "item": "Para natalizumabe: EMRR de alta atividade, ou de baixa ou moderada atividade com falha ou contraindicação ao fingolimode",
    "tipo": "condicional",
    "pagina": "5–6",
    "fonte": "Critérios de inclusão para o uso de natalizumabe.",
    "substancia": "natalizumabe"
   },
   {
    "item": "Para cladribina oral: EMRR de alta atividade e falha ou contraindicação ao natalizumabe",
    "tipo": "condicional",
    "pagina": "5–6",
    "fonte": "Critérios de inclusão para o uso de cladribina oral.",
    "substancia": "cladribina"
   },
   {
    "item": "Para alentuzumabe: EMRR de alta atividade e falha ou contraindicação à cladribina oral",
    "tipo": "condicional",
    "pagina": "5–6",
    "fonte": "Critérios de inclusão para o uso de alentuzumabe.",
    "substancia": "alentuzumabe"
   }
  ]
 },
 "dor-cronica": {
  "revisao": {
   "status": "Transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta SAES/SAPS/SECTICS nº 1, de 22 de agosto de 2024"
  },
  "substancias": {
   "naproxeno": "naproxeno"
  },
  "perguntas": [
   {
    "id": "duracao",
    "tipo": "texto",
    "rotulo": "Há quanto tempo tem dor (ex.: 8 meses)"
   },
   {
    "id": "tipoDor",
    "tipo": "escolha",
    "rotulo": "Tipo de dor",
    "opcoes": [
     {
      "v": "nociceptiva",
      "t": "Nociceptiva"
     },
     {
      "v": "neuropatica",
      "t": "Neuropática"
     },
     {
      "v": "nociplastica",
      "t": "Nociplástica"
     },
     {
      "v": "mista",
      "t": "Mista"
     }
    ]
   },
   {
    "id": "causa",
    "tipo": "texto",
    "rotulo": "Causa e local da dor"
   },
   {
    "id": "impacto",
    "tipo": "texto",
    "rotulo": "Impacto no dia a dia"
   }
  ],
  "anamnese": [
   {
    "se": "duracao",
    "texto": "Dor crônica há {duracao}{tipoDor? ({tipoDor})}."
   },
   {
    "se": "causa",
    "texto": "Causa e local: {causa}."
   },
   {
    "se": "impacto",
    "texto": "Impacto funcional: {impacto}."
   }
  ],
  "checklist": [
   {
    "item": "Dor com duração de três ou mais meses, registrada no laudo",
    "tipo": "obrigatorio",
    "pagina": 9,
    "fonte": "\"Serão incluídos neste Protocolo os pacientes com dor crônica com duração de três ou mais meses.\""
   },
   {
    "item": "Para naproxeno: diagnóstico de osteoartrite de joelho ou de quadril",
    "tipo": "condicional",
    "pagina": 9,
    "fonte": "\"Especificamente para o uso de naproxeno, os pacientes devem possuir diagnóstico de osteoartrite de joelho ou de quadril.\"",
    "levar": "Exame que mostra a artrose do joelho ou do quadril",
    "substancia": "naproxeno"
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": "anexo",
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Hemograma, função renal, função hepática, sódio, potássio, colesterol e triglicérides",
    "tipo": "monitoramento",
    "pagina": "22–23",
    "fonte": "Quadro 4: frequência anual e de acordo com a necessidade.",
    "levar": "Exames de sangue pedidos pelo médico"
   }
  ]
 },
 "epilepsia": {
  "revisao": {
   "status": "Transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta nº 17, de 21 de junho de 2018"
  },
  "substancias": {},
  "perguntas": [
   {
    "id": "criterio",
    "tipo": "escolha",
    "rotulo": "Critério do diagnóstico",
    "opcoes": [
     {
      "v": "duas",
      "t": "Duas crises com intervalo mínimo de 24 horas"
     },
     {
      "v": "risco",
      "t": "Uma crise e risco de recorrência acima de 60%"
     },
     {
      "v": "sindrome",
      "t": "Síndrome epiléptica definida"
     }
    ]
   },
   {
    "id": "tipoCrise",
    "tipo": "texto",
    "rotulo": "Tipo de crise"
   },
   {
    "id": "frequencia",
    "tipo": "texto",
    "rotulo": "Frequência das crises (ex.: 3 por mês)"
   },
   {
    "id": "eeg",
    "tipo": "texto",
    "rotulo": "Eletroencefalograma: principais achados"
   },
   {
    "id": "imagem",
    "tipo": "texto",
    "rotulo": "Neuroimagem: principais achados"
   },
   {
    "id": "faes",
    "tipo": "texto",
    "rotulo": "Medicamentos já usados e doses máximas"
   }
  ],
  "anamnese": [
   {
    "se": "criterio",
    "texto": "Diagnóstico de epilepsia por: {criterio}."
   },
   {
    "se": "tipoCrise",
    "texto": "Tipo de crise: {tipoCrise}."
   },
   {
    "se": "frequencia",
    "texto": "Frequência: {frequencia}."
   },
   {
    "se": "eeg",
    "texto": "Eletroencefalograma: {eeg}."
   },
   {
    "se": "imagem",
    "texto": "Neuroimagem: {imagem}."
   },
   {
    "se": "faes",
    "texto": "Medicamentos já usados e doses máximas: {faes}."
   }
  ],
  "checklist": [
   {
    "item": "Descrição das crises e do critério diagnóstico",
    "tipo": "obrigatorio",
    "pagina": 5,
    "fonte": "Critério de inclusão: duas crises no intervalo mínimo de 24 horas; uma crise com risco de recorrência acima de 60%; ou síndrome epiléptica específica."
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": "anexo",
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Eletroencefalograma",
    "tipo": "criterio_medico",
    "pagina": "4–5",
    "fonte": "\"O principal exame é o eletroencefalograma (EEG)\". O texto também diz que \"o EEG não é obrigatório (nem essencial) para diagnosticar epilepsia\".",
    "levar": "Eletroencefalograma, se já tiver feito"
   },
   {
    "item": "Ressonância do encéfalo ou tomografia de crânio",
    "tipo": "criterio_medico",
    "pagina": "4–5",
    "fonte": "\"devem ser solicitados na suspeita de causas estruturais, que podem estar presentes nos pacientes com epilepsia focal.\"",
    "levar": "Laudo da ressonância ou da tomografia, se já tiver feito"
   },
   {
    "item": "Em crises refratárias: diário de crises e relatório com os fármacos e as doses máximas já usadas",
    "tipo": "criterio_medico",
    "pagina": "4–5",
    "fonte": "\"Diário de registro de crises; Relatório médico, com descrição dos fármacos e doses máximas previamente utilizadas.\"",
    "levar": "Diário de crises"
   },
   {
    "item": "Reavaliação a cada 3 meses; exames de sangue uma vez por ano",
    "tipo": "monitoramento",
    "pagina": "28–30",
    "fonte": "\"O período de reavaliação é de 3 meses.\" Exames anuais: hemograma, plaquetas, função hepática, eletrólitos, perfil lipídico, vitamina D e função tireoideana."
   }
  ]
 },
 "doenca-de-parkinson": {
  "revisao": {
   "status": "Transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta SAES/SECTICS nº 16, de 1 de agosto de 2025"
  },
  "substancias": {
   "clozapina": "clozapina",
   "entacapona": "entacapona",
   "amantadina": "amantadina"
  },
  "perguntas": [
   {
    "id": "certeza",
    "tipo": "escolha",
    "rotulo": "Diagnóstico pelos critérios da MDS",
    "opcoes": [
     {
      "v": "estabelecido",
      "t": "Estabelecido"
     },
     {
      "v": "provavel",
      "t": "Provável"
     }
    ]
   },
   {
    "id": "inicio",
    "tipo": "texto",
    "rotulo": "Ano de início dos sintomas"
   },
   {
    "id": "sinais",
    "tipo": "texto",
    "rotulo": "Sinais motores (bradicinesia, tremor de repouso, rigidez)"
   },
   {
    "id": "levodopa",
    "tipo": "escolha",
    "rotulo": "Resposta à levodopa",
    "opcoes": [
     {
      "v": "boa",
      "t": "Boa resposta"
     },
     {
      "v": "parcial",
      "t": "Resposta parcial"
     },
     {
      "v": "nao",
      "t": "Ainda não usou"
     }
    ]
   },
   {
    "id": "complicacoes",
    "tipo": "texto",
    "rotulo": "Flutuações, discinesias ou outras complicações"
   }
  ],
  "anamnese": [
   {
    "se": "certeza",
    "texto": "Doença de Parkinson, diagnóstico {certeza}{inicio?, com início dos sintomas em {inicio}}."
   },
   {
    "se": "sinais",
    "texto": "Sinais motores: {sinais}."
   },
   {
    "se": "levodopa",
    "texto": "Levodopa: {levodopa}."
   },
   {
    "se": "complicacoes",
    "texto": "Complicações: {complicacoes}."
   }
  ],
  "checklist": [
   {
    "item": "Parkinsonismo descrito no laudo: bradicinesia com tremor de repouso ou rigidez",
    "tipo": "obrigatorio",
    "pagina": "3–5",
    "fonte": "\"Para o diagnóstico de DP é indispensável que o paciente apresente parkinsonismo (i.e., presença de bradicinesia em combinação com tremor de repouso ou rigidez).\""
   },
   {
    "item": "Diagnóstico provável ou estabelecido",
    "tipo": "obrigatorio",
    "pagina": "5–6",
    "fonte": "\"Para o tratamento medicamentoso, serão incluídos os pacientes que apresentarem diagnóstico provável ou estabelecido de DP.\""
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": "anexo",
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Para clozapina: hemograma",
    "tipo": "condicional",
    "pagina": "19–20",
    "fonte": "\"É contraindicada nos casos de leucopenia (contagem de leucócitos inferior a 3.500 células/mm3). São necessários controles periódicos de hemograma (semanal nas primeiras 18 semanas e mensal, após).\"",
    "levar": "Hemograma recente",
    "substancia": "clozapina"
   },
   {
    "item": "Para entacapona: função hepática",
    "tipo": "condicional",
    "pagina": "19–20",
    "fonte": "\"recomenda-se a monitorização da função hepática a cada 2 semanas durante os primeiros 6 meses de uso.\"",
    "levar": "Exames do fígado",
    "substancia": "entacapona"
   },
   {
    "item": "Para amantadina: cuidado com a função renal",
    "tipo": "condicional",
    "pagina": "19–20",
    "fonte": "\"Deve-se ter cuidado na administração da amantadina em pacientes que apresentem função renal alterada, pois 90% da sua excreção ocorre pela urina.\"",
    "levar": "Exame de função renal (creatinina)",
    "substancia": "amantadina"
   }
  ]
 },
 "espasticidade": {
  "revisao": {
   "status": "Transcrito do PCDT, aguardando revisão por especialista",
   "versaoPcdt": "Portaria Conjunta nº 5, de 22 de março de 2022"
  },
  "substancias": {},
  "perguntas": [
   {
    "id": "causa",
    "tipo": "texto",
    "rotulo": "Causa da espasticidade"
   },
   {
    "id": "segmento",
    "tipo": "texto",
    "rotulo": "Segmento afetado"
   },
   {
    "id": "comprometimento",
    "tipo": "escolha",
    "rotulo": "Comprometimento principal",
    "opcoes": [
     {
      "v": "funcional",
      "t": "Funcional"
     },
     {
      "v": "dor",
      "t": "Dor"
     },
     {
      "v": "deformidade",
      "t": "Risco de deformidade osteomuscular"
     }
    ]
   },
   {
    "id": "reabilitacao",
    "tipo": "escolha",
    "rotulo": "Reabilitação em curso",
    "opcoes": [
     {
      "v": "programa",
      "t": "Programa de reabilitação"
     },
     {
      "v": "fisio",
      "t": "Fisioterapia"
     },
     {
      "v": "to",
      "t": "Terapia ocupacional"
     },
     {
      "v": "fisioto",
      "t": "Fisioterapia e terapia ocupacional"
     }
    ]
   },
   {
    "id": "ultima",
    "tipo": "data",
    "rotulo": "Data da última aplicação de toxina"
   }
  ],
  "anamnese": [
   {
    "se": "causa",
    "texto": "Espasticidade secundária a {causa}{segmento?, com acometimento de {segmento}}."
   },
   {
    "se": "comprometimento",
    "texto": "Comprometimento principal: {comprometimento}."
   },
   {
    "se": "reabilitacao",
    "texto": "Em acompanhamento: {reabilitacao}."
   },
   {
    "se": "ultima",
    "texto": "Última aplicação de toxina botulínica em {ultima}."
   }
  ],
  "checklist": [
   {
    "item": "Grau 1, 1+, 2 ou 3 na Escala de Ashworth modificada",
    "tipo": "obrigatorio",
    "pagina": "4–5",
    "fonte": "\"grau 1, 1+, 2 ou 3 na EAM.\" O grau 4 com contratura fixa ou anquilose é critério de exclusão."
   },
   {
    "item": "Laudo médico com comprometimento funcional, dor ou risco de deformidade",
    "tipo": "obrigatorio",
    "pagina": "4–5",
    "fonte": "\"comprometimento funcional, dor ou risco de desenvolvimento de deformidades osteomusculoarticulares, devidamente informados por laudo médico.\""
   },
   {
    "item": "Comprovação de reabilitação, fisioterapia ou terapia ocupacional",
    "tipo": "obrigatorio",
    "pagina": "4–5",
    "fonte": "\"inserção em programa de reabilitação ou, no mínimo, realização de fisioterapia ou terapia ocupacional.\"",
    "levar": "Declaração da fisioterapia, da terapia ocupacional ou do programa de reabilitação"
   },
   {
    "item": "Termo de Esclarecimento e Responsabilidade assinado pelo paciente ou responsável e pelo médico",
    "tipo": "obrigatorio",
    "pagina": "anexo",
    "fonte": "Anexo do PCDT."
   },
   {
    "item": "Intervalo mínimo de 3 meses entre as aplicações",
    "tipo": "monitoramento",
    "pagina": 13,
    "fonte": "\"devendo-se observar o prazo para repetição de aplicações, que não deve ser inferior a 3 meses.\""
   }
  ]
 }
};
