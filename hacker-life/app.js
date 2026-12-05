/* HACKER LIFE — helyi gyakorló.
   A terminál csak a játék memóriájában lévő fájlrendszert éri. Nincs gépi parancs,
   nincs külső vizsgálat. A Python a böngészőben fut, és a hálózati vagy
   folyamatkezelő hívásokat a műhely elutasítja. */
const $ = (s) => document.querySelector(s);

const state = {
  xp: 0,
  level: 1,
  completed: [],
  currentApp: "terminal",
  files: [],
  terminalHistory: [],
  layout: {},
  vfs: null,
  commandHistory: [],
  commandLog: [],
  lessonDone: {},
  achievements: [],
  pythonLast: null,
  passwordStrong: false,
  openFile: "",
  readFiles: [],
  casePage: "",
  caseSeen: [],
  caseAnswer: "",
  caseHints: {},
  caseNote: "",
  dailyDate: ""
};

const missions = [
  {
    id: "cli",
    title: "Első lépések a terminálban",
    story: "A gyakorlógép terminálja vár. Három parancs elég, hogy lásd, hol vagy.",
    desc: "Ismerd meg a pwd, ls és help parancsokat a virtuális gépen.",
    reward: 30,
    objective: "Futtasd le a pwd, ls és help parancsokat.",
    steps: [
      {id: "pwd", text: "Futtasd: pwd", check: () => state.commandLog.includes("pwd")},
      {id: "ls", text: "Futtasd: ls", check: () => state.commandLog.includes("ls")},
      {id: "help", text: "Futtasd: help", check: () => state.commandLog.includes("help")}
    ]
  },
  {
    id: "notebook",
    title: "A jegyzetfüzet",
    story: "A laborban saját mappa és saját fájl nélkül nincs mire emlékezni.",
    desc: "Hozz létre mappát és fájlt a virtuális lemezen.",
    reward: 40,
    objective: "Legyen /home/player/jegyzetek mappa, és a hello.txt tartalmazza: szia",
    steps: [
      {id: "dir", text: "Mappa: /home/player/jegyzetek", check: () => vfsKind("/home/player/jegyzetek") === "dir"},
      {id: "file", text: "Fájl: /home/player/hello.txt, benne a szó: szia", check: () => {
        const node = vfsNode("/home/player/hello.txt");
        return !!node && node.type === "file" && node.content.includes("szia");
      }}
    ]
  },
  {
    id: "net",
    title: "A laborhálózat feltérképezése",
    story: "A térkép előre le van rajzolva. A scan parancs csak ezt a rajzot olvassa fel.",
    desc: "Vizsgáld meg a kizárólag játékbeli, szimulált hálózatot.",
    reward: 40,
    objective: "Írd a terminálba: scan",
    steps: [
      {id: "scan", text: "Terminálparancs: scan", check: () => state.commandLog.includes("scan")}
    ]
  },
  {
    id: "pass",
    title: "Erős jelszó nyomában",
    story: "A jelszólabor csak azt nézi, amit begépelsz. Gyenge minta nem elég.",
    desc: "Tesztelj egy mintajelszót, és tanuld meg, mitől erős egy jelszó.",
    reward: 30,
    objective: "Elemezz egy legalább 12 karakteres, vegyes mintajelszót.",
    steps: [
      {id: "strong", text: "Egy erős mintajelszó elemzése", check: () => state.passwordStrong === true}
    ]
  },
  {
    id: "py",
    title: "Python: az első sor",
    story: "A műhely akkor hisz a programnak, ha az értelmező tényleg lefuttatta.",
    desc: "Futtasd a példát a böngészős Python-értelmezővel.",
    reward: 40,
    objective: "A kimenet tartalmazza: Helló",
    steps: [
      {id: "run", text: "Sikeres futás, a kimenetben szerepel: Helló", check: () => !!(state.pythonLast && state.pythonLast.ok && String(state.pythonLast.stdout).includes("Helló"))}
    ]
  },
  {
    id: "archive",
    title: "Archív belépő",
    story: "Az éjszakai ügyelet kódja kettévált. Az egyik fele a virtuális lemezen van, a másik egy játékban megrajzolt hirdetőtáblán.",
    desc: "Olvasd el a táblát, nyisd meg a belső oldalt, és írd be az egybeírt kódot.",
    reward: 60,
    difficulty: "Kezdő",
    objective: "A kód a fájl első fele és a hirdetőtábla zárójel sora.",
    steps: [
      {id: "read", text: "Olvasd el: /home/player/archive/board.txt", check: () => state.readFiles.includes("/home/player/archive/board.txt")},
      {id: "page", text: "Nyisd meg a játék böngészőjében: archive.lab/board", check: () => state.caseSeen.includes("archive.lab/board")},
      {id: "code", text: "Írd be az ügyeletes kódot", check: () => normalizeCode(state.caseAnswer) === "LAMPION"}
    ]
  }
];

const ROOMS = [
  {id: "archive", title: "Archív belépő", difficulty: "Kezdő", story: "Egy kitalált archívum éjszakai kódja. A felek a virtuális lemezen és egy belső lapon vannak.", art: "assets/loc-archive.jpg"},
  {id: "forgotten", title: "Forgotten Server", difficulty: "Könnyű", story: "Egy leállított gyakorlószerver naplója. A feladat még nincs megnyitva.", art: "assets/loc-forgotten.jpg"},
  {id: "corporate", title: "Corporate Secrets", difficulty: "Közepes", story: "Egy kitalált iroda belső jegyzetei. A feladat még nincs megnyitva.", art: "assets/loc-corporate.jpg"},
  {id: "underground", title: "Underground Base", difficulty: "Közepes", story: "A gyakorlóalagút térképe. A feladat még nincs megnyitva.", art: "assets/loc-base.jpg"},
  {id: "outpost", title: "Network Outpost", difficulty: "Nehéz", story: "Egy kitalált őrszem csomópont. A feladat még nincs megnyitva.", art: "assets/loc-outpost.jpg"},
  {id: "vault", title: "Digital Vault", difficulty: "Nehéz", story: "Egy kitalált széf. A feladat még nincs megnyitva.", art: "assets/loc-vault.jpg"},
  {id: "ghost", title: "Ghost Protocol", difficulty: "Nehéz", story: "Egy kitalált protokoll naplója. A feladat még nincs megnyitva.", art: "assets/loc-ghost.jpg"},
  {id: "research", title: "Secret Research Facility", difficulty: "Nehéz", story: "A kutatólabor a sor végén. A feladat még nincs megnyitva.", art: "assets/loc-research.jpg"}
];

const ARCHIVE_HINTS = [
  "A tábla a virtuális lemezen van: cat /home/player/archive/board.txt",
  "A játék böngészőjébe írd: archive.lab/board. A cím nem hagyja el az oldalt.",
  "A kód a fájl első fele és a tábla zárójel sora, egybeírva."
];

const BOARD_TEXT = "NEON ARCHÍVUM — belső tábla\nEz a fájl csak a játék virtuális lemezén van.\nAz ügyeletes kód első fele: LAMP\nA második fele a belső hirdetőtáblán olvasható.\nA hirdetőtábla a játék böngészőjében nyílik: archive.lab/board\n";

const LAB_PAGES = {
  "archive.lab": {
    title: "NEON ARCHÍVUM",
    lines: [
      "Belső előtér. Ezt a lapot a játék rajzolja, külső weboldal nem nyílik.",
      "Hirdetőtábla: archive.lab/board"
    ]
  },
  "archive.lab/board": {
    title: "HIRDETŐTÁBLA",
    lines: [
      "Zárójel: ION",
      "Írd egybe a fájl első felével, szóköz nélkül."
    ]
  }
};

const DAILY_POOL = [
  {id: "pwd", q: "Melyik parancs írja ki az aktuális mappát? Egy szó.", accept: ["pwd"], why: "A pwd a print working directory rövidítése."},
  {id: "ls", q: "Melyik parancs listázza egy mappa tartalmát? Egy szó.", accept: ["ls"], why: "Az ls a mappa tartalmát listázza."},
  {id: "mkdir", q: "Melyik parancs hoz létre mappát? Egy szó.", accept: ["mkdir"], why: "A mkdir mappát készít a virtuális lemezen."},
  {id: "cat", q: "Melyik parancs írja ki egy szövegfájl tartalmát? Egy szó.", accept: ["cat"], why: "A cat kiírja a virtuális fájl szövegét."},
  {id: "browser", q: "A jelszómintát hol nézi a labor: a böngészőben, vagy egy külső szerveren? Egy szó.", accept: ["böngésző", "bongeszo"], why: "A minta nem hagyja el a böngészőt."},
  {id: "ip", q: "Melyik dokumentációs címet mutatja a labor a gyakorlószerverre? Négy szám, pontokkal.", accept: ["192.0.2.10"], why: "A 192.0.2.0/24 tartomány dokumentációs példa, a labor nem küld csomagot."},
  {id: "home", q: "A ~ jel melyik mappát jelenti ebben a játékban? Írd az útvonalat.", accept: ["/home/player"], why: "A játékban a ~ a /home/player mappa."}
];

const lessons = [
  {id: "where", title: "Hol vagyok?", text: "Állj a /home/player mappában, és futtasd a pwd parancsot.", hint: "cd /home/player, majd pwd.", reward: 15, check: () => state.vfs && state.vfs.cwd === "/home/player" && state.commandLog.includes("pwd")},
  {id: "folder", title: "Új mappa", text: "Hozd létre a /home/player/jegyzetek mappát.", hint: "mkdir jegyzetek vagy mkdir /home/player/jegyzetek.", reward: 20, check: () => vfsKind("/home/player/jegyzetek") === "dir"},
  {id: "file", title: "Új fájl", text: "Legyen egy hello.txt a /home/player mappában.", hint: "touch /home/player/hello.txt", reward: 20, check: () => vfsKind("/home/player/hello.txt") === "file"},
  {id: "copy", title: "Másolat", text: "Másold a readme.txt fájlt backup.txt néven a /home/player mappába.", hint: "cp readme.txt backup.txt", reward: 20, check: () => vfsKind("/home/player/backup.txt") === "file"},
  {id: "pyhello", title: "print", text: "A Python műhelyben futtass programot, amely kiírja: Helló", hint: "Nyisd meg a Helló példát, és nyomd meg a futtatást.", reward: 25, check: () => !!(state.pythonLast && state.pythonLast.ok && String(state.pythonLast.stdout).includes("Helló"))}
];

const achievementDefs = [
  {id: "boot", title: "Beléptél", desc: "Megnyitottad a gyakorlóasztalt.", reward: 0, check: () => true},
  {id: "shell", title: "Első parancs", desc: "Lefuttattál egy terminálparancsot.", reward: 10, check: () => state.commandHistory.length > 0 || state.commandLog.length > 0},
  {id: "builder", title: "Építő", desc: "Létrehoztál mappát vagy fájlt.", reward: 10, check: () => state.commandLog.includes("mkdir") || state.commandLog.includes("touch")},
  {id: "reader", title: "Olvasó", desc: "Kiírattad egy fájl tartalmát.", reward: 10, check: () => state.commandLog.includes("cat")},
  {id: "archivist", title: "Rendszerező", desc: "Másoltál vagy átneveztél.", reward: 10, check: () => state.commandLog.includes("cp") || state.commandLog.includes("mv")},
  {id: "student", title: "Tanuló", desc: "Teljesítettél egy leckét.", reward: 10, check: () => Object.keys(state.lessonDone).length > 0},
  {id: "interpreter", title: "Értelmező", desc: "A Python-értelmező lefuttatott egy programot.", reward: 15, check: () => !!(state.pythonLast && state.pythonLast.ok)},
  {id: "ranked", title: "Második szint", desc: "Elérted a 2. szintet.", reward: 0, check: () => state.level >= 2},
  {id: "duty", title: "Ügyeletes", desc: "Megfejtetted az archívum kódját.", reward: 10, check: () => state.completed.includes("archive")}
];

const appNames = {
  terminal: "TERMINÁL",
  files: "FÁJLKEZELŐ",
  network: "HÁLÓZATI LABOR",
  password: "JELSZÓLABOR",
  python: "PYTHON MŰHELY",
  missions: "KÜLDETÉSKÖZPONT",
  lessons: "LECKÉK",
  profile: "PROFIL",
  academy: "AKADÉMIA",
  about: "NÉVJEGY"
};

const README_TEXT = "Üdv a HACKER LIFE laborban!\nItt biztonságosan, saját szimulált rendszereken tanulhatsz.";
const NOTES_TEXT = "Jegyzet: először értsd meg a rendszert, csak utána teszteld.";
const LAB_TEXT = "A lab mappa a szimulált hálózati leckék jegyzete. Itt nincs futtatható program.";

const PY_EXAMPLES = [
  {id: "hello", title: "Helló", code: "name = \"hacker\"\nprint(\"Helló,\", name)\n"},
  {id: "list", title: "Lista", code: "nums = [1, 2, 3]\nprint(sum(nums))\n"},
  {id: "fn", title: "Függvény", code: "def greet(name):\n    return \"Helló, \" + name\nprint(greet(\"player\"))\n"}
];

const VFS_LIMIT = 300;
const FILE_LIMIT = 64000;
let granting = false;
let pyodidePromise = null;

const commandHelp = `Elérhető parancsok:
  help            - parancsok listája
  pwd             - aktuális mappa
  ls [útvonal]    - fájlok listázása
  cd [útvonal]    - mappaváltás
  mkdir <útvonal> - mappa létrehozása
  touch <útvonal> - üres fájl létrehozása
  cat <fájl>      - fájl tartalma
  cp <forrás> <cél> - másolás
  mv <forrás> <cél> - áthelyezés vagy átnevezés
  rm [-r] <útvonal> - törlés a virtuális lemezen
  history         - begépelt parancsok
  whoami          - játékos profilja
  date            - virtuális rendszeridő
  clear           - terminál törlése
  scan            - SZIMULÁLT laborhálózat szövege
  missions        - küldetések listája
  hint            - tipp az első küldetéshez

A terminál csak a játék memóriájában lévő fájlrendszert éri. A ~ a /home/player helye.`;

function defaultVfs() {
  return {
    cwd: "/home/player",
    root: {
      type: "dir",
      children: {
        home: {type: "dir", children: {
          player: {type: "dir", children: {
            "readme.txt": {type: "file", content: README_TEXT},
            "notes.txt": {type: "file", content: NOTES_TEXT},
            lab: {type: "dir", children: {
              "jegyzet.txt": {type: "file", content: LAB_TEXT}
            }}
          }}
        }}
      }
    }
  };
}

function validName(name) {
  return typeof name === "string" && name.length > 0 && name.length <= 64 && name !== "." && name !== ".." && !/[\/\\\0]/.test(name);
}

function sanitizeNode(node, depth) {
  if (!node || typeof node !== "object" || depth > 12) return null;
  if (node.type === "file") return {type: "file", content: String(node.content || "").slice(0, FILE_LIMIT)};
  if (node.type !== "dir") return null;
  const children = {};
  const src = node.children && typeof node.children === "object" ? node.children : {};
  Object.keys(src).forEach((name) => {
    if (!validName(name)) return;
    const child = sanitizeNode(src[name], depth + 1);
    if (child) children[name] = child;
  });
  return {type: "dir", children};
}

function ensureVfs() {
  const clean = state.vfs && sanitizeNode(state.vfs.root, 0);
  const cwd = state.vfs && typeof state.vfs.cwd === "string" ? state.vfs.cwd : "/home/player";
  if (!clean) state.vfs = defaultVfs();
  else state.vfs = {cwd: "/home/player", root: clean};
  const resolved = resolvePath(cwd);
  if (resolved && vfsKind(resolved) === "dir") state.vfs.cwd = resolved;
  ensureStoryFiles();
  syncPathList();
}

function ensureStoryFiles() {
  const home = state.vfs.root.children.home;
  const player = home && home.type === "dir" ? home.children.player : null;
  if (!player || player.type !== "dir") return;
  if (!player.children.archive || player.children.archive.type !== "dir") {
    player.children.archive = {type: "dir", children: {}};
  }
  const board = player.children.archive.children["board.txt"];
  const keep = board && board.type === "file" && (state.completed.includes("archive") || String(board.content).includes("LAMP"));
  if (!keep) player.children.archive.children["board.txt"] = {type: "file", content: BOARD_TEXT};
}

function countNodes(node) {
  if (!node) return 0;
  if (node.type === "file") return 1;
  return 1 + Object.values(node.children).reduce((sum, child) => sum + countNodes(child), 0);
}

function resolvePath(input) {
  let raw = input == null || input === "" ? state.vfs.cwd : String(input);
  if (raw.startsWith("~")) raw = "/home/player" + raw.slice(1);
  const base = raw.startsWith("/") ? raw : state.vfs.cwd.replace(/\/$/, "") + "/" + raw;
  const parts = [];
  for (const part of base.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      parts.pop();
      continue;
    }
    if (!validName(part)) return null;
    parts.push(part);
  }
  return "/" + parts.join("/");
}

function vfsNode(path) {
  const resolved = resolvePath(path);
  if (resolved == null) return null;
  if (resolved === "/") return state.vfs.root;
  let node = state.vfs.root;
  for (const part of resolved.split("/").filter(Boolean)) {
    if (!node || node.type !== "dir" || !node.children[part]) return null;
    node = node.children[part];
  }
  return node;
}

function vfsKind(path) {
  const node = vfsNode(path);
  return node ? node.type : "";
}

function parentOf(path) {
  const resolved = resolvePath(path);
  if (!resolved || resolved === "/") return null;
  const parts = resolved.split("/").filter(Boolean);
  const name = parts.pop();
  return {parentPath: "/" + parts.join("/"), name, resolved};
}

function vfsFail(message) {
  return {ok: false, error: message};
}

function vfsOk(value) {
  return {ok: true, value};
}

function rememberCommand(name) {
  if (!state.commandLog.includes(name)) state.commandLog.push(name);
  if (state.commandLog.length > 200) state.commandLog.splice(0, state.commandLog.length - 200);
}

function rememberRead(path) {
  const resolved = resolvePath(path);
  if (!resolved || state.readFiles.includes(resolved)) return;
  state.readFiles.push(resolved);
  if (state.readFiles.length > 80) state.readFiles.shift();
}

function syncPathList() {
  const acc = [];
  function walk(node, path) {
    if (node.type === "dir") {
      if (path) acc.push(path + "/");
      Object.keys(node.children).sort((a, b) => a.localeCompare(b, "hu")).forEach((name) => walk(node.children[name], path + "/" + name));
    } else if (path) acc.push(path);
  }
  walk(state.vfs.root, "");
  state.files = acc;
}

function listDir(path) {
  const node = vfsNode(path || state.vfs.cwd);
  if (!node) return vfsFail("Nincs ilyen útvonal.");
  if (node.type !== "dir") return vfsFail("Ez fájl, nem mappa.");
  const names = Object.keys(node.children).sort((a, b) => {
    const dirDelta = (node.children[a].type === "dir" ? 0 : 1) - (node.children[b].type === "dir" ? 0 : 1);
    return dirDelta || a.localeCompare(b, "hu");
  });
  return vfsOk(names.map((name) => name + (node.children[name].type === "dir" ? "/" : "")).join("  ") || "(üres mappa)");
}

function changeDir(path) {
  const resolved = resolvePath(path || "/home/player");
  if (!resolved) return vfsFail("Érvénytelen útvonal.");
  const node = vfsNode(resolved);
  if (!node) return vfsFail("Nincs ilyen mappa.");
  if (node.type !== "dir") return vfsFail("Ez fájl, nem mappa.");
  state.vfs.cwd = resolved;
  return vfsOk(resolved);
}

function makeDir(path) {
  const place = parentOf(path);
  if (!place) return vfsFail("Itt nem hozhatsz létre mappát.");
  const parent = vfsNode(place.parentPath);
  if (!parent || parent.type !== "dir") return vfsFail("A szülőmappa nem létezik.");
  if (parent.children[place.name]) return vfsFail("Már létezik: " + place.resolved);
  if (countNodes(state.vfs.root) >= VFS_LIMIT) return vfsFail("A virtuális lemez megtelt.");
  parent.children[place.name] = {type: "dir", children: {}};
  syncPathList();
  return vfsOk(place.resolved);
}

function makeFile(path) {
  const place = parentOf(path);
  if (!place) return vfsFail("Itt nem hozhatsz létre fájlt.");
  const parent = vfsNode(place.parentPath);
  if (!parent || parent.type !== "dir") return vfsFail("A szülőmappa nem létezik.");
  const existing = parent.children[place.name];
  if (existing && existing.type === "dir") return vfsFail("Ez mappa, nem fájl.");
  if (!existing) {
    if (countNodes(state.vfs.root) >= VFS_LIMIT) return vfsFail("A virtuális lemez megtelt.");
    parent.children[place.name] = {type: "file", content: ""};
    syncPathList();
  }
  return vfsOk(place.resolved);
}

function readFile(path) {
  const node = vfsNode(path);
  if (!node) return vfsFail("A fájl nem található.");
  if (node.type !== "file") return vfsFail("Ez mappa. Használd: ls");
  return vfsOk(node.content);
}

function writeFile(path, content) {
  const made = makeFile(path);
  if (!made.ok) return made;
  const node = vfsNode(made.value);
  node.content = String(content || "").slice(0, FILE_LIMIT);
  return vfsOk(made.value);
}

function cloneNode(node) {
  return sanitizeNode(JSON.parse(JSON.stringify(node)), 0);
}

function destination(sourcePath, destPath) {
  const source = parentOf(sourcePath);
  if (!source) return null;
  const destNode = vfsNode(destPath);
  if (destNode && destNode.type === "dir") {
    return parentOf(resolvePath(destPath).replace(/\/$/, "") + "/" + source.name);
  }
  return parentOf(destPath);
}

function insideSource(sourcePath, destPath) {
  const source = resolvePath(sourcePath);
  const dest = resolvePath(destPath);
  return !!source && !!dest && (dest === source || dest.startsWith(source + "/"));
}

function copyPath(sourcePath, destPath) {
  const sourceNode = vfsNode(sourcePath);
  if (!sourceNode) return vfsFail("A forrás nem található.");
  if (!parentOf(sourcePath)) return vfsFail("Ezt az útvonalat nem lehet másolni.");
  if (insideSource(sourcePath, destPath)) return vfsFail("A cél a forráson belül van.");
  const place = destination(sourcePath, destPath);
  if (!place) return vfsFail("Érvénytelen cél.");
  if (place.resolved === resolvePath(sourcePath)) return vfsFail("A forrás és a cél ugyanaz.");
  const parent = vfsNode(place.parentPath);
  if (!parent || parent.type !== "dir") return vfsFail("A cél mappája nem létezik.");
  const copy = cloneNode(sourceNode);
  if (!copy) return vfsFail("A másolat nem készült el.");
  if (countNodes(state.vfs.root) + countNodes(copy) > VFS_LIMIT) return vfsFail("A virtuális lemez megtelt.");
  parent.children[place.name] = copy;
  syncPathList();
  return vfsOk(place.resolved);
}

function movePath(sourcePath, destPath) {
  const from = parentOf(sourcePath);
  if (!from) return vfsFail("Ezt az útvonalat nem lehet áthelyezni.");
  if (["/", "/home", "/home/player"].includes(from.resolved)) return vfsFail("A gyakorló gyökérmappái a helyükön maradnak.");
  const copied = copyPath(sourcePath, destPath);
  if (!copied.ok) return copied;
  const parent = vfsNode(from.parentPath);
  delete parent.children[from.name];
  if (state.vfs.cwd === from.resolved || state.vfs.cwd.startsWith(from.resolved + "/")) state.vfs.cwd = "/home/player";
  syncPathList();
  return copied;
}

function removePath(path, recursive) {
  const place = parentOf(path);
  if (!place) return vfsFail("Ezt az útvonalat nem lehet törölni.");
  if (["/", "/home", "/home/player"].includes(place.resolved)) return vfsFail("A gyakorló gyökérmappái megmaradnak.");
  const parent = vfsNode(place.parentPath);
  const node = parent && parent.children[place.name];
  if (!node) return vfsFail("Nincs ilyen útvonal.");
  if (node.type === "dir" && !recursive && Object.keys(node.children).length) return vfsFail("A mappa nem üres. Használd: rm -r");
  delete parent.children[place.name];
  if (state.vfs.cwd === place.resolved || state.vfs.cwd.startsWith(place.resolved + "/")) state.vfs.cwd = "/home/player";
  syncPathList();
  return vfsOk(place.resolved);
}

function shellPrompt() {
  const cwd = state.vfs.cwd;
  let shown = cwd;
  if (cwd === "/home/player") shown = "~";
  else if (cwd.startsWith("/home/player/")) shown = "~" + cwd.slice("/home/player".length);
  return "player@hackerlife:" + shown + "$";
}

function tokenize(line) {
  const out = [];
  let cur = "";
  let quote = "";
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = "";
      else cur += ch;
    } else if (ch === "\"" || ch === "'") quote = ch;
    else if (/\s/.test(ch)) {
      if (cur) out.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

const BANNER = [
  {text: "HACKER LIFE TERMINAL v0.2.0", cls: "system"},
  {text: "Ez egy biztonságos, játékbeli terminál. Kezdéshez írd be: help", cls: ""},
  {text: "────────────────────────────────────────", cls: ""}
];

const windows = {};
let academyView = "home";
let academyPick = "archive";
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
    lessons: "i-lessons",
    profile: "i-profile",
    academy: "i-academy",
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
    if (data.vfs && typeof data.vfs === "object") state.vfs = data.vfs;
    if (Array.isArray(data.commandLog)) state.commandLog = data.commandLog.filter((item) => typeof item === "string").slice(-200);
    if (data.lessonDone && typeof data.lessonDone === "object") state.lessonDone = data.lessonDone;
    if (Array.isArray(data.achievements)) state.achievements = data.achievements.filter((item) => typeof item === "string");
    if (data.pythonLast && typeof data.pythonLast === "object") {
      state.pythonLast = {
        ok: !!data.pythonLast.ok,
        stdout: String(data.pythonLast.stdout || "").slice(0, 4000),
        stderr: String(data.pythonLast.stderr || "").slice(0, 2000),
        error: String(data.pythonLast.error || "").slice(0, 2000)
      };
    }
    state.passwordStrong = !!data.passwordStrong;
    if (Array.isArray(data.readFiles)) {
      state.readFiles = data.readFiles.filter((item) => typeof item === "string" && item.startsWith("/")).slice(-80);
    }
    if (typeof data.casePage === "string" && LAB_PAGES[data.casePage]) state.casePage = data.casePage;
    if (Array.isArray(data.caseSeen)) {
      state.caseSeen = data.caseSeen.filter((item) => typeof item === "string" && LAB_PAGES[item]).slice(-12);
    }
    if (typeof data.caseAnswer === "string") state.caseAnswer = data.caseAnswer.slice(0, 80);
    if (typeof data.caseNote === "string") state.caseNote = data.caseNote.slice(0, 240);
    if (data.caseHints && typeof data.caseHints === "object" && Array.isArray(data.caseHints.archive)) {
      state.caseHints.archive = [0, 1, 2].map((index) => !!data.caseHints.archive[index]);
    }
    if (typeof data.dailyDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.dailyDate)) state.dailyDate = data.dailyDate;
    if (typeof data.openFile === "string") state.openFile = data.openFile.slice(0, 240);
    if (Array.isArray(data.commandHistory)) {
      typedHistory.splice(0, typedHistory.length);
      data.commandHistory.filter((item) => typeof item === "string").slice(-80).forEach((item) => typedHistory.push(item));
      state.commandHistory = typedHistory.slice();
      typedAt = typedHistory.length;
    }
    ensureVfs();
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
  grantAchievements();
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

function hintFlags(id) {
  const current = state.caseHints[id];
  const flags = [0, 1, 2].map((index) => Array.isArray(current) && !!current[index]);
  state.caseHints[id] = flags;
  return flags;
}

function missionReward(mission) {
  if (!mission) return 0;
  if (mission.id !== "archive") return mission.reward;
  const used = hintFlags("archive").filter(Boolean).length;
  return Math.max(15, mission.reward - used * 15);
}

function complete(id) {
  if (state.completed.includes(id)) return;
  state.completed.push(id);
  const mission = missions.find((item) => item.id === id);
  const reward = missionReward(mission);
  if (reward) addXP(reward);
  toast("Küldetés teljesítve! +" + reward + " XP");
  refreshIfOpen("missions");
  refreshIfOpen("about");
  refreshIfOpen("profile");
  refreshIfOpen("academy");
}

function gradeLesson(lesson) {
  if (!lesson || state.lessonDone[lesson.id] || !lesson.check()) return false;
  state.lessonDone[lesson.id] = true;
  addXP(lesson.reward);
  toast("Lecke kész: " + lesson.title);
  refreshIfOpen("lessons");
  refreshIfOpen("profile");
  return true;
}

function gradeMission(mission) {
  if (!mission || isDone(mission.id)) return;
  if (!mission.steps.every((step) => step.check())) {
    refreshIfOpen("missions");
    return;
  }
  complete(mission.id);
}

function gradeAll() {
  lessons.forEach(gradeLesson);
  missions.forEach(gradeMission);
  grantAchievements();
}

function grantAchievements() {
  if (granting) return;
  granting = true;
  try {
    let changed = false;
    achievementDefs.forEach((item) => {
      if (state.achievements.includes(item.id) || !item.check()) return;
      state.achievements.push(item.id);
      changed = true;
      toast("Jelvény: " + item.title);
      if (item.reward > 0) addXP(item.reward);
    });
    if (changed) {
      refreshIfOpen("profile");
      save({silent: true});
    }
  } finally {
    granting = false;
  }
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

function report(result) {
  if (result.ok) pushTerm(result.value == null ? "" : String(result.value), "success");
  else pushTerm(result.error, "error");
  return result.ok;
}

function runCommand(raw) {
  const readsBefore = state.readFiles.length;
  const cmd = String(raw || "").trim();
  if (!cmd) return;
  typedHistory.push(cmd);
  if (typedHistory.length > 80) typedHistory.splice(0, typedHistory.length - 80);
  state.commandHistory = typedHistory.slice();
  typedAt = typedHistory.length;
  pushTerm(shellPrompt() + " " + cmd, "system");
  if (/[|&;<>`]/.test(cmd) || /\$\(/.test(cmd)) {
    pushTerm("A gyakorló terminál egyszerre egy parancsot futtat, és nem éri el a géped héját.", "error");
    save({silent: true});
    return;
  }
  const parts = tokenize(cmd);
  const base = (parts[0] || "").toLowerCase();
  const args = parts.slice(1);
  const known = ["help", "pwd", "ls", "cd", "mkdir", "touch", "cat", "cp", "mv", "rm", "history", "whoami", "date", "clear", "scan", "missions", "hint"];
  if (!known.includes(base)) {
    pushTerm("Ismeretlen parancs: " + base + ". Írd be: help", "error");
    save({silent: true});
    return;
  }
  rememberCommand(base);
  let changed = false;
  switch (base) {
    case "help":
      pushTerm(commandHelp);
      break;
    case "pwd":
      pushTerm(state.vfs.cwd);
      break;
    case "ls":
      report(listDir(args[0] || state.vfs.cwd));
      break;
    case "cd":
      changed = report(changeDir(args[0] || "~"));
      break;
    case "mkdir":
      if (!args[0]) pushTerm("Használat: mkdir <útvonal>", "error");
      else changed = report(makeDir(args[0]));
      break;
    case "touch":
      if (!args[0]) pushTerm("Használat: touch <útvonal>", "error");
      else changed = report(makeFile(args[0]));
      break;
    case "cat":
      if (!args[0]) pushTerm("Használat: cat <fájl>", "error");
      else {
        const looked = resolvePath(args[0]);
        const result = readFile(args[0]);
        if (result.ok && looked) rememberRead(looked);
        report(result);
      }
      break;
    case "cp":
      if (args.length < 2) pushTerm("Használat: cp <forrás> <cél>", "error");
      else changed = report(copyPath(args[0], args[1]));
      break;
    case "mv":
      if (args.length < 2) pushTerm("Használat: mv <forrás> <cél>", "error");
      else changed = report(movePath(args[0], args[1]));
      break;
    case "rm": {
      const recursive = args.some((arg) => arg === "-r" || arg === "-rf" || arg === "-fr");
      const target = args.find((arg) => !arg.startsWith("-"));
      if (!target) pushTerm("Használat: rm [-r] <útvonal>", "error");
      else changed = report(removePath(target, recursive));
      break;
    }
    case "history":
      pushTerm(state.commandHistory.map((line, index) => String(index + 1).padStart(3, " ") + "  " + line).join("\n"));
      break;
    case "whoami":
      pushTerm("player — " + rankName() + " · szint " + state.level);
      break;
    case "date":
      pushTerm(new Date().toLocaleString("hu-HU"));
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
      break;
    case "missions":
      pushTerm(missions.map((mission, index) => (index + 1) + ". " + mission.title + (isDone(mission.id) ? " [KÉSZ]" : "")).join("\n"));
      break;
    case "hint":
      pushTerm("Tipp: írd be sorban: pwd, ls, help. Ezek a parancsok a virtuális gépen futnak.", "success");
      break;
    default:
      break;
  }
  const prompt = $("#termPrompt");
  if (prompt) prompt.textContent = shellPrompt();
  if (changed && !filesDirty()) refreshIfOpen("files");
  gradeAll();
  if (state.readFiles.length !== readsBefore) refreshIfOpen("academy");
  save({silent: true});
}

function terminalApp() {
  return `<div class="terminal-app"><div class="panel"><div class="panel-title">▸ VIRTUÁLIS LINUX TERMINÁL</div><div class="muted">Gyakorló gép: hl-training-01 · Felhasználó: player · A fájlok csak a játék memóriájában vannak</div></div>
  <div class="terminal-screen" id="terminalOutput"></div>
  <form class="terminal-form" id="terminalForm"><span class="prompt" id="termPrompt">player@hackerlife:~$</span><input id="terminalInput" autocomplete="off" spellcheck="false" aria-label="Terminál parancs"><button class="action-button" type="submit">FUTTAT</button></form>
  <div class="hint">A <b>pwd</b> a helyed, az <b>ls</b> a mappa tartalma, a <b>cd</b> visz máshová. Semmi nem a saját gépedről jön.</div></div>`;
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
  const prompt = root.querySelector("#termPrompt");
  if (prompt) prompt.textContent = shellPrompt();
}

function filesApp() {
  const cwd = state.vfs.cwd;
  const node = vfsNode(cwd);
  const names = node && node.type === "dir" ? Object.keys(node.children).sort((a, b) => a.localeCompare(b, "hu")) : [];
  const rows = [`<button type="button" class="file-row" data-dir=".."><span class="cyan">..</span><span class="muted">FEL</span></button>`]
    .concat(names.map((name) => {
      const child = node.children[name];
      const path = (cwd === "/" ? "" : cwd) + "/" + name;
      if (child.type === "dir") return `<button type="button" class="file-row" data-dir="${escapeHtml(path)}"><span class="cyan">▰ ${escapeHtml(name)}/</span><span class="muted">MAPPA</span></button>`;
      return `<button type="button" class="file-row" data-edit="${escapeHtml(path)}"><span>▤ ${escapeHtml(name)}</span><span class="muted">FÁJL</span></button>`;
    })).join("");
  const openPath = vfsKind(state.openFile) === "file" ? state.openFile : "";
  const openNode = openPath ? vfsNode(openPath) : null;
  return `<div class="panel"><div class="panel-title">▤ ${escapeHtml(cwd)}</div><div class="muted">Virtuális fájlkezelő. Az írás csak a játék memóriájába kerül.</div></div>
  <div class="file-layout"><div class="data-list">${rows}</div>
  <div class="panel"><div class="panel-title">${openPath ? escapeHtml(openPath) : "SZÖVEG"}</div>
  <textarea class="field file-editor" id="fileEditor" spellcheck="false" ${openPath ? "" : "disabled"}>${openNode ? escapeHtml(openNode.content) : ""}</textarea>
  <div class="action-row"><button type="button" class="action-button primary" id="fileSave" ${openPath ? "" : "disabled"}>FÁJL ÍRÁSA</button></div>
  <div class="action-row"><input class="field" id="newName" placeholder="uj-nev" aria-label="Új név"><button type="button" class="action-button" id="newFile">TOUCH</button><button type="button" class="action-button" id="newDir">MKDIR</button></div>
  <p id="fileMessage" class="hint">Válassz egy fájlt a szerkesztéshez, vagy hozz létre újat.</p></div></div>`;
}

function networkApp() {
  return `<div class="panel"><div class="panel-title">⌘ HÁLÓZATI LABOR</div><p class="muted">A vizsgálat kizárólag előre definiált, dokumentációs célú tesztcímeket használ. Nem küld hálózati csomagokat.</p>
  <div class="grid-two net-map" id="netMap"><div class="pixel-card"><div class="muted">TRAINING SERVER</div><div class="big-stat">192.0.2.10</div><span class="green">● ONLINE (SZIMULÁLT)</span></div><div class="pixel-card"><div class="muted">TEST CLIENT</div><div class="big-stat">192.0.2.20</div><span class="green">● ONLINE (SZIMULÁLT)</span></div></div>
  <div class="action-row"><button type="button" class="action-button primary" id="scanButton">SZIMULÁLT VIZSGÁLAT INDÍTÁSA</button></div><div id="scanResult" class="hint">A vizsgálat eredménye itt jelenik meg. A küldetés a terminál scan parancsát kéri, a gomb önmagában nem teljesít.</div></div>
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
  const buttons = PY_EXAMPLES.map((example) => `<button type="button" class="action-button" data-example="${example.id}">${escapeHtml(example.title)}</button>`).join("");
  const starter = PY_EXAMPLES[0].code;
  const ready = pyState === "ready";
  return `<div class="panel"><div class="panel-title">Py PYTHON MŰHELY</div><p class="muted">A kód a böngészőbe töltött Pyodide értelmezőben fut. A Futtatás csak akkor él, ha az értelmező betöltött. Ha a CDN vagy a hálózat hibázik, a program nem fut le.</p>
  <div class="action-row">${buttons}</div>
  <label class="field-wrap">PÉLDAKÓD, SZERKESZTHETŐ<textarea class="field" id="pythonCode" spellcheck="false">${escapeHtml(starter)}</textarea></label>
  <div class="action-row"><button type="button" class="action-button primary" id="pythonRun" ${ready ? "" : "disabled"}>FUTTATÁS</button><button type="button" class="action-button" id="pythonRetry" ${pyState === "error" ? "" : "hidden"}>ÚJRAPRÓBÁLÁS</button></div>
  <p id="pythonStatus" class="muted" data-state="${pyState}">${escapeHtml(pythonStatusText())}</p>
  <div id="pythonLoader" class="python-loader" ${pyState === "loading" ? "" : "hidden"}><span></span></div>
  <div class="panel-title">KIMENET</div><pre class="terminal-screen" id="pythonOutput" style="min-height:90px;flex:0"></pre>
  <div class="hint">A műhely elutasítja a hálózati és folyamatkezelő hívásokat. A print kimenete az értelmezőtől jön, nem egy előre írt szövegből.</div>`;
}

function rankName() {
  const ranks = ["Újonc", "Gyakornok", "Archivista", "Elemző", "Őrszem", "Protokoll"];
  return ranks[Math.min(ranks.length - 1, Math.max(0, state.level - 1))];
}

function todayKey() {
  return new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Budapest", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date());
}

function dayOfYear(iso) {
  const parts = iso.split("-").map(Number);
  const start = Date.UTC(parts[0], 0, 1);
  const now = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  return Math.floor((now - start) / 86400000);
}

function dailyChallenge() {
  const key = todayKey();
  return DAILY_POOL[dayOfYear(key) % DAILY_POOL.length];
}

function foldAnswer(value) {
  return String(value || "").trim().toLowerCase()
    .replace(/á/g, "a").replace(/é/g, "e").replace(/í/g, "i")
    .replace(/ó/g, "o").replace(/ö/g, "o").replace(/ő/g, "o")
    .replace(/ú/g, "u").replace(/ü/g, "u").replace(/ű/g, "u")
    .replace(/\s+/g, "");
}

function normalizeCode(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "");
}

function normalizeLabAddress(value) {
  let text = String(value || "").trim().toLowerCase();
  text = text.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  text = text.replace(/^\/+/, "");
  text = text.split(/[?#\s]/)[0];
  return text.replace(/\/+$/, "");
}

function roomLockText(room) {
  const index = ROOMS.findIndex((item) => item.id === room.id);
  const previous = index > 0 ? ROOMS[index - 1] : null;
  if (previous && !isDone(previous.id)) return "Zárva. Előbb: " + previous.title + ".";
  return "Zárva. A feladat még nincs megnyitva.";
}

function roomOpen(room) {
  const index = ROOMS.findIndex((item) => item.id === room.id);
  if (index < 0) return false;
  if (room.id !== "archive") return false;
  return true;
}

function dailyRemain() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Budapest",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());
  const pick = (type) => Number(parts.find((part) => part.type === type).value);
  const left = 24 * 3600 - (pick("hour") * 3600 + pick("minute") * 60 + pick("second"));
  const hh = String(Math.floor(left / 3600)).padStart(2, "0");
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return hh + ":" + mm + ":" + ss;
}

function academyHome() {
  const need = state.level * 100;
  const xpWidth = Math.max(0, Math.min(100, (state.xp / need) * 100));
  const storyDone = ROOMS.filter((room) => isDone(room.id)).length;
  const missionDone = missions.filter((mission) => isDone(mission.id)).length;
  const practice = missions.filter((mission) => mission.id !== "archive");
  const practiceDone = practice.filter((mission) => isDone(mission.id)).length;
  const lessonDone = Object.keys(state.lessonDone).length;
  const daily = dailyChallenge();
  const dailyReady = state.dailyDate === todayKey();
  const owned = achievementDefs.filter((item) => state.achievements.includes(item.id));
  const icon = (id) => `<svg class="px-icon" viewBox="0 0 16 16" aria-hidden="true"><use href="#${id}"/></svg>`;
  const percent = (done, total) => total ? Math.round((done / total) * 100) : 0;
  if (!ROOMS.some((room) => room.id === academyPick)) academyPick = "archive";
  const picked = ROOMS.find((room) => room.id === academyPick) || ROOMS[0];
  const pickedMission = missions.find((mission) => mission.id === picked.id);
  const pickedDone = isDone(picked.id);
  const pickedLocked = !roomOpen(picked);
  const pickedReward = pickedMission ? missionReward(pickedMission) : 0;
  const nodes = ROOMS.map((room, index) => {
    const done = isDone(room.id);
    const locked = !roomOpen(room);
    const mission = missions.find((item) => item.id === room.id);
    const reward = mission ? missionReward(mission) : 0;
    const stateLabel = done ? reward + " XP" : locked ? "Zárva" : reward + " XP";
    return `<button type="button" class="map-node${locked ? " locked" : ""}${done ? " done" : ""}${room.id === picked.id ? " selected" : ""}" data-room="${room.id}" aria-pressed="${room.id === picked.id}">
      <img src="${room.art}" alt="">
      <span class="map-copy"><span class="map-index">${String(index + 1).padStart(2, "0")} ${escapeHtml(room.title)}</span><span class="map-state">${escapeHtml(stateLabel)}</span></span>
    </button>`;
  }).join("");
  const action = roomOpen(picked)
    ? `<button type="button" class="action-button primary" data-academy="case">${pickedDone ? "MEGOLDÁS" : "KÜLDETÉS INDÍTÁSA"}</button>`
    : `<p class="lock-note">${escapeHtml(roomLockText(picked))}</p>`;
  const rewardLine = pickedDone && pickedMission
    ? "Teljesítve · jutalom " + pickedReward + " XP"
    : pickedMission ? picked.difficulty + " · jutalom " + pickedReward + " XP" : picked.difficulty;
  const nextPractice = practice.find((mission) => !isDone(mission.id));
  const practiceAttrs = nextPractice ? `data-practice="${nextPractice.id}"` : `data-nav="missions"`;
  const recent = owned.slice(-3).reverse().map((item) => `<button type="button" class="award-row" data-nav="profile"><span>${escapeHtml(item.title)}</span><b>${item.reward ? "+" + item.reward + " XP" : "megvan"}</b></button>`).join("");
  const dailyBlock = dailyReady
    ? `<p class="hint">Mai feladat kész. ${escapeHtml(daily.why)}</p>`
    : `<form class="daily-form" id="dailyForm"><input class="field" id="dailyAnswer" autocomplete="off" aria-label="Napi válasz" placeholder="Válasz"><button class="action-button primary" type="submit">ELLENŐRZÉS</button></form><p id="dailyResult" class="hint">A válasz csak akkor számít, ha stimmel.</p>`;
  const nav = [
    ["home", "i-academy", "Főoldal"],
    ["missions", "i-missions", "Küldetések"],
    ["lessons", "i-lessons", "Tananyagok"],
    ["network", "i-network", "Laborok"],
    ["python", "i-python", "Python"],
    ["profile", "i-profile", "Profil"],
    ["save", "", "Mentés"],
    ["close", "", "Kilépés"]
  ].map(([id, sprite, label]) => {
    const mark = sprite
      ? icon(sprite)
      : id === "save"
        ? `<svg class="px-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 2h8l2 2v10H3zM5 2v4h5V2M5 9h6v4H5z"/></svg>`
        : `<svg class="px-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7 1h2v6H7zM3 4l1 1a5 5 0 1 0 8 0l1-1a7 7 0 1 1-10 0z"/></svg>`;
    return `<button type="button" class="nav-btn${id === "home" ? " active" : ""}" data-nav="${id}">${mark}<span>${label}</span></button>`;
  }).join("");
  return `<div class="academy-dash">
    <nav class="academy-nav" aria-label="Akadémia">${nav}<p class="nav-motto">Gyakorolj.<br>Tanulj.<br>Fejlődj.</p></nav>
    <div class="academy-main">
      <header class="hero-banner">
        <img class="hero-city" src="assets/map-city.jpg" alt="">
        <img class="hero-portrait" src="assets/portrait-hacker.jpg" alt="">
        <div class="hero-copy"><b>HACKER LIFE</b><small>Gyakorolj. Tanulj. Fejlődj.</small></div>
        <div class="hero-level"><span class="rank-chip">${escapeHtml(rankName())}</span><span>Szint ${state.level}</span><div class="progress"><span style="width:${xpWidth}%"></span></div><span>${state.xp} / ${need} XP</span></div>
        <button type="button" class="stat-pill" data-nav="missions">${icon("i-missions")}<b>${storyDone}</b><small>terem</small></button>
        <button type="button" class="stat-pill" data-nav="profile">${icon("i-profile")}<b>${owned.length}</b><small>jelvény</small></button>
      </header>
      <section class="welcome-card"><p><b>Hacker Akadémia.</b> Válassz helyszínt a térképen. A nyitott terem a saját képernyőjére visz, a zárt a feltételét mutatja.</p></section>
      <section class="mission-map" aria-label="Küldetések térképe">
        <img class="map-bg" src="assets/map-city.jpg" alt="">
        <div class="map-scan" aria-hidden="true"></div>
        <svg class="map-path" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true"><path d="M36 58 H364 V162 H36" fill="none" stroke="#39e7ff" stroke-width="2" stroke-dasharray="7 6"/></svg>
        <div class="map-head"><span>KÜLDETÉS TÉRKÉP</span><small>A kész terem a jutalmát mutatja. A zárt nem indul.</small></div>
        <div class="map-nodes">${nodes}</div>
      </section>
      <div class="dash-bottom">
        <section class="side-card dash-detail">
          <img src="${picked.id === "archive" ? "assets/detail-archive.jpg" : picked.art}" alt="">
          <div>
            <div class="detail-title"><span>Aktuális küldetés</span>${pickedDone ? `<span class="done-pill">${pickedReward} XP</span>` : pickedLocked ? `<span class="lock-pill">Zárva</span>` : ""}</div>
            <b class="detail-name">${String(ROOMS.indexOf(picked) + 1).padStart(2, "0")} ${escapeHtml(picked.title)}</b>
            <p>${escapeHtml(pickedMission ? pickedMission.story : picked.story)}</p>
            <p class="muted">${escapeHtml(rewardLine)}</p>
            <div class="detail-action">${action}</div>
          </div>
        </section>
        <section class="side-card">
          <div class="panel-title">Fejlődés</div>
          <div class="ring-row">
            <button type="button" class="progress-ring" style="--p:${percent(missionDone, missions.length)}" data-nav="missions"><span class="ring-core">${percent(missionDone, missions.length)}%</span><small>Küldetések</small></button>
            <button type="button" class="progress-ring" style="--p:${percent(lessonDone, lessons.length)}" data-nav="lessons"><span class="ring-core">${percent(lessonDone, lessons.length)}%</span><small>Tananyagok</small></button>
            <button type="button" class="progress-ring" style="--p:${percent(practiceDone, practice.length)}" ${practiceAttrs}><span class="ring-core">${percent(practiceDone, practice.length)}%</span><small>Gyakorlat</small></button>
          </div>
        </section>
        <section class="side-card">
          <div class="panel-title">Legutóbbi eredmények</div>
          <div class="award-list">${recent || `<button type="button" class="award-row" data-nav="profile"><span>Még nincs jelvény</span><b>Profil</b></button>`}</div>
        </section>
      </div>
    </div>
    <aside class="dash-side">
      <section class="side-card profile-card">
        <div class="panel-title">Játékos profil</div>
        <div class="profile-row"><img src="assets/portrait-hacker.jpg" alt=""><div><b>player</b><p class="muted">${escapeHtml(rankName())}</p><p class="muted">Szint ${state.level}</p></div></div>
        <div class="progress"><span style="width:${xpWidth}%"></span></div>
        <p class="muted">${state.xp} / ${need} XP</p>
        <ul class="stat-list">
          <li><span>Teljesített küldetés</span><b>${missionDone} / ${missions.length}</b></li>
          <li><span>Tananyag</span><b>${lessonDone} / ${lessons.length}</b></li>
          <li><span>Gyakorlat</span><b>${practiceDone} / ${practice.length}</b></li>
          <li><span>Jelvény</span><b>${owned.length} / ${achievementDefs.length}</b></li>
        </ul>
        <button type="button" class="action-button" data-nav="profile">PROFIL MEGNYITÁSA</button>
      </section>
      <section class="side-card">
        <div class="daily-head"><div class="panel-title">Napi kihívás</div><span id="dailyClock">${dailyRemain()}</span></div>
        <p>${escapeHtml(daily.q)}</p>
        ${dailyBlock}
        <p class="muted">+20 XP, naponta egyszer.</p>
      </section>
    </aside>
  </div>`;
}

function academyCase() {
  const mission = missions.find((item) => item.id === "archive");
  const done = isDone("archive");
  const flags = hintFlags("archive");
  const steps = mission.steps.map((step) => `<li class="${done || step.check() ? "done" : ""}">${done || step.check() ? "✓" : "○"} ${escapeHtml(step.text)}</li>`).join("");
  const hints = ARCHIVE_HINTS.map((text, index) => `<div class="hint-block"><button type="button" class="action-button" data-case-hint="${index}" ${done || flags[index] ? "disabled" : ""}>${flags[index] ? (index + 1) + ". TIPP NYITVA" : (index + 1) + ". TIPP · −15 XP"}</button>${flags[index] ? `<p class="hint">${escapeHtml(text)}</p>` : ""}</div>`).join("");
  const page = LAB_PAGES[state.casePage];
  const pageHtml = page
    ? `<article class="fake-page"><h3>${escapeHtml(page.title)}</h3>${page.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</article>`
    : `<p class="muted">Még nincs megnyitott belső oldal.</p>`;
  const explanation = done
    ? `<div class="panel"><div class="panel-title">MAGYARÁZAT</div><p>A cat a játék memóriájában lévő fájlt olvasta. A böngészősáv csak egy előre megírt lapot rajzolt ki, hálózati kérés nélkül. A kód két darabja szándékosan külön volt, hogy mindkét forrást megnézd. ${flags.some(Boolean) ? "A megnyitott tippek csökkentették a jutalmat, a magyarázat megmarad." : "Tipp nélkül a teljes jutalom járt."}</p><p class="muted">Kapott jutalom: ${missionReward(mission)} XP.</p></div>`
    : "";
  return `<div class="academy-case"><div class="case-hero"><img src="assets/detail-archive.jpg" alt=""><div><button type="button" class="action-button" data-academy="home">VISSZA A TÉRKÉPRE</button><div class="panel-title">${escapeHtml(mission.title)}</div><p class="muted">${escapeHtml(mission.difficulty)} · jutalom most ${missionReward(mission)} XP</p></div></div>
  <div class="panel"><div class="panel-title">${escapeHtml(mission.title)}</div><p>${escapeHtml(mission.story)}</p><p class="muted">${escapeHtml(mission.difficulty)} nehézség · jutalom most ${missionReward(mission)} XP. Minden megnyitott tipp 15 XP-t levon, a legkisebb jutalom 15 XP.</p><ul class="step-list">${steps}</ul></div>
  <div class="panel"><div class="panel-title">JÁTÉK BÖNGÉSZŐ</div><p class="muted">A cím csak ezt a lapot választja ki. Innen nem nyílik külső webhely.</p><form class="fake-browser" id="labForm"><div class="fake-bar"><input class="field" id="labAddress" value="${escapeHtml(state.casePage)}" autocomplete="off" spellcheck="false" aria-label="Belső cím" placeholder="archive.lab" ${done ? "disabled" : ""}><button class="action-button primary" type="submit" ${done ? "disabled" : ""}>MEGNYITÁS</button></div>${pageHtml}</form></div>
  <div class="panel"><div class="panel-title">VÁLASZ</div><form class="action-row" id="caseForm"><input class="field" id="caseAnswer" value="${escapeHtml(state.caseAnswer)}" autocomplete="off" aria-label="Ügyeletes kód" placeholder="A kód" ${done ? "disabled" : ""}><button class="action-button primary" type="submit" ${done ? "disabled" : ""}>ELLENŐRZÉS</button></form><p id="caseResult" class="hint">${escapeHtml(state.caseNote || "A hibás válasz nem teljesít. Előbb a fájl és a belső oldal is kell.")}</p></div>
  <div class="panel"><div class="panel-title">HÁROM TIPP</div>${hints}</div>
  ${explanation}</div>`;
}

function academyApp() {
  return academyView === "case" ? academyCase() : academyHome();
}

function missionsApp() {
  const doneCount = state.completed.filter((id) => missions.some((mission) => mission.id === id)).length;
  const cards = missions.map((mission, index) => {
    const done = isDone(mission.id);
    const steps = mission.steps.map((step) => `<li class="${done || step.check() ? "done" : ""}">${done || step.check() ? "✓" : "○"} ${escapeHtml(step.text)}</li>`).join("");
    return `<article class="mission"><h3>${String(index + 1).padStart(2, "0")} / ${escapeHtml(mission.title)} ${done ? "<span class='done-mark'>✓</span>" : ""}</h3><p>${escapeHtml(mission.story)}</p><p>${escapeHtml(mission.desc)}</p><ul class="step-list">${steps}</ul><small>${escapeHtml(mission.objective)} · Jutalom: ${mission.reward} XP</small><div class="action-row"><button type="button" class="action-button" data-hint="${mission.id}" ${done ? "disabled" : ""}>${done ? "TELJESÍTVE" : "HELYSZÍN MEGNYITÁSA"}</button></div></article>`;
  }).join("");
  return `<div class="panel"><div class="panel-title">✦ KÜLDETÉSKÖZPONT</div><div class="muted">A lépések a virtuális gép állapotát nézik. Egy gomb megnyomása önmagában nem zárja a feladatot.</div><div class="progress"><span style="width:${missions.length ? (doneCount / missions.length) * 100 : 0}%"></span></div><div class="muted">${doneCount} / ${missions.length} küldetés teljesítve</div></div>${cards}`;
}

function lessonsApp() {
  const cards = lessons.map((lesson) => {
    const done = !!state.lessonDone[lesson.id];
    return `<article class="mission"><h3>${escapeHtml(lesson.title)} ${done ? "<span class='done-mark'>✓</span>" : ""}</h3><p>${escapeHtml(lesson.text)}</p><small>Jutalom: ${lesson.reward} XP</small><div class="action-row"><button type="button" class="action-button" data-lesson="${lesson.id}">ELLENŐRZÉS</button></div></article>`;
  }).join("");
  return `<div class="panel"><div class="panel-title">LECKÉK</div><div class="muted">Az ellenőrzés a virtuális fájlrendszert vagy a Python kimenetét nézi. Ha a feltétel nem igaz, a lecke nyitva marad.</div></div>${cards}<p id="lessonResult" class="hint">Futtasd a feladatot a terminálban vagy a Python műhelyben, aztán ellenőrizd.</p>`;
}

function profileApp() {
  const need = state.level * 100;
  const badges = achievementDefs.map((item) => {
    const owned = state.achievements.includes(item.id);
    return `<article class="badge ${owned ? "" : "locked"}"><h3>${owned ? "✓" : "○"} ${escapeHtml(item.title)}</h3><p class="muted">${escapeHtml(item.desc)}</p></article>`;
  }).join("");
  const lessonCount = Object.keys(state.lessonDone).length;
  return `<div class="panel"><div class="panel-title">JÁTÉKOS</div><div class="rank-chip">${escapeHtml(rankName())}</div><div class="big-stat">LVL ${state.level}</div><p class="muted">${state.xp} / ${need} XP · ${lessonCount} / ${lessons.length} lecke · ${state.completed.length} küldetés</p><div class="progress"><span style="width:${Math.max(0, Math.min(100, (state.xp / need) * 100))}%"></span></div></div>
  <div class="action-row"><button type="button" class="action-button primary" id="profileSave">MENTÉS</button><button type="button" class="action-button" id="profileRestore">VISSZATÖLTÉS</button></div>
  <div class="panel"><div class="panel-title">JELVÉNYEK</div>${badges}</div>`;
}

function aboutApp() {
  const need = state.level * 100;
  return `<div class="panel"><div class="panel-title">HL NÉVJEGY</div><div class="big-stat">HACKER LIFE</div><p class="muted">Pixel-artos gyakorlóasztal. Szint: ${state.level} · ${state.xp} / ${need} XP</p></div>
  <div class="panel"><div class="panel-title">BIZTONSÁGI HATÁR</div><p class="muted">A terminál a játék virtuális fájlrendszerét használja, operációs rendszer-parancsot nem futtat. A hálózati vizsgálat előre rögzített, dokumentációs címeket mutat, csomagot nem küld. A Python a böngészőben fut, és a hálózati vagy folyamatkezelő hívásokat elutasítja. A jelszómező tartalma nem hagyja el a böngészőt.</p></div>
  <div class="hint">A MENTÉS gomb, a profil VISSZATÖLTÉS gombja és a Ctrl+S vagy Cmd+S ezt a böngészőt használja. Az ablakok húzhatók és méretezhetők.</div>`;
}

const renderers = {
  terminal: terminalApp,
  files: filesApp,
  network: networkApp,
  password: passwordApp,
  python: pythonApp,
  missions: missionsApp,
  lessons: lessonsApp,
  profile: profileApp,
  academy: academyApp,
  about: aboutApp
};

function isNarrow() {
  const host = $("#windowLayer");
  return !!host && host.clientWidth > 0 && host.clientWidth < 760;
}

function defaultFrame(index, app) {
  const host = $("#windowLayer");
  const width = host.clientWidth || 800;
  const height = host.clientHeight || 500;
  const narrow = width < 760;
  if (narrow) return {x: 0, y: 0, w: width, h: height, max: true};
  if (app === "academy") {
    const w = Math.min(1280, Math.max(720, width - 16));
    const h = Math.min(820, Math.max(520, height - 12));
    return {x: 8, y: 6, w, h, max: false};
  }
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
  if (!Object.keys(windows).length) return;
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
  const frame = saved || defaultFrame(cascade++, app);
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

function revealDesktop() {
  document.body.classList.remove("academy-front");
  if (windows.academy) windows.academy.classList.remove("is-front");
}

function presentAcademy() {
  document.body.classList.add("academy-front");
  state.currentApp = "academy";
  let win = windows.academy;
  const fresh = !win;
  if (!win) win = createWindow("academy");
  win.classList.remove("minimized");
  win.classList.add("maximized", "is-front");
  fitMax(win);
  syncMaxButton(win);
  if (fresh) fillWindow(win, "academy");
  Object.entries(windows).forEach(([name, other]) => {
    if (name !== "academy") other.classList.add("minimized");
  });
  focusWindow(win);
  closeMenus();
}

function openApp(app) {
  if (!renderers[app]) return;
  if (app === "academy") {
    presentAcademy();
    return;
  }
  revealDesktop();
  if (windows.academy) windows.academy.classList.add("minimized");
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
    if (result) result.textContent = "Vizsgálat kész: 2 szimulált eszköz található. A 192.0.2.10 oktatószerver, a 192.0.2.20 tesztkliens. Valós hálózati forgalom nem történt. A küldetés a terminál scan parancsát kéri.";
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
    state.passwordStrong = value.length >= 12 && score >= 3;
    gradeAll();
  });
  root.querySelectorAll("[data-example]").forEach((button) => {
    button.addEventListener("click", () => {
      const example = PY_EXAMPLES.find((item) => item.id === button.dataset.example);
      const field = root.querySelector("#pythonCode");
      if (example && field) field.value = example.code;
    });
  });
  root.querySelector("#pythonRetry")?.addEventListener("click", () => {
    pyodidePromise = null;
    pyState = "idle";
    pyError = "";
    loadPyodideRuntime().catch(() => {});
  });
  root.querySelector("#pythonRun")?.addEventListener("click", async () => {
    if (pyState !== "ready") return;
    const button = root.querySelector("#pythonRun");
    const output = root.querySelector("#pythonOutput");
    const code = root.querySelector("#pythonCode") ? root.querySelector("#pythonCode").value : "";
    pyRunning = true;
    paintPythonChrome();
    if (output) output.textContent = "";
    const status = root.querySelector("#pythonStatus");
    if (status) status.textContent = "Futtatás a betöltött értelmezőben…";
    const result = await executePython(code);
    state.pythonLast = {
      ok: !!result.ok,
      stdout: String(result.stdout || "").slice(0, 4000),
      stderr: String(result.stderr || "").slice(0, 2000),
      error: String(result.error || "").slice(0, 2000)
    };
    const liveOutput = document.querySelector("#pythonOutput");
    if (liveOutput) {
      liveOutput.textContent = result.ok
        ? (result.stdout || "(nincs kimenet)")
        : [result.error, result.stderr, result.stdout].filter(Boolean).join("\n");
    }
    pyRunning = false;
    paintPythonChrome();
    const liveStatus = document.querySelector("#pythonStatus");
    if (liveStatus && pyState === "ready") {
      liveStatus.textContent = result.blocked
        ? "A műhely elutasította a kódot. Nem futott le."
        : result.ok
          ? "A program lefutott az értelmezőben."
          : "A Python hibát jelzett. A kimenet alább látszik.";
    }
    gradeAll();
    save({silent: true});
  });
  if (root.querySelector("#pythonRun") && pyState !== "ready") loadPyodideRuntime().catch(() => {});
  root.querySelectorAll("[data-dir]").forEach((row) => {
    row.addEventListener("click", () => {
      const result = changeDir(row.dataset.dir);
      const message = root.querySelector("#fileMessage");
      if (!result.ok && message) message.textContent = result.error;
      if (result.ok) refreshIfOpen("files");
      gradeAll();
      save({silent: true});
    });
  });
  root.querySelectorAll("[data-edit]").forEach((row) => {
    row.addEventListener("click", () => {
      state.openFile = row.dataset.edit;
      rememberRead(state.openFile);
      refreshIfOpen("files");
      refreshIfOpen("academy");
      gradeAll();
      save({silent: true});
    });
  });
  root.querySelector("#fileSave")?.addEventListener("click", () => {
    const editor = root.querySelector("#fileEditor");
    const message = root.querySelector("#fileMessage");
    const result = writeFile(state.openFile, editor ? editor.value : "");
    if (message) message.textContent = result.ok ? "A virtuális fájl frissült." : result.error;
    gradeAll();
    save({silent: true});
  });
  root.querySelector("#newFile")?.addEventListener("click", () => {
    const name = root.querySelector("#newName").value.trim();
    const message = root.querySelector("#fileMessage");
    const result = name ? makeFile(name) : vfsFail("Adj meg egy nevet.");
    const text = result.ok ? "Fájl kész: " + result.value : result.error;
    if (result.ok) {
      state.openFile = result.value;
      rememberCommand("touch");
      refreshIfOpen("files");
    }
    const note = document.querySelector("#fileMessage") || message;
    if (note) note.textContent = text;
    gradeAll();
    save({silent: true});
  });
  root.querySelector("#newDir")?.addEventListener("click", () => {
    const name = root.querySelector("#newName").value.trim();
    const message = root.querySelector("#fileMessage");
    const result = name ? makeDir(name) : vfsFail("Adj meg egy nevet.");
    const text = result.ok ? "Mappa kész: " + result.value : result.error;
    if (result.ok) {
      rememberCommand("mkdir");
      refreshIfOpen("files");
    }
    const note = document.querySelector("#fileMessage") || message;
    if (note) note.textContent = text;
    gradeAll();
    save({silent: true});
  });
  root.querySelectorAll("[data-lesson]").forEach((button) => {
    button.addEventListener("click", () => {
      const lesson = lessons.find((item) => item.id === button.dataset.lesson);
      if (!lesson) return;
      const passed = lesson.check();
      if (passed) gradeLesson(lesson);
      const message = document.querySelector("#lessonResult");
      if (message) message.textContent = passed ? "Teljesül: " + lesson.title : "Még nem. " + lesson.hint;
    });
  });
  root.querySelector("#profileSave")?.addEventListener("click", () => save());
  root.querySelector("#profileRestore")?.addEventListener("click", () => restoreFromSave());
  root.querySelectorAll("[data-hint]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.hint;
      const app = {cli: "terminal", notebook: "files", net: "terminal", pass: "password", py: "python", archive: "academy"}[id];
      const mission = missions.find((item) => item.id === id);
      if (id === "archive") academyView = "case";
      if (app) openApp(app);
      if (id === "archive") refreshIfOpen("academy");
      if (mission) toast(mission.objective);
    });
  });
  root.querySelectorAll("[data-room]").forEach((button) => {
    button.addEventListener("click", () => {
      const room = ROOMS.find((item) => item.id === button.dataset.room);
      if (!room) return;
      academyPick = room.id;
      if (roomOpen(room)) academyView = "case";
      refreshIfOpen("academy");
    });
  });
  root.querySelectorAll("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.nav;
      if (target === "home") {
        academyView = "home";
        if (windows.academy) refreshIfOpen("academy");
        presentAcademy();
        return;
      }
      if (target === "save") {
        save();
        return;
      }
      if (target === "close") {
        revealDesktop();
        return;
      }
      if (renderers[target]) openApp(target);
    });
  });
  root.querySelectorAll("[data-academy]").forEach((button) => {
    button.addEventListener("click", () => {
      academyView = button.dataset.academy === "case" ? "case" : "home";
      refreshIfOpen("academy");
    });
  });
  root.querySelectorAll("[data-practice]").forEach((button) => {
    button.addEventListener("click", () => {
      const app = {cli: "terminal", notebook: "files", net: "terminal", pass: "password", py: "python"}[button.dataset.practice];
      const mission = missions.find((item) => item.id === button.dataset.practice);
      if (app) openApp(app);
      if (mission) toast(mission.objective);
    });
  });
  root.querySelector("#labForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const addr = normalizeLabAddress(root.querySelector("#labAddress").value);
    if (!LAB_PAGES[addr]) state.caseNote = "Nincs ilyen oldal a gyakorlóhálón. Külső webhely nem nyílik.";
    else {
      state.casePage = addr;
      if (!state.caseSeen.includes(addr)) state.caseSeen.push(addr);
      state.caseNote = "A lap a játékban jelent meg.";
      gradeAll();
    }
    refreshIfOpen("academy");
    save({silent: true});
  });
  root.querySelector("#caseForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = root.querySelector("#caseAnswer").value;
    state.caseAnswer = value;
    const codeOk = normalizeCode(value) === "LAMPION";
    const readOk = state.readFiles.includes("/home/player/archive/board.txt");
    const pageOk = state.caseSeen.includes("archive.lab/board");
    if (!codeOk) state.caseNote = "Ez nem az ügyeletes kód. A két felet a fájl és a hirdetőtábla őrzi.";
    else if (!readOk || !pageOk) state.caseNote = "A kód stimmel, de előbb olvasd el a táblát, és nyisd meg az archive.lab/board oldalt.";
    else state.caseNote = "A kód helyes.";
    gradeAll();
    refreshIfOpen("academy");
    save({silent: true});
  });
  root.querySelectorAll("[data-case-hint]").forEach((button) => {
    button.addEventListener("click", () => {
      if (isDone("archive")) return;
      const index = Number(button.dataset.caseHint);
      const flags = hintFlags("archive");
      if (!flags[index]) {
        flags[index] = true;
        state.caseNote = "Tipp megnyitva. A jutalom 15 XP-vel kevesebb.";
        toast("Tipp megnyitva. A jutalom 15 XP-vel kevesebb.");
      }
      refreshIfOpen("academy");
      save({silent: true});
    });
  });
  root.querySelector("#dailyForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.dailyDate === todayKey()) return;
    const daily = dailyChallenge();
    const given = foldAnswer(root.querySelector("#dailyAnswer").value);
    const ok = daily.accept.some((item) => foldAnswer(item) === given);
    const result = root.querySelector("#dailyResult");
    if (!ok) {
      if (result) result.textContent = "Ez még nem a válasz. A nap nyitva marad.";
      return;
    }
    state.dailyDate = todayKey();
    addXP(20);
    toast("Napi kihívás kész! +20 XP");
    refreshIfOpen("academy");
    refreshIfOpen("profile");
    save({silent: true});
  });
}

function filesDirty() {
  const editor = document.querySelector("#fileEditor");
  if (!editor || !state.openFile) return false;
  const node = vfsNode(state.openFile);
  return !!node && node.type === "file" && editor.value !== node.content;
}

function restoreFromSave() {
  if (!localStorage.getItem("hackerLifeSave")) {
    toast("Nincs mentett játékállás.");
    return;
  }
  load();
  ensureVfs();
  updateStats();
  Object.keys(windows).forEach((app) => fillWindow(windows[app], app));
  toast("Játékállás visszatöltve.");
}

const PY_BLOCK = /\b(subprocess|socket|urllib|requests|http\.client|ctypes|webbrowser|pyodide)\b|\bos\.system\b|\bfetch\s*\(/i;
const PYODIDE_SRC = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
const PYODIDE_INDEX = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
let pyState = "idle";
let pyError = "";
let pyRunning = false;

function pythonStatusText() {
  if (pyState === "loading") return "A Python értelmező betöltése a cdn.jsdelivr.net címről…";
  if (pyState === "ready") return "A Python értelmező kész. A Futtatás a begépelt kódot futtatja.";
  if (pyState === "error") return pyError;
  return "A Python értelmező még nincs betöltve.";
}

function paintPythonChrome() {
  const status = document.querySelector("#pythonStatus");
  const button = document.querySelector("#pythonRun");
  const retry = document.querySelector("#pythonRetry");
  const loader = document.querySelector("#pythonLoader");
  if (status && !(pyRunning && pyState === "ready")) {
    status.dataset.state = pyState;
    status.textContent = pythonStatusText();
  }
  if (button) button.disabled = pyState !== "ready" || pyRunning;
  if (retry) retry.hidden = pyState !== "error";
  if (loader) loader.hidden = pyState !== "loading";
}

function explainPyodide(error) {
  const message = String(error && error.message ? error.message : error).slice(0, 280);
  if (message === "cdn" || /failed to fetch|networkerror|network error|load failed/i.test(message)) {
    return "A Python értelmező nem tölthető le a cdn.jsdelivr.net címről. Ez hálózati vagy CDN-hiba, a kód nem futott le.";
  }
  if (message === "api") {
    return "A Pyodide szkript lejött, de a loadPyodide függvény hiányzik belőle. A CDN-es fájl nem a várt értelmező, a kód nem futott le.";
  }
  return "A Python értelmező inicializálása meghiúsult: " + message + ". Gyakori ok a cdn.jsdelivr.net elérése vagy a hálózat. A kód nem futott le.";
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (typeof window.loadPyodide === "function") {
      resolve();
      return;
    }
    document.querySelectorAll(`script[src="${src}"]`).forEach((node) => node.remove());
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => {
      if (typeof window.loadPyodide === "function") resolve();
      else reject(new Error("api"));
    };
    script.onerror = () => reject(new Error("cdn"));
    document.head.appendChild(script);
  });
}

function loadPyodideRuntime() {
  if (pyodidePromise) return pyodidePromise;
  pyState = "loading";
  pyError = "";
  paintPythonChrome();
  pyodidePromise = (async () => {
    await loadScript(PYODIDE_SRC);
    if (typeof window.loadPyodide !== "function") throw new Error("api");
    return window.loadPyodide({indexURL: PYODIDE_INDEX});
  })().then((py) => {
    pyState = "ready";
    paintPythonChrome();
    return py;
  }).catch((error) => {
    pyodidePromise = null;
    pyState = "error";
    pyError = explainPyodide(error);
    paintPythonChrome();
    throw error;
  });
  return pyodidePromise;
}

async function executePython(code) {
  if (PY_BLOCK.test(code)) {
    return {ok: false, blocked: true, stdout: "", stderr: "", error: "Ez a műhely nem kapcsolódik más gépekhez, és nem indít rendszerprogramot."};
  }
  let py;
  try {
    py = await loadPyodideRuntime();
  } catch (error) {
    return {ok: false, stdout: "", stderr: "", error: pyError || explainPyodide(error)};
  }
  let stdout = "";
  let stderr = "";
  try {
    py.setStdout({batched: (text) => { stdout += text; }});
    py.setStderr({batched: (text) => { stderr += text; }});
    await py.runPythonAsync(code);
    return {ok: true, stdout, stderr, error: ""};
  } catch (error) {
    return {ok: false, stdout, stderr, error: String(error && error.message ? error.message : error)};
  }
}

function closeMenus() {
  document.querySelectorAll(".menu-pop").forEach((menu) => { menu.hidden = true; });
  const start = $("#startMenu");
  if (start) start.hidden = true;
  document.querySelectorAll(".menu-btn, #startButton").forEach((button) => button.setAttribute("aria-expanded", "false"));
}

function restoreSession() {
  presentAcademy();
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
  const remain = document.querySelector("#dailyClock");
  if (remain) remain.textContent = dailyRemain();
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
$("#restoreMenu").addEventListener("click", () => { closeMenus(); restoreFromSave(); });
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
ensureVfs();
updateStats();
grantAchievements();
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
