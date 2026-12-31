// antes de desenhar, para não piscar: a escolha da pessoa ou, sem ela, o modo escuro
function modoSalvo(){try{return localStorage.getItem('saude_modo')}catch(e){return null}}
function aplicarModo(m){
  m=m||modoSalvo()||'escuro';document.documentElement.dataset.modo=m;
  var t=document.querySelector('meta[name=theme-color]');if(t)t.content=m==='escuro'?'#0b1120':'#f5f1ea'; // barra do alto do celular
}
aplicarModo();
window.SERVIDOR='ab3c9e96392a'; // versão do programa da planilha que esta tela espera
