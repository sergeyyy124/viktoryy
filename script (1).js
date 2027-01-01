const $ = id => document.getElementById(id);
const VALUES = [100, 200, 300, 400, 500];
let teams = [], used = new Set(), current = null, selected = null, confettiFrame = 0;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  window.scrollTo(0, 0);
}

// Настройка команд
function addTeamInput() {
  const count = $("teamInputs").children.length;
  if (count >= 4) return;
  const input = el("input");
  input.type = "text";
  input.maxLength = 24;
  input.placeholder = "Название команды " + (count + 1);
  input.setAttribute("aria-label", input.placeholder);
  $("teamInputs").append(input);
  updateTeamButtons();
}
function updateTeamButtons() {
  const count = $("teamInputs").children.length;
  $("addTeam").disabled = count >= 4;
  $("removeTeam").disabled = count <= 2;
}
$("startBtn").onclick = () => show("setup");
$("addTeam").onclick = addTeamInput;
$("removeTeam").onclick = () => { $("teamInputs").lastElementChild.remove(); updateTeamButtons(); };
$("playBtn").onclick = () => {
  teams = [...$("teamInputs").children].map((input, i) => ({ name: input.value.trim() || "Команда " + (i + 1), score: 0 }));
  used.clear();
  renderBoard();
  show("game");
};

// Табло и поле
function renderScores() {
  ["scores", "qScores"].forEach(id => $(id).replaceChildren(...teams.map(team => {
    const box = el("div", "score", team.name);
    box.append(el("b", "", team.score));
    return box;
  })));
}
function renderBoard() {
  renderScores();
  $("board").replaceChildren();
  CATEGORIES.forEach((cat, c) => {
    const head = el("div", "cat");
    head.append(el("i", "", cat.icon), el("span", "", cat.name.toUpperCase()));
    $("board").append(head);
    VALUES.forEach((value, q) => {
      const cell = el("button", "cell", value);
      cell.setAttribute("aria-label", cat.name + ", " + value);
      cell.disabled = used.has(c + "-" + q);
      cell.onclick = () => openQuestion(c, q);
      $("board").append(cell);
    });
  });
}

// Вопрос
function openQuestion(c, q) {
  const cat = CATEGORIES[c];
  current = { key: c + "-" + q, value: VALUES[q], answer: cat.questions[q][1] };
  selected = null;
  $("qMeta").textContent = cat.icon + " " + cat.name + ", " + current.value + " баллов";
  $("qText").textContent = cat.questions[q][0];
  $("answer").textContent = "";
  $("answer").classList.remove("show");
  $("showBtn").hidden = false;
  $("judge").hidden = true;
  $("no").textContent = $("penalty").checked ? "− СНЯТЬ БАЛЛЫ" : "− НЕ ЗАСЧИТЫВАТЬ БАЛЛЫ";
  $("pick").replaceChildren(...teams.map((team, i) => {
    const button = el("button", "btn", team.name);
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      selected = i;
      [...$("pick").children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      updateJudge();
    };
    return button;
  }));
  updateJudge();
  show("question");
}
function updateJudge() {
  $("yes").disabled = selected === null;
  $("no").disabled = $("penalty").checked && selected === null;
  $("hint").textContent = selected === null ? "Выберите команду, которая отвечала" : "Отвечала команда: " + teams[selected].name;
}
$("showBtn").onclick = () => {
  $("answer").textContent = current.answer;
  $("answer").classList.add("show");
  $("showBtn").hidden = true;
  $("judge").hidden = false;
};
function finishQuestion(sign) {
  if (used.has(current.key)) return; // защита от двойного нажатия
  if (selected !== null) teams[selected].score += sign * current.value;
  used.add(current.key);
  renderBoard();
  if (used.size === CATEGORIES.length * VALUES.length) showFinal();
  else show("game");
}
$("yes").onclick = () => finishQuestion(1);
$("no").onclick = () => finishQuestion($("penalty").checked ? -1 : 0);

// Финал: команды с равным счётом делят место
function showFinal() {
  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const winners = sorted.filter(t => t.score === sorted[0].score);
  $("winner").textContent = (winners.length > 1 ? "Ничья: " : "") + winners.map(t => t.name).join(" и ");
  const medals = ["🥇", "🥈", "🥉"];
  $("ranking").replaceChildren(...sorted.map(team => {
    const place = sorted.findIndex(t => t.score === team.score);
    const row = el("li", place === 0 ? "first" : "");
    row.append(el("span", "", (medals[place] || "🎖️") + " " + (place + 1) + " место: " + team.name), el("b", "", team.score));
    return row;
  }));
  show("final");
  startConfetti();
}
function startConfetti() {
  const canvas = $("confetti"), ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const colors = ["#ffc83d", "#2f7bff", "#8b4dff", "#ff5d8f", "#fff"];
  const pieces = Array.from({ length: 180 }, (_, i) => ({
    x: Math.random() * canvas.width, y: -Math.random() * canvas.height,
    speed: 2 + Math.random() * 4, angle: Math.random() * 6, color: colors[i % colors.length]
  }));
  cancelAnimationFrame(confettiFrame);
  (function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.y += p.speed;
      p.angle += 0.08;
      if (p.y > canvas.height) p.y = -20;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + Math.sin(p.angle) * 20, p.y, 10, 16 * Math.abs(Math.cos(p.angle)));
    });
    confettiFrame = requestAnimationFrame(draw);
  })();
}
$("againBtn").onclick = () => {
  cancelAnimationFrame(confettiFrame);
  $("confetti").getContext("2d").clearRect(0, 0, $("confetti").width, $("confetti").height);
  show("setup"); // названия команд сохраняются
};

addTeamInput();
addTeamInput();
addTeamInput();
