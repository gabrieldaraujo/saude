// Liga a tela à planilha de quem usa e mantém o app atualizado.
// O endereço e a chave ficam só neste aparelho; este repositório não guarda nenhum dado.
(function(){
  var CH='saude_conexao',FORMATO=/^([\w-]{20,200})\.([0-9a-f]{64})$/;
  // o que pode ser visto sem internet, com a última cópia guardada no aparelho
  var GUARDA=['telaNome','telaTreinos','telaMarcas','telaMusculacao','telaExames','telaImagens','telaDietas','telaDiario','telaMedidas','ultimaAtualizacao'];
  function conexao(){try{return JSON.parse(localStorage.getItem(CH))}catch(e){return null}}
  function copia(){return window.caches?caches.open('dados-saude'):Promise.reject()}
  function guardarCopia(f,v){copia().then(function(c){return c.put('copia/'+f,new Response(JSON.stringify(v)))}).catch(function(){})}
  function lerCopia(f){return copia().then(function(c){return c.match('copia/'+f)}).then(function(r){if(!r)throw 0;return r.json()})}
  var avisou=0;
  // a planilha está com o programa de outra versão: pede para ela buscar o novo, uma vez só
  var troca=null;
  function atualizarServidor(){
    if(!troca)troca=enviar('atualizarServidor',[]).then(function(r){return!!(r.ok&&r.v&&r.v.mudou)},function(){return false});
    return troca;
  }
  function pedir(f,args){
    return enviar(f,args).then(function(r){
      if(!r.s||!window.SERVIDOR||r.s===SERVIDOR||r.erro==='chave')return r;
      return atualizarServidor().then(function(mudou){
        // só repete leitura ou pedido recusado: repetir uma gravação que deu certo gravaria duas vezes
        return mudou&&(r.ok?/^tela/.test(f):/não conhece/.test(r.erro))?enviar(f,args):r;
      });
    }).then(function(r){
      if(r.ok){if(GUARDA.indexOf(f)>=0&&!r.copia)guardarCopia(f,r.v);return r.v}
      if(r.erro==='chave'){ligar('A chave deste aparelho não vale mais. Aponte a câmera para um novo código.');throw new Error('a chave não vale mais.')}
      throw new Error(r.erro||'erro na planilha.');
    });
  }
  function enviar(f,args){
    var c=conexao();
    return fetch('https://script.google.com/macros/s/'+c.id+'/exec',{method:'POST',credentials:'omit',body:JSON.stringify({chave:c.chave,f:f,args:args})})
    .then(function(r){return r.json().catch(function(){throw new Error('a planilha não respondeu como esperado. Tente de novo.')})},function(){
      var semNet=new Error(navigator.onLine===false?'sem internet.':'não consegui falar com a planilha.');
      if(GUARDA.indexOf(f)<0)throw semNet;
      return lerCopia(f).then(function(v){
        window.copiaEm=Date.now(); // quem pediu para atualizar precisa saber que veio a cópia
        if(Date.now()-avisou>60000&&window.recado){avisou=Date.now();recado('Sem conexão: mostrando o que ficou guardado neste aparelho.')}
        return{ok:true,v:v,copia:true};
      },function(){throw semNet});
    });
  }
  // a tela chama a planilha do mesmo jeito de quando morava dentro do Google
  function chamador(ok,no){return new Proxy({},{get:function(_,f){
    if(f==='withSuccessHandler')return function(x){return chamador(x,no)};
    if(f==='withFailureHandler')return function(x){return chamador(ok,x)};
    return function(){pedir(f,[].slice.call(arguments)).then(function(v){if(ok)ok(v)},function(e){if(no)no(e)})};
  }})}
  window.google={script:{run:chamador(),history:{
    push:function(s){history.pushState(s,'')},
    setChangeHandler:function(h){addEventListener('popstate',function(e){h({state:e.state})})}
  }}};

  function criar(t,x,c){var e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e}
  function ler(t){var m=/#c=([^#\s]+)$/.exec(t),p=FORMATO.exec(m?m[1]:String(t).trim());return p?{id:p[1],chave:p[2]}:null}
  function salvar(c){
    var antes=conexao();
    // outra planilha: nada da anterior pode aparecer nem ser enviado para ela
    if(antes&&antes.id!==c.id)Object.keys(localStorage).forEach(function(k){if(/^saude_/.test(k)&&k!=='saude_modo')localStorage.removeItem(k)});
    localStorage.setItem(CH,JSON.stringify(c));
    return antes&&antes.id!==c.id&&window.caches?caches.delete('dados-saude').catch(function(){}):Promise.resolve();
  }
  function ligar(motivo){
    if(document.getElementById('ligar'))return;
    document.querySelector('main').hidden=true;
    var s=criar('section');s.id='ligar';
    var i=criar('input'),l=criar('label','Ou cole aqui o endereço de ligação'),b=criar('button','Ligar','principal'),er=criar('p','','fora'),ol=criar('ol',null,'passos'),f=criar('div',null,'form');
    ['No computador, abra a sua planilha de saúde.','No menu Saúde, escolha "Ligar o celular".','Aponte a câmera deste celular para o código que aparecer.'].forEach(function(x){ol.append(criar('li',x))});
    i.type='password';i.autocomplete='off';l.append(i);er.setAttribute('role','alert');
    b.onclick=function(){var c=ler(i.value);if(!c){er.textContent='Esse endereço não está completo. Copie de novo na planilha.';return}salvar(c).then(function(){location.reload()})};
    f.append(l,b,er);s.append(criar('h1','Ligar à sua planilha'),criar('p',motivo||'Este aparelho ainda não está ligado.','suave'),ol,f);document.body.append(s);
  }
  function abrir(){var s=document.createElement('script');s.src='app.js';document.body.append(s)}

  history.replaceState(null,'',location.href);
  var nova=ler(location.hash),atual=conexao();
  if(location.hash)history.replaceState(null,'',location.pathname);
  if(nova&&(!atual||atual.id===nova.id)){salvar(nova).then(abrir)}
  else if(nova){ // já ligado a outra planilha: só troca se a pessoa confirmar
    var d=document.getElementById('dialogo'),l=criar('div',null,'linha'),nao=criar('button','Cancelar'),sim=criar('button','Trocar','principal');
    nao.onclick=function(){d.close()};sim.onclick=function(){salvar(nova).then(function(){location.reload()})};
    l.append(nao,sim);d.replaceChildren(criar('h2','Trocar de planilha?'),criar('p','Este aparelho já está ligado a outra planilha de saúde. O que estiver só neste aparelho, como um treino ainda não enviado, será apagado.'),l);
    d.addEventListener('close',abrir,{once:true});d.showModal();
  }
  else if(atual)abrir();
  else ligar();

  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
  if('serviceWorker' in navigator){
    var tinha=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(function(r){
      document.addEventListener('visibilitychange',function(){if(!document.hidden)r.update().catch(function(){})});
    }).catch(function(){});
    navigator.serviceWorker.addEventListener('controllerchange',function(){if(tinha&&window.recado)recado('App atualizado. Vale a partir da próxima abertura.');tinha=true});
  }
})();
