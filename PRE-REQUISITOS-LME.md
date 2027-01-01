# Escalas, índices e fichas que acompanham o LME

Levantamento feito em 28/11/2026 nos 108 PCDTs da base do app (texto integral baixado do gov.br). Para cada protocolo, foram procuradas as escalas, os índices e as fichas citados nos critérios de inclusão, de exclusão e de interrupção, e os documentos que o PCDT manda apresentar. Cada linha cita a página do PCDT.

O app mostra estes instrumentos na seção **Escalas e fichas do PCDT** da guia, quando o diagnóstico e o medicamento escolhidos pedem algum deles. O médico preenche na tela, o app calcula o escore, confere com o critério do PCDT e acrescenta a folha preenchida ao PDF do LME.

## Implementados no app

| PCDT | Medicamentos | Instrumento | Critério conferido pelo app | Fonte |
|---|---|---|---|---|
| Dor Crônica | todos | EVA ou escala numérica (0 a 10) | registro da intensidade | Apêndice A, p. 37 |
| Dor Crônica | gabapentina | LANSS | 12 ou mais: mecanismos neuropáticos prováveis | Apêndice A, p. 39–40; p. 5 |
| Dor Crônica | gabapentina | DN4 | 4 ou mais: dor neuropática | Apêndice A, p. 38; p. 5 |
| Doença de Alzheimer | donepezila, galantamina, rivastigmina, memantina | MEEM (registro por domínio) e CDR (registro por categoria, CDR global pelas regras de Morris) | faixas de MEEM por escolaridade e CDR de cada esquema | p. 4, 5 e 8 |
| Espondilite Ancilosante | biológicos | BASDAI, ASDAS (PCR ou VHS) e dor na coluna pela EVA | ASDAS acima de 2,1, ou BASDAI a partir de 4 com dor na coluna acima de 4 | Apêndice 1, p. 15; p. 6 |
| Artrite Psoríaca | todos | BASDAI e ASDAS (forma axial); DAS28, CDAI e SDAI (forma periférica) | ASDAS acima de 2,1 ou BASDAI a partir de 4 | p. 9 e 14 |
| Artrite Reativa | naproxeno | BASDAI | registro | Tabelas 2 e 3, p. 22 |
| Artrite Reumatoide | terapia avançada (biológicos e inibidores de JAK) | DAS28 (VHS ou PCR), CDAI e SDAI | atividade moderada ou alta pelo Quadro 2 | Quadro 2, p. 7 |
| Psoríase | ciclosporina, acitretina e biológicos | PASI, superfície corporal, DLQI (escore informado), acometimento ungueal ou palmo-plantar | moderada a grave: algum acima de 10, ou unhas, ou palmo-plantar resistente | p. 6 |
| Doença de Crohn | biológicos | Índice de Harvey-Bradshaw | acima de 8 | Quadro 1, p. 4; item 6.2, p. 7 |
| Retocolite Ulcerativa | todos | Escore de Mayo | informativo: faixa de 6 a 12 usada nos estudos de doença moderada a grave | p. 4, 6–7 e 45 |
| Espasticidade | toxina botulínica | Ashworth modificada, por grupo muscular | registro | Quadro 2, p. 4 |
| Esclerose Múltipla | todos | EDSS (sistemas funcionais e EDSS final) | “A EDSS devidamente respondida também deve ser fornecida” | p. 29 |
| Esquizofrenia | clozapina | BPRS (18 itens) com a BPRS anterior | melhora menor que 30% | p. 5 |
| Transtorno Esquizoafetivo | todos | BPRS | registro | p. 10 e 13 |
| Insuficiência Cardíaca com FE reduzida | sacubitril valsartana | Classe NYHA, FE, BNP ou NT-proBNP | informativo: NYHA II, FE até 35%, BNP acima de 150 ou NT-proBNP acima de 600 | p. 7–8 |
| Mucopolissacaridose tipo VI | galsulfase | Teste da caminhada de 6 minutos | pelo menos 5 metros (a partir de 7 anos) | p. 4 |
| Miastenia Gravis | todos | Classificação MGFA | registro | Quadro 1, p. 2–4; p. 12 |
| Esclerose Lateral Amiotrófica | riluzol | Categoria de El Escorial | definitiva, provável ou provável com suporte laboratorial; suspeita nos casos especiais | p. 4–6 |
| DPOC | todos | Grau mMRC e escore CAT, só registro | registro | p. 26 |
| Hidradenite Supurativa | todos | Estágio de Hurley | registro | Quadro 2, p. 7 |
| Hepatite C e Hepatite B | todos (no CEAF: filgrastim e alfaepoetina) | Ficha de Investigação das Hepatites Virais do SINAN, preenchida sobre o formulário oficial | notificação compulsória de todo caso confirmado | Hepatite C, p. 3; Hepatite B, p. 4 |

Os níveis de exigência aparecem na tela com três rótulos: **Exigido pelo PCDT** (o protocolo condiciona o medicamento ao instrumento), **Pedido pela farmácia do CEAF** (o PCDT recomenda e as farmácias costumam exigir: EVA e LANSS na dor crônica) e **Recomendado pelo PCDT**.

## Encontrados, ainda fora do app

| PCDT | Instrumento | Uso no PCDT |
|---|---|---|
| Atrofia Muscular Espinhal 5q | CHOP INTEND, HFMSE, RULM, HINE | resposta e continuidade do tratamento |
| Comportamento agressivo no TEA | ABC-Irritabilidade, CGI | avaliação da risperidona; a ABC foi incluída no PCDT com permissão dos autores |
| Lúpus Eritematoso Sistêmico | SLEDAI | atividade da doença (Apêndice 1) |
| Vasculites | BVAS v.3 | atividade da doença |
| Dermatite Atópica | SCORAD, EASI, DLQI, prurido NRS | resposta ao dupilumabe após 3 e 6 meses |
| Asma | ACT e ACQ | resposta aos biológicos |
| Puberdade Precoce Central | estágio de Tanner | diagnóstico |
| Síndrome de Guillain-Barré | escala de Hughes | gravidade |
| Carcinoma hepatocelular, tumor cerebral, carcinoma renal | Child-Pugh, ECOG, Karnofsky | elegibilidade oncológica |
| HIV (crianças e adolescentes) | notificação no SINAN | agravo de notificação compulsória |

## Antes de publicar

1. **Revisão clínica.** Um especialista de cada área deve conferir os itens, os cálculos e os critérios. Os cálculos foram testados contra as fórmulas publicadas (DAS28, ASDAS, BASDAI, PASI, CDR), mas a revisão é obrigatória.
2. **Direitos autorais.** O app reproduz o texto dos itens só quando ele está publicado no próprio PCDT (DN4, LANSS, BASDAI, Harvey-Bradshaw, Ashworth). MEEM, CDR, EDSS, BPRS e DLQI aparecem como folhas de registro, sem o texto das perguntas, porque têm detentores de direitos próprios. Para a versão paga, confirmar com assessoria jurídica se as folhas de registro bastam ou se é preciso licença.
3. **Lista do Amapá.** As farmácias do CEAF de cada estado publicam a própria lista de documentos por protocolo. Conferir a lista da farmácia do Amapá e acrescentar o que faltar.
4. **SINAN.** A ficha usada é a versão de 29/09/2006 do Portal SINAN, que ainda é a publicada. Os campos de identificação e residência são preenchidos pelo app. Antecedentes epidemiológicos, exames e classificação final ficam para preencher à mão.
