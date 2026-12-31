// antes de desenhar, para não piscar: a escolha da pessoa ou, sem ela, o modo do celular
var escuroCel=matchMedia('(prefers-color-scheme:dark)');
function modoSalvo(){try{return localStorage.getItem('saude_modo')}catch(e){return null}}
function aplicarModo(m){document.documentElement.dataset.modo=m||modoSalvo()||(escuroCel.matches?'escuro':'claro')}
aplicarModo();
window.SERVIDOR='40d7bfd2b664'; // versão do programa da planilha que esta tela espera
