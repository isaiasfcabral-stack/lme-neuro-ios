# LME Pronto

App para emitir a guia do Componente Especializado da Assistência Farmacêutica (CEAF): o LME no formulário oficial do Ministério da Saúde (modelo de 6 meses), o receituário que acompanha a guia e o Termo de Esclarecimento e Responsabilidade do PCDT, num único PDF. Funciona sem internet. Todos os dados ficam no aparelho.

## Como abrir

Abra `index.html` num navegador ou empacote a pasta inteira num app iOS, do mesmo jeito que o app SIGTAP (WKWebView carregando `index.html`). Não há build: são arquivos HTML, CSS e JavaScript comuns.

Para compartilhar o PDF pelo app nativo, o JavaScript procura a ponte `window.webkit.messageHandlers.compartilharPDF` e envia `{ nome, base64 }`. No lado Swift, basta registrar esse handler e abrir o `UIActivityViewController` com o arquivo. Sem a ponte, o app usa o compartilhamento do navegador ou faz o download.

## Fluxo de uso

1. **Cadastro do médico (uma vez).** Nome completo, CRM e UF, RQE, especialidade, endereço do consultório, CNS e CNES. Os dados entram no LME (campos 1, 2, 14 e 15) e no cabeçalho das receitas.
2. **Nova guia, numa única tela:**
   - **Paciente.** Ao digitar o nome, o app sugere os pacientes já atendidos e carrega os dados deles.
   - **Diagnóstico.** Autocompletar pelo nome da doença ou pelo código do CID. Se o médico não lembrar o CID, pode buscar pelo medicamento.
   - **Medicamento e posologia.** Aparecem só os medicamentos que o SIGTAP aceita para aquele CID. A posologia é escolhida por seletores: dose, frequência e via. O app calcula a quantidade mensal e a total. Há opção de ajustar mês a mês para titulação, e as posologias já usadas ficam como atalho.
   - **Anamnese.** É o único texto livre. Cada texto fica salvo como modelo para o diagnóstico e para o medicamento e aparece como opção nas próximas guias. Nos PCDTs estruturados (por enquanto, Alzheimer), o app pergunta os dados exigidos (MEEM, escolaridade, CDR, neuroimagem), confere as faixas do protocolo e monta o texto.
   - **Dados do paciente para o LME.** Mãe, peso, altura, capacidade, raça/cor, documento e contatos. O endereço é pedido só quando há receita de controle especial.
   - **Emissão.** Com a data de hoje ou sem data. Sem data, é possível gerar 2 ou 3 conjuntos de LME e receita para os semestres seguintes.
   - **Escalas e fichas do PCDT.** Quando o diagnóstico e o medicamento pedem uma escala, um índice ou uma ficha (por exemplo, MEEM e CDR no Alzheimer, LANSS e EVA na dor crônica, BASDAI e ASDAS nos biológicos da espondilite, ficha do SINAN nas hepatites), o app mostra o item, abre uma tela de preenchimento, calcula o escore, confere com o critério do PCDT e anexa a folha preenchida ao PDF. O MEEM e o CDR preenchidos alimentam a conferência estruturada do Alzheimer. O catálogo completo está em `../PRE-REQUISITOS-LME.md`.
3. **Guia pronta.** O app gera o PDF, salva a guia no histórico e mostra o que o PCDT exige (exames, escalas, Termo). Ali o médico pode **salvar a guia como modelo de LME**, com um nome.
4. **Modelos de LME.** Guardam o CID, os medicamentos com posologia e quantidades, a duração e as informações clínicas (anamnese, tratamento prévio, respostas do PCDT). O paciente, as escalas preenchidas e a data não entram. Os modelos aparecem na tela inicial e no topo de uma guia vazia; um toque abre a guia preenchida, faltando só o paciente. Se houver uma guia em andamento ainda não gerada, o app pede um segundo toque antes de substituí-la. Em Ajustes > Modelos de LME, o médico vê todos e remove os que não usa.
5. **Paciente que voltou.** Na tela inicial, o médico busca pelo nome, abre as guias anteriores e toca em "Repetir esta guia".

## Receituário

| Situação do medicamento (Portaria SVS/MS nº 344/1998, listas da RDC nº 999/2025) | O que o app faz |
|---|---|
| Não controlado | Receita simples, no PDF |
| Listas C1 e C5, e codeína pelo adendo da lista A2 | Receita de Controle Especial em 2 vias (art. 52), com endereço do paciente (art. 55), quantidade em algarismos e por extenso, no máximo 3 substâncias por receita (art. 57) e justificativa do art. 60 quando a quantidade passa de 60 dias para medicamentos que não são antiparkinsonianos nem anticonvulsivantes (art. 59) |
| Listas A1, A2, A3 (Notificação A) e B1, B2 (Notificação B) | Não gera receita; avisa que é preciso o talonário numerado da Vigilância Sanitária |
| Listas C2 e C3 (Notificação de Receita Especial) | Não gera receita; mesmo aviso |

A receita de controle especial vale 30 dias a partir da data (art. 52). Quando o PDF sai sem data, a validade conta a partir da data escrita à mão.

## Estrutura

```
index.html
css/app.css
js/app.js            interface, fluxo, histórico, modelos e regras de receita
js/pdf.js            preenchimento do LME oficial, receitas, Termo e montagem do PDF
js/pdf-lib.min.js    biblioteca pdf-lib 1.17.1 (local, para funcionar offline)
dados/medicamentos.js  363 apresentações do CEAF (SIGTAP 06.04), CIDs aceitos, limites mensais e controle especial
dados/pcdts.js         108 PCDTs ligados aos medicamentos: portaria, seções literais, termos citados e texto do Termo
dados/curados.js       conteúdo estruturado por PCDT (Alzheimer)
dados/instrumentos.js  escalas, índices e fichas exigidos por PCDT, com o cálculo e o critério de cada um
dados/modelo-sinan.js  Ficha de Investigação das Hepatites Virais do SINAN, em base64
dados/cnes-hospitais.js  Hospitais do CNES (08/2026, 8.047): [CNES, nome, município, UF]. Carregado só no cadastro, para o autocomplete do estabelecimento
dados/modelo-lme.js    formulário oficial do LME (6 meses), em base64
modelo/                PDF oficial do LME e ficha do SINAN, mapa de campos, listas da Portaria 344 extraídas da RDC 999/2025
scripts/               scripts que geram os dados (ver abaixo)
```

## Atualizar os dados

1. **SIGTAP (mensal).** Rode `scripts/base_meds.py` com a base nova do repositório `sigtap-dados` e depois `scripts/gerar_dados_app.py`.
2. **PCDTs (quando sair portaria nova).** Rode `crawl_pcdt.py`, `baixar_pcdt.py`, `catalogo_pcdt.py`, `cid_pcdt.py` e `secoes_pcdt.py`, nesta ordem, numa pasta de trabalho, e depois `gerar_dados_app.py`.
3. **Listas de controle especial.** Quando a Anvisa publicar RDC com Anexo I consolidado, refaça `modelo/listas344_rdc999_2025.json` e `modelo/ceaf_controlados.json`. As RDCs posteriores à 999/2025 (1.011, 1.017, 1.021, 1.023 e 1.036 de 2026) estão num site da Anvisa fora do gov.br e não foram conferidas. Segundo o histórico da página da Anvisa, elas tratam principalmente das listas F (substâncias proscritas).

## O que precisa de conferência humana antes de publicar

- O conteúdo estruturado do Alzheimer está transcrito do PCDT, mas ainda não foi revisado por especialista.
- O enquadramento de cada apresentação nas listas da Portaria 344 foi feito por correspondência de nome. Um farmacêutico deve conferir as 80 apresentações controladas (`modelo/ceaf_controlados.json`).
- Teste no balcão: entregue um LME e uma receita gerados pelo app na farmácia do CEAF do seu estado.
- O PCDT de talidomida não pôde ser baixado (bloqueio 403 do servidor) e ficou fora da base.

## Limitações conhecidas

- O histórico fica no armazenamento do navegador ou do WKWebView deste aparelho. Ainda não há backup nem sincronização.
- O PDF não é guardado como arquivo: o app guarda os dados da guia e gera de novo o mesmo PDF quando o médico pede. O snapshot inclui os dados do medicamento, para reabrir mesmo que o código saia do SIGTAP.
- A assinatura é manual. O app não faz assinatura digital ICP-Brasil (Resolução CFM nº 2.299/2021).
