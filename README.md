# Saúde

App de saúde: treinos, musculação, exames, dietas e dia a dia, lidos da planilha de quem usa.

Este repositório contém a tela e o programa que roda na planilha (`servidor.js`). Os dados ficam na planilha e no celular de cada pessoa; nenhum registro, endereço de servidor ou chave de acesso é guardado aqui.

Ao mudar qualquer arquivo, rode `python3 versao.py` antes de publicar: os celulares e a planilha recebem a versão nova sozinhos.

`servidor.js` é buscado pelo Instalador, o único arquivo do Apps Script de cada planilha. As pastas e as chaves de cada pessoa ficam lá, nunca aqui. Funções novas chamadas pela tela entram em `pedidosApp_` e no `return` do fim do arquivo.

Desenhos dos exercícios: open-exercise-muscles (Everkinetic, CC BY-SA 4.0) e open-exercise-illustrations (CC0).
