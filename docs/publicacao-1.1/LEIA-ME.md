# Publicação da versão 1.1 (LME Pronto TI, conta TAVARES)

App 6840438971, `br.com.tavaresti.lmefacil`. Não usar o 6843980124, que é o da conta pessoal.

Pacote: `~/Library/Developer/Xcode/Archives/2027-01-01/LME Pronto 1.1 (2701012016).ipa`.
O pacote `(2701011954)` foi substituído e não deve ser enviado.

Conteúdo desta pasta:
- `ficha.json`: novidades, descrição, texto promocional, palavras-chave e notas ao revisor.
- `capturas/`: 6 de iPhone (1320 x 2868) e 6 de iPad (2064 x 2752), do app 1.1, com pacientes fictícios.
- `privacidade-lme.html` e `suporte-lme.html`: páginas para o repositório `app-privacy-policies`.
- `publicar.py`: sem argumentos só confere. Nunca envia para revisão.

Ordem:
1. Publicar as duas páginas. A política de privacidade no ar ainda diz que o app não usa internet.
2. Enviar o pacote à conta TAVARES e esperar o processamento.
3. `python3 publicar.py --ficha` e depois `python3 publicar.py --anexar`.
4. Testar pelo TestFlight em um iPhone real: Face ID, lembrete, backup e restauração, atualização por cima da 1.0.
5. Enviar para revisão.

Criptografia: o backup usa AES-GCM e PBKDF2 do próprio sistema (Web Crypto do WebKit). Por isso
`ITSAppUsesNonExemptEncryption` continua `false`.

Privacidade na App Store: "Dados não coletados" continua correto. O app não envia dados do médico nem do paciente.
