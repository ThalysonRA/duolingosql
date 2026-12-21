// Curso de SQL: o SQLite roda dentro do navegador (sql.js); a conferência compara o resultado com o da solução.
const $ = s => document.querySelector(s);
const CHAVE = 'cursoSql';
const salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
const estado = Object.assign({
  xp: 0, feitos: {}, seq: 0, ultimo: '', erradas: {}, vidas: 5, vidasT: Date.now(), meta: 30,
  xpDia: { d: '', xp: 0 }, conquistas: {}, revisoes: 0, primeira: 0, labRuns: 0, labHist: [], labBanco: 'loja',
}, salvo);
let SQL;
const BASES = {};
const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(estado));
const hoje = (d = new Date()) => d.toLocaleDateString('sv');
const XP = { licao: 10, desafio: 20, projeto: 15 };
const NOME_BANCO = { loja: '🛒 Banco da loja', escola: '🏫 Banco da escola' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function novoBanco(nome = 'loja') {
  if (!BASES[nome]) { const d = new SQL.Database(); d.exec(BANCOS[nome]()); BASES[nome] = d.export(); }
  return new SQL.Database(BASES[nome]);
}

// ---- itens (cada lição é 1 item; cada passo de projeto é 1 item)
function itensDe(nivel, i) {
  const l = nivel.licoes[i], base = `${nivel.id}:${i}`, banco = l.banco || 'loja';
  if (!l.passos) return [Object.assign({ chave: base, banco }, l)];
  return l.passos.map((p, k) => Object.assign({ chave: `${base}:${k}`, tipo: 'projeto', titulo: l.titulo, banco }, p));
}
const licaoFeita = (nivel, i) => itensDe(nivel, i).every(it => estado.feitos[it.chave]);
function progresso(nivel) {
  let t = 0, f = 0;
  nivel.licoes.forEach((_, i) => itensDe(nivel, i).forEach(it => { t++; if (estado.feitos[it.chave]) f++; }));
  return [f, t];
}
const todosItens = () => CURSO.flatMap(n => n.licoes.flatMap((_, i) => itensDe(n, i)));
const contaTipo = tipo => todosItens().filter(it => it.tipo === tipo && estado.feitos[it.chave]).length;

// ---- vidas, meta diária, sequência
function regenVidas() {
  if (estado.vidas >= 5) { estado.vidas = 5; estado.vidasT = Date.now(); return; }
  const passou = Math.floor((Date.now() - estado.vidasT) / 600000);
  if (passou > 0) { estado.vidas = Math.min(5, estado.vidas + passou); estado.vidasT += passou * 600000; if (estado.vidas >= 5) estado.vidasT = Date.now(); }
}
function xpHoje() { return estado.xpDia.d === hoje() ? estado.xpDia.xp : 0; }
function somarXp(n) {
  estado.xp += n;
  if (estado.xpDia.d !== hoje()) estado.xpDia = { d: hoje(), xp: 0 };
  estado.xpDia.xp += n;
}
function marcarDia() {
  const h = hoje();
  if (estado.ultimo === h) return;
  estado.seq = estado.ultimo === hoje(new Date(Date.now() - 864e5)) ? estado.seq + 1 : 1;
  estado.ultimo = h;
}
function placar() {
  regenVidas();
  $('#seq').textContent = '🔥 ' + estado.seq;
  $('#xp').textContent = '⭐ ' + estado.xp;
  $('#vidas').textContent = '❤️ ' + estado.vidas;
  $('#vidas').title = estado.vidas < 5 ? 'Vidas: +1 a cada 10 minutos. Sem vidas, você ainda confere, mas não ganha XP.' : 'Vidas cheias. Você perde uma a cada resposta errada.';
  $('#meta').textContent = `🎯 ${Math.min(xpHoje(), estado.meta)}/${estado.meta}`;
}

// ---- conquistas
const CONQUISTAS = [
  { id: 'primeira', icone: '🌱', nome: 'Primeiro passo', desc: 'Conclua sua primeira lição.', ok: () => Object.keys(estado.feitos).length >= 1 },
  { id: 'dez', icone: '📘', nome: 'Pegando o jeito', desc: 'Conclua 10 exercícios.', ok: () => Object.keys(estado.feitos).length >= 10 },
  { id: 'trinta', icone: '📚', nome: 'Estudioso', desc: 'Conclua 30 exercícios.', ok: () => Object.keys(estado.feitos).length >= 30 },
  { id: 'iniciante', icone: '🥉', nome: 'Nível Iniciante', desc: 'Termine tudo do nível Iniciante.', ok: () => nivelCompleto('iniciante') },
  { id: 'intermediario', icone: '🥈', nome: 'Nível Intermediário', desc: 'Termine tudo do nível Intermediário.', ok: () => nivelCompleto('intermediario') },
  { id: 'avancado', icone: '🥇', nome: 'Nível Avançado', desc: 'Termine tudo do nível Avançado.', ok: () => nivelCompleto('avancado') },
  { id: 'desafio', icone: '🏆', nome: 'Desafiante', desc: 'Resolva 3 desafios técnicos.', ok: () => contaTipo('desafio') >= 3 },
  { id: 'projeto', icone: '🎯', nome: 'Mão na massa', desc: 'Conclua 3 passos de projetos.', ok: () => contaTipo('projeto') >= 3 },
  { id: 'primeiratent', icone: '⚡', nome: 'De primeira', desc: 'Acerte 10 exercícios de primeira.', ok: () => estado.primeira >= 10 },
  { id: 'revisor', icone: '🔁', nome: 'Revisor', desc: 'Refaça 5 exercícios da revisão de erros.', ok: () => estado.revisoes >= 5 },
  { id: 'meta', icone: '🎯', nome: 'Meta batida', desc: 'Bata a meta diária de XP.', ok: () => xpHoje() >= estado.meta },
  { id: 'seq3', icone: '🔥', nome: 'Três dias seguidos', desc: 'Estude 3 dias seguidos.', ok: () => estado.seq >= 3 },
  { id: 'seq7', icone: '🔥', nome: 'Semana de fogo', desc: 'Estude 7 dias seguidos.', ok: () => estado.seq >= 7 },
  { id: 'xp200', icone: '⭐', nome: '200 XP', desc: 'Chegue a 200 XP.', ok: () => estado.xp >= 200 },
  { id: 'xp1000', icone: '🌟', nome: '1000 XP', desc: 'Chegue a 1000 XP.', ok: () => estado.xp >= 1000 },
  { id: 'lab', icone: '🧪', nome: 'Cientista de dados', desc: 'Rode 15 consultas no Laboratório.', ok: () => estado.labRuns >= 15 },
];
const nivelCompleto = id => { const n = CURSO.find(x => x.id === id), [f, t] = progresso(n); return f === t; };
function checarConquistas() {
  const novas = CONQUISTAS.filter(c => !estado.conquistas[c.id] && c.ok());
  novas.forEach(c => estado.conquistas[c.id] = true);
  if (novas.length) salvar();
  return novas.map(c => `<div class="faixa info">🏅 Conquista: ${c.icone} <b>${c.nome}</b> — ${c.desc}</div>`).join('');
}

// ---- execução e conferência
function executar(db, sql) {
  const r = db.exec(sql);
  if (r.length) { const u = r[r.length - 1]; return { colunas: u.columns, linhas: u.values }; }
  return { colunas: [], linhas: [], afetadas: db.getRowsModified() };
}
const norm = v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
function conferir(it, sqlUsuario) {
  const dU = novoBanco(it.banco), dR = novoBanco(it.banco);
  let u = executar(dU, sqlUsuario), r = executar(dR, it.solucao);
  if (it.verificar) { u = executar(dU, it.verificar); r = executar(dR, it.verificar); }
  if (!r.colunas.length) return { ok: false, msg: 'Faltou devolver o resultado esperado.' };
  if (!u.colunas.length) return { ok: false, msg: 'Sua consulta não devolveu uma tabela de resultado. Confira se escreveu o comando pedido.' };
  if (u.colunas.length !== r.colunas.length) return { ok: false, msg: `Sua consulta devolveu ${u.colunas.length} coluna(s), mas o esperado são ${r.colunas.length}.` };
  if (u.linhas.length !== r.linhas.length) return { ok: false, msg: `Sua consulta devolveu ${u.linhas.length} linha(s), mas o esperado são ${r.linhas.length}.` };
  const texto = (it.verificar || it.solucao).replace(/over\s*\([^)]*\)/gi, '');
  const ordenado = /order\s+by/i.test(texto);
  const fmt = linhas => linhas.map(l => JSON.stringify(l.map(norm)));
  let a = fmt(u.linhas), b = fmt(r.linhas);
  if (!ordenado) { a = a.sort(); b = b.sort(); }
  if (a.every((x, i) => x === b[i])) return { ok: true };
  return { ok: false, msg: ordenado ? 'Quase! O número de linhas está certo, mas os valores ou a ordem não batem com o esperado.' : 'Quase! O número de linhas está certo, mas os valores não batem com o esperado.' };
}

// ---- peças de tela
const app = $('#app');
function tabelaHtml(res) {
  if (!res.colunas.length) return `<div class="faixa info">Comando executado${res.afetadas ? ` (${res.afetadas} linha(s) alteradas)` : ''}. Não devolveu tabela.</div>`;
  const cab = res.colunas.map(c => `<th>${esc(c)}</th>`).join('');
  const corpo = res.linhas.slice(0, 200).map(l => '<tr>' + l.map(v => v === null ? '<td class="nulo">NULL</td>' : `<td>${esc(v)}</td>`).join('') + '</tr>').join('');
  const mais = res.linhas.length > 200 ? `<p class="legenda">Mostrando 200 de ${res.linhas.length} linhas.</p>` : '';
  return `<div class="tabelaBox"><table><thead><tr>${cab}</tr></thead><tbody>${corpo}</tbody></table></div><p class="legenda">${res.linhas.length} linha(s)</p>${mais}`;
}
function esquemaHtml(banco) {
  const db = novoBanco(banco);
  const tabs = db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0].values.map(v => v[0]);
  return tabs.map(t => `<div><b>${t}</b><br>${db.exec(`PRAGMA table_info(${t})`)[0].values.map(c => c[1]).join(', ')}</div>`).join('');
}
function editor(ed, rodar) {
  ed.onkeydown = e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); }
    if (e.key === 'Tab') { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); }
  };
}
const erradasLista = () => Object.keys(estado.erradas).filter(k => estado.erradas[k]);
function abrirChave(chave) {
  const [id, i, k] = chave.split(':');
  const nivel = CURSO.find(n => n.id === id);
  if (nivel && nivel.licoes[+i]) telaLicao(nivel, +i, +(k || 0));
}

// ---- início
function telaInicio() {
  placar();
  const falta = Math.max(0, estado.meta - xpHoje()), nErr = erradasLista().length;
  app.innerHTML = `<div class="caixa meta"><b>Meta de hoje: ${Math.min(xpHoje(), estado.meta)} / ${estado.meta} XP</b>
      <div class="barra"><i style="width:${Math.min(100, Math.round(100 * xpHoje() / estado.meta))}%"></i></div>
      <p class="legenda">${falta ? `Faltam ${falta} XP para a meta de hoje.` : '🎉 Meta de hoje batida!'}</p>
      <div class="acoes">${nErr ? `<button class="azul" id="bRev">🔁 Revisar erros (${nErr})</button>` : ''}<button class="azul" id="bNivel">🎯 Teste de nível</button><button id="bLab">🧪 Laboratório livre</button><button id="bPerfil2">🏅 Conquistas e metas</button><button id="bCert">🎓 Certificado</button></div></div>`;
  if (nErr) $('#bRev').onclick = () => abrirChave(erradasLista()[0]);
  $('#bLab').onclick = telaLab;
  $('#bNivel').onclick = telaNivel;
  $('#bPerfil2').onclick = telaPerfil;
  $('#bCert').onclick = certificado;
  let achou = false;
  CURSO.forEach(nivel => {
    const [f, t] = progresso(nivel);
    const sec = document.createElement('section');
    sec.className = 'nivel';
    sec.innerHTML = `<div class="nivelTopo" style="background:${nivel.cor}"><h2>${nivel.icone} ${nivel.nome}</h2><p>${nivel.resumo} (${f}/${t})</p><div class="barra"><i style="width:${Math.round(100 * f / t)}%"></i></div></div><div class="trilha"></div>`;
    const trilha = sec.querySelector('.trilha');
    nivel.licoes.forEach((l, i) => {
      const feita = licaoFeita(nivel, i), eProximo = !feita && !achou;
      if (eProximo) achou = true;
      const b = document.createElement('button');
      b.className = 'no' + (feita ? ' feito' : '') + (eProximo ? ' proximo' : '');
      b.style.background = feita || eProximo ? nivel.cor : '';
      b.style.marginLeft = Math.round(Math.sin(i * 1.1) * 60) + 'px';
      const icone = feita ? '✓' : l.tipo === 'projeto' ? '🎯' : l.tipo === 'desafio' ? '🏆' : '⭐';
      b.innerHTML = `${icone}<small>${esc(l.titulo.replace(/^(Projeto|Desafio): /, ''))}</small>`;
      b.title = l.titulo;
      b.onclick = () => telaLicao(nivel, i);
      trilha.appendChild(b);
    });
    app.appendChild(sec);
  });
}

// ---- lição
function telaLicao(nivel, i, passo = 0) {
  const l = nivel.licoes[i], itens = itensDe(nivel, i);
  passo = Math.min(passo, itens.length - 1);
  const it = itens[passo];
  const revisao = estado.feitos[it.chave] && estado.erradas[it.chave];
  let erros = 0, viuSolucao = false;
  const rotulo = { licao: 'Lição', desafio: 'Desafio técnico', projeto: 'Projeto' }[l.tipo];
  app.innerHTML = `<div class="licao"><button class="voltar" id="vv">← Voltar</button>
    <div class="legenda">${nivel.icone} ${nivel.nome} · ${rotulo} · ${NOME_BANCO[it.banco]}${revisao ? ' · 🔁 Revisão' : ''}</div><h1>${l.titulo}</h1>
    <div class="caixa">${l.teoria}</div>
    ${itens.length > 1 ? `<div class="passos">${itens.map((x, k) => `<button data-p="${k}" class="${k === passo ? 'ativo' : ''} ${estado.feitos[x.chave] ? 'ok' : ''}">Passo ${k + 1}${estado.feitos[x.chave] ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
    <div class="caixa pergunta">${it.pergunta}</div>
    <details><summary>Ver as tabelas do banco</summary><div class="tabs">${esquemaHtml(it.banco)}</div></details>
    <textarea id="ed" spellcheck="false" placeholder="Escreva o SQL aqui… (Ctrl+Enter executa)"></textarea>
    <div class="acoes"><button class="azul" id="bRodar">▶ Executar</button><button class="principal" id="bConf">✔ Conferir</button><button id="bDica">💡 Dica</button><button class="azul" id="bTutor">🧑‍🏫 Tutor</button><button id="bSol" hidden>👁 Ver solução</button></div>
    <div id="msg"></div><div id="res"></div></div>`;
  const ed = $('#ed'), msg = $('#msg'), res = $('#res');
  // sempre mostra o retorno (✅/❌) na tela, mesmo se a lição for longa
  new MutationObserver(() => { if (msg.innerHTML) msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); }).observe(msg, { childList: true });
  $('#vv').onclick = telaInicio;
  app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => telaLicao(nivel, i, +b.dataset.p));
  const faixa = (cls, t) => msg.innerHTML = `<div class="faixa ${cls}">${t}</div>`;
  function rodar() {
    msg.innerHTML = '';
    try { res.innerHTML = tabelaHtml(executar(novoBanco(it.banco), ed.value)); }
    catch (e) { res.innerHTML = ''; faixa('errado', 'Erro no SQL: ' + esc(e.message || e)); }
  }
  editor(ed, rodar);
  $('#bRodar').onclick = rodar;
  $('#bTutor').onclick = async () => {
    const sql = ed.value.trim();
    let conf = 'o aluno ainda não conferiu', resultado = '';
    if (sql) {
      try {
        const r = conferir(it, sql);
        conf = r.ok ? 'ACERTOU: o resultado bate com o esperado' : 'ERROU: ' + r.msg;
        const x = executar(novoBanco(it.banco), sql);
        resultado = x.colunas.join(' | ') + '\n' + x.linhas.slice(0, 6).map(l => l.join(' | ')).join('\n');
      } catch (e) { conf = 'ERRO NO SQL'; resultado = String(e.message || e); }
    }
    faixa('info', '🧑‍🏫 O tutor está analisando sua resposta…');
    try {
      const corpo = { licao: l.titulo, pergunta: it.pergunta.replace(/<[^>]+>/g, ''), esquema: ($('.tabs') || {}).innerText || '', solucao: it.solucao, sql, conferencia: conf, resultado };
      const j = window.chamarTutor ? await window.chamarTutor(corpo) : await (await fetch('/sql/tutor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      })).json();
      faixa('info', '🧑‍🏫 ' + esc(j.texto || j.erro || 'Sem resposta agora.').replace(/\n/g, '<br>'));
    } catch (e) { faixa('info', '🧑‍🏫 O tutor não conseguiu responder agora. Tente de novo em instantes.'); }
  };
  $('#bDica').onclick = () => faixa('info', '💡 ' + esc(it.dica));
  $('#bSol').onclick = () => { viuSolucao = true; faixa('info', 'Uma solução possível:<pre>' + esc(it.solucao) + '</pre>Como você viu a solução, esta questão não dá XP.'); };
  $('#bConf').onclick = () => {
    if (!ed.value.trim()) return faixa('errado', 'Escreva uma consulta primeiro.');
    let r;
    try { r = conferir(it, ed.value); res.innerHTML = tabelaHtml(executar(novoBanco(it.banco), ed.value)); }
    catch (e) { res.innerHTML = ''; return faixa('errado', 'Erro no SQL: ' + esc(e.message || e)); }
    const jaFeito = !!estado.feitos[it.chave], eraRevisao = jaFeito && estado.erradas[it.chave];
    if (!r.ok) {
      erros++;
      if (erros >= 2) $('#bSol').hidden = false;
      let extra = '';
      if (!jaFeito || eraRevisao) {
        estado.erradas[it.chave] = true;
        regenVidas();
        if (estado.vidas > 0) { if (estado.vidas === 5) estado.vidasT = Date.now(); estado.vidas--; }
        extra = estado.vidas ? ` (−1 ❤️, restam ${estado.vidas})` : ' (acabaram suas vidas ❤️: você ainda pode acertar, mas sem XP até elas voltarem)';
        salvar(); placar();
      }
      return faixa('errado', '❌ ' + esc(r.msg) + extra);
    }
    // acertou
    regenVidas();
    let ganho = 0, aviso = '';
    if (!jaFeito) {
      estado.feitos[it.chave] = true;
      if (viuSolucao) aviso = 'Você viu a solução, então não ganhou XP.';
      else if (estado.vidas <= 0) aviso = 'Sem vidas ❤️: acertou, mas não ganhou XP desta vez.';
      else { ganho = XP[it.tipo]; if (erros === 0) estado.primeira++; }
    } else if (eraRevisao) {
      delete estado.erradas[it.chave]; estado.revisoes++;
      if (!viuSolucao) { ganho = 5; if (estado.vidas < 5) estado.vidas++; }
    }
    const metaAntes = xpHoje() >= estado.meta;
    if (ganho) somarXp(ganho);
    marcarDia();
    const conq = checarConquistas();
    salvar(); placar();
    const meta = !metaAntes && xpHoje() >= estado.meta ? '<div class="faixa info">🎯 Meta diária batida! Parabéns!</div>' : '';
    const temMais = passo < itens.length - 1, proxLicao = i < nivel.licoes.length - 1, rev = erradasLista().filter(k => k !== it.chave);
    msg.innerHTML = `<div class="faixa certo">✅ Correto!${ganho ? ` +${ganho} XP` : ''}${eraRevisao ? ' (revisão feita, +1 ❤️)' : ''}</div>${aviso ? `<div class="faixa info">${aviso}</div>` : ''}${meta}${conq}<div class="acoes">` +
      (revisao && rev.length ? '<button class="azul" id="bRevProx">🔁 Próxima revisão</button>' : '') +
      (temMais ? '<button class="principal" id="bProx">Próximo passo →</button>' : proxLicao ? '<button class="principal" id="bProx">Próxima lição →</button>' : '') +
      '<button id="bFim">Voltar ao início</button></div>';
    $('#bFim').onclick = telaInicio;
    if ($('#bProx')) $('#bProx').onclick = () => temMais ? telaLicao(nivel, i, passo + 1) : telaLicao(nivel, i + 1);
    if ($('#bRevProx')) $('#bRevProx').onclick = () => abrirChave(rev[0]);
  };
  ed.focus();
}

// ---- laboratório livre
function telaLab() {
  let banco = estado.labBanco, db = novoBanco(banco);
  const tabs = () => db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') ORDER BY name")[0].values.map(v => v[0]);
  app.innerHTML = `<div class="licao"><button class="voltar" id="vv">← Voltar</button><h1>🧪 Laboratório livre</h1>
    <p class="legenda">Aqui vale tudo: escreva qualquer SQL. As alterações ficam no banco até você reiniciar.</p>
    <div class="acoes"><select id="selBanco">${Object.keys(NOME_BANCO).map(b => `<option value="${b}" ${b === banco ? 'selected' : ''}>${NOME_BANCO[b]}</option>`).join('')}</select><button id="bReset">↺ Reiniciar banco</button></div>
    <div class="tabs" id="tabs"></div>
    <textarea id="ed" spellcheck="false" placeholder="SELECT * FROM ...   (Ctrl+Enter executa)"></textarea>
    <div class="acoes"><button class="azul" id="bRodar">▶ Executar</button></div>
    <div id="msg"></div><div id="res"></div><details open><summary>Últimas consultas</summary><div id="hist"></div></details></div>`;
  const ed = $('#ed'), res = $('#res'), msg = $('#msg');
  function desenhar() {
    $('#tabs').innerHTML = tabs().map(t => `<div><b>${t}</b><br>${db.exec(`PRAGMA table_info(${t})`)[0].values.map(c => c[1]).join(', ')}<br><button data-ver="${t}" style="padding:2px 10px;margin-top:4px">ver</button></div>`).join('');
    $('#hist').innerHTML = estado.labHist.length ? estado.labHist.map((h, k) => `<pre data-h="${k}" style="cursor:pointer" title="Clique para usar">${esc(h)}</pre>`).join('') : '<p class="legenda">Nada ainda.</p>';
    app.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { ed.value = `SELECT * FROM ${b.dataset.ver} LIMIT 50;`; rodar(); });
    app.querySelectorAll('[data-h]').forEach(p => p.onclick = () => { ed.value = estado.labHist[+p.dataset.h]; ed.focus(); });
  }
  function rodar() {
    msg.innerHTML = '';
    const sql = ed.value.trim();
    if (!sql) return;
    try { res.innerHTML = tabelaHtml(executar(db, sql)); }
    catch (e) { res.innerHTML = ''; msg.innerHTML = `<div class="faixa errado">Erro no SQL: ${esc(e.message || e)}</div>`; return; }
    estado.labRuns++;
    estado.labHist = [sql, ...estado.labHist.filter(h => h !== sql)].slice(0, 10);
    msg.innerHTML = checarConquistas();
    salvar(); desenhar();
  }
  $('#vv').onclick = telaInicio;
  $('#bRodar').onclick = rodar;
  $('#bReset').onclick = () => { db = novoBanco(banco); res.innerHTML = ''; msg.innerHTML = '<div class="faixa info">Banco reiniciado.</div>'; desenhar(); };
  $('#selBanco').onchange = e => { banco = estado.labBanco = e.target.value; salvar(); db = novoBanco(banco); res.innerHTML = ''; msg.innerHTML = ''; desenhar(); };
  editor(ed, rodar);
  desenhar();
  ed.focus();
}

// ---- conquistas e metas
function telaPerfil() {
  placar();
  app.innerHTML = `<div class="licao"><button class="voltar" id="vv">← Voltar</button><h1>🏅 Conquistas e metas</h1>
    <div class="caixa"><b>Meta diária de XP</b><div class="acoes" id="metas">${[20, 30, 50, 100].map(m => `<button data-m="${m}" class="${m === estado.meta ? 'azul' : ''}">${m} XP</button>`).join('')}</div>
    <p class="legenda">Sequência: ${estado.seq} dia(s) · XP total: ${estado.xp} · Vidas: ${estado.vidas}/5 · Acertos de primeira: ${estado.primeira} · Revisões feitas: ${estado.revisoes}</p></div>
    <div class="conquistas">${CONQUISTAS.map(c => `<div class="conq ${estado.conquistas[c.id] ? 'ganha' : ''}"><span>${estado.conquistas[c.id] ? c.icone : '🔒'}</span><b>${c.nome}</b><small>${c.desc}</small></div>`).join('')}</div>
    <div class="acoes"><button id="bZerar" style="background:#4a2026">Zerar todo o progresso</button></div></div>`;
  $('#vv').onclick = telaInicio;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { estado.meta = +b.dataset.m; salvar(); telaPerfil(); });
  $('#bZerar').onclick = () => { if (confirm('Apagar XP, lições feitas, sequência e conquistas?')) { localStorage.removeItem(CHAVE); location.reload(); } };
}

// ---- teste de nível: 4 perguntas por etapa (iniciante → avançado); 3 acertos passam de etapa
function perguntasNivel() {
  return CURSO.map(n => {
    const idx = n.licoes.map((l, i) => i).filter(i => !n.licoes[i].passos);
    return [0.1, 0.35, 0.6, 0.85].map(f => itensDe(n, idx[Math.min(idx.length - 1, Math.floor(f * idx.length))])[0]);
  });
}
function aplicarNivel(corteChave) {
  const todas = todosItens().map(it => it.chave);
  const corte = corteChave ? todas.indexOf(corteChave) : todas.length;
  let n = 0;
  todas.slice(0, Math.max(0, corte)).forEach(k => { if (!estado.feitos[k]) { estado.feitos[k] = true; n++; } });
  salvar();
  return n;
}
function telaNivel() {
  const etapas = perguntasNivel();
  let e = 0, q = 0, acertos = 0, primeiraErrada = null, corte = null;
  function fim(titulo, texto) {
    const marcadas = aplicarNivel(corte);
    placar();
    app.innerHTML = `<div class="licao"><h1>${titulo}</h1><div class="caixa">${texto}<p class="legenda">${marcadas} exercício(s) anteriores foram marcados como feitos (sem XP). A trilha já aponta para a lição certa.</p></div><div class="acoes"><button class="principal" id="bIr">Ir para a trilha</button></div></div>`;
    $('#bIr').onclick = telaInicio;
  }
  function etapaFim() {
    const nome = CURSO[e].nome;
    if (acertos >= 3) {
      if (e + 1 < etapas.length) { e++; q = 0; acertos = 0; primeiraErrada = null; return pergunta(); }
      corte = etapas[e][3].chave;
      return fim('🏆 Nível avançado!', 'Você foi bem em todas as etapas. Pode seguir direto para as lições finais.');
    }
    corte = (primeiraErrada || etapas[e][0]).chave;
    fim(`Seu nível: ${nome}`, `Você acertou ${acertos} de 4 na etapa ${nome}. Vamos começar daí.`);
  }
  function pergunta() {
    const it = etapas[e][q], nivel = CURSO[e];
    app.innerHTML = `<div class="licao"><button class="voltar" id="vv">← Sair do teste</button>
      <div class="legenda">🎯 Teste de nível · ${nivel.icone} ${nivel.nome} · pergunta ${q + 1} de 4 · ${NOME_BANCO[it.banco]}</div>
      <div class="caixa pergunta">${it.pergunta}</div>
      <details><summary>Ver as tabelas do banco</summary><div class="tabs">${esquemaHtml(it.banco)}</div></details>
      <textarea id="ed" spellcheck="false" placeholder="Escreva o SQL aqui… (Ctrl+Enter executa)"></textarea>
      <div class="acoes"><button class="azul" id="bRodar">▶ Executar</button><button class="principal" id="bConf">✔ Responder</button><button id="bPula">Não sei →</button></div>
      <div id="msg"></div><div id="res"></div></div>`;
    const ed = $('#ed'), msg = $('#msg'), res = $('#res');
    const rodar = () => { msg.innerHTML = ''; try { res.innerHTML = tabelaHtml(executar(novoBanco(it.banco), ed.value)); } catch (x) { res.innerHTML = ''; msg.innerHTML = `<div class="faixa errado">Erro no SQL: ${esc(x.message || x)}</div>`; } };
    const seguir = ok => {
      if (ok) acertos++; else if (!primeiraErrada) primeiraErrada = it;
      if (++q < 4) pergunta(); else etapaFim();
    };
    editor(ed, rodar);
    $('#vv').onclick = telaInicio;
    $('#bRodar').onclick = rodar;
    $('#bPula').onclick = () => seguir(false);
    $('#bConf').onclick = () => {
      if (!ed.value.trim()) { msg.innerHTML = '<div class="faixa errado">Escreva uma consulta ou toque em "Não sei".</div>'; return; }
      let r; try { r = conferir(it, ed.value); } catch (x) { msg.innerHTML = `<div class="faixa errado">Erro no SQL: ${esc(x.message || x)}</div>`; return; }
      seguir(r.ok);
    };
    ed.focus();
  }
  app.innerHTML = `<div class="licao"><button class="voltar" id="vv">← Voltar</button><h1>🎯 Teste de nível</h1><div class="caixa">São até 12 perguntas, em 3 etapas (iniciante, intermediário, avançado). Em cada etapa, 3 acertos de 4 levam à próxima. No fim, as lições que você já domina ficam marcadas (sem XP) e a trilha mostra por onde continuar.<p class="legenda">Não perde vidas e a resposta é conferida na hora, sem segunda chance.</p></div><div class="acoes"><button class="principal" id="bComeca">Começar</button></div></div>`;
  $('#vv').onclick = telaInicio;
  $('#bComeca').onclick = pergunta;
}


// ---- certificado de conclusão (libera ao terminar todos os níveis)
function certificado() {
  let f = 0, t = 0;
  CURSO.forEach(n => { const [a, b] = progresso(n); f += a; t += b; });
  if (f < t) { alert(`O certificado libera quando você concluir todos os exercícios. Faltam ${t - f} de ${t}.`); return; }
  const nome = (prompt('Nome que vai no certificado:', estado.nomeCert || '') || '').trim();
  if (!nome) return;
  estado.nomeCert = nome; salvar();
  const data = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const niveis = CURSO.map(n => n.nome).join(', ');
  const w = window.open('', '_blank');
  if (!w) { alert('Libere os pop-ups deste site para abrir o certificado.'); return; }
  w.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Certificado - ${esc(nome)}</title>
<style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,serif;background:#fff}
.c{box-sizing:border-box;width:297mm;height:209mm;padding:16mm;border:10px double #1c6b00;margin:auto;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:10px}
h1{font-size:46px;letter-spacing:6px;color:#1c6b00;margin:0}h2{font-size:40px;margin:6px 0;border-bottom:2px solid #58cc02;display:inline-block;align-self:center;padding:0 30px}
p{font-size:19px;margin:4px 40px;color:#222}small{color:#555;font-size:14px}
button{position:fixed;top:10px;right:10px;padding:10px 16px;font-size:15px}@media print{button{display:none}}</style>
<button onclick="print()">🖨 Salvar em PDF / Imprimir</button>
<div class="c"><h1>CERTIFICADO</h1><p>Certificamos que</p><h2>${esc(nome)}</h2>
<p>concluiu o <b>Curso de SQL</b> com ${t} exercícios práticos, passando pelos níveis ${esc(niveis)}: consultas, junções, subconsultas, CTE, funções de janela, índices, transações e modelagem de tabelas.</p>
<p>Pontos de experiência: <b>${estado.xp} XP</b></p><p><small>${data} · Certificado de conclusão do curso, sem valor de certificação oficial.</small></p></div></html>`);
  w.document.close();
}

// ---- modo de teste: /sql/?autoteste roda todas as soluções e mostra o resultado
function autoTeste() {
  let ruim = 0, saida = '<h2>Auto-teste das soluções</h2>';
  const itens = todosItens();
  itens.forEach(it => {
    try {
      const d = novoBanco(it.banco); let r = executar(d, it.solucao); if (it.verificar) r = executar(d, it.verificar);
      if (!r.linhas.length) { ruim++; saida += `<div class="faixa errado">VAZIO: ${esc(it.chave)} / ${esc(it.titulo)}</div>`; }
      const c = conferir(it, it.solucao); if (!c.ok) { ruim++; saida += `<div class="faixa errado">NÃO CONFERE: ${esc(it.chave)} / ${esc(it.titulo)}</div>`; }
    } catch (e) { ruim++; saida += `<div class="faixa errado">ERRO: ${esc(it.chave)} / ${esc(it.titulo)}: ${esc(e.message)}</div>`; }
  });
  app.innerHTML = saida + `<div class="faixa ${ruim ? 'errado' : 'certo'}" id="resultadoTeste">${ruim ? ruim + ' com problema de ' + itens.length : 'Tudo certo: ' + itens.length + ' exercícios.'}</div>`;
}

initSqlJs({ locateFile: f => f }).then(S => {
  SQL = S;
  $('#logo').onclick = e => { e.preventDefault(); telaInicio(); };
  $('#btnPerfil').onclick = telaPerfil;
  $('#vidas').onclick = $('#meta').onclick = telaPerfil;
  setInterval(placar, 30000);
  location.search.includes('autoteste') ? autoTeste() : telaInicio();
}).catch(e => { app.innerHTML = '<div class="faixa errado">Não consegui carregar o SQLite: ' + esc(e) + '</div>'; });
