// servidor ab3c9e96392a
/**
 * APP SAÚDE - Parte1: sincronização do Strava e do Hevy
 * Cada pessoa usa a PRÓPRIA cópia da planilha, com as próprias chaves.
 * As chaves ficam nas propriedades do script, nunca nas células.
 */
var STRAVA_API = 'https://www.strava.com/api/v3'; // o Strava anunciou https://api-v3.strava.com para 2027
var STRAVA_OAUTH = 'https://www.strava.com/oauth';
var HEVY_API = 'https://api.hevyapp.com/v1';
var DIAS_REVISAO = 30; // a cada dia, relê os últimos 30 dias do Strava (pega edições e exclusões)

var ABAS = {
  strava: { nome: 'Strava', colunas: ['ID', 'Início', 'Título', 'Tipo', 'Distância (km)', 'Tempo em movimento (min)', 'Tempo total (min)', 'Elevação (m)', 'FC média', 'FC máxima'] },
  hevy: { nome: 'Hevy', colunas: ['ID treino', 'Início', 'Fim', 'Treino', 'Exercício', 'Série', 'Tipo', 'Carga (kg)', 'Repetições', 'Distância (m)', 'Duração (s)', 'RPE'] },
  treinos: { nome: 'Treinos', colunas: ['Início', 'Fonte', 'Tipo', 'Título', 'Duração (min)', 'Distância (km)', 'Volume (kg)', 'FC média', 'ID'] },
  app: { nome: 'Musculação', colunas: ['ID treino', 'Início', 'Fim', 'Treino', 'Exercício', 'Série', 'Tipo', 'Carga (kg)', 'Repetições', 'Distância (m)', 'Duração (s)', 'RPE'] },
  programas: { nome: 'Programas', colunas: ['ID', 'Programa', 'Exercício', 'Séries', 'Reps mín', 'Reps máx', 'Descanso (s)', 'Observação'] },
  detalhes: { nome: 'Detalhes', colunas: ['ID', 'Início', 'Distância (km)', 'Calorias', 'Percurso', 'Parciais'] },
  exames: { nome: 'Exames', colunas: ['Data', 'Grupo', 'Exame', 'Resultado', 'Unidade', 'Mínimo', 'Máximo', 'Situação', 'Laudo', 'Link'] },
  imagens: { nome: 'Imagens', colunas: ['Data', 'Exame', 'Região', 'Conclusão do laudo', 'Em palavras simples', 'Situação', 'Laudo', 'Link', 'Pasta das imagens', 'CD'] },
  dietas: { nome: 'Dietas', colunas: ['Data', 'Plano', 'Horário', 'Refeição', 'Itens', 'Observação', 'Calorias', 'Proteínas (g)', 'Carboidratos (g)', 'Gorduras (g)', 'Arquivo', 'Link'] },
  relogio: { nome: 'Relógio (detalhe)', colunas: ['Data', 'Passos', 'Distância (m)', 'Batimentos', 'Respiração', 'Repouso', 'Sono'] },
  noites: { nome: 'Noites', colunas: ['Data', 'Batimento dormindo', 'Respirações por minuto', 'Acordado (min)', 'Fases'] },
  diario: { nome: 'Dia a dia', colunas: ['Data', 'Passos', 'Distância (km)', 'Minutos em movimento', 'Calorias (kcal)', 'Peso (kg)', 'Batimento médio', 'Batimento em repouso', 'Batimento mínimo', 'Batimento máximo', 'Sono (h)', 'Sono profundo (h)', 'Sono REM (h)', 'Dormiu', 'Acordou', 'Oxigênio médio (%)', 'Fonte'] },
  corpo: { nome: 'Peso e corpo', colunas: ['Data', 'Hora', 'Peso (kg)', 'IMC', 'Gordura (%)', 'Água (%)', 'Músculos (%)', 'Pulsação', 'Idade metabólica', 'Gordura visceral', 'Ossos (kg)', 'Massa muscular (kg)', 'Massa magra (kg)', 'Proteína (kg)', 'Gordura tronco (%)', 'Gordura braço esq. (%)', 'Gordura braço dir. (%)', 'Gordura perna esq. (%)', 'Gordura perna dir. (%)', 'Músculos tronco (%)', 'Músculos braço esq. (%)', 'Músculos braço dir. (%)', 'Músculos perna esq. (%)', 'Músculos perna dir. (%)', 'Fonte'] },
  fotos: { nome: 'Fotos', colunas: ['ID', 'Quando', 'Arquivo', 'Oculta'] },
  titulos: { nome: 'Títulos', colunas: ['ID', 'Seu título', 'Título original'] },
  filaFotos: { nome: 'Busca de fotos', colunas: ['ID da pasta', 'Pasta'] },
  status: { nome: 'Status', colunas: ['Quando', 'Fonte', 'Resultado'] }
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Saúde')
    .addItem('1. Configurar Hevy', 'configurarHevy')
    .addItem('2. Configurar Strava', 'configurarStrava')
    .addItem('3. Autorizar Strava', 'autorizarStrava')
    .addSeparator()
    .addItem('Sincronizar agora', 'sincronizarAgora')
    .addItem('Importar programas do Hevy', 'importarProgramas')
    .addItem('Ligar atualização diária', 'ligarAtualizacaoDiaria')
    .addItem('Procurar fotos dos treinos', 'procurarFotos')
    .addSeparator()
    .addItem('Ligar o celular', 'ligarCelular')
    .addItem('Trocar a chave do celular', 'trocarChaveApp')
    .addToUi();
}

// ---------- Configuração ----------

function props_() { return PropertiesService.getScriptProperties(); }

function perguntar_(titulo, texto) {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt(titulo, texto, ui.ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui.Button.OK ? r.getResponseText().trim() : '';
}

function configurarHevy() {
  var chave = perguntar_('Hevy', 'Cole a chave da API do Hevy:');
  if (!chave) return;
  props_().setProperty('HEVY_KEY', chave);
  SpreadsheetApp.getUi().alert('Chave do Hevy salva.');
}

function configurarStrava() {
  var id = perguntar_('Strava (1 de 2)', 'Cole o Client ID:');
  if (!id) return;
  var segredo = perguntar_('Strava (2 de 2)', 'Cole o Client Secret:');
  if (!segredo) return;
  props_().setProperties({ STRAVA_ID: id, STRAVA_SECRET: segredo });
  SpreadsheetApp.getUi().alert('Salvo. Agora use o item "3. Autorizar Strava".');
}

function autorizarStrava() {
  var id = props_().getProperty('STRAVA_ID');
  if (!id) { SpreadsheetApp.getUi().alert('Primeiro use "2. Configurar Strava".'); return; }
  var estado = ScriptApp.newStateToken().withMethod('retornoStrava').withTimeout(1800).createToken();
  var retorno = 'https://script.google.com/macros/d/' + ScriptApp.getScriptId() + '/usercallback';
  var url = STRAVA_OAUTH + '/authorize?' + query_({
    client_id: id, redirect_uri: retorno, response_type: 'code',
    approval_prompt: 'auto', scope: 'read,activity:read_all', state: estado
  });
  var html = HtmlService.createHtmlOutput('<p style="font-family:sans-serif"><a target="_blank" href="' +
    url.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">Abrir o Strava e autorizar</a></p>').setWidth(360).setHeight(100);
  SpreadsheetApp.getUi().showModalDialog(html, 'Autorizar Strava');
}

function retornoStrava(e) {
  var p = (e && e.parameter) || {};
  if (!p.code) return HtmlService.createHtmlOutput('O Strava não foi autorizado. Feche esta aba e tente de novo.');
  if (String(p.scope || '').indexOf('activity:read') < 0) {
    return HtmlService.createHtmlOutput('Faltou marcar a permissão para ver as atividades. Feche esta aba e tente de novo.');
  }
  tokenStrava_({ grant_type: 'authorization_code', code: p.code });
  return HtmlService.createHtmlOutput('Strava conectado! Pode fechar esta aba.');
}

// ---------- Sincronização ----------

function sincronizarAgora() {
  var ui = SpreadsheetApp.getUi();
  try { ui.alert(executar_().join('\n')); } catch (erro) { ui.alert(erro.message); }
}

/** Executada pela atualização diária. Se falhar, o Google avisa o dono por e-mail. */
function sincronizarDiario() { executar_(); }

function ligarAtualizacaoDiaria() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sincronizarDiario') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sincronizarDiario').timeBased().everyDays(1).atHour(4).create();
  SpreadsheetApp.getUi().alert('Pronto: atualização diária ligada, entre 4h e 5h.');
}

/** Botão "Atualizar" do app: busca os treinos novos na hora. Mapas antigos ficam para a madrugada; o do treino novo vem ao abri-lo. */
function atualizarPeloApp() {
  var antes = {};
  ler_('treinos').forEach(function (l) { antes[l[8]] = true; });
  executar_(true);
  return { novos: ler_('treinos').filter(function (l) { return !antes[l[8]]; }).length, quando: ultimaAtualizacao() };
}

/** Quando o Strava foi lido sem erro pela última vez (0 = nunca). */
function ultimaAtualizacao() {
  var ok = ler_('status').filter(function (l) { return l[1] === 'Strava' && !/^(ERRO|não conectado)/.test(l[2]); });
  return ok.length ? new Date(ok[ok.length - 1][0]).getTime() : 0;
}

function executar_(rapida) {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(5000)) throw new Error('Já existe uma sincronização em andamento.');
  try {
    var mensagens = [], falhou = false;
    [['Hevy', 'HEVY_KEY', sincronizarHevy_], ['Strava', 'STRAVA_REFRESH', sincronizarStrava_],
      ['Mapas e parciais', 'STRAVA_REFRESH', sincronizarDetalhes_]].slice(0, rapida ? 2 : 3).forEach(function (f) {
      var texto;
      if (!props_().getProperty(f[1])) {
        texto = 'não conectado';
      } else {
        try { texto = f[2](); } catch (erro) { falhou = true; texto = 'ERRO: ' + erro.message; }
      }
      mensagens.push(f[0] + ': ' + texto);
      aba_('status').appendRow([new Date(), f[0], texto]);
    });
    montarTreinos_();
    if (props_().getProperty('FOTOS_DESDE')) {
      var fotos;
      try { fotos = sincronizarFotos_(); } catch (erro) { falhou = true; fotos = 'ERRO: ' + erro.message; }
      mensagens.push('Fotos: ' + fotos);
      aba_('status').appendRow([new Date(), 'Fotos', fotos]);
    }
    if (falhou) throw new Error(mensagens.join('\n'));
    return mensagens;
  } finally { trava.releaseLock(); }
}

function sincronizarHevy_() {
  var inicio = Date.now();
  var desde = props_().getProperty('HEVY_DESDE') || '1970-01-01T00:00:00Z';
  var mudou = {}, novas = [], n = 0, pagina = 1, total = 1;
  do {
    var r = json_(HEVY_API + '/workouts/events?' + query_({ page: pagina, pageSize: 10, since: desde }),
      { headers: { 'api-key': props_().getProperty('HEVY_KEY') } }, 'Hevy');
    total = r.page_count || 0;
    (r.events || []).forEach(function (ev) {
      var id = ev.type === 'deleted' ? ev.id : ev.workout.id;
      if (mudou[id]) return; // os eventos vêm do mais novo para o mais antigo
      mudou[id] = true; n++;
      if (ev.type !== 'deleted') novas = novas.concat(linhasHevy_(ev.workout));
    });
    pagina++;
  } while (pagina <= total);
  if (n) {
    var mantidas = ler_('hevy').filter(function (l) { return !mudou[l[0]]; });
    gravar_('hevy', mantidas.concat(novas), 1);
  }
  // 1 hora de folga para não perder nada entre uma execução e outra
  props_().setProperty('HEVY_DESDE', new Date(inicio - 3600000).toISOString());
  return n + ' treino(s) atualizado(s)';
}

function linhasHevy_(w) {
  var linhas = [], ini = new Date(w.start_time), fim = new Date(w.end_time);
  (w.exercises || []).forEach(function (ex) {
    (ex.sets || []).forEach(function (s, i) {
      linhas.push([w.id, ini, fim, w.title || '', ex.title || '', i + 1, s.type || '',
        num_(s.weight_kg), num_(s.reps), num_(s.distance_meters), num_(s.duration_seconds), num_(s.rpe)]);
    });
  });
  if (!linhas.length) linhas.push([w.id, ini, fim, w.title || '', '', '', '', '', '', '', '', '']);
  return linhas;
}

function sincronizarStrava_() {
  var inicio = Date.now(), ultima = Number(props_().getProperty('STRAVA_ULTIMA') || 0);
  var depois = ultima ? ultima - DIAS_REVISAO * 86400000 : 0;
  var token = acessoStrava_(), novas = [], pagina = 1, lote;
  do {
    lote = json_(STRAVA_API + '/athlete/activities?' + query_({ after: Math.floor(depois / 1000), page: pagina, per_page: 200 }),
      { headers: { Authorization: 'Bearer ' + token } }, 'Strava');
    lote.forEach(function (a) {
      novas.push([String(a.id), new Date(a.start_date), a.name || '', a.sport_type || a.type || '',
        arred_((a.distance || 0) / 1000, 2), arred_((a.moving_time || 0) / 60, 1), arred_((a.elapsed_time || 0) / 60, 1),
        num_(a.total_elevation_gain), num_(a.average_heartrate), num_(a.max_heartrate)]);
    });
    pagina++;
  } while (lote.length);
  var ids = {};
  novas = novas.filter(function (l) { if (ids[l[0]]) return false; ids[l[0]] = true; return true; });
  // o que está no período relido e não voltou foi apagado no Strava
  var mantidas = ler_('strava').filter(function (l) { return !ids[l[0]] && new Date(l[1]).getTime() <= depois; });
  gravar_('strava', mantidas.concat(novas), 1);
  props_().setProperty('STRAVA_ULTIMA', String(inicio));
  return novas.length + ' atividade(s) lida(s)';
}

function acessoStrava_() {
  var p = props_();
  if (Number(p.getProperty('STRAVA_EXPIRA') || 0) > Date.now() + 600000) return p.getProperty('STRAVA_ACCESS');
  return tokenStrava_({ grant_type: 'refresh_token', refresh_token: p.getProperty('STRAVA_REFRESH') });
}

function tokenStrava_(dados) {
  dados.client_id = props_().getProperty('STRAVA_ID');
  dados.client_secret = props_().getProperty('STRAVA_SECRET');
  var r = json_(STRAVA_OAUTH + '/token', { method: 'post', payload: dados }, 'Strava (autorização)');
  props_().setProperties({ STRAVA_ACCESS: r.access_token, STRAVA_REFRESH: r.refresh_token, STRAVA_EXPIRA: String(r.expires_at * 1000) });
  return r.access_token;
}

// ---------- Visão única, sem duplicados ----------

function montarTreinos_() {
  // os treinos feitos no app têm prioridade; o mesmo treino marcado também no Hevy não se repete
  var lista = agruparSeries_('app', 'App');
  var doApp = lista.slice();
  agruparSeries_('hevy', 'Hevy').forEach(function (h) {
    if (!doApp.some(function (t) { return mesmoHorario_(h.ini, h.fim, t.ini, t.fim); })) lista.push(h);
  });
  var linhas = lista.map(function (t) {
    return [new Date(t.ini), t.fonte, 'Musculação', t.titulo, arred_((t.fim - t.ini) / 60000, 1), '', arred_(t.volume, 1), '', t.id];
  });
  ler_('strava').forEach(function (l) {
    var ini = new Date(l[1]).getTime(), fim = ini + Number(l[6]) * 60000;
    var forca = ['WeightTraining', 'Workout', 'Crossfit'].indexOf(l[3]) >= 0;
    if (forca) {
      for (var i = 0; i < lista.length; i++) {
        if (mesmoHorario_(ini, fim, lista[i].ini, lista[i].fim)) {
          // cargas do Hevy ou do app + duração e batimentos do relógio
          if (Number(l[6])) linhas[i][4] = l[6];
          if (l[8] !== '') linhas[i][7] = l[8];
          return;
        }
      }
    }
    linhas.push([new Date(ini), 'Strava', l[3], l[2], l[5], l[4] || '', '', l[8], l[0]]);
  });
  var meus = titulos_();
  linhas.forEach(function (l) { if (meus[l[8]]) l[3] = meus[l[8]].titulo; });
  gravar_('treinos', linhas, 0);
}

/** Títulos trocados no app: { id do treino: { titulo, original } }. Valem na planilha e no app; o Strava e o Hevy não mudam. */
function titulos_() {
  var r = {};
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABAS.titulos.nome)) ler_('titulos').forEach(function (l) { if (l[0] !== '' && l[1] !== '') r[l[0]] = { titulo: String(l[1]), original: String(l[2]) }; });
  return r;
}

/** Troca o título de um treino. Em branco, volta ao original. */
function salvarTitulo(id, titulo) {
  id = String(id); titulo = String(titulo || '').trim();
  if (titulo.length > 120) throw new Error('O título pode ter até 120 letras.');
  return comTrava_(function () {
    var treino = ler_('treinos').filter(function (l) { return String(l[8]) === id; })[0], antes = titulos_()[id];
    if (!treino) throw new Error('Treino não encontrado.');
    var linhas = ler_('titulos').filter(function (l) { return l[0] !== '' && String(l[0]) !== id; });
    if (titulo) linhas.push([id, titulo, antes ? antes.original : String(treino[3])]);
    gravar_('titulos', linhas, -1);
    montarTreinos_();
    return true;
  });
}

function agruparSeries_(chave, fonte) {
  var porId = {}, lista = [];
  ler_(chave).forEach(function (l) {
    var t = porId[l[0]];
    if (!t) {
      t = porId[l[0]] = { fonte: fonte, ini: new Date(l[1]).getTime(), fim: new Date(l[2]).getTime(), titulo: l[3], volume: 0, id: l[0] };
      lista.push(t);
    }
    if (l[6] !== 'warmup') t.volume += (Number(l[7]) || 0) * (Number(l[8]) || 0);
  });
  return lista;
}

/** Mesmo treino = os horários coincidem em pelo menos metade do mais curto. */
function mesmoHorario_(a1, a2, b1, b2) {
  var comum = Math.min(a2, b2) - Math.max(a1, b1), menor = Math.min(a2 - a1, b2 - b1);
  return comum > 0 && comum >= menor / 2;
}

// ---------- Utilidades ----------

function json_(url, opcoes, fonte) {
  opcoes.muteHttpExceptions = true;
  var r = UrlFetchApp.fetch(url, opcoes), codigo = r.getResponseCode();
  if (codigo === 200) return JSON.parse(r.getContentText());
  var dica = codigo === 401 ? ' (chave ou autorização inválida: configure de novo)'
    : codigo === 403 ? ' (acesso negado: confira a assinatura e as permissões)'
    : codigo === 429 ? ' (limite de consultas atingido: tente mais tarde)' : '';
  var falha = new Error(fonte + ' respondeu ' + codigo + dica);
  falha.codigo = codigo;
  throw falha;
}

function query_(o) {
  return Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&');
}

function num_(v) { return v === null || v === undefined ? '' : v; }
function arred_(v, casas) { var f = Math.pow(10, casas); return Math.round(v * f) / f; }

function aba_(chave) {
  var def = ABAS[chave], ss = SpreadsheetApp.getActiveSpreadsheet(), aba = ss.getSheetByName(def.nome);
  if (!aba) {
    aba = ss.insertSheet(def.nome);
    aba.getRange(1, 1, 1, def.colunas.length).setValues([def.colunas]).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

function ler_(chave) {
  var aba = aba_(chave), n = aba.getLastRow() - 1;
  return n > 0 ? aba.getRange(2, 1, n, ABAS[chave].colunas.length).getValues() : [];
}

/** Regrava a aba, do mais recente ao mais antigo (colData -1 mantém a ordem). O apóstrofo impede que um título vire fórmula ou data. */
function gravar_(chave, linhas, colData) {
  var aba = aba_(chave), largura = ABAS[chave].colunas.length, antigas = aba.getLastRow() - 1;
  if (colData >= 0) linhas.sort(function (a, b) { return new Date(b[colData]) - new Date(a[colData]); });
  if (linhas.length) {
    aba.getRange(2, 1, linhas.length, largura).setValues(linhas.map(function (l) {
      return l.map(function (v) { return typeof v === 'string' && v ? "'" + v : v; });
    }));
    if (colData >= 0) aba.getRange(2, colData + 1, linhas.length, 1).setNumberFormat('dd/mm/yyyy hh:mm');
    if (chave === 'hevy' || chave === 'app') aba.getRange(2, 3, linhas.length, 1).setNumberFormat('dd/mm/yyyy hh:mm');
  }
  if (antigas > linhas.length) aba.getRange(linhas.length + 2, 1, antigas - linhas.length, largura).clearContent();
}

/**
 * APP SAÚDE - Parte2: mapas, parciais por km e dados para a tela
 */
var DETALHES_POR_VEZ = 80; // o Strava limita as consultas; o histórico antigo é completado aos poucos

/**
 * O app mora no GitHub e fala com a planilha pela Parte10. Aqui só sai um texto, de propósito:
 * uma página HTML neste endereço deixaria qualquer visitante chamar as funções sem a chave.
 */
function doGet() { return ContentService.createTextOutput(APP_VIVO); }

/** Nome nas boas-vindas: vem do nome da planilha ("Saúde Gabriel" → Gabriel). */
function telaNome() {
  return SpreadsheetApp.getActiveSpreadsheet().getName().replace(/sa[úu]de/i, '').trim().split(/\s+/)[0];
}

/** Busca percurso e parciais das atividades que ainda não têm, das mais novas para as mais antigas. */
function sincronizarDetalhes_() {
  var atividades = ler_('strava'), existe = {};
  atividades.forEach(function (l) { existe[l[0]] = true; });
  var aba = aba_('detalhes'), salvos = ler_('detalhes');
  for (var i = salvos.length - 1; i >= 0; i--) if (!existe[salvos[i][0]]) aba.deleteRow(i + 2);

  var km = {};
  salvos.forEach(function (l) { km[l[0]] = l[2]; });
  // distância diferente = atividade editada no Strava, busca de novo
  var faltam = atividades.filter(function (l) { return Number(l[4]) > 0 && km[l[0]] !== l[4]; });
  var feitos = 0;
  for (var j = 0; j < Math.min(faltam.length, DETALHES_POR_VEZ); j++) {
    try {
      salvarDetalhe_(buscarDetalhe_(faltam[j]));
      feitos++;
    } catch (erro) {
      if (erro.codigo === 429) break; // limite atingido: continua na próxima vez
      if (erro.codigo !== 404) throw erro;
    }
  }
  return feitos + ' buscado(s), faltam ' + (faltam.length - feitos);
}

function buscarDetalhe_(atividade) {
  var a = json_(STRAVA_API + '/activities/' + atividade[0],
    { headers: { Authorization: 'Bearer ' + acessoStrava_() } }, 'Strava');
  var mapa = a.map || {}, percurso = mapa.polyline || mapa.summary_polyline || '';
  if (percurso.length > 45000) percurso = mapa.summary_polyline || ''; // limite de tamanho da célula
  var parciais = JSON.stringify((a.splits_metric || []).map(function (s) {
    return [Math.round(s.distance), s.moving_time, Math.round(s.elevation_difference || 0), Math.round(s.average_heartrate || 0)];
  }));
  return [atividade[0], new Date(atividade[1]), atividade[4], num_(a.calories), percurso, parciais.length > 45000 ? '[]' : parciais];
}

function salvarDetalhe_(linha) {
  var aba = aba_('detalhes'), pos = linhaDetalhe_(linha[0]) || aba.getLastRow() + 1;
  aba.getRange(pos, 1, 1, linha.length).setValues([linha.map(function (v) {
    return typeof v === 'string' && v ? "'" + v : v;
  })]);
}

function linhaDetalhe_(id) {
  var aba = aba_('detalhes'), n = aba.getLastRow() - 1;
  if (n < 1) return 0;
  var ids = aba.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < n; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

// ---------- Chamadas da tela ----------

function telaTreinos() {
  var fotos = contarFotos_(), meus = titulos_();
  return ler_('treinos').map(function (l) {
    var q = fotos[l[8]] || [0, 0];
    return { fotos: q[0], descartadas: q[1], original: meus[l[8]] ? meus[l[8]].original : null, inicio: new Date(l[0]).getTime(), fonte: l[1], tipo: l[2], titulo: String(l[3]), min: Number(l[4]) || 0,
      km: Number(l[5]) || 0, volume: Number(l[6]) || 0, fc: Number(l[7]) || 0, id: String(l[8]) };
  });
}

function telaDetalhe(fonte, id) {
  if (fonte === 'Hevy' || fonte === 'App') {
    return { series: ler_(fonte === 'App' ? 'app' : 'hevy').filter(function (l) { return l[0] === id; }).map(function (l) {
      return { exercicio: String(l[4]), tipo: l[6], kg: l[7], reps: l[8], metros: l[9], seg: l[10] };
    }) };
  }
  var a = ler_('strava').filter(function (l) { return String(l[0]) === String(id); })[0];
  if (!a) throw new Error('Atividade não encontrada.');
  var d = null;
  if (Number(a[4]) > 0) {
    var pos = linhaDetalhe_(id);
    if (pos) d = aba_('detalhes').getRange(pos, 1, 1, ABAS.detalhes.colunas.length).getValues()[0];
    if (!d || d[2] !== a[4]) {
      d = buscarDetalhe_(a); // ainda não veio: busca na hora
      var trava = LockService.getScriptLock();
      if (trava.tryLock(5000)) {
        try { salvarDetalhe_(d); SpreadsheetApp.flush(); } finally { trava.releaseLock(); }
      }
    }
  }
  return { elevacao: Number(a[7]) || 0, fcMax: Number(a[9]) || 0, calorias: d ? Number(d[3]) || 0 : 0,
    percurso: d ? d[4] : '', parciais: d ? JSON.parse(d[5] || '[]') : [] };
}

/** Melhor tempo (em segundos) de 1, 5, 10... km seguidos em cada atividade, pelas parciais de km inteiro. */
function telaMarcas() {
  var aba = aba_('detalhes'), n = aba.getLastRow() - 1, r = {};
  if (n < 1) return r;
  // só o ID e as parciais: a coluna do percurso é pesada
  var ids = aba.getRange(2, 1, n, 1).getValues(), parciais = aba.getRange(2, 6, n, 1).getValues();
  ids.forEach(function (l, i) {
    var p = [], m = {};
    try { p = JSON.parse(parciais[i][0] || '[]'); } catch (erro) { /* linha incompleta: fica sem marcas */ }
    [1, 5, 10, 20, 21, 40, 42, 100].forEach(function (d) {
      for (var a = 0; a + d <= p.length; a++) {
        var s = 0;
        for (var k = a; k < a + d; k++) {
          if (p[k][0] < 950 || p[k][0] > 1050 || !p[k][1]) { s = 0; break; }
          s += p[k][1] * 1000 / p[k][0];
        }
        if (s && (!m[d] || s < m[d])) m[d] = Math.round(s);
      }
    });
    if (m[1]) r[String(l[0])] = m;
  });
  return r;
}

/**
 * Gravação do treino ao longo do tempo (ritmo, batimentos, elevação, cadência), resumida em até 1200 trechos.
 * Vem do Strava na hora em que o treino é aberto e não vai para a planilha.
 */
function telaCurvas(id) {
  id = String(id);
  if (!/^\d+$/.test(id)) throw new Error('Atividade não encontrada.');
  var memoria = CacheService.getScriptCache(), chave = 'curvas_' + id, pronto = memoria.get(chave), r;
  if (pronto) r = JSON.parse(pronto);
  else {
    r = {};
    try {
      r = resumirCurvas_(json_(STRAVA_API + '/activities/' + id + '/streams?' + query_({
        keys: 'time,distance,latlng,altitude,velocity_smooth,heartrate,cadence,grade_smooth', key_by_type: true }),
      { headers: { Authorization: 'Bearer ' + acessoStrava_() } }, 'Strava'));
    } catch (erro) { if (erro.codigo !== 404) throw erro; } // treino digitado à mão não tem gravação
    try { memoria.put(chave, JSON.stringify(r), 21600); } catch (erro) { /* grande demais para a memória: busca de novo da próxima vez */ }
  }
  r.fcTeto = Number(props_().getProperty('FC_TETO')) || 0;
  return r;
}

function resumirCurvas_(s) {
  function serie(k) { return s[k] && s[k].data && s[k].data.length ? s[k].data : null; }
  var t = serie('time'), r = {};
  if (!t || t.length < 2) return r;
  // duração de cada leitura; um salto grande é pausa no relógio e não conta
  var dur = t.map(function (x, i) { var d = i + 1 < t.length ? t[i + 1] - x : 1; return d > 15 ? 1 : d; });
  var total = dur.reduce(function (a, b) { return a + b; }, 0), passo = Math.max(1, Math.ceil(total / 1200));
  var dist = serie('distance'), vel = serie('velocity_smooth'), local = serie('latlng');
  if (!vel && dist) vel = dist.map(function (x, i) { return i + 1 < t.length && t[i + 1] > t[i] ? (dist[i + 1] - x) / (t[i + 1] - t[i]) : 0; });
  var fontes = [['v', vel, 2], ['fc', serie('heartrate'), 0], ['alt', serie('altitude'), 1], ['cad', serie('cadence'), 1], ['inc', serie('grade_smooth'), 1]]
    .filter(function (f) { return f[1]; });
  r.dur = [];
  fontes.forEach(function (f) { r[f[0]] = []; });
  if (local) r.local = [];
  for (var i = 0; i < t.length;) {
    var ini = i, soma = 0;
    while (i < t.length && soma < passo) soma += dur[i++];
    if (!soma) break;
    r.dur.push(soma);
    fontes.forEach(function (f) {
      var a = 0, b = 0;
      for (var j = ini; j < i; j++) if (typeof f[1][j] === 'number') { a += f[1][j] * dur[j]; b += dur[j]; }
      r[f[0]].push(b ? arred_(a / b, f[2]) : null);
    });
    if (local) r.local.push(local[ini] ? [arred_(local[ini][0], 5), arred_(local[ini][1], 5)] : null);
  }
  return r;
}

/** Frequência cardíaca máxima da pessoa, de onde saem as zonas. */
function salvarFcTeto(v) {
  v = Math.round(Number(v));
  if (!(v >= 100 && v <= 230)) throw new Error('Use um número de 100 a 230.');
  props_().setProperty('FC_TETO', String(v));
  return v;
}

/**
 * APP SAÚDE - Parte4: programas de musculação e treinos feitos no app
 */

/** Traz do Hevy os programas que ainda não estão na planilha e acerta o nome dos exercícios que vieram em inglês. */
function importarProgramas() {
  var ui = SpreadsheetApp.getUi();
  try {
    if (!props_().getProperty('HEVY_KEY')) throw new Error('Primeiro use "1. Configurar Hevy".');
    var r = comTrava_(importarProgramas_);
    ui.alert(r.novos + ' programa(s) novo(s) importado(s).\n' + r.nomes + ' nome(s) de exercício ajustado(s) para o do seu histórico.');
  } catch (erro) { ui.alert(erro.message); }
}

/** Os programas vêm em inglês e os treinos no idioma do app: o código do exercício liga um ao outro. */
function nomesDoHistorico_() {
  var nomes = {}, pagina = 1, total = 1;
  do {
    var r = json_(HEVY_API + '/workouts?' + query_({ page: pagina, pageSize: 10 }),
      { headers: { 'api-key': props_().getProperty('HEVY_KEY') } }, 'Hevy');
    total = r.page_count || 0;
    (r.workouts || []).forEach(function (w) {
      var quando = new Date(w.start_time).getTime();
      (w.exercises || []).forEach(function (ex) {
        var n = nomes[ex.exercise_template_id];
        if (ex.exercise_template_id && ex.title && (!n || quando > n.quando)) nomes[ex.exercise_template_id] = { titulo: ex.title, quando: quando };
      });
    });
    pagina++;
  } while (pagina <= total);
  return nomes;
}

function importarProgramas_() {
  var linhas = ler_('programas'), existe = {}, novos = 0, ajustados = 0, pagina = 1, total = 1;
  var locais = nomesDoHistorico_();
  linhas.forEach(function (l) { existe[l[0]] = true; });
  do {
    var r = json_(HEVY_API + '/routines?' + query_({ page: pagina, pageSize: 10 }),
      { headers: { 'api-key': props_().getProperty('HEVY_KEY') } }, 'Hevy');
    total = r.page_count || 0;
    (r.routines || []).forEach(function (p) {
      if (existe[p.id]) {
        (p.exercises || []).forEach(function (ex) {
          var local = locais[ex.exercise_template_id];
          if (!local || local.titulo === ex.title) return;
          linhas.forEach(function (l) {
            if (l[0] === p.id && l[2] === ex.title) { l[2] = local.titulo; ajustados++; }
          });
        });
        return;
      }
      if (!(p.exercises || []).length) return;
      existe[p.id] = true; novos++;
      p.exercises.forEach(function (ex) {
        var series = (ex.sets || []).filter(function (s) { return s.type !== 'warmup'; }), reps = [];
        series.forEach(function (s) {
          var f = s.rep_range || {};
          [f.start, f.end, s.reps].forEach(function (v) { if (typeof v === 'number' && v > 0) reps.push(v); });
        });
        linhas.push([p.id, (p.title || 'Programa').trim(), (locais[ex.exercise_template_id] || {}).titulo || ex.title || '', series.length || 1,
          reps.length ? Math.min.apply(null, reps) : '', reps.length ? Math.max.apply(null, reps) : '',
          num_(ex.rest_seconds), ex.notes || '']);
      });
    });
    pagina++;
  } while (pagina <= total);
  if (novos || ajustados) gravar_('programas', linhas, -1);
  return { novos: novos, nomes: ajustados };
}

function telaMusculacao() {
  var programas = [], porId = {}, nomes = {}, historico = {};
  ler_('programas').forEach(function (l) {
    var id = String(l[0]);
    if (!id) return;
    if (!porId[id]) programas.push(porId[id] = { id: id, titulo: String(l[1]), exercicios: [] });
    nomes[l[2]] = true;
    porId[id].exercicios.push({ nome: String(l[2]), series: Number(l[3]) || 1, min: l[4], max: l[5], descanso: l[6], obs: String(l[7]) });
  });
  // séries anteriores de cada exercício, dos 5 treinos mais recentes
  var app = agruparSeries_('app', 'App');
  var repetidos = {};
  agruparSeries_('hevy', 'Hevy').forEach(function (h) {
    if (app.some(function (t) { return mesmoHorario_(h.ini, h.fim, t.ini, t.fim); })) repetidos[h.id] = true;
  });
  var series = ler_('app').concat(ler_('hevy').filter(function (l) { return !repetidos[l[0]]; }));
  var grupos = {};
  series.forEach(function (l) {
    if (!l[4]) return;
    nomes[l[4]] = true;
    var h = historico[l[4]] = historico[l[4]] || [], ch = l[0] + '|' + l[4];
    if (!grupos[ch]) h.push(grupos[ch] = { data: new Date(l[1]).getTime(), id: String(l[0]), series: [], aq: [] });
    (l[6] === 'warmup' ? grupos[ch].aq : grupos[ch].series).push([l[7], l[8], String(l[6] || 'normal')]);
  });
  // cada vez que a maior carga subiu: [quando, kg, repetições, ID do treino]
  var marcas = {}, marcasJeito = {};
  Object.keys(historico).forEach(function (n) {
    // um dia só de aquecimento não vale como treino do exercício
    historico[n] = historico[n].filter(function (t) { return t.series.length; });
    if (!historico[n].length) { delete historico[n]; return; }
    historico[n].sort(function (a, b) { return b.data - a.data; });
    // com ajuda da máquina, mais peso é menos esforço
    // segurando a carga (hold3) e câmera lenta (slow) têm recordes próprios
    var m = {};
    if (!/assistid|gravit/i.test(n)) historico[n].slice().reverse().forEach(function (t) {
      var top = {};
      t.series.forEach(function (s) {
        var c = Number(s[0]) || 0, q = Number(s[1]) || 0, j = /^(slow|hold\d+)$/.test(s[2]) ? s[2] : '', x = top[j] = top[j] || [0, 0];
        if (q > 0 && (c > x[0] || c === x[0] && q > x[1])) top[j] = [c, q];
      });
      Object.keys(top).forEach(function (j) {
        var l = m[j] = m[j] || [];
        if (top[j][0] && (!l.length || top[j][0] > l[l.length - 1][1])) l.push([t.data, top[j][0], top[j][1], t.id]);
      });
    });
    Object.keys(m).forEach(function (j) {
      if (!m[j].length) return;
      if (j) (marcasJeito[n] = marcasJeito[n] || {})[j] = m[j]; else marcas[n] = m[j];
    });
    historico[n] = historico[n].slice(0, 5);
  });
  return { programas: programas, historico: historico, marcas: marcas, marcasJeito: marcasJeito, nomes: Object.keys(nomes).filter(String).sort() };
}

/** Pode ser chamada mais de uma vez com o mesmo treino: ele é substituído, não repetido. */
function salvarTreino(t) {
  if (!t || !/^app-\w+$/.test(t.id) || !(t.series || []).length || !(t.fim >= t.inicio)) throw new Error('Treino inválido.');
  return comTrava_(function () {
    var linhas = ler_('app').filter(function (l) { return l[0] !== t.id; });
    t.series.forEach(function (s) {
      linhas.push([t.id, new Date(t.inicio), new Date(t.fim), String(t.titulo), String(s[0]), s[1], /^(warmup|failure|dropset|slow|hold\d{1,2})$/.test(s[4]) ? s[4] : 'normal', s[2], s[3], '', '', '']);
    });
    gravar_('app', linhas, 1);
    montarTreinos_();
    return true;
  });
}

function excluirTreinoApp(id) {
  return comTrava_(function () {
    gravar_('app', ler_('app').filter(function (l) { return l[0] !== id; }), 1);
    montarTreinos_();
    return true;
  });
}

function salvarPrograma(p) {
  if (!p || !p.id) throw new Error('Programa inválido.');
  return comTrava_(function () {
    var antes = ler_('programas'), pos = -1, linhas = [];
    antes.forEach(function (l) {
      if (String(l[0]) !== p.id) linhas.push(l); else if (pos < 0) pos = linhas.length;
    });
    if (!p.excluir) {
      var novas = p.exercicios.map(function (e) {
        return [p.id, p.titulo, e.nome.trim(), Number(e.series) || 1, num_(e.min), num_(e.max), num_(e.descanso), e.obs || ''];
      });
      linhas = pos < 0 ? linhas.concat(novas) : linhas.slice(0, pos).concat(novas, linhas.slice(pos));
    }
    gravar_('programas', linhas, -1);
    return true;
  });
}

function comTrava_(acao) {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) throw new Error('A planilha está sincronizando. Tente de novo em alguns minutos.');
  try { var r = acao(); SpreadsheetApp.flush(); return r; } finally { trava.releaseLock(); }
}

/**
 * APP SAÚDE - Parte5: exames de laboratório
 */

/** Compara o resultado com a referência do laudo. O ponto e vírgula funciona em qualquer idioma da planilha. */
function formulaSituacao_(n) {
  return '=IF(D#="";"";IF(ISNUMBER(D#);IF(AND(F#<>"";D#<F#);"Abaixo";IF(AND(G#<>"";D#>G#);"Acima";IF(AND(F#="";G#="");"Sem referência";"Dentro")));IF(LEFT(D#;8)="Positivo";"Alterado";"")))'.replace(/#/g, n);
}

function fuso_() { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); }

/** Todos os resultados, do mais novo para o mais antigo. */
function telaExames() {
  var fuso = fuso_();
  return ler_('exames').filter(function (l) { return l[0] instanceof Date && l[2] !== '' && l[3] !== ''; }).map(function (l) {
    return { data: Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd'), grupo: String(l[1] || 'Outros'), exame: String(l[2]),
      res: typeof l[3] === 'number' ? l[3] : String(l[3]), uni: String(l[4]),
      min: typeof l[5] === 'number' ? l[5] : '', max: typeof l[6] === 'number' ? l[6] : '',
      sit: String(l[7]), laudo: String(l[8]), link: String(l[9]) };
  }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
}

/** Repetir o mesmo resultado não cria outra linha. */
function salvarExame(e) {
  if (!e || !/^\d{4}-\d\d-\d\d$/.test(e.data) || !e.exame || e.res === '' || e.res === null) throw new Error('Preencha a data, o exame e o resultado.');
  if (e.link && !/^https:\/\//.test(e.link)) throw new Error('O link precisa começar com https://');
  return comTrava_(function () {
    var existe = telaExames().some(function (r) { return r.data === e.data && r.exame === e.exame && r.res === e.res && r.uni === e.uni; });
    if (existe) return true;
    var aba = aba_('exames'), n = aba.getLastRow() + 1;
    var texto = function (v) { return typeof v === 'string' && v ? "'" + v : num_(v); };
    if (n > aba.getMaxRows()) aba.insertRowAfter(n - 1);
    aba.getRange(n, 1, 1, 10).setValues([[Utilities.parseDate(e.data, fuso_(), 'yyyy-MM-dd'), texto(e.grupo || 'Outros'), texto(e.exame),
      texto(e.res), texto(e.uni), num_(e.min), num_(e.max), '', '', texto(e.link)]]);
    aba.getRange(n, 1).setNumberFormat('dd/mm/yyyy');
    aba.getRange(n, 8).setFormula(formulaSituacao_(n));
    return true;
  });
}

/**
 * APP SAÚDE - Parte6: fotos dos treinos e exames de imagem
 * Só lê as pastas de fotos e de exames: nada é movido, alterado, apagado ou compartilhado.
 * Precisa do serviço "Drive API" (v3) ligado no Apps Script, em Serviços.
 */
var FOTOS_ANTES = 10 * 60000, FOTOS_DEPOIS = 15 * 60000; // folga antes e depois do treino
var FOTOS_CAMPOS = 'nextPageToken,files(id,name,mimeType,modifiedTime,parents,imageMediaMetadata/time)';
var PASTA_TIPO = 'application/vnd.google-apps.folder';

/** Menu: percorre a pasta inteira. Se não couber em uma vez, continua sozinho a cada 10 minutos. */
function procurarFotos() {
  var ui = SpreadsheetApp.getUi();
  try {
    if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API: no Apps Script, clique em + ao lado de Serviços, escolha Drive API e Adicionar.');
    var primeiro = janelasTreinos_()[0];
    if (!primeiro) throw new Error('Ainda não há treinos. Use primeiro "Sincronizar agora".');
    var ano = new Date(primeiro.ini).getFullYear();
    var fila = listarDrive_("'" + FOTOS_PASTA + "' in parents and trashed = false and mimeType = '" + PASTA_TIPO + "'").filter(function (p) {
      return !/^\d{4}$/.test(p.name.trim()) || Number(p.name) >= ano; // anos sem treino ficam de fora
    }).map(function (p) { return [p.id, p.name]; });
    fila.push([FOTOS_PASTA, '(raiz)']);
    var comeco = Date.now();
    comTrava_(function () { gravar_('filaFotos', fila, -1); });
    props_().setProperty('FOTOS_DESDE', String(comeco));
    var faltam = continuarFotos();
    var n = ler_('fotos').length;
    ui.alert(faltam ? n + ' foto(s) encontrada(s) até agora. A busca continua sozinha, pode fechar a planilha.' : 'Busca concluída: ' + n + ' foto(s) de treinos.');
  } catch (erro) { ui.alert(erro.message); }
}

/** Um pedaço da busca. Devolve quantas pastas faltam. */
function continuarFotos() {
  var vez = LockService.getUserLock();
  if (!vez.tryLock(1000)) return 1;
  try {
    var limite = Date.now() + 200000, janelas = janelasTreinos_(), fila = ler_('filaFotos');
    while (fila.length && Date.now() < limite) {
      var lote = fila.slice(0, 20), novas = [], achadas = [];
      var onde = lote.map(function (l) { return "'" + l[0] + "' in parents"; }).join(' or ');
      listarDrive_('(' + onde + ") and trashed = false and (mimeType contains 'image/' or mimeType = '" + PASTA_TIPO + "')").forEach(function (f) {
        // "(raiz)": as pastas dela já entraram na fila
        if (f.mimeType === PASTA_TIPO) { if ((f.parents || [])[0] !== FOTOS_PASTA) novas.push([f.id, f.name]); return; }
        var l = linhaFoto_(f, janelas); if (l) achadas.push(l);
      });
      fila = fila.slice(lote.length).concat(novas);
      comTrava_(function () { juntarFotos_(achadas); gravar_('filaFotos', fila, -1); });
    }
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'continuarFotos') ScriptApp.deleteTrigger(t); });
    if (fila.length) ScriptApp.newTrigger('continuarFotos').timeBased().everyMinutes(10).create();
    return fila.length;
  } finally { vez.releaseLock(); }
}

/** Atualização diária: só as fotos que chegaram ao Drive desde a última vez, com uma semana de folga. */
function sincronizarFotos_() {
  if (typeof Drive === 'undefined') return 'falta ligar o serviço Drive API';
  var agora = Date.now(), desde = new Date(Number(props_().getProperty('FOTOS_DESDE')) - 7 * 86400000).toISOString();
  var janelas = janelasTreinos_(), dentro = {}, achadas = [];
  dentro[FOTOS_PASTA] = true;
  var naPasta = function (id, nivel) {
    if (!id || nivel > 15) return false;
    if (dentro[id] === undefined) {
      try { dentro[id] = naPasta((Drive.Files.get(id, { fields: 'parents' }).parents || [])[0], nivel + 1); } catch (erro) { dentro[id] = false; }
    }
    return dentro[id];
  };
  listarDrive_("mimeType contains 'image/' and trashed = false and createdTime > '" + desde + "'").forEach(function (f) {
    var l = linhaFoto_(f, janelas);
    if (l && naPasta((f.parents || [])[0], 0)) achadas.push(l);
  });
  var n = juntarFotos_(achadas);
  props_().setProperty('FOTOS_DESDE', String(agora));
  return n + ' nova(s)';
}

function listarDrive_(q) {
  var tudo = [], token;
  do {
    var r = Drive.Files.list({ q: q, pageSize: 1000, pageToken: token, fields: FOTOS_CAMPOS });
    tudo = tudo.concat(r.files || []);
    token = r.nextPageToken;
  } while (token);
  return tudo;
}

/** Horário de cada treino, do mais antigo ao mais novo. No Strava vale o tempo total, com as pausas. */
function janelasTreinos_() {
  var total = {};
  ler_('strava').forEach(function (l) { total[l[0]] = Number(l[6]); });
  return ler_('treinos').map(function (l) { return janela_(l, total[l[8]]); }).sort(function (a, b) { return a.ini - b.ini; });
}

function janela_(l, total) {
  var ini = new Date(l[0]).getTime(), min = Math.max(Number(l[4]) || 0, l[1] === 'Strava' ? total || 0 : 0);
  return { id: String(l[8]), ini: ini, fim: ini + min * 60000 };
}

function naJanela_(t, j) { return t >= j.ini - FOTOS_ANTES && t <= j.fim + FOTOS_DEPOIS; }

/** Linha da aba Fotos, ou null se a foto não foi tirada em um treino. */
function linhaFoto_(f, janelas) {
  if (/screenshot|captura de tela|-WA\d+/i.test(f.name)) return null;
  var hora = (f.imageMediaMetadata || {}).time || '', p = hora.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/) ||
    f.name.match(/((?:19|20)\d\d)-?(\d\d)-?(\d\d)[_\- ](\d\d)[-.]?(\d\d)[-.]?(\d\d)/);
  if (!p) return null;
  var tentativas = instantes_(p, f.modifiedTime);
  for (var i = 0; i < tentativas.length; i++) {
    for (var j = 0; j < janelas.length; j++) if (naJanela_(tentativas[i], janelas[j])) return [f.id, new Date(tentativas[i]), f.name, ''];
  }
  return null;
}

/**
 * A câmera grava a hora local, sem dizer o fuso. Quando o arquivo não foi editado, a diferença
 * entre essa hora e a do Drive revela o fuso; senão, vale o fuso padrão.
 */
function instantes_(p, modificado) {
  var local = Date.UTC(+p[1], p[2] - 1, +p[3], +p[4], +p[5], +p[6]), r = [], meia = 1800000;
  var dif = local - new Date(modificado).getTime(), fuso = Math.round(dif / meia) * meia;
  if (Math.abs(fuso) <= 14 * 3600000 && Math.abs(dif - fuso) <= 90000) r.push(local - fuso);
  fusosDeCasa_(+p[1]).forEach(function (f) {
    r.push(Utilities.parseDate(p.slice(1, 7).join(' '), f, 'yyyy MM dd HH mm ss').getTime());
  });
  return r;
}

/** Cópias da mesma foto (backup, versão editada, RAW + JPG) contam uma vez só. */
function chaveFoto_(l) { return new Date(l[1]).getTime() + '|' + String(l[2]).toLowerCase().replace(/\.\w+$/, '').replace(/[ _-]*(\(\d+\)|c[óo]pia|copy|edit(ed|ado|ada)?)$/i, ''); }

function juntarFotos_(novas) {
  if (!novas.length) return 0;
  var linhas = ler_('fotos'), ids = {}, chaves = {}, n = 0;
  linhas.forEach(function (l, i) { ids[l[0]] = true; chaves[chaveFoto_(l)] = i; });
  novas.forEach(function (l) {
    if (ids[l[0]]) return;
    ids[l[0]] = true;
    var ch = chaveFoto_(l), i = chaves[ch];
    if (i === undefined) { chaves[ch] = linhas.length; linhas.push(l); n++; }
    else if (/\.jpe?g$/i.test(l[2]) && !/\.jpe?g$/i.test(linhas[i][2])) { l[3] = linhas[i][3]; linhas[i] = l; } // o JPG abre melhor que o RAW
  });
  gravar_('fotos', linhas, 1);
  return n;
}

// ---------- Chamadas da tela ----------

/** Quantas fotos cada treino tem: { id do treino: [no app, descartadas] }. */
function contarFotos_() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABAS.fotos.nome)) return {};
  var n = {}, fotos = ler_('fotos').map(function (l) { return [new Date(l[1]).getTime(), l[3] ? 1 : 0]; });
  if (fotos.length) janelasTreinos_().forEach(function (j) {
    var q = [0, 0];
    fotos.forEach(function (f) { if (naJanela_(f[0], j)) q[f[1]]++; });
    if (q[0] || q[1]) n[j.id] = q;
  });
  return n;
}

/** Fotos de um treino: as que aparecem no app ou, com descartadas = true, só as descartadas. */
function telaFotos(idTreino, descartadas) {
  var j = janelasTreinos_().filter(function (x) { return x.id === String(idTreino); })[0];
  if (!j) return [];
  return ler_('fotos').filter(function (l) { return !!l[3] === !!descartadas && naJanela_(new Date(l[1]).getTime(), j); })
    .map(function (l) { return { id: String(l[0]), quando: new Date(l[1]).getTime() }; })
    .sort(function (a, b) { return a.quando - b.quando; });
}

/** Imagem reduzida, enviada pelo próprio app: a foto continua privada no Drive. */
function telaFoto(id, grande) {
  var deTreino = ler_('fotos').some(function (l) { return l[0] === id; });
  if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API.');
  var f = Drive.Files.get(id, { fields: 'thumbnailLink,parents' }), link = f.thumbnailLink;
  // só saem daqui fotos de treinos, imagens das pastas anotadas na aba Imagens e folhas da aba Dietas
  if (!deTreino && !linkDeDieta_(id) && !pastasImagens_().some(function (p) { return (f.parents || []).indexOf(p) >= 0; })) throw new Error('Foto não encontrada.');
  if (!link) throw new Error('Esta foto não tem prévia.');
  var r = UrlFetchApp.fetch(link.replace(/=s\d+$/, '=s' + (grande ? (deTreino ? 1600 : 2400) : 320)), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('A prévia não carregou.');
  var b = r.getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

/** Descarta fotos do app, ou recupera as descartadas. Só marca a coluna "Oculta": o arquivo no Drive não muda. */
function descartarFotos(ids, recuperar) {
  var quais = {};
  (ids || []).forEach(function (id) { quais[id] = true; });
  return comTrava_(function () {
    gravar_('fotos', ler_('fotos').map(function (l) { if (quais[l[0]]) l[3] = recuperar ? '' : 'sim'; return l; }), 1);
    return true;
  });
}

// ---------- Exames de imagem ----------

function idDrive_(link) { return (String(link).match(/[-\w]{25,}/) || [''])[0]; }
function pastasImagens_() { return ler_('imagens').map(function (l) { return idDrive_(l[8]); }).filter(String); }

/** Laudos de imagem, do mais novo ao mais antigo. */
function telaImagens() {
  var fuso = fuso_();
  return ler_('imagens').filter(function (l) { return l[0] instanceof Date && l[1] !== ''; }).map(function (l) {
    return { data: Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd'), exame: String(l[1]), regiao: String(l[2]), conclusao: String(l[3]), simples: String(l[4]),
      sit: String(l[5]), laudo: String(l[6]), link: String(l[7]), pasta: idDrive_(l[8]), cd: String(l[9]) };
  }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
}

/** Imagens guardadas na pasta de um exame, na ordem do nome. */
function telaPasta(pasta) {
  if (pastasImagens_().indexOf(pasta) < 0) throw new Error('Pasta não encontrada.');
  if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API.');
  return listarDrive_("'" + pasta + "' in parents and trashed = false and mimeType contains 'image/'")
    .sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (f) { return { id: f.id }; });
}

/** O PDF do laudo, para o app abrir as folhas sem deixar o arquivo público. */
function telaLaudo(id) {
  // só abre arquivos que estão nas abas Exames, Imagens e Dietas
  if (!id || !ler_('imagens').some(function (l) { return idDrive_(l[7]) === id; }) && !ler_('exames').some(function (l) { return idDrive_(l[9]) === id; }) && !linkDeDieta_(id)) throw new Error('Laudo não encontrado.');
  return baixarPdf_(id);
}

function baixarPdf_(id) {
  if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API.');
  var f = Drive.Files.get(id, { fields: 'size,mimeType' });
  if (f.mimeType !== 'application/pdf') throw new Error('O laudo não é um PDF.');
  if (Number(f.size) > 30 * 1048576) throw new Error('O arquivo é grande demais.');
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('O Drive não entregou o arquivo.');
  return Utilities.base64Encode(r.getBlob().getBytes());
}

/**
 * APP SAÚDE - Parte7: importar laudos pelo app
 * Só cria: guarda o laudo na pasta de exames e acrescenta linhas em Exames ou Imagens.
 * Nada que já existe é alterado ou apagado. Precisa do serviço "Drive API" (v3).
 */
var LAUDO_MAX = 20 * 1048576;

function bytesLaudo_(b64) {
  if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API.');
  var b = Utilities.base64Decode(String(b64 || ''));
  if (!b.length) throw new Error('O arquivo chegou vazio.');
  if (b.length > LAUDO_MAX) throw new Error('O arquivo passa de 20 MB.');
  return b;
}

/**
 * Texto de uma foto (JPG), lido pelo próprio Google Drive.
 * O Drive só devolve o texto em um documento: ele é criado, lido e apagado em seguida.
 */
function lerFolha(b64) {
  var foto = Utilities.newBlob(bytesLaudo_(b64), 'image/jpeg', 'folha.jpg');
  var doc = Drive.Files.create({ name: 'Leitura temporária do app Saúde', mimeType: 'application/vnd.google-apps.document' }, foto, { ocrLanguage: 'pt', fields: 'id' });
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + doc.id + '/export?mimeType=text/plain', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('O Drive não conseguiu ler esta foto.');
    return r.getContentText('UTF-8').replace(/^\uFEFF/, '');
  } finally { Drive.Files.remove(doc.id); }
}

/** Guarda o PDF na pasta de exames (ou de dietas). O mesmo arquivo, enviado de novo, não cria cópia. */
function guardarLaudo(l) {
  if (!l || !/^\d{4}-\d\d-\d\d$/.test(l.data)) throw new Error('Preencha a data.');
  var bytes = bytesLaudo_(l.b64);
  if (Utilities.newBlob(bytes.slice(0, 5)).getDataAsString() !== '%PDF-') throw new Error('O arquivo precisa ser um PDF.');
  var pasta = l.dieta ? DIETAS_PASTA : EXAMES_PASTA;
  var nome = l.data + ' - ' + (String(l.nome || '').replace(/\.pdf$/i, '').replace(/^\d{4}-\d\d-\d\d\s*-?\s*/, '').replace(/[\\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 80) || (l.dieta ? 'Dieta' : 'Laudo')) + '.pdf';
  return comTrava_(function () {
    var igual = (Drive.Files.list({ q: "'" + pasta + "' in parents and trashed = false and name = '" + nome.replace(/'/g, "\\'") + "'", fields: 'files(id,size)' }).files || [])
      .filter(function (f) { return Number(f.size) === bytes.length; })[0];
    var f = igual || Drive.Files.create({ name: nome, parents: [pasta] }, Utilities.newBlob(bytes, 'application/pdf', nome), { fields: 'id' });
    return { nome: nome, link: 'https://drive.google.com/file/d/' + f.id + '/view' };
  });
}

function textoCel_(v) { return typeof v === 'string' && v ? "'" + v : num_(v); }

/** Acrescenta linhas no fim da aba. */
function acrescentar_(chave, linhas) {
  var aba = aba_(chave), n = aba.getLastRow() + 1, falta = n + linhas.length - 1 - aba.getMaxRows();
  if (falta > 0) aba.insertRowsAfter(aba.getMaxRows(), falta);
  aba.getRange(n, 1, linhas.length, ABAS[chave].colunas.length).setValues(linhas);
  aba.getRange(n, 1, linhas.length, 1).setNumberFormat('dd/mm/yyyy');
  return n;
}

/** Grava os resultados conferidos na tela. O que já está no histórico não se repete. */
function salvarLaudo(l) {
  if (!l || !/^\d{4}-\d\d-\d\d$/.test(l.data) || !l.itens || !l.itens.length || l.itens.length > 200) throw new Error('Não há resultados para salvar.');
  l.itens.forEach(function (e) {
    if (!e.exame || e.res === '' || e.res === null || e.res === undefined) throw new Error('Há um resultado sem nome ou sem valor.');
    [e.min, e.max].forEach(function (v) { if (v !== '' && typeof v !== 'number') throw new Error('A referência de ' + e.exame + ' precisa ser um número.'); });
  });
  return comTrava_(function () {
    var tem = {}, chave = function (e) { return [e.data, e.exame, e.res, e.uni].join('|'); };
    telaExames().forEach(function (r) { tem[chave(r)] = true; });
    var dia = Utilities.parseDate(l.data, fuso_(), 'yyyy-MM-dd'), linhas = [];
    l.itens.forEach(function (e) {
      var ch = chave({ data: l.data, exame: e.exame, res: e.res, uni: e.uni || '' });
      if (tem[ch]) return;
      tem[ch] = true;
      linhas.push([dia, textoCel_(e.grupo || 'Outros'), textoCel_(e.exame), textoCel_(e.res), textoCel_(e.uni || ''), num_(e.min), num_(e.max), '', textoCel_(l.nome || ''), textoCel_(l.link || '')]);
    });
    if (linhas.length) {
      var n = acrescentar_('exames', linhas);
      aba_('exames').getRange(n, 8, linhas.length, 1).setFormulas(linhas.map(function (x, i) { return [formulaSituacao_(n + i)]; }));
    }
    return { novos: linhas.length, repetidos: l.itens.length - linhas.length };
  });
}

/** Grava um exame de imagem conferido na tela. */
function salvarImagem(l) {
  if (!l || !/^\d{4}-\d\d-\d\d$/.test(l.data) || !l.exame) throw new Error('Preencha a data e o exame.');
  return comTrava_(function () {
    var existe = telaImagens().some(function (r) { return r.data === l.data && r.exame === l.exame && r.regiao === (l.regiao || ''); });
    if (existe) return { novos: 0, repetidos: 1 };
    acrescentar_('imagens', [[Utilities.parseDate(l.data, fuso_(), 'yyyy-MM-dd'), textoCel_(l.exame), textoCel_(l.regiao || ''), textoCel_(l.conclusao || ''), textoCel_(l.simples || ''),
      textoCel_(l.sit || ''), textoCel_(l.nome || ''), textoCel_(l.link || ''), '', '']]);
    return { novos: 1, repetidos: 0 };
  });
}

// ---------- Arquivos novos na pasta do Drive ----------

/**
 * PDFs postos na pasta de exames (ou de dietas) que ainda não estão na planilha.
 * Só valem os que chegaram a partir de uma semana antes do primeiro uso: o acervo antigo já foi tratado à parte.
 */
function arquivosNovos(tipo) {
  if (tipo !== 'exames' && tipo !== 'dietas') throw new Error('Pasta desconhecida.');
  if (typeof Drive === 'undefined') throw new Error('Falta ligar o serviço Drive API.');
  var desde = props_().getProperty('ARQUIVOS_DESDE');
  if (!desde) { desde = new Date(Date.now() - 7 * 86400000).toISOString(); props_().setProperty('ARQUIVOS_DESDE', desde); }
  var tem = {}, achados = [], fila = [tipo === 'dietas' ? DIETAS_PASTA : EXAMES_PASTA], vistas = {};
  (tipo === 'dietas' ? [['dietas', 11]] : [['exames', 9], ['imagens', 7]]).forEach(function (o) { ler_(o[0]).forEach(function (l) { tem[idDrive_(l[o[1]])] = true; }); });
  while (fila.length) {
    var lote = fila.splice(0, 20), onde = lote.map(function (id) { vistas[id] = true; return "'" + id + "' in parents"; }).join(' or ');
    listarDrive_('(' + onde + ") and trashed = false and (mimeType = '" + PASTA_TIPO + "' or (mimeType = 'application/pdf' and createdTime > '" + desde + "'))").forEach(function (f) {
      if (f.mimeType === PASTA_TIPO) { if (!vistas[f.id]) fila.push(f.id); } else if (!tem[f.id]) achados.push({ id: f.id, nome: f.name });
    });
  }
  return achados.sort(function (a, b) { return a.nome < b.nome ? 1 : -1; }).slice(0, 20);
}

/** Abre um PDF da lista acima, e só dela. */
function abrirArquivoNovo(p) {
  if (!p || !arquivosNovos(p.tipo).some(function (f) { return f.id === p.id; })) throw new Error('Este arquivo não está mais entre os novos.');
  return baixarPdf_(p.id);
}

/**
 * APP SAÚDE - Parte8: dietas
 * Aba Dietas: uma linha por refeição. Em "Itens", cada linha da célula é um alimento e " OU " separa as trocas.
 * O app só acrescenta planos; para corrigir ou apagar, edite a aba.
 */

/** Planos, do mais novo ao mais antigo, com as refeições na ordem da planilha. */
function telaDietas() {
  var fuso = fuso_(), planos = [], por = {}, num = function (v) { return typeof v === 'number' ? v : ''; };
  ler_('dietas').forEach(function (l) {
    if (!(l[0] instanceof Date) || l[1] === '') return;
    var data = Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd'), ch = data + '|' + l[1], p = por[ch];
    if (!p) planos.push(p = por[ch] = { data: data, plano: String(l[1]), arquivo: String(l[10]), link: String(l[11]), refeicoes: [] });
    if (l[3] === '') return;
    p.refeicoes.push({
      hora: l[2] instanceof Date ? Utilities.formatDate(l[2], fuso, 'HH:mm') : String(l[2]), nome: String(l[3]),
      itens: String(l[4]).split('\n').filter(String).map(function (i) { return i.split(' OU '); }), obs: String(l[5]),
      kcal: num(l[6]), prot: num(l[7]), carb: num(l[8]), gord: num(l[9]), arquivo: String(l[10]), link: String(l[11])
    });
  });
  return planos.sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
}

/** Grava um plano conferido na tela. Sem refeições, guarda só o nome, a data e o arquivo. */
function salvarDieta(d) {
  if (!d || !/^\d{4}-\d\d-\d\d$/.test(d.data) || !d.plano) throw new Error('Preencha o nome e a data.');
  var rs = d.refeicoes || [];
  if (!rs.length && !d.link) throw new Error('Inclua um arquivo ou uma refeição.');
  if (rs.length > 40) throw new Error('São até 40 refeições por plano.');
  rs.forEach(function (r) { if (!r.nome) throw new Error('Há uma refeição sem nome.'); });
  return comTrava_(function () {
    if (telaDietas().some(function (p) { return p.data === d.data && p.plano === d.plano; })) throw new Error('Já existe um plano com esse nome e essa data.');
    var dia = Utilities.parseDate(d.data, fuso_(), 'yyyy-MM-dd');
    acrescentar_('dietas', (rs.length ? rs : [{}]).map(function (r) {
      return [dia, textoCel_(d.plano), textoCel_(r.hora || ''), textoCel_(r.nome || ''), textoCel_(r.itens || ''), textoCel_(r.obs || ''),
        num_(r.kcal), num_(r.prot), num_(r.carb), num_(r.gord), textoCel_(d.arquivo || ''), textoCel_(d.link || '')];
    }));
    return true;
  });
}

/** O arquivo está anotado na aba Dietas? */
function linkDeDieta_(id) { return !!id && ler_('dietas').some(function (l) { return idDrive_(l[11]) === id; }); }

/**
 * APP SAÚDE - Parte9: dia a dia (passos, sono, batimentos e peso)
 * Aba "Dia a dia": uma linha por dia. Aba "Peso e corpo": uma linha por pesagem.
 * O arquivo do Zepp é aberto no próprio celular; aqui só chegam os números de cada dia.
 */

/** Cada dia: [data, passos, peso, batimento médio, em repouso, sono, profundo, dormiu, acordou, REM]. */
function telaDiario() {
  var fuso = fuso_(), num = function (v) { return typeof v === 'number' ? v : ''; };
  var dia = function (l) { return Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd'); }, comData = function (l) { return l[0] instanceof Date; };
  return {
    dias: ler_('diario').filter(comData).map(function (l) {
      return [dia(l), num(l[1]), num(l[5]), num(l[6]), num(l[7]), num(l[10]), num(l[11]), String(l[13]), String(l[14]), num(l[12])];
    }),
    corpo: ler_('corpo').filter(comData).map(function (l) { return [dia(l), num(l[2]), num(l[4])]; }),
    // [data, batimento dormindo, respiração, minutos acordado, fases na ordem (L30 P20 R10 A3)]
    noites: ler_('noites').map(function (l) { return [String(l[0]), num(l[1]), num(l[2]), num(l[3]), String(l[4])]; }),
    relogio: Number(props_().getProperty('RELOGIO_ULTIMO')) || 0 // último envio automático; 0 = nunca
  };
}

/**
 * Junta os dias lidos do Zepp. Dia novo vira linha; dia que já veio do Google Fit só recebe o que estava vazio;
 * dia que veio só do Zepp é atualizado, porque o relógio pode ter sincronizado depois.
 */
function salvarDiario(dias) {
  if (!dias || !dias.length) throw new Error('Nenhum dia para salvar.');
  if (dias.length > 1000) throw new Error('São até 1.000 dias por vez.');
  // posição de cada dado na aba, contando da coluna A = 0
  var onde = { passos: 1, km: 2, peso: 5, media: 6, repouso: 7, minimo: 8, maximo: 9, sono: 10, profundo: 11, rem: 12, dormiu: 13, acordou: 14 };
  dias.forEach(function (d) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d.data)) throw new Error('Há um dia com data inválida.');
    for (var k in onde) {
      var v = d[k], texto = k === 'dormiu' || k === 'acordou';
      if (v !== undefined && !(texto ? /^\d\d:\d\d$/.test(v) : typeof v === 'number' && isFinite(v) && v >= 0)) throw new Error('Há um valor inválido em ' + d.data + '.');
    }
  });
  return comTrava_(function () {
    var fuso = fuso_(), linhas = ler_('diario').filter(function (l) { return l[0] instanceof Date; }), por = {}, novos = 0, mudados = 0;
    linhas.forEach(function (l) { por[Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd')] = l; });
    dias.forEach(function (d) {
      var l = por[d.data], novo = !l, mudou = false;
      if (novo) {
        l = por[d.data] = ABAS.diario.colunas.map(function () { return ''; });
        l[0] = Utilities.parseDate(d.data, fuso, 'yyyy-MM-dd'); l[16] = 'Zepp'; linhas.push(l); novos++;
      }
      var soZepp = l[16] === 'Zepp', semSono = l[10] === '', semPasso = l[1] === '', semBat = l[6] === '';
      for (var k in onde) {
        if (d[k] === undefined) continue;
        var c = onde[k], vazio = c >= 10 ? semSono : c <= 2 ? semPasso : c === 5 ? l[5] === '' : semBat; // cada grupo vem inteiro de uma fonte só
        if ((soZepp || vazio) && l[c] !== d[k]) { l[c] = d[k]; mudou = true; }
      }
      if (mudou && !novo) { mudados++; if (l[16] === 'Google Fit') l[16] = 'Google Fit + Zepp'; }
    });
    if (novos || mudados) {
      linhas.sort(function (a, b) { return b[0] - a[0]; });
      var aba = aba_('diario'), falta = linhas.length + 1 - aba.getMaxRows();
      if (falta > 0) aba.insertRowsAfter(aba.getMaxRows(), falta);
      aba.getRange(2, 1, linhas.length, ABAS.diario.colunas.length).setValues(linhas.map(function (l) { return l.map(textoCel_); }));
      [[1, 'dd/mm/yyyy'], [2, '#,##0'], [3, '0.00'], [6, '0.0'], [11, '0.0'], [12, '0.0'], [13, '0.0']].forEach(function (f) { aba.getRange(2, f[0], linhas.length, 1).setNumberFormat(f[1]); });
    }
    return { novos: novos, mudados: mudados };
  });
}

/** Pesagem digitada no app. Outra no mesmo dia, também digitada, substitui a anterior; as da balança não mudam. */
function salvarPeso(p) {
  var gordura = p && p.gordura !== '' && p.gordura !== undefined ? p.gordura : '';
  if (!p || !/^\d{4}-\d\d-\d\d$/.test(p.data) || !/^\d\d:\d\d$/.test(p.hora)) throw new Error('Confira a data.');
  if (typeof p.peso !== 'number' || !(p.peso >= 20 && p.peso <= 300)) throw new Error('Confira o peso.');
  if (gordura !== '' && !(typeof gordura === 'number' && gordura >= 2 && gordura <= 70)) throw new Error('Confira a gordura.');
  return comTrava_(function () {
    var fuso = fuso_(), dia = function (l) { return Utilities.formatDate(l[0], fuso, 'yyyy-MM-dd'); };
    var linhas = ler_('corpo').filter(function (l) { return !(l[0] instanceof Date && l[24] === 'App' && dia(l) === p.data); });
    var nova = ABAS.corpo.colunas.map(function () { return ''; });
    nova[0] = Utilities.parseDate(p.data, fuso, 'yyyy-MM-dd'); nova[1] = p.hora; nova[2] = p.peso; nova[4] = gordura; nova[24] = 'App';
    linhas.push(nova);
    var ordem = function (l) { return l[0] instanceof Date ? l[0].getTime() : 0; };
    linhas.sort(function (a, b) { return ordem(b) - ordem(a) || (String(b[1]) > String(a[1]) ? 1 : -1); });
    var aba = aba_('corpo'), falta = linhas.length + 1 - aba.getMaxRows();
    if (falta > 0) aba.insertRowsAfter(aba.getMaxRows(), falta);
    gravar_('corpo', linhas, -1);
    aba.getRange(2, 1, linhas.length, 1).setNumberFormat('dd/mm/yyyy');
    return true;
  });
}

/** Avaliações físicas da aba "Medidas": { colunas: [...], linhas: [[data, ...]] }, da mais recente à mais antiga. Sem a aba, vem vazio. */
function telaMedidas() {
  var aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medidas'), fuso = fuso_();
  if (!aba || aba.getLastRow() < 2) return { colunas: [], linhas: [] };
  var v = aba.getRange(1, 1, aba.getLastRow(), aba.getLastColumn()).getValues();
  return {
    colunas: v[0].map(String),
    linhas: v.slice(1).filter(function (l) { return l[0] instanceof Date; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (l) {
      return l.map(function (x, i) { return i === 0 ? Utilities.formatDate(x, fuso, 'yyyy-MM-dd') : typeof x === 'number' ? x : String(x); });
    })
  };
}

/**
 * APP SAÚDE - Parte10: ligação entre o app do celular (GitHub) e esta planilha
 * O app só recebe dados se mandar a chave certa. A chave fica nas propriedades do script e no celular ligado.
 */
var APP_SITE = 'https://gabrieldaraujo.github.io/saude/';
var APP_VIVO = 'Servidor do app Saúde.';

/** Só o que está nesta lista pode ser pedido pelo app. */
function pedidosApp_() {
  return {
    telaNome: telaNome, telaTreinos: telaTreinos, telaMarcas: telaMarcas, telaDetalhe: telaDetalhe, telaCurvas: telaCurvas, enderecoRelogio: enderecoRelogio, arquivosNovos: arquivosNovos, abrirArquivoNovo: abrirArquivoNovo, salvarFcTeto: salvarFcTeto, telaMusculacao: telaMusculacao, telaExames: telaExames,
    telaFotos: telaFotos, telaFoto: telaFoto, telaImagens: telaImagens, telaPasta: telaPasta, telaLaudo: telaLaudo,
    telaDietas: telaDietas, telaDiario: telaDiario, telaMedidas: telaMedidas,
    atualizarPeloApp: atualizarPeloApp, ultimaAtualizacao: ultimaAtualizacao, salvarTitulo: salvarTitulo, descartarFotos: descartarFotos,
    salvarTreino: salvarTreino, excluirTreinoApp: excluirTreinoApp, salvarPrograma: salvarPrograma,
    salvarExame: salvarExame, lerFolha: lerFolha, guardarLaudo: guardarLaudo, salvarLaudo: salvarLaudo, salvarImagem: salvarImagem,
    salvarDieta: salvarDieta, salvarDiario: salvarDiario, salvarPeso: salvarPeso
  };
}

function doPost(e) {
  var r;
  try {
    if (e.parameter && e.parameter.r) return ContentService.createTextOutput(JSON.stringify(receberRelogio_(e))).setMimeType(ContentService.MimeType.JSON);
    var p = JSON.parse(e.postData.contents), chave = props_().getProperty('APP_CHAVE'), pedidos = pedidosApp_();
    if (!chave || typeof p.chave !== 'string' || p.chave !== chave) r = { ok: false, erro: 'chave' };
    else if (!Object.prototype.hasOwnProperty.call(pedidos, p.f)) r = { ok: false, erro: 'O servidor ainda não conhece este pedido. Na planilha, use o menu Saúde > Atualizar o programa.' };
    else {
      var v = pedidos[p.f].apply(null, p.args || []);
      r = { ok: true, v: v === undefined ? null : v };
    }
  } catch (erro) { r = { ok: false, erro: String(erro && erro.message || erro) }; }
  if (typeof SERVIDOR_VERSAO === 'string') r.s = SERVIDOR_VERSAO; // a tela compara e pede a atualização se precisar
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Menu ----------

function novaChave_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }

/** Mostra o código para a câmera do celular. Antes, confere se a implantação está certa. */
function ligarCelular() {
  var ui = SpreadsheetApp.getUi(), id = props_().getProperty('APP_IMPLANTACAO');
  if (!id) {
    var url = perguntar_('Ligar o celular', 'Cole o endereço do app da Web (Implantar > Gerenciar implantações). Ele termina em /exec:');
    if (!url) return;
    id = (url.match(/^https:\/\/script\.google\.com\/macros\/s\/([\w-]{20,200})\/exec$/) || [])[1];
    if (!id) { ui.alert('Esse endereço não está completo. Ele começa com https://script.google.com/macros/s/ e termina em /exec.'); return; }
  }
  if (!props_().getProperty('APP_CHAVE')) props_().setProperty('APP_CHAVE', novaChave_());
  var problema = conferirApp_(id);
  if (problema) { props_().deleteProperty('APP_IMPLANTACAO'); ui.alert(problema); return; }
  props_().setProperty('APP_IMPLANTACAO', id);
  var link = APP_SITE + '#c=' + id + '.' + props_().getProperty('APP_CHAVE');
  var html = HtmlService.createHtmlOutput('<div style="font-family:sans-serif;text-align:center"><p>Aponte a câmera do celular para o código.</p><div id="q"></div>' +
    '<p style="color:#9a5b00">Este código abre os seus dados de saúde. Não fotografe nem envie para ninguém.</p></div>' +
    '<script src="https://unpkg.com/qrcode-generator@1.4.4/qrcode.js" integrity="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k" crossorigin="anonymous"><\/script>' +
    '<script>var q=qrcode(0,"M");q.addData(' + JSON.stringify(link) + ');q.make();document.getElementById("q").innerHTML=q.createSvgTag({cellSize:5,margin:20,scalable:false});<\/script>')
    .setWidth(440).setHeight(500);
  ui.showModalDialog(html, 'Ligar o celular');
}

/** Celular perdido ou código visto por alguém: a chave antiga para de valer na hora. */
function trocarChaveApp() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Trocar a chave', 'Todos os aparelhos ligados serão desligados. Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  props_().setProperty('APP_CHAVE', novaChave_());
  ligarCelular();
}

function conferirApp_(id) {
  var url = 'https://script.google.com/macros/s/' + id + '/exec', visita = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (visita.getContentText() !== APP_VIVO) return 'O endereço não respondeu como esperado. Em Implantar > Gerenciar implantações, confira se foi escolhida "Nova versão" e se "Quem pode acessar" está em "Qualquer pessoa". Depois tente de novo.';
  var r = UrlFetchApp.fetch(url, { method: 'post', payload: JSON.stringify({ chave: props_().getProperty('APP_CHAVE'), f: 'telaNome' }), muteHttpExceptions: true }), d = {};
  try { d = JSON.parse(r.getContentText()); } catch (erro) { /* resposta que não é do app */ }
  return d.ok ? '' : 'O servidor não aceitou a chave. Confira se o endereço é o desta planilha e tente de novo.';
}

/**
 * APP SAÚDE - Parte11: dados do relógio que chegam sozinhos
 * Caminho: relógio > Zepp > Conexão Saúde (Android) > app HC Webhook > esta planilha.
 * O endereço do HC Webhook leva uma chave própria, que só serve para gravar dados do relógio: com ela não dá para ler nada.
 */
var RELOGIO_DIAS = 10; // o detalhe minuto a minuto fica por 10 dias, para completar o que chegar atrasado

/** Endereço para colar no HC Webhook e quando chegou o último envio. */
function enderecoRelogio(nova) {
  var p = props_(), id = p.getProperty('APP_IMPLANTACAO');
  if (!id) throw new Error('Na planilha, use primeiro o menu Saúde > Ligar o celular.');
  if (nova || !p.getProperty('RELOGIO_CHAVE')) p.setProperty('RELOGIO_CHAVE', novaChave_());
  return { url: 'https://script.google.com/macros/s/' + id + '/exec?r=' + p.getProperty('RELOGIO_CHAVE'), ultimo: Number(p.getProperty('RELOGIO_ULTIMO')) || 0 };
}

/** Chamado pelo doPost quando o endereço traz a chave do relógio. */
function receberRelogio_(e) {
  var p = props_(), chave = p.getProperty('RELOGIO_CHAVE');
  if (!chave || e.parameter.r !== chave) return { ok: false, erro: 'chave' };
  var dias = juntarRelogio_(JSON.parse(e.postData.contents));
  if (dias.length) salvarDiario(dias);
  p.setProperty('RELOGIO_ULTIMO', String(Date.now()));
  return { ok: true, dias: dias.length };
}

/** '2026-12-31T06:35:10-04:00' vira minutos contados no relógio de parede do celular. */
function minutoLocal_(s) {
  if (/Z$/.test(s)) s = Utilities.formatDate(new Date(s), fuso_(), "yyyy-MM-dd'T'HH:mm:ss");
  var m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(s);
  return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) / 60000 : NaN;
}
function diaIso_(d) { return new Date(d * 86400000).toISOString().slice(0, 10); }

/** Guarda as leituras novas junto das que já vieram e devolve o resumo dos dias que mudaram. */
function juntarRelogio_(j) {
  return comTrava_(function () {
    var p = props_(), hoje = Math.floor(minutoLocal_(String(j.timestamp)) / 1440), por = {}, mudou = {}, vazio = function () { return { passos: {}, metros: {}, bat: {}, resp: {}, rep: {}, sono: [] }; };
    if (!isFinite(hoje)) throw new Error('Envio sem data.');
    // o primeiro envio traz 48 horas: só ontem e hoje vêm inteiros
    var inicio = Number(p.getProperty('RELOGIO_INICIO'));
    if (!inicio) { inicio = hoje - 1; p.setProperty('RELOGIO_INICIO', String(inicio)); }
    var minimo = Math.max(inicio, hoje - RELOGIO_DIAS + 1), campos = ['passos', 'metros', 'bat', 'resp', 'rep', 'sono'];
    ler_('relogio').forEach(function (l) {
      var d = Date.parse(l[0] + 'T00:00:00Z') / 86400000;
      if (!(d >= minimo - 1)) return;
      por[d] = vazio();
      campos.forEach(function (c, i) { if (l[i + 1]) por[d][c] = JSON.parse(l[i + 1]); });
    });
    function guarda(campo, lista, hora, valor) {
      (Array.isArray(lista) ? lista : []).forEach(function (x) {
        var origem = x.metadata && x.metadata.data_origin;
        if (origem && !/huami|zepp/i.test(origem)) return; // só o relógio: o celular também conta passos
        var ini = minutoLocal_(String(x[hora])), v = valor(x), d = Math.floor(ini / 1440);
        if (!(d >= minimo - 1 && d <= hoje) || v === null) return; // um dia antes do mínimo: batimentos do começo da noite
        var inteiro = x.end_time && minutoLocal_(String(x.end_time)) - ini >= 1200;
        (por[d] = por[d] || vazio())[campo][inteiro ? 'dia' : ini - d * 1440] = v;
        mudou[d] = true;
        if (campo === 'bat' || campo === 'resp') mudou[d + 1] = true;
      });
    }
    function num(v, a, b) { return typeof v === 'number' && v >= a && v <= b ? v : null; }
    guarda('passos', j.steps, 'start_time', function (x) { return num(x.count, 0, 200000); });
    guarda('metros', j.distance, 'start_time', function (x) { var v = num(x.meters, 0, 500000); return v === null ? v : Math.round(v); });
    guarda('bat', j.heart_rate, 'time', function (x) {
      var m = num(x.bpm, 30, 220), a = num(x.min, 30, 220), b = num(x.max, 30, 220);
      return m === null ? null : a !== null && b !== null && a !== b ? [Math.round(m), a, b] : Math.round(m);
    });
    guarda('resp', j.respiratory_rate, 'time', function (x) { return num(x.rate, 4, 60); });
    guarda('rep', j.resting_heart_rate, 'time', function (x) { return num(x.bpm, 25, 150); });
    (Array.isArray(j.sleep) ? j.sleep : []).forEach(function (x) {
      var origem = x.metadata && x.metadata.data_origin, fim = minutoLocal_(String(x.session_end_time)), dur = num(x.duration_seconds, 60, 86400);
      var d = Math.floor(fim / 1440);
      if (origem && !/huami|zepp/i.test(origem) || dur === null || !(d >= minimo && d <= hoje)) return;
      var ini = fim - Math.round(dur / 60), fases = [];
      (x.stages || []).forEach(function (f) {
        var t = faseSono_(f.stage), m = Math.round(num(f.duration_seconds, 0, 86400) / 60);
        if (t && m) { if (fases.length && fases[fases.length - 1][0] === t) fases[fases.length - 1][1] += m; else fases.push([t, m]); }
      });
      var o = por[d] = por[d] || vazio();
      o.sono = o.sono.filter(function (y) { return y[1] <= ini || y[0] >= fim; }).concat([[ini, fim, fases]]); // noite corrigida pelo Zepp substitui a anterior
      mudou[d] = true;
    });
    var dias = Object.keys(por).map(Number).filter(function (d) { return d >= minimo - 1; }).sort(function (a, b) { return b - a; });
    var linhas = dias.map(function (d) { return [diaIso_(d)].concat(campos.map(function (c) { return JSON.stringify(por[d][c]); })); });
    if (linhas.length) gravar_('relogio', linhas, -1);
    var alvo = Object.keys(mudou).map(Number).filter(function (d) { return d >= minimo && d <= hoje && por[d]; }), noites = [];
    var r = alvo.map(function (d) { return resumoRelogio_(d, por, noites); }).filter(function (o) { return Object.keys(o).length > 1; });
    if (noites.length) salvarNoites_(noites);
    return r;
  });
}

/** Aceita o número do Android ou o nome da fase. L leve, P profundo, R REM, A acordado. */
function faseSono_(f) {
  f = String(f).toLowerCase();
  return { '1': 'A', '3': 'A', '7': 'A', '2': 'L', '4': 'L', '5': 'P', '6': 'R' }[f] || (/awake|out/.test(f) ? 'A' : /deep/.test(f) ? 'P' : /rem/.test(f) ? 'R' : /light|sleep/.test(f) ? 'L' : '');
}

/** Uma linha do Dia a dia, com as mesmas regras do arquivo do Zepp. */
function resumoRelogio_(d, por, noites) {
  var x = por[d], o = { data: diaIso_(d) }, c2 = function (v) { return Math.round(v * 100) / 100; };
  function soma(m) { if (m.dia !== undefined) return m.dia; return Object.keys(m).reduce(function (a, k) { return a + m[k]; }, 0); }
  function hm(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function media(v) { return v.reduce(function (a, b) { return a + b; }, 0) / v.length; }
  function entre(campo, ini, fim) {
    var v = [];
    [d - 1, d].forEach(function (q) { if (por[q]) Object.keys(por[q][campo]).forEach(function (k) { var t = q * 1440 + Number(k); if (t >= ini && t < fim) v.push([].concat(por[q][campo][k])[0]); }); });
    return v;
  }
  var passos = soma(x.passos), metros = soma(x.metros);
  if (passos > 0) { o.passos = Math.round(passos); if (metros > 0) o.km = c2(metros / 1000); }
  var bs = Object.keys(x.bat).map(function (k) { return [].concat(x.bat[k]); });
  if (bs.length >= 20) {
    o.media = Math.round(media(bs.map(function (b) { return b[0]; })));
    o.minimo = Math.min.apply(null, bs.map(function (b) { return b.length > 1 ? b[1] : b[0]; }));
    o.maximo = Math.max.apply(null, bs.map(function (b) { return b.length > 1 ? b[2] : b[0]; }));
  }
  var rs = Object.keys(x.rep).map(Number).sort(function (a, b) { return a - b; });
  if (rs.length) o.repouso = Math.round(x.rep[rs[rs.length - 1]]);
  var noite = x.sono.slice().sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); })[0]; // a mais longa; as outras são cochilos
  if (noite) {
    var t = { L: 0, P: 0, R: 0, A: 0 };
    noite[2].forEach(function (f) { t[f[0]] += f[1]; });
    var dormindo = t.L + t.P + t.R || noite[1] - noite[0];
    if (dormindo >= 120 && dormindo <= 720) {
      o.sono = c2(dormindo / 60); if (t.P) o.profundo = c2(t.P / 60); if (t.R) o.rem = c2(t.R / 60);
      o.dormiu = hm(noite[0]); o.acordou = hm(noite[1]);
      var b = entre('bat', noite[0], noite[1]), r = entre('resp', noite[0], noite[1]);
      noites.push([o.data, b.length >= 5 ? Math.round(media(b)) : '', r.length ? Math.round(media(r) * 10) / 10 : '', noite[2].length ? t.A : '', noite[2].map(function (f) { return f[0] + f[1]; }).join(' ')]);
    }
  }
  return o;
}

/** Aba Noites: o que o arquivo do Zepp não trazia por dia. */
function salvarNoites_(novas) {
  var por = {};
  ler_('noites').concat(novas).forEach(function (l) { if (l[0]) por[l[0]] = l; });
  gravar_('noites', Object.keys(por).sort().reverse().map(function (k) { return por[k]; }), -1);
}

return { onOpen: onOpen, configurarHevy: configurarHevy, configurarStrava: configurarStrava, autorizarStrava: autorizarStrava, retornoStrava: retornoStrava, sincronizarAgora: sincronizarAgora, sincronizarDiario: sincronizarDiario, ligarAtualizacaoDiaria: ligarAtualizacaoDiaria, atualizarPeloApp: atualizarPeloApp, ultimaAtualizacao: ultimaAtualizacao, salvarTitulo: salvarTitulo, doGet: doGet, telaNome: telaNome, telaTreinos: telaTreinos, telaDetalhe: telaDetalhe, telaMarcas: telaMarcas, telaCurvas: telaCurvas, salvarFcTeto: salvarFcTeto, importarProgramas: importarProgramas, telaMusculacao: telaMusculacao, salvarTreino: salvarTreino, excluirTreinoApp: excluirTreinoApp, salvarPrograma: salvarPrograma, telaExames: telaExames, salvarExame: salvarExame, procurarFotos: procurarFotos, continuarFotos: continuarFotos, telaFotos: telaFotos, telaFoto: telaFoto, descartarFotos: descartarFotos, telaImagens: telaImagens, telaPasta: telaPasta, telaLaudo: telaLaudo, lerFolha: lerFolha, guardarLaudo: guardarLaudo, salvarLaudo: salvarLaudo, salvarImagem: salvarImagem, arquivosNovos: arquivosNovos, abrirArquivoNovo: abrirArquivoNovo, telaDietas: telaDietas, salvarDieta: salvarDieta, telaDiario: telaDiario, salvarDiario: salvarDiario, salvarPeso: salvarPeso, telaMedidas: telaMedidas, doPost: doPost, ligarCelular: ligarCelular, trocarChaveApp: trocarChaveApp, enderecoRelogio: enderecoRelogio };
// fim
