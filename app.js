/* global pdfjsLib, CURSO, OBRIGATORIAS, VAGAS_OPTATIVAS, OPTATIVAS, IGNORAR */
'use strict';

const BASE = 'https://matrufsc.github.io/data';
const HORAS = ['0730', '0820', '0910', '1010', '1100', '1330', '1420', '1510', '1620', '1710', '1830', '1920', '2020', '2110'];
const DIAS = [2, 3, 4, 5, 6, 7];
const NOME_DIA = { 2: 'Seg', 3: 'Ter', 4: 'Qua', 5: 'Qui', 6: 'Sex', 7: 'Sáb' };
const CORES = ['#2457c5', '#b7791f', '#1f9d55', '#a8327e', '#0e8a94', '#c2452d', '#6b3fa8', '#5b6b1f', '#3d4f8f', '#8a5a2b'];
const CHAVE = 'aulas-ufsc:v1';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- estado ----------
const estado = {
  feitas: new Set(),
  livres: new Set(),
  maxAulas: 20,
  semestre: null,
  excluidas: new Set(),
  turma: {},
};
let ofertas = new Map();
let carregando = false;
let erroDados = null;

function noturno() {
  const s = new Set();
  for (const d of [2, 3, 4, 5, 6]) for (let i = 10; i < 14; i++) s.add(`${d}-${i}`);
  return s;
}
function carregar() {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (!j) { estado.livres = noturno(); return; }
    estado.feitas = new Set(j.feitas || []);
    estado.livres = new Set(j.livres || []);
    estado.maxAulas = j.maxAulas || 20;
    estado.semestre = j.semestre || null;
    estado.excluidas = new Set(j.excluidas || []);
    estado.turma = j.turma || {};
  } catch { estado.livres = noturno(); }
}
function salvar() {
  localStorage.setItem(CHAVE, JSON.stringify({
    feitas: [...estado.feitas], livres: [...estado.livres], maxAulas: estado.maxAulas,
    semestre: estado.semestre, excluidas: [...estado.excluidas], turma: estado.turma,
  }));
}

// ---------- currículo ----------
const CANON = new Map(); // qualquer código (ou equivalente) -> código canônico
for (const d of OBRIGATORIAS) { CANON.set(d.c, d.c); for (const e of d.eq || []) CANON.set(e, d.c); }
const feita = (c) => estado.feitas.has(CANON.get(c) || c);
// cada pré-requisito é um código ou uma lista de alternativas ("A ou B")
const faltam = (d) => (d.pre || []).filter((p) => ![].concat(p).some(feita)).map((p) => [].concat(p).join(' ou '));

function desbloqueia(cod) {
  const vistos = new Set();
  const fila = [cod];
  while (fila.length) {
    const atual = fila.pop();
    for (const d of OBRIGATORIAS) {
      if (!vistos.has(d.c) && !feita(d.c) && (d.pre || []).flat().some((p) => (CANON.get(p) || p) === atual)) {
        vistos.add(d.c); fila.push(d.c);
      }
    }
  }
  return vistos.size;
}
function optativasPendentesHA() {
  const feitasHA = VAGAS_OPTATIVAS.filter((v) => estado.feitas.has(v.c)).reduce((s, v) => s + v.ha, 0);
  return Math.max(0, CURSO.optativasHA - feitasHA);
}

// ---------- dados do MatrUFSC ----------
function lerHorario(txt) {
  const m = /^(\d)\.(\d{4})-(\d+)(?:\s*\/\s*(.*))?$/.exec(txt.trim());
  if (!m) return null;
  const i = HORAS.indexOf(m[2]);
  if (i < 0) return null;
  return { d: +m[1], i, n: +m[3], sala: m[4] || '' };
}
async function buscarSemestres() {
  const r = await fetch(`${BASE}/index.json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).semesters || [];
}
async function buscarOfertas(sem) {
  const r = await fetch(`${BASE}/${sem.slice(0, 4)}/${sem}-${CURSO.campus}.json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  const mapa = new Map();
  for (const [cod, nome, turmas] of j.disciplinas) {
    mapa.set(cod, {
      nome,
      turmas: turmas.map((t) => ({
        cod, id: t[0], ha: t[1], vagas: t[2], ocupadas: t[3], saldo: t[5],
        horarios: (t[7] || []).map(lerHorario).filter(Boolean),
        semHorario: !(t[7] || []).length,
        profs: t[8] || [], curso: t[9], status: t[10] || '',
        nomeCurso: (j.cursos || {})[t[9]] || String(t[9]),
      })),
    });
  }
  return { mapa, extracao: j.data_extracao };
}

// ---------- montagem das candidatas ----------
const celulas = (t) => t.horarios.flatMap((h) => Array.from({ length: h.n }, (_, k) => `${h.d}-${h.i + k}`));
const cabe = (t) => celulas(t).every((k) => estado.livres.has(k));
function textoHorario(t) {
  if (t.semHorario) return 'sem horário fixo';
  return t.horarios.map((h) => `${NOME_DIA[h.d]} ${HORAS[h.i].slice(0, 2)}:${HORAS[h.i].slice(2)} (${h.n} aulas)`).join(' · ');
}
function turmasDe(codigos) {
  const out = [];
  for (const c of codigos) for (const t of (ofertas.get(c) || { turmas: [] }).turmas) {
    if (!/cancelada/i.test(t.status)) out.push(t);
  }
  // turmas do próprio curso primeiro, depois as com mais vagas
  return out.sort((a, b) => (b.curso === CURSO.codigo) - (a.curso === CURSO.codigo) || b.saldo - a.saldo);
}

function analisar() {
  const cand = [];
  const fora = [];
  for (const d of OBRIGATORIAS) {
    if (feita(d.c)) continue;
    const pre = faltam(d);
    const turmas = turmasDe([d.c, ...(d.eq || [])]);
    const item = { ...d, tipo: 'ob', turmas, cabem: turmas.filter(cabe) };
    if (pre.length) fora.push({ ...item, motivo: `Falta pré-requisito: ${pre.join(', ')}`, classe: 'ruim' });
    else if (!turmas.length) fora.push({ ...item, motivo: 'Sem turma ofertada neste semestre', classe: 'atencao' });
    else if (!item.cabem.length) fora.push({ ...item, motivo: `Nenhuma turma cabe nos seus horários (${turmas.map(textoHorario).join(' | ')})`, classe: 'atencao' });
    else {
      item.pontos = 10000 + 600 * desbloqueia(d.c) + (10 - d.f) * 50; // obrigatória sempre pesa mais que optativa
      cand.push(item);
    }
  }

  const optHA = optativasPendentesHA();
  const resumoOpt = { semOferta: 0, semPre: 0, naoCabe: 0 };
  if (optHA > 0) {
    const conhecidas = new Set([...CANON.keys(), ...OPTATIVAS.map((o) => o.c), ...IGNORAR]);
    const pool = OPTATIVAS.map((o) => ({ ...o, oficial: true }));
    for (const [cod, o] of ofertas) {
      if (conhecidas.has(cod)) continue;
      const t = o.turmas.find((x) => x.curso === CURSO.codigo && !/cancelada/i.test(x.status));
      if (t && t.ha > 0) pool.push({ c: cod, n: o.nome, ha: t.ha, oficial: false });
    }
    for (const o of pool) {
      let turmas = turmasDe([o.c]);
      if (!o.oficial) turmas = turmas.filter((t) => t.curso === CURSO.codigo);
      if (!turmas.length) { resumoOpt.semOferta++; continue; }
      if (faltam(o).length) { resumoOpt.semPre++; continue; }
      const cabem = turmas.filter(cabe);
      if (!cabem.length) { resumoOpt.naoCabe++; continue; }
      const doCurso = cabem.some((t) => t.curso === CURSO.codigo);
      cand.push({ ...o, n: (ofertas.get(o.c) || {}).nome || o.n, tipo: 'op', turmas, cabem, pontos: 300 + (doCurso ? 60 : 0) + (cabem[0].saldo > 0 ? 10 : 0) + o.ha / 10 });
    }
  }
  cand.sort((a, b) => b.pontos - a.pontos || a.c.localeCompare(b.c));
  return { cand, fora, optHA, resumoOpt };
}

// Escolhe o conjunto sem conflito de maior pontuação (busca com poda).
function montar(cand, optHA) {
  const itens = cand.filter((c) => !estado.excluidas.has(c.c)).map((c) => {
    let ops = c.cabem;
    const fixa = estado.turma[c.c];
    if (fixa && ops.some((t) => t.id === fixa)) ops = ops.filter((t) => t.id === fixa);
    else {
      const vistos = new Set(); // turmas com o mesmo horário são equivalentes para a busca
      ops = ops.filter((t) => { const k = celulas(t).join(','); if (vistos.has(k)) return false; vistos.add(k); return true; });
    }
    return { c, ops: ops.map((t) => ({ t, cel: celulas(t) })) };
  });
  const resto = new Array(itens.length + 1).fill(0);
  for (let i = itens.length - 1; i >= 0; i--) resto[i] = resto[i + 1] + itens[i].c.pontos;

  let melhor = { pontos: -1, escolha: [] };
  let nos = 0;
  const ocupado = new Set();
  const escolha = [];
  (function ir(i, pontos, aulas, opt) {
    if (pontos > melhor.pontos) melhor = { pontos, escolha: escolha.slice() };
    if (i >= itens.length || pontos + resto[i] <= melhor.pontos || ++nos > 400000) return;
    const { c, ops } = itens[i];
    if (!(c.tipo === 'op' && opt >= optHA)) {
      for (const o of ops) {
        if (aulas + o.cel.length > estado.maxAulas || o.cel.some((k) => ocupado.has(k))) continue;
        o.cel.forEach((k) => ocupado.add(k));
        escolha.push({ c, t: o.t });
        ir(i + 1, pontos + c.pontos, aulas + o.cel.length, opt + (c.tipo === 'op' ? c.ha : 0));
        escolha.pop();
        o.cel.forEach((k) => ocupado.delete(k));
      }
    }
    ir(i + 1, pontos, aulas, opt);
  })(0, 0, 0, 0);
  return melhor.escolha;
}

function porQueNao(c, escolha) {
  const batem = new Set();
  let algumaLivre = false;
  for (const t of c.cabem) {
    const cel = new Set(celulas(t));
    const conf = escolha.filter((e) => celulas(e.t).some((k) => cel.has(k)));
    if (!conf.length) algumaLivre = true;
    conf.forEach((e) => batem.add(e.c.c));
  }
  if (algumaLivre) return 'passaria do máximo de aulas por semana';
  return `bate horário com ${[...batem].join(', ')}`;
}

// ---------- telas ----------
function desenharGrade() {
  const el = $('grade');
  el.innerHTML = '';
  for (let f = 1; f <= 9; f++) {
    const col = document.createElement('div');
    col.className = 'fase';
    col.innerHTML = `<h4>${f}ª fase</h4>`;
    const lista = [...OBRIGATORIAS.filter((d) => d.f === f), ...VAGAS_OPTATIVAS.filter((d) => d.f === f)];
    for (const d of lista) {
      const b = document.createElement('button');
      const opt = d.c.startsWith('OPT');
      b.className = `disc${estado.feitas.has(d.c) ? ' feita' : ''}${opt ? ' opt' : ''}${d.aviso ? ' alerta' : ''}`;
      b.title = [d.aviso, d.pre ? `Pré-requisitos: ${d.pre.map((p) => [].concat(p).join(' ou ')).join(', ')}` : '', `${d.ha} h/a`].filter(Boolean).join('\n');
      b.innerHTML = `<b>${opt ? esc(d.n) : d.c}</b><span>${opt ? `${d.ha} h/a` : esc(d.n)}</span>`;
      b.onclick = () => { estado.feitas.has(d.c) ? estado.feitas.delete(d.c) : estado.feitas.add(d.c); atualizar(); };
      col.appendChild(b);
    }
    el.appendChild(col);
  }
  const feitasOb = OBRIGATORIAS.filter((d) => feita(d.c));
  const haTotal = OBRIGATORIAS.reduce((s, d) => s + d.ha, 0);
  const haFeita = feitasOb.reduce((s, d) => s + d.ha, 0);
  const optFalta = optativasPendentesHA();
  $('resumo').innerHTML = `
    <div><b>${feitasOb.length}/${OBRIGATORIAS.length}</b><span>obrigatórias concluídas</span></div>
    <div><b>${OBRIGATORIAS.length - feitasOb.length}</b><span>obrigatórias pendentes</span></div>
    <div><b>${haTotal - haFeita} h/a</b><span>de obrigatórias a cursar</span></div>
    <div><b>${optFalta} h/a</b><span>de optativas a cursar (de ${CURSO.optativasHA})</span></div>
    <div><b>${CURSO.complementaresHA} h/a</b><span>de atividades complementares (não controladas aqui)</span></div>`;
}

function tabela(celula, dias = DIAS) {
  let h = '<table><thead><tr><th class="hora"></th>' + dias.map((d) => `<th>${NOME_DIA[d]}</th>`).join('') + '</tr></thead><tbody>';
  HORAS.forEach((hr, i) => {
    h += `<tr class="${i === 5 || i === 10 ? 'quebra' : ''}"><th class="hora">${hr.slice(0, 2)}:${hr.slice(2)}</th>`;
    for (const d of dias) h += celula(d, i);
    h += '</tr>';
  });
  return h + '</tbody></table>';
}

function desenharDisp() {
  $('disp').innerHTML = tabela((d, i) => `<td data-k="${d}-${i}" class="${estado.livres.has(`${d}-${i}`) ? 'livre' : ''}"></td>`);
  $('max-aulas').value = estado.maxAulas;
}
function ligarDisp() {
  let modo = null;
  const aplicar = (td) => {
    if (!td || !td.dataset || !td.dataset.k) return;
    modo ? estado.livres.add(td.dataset.k) : estado.livres.delete(td.dataset.k);
    td.classList.toggle('livre', modo);
  };
  $('disp').addEventListener('mousedown', (e) => {
    const td = e.target.closest('td'); if (!td) return;
    e.preventDefault();
    modo = !estado.livres.has(td.dataset.k);
    aplicar(td);
  });
  $('disp').addEventListener('mouseover', (e) => { if (modo !== null) aplicar(e.target.closest('td')); });
  window.addEventListener('mouseup', () => { if (modo !== null) { modo = null; atualizar(); } });
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const p = b.dataset.preset;
    if (p === 'noite') estado.livres = noturno();
    else if (p === 'nada') estado.livres = new Set();
    else { estado.livres = new Set(); for (const d of DIAS) HORAS.forEach((_, i) => estado.livres.add(`${d}-${i}`)); }
    atualizar();
  }));
  $('max-aulas').addEventListener('change', (e) => {
    estado.maxAulas = Math.max(2, Math.min(40, +e.target.value || 20));
    atualizar();
  });
}

function tagsTurma(t) {
  let s = '';
  if (t.curso !== CURSO.codigo) s += `<span class="tag atencao">turma de ${esc(t.nomeCurso)}</span>`;
  if (t.saldo <= 0 && t.vagas > 0) s += '<span class="tag ruim">sem vagas</span>';
  if (t.status) s += `<span class="tag">${esc(t.status)}</span>`;
  return s;
}

function desenharSugestao() {
  const st = $('status');
  if (carregando || erroDados) {
    st.hidden = false;
    st.className = `aviso${erroDados ? ' erro' : ''}`;
    st.textContent = erroDados ? `Não consegui carregar as turmas do MatrUFSC (${erroDados}). Confira sua conexão e recarregue.` : 'Carregando turmas do MatrUFSC…';
    for (const id of ['sug-grade', 'sug-lista', 'candidatas', 'fora']) $(id).innerHTML = '';
    $('sug-total').textContent = '';
    return;
  }
  const { cand, fora, optHA, resumoOpt } = analisar();
  const escolha = montar(cand, optHA);
  const cor = new Map(escolha.map((e, i) => [e.c.c, CORES[i % CORES.length]]));
  const naGrade = new Map();
  for (const e of escolha) for (const k of celulas(e.t)) naGrade.set(k, e);

  const aulas = escolha.reduce((s, e) => s + celulas(e.t).length, 0);
  const ha = escolha.reduce((s, e) => s + e.t.ha, 0);
  $('sug-total').textContent = escolha.length ? `${escolha.length} disciplinas · ${aulas} aulas/semana · ${ha} h/a` : '';

  st.hidden = true;
  if (!escolha.length) {
    st.hidden = false; st.className = 'aviso';
    st.textContent = cand.length ? 'Nenhuma combinação cabe: aumente o máximo de aulas ou reative alguma disciplina.' : 'Não achei nenhuma disciplina pendente que você possa pegar com esses horários. Veja abaixo o motivo de cada uma.';
  }

  const usaSab = [...naGrade.keys()].some((k) => k.startsWith('7-')) || [...estado.livres].some((k) => k.startsWith('7-'));
  $('sug-grade').innerHTML = tabela((d, i) => {
    const e = naGrade.get(`${d}-${i}`);
    if (e) return `<td class="aula" style="background:${cor.get(e.c.c)}" title="${esc(e.c.n)}">${e.c.c}</td>`;
    return `<td class="${estado.livres.has(`${d}-${i}`) ? '' : 'fora'}"></td>`;
  }, usaSab ? DIAS : DIAS.slice(0, 5));

  $('sug-lista').innerHTML = escolha.map((e) => `
    <div class="item" style="border-left-color:${cor.get(e.c.c)}">
      <button class="fechar" data-remover="${e.c.c}" title="Tirar ${e.c.c} da grade" aria-label="Tirar ${e.c.c} da grade">×</button>
      <div class="tit">${e.t.cod} · ${esc(e.c.n)}</div>
      <div class="det"><span class="tag ${e.c.tipo}">${e.c.tipo === 'ob' ? `obrigatória · ${e.c.f}ª fase` : 'optativa'}</span>${tagsTurma(e.t)}</div>
      <div class="det">Turma ${esc(e.t.id)} · ${textoHorario(e.t)} · ${e.t.ha} h/a</div>
      <div class="det">${esc(e.t.profs.join(', ') || 'Professor a definir')} · ${e.t.saldo} de ${e.t.vagas} vagas livres</div>
    </div>`).join('');

  const escolhidas = new Map(escolha.map((e) => [e.c.c, e.t]));
  $('candidatas').innerHTML = !cand.length ? '<p class="mudo">Nada por aqui.</p>' : `
    <table class="lista"><thead><tr><th></th><th>Disciplina</th><th>Tipo</th><th>Turma</th><th>Situação</th></tr></thead><tbody>
    ${cand.map((c) => {
      const t = escolhidas.get(c.c);
      const exc = estado.excluidas.has(c.c);
      const situacao = t ? '<span class="tag ob">na sugestão</span>' : exc ? '<span class="tag">você removeu · marque para voltar</span>'
        : c.tipo === 'op' && optHA <= escolha.filter((e) => e.c.tipo === 'op').reduce((s, e) => s + e.c.ha, 0) ? '<span class="tag">optativas já cobertas</span>'
        : `<span class="tag atencao">${esc(porQueNao(c, escolha))}</span>`;
      const ops = c.cabem.map((x) => `<option value="${esc(x.id)}" ${estado.turma[c.c] === x.id ? 'selected' : ''}>${x.cod !== c.c ? x.cod + ' ' : ''}${esc(x.id)} · ${textoHorario(x)} · ${x.saldo} vagas${x.curso !== CURSO.codigo ? ' · outro curso' : ''}</option>`).join('');
      return `<tr class="${t ? '' : 'fora-da-sug'}">
        <td><input type="checkbox" data-inc="${c.c}" ${exc ? '' : 'checked'} aria-label="Considerar ${c.c}"></td>
        <td><span class="cod">${c.c}</span> ${esc(c.n)}${c.tipo === 'op' && !c.oficial ? ' <span class="tag atencao">fora do rol oficial: confira pré-requisitos</span>' : ''}</td>
        <td><span class="tag ${c.tipo}">${c.tipo === 'ob' ? `${c.f}ª fase` : 'optativa'}</span> ${c.ha} h/a</td>
        <td><select data-turma="${c.c}"><option value="">automática</option>${ops}</select></td>
        <td>${situacao}</td></tr>`;
    }).join('')}</tbody></table>`;

  let foraHtml = fora.length ? `<table class="lista"><tbody>${fora.map((d) => `<tr>
      <td><span class="cod">${d.c}</span> ${esc(d.n)}</td><td><span class="tag ob">${d.f}ª fase</span></td>
      <td><span class="tag ${d.classe}">${esc(d.motivo)}</span></td></tr>`).join('')}</tbody></table>` : '<p class="mudo">Nenhuma obrigatória pendente fica de fora.</p>';
  if (optHA > 0) {
    foraHtml += `<p class="mudo">Optativas não listadas: ${resumoOpt.semOferta} sem oferta no semestre, ${resumoOpt.semPre} com pré-requisito pendente, ${resumoOpt.naoCabe} fora dos seus horários.</p>`;
  }
  $('fora').innerHTML = foraHtml;
}

function atualizar() {
  salvar();
  desenharGrade();
  desenharDisp();
  desenharSugestao();
}

// ---------- importação do fluxograma ----------
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
function nomeCor([r, g, b]) {
  const [h, s, l] = hsl(r, g, b);
  if (s < 0.25 || l > 0.93) return l > 0.8 ? 'sem cor' : 'cinza';
  if (h >= 80 && h <= 165) return 'verde';
  if (h < 20 || h >= 330) return 'vermelho';
  if (h < 45) return 'laranja';
  if (h < 80) return 'amarelo';
  if (h < 260) return 'azul';
  return 'roxo';
}
// Cor de fundo predominante atrás de um texto (a moda dos pixels, ignorando a tinta do texto).
function corDeFundo(ctx, x, y, w, h) {
  x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y));
  w = Math.max(1, Math.min(ctx.canvas.width - x, Math.ceil(w)));
  h = Math.max(1, Math.min(ctx.canvas.height - y, Math.ceil(h)));
  const px = ctx.getImageData(x, y, w, h).data;
  const cont = new Map();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i] + px[i + 1] + px[i + 2] < 150) continue; // texto preto
    const k = (px[i] >> 3) << 10 | (px[i + 1] >> 3) << 5 | (px[i + 2] >> 3);
    const e = cont.get(k) || { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += px[i]; e.g += px[i + 1]; e.b += px[i + 2];
    cont.set(k, e);
  }
  let top = null;
  for (const e of cont.values()) if (!top || e.n > top.n) top = e;
  return top ? [top.r / top.n, top.g / top.n, top.b / top.n] : [255, 255, 255];
}
const ROMANOS = { I: 'OPT1', II: 'OPT2', III: 'OPT3', IV: 'OPT4', V: 'OPT5' };

async function importarPDF(arquivo) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: await arquivo.arrayBuffer() }).promise;
  const achadas = new Map(); // código -> nome da cor
  for (let p = 1; p <= pdf.numPages; p++) {
    const pagina = await pdf.getPage(p);
    const base = pagina.getViewport({ scale: 1 });
    const vp = pagina.getViewport({ scale: Math.min(3, 3200 / base.width) });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await pagina.render({ canvasContext: ctx, viewport: vp }).promise;
    const texto = await pagina.getTextContent();
    for (const it of texto.items) {
      const s = it.str.trim();
      let cod = null;
      const m = /^([A-Z]{3}\d{4})\b/.exec(s);
      if (m && CANON.has(m[1])) cod = CANON.get(m[1]);
      const o = /^Optativa\s+(I{1,3}|IV|V)$/i.exec(s);
      if (o) cod = ROMANOS[o[1].toUpperCase()];
      if (!cod || achadas.get(cod) === 'verde') continue;
      const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
      const alt = Math.max(6, Math.hypot(it.transform[2], it.transform[3]) * vp.scale);
      const larg = Math.max(alt, it.width * vp.scale);
      achadas.set(cod, nomeCor(corDeFundo(ctx, x - alt * 0.3, y - alt * 1.2, larg + alt * 0.6, alt * 1.6)));
    }
  }
  return achadas;
}

function aoImportar(e) {
  const arq = e.target.files[0];
  e.target.value = '';
  if (arq) importarArquivo(arq);
}
function ligarArrastar() {
  const zona = $('zona');
  let dentro = 0;
  const temArquivo = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragenter', (e) => { if (!temArquivo(e)) return; e.preventDefault(); dentro++; zona.classList.add('ativa'); });
  window.addEventListener('dragover', (e) => { if (temArquivo(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', (e) => { if (!temArquivo(e)) return; if (--dentro <= 0) { dentro = 0; zona.classList.remove('ativa'); } });
  window.addEventListener('drop', (e) => {
    if (!temArquivo(e)) return;
    e.preventDefault();
    dentro = 0; zona.classList.remove('ativa');
    const arq = e.dataTransfer.files[0];
    if (!arq) return;
    $('sec-progresso').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (arq.type !== 'application/pdf' && !/\.pdf$/i.test(arq.name)) {
      const msg = $('import-msg');
      msg.hidden = false; msg.className = 'aviso erro';
      msg.textContent = `"${arq.name}" não é um PDF. Exporte o fluxograma como PDF e solte aqui.`;
      return;
    }
    importarArquivo(arq);
  });
}
async function importarArquivo(arq) {
  const msg = $('import-msg');
  msg.hidden = false; msg.className = 'aviso'; msg.textContent = 'Lendo o fluxograma…';
  try {
    const achadas = await importarPDF(arq);
    if (!achadas.size) throw new Error('não encontrei nenhum código de disciplina. O PDF precisa ser exportado do fluxograma (com texto), não uma foto.');
    estado.feitas = new Set([...achadas].filter(([, c]) => c === 'verde').map(([k]) => k));
    const nome = (c) => (VAGAS_OPTATIVAS.find((v) => v.c === c) || {}).n || c;
    const outras = [...achadas].filter(([, c]) => c !== 'verde').map(([k, c]) => `${nome(k)} (${c})`);
    const ausentes = OBRIGATORIAS.filter((d) => !achadas.has(d.c)).map((d) => d.c);
    msg.className = 'aviso ok';
    msg.innerHTML = `<b>${estado.feitas.size} caixas verdes</b> marcadas como concluídas, de ${achadas.size} encontradas.`
      + (outras.length ? `<br>Ficaram como pendentes: ${esc(outras.join(', '))}. Se alguma delas você está cursando agora e vai passar, clique nela abaixo para marcar.` : '')
      + (ausentes.length ? `<br>Não estão no fluxograma: ${esc(ausentes.join(', '))}.` : '');
    atualizar();
  } catch (err) {
    msg.className = 'aviso erro';
    msg.textContent = `Não deu para importar: ${err.message}`;
  }
}

// ---------- início ----------
async function trocarSemestre(sem) {
  estado.semestre = sem; carregando = true; erroDados = null;
  desenharSugestao();
  try {
    const { mapa, extracao } = await buscarOfertas(sem);
    ofertas = mapa;
    $('extracao').textContent = `dados de ${extracao}`;
  } catch (err) { erroDados = err.message; ofertas = new Map(); }
  carregando = false;
  atualizar();
}

async function iniciar() {
  carregar();
  ligarDisp();
  $('arquivo').addEventListener('change', aoImportar);
  ligarArrastar();
  $('limpar').addEventListener('click', () => { estado.feitas = new Set(); $('import-msg').hidden = true; atualizar(); });
  $('candidatas').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.inc) t.checked ? estado.excluidas.delete(t.dataset.inc) : estado.excluidas.add(t.dataset.inc);
    if (t.dataset.turma) { if (t.value) estado.turma[t.dataset.turma] = t.value; else delete estado.turma[t.dataset.turma]; }
    atualizar();
  });
  $('sug-lista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remover]');
    if (!b) return;
    estado.excluidas.add(b.dataset.remover);
    atualizar();
  });
  $('semestre').addEventListener('change', (e) => trocarSemestre(e.target.value));
  carregando = true;
  desenharGrade(); desenharDisp(); desenharSugestao();
  try {
    const sems = await buscarSemestres();
    if (!sems.length) throw new Error('lista de semestres vazia');
    if (!sems.includes(estado.semestre)) estado.semestre = sems[0];
    $('semestre').innerHTML = sems.map((s) => `<option value="${s}" ${s === estado.semestre ? 'selected' : ''}>${s.slice(0, 4)}.${s.slice(4)}</option>`).join('');
    await trocarSemestre(estado.semestre);
  } catch (err) { carregando = false; erroDados = err.message; desenharSugestao(); }
}
iniciar();
