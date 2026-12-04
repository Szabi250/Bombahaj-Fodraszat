/* HACKER LIFE — helyi, offline szimuláció.
   A terminál, a hálózati labor és a Python műhely nem ér el valós hálózatot,
   nem futtat rendszerparancsot és nem értelmez tetszőleges kódot. */
const $ = (s) => document.querySelector(s);

const state = {
  xp: 0,
  level: 1,
  completed: [],
  currentApp: "terminal",
  files: ["/home/player/readme.txt", "/home/player/notes.txt", "/home/player/lab/"],
  terminalHistory: [],
  layout: {}
};

const missions = [
  {id:"cli", title:"Első lépések a terminálban", desc:"Ismerd meg a pwd, ls és help parancsokat a virtuális gépen.", reward:30, objective:"Futtasd le a pwd, ls és help parancsokat."},
  {id:"net", title:"A laborhálózat feltérképezése", desc:"Vizsgáld meg a kizárólag játékbeli, szimulált hálózatot.", reward:40, objective:"Indítsd el a szimulált hálózati vizsgálatot."},
  {id:"pass", title:"Erős jelszó nyomában", desc:"Tesztelj egy mintajelszót, és tanuld meg, mitől erős egy jelszó.", reward:30, objective:"Elemezz egy jelszót a Jelszólaborban."},
  {id:"py", title:"Python: az első sor", desc:"Olvass el egy rövid Python példát, majd futtasd le a beépített oktatási mintát.", reward:40, objective:"Futtasd le a Python műhely bemutató példáját."}
];

const appNames = {
  terminal: "TERMINÁL",
  files: "FÁJLKEZELŐ",
  network: "HÁLÓZATI LABOR",
  password: "JELSZÓLABOR",
  python: "PYTHON MŰHELY",
  missions: "KÜLDETÉSKÖZPONT",
  about: "NÉVJEGY"
};

const FILE_TEXT = {
  "/home/player/readme.txt": "Üdv a HACKER LIFE laborban!\nItt biztonságosan, saját szimulált rendszereken tanulhatsz.",
  "/home/player/notes.txt": "Jegyzet: először értsd meg a rendszert, csak utána teszteld.",
  "/home/player/lab/": "Mappa. A labor eszközei a Hálózati labor alkalmazásban vannak. Itt nincs végrehajtható fájl."
};

const commandHelp = `Elérhető parancsok:
  help       - parancsok listája
  pwd        - aktuális mappa
  ls         - fájlok listázása
  whoami     - játékos profilja
  date       - virtuális rendszeridő
  cat <fájl> - mintafájl tartalma
  clear      - terminál törlése
  scan       - SZIMULÁLT laborhálózat vizsgálata
  missions   - küldetések listája
  hint       - tipp az első küldetéshez

A terminál csak a játék saját virtuális fájlrendszerét és laborját éri el.`;

const BANNER = [
  {text: "HACKER LIFE TERMINAL v0.2.0", cls: "system"},
  {text: "Ez egy biztonságos, játékbeli terminál. Kezdéshez írd be: help", cls: ""},
  {text: "────────────────────────────────────────", cls: ""}
];

const windows = {};
let zCounter = 5;
let cascade = 0;
const typedHistory = [];
let typedAt = -1;
const toastQueue = [];
let toastOn = false;

function icon(app) {
  const id = {
    terminal: "i-terminal",
    files: "i-files",
    network: "i-network",
    password: "i-password",
    python: "i-python",
    missions: "i-missions",
    about: "i-about"
  }[app] || "i-about";
  return `<svg class="px-icon" viewBox="0 0 16 16" aria-hidden="true"><use href="#${id}"/></svg>`;
}

function save(opts = {}) {
  captureLayout();
  try {
    localStorage.setItem("hackerLifeSave", JSON.stringify(state));
    if (!opts.silent) toast("Játékállás elmentve.");
  } catch (e) {
    toast("A mentés nem sikerült ezen a böngészőn.");
  }
}

function load() {
  try {
    const raw = localStorage.getItem("hackerLifeSave");
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return;
    if (typeof data.xp === "number" && data.xp >= 0) state.xp = data.xp;
    if (typeof data.level === "number" && data.level >= 1) state.level = Math.floor(data.level);
    if (Array.isArray(data.completed)) {
      state.completed = [...new Set(data.completed.filter((id) => typeof id === "string"))];
    }
    if (typeof data.currentApp === "string" && appNames[data.currentApp]) state.currentApp = data.currentApp;
    if (Array.isArray(data.files) && data.files.length) state.files = data.files.map(String);
    if (Array.isArray(data.terminalHistory)) {
      state.terminalHistory = data.terminalHistory
        .filter((line) => line && typeof line.text === "string")
        .slice(-120)
        .map((line) => ({text: line.text, cls: typeof line.cls === "string" ? line.cls : ""}));
    }
    if (data.layout && typeof data.layout === "object") state.layout = data.layout;
  } catch (e) {}
}

function toast(msg) {
  toastQueue.push(msg);
  pumpToast();
}

function pumpToast() {
  if (toastOn || !toastQueue.length) return;
  const msg = toastQueue.shift();
  const el = $("#toast");
  if (!el) return;
  toastOn = true;
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => {
    el.classList.remove("show");
    toastOn = false;
    setTimeout(pumpToast, 80);
  }, 1600);
}

function addXP(amount) {
  state.xp += amount;
  let leveled = false;
  while (state.xp >= state.level * 100) {
    state.xp -= state.level * 100;
    state.level += 1;
    leveled = true;
  }
  updateStats();
  if (leveled) {
    toast("SZINTLÉPÉS! Elérted a " + state.level + ". szintet.");
    const label = $("#levelLabel");
    if (label) {
      label.classList.add("level-up");
      setTimeout(() => label.classList.remove("level-up"), 1200);
    }
  }
  save({silent: true});
}

function updateStats() {
  const need = state.level * 100;
  const level = $("#levelLabel");
  const xp = $("#xpLabel");
  const bar = $("#xpBar");
  if (level) level.textContent = "LVL " + state.level;
  if (xp) xp.textContent = state.xp + " / " + need + " XP";
  if (bar) bar.style.width = Math.max(0, Math.min(100, (state.xp / need) * 100)) + "%";
}

function complete(id) {
  if (state.completed.includes(id)) return;
  state.completed.push(id);
  const mission = missions.find((item) => item.id === id);
  if (mission) addXP(mission.reward);
  toast("Küldetés teljesítve! +" + (mission ? mission.reward : 0) + " XP");
  refreshIfOpen("missions");
  refreshIfOpen("about");
}

function isDone(id) { return state.completed.includes(id); }

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function pushTerm(text, cls = "") {
  state.terminalHistory.push({text, cls});
  if (state.terminalHistory.length > 120) state.terminalHistory.splice(0, state.terminalHistory.length - 120);
  const out = $("#terminalOutput");
  if (!out) return;
  const line = document.createElement("div");
  line.className = "terminal-line " + cls;
  line.textContent = text;
  out.appendChild(line);
  out.scrollTop = out.scrollHeight;
}

function runCommand(raw) {
  const cmd = raw.trim();
  if (!cmd) return;
  typedHistory.push(cmd);
  typedAt = typedHistory.length;
  pushTerm("player@hackerlife:~$ " + cmd, "system");
  const parts = cmd.split(/\s+/);
  const base = parts[0].toLowerCase();
  switch (base) {
    case "help":
      pushTerm(commandHelp);
      complete("cli");
      break;
    case "pwd":
      pushTerm("/home/player");
      complete("cli");
      break;
    case "ls":
      pushTerm("readme.txt   notes.txt   lab/");
      complete("cli");
      break;
    case "whoami":
      pushTerm("player — kezdő biztonsági kutató");
      break;
    case "date":
      pushTerm(new Date().toLocaleString("hu-HU"));
      break;
    case "cat":
      if (parts[1] === "readme.txt") pushTerm(FILE_TEXT["/home/player/readme.txt"]);
      else if (parts[1] === "notes.txt") pushTerm(FILE_TEXT["/home/player/notes.txt"]);
      else pushTerm("A fájl nem található. Próbáld: cat readme.txt");
      break;
    case "clear":
      state.terminalHistory = [];
      {
        const out = $("#terminalOutput");
        if (out) out.textContent = "";
      }
      break;
    case "scan":
      pushTerm("LAB SCAN: 192.0.2.10  [TRAINING SERVER]  STATUS: ONLINE", "success");
      pushTerm("LAB SCAN: 192.0.2.20  [TEST CLIENT]     STATUS: ONLINE", "success");
      pushTerm("Ez előre elkészített szimuláció; külső hálózatot nem vizsgál.");
      complete("net");
      break;
    case "missions":
      pushTerm(missions.map((m, i) => (i + 1) + ". " + m.title + (isDone(m.id) ? " [KÉSZ]" : "")).join("\n"));
      break;
    case "hint":
      pushTerm("Tipp: írd be sorban: pwd, ls, help. Ezek a parancsok a virtuális gépen futnak.", "success");
      break;
    default:
      pushTerm("Ismeretlen parancs: " + base + ". Írd be: help", "error");
  }
}

function terminalApp() {
  return `<div class="terminal-app"><div class="panel"><div class="panel-title">▸ VIRTUÁLIS LINUX TERMINÁL</div><div class="muted">Gyakorló gép: hl-training-01 · Felhasználó: player · Hozzáférés: helyi szimuláció</div></div>
  <div class="terminal-screen" id="terminalOutput"></div>
  <form class="terminal-form" id="terminalForm"><span class="prompt">player@hackerlife:~$</span><input id="terminalInput" autocomplete="off" spellcheck="false" aria-label="Terminál parancs"><button class="action-button" type="submit">FUTTAT</button></form>
  <div class="hint">Tanulási tipp: a <b>pwd</b> megmutatja, hol vagy a fájlrendszerben; az <b>ls</b> kilistázza a mappában található elemeket.</div></div>`;
}

function hydrateTerminal(root) {
  const out = root.querySelector("#terminalOutput");
  if (!out) return;
  if (!state.terminalHistory.length) state.terminalHistory.push(...BANNER.map((line) => ({...line})));
  state.terminalHistory.forEach((line) => {
    const node = document.createElement("div");
    node.className = "terminal-line " + (line.cls || "");
    node.textContent = line.text;
    out.appendChild(node);
  });
  out.scrollTop = out.scrollHeight;
}

function filesApp() {
  const rows = state.files.map((file) => {
    const mark = file.endsWith("/") ? "▰" : "▤";
    return `<button type="button" class="file-row" data-file="${escapeHtml(file)}"><span class="cyan">${mark} ${escapeHtml(file)}</span><span class="muted">HELYI LAB</span></button>`;
  }).join("");
  return `<div class="panel"><div class="panel-title">▤ HOME / PLAYER</div><div class="muted">A játék virtuális fájlrendszere. Semmi nem a saját gépedről jön.</div></div>
  <div class="file-layout"><div class="data-list">${rows}</div>
  <div class="panel"><div class="panel-title">ELŐNÉZET</div><p id="filePreview" style="font-size:18px;line-height:1.45;margin:0">Üdv a HACKER LIFE világában! Ez a fájlrendszer csak a játék memóriájában létezik. Itt kísérletezhetsz anélkül, hogy a valódi számítógéped fájljait módosítanád.</p></div></div>`;
}

function networkApp() {
  return `<div class="panel"><div class="panel-title">⌘ HÁLÓZATI LABOR</div><p class="muted">A vizsgálat kizárólag előre definiált, dokumentációs célú tesztcímeket használ. Nem küld hálózati csomagokat.</p>
  <div class="grid-two net-map" id="netMap"><div class="pixel-card"><div class="muted">TRAINING SERVER</div><div class="big-stat">192.0.2.10</div><span class="green">● ONLINE (SZIMULÁLT)</span></div><div class="pixel-card"><div class="muted">TEST CLIENT</div><div class="big-stat">192.0.2.20</div><span class="green">● ONLINE (SZIMULÁLT)</span></div></div>
  <div class="action-row"><button type="button" class="action-button primary" id="scanButton">SZIMULÁLT VIZSGÁLAT INDÍTÁSA</button></div><div id="scanResult" class="hint">A vizsgálat eredménye itt jelenik meg.</div></div>
  <div class="panel"><div class="panel-title">TANULJ MEG EGY FOGALMAT</div><b class="cyan">IP-cím</b><p class="muted">Az IP-cím egy hálózati eszköz logikai címe. A 192.0.2.0/24 tartományt dokumentációs példákhoz tartják fenn, ezért jól használható oktatási mintákban.</p></div>`;
}

function passwordApp() {
  return `<div class="panel"><div class="panel-title">▣ JELSZÓBIZTONSÁGI LABOR</div><p class="muted">Csak a mezőbe írt mintajelszót értékeli; semmit nem küld el vagy ment el.</p>
  <label class="field-wrap">TESZTELENDŐ MINTAJELSZÓ<input class="field" id="passwordInput" type="text" placeholder="Próbálj ki egy mintát..." autocomplete="off"></label>
  <div class="meter" id="passwordMeter" data-score="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="action-row"><button type="button" class="action-button primary" id="passwordCheck">JELSZÓ ELEMZÉSE</button></div><div id="passwordResult" class="hint">Tipp: a hossz és az egyediség többet számít, mint a kiszámítható karaktercserék.</div></div>
  <div class="panel"><div class="panel-title">JÓ GYAKORLATOK</div><div class="data-list"><div class="data-row"><span>Hosszú, egyedi jelszó</span><span class="green">AJÁNLOTT</span></div><div class="data-row"><span>Jelszó-újrahasználat</span><span class="red">KERÜLD</span></div><div class="data-row"><span>Jelszókezelő + MFA</span><span class="green">AJÁNLOTT</span></div></div></div>`;
}

function pythonApp() {
  return `<div class="panel"><div class="panel-title">Py PYTHON MŰHELY</div><p class="muted">Első oktató példa. Ez a prototípus a kódot bemutató szimulációt futtatja, nem valódi Python-interpreter.</p>
  <label class="field-wrap">PÉLDAKÓD<textarea class="field" id="pythonCode" spellcheck="false">name = "hacker"
print("Hello,", name)
print("A tanulás biztonságos laborban kezdődik!")</textarea></label>
  <div class="action-row"><button type="button" class="action-button primary" id="pythonRun">PÉLDA FUTTATÁSA</button></div><div class="panel-title">KIMENET</div><pre class="terminal-screen" id="pythonOutput" style="min-height:90px;flex:0">A futtatás eredménye itt jelenik meg.</pre></div>
  <div class="hint">A műhely csak az előre megírt bemutató sorokat ismeri fel. Nem futtat tetszőleges Python-kódot.</div>`;
}

function missionsApp() {
  const cards = missions.map((mission, index) => {
    const done = isDone(mission.id);
    return `<article class="mission"><h3>${String(index + 1).padStart(2, "0")} / ${escapeHtml(mission.title)} ${done ? "<span class='done-mark'>✓</span>" : ""}</h3><p>${escapeHtml(mission.desc)}</p><small>${escapeHtml(mission.objective)} · Jutalom: ${mission.reward} XP</small><div class="action-row"><button type="button" class="action-button" data-hint="${mission.id}" ${done ? "disabled" : ""}>${done ? "TELJESÍTVE" : "FELADAT MEGNYITÁSA"}</button></div></article>`;
  }).join("");
  return `<div class="panel"><div class="panel-title">✦ KÜLDETÉSKÖZPONT</div><div class="muted">Tanulj, teljesíts feladatokat, szerezz XP-t. A küldetések fokozatosan nehezednek.</div><div class="progress"><span style="width:${missions.length ? (state.completed.filter((id) => missions.some((m) => m.id === id)).length / missions.length) * 100 : 0}%"></span></div><div class="muted">${state.completed.filter((id) => missions.some((m) => m.id === id)).length} / ${missions.length} küldetés teljesítve</div></div>${cards}`;
}

function aboutApp() {
  const need = state.level * 100;
  return `<div class="panel"><div class="panel-title">HL NÉVJEGY</div><div class="big-stat">HACKER LIFE</div><p class="muted">Pixel-artos, offline gyakorlóasztal. Szint: ${state.level} · ${state.xp} / ${need} XP</p></div>
  <div class="panel"><div class="panel-title">BIZTONSÁGI HATÁR</div><p class="muted">A terminál nem futtat operációs rendszer-parancsot. A hálózati vizsgálat előre rögzített, dokumentációs címeket mutat, csomagot nem küld. A Python műhely nem interpreter. A jelszómező tartalma nem hagyja el a böngészőt.</p></div>
  <div class="hint">A MENTÉS gomb és a Ctrl+S vagy Cmd+S a játékállást ebben a böngészőben tárolja. Az ablakokat a címsoránál fogva húzhatod, a sarkánál fogva méretezheted.</div>`;
}

const renderers = {
  terminal: terminalApp,
  files: filesApp,
  network: networkApp,
  password: passwordApp,
  python: pythonApp,
  missions: missionsApp,
  about: aboutApp
};

function isNarrow() {
  const host = $("#windowLayer");
  return !!host && host.clientWidth > 0 && host.clientWidth < 760;
}

function defaultFrame(index) {
  const host = $("#windowLayer");
  const width = host.clientWidth || 800;
  const height = host.clientHeight || 500;
  const narrow = width < 760;
  if (narrow) return {x: 0, y: 0, w: width, h: height, max: true};
  const w = Math.min(840, Math.max(320, width - 150));
  const h = Math.min(520, Math.max(240, height - 36));
  const x = Math.min(108 + (index % 5) * 26, Math.max(8, width - w - 8));
  const y = Math.min(16 + (index % 5) * 22, Math.max(8, height - h - 8));
  return {x, y, w, h, max: false};
}

function saneFrame(item) {
  if (!item || typeof item !== "object") return null;
  const x = Number(item.x);
  const y = Number(item.y);
  const w = Number(item.w);
  const h = Number(item.h);
  if (![x, y, w, h].every(Number.isFinite)) return null;
  if (w < 80 || h < 60 || w > 4000 || h > 4000) return null;
  return {x, y, w, h, max: !!item.max, min: !!item.min};
}

function placeWindow(win, frame) {
  const host = $("#windowLayer");
  const boundsW = Math.max(host.clientWidth, 1);
  const boundsH = Math.max(host.clientHeight, 1);
  let w = Math.min(frame.w, boundsW);
  let h = Math.min(frame.h, boundsH);
  w = Math.max(Math.min(280, boundsW), w);
  h = Math.max(Math.min(180, boundsH), h);
  const x = Math.max(0, Math.min(frame.x, Math.max(0, boundsW - 48)));
  const y = Math.max(0, Math.min(frame.y, Math.max(0, boundsH - 32)));
  win.style.left = x + "px";
  win.style.top = y + "px";
  win.style.width = w + "px";
  win.style.height = h + "px";
}

function rememberFrame(win) {
  if (win.classList.contains("maximized") || win.classList.contains("minimized")) return;
  win.dataset.frame = JSON.stringify({
    x: win.offsetLeft,
    y: win.offsetTop,
    w: win.offsetWidth,
    h: win.offsetHeight
  });
}

function captureLayout() {
  const layout = {};
  Object.entries(windows).forEach(([app, win]) => {
    let frame = null;
    try { frame = JSON.parse(win.dataset.frame || "null"); } catch (e) { frame = null; }
    const max = win.classList.contains("maximized");
    const min = win.classList.contains("minimized");
    if (!max && !min && win.offsetWidth > 0) {
      frame = {x: win.offsetLeft, y: win.offsetTop, w: win.offsetWidth, h: win.offsetHeight};
      win.dataset.frame = JSON.stringify(frame);
    }
    if (!frame) return;
    layout[app] = {...frame, max, min};
  });
  state.layout = layout;
}

function fitMax(win) {
  win.style.left = "0px";
  win.style.top = "0px";
  win.style.width = "100%";
  win.style.height = "100%";
}

function syncMaxButton(win) {
  const button = win.querySelector(".win-max");
  const max = win.classList.contains("maximized");
  button.setAttribute("aria-label", max ? "Előző méret" : "Teljes méret");
  button.title = max ? "Előző méret" : "Teljes méret";
}

function toggleMax(win) {
  if (win.classList.contains("maximized")) {
    win.classList.remove("maximized");
    let frame = null;
    try { frame = JSON.parse(win.dataset.frame || "null"); } catch (e) { frame = null; }
    if (frame) placeWindow(win, frame);
    syncMaxButton(win);
    return;
  }
  rememberFrame(win);
  win.classList.add("maximized");
  fitMax(win);
  syncMaxButton(win);
}

function focusWindow(win) {
  zCounter += 1;
  win.style.zIndex = String(zCounter);
  document.querySelectorAll(".window").forEach((item) => item.classList.toggle("active", item === win));
  state.currentApp = win.dataset.win;
  syncChrome();
}

function bindWindow(win) {
  const bar = win.querySelector(".window-titlebar");
  bar.addEventListener("pointerdown", (event) => startDrag(event, win));
  bar.addEventListener("dblclick", (event) => {
    if (event.target.closest("button")) return;
    toggleMax(win);
  });
  win.querySelector(".win-min").addEventListener("click", () => minimizeWindow(win));
  win.querySelector(".win-max").addEventListener("click", () => toggleMax(win));
  win.querySelector(".win-close").addEventListener("click", () => closeWindow(win));
  win.querySelectorAll(".resize").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => startResize(event, win));
  });
  win.addEventListener("pointerdown", () => {
    if (!win.classList.contains("active")) focusWindow(win);
  });
}

function startDrag(event, win) {
  if (event.button !== 0) return;
  if (event.target.closest(".window-controls")) return;
  const bar = win.querySelector(".window-titlebar");
  const host = $("#windowLayer");
  focusWindow(win);
  if (win.classList.contains("maximized")) {
    let frame = null;
    try { frame = JSON.parse(win.dataset.frame || "null"); } catch (e) { frame = null; }
    const hostRect = host.getBoundingClientRect();
    const w = frame?.w || Math.min(840, host.clientWidth);
    const h = frame?.h || Math.min(520, host.clientHeight);
    win.classList.remove("maximized");
    syncMaxButton(win);
    const left = Math.min(Math.max(0, event.clientX - hostRect.left - w * 0.5), Math.max(0, host.clientWidth - w));
    const top = Math.min(Math.max(0, event.clientY - hostRect.top - 18), Math.max(0, host.clientHeight - 36));
    win.style.left = left + "px";
    win.style.top = top + "px";
    win.style.width = w + "px";
    win.style.height = h + "px";
  }
  const rect = win.getBoundingClientRect();
  const ox = event.clientX - rect.left;
  const oy = event.clientY - rect.top;
  win.classList.add("dragging");
  document.body.classList.add("interacting");
  const move = (ev) => {
    const hostRect = host.getBoundingClientRect();
    const x = Math.max(0, Math.min(ev.clientX - hostRect.left - ox, Math.max(0, host.clientWidth - 64)));
    const y = Math.max(0, Math.min(ev.clientY - hostRect.top - oy, Math.max(0, host.clientHeight - 36)));
    win.style.left = x + "px";
    win.style.top = y + "px";
  };
  const end = () => {
    win.classList.remove("dragging");
    document.body.classList.remove("interacting");
    rememberFrame(win);
    bar.removeEventListener("pointermove", move);
    bar.removeEventListener("pointerup", end);
    bar.removeEventListener("pointercancel", end);
  };
  bar.setPointerCapture(event.pointerId);
  bar.addEventListener("pointermove", move);
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
}

function startResize(event, win) {
  if (event.button !== 0) return;
  event.stopPropagation();
  event.preventDefault();
  if (win.classList.contains("maximized")) return;
  const handle = event.currentTarget;
  const dir = handle.dataset.dir || "";
  const host = $("#windowLayer");
  focusWindow(win);
  const start = {
    x: event.clientX,
    y: event.clientY,
    l: win.offsetLeft,
    t: win.offsetTop,
    w: win.offsetWidth,
    h: win.offsetHeight
  };
  const minW = Math.min(320, host.clientWidth);
  const minH = Math.min(200, host.clientHeight);
  document.body.classList.add("interacting");
  const move = (ev) => {
    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;
    let l = start.l;
    let t = start.t;
    let w = start.w;
    let h = start.h;
    if (dir.includes("e")) w = Math.max(minW, start.w + dx);
    if (dir.includes("s")) h = Math.max(minH, start.h + dy);
    if (dir.includes("w")) {
      w = Math.max(minW, start.w - dx);
      l = start.l + start.w - w;
    }
    if (dir.includes("n")) {
      h = Math.max(minH, start.h - dy);
      t = start.t + start.h - h;
    }
    l = Math.max(0, l);
    t = Math.max(0, t);
    if (l + w > host.clientWidth) {
      if (dir.includes("w")) l = Math.max(0, host.clientWidth - w);
      else w = Math.max(minW, host.clientWidth - l);
    }
    if (t + h > host.clientHeight) {
      if (dir.includes("n")) t = Math.max(0, host.clientHeight - h);
      else h = Math.max(minH, host.clientHeight - t);
    }
    win.style.left = l + "px";
    win.style.top = t + "px";
    win.style.width = w + "px";
    win.style.height = h + "px";
  };
  const end = () => {
    document.body.classList.remove("interacting");
    rememberFrame(win);
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", end);
    handle.removeEventListener("pointercancel", end);
  };
  handle.setPointerCapture(event.pointerId);
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
}

function createWindow(app) {
  const template = document.getElementById("windowTemplate");
  const win = template.content.firstElementChild.cloneNode(true);
  win.dataset.win = app;
  win.setAttribute("aria-label", appNames[app] || app);
  const narrow = isNarrow();
  const saved = narrow ? null : saneFrame(state.layout && state.layout[app]);
  const frame = saved || defaultFrame(cascade++);
  $("#windowLayer").appendChild(win);
  windows[app] = win;
  placeWindow(win, frame);
  rememberFrame(win);
  bindWindow(win);
  if (narrow || frame.max) toggleMax(win);
  return win;
}

function fillWindow(win, app) {
  win.querySelector(".window-symbol").innerHTML = icon(app);
  win.querySelector(".window-name").textContent = appNames[app] || "HACKER LIFE";
  win.querySelector(".window-content").innerHTML = (renderers[app] || terminalApp)();
  bindAppEvents(win);
  if (app === "terminal") hydrateTerminal(win);
}

function refreshIfOpen(app) {
  const win = windows[app];
  if (win) fillWindow(win, app);
}

function openApp(app) {
  if (!renderers[app]) return;
  state.currentApp = app;
  let win = windows[app];
  const fresh = !win;
  if (!win) win = createWindow(app);
  win.classList.remove("minimized");
  if (fresh) fillWindow(win, app);
  focusWindow(win);
  closeMenus();
  if (app === "terminal") win.querySelector("#terminalInput")?.focus();
}

function minimizeWindow(win) {
  rememberFrame(win);
  win.classList.remove("active");
  win.classList.add("minimized");
  const rest = Object.values(windows).filter((item) => item !== win && !item.classList.contains("minimized"));
  if (rest.length) focusWindow(rest[rest.length - 1]);
  else syncChrome();
}

function closeWindow(win) {
  const app = win.dataset.win;
  delete windows[app];
  win.remove();
  const rest = Object.values(windows).filter((item) => !item.classList.contains("minimized"));
  if (rest.length) focusWindow(rest[rest.length - 1]);
  else syncChrome();
}

function toggleFromTaskbar(app) {
  const win = windows[app];
  if (!win) {
    openApp(app);
    return;
  }
  const focused = win.classList.contains("active") && !win.classList.contains("minimized");
  if (focused) minimizeWindow(win);
  else {
    win.classList.remove("minimized");
    focusWindow(win);
  }
}

function syncChrome() {
  const active = document.querySelector(".window.active:not(.minimized)");
  const focused = active ? active.dataset.win : "";
  document.querySelectorAll("[data-app]").forEach((button) => {
    const app = button.dataset.app;
    const win = windows[app];
    button.classList.toggle("active", app === focused);
    button.classList.toggle("running", !!win && !win.classList.contains("minimized"));
  });
  const bar = $("#taskWindows");
  if (!bar) return;
  bar.innerHTML = "";
  Object.keys(windows).forEach((app) => {
    const button = document.createElement("button");
    button.type = "button";
    const minimized = windows[app].classList.contains("minimized");
    button.className = "task-btn" + (app === focused ? " active" : "") + (minimized ? " minimized" : "");
    button.innerHTML = icon(app) + "<span>" + escapeHtml(appNames[app] || app) + "</span>";
    button.addEventListener("click", () => toggleFromTaskbar(app));
    bar.appendChild(button);
  });
}

function bindAppEvents(root) {
  const form = root.querySelector("#terminalForm");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = root.querySelector("#terminalInput");
    runCommand(input.value);
    input.value = "";
  });
  const input = root.querySelector("#terminalInput");
  input?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (!typedHistory.length) return;
    event.preventDefault();
    if (event.key === "ArrowUp") typedAt = Math.max(0, typedAt - 1);
    else typedAt = Math.min(typedHistory.length, typedAt + 1);
    input.value = typedHistory[typedAt] || "";
  });
  root.querySelector("#scanButton")?.addEventListener("click", () => {
    const map = root.querySelector("#netMap");
    map?.classList.add("scanning");
    setTimeout(() => map?.classList.remove("scanning"), 700);
    const result = root.querySelector("#scanResult");
    if (result) result.textContent = "Vizsgálat kész: 2 szimulált eszköz található. A 192.0.2.10 oktatószerver, a 192.0.2.20 tesztkliens. Valós hálózati forgalom nem történt.";
    complete("net");
  });
  root.querySelector("#passwordCheck")?.addEventListener("click", () => {
    const value = root.querySelector("#passwordInput").value;
    let score = 0;
    if (value.length >= 12) score += 1;
    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    const label = ["Nagyon gyenge", "Gyenge", "Közepes", "Jó", "Erős"][score];
    const result = root.querySelector("#passwordResult");
    if (result) {
      result.textContent = value.length === 0
        ? "Előbb írj be egy mintajelszót."
        : "Becsült erősség: " + label + ". Hossz: " + value.length + " karakter. Ez csak oktatási heurisztika, nem valódi feltörési időbecslés.";
    }
    const meter = root.querySelector("#passwordMeter");
    if (meter) {
      meter.dataset.score = value.length ? String(score) : "0";
      meter.querySelectorAll("i").forEach((bar, index) => bar.classList.toggle("on", value.length > 0 && index < score));
    }
    if (value.length >= 12 && score >= 3) complete("pass");
  });
  root.querySelector("#pythonRun")?.addEventListener("click", () => {
    const code = root.querySelector("#pythonCode").value;
    const name = (code.match(/name\s*=\s*["']([^"']*)["']/) || [])[1] || "hacker";
    const lines = [];
    if (code.includes('print("Hello,"') || code.includes("print('Hello,'")) lines.push("Hello, " + name);
    if (code.includes("tanulás biztonságos laborban")) lines.push("A tanulás biztonságos laborban kezdődik!");
    root.querySelector("#pythonOutput").textContent = lines.length
      ? lines.join("\n")
      : "A bemutató futtató csak az előre elkészített példát értelmezi. Próbáld visszaállítani az eredeti mintát.";
    if (lines.length) complete("py");
  });
  root.querySelectorAll("[data-file]").forEach((row) => {
    row.addEventListener("click", () => {
      const key = row.dataset.file;
      const preview = root.querySelector("#filePreview");
      if (preview) preview.textContent = FILE_TEXT[key] || FILE_TEXT["/home/player/readme.txt"];
      root.querySelectorAll("[data-file]").forEach((item) => item.classList.toggle("selected", item === row));
    });
  });
  root.querySelectorAll("[data-hint]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.hint;
      const app = {cli: "terminal", net: "network", pass: "password", py: "python"}[id];
      const mission = missions.find((item) => item.id === id);
      if (app) openApp(app);
      if (mission) toast(mission.objective);
    });
  });
}

function closeMenus() {
  document.querySelectorAll(".menu-pop").forEach((menu) => { menu.hidden = true; });
  const start = $("#startMenu");
  if (start) start.hidden = true;
  document.querySelectorAll(".menu-btn, #startButton").forEach((button) => button.setAttribute("aria-expanded", "false"));
}

function restoreSession() {
  const layout = state.layout && typeof state.layout === "object" ? state.layout : {};
  const apps = Object.keys(layout).filter((app) => renderers[app]);
  const current = renderers[state.currentApp] ? state.currentApp : "terminal";
  if (!apps.length) {
    openApp(current);
    return;
  }
  apps.forEach((app) => {
    if (app === current) return;
    openApp(app);
    const frame = saneFrame(layout[app]);
    if (frame && frame.min && windows[app]) windows[app].classList.add("minimized");
  });
  openApp(current);
  const currentFrame = saneFrame(layout[current]);
  if (currentFrame && currentFrame.min && windows[current]) {
    windows[current].classList.add("minimized");
    windows[current].classList.remove("active");
    syncChrome();
  }
}

function tick() {
  const time = new Date().toLocaleTimeString("hu-HU", {hour: "2-digit", minute: "2-digit"});
  const date = new Date().toLocaleDateString("hu-HU", {month: "short", day: "numeric"});
  const clock = $("#clock");
  const taskClock = $("#taskClock");
  const dateLabel = $("#dateLabel");
  if (clock) clock.textContent = time;
  if (taskClock) taskClock.textContent = time;
  if (dateLabel) dateLabel.textContent = date;
}

function dismissBoot() {
  const boot = $("#boot");
  if (!boot || boot.classList.contains("hide") || boot.hasAttribute("hidden")) return;
  boot.classList.add("hide");
  setTimeout(() => boot.setAttribute("hidden", ""), 280);
}

document.querySelectorAll(".menu-btn").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const pop = document.getElementById("menu-" + button.dataset.menu);
    const willOpen = pop.hidden;
    closeMenus();
    pop.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
  });
});

$("#startButton").addEventListener("click", (event) => {
  event.stopPropagation();
  const menu = $("#startMenu");
  const willOpen = menu.hidden;
  closeMenus();
  menu.hidden = !willOpen;
  $("#startButton").setAttribute("aria-expanded", String(willOpen));
});

document.addEventListener("pointerdown", (event) => {
  if (event.target.closest(".menu") || event.target.closest("#startMenu") || event.target.closest("#startButton")) return;
  closeMenus();
});

document.body.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-app]");
  if (!button) return;
  openApp(button.dataset.app);
});

$("#saveButton").addEventListener("click", () => save());
$("#saveMenu").addEventListener("click", () => { closeMenus(); save(); });
$("#aboutButton").addEventListener("click", () => openApp("about"));
$("#startAbout").addEventListener("click", () => openApp("about"));
$("#bootSkip").addEventListener("click", dismissBoot);

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    save();
  }
  if (event.key === "Escape") closeMenus();
});

function fitWindowsToViewport() {
  const host = $("#windowLayer");
  if (!host) return;
  const narrow = isNarrow();
  document.querySelectorAll(".window").forEach((win) => {
    if (win.classList.contains("minimized")) return;
    if (narrow) {
      if (!win.classList.contains("maximized")) {
        rememberFrame(win);
        win.classList.add("maximized");
        syncMaxButton(win);
      }
      fitMax(win);
      return;
    }
    if (win.classList.contains("maximized")) {
      fitMax(win);
      return;
    }
    const maxL = Math.max(0, host.clientWidth - 48);
    const maxT = Math.max(0, host.clientHeight - 36);
    if (win.offsetLeft > maxL) win.style.left = maxL + "px";
    if (win.offsetTop > maxT) win.style.top = maxT + "px";
    if (win.offsetWidth > host.clientWidth) win.style.width = host.clientWidth + "px";
    if (win.offsetHeight > host.clientHeight) win.style.height = host.clientHeight + "px";
  });
}

window.addEventListener("resize", fitWindowsToViewport);

load();
updateStats();
setInterval(tick, 1000);
(function whenReady(tries) {
  const host = $("#windowLayer");
  if ((host && host.clientWidth > 0) || tries > 40) {
    restoreSession();
    tick();
    return;
  }
  requestAnimationFrame(() => whenReady(tries + 1));
})(0);

if (sessionStorage.getItem("hackerLifeBoot")) {
  $("#boot").setAttribute("hidden", "");
} else {
  sessionStorage.setItem("hackerLifeBoot", "1");
  setTimeout(dismissBoot, 1600);
}
