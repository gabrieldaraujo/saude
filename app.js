var ICONES={Run:'🏃',TrailRun:'🏃',VirtualRun:'🏃',Walk:'🚶',Hike:'🥾',Ride:'🚴',VirtualRide:'🚴',MountainBikeRide:'🚵',GravelRide:'🚴',EBikeRide:'🚴',Swim:'🏊',WeightTraining:'🏋️','Musculação':'🏋️',Workout:'💪',Yoga:'🧘',Pilates:'🧘',Rowing:'🚣',Crossfit:'🏋️'};
var NOMES={Run:'Corrida',TrailRun:'Corrida em trilha',VirtualRun:'Corrida virtual',Walk:'Caminhada',Hike:'Trilha',Ride:'Pedalada',VirtualRide:'Pedalada virtual',MountainBikeRide:'Mountain bike',GravelRide:'Gravel',EBikeRide:'Bike elétrica',Swim:'Natação',WeightTraining:'Musculação',Workout:'Treino',Yoga:'Ioga',Elliptical:'Elíptico',Rowing:'Remo',Pilates:'Pilates',Crossfit:'Crossfit'};
var comFotos=false,treinos=[],limite=50,mapa=null,aberto=0,rolagem=0;
function $(i){return document.getElementById(i)}
function el(tag,texto,classe){var e=document.createElement(tag);if(texto!==undefined)e.textContent=texto;if(classe)e.className=classe;return e}
function nome(t){return NOMES[t]||t}
function n(v,c){return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:c||0})}
function dois(v){return(v<10?'0':'')+v}
function tempo(min){var m=Math.round(min),h=Math.floor(m/60);return h?h+'h'+dois(m%60):m+' min'}
function data(t){return new Date(t).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}
function ritmo(tipo,km,min){
  if(!km||!min)return'';
  if(/Ride/.test(tipo))return n(km/(min/60),1)+' km/h';
  var porCem=/Swim/.test(tipo),s=Math.round(min*60/km/(porCem?10:1));
  return Math.floor(s/60)+':'+dois(s%60)+(porCem?' /100m':' /km');
}
function numero(pai,valor,rotulo){var d=el('div');d.append(el('b',valor),el('span',rotulo));pai.append(d)}

/** As faixas de distância seguem o tipo escolhido e somem nos tipos sem distância. */
function faixasDist(){
  var tp=$('tipo').value,com=treinos.filter(function(t){return t.km>0&&(!tp||nome(t.tipo)===tp)}),s=$('dist'),antes=s.value;
  var bici=com.length&&com.every(function(t){return/Ride/.test(t.tipo)}),nado=com.length&&com.every(function(t){return/Swim/.test(t.tipo)});
  var c=bici?[20,40,60,100]:nado?[1,2,3]:[3,5,10,15,21],ch=c.join();
  s.hidden=!com.length;
  if(s.dataset.ch!==ch){
    s.dataset.ch=ch;s.replaceChildren(new Option('Qualquer distância',''));
    c.forEach(function(k,i){s.append(new Option(i?c[i-1]+' a '+k+' km':'Até '+k+' km',(i?c[i-1]:0)+'-'+k))});
    s.append(new Option('Mais de '+c[c.length-1]+' km',c[c.length-1]+'-'),new Option('Escolher de… até…','livre'));
    s.value=antes;if(s.selectedIndex<0)s.value='';
  }
  $('distLivre').hidden=s.hidden||s.value!=='livre';
  if(s.hidden||!s.value)return null;
  if(s.value==='livre'){var a=valor($('distDe').value),b=valor($('distAte').value);return a===''&&b===''?null:[a===''?0:a,b===''?Infinity:b+1e-9]}
  var p=s.value.split('-');return[+p[0],p[1]?+p[1]:Infinity];
}
function desenhar(){
  var fx=faixasDist();
  var q=$('busca').value.trim().toLowerCase(),dias=+$('periodo').value,tp=$('tipo').value,desde=dias?Date.now()-dias*864e5:0;
  var f=treinos.filter(function(t){return t.inicio>=desde&&(!comFotos||t.fotos)&&(!tp||nome(t.tipo)===tp)&&(!fx||t.km>0&&t.km>=fx[0]&&t.km<fx[1])&&(!q||(t.titulo+' '+t.original).toLowerCase().indexOf(q)>=0)});
  var soma=function(c){return f.reduce(function(a,t){return a+t[c]},0)};
  $('totais').replaceChildren();
  numero($('totais'),n(f.length),f.length===1?'treino':'treinos');numero($('totais'),tempo(soma('min')),'tempo');numero($('totais'),n(soma('km'),1)+' km','distância');
  $('itens').replaceChildren();
  if(!f.length)$('itens').textContent=treinos.length?'Nenhum treino com esses filtros.':'Ainda não há treinos. Na planilha, use Saúde → Sincronizar agora.';
  f.slice(0,limite).forEach(function(t){
    var b=el('button',undefined,'treino com'),ic=el('i',ICONES[t.tipo]||'🏅'),p=[nome(t.tipo),data(t.inicio),tempo(t.min)];
    if(t.km)p.push(n(t.km,2)+' km');if(t.volume)p.push(n(t.volume)+' kg');if(t.fotos)p.push('📷 '+t.fotos);
    ic.setAttribute('aria-hidden','true');b.append(ic,el('b',t.titulo||nome(t.tipo)),el('span',p.join(' · '),'suave'));
    var cq=resumoConquistas(t);if(cq){b.append(el('span',cq,'conq'));ic.style.gridRow='1/4'}
    b.onclick=function(){abrir(t)};$('itens').append(b);
  });
  $('mais').hidden=f.length<=limite;
}

var detDe='lista';
function abrir(t,de){
  var vez=++aberto,c=$('corpo');detDe=de||'lista';if(!de)rolagem=scrollY;ver('detalhe');
  var tt=el('div');tituloTreino(tt,t);c.replaceChildren(tt,el('div',nome(t.tipo)+' · '+data(t.inicio),'suave'));
  var g=el('div',undefined,'numeros');c.append(g);numero(g,tempo(t.min),'tempo');
  if(t.km){numero(g,n(t.km,2)+' km','distância');numero(g,ritmo(t.tipo,t.km,t.min),/Ride/.test(t.tipo)?'velocidade':'ritmo')}
  if(t.volume)numero(g,n(t.volume)+' kg','volume');if(t.fc)numero(g,n(t.fc)+' bpm','batimento médio');
  cartaoConquistas(c,t);
  if(t.fotos||t.descartadas){var gal=el('div');c.append(gal);galeria(gal,t,vez)}
  var aviso=el('p','Carregando detalhes…','suave');c.append(aviso);
  google.script.run.withSuccessHandler(function(d){
    if(vez!==aberto)return;aviso.remove();
    if(d.series){series(c,d.series);if(t.fonte==='App')c.append(botao('Excluir este treino',function(){excluirTreino(t)},'discreto'))}else strava(c,g,t,d);
  }).withFailureHandler(function(e){if(vez===aberto)aviso.textContent='Não foi possível carregar os detalhes: '+e.message}).telaDetalhe(t.fonte,t.id);
}

// ---------- Fotos ----------
var visorAtual=null;
/** Título com o lápis. O nome novo vale só no app e na planilha. */
function tituloTreino(x,t){
  var h=el('h1',t.titulo||nome(t.tipo)),l=el('div',undefined,'titulo');
  l.append(h,botao('✏️',function(){editarTitulo(x,t)},'mini','Alterar o título'));x.replaceChildren(l);
}
function editarTitulo(x,t){
  var i=el('input'),l=el('div',undefined,'linha'),lb=el('label','Título do treino'),f=el('div',undefined,'form');i.value=t.titulo;i.maxLength=120;i.autocomplete='off';lb.append(i);
  function mandar(v){
    if(v===t.titulo){tituloTreino(x,t);return}
    f.querySelectorAll('button,input').forEach(function(b){b.disabled=true});sv.textContent='Salvando…';
    google.script.run.withSuccessHandler(function(){
      if(v){if(t.fonteTitulo===undefined)t.fonteTitulo=t.titulo;t.titulo=v}else{t.titulo=t.fonteTitulo;delete t.fonteTitulo}
      recado(v?'Título alterado.':'Título original de volta.');desenhar();tituloTreino(x,t);
    }).withFailureHandler(function(e){recado('Não salvou: '+e.message);f.querySelectorAll('button,input').forEach(function(b){b.disabled=false});sv.textContent='Salvar'}).salvarTitulo(t.id,v);
  }
  var sv=botao('Salvar',function(){var v=i.value.trim();if(!v){recado('Escreva um título.');return}mandar(v)},'principal');
  i.onkeydown=function(e){if(e.key==='Enter')sv.click()};
  l.append(sv,botao('Cancelar',function(){tituloTreino(x,t)}));l.style.marginTop='8px';f.append(lb,l);
  if(t.fonteTitulo!==undefined)f.append(botao('Voltar ao original: '+(t.fonteTitulo||nome(t.tipo)),function(){mandar('')},'discreto'));
  f.append(el('p','Muda só aqui e na planilha. No Strava e no Hevy continua igual.','suave'));x.replaceChildren(f);i.focus();
}
/** Fotos do treino. Com desc, mostra as descartadas, para recuperar. */
function galeria(cx,t,vez,desc){
  var g=el('div',undefined,'fotos'),espera=el('p','Carregando fotos…','suave'),barra=el('div',undefined,'linha');
  cx.replaceChildren(el('h2',desc?'Fotos descartadas':'Fotos'),espera);
  function outra(d){return function(){galeria(cx,t,vez,d)}}
  var troca=desc?botao('← Voltar às fotos do treino',outra(false)):t.descartadas?botao('Ver descartadas ('+t.descartadas+')',outra(true),'discreto'):null;
  if(!desc&&!t.fotos){espera.textContent='Todas as fotos deste treino foram descartadas.';cx.append(troca);return}
  google.script.run.withSuccessHandler(function(fs){
    if(vez!==aberto)return;espera.remove();if(!fs.length){if(desc)cx.append(el('p','Nenhuma foto descartada.','suave'),troca);else if(troca)cx.append(troca);else cx.replaceChildren();return}
    var verbo=desc?'Recuperar':'Descartar',lotes=el('div');
    fs.mudar=function(quais,fim){
      google.script.run.withSuccessHandler(function(){
        var q=quais.length*(desc?1:-1);t.fotos+=q;t.descartadas-=q;fim(true);desenhar();
        recado((quais.length>1?quais.length+' fotos ':'Foto ')+(desc?'de volta ao treino':'fora do app; no Drive nada mudou')+'.');
        if(vez===aberto)galeria(cx,t,vez,desc&&t.descartadas>0);
      }).withFailureHandler(function(e){fim(false);recado('Não deu certo: '+e.message)}).descartarFotos(quais.map(function(f){return f.id}),!!desc);
    };
    fs.verbo=verbo;
    function marcadas(){return fs.filter(function(f){return f.sel})}
    function parar(){fs.toque=null;fs.forEach(function(f){f.sel=false;fs.marcar(f)});g.classList.remove('escolhendo');normal()}
    fs.marcar=function(f){if(!f.b)return;f.b.classList.toggle('sel',!!f.sel);if(fs.toque)f.b.setAttribute('aria-pressed',!!f.sel);else f.b.removeAttribute('aria-pressed')};
    function normal(){barra.className='linha';barra.replaceChildren(botao(verbo+' fotos',marcarFotos))}
    function marcarFotos(){
      var ok=botao('',function(){var m=marcadas();ok.disabled=true;ok.textContent='Aguarde…';fs.mudar(m,function(certo){if(!certo)conta()})},'principal'),todas=botao('',function(){var tudo=marcadas().length<fs.length;fs.forEach(function(f){f.sel=tudo;fs.marcar(f)});conta()});
      function conta(){var q=marcadas().length;ok.disabled=!q;ok.style.opacity=q?1:.5;ok.textContent=q?verbo+' '+q+(q>1?' fotos':' foto'):'Toque nas fotos';todas.textContent=q<fs.length?'Todas ('+fs.length+')':'Nenhuma'}
      fs.toque=function(f){f.sel=!f.sel;fs.marcar(f);conta()};fs.forEach(fs.marcar);g.classList.add('escolhendo');conta();
      barra.className='linha escolha-fotos';barra.replaceChildren(ok,todas,botao('Cancelar',parar));
    }
    lotes.append(g);cx.append(lotes,barra);normal();if(troca){troca.style.marginTop='8px';cx.append(troca)}
    miniaturas(lotes,g,fs,t,function(){return vez===aberto});
  }).withFailureHandler(function(e){if(vez===aberto)espera.textContent='As fotos não carregaram: '+e.message}).telaFotos(t.id,!!desc);
}
/** Doze miniaturas por vez. t é o treino das fotos; sem ele, são imagens de exame. */
function miniaturas(cx,g,fs,t,vale){
    var i=0,mais=botao('',lote);
    function lote(){
      var parte=fs.slice(i,i+12);i+=parte.length;mais.remove();
      parte.forEach(function(f){var b=botao('…',function(){if(fs.toque)fs.toque(f);else visor(fs,fs.indexOf(f),t)},'',nomeFoto(f));f.b=b;if(fs.marcar)fs.marcar(f);g.append(b)});
      // três de cada vez, para não sobrecarregar
      var k=0;function proxima(){var f=parte[k++];if(!f||!vale())return;
        buscarFoto(f,false,function(u){var m=el('img');m.src=u;m.alt='';f.mini=u;f.b.replaceChildren(m);proxima()},function(){f.b.textContent='Sem prévia';proxima()})}
      proxima();proxima();proxima();
      if(i<fs.length){mais.textContent='Mostrar mais ('+(fs.length-i)+')';mais.style.marginTop='8px';cx.append(mais)}
    }
    lote();
}
function horaFoto(f){return new Date(f.quando).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function nomeFoto(f){return f.rotulo||'Foto das '+horaFoto(f)}
/** Miniatura ou imagem inteira: do servidor, ou da própria folha do PDF já aberto. */
function buscarFoto(f,grande,ok,no){if(f.folha)f.folha(grande).then(ok,no);else google.script.run.withSuccessHandler(ok).withFailureHandler(no).telaFoto(f.id,grande)}
function fecharVisor(){visorAtual=null;$('visor').hidden=true;$('visor').setAttribute('aria-label','Foto')}
function visor(fs,i,t){
  var v=$('visor'),f=fs[i],topo=el('div',undefined,'linha'),meio=el('div',undefined,'meio'),toque=t?'':' · toque na imagem para ampliar',pe=el('div',undefined,'linha'),a=el('a','Abrir no Drive');visorAtual=f;
  a.href='https://drive.google.com/file/d/'+encodeURIComponent(f.id)+'/view';a.target='_blank';a.rel='noopener';if(!f.id)a.style.visibility='hidden';
  topo.append(el('span',(i+1)+' de '+fs.length+(t?' · '+horaFoto(f):toque)),botao('Fechar ✕',fecharVisor));if(fs.nota){topo.style.flexWrap='wrap';var nt=el('div',fs.nota);nt.style.cssText='flex:1 0 100%;font-size:15px;line-height:1.35';topo.append(nt)}
  function por(u){var m=el('img');m.src=u;m.alt=nomeFoto(f);
    if(!t)m.onclick=function(e){var c=m.getBoundingClientRect(),x=(e.clientX-c.left)/c.width,y=(e.clientY-c.top)/c.height;if(meio.classList.toggle('zoom')){meio.scrollLeft=x*m.offsetWidth-meio.clientWidth/2;meio.scrollTop=y*m.offsetHeight-meio.clientHeight/2}};
    meio.replaceChildren(m)}
  if(f.grande||f.mini)por(f.grande||f.mini);else meio.textContent='Carregando…';
  if(!f.grande)buscarFoto(f,true,function(u){f.grande=u;if(visorAtual===f)por(u)},function(){if(visorAtual===f&&!f.mini)meio.textContent='Sem prévia. Use "Abrir no Drive".'});
  var ant=botao('← Anterior',function(){visor(fs,i-1,t)}),pro=botao('Próxima →',function(){visor(fs,i+1,t)});ant.disabled=!i;pro.disabled=i===fs.length-1;ant.style.opacity=i?1:.3;pro.style.opacity=pro.disabled?.3:1;
  pe.append(ant,a,pro);
  var fora=botao((fs.verbo||'')+' esta foto',function(){fora.disabled=true;fora.textContent='Aguarde…';fs.mudar([f],function(){fecharVisor()})});
  v.replaceChildren(topo,meio,pe);if(t){v.append(fora);fora.style.flex='none'}v.hidden=false;
}
addEventListener('keydown',function(e){if(e.key==='Escape'&&visorAtual&&!$('dialogo').open)fecharVisor()});

function strava(c,g,t,d){
  if(d.fcMax)numero(g,n(d.fcMax)+' bpm','batimento máximo');if(d.elevacao)numero(g,n(d.elevacao)+' m','elevação');if(d.calorias)numero(g,n(d.calorias)+' kcal','calorias');
  if(d.percurso){
    var m=el('div');m.id='mapa';c.append(m);
    if(window.L){
      mapa=L.map(m);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'}).addTo(mapa);
      var pts=pontos(d.percurso),linha=L.polyline(pts,{color:'#d9480f',weight:4}).addTo(mapa);
      L.circleMarker(pts[0],{radius:6,color:'#fff',weight:2,fillColor:'#0b7a5b',fillOpacity:1}).addTo(mapa);
      L.circleMarker(pts[pts.length-1],{radius:6,color:'#fff',weight:2,fillColor:'#17211d',fillOpacity:1}).addTo(mapa);
      mapa.fitBounds(linha.getBounds(),{padding:[20,20]});
    }else m.replaceWith(el('p','O mapa não carregou. Confira a internet.','suave'));
  }
  var cv=el('div');c.append(cv);curvas(cv,g,t,d);
  if(d.parciais.length)parciais(c,t,d.parciais);
  var a=el('a','Abrir no Strava','link');a.href='https://www.strava.com/activities/'+encodeURIComponent(t.id);a.target='_blank';a.rel='noopener';c.append(a);
}
/** Parciais de 1 em 1 ou de 5 em 5 km, com o tempo somado. A mais rápida fica marcada. */
function parciais(c,t,ps){
  var cx=el('div'),abas=el('div',undefined,'sub'),lista=el('div'),de=1;abas.style.gridTemplateColumns='1fr 1fr';
  function mostra(){
    var g=[];ps.forEach(function(p,i){var k=Math.floor(i/de);if(!g[k])g[k]={m:0,s:0,e:0,b:0,bs:0};var x=g[k];x.m+=p[0];x.s+=p[1];x.e+=p[2];if(p[3]){x.b+=p[3]*p[1];x.bs+=p[1]}});
    abas.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.de===de)});
    lista.replaceChildren();var topo=el('div',undefined,'parcial suave');['km','ritmo','elev.','bpm','tempo'].forEach(function(x,i){topo.append(el(i>1?'span':'div',x))});lista.append(topo);
    var vel=g.map(function(x){return x.s?x.m/x.s:0}),max=Math.max.apply(null,vel),soma=0,cheias=g.map(function(x,i){return x.m>=de*950?vel[i]:0}),top=cheias.indexOf(Math.max.apply(null,cheias));
    g.forEach(function(p,i){
      var l=el('div',undefined,'parcial'+(g.length>1&&i===top?' top':'')),x=el('div'),b=el('i',ritmo(t.tipo,p.m/1000,p.s/60).replace(' /km','')||'–');soma+=p.s;
      b.style.width=(max?vel[i]/max*100:0)+'%';x.append(b);
      var falta=p.m<de*950&&i===g.length-1;
      l.append(el('div',falta?n((i*de)+p.m/1000,de>1?1:2):String((i+1)*de)),x,el('span',(p.e>0?'+':'')+p.e+' m'),el('span',p.bs?String(Math.round(p.b/p.bs)):'–'),el('span',relogio(soma)));lista.append(l);
    });
  }
  cx.append(el('h2','Detalhes por km'));
  if(ps.length>5){[1,5].forEach(function(k){var b=botao(k+' km',function(){de=k;mostra()});b.dataset.de=k;abas.append(b)});cx.append(abas)}
  cx.append(lista);mostra();c.append(cx);
}

// ---------- Gráficos do treino ----------
var ZONAS=[['Máx. VO₂',.9,'z5'],['Anaeróbico',.8,'z4'],['Aeróbico',.7,'z3'],['Intensivo',.6,'z2'],['Aquecimento',.5,'z1']];
/** Busca a gravação do treino e desenha tudo o que ela trouxer. */
function curvas(c,g,t,d){
  var vez=aberto,av=el('p','Carregando os gráficos…','suave');c.append(av);
  google.script.run.withSuccessHandler(function(r){
    if(vez!==aberto)return;av.remove();if(!r||!r.dur||!r.dur.length)return;
    var soma=0;r.t=r.dur.map(function(x){var a=soma;soma+=x;return a});r.total=soma;
    // o Strava conta a cadência de uma perna só; na corrida e na caminhada vale o dobro
    var pe=/Run|Walk|Hike/.test(t.tipo),bici=/Ride/.test(t.tipo);
    if(r.cad&&pe)r.cad=r.cad.map(function(x){return x===null?null:x*2});
    if(r.cad&&!r.cad.some(function(x){return x>0}))r.cad=null;
    if(r.local)mapaRitmo(r);
    if(r.v&&t.km)graficoRitmo(c,r,t,bici);
    if(r.fc&&r.fc.some(function(x){return x>0})){
      var f=trechos(r,r.fc,function(x){return x>0});
      graficoTreino(c,r,{nome:'Batimentos',un:'bpm',cor:'media',pts:f.pts,media:t.fc||f.media,area:1,nums:[[n(t.fc||f.media),'média'],[n(d.fcMax||f.max),'máximo']]});
      var z=el('div',undefined,'cartao');c.append(z);zonas(z,r);
    }
    if(r.alt){
      var a=trechos(r,r.alt,function(x){return x!==null}),ns=[[n(a.media),'média'],[n(Math.min.apply(null,r.alt.filter(function(x){return x!==null}))),'mínima'],[n(a.max),'máxima']];
      if(d.elevacao)ns.push([n(d.elevacao),'ganho']);
      if(a.pts.length>1)graficoTreino(c,r,{nome:'Elevação',un:'m',cor:'gordura',pts:a.pts,media:a.media,area:1,nums:ns});
    }
    if(r.inc)inclinacao(c,r);
    if(r.cad){
      var k=trechos(r,r.cad,function(x){return x>0});numero(g,n(k.media)+(pe?' ppm':' rpm'),'cadência média');
      graficoTreino(c,r,{nome:'Cadência',un:pe?'passos por minuto':'rotações por minuto',cor:'sono',pts:k.pts,media:k.media,zero:1,nums:[[n(k.media),'média'],[n(k.maxPts),'máxima']]});
      if(pe&&r.v){
        var p=trechos(r,r.cad.map(function(x,i){return x>0&&r.v[i]>.3?r.v[i]*6000/x:null}),function(x){return x>0&&x<300});
        if(p.pts.length>1)graficoTreino(c,r,{nome:'Passada',un:'cm',cor:'peso',pts:p.pts,media:p.media,zero:1,nums:[[n(p.media),'média'],[n(p.maxPts),'máxima']]});
      }
    }
  }).withFailureHandler(function(e){if(vez===aberto)av.textContent='Os gráficos não carregaram: '+e.message}).telaCurvas(t.id);
}
/** Junta as leituras em até 180 trechos, para o gráfico caber na tela do celular. */
function trechos(r,vs,vale){
  var larg=Math.max(5,r.total/180),b=[],s=0,q=0,max=-Infinity;
  vs.forEach(function(v,i){
    if(!vale(v))return;var k=Math.floor(r.t[i]/larg),x=b[k]||(b[k]=[0,0]);
    x[0]+=v*r.dur[i];x[1]+=r.dur[i];s+=v*r.dur[i];q+=r.dur[i];if(v>max)max=v;
  });
  var pts=[];b.forEach(function(x,k){pts.push({x:Math.min(r.total,(k+.5)*larg),v:x[0]/x[1],k:k})});
  return{pts:pts,media:q?s/q:0,max:max,maxPts:pts.length?Math.max.apply(null,pts.map(function(p){return p.v})):0};
}
function graficoRitmo(c,r,t,bici){
  var q=trechos(r,r.v,function(x){return x!==null}),mv=t.km*1000/(t.min*60),cem=/Swim/.test(t.tipo),dist=cem?100:1000;if(q.pts.length<2)return;
  if(bici){graficoTreino(c,r,{nome:'Velocidade',un:'km/h',cor:'passos',casas:1,zero:1,area:1,pts:q.pts.map(function(p){return{x:p.x,v:p.v*3.6,k:p.k}}),media:mv*3.6,nums:[[n(mv*3.6,1),'média'],[n(q.maxPts*3.6,1),'máxima']]});return}
  // no ritmo, menos é mais rápido: o eixo fica de cabeça para baixo e as paradas encostam no fundo
  var med=dist/mv,fundo=med*1.9,pts=q.pts.map(function(p){return{x:p.x,v:p.v>0?Math.min(fundo,dist/p.v):fundo,k:p.k,parado:!(p.v>0)||dist/p.v>fundo}});
  graficoTreino(c,r,{nome:'Ritmo',un:cem?'min/100 m':'min/km',cor:'passos',area:1,vira:1,pts:pts,media:med,mostra:relogio,nums:[[relogio(med),'médio'],[relogio(dist/q.maxPts),'mais rápido']]});
}
/** Um gráfico ao longo do treino: linha com fundo, ou pontos quando o valor muda aos saltos (cadência, passada). */
function graficoTreino(c,r,m){
  var k=el('div',undefined,'cartao graf curva'),h=el('h2',m.nome+' '),nm=el('div',undefined,'cnums'),mo=m.mostra||function(v){return n(v,m.casas)},leitura=el('div',c.querySelector('.curva')?'':'Toque no gráfico para ver cada momento.','leitura suave');
  h.append(el('span','('+m.un+')','suave'));m.nums.forEach(function(x){numero(nm,x[0],x[1])});nm.style.gridTemplateColumns='repeat('+m.nums.length+',1fr)';k.append(h,nm,leitura);c.append(k);
  var W=Math.max(240,k.clientWidth-30),H=160,E=44,D=6,T=10,B=24,vs=m.pts.map(function(p){return p.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),a,b,passo;
  if(m.vira){passo=[15,30,60,120,180,300,600].filter(function(q){return(hi-lo)/q<=4})[0]||900}
  else{var br=((hi-(m.zero?0:lo))||1)/3.5,p10=Math.pow(10,Math.floor(Math.log10(br)));passo=Math.max(1,[1,2,5,10].map(function(q){return q*p10}).filter(function(q){return q>=br*.999})[0])}
  a=m.zero?0:Math.floor(lo/passo+1e-9)*passo;b=Math.ceil(hi/passo-1e-9)*passo;if(b<=a)b=a+passo;
  var X=function(x){return E+x/r.total*(W-E-D)},Y=function(v){var f=(v-a)/(b-a);return T+(m.vira?f:1-f)*(H-T-B)},cor='var(--g-'+m.cor+')',chao=H-B;
  var s=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':m.nome+' ao longo do treino. '+m.nums.map(function(x){return x[1]+' '+x[0]}).join(', ')+'.'},k);
  for(var v=a;v<=b+passo*1e-6;v+=passo){svg('line',{x1:E,x2:W-D,y1:Y(v),y2:Y(v),stroke:'var(--linha)'},s);svg('text',{x:E-6,y:Y(v)+4,'text-anchor':'end'},s).textContent=mo(v)}
  [0,.5,1].forEach(function(f){svg('text',{x:X(r.total*f),y:H-6,'text-anchor':f===1?'end':f?'middle':'start'},s).textContent=relogio(r.total*f)});
  if(m.area){
    // a linha para onde faltam leituras
    var tr=[];m.pts.forEach(function(p,i){if(!i||p.k-m.pts[i-1].k>3)tr.push([]);tr[tr.length-1].push(p)});
    tr.forEach(function(q){
      var l=q.map(function(p){return X(p.x).toFixed(1)+','+Y(p.v).toFixed(1)}).join(' ');
      svg('polygon',{points:X(q[0].x).toFixed(1)+','+chao+' '+l+' '+X(q[q.length-1].x).toFixed(1)+','+chao,fill:cor,opacity:.18},s);
      svg('polyline',{points:l,fill:'none',stroke:cor,'stroke-width':1.8,'stroke-linejoin':'round','stroke-linecap':'round'},s);
    });
  }else m.pts.forEach(function(p){svg('circle',{cx:X(p.x).toFixed(1),cy:Y(p.v).toFixed(1),r:1.8,fill:cor},s)});
  svg('line',{'class':'tipico',x1:E,x2:W-D,y1:Y(m.media),y2:Y(m.media),stroke:'var(--texto)','stroke-width':1.2,'stroke-dasharray':'6 4',opacity:.7},s);
  var guia=svg('line',{y1:T,y2:chao,stroke:'var(--suave)','stroke-dasharray':'3 3',visibility:'hidden'},s),bola=svg('circle',{r:4.5,fill:cor,stroke:'var(--cartao)','stroke-width':2,visibility:'hidden'},s);
  function mover(e){
    var q=s.getBoundingClientRect(),g=(e.clientX-q.left)*W/q.width,p=m.pts.reduce(function(x,y){return Math.abs(X(y.x)-g)<Math.abs(X(x.x)-g)?y:x});
    [['x1',X(p.x)],['x2',X(p.x)],['visibility','visible']].forEach(function(o){guia.setAttribute(o[0],o[1])});[['cx',X(p.x)],['cy',Y(p.v)],['visibility','visible']].forEach(function(o){bola.setAttribute(o[0],o[1])});
    leitura.replaceChildren(el('b',p.parado?'quase parado':mo(p.v)+' '+m.un),' · aos '+relogio(p.x));
  }
  s.addEventListener('pointermove',mover);s.addEventListener('pointerdown',mover);
}
/** Tempo em cada zona, pela frequência máxima da pessoa. */
function zonas(k,r){
  k.replaceChildren(el('h2','Zonas de batimento'));
  function pedir(){
    var f=el('div',undefined,'form'),lb=el('label','Sua frequência cardíaca máxima'),i=el('input'),l=el('div',undefined,'linha');i.inputMode='numeric';i.maxLength=3;i.value=r.fcTeto||'';lb.append(i);
    var sv=botao('Salvar',function(){
      var v=Number(i.value.trim());if(!(v>=100&&v<=230)){recado('Use um número de 100 a 230.');return}sv.disabled=true;sv.textContent='Salvando…';
      google.script.run.withSuccessHandler(function(x){r.fcTeto=x;zonas(k,r)}).withFailureHandler(function(e){recado('Não salvou: '+e.message);sv.disabled=false;sv.textContent='Salvar'}).salvarFcTeto(v);
    },'principal');l.append(sv);if(r.fcTeto)l.append(botao('Cancelar',function(){zonas(k,r)}));
    f.append(lb,el('p','No Zepp, é o maior número da zona "Máx. VO₂". Basta informar uma vez.','suave'),l);k.replaceChildren(el('h2','Zonas de batimento'),f);
  }
  if(!r.fcTeto){pedir();return}
  var lim=ZONAS.map(function(z){return Math.floor(r.fcTeto*z[1]+1e-9)}),q=[0,0,0,0,0],tudo=0,abaixo=0;
  r.fc.forEach(function(v,i){if(!(v>0))return;tudo+=r.dur[i];for(var j=0;j<5;j++)if(v>=lim[j]){q[j]+=r.dur[i];return}abaixo+=r.dur[i]});
  ZONAS.forEach(function(z,j){
    var l=el('div',undefined,'zona'),e=el('div'),b=el('div',undefined,'trilho'),i=el('i'),pc=q[j]/tudo*100;
    e.append(el('b',z[0]),el('span',lim[j]+'–'+(j?lim[j-1]-1:r.fcTeto)+' bpm','suave'));i.style.cssText='width:'+pc+'%;background:var(--'+z[2]+')';b.append(i);
    l.append(e,el('span',Math.round(pc)+'%'),el('b',relogio(q[j])),b);k.append(l);
  });
  if(abaixo>=1)k.append(el('p','Abaixo de '+lim[4]+' bpm: '+relogio(abaixo)+'.','suave'));
  k.append(botao('Frequência máxima: '+r.fcTeto+' bpm · alterar',pedir,'discreto'));
}
/** Quanto do treino foi subida, plano e descida. */
function inclinacao(c,r){
  var q=[0,0,0],tudo=0;r.inc.forEach(function(v,i){if(v===null||r.v&&!(r.v[i]>.3))return;tudo+=r.dur[i];q[v>=3?0:v<=-3?2:1]+=r.dur[i]});if(!tudo)return;
  var k=el('div',undefined,'cartao'),l=el('div',undefined,'incl'),s=svg('svg',{viewBox:'0 0 120 120','aria-hidden':'true'},l),t=el('div'),R=48,V=2*Math.PI*R,ini=0;
  [['Subida','z5'],['Plano','z4'],['Descida','z2']].forEach(function(z,j){
    var f=q[j]/tudo,arco=Math.max(0,f*V-(f<1?3:0));
    if(q[j])svg('circle',{cx:60,cy:60,r:R,fill:'none',stroke:'var(--'+z[1]+')','stroke-width':12,'stroke-dasharray':arco+' '+(V-arco),'stroke-dashoffset':-ini*V,transform:'rotate(-90 60 60)'},s);ini+=f;
    var x=el('div'),p=el('i');p.style.background='var(--'+z[1]+')';x.append(p,el('span',z[0]),el('span',Math.round(f*100)+'%','suave'),el('b',relogio(q[j])));t.append(x);
  });
  l.append(t);k.append(el('h2','Inclinação'),l,el('p','Subida e descida: a partir de 3% de inclinação.','suave'));c.append(k);
}
/** Pinta o percurso pelo ritmo: do mais lento ao mais rápido deste treino. */
function mapaRitmo(r){
  if(!mapa||!window.L||!r.v||!$('mapa'))return;
  var CR=['#2f9e6e','#9bbf3b','#f2b134','#f07f2e','#e03e3e'],p=[];r.local.forEach(function(x,i){if(x&&r.v[i]!==null)p.push([x,r.v[i]])});if(p.length<10)return;
  p=p.map(function(x,i){var a=0,q=0;for(var j=Math.max(0,i-2);j<=Math.min(p.length-1,i+2);j++){a+=p[j][1];q++}return[x[0],a/q]});
  var o=p.map(function(x){return x[1]}).sort(function(a,b){return a-b}),lo=o[Math.floor(o.length*.05)],hi=o[Math.floor(o.length*.95)];if(hi-lo<.2)return;
  function cls(v){return Math.max(0,Math.min(4,Math.floor((v-lo)/(hi-lo)*5)))}
  for(var i=0;i<p.length-1;){var k=cls(p[i][1]),q=[p[i][0]];while(i<p.length-1&&cls(p[i][1])===k)q.push(p[++i][0]);L.polyline(q,{color:CR[k],weight:5,interactive:false}).addTo(mapa)}
  mapa.eachLayer(function(x){if(x instanceof L.CircleMarker)x.bringToFront()});
  var l=el('div',undefined,'lento'),b=el('i');b.style.background='linear-gradient(90deg,'+CR.join(',')+')';l.append(el('span','Lento'),b,el('span','Rápido'));$('mapa').after(l);
}

function series(c,lista){
  var atual=null,k=0,exs=[],porEx={};
  lista.forEach(function(s){if(!s.exercicio)return;if(!porEx[s.exercicio])exs.push([s.exercicio,porEx[s.exercicio]=[]]);porEx[s.exercicio].push([s.kg,s.reps,s.tipo])});
  var mu=esforcoMusculos(exs);if(mu.length){var q=el('details',undefined,'grupo'),qs=el('summary','Esforço por músculo');q.open=true;q.append(qs);quadroEsforco(q,mu);c.append(q)}
  lista.forEach(function(s){
    if(!s.exercicio)return;
    if(s.exercicio!==atual){atual=s.exercicio;k=0;c.append(el('h2',atual))}
    var p=[];if(s.kg!=='')p.push(n(s.kg,2)+' kg');if(s.reps!=='')p.push(n(s.reps)+' reps');if(s.metros!=='')p.push(n(s.metros)+' m');if(s.seg!=='')p.push(n(s.seg)+' s');
    var l=el('div',undefined,'serie');l.append(el('span',s.tipo==='warmup'?'Aquecimento':'Série '+(++k)+(s.tipo==='failure'?' · até a falha':s.tipo==='dropset'?' · drop set':segura(s.tipo)?' · segurando '+segura(s.tipo)+' s':s.tipo==='slow'?' · câmera lenta':''),'suave'),el('span',p.join(' × ')));c.append(l);
  });
}

/** Converte o percurso compactado do Strava em pontos do mapa. */
function pontos(s){
  var i=0,lat=0,lng=0,r=[];
  function prox(){var b,d=0,v=0;do{b=s.charCodeAt(i++)-63;v|=(b&31)<<d;d+=5}while(b>=32);return v&1?~(v>>1):v>>1}
  while(i<s.length){lat+=prox();lng+=prox();r.push([lat/1e5,lng/1e5])}
  return r;
}

$('voltar').onclick=function(){aberto++;if(mapa){mapa.remove();mapa=null}ver(detDe);scrollTo(0,detDe==='lista'?rolagem:rolConq)};
$('verConq').onclick=function(){abrirConquistas($('tipo').value)};
$('soFotos').onclick=function(){comFotos=!comFotos;this.setAttribute('aria-pressed',comFotos);limite=50;desenhar()};
$('mais').onclick=function(){limite+=50;desenhar()};
['busca','periodo','tipo','dist','distDe','distAte'].forEach(function(i){$(i).addEventListener('input',function(){limite=50;desenhar()})});
// nomes automáticos do Strava em inglês; os que a pessoa escreveu ficam como estão
var HORAS={Morning:'da manhã',Lunch:'na hora do almoço',Afternoon:'da tarde',Evening:'da noite',Night:'da noite'};
var ATIVIDADES={'Workout':'Treino','Weight Training':'Musculação','Run':'Corrida','Trail Run':'Corrida em trilha','Ride':'Pedalada','Mountain Bike Ride':'Mountain bike','Walk':'Caminhada','Hike':'Trilha','Swim':'Natação','Yoga':'Ioga'};
function arrumar(t){
  t.descartadas=t.descartadas||0;
  var meu=t.original!==null&&t.original!==undefined;if(!meu)t.original=t.titulo||'';
  var p=/^(Morning|Lunch|Afternoon|Evening|Night) (.+)$/.exec(t.original),br=p&&ATIVIDADES[p[2]]?ATIVIDADES[p[2]]+' '+HORAS[p[1]]:t.original;
  if(meu)t.fonteTitulo=br;else t.titulo=br;
  // gravado no relógio como treino genérico, mas o nome diz o que foi
  function diz(x){return x.test(t.original)||x.test(t.titulo)}
  if(t.tipo==='Workout'){if(diz(/^corrida\b/i))t.tipo='Run';else if(diz(/^caminhada\b/i))t.tipo='Walk'}
  return t;
}
function carregarLista(){google.script.run.withSuccessHandler(function(r){
  treinos=r.map(arrumar);calcularConquistas();$('soFotos').hidden=!r.some(function(t){return t.fotos});if($('soFotos').hidden)comFotos=false;var tipos={},antes=$('tipo').value;$('tipo').length=1;r.forEach(function(t){tipos[nome(t.tipo)]=1});
  Object.keys(tipos).sort().forEach(function(t){$('tipo').append(new Option(t,t))});$('tipo').value=antes;if($('tipo').selectedIndex<0)$('tipo').value='';desenhar();boasVindas();carregarMarcas();
}).withFailureHandler(function(e){$('itens').textContent='Não foi possível carregar: '+e.message}).telaTreinos()}
// ---------- Conquistas ----------
// 🏆 melhor marca até hoje · 🥈🥉 segunda e terceira · ⬆️ carga que subiu na época e já foi superada
// Tudo é calculado no aparelho, com contas fixas. rapido = segundos por km (ou por 100 m) abaixo dos quais é erro do GPS.
var ESPORTES=[
  {re:/Run/,minimo:3,rapido:150,trechos:[1,5,10,21,42]},
  {re:/Ride/,minimo:10,rapido:40,trechos:[1,10,20,40,100]},
  {re:/Walk|Hike/,minimo:2,rapido:240,trechos:[1,5,10]},
  {re:/Swim/,minimo:.5,rapido:500,trechos:[]}
];
var MEDALHA=['🏆','🥈','🥉'],marcasKm={},conq={esportes:[],por:{}},conqDe='lista',conqTipo='',rolConq=0;
function relogio(s){s=Math.round(s);var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+dois(m):m)+':'+dois(s%60)}
function calcularConquistas(){
  var g={};conq={esportes:[],por:{}};
  treinos.forEach(function(t){if(t.km>0){var k=nome(t.tipo);(g[k]=g[k]||[]).push(t)}});
  Object.keys(g).forEach(function(k){
    var ts=g[k],e=ESPORTES.filter(function(x){return x.re.test(ts[0].tipo)})[0],marcas=[];
    if(ts.length<3)return; // com um ou dois treinos, tudo seria recorde
    function ordem(titulo,lista,valor,mostra){
      lista=lista.map(function(t){return{t:t,v:valor(t)}}).filter(function(x){return x.v>0}).sort(function(a,b){return b.v-a.v||a.t.inicio-b.t.inicio}).slice(0,3);
      if(!lista.length)return;
      lista.forEach(function(x,i){x.mostra=mostra(x);(conq.por[x.t.id]=conq.por[x.t.id]||[]).push({pos:i,titulo:titulo,mostra:x.mostra})});
      marcas.push({titulo:titulo,lista:lista});
    }
    ordem('Maior distância',ts,function(t){return t.km},function(x){return n(x.v,2)+' km'});
    if(e){
      ordem(/Ride/.test(ts[0].tipo)?'Maior velocidade média':'Melhor ritmo médio',ts.filter(function(t){return t.km>=e.minimo&&t.min*60/t.km>=e.rapido}),function(t){return t.km/t.min},function(x){return ritmo(x.t.tipo,x.t.km,x.t.min)});
      e.trechos.forEach(function(d){
        ordem(d===1?'Km mais rápido':'Melhores '+d+' km',ts,function(t){var s=(marcasKm[t.id]||{})[d];return s&&s/d>=e.rapido?1/s:0},function(x){return relogio(1/x.v)+(/Ride/.test(x.t.tipo)?' · '+ritmo(x.t.tipo,d,1/x.v/60):d>1?' · '+ritmo(x.t.tipo,d,1/x.v/60):'')});
      });
    }
    conq.esportes.push({nome:k,q:ts.length,marcas:marcas});
  });
  conq.esportes.sort(function(a,b){return b.q-a.q});
  // cargas: cada vez que a maior carga de um exercício subiu
  marcasTodas().forEach(function(y){
    var ex=y[0]+(y[1]?' · '+nomeJeito(y[1]):''),p=y[2];
    p.forEach(function(x,i){if(i)(conq.por[x[3]]=conq.por[x[3]]||[]).push({pos:i===p.length-1?0:9,carga:true,titulo:ex,mostra:n(x[1],2)+' kg (antes '+n(p[i-1][1],2)+')'})});
  });
}
function conquistasMudaram(){calcularConquistas();if(treinos.length)desenhar();if(diario)painel();if(!$('conquistas').hidden){var y=scrollY;telaConquistas();scrollTo(0,y)}}
function carregarMarcas(){servidor('telaMarcas').then(function(r){marcasKm=r||{};conquistasMudaram();festejar()}).catch(function(){})} // sem elas, só faltam os recordes por trecho
/** Recorde de distância dos últimos 7 dias que ainda não foi mostrado neste aparelho. */
function festejar(){
  var vistos=lembrar('saude_recordes'),agora={},novos=[];
  conq.esportes.forEach(function(e){e.marcas.forEach(function(m){
    var x=m.lista[0],ch=e.nome+'|'+m.titulo;agora[ch]=x.t.id;
    if(vistos&&vistos[ch]!==x.t.id&&m.lista.length>1&&x.t.inicio>Date.now()-7*864e5)novos.push('🏆 '+e.nome+': '+m.titulo.toLowerCase()+', '+x.mostra);
  })});
  guardar('saude_recordes',agora);
  if(novos.length&&!$('dialogo').open&&!atual)janelaRecordes(novos.length>1?novos.length+' recordes novos!':'Recorde novo!',novos);
}
function janelaRecordes(titulo,linhas){mensagem('🎉 '+titulo);var c=el('div',undefined,'medlista');linhas.forEach(function(x){c.append(el('div',x))});$('dialogoTitulo').after(c)}
function janelaFim(recs,musc){
  mensagem(recs.length?'🎉 '+(recs.length>1?recs.length+' recordes de carga!':'Recorde de carga!'):'💪 Treino concluído');
  var f=el('div'),c=el('div',undefined,'medlista');recs.forEach(function(x){c.append(el('div',x))});if(recs.length)f.append(c);
  if(musc.length){f.append(el('h3','Esforço por músculo'));quadroEsforco(f,musc,true)}
  $('dialogoTitulo').after(f);
}
function resumoConquistas(t){
  var c=conq.por[t.id]||[],k=c.filter(function(x){return x.carga}),r=c.filter(function(x){return!x.carga}).sort(function(a,b){return a.pos-b.pos});
  if(r.length)return MEDALHA[r[0].pos]+' '+r[0].titulo+(r.length>1?' e mais '+(r.length-1):'');
  var top=k.filter(function(x){return!x.pos}).length;
  return top?'🏆 '+top+(top>1?' recordes de carga':' recorde de carga'):k.length?'⬆️ '+k.length+(k.length>1?' cargas subiram':' carga subiu'):'';
}
function cartaoConquistas(c,t){
  var l=(conq.por[t.id]||[]).slice().sort(function(a,b){return a.pos-b.pos});if(!l.length)return;
  var k=el('div',undefined,'cartao medlista');k.append(el('h2','Conquistas'));
  l.forEach(function(x){var d=el('div');d.append(el('span',(x.pos>2?'⬆️':MEDALHA[x.pos])+' '+x.titulo),el('b',x.mostra));k.append(d)});c.append(k);
}
function abrirConquistas(tipo){conqDe=aberta();conqTipo=tipo;if(conqDe==='lista')rolagem=scrollY;telaConquistas();ver('conquistas')}
function telaConquistas(){
  var c=$('conquistas'),v=botao('← Voltar',function(){ver(conqDe);if(conqDe==='lista')scrollTo(0,rolagem)});v.style.width='auto';
  c.replaceChildren(v,el('h1','🏆 Conquistas'));
  var temCarga=marcasTodas().length,ops=conq.esportes.map(function(e){return e.nome}).concat(temCarga?['Cargas da musculação']:[]);
  if(!ops.length){c.append(el('p','As conquistas aparecem a partir de três treinos do mesmo tipo.','suave'));return}
  if(ops.indexOf(conqTipo)<0)conqTipo=ops[0];
  var s=el('select');s.setAttribute('aria-label','Tipo de treino');ops.forEach(function(o){s.append(new Option(o,o))});s.value=conqTipo;s.onchange=function(){conqTipo=s.value;telaConquistas()};s.style.marginBottom='16px';c.append(s);
  var e=conq.esportes.filter(function(x){return x.nome===conqTipo})[0];
  if(!e){telaCargas(c);return}
  e.marcas.forEach(function(m){
    var k=el('div',undefined,'cartao podio');k.append(el('h2',m.titulo));
    m.lista.forEach(function(x,i){
      var b=botao('',function(){
        var abre=leg.hidden;c.querySelectorAll('.legenda').forEach(function(y){y.hidden=true;y.previousSibling.setAttribute('aria-expanded','false')});
        leg.hidden=!abre;b.setAttribute('aria-expanded',abre);
      },'',m.titulo+', '+(i+1)+'º lugar: '+x.mostra+', '+data(x.t.inicio)),leg=legenda(m,x,i);
      b.setAttribute('aria-expanded','false');b.append(el('i',MEDALHA[i]),el('b',x.mostra),el('span',new Date(x.t.inicio).toLocaleDateString('pt-BR'),'suave'));k.append(b,leg);
    });c.append(k);
  });
  c.append(el('p','Toque em uma marca para ver o que ela significa e abrir o treino.'+(ESPORTES[0].re.test(e.marcas[0].lista[0].t.tipo)?' O ritmo médio só conta treinos de 3 km ou mais.':'')+' Os trechos usam as parciais de cada km, então a primeira e a última parte incompletas ficam de fora.','suave'));
}
/** O que se abre ao tocar em uma marca: o que ela significa, os dados do treino e o caminho até ele. */
function legenda(m,x,i){
  var t=x.t,d=el('div',undefined,'legenda'),bici=/Ride/.test(t.tipo),km=(/^Melhores (\d+) km$/.exec(m.titulo)||[])[1],lugar=['A melhor marca','A segunda melhor marca','A terceira melhor marca'][i];
  var o=m.titulo==='Maior distância'?'em distância num só treino':km?'nos '+km+' km seguidos mais rápidos dentro de um treino':m.titulo==='Km mais rápido'?'em um único km, dentro de um treino':bici?'de velocidade média no treino inteiro':'de ritmo médio no treino inteiro';
  var p=[data(t.inicio)+', às '+new Date(t.inicio).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),n(t.km,2)+' km em '+tempo(t.min)+' · '+ritmo(t.tipo,t.km,t.min)];if(t.fc)p.push(n(t.fc)+' bpm de batimento médio');
  d.hidden=true;d.append(el('b',t.titulo||nome(t.tipo)),el('div',lugar+' '+o+'.'));p.forEach(function(y){d.append(el('div',y,'suave'))});
  d.append(botao('Abrir este treino →',function(){rolConq=scrollY;abrir(t,'conquistas')},'principal'));return d;
}
function telaCargas(c){
  var l=marcasTodas().map(function(y){var p=y[2];return{ex:y[0],j:nomeJeito(y[1]),p:p,u:p[p.length-1]}}).sort(function(a,b){return(b.p.length>1)-(a.p.length>1)||b.u[0]-a.u[0]});
  l.forEach(function(x){
    var d=el('details',undefined,'cartao'),s=el('summary',undefined,'carga'),q=x.p.length,t=el('span');s.append(icone(x.ex),t);
    t.append(el('b',x.ex+(x.j?' · '+x.j:'')),el('span',q>1?'🏆 '+n(x.u[1],2)+' kg · '+new Date(x.u[0]).toLocaleDateString('pt-BR'):n(x.u[1],2)+' kg desde o começo','suave'));
    if(q>1)s.append(el('strong','+'+n(x.u[1]-x.p[0][1],2)+' kg'));
    d.append(s);x.p.slice().reverse().forEach(function(y,i){var r=el('div',undefined,'serie');r.append(el('span',(i===q-1?'Começo':i?'⬆️':'🏆')+' '+n(y[1],2)+' kg × '+n(y[2])),el('span',new Date(y[0]).toLocaleDateString('pt-BR'),'suave'));d.append(r)});c.append(d);
  });
  c.append(el('p','Toque em um exercício para ver cada vez que a carga subiu. Aquecimento e exercícios com ajuda da máquina (em que menos peso é melhor) não contam.','suave'));
}
/** Esforço estimado: carga × repetições × segundos de cada repetição. Serve para comparar um exercício com ele mesmo; não é medida do músculo. */
var SEG_REP=3,SEG_LENTA=10; // câmera lenta: 5 s subindo e 5 s descendo

function segRep(t){return t==='slow'?SEG_LENTA:SEG_REP+segura(t)}
function esforco(ex,lista){
  if(/assistid|gravit/i.test(ex))return 0;
  return lista.reduce(function(a,x){return a+(x[2]==='warmup'?0:(Number(x[0])||0)*(Number(x[1])||0)*segRep(x[2]))},0);
}
/** Músculo principal: divide os grupos da biblioteca que juntam músculos diferentes. */
function musculoDe(ex){
  var b=exDe(ex),g=b&&b.grupo||'Outros',x=semAcento(ex);
  if(g==='Pernas')return/flexora|estendidas|stiff|terra|bom dia/.test(x)?'Posterior de coxa':'Quadríceps';
  if(/^Gl/.test(g))return/adutora/.test(x)?'Adutores':'Glúteos';
  if(/^Pant/.test(g))return/tibial/.test(x)?'Tibial':'Panturrilha';
  if(g==='Costas'&&/lombar|superman/.test(x))return'Lombar';
  return g==='Ombros'&&/encolhimento/.test(x)?'Trapézio':g;
}
/** Soma por músculo principal. exs: [nome, séries, séries do treino anterior ou nada]. */
function esforcoMusculos(exs){
  var o={},l=[];exs.forEach(function(x){
    var v=esforco(x[0],x[1]),g=musculoDe(x[0]),a=x[2]?esforco(x[0],x[2]):0;if(!v)return;
    if(!o[g])l.push(o[g]={g:g,v:0,n:0,agora:0,antes:0});
    o[g].v+=v;o[g].n+=x[1].filter(function(y){return y[2]!=='warmup'&&y[0]>0&&y[1]>0}).length;if(a){o[g].agora+=v;o[g].antes+=a}});
  return l;
}
function quadroEsforco(c,l,comparado){
  l.forEach(function(x){
    var d=el('div',undefined,'serie esf'),t=el('span'),v=el('span'),p=x.antes?Math.round((x.agora/x.antes-1)*100):null;
    t.append(el('b',x.g),el('span',x.n+(x.n>1?' séries':' série'),'suave'));v.append(el('b',n(x.v)));
    if(comparado)v.append(el('span',p===null?'primeira vez':p===0?'igual ao último':(p>0?'▲ ':'▼ ')+Math.abs(p)+'% sobre o último','suave'));d.append(t,v);c.append(d)});
  c.append(el('p','Estimativa: carga × repetições × segundos (normal '+SEG_REP+' s; segurando '+SEG_REP+' s mais a pausa; câmera lenta '+SEG_LENTA+' s). Conta só o músculo principal de cada exercício; compare cada um só com ele mesmo.'+(comparado?' A comparação usa só os exercícios que você já tinha feito.':''),'suave'));
}
/** O que a série j do treino em andamento conquistou; vazio se não for a primeira com essa marca. */
function chaveJeito(t){return jeito(t)?t:''}
function nomeJeito(t){return segura(t)?'segurando '+segura(t)+' s':t==='slow'?'câmera lenta':''}
/** Recordes de cada exercício: [exercício, jeito, marcas]. */
function marcasTodas(){
  var l=[],j=dados.marcasJeito||{};Object.keys(dados.marcas||{}).forEach(function(x){l.push([x,'',dados.marcas[x]])});
  Object.keys(j).forEach(function(x){Object.keys(j[x]).forEach(function(t){l.push([x,t,j[x][t]])})});return l;
}
function conquistaSerie(e,j){
  var s=e.series[j],kj=chaveJeito(s.tipo),m=kj?((dados.marcasJeito||{})[e.nome]||{})[kj]:(dados.marcas||{})[e.nome],h=(dados.historico[e.nome]||[])[0];if(!s.ok||s.tipo==='warmup'||!(s.kg>0)||!(s.reps>0)||!m)return null;
  // segurando a carga ou em câmera lenta pega-se menos peso: compara só com séries feitas do mesmo jeito
  function igual(t){return t!=='warmup'&&chaveJeito(t)===kj}
  var antes=e.series.slice(0,j).filter(function(x){return x.ok&&x.reps>0&&igual(x.tipo)}),rec=m[m.length-1][1],maior=antes.reduce(function(a,x){return Math.max(a,x.kg||0)},0);
  if(s.kg>rec)return s.kg>maior?{rec:true,kg:s.kg,jeito:nomeJeito(kj),t:'🏆 Recorde '+(kj?nomeJeito(kj):'de carga')+': '+n(s.kg,2)+' kg (antes '+n(rec,2)+')'}:null;
  if(!h)return null;
  var hs=h.series.filter(function(x){return igual(x[2])});
  var ult=hs.reduce(function(a,x){return Math.max(a,Number(x[0])||0)},0),reps=hs.reduce(function(a,x){return Number(x[0])===ult?Math.max(a,Number(x[1])||0):a},0);
  if(!ult)return null;
  if(s.kg>ult)return s.kg>maior?{t:'⬆️ +'+n(s.kg-ult,2)+' kg que na última vez'}:null;
  if(s.kg===ult&&reps&&s.reps>reps&&!antes.some(function(x){return x.kg>=s.kg&&x.reps>=s.reps}))return{t:'💪 +'+(s.reps-reps)+(s.reps-reps>1?' repetições':' repetição')+' que na última vez'};
  return null;
}

// ---------- Modo claro / escuro ----------
function botaoModo(){var esc=document.documentElement.dataset.modo==='escuro';$('modo').textContent=esc?'☀️':'🌙';$('modo').title=esc?'Usar modo claro':'Usar modo escuro';$('modo').setAttribute('aria-label',$('modo').title)}
$('modo').onclick=function(){
  var m=document.documentElement.dataset.modo==='escuro'?'claro':'escuro';
  try{localStorage.setItem('saude_modo',m)}catch(e){} // sem guardar, vale só até fechar
  aplicarModo(m);botaoModo();
};
botaoModo();
// ---------- Atualizar: um botão para cada aba ----------
var sincEm=0,abaVista='diario',buscando={},novosArq={exames:[],dietas:[]};
var SINC={lista:'Atualizar treinos',exames:'Atualizar exames médicos',dietas:'Atualizar dietas',diario:'Atualizar dia a dia'}; // a musculação não tem o que buscar
function quandoSinc(){
  if(abaVista==='lista'){
    if(!sincEm)return'';
    var d=new Date(sincEm),h=new Date(),o=new Date(h.getFullYear(),h.getMonth(),h.getDate()-1),dia=d.toDateString();
    return'Última atualização:\n'+(dia===h.toDateString()?'hoje':dia===o.toDateString()?'ontem':'em '+d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}))+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  }
  function br(x){return x.slice(8)+'/'+x.slice(5,7)+'/'+x.slice(0,4)}
  if(abaVista==='exames'){var u=(exames||[]).map(function(e){return e.data}).sort().pop();return u?'Último exame:\n'+br(u):''}
  if(abaVista==='dietas')return dietas&&dietas.length?'Plano mais recente:\n'+br(dietas[0].data):'';
  return diario&&isFinite(diario.rel)?'Dados do relógio até:\n'+txtDia(diario.ult===undefined?diario.rel:diario.ult,{day:'2-digit',month:'2-digit',year:'numeric'}):'';
}
function mostraSinc(){
  var b=$('sincBotao');$('sinc').hidden=!SINC[abaVista];if(SINC[abaVista]){$('sincQuando').textContent=quandoSinc();b.disabled=!!buscando[abaVista];b.textContent=b.disabled?'Buscando…':'🔄 '+SINC[abaVista]}
  mostraNovos();
}
$('sincBotao').onclick=function(){
  var a=abaVista,ini=Date.now();buscando[a]=true;mostraSinc();
  function fim(t){buscando[a]=false;mostraSinc();if(t)recado(t)}
  function erro(e){fim();recado('Não atualizou: '+e.message,true);setTimeout(function(){recado('')},12000)}
  function semCopia(t){fim(window.copiaEm>=ini?'':t)}
  if(a==='lista')servidor('atualizarPeloApp').then(function(r){
    sincEm=r.quando;fim(r.novos?r.novos+(r.novos>1?' treinos novos.':' treino novo.'):'Nenhum treino novo. Se acabou de treinar, confira se já apareceu no Strava.');carregarLista();carregarMusc();
  }).catch(erro);
  else if(a==='diario')carregarDiario(function(){semCopia('Dia a dia atualizado.')},erro);
  else servidor('arquivosNovos',a).then(function(l){
    var oc=lembrar('saude_arq_ocultos')||[];novosArq[a]=l.filter(function(f){return oc.indexOf(f.id)<0});var q=novosArq[a].length;
    (a==='exames'?carregarExames:carregarDietas)(function(){semCopia((a==='exames'?'Exames atualizados. ':'Dietas atualizadas. ')+(q?q+(q>1?' arquivos novos':' arquivo novo')+' na pasta do Drive.':'Nenhum arquivo novo na pasta do Drive.'))},erro);
  }).catch(erro);
};
/** PDFs que chegaram à pasta do Drive e ainda não foram importados. */
function mostraNovos(){
  var a=abaVista,l=novosArq[a]||[],c=$('novosArq');c.hidden=!l.length;c.replaceChildren();if(!l.length)return;
  var k=el('div',undefined,'cartao');k.append(el('h2',l.length>1?'Arquivos novos na pasta':'Arquivo novo na pasta'));
  l.forEach(function(f){
    var d=el('div',undefined,'linha'),b=botao('Importar',function(){
      b.disabled=true;b.textContent='Abrindo…';
      servidor('abrirArquivoNovo',{tipo:a,id:f.id}).then(function(t){
        var x=atob(t),u=new Uint8Array(x.length);for(var i=0;i<x.length;i++)u[i]=x.charCodeAt(i);
        // o arquivo já está no Drive: ao salvar, usa este mesmo, sem criar cópia
        var q=new File([u],f.nome,{type:'application/pdf'});q.drive={fixo:true,id:f.id,nome:f.nome,link:'https://drive.google.com/file/d/'+f.id+'/view'};
        if(abaVista!==a||$('sinc').hidden)return;rolagem=scrollY;
        if(a==='exames'){if(!imp||imp.passo!=='conferir'){impNovo();telaImportar();ver('exameNovo');receber([q])}else perguntar('Trocar a importação em andamento?','Há um laudo lido e ainda não salvo.','Trocar',function(){impNovo();telaImportar();ver('exameNovo');receber([q])},true)}
        else{if(!nd)ndNova();telaNovaDieta();ver('dietaNova');receberDieta([q])}
      }).catch(function(e){recado('Não abriu: '+e.message)}).then(function(){b.disabled=false;b.textContent='Importar'});
    },'principal','Importar '+f.nome);
    d.append(b,botao('Ignorar',function(){guardar('saude_arq_ocultos',(lembrar('saude_arq_ocultos')||[]).concat(f.id).slice(-200));tiraNovo(f.id)},'','Ignorar '+f.nome));
    var p=el('p',f.nome);p.style.overflowWrap='anywhere';k.append(p,d);
  });
  c.append(k);
}
function tiraNovo(id){for(var a in novosArq)novosArq[a]=novosArq[a].filter(function(f){return f.id!==id});mostraNovos()}
// ---------- Boas-vindas ----------
var dono=lembrar('saude_nome')||'';
function boasVindas(){
  var d=new Date(),h=d.getHours(),seg=new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7).getTime();
  var q=treinos.filter(function(t){return t.inicio>=seg}).length;
  $('olaTexto').textContent=(h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite')+(dono?', '+dono:'');
  $('olaLetra').textContent=dono.charAt(0).toUpperCase();$('olaLetra').hidden=!dono;
  mostraSinc();
  $('olaDia').textContent=d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+(q?' · '+q+(q>1?' treinos':' treino')+' na semana':'');
}
// tablet virado de lado: os gráficos são desenhados de novo na largura nova
var larguraVista=innerWidth,esperaGiro;
addEventListener('resize',function(){clearTimeout(esperaGiro);esperaGiro=setTimeout(function(){
  if(innerWidth===larguraVista)return;larguraVista=innerWidth;if(diario&&!$('diario').hidden){var y=scrollY;telaDiario();scrollTo(0,y)}},200)});
function ver(id){
  ['lista','detalhe','conquistas','musc','treino','editor','biblioteca','exames','exame','exameNovo','dietas','dieta','dietaNova','diario','diarioNovo','medidas','sono'].forEach(function(s){$(s).hidden=s!==id});
  var abas={lista:'abaLista',musc:'abaMusc',exames:'abaExames',dietas:'abaDietas',diario:'abaDiario'};$('ola').hidden=$('abas').hidden=$('sinc').hidden=!abas[id];$('novosArq').hidden=true;if(abas[id]){abaVista=id;mostraSinc()}
  for(var a in abas)if(a===id)$(abas[a]).setAttribute('aria-current','page');else $(abas[a]).removeAttribute('aria-current');
  scrollTo(0,0);
}
// ---------- Botão voltar do celular ----------
// cada tela mais funda vira uma entrada no histórico do navegador; ao voltar, o app sobe um nível em vez de fechar
var pos=0,hist=(window.google&&google.script&&google.script.history)||null;
function aberta(){return['biblioteca','detalhe','conquistas','treino','editor','exame','exameNovo','dieta','dietaNova','diarioNovo','medidas','sono','musc','exames','dietas','lista'].filter(function(s){return!$(s).hidden})[0]||'diario'}
function laudoAberto(){return exVista==='hist'&&exData?1:0}
function nivel(){
  var s=aberta(),n={diario:0,lista:1,detalhe:detDe==='conquistas'?3:detDe==='diario'?1:2,conquistas:2,musc:1,exames:1,dietas:1,dieta:2,dietaNova:2,diarioNovo:2,medidas:2,sono:1,treino:2,editor:2,biblioteca:3,exame:2,exameNovo:2}[s];
  return n+(s.indexOf('exame')===0?laudoAberto():0)+(visorAtual?1:0)+($('dialogo').open?1:0);
}
function subir(){
  var s=aberta();
  if($('dialogo').open)$('dialogo').close();
  else if(visorAtual)fecharVisor();
  else if(s==='musc'||s==='dietas'||s==='lista'||s==='exames'&&!laudoAberto())irDiario();
  else if(s==='exames'){exData='';telaExames();scrollTo(0,0)}
  else if(s!=='diario')$(s).querySelector('button').click(); // o primeiro botão dessas telas é o de voltar
}
function marcarNivel(){if(hist)while(pos<nivel())hist.push({n:++pos})}
if(hist){
  try{history.scrollRestoration='manual'}catch(e){} // quem guarda a posição da lista é o app
  addEventListener('click',marcarNivel);
  hist.setChangeHandler(function(e){
    var n=e.state&&e.state.n||0,voltou=n<pos;pos=n;if(!voltou)return;
    if(nivel()&&nivel()>=n){subir();var y=scrollY;setTimeout(function(){scrollTo(0,y)},30)}else if(!nivel())recado('Toque em voltar de novo para sair.');
  });
}
function botao(texto,acao,classe,rotulo){var b=el('button',texto,classe);b.type='button';b.onclick=acao;if(rotulo)b.setAttribute('aria-label',rotulo);return b}
function recado(t,fica){$('recado').textContent=t;$('recado').hidden=!t;clearTimeout(recado.t);if(t&&!fica)recado.t=setTimeout(function(){$('recado').hidden=true},4000)}
/** Janela do próprio app, no lugar dos avisos do navegador. perigo = botão vermelho, para o que não tem volta. */
function janela(titulo,texto,botoes){
  var d=$('dialogo'),h=el('h2',titulo),l=el('div',undefined,'linha');h.id='dialogoTitulo';if(d.open)d.close();
  l.append.apply(l,botoes);d.replaceChildren(h);if(texto)d.append(el('p',texto));d.append(l);
  d.onclick=function(e){if(e.target!==d)return;var c=d.getBoundingClientRect();if(e.clientX<c.left||e.clientX>c.right||e.clientY<c.top||e.clientY>c.bottom)d.close()};
  d.showModal();
}
function mensagem(t){janela(t,'',[botao('Entendi',function(){$('dialogo').close()},'principal')])}
function perguntar(titulo,texto,sim,acao,perigo){
  janela(titulo,texto,[botao('Cancelar',function(){$('dialogo').close()}),botao(sim,function(){$('dialogo').close();acao()},perigo?'perigo':'principal')]);
}
function id_(){return'app-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}

// ---------- Musculação ----------
var dados={programas:[],historico:{},nomes:[]},atual=null,salvando=false;
// o treino em andamento e os que faltam enviar ficam guardados no aparelho
function guardar(ch,v){try{v===null?localStorage.removeItem(ch):localStorage.setItem(ch,JSON.stringify(v));return true}catch(e){recado('Atenção: este aparelho não está guardando o treino. Não feche a página.',true);return false}}
function lembrar(ch){try{return JSON.parse(localStorage.getItem(ch))}catch(e){return null}}
var fila=lembrar('saude_fila')||[];
function valor(v){var n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:''}
function mostraNum(v){return v===''||v===undefined||v===null?'':String(v).replace('.',',')}
function faixa(p){return p.min===''&&p.max===''?'':(p.min!==''&&p.max!==''&&p.min!==p.max?p.min+'–'+p.max:(p.max!==''?p.max:p.min))+' reps'}
function ultima(nome){return(dados.historico[nome]||[])[0]}
function resumo(s){return s.series.map(function(x){return(x[0]===''?'':mostraNum(x[0])+' kg × ')+(x[1]===''?'–':x[1])+(segura(x[2])?' (segurou '+segura(x[2])+' s)':x[2]==='slow'?' (lenta)':'')}).join(' · ')}
/** O que foi feito nesta mesma série no treino anterior. */
function anterior(x){return!x||x[0]===''&&x[1]===''?'–':x[0]===''?x[1]+' reps':mostraNum(x[0])+' kg × '+(x[1]===''?'–':x[1])}

function carregarMusc(){
  google.script.run.withSuccessHandler(function(d){
    dados=d;conquistasMudaram();programas();if(atual&&!$('treino').hidden)telaTreino();
  }).withFailureHandler(function(e){if(!dados.programas.length)$('programas').textContent='Não foi possível carregar: '+e.message}).telaMusculacao();
}
function programas(){
  var c=$('programas');c.replaceChildren(el('h1','Musculação'));
  if(atual)c.append(botao('Continuar: '+atual.titulo,function(){telaTreino();ver('treino')},'principal'));
  if(fila.length)c.append(botao(fila.length+' treino(s) para enviar. Tentar agora',enviar));
  if(!dados.programas.length)c.append(el('p','Ainda não há programas. Crie um aqui ou, na planilha, use Saúde → Importar programas do Hevy.','suave'));
  dados.programas.forEach(function(p){
    var k=el('div',undefined,'cartao'),t=0;p.exercicios.forEach(function(e){t+=e.series});
    var h=el('div',undefined,'topo');h.append(el('h2',p.titulo),botao('✎',function(){editar(p)},'','Editar '+p.titulo));
    var l=el('div',undefined,'linha');l.append(botao('Iniciar treino',function(){iniciar(p)},'principal'));
    k.append(h,el('div',p.exercicios.length+' exercícios · '+t+' séries','suave'),l);c.append(k);
  });
  if(marcasTodas().length){var ev=botao('🏆 Evolução das cargas',function(){abrirConquistas('Cargas da musculação')});ev.style.marginBottom='8px';c.append(ev)}
  c.append(botao('+ Novo programa',function(){editar({id:'',titulo:'',exercicios:[]})}));
  var v=botao('Treino livre, sem programa',function(){iniciar({titulo:'Treino livre',exercicios:[]})},'discreto');c.append(v);
}
function novoEx(p){
  var u=ultima(p.nome),s=[];
  for(var i=0;i<p.series;i++){var x=u&&(u.series[i]||u.series[u.series.length-1]);s.push({kg:x?x[0]:'',reps:x&&x[1]!==''?x[1]:(p.max!==''?p.max:p.min),ok:false,tipo:x&&jeito(x[2])?x[2]:'normal'})}
  return{nome:p.nome,alvo:faixa(p),descanso:p.descanso,obs:p.obs,series:s};
}
function iniciar(p){
  if(atual){perguntar('Começar outro treino?','O treino em andamento ('+atual.titulo+') será descartado e não será salvo.','Descartar e começar',function(){atual=null;iniciar(p)},true);return}
  atual={id:id_(),titulo:p.titulo,inicio:Date.now(),exercicios:p.exercicios.map(novoEx)};guardar('saude_treino',atual);telaTreino();ver('treino');
}
/** Os mesmos tipos do Hevy. Aquecimento não conta no volume nem nos recordes. */
var TIPOS_SERIE={warmup:['A','Série de aquecimento','Carga leve, para preparar. Não conta no volume nem nos recordes.'],failure:['F','Série até a falha','Até não conseguir completar mais uma repetição.'],dropset:['D','Drop set','Logo após a anterior, sem descanso e com menos carga.']};
/** Segundos segurando a carga em cada repetição; o tipo é gravado como "hold3". */
function segura(t){var m=/^hold(\d+)$/.exec(t||'');return m?Number(m[1]):0}
/** Jeito de execução, que se repete no próximo treino e muda a carga: "hold" (segurando), "slow" (câmera lenta) ou nenhum. */
function jeito(t){return segura(t)?'hold':t==='slow'?'slow':''}
function tipoSerie(e,j,grava){
  var s=e.series[j],d=$('dialogo'),l=el('div',undefined,'tipos');
  function pronto(){d.close();var y=scrollY;grava();telaTreino();scrollTo(0,y)}
  function op(sigla,nome,exp,cl,acao,sel){var b=botao('',acao),t=el('span');t.append(el('b',nome));if(exp)t.append(el('span',exp,'suave'));b.append(el('i',sigla,cl),t);if(sel!==undefined)b.setAttribute('aria-pressed',sel);l.append(b)}
  function tipo(k){return function(){s.tipo=k;pronto()}}
  janela('Tipo da série','',[botao('Cancelar',function(){d.close()})]);
  var n=e.series.slice(0,j).filter(function(x){return x.tipo!=='warmup'}).length+1,sg=segura(s.tipo),at=jeito(s.tipo)?jeito(s.tipo):TIPOS_SERIE[s.tipo]?s.tipo:'normal';
  op('A',TIPOS_SERIE.warmup[1],TIPOS_SERIE.warmup[2],'t-warmup',tipo('warmup'),at==='warmup');op(String(n),'Série normal','','',tipo('normal'),at==='normal');
  op('⏱','Segurando a carga','Pausa em cada repetição. A marca se repete no próximo treino.','',tipo('hold'+(sg||3)),at==='hold');
  var ch=el('div',undefined,'segs');[2,3,4,5,10].forEach(function(x){var b=botao(x+' s',tipo('hold'+x),'','Segurar '+x+' segundos');b.setAttribute('aria-pressed',x===sg);ch.append(b)});l.append(ch);
  op('🐢','Câmera lenta','5 s subindo e 5 s descendo. Também se repete no próximo treino.','',tipo('slow'),at==='slow');
  ['failure','dropset'].forEach(function(k){op(TIPOS_SERIE[k][0],TIPOS_SERIE[k][1],TIPOS_SERIE[k][2],'t-'+k,tipo(k),at===k)});
  op('✕','Remover série','','t-failure',function(){
    var tira=function(){e.series.splice(j,1);pronto()};
    if(s.ok){d.close();perguntar('Remover esta série?','Ela já está marcada como feita.','Remover',tira,true)}else tira()});
  d.insertBefore(l,d.lastChild);
}
function telaTreino(){
  var c=$('treino'),grava=function(){guardar('saude_treino',atual)};c.replaceChildren();
  var volta=botao('← Programas',function(){programas();ver('musc')});volta.style.width='auto';
  c.append(volta,el('h1',atual.titulo),el('p','Início às '+new Date(atual.inicio).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'. Toque no número da série para mudar o tipo ou remover.','suave'));
  atual.exercicios.forEach(function(e,i){
    var k=el('div',undefined,'cartao'),h=el('div',undefined,'topo ex');
    h.append(icone(e.nome),el('h2',e.nome),botao('✕',function(){perguntar('Tirar do treino?',e.nome+' sai só deste treino. O programa não muda.','Tirar',function(){var y=scrollY;atual.exercicios.splice(i,1);grava();telaTreino();scrollTo(0,y)})},'','Tirar '+e.nome));k.append(h);
    var info=[e.alvo,e.descanso!==''&&e.descanso?'descanso '+e.descanso+' s':''].filter(Boolean).join(' · ');if(info)k.append(el('div',info,'suave'));
    if(e.obs)k.append(el('div',e.obs,'suave'));
    var hist=dados.historico[e.nome]||[];
    if(hist.length){
      var d=document.createElement('details');d.className='antes';d.append(el('summary','Último treino: '+new Date(hist[0].data).toLocaleDateString('pt-BR')));
      hist.forEach(function(s){d.append(el('div',new Date(s.data).toLocaleDateString('pt-BR')+': '+resumo(s),'suave'))});k.append(d);
    }
    var selos=[],esf=el('div','','esfVivo');function verSelos(){selos.forEach(function(x,j){var q=conquistaSerie(e,j);x.textContent=q?q.t:'';x.hidden=!q});
      var v=esforco(e.nome,feitasDe(e)),u=hist.length?esforco(e.nome,hist[0].series):0;esf.hidden=!v;
      esf.textContent='Esforço: '+n(v)+(u?v>u?' · passou do último treino ('+n(u)+')':' de '+n(u)+' no último treino':'');esf.classList.toggle('passou',u>0&&v>u)}
    var cab=el('div',undefined,'marca cab');['Série','Anterior','kg','reps','✓'].forEach(function(x){cab.append(el('span',x))});k.append(cab);var ant=hist.length?hist[0].series:[],aq=hist.length&&hist[0].aq||[],nN=0,nA=0;
    e.series.forEach(function(s,j){
      var l=el('div',undefined,'marca'+(s.ok?' feita':''));
      var campo=function(ch,modo,rot){var x=el('input');x.inputMode=modo;x.value=mostraNum(s[ch]);x.setAttribute('aria-label',rot+' da série '+(j+1)+', '+e.nome);x.onfocus=function(){x.select()};x.oninput=function(){s[ch]=valor(x.value);grava();verSelos()};return x};
      var ok=botao('✓',function(){s.ok=!s.ok;l.classList.toggle('feita',s.ok);ok.setAttribute('aria-pressed',s.ok);grava();verSelos()},'ok','Série '+(j+1)+' feita, '+e.nome);ok.setAttribute('aria-pressed',s.ok);
      var a=s.tipo==='warmup',an=a?aq[nA++]:ant[nN++],t=TIPOS_SERIE[s.tipo],sg=segura(s.tipo),lt=s.tipo==='slow',nu=botao(t?t[0]:String(nN),function(){tipoSerie(e,j,grava)},'num'+(t?' t-'+s.tipo:''),(t?t[1]:'Série '+nN+(sg?', segurando '+sg+' segundos':lt?', câmera lenta':''))+', '+e.nome+'. Mudar o tipo ou remover');
      if(sg||lt)nu.append(el('small',lt?'lenta':sg+' s'));var av=el('span',anterior(an),'suave ant');if(an&&jeito(an[2]))av.append(el('small',an[2]==='slow'?'lenta':'segurou '+segura(an[2])+' s'));
      l.append(nu,av,campo('kg','decimal','Carga'),campo('reps','numeric','Repetições'),ok);k.append(l);
      var sl=el('div','','conq');sl.setAttribute('role','status');selos.push(sl);k.append(sl);
    });
    k.append(esf);verSelos();
    var pe=el('div',undefined,'linha');
    pe.append(botao('+ Série',function(){var u=e.series[e.series.length-1];e.series.push({kg:u?u.kg:'',reps:u?u.reps:'',ok:false,tipo:u&&jeito(u.tipo)?u.tipo:'normal'});grava();telaTreino()}));
    pe.append(botao('Trocar',function(){trocarEx(e.nome,function(n){atual.exercicios[i]=novoEx({nome:n,series:e.series.length||3,min:'',max:'',descanso:e.descanso,obs:''});grava();telaTreino()})}));
    k.append(pe);c.append(k);
  });
  c.append(botao('+ Exercício',function(){abrirBiblioteca({titulo:'Incluir no treino',varios:true},function(ns){ns.forEach(function(n){atual.exercicios.push(novoEx({nome:n,series:3,min:'',max:'',descanso:'',obs:''}))});grava();telaTreino()})}));var f=el('div',undefined,'linha');f.append(botao('Finalizar treino',finalizar,'principal'));
  c.append(f,botao('Descartar treino',function(){perguntar('Descartar este treino?','Nada será salvo.','Descartar',function(){atual=null;guardar('saude_treino',null);programas();ver('musc')},true)},'discreto'));
}
function trocarEx(nome,acao){var x=exDe(nome);abrirBiblioteca({titulo:nome?'Trocar '+nome:'Escolher exercício',grupo:x?x.grupo:''},function(ns){acao(ns[0])})}
function finalizar(){
  var feitas=0,falta=0;atual.exercicios.forEach(function(e){e.series.forEach(function(s){s.ok?feitas++:falta++})});
  if(!feitas){mensagem('Marque pelo menos uma série como feita.');return}
  perguntar('Finalizar o treino?',falta?(falta>1?falta+' séries não marcadas ficarão de fora.':'1 série não marcada ficará de fora.'):(feitas>1?'As '+feitas+' séries foram marcadas.':'A série foi marcada.'),'Finalizar',encerrar);
}
function feitasDe(e){return e.series.filter(function(s){return s.ok}).map(function(s){return[s.kg,s.reps,s.tipo]})}
function encerrar(){
  var t={id:atual.id,titulo:atual.titulo,inicio:atual.inicio,fim:Date.now(),series:[]},recs=[];
  atual.exercicios.forEach(function(e){var m=null;e.series.forEach(function(s,j){var q=conquistaSerie(e,j);if(q&&q.rec)m=q});if(m)recs.push('🏆 '+e.nome+': '+n(m.kg,2)+' kg'+(m.jeito?' ('+m.jeito+')':''))});
  var musc=esforcoMusculos(atual.exercicios.map(function(e){var h=(dados.historico[e.nome]||[])[0];return[e.nome,feitasDe(e),h&&h.series]}));
  atual.exercicios.forEach(function(e){var n=0;e.series.forEach(function(s){if(s.ok)t.series.push([e.nome,++n,s.kg,s.reps,s.tipo||'normal'])})});
  fila.push(t);if(!guardar('saude_fila',fila)){fila.pop();return}
  atual=null;guardar('saude_treino',null);programas();ver('musc');enviar();
  if(recs.length||musc.length)janelaFim(recs,musc);
}
function enviar(){
  if(salvando||!fila.length)return;salvando=true;var t=fila[0];recado('Salvando o treino…',true);
  google.script.run.withSuccessHandler(function(){
    salvando=false;fila=fila.filter(function(x){return x.id!==t.id});guardar('saude_fila',fila);recado('Treino salvo.');programas();
    if(fila.length)enviar();else{carregarLista();carregarMusc()}
  }).withFailureHandler(function(e){salvando=false;programas();recado('Ainda não foi salvo na planilha ('+e.message+'). O treino está guardado neste aparelho.',true)}).salvarTreino(t);
}
function excluirTreino(t){
  perguntar('Excluir este treino?','Ele será apagado de vez.','Excluir',function(){
  google.script.run.withSuccessHandler(function(){recado('Treino excluído.');carregarLista();carregarMusc();ver('lista')}).withFailureHandler(function(e){recado('Não foi possível excluir: '+e.message)}).excluirTreinoApp(t.id);
  },true);
}

// ---------- Editor de programas ----------
function editar(p){var r=JSON.parse(JSON.stringify(p));r.id=r.id||id_();telaEditor(r,!p.id);ver('editor')}
function telaEditor(p,novo){
  var c=$('editor');c.replaceChildren();
  var volta=botao('← Cancelar',function(){ver('musc')});volta.style.width='auto';
  var nm=el('input');nm.value=p.titulo;nm.placeholder='Nome do programa';nm.setAttribute('aria-label','Nome do programa');nm.oninput=function(){p.titulo=nm.value};
  c.append(volta,el('h1',novo?'Novo programa':'Editar programa'),nm,el('h2','Exercícios'));
  p.exercicios.forEach(function(e,i){
    var k=el('div',undefined,'cartao'),h=el('div',undefined,'topo ex');h.append(icone(e.nome),el('h2',e.nome));k.append(h);
    var g=el('div',undefined,'campos');[['series','séries'],['min','reps mín'],['max','reps máx'],['descanso','desc. (s)']].forEach(function(f){
      var l=el('label',f[1]),y=el('input');y.inputMode='numeric';y.value=mostraNum(e[f[0]]);y.oninput=function(){e[f[0]]=valor(y.value)};l.append(y);g.append(l)});
    var o=el('input');o.value=e.obs;o.placeholder='Observação';o.setAttribute('aria-label','Observação');o.style.marginTop='8px';o.oninput=function(){e.obs=o.value};
    var mover=function(d){var j=i+d;if(j<0||j>=p.exercicios.length)return;p.exercicios.splice(j,0,p.exercicios.splice(i,1)[0]);telaEditor(p,novo)};
    var l=el('div',undefined,'linha');l.append(botao('↑',function(){mover(-1)},'','Subir'),botao('↓',function(){mover(1)},'','Descer'),botao('Trocar',function(){trocarEx(e.nome,function(n){e.nome=n;telaEditor(p,novo)})}),botao('Tirar',function(){p.exercicios.splice(i,1);telaEditor(p,novo)}));
    k.append(g,o,l);c.append(k);
  });
  c.append(botao('+ Exercícios da biblioteca',function(){abrirBiblioteca({titulo:'Biblioteca de exercícios',varios:true},function(ns){ns.forEach(function(n){p.exercicios.push({nome:n,series:3,min:10,max:10,descanso:'',obs:''})});telaEditor(p,novo)})}));
  var l=el('div',undefined,'linha'),s=botao('Salvar programa',function(){
    p.titulo=p.titulo.trim();p.exercicios=p.exercicios.filter(function(e){return e.nome.trim()});
    if(!p.titulo||!p.exercicios.length){mensagem('Dê um nome ao programa e inclua pelo menos um exercício.');return}
    mandar(p);
  },'principal');l.append(s);c.append(l);
  function mandar(x){s.disabled=true;google.script.run.withSuccessHandler(function(){recado(x.excluir?'Programa excluído.':'Programa salvo.');carregarMusc();ver('musc')}).withFailureHandler(function(e){s.disabled=false;recado('Não foi salvo: '+e.message)}).salvarPrograma(x)}
  if(!novo)c.append(botao('Excluir programa',function(){perguntar('Excluir o programa '+p.titulo+'?','Os treinos já feitos continuam no histórico.','Excluir',function(){mandar({id:p.id,excluir:true})},true)},'discreto'));
}

// ---------- Biblioteca de exercícios ----------
// Cada linha: nome | equipamento | desenho | nome antigo do Hevy | outras palavras da busca | aviso sobre o desenho. "#" abre um grupo.
// Desenho só com número: open-exercise-muscles (Everkinetic, CC BY-SA 4.0). Com letra: open-exercise-illustrations (CC0).
var CATALOGO=[
'#Pernas',
'Leg Press 45º (Máquina)|M|0127||leg press',
'Leg Press Horizontal (Máquina)|M|b:seated-leg-press||leg press sentado',
'Leg Press com Pés Juntos (Máquina)|M|0143',
'Cadeira Extensora (Máquina)|M|0142||extensora',
'Cadeira Flexora (Máquina)|M|0119||flexora sentado',
'Mesa Flexora (Máquina)|M|0117||flexora deitado',
'Flexora em Pé (Máquina)|M|0120',
'Agachamento (Smith)|S|0124',
'Agachamento Livre (Barra)|B|0122||agachamento',
'Agachamento Frontal (Barra)|B|0138',
'Agachamento com Halteres|H|0130||agachamento (halter)',
'Agachamento Hack (Máquina)|M|b:hack-squat||hack',
'Agachamento Búlgaro (Halter)|H|b:bulgarian-split-squat||bulgaro',
'Agachamento Sumô (Halter)|H|0152||sumo',
'Agachamento Goblet (Halter)|H|b:goblet-squat||calice',
'Agachamento sem Peso|C|b:bodyweight-squat||agachamento corporal',
'Agachamento na Parede|C|h:wall-sit||isometria',
'Agachamento Afundo (Halter)|H|0115||avanco passada',
'Afundo|C|b:reverse-lunge||avanco passada',
'Afundo (Barra)|B|0114||avanco passada',
'Afundo Andando (Halter)|H|0121||passada avanco',
'Afundo para Trás (Halter)|H|0129||recuo',
'Subida no Banco (Halter)|H|0137||step up',
'Levantamento Terra com Pernas Estendidas|B|b:romanian-deadlift|Peso Morto Com Pernas Esticadas|stiff peso morto com pernas esticadas romeno',
'Stiff (Halter)|H|b:dumbbell-romanian-deadlift||terra romeno',
'Levantamento Terra (Barra)|B|0099||peso morto',
'Levantamento Terra Sumô (Barra)|B|b:sumo-deadlift',
'Bom Dia (Barra)|B|0101||good morning',
'#Glúteos e quadril',
'Cadeira Abdutora (Máquina)|M|0156||abdutora',
'Cadeira Adutora (Máquina)|M|0157||adutora',
'Elevação Pélvica (Barra)|B|b:hip-thrusts||hip thrust',
'Elevação Pélvica (Máquina)|M|b:hip-thrust-machine||hip thrust',
'Ponte de Glúteos|C|0109||elevacao pelvica solo',
'Abdução de Quadril (Cabo)|P|b:standing-cable-hip-abduction',
'Glúteo na Polia (Cabo)|P|0112||coice kickback',
'Glúteo (Máquina)|M|b:machine-glute-kickback||coice',
'Glúteo Quatro Apoios|C|b:donkey-kicks||coice',
'#Panturrilha e tibial',
'Panturrilha em Pé|M|0282|Elevação de Panturrilha em Pé|elevacao de panturrilha em pe gemeos',
'Panturrilha em Pé (Halter)|H|0283||gemeos',
'Panturrilha em Pé (Smith)|S|b:smith-machine-calf-raise||gemeos',
'Panturrilha Sentado (Máquina)|M|0279||gemeos soleo',
'Panturrilha no Leg Press (Máquina)|M|b:leg-press-calf-raise||gemeos',
'Panturrilha Unilateral|C|b:single-leg-calf-raise||gemeos',
'Tibial (Elástico)|E|b:band-ankle-dorsiflexion||canela dorsiflexao tornozelo flexao|Prenda o elástico à sua frente e no peito do pé. Com o calcanhar no chão, puxe a ponta do pé em direção à canela e volte devagar.',
'Tibial (Máquina)|M|b:tibialis-raise-machine||canela dorsiflexao tornozelo',
'Tibial na Parede|C|b:wall-tibialis-raise||canela dorsiflexao tornozelo',
'#Costas',
'Puxada Alta (Cabo)|P|0097|Puxada Alta No Cabo|puxada alta no cabo pulldown frente',
'Puxada Alta (Máquina)|M|b:lat-pulldown|Puxada Alta na Polia (Máquina)|puxada alta na polia pulldown',
'Puxada Alta Pegada em V (Cabo)|P|0096||triangulo pulldown',
'Puxada Alta Supinada (Cabo)|P|0093||pegada invertida pulldown',
'Pulldown Braços Retos (Cabo)|P|0092||pullover polia',
'Remada Sentada com Pegada em V (Cabo)|P|0025||remada baixa triangulo',
'Remada Sentada com Pegada Aberta (Cabo)|P|0025|Remada (Corda) Sentado - Pegas Afastadas|remada corda sentado pegas afastadas remada baixa|O desenho mostra a pegada fechada. Neste exercício as mãos ficam mais afastadas.',
'Remada Sentada (Máquina)|M|b:machine-row',
'Remada Unilateral (Halter)|H|b:dumbbell-row||serrote',
'Remada Curvada (Barra)|B|0298',
'Remada Curvada Supinada (Barra)|B|0026',
'Remada Cavalinho (Barra T)|B|b:t-bar-row',
'Remada Apoiada no Banco (Halter)|H|b:chest-supported-dumbbell-row',
'Barra Fixa|C|0087||pull up',
'Barra Fixa Supinada|C|0089||chin up',
'Barra Fixa Assistida (Máquina)|M|b:assisted-pull-up||graviton',
'Pullover (Halter)|H|0079',
'Extensão Lombar (Máquina)|M|b:back-extensions|Extensão Lombar Maquina|extensao lombar maquina|O desenho mostra no banco romano. Na máquina o movimento é feito com o corpo sentado.',
'Extensão Lombar (Banco)|C|0103||hiperextensao',
'Superman|C|0105||lombar solo',
'#Peito',
'Supino Reto (Barra)|B|0042||supino',
'Supino Reto (Halter)|H|0055||supino',
'Supino (Máquina)|M|0066||supino reto maquina',
'Supino (Smith)|S|0078',
'Supino Inclinado (Barra)|B|0043',
'Supino Inclinado (Halter)|H|0061',
'Supino Inclinado (Máquina)|M|0084',
'Supino Inclinado (Smith)|S|b:smith-machine-incline-press',
'Supino Declinado (Barra)|B|0051',
'Supino Declinado (Halter)|H|0052',
'Supino Declinado (Máquina)|M|0085',
'Crucifixo (Máquina)|M|0047|Crucifixo no Voador (Máquina)|crucifixo no voador peck deck',
'Crucifixo (Halter)|H|0056',
'Crucifixo Inclinado (Halter)|H|0062',
'Crossover na Polia|P|0048||cross over',
'Crucifixo Baixo (Cabo)|P|b:cable-fly-low-to-high||crossover baixo',
'Crossover Polia Alta|P|b:cable-fly-high-to-low',
'Flexão de Braço|C|0077||apoio push up',
'Flexão de Joelhos|C|b:knee-push-up||apoio',
'Flexão Inclinada|C|b:incline-push-up||apoio',
'Paralelas|C|0054||mergulho dips',
'#Ombros',
'Desenvolvimento de Ombros Sentado (Máquina)|M|0003|Prensa De Ombros (Sentada) (Máquina)|prensa de ombros sentada',
'Desenvolvimento (Halter)|H|0012||ombro',
'Desenvolvimento (Barra)|B|0011||ombro militar',
'Desenvolvimento Arnold (Halter)|H|0006',
'Elevação Lateral (Halter)|H|0018',
'Elevação Lateral Unilateral (Cabo)|P|b:cable-lateral-raise',
'Elevação Lateral (Máquina)|M|b:machine-lateral-raise',
'Elevação Frontal (Halter)|H|b:front-raises',
'Elevação Frontal (Cabo)|P|b:cable-front-raise',
'Elevação Frontal (Anilha)|H|b:plate-front-raise',
'Crucifixo Inverso (Máquina)|M|b:reverse-pec-deck||voador inverso posterior',
'Crucifixo Inverso (Halter)|H|b:rear-delt-fly||posterior',
'Deltoide na Polia|P|0017||posterior crucifixo inverso cabo',
'Face Pull|P|b:face-pulls||posterior corda',
'Encolhimento (Halter)|H|0005||trapezio',
'Encolhimento (Barra)|B|0030||trapezio',
'Remada Alta (Barra)|B|0014',
'Remada Alta (Cabo)|P|0015',
'Rotação Interna (Cabo)|P|0034||manguito',
'Rotação Externa (Cabo)|P|b:cable-external-rotation||manguito',
'#Bíceps',
'Rosca Direta (Barra W)|B|0226|Rosca Direta na Barra W|rosca direta na barra w',
'Rosca Direta (Barra)|B|0211',
'Rosca Direta (Halter)|H|0224',
'Rosca Alternada (Halter)|H|0223',
'Rosca Direta (Cabo)|P|0212',
'Rosca 21|B|0211',
'Rosca Martelo (Halter)|H|0227',
'Rosca Martelo com Corda (Cabo)|P|0216',
'Rosca Scott (Máquina)|M|0236',
'Rosca Scott (Barra)|B|0239',
'Rosca Scott (Halter)|H|0237',
'Rosca Concentrada (Halter)|H|0220',
'Rosca Inclinada (Halter)|H|0230',
'Rosca Unilateral (Cabo)|P|0247',
'#Tríceps',
'Tríceps na Polia|P|0205||pushdown',
'Tríceps Corda (Cabo)|P|0206||pushdown',
'Tríceps na Polia Unilateral (Cabo)|P|0166|Extensão de Tríceps Unilateral (Cabo)|extensao de triceps unilateral',
'Extensão de Tríceps Acima da Cabeça (Cabo)|P|b:cable-overhead-triceps-extension||frances',
'Tríceps Francês (Halter)|H|0198',
'Tríceps Francês Unilateral (Halter)|H|0200',
'Tríceps Testa (Barra W)|B|b:skull-crushers',
'Tríceps Testa (Halter)|H|b:dumbbell-skull-crusher',
'Tríceps Coice (Halter)|H|0204||kickback',
'Tríceps no Banco|C|0162||mergulho',
'Tríceps (Máquina)|M|0210',
'Mergulho (Máquina)|M|0171',
'Supino Fechado (Barra)|B|0049',
'#Antebraço',
'Extensão de Punho Sentado (Barra)|B|b:reverse-wrist-curl|Extensão de Punho (Barra)|extensao de punho',
'Flexão de Punho (Barra)|B|b:wrist-curl||rosca punho',
'Flexão de Punho (Halter)|H|b:dumbbell-wrist-curl||rosca punho',
'Extensão de Punho (Halter)|H|b:dumbbell-reverse-wrist-curl',
'Rosca Inversa (Cabo)|P|b:reverse-curl|||O desenho mostra com barra. No cabo o movimento é o mesmo.',
'Rosca Inversa (Barra)|B|b:reverse-curl',
'Rolo de Punho|H|b:wrist-roller',
'Caminhada do Fazendeiro (Halter)|H|b:farmers-walk',
'#Abdômen',
'Abdominal|C|0291||crunch solo',
'Abdominal Declinado|C|0292',
'Abdominal Oblíquo|C|b:oblique-crunch',
'Abdominal Cruzado|C|0289||obliquo',
'Abdominal Bicicleta|C|0284',
'Abdominal (Máquina)|M|b:machine-abdominal-crunch',
'Abdominal na Polia (Cabo)|P|b:cable-crunch||corda',
'Abdominal Infra|C|b:reverse-crunch||reverso',
'Elevação de Joelhos (Deitado)|C|b:reverse-crunch|||O desenho mostra um exercício parecido, o abdominal infra.',
'Elevação de Pernas (Deitado)|C|0021||infra',
'Elevação de Joelhos na Barra|C|b:hanging-knee-raise||infra',
'Elevação de Pernas na Barra|C|b:hanging-leg-raise||infra',
'Prancha|C|h:plank||isometria',
'Prancha Lateral|C|0113||isometria obliquo',
'Rotação Russa|C|b:russian-twists||russian twist obliquo',
'Roda Abdominal|C|b:ab-wheel-rollout',
'Inclinação Lateral (Halter)|H|0294||obliquo',
'Escalador|C|b:mountain-climbers||mountain climber',
'#Cardio',
'Esteira|M|h:treadmill-incline-walk||caminhada',
'Corrida na Esteira|M|h:treadmill-run',
'Bicicleta Ergométrica|M|h:stationary-bike||bike',
'Elíptico|M|b:elliptical||transport',
'Escada|M|h:stair-climber',
'Remo Ergométrico|M|b:rowing-machine',
'Pular Corda|C|b:jump-rope',
'Polichinelo|C|b:jumping-jacks',
'Burpee|C|b:burpees'
];
var EQUIP={M:'Máquina',B:'Barra',H:'Halter ou anilha',P:'Polia',S:'Smith',E:'Elástico',C:'Peso do corpo'};
var FONTES=['ABaiMate/open-exercise-muscles@b04d1f9aceea9f954359dfc8c66d97e2e48a5736','hitmanrepo/open-exercise-illustrations@2786aefa4b36a08faeca8114e0d1eb0af3ef6732'];
var biblioteca=[],porNome={},GRUPOS=[];
function chaveEx(s){return semAcento(String(s)).replace(/[^a-z0-9]+/g,' ').trim()}
CATALOGO.forEach(function(l){
  if(l.charAt(0)==='#'){GRUPOS.push(l.slice(1));return}
  var p=l.split('|'),x={nome:p[0],grupo:GRUPOS[GRUPOS.length-1],eq:p[1],img:p[2],nota:p[5]||''};
  x.busca=chaveEx([x.nome,x.grupo,EQUIP[x.eq],p[3],p[4]].join(' '));biblioteca.push(x);porNome[chaveEx(x.nome)]=x;if(p[3])porNome[chaveEx(p[3])]=x;
});
function exDe(nome){return porNome[chaveEx(nome)]}
/** Endereços das duas poses: início e fim. */
function poses(x){
  if(/^\d/.test(x.img))return[1,2].map(function(i){return[0,'images/dual/ek_'+x.img+'_'+i+'.png']});
  return(x.img.charAt(0)==='h'?['hold']:['start','end']).map(function(f){return[1,'images/'+x.img.slice(2)+'/'+f+'.webp']});
}
/** Imagem com endereço reserva; sem internet, fica só a inicial do nome. */
function desenho(pose){
  var i=el('img'),t=0,f=FONTES[pose[0]];i.alt='';i.decoding='async';
  i.onerror=function(){if(t++)i.hidden=true;else i.src='https://cdn.jsdelivr.net/gh/'+f+'/'+pose[1]};
  i.src='https://raw.githubusercontent.com/'+f.replace('@','/')+'/'+pose[1];return i;
}
function icone(nome){
  var x=exDe(nome),b=el('button',undefined,'icone'+(x?/^\d/.test(x.img)?' claro':' escuro':'')),i;b.type='button';
  b.append(el('span',(nome||'?').charAt(0).toUpperCase()));
  if(!x){b.disabled=true;b.setAttribute('aria-hidden','true');return b}
  i=desenho(poses(x)[0]);i.loading='lazy';b.append(i);b.setAttribute('aria-label','Ver como fazer: '+nome);b.onclick=function(e){e.stopPropagation();demonstrar(nome)};return b;
}
function demonstrar(nome){
  var x=exDe(nome),v=$('visor'),ps=poses(x).map(desenho),q=el('div',undefined,'demo '+(/^\d/.test(x.img)?'claro':'escuro')),parado=matchMedia('(prefers-reduced-motion:reduce)').matches,k=0;
  var eu=visorAtual={demo:nome},topo=el('div',undefined,'linha'),meio=el('div',undefined,'meio'),pe=el('div',undefined,'demoPe');
  topo.append(el('b',nome),botao('Fechar',fecharVisor));q.append.apply(q,ps);if(parado)q.classList.add('lado');meio.append(q);
  pe.append(el('div',x.grupo+' · '+EQUIP[x.eq]));if(x.nota)pe.append(el('div',x.nota));
  v.setAttribute('aria-label','Como fazer: '+nome);v.replaceChildren(topo,meio,pe);v.hidden=false;topo.lastChild.focus();
  if(parado||ps.length<2)return;ps[1].style.opacity=0;
  var t=setInterval(function(){if(visorAtual!==eu){clearInterval(t);return}k=1-k;ps[1].style.opacity=k},1100);
}
/** Escolha na biblioteca. o: {titulo, varios, grupo}; acao recebe a lista de nomes. Volta para a tela de onde saiu. */
var bibEq='';
function abrirBiblioteca(o,acao){
  var c=$('biblioteca'),origem=aberta(),y=scrollY,grupo=o.grupo||'',marcados=[],usados={};
  Object.keys(dados.historico).concat(dados.nomes).forEach(function(n){usados[n]=1});
  // exercícios da pessoa que não estão no catálogo
  var proprios=Object.keys(usados).filter(function(n){return n&&!exDe(n)}).sort().map(function(n){return{nome:n,grupo:'',eq:'',busca:chaveEx(n)}});
  Object.keys(usados).forEach(function(n){var x=exDe(n);if(x)usados[x.nome]=1});
  var sair=function(ns){ver(origem);if(ns)acao(ns);scrollTo(0,y)};
  var volta=botao('← Voltar',function(){sair()});volta.style.width='auto';
  var q=el('input');q.type='search';q.placeholder='Buscar exercício';q.setAttribute('aria-label','Buscar exercício');
  var g=el('div',undefined,'grupos'),s=el('select'),l=el('div'),pe=el('div',undefined,'escolha-fotos');s.setAttribute('aria-label','Equipamento');s.append(new Option('Todos os equipamentos',''));
  Object.keys(EQUIP).forEach(function(k){s.append(new Option(EQUIP[k],k))});s.value=bibEq;s.onchange=function(){bibEq=s.value;lista()};q.oninput=lista;
  [['','Todos'],['*','Já usei']].concat(GRUPOS.map(function(x){return[x,x]})).forEach(function(x){
    var b=botao(x[1],function(){grupo=x[0];chips();lista()});b.dataset.g=x[0];g.append(b)});
  function chips(){[].forEach.call(g.children,function(b){b.setAttribute('aria-pressed',b.dataset.g===grupo)})}
  function rodape(){pe.hidden=!marcados.length;pe.replaceChildren(botao('Adicionar '+marcados.length+(marcados.length>1?' exercícios':' exercício'),function(){sair(marcados)},'principal'))}
  function item(x){
    var k=el('div',undefined,'exItem'),b=el('button',undefined,'exNome');b.type='button';b.append(el('b',x.nome));
    b.append(el('span',[x.grupo,EQUIP[x.eq],usados[x.nome]?'já usei':''].filter(Boolean).join(' · '),'suave'));
    b.onclick=function(){if(!o.varios){sair([x.nome]);return}var i=marcados.indexOf(x.nome);if(i<0)marcados.push(x.nome);else marcados.splice(i,1);k.classList.toggle('sim',i<0);b.setAttribute('aria-pressed',i<0);rodape()};
    if(o.varios){var m=marcados.indexOf(x.nome)>=0;b.setAttribute('aria-pressed',m);k.classList.toggle('sim',m)}
    k.append(icone(x.nome),b);return k;
  }
  function lista(){
    var ps=chaveEx(q.value).split(' ').filter(Boolean),ant='';
    var r=biblioteca.concat(proprios).filter(function(x){return(!grupo||(grupo==='*'?usados[x.nome]:x.grupo===grupo))&&(!bibEq||x.eq===bibEq)&&ps.every(function(p){return x.busca.indexOf(p)>=0})});
    l.replaceChildren(el('p',r.length?r.length+(r.length>1?' exercícios':' exercício'):'Nenhum exercício com esses filtros.','suave'));
    r.forEach(function(x){if(!grupo&&(x.grupo||'Outros que você já usou')!==ant){ant=x.grupo||'Outros que você já usou';l.append(el('h2',ant))}l.append(item(x))});
    var livre=q.value.trim();
    if(livre&&!r.some(function(x){return chaveEx(x.nome)===chaveEx(livre)}))l.append(botao('Usar “'+livre+'” (sem desenho)',function(){sair(o.varios?marcados.concat(livre):[livre])}));
  }
  var cred=el('p',undefined,'suave'),li=function(t,u){var a=el('a',t);a.href=u;a.target='_blank';a.rel='noopener';a.style.color='var(--cor)';return a};
  cred.append('Os desenhos são só uma referência; siga a orientação de quem acompanha seu treino. Ilustrações: ',li('Everkinetic','https://github.com/everkinetic/data'),' via ',li('open-exercise-muscles','https://github.com/ABaiMate/open-exercise-muscles'),' (',li('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br'),') e ',li('open-exercise-illustrations','https://github.com/hitmanrepo/open-exercise-illustrations'),' (CC0).');
  c.replaceChildren(volta,el('h1',o.titulo),q,g,s,l,cred,pe);chips();rodape();lista();ver('biblioteca');
}

// ---------- Exames ----------
var exames=null,imagens=[],exFiltro={q:'',g:'',s:''};
function dataEx(d){return new Date(d+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'})}
function valEx(r){return(typeof r.res==='number'?n(r.res,4):r.res)+(r.uni?' '+r.uni:'')}
function refEx(r){return r.min!==''&&r.max!==''?n(r.min,4)+' a '+n(r.max,4):r.min!==''?'mínimo '+n(r.min,4):r.max!==''?'até '+n(r.max,4):''}
/** LDL e não-HDL não têm limite único: o laudo traz uma meta para cada risco cardiovascular (baixo, intermediário, alto, muito alto). */
var METAS={'LDL':[130,100,70,50],'Colesterol não-HDL':[160,130,100,80]};
function temMeta(r){return!!METAS[r.exame]&&r.uni==='mg/dL'&&typeof r.res==='number'&&!refEx(r)}
function foraEx(r){return r.sit==='Acima'||r.sit==='Abaixo'||r.sit==='Alterado'}
function sitEx(r){return el('span',r.sit==='Acima'?'▲ Acima':r.sit==='Abaixo'?'▼ Abaixo':r.sit==='Alterado'?'! Alterado':r.sit==='Dentro'?'Dentro':temMeta(r)?'Meta conforme o risco':r.sit||'',foraEx(r)?'fora':'suave')}
function semAcento(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function carregarExames(depois,falhou){
  if(!exames)$('exames').textContent='Carregando…';
  google.script.run.withSuccessHandler(function(r){
    exames=r;$('nomesEx').replaceChildren();$('gruposEx').replaceChildren();var v={},g={};
    r.forEach(function(x){if(!v[x.exame]){v[x.exame]=1;$('nomesEx').append(new Option(x.exame))}if(!g[x.grupo]){g[x.grupo]=1;$('gruposEx').append(new Option(x.grupo))}});
    telaExames();mostraSinc();if(depois)depois();
    google.script.run.withSuccessHandler(function(x){imagens=x;mostraSinc();if(!$('exames').hidden&&(exVista==='ultimo'||exVista==='img')){var y=scrollY;telaExames();scrollTo(0,y)}}).withFailureHandler(function(e){recado('Os exames de imagem não carregaram: '+e.message)}).telaImagens();
  }).withFailureHandler(function(e){if(!exames)$('exames').textContent='Não foi possível carregar: '+e.message;else if(!falhou)recado('Não foi possível atualizar os exames: '+e.message);if(falhou)falhou(e)}).telaExames();
}
var exVista='ultimo',exData='',MENOS='\u2212';
function sinal(v,c){return(v>0?'+':v<0?MENOS:'')+n(Math.abs(v),c)}
function anteriorEx(r){return exames.filter(function(x){return x.exame===r.exame&&x.data<r.data&&(x.uni===r.uni||typeof x.res!=='number'||typeof r.res!=='number')})[0]}
/** Diferença para a medição anterior do mesmo exame, na mesma unidade. */
function variacao(r){
  var a=anteriorEx(r);if(!a)return exames.some(function(x){return x.exame===r.exame&&x.data<r.data})?'A medição anterior usa outra unidade':'Primeira medição';
  var quando=new Date(a.data+'T12:00').toLocaleDateString('pt-BR',{month:'2-digit',year:'numeric'});
  if(typeof r.res!=='number'||typeof a.res!=='number')return'Antes: '+valEx(a)+' ('+quando+')';
  var d=Number((r.res-a.res).toPrecision(10));if(!d)return'Igual a '+quando;
  var pc=r.uni&&r.uni!=='%'&&a.res>0?' ('+sinal(d/a.res*100,Math.abs(d/a.res)<.1?1:0)+'%)':'';
  return sinal(d,3)+(r.uni==='%'?' ponto'+(Math.abs(d)<2?'':'s'):'')+pc+' desde '+quando;
}
/** Régua: a parte sombreada é a referência do laudo; o ponto é o resultado. */
function regua(pai,r){
  if(typeof r.res!=='number'||!refEx(r))return;
  var W=150,a,b,v=r.res,m=r.min,M=r.max;
  if(m!==''&&M!==''){var f=(M-m)*.35;a=m-f;b=M+f}else if(M!==''){a=Math.min(0,v);b=M*1.35}else{a=m*.6;b=Math.max(m*1.6,v*1.1)}
  var x=function(k){return 7+Math.max(0,Math.min(1,(k-a)/(b-a)))*(W-14)},s=svg('svg',{viewBox:'0 0 '+W+' 34','aria-hidden':'true'},pai);
  svg('rect',{x:0,y:7,width:W,height:8,rx:4,fill:'var(--linha)'},s);
  var x1=m===''?0:x(m),x2=M===''?W:x(M);svg('rect',{x:x1,y:7,width:Math.max(2,x2-x1),height:8,rx:m===''||M===''?4:0,fill:'var(--barra)'},s);
  if(m!=='')svg('text',{x:x1,y:30,'text-anchor':x1<25?'start':'middle'},s).textContent=n(m,3);
  if(M!=='')svg('text',{x:x2,y:30,'text-anchor':x2>W-25?'end':'middle'},s).textContent=n(M,3);
  svg('circle',{cx:x(v),cy:11,r:6,fill:foraEx(r)?'var(--alerta)':'var(--cor)',stroke:'var(--cartao)','stroke-width':2},s);
}
function marcador(r){
  var b=el('button',undefined,'marcador'),v=el('span',undefined,'valor');b.append(el('span',r.exame));
  v.append(typeof r.res==='number'?n(r.res,4):r.res);if(r.uni)v.append(' ',el('small',r.uni));b.append(v);
  if(foraEx(r))b.append(sitEx(r));regua(b,r);b.append(el('span',variacao(r),'suave'));
  b.onclick=function(){rolagem=scrollY;abrirExame(r.exame)};return b;
}
function grade(pai,rs){var g=el('div',undefined,'grade');rs.forEach(function(r){g.append(marcador(r))});pai.append(g)}
function contaEx(rs){var f=rs.filter(foraEx).length,d=rs.filter(function(r){return r.sit==='Dentro'}).length;return{fora:f,dentro:d,sem:rs.length-f-d}}
/** Uma coleta inteira, com o que está fora da referência em primeiro lugar. */
function coleta(c,dia){
  var rs=exames.filter(function(r){return r.data===dia}),k=contaEx(rs),links={},g=el('div',undefined,'numeros'),fora=rs.filter(foraEx),grupos=[];
  numero(g,n(k.dentro),'dentro da referência');numero(g,n(k.fora),'fora da referência');numero(g,n(k.sem),'sem comparação');c.append(g);
  if(fora.length){c.append(el('h2','Fora da referência'));grade(c,fora)}
  rs.forEach(function(r){if(grupos.indexOf(r.grupo)<0)grupos.push(r.grupo);if(/^https:\/\//.test(r.link))links[r.link]=r.laudo||'laudo'});
  grupos.forEach(function(x){
    var q=rs.filter(function(r){return r.grupo===x&&!foraEx(r)});if(!q.length)return;
    var d=el('details',undefined,'grupo'),s=el('summary',x+' ');d.open=true;s.append(el('span','('+q.length+')','suave'));d.append(s);grade(d,q);c.append(d);
  });
  Object.keys(links).forEach(function(l,i,t){var a=botaoLaudo(t.length>1?'Ver laudo '+(i+1)+' desta data':'Ver o laudo desta data',l);a.style.marginTop=i?'8px':'20px';c.append(a)});
}
function telaExames(){
  var c=$('exames'),dias=[],sub=el('div',undefined,'sub');exames.forEach(function(r){if(dias.indexOf(r.data)<0)dias.push(r.data)});
  [['ultimo','Último'],['hist','Histórico'],['evol','Variação'],['img','Imagem']].forEach(function(v){var b=botao(v[1],function(){exVista=v[0];exData='';telaExames();scrollTo(0,0)});b.setAttribute('aria-pressed',exVista===v[0]);sub.append(b)});
  c.replaceChildren(sub);
  if(exVista==='img'){listaImagens(c);var im=botao('Importar laudo',importar,'principal');im.style.marginTop='20px';c.append(im);return}
  if(!dias.length)c.append(el('p','Ainda não há exames. Adicione o primeiro resultado.','suave'));
  else if(exVista==='evol')evolucao(c);
  else if(exVista==='hist'&&!exData)historicoEx(c,dias);
  else{
    if(exVista==='hist'){var v=botao('← Histórico',function(){exData='';telaExames();scrollTo(0,0)});v.style.width='auto';c.append(v)}
    var dia=exVista==='hist'?exData:dias[0];c.append(el('h1',exVista==='hist'?'Exame':'Último exame'),el('div',dataEx(dia),'suave'));coleta(c,dia);if(exVista==='ultimo')consideracoes(c);
  }
  var im=botao('Importar laudo',importar,'principal'),add=botao('+ Digitar um resultado',novoExame);im.style.marginTop='20px';add.style.marginTop='8px';
  c.append(im,add,el('p','A situação compara o resultado com a referência escrita no próprio laudo. Quem interpreta é o médico.','suave'));
}
// ---------- Considerações automáticas ----------
// Regras fixas sobre a medição mais recente de cada exame. Não é diagnóstico e nada sai do app.
var SOBRE={
  'Filtração glomerular':'Estima o quanto os rins filtram. É lida junto com a creatinina e o exame de urina.',
  'Creatinina':'Ajuda a avaliar os rins. Massa muscular e treino intenso também influenciam.',
  'Ureia':'Ligada aos rins, à hidratação e à quantidade de proteína na alimentação.',
  'Ácido úrico':'Quando fica alto, pode estar ligado a gota e a pedras nos rins.',
  'HOMA Beta':'É um cálculo feito com a glicose e a insulina em jejum. Sozinho, diz pouco.',
  'HOMA IR':'É um cálculo feito com a glicose e a insulina em jejum, usado para estimar resistência à insulina.',
  'Glicose':'Depende do jejum. É lida junto com a hemoglobina glicada.',
  'Hemoglobina glicada':'Mostra a média da glicose nos últimos 2 a 3 meses.',
  'Colesterol total':'É lido junto com HDL, LDL e o risco cardiovascular de cada pessoa.',
  'LDL':'A meta depende do risco cardiovascular de cada pessoa; quem define é o médico.',
  'HDL':'É o colesterol que se costuma querer mais alto.',
  'Triglicerídeos':'Variam com o jejum, o álcool e a alimentação dos dias anteriores.',
  'Vitamina D':'Vem principalmente do sol. A reposição deve ser indicada por médico.',
  'Vitamina B12':'Importante para o sangue e os nervos.',
  'Ferritina':'Mostra a reserva de ferro. Também sobe em inflamações.',
  'TSH':'Principal exame para acompanhar a tireoide.',
  'TGO (AST)':'Ligada ao fígado e aos músculos; treino intenso na véspera pode alterar.',
  'TGP (ALT)':'Ligada principalmente ao fígado; treino intenso na véspera pode alterar.',
  'Densidade da urina':'Varia com a hidratação do dia.',
  'Hemoglobina na urina':'Pode ter várias causas, inclusive esforço físico na véspera. Vale mostrar ao médico.',
  'Hemácias na urina':'Pode ter várias causas, inclusive esforço físico na véspera. Vale mostrar ao médico.',
  'Cistina (24h)':'Usada na investigação de pedras nos rins.',
  'Citrato (24h)':'Usado na investigação de pedras nos rins, em que costuma preocupar mais quando está baixo.',
  'Cálcio (24h)':'Usado na investigação de pedras nos rins.',
  'Creatinina (24h)':'Também serve para conferir a coleta: juntar urina por mais de 24 horas aumenta este e os outros resultados do dia. Massa muscular e consumo de carne também influenciam.',
  'Fósforo (24h)':'Acompanha a alimentação, principalmente proteínas e laticínios.'
};
function mesesEntre(a,b){var x=new Date(a+'T12:00'),y=new Date(b+'T12:00');return(y.getFullYear()-x.getFullYear())*12+y.getMonth()-x.getMonth()-(y.getDate()<x.getDate()?1:0)}
function prazo(m){var a=Math.floor(m/12),r=m%12,p=[];if(a)p.push(a+(a>1?' anos':' ano'));if(r)p.push(r+(r>1?' meses':' mês'));return p.join(' e ')||'menos de 1 mês'}
/** O resultado com a referência do laudo; se ele não traz, usa a do laudo anterior na mesma unidade. */
function comReferencia(r){
  if(refEx(r)||foraEx(r)||typeof r.res!=='number'||temMeta(r))return r;
  var a=exames.filter(function(x){return x.exame===r.exame&&x.data<r.data&&x.uni===r.uni&&refEx(x)})[0];if(!a)return r;
  var o={};for(var k in r)o[k]=r[k];o.min=a.min;o.max=a.max;o.refDe=a.data;
  o.sit=a.min!==''&&r.res<a.min?'Abaixo':a.max!==''&&r.res>a.max?'Acima':'Dentro';return o;
}
function pertoDoLimite(r){
  if(typeof r.res!=='number'||r.sit!=='Dentro')return'';
  var m=r.min===''||r.min<=0?'':r.min,M=r.max,f=m!==''&&M!==''?(M-m)*.1:(M!==''?M:m)*.05;
  return M!==''&&M-r.res<=f?'máximo':m!==''&&r.res-m<=f?'mínimo':'';
}
function mudanca(r){var a=anteriorEx(r);return a&&typeof a.res==='number'&&typeof r.res==='number'&&a.res>0?(r.res-a.res)/a.res:0}
function analisar(){
  var visto={},R={base:'',total:0,dentro:0,sem:0,fora:[],voltou:[],perto:[],mudou:[]};if(!exames.length)return R;R.base=exames[0].data;
  exames.forEach(function(x){
    if(visto[x.exame])return;visto[x.exame]=1;
    if(mesesEntre(x.data,R.base)>24)return; // medições antigas demais não entram
    var r=comReferencia(x),a=anteriorEx(x);a=a&&comReferencia(a);R.total++;
    if(foraEx(r)){R.fora.push(r);return}
    if(r.sit==='Dentro')R.dentro++;else R.sem++;
    if(a&&foraEx(a)&&(r.sit==='Dentro'||typeof r.res!=='number'))R.voltou.push(r);
    else if(pertoDoLimite(r))R.perto.push(r);
    else if(Math.abs(mudanca(r))>=.25&&r.grupo!=='Urina'&&!/%/.test(r.uni))R.mudou.push(r);
  });
  R.mudou.sort(function(a,b){return Math.abs(mudanca(b))-Math.abs(mudanca(a))});
  return R;
}
function consideracoes(c){
  var R=analisar(),k=el('div',undefined,'cartao consid'),hoje=new Date(),iso=hoje.getFullYear()+'-'+dois(hoje.getMonth()+1)+'-'+dois(hoje.getDate()),m=mesesEntre(R.base,iso);
  c.append(el('h2','Considerações'));
  k.append(el('p','Pela medição mais recente de cada exame, nos 2 anos até '+dataEx(R.base)+': '+R.total+' exames, '+R.dentro+' dentro da referência, '+R.fora.length+' fora e '+R.sem+' sem comparação.'));
  function bloco(titulo,rs,texto,max){
    if(!rs.length)return;k.append(el('h3',titulo));var ul=el('ul'),resto=rs.slice(max);
    rs.slice(0,max).forEach(function(r){
      var li=el('li'),b=botao(r.exame,function(){rolagem=scrollY;abrirExame(r.exame)},'nomeEx');
      li.append(b,': '+valEx(r)+texto(r)+(r.data===R.base?'':' Medido em '+dataEx(r.data)+'.')+(r.refDe?' O laudo não traz referência; usei a de '+dataEx(r.refDe)+'.':''));
      if(SOBRE[r.exame]&&rs!==R.voltou)li.append(el('div',SOBRE[r.exame],'suave'));ul.append(li);
    });
    k.append(ul);if(resto.length)k.append(el('p','E também: '+resto.map(function(r){return r.exame}).join(', ')+'.','suave'));
  }
  bloco('Vale conversar com o médico',R.fora,function(r){
    var a=anteriorEx(r);a=a&&comReferencia(a);
    return(refEx(r)?', '+r.sit.toLowerCase()+' da referência ('+refEx(r)+').':', '+r.sit.toLowerCase()+'.')+(a&&foraEx(a)?' Já estava fora na medição anterior.':a&&a.sit==='Dentro'?' Na medição anterior estava dentro.':'');
  },12);
  bloco('Melhoraram: antes estavam fora',R.voltou,function(r){return'. '+variacao(r)+'.'},8);
  bloco('Dentro, mas perto do limite',R.perto,function(r){return', perto do '+pertoDoLimite(r)+' ('+refEx(r)+').'},6);
  bloco('Dentro, mas mudaram bastante',R.mudou,function(r){return'. '+variacao(r)+'.'},5);
  if(!R.fora.length&&R.dentro)k.append(el('p','Nenhum resultado recente está fora da referência.'));
  consideracoesImagem(k);
  if(m>=12)k.append(el('h3','Tempo desde o último exame'),el('p','A última coleta foi há '+prazo(m)+'. Pergunte ao médico se já é hora de repetir.'));
  k.append(el('p','Texto automático: compara números com a referência dos laudos e resume o que os laudos de imagem concluem. Não considera sintomas, remédios nem histórico e não substitui a consulta.','suave'));
  c.append(k);
}
// ---------- Exames de imagem ----------
var CONVERSAR='Ponto a conversar',NORMAL='Sem alterações';
function nomeImg(r){return r.exame+(r.regiao?' · '+r.regiao:'')}
/** Só o exame mais recente de cada região. */
function imagensAtuais(){var v={};return imagens.filter(function(r){var k=r.regiao||r.exame;if(v[k])return false;return v[k]=true})}
function consideracoesImagem(k){
  var a=imagensAtuais(),p=a.filter(function(r){return r.sit===CONVERSAR}),b=a.filter(function(r){return r.sit===NORMAL});
  if(!p.length&&!b.length)return;k.append(el('h3','Exames de imagem'));
  if(p.length){var ul=el('ul');p.forEach(function(r){var li=el('li');li.append(botao(nomeImg(r),function(){rolagem=scrollY;abrirImagem(r)},'nomeEx'),' ('+dataEx(r.data)+'): '+r.simples);ul.append(li)});k.append(ul)}
  if(b.length)k.append(el('p','Sem alterações no laudo mais recente: '+b.map(function(r){return nomeImg(r)+' ('+r.data.slice(0,4)+')'}).join(', ')+'.','suave'));
}
function listaImagens(c){
  c.append(el('h1','Exames de imagem'));if(!imagens.length){c.append(el('p','Nenhum exame de imagem registrado.','suave'));return}
  c.append(el('p','Toque para ver o que diz o laudo e as imagens.','suave'));var ano='';
  imagens.forEach(function(r){
    if(r.data.slice(0,4)!==ano){ano=r.data.slice(0,4);c.append(el('h2',ano))}
    var b=el('button',undefined,'treino exame'),e=el('span');
    e.append(el('b',nomeImg(r)),el('span',dataEx(r.data)+(r.pasta?' · com imagens':''),'suave'));b.append(e,el('span',r.sit,r.sit===CONVERSAR?'fora':'suave'));
    b.onclick=function(){rolagem=scrollY;abrirImagem(r)};c.append(b);
  });
  c.append(el('p','Resumo do que o laudo diz. O app não interpreta as imagens; quem interpreta é o médico.','suave'));
}
var vezImg=0;
function abrirImagem(r){
  var c=$('exame'),vez=++vezImg,v=botao('← Voltar',function(){vezImg++;ver('exames');scrollTo(0,rolagem)}),id=(r.link.match(/[-\w]{25,}/)||[''])[0];ver('exame');v.style.width='auto';
  function vale(){return vez===vezImg&&!c.hidden}
  c.replaceChildren(v,el('h1',nomeImg(r)),el('div',dataEx(r.data),'suave'));
  if(r.sit)c.append(el('p',r.sit,r.sit===CONVERSAR?'fora':'suave'));
  if(r.simples)c.append(el('h2','Em palavras simples'),el('p',r.simples));
  if(r.conclusao)c.append(el('h2','O que diz o laudo'),el('p',r.conclusao));
  if(r.pasta){
    var cx=el('div'),g=el('div',undefined,'fotos'),espera=el('p','Carregando imagens…','suave');cx.append(el('h2','Imagens'),g,espera);c.append(cx);
    google.script.run.withSuccessHandler(function(fs){if(!vale())return;if(!fs.length){espera.textContent='A pasta não tem imagens.';return}espera.remove();
      fs.forEach(function(f,i){f.rotulo='Imagem '+(i+1)});miniaturas(cx,g,fs,null,vale)}).withFailureHandler(function(e){if(vale())espera.textContent='As imagens não carregaram: '+e.message}).telaPasta(r.pasta);
  }
  if(id&&/\.pdf$/i.test(r.laudo)){
    var px=el('div'),ab=botao('Ver as folhas do laudo aqui',function(){
      ab.disabled=true;ab.textContent='Abrindo o laudo…';
      abrirPdf(id).then(function(d){
        if(!vale())return;var pg=el('div',undefined,'fotos'),fs=[];for(var i=1;i<=d.numPages;i++)fs.push(folhaPdf(d,i,id));
        px.replaceChildren(el('h2','Folhas do laudo'),pg);miniaturas(px,pg,fs,null,vale);
      }).catch(function(e){ab.disabled=false;ab.textContent='Tentar de novo';recado('O laudo não abriu aqui: '+(e.message||e)+' Use "Abrir laudo no Drive".')});
    });ab.style.marginTop='16px';px.append(ab);c.append(px);
  }
  [['Abrir laudo no Drive',r.link],['CD com todas as imagens',r.cd]].forEach(function(x){if(!/^https:\/\//.test(x[1]))return;var a=el('a',x[0],'link');a.href=x[1];a.target='_blank';a.rel='noopener';a.style.marginRight='16px';c.append(a)});
  if(/^https:/.test(r.cd))c.append(el('p','O CD só abre no computador.','suave'));
}
/** O leitor de PDF só é baixado quando alguém abre um laudo. O laudo é lido no próprio aparelho. */
var PDFJS='https://unpkg.com/pdfjs-dist@3.11.174/build/',leitor=null;
function lerPdf(){
  return leitor=leitor||new Promise(function(ok,no){
    var s=el('script');s.src=PDFJS+'pdf.min.js';s.integrity='sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e';s.crossOrigin='anonymous';
    s.onload=function(){pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(pdfjsLib)};
    s.onerror=function(){leitor=null;s.remove();no(new Error('sem internet.'))};document.head.append(s);
  });
}
function abrirPdf(id){
  return Promise.all([lerPdf(),new Promise(function(ok,no){google.script.run.withSuccessHandler(ok).withFailureHandler(no).telaLaudo(id)})]).then(function(x){
    var t=atob(x[1]),b=new Uint8Array(t.length);for(var i=0;i<t.length;i++)b[i]=t.charCodeAt(i);
    return x[0].getDocument({data:b,isEvalSupported:false}).promise;
  });
}
function folhaPdf(d,i,id){
  return{id:id,rotulo:'Folha '+i,folha:function(grande){return d.getPage(i).then(function(p){
    var v=p.getViewport({scale:1}),k=el('canvas');v=p.getViewport({scale:(grande?1800:320)/Math.max(v.width,v.height)});k.width=v.width;k.height=v.height;
    return p.render({canvasContext:k.getContext('2d'),viewport:v}).promise.then(function(){return k.toDataURL('image/jpeg',.88)});
  })}};
}
/** De que material foi o resultado: sangue, urina, urina de 24 horas, fezes ou garganta. */
var TIPOS_EX=['Sangue','Urina','Urina de 24 horas','Fezes','Garganta','Outros'],exAberto={};
function tipoEx(r){
  var x=semAcento(r.grupo+' '+r.exame);
  return/fezes|coprocultura|sangue oculto/.test(x)?'Fezes':/urina 24|\(24h\)/.test(x)?'Urina de 24 horas':/urina|urocultura/.test(x)?'Urina':/garganta|orofaringe/.test(x)?'Garganta':!r.grupo||r.grupo==='Outros'||r.grupo==='Culturas'?'Outros':'Sangue';
}
/** Análises de um tipo naquele dia, separadas por grupo. Tocar em uma mostra a referência dela logo abaixo, uma por vez. */
var anAberta='';
function analisesEx(c,rs){
  var gs=[],todas=[];rs.forEach(function(r){if(gs.indexOf(r.grupo)<0)gs.push(r.grupo)});
  gs.forEach(function(g){
    if(gs.length>1)c.append(el('h3',g));
    rs.forEach(function(r){if(r.grupo!==g)return;
      var ch=r.data+'|'+r.exame,b=botao('',function(){anAberta=anAberta===ch?'':ch;todas.forEach(function(f){f()})},'analise'),q=el('div'),
        v=el('span',(r.sit==='Acima'?'▲ ':r.sit==='Abaixo'?'▼ ':r.sit==='Alterado'?'! ':'')+valEx(r),foraEx(r)?'fora':'');
      function mostra(){var a=anAberta===ch;b.setAttribute('aria-expanded',a);q.replaceChildren();if(a)referenciaEx(q,r)}
      b.append(el('span',r.exame),v);if(foraEx(r))b.setAttribute('aria-label',r.exame+', '+valEx(r)+', '+r.sit.toLowerCase());
      todas.push(mostra);mostra();c.append(b,q)});
  });
}
/** Referência do laudo, posição do resultado, o que mudou e para que serve o exame. */
function referenciaEx(c,r0){
  var r=comReferencia(r0),k=el('div',undefined,'refEx'),u=r.uni?' '+r.uni:'';
  function linha(a,b,cl){var l=el('div',undefined,'serie');l.append(el('span',a),el('b',b,cl||''));k.append(l)}
  if(temMeta(r)){
    k.append(el('p','O laudo não dá um limite único. A meta depende do risco cardiovascular, que o médico define:','suave'));
    ['Baixo','Intermediário','Alto','Muito alto'].forEach(function(x,i){linha('Risco '+x.toLowerCase(),'abaixo de '+METAS[r.exame][i]+u)});
  }else if(refEx(r)){
    regua(k,r);linha('Referência',(r.min!==''&&r.max!==''?'de ':'')+refEx(r)+u);
    linha('Situação',r.sit==='Dentro'?'Dentro da referência':r.sit==='Acima'?'▲ Acima da referência':r.sit==='Abaixo'?'▼ Abaixo da referência':r.sit||'–',foraEx(r)?'fora':'');
    if(r.refDe)k.append(el('p','Este laudo não traz referência; usei a do laudo de '+dataEx(r.refDe)+'.','suave'));
  }else{
    if(foraEx(r))linha('Situação',r.sit,'fora');
    k.append(el('p','Não há referência registrada para este resultado.','suave'));
  }
  k.append(el('p',variacao(r0),'suave'));if(SOBRE[r.exame])k.append(el('p',SOBRE[r.exame]));
  k.append(botao('Ver a evolução →',function(){rolagem=scrollY;abrirExame(r.exame)}));
  if(/^https:\/\//.test(r0.link)){var bl=botaoLaudo('Conferir no laudo',r0.link,r0);bl.style.marginTop='8px';k.append(bl)}
  c.append(k);
}
function historicoEx(c,dias){
  c.append(el('h1','Histórico'),el('p','Toque no tipo para ver as análises e, em cada uma, a referência. Na data, abre o exame inteiro.','suave'));var ano='';
  dias.forEach(function(d,i){
    if(d.slice(0,4)!==ano){ano=d.slice(0,4);c.append(el('h2',ano))}
    var rs=exames.filter(function(r){return r.data===d}),k=contaEx(rs),q=el('div',undefined,'cartao coletaEx'),b=el('button',undefined,'exame'),e=el('span'),f=el('span',k.fora?k.fora+' fora':k.dentro?'Nenhum fora':'',k.fora?'fora':'suave');
    e.append(el('b',dataEx(d)+(i?'':' (último)')),el('span',rs.length+(rs.length===1?' resultado':' resultados'),'suave'));b.append(e,f);
    b.onclick=function(){exData=d;telaExames();scrollTo(0,0)};
    var tp=el('div',undefined,'tiposEx'),l=el('div');
    function mostra(){
      l.replaceChildren();[].forEach.call(tp.children,function(x){x.setAttribute('aria-expanded',x.dataset.t===exAberto[d])});
      if(exAberto[d])analisesEx(l,rs.filter(function(r){return tipoEx(r)===exAberto[d]}));
    }
    TIPOS_EX.forEach(function(t){var n=rs.filter(function(r){return tipoEx(r)===t}).length;if(!n)return;
      var x=botao(t+' ',function(){exAberto[d]=exAberto[d]===t?'':t;mostra()});x.dataset.t=t;x.append(el('span',n,'suave'));tp.append(x)});
    q.append(b,tp,l);mostra();c.append(q);
  });
}
function serieEx(nomeEx){
  var num=exames.filter(function(r){return r.exame===nomeEx&&typeof r.res==='number'});
  return num.filter(function(r){return r.uni===num[0].uni}).reverse();
}
function faisca(pai,pts){
  var s=svg('svg',{viewBox:'0 0 76 32',width:76,height:32,'aria-hidden':'true'},pai);if(pts.length<2)return;
  var vs=pts.map(function(p){return p.res}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),t0=+new Date(pts[0].data),t1=+new Date(pts[pts.length-1].data);
  var xy=pts.map(function(p,i){return[5+(t1>t0?(new Date(p.data)-t0)/(t1-t0):i/(pts.length-1))*66,hi>lo?27-(p.res-lo)/(hi-lo)*22:16]}),u=xy[xy.length-1];
  svg('polyline',{points:xy.join(' '),fill:'none',stroke:'var(--cor)','stroke-width':2,'stroke-linejoin':'round'},s);
  svg('circle',{cx:u[0],cy:u[1],r:4,fill:foraEx(pts[pts.length-1])?'var(--alerta)':'var(--cor)'},s);
}
function evolucao(c){
  var f=el('div',undefined,'filtros'),q=el('input'),g=el('select'),s=el('select'),lista=el('div'),grupos={};
  exames.forEach(function(r){grupos[r.grupo]=1});
  q.type='search';q.placeholder='Buscar exame';q.setAttribute('aria-label','Buscar exame');q.value=exFiltro.q;
  g.setAttribute('aria-label','Grupo');g.append(new Option('Todos os grupos',''));Object.keys(grupos).forEach(function(x){g.append(new Option(x,x))});g.value=exFiltro.g;
  if(g.selectedIndex<0)g.value='';
  s.setAttribute('aria-label','Situação');s.append(new Option('Situação: todas',''),new Option('Fora da referência','f'));s.value=exFiltro.s;
  f.append(q,g,s);lista.style.marginTop='16px';
  c.append(el('h1','Variação dos exames'),f,el('p','Última medição de cada exame, comparada com a anterior. Toque para ver o gráfico.','suave'),lista);
  function mostrar(){
    exFiltro={q:q.value,g:g.value,s:s.value};lista.replaceChildren();var visto={},atual='',t=semAcento(q.value.trim()),ult=[],ordem=Object.keys(grupos);
    exames.forEach(function(r){if(!visto[r.exame]){visto[r.exame]=1;ult.push(r)}});
    ult=ult.filter(function(r){return(!g.value||r.grupo===g.value)&&(!s.value||foraEx(r))&&(!t||semAcento(r.exame).indexOf(t)>=0)});
    ult.sort(function(a,b){return ordem.indexOf(a.grupo)-ordem.indexOf(b.grupo)});
    if(!ult.length)lista.append(el('p','Nenhum exame com esses filtros.','suave'));
    ult.forEach(function(r){
      if(r.grupo!==atual){atual=r.grupo;lista.append(el('h2',atual))}
      var b=el('button',undefined,'treino evol'),e=el('span'),d=el('span');
      e.append(el('b',r.exame),el('span',variacao(r),'suave'));b.append(e);
      faisca(b,typeof r.res==='number'?serieEx(r.exame):[]);d.append(el('b',valEx(r)),sitEx(r));b.append(d);
      b.onclick=function(){rolagem=scrollY;abrirExame(r.exame)};lista.append(b);
    });
  }
  q.oninput=g.onchange=s.onchange=mostrar;mostrar();
}
/** Abre o laudo dentro do app. Com um resultado, vai direto à folha dele e mostra o valor guardado, para comparar. */
var laudoLido={},vezLaudo=0;
function botaoLaudo(texto,link,r){
  var id=(link.match(/[-\w]{25,}/)||[''])[0],b=botao(texto,function(){
    var vez=++vezLaudo,onde=aberta();b.disabled=true;b.textContent='Abrindo…';
    function volta(){b.disabled=false;b.textContent=texto}
    (laudoLido.id===id?Promise.resolve(laudoLido.doc):abrirPdf(id).then(function(d){laudoLido={id:id,doc:d};return d})).then(function(d){
      return(r?folhaDoExame(d,r):Promise.resolve(1)).then(function(f){
        volta();if(vez!==vezLaudo||aberta()!==onde||visorAtual||!b.isConnected)return;
        var fs=[];for(var i=1;i<=d.numPages;i++)fs.push(folhaPdf(d,i,id));
        if(r)fs.nota='No app: '+r.exame+' '+valEx(r)+(refEx(r)?' · referência '+refEx(r):'')+' · '+dataEx(r.data)+(f?'':'. Não achei a folha sozinho: procure nas '+d.numPages+' folhas.');
        visor(fs,(f||1)-1,null);marcarNivel();
      });
    }).catch(function(e){volta();recado('O arquivo não abriu aqui: '+(e.message||e)+' Use "Abrir no Drive".');
      if(!b.nextSibling||b.nextSibling.className!=='link'){var a=el('a','Abrir no Drive','link');a.href=link;a.target='_blank';a.rel='noopener';a.style.marginTop='0';b.after(a)}});
  });
  if(r)b.className='confere';return b;
}
/** Número da folha onde está o resultado; 0 se não achar. Primeiro procura exame e valor juntos, depois só o nome. */
function folhaDoExame(d,r){
  var ps=[],fila=Promise.resolve(),sexo=lembrar('saude_sexo')||'h';
  for(var i=1;i<=d.numPages;i++)(function(i){fila=fila.then(function(){return linhasPdf(d,i)}).then(function(l){ps.push(l)})})(i);
  return fila.then(function(){
    function tem(ls,valor){return lerLaudo(ls,sexo).itens.some(function(x){return x.exame===r.exame&&(!valor||x.res===r.res)})}
    for(var i=0;i<ps.length;i++)if(tem(ps[i],true))return i+1;
    for(i=1;i<ps.length;i++)if(tem(ps[i-1].concat(ps[i]),true))return i+1; // o título ficou no fim da folha anterior
    for(i=0;i<ps.length;i++)if(tem(ps[i],false))return i+1;
    var t=semAcento(r.exame.replace(/\s*\(.*/,'').replace(/ na urina$| do sangue$| da urina$/,''));
    for(i=0;i<ps.length;i++)if(semAcento(ps[i].join('\n')).indexOf(t)>=0)return i+1;
    return 0;
  });
}
function abrirExame(nomeEx){
  var c=$('exame'),rs=exames.filter(function(r){return r.exame===nomeEx}),u=rs[0];ver('exame');
  var v=botao('← Voltar',function(){ver('exames');scrollTo(0,rolagem)});v.style.width='auto';
  c.replaceChildren(v,el('h1',nomeEx),el('div',u.grupo,'suave'));
  // laudos diferentes podem usar unidades diferentes: só entra no gráfico a unidade do resultado numérico mais recente
  var num=rs.filter(function(r){return typeof r.res==='number'}),uni=num.length?num[0].uni:'',pts=num.filter(function(r){return r.uni===uni}).reverse();
  if(pts.length>1){
    var comRef=temMeta(pts[pts.length-1])?undefined:pts.filter(function(r){return refEx(r)}).pop();grafico(c,pts,comRef);
    if(comRef)c.append(el('div','Faixa sombreada: '+refEx(comRef)+(uni?' '+uni:'')+', referência do laudo de '+dataEx(comRef.data)+'. As marcas ▲ e ▼ seguem a referência de cada laudo.','suave'));
    if(pts.length<rs.length)c.append(el('div','Resultados em outra unidade ou em texto aparecem só na lista.','suave'));
  }
  var cm=rs.filter(temMeta)[0];
  if(cm){
    var km=el('div',undefined,'cartao medlista');km.style.marginTop='16px';km.append(el('h2','Meta conforme o risco'),el('p','Os laudos não dão um limite único para este exame. A meta depende do risco cardiovascular, que o médico define.','suave'));
    ['Baixo','Intermediário','Alto','Muito alto'].forEach(function(x,i){var lm=el('div');lm.append(el('span','Risco '+x.toLowerCase()),el('b','abaixo de '+METAS[nomeEx][i]+' mg/dL'));km.append(lm)});c.append(km);
  }
  c.append(el('h2','Resultados'));
  rs.forEach(function(r){
    var l=el('div',undefined,'res'),a=el('div'),b=el('div');a.append(el('div',dataEx(r.data)));
    if(/^https:\/\//.test(r.link)){a.append(botaoLaudo('Conferir no laudo',r.link,r))}
    b.append(el('b',valEx(r)),el('div',refEx(r)?'Referência: '+refEx(r):'','suave'),el('div',anteriorEx(r)?variacao(r):'','suave'),sitEx(r));l.append(a,b);c.append(l);
  });
}
function svg(t,a,pai){var e=document.createElementNS('http://www.w3.org/2000/svg',t);for(var k in a)e.setAttribute(k,a[k]);pai.append(e);return e}
function grafico(c,pts,ref){
  var leitura=el('div','','');leitura.id='leitura';c.append(leitura);
  var W=Math.max(260,c.clientWidth),H=210,E=52,D=14,T=12,B=26,s=svg('svg',{id:'grafico',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Evolução de '+pts[0].exame+', de '+dataEx(pts[0].data)+' a '+dataEx(pts[pts.length-1].data)+'. Os valores estão na lista abaixo.'},c);
  var vs=pts.map(function(p){return p.res}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),vao=Math.max(hi-lo,Math.abs(hi)*.1)||1,a=lo,b=hi;
  // o limite da referência só entra na escala se não achatar a linha
  if(ref){[ref.min,ref.max].forEach(function(x){if(x!==''&&x>=lo-2*vao&&x<=hi+2*vao){a=Math.min(a,x);b=Math.max(b,x)}})}
  var folga=Math.max((b-a)*.12,vao*.1),bruto,passo,p10;a=lo>=0?Math.max(0,a-folga):a-folga;b+=folga;
  bruto=(b-a)/4;p10=Math.pow(10,Math.floor(Math.log10(bruto)));passo=[1,2,5,10].map(function(m){return m*p10}).filter(function(m){return m>=bruto*.999})[0];
  var t0=new Date(pts[0].data).getTime(),t1=new Date(pts[pts.length-1].data).getTime(),xs=pts.map(function(p,i){return E+8+(t1>t0?(new Date(p.data)-t0)/(t1-t0):i/(pts.length-1))*(W-E-D-16)}),y=function(v){return T+(b-v)/(b-a)*(H-T-B)};
  if(ref){var y1=ref.max===''?T:Math.max(T,Math.min(H-B,y(ref.max))),y2=ref.min===''?H-B:Math.min(H-B,Math.max(T,y(ref.min)));if(y2>y1)svg('rect',{x:E,y:y1,width:W-E-D,height:y2-y1,fill:'var(--barra)',opacity:.45},s)}
  for(var v=Math.ceil(a/passo)*passo;v<=b+passo*1e-6;v+=passo){svg('line',{x1:E,x2:W-D,y1:y(v),y2:y(v),stroke:'var(--linha)'},s);svg('text',{x:E-6,y:y(v)+4,'text-anchor':'end'},s).textContent=n(v,passo<1?Math.ceil(-Math.log10(passo)-1e-9):0)}
  svg('text',{x:E,y:H-6},s).textContent=pts[0].data.slice(0,4);svg('text',{x:W-D,y:H-6,'text-anchor':'end'},s).textContent=pts[pts.length-1].data.slice(0,4);
  var guia=svg('line',{y1:T,y2:H-B,stroke:'var(--suave)','stroke-dasharray':'3 3'},s);
  svg('polyline',{points:pts.map(function(p,i){return xs[i]+','+y(p.res)}).join(' '),fill:'none',stroke:'var(--cor)','stroke-width':2,'stroke-linejoin':'round'},s);
  pts.forEach(function(p,i){
    var Y=y(p.res),X=xs[i],k={stroke:'var(--fundo)','stroke-width':2,fill:foraEx(p)?'var(--alerta)':'var(--cor)'};
    if(foraEx(p)){var q=p.sit==='Abaixo'?1:-1;k.d='M'+X+','+(Y+q*8)+'L'+(X-7)+','+(Y-q*5)+'L'+(X+7)+','+(Y-q*5)+'Z';svg('path',k,s)}else{k.cx=X;k.cy=Y;k.r=5;svg('circle',k,s)}
  });
  function ler(i){guia.setAttribute('x1',xs[i]);guia.setAttribute('x2',xs[i]);leitura.replaceChildren(el('b',valEx(pts[i])),' · '+dataEx(pts[i].data)+' · ',sitEx(pts[i]))}
  function mover(e){var r=s.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,m=0;xs.forEach(function(z,i){if(Math.abs(z-x)<Math.abs(xs[m]-x))m=i});ler(m)}
  s.addEventListener('pointermove',mover);s.addEventListener('pointerdown',mover);ler(pts.length-1);
}
/** Número no formato brasileiro: 7.570 é sete mil; 5,3 é cinco vírgula três. Devolve null se não for número. */
function numeroBr(t){t=t.trim();if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))t=t.replace(/\./g,'');return/^-?\d+([.,]\d+)?$/.test(t)?Number(t.replace(',','.')):null}
function novoExame(){
  var c=$('exameNovo'),k={},f=el('div',undefined,'form');rolagem=scrollY;c.dataset.tela='novo';
  function campo(ch,rot,pai,o){var l=el('label',rot),x=el('input');for(var a in o||{})x.setAttribute(a,o[a]);l.append(x);pai.append(l);k[ch]=x}
  var v=botao('← Voltar',function(){ver('exames')});v.style.width='auto';
  campo('data','Data da coleta',f,{type:'date'});campo('exame','Exame',f,{list:'nomesEx',autocomplete:'off'});
  var l1=el('div',undefined,'linha'),l2=el('div',undefined,'linha');campo('res','Resultado',l1,{autocomplete:'off'});campo('uni','Unidade',l1,{autocomplete:'off'});f.append(l1);
  campo('min','Referência: mínimo',l2,{inputmode:'decimal'});campo('max','Referência: máximo',l2,{inputmode:'decimal'});f.append(l2);
  campo('grupo','Grupo',f,{list:'gruposEx',autocomplete:'off'});campo('link','Link do laudo no Drive (opcional)',f,{type:'url'});
  k.exame.onchange=function(){
    var u=exames.filter(function(r){return semAcento(r.exame)===semAcento(k.exame.value.trim())})[0];if(!u)return;
    var ref=exames.filter(function(r){return r.exame===u.exame&&r.uni===u.uni&&refEx(r)})[0]||u;
    k.exame.value=u.exame;k.grupo.value=u.grupo;k.uni.value=u.uni;k.min.value=mostraNum(ref.min);k.max.value=mostraNum(ref.max);
  };
  var b=botao('Salvar resultado',function(){
    var e={data:k.data.value,exame:k.exame.value.trim(),uni:k.uni.value.trim(),grupo:k.grupo.value.trim()||'Outros',link:k.link.value.trim()},x=numeroBr(k.res.value),mi=k.min.value.trim(),ma=k.max.value.trim();
    e.res=x===null?k.res.value.trim():x;e.min=mi?numeroBr(mi):'';e.max=ma?numeroBr(ma):'';
    if(!e.data||!e.exame||e.res===''){mensagem('Preencha a data, o exame e o resultado.');return}
    if(e.min===null||e.max===null){mensagem('O mínimo e o máximo precisam ser números.');return}
    if(e.min!==''&&e.max!==''&&e.min>e.max){mensagem('O mínimo está maior que o máximo.');return}
    if(e.link&&!/^https:\/\//.test(e.link)){mensagem('O link precisa começar com https://');return}
    b.disabled=true;recado('Salvando…',true);
    google.script.run.withSuccessHandler(function(){b.disabled=false;recado('Salvo: '+e.exame+' '+valEx(e));['exame','res','uni','min','max','grupo'].forEach(function(i){k[i].value=''});carregarExames();k.exame.focus()})
      .withFailureHandler(function(er){b.disabled=false;recado('Não foi salvo: '+er.message,true)}).salvarExame(e);
  },'principal');b.style.marginTop='16px';
  c.replaceChildren(v,el('h1','Adicionar resultado'),el('p','Ao escolher um exame que já existe, a unidade e a referência vêm preenchidas. Confira com o laudo novo.','suave'),f,b,el('p','Depois de salvar, a data e o link continuam aqui para o próximo resultado do mesmo laudo.','suave'));ver('exameNovo');
}
// ---------- Leitura dos laudos ----------
// Regras fixas, no próprio aparelho: acha os exames conhecidos no texto do laudo. Nada é gravado sem conferência.
// [começo do título ou da linha, exame, grupo, unidade]. A ordem importa: o mais específico vem antes.
var LAUDO_TITULOS=[
  ['hemoglobina glicada|hemoglobina glicosilada|hba1c','Hemoglobina glicada','Glicose','%'],['homa[- ]?ir|indice homa ?ir','HOMA IR','Glicose',''],['homa[- ]?beta','HOMA Beta','Glicose',''],['insulina','Insulina','Glicose','µUI/mL'],['glicose|glicemia','Glicose','Glicose','mg/dL'],
  ['colesterol nao[- ]?hdl|nao[- ]?hdl','Colesterol não-HDL','Colesterol','mg/dL'],['colesterol[- ]*\\(?v-?ldl\\)?|vldl(?:[- ]colesterol)?','VLDL','Colesterol','mg/dL'],['colesterol[- ]*\\(?hdl\\)?|hdl(?:[- ]colesterol)?','HDL','Colesterol','mg/dL'],['colesterol[- ]*\\(?ldl\\)?|ldl(?:[- ]colesterol)?','LDL','Colesterol','mg/dL'],['colesterol(?: total)?','Colesterol total','Colesterol','mg/dL'],['triglicer[ií]d[a-z]*|triglicerideos','Triglicerídeos','Colesterol','mg/dL'],
  ['(?:estimativa da )?taxa de filtracao(?: glomerular)?|filtracao glomerular|e?tfg(?: \\(ckd-epi\\))?','Filtração glomerular','Rins e minerais','mL/min/1,73m²'],['creatinina','Creatinina','Rins e minerais','mg/dL'],['acido urico','Ácido úrico','Rins e minerais','mg/dL'],['calcio(?: total)?','Cálcio','Rins e minerais','mg/dL'],['fosforo|fosfato','Fósforo','Rins e minerais','mg/dL'],['ureia','Ureia','Rins e minerais','mg/dL'],['sodio','Sódio','Rins e minerais','mmol/L'],['potassio','Potássio','Rins e minerais','mmol/L'],['magnesio','Magnésio','Rins e minerais','mg/dL'],
  ['cistina','Cistina (24h)','Urina 24 horas','mg/24h'],['acido citrico|citrato','Citrato (24h)','Urina 24 horas','mg/24h'],['amp ciclico','AMP cíclico (24h)','Urina 24 horas','µmol/24h'],['oxalato|acido oxalico','Oxalato (24h)','Urina 24 horas','mg/24h'],
  ['ferritina','Ferritina','Ferro e vitaminas','ng/mL'],['ferro','Ferro','Ferro e vitaminas','µg/dL'],['vitamina b ?12','Vitamina B12','Ferro e vitaminas','pg/mL'],['25-?hidroxivitamina d|vitamina d ?3?|25[- ]?(?:oh|hidroxi)[a-z -]*vitamina d','Vitamina D','Ferro e vitaminas','ng/mL'],['acido folico|folato','Ácido fólico','Ferro e vitaminas','ng/mL'],
  ['transaminase oxal[a-z]*|(?:tgo|ast)\\b|aspartato amino[a-z]*','TGO (AST)','Fígado','U/L'],['transaminase piru[a-z]*|(?:tgp|alt)\\b|alanina amino[a-z]*','TGP (ALT)','Fígado','U/L'],['gama[- ]?gt|gama[- ]?glutamil[- ]?trans[a-z]*|ggt','Gama GT','Fígado','U/L'],['fosfatase alcalina','Fosfatase alcalina','Fígado','U/L'],['bilirrubina direta','Bilirrubina direta','Fígado','mg/dL'],['bilirrubina indireta','Bilirrubina indireta','Fígado','mg/dL'],['bilirrubina total','Bilirrubina total','Fígado','mg/dL'],['proteinas totais','Proteínas totais','Fígado','g/dL'],
  ['tsh(?: ?- ?tireoestimulante)?|hormonio tireoestimulante','TSH','Hormônios','µUI/mL'],['t4 livre|tiroxina livre','T4 livre','Hormônios','ng/dL'],['t4(?: total)?|tetraiodotironina|tiroxina','T4 total','Hormônios','µg/dL'],['t3(?: total)?|triiodotironina','T3','Hormônios','ng/mL'],['testosterona livre','Testosterona livre','Hormônios','pg/mL'],['testosterona(?: total)?','Testosterona total','Hormônios','ng/dL'],['psa livre','PSA livre','Hormônios','ng/mL'],['psa(?: total)?|antigeno prostatico[a-z ]*','PSA total','Hormônios','ng/mL'],['pth|paratormonio','PTH','Hormônios','pg/mL'],
  ['proteina c reativa|pcr','Proteína C reativa','Inflamação e coagulação','mg/L'],['ige total|imunoglobulina e','IgE total','Alergia e imunidade','UI/mL'],
  ['atividade (?:de )?protrombin[a-z]*','Atividade de protrombina','Inflamação e coagulação','%'],['rni|inr','RNI','Inflamação e coagulação',''],['urocultura|cultura de urina','Urocultura','Urina',''],['(?:exame )?parasitologico(?: de fezes)?','Parasitológico de fezes','Fezes',''],['(?:hepatite a\\W*)?anti\\W*hav\\W*igg','Hepatite A (anti-HAV IgG)','Sorologias',''],['(?:hepatite a\\W*)?anti\\W*hav\\W*igm','Hepatite A (anti-HAV IgM)','Sorologias',''],['(?:hepatite b\\W*)?hbsag','Hepatite B (HBsAg)','Sorologias',''],['(?:anticorpo )?anti\\W*hcv','Hepatite C (anti-HCV)','Sorologias',''],['anti\\W*hiv|hiv 1 e 2','HIV 1 e 2','Sorologias','']
].map(function(t){return[new RegExp('^(?:dosagem de |pesquisa de )?(?:'+t[0]+')(?![a-z0-9])')].concat(t.slice(1))});
var LAUDO_LINHAS={
  sangue:[['hemacias|eritrocitos','Hemácias','milhões/mm³'],['hemoglobina','Hemoglobina','g/dL'],['hematocrito','Hematócrito','%'],['v\\.?c\\.?m','VCM','fL'],['h\\.?c\\.?m','HCM','pg'],['c\\.?h\\.?c\\.?m','CHCM','g/dL'],['r\\.?d\\.?w(?:[- ]?cv)?(?![- ]*sd)','RDW','%'],['leucocitos(?: totais)?|leucometria(?: globular)?','Leucócitos','/mm³'],['segmentados|neutrofilos segmentados','Segmentados','%'],['eosinofilos','Eosinófilos','%'],['linfocitos(?: tipicos)?(?! atip)','Linfócitos (%)','%'],['monocitos','Monócitos','%'],['plaquetas|contagem de plaquetas','Plaquetas','mil/mm³']],
  urina:[['densidade','Densidade da urina',''],['(?:reacao de )?ph','pH da urina',''],['proteinas?','Proteínas na urina',''],['hemoglobina|sangue','Hemoglobina na urina',''],['leucocitos','Leucócitos na urina',''],['hemac[a-z]*','Hemácias na urina',''],['cristais','Cristais na urina','']]
};
Object.keys(LAUDO_LINHAS).forEach(function(k){LAUDO_LINHAS[k]=LAUDO_LINHAS[k].map(function(t){return[new RegExp('^(?:'+t[0]+')(?![a-z0-9])\\.?')].concat(t.slice(1))})});
var LAUDO_DE_IMAGEM=[['angioressonancia|angiorressonancia|angio-?ressonancia','Angiorressonância'],['angiotomografia','Angiotomografia'],['ressonancia','Ressonância'],['tomografia','Tomografia'],['ecocardio|ecodopplercardio|eco trans','Ecocardiograma'],['ultra-?ss?on|ecografia','Ultrassom'],['radiografia|raio[- ]?x|rx ','Raio X'],['densitometria','Densitometria'],['mamografia','Mamografia'],['endoscopia','Endoscopia'],['colonoscopia','Colonoscopia'],['eletrocardiograma|ecg','Eletrocardiograma'],['holter','Holter'],['teste ergometrico|teste de esforco','Teste de esforço']];
var NUM='(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)';

/** Minúsculas, sem acento e com o mesmo tamanho do texto original, para as posições continuarem valendo. */
function limpo(s){return s.split('').map(function(c){var x=semAcento(c);return x.length===1?x:c.toLowerCase()}).join('')}
function uniIgual(u){return limpo(u||'').replace(/[µμ]/g,'u').replace(/mcg/g,'ug').replace(/mcui/g,'uui').replace(/³/g,'3').replace(/²/g,'2').replace(/\s|horas|hs?$/g,'').replace(/24h$/,'24').replace(/,/g,'.').replace(/^mg%$/,'mg/dl').replace(/^ui\/l$/,'u/l').replace(/^mu?i\/l$/,'uui/ml').replace(/^meq\/l$/,'mmol/l')}
/** Unidade logo depois do número; em "onde" vai o ponto em que ela termina. */
function unidade(t,onde){
  var m=t.match(/^\s*(x\s?10\S*(?:\s?\/\s?mm[³3]|\/[uµμ]l)?|milh\S*(?:\s?\/\s?(?:mm[³3]|[uµμ]l))?|(?:mil)?\s?\/\s?(?:mm[³3]|ml|[uµμ]l|campo)|p\/c\S*|por campo|u[³3]|%|mg\s?%|[a-zA-Zµμ]{1,5}\s?\/\s?(?:min\/1[.,]73\s?m[²2]?|24\s?h(?:oras|s)?|\d*\s?[a-zA-Zµμ]{1,3}[³3]?)|m[lL]\b|L\b|f[lL]\b|pg\b|mm\b|seg\w*)/i);
  if(onde)onde.fim=m?m[0].length:0;return m?m[1].replace(/\s/g,'').replace(/μ/g,'µ'):'';
}
/** Todas as faixas de uma frase: "70 a 99", "até 4,00", "superior a 40". */
function faixas(t){
  var r=[],m,re=new RegExp('(?:'+NUM+'\\s*(?:a|à|-|–|ate)\\s*'+NUM+')|(?:((?:inferior|inf\\.)(?: ou igual)? a|menor(?: ou igual)?(?: que| do que| a)?|ate|abaixo de|<(?: ou)? ?=?|≤)\\s*'+NUM+')|(?:(superior(?: ou igual)? a|maior(?: ou igual)?(?: que| do que| a)?|acima de|>(?: ou)? ?=?|≥)\\s*'+NUM+')','g');
  t=limpo(t).replace(/%(?=\s*(?:a|-|ate)\s*\d)/g,' '); // "45 % a 65 %"
  while(m=re.exec(t)){
    var f=m[1]!==undefined?{min:numeroBr(m[1]),max:numeroBr(m[2])}:m[4]!==undefined?{min:'',max:numeroBr(m[4])}:{min:numeroBr(m[6]),max:''};
    f.i=m.index;f.fim=re.lastIndex;f.uni=unidade(t.slice(f.fim));if(f.min===''||f.max===''||f.min<=f.max)r.push(f);
  }
  return r;
}
/** O trecho serve para esta idade? 1 = idade certa, 0 = não diz, -1 = outra idade. */
function serveIdade(t,idade){
  if(/recem|crianca|adolesc|prematur|gestan|gravid|trimestre|pubere|menopausa|folicular|lutea|ovulat/.test(t)&&!/adulto/.test(t))return -1;
  var m=t.match(/(\d+)\s*(?:a|-|–)\s*<?\s*(\d+)\s*anos/);if(m)return idade>=+m[1]&&idade<=+m[2]?1:-1;
  if(m=t.match(/(?:acima de|superior a|maior(?: ou igual)? (?:a|que|de)|a partir de|>=?|≥)\s*(\d+)\s*anos/))return idade>=+m[1]?1:-1;
  if(m=t.match(/(?:abaixo de|inferior a|menor(?:es)?(?: ou igual)? (?:a|que|de)|ate|<=?|≤)\s*(\d+)\s*anos/))return idade<=+m[1]?1:-1;
  return/\d\s*(?:dias|meses|semanas)|me\s?se\s?s/.test(t)?-1:/adulto/.test(t)?1:0;
}
var SO_IDADE=/(?:(?:acima de|superior a|maior(?:es)?(?: ou igual)? (?:a|que|de)|a partir de|abaixo de|inferior a|menor(?:es)?(?: ou igual)? (?:a|que|de)|ate|[<>]=?|≥|≤)\s*)?(?:\d+\s*(?:anos|dias|meses|semanas)?\s*(?:a|-|–)\s*<?\s*)?\d+\s*(?:anos|dias|meses|semanas)/g;
/** Escolhe a referência do laudo que vale para um adulto deste sexo e idade. */
function referencia(ls,uni,sexo,idade){
  var melhor=null,secao='',crianca=false,vale=!ls.some(function(l){return/valor(?:es)?(?: de)? (?:de )?referencia|^referencia|^v\.?r\./.test(limpo(l))}),par=0;
  ls.some(function(l){
    var t=limpo(l);
    if(!vale){if(!/valor(?:es)?(?: de)? (?:de )?referencia|^referencia|^v\.?r\./.test(t))return false;vale=true}
    if(/^\s*(?:metodo|material|equipamento|resultado)/.test(t)){l=l.split(/\s{3,}/).slice(1).join('   ');t=limpo(l);if(!t||/^(?:coleta|libera)/.test(t))return false} // referência na coluna ao lado
    if(/^\s*(?:nota|fonte|coleta|liberacao|observac|\*|laudo assinado|c\.v\.a|resultados? anterior|liberado por|coletado em|assinado)/.test(t))return/^\s*(?:nota|fonte|coleta|laudo assinado)/.test(t);if(/^\s*(?:laborat|avenida|rua |endereco|atendimento|nome|paciente|responsavel)|\btel\b|situacao clinica|[0-9a-f]{20}/.test(t))return true;
    if(/risco|deficien|limitrofe|insuficien|reducao|falencia|recentes sugerem|suspeito|intoler|diabetes|limiar|elevado|aumentado|baixo|alto\b|otimo|indetermin/.test(t)&&!/desejavel|(?:^|: *)ate \d.*recentes/.test(t))return false;
    if(/mascul/.test(t)&&/femin/.test(t)&&!faixas(t).length){par=t.search(/mascul/)<t.search(/femin/)===(sexo==='h')?1:2;return false}
    if(/homen?s?\b|homem|mascul/.test(t)&&!/mulher|femin/.test(t)){secao='h';crianca=false}else if(/mulher|femin/.test(t)&&!/homem|homens|mascul/.test(t)){secao='m';crianca=false}
    else if(/^\W*criancas?\W*$|: *criancas?\W*$/.test(t)){crianca=true;secao=''}else if(/adulto/.test(t)){crianca=false;secao=''}
    var limpa=t.replace(SO_IDADE,function(x){return new Array(x.length+1).join(' ')}),fs=faixas(limpa),ant=0,antes='';if(par&&fs.length>1){var so=fs[par-1];so.i=fs[0].i;fs=[so]}
    fs.forEach(function(f){
      var rot=t.slice(ant,f.i);if(antes&&/^\s*[a-zµμ\/]*\s*\(\s*$/.test(rot))rot=antes;antes=rot; // "0,2 a 0,6 nmol/L (57 a 178 pg/mL)"
      var s=/homem|homens|mascul/.test(rot)?'h':/mulher|femin/.test(rot)?'m':secao,i=serveIdade(rot,idade),p=0;ant=f.fim;
      if(s&&s!==sexo||i<0||crianca&&!i)return;
      if(uni&&f.uni&&uniIgual(f.uni)!==uniIgual(uni))p-=2;
      p+=(s?2:0)+(i?2:0)+(/normal|desejavel/.test(rot)?1:0)+(/\bsem jejum/.test(rot)?-1:0);
      if(!melhor||p>melhor.p)melhor={p:p,min:f.min,max:f.max};
    });
    return false;
  });
  return melhor&&melhor.p>-2?{min:melhor.min,max:melhor.max}:{min:'',max:''};
}
function textoResultado(t){
  var x=limpo(t).trim(),m;
  if(/^(?:nao[- ]?reag|nao[- ]?reat)/.test(x))return'Não reagente';if(/^(?:reagente|reativo)/.test(x))return'Reagente';
  if(/^(?:negativ|nao houve crescimento|ausencia de crescimento|nao detect|indetect)/.test(x))return'Negativo';
  if(m=x.match(/^\(?\s*(\+(?:\s*\+)*)/))return'Positivo '+m[1].replace(/\s/g,'').length+'+';
  if(m=x.match(/^(?:positiv[oa]|presen[a-z]*)\s*\(?(\+{1,4}|\d\+)?/))return'Positivo'+(m[1]?' '+(/^\d/.test(m[1])?m[1]:m[1].length+'+'):'');
  if(/^ausen/.test(x))return'Ausente';if(m=x.match(/^(?:inferior a|menor(?: que| a)?|<)\s*(\d+(?:[.,]\d+)?)/))return'Menor que '+m[1].replace('.',',');
  return'';
}
/** Deixa valor, unidade e referência na mesma medida que o app já usa. */
function acertar(r,uni){
  var v=function(f){['res','min','max'].forEach(function(k){if(typeof r[k]==='number')r[k]=f(r[k])})},veio=r.uni,red=function(x){return Math.round(x*1e6)/1e6};
  if(typeof r.res!=='number'){r.uni='';return r}
  if(r.exame==='Plaquetas'){v(function(x){return x>=2000?x/1000:x});r.uni=uni;return r}
  if(r.exame==='Hemácias'){v(function(x){return x>1000?red(x/1e6):x});r.uni=uni;return r}
  if(r.exame==='Leucócitos'){v(function(x){return x<200?red(x*1000):x});r.uni=uni;return r}
  if(r.exame==='Densidade da urina'){v(function(x){return x<2?Math.round(x*1000):x});r.uni='';return r}
  if(r.exame==='Volume (24h)'){if(/^l$/i.test(veio))v(function(x){return red(x*1000)});r.uni='mL';return r}
  if(r.exame==='Leucócitos na urina'||r.exame==='Hemácias na urina'){r.uni=/ml/i.test(veio)?'/mL':/[uµμ]l/i.test(veio)?'/µL':'por campo';return r}
  if(r.exame==='Ferro'&&uniIgual(veio)==='mg/dl'||r.exame==='CHCM'&&veio==='%'){r.uni=uni;return r} // laudos que escrevem a unidade de outro jeito
  if(/^mg\/24h/i.test(uni)&&/^g\/24/i.test(veio)){v(function(x){return red(x*1000)});r.uni=uni;return r}
  if(!veio||uniIgual(veio)===uniIgual(uni))r.uni=uni;else{r.uni=veio;r.outra=true}
  return r;
}
function dataLaudo(t){var m=t.match(/(\d{2})[\/.-](\d{2})[\/.-](\d{4})/);return m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31&&+m[3]>1950?m[3]+'-'+m[2]+'-'+m[1]:''}
/** Palavras que acompanham o nome do exame sem mudar o exame. */
var QUALIF=/^[\s.:()-]*(?:seric[oa]|basal|(?:de |em )?jejum|(?:no )?soro|sangue|plasma(?:tic[oa])?|urinari[oa]s?|urina(?: de)?|24 ?h(?:oras|s)?|quantitativ[oa]|citrato|acido oxalico|oxalato|tgo|tgp|ast|alt|ggt|k|na|ca|mg|t3|t4|hba1c|ultr ?a ?s?sensivel|\d ?[ªa] geracao|25-? ?hidroxi|(?:hormonio )?tir[eo]*estimulante|glomerular|ig[gm])(?![a-z0-9])\)?/;
/** Título solto em maiúsculas: abre um exame, mesmo que o app não conheça. */
function ehTitulo(l){
  var t=l.trim();if(t.length<3||t.length>70||/[:;]|\d{4,}|^[_*\-]/.test(t)||t!==t.toUpperCase()||!/[A-ZÀ-Ú]{3}/.test(t))return false;
  return!/^(?:resultado|equipamento|glomerular|adultos?|criancas?|homens?|mulheres?|valor|referencia|material|metodo|nota|sangue|soro|urina|conclusao|laudo|assinatura|identificacao|exames? (?:fisico|quimico|microsc)|analise)|crbm|crm|crf|cnes|laborat|unimed|convenio|pagina|\bdra?\b/.test(limpo(t));
}
function lerLaudo(ls,sexo){
  ls=ls.map(function(l){l=l.replace(/\u00a0/g,' ').replace(/[−–]/g,'-').replace(/_{3,}/g,'').trim();
    return/^resultado/i.test(l)&&/\d ,|\d [\d,]/.test(l)?l.split(/\s{2,}/).map(function(p){return p.replace(/ /g,'')}).join('   '):l; // "4 ,6 0   m Eq/ L"
  }).filter(Boolean);
  var faltou=[],datas={},nasc='',quem='',reserva='';
  ls.forEach(function(l,i){
    var t=limpo(l),m;
    if(!nasc&&(m=t.match(/(?:nasc[a-z.]*|\bd\.?n\.*)\s*:?.{0,14}?(\d{2}[\/.-]\d{2}[\/.-]\d{4})/)))nasc=dataLaudo(m[1]);
    if(!quem&&(m=l.match(/(?:^|\s)(?:nome|paciente)[\s.]*:\s*(?:\d+\s*-\s*)?([^\W\d_À-ú]*[A-Za-zÀ-ú]+)/i)))quem=m[1];
    if(/anterior|nasc|validade|a partir de/.test(t))return;
    if(m=t.match(/coleta(?:do em)?[\s.]*:?\s*(?:em )?(\d{2}[\/.-]\d{2}[\/.-]\d{4})/)){var d=dataLaudo(m[1]);if(d)datas[d]=(datas[d]||0)+1}
    else if(!reserva&&(m=t.match(/(?:data[a-z .]*|atend[^\d]{0,24}|realizado em|exame)[\s.]*:?\s*(\d{2}[\/.-]\d{2}[\/.-]\d{4})/))&&!/impress|libera/.test(t.slice(0,t.indexOf(m[1]))))reserva=dataLaudo(m[1]);
  });
  var ds=Object.keys(datas).sort(function(a,b){return datas[b]-datas[a]||(a<b?1:-1)}),dia=ds[0]||reserva,idade=nasc&&dia?Math.floor(mesesEntre(nasc,dia)/12):40;
  var itens=[],bloco=null,secao='',coluna=0,cols=0;
  function por(r,uni){
    if(r.res===null||r.res===''||r.res===undefined)return;r=acertar(r,uni);
    if(!itens.some(function(x){return x.exame===r.exame}))itens.push(r);
  }
  function fechar(){
    var b=bloco;bloco=null;if(!b)return;if(b.k&&b.k[2]==='Sorologias'){b.valor=true;b.vals=b.vals.filter(function(x){return typeof x.res!=='number'})}
    if(b.k&&b.k[1]==='Urocultura'&&!b.vals.length&&/nao houve (?:o )?crescimento|ausencia de crescimento/.test(limpo(b.ls.join(' '))))b.vals=[{res:'Negativo',uni:'',resto:''}];
    if(!b.vals.length){if(b.k&&b.valor)faltou.push(b.k[1]);return}
    var k=b.k,exame=k?k[1]:b.nome,grupo=k?k[2]:'Outros',uni=k?k[3]:'',corpo=limpo(b.ls.join(' ')),tit=limpo(b.ls[0]);
    var u24=/urina[ -]*(?:de )?24|24 ?h/.test(tit+' '+(corpo.match(/material.{0,40}/)||[''])[0]),ur=/urinari|na urina/.test(tit)||/material\W{0,6}urina/.test(corpo);
    if(k&&grupo==='Rins e minerais'&&(u24||/urinari/.test(tit)&&/\/ ?24/.test(corpo))){exame+=' (24h)';grupo='Urina 24 horas';uni='mg/24h'}
    else if(k&&ur&&grupo!=='Urina 24 horas'&&grupo!=='Urina'){exame+=' na urina';grupo='Urina';uni='';k=null}
    var v=b.vals.filter(function(x){return x.uni&&uni&&uniIgual(x.uni)===uniIgual(uni)})[0]||b.vals.filter(function(x){return x.uni})[0]||b.vals[0];
    var f={min:'',max:''};if(typeof v.res==='number'){if(v.resto)f=referencia([v.resto],v.uni,sexo,idade);if(f.min===''&&f.max==='')f=referencia(b.ls.slice(1),v.uni,sexo,idade)}
    por({exame:exame,grupo:grupo,res:v.res,uni:v.uni,min:f.min,max:f.max,novo:!k},k?uni:v.uni);
  }
  function valorDe(t,linha){
    var x=t.replace(/^[\s.:…=-]+/,''),m=x.match(new RegExp('^'+NUM+'(?!\\d|\\/\\s*\\d|\\s*(?:a|à|-|–)\\s*\\d|\\s*(?:anos|dias|horas|ª|º)|\\s?[.,]\\s?\\d'+(linha?'':'|\\s\\d')+')')); // número partido é descartado, nunca cortado
    if(m){var o={},r=x.slice(m[0].length),u=unidade(r,o);return{res:numeroBr(m[1]),uni:u,resto:r.slice(o.fim)}}
    var s=textoResultado(x);return s?{res:s,uni:'',resto:''}:null;
  }
  ls.forEach(function(l,i){
    var t=limpo(l),m,r,v;
    if(m=t.match(/^volume(?: urinario| total)?(?: de 24 ?h[a-z]*)?[\s.]*(?::|\d)/)){if(secao==='urina')return;v=valorDe(l.slice(m[0].length-(/\d$/.test(m[0])?1:0)));if(v&&typeof v.res==='number')por({exame:'Volume (24h)',grupo:'Urina 24 horas',res:v.res,uni:v.uni,min:'',max:''},'mL');return}
    if(/^(?:hemograma|eritrograma|serie vermelha)/.test(t)){fechar();secao='sangue';cols=0}
    else if(/^(?:rotina de urina|urina (?:tipo|i|1|rotina)\b|exame (?:[a-z]+ )?d[ea] urina|sumario de urina|parcial de urina|eas\b|elementos anormais)/.test(t)){fechar();secao='urina';cols=0;return}
    if(secao==='sangue'){
      if(/^(?:leucograma|leucometria|serie (?:branca|plaq))/.test(t))cols=0;
      var h=t.search(/homen|mascul/),mu=t.search(/mulher|femin/);if(h>=0&&mu>=0){cols=2;coluna=(h<mu)===(sexo==='h')?0:1;return}
    }
    if(secao){
      r=LAUDO_LINHAS[secao].filter(function(x){return x[0].test(t)})[0];
      if(r&&!/^hemoglobina (?:glic|a1c)|atipic/.test(t)){
        var resto=l.slice(t.match(r[0])[0].length).replace(/^[\s.:…]+/,'');
        for(var j=i+1;!/\d|[a-z]{4}/i.test(resto)&&j<Math.min(i+4,ls.length)&&!LAUDO_LINHAS[secao].some(function(x){return x[0].test(limpo(ls[j]))});j++)resto+=' '+ls[j]; // foto: cada coluna pode vir em uma linha
        v=valorDe(resto,true);if(!v&&r[1]==='Cristais na urina'&&/^[a-zà-ú]{4}/i.test(resto))v={res:resto.split(/\s{3,}/)[0].replace(/[,.;]$/,''),uni:'',resto:''};if(!v){if(/\d/.test(resto))faltou.push(r[1]);return}
        var fs=typeof v.res==='number'?faixas(v.resto):[],f=fs[cols&&fs.length>=cols?coluna:0]||{min:'',max:''},teto;
        if(secao==='urina'&&!fs.length&&v.uni&&(teto=v.resto.match(new RegExp('^\\s*'+NUM+'\\s*\\/'))))f={min:'',max:numeroBr(teto[1])};
        if(r[1]==='Cristais na urina'&&v.res==='Ausente')return;
        if(v.res==='Ausente'&&secao==='urina')v.res='Negativo';
        por({exame:r[1],grupo:secao==='sangue'?'Hemograma':'Urina',res:v.res,uni:v.uni||(/p\/c|campo/.test(limpo(v.resto))?'por campo':''),min:f.min,max:f.max},r[2]);
        if(r[1]==='Linfócitos (%)'){var a=valorDe(v.resto.replace(/^\s*%/,''),true),g=fs[1]||{min:'',max:''};if(a&&typeof a.res==='number'&&a.res>100)por({exame:'Linfócitos (total)',grupo:'Hemograma',res:Math.round(a.res),uni:'/mm³',min:g.min,max:g.max},'/mm³')}
        return;
      }
    }
    // título conhecido: sozinho na linha ou já com o valor ao lado
    r=LAUDO_TITULOS.filter(function(x){return x[0].test(t)})[0];
    if(r){
      var ini=t.match(r[0])[0].length,q;while(q=t.slice(ini).match(QUALIF))ini+=q[0].length;
      var resta=t.slice(ini).replace(/^[\s.:()-]+/,''),lado=valorDe(l.slice(ini).replace(/^\)/,'')),soTitulo=!resta||r[2]==='Sorologias'||/^(?:metodo|material|valor)/.test(resta);
      if(lado&&typeof lado.res==='number'&&lado.uni==='%'&&r[3]&&r[3]!=='%')lado=null;
      if(soTitulo||lado&&(!secao||typeof lado.res==='number'&&lado.uni&&!(secao==='urina'&&/^(?:glicose|bilirrub|proteina)/.test(t)))){fechar();secao='';bloco={k:r,ls:[l],vals:lado?[lado]:[]};return}
      if(l.length<60&&ls.slice(i+1,i+3).some(function(x){return/^(?:material|metodo|resultado)/.test(limpo(x))})){fechar();secao='';bloco={k:null,nome:l,ls:[l],vals:[]};return} // parecido, mas não é o mesmo exame
    }
    if(m=t.match(/^resultados?(?![a-z]| anterior)[\s.]*:?/)){
      if(bloco){v=valorDe(l.slice(m[0].length))||(/^\W*$/.test(l.slice(m[0].length))&&ls[i+1]?valorDe(ls[i+1]):null);if(v)bloco.vals.push(v);else if(/\d/.test(l))bloco.valor=true}
      if(bloco)bloco.ls.push(l);return;
    }
    if(ehTitulo(l)&&ls.slice(i+1,i+(secao?2:4)).some(function(x){return/^(?:material|metodo|resultado|amostra)/.test(limpo(x))})){fechar();secao='';bloco={k:null,nome:l.trim().charAt(0)+l.trim().slice(1).toLowerCase(),ls:[l],vals:[]};return}
    if(bloco)bloco.ls.push(l);
  });
  fechar();
  var img=null;
  if(itens.length<3)ls.some(function(l,i){
    var t=limpo(l);if(i>40||l.length>90||/[.;]$/.test(l.trim())||/convenio|medico|www|clinica|centro|unidade/.test(t))return false;
    var k=LAUDO_DE_IMAGEM.filter(function(x){return new RegExp('^(?:exame:? ?|laudo de ?)?(?:'+x[0]+')').test(t)})[0];if(!k)return false;
    var reg=l.replace(/^.*?\b(?:d[aeo]s?|em|com)\s+(?:magn[ée]tica\s+)?/i,'');reg=reg===l||limpo(reg)===t?'':reg.trim().toLowerCase().replace(/^(?:cr[âa]nio)$/,'crânio');
    img={exame:k[1],regiao:reg?reg.charAt(0).toUpperCase()+reg.slice(1):k[1]==='Ecocardiograma'||k[1]==='Eletrocardiograma'?'Coração':'',conclusao:''};return true;
  });
  if(img){
    var ini=-1,fim=ls.length;ls.forEach(function(l,i){if(/^(?:conclus|impress(?:ao|oes)|opiniao|hipotese diagn)/.test(limpo(l)))ini=i});
    if(ini>=0){for(var q=ini+1;q<ls.length;q++)if(/^dra?\b\.?|^rua |^av|\bcep\b|pagina \d|www\.|^paciente|\bcrm\b|^laudo |^data:|assinad/.test(limpo(ls[q]))){fim=q;break}
      img.conclusao=(ls[ini].replace(/^[^:]*:?\s*/,'')+' '+ls.slice(ini+1,fim).join(' ')).trim().slice(0,1500)}
  }
  return{data:dia,datas:ds,quem:quem,itens:itens,faltou:faltou.filter(function(x,i){return faltou.indexOf(x)===i&&!itens.some(function(y){return y.exame===x})}),imagem:img};
}
// ---------- Importar laudo ----------
// Documento, câmera ou galeria. O texto é lido, a pessoa confere e só então é gravado.
var imp=null,vezImp=0,FOLHAS_MAX=15;
function impNovo(){vezImp++;imp={passo:'escolha',fotos:[],pdf:null,itens:[],tipo:'lab',data:'',aviso:''}}
function lerArquivo(f,como){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('o arquivo não abriu.'))};r[como](f)})}
function servidor(nomeF,arg){return new Promise(function(ok,no){google.script.run.withSuccessHandler(ok).withFailureHandler(no)[nomeF](arg)})}
/** Foto em JPG, na posição certa e em tamanho bom para leitura. */
function prepararFoto(f){
  return new Promise(function(ok,no){
    var u=URL.createObjectURL(f),m=new Image();
    m.onload=function(){var e=Math.min(1,2200/Math.max(m.naturalWidth,m.naturalHeight)),k=el('canvas');k.width=Math.round(m.naturalWidth*e);k.height=Math.round(m.naturalHeight*e);
      var g=k.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,k.width,k.height);g.drawImage(m,0,0,k.width,k.height);URL.revokeObjectURL(u);ok({url:k.toDataURL('image/jpeg',.85),l:k.width,a:k.height})};
    m.onerror=function(){URL.revokeObjectURL(u);no(new Error('esta foto não abriu. Use JPG ou PNG.'))};m.src=u;
  });
}
/** Junta as fotos em um só PDF, uma por folha, para o laudo ficar em um arquivo. */
function pdfDeFotos(fs){
  var enc=new TextEncoder(),p=[],pos=0,xref=[];
  function poe(x){var b=typeof x==='string'?enc.encode(x):x;p.push(b);pos+=b.length}
  function obj(i,x){xref[i]=pos;poe(i+' 0 obj\n'+x)}
  poe('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj(2,'<< /Type /Pages /Count '+fs.length+' /Kids ['+fs.map(function(f,i){return 3+i*3+' 0 R'}).join(' ')+'] >>\nendobj\n');
  fs.forEach(function(f,i){
    var n=3+i*3,e=842/Math.max(f.l,f.a),w=(f.l*e).toFixed(1),h=(f.a*e).toFixed(1),t=atob(f.url.split(',')[1]),b=new Uint8Array(t.length),c='q '+w+' 0 0 '+h+' 0 0 cm /F Do Q';for(var j=0;j<t.length;j++)b[j]=t.charCodeAt(j);
    obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /F '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>\nendobj\n');
    obj(n+1,'<< /Type /XObject /Subtype /Image /Width '+f.l+' /Height '+f.a+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+b.length+' >>\nstream\n');poe(b);poe('\nendstream\nendobj\n');
    obj(n+2,'<< /Length '+c.length+' >>\nstream\n'+c+'\nendstream\nendobj\n');
  });
  var ini=pos;poe('xref\n0 '+xref.length+'\n0000000000 65535 f \n'+xref.slice(1).map(function(x){return('0000000000'+x).slice(-10)+' 00000 n \n'}).join('')+'trailer\n<< /Size '+xref.length+' /Root 1 0 R >>\nstartxref\n'+ini+'\n%%EOF');
  return lerArquivo(new Blob(p,{type:'application/pdf'}),'readAsDataURL').then(function(u){return u.split(',')[1]});
}
/** Texto do PDF, linha por linha, com as colunas separadas por espaços. */
function linhasPdf(d,so){
  var out=[],fila=Promise.resolve();
  function pagina(i){return function(){return d.getPage(i).then(function(p){return p.getTextContent()}).then(function(t){
    var ls=[];t.items.forEach(function(x){if(!x.str.trim())return;var y=x.transform[5],l=ls.filter(function(l){return Math.abs(l.y-y)<3})[0];if(!l)ls.push(l={y:y,p:[]});l.p.push({x:x.transform[4],s:x.str,f:x.transform[4]+x.width})});
    ls.sort(function(a,b){return b.y-a.y}).forEach(function(l){var s='',f=null;l.p.sort(function(a,b){return a.x-b.x}).forEach(function(q){s+=(f===null?'':q.x-f>12?'   ':q.x-f>1?' ':'')+q.s;f=q.f});out.push(s)});
  })}}
  for(var i=so||1;i<=(so||d.numPages);i++)fila=fila.then(pagina(i));
  return fila.then(function(){return out});
}
function lerFolhas(urls,vez){
  var out=[],fila=Promise.resolve();
  urls.forEach(function(u,i){fila=fila.then(function(){if(vez!==vezImp)return;andamento('Lendo a folha '+(i+1)+' de '+urls.length+'…');return(typeof u==='string'?Promise.resolve(u):u()).then(function(x){return servidor('lerFolha',x.split(',')[1])}).then(function(t){out=out.concat(String(t).split(/\r?\n/))})})});
  return fila.then(function(){return out});
}
function andamento(t){imp.texto=t;var p=$('andamento');if(p)p.textContent=t}
function impVisivel(){return!$('exameNovo').hidden&&$('exameNovo').dataset.tela==='importar'}
function lerImportado(){
  var vez=vezImp,s=lembrar('saude_sexo');if(!s){mensagem('Escolha primeiro se a referência é de homem ou de mulher.');return}
  imp.passo='lendo';imp.texto='Abrindo…';telaImportar();
  var foto=!imp.pdf,texto=foto?lerFolhas(imp.fotos.map(function(f){return f.url}),vez):lerPdf().then(function(js){
    var t=atob(imp.pdf.b64),b=new Uint8Array(t.length);for(var i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return js.getDocument({data:b,isEvalSupported:false}).promise;
  }).then(function(d){imp.pdf.doc=d;andamento('Lendo o texto…');return linhasPdf(d).then(function(ls){
    if(ls.join('').replace(/[^A-Za-zÀ-ú]/g,'').length>=60*Math.min(d.numPages,3))return ls;
    if(d.numPages>FOLHAS_MAX)throw new Error('este PDF é só imagem e tem mais de '+FOLHAS_MAX+' folhas.');
    foto=true;var fs=[];for(var i=1;i<=d.numPages;i++)(function(i){fs.push(function(){return folhaPdf(d,i,'').folha(true)})})(i);return lerFolhas(fs,vez);
  })});
  texto.then(function(ls){
    if(vez!==vezImp)return;var r=lerLaudo(ls,s);
    imp.passo='conferir';imp.foto=foto;imp.data=r.data;imp.quem=r.quem;imp.datas=r.datas;imp.faltou=r.faltou;imp.itens=r.itens;imp.tipo=r.imagem&&r.itens.length<3?'img':'lab';
    imp.img=r.imagem||{exame:'',regiao:'',conclusao:''};imp.img.sit=CONVERSAR;imp.img.simples='';marcarRepetidos(true);
    if(impVisivel()){telaImportar();scrollTo(0,0)}else recado('Laudo lido. Abra "Importar laudo" para conferir.',true);
  }).catch(function(e){
    if(vez!==vezImp)return;imp.passo='escolha';var m=e&&e.name==='PasswordException'?'o PDF tem senha. Salve uma cópia sem senha e tente de novo.':e&&e.message||e;imp.aviso='O laudo não foi lido: '+m;if(impVisivel())telaImportar();else recado(imp.aviso);
  });
}
function parecidoEx(e){return(exames||[]).filter(function(r){return r.exame===e.exame&&r.data===imp.data&&r.res===e.res&&r.uni===e.uni})[0]}
/** Já salvo fica desmarcado; exame que o app não conhece também, até a pessoa conferir. */
function marcarRepetidos(tudo){imp.itens.forEach(function(e){var j=!!parecidoEx(e);if(tudo||j!==!!e.ja)e.vai=!j&&!e.novo;e.ja=j})}
function alertaEx(e){
  if(e.ja)return['Já está no seu histórico.','suave'];
  var a=(exames||[]).filter(function(r){return r.exame===e.exame&&r.data<(imp.data||'9')&&typeof r.res==='number'})[0],m=[];
  if(e.novo)m.push('Exame que o app ainda não conhece. Confira o nome e marque para salvar.');
  if(e.outra)m.push('Unidade diferente da habitual.');
  if(a&&typeof e.res==='number'&&a.uni===e.uni&&a.res>0&&(e.res/a.res>3||e.res/a.res<1/3))m.push('Muito diferente do anterior. Confira com o laudo.');
  if(typeof e.res==='number'&&typeof e.min==='number'&&typeof e.max==='number'&&e.min>e.max)m.push('Referência invertida.');
  if(typeof e.res==='number'&&typeof e.min!=='number'&&typeof e.max!=='number'&&!METAS[e.exame]&&a&&refEx(a))m.push('Não achei a referência no texto. Veja se ela está em uma tabela do laudo e preencha.');
  return m.length?[m.join(' '),'fora']:a?['Anterior: '+valEx(a)+' ('+dataEx(a.data)+')','suave']:null;
}
function importar(){rolagem=scrollY;if(!imp)impNovo();telaImportar();ver('exameNovo')}
/** Botões para escolher um PDF, tirar foto ou abrir a galeria. */
function origens(c,dica,aoEscolher){
  function entrada(aceita,cam,varios){
    var x=el('input');x.type='file';x.accept=aceita;x.hidden=true;if(cam)x.setAttribute('capture','environment');x.multiple=!!varios;
    x.onchange=function(){var fs=[].slice.call(x.files);x.value='';if(fs.length)aoEscolher(fs)};c.append(x);return x;
  }
  var doc=entrada('application/pdf,.pdf'),cam=entrada('image/*',true),gal=entrada('image/*',false,true);
  var o=el('div',undefined,'origens');
  [['📄','Documentos',dica,doc],['📷','Tirar foto','Uma foto por folha',cam],['🖼️','Galeria','Fotos ou prints já salvos',gal]].forEach(function(x){
    var b=botao('',function(){x[3].click()},'treino com'),i=el('i',x[0]);i.setAttribute('aria-hidden','true');b.append(i,el('b',x[1]),el('span',x[2],'suave'));o.append(b);
  });
  c.append(o);
}
function telaImportar(){
  var c=$('exameNovo'),v=botao('← Voltar',function(){ver('exames');scrollTo(0,rolagem)});c.dataset.tela='importar';v.style.width='auto';
  c.replaceChildren(v,el('h1',imp.passo==='conferir'?'Confira antes de salvar':'Importar laudo'));
  if(imp.passo==='lendo'){var p=el('p',imp.texto);p.id='andamento';p.setAttribute('role','status');c.append(p,el('p','Fotos levam alguns segundos por folha. Deixe o app aberto.','suave'),botao('Cancelar',function(){vezImp++;imp.passo='escolha';telaImportar()}));return}
  if(imp.passo==='conferir'){conferir(c);return}
  c.append(el('p','Escolha o arquivo ou fotografe as folhas. Nada é gravado antes de você conferir.','suave'));
  if(imp.aviso){c.append(el('p',imp.aviso,'fora'));imp.aviso=''}
  var l=el('label','Usar a referência de'),s=el('select'),f=el('div',undefined,'form');s.append(new Option('Escolha…',''),new Option('Homem','h'),new Option('Mulher','m'));s.value=lembrar('saude_sexo')||'';s.onchange=function(){guardar('saude_sexo',s.value||null)};l.append(s);f.append(l);c.append(f);
  origens(c,'Laudo em PDF',receber);
  if(imp.fotos.length){
    c.append(el('h2',imp.fotos.length+(imp.fotos.length>1?' folhas':' folha')));var g=el('div',undefined,'fotos'),fs=folhasImp();
    imp.fotos.forEach(function(ft,i){var d=el('div'),b=botao('',function(){visor(fs,i,null)},'',"Ver folha "+(i+1)),m=el('img'),t=botao('Remover',function(){imp.fotos.splice(i,1);telaImportar()},'discreto','Remover a folha '+(i+1));m.src=ft.url;m.alt='';b.append(m);b.style.width='100%';d.append(b,t);t.style.cssText='aspect-ratio:auto;font-size:14px';g.append(d)});
    var ler=botao('Ler o laudo',lerImportado,'principal');ler.style.marginTop='12px';c.append(g,el('p','Para somar outra folha do mesmo laudo, use Tirar foto ou Galeria de novo.','suave'),ler);
  }
  c.append(el('p','Boa foto: folha inteira, reta, bem iluminada e sem sombra. O PDF do laboratório é sempre lido com mais precisão.','suave'));
}
function receber(fs){
  var pdf=fs.filter(function(f){return f.type==='application/pdf'||/\.pdf$/i.test(f.name)})[0];
  if(pdf){
    if(pdf.size>20*1048576){mensagem('O arquivo passa de 20 MB.');return}
    lerArquivo(pdf,'readAsDataURL').then(function(u){impNovo();imp.pdf={b64:u.split(',')[1],nome:pdf.name};imp.arq=pdf.drive||null;if(lembrar('saude_sexo'))lerImportado();else{telaImportar();mensagem('Escolha primeiro se a referência é de homem ou de mulher e selecione o arquivo de novo.')}}).catch(function(e){recado('Não deu certo: '+e.message)});
    return;
  }
  if(imp.fotos.length+fs.length>FOLHAS_MAX){mensagem('São até '+FOLHAS_MAX+' folhas por laudo.');return}
  var vez=vezImp,fila=Promise.resolve();recado('Preparando…',true);
  fs.forEach(function(f){fila=fila.then(function(){return prepararFoto(f)}).then(function(x){if(vez===vezImp)imp.fotos.push(x)})});
  fila.then(function(){recado('')},function(e){recado('Não deu certo: '+e.message)}).then(function(){if(vez===vezImp&&impVisivel())telaImportar()});
}
function folhasImp(){
  if(imp.pdf&&imp.pdf.doc){var r=[];for(var i=1;i<=imp.pdf.doc.numPages;i++)r.push(folhaPdf(imp.pdf.doc,i,''));return r}
  return imp.fotos.map(function(f,i){return{id:'',rotulo:'Folha '+(i+1),grande:f.url}});
}
function conferir(c){
  var lab=imp.tipo==='lab',f=el('div',undefined,'form');
  function campo(o,ch,rot,pai,at,num){
    var l=el('label',rot),x=el(at&&at.area?'textarea':'input');if(at&&at.area)x.rows=5;else for(var a in at||{})x.setAttribute(a,at[a]);
    x.value=num?mostraNum(o[ch]):o[ch]||'';x.oninput=function(){var t=x.value.trim(),z=num?numeroBr(t):null;o[ch]=num&&z!==null?z:t};l.append(x);pai.append(l);return x;
  }
  if(imp.quem&&dono&&semAcento(imp.quem)!==semAcento(dono.split(' ')[0]))c.append(el('p','Atenção: o laudo parece ser de '+imp.quem.charAt(0).toUpperCase()+imp.quem.slice(1).toLowerCase()+', e este app é de '+dono+'.','fora'));
  if(imp.foto)c.append(el('p','Lido de foto: compare cada número com a folha.','fora'));
  c.append(botao('Ver as folhas do laudo',function(){visor(folhasImp(),0,null)}));
  var dt=campo(imp,'data',lab?'Data da coleta':'Data do exame',f,{type:'date'});dt.onchange=function(){marcarRepetidos();telaImportar()};c.append(f);
  if(!imp.data)c.append(el('p','Não achei a data. Preencha pelo laudo.','fora'));else if(imp.datas&&imp.datas.length>1)c.append(el('p','O laudo tem mais de uma data de coleta ('+imp.datas.map(dataEx).join(', ')+'). Se for o caso, importe uma vez para cada data.','fora'));
  var tp=el('div',undefined,'linha');[['lab','Sangue, urina…'],['img','Imagem']].forEach(function(x){var b=botao(x[1],function(){imp.tipo=x[0];telaImportar()},'escolha');b.setAttribute('aria-pressed',imp.tipo===x[0]);tp.append(b)});c.append(tp);
  var salvar;
  function conta(){var q=imp.itens.filter(function(e){return e.vai}).length;salvar.textContent=lab?'Salvar '+q+(q===1?' resultado':' resultados'):'Salvar exame';salvar.disabled=lab&&!q}
  salvar=botao('',function(){salvarImportado(salvar)},'principal');salvar.style.marginTop='16px';
  if(lab){
    c.append(el('p',imp.itens.length?'Achei '+imp.itens.length+(imp.itens.length>1?' resultados':' resultado')+'. Só os marcados serão salvos.':'Não reconheci resultados neste laudo. Você pode digitar abaixo.',imp.itens.length?'suave':'fora'));
    if(imp.faltou&&imp.faltou.length)c.append(el('p','Vi no laudo, mas não consegui ler o valor: '+imp.faltou.join(', ')+'. Adicione à mão.','fora'));
    imp.itens.forEach(function(e){
      var k=el('div',undefined,'cartao imp'),t=el('label',undefined,'marcarEx'),x=el('input'),g=el('div',undefined,'campos'),a;x.type='checkbox';x.checked=!!e.vai;x.onchange=function(){e.vai=x.checked;k.classList.toggle('sem',!e.vai);conta()};k.classList.toggle('sem',!e.vai);
      if(e.novo){t.append(x,el('span','Salvar este'));k.append(t);var fn=el('div',undefined,'form');campo(e,'exame','Exame',fn,{list:'nomesEx',autocomplete:'off'});k.append(fn)}else{t.append(x,el('b',e.exame));k.append(t)}
      campo(e,'res','Resultado',g,{autocomplete:'off'},true);campo(e,'uni','Unidade',g,{autocomplete:'off'});campo(e,'min','Mínimo',g,{inputmode:'decimal'},true);campo(e,'max','Máximo',g,{inputmode:'decimal'},true);k.append(g);
      var av=el('div');function avisar(){a=alertaEx(e);av.className=a?a[1]:'';av.textContent=a?a[0]:''}
      avisar();g.oninput=avisar;av.style.cssText='font-size:14px;margin-top:6px';k.append(av);c.append(k);
    });
    c.append(botao('+ Adicionar resultado que faltou',function(){imp.itens.push({exame:'',grupo:'',res:'',uni:'',min:'',max:'',novo:true,vai:true,mao:true});telaImportar();scrollTo(0,document.body.scrollHeight)}));
  }else{
    var g2=el('div',undefined,'form');campo(imp.img,'exame','Exame (ex.: Ressonância)',g2);campo(imp.img,'regiao','Região (ex.: Joelho direito)',g2);campo(imp.img,'conclusao','Conclusão do laudo',g2,{area:1});campo(imp.img,'simples','Em palavras simples (opcional)',g2,{area:1});
    var l=el('label','Situação'),s=el('select');[CONVERSAR,NORMAL].forEach(function(x){s.append(new Option(x,x))});s.value=imp.img.sit;s.onchange=function(){imp.img.sit=s.value};l.append(s);g2.append(l);c.append(g2,el('p','Use "'+NORMAL+'" só se o médico ou o laudo disser isso.','suave'));
  }
  conta();c.append(salvar,el('p','O laudo fica guardado, privado, na sua pasta de exames do Drive.','suave'),botao('Descartar',function(){perguntar('Descartar esta importação?','Nada foi salvo.','Descartar',function(){impNovo();telaImportar();scrollTo(0,0)},true)},'discreto'));
}
function salvarImportado(b){
  var lab=imp.tipo==='lab',vez=vezImp,l;
  if(!imp.data){mensagem('Preencha a data.');return}
  if(imp.data>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)){mensagem('A data está no futuro.');return}
  if(lab){
    var its=imp.itens.filter(function(e){return e.vai}),nomes={},erro='';
    its=its.map(function(e){
      var k=(exames||[]).filter(function(r){return semAcento(r.exame)===semAcento(e.exame)})[0],o={exame:k?k.exame:e.exame,grupo:k?k.grupo:e.grupo||'Outros',res:e.res,uni:e.uni||'',min:e.min===undefined?'':e.min,max:e.max===undefined?'':e.max};
      if(!o.exame||o.res==='')erro=erro||'Há um resultado marcado sem nome ou sem valor.';
      else if([o.min,o.max].some(function(v){return v!==''&&typeof v!=='number'}))erro=erro||'Em '+o.exame+', o mínimo e o máximo precisam ser números.';
      else if(o.min!==''&&o.max!==''&&o.min>o.max)erro=erro||'Em '+o.exame+', o mínimo está maior que o máximo.';
      else if(nomes[o.exame])erro=erro||o.exame+' está marcado duas vezes.';
      nomes[o.exame]=1;return o;
    });
    if(erro){mensagem(erro);return}l={data:imp.data,itens:its};
  }else{if(!imp.img.exame){mensagem('Preencha o exame.');return}l={data:imp.data,exame:imp.img.exame,regiao:imp.img.regiao,conclusao:imp.img.conclusao,simples:imp.img.simples,sit:imp.img.sit}}
  b.disabled=true;recado('Guardando o laudo no Drive…',true);
  var nomeArq=imp.pdf?imp.pdf.nome:lab?'Laudo por foto':[imp.img.exame,imp.img.regiao].filter(Boolean).join(' ');
  // se a gravação falhar depois do arquivo, tentar de novo aproveita o que já foi guardado
  (imp.arq&&(imp.arq.fixo||imp.arq.data===imp.data)?Promise.resolve(imp.arq):(imp.pdf?Promise.resolve(imp.pdf.b64):pdfDeFotos(imp.fotos)).then(function(x){return servidor('guardarLaudo',{data:l.data,nome:nomeArq,b64:x})}).then(function(a){a.data=l.data;return imp.arq=a}))
  .then(function(a){l.nome=a.nome;l.link=a.link;recado('Salvando…',true);return servidor(lab?'salvarLaudo':'salvarImagem',l)})
  .then(function(r){
    tiraNovo((String(l.link).match(/[-\w]{25,}/)||[''])[0]);var visto=vez===vezImp&&impVisivel();if(vez===vezImp)imp=null;
    recado(r.novos?'Salvo: '+(lab?r.novos+(r.novos>1?' resultados':' resultado'):'exame de imagem')+(r.repetidos?' ('+r.repetidos+' já existia'+(r.repetidos>1?'m':'')+')':'')+'.':'Já estava tudo no seu histórico.');
    if(visto){exVista=lab?'hist':'img';exData=lab?l.data:'';ver('exames')}carregarExames();
  }).catch(function(e){b.disabled=false;recado('Não foi salvo: '+(e.message||e)+' Pode tentar de novo.',true)});
}
$('abaExames').onclick=function(){ver('exames');carregarExames()};

// ---------- Dietas ----------
var dietas=null,nd=null;
function carregarDietas(depois,falhou){
  if(!dietas)$('dietas').replaceChildren(el('p','Carregando…','suave'));
  google.script.run.withSuccessHandler(function(d){dietas=d;if(!$('dietas').hidden)telaDietas();mostraSinc();if(depois)depois()}).withFailureHandler(function(e){if(!dietas)$('dietas').replaceChildren(el('p','Não foi possível carregar: '+e.message,'fora'));if(falhou)falhou(e)}).telaDietas();
}
function telaDietas(){
  var c=$('dietas');c.replaceChildren();
  if(!dietas.length)c.append(el('h1','Dietas'),el('p','Ainda não há dietas. Adicione a primeira.','suave'));
  else mostrarDieta(c,dietas[0],true);
  if(dietas.length>1){
    c.append(el('h2','Planos anteriores'));
    dietas.slice(1).forEach(function(p){
      var b=el('button',undefined,'treino com'),i=el('i','🥗'),k=kcalDe(p);i.setAttribute('aria-hidden','true');
      b.append(i,el('b',p.plano),el('span',dataEx(p.data)+(k?' · '+n(k)+' kcal':''),'suave'));b.onclick=function(){rolagem=scrollY;abrirDieta(p)};c.append(b);
    });
  }
  var add=botao('+ Adicionar dieta',function(){if(!nd)ndNova();telaNovaDieta();ver('dietaNova')},'principal');add.style.marginTop='20px';
  c.append(add,el('p','O plano é o que a nutrição prescreveu. O app só organiza; não sugere nem altera a dieta.','suave'));
}
function abrirDieta(p){
  var c=$('dieta'),v=botao('← Voltar',function(){ver('dietas');scrollTo(0,rolagem)});v.style.width='auto';c.replaceChildren(v);mostrarDieta(c,p,false);ver('dieta');
}
function somaDe(p,ch){return p.refeicoes.reduce(function(a,r){return a+(+r[ch]||0)},0)}
function kcalDe(p){return somaDe(p,'kcal')}
function agoraMin(){var d=new Date();return d.getHours()*60+d.getMinutes()}
function minutosDe(r){var h=/^(\d{1,2}):(\d\d)$/.exec(r.hora);return h?+h[1]*60+ +h[2]:NaN}
/** A refeição deste horário: vale até uma hora depois do horário previsto; após a última, nenhuma. */
function refeicaoDaHora(p){
  var m=agoraMin()-60;return p.refeicoes.filter(function(r){return minutosDe(r)>=m})[0]||null;
}
function mostrarDieta(c,p,atualP){
  var vez=atualP?refeicaoDaHora(p):null,k=kcalDe(p),anos=Math.floor((Date.now()-new Date(p.data+'T12:00'))/31557600000);
  c.append(el('h1',p.plano),el('div',(atualP?'Plano mais recente · ':'')+dataEx(p.data),'suave'));
  if(atualP&&anos>=1)c.append(el('p','Este plano tem mais de '+(anos>1?anos+' anos':'1 ano')+'. Antes de seguir, confirme com quem prescreveu se ainda vale.','fora'));
  if(k){var g=el('div',undefined,'numeros quatro');numero(g,n(k),'kcal por dia');numero(g,n(somaDe(p,'prot'))+' g','proteínas');numero(g,n(somaDe(p,'carb'))+' g','carboidratos');numero(g,n(somaDe(p,'gord'))+' g','gorduras');c.append(g)}
  if(p.link)c.append(botaoOriginal('Ver o plano original',p.arquivo,p.link));
  if(p.refeicoes.length)c.append(el('h2','Refeições'));else c.append(el('p','As refeições deste plano estão só no arquivo original.','suave'));
  p.refeicoes.forEach(function(r){
    var d=el('details',undefined,'cartao refeicao'),s=el('summary'),u=el('ul');d.open=r===vez;
    if(r.hora)s.append(el('span',r.hora,'hora'));s.append(el('b',r.nome+(r===vez?(minutosDe(r)<=agoraMin()?' · agora':' · próxima'):'')));if(r.kcal)s.append(el('span',n(r.kcal)+' kcal','suave'));d.append(s);
    r.itens.forEach(function(op){var li=el('li',op[0]);op.slice(1).forEach(function(x){li.append(el('div','ou '+x,'suave'))});u.append(li)});if(r.itens.length)d.append(u);
    if(r.obs)d.append(el('p',r.obs,'suave'));
    if(r.link&&r.link!==p.link)d.append(botaoOriginal('Ver o original',r.arquivo,r.link));
    c.append(d);
  });
}
function botaoOriginal(texto,arq,link){
  var b;
  if(/\.jpe?g$|\.png$/i.test(arq))b=botao(texto,function(){visor([{id:(link.match(/[-\w]{25,}/)||[''])[0],rotulo:arq}],0,null)});
  else if(/\.pdf$/i.test(arq))b=botaoLaudo(texto,link);
  else{b=el('a',texto,'link');if(/^https:\/\//.test(link))b.href=link;b.target='_blank';b.rel='noopener';return b}
  b.style.marginTop='12px';return b;
}
/** "3 Unidade(s) média(s) (135g)" vira "3 unidades médias (135g)". */
function medida(q){
  if(/^1? ?à vontade/i.test(q))return'à vontade';
  q=q.replace(/^0[.,]5 /,'½ ').replace(/^([\d.,]+ (?:grama|mililitro)\(s\)) \(([\d.,]+) ?(?:g|ml)\)$/i,function(x,a,b){return parseFloat(a)===parseFloat(b)?a:x});
  var um=/^(?:[01](?:[.,]\d+)?|½|¼|¾)(?!\d)/.test(q);
  return q.replace(/sopa\(s\)/gi,'sopa').replace(/colher (?=de|sopa|sobremesa|café|chá)/i,um?'colher ':'colheres ').replace(/mililitro\(s\)/gi,'ml').replace(/grama\(s\)/gi,'g').replace(/ção(?:\(ões\))?(?= |$)/gi,um?'ção':'ções').replace(/colher\(es\)/gi,um?'colher':'colheres').replace(/\(s\)/g,um?'':'s')
    .replace(/(\d)\.(\d)/g,'$1,$2').replace(/[A-ZÀ-Ý]/g,function(x){return x.toLowerCase()});
}
/** Lê um plano em PDF: horário e refeição, itens com trocas, observações e a tabela de nutrientes. */
function lerDieta(ls){
  var r={plano:'',quem:'',data:'',refeicoes:[]},m=null,modo='',nut=[],cab=[],alvo=-1,soPag=/^P[áa]gina \d+/i;
  // no plano em tabela, um espaço largo separa o alimento da medida
  ls.map(function(l){return l.trim().replace(/\s{3,}/g,'\t').replace(/[^\S\t]+/g,' ')}).forEach(function(bruta,i,t){
    var l=bruta.replace(/\t/g,' '),d=l.match(/Prescrito em:? ?(\d\d)\/(\d\d)\/(\d{4})/i);if(d&&!r.data)r.data=d[3]+'-'+d[2]+'-'+d[1];
    if(!l||soPag.test(l)||m&&cab.indexOf(l)>=0)return;
    if(/^Planejamento alimentar$/i.test(l)&&i&&!r.plano){r.plano=t[i-1].replace(/\t/g,' ');cab=t.slice(0,i-1).map(function(x){return x.replace(/\t/g,' ')});cab.some(function(x){var q=x.match(/^(?:nutricionista|nutr[óo]log[oa]|m[ée]dic[oa]|dra?\.?) +(.+)$/i);if(q)r.quem=q[1].replace(/^dra?\.? +/i,'');return q});return} // o que vem antes do nome é o cabeçalho, que se repete nas folhas
    if(/^(Relat[óo]rio de nutrientes|Lista de compras|Lista de substitui)/i.test(l)){modo='fim';m=null}
    var x=l.match(/^(.+?) ([\d.]+) ?g ([\d.]+) ?g ([\d.]+) ?g ([\d.]+) ?kcal$/i);
    if(modo==='fim'){if(x)nut.push(x);return}
    var h=l.match(/^(\d{1,2}):(\d\d) ?[-–] ?(.+)$/);
    if(h){m={hora:('0'+h[1]).slice(-2)+':'+h[2],nome:h[3].replace(/[\s–-]+$/,''),itens:[],obs:'',kcal:'',prot:'',carb:'',gord:''};r.refeicoes.push(m);modo='itens';alvo=-1;return}
    if(!m)return;
    if(/^Observa[çc][õo]es:?$/i.test(l)){modo='obs';return}
    if(modo==='obs'){m.obs+=(m.obs?'\n':'')+l;return}
    var tr=l.match(/^• ?Op[çc][õo]es de substitui[çc][ãa]o para (.+?):?$/i);
    if(tr){alvo=-1;m.itens.forEach(function(x,k){if(x.indexOf(tr[1]+' - ')===0)alvo=k});if(alvo<0)m.itens.push(l);return}
    if(alvo>=0&&!/^- /.test(l)){m.itens[alvo]+=' - ou - '+l;return}
    if(/^[^-\t][^\t]*\t[\d½¼¾][^\t]*$/.test(bruta)){m.itens.push(bruta.replace('\t',' - '));return}
    if(/^- /.test(l)&&!/^- (ou -|[\d½¼¾])/.test(l))m.itens.push(l.slice(2));else if(m.itens.length)m.itens[m.itens.length-1]+=' '+l;else m.itens.push(l);
  });
  r.refeicoes.forEach(function(m){
    m.itens=m.itens.map(function(i){return i.split(/ - ou - /i).map(function(o){
      var q=o.replace(/^\*/,'').match(/^(.*?)\*? - ((?:[\d½¼¾]|À vontade).*)$/i);return q?q[1].trim()+': '+medida(q[2]):o.replace(/^\*/,'').trim();
    }).join(' OU ')}).join('\n');
    var k=-1;nut.some(function(x,i){if(semAcento(x[1])===semAcento(m.nome)){k=i;return true}});
    if(k>=0){var x=nut.splice(k,1)[0];m.prot=+x[2];m.gord=+x[3];m.carb=+x[4];m.kcal=+x[5]}
  });
  return r;
}
/** Nome padrão do plano: "Julho 2024, Nome de quem prescreveu". */
function nomePlano(d){
  var m=/^(\d{4})-(\d\d)/.exec(d.data);if(!m)return'';
  return['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][m[2]-1]+' '+m[1]+(d.quem?', '+d.quem:'');
}
function ndNova(){nd={quem:'',data:'',refeicoes:[],pdf:null,fotos:[],aviso:''}}
function receberDieta(fs,trocar){
  var eu=nd,pdf=fs.filter(function(f){return f.type==='application/pdf'||/\.pdf$/i.test(f.name)})[0];
  function pronto(){recado('');if(nd===eu&&!$('dietaNova').hidden)telaNovaDieta()}
  function erro(e){recado('Não deu certo: '+(e&&e.name==='PasswordException'?'o PDF tem senha.':e&&e.message||e))}
  if(pdf){
    if(pdf.size>20*1048576){mensagem('O arquivo passa de 20 MB.');return}
    if(eu.refeicoes.length&&!trocar){perguntar('Trocar o que está na tela?','As refeições serão substituídas pelo conteúdo deste PDF.','Trocar',function(){receberDieta(fs,true)});return}
    recado('Lendo o plano…',true);
    Promise.all([lerPdf(),lerArquivo(pdf,'readAsDataURL')]).then(function(x){
      var t=atob(x[1].split(',')[1]),b=new Uint8Array(t.length);for(var i=0;i<t.length;i++)b[i]=t.charCodeAt(i);
      return x[0].getDocument({data:b,isEvalSupported:false}).promise.then(function(d){return linhasPdf(d).then(function(ls){
        var r=lerDieta(ls);eu.pdf={b64:x[1].split(',')[1],nome:pdf.name,doc:d};eu.fotos=[];eu.arq=pdf.drive||null;eu.quem=r.quem||eu.quem;eu.data=r.data||eu.data;eu.refeicoes=r.refeicoes;
        eu.aviso=r.refeicoes.length?'':'Não reconheci as refeições neste PDF. Você pode salvar só o arquivo ou digitar as refeições.';
      })});
    }).then(pronto,erro);return;
  }
  if(eu.fotos.length+fs.length>FOLHAS_MAX){mensagem('São até '+FOLHAS_MAX+' folhas.');return}
  var fila=Promise.resolve();recado('Preparando…',true);
  fs.forEach(function(f){fila=fila.then(function(){return prepararFoto(f)}).then(function(x){eu.fotos.push(x);eu.pdf=null;eu.arq=null})});fila.then(pronto,erro);
}
function telaNovaDieta(){
  var c=$('dietaNova'),v=botao('← Voltar',function(){ver('dietas')}),f=el('div',undefined,'form');v.style.width='auto';
  function campo(o,ch,rot,pai,tipo){
    var l=el('label',rot),x=el(tipo==='area'?'textarea':'input');if(tipo==='area')x.rows=Math.min(9,Math.max(3,String(o[ch]).split('\n').length+2));else if(tipo)x.type=tipo;
    x.value=o[ch]||'';x.oninput=function(){o[ch]=x.value.trim()};l.append(x);pai.append(l);
  }
  c.replaceChildren(v,el('h1','Adicionar dieta'),el('p','Escolha o plano em PDF ou fotos das folhas. Também dá para só digitar. Nada é gravado antes de você conferir.','suave'));
  origens(c,'Plano em PDF',receberDieta);
  if(nd.pdf||nd.fotos.length){
    var fs=[];if(nd.pdf)for(var i=1;i<=nd.pdf.doc.numPages;i++)fs.push(folhaPdf(nd.pdf.doc,i,''));else fs=nd.fotos.map(function(x,i){return{id:'',rotulo:'Folha '+(i+1),grande:x.url}});
    var ln=el('div',undefined,'linha');ln.append(botao('Ver '+(fs.length>1?'as '+fs.length+' folhas':'a folha'),function(){visor(fs,0,null)}),botao('Remover arquivo',function(){nd.pdf=null;nd.fotos=[];nd.arq=null;telaNovaDieta()}));c.append(ln);
  }
  if(nd.aviso)c.append(el('p',nd.aviso,'fora'));
  campo(nd,'data','Data do plano',f,'date');campo(nd,'quem','Quem prescreveu',f);
  var nm=el('p','','suave');function mostraNome(){nm.textContent=nd.data?'Nome do plano: '+nomePlano(nd):'O nome do plano é montado com o mês, o ano e quem prescreveu.'}f.oninput=f.onchange=mostraNome;mostraNome();
  c.append(f,nm,el('h2','Refeições'));
  c.append(el('p',nd.refeicoes.length?'Confira com o plano. Um alimento por linha; use OU em maiúsculas entre as trocas.':'Opcional. Sem refeições, o app guarda o arquivo para consulta. Fotos não são lidas automaticamente aqui.','suave'));
  nd.refeicoes.forEach(function(r,i){
    var k=el('div',undefined,'cartao form'),l=el('div',undefined,'linha');campo(r,'hora','Horário',l,'time');campo(r,'nome','Refeição',l);k.append(l);
    campo(r,'itens','Alimentos',k,'area');campo(r,'obs','Observação',k,'area');
    if(r.kcal!=='')k.append(el('p',n(r.kcal)+' kcal · '+n(r.prot,1)+' g proteínas · '+n(r.carb,1)+' g carboidratos · '+n(r.gord,1)+' g gorduras','suave'));
    k.append(botao('Remover refeição',function(){var tirar=function(){nd.refeicoes.splice(i,1);var y=scrollY;telaNovaDieta();scrollTo(0,y)};if(!r.nome&&!r.itens)tirar();else perguntar('Remover esta refeição?',r.nome||'','Remover',tirar,true)},'discreto'));c.append(k);
  });
  var add=botao('+ Adicionar refeição',function(){nd.refeicoes.push({hora:'',nome:'',itens:'',obs:'',kcal:'',prot:'',carb:'',gord:''});var y=scrollY;telaNovaDieta();scrollTo(0,y)}),sv=botao('Salvar dieta',function(){salvarNovaDieta(sv)},'principal');sv.style.marginTop='16px';
  c.append(add,sv,botao('Descartar',function(){perguntar('Descartar esta dieta?','Nada foi salvo.','Descartar',function(){nd=null;ver('dietas')},true)},'discreto'));
}
function salvarNovaDieta(b){
  var eu=nd,rs=eu.refeicoes.filter(function(r){return r.nome||r.itens||r.obs||r.hora}),tem=eu.pdf||eu.fotos.length;
  if(!eu.data||!eu.quem){mensagem('Preencha a data e quem prescreveu.');return}
  eu.plano=nomePlano(eu);
  if(rs.some(function(r){return!r.nome})){mensagem('Há uma refeição sem nome.');return}
  if(!rs.length&&!tem){mensagem('Inclua um arquivo ou pelo menos uma refeição.');return}
  b.disabled=true;recado('Salvando…',true);
  // se a gravação falhar depois do arquivo, tentar de novo aproveita o que já foi guardado
  var ch=eu.data+eu.plano;
  (!tem?Promise.resolve({nome:'',link:''}):eu.arq&&(eu.arq.fixo||eu.arq.ch===ch)?Promise.resolve(eu.arq):(eu.pdf?Promise.resolve(eu.pdf.b64):pdfDeFotos(eu.fotos)).then(function(x){return servidor('guardarLaudo',{data:eu.data,nome:eu.plano,b64:x,dieta:true})}).then(function(a){a.ch=ch;return eu.arq=a}))
  .then(function(a){return servidor('salvarDieta',{data:eu.data,plano:eu.plano,arquivo:a.nome,link:a.link,refeicoes:rs.map(function(r){return{hora:r.hora,nome:r.nome,itens:r.itens.split('\n').map(function(x){return x.trim()}).filter(Boolean).join('\n'),obs:r.obs,kcal:r.kcal,prot:r.prot,carb:r.carb,gord:r.gord}})})})
  .then(function(){var visto=nd===eu&&!$('dietaNova').hidden;if(eu.arq&&eu.arq.id)tiraNovo(eu.arq.id);if(nd===eu)nd=null;recado('Dieta salva.');if(visto)ver('dietas');carregarDietas()})
  .catch(function(e){b.disabled=false;recado('Não foi salvo: '+(e.message||e)+' Pode tentar de novo.',true)});
}
$('abaDietas').onclick=function(){ver('dietas');if(dietas)telaDietas();carregarDietas()};

$('abaLista').onclick=function(){ver('lista')};$('abaMusc').onclick=function(){programas();ver('musc')};
// ---------- Dia a dia ----------
var diario=null,dPeriodo=30,DIA=864e5;
function numDia(d){return Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8))/DIA}
function txtDia(x,o){return new Date(x*DIA).toLocaleDateString('pt-BR',Object.assign({timeZone:'UTC'},o||{day:'2-digit',month:'short',year:'numeric'}))}
function mediana(v){v=v.slice().sort(function(a,b){return a-b});var m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2}
function horas(h){var m=Math.round(h*60);return Math.floor(m/60)+'h'+dois(m%60)}
// vao: maior intervalo, em dias, que a linha atravessa; medidas raras, como o peso, atravessam mais
var MEDIDAS=[
  {nome:'Sono',casas:1,barras:true,cor:'sono',mostra:horas,por:' por noite'},
  {nome:'Passos',casas:0,barras:true,cor:'passos',por:' por dia'},
  {nome:'Batimento médio',un:' bpm',casas:0,barras:true,corte:true,cor:'media',nota:'O Zepp marca cerca de 4 batimentos a menos que o Google Fit. Diferença pequena entre épocas pode ser só a troca de fonte.'},
  {nome:'Batimento em repouso',un:' bpm',casas:0,barras:true,corte:true,cor:'repouso',nota:'Existe nos dias que vieram do Google Fit ou da ligação automática com o relógio.'},
  {nome:'Peso',un:' kg',casas:1,vao:120,corpo:true,barras:true,corte:true,cor:'peso'},
  {nome:'Gordura corporal',un:'%',casas:1,vao:120,corpo:true,barras:true,corte:true,cor:'gordura',nota:'Estimativa da balança. Vale mais a tendência do que um número isolado.'}
];
// barras: barra em vez de linha. corte: o eixo não começa em zero (senão todas as barras pareceriam iguais) e a tela avisa.
function mostraMed(m,v){return m.mostra?m.mostra(v):n(v,m.casas)+(m.un||'')}
function carregarDiario(depois,falhou){
  if(!diario)$('diario').replaceChildren(el('p','Carregando…','suave'));
  google.script.run.withSuccessHandler(function(r){diario=montarDiario(r);try{localStorage.setItem('saude_diario',JSON.stringify(r))}catch(e){} // sem espaço, só demora mais a abrir
    if(!$('diario').hidden)telaDiario();mostraSinc();if(depois)depois()}).withFailureHandler(function(e){if(!diario)$('diario').replaceChildren(el('p','Não foi possível carregar: '+e.message,'fora'));if(falhou)falhou(e)}).telaDiario();
}
/** Uma série [dia, valor] por medida, da mais antiga à mais nova. */
function montarDiario(r){
  var hj=numDia(hojeLocal()),ult,por={},peso={},gord={},s={Sono:[],Passos:[],'Batimento médio':[],'Batimento em repouso':[]},fim=-1/0;
  r.corpo.slice().reverse().forEach(function(l){var d=numDia(l[0]);if(l[1]!=='')peso[d]=l[1];if(l[2]!=='')gord[d]=l[2]});
  r.dias.forEach(function(l){
    var d=numDia(l[0]);if(l[2]!==''&&peso[d]===undefined)peso[d]=l[2];
    por[d]={passos:l[1],media:l[3],sono:l[5],dormiu:l[7],acordou:l[8],profundo:l[6],rem:l[9]===undefined?'':l[9]};
    // o dia de hoje ainda não acabou: aparece no painel, mas não entra nas médias de passos e batimentos
    [['Passos',1],['Batimento médio',3],['Batimento em repouso',4],['Sono',5]].forEach(function(k){if(l[k[1]]!==''&&(k[1]>3||d!==hj))s[k[0]].push([d,l[k[1]]])});
    if((l[1]||l[3]||l[5])&&!(d<ult))ult=d;
  });
  (r.noites||[]).forEach(function(l){var o=por[numDia(l[0])];if(o){o.batSono=l[1];o.resp=l[2];o.acordado=l[3];o.fases=l[4]}});
  function lista(o){return Object.keys(o).map(function(d){return[+d,o[d]]})}
  s.Peso=lista(peso);s['Gordura corporal']=lista(gord);
  for(var k in s){s[k].sort(function(a,b){return a[0]-b[0]});if(s[k].length)fim=Math.max(fim,s[k][s[k].length-1][0])}
  // o peso pode ser digitado em qualquer dia; as médias e o aviso de atraso seguem o relógio
  var rel=Math.max.apply(null,['Passos','Sono','Batimento médio'].map(function(k){var v=s[k];return v.length?v[v.length-1][0]:-1/0}));
  return{por:por,relogio:r.relogio||0,ult:ult,s:s,fim:fim,rel:isFinite(rel)?rel:fim};
}
function recorte(v,de,ate){return v.filter(function(p){return p[0]>=de&&p[0]<=ate})}
function telaDiario(){
  var c=$('diario');c.replaceChildren(el('h1','Dia a dia'));
  var imp=pedeRelogio();
  var rp=el('div');botaoPeso(rp);
  if(!isFinite(diario.fim)){c.append(el('p','Ainda não há dados. Registre o peso ou ligue o relógio.','suave'),rp,imp);return}
  var fim=diario.fim,rel=diario.rel,s=diario.s,hoje=numDia(hojeLocal()),t=el('div',undefined,'numeros tres');
  function dm(x){return txtDia(x,{day:'2-digit',month:'2-digit'})}
  // média dos últimos 7 dias, com as datas que realmente têm registro
  function sete(nomeS,mostra,rot,tit){
    var v=recorte(s[nomeS],rel-6,rel),a=v.length&&v[0][0],b=v.length&&v[v.length-1][0];
    if(!v.length){cada('–',tit||nomeS,'sem registro','');return}
    cada(mostra(v.reduce(function(q,p){return q+p[1]},0)/v.length),tit||nomeS,v.length>1?rot:'no dia',a===b?dm(a):dm(a)+' a '+dm(b));
  }
  function cada(v,tit,emb,quando){var d=el('div');d.append(el('span',tit),el('b',v),el('span',emb),el('span',quando));t.append(d)}
  sete('Sono',horas,'média por noite');sete('Passos',function(v){return n(v)},'média por dia');sete('Batimento médio',function(v){return n(v)+' bpm'},'média por dia','Batimento');
  alertaRelogio(c);var pn=el('div');pn.id='painel';c.append(pn);painel();
  c.append(el('h2','Últimos 7 dias com registro'),t);
  if(hoje-rel>35&&!diario.relogio)c.append(el('p','Passos e sono pararam há '+(hoje-rel)+' dias. Ligue o relógio ou use um arquivo novo do Zepp, no fim desta tela.','fora'));
  var f=el('div',undefined,'sub');f.setAttribute('role','group');f.setAttribute('aria-label','Período');
  [[30,'30 dias'],[90,'90 dias'],[365,'1 ano'],[0,'Tudo']].forEach(function(o){
    var b=botao(o[1],function(){dPeriodo=o[0];var y=scrollY;telaDiario();scrollTo(0,y)});b.setAttribute('aria-pressed',dPeriodo===o[0]);f.append(b)});
  c.append(f);
  function cartoes(corpo){MEDIDAS.forEach(function(m){if(!!m.corpo===corpo&&s[m.nome].length)cartaoMedida(c,m,s[m.nome],fim)})}
  cartoes(false);
  c.append(el('h2','Peso e medidas'),rp);cartoes(true);
  imp.style.marginTop='8px';c.append(imp,el('p','Passos, sono e batimentos são medidos no pulso: servem para acompanhar a tendência, não para diagnóstico.','suave'));
}
// ---------- Painel do dia e da semana ----------
var diaVisto=null,METAS_DIA={passos:8000,sono:7,treino:150};
function metasDia(){return Object.assign({},METAS_DIA,lembrar('saude_metas')||{})}
function diaDe(ms){var d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DIA}
/** Treinos dos 7 dias que terminam no dia pedido. */
function semanaAte(x){return treinos.filter(function(t){var d=diaDe(t.inicio);return d>x-7&&d<=x}).sort(function(a,b){return b.inicio-a.inicio})}
function minTreino(v){return v.reduce(function(a,t){return a+t.min},0)}
function painel(){
  var c=$('painel');if(!c)return;c.replaceChildren();
  var hoje=numDia(hojeLocal()),x=diaVisto===null?(diario.ult===undefined?diario.rel:diario.ult):diaVisto;if(isFinite(x))cartaoDia(c,Math.min(x,hoje),hoje);
  if(treinos.length)cartaoSemana(c,hoje);
}
/** O dia escolhido: sono, passos e minutos de treino, cada um contra a sua meta. */
function cartaoDia(c,x,hoje){
  var d=diario.por[x]||{},m=metasDia(),k=el('div',undefined,'cartao dia'),top=el('div',undefined,'diatopo'),min=minTreino(semanaAte(x));
  var pri=Math.min.apply(null,Object.keys(diario.por).map(Number));
  function ir(p){return function(){diaVisto=x+p;painel();var b=$('painel').querySelectorAll('.diatopo button')[p<0?0:1];if(!b.disabled)b.focus({preventScroll:true})}}
  var a=botao('‹',ir(-1),'mini','Dia anterior'),p=botao('›',ir(1),'mini','Dia seguinte');a.disabled=!(x>pri);p.disabled=x>=hoje;
  var q=hoje-x,tit=el('div');tit.append(el('b',q===0?(d.passos?'Hoje, até agora':'Hoje'):q===1?'Ontem':txtDia(x,{weekday:'long'}).replace(/^./,function(l){return l.toUpperCase()})),el('div',txtDia(x),'suave'));top.append(a,tit,p);k.append(top);
  // três medidores: arco do sono, círculo dos passos e arco do treino
  var s=svg('svg',{viewBox:'0 0 340 150',role:'img','aria-label':'Sono: '+(d.sono?horas(d.sono):'sem registro')+'. Passos: '+(d.passos?n(d.passos):'sem registro')+'. Treino em 7 dias: '+n(min)+' minutos.'},k);
  function anel(R,ini,fim,f,cor,lado){
    function pt(g){g=g*Math.PI/180;return(170+R*Math.cos(g)).toFixed(1)+' '+(75+R*Math.sin(g)).toFixed(1)}
    function arco(ate,op,at){if(Math.abs(ate-ini)>=360)svg('circle',{cx:170,cy:75,r:R,fill:'none',stroke:cor,'stroke-width':9,opacity:op},s);
      else svg('path',{d:'M'+pt(ini)+'A'+R+' '+R+' 0 '+(Math.abs(ate-ini)>180?1:0)+' '+(ate>ini?1:0)+' '+pt(ate),fill:'none',stroke:cor,'stroke-width':9,'stroke-linecap':'round',opacity:op},s)}
    arco(fim,.2);f=Math.min(1,f||0);if(f>.01)arco(ini+(fim-ini)*f,1);
  }
  function txt(x,y,t,cl,cor){var e=svg('text',{x:x,y:y,'text-anchor':'middle','class':cl},s);if(cor)e.style.fill=cor;e.textContent=t}
  anel(54,-90,270,d.passos/m.passos,'var(--g-passos)');anel(70,130,230,d.sono/m.sono,'var(--g-sono)');anel(70,50,-50,min/m.treino,'var(--g-gordura)');
  txt(170,78,d.passos?n(d.passos):'–','v1');txt(170,96,'passos','r');
  txt(48,72,d.sono?horas(d.sono):'–','v2');txt(48,90,'sono','r');
  txt(292,72,treinos.length?n(min)+' min':'–','v2');txt(292,90,'treino, 7 dias','r');
  if(!d.passos&&!d.sono&&!d.media)k.append(el('p',q===0?(diario.relogio?'Os dados de hoje ainda não chegaram do relógio.':'Os dados de hoje aparecem depois de ligar o relógio ou usar um arquivo do Zepp.'):'Sem dados do relógio neste dia.','suave'));
  else{var l=el('div',undefined,'dialinha');[['Dormiu',d.dormiu],['Acordou',d.acordou],['Batimento médio',d.media?n(d.media)+' bpm':'']].forEach(function(o){var e=el('div');e.append(el('b',o[1]||'–'),el('span',o[0]));l.append(e)});k.append(l)}
  if(d.sono)k.append(botao('Ver o sono em detalhe →',function(){rolagem=scrollY;ver('sono');telaSono(x)}));
  k.append(botao('Metas: '+n(m.passos)+' passos, '+horas(m.sono)+' de sono, '+n(m.treino)+' min de treino · alterar',function(){formMetas(k,m)},'discreto'));c.append(k);
}
function formMetas(k,m){
  var f=el('div',undefined,'form'),i={},l=el('div',undefined,'linha');
  [['passos','Passos por dia',m.passos],['sono','Horas de sono por noite',String(m.sono).replace('.',',')],['treino','Minutos de treino em 7 dias',m.treino]].forEach(function(o){var e=el('label',o[1]);i[o[0]]=el('input');i[o[0]].value=o[2];i[o[0]].inputMode='decimal';e.append(i[o[0]]);f.append(e)});
  l.append(botao('Salvar',function(){
    var v={passos:numeroBr(i.passos.value),sono:numeroBr(i.sono.value),treino:numeroBr(i.treino.value)};
    if(!(v.passos>=500&&v.passos<=100000&&v.sono>=3&&v.sono<=14&&v.treino>=10&&v.treino<=3000)){recado('Confira as metas, por exemplo 8000, 7 e 150.');return}
    guardar('saude_metas',v);painel();
  },'principal'),botao('Cancelar',painel));f.append(el('p','Ficam guardadas neste aparelho. A Organização Mundial da Saúde sugere de 150 a 300 minutos por semana de atividade moderada.','suave'),l);
  k.replaceChildren(el('h2','Metas'),f);
}
/** 23:30 vira -30 e 06:00 vira 360: minutos contados da meia-noite, para a noite ficar inteira. */
function minNoite(t){var a=/^(\d\d):(\d\d)$/.exec(t||'');if(!a)return null;var m=a[1]*60+ +a[2];return m>=960?m-1440:m}
function hmNoite(m){m=(Math.round(m)+1440)%1440;return Math.floor(m/60)+':'+dois(m%60)}
/** A noite inteira, fase por fase: acordado em cima, profundo embaixo. */
function linhaFases(k,d){
  var NV={A:[0,'media'],R:[1,'peso'],L:[2,'passos'],P:[3,'sono']},f=d.fases.split(' ').map(function(x){return[x[0],+x.slice(1)]}).filter(function(x){return NV[x[0]]&&x[1]>0}),tot=f.reduce(function(a,x){return a+x[1]},0),W=340,p=66;if(!tot)return;
  var s=svg('svg',{viewBox:'0 0 '+W+' 112',role:'img','aria-label':'Fases do sono ao longo da noite.'},k);
  ['Acordado','REM','Leve','Profundo'].forEach(function(t,i){svg('text',{x:0,y:18+i*22,'class':'r'},s).textContent=t;svg('line',{x1:p,x2:W,y1:14+i*22,y2:14+i*22,stroke:'var(--linha)'},s)});
  f.forEach(function(x){var w=x[1]/tot*(W-66),z=NV[x[0]];svg('rect',{x:p.toFixed(1),y:6+z[0]*22,width:Math.max(1,w).toFixed(1),height:16,rx:Math.min(3,w/2).toFixed(1),fill:'var(--g-'+z[1]+')'},s);p+=w});
  svg('text',{x:66,y:108,'class':'r'},s).textContent=d.dormiu;svg('text',{x:W,y:108,'text-anchor':'end','class':'r'},s).textContent=d.acordou;
}
function telaSono(x){
  var c=$('sono'),v=botao('← Voltar',function(){diaVisto=x;ver('diario');painel();scrollTo(0,rolagem)}),d=diario.por[x]||{},meta=metasDia().sono,noites=Object.keys(diario.por).map(Number).filter(function(k){return diario.por[k].sono}).sort(function(a,b){return a-b});v.style.width='auto';
  c.replaceChildren(v,el('h1','Sono'));if(!noites.length){c.append(el('p','Ainda não há noites registradas.','suave'));return}
  var k=el('div',undefined,'cartao dia'),top=el('div',undefined,'diatopo'),tit=el('div'),ant=noites.filter(function(q){return q<x}).pop(),pro=noites.filter(function(q){return q>x})[0];
  function ir(q){return function(){telaSono(q)}}
  var a=botao('‹',ir(ant),'mini','Noite anterior'),p=botao('›',ir(pro),'mini','Noite seguinte');a.disabled=ant===undefined;p.disabled=pro===undefined;
  tit.append(el('b',d.sono?horas(d.sono):'Sem registro'),el('div','noite até '+txtDia(x,{weekday:'short',day:'2-digit',month:'short',year:'numeric'}),'suave'));tit.firstChild.style.fontSize='28px';top.append(a,tit,p);k.append(top);c.append(k);
  if(d.sono){
    // fases: o que não é profundo nem REM é sono leve
    var f=[['Profundo',+d.profundo||0,'sono'],['Leve',Math.max(0,d.sono-(+d.profundo||0)-(+d.rem||0)),'passos'],['REM',+d.rem||0,'peso']],b=el('div',undefined,'duas'),l=el('div',undefined,'dialinha');
    f.forEach(function(z){var i=el('i'),e=el('div'),h=el('b',z[1]?horas(z[1]):'–');i.style.cssText='flex:'+z[1]+';background:var(--g-'+z[2]+')';if(z[1])b.append(i);h.style.color='var(--g-'+z[2]+')';e.append(h,el('span',z[0]+(z[1]?' · '+Math.round(z[1]/d.sono*100)+'%':'')));l.append(e)});
    b.style.height='18px';k.append(b,l);
    var dif=Math.round((d.sono-meta)*60);k.append(el('p',(d.dormiu&&d.acordou?'Das '+hmNoite(minNoite(d.dormiu))+' às '+hmNoite(minNoite(d.acordou))+'. ':'')+(dif<0?'Faltaram '+(dif<=-60?horas(-dif/60):-dif+' min')+' para a sua meta de '+horas(meta)+'.':'Meta de '+horas(meta)+' cumprida.'),'suave'));
  }
  if(d.fases)linhaFases(k,d);
  if(d.batSono||d.resp||d.acordado!==undefined&&d.acordado!==''){var ex=el('div',undefined,'dialinha');
    [['Batimento dormindo',d.batSono?n(d.batSono)+' bpm':''],['Respirações por min',d.resp?n(d.resp,1):''],['Acordado',d.acordado!==''&&d.acordado!==undefined?n(d.acordado)+' min':'']].forEach(function(o){var e=el('div');e.append(el('b',o[1]||'–'),el('span',o[0]));ex.append(e)});k.append(ex)}
  function semana(ate){var r=[];for(var i=ate-6;i<=ate;i++){var q=diario.por[i];if(q&&q.sono)r.push(Object.assign({d:i},q))}return r}
  function media(r,g){var y=r.map(g).filter(function(z){return z!==''&&z!==null&&z!==undefined});return y.length?y.reduce(function(q,z){return q+z},0)/y.length:null}
  var sem=semana(x),antes=semana(x-7),W=340,X=function(q){return 62+(q-x+6)*(W-84)/6};
  function dias(s,y){for(var q=x-6;q<=x;q++){if(q===x)svg('rect',{x:X(q)-19,y:4,width:38,height:y+4,rx:8,fill:'var(--linha)',opacity:.45},s)}for(q=x-6;q<=x;q++)svg('text',{x:X(q),y:y,'text-anchor':'middle','class':'r'},s).textContent=txtDia(q,{weekday:'short'}).replace('.','')}
  if(!sem.length)return;
  // 1. tempo de sono, com as fases empilhadas
  var k1=el('div',undefined,'cartao dia');k1.append(el('h2','Tempo de sono em 7 noites'));c.append(k1);
  var hi=Math.max(meta,8,Math.ceil(Math.max.apply(null,sem.map(function(q){return q.sono})))),Y=function(h){return 132-h/hi*106},s=svg('svg',{viewBox:'0 0 '+W+' 156',role:'img','aria-label':sem.map(function(q){return txtDia(q.d,{weekday:'long'})+' '+horas(q.sono)}).join(', ')+'.'},k1);dias(s,150);
  [0,4,8].forEach(function(h){svg('line',{x1:38,x2:W-4,y1:Y(h),y2:Y(h),stroke:'var(--linha)'},s);svg('text',{x:32,y:Y(h)+4,'text-anchor':'end','class':'r'},s).textContent=h+'h'});
  sem.forEach(function(q){
    var y=Y(0),pa=[[+q.profundo||0,'sono'],[Math.max(0,q.sono-(+q.profundo||0)-(+q.rem||0)),'passos'],[+q.rem||0,'peso']];
    pa.forEach(function(z){if(!z[0])return;var h=z[0]/hi*106;y-=h;svg('rect',{x:X(q.d)-9,y:y,width:18,height:Math.max(1,h-1.5),rx:2,fill:'var(--g-'+z[1]+')'},s)});
    svg('text',{x:X(q.d),y:16,'text-anchor':'middle','class':'r'},s).textContent=horas(q.sono);
  });
  svg('line',{x1:38,x2:W-4,y1:Y(meta),y2:Y(meta),stroke:'var(--texto)','stroke-width':1.2,'stroke-dasharray':'6 4',opacity:.7},s);
  var ms=media(sem,function(q){return q.sono}),ma=media(antes,function(q){return q.sono}),dm=ma===null?0:Math.round((ms-ma)*60);
  k1.append(el('p','Média de '+horas(ms)+' por noite'+(ma===null?'':dm?', '+(Math.abs(dm)>=60?horas(Math.abs(dm)/60):Math.abs(dm)+' min')+(dm>0?' a mais':' a menos')+' que nos 7 dias anteriores':', igual aos 7 dias anteriores')+'. A linha tracejada é a sua meta.','suave'));
  // batimento dormindo, quando a ligação automática trouxe
  var bn=sem.filter(function(q){return q.batSono});
  if(bn.length>1){
    var kb=el('div',undefined,'cartao dia'),vb=bn.map(function(q){return q.batSono}),b0=Math.min.apply(null,vb)-4,b1=Math.max.apply(null,vb)+4,Q=function(v){return 28+(b1-v)/(b1-b0)*66};kb.append(el('h2','Batimento dormindo'));c.append(kb);
    var s3=svg('svg',{viewBox:'0 0 '+W+' 124',role:'img','aria-label':bn.map(function(q){return txtDia(q.d,{weekday:'long'})+' '+q.batSono}).join(', ')+' batimentos por minuto.'},kb);dias(s3,118);
    bn.forEach(function(q,i){if(i&&q.d-bn[i-1].d===1)svg('line',{x1:X(bn[i-1].d),y1:Q(bn[i-1].batSono),x2:X(q.d),y2:Q(q.batSono),stroke:'var(--g-media)','stroke-width':2},s3)});
    bn.forEach(function(q){svg('circle',{cx:X(q.d),cy:Q(q.batSono),r:4.5,fill:'var(--cartao)',stroke:'var(--g-media)','stroke-width':2.5},s3);svg('text',{x:X(q.d),y:Q(q.batSono)-10,'text-anchor':'middle','class':'r'},s3).textContent=q.batSono});
  }
  // 2. regularidade: de que horas a que horas
  var r=sem.map(function(q){return{d:q.d,i:minNoite(q.dormiu),f:minNoite(q.acordou)}}).filter(function(q){return q.i!==null&&q.f!==null&&q.f>q.i});if(!r.length)return;
  var k2=el('div',undefined,'cartao dia'),lo=Math.floor(Math.min.apply(null,r.map(function(q){return q.i}))/60)*60,hf=Math.ceil(Math.max.apply(null,r.map(function(q){return q.f}))/60)*60,Z=function(m){return 26+(m-lo)/(hf-lo)*118};k2.append(el('h2','Hora de dormir e de acordar'));c.append(k2);
  var s2=svg('svg',{viewBox:'0 0 '+W+' 186',role:'img','aria-label':r.map(function(q){return txtDia(q.d,{weekday:'long'})+', das '+hmNoite(q.i)+' às '+hmNoite(q.f)}).join('; ')+'.'},k2);dias(s2,180);
  [lo,Math.round((lo+hf)/120)*60,hf].forEach(function(m){svg('line',{x1:42,x2:W-4,y1:Z(m),y2:Z(m),stroke:'var(--linha)'},s2);svg('text',{x:36,y:Z(m)+4,'text-anchor':'end','class':'r'},s2).textContent=hmNoite(m)});
  r.forEach(function(q){svg('rect',{x:X(q.d)-8,y:Z(q.i),width:16,height:Z(q.f)-Z(q.i),rx:6,fill:'var(--g-sono)'},s2);svg('text',{x:X(q.d),y:Z(q.i)-5,'text-anchor':'middle','class':'r'},s2).textContent=hmNoite(q.i);svg('text',{x:X(q.d),y:Z(q.f)+14,'text-anchor':'middle','class':'r'},s2).textContent=hmNoite(q.f)});
  function varia(g){var y=r.map(g),q=Math.max.apply(null,y)-Math.min.apply(null,y);return{m:q,t:q>=60?horas(q/60):q+' min'}}
  if(r.length>2){var vi=varia(function(q){return q.i}),vf=varia(function(q){return q.f});k2.append(el('p','A hora de dormir variou '+vi.t+' e a de acordar, '+vf.t+'.'+(Math.max(vi.m,vf.m)>=90?' Horários parecidos todos os dias ajudam o sono.':''),'suave'))}
  c.append(el('p','Sono medido no pulso: serve para acompanhar a tendência, não para diagnóstico.','suave'));
}
/** Treinos dos últimos 7 dias: quanto foi resistência, quanto foi força, e o último treino. */
function cartaoSemana(c,hoje){
  var v=semanaAte(hoje),k=el('div',undefined,'cartao dia'),ult=treinos.reduce(function(a,b){return b.inicio>a.inicio?b:a}),q=[[],[],[]];
  v.forEach(function(t){q[/WeightTraining|Crossfit|Workout|Muscula/.test(t.tipo)?1:/Yoga|Pilates/.test(t.tipo)?2:0].push(t)});
  k.append(el('h2','Treinos nos últimos 7 dias'));
  if(v.length){
    var tot=minTreino(v),r=minTreino(q[0]),f=minTreino(q[1]),o=tot-r-f,barra=el('div',undefined,'duas'),leg=el('div',undefined,'dualeg');
    k.append(el('p',v.length+(v.length>1?' treinos':' treino')+' · '+tempo(tot),'suave'));
    [['Resistência',r,'passos'],['Força',f,'peso'],['Outros',o,'gordura']].forEach(function(z,j){
      if(j===2&&!q[2].length)return;var i=el('i'),e=el('div');i.style.cssText='flex:'+z[1]+';background:var(--g-'+z[2]+')';if(z[1])barra.append(i);
      var b=el('b',(tot?Math.round(z[1]/tot*100):0)+'%');b.style.color='var(--g-'+z[2]+')';e.append(b,el('span',z[0]),el('span',tempo(z[1])));leg.append(e)});
    k.append(barra,leg);
  }else k.append(el('p','Nenhum treino neste período.','suave'));
  k.append(el('h3','Último treino'));var b=botao('',function(){rolConq=scrollY;abrir(ult,'diario')},'treino com'),sel=resumoConquistas(ult);
  b.append(el('i',ICONES[ult.tipo]||'🏅'),el('b',ult.titulo||nome(ult.tipo)),el('span',[data(ult.inicio),tempo(ult.min),ult.km?n(ult.km,2)+' km':'',ritmo(ult.tipo,ult.km,ult.min)].filter(Boolean).join(' · '),'suave'));if(sel)b.append(el('span',sel,'conq'));k.append(b);c.append(k);
}
// ---------- Registrar peso ----------
function botaoPeso(x){
  var l=el('div',undefined,'linha');l.style.margin='0 0 16px';
  l.append(botao('⚖️ Registrar peso',function(){formPeso(x)}),botao('📏 Medidas',function(){rolagem=scrollY;ver('medidas');telaMedidas();if(!medidas)carregarMedidas()}));x.replaceChildren(l);
}
function formPeso(x){
  var k=el('div',undefined,'cartao form'),l1=el('div',undefined,'linha'),l2=el('div',undefined,'linha');
  function campo(rot,pai,at){var l=el('label',rot),i=el('input');for(var a in at)i.setAttribute(a,at[a]);l.append(i);pai.append(l);return i}
  var pe=campo('Peso (kg)',l1,{inputmode:'decimal',autocomplete:'off',placeholder:'Ex.: 65,9'}),go=campo('Gordura (%), se quiser',l1,{inputmode:'decimal',autocomplete:'off',placeholder:'Ex.: 18,9'}),da=campo('Data',k,{type:'date',max:hojeLocal()});
  da.value=hojeLocal();k.prepend(el('h2','Registrar peso'),l1);
  var sv=botao('Salvar',function(){
    var v=valor(pe.value.trim()),g=go.value.trim()===''?'':valor(go.value.trim()),d=new Date();
    if(v===''||v<20||v>300){recado('Confira o peso, por exemplo 65,9.');pe.focus();return}
    if(go.value.trim()!==''&&(g===''||g<2||g>70)){recado('Confira a gordura, por exemplo 18,9.');go.focus();return}
    if(!da.value||da.value>hojeLocal()){recado('Confira a data.');return}
    var u=diario&&diario.s.Peso,ult=u&&u[u.length-1];
    if(ult&&Math.abs(v-ult[1])>5)perguntar('Salvar '+n(v,1)+' kg?','A última pesagem foi '+n(ult[1],1)+' kg.','Salvar',gravar);else gravar();
    function gravar(){
    sv.disabled=true;sv.textContent='Salvando…';
    servidor('salvarPeso',{data:da.value,hora:dois(d.getHours())+':'+dois(d.getMinutes()),peso:Math.round(v*10)/10,gordura:g===''?'':Math.round(g*10)/10})
    .then(function(){recado('Peso registrado.');botaoPeso(x);carregarDiario()}).catch(function(e){recado('Não salvou: '+e.message);sv.disabled=false;sv.textContent='Salvar'});
    }
  },'principal');
  l2.style.marginTop='12px';l2.append(sv,botao('Cancelar',function(){botaoPeso(x)}));k.append(l2);x.replaceChildren(k);pe.focus();
}
// ---------- Medidas do corpo ----------
var medidas=null,medQual='',medVista='fita';
// onde fica cada medida no desenho. O corpo está de frente: o lado direito da pessoa aparece à esquerda.
// [medida, nome curto, coluna (0 esquerda, 1 direita), altura do nome, começo e fim da faixa, altura da faixa]; na dobra, só o ponto
var CORPO={
  fita:[['Tórax','Tórax',0,58,-35,35,100],['Braço direito','Braço dir.',0,112,-53,-40,112],['Cintura','Cintura',0,166,-28,28,148],['Antebraço direito','Antebraço dir.',0,220,-62,-49,163],['Coxa direita','Coxa dir.',0,274,-34,-4,238],['Panturrilha direita','Panturrilha dir.',0,328,-26,-9,314],
    ['Braço esquerdo','Braço esq.',1,58,40,53,112],['Antebraço esquerdo','Antebraço esq.',1,112,49,62,163],['Abdômen','Abdômen',1,166,-29,29,168],['Quadril','Quadril',1,220,-36,36,200],['Coxa esquerda','Coxa esq.',1,274,4,34,238],['Panturrilha esquerda','Panturrilha esq.',1,328,9,26,314]],
  dobra:[['Dobra torácica','Torácica',0,72,-20,-20,97],['Dobra axilar média','Axilar média',0,132,-31,-31,122],['Dobra abdominal','Abdominal',0,192,-10,-10,170],['Dobra da coxa','Da coxa',0,262,-19,-19,236],
    ['Dobra tricipital','Tricipital',1,72,50,50,112],['Dobra subescapular','Subescapular',1,132,20,20,112],['Dobra suprailíaca','Suprailíaca',1,192,27,27,178]]
};
var ONDE={'Dobra tricipital':'Atrás do braço.','Dobra subescapular':'Nas costas, abaixo da escápula.','Dobra axilar média':'Na lateral do tórax, abaixo da axila.','Dobra torácica':'Entre a axila e o mamilo.','Dobra abdominal':'Ao lado do umbigo.','Dobra suprailíaca':'Acima do osso do quadril.','Dobra da coxa':'Na frente da coxa.'};
/** '2026-04-15' vira 'Abr/26'. */
function mesAno(d){return['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][+d.slice(5,7)-1]+'/'+d.slice(2,4)}
/** Curva suave passando pelos pontos. */
function curva(p){
  var q=p.length,d='M'+p[0];
  for(var i=0;i<q;i++){var a=p[(i+q-1)%q],b=p[i],c=p[(i+1)%q],e=p[(i+2)%q];d+='C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(function(v){return Math.round(v*10)/10})}
  return d+'Z';
}
/** Corpo de frente, com a última medida de cada parte. escolher(medida) é chamado ao tocar. */
function desenhaCorpo(c,serie,escolher){
  var W=358,M=W/2,s=svg('svg',{'class':'corpo',viewBox:'0 0 '+W+' 400',role:'group','aria-label':'Partes do corpo com medida'},c);
  var meio=[[8,46],[9,59],[22,66],[37,72],[42,84],[35,104],[33,122],[28,148],[30,168],[35,190],[36,206],[35,232],[30,262],[25,284],[27,310],[23,338],[17,364],[18,376],[23,386],[10,389],[7,376],[7,362],[9,335],[8,310],[8,284],[5,250],[2,214]];
  var braco=[[34,72],[46,78],[52,96],[54,118],[56,134],[62,160],[66,190],[71,206],[67,222],[60,212],[57,190],[50,164],[44,138],[40,112],[34,94]];
  function lado(p,k){return p.map(function(x){return[M+k*x[0],x[1]]})}
  svg('ellipse',{cx:M,cy:28,rx:16,ry:21,'class':'pele'},s);
  svg('path',{d:curva(lado(meio,1).concat(lado(meio,-1).reverse())),'class':'pele'},s);
  [1,-1].forEach(function(k){svg('path',{d:curva(lado(braco,k)),'class':'pele'},s)});
  CORPO[medVista].forEach(function(p){
    var q=serie(p[0]);if(!q.length)return;
    var x=p[2]?W-104:0,y=p[3],fita=medVista==='fita',a=M+p[4],b=M+p[5],sim=medQual===p[0],pt=p[2]?b:a;
    var g=svg('g',{'class':'parte'+(sim?' sim':''),role:'button',tabindex:0,'data-m':p[0],'aria-pressed':sim,'aria-label':p[0]+': '+valMedida(p[0],q[0].v[p[0]])+', em '+mesAno(q[0].data)},s);
    svg('path',{d:'M'+(p[2]?x:x+104)+' '+y+'L'+pt+' '+p[6],'class':'guia'},g);
    if(fita)svg('path',{d:'M'+a+' '+p[6]+'Q'+(a+b)/2+' '+(p[6]+Math.min(9,(b-a)/4))+' '+b+' '+p[6],'class':'faixa'},g);
    else svg('circle',{cx:pt,cy:p[6],r:5,'class':'ponto'},g);
    svg('rect',{x:x+1,y:y-22,width:102,height:45,rx:12},g);
    svg('text',{x:x+52,y:y-4,'text-anchor':'middle'},g).textContent=p[1];
    var t=svg('text',{x:x+52,y:y+14,'text-anchor':'middle','class':'val'},g);t.textContent=valMedida(p[0],q[0].v[p[0]]);
    svg('tspan',{'class':'ano',dx:3},t).textContent=mesAno(q[0].data);
    g.onclick=function(){escolher(p[0])};g.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();escolher(p[0])}};
  });
}
function carregarMedidas(){
  google.script.run.withSuccessHandler(function(r){medidas=montarMedidas(r);if(!$('medidas').hidden)telaMedidas()}).withFailureHandler(function(e){if(!$('medidas').hidden)$('medidas').append(el('p','Não foi possível carregar: '+e.message,'fora'))}).telaMedidas();
}
/** Cada avaliação vira {data, local, metodo, obs, link, v:{medida: número}}. A gordura por dobras e por bioimpedância fica separada, porque não são comparáveis. */
function montarMedidas(r){
  var un={},ordem=[],info={Data:'data',Local:'local','Método da gordura':'metodo','Observação':'obs',Link:'link'};
  var av=r.linhas.map(function(l){
    var a={v:{}};
    r.colunas.forEach(function(c,i){
      if(info[c]){a[info[c]]=l[i];return}
      if(typeof l[i]!=='number')return;
      var m=/^(.*?)(?: \((.*)\))?$/.exec(c),nome=m[1];
      if(nome==='Gordura')nome=/bioimped/i.test(a.metodo)?'Gordura (bioimpedância)':'Gordura (dobras)';
      un[nome]=m[2]?(m[2]==='%'?'%':' '+m[2]):'';a.v[nome]=l[i];
    });
    if(a.v.Cintura&&a.v.Quadril){a.v['Cintura ÷ quadril']=a.v.Cintura/a.v.Quadril;un['Cintura ÷ quadril']=''}
    return a;
  });
  ['Cintura','Abdômen','Quadril','Cintura ÷ quadril','Gordura (dobras)','Gordura (bioimpedância)','Peso'].concat(Object.keys(un)).forEach(function(x){if(x in un&&ordem.indexOf(x)<0)ordem.push(x)});
  return{av:av,un:un,ordem:ordem};
}
function valMedida(x,v){return n(v,x==='Cintura ÷ quadril'?2:x==='Gordura visceral'?0:1)+medidas.un[x]}
function telaMedidas(){
  var c=$('medidas'),v=botao('← Voltar',function(){ver('diario');scrollTo(0,rolagem)});v.style.width='auto';
  c.replaceChildren(v,el('h1','Medidas do corpo'));
  if(!medidas){c.append(el('p','Carregando…','suave'));return}
  if(!medidas.av.length){c.append(el('p','Ainda não há avaliações na aba "Medidas" da planilha.','suave'));return}
  function dm(d){return txtDia(numDia(d),{day:'2-digit',month:'2-digit',year:'numeric'})}
  function serie(x){return medidas.av.filter(function(a){return a.v[x]!==undefined})}
  // o quadro do topo é a última avaliação com fita métrica
  var ult=serie('Cintura')[0]||serie('Quadril')[0];
  if(ult){
    var t=el('div',undefined,'numeros tres');
    ['Cintura','Abdômen','Quadril'].forEach(function(x){
      var q=serie(x),d=el('div'),dif=q[1]?Math.round((q[0].v[x]-q[1].v[x])*10)/10:0;if(!q.length)return;
      d.append(el('span',x),el('b',valMedida(x,q[0].v[x])),el('span',q[1]?(dif?(dif>0?'▲ ':'▼ ')+n(Math.abs(dif),1)+' cm':'igual'):'primeira'),el('span',dm(q[0].data)));t.append(d)});
    c.append(t);
    var meses=Math.floor((numDia(hojeLocal())-numDia(ult.data))/30.44),rz=ult.v['Cintura ÷ quadril'];
    if(rz)c.append(el('p','Cintura ÷ quadril: '+n(rz,2)+'. Para homens, a OMS aponta risco maior a partir de 0,90; para mulheres, de 0,85.','suave'));
    if(meses>=12)c.append(el('p','A última medida com fita tem '+(meses>=24?Math.floor(meses/12)+' anos':'mais de 1 ano')+'. Vale medir de novo antes de tirar conclusões.','fora'));
  }
  var g=el('div'),fig=el('div'),abas=el('div',undefined,'sub');abas.style.gridTemplateColumns='1fr 1fr';
  if(medQual&&medidas.ordem.indexOf(medQual)<0)medQual='';
  function tem(v){return CORPO[v].some(function(p){return serie(p[0]).length})}
  if(!tem(medVista))medVista=medVista==='fita'?'dobra':'fita';
  function escolher(x){medQual=medQual===x?'':x;figura();grafico();var fo=fig.querySelector('[data-m="'+x+'"]');if(fo)fo.focus({preventScroll:true});if(medQual)g.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  function figura(){
    fig.replaceChildren();
    if(tem('fita')&&tem('dobra')){
      abas.replaceChildren();[['fita','Fita métrica'],['dobra','Dobras da pele']].forEach(function(o){var b=botao(o[1],function(){if(medVista===o[0])return;medVista=o[0];medQual='';figura();grafico()});b.setAttribute('aria-pressed',medVista===o[0]);abas.append(b)});fig.append(abas);
    }
    if(tem(medVista))desenhaCorpo(fig,serie,escolher);
    // o que é do corpo todo, ou não tem lugar no desenho
    var noDesenho={},o=el('div',undefined,'inteiro');CORPO.fita.concat(CORPO.dobra).forEach(function(p){noDesenho[p[0]]=1});
    medidas.ordem.forEach(function(x){if(noDesenho[x])return;var q=serie(x)[0],b=botao('',function(){escolher(x)});b.dataset.m=x;b.setAttribute('aria-pressed',medQual===x);b.append(el('span',x),el('b',valMedida(x,q.v[x])),el('span',mesAno(q.data)));o.append(b)});
    // as medidas abrem logo abaixo de onde a pessoa tocou
    if(noDesenho[medQual])fig.append(g);if(o.children.length)fig.append(el('h2','Corpo todo'),o);if(!noDesenho[medQual])fig.append(g);
  }
  c.append(el('h2','Toque em uma parte do corpo'),fig);g.style.marginTop='12px';figura();
  function grafico(){
    if(!medQual){g.replaceChildren();return}
    var x=medQual,q=serie(x).slice().reverse(),k=el('div',undefined,'cartao graf'),pts=q.map(function(a){return{x:numDia(a.data),v:a.v[x],r:dm(a.data)+' · '+a.local}});
    k.append(el('h2',x));g.replaceChildren(k);
    // o desenho usa o período da tela Dia a dia; aqui são sempre todos os anos
    var p=dPeriodo;dPeriodo=0;try{desenhaMedida(k,{nome:x,casas:1,vao:800,mostra:function(v){return valMedida(x,v)}},pts,pts[0].x,pts[pts.length-1].x)}finally{dPeriodo=p}
    if(q.length>1){var pr=q[0],ul=q[q.length-1],d=ul.v[x]-pr.v[x];k.append(el('p','De '+dm(pr.data)+' a '+dm(ul.data)+': '+valMedida(x,pr.v[x])+' → '+valMedida(x,ul.v[x])+(Math.abs(d)<.005?', igual.':'.'),'suave'))}
    else k.append(el('p','Só há uma medida.','suave'));
    var nota=x==='Gordura (dobras)'?'Cada lugar usou uma fórmula (3 ou 7 dobras). Compare melhor dentro do mesmo lugar.':x==='Gordura (bioimpedância)'?'Costuma dar valores diferentes dos das dobras e dos da sua balança. Não compare um com o outro.':/^Coxa/.test(x)?'O ponto da coxa medido mudou entre os lugares. Compare dentro do mesmo lugar.':'';
    if(/^(Braço|Coxa)/.test(x)&&q.some(function(a){return/não diz o lado/.test(a.obs||'')}))k.append(el('p','Em algumas avaliações o documento não diz o lado; elas foram anotadas no direito.','suave'));
    if(ONDE[x])k.append(el('p','Onde se mede: '+ONDE[x].charAt(0).toLowerCase()+ONDE[x].slice(1),'suave'));
    if(nota)k.append(el('p',nota,'suave'));
    if(q.length>1){var li=el('div',undefined,'medlista');q.slice().reverse().forEach(function(a){var l=el('div');l.append(el('span',dm(a.data)+' · '+a.local),el('b',valMedida(x,a.v[x])));li.append(l)});k.append(li)}
  }
  grafico();
  c.append(el('h2','Avaliações'));
  medidas.av.forEach(function(a,i){
    var d=el('details',undefined,'cartao refeicao'),sm=el('summary'),dl=el('div',undefined,'medlista');
    sm.append(el('b',dm(a.data)),el('span',a.local,'suave'));d.append(sm);
    medidas.ordem.forEach(function(x){if(a.v[x]===undefined)return;var l=el('div');l.append(el('span',x),el('b',valMedida(x,a.v[x])));dl.append(l)});
    d.append(dl);if(a.metodo)d.append(el('p','Gordura por: '+a.metodo+'.','suave'));if(a.obs)d.append(el('p',a.obs,'suave'));
    if(/^https:\/\//.test(a.link)){var u=el('a','Abrir o documento original','link');u.href=a.link;u.target='_blank';u.rel='noopener';d.append(u)}
    c.append(d);
  });
}
function hojeLocal(){var d=new Date();return d.getFullYear()+'-'+dois(d.getMonth()+1)+'-'+dois(d.getDate())}
function cartaoMedida(c,m,serie,fim){
  var k=el('div',undefined,'cartao graf'),de=dPeriodo?fim-dPeriodo+1:serie[0][0],v=recorte(serie,de,fim),val=function(p){return p[1]};
  k.append(el('h2',m.nome));c.append(k);
  if(!v.length){k.append(el('p','Sem registro neste período. O último é de '+txtDia(serie[serie.length-1][0])+'.','suave'));return}
  var med=mediana(v.map(val)),pts=agrupar(v),base=desenhaMedida(k,m,pts,de,fim,med),tx='Típico no período: '+mostraMed(m,med)+(m.por||'');
  if(dPeriodo){
    var ant=recorte(serie,de-dPeriodo,de-1).map(val),min=m.vao?1:Math.ceil(dPeriodo/4);
    if(ant.length>=min&&v.length>=min){
      var dif=Number(med.toFixed(m.casas))-Number(mediana(ant).toFixed(m.casas)),mi=Math.round(Math.abs(med-mediana(ant))*60);
      if(m.mostra)tx+=mi?' · '+(mi>=60?horas(mi/60):mi+' min')+(med>mediana(ant)?' a mais':' a menos')+' que no período anterior':' · igual ao período anterior';
      else tx+=dif?' · '+n(Math.abs(dif),m.casas)+(m.un==='%'?' ponto':m.un||'')+(dif>0?' a mais':' a menos')+' que no período anterior':' · igual ao período anterior';
    }
  }
  var lt=el('p',undefined,'suave'),tr=el('span',undefined,'traco');tr.setAttribute('aria-hidden','true');lt.append(tr,tx+'.');k.append(lt);if(m.corte&&base>0)k.append(el('p','As barras começam em '+n(base,Math.abs(base-Math.round(base))<1e-6?0:1)+(m.un||'')+', não em zero.','suave'));if(m.nota)k.append(el('p',m.nota,'suave'));
}
/** Até 90 dias, um ponto por dia; em 1 ano, por semana; em tudo, por mês. Cada ponto é o valor típico (mediana). */
function agrupar(v){
  if(dPeriodo&&dPeriodo<=90)return v.map(function(p){return{x:p[0],v:p[1],r:txtDia(p[0])}});
  var g={},ordem=[];
  v.forEach(function(p){
    var d=new Date(p[0]*DIA),ini=dPeriodo?p[0]-(d.getUTCDay()+6)%7:Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/DIA;
    if(!g[ini]){g[ini]=[];ordem.push(ini)}g[ini].push(p[1]);
  });
  return ordem.map(function(i){return{x:i,v:mediana(g[i]),r:dPeriodo?'semana de '+txtDia(i):txtDia(i,{month:'long',year:'numeric'})}});
}
function desenhaMedida(k,m,pts,de,fim,med){
  var leitura=el('div',undefined,'leitura');k.append(leitura);
  var W=Math.max(240,k.clientWidth-30),H=150,E=46,D=8,T=10,B=24,s=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':m.nome+', de '+pts[0].r+' a '+pts[pts.length-1].r+'. Do menor, '+mostraMed(m,Math.min.apply(null,pts.map(function(p){return p.v})))+', ao maior, '+mostraMed(m,Math.max.apply(null,pts.map(function(p){return p.v})))+'.'},k);
  var vs=pts.map(function(p){return p.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),a,b,folga=Math.max((hi-lo)*.12,Math.abs(hi)*.02)||1;
  if(m.corte){a=Math.max(0,lo-Math.max((hi-lo)*.35,Math.abs(hi)*.02));b=hi+(hi-a)*.05}else if(m.barras){a=0;b=hi*1.05||1}else{a=Math.max(0,lo-folga);b=hi+folga}
  var bruto=(b-a)/4.5,p10=Math.pow(10,Math.floor(Math.log10(bruto))),passo=[1,2,5,10].map(function(q){return q*p10}).filter(function(q){return q>=bruto*.999})[0];
  if(m.casas===0)passo=Math.max(1,passo);
  if(m.corte)a=Math.floor(a/passo+1e-9)*passo;
  var larg=!dPeriodo?30:dPeriodo>90?7:1,x0=Math.min(de,pts[0].x),x1=Math.max(fim,pts[pts.length-1].x+larg-1)+1,X=function(d){return E+(d+larg/2-x0)/(x1-x0)*(W-E-D)},y=function(v){return T+(b-v)/(b-a)*(H-T-B)};
  for(var v=Math.ceil(a/passo)*passo;v<=b+passo*1e-6;v+=passo){svg('line',{x1:E,x2:W-D,y1:y(v),y2:y(v),stroke:'var(--linha)'},s);svg('text',{x:E-6,y:y(v)+4,'text-anchor':'end'},s).textContent=n(v,passo<1?Math.ceil(-Math.log10(passo)-1e-9):0)}
  var o=dPeriodo?{day:'2-digit',month:'short'}:{month:'short',year:'numeric'};if(dPeriodo>90)o.year='2-digit';
  svg('text',{x:E,y:H-6},s).textContent=txtDia(x0,o);svg('text',{x:W-D,y:H-6,'text-anchor':'end'},s).textContent=txtDia(fim,o);
  var guia=svg('line',{y1:T,y2:H-B,stroke:'var(--suave)','stroke-dasharray':'3 3'},s);
  if(m.barras){var lb=Math.max(2,(W-E-D)/(x1-x0)*larg*.72);pts.forEach(function(p){svg('rect',{x:X(p.x)-lb/2,y:y(p.v),width:lb,height:Math.max(0,H-B-y(p.v)),rx:Math.min(3,lb/3),fill:'var(--g-'+m.cor+')'},s)})}
  else{
    // a linha para onde faltam dados, para não inventar valores
    var vao=m.vao||(larg===1?3:larg===7?15:62),tr=[];
    pts.forEach(function(p,i){if(!i||p.x-pts[i-1].x>vao)tr.push([]);tr[tr.length-1].push(p)});
    tr.forEach(function(q){if(q.length>1)svg('polyline',{points:q.map(function(p){return X(p.x)+','+y(p.v)}).join(' '),fill:'none',stroke:'var(--cor)','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'},s);
      if(q.length===1||pts.length<=20)q.forEach(function(p){svg('circle',{cx:X(p.x),cy:y(p.v),r:4,fill:'var(--cor)',stroke:'var(--cartao)','stroke-width':2},s)})});
  }
  // linha de referência: o valor típico do período, o mesmo do texto abaixo do gráfico
  if(med!==undefined)svg('line',{'class':'tipico',x1:E,x2:W-D,y1:y(med),y2:y(med),stroke:'var(--texto)','stroke-width':1.5,'stroke-dasharray':'6 4'},s);
  function ler(i){var g=X(pts[i].x);guia.setAttribute('x1',g);guia.setAttribute('x2',g);leitura.replaceChildren(el('b',mostraMed(m,pts[i].v)),' · '+pts[i].r)}
  function mover(e){var q=s.getBoundingClientRect(),g=(e.clientX-q.left)*W/q.width,j=0;pts.forEach(function(p,i){if(Math.abs(X(p.x)-g)<Math.abs(X(pts[j].x)-g))j=i});ler(j)}
  s.addEventListener('pointermove',mover);s.addEventListener('pointerdown',mover);ler(pts.length-1);return a;
}
// ---------- Arquivo do Zepp ----------
// o zip vem com senha; é aberto no próprio aparelho e a senha não é enviada nem guardada
var leitorZip=null;
function lerZip(){
  return leitorZip=leitorZip||new Promise(function(ok,no){
    var s=el('script');s.src='https://unpkg.com/@zip.js/zip.js@2.7.57/dist/zip-no-worker-inflate.min.js';s.integrity='sha384-EVeZPNwOj9AqlB/MC25mfJcqFjUM5cXzCOzhHJDo4bho/ZHuzMZoUf39JsOU/KpV';s.crossOrigin='anonymous';
    s.onload=function(){zip.configure({useWebWorkers:false});ok(zip)};s.onerror=function(){leitorZip=null;s.remove();no(new Error('sem internet.'))};document.head.append(s);
  });
}
function abrirZepp(arq,senha){
  var z,r;
  return lerZip().then(function(x){z=x;r=new z.ZipReader(new z.BlobReader(arq));return r.getEntries()}).then(function(es){
    var t={},fila=Promise.resolve();
    es.forEach(function(e){
      var p=/(?:^|\/)(ACTIVITY|SLEEP|HEARTRATE_AUTO|BODY)_\d+\.csv$/.exec(e.filename);if(!p)return;
      if(e.encrypted&&!senha)throw new Error('falta a senha do arquivo.');
      fila=fila.then(function(){return e.getData(new z.TextWriter(),{password:e.encrypted?senha:undefined})}).then(function(x){t[p[1]]=(t[p[1]]||[]).concat(tabela(x))});
    });
    return fila.then(function(){r.close();if(!Object.keys(t).length)throw new Error('este não parece ser o arquivo do Zepp.');return diasZepp(t)});
  }).catch(function(e){
    var m=String(e&&e.message||e);
    throw new Error(/password|signature/i.test(m)?'a senha não confere. Copie de novo, com maiúsculas e minúsculas.':/central directory|zip format/i.test(m)?'o arquivo não é um .zip válido. Baixe de novo.':m);
  });
}
function tabela(x){
  var ls=x.replace(/^\uFEFF/,'').split(/\r?\n/),cab=(ls.shift()||'').split(',');
  return ls.filter(Boolean).map(function(l){var v=l.split(','),o={};cab.forEach(function(c,i){o[c]=v[i]});return o});
}
/** Resume o arquivo em uma linha por dia, com as mesmas regras do histórico. O dia de hoje fica de fora porque ainda não acabou. */
function diasZepp(t){
  var por={},hoje=hojeLocal(),bat={},pesos={};
  function d(x){return por[x]=por[x]||{data:x}}
  function hora(x){var m=/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)\+0000$/.exec(x);return m?new Date(m[1]+'T'+m[2]+'Z'):null}
  function hm(x){return dois(x.getHours())+':'+dois(x.getMinutes())}
  function c2(v){return Math.round(v*100)/100}
  (t.ACTIVITY||[]).forEach(function(l){if(+l.steps>0){d(l.date).passos=+l.steps;d(l.date).km=c2(l.distance/1000)}});
  (t.SLEEP||[]).forEach(function(l){
    var p=+l.deepSleepTime||0,r=+l.REMTime||0,s=(p+r+(+l.shallowSleepTime||0))/60,i=hora(l.start),f=hora(l.stop);
    if(s<2||s>12||!i||!f)return; // fora disso é cochilo ou erro do relógio
    var o=d(l.date);o.sono=c2(s);if(p)o.profundo=c2(p/60);if(r)o.rem=c2(r/60);o.dormiu=hm(i);o.acordou=hm(f);
  });
  (t.HEARTRATE_AUTO||[]).forEach(function(l){var v=+l.heartRate;if(v>30&&v<220)(bat[l.date]=bat[l.date]||[]).push(v)});
  for(var x in bat)if(bat[x].length>=20){var o=d(x),so=0,mi=999,ma=0;bat[x].forEach(function(v){so+=v;mi=Math.min(mi,v);ma=Math.max(ma,v)});o.media=Math.round(so/bat[x].length);o.minimo=mi;o.maximo=ma}
  (t.BODY||[]).forEach(function(l){var q=hora(l.time),v=+l.weight;if(!q||!(v>20&&v<300))return;var g=q.getFullYear()+'-'+dois(q.getMonth()+1)+'-'+dois(q.getDate());(pesos[g]=pesos[g]||[]).push(v)});
  for(var g in pesos)d(g).peso=Math.round(mediana(pesos[g])*10)/10;
  return Object.keys(por).filter(function(k){return/^\d{4}-\d\d-\d\d$/.test(k)&&k<hoje}).sort().map(function(k){return por[k]});
}
/** O relógio já esteve ligado e está há mais de 2 dias sem enviar ou sem trazer dados? */
function relogioParado(){
  var u=diario.relogio,hoje=numDia(hojeLocal()),falta=diario.ult===undefined?0:hoje-diario.ult;if(!u)return null;
  if(Date.now()-u>1728e5)return['Relógio sem enviar dados há '+(hoje-diaDe(u))+' dias','Abra o HC Webhook e toque em "Sync Now".'];
  return falta>2?['Sem dados do relógio há '+falta+' dias','Os envios chegam, mas vazios. Abra o Zepp para ele buscar os dados do relógio.']:null;
}
function abreRelogio(auto){return function(){rolagem=scrollY;telaDiarioNovo(auto);ver('diarioNovo');scrollTo(0,0)}}
/** Aviso no alto do Dia a dia. Some sozinho quando os dados voltam; pode ser ocultado até o dia seguinte. */
function alertaRelogio(c){
  var p=relogioParado();if(!p||lembrar('saude_relogio_oculto')===hojeLocal())return;
  var k=el('div',undefined,'cartao alerta'),l=el('div',undefined,'linha');k.id='alertaRelogio';k.setAttribute('role','status');
  l.append(botao('Ver a ligação',abreRelogio(true)),botao('Usar um arquivo',abreRelogio()));
  k.append(el('b','⌚ '+p[0]),el('p',p[1]),l,el('p','O envio automático alcança só as últimas 48 horas. O arquivo do Zepp completa os dias que faltarem.','suave'),
    botao('Ocultar por hoje',function(){guardar('saude_relogio_oculto',hojeLocal());k.remove()},'discreto'));c.append(k);
}
/** Fim do Dia a dia: convite para ligar o relógio ou uma linha com o último envio. */
function pedeRelogio(){
  var c=el('div'),u=diario.relogio,d=u?numDia(hojeLocal())-diaDe(u):0;c.id='relogio';
  if(!u)c.append(botao('⌚ Ligar o relógio',abreRelogio(true),'principal'),botao('Usar um arquivo do Zepp',abreRelogio(),'discreto'));
  else c.append(botao((relogioParado()?'⚠️ Último envio do relógio: ':'⌚ Relógio atualizado ')+(d<=0?'hoje':d===1?'ontem':'em '+txtDia(numDia(hojeLocal())-d,{day:'2-digit',month:'2-digit'}))+' às '+new Date(u).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),abreRelogio(true),'discreto'));
  return c;
}
function telaDiarioNovo(auto){
  var c=$('diarioNovo'),v=botao('← Voltar',function(){ver('diario');scrollTo(0,rolagem)}),f=el('div',undefined,'form'),arq=null,lidos=null;v.style.width='auto';
  var aj=el('details',undefined,'cartao'),su=el('summary','Como pegar o arquivo no Zepp'),ol=el('ol',undefined,'passos');su.style.cursor='pointer';
  ['No Zepp: Perfil → Configurações → Segurança e privacidade das informações pessoais.','Toque em "Excluir conta e dados" e escolha só "Exportar dados". Não toque nas opções de excluir ou limpar.','Marque Atividade, Dormir, Frequência cardíaca e Composição corporal, e escolha as datas. Os batimentos vêm só dos primeiros 500 dias de cada pedido.','Abra o e-mail do Zepp, toque em "Export data", baixe o arquivo e copie a senha.'].forEach(function(x){ol.append(el('li',x))});aj.append(su,ol);
  var x=el('input');x.type='file';x.accept='.zip,application/zip,application/x-zip-compressed,application/octet-stream';x.hidden=true;
  var es=botao('Escolher o arquivo .zip',function(){x.click()}),l=el('label','Senha do arquivo'),se=el('input'),res=el('div');
  se.autocomplete='off';se.setAttribute('autocapitalize','none');se.spellcheck=false;l.append(se);res.style.marginTop='16px';res.setAttribute('aria-live','polite');
  x.onchange=function(){if(x.files[0]){arq=x.files[0];es.textContent='📦 '+arq.name;lidos=null;res.replaceChildren()}};
  var ab=botao('Abrir arquivo',function(){
    if(!arq){recado('Escolha o arquivo primeiro.');return}
    ab.disabled=true;ab.textContent='Abrindo…';res.replaceChildren();
    abrirZepp(arq,se.value.trim()).then(function(d){
      if(!d.length)throw new Error('não há dias completos neste arquivo.');
      if(d.length>1000){d=d.slice(-1000);recado('O arquivo é longo: ficam os 1.000 dias mais recentes.')}
      lidos=d;resumoZepp(res,lidos,v);
    }).catch(function(e){res.replaceChildren(el('p','Não deu certo: '+e.message,'fora'))}).then(function(){ab.disabled=false;ab.textContent='Abrir arquivo'});
  },'principal');ab.style.marginTop='16px';
  f.append(x,es,l,ab);var au=el('details',undefined,'cartao'),ac=el('div');au.append(el('summary','Receber do relógio sozinho'),ac);au.firstChild.style.cursor='pointer';au.ontoggle=function(){if(au.open)relogioSozinho(ac)};
  c.replaceChildren(v,el('h1','Relógio e Zepp'),au,aj,f,el('p','O arquivo é aberto aqui no aparelho. A senha não é guardada.','suave'),res);
  if(auto)au.open=true;
}
/** Passo a passo do HC Webhook, com o endereço pronto para copiar. */
function relogioSozinho(c){
  c.replaceChildren(el('p','Carregando…','suave'));
  servidor('enderecoRelogio').then(function(r){
    var ol=el('ol',undefined,'passos'),cp=botao('Copiar o endereço',function(){
      navigator.clipboard.writeText(r.url).then(function(){recado('Endereço copiado. Cole no HC Webhook.')},function(){recado('Não consegui copiar neste aparelho.')});
    },'principal');
    ['Instale o app "HC Webhook" pela Play Store.','Nele, permita ler só: passos, distância, sono, frequência cardíaca, frequência em repouso e frequência respiratória.','Toque no botão abaixo e cole o endereço em Webhooks, no formato JSON.','Escolha enviar por intervalo, a cada 60 minutos, e salve.','Toque em "Sync Now" e volte aqui para conferir o recebimento.','Se parar de chegar, tire o HC Webhook da economia de bateria do celular.'].forEach(function(x){ol.append(el('li',x))});
    c.replaceChildren(el('p',r.ultimo?'✅ Último recebimento: '+new Date(r.ultimo).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'.':'Ainda não chegou nada do relógio.'),ol,cp,el('p','Este endereço só permite gravar dados do relógio, não ler os seus. Mesmo assim, não mostre a ninguém.','suave'));
    if(r.ultimo)c.append(botao('Atualizar as telas agora',function(){diaVisto=null;rolagem=0;carregarDiario();ver('diario')}));
  }).catch(function(e){c.replaceChildren(el('p','Não deu certo: '+e.message,'fora'))});
}
function resumoZepp(res,d,v){
  function q(k){return d.filter(function(x){return x[k]!==undefined}).length}
  var k=el('div',undefined,'cartao'),sv=botao('Salvar '+d.length+(d.length>1?' dias':' dia'),function(){
    sv.disabled=true;sv.textContent='Salvando…';
    servidor('salvarDiario',d).then(function(r){recado(r.novos||r.mudados?r.novos+' dia(s) novo(s) e '+r.mudados+' completado(s).':'Estes dias já estavam na planilha.');if(!$('diarioNovo').hidden){rolagem=0;v.click()}carregarDiario()})
    .catch(function(e){recado('Não salvou: '+e.message,true);sv.disabled=false;sv.textContent='Tentar de novo'});
  },'principal');
  k.append(el('h2','De '+dataEx(d[0].data)+' a '+dataEx(d[d.length-1].data)));
  [['passos','Passos'],['sono','Sono'],['media','Batimentos'],['peso','Peso']].forEach(function(o){var l=el('div',undefined,'serie');l.append(el('span',o[1]),el('b',q(o[0])+(q(o[0])===1?' dia':' dias')));k.append(l)});
  sv.style.marginTop='12px';k.append(sv);res.replaceChildren(k);
}
// a tela inicial: abre com o que ficou guardado no aparelho enquanto busca o atual
function irDiario(){ver('diario');if(diario)telaDiario()}
$('abaDiario').onclick=function(){irDiario();carregarDiario()};
addEventListener('online',enviar);
atual=lembrar('saude_treino');carregarLista();carregarMusc();boasVindas();
google.script.run.withSuccessHandler(function(x){if(x!==dono){dono=x;guardar('saude_nome',x);boasVindas()}}).telaNome();
google.script.run.withSuccessHandler(function(x){sincEm=x;mostraSinc()}).ultimaAtualizacao();
addEventListener('visibilitychange',function(){if(!document.hidden)boasVindas()});
var diarioSalvo=lembrar('saude_diario');if(diarioSalvo)try{diario=montarDiario(diarioSalvo)}catch(e){}
if(atual){programas();telaTreino();ver('treino')}else irDiario();
carregarDiario();
enviar();
