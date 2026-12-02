"use strict";
/* global B, TOPICS */
/* eslint-disable no-unused-vars */
/* APROVA CONTAGEM 2027 — lógica principal (JS puro) */
const $ = (s) => document.querySelector(s);
const MAT = {
  pt: { n: "Português", w: 2, k: 10 },
  rl: { n: "Raciocínio Lógico", w: 2, k: 5 },
  in: { n: "Informática", w: 1, k: 5 },
  cg: { n: "Conhec. Gerais de Contagem", w: 1, k: 5 },
  es: { n: "Conhec. Específicos", w: 3, k: 20 },
};
const DAILY = { pt: 2, rl: 1, in: 1, cg: 1, es: 5 },
  INT = [1, 3, 7, 15, 30];
const ymd = (d) =>
  d.getFullYear() +
  "-" +
  String(d.getMonth() + 1).padStart(2, "0") +
  "-" +
  String(d.getDate()).padStart(2, "0");
const today = () => ymd(new Date());
const addDays = (s, n) => {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const shuf = (a) =>
  a
    .map((x) => [Math.random(), x])
    .sort((p, q) => p[0] - q[0])
    .map((p) => p[1]);
const Q = (id) => B.find((q) => q.id === id),
  L = "ABCDE";

/* ---------- Armazenamento (localStorage) ---------- */
/* ---------- Login (apenas no navegador: não é segurança real) ---------- */
const USERS = { leandro: "123", "ana julia": "123", joao: "123" };
const SESSION = localStorage.getItem("aprova_sessao");
const LOGGED = Object.prototype.hasOwnProperty.call(USERS, SESSION);
const KEY = "aprova2027:" + SESSION; // cada usuário tem seus próprios dados
let DB = (() => {
  try {
    return Object.assign(
      {
        hist: [],
        log: [],
        ans: {},
        fav: [],
        days: [],
        sched: {},
        topics: {},
        cfg: { exam: "", dur: 180 },
        sim: null,
      },
      JSON.parse(localStorage.getItem(KEY)),
    );
  } catch {
    return {
      hist: [],
      log: [],
      ans: {},
      fav: [],
      days: [],
      sched: {},
      topics: {},
      cfg: { exam: "", dur: 180 },
      sim: null,
    };
  }
})();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(DB));
  } catch {
    alert("Não foi possível salvar no navegador.");
  }
};
const markDay = () => {
  if (!DB.days.includes(today())) DB.days.push(today());
};

/* Registra resposta; controla revisão espaçada (1,3,7,15,30 dias) */
function record(q, ok) {
  DB.log.push({ d: today(), m: q.m, a: q.a, ok, id: q.id });
  markDay();
  let a = DB.ans[q.id];
  if (!ok) DB.ans[q.id] = { wrong: true, box: 0, next: addDays(today(), INT[0]) };
  else if (a && a.wrong) {
    a.box++;
    if (a.box >= INT.length) a.wrong = false;
    else a.next = addDays(today(), INT[a.box]);
  }
  save();
}
/* ---------- Componentes ---------- */
function qCard(q, sel) {
  const done = sel != null;
  return `<div class="card" id="c${q.id}"><div class="row sp"><div class="row"><span class="tag m-${q.m}">${MAT[q.m].n}</span><span class="tag">${q.a}</span><span class="tag d-${q.d}">${{ f: "fácil", m: "média", d: "difícil" }[q.d]}</span></div>
  <button class="btn alt" onclick="fav('${q.id}')">${DB.fav.includes(q.id) ? "★ Favorita" : "☆ Favoritar"}</button></div>
  <p>${q.q}</p>${q.alt.map((t, i) => `<button class="alt-opt ${done ? (i === q.c ? "ok" : i === sel ? "no" : "") : ""}" ${done ? "disabled" : ""} onclick="answer('${q.id}',${i})"><span class="ltr">${L[i]}</span><span>${t}</span></button>`).join("")}
  ${done ? `<div class="exp"><b>${sel === q.c ? "Correto!" : "Errado — gabarito " + L[q.c]}.</b> ${q.e}</div>` : ""}</div>`;
}
function answer(id, i) {
  const q = Q(id);
  record(q, i === q.c);
  $("#c" + id).outerHTML = qCard(q, i);
}
function fav(id) {
  DB.fav = DB.fav.includes(id) ? DB.fav.filter((x) => x !== id) : [...DB.fav, id];
  save();
  const c = $("#c" + id);
  if (c)
    c.querySelector(".btn.alt").textContent = DB.fav.includes(id) ? "★ Favorita" : "☆ Favoritar";
}
function chart(el, labels, vals, max = 100) {
  try {
    const c = $(el),
      r = devicePixelRatio || 1,
      W = c.clientWidth,
      H = c.clientHeight;
    c.width = W * r;
    c.height = H * r;
    const x = c.getContext("2d");
    x.scale(r, r);
    const bw = W / labels.length;
    x.font = "12px system-ui";
    x.textAlign = "center";
    vals.forEach((v, i) => {
      const h = ((H - 40) * (v || 0)) / max;
      x.fillStyle = v >= 70 ? "#7dc4a5" : v >= 50 ? "#7aaedb" : "#d98c8c";
      x.fillRect(i * bw + bw * 0.2, H - 24 - h, bw * 0.6, h);
      x.fillStyle = "#d3d9e0";
      x.fillText(v == null ? "–" : Math.round(v) + "%", i * bw + bw / 2, H - 28 - h);
      x.fillStyle = "#98a2b0";
      x.fillText(labels[i].slice(0, 14), i * bw + bw / 2, H - 6);
    });
  } catch {
    /* gráfico é opcional */
  }
}
/* ---------- Estatísticas ---------- */
const pct = (a, b) => (b ? (a / b) * 100 : null);
function stats() {
  const L2 = DB.log,
    ok = L2.filter((l) => l.ok).length;
  const by = {};
  Object.keys(MAT).forEach((m) => {
    const s = L2.filter((l) => l.m === m);
    by[m] = pct(s.filter((l) => l.ok).length, s.length);
  });
  const topics = {};
  L2.filter((l) => !l.ok).forEach((l) => (topics[l.a] = (topics[l.a] || 0) + 1));
  const wk = [...Array(7)].map((_, i) => {
    const d = addDays(today(), i - 6),
      s = L2.filter((l) => l.d === d);
    return { d: d.slice(5), v: pct(s.filter((l) => l.ok).length, s.length) };
  });
  let streak = 0;
  for (let d = today(); DB.days.includes(d); d = addDays(d, -1)) streak++;
  if (!streak) {
    for (let d = addDays(today(), -1); DB.days.includes(d); d = addDays(d, -1)) streak++;
  }
  return {
    tot: L2.length,
    ok,
    err: L2.length - ok,
    perc: pct(ok, L2.length),
    by,
    topics,
    wk,
    streak,
    best: Math.max(0, ...DB.hist.map((h) => h.score)),
  };
}
/* ---------- Páginas ---------- */
const PAGES = {
  dash,
  estudar,
  questoes,
  diario,
  completo,
  revisoes,
  favoritos,
  estat,
  cron,
  ranking,
  config,
};
const ICONS = {
  dash: "🏠",
  estudar: "📖",
  questoes: "❓",
  diario: "⚡",
  completo: "📝",
  revisoes: "🔁",
  favoritos: "⭐",
  estat: "📊",
  cron: "🗓️",
  ranking: "🏆",
  config: "⚙️",
};
const NAMES = {
  dash: "Dashboard",
  estudar: "Estudar",
  questoes: "Questões",
  diario: "Simulado diário",
  completo: "Simulado completo",
  revisoes: "Minhas revisões",
  favoritos: "Favoritos",
  estat: "Estatísticas",
  cron: "Cronograma",
  ranking: "Ranking",
  config: "Configurações",
};
let timer = null,
  cur = "dash";
function go(p) {
  clearInterval(timer);
  cur = p;
  $("#nav").classList.remove("open");
  $("#links").innerHTML =
    Object.keys(NAMES)
      .map(
        (k) =>
          `<button type="button" class="${k === p ? "on" : ""}" onclick="go('${k}')"><i>${ICONS[k]}</i>${NAMES[k]}</button>`,
      )
      .join("") + `<button type="button" onclick="logout()">Sair (${SESSION})</button>`;
  $("#view").innerHTML = `<h2>${NAMES[p]}</h2>`;
  $("#links").insertAdjacentHTML(
    "afterbegin",
    `<div class="user"><span class="av">${nome(SESSION)[0]}</span><div><b>${nome(SESSION)}</b><small>🔥 ${stats().streak} dia(s) seguidos</small></div></div>`,
  );
  PAGES[p]();
  scrollTo(0, 0);
}
const V = (h) => $("#view").insertAdjacentHTML("beforeend", h);
const fmt = (v) => (v == null ? "–" : Math.round(v) + "%");

function statGrid(s) {
  return `<div class="grid">${[
    ["Simulados", DB.hist.length],
    ["Questões", s.tot],
    ["Acertos", s.ok],
    ["Erros", s.err],
    ["Aproveitamento", fmt(s.perc)],
    ["Melhor nota", s.best.toFixed(1) + " pts"],
    ["Dias seguidos", s.streak],
  ]
    .map((x) => `<div class="card stat"><b>${x[1]}</b><span>${x[0]}</span></div>`)
    .join("")}</div>`;
}
function dash() {
  const s = stats();
  V(
    hero(s) +
      statGrid(s) +
      `<div class="card"><h3>Evolução da semana</h3><canvas id="cw"></canvas></div>
 <div class="card"><h3>Desempenho por disciplina</h3><canvas id="cm"></canvas></div>${rank(s)}
 <div class="row"><button class="btn" onclick="go('diario')">Fazer simulado do dia</button><button class="btn alt" onclick="go('revisoes')">Revisões pendentes: ${dueList().length}</button></div>`,
  );
  chart(
    "#cw",
    s.wk.map((x) => x.d),
    s.wk.map((x) => x.v),
  );
  chart(
    "#cm",
    Object.keys(MAT).map((m) => MAT[m].n),
    Object.values(s.by),
  );
}
/* Cartão de boas-vindas com meta diária (inspirado em apps de estudo gamificados) */
function hero(s) {
  const hoje = DB.log.filter((l) => l.d === today()).length,
    meta = 10,
    p = Math.min(100, (hoje / meta) * 100);
  return `<div class="hero card"><div class="ring" style="--p:${p}"><b>${hoje}</b><small>/${meta}</small></div>
    <div><h3>Olá, ${nome(SESSION)}!</h3>
    <p class="mut">Meta de hoje: ${meta} questões. ${hoje >= meta ? "Meta batida! 🎉" : "Faltam " + (meta - hoje) + "."} Sequência: ${s.streak} dia(s) 🔥</p>
    <div class="row"><button class="btn" onclick="go('diario')">Continuar estudando</button>
    <button class="btn alt" onclick="go('revisoes')">Revisões: ${dueList().length}</button></div></div></div>`;
}
/* Barra de progresso dos tópicos estudados por matéria */
function prog(m) {
  const n = TOPICS[m].length,
    d = TOPICS[m].filter((t) => DB.topics[m + t]).length;
  return `<div class="bar"><i style="width:${(d / n) * 100}%"></i></div><p class="mut">${d} de ${n} tópicos estudados</p>`;
}
function rank(s) {
  const e = Object.entries(s.by)
    .filter((x) => x[1] != null)
    .sort((a, b) => b[1] - a[1]);
  if (!e.length)
    return `<div class="card mut">Responda questões para ver seus pontos fortes e fracos.</div>`;
  return `<div class="card"><b>Melhor desempenho:</b> ${MAT[e[0][0]].n} (${fmt(e[0][1])})<br><b>Precisa de atenção:</b> ${MAT[e.at(-1)[0]].n} (${fmt(e.at(-1)[1])})</div>`;
}
function estat() {
  const s = stats();
  V(
    statGrid(s) +
      `<div class="card"><h3>Desempenho por disciplina</h3><canvas id="cm"></canvas></div>${rank(s)}<div class="card"><h3>Assuntos com mais erros</h3>${
        Object.entries(s.topics)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([t, n]) => `<div class="row sp"><span>${t}</span><b>${n}</b></div>`)
          .join("") || '<span class="mut">Nenhum erro registrado.</span>'
      }</div>`,
  );
  chart(
    "#cm",
    Object.keys(MAT).map((m) => MAT[m].n),
    Object.values(s.by),
  );
}
function estudar() {
  V(
    Object.keys(MAT)
      .map(
        (
          m,
        ) => `<div class="card"><div class="row sp"><h3>${MAT[m].n} <span class="tag">peso ${MAT[m].w}</span></h3><button class="btn b" onclick="qf='${m}';go('questoes')">Praticar</button></div>${prog(m)}
 ${TOPICS[m].map((t) => `<label class="chk"><input type="checkbox" ${DB.topics[m + t] ? "checked" : ""} onchange="DB.topics['${m + t}']=this.checked;save()"> ${t}</label>`).join("")}</div>`,
      )
      .join(""),
  );
}
let qf = "";
function questoes() {
  V(`<div class="row"><select id="fm"><option value="">Todas as disciplinas</option>${Object.keys(
    MAT,
  )
    .map((m) => `<option value="${m}" ${qf === m ? "selected" : ""}>${MAT[m].n}</option>`)
    .join("")}</select>
 <select id="fd"><option value="">Qualquer nível</option><option value="f">Fácil</option><option value="m">Média</option><option value="d">Difícil</option></select><span class="mut" id="fc"></span></div><div id="ql"></div>`);
  const draw = () => {
    const l = B.filter(
      (q) =>
        (!$("#fm").value || q.m === $("#fm").value) && (!$("#fd").value || q.d === $("#fd").value),
    );
    $("#fc").textContent = l.length + " questões";
    $("#ql").innerHTML = l.map((q) => qCard(q)).join("");
  };
  $("#fm").onchange = $("#fd").onchange = draw;
  draw();
}
const dueList = () =>
  Object.keys(DB.ans).filter((id) => DB.ans[id].wrong && DB.ans[id].next <= today() && Q(id));
function revisoes() {
  const all = Object.keys(DB.ans).filter((id) => DB.ans[id].wrong && Q(id)),
    due = dueList();
  V(
    `<p class="mut">${due.length} para revisar hoje · ${all.length} no total. Acertar avança: 1 → 3 → 7 → 15 → 30 dias.</p>` +
      (all.length
        ? `<h3>Para hoje</h3>${due.map((id) => qCard(Q(id))).join("") || '<p class="mut">Nada vencido hoje.</p>'}<h3>Agendadas</h3>${all
            .filter((i) => !due.includes(i))
            .map(
              (id) =>
                `<div class="card row sp"><span>${Q(id).a}: ${Q(id).q.slice(0, 70)}…</span><span class="tag">revisar em ${DB.ans[id].next}</span></div>`,
            )
            .join("")}`
        : '<div class="card">Suas questões erradas aparecem aqui automaticamente.</div>'),
  );
}
function favoritos() {
  V(
    DB.fav.length
      ? DB.fav.map((id) => qCard(Q(id))).join("")
      : '<div class="card">Toque em “Favoritar” em qualquer questão para salvá-la aqui.</div>',
  );
}

/* ---------- Simulados ---------- */
function pick(spec) {
  let ids = [];
  for (const m in spec)
    ids.push(
      ...shuf(B.filter((q) => q.m === m))
        .slice(0, spec[m])
        .map((q) => q.id),
    );
  return ids;
}
function diario() {
  const s = DB.sim;
  if (s && s.type === "daily" && s.date === today()) return s.done ? result(s) : runSim();
  if (s && !s.done && s.type === "full")
    return V(
      '<div class="card">Você tem um simulado completo em andamento. Termine-o antes.<br><br><button class="btn" onclick="go(\'completo\')">Continuar</button></div>',
    );
  V(
    `<div class="card"><p>10 questões: 2 Português, 1 Raciocínio, 1 Informática, 1 Contagem, 5 Específicos. Um novo simulado por dia.</p><button class="btn" onclick="newSim('daily')">Iniciar simulado de hoje</button></div>`,
  );
}
function completo() {
  const s = DB.sim;
  if (s && s.type === "full") return s.done ? result(s) : runSim();
  if (s && !s.done)
    return V(
      '<div class="card">Termine antes o simulado diário em andamento.<br><br><button class="btn" onclick="go(\'diario\')">Continuar</button></div>',
    );
  const sp = {};
  Object.keys(MAT).forEach((m) => (sp[m] = Math.min(MAT[m].k, B.filter((q) => q.m === m).length)));
  V(`<div class="card"><p>Prova de 45 questões (pesos 2·2·1·1·3 = 100 pontos). O banco atual tem ${Object.keys(
    sp,
  )
    .map((m) => sp[m])
    .reduce((a, b) => a + b)} questões utilizáveis: a nota é proporcional ao edital.</p>
 <label>Duração (min): <input id="dur" type="number" min="10" value="${DB.cfg.dur}"></label><br><br><button class="btn" onclick="DB.cfg.dur=+$('#dur').value||180;newSim('full')">Iniciar prova</button></div>`);
}
function newSim(type) {
  const spec =
    type === "daily" ? DAILY : Object.fromEntries(Object.keys(MAT).map((m) => [m, MAT[m].k]));
  DB.sim = {
    type,
    date: today(),
    ids: pick(spec),
    sel: {},
    i: 0,
    start: Date.now(),
    dur: DB.cfg.dur * 60,
    done: false,
  };
  save();
  go(type === "daily" ? "diario" : "completo");
}
function runSim() {
  const s = DB.sim,
    q = Q(s.ids[s.i]),
    n = s.ids.length;
  V(`<div class="row sp"><b>Questão ${s.i + 1} de ${n}</b>${s.type === "full" ? '<b id="tm"></b>' : ""}</div><div class="bar"><i style="width:${(Object.keys(s.sel).length / n) * 100}%"></i></div>
 <div class="card"><span class="tag">${MAT[q.m].n}</span><p>${q.q}</p>${q.alt.map((t, i) => `<button class="alt-opt ${s.sel[q.id] === i ? "sel" : ""}" onclick="selAlt(${i})"><span class="ltr">${L[i]}</span><span>${t}</span></button>`).join("")}
 <button class="btn alt" onclick="selAlt(null)">Deixar em branco</button></div>
 <div class="row sp"><button class="btn alt" ${s.i ? "" : "disabled"} onclick="DB.sim.i--;save();go(cur)">← Anterior</button>
 <button class="btn alt" onclick="finish()">Finalizar</button><button class="btn" ${s.i < n - 1 ? "" : "disabled"} onclick="DB.sim.i++;save();go(cur)">Próxima →</button></div>
 <p class="mut">Respondidas: ${Object.keys(s.sel).length}/${n}. O progresso é salvo automaticamente.</p>`);
  if (s.type === "full") {
    const t = () => {
      const r = s.dur - Math.floor((Date.now() - s.start) / 1000);
      if (r <= 0) {
        clearInterval(timer);
        return finish(true);
      }
      $("#tm").textContent =
        String(Math.floor(r / 60)).padStart(2, "0") + ":" + String(r % 60).padStart(2, "0");
    };
    t();
    timer = setInterval(t, 1000);
  }
}
function selAlt(i) {
  const s = DB.sim,
    id = s.ids[s.i];
  if (i == null) delete s.sel[id];
  else s.sel[id] = i;
  save();
  go(cur);
}
function finish(auto) {
  const s = DB.sim;
  if (!auto && !confirm("Finalizar e corrigir agora?")) return;
  clearInterval(timer);
  let ok = 0,
    err = 0,
    bl = 0,
    score = 0;
  const by = {};
  s.ids.forEach((id) => {
    const q = Q(id),
      r = (by[q.m] = by[q.m] || { a: 0, t: 0 });
    r.t++;
    if (s.sel[id] == null) bl++;
    else {
      const c = s.sel[id] === q.c;
      record(q, c);
      c ? (ok++, r.a++) : err++;
    }
  });
  // Pontuação estimada: acerto proporcional por matéria × peso × nº de questões do edital
  Object.keys(by).forEach((m) => {
    score += (by[m].a / by[m].t) * MAT[m].w * MAT[m].k;
  });
  s.done = true;
  s.res = { ok, err, bl, score, by };
  DB.hist.push({ date: today(), type: s.type, score });
  save();
  go(cur);
}
function result(s) {
  const r = s.res,
    n = s.ids.length;
  V(`<div class="grid"><div class="card stat"><b>${r.ok}</b><span>Acertos</span></div><div class="card stat"><b>${r.err}</b><span>Erros</span></div><div class="card stat"><b>${r.bl}</b><span>Em branco</span></div><div class="card stat"><b>${fmt((r.ok / n) * 100)}</b><span>Aproveitamento</span></div><div class="card stat"><b>${r.score.toFixed(1)}</b><span>Pontuação estimada (de 100)</span></div></div>
 <div class="card"><h3>Por matéria</h3>${Object.keys(r.by)
   .map((m) => `<div class="row sp"><span>${MAT[m].n}</span><b>${r.by[m].a}/${r.by[m].t}</b></div>`)
   .join("")}</div>
 <h3>Gabarito e explicações</h3>${s.ids.map((id) => qCard(Q(id), s.sel[id] != null ? s.sel[id] : -1)).join("")}
 <button class="btn" onclick="DB.sim=null;save();go('${s.type === "daily" ? "diario" : "completo"}')">${s.type === "daily" ? "Voltar" : "Novo simulado"}</button>`);
}

/* ---------- Cronograma ---------- */
function cron() {
  const cyc = ["es", "pt", "es", "rl", "es", "in", "pt", "es", "cg", "rl"];
  let end = DB.cfg.exam ? DB.cfg.exam : addDays(today(), 13);
  const days = [];
  for (let d = today(), i = 0; d <= end && i < 30; d = addDays(d, 1), i++) days.push([d, i]);
  V(
    `<p class="mut">${DB.cfg.exam ? "Prova em " + DB.cfg.exam + ". Mostrando os próximos 30 dias." : "Defina a data da prova em Configurações. Mostrando 14 dias."} Foco nos Específicos (peso 3).</p>` +
      days
        .map(([d, i]) => {
          const m = cyc[i % cyc.length],
            t = TOPICS[m][Math.floor((i / cyc.length) * 2 + i) % TOPICS[m].length];
          const tasks = [
            `Estudar ${MAT[m].n}: ${t}`,
            `Resolver 10 questões de ${MAT[m].n}`,
            "Fazer as revisões do dia",
            "Simulado diário (10 questões)",
          ];
          return `<div class="card"><b>${d}</b>${tasks.map((x, k) => `<label class="chk"><input type="checkbox" ${DB.sched[d + k] ? "checked" : ""} onchange="DB.sched['${d + k}']=this.checked;if(this.checked)markDay();save()"> ${x}</label>`).join("")}</div>`;
        })
        .join(""),
  );
}

/* ---------- Configurações e backup ---------- */
function config() {
  V(`<div class="card"><label>Data da prova: <input type="date" id="ex" value="${DB.cfg.exam}"></label> <label>Duração padrão (min): <input type="number" id="du" value="${DB.cfg.dur}"></label> <button class="btn" onclick="DB.cfg.exam=$('#ex').value;DB.cfg.dur=+$('#du').value||180;save();alert('Salvo')">Salvar</button></div>
 <div class="card"><h3>Backup</h3><div class="row"><button class="btn b" onclick="exp()">Exportar JSON</button><input type="file" id="im" accept=".json" onchange="imp(this.files[0])"></div></div>
 <div class="card"><button class="btn alt" onclick="if(confirm('Apagar TODOS os dados?')){localStorage.removeItem(KEY);location.reload()}">Apagar tudo</button></div>`);
}
function exp() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(DB)], { type: "application/json" }));
  a.download = "aprova-backup-" + today() + ".json";
  a.click();
}
function imp(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d.hist || !d.log) throw 0;
      DB = Object.assign(DB, d);
      save();
      alert("Backup importado");
      go("dash");
    } catch {
      alert("Arquivo inválido.");
    }
  };
  r.readAsText(f);
}

$("#menuBtn").onclick = () => $("#nav").classList.toggle("open");

/* ---------- Ranking entre os usuários (dados deste navegador) ---------- */
const nome = (u) => u.replace(/\b\w/g, (c) => c.toUpperCase());
function ranking() {
  const rows = Object.keys(USERS)
    .map((u) => {
      let d;
      try {
        d = JSON.parse(localStorage.getItem("aprova2027:" + u)) || {};
      } catch {
        d = {};
      }
      const log = d.log || [],
        ok = log.filter((l) => l.ok).length;
      return {
        u,
        tot: log.length,
        ok,
        perc: log.length ? (ok / log.length) * 100 : -1,
        sims: (d.hist || []).length,
        best: Math.max(0, ...(d.hist || []).map((h) => h.score)),
      };
    })
    .sort((a, b) => (b.tot >= 10) - (a.tot >= 10) || b.perc - a.perc || b.tot - a.tot);
  V(
    `<p class="mut">Critério: maior aproveitamento, só para quem respondeu 10 questões ou mais; empate decide por mais questões respondidas.
    Compara os usuários deste navegador/aparelho.</p>` +
      rows
        .map(
          (
            r,
            i,
          ) => `<div class="card row sp"><div><b>${i + 1}º ${nome(r.u)}${r.u === SESSION ? " (você)" : ""}</b><br>
      <span class="mut">${r.tot} questões · ${r.ok} acertos · ${r.sims} simulados · melhor nota ${r.best.toFixed(1)}${r.tot < 10 ? " · em qualificação (mín. 10 questões)" : ""}</span></div>
      <b style="font-size:24px;color:var(--g)">${r.perc < 0 ? "–" : Math.round(r.perc) + "%"}</b></div>`,
        )
        .join(""),
  );
}

/* ---------- Tela de login ---------- */
function showLogin() {
  document.body.classList.add("login");
  $("#view").innerHTML = `<div class="card"><h2>APROVA CONTAGEM 2027</h2>
    <form onsubmit="return doLogin(event)">
      <p><label>Login<br><input id="lu" autocomplete="username" required></label></p>
      <p><label>Senha<br><input id="lp" type="password" autocomplete="current-password" required></label></p>
      <p id="le" class="mut"></p><button class="btn" type="submit">Entrar</button>
    </form></div>`;
}
function doLogin(ev) {
  ev.preventDefault();
  const u = $("#lu")
    .value.trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // aceita "João" e "joao"
  if (Object.prototype.hasOwnProperty.call(USERS, u) && USERS[u] === $("#lp").value) {
    localStorage.setItem("aprova_sessao", u);
    location.reload();
  } else {
    $("#le").textContent = "Login ou senha incorretos.";
  }
  return false;
}
function logout() {
  localStorage.removeItem("aprova_sessao");
  location.reload();
}

if (LOGGED) go("dash");
else showLogin();
