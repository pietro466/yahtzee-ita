import { Game } from "./Game.js";

let game = null;
const CATEGORY_LABELS = {
  ones:"Assi",twos:"Due",threes:"Tre",fours:"Quattro",fives:"Cinque",sixes:"Sei",
  pair:"Coppia",twoPairs:"Doppia Coppia",threeOfKind:"Tris",fourOfKind:"Poker",
  fullHouse:"Full",smallStraight:"Scala piccola",largeStraight:"Scala grande",
  yahtzee:"Yahtzee",chance:"Chance"
};

document.addEventListener("DOMContentLoaded", () => { initUI(); initPWA(); restoreOrAskGameMode(); });

function initUI() {
  document.getElementById("newGameBtn").addEventListener("click", openModeDialog);
  document.getElementById("rollBtn").addEventListener("click", () => {
    if (!game) return;
    if (game.isFinished) { showToast("Partita conclusa. Avvia una nuova partita."); return; }
    if (game.rollsLeft <= 0) { showToast("Nessun lancio rimasto. Assegna un punteggio."); return; }
    game.dice.forEach(d => {
      const el = document.querySelector(`.die[data-id="${d.id}"]`);
      if (el && !d.locked) { el.classList.add("rolling"); setTimeout(() => el.classList.remove("rolling"), 600); }
    });
    game.rollDice();
    render();
  });
  document.getElementById("startGameBtn").addEventListener("click", () => {
    const mode = document.getElementById("gameModeSelect").value;
    const count = parseInt(document.getElementById("playerCountInput").value, 10);
    game = Game.newGame({ mode, playerCount: count });
    closeModeDialog();
    render();
    showToast(`Nuova partita: ${mode === "single" ? "Single player" : mode === "ai" ? "Vs Computer" : "Multiplayer locale"}`);
  });
  document.getElementById("cancelGameBtn").addEventListener("click", closeModeDialog);
}

function restoreOrAskGameMode() {
  const loaded = Game.loadFromStorage();
  if (loaded && !loaded.isFinished) { game = loaded; render(); showToast("Partita ripristinata."); }
  else { openModeDialog(); }
}

function render() {
  if (!game) return;
  document.getElementById("currentPlayerName").textContent = game.currentPlayer.name + (game.currentPlayer.isAI ? " (AI)" : "");
  document.getElementById("turnCounter").textContent = `${game.turnNumber}`;
  document.getElementById("rollsLeft").textContent = `${game.rollsLeft}`;
  renderDice(); renderScoreboard(); renderLeaderboard();
  if (game.isFinished) showToast("Partita finita! Controlla la classifica.");
}

function renderDice() {
  const container = document.getElementById("diceContainer");
  container.innerHTML = "";
  game.dice.forEach(die => {
    const el = document.createElement("div");
    el.className = "die" + (die.locked ? " locked" : "");
    el.dataset.id = die.id;
    el.addEventListener("click", () => {
      if (!game || game.isFinished || game.currentPlayer.isAI) return;
      game.toggleDieLock(die.id);
      renderDice();
    });
    const face = document.createElement("div");
    face.className = "die-face";
    const pipPositions = {1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
    for (let i = 1; i <= 9; i++) {
      const pip = document.createElement("div");
      pip.className = "pip";
      if (pipPositions[die.value].includes(i)) pip.classList.add("visible");
      face.appendChild(pip);
    }
    el.appendChild(face);
    container.appendChild(el);
  });
}

function renderScoreboard() {
  const container = document.getElementById("scoreboardContainer");
  container.innerHTML = "";
  const labelCell = document.createElement("div"); labelCell.className = "score-cell-label"; labelCell.textContent = "Categoria"; container.appendChild(labelCell);
  game.players.forEach(p => { const cell = document.createElement("div"); cell.className = "score-cell-label"; cell.textContent = p.name; container.appendChild(cell); });
  const categoriesOrder = ["ones","twos","threes","fours","fives","sixes","pair","twoPairs","threeOfKind","fourOfKind","fullHouse","smallStraight","largeStraight","yahtzee","chance"];
  categoriesOrder.forEach(cat => {
    const label = document.createElement("div"); label.className = "score-cell-label"; label.textContent = CATEGORY_LABELS[cat]; container.appendChild(label);
    game.players.forEach(player => {
      const cell = document.createElement("div"); const entry = player.scorecard[cat]; cell.className = "score-cell";
      if (entry.used) { cell.classList.add("assigned"); cell.textContent = entry.value ?? 0; }
      else if (player === game.currentPlayer && !game.isFinished) {
        cell.classList.add("available"); cell.textContent = calcPreview(cat);
        cell.addEventListener("click", () => {
          if (game.rollsLeft === 3) { showToast("Devi lanciare almeno una volta prima di assegnare."); return; }
          const ok = game.assignScore(cat);
          if (!ok) showToast("Categoria già usata o non valida."); else render();
        });
      } else { cell.classList.add("disabled"); cell.textContent = entry.value != null ? entry.value : "-"; }
      container.appendChild(cell);
    });
  });
  const totalLabel = document.createElement("div"); totalLabel.className = "score-cell-label"; totalLabel.textContent = "Totale"; container.appendChild(totalLabel);
  game.players.forEach(p => { const cell = document.createElement("div"); cell.className = "score-cell assigned"; cell.textContent = p.totalScore; container.appendChild(cell); });
}

function calcPreview(category) {
  const values = game.diceValues;
  const calc = {
    countFaces(vals) { const m = new Map(); vals.forEach(v => m.set(v, (m.get(v) || 0) + 1)); return m; },
    upper(vals, face) { return vals.filter(v => v === face).reduce((a,b)=>a+b,0); },
    sum(vals) { return vals.reduce((a,b)=>a+b,0); },
    pair(vals) { const c = this.countFaces(vals); const pairs = []; for (const [val,count] of c.entries()) if (count>=2) pairs.push(val); if (!pairs.length) return 0; return Math.max(...pairs)*2; },
    twoPairs(vals) { const c = this.countFaces(vals); const pairs = []; for (const [val,count] of c.entries()) if (count>=2) pairs.push(val); if (pairs.length < 2) return 0; pairs.sort((a,b)=>b-a); return pairs[0]*2 + pairs[1]*2; },
    three(vals) { const c = this.countFaces(vals); for (const [val,count] of c.entries()) if (count>=3) return val*3; return 0; },
    four(vals) { const c = this.countFaces(vals); for (const [val,count] of c.entries()) if (count>=4) return val*4; return 0; },
    full(vals) { const c = this.countFaces(vals); let t=false, tw=false; for (const count of c.values()) { if (count===3) t=true; if (count===2) tw=true; } return (t && tw) ? 25 : 0; },
    small(vals) { const set = new Set(vals); return [1,2,3,4,5].every(v=>set.has(v)) ? 15 : 0; },
    large(vals) { const set = new Set(vals); return [2,3,4,5,6].every(v=>set.has(v)) ? 20 : 0; },
    yahtzee(vals) { return vals.every(v=>v===vals[0]) ? 50 : 0; },
    chance(vals) { return this.sum(vals); }
  };
  const scores = {
    ones: calc.upper(values,1), twos: calc.upper(values,2), threes: calc.upper(values,3),
    fours: calc.upper(values,4), fives: calc.upper(values,5), sixes: calc.upper(values,6),
    pair: calc.pair(values), twoPairs: calc.twoPairs(values), threeOfKind: calc.three(values),
    fourOfKind: calc.four(values), fullHouse: calc.full(values), smallStraight: calc.small(values),
    largeStraight: calc.large(values), yahtzee: calc.yahtzee(values), chance: calc.chance(values)
  };
  return scores[category] ?? 0;
}

function renderLeaderboard() {
  const ul = document.getElementById("leaderboardList"); ul.innerHTML = "";
  Game.loadLeaderboard().forEach(e => {
    const li = document.createElement("li"); li.className = "leaderboard-item";
    const nameSpan = document.createElement("span"); nameSpan.textContent = e.name;
    const scoreSpan = document.createElement("span"); scoreSpan.textContent = e.score;
    li.appendChild(nameSpan); li.appendChild(scoreSpan); ul.appendChild(li);
  });
}

function openModeDialog() { document.getElementById("modeDialog").classList.remove("hidden"); }
function closeModeDialog() { document.getElementById("modeDialog").classList.add("hidden"); }

let toastTimeout = null;
function showToast(msg) {
  const el = document.getElementById("toast"); el.textContent = msg; el.classList.add("visible");
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { el.classList.remove("visible"); }, 2200);
}

function initPWA() { if ("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js").catch(() => {}); }