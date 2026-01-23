// main.js - COMPLETO e corretto
import { Game } from "./Game.js";

let game = null;

// Permette a Game._playAITurnSlow di chiedere un re-render
window.requestRender = () => render();

const CATEGORY_LABELS = {
  ones:"Assi",twos:"Due",threes:"Tre",fours:"Quattro",fives:"Cinque",sixes:"Sei",
  pair:"Coppia",twoPairs:"Doppia Coppia",threeOfKind:"Tris",fourOfKind:"Poker",
  fullHouse:"Full",smallStraight:"Scala piccola",largeStraight:"Scala grande",
  yahtzee:"Yahtzee",chance:"Chance"
};

document.addEventListener("DOMContentLoaded", () => { 
  initUI(); 
  initPWA(); 
  restoreOrAskGameMode(); 
});

function initUI() {
  document.getElementById("newGameBtn").addEventListener("click", openModeDialog);
  document.getElementById("rollBtn").addEventListener("click", () => {
    if (!game) return;
    if (game.isFinished) { showToast("Partita conclusa. Avvia una nuova partita."); return; }
    if (game.rollsLeft <= 0) { showToast("Nessun lancio rimasto. Assegna un punteggio."); return; }
    if (game.isAiTurnInProgress) return; // ← AGGIUNTO: blocca input durante turno AI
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
  if (loaded && !loaded.isFinished) { 
    game = loaded; 
    render(); 
    showToast("Partita ripristinata."); 
  } else { 
    openModeDialog(); 
  }
}

function render() {
  if (!game) return;
  
  // Status con AI turn indicator
const playerName = game.currentPlayer.name + (game.currentPlayer.isAI ? " (AI)" : "");
const aiStatus = game.isAiTurnInProgress ? " 🤖 sta pensando..." : "";
document.getElementById("currentPlayerName").textContent = playerName + aiStatus;
document.getElementById("turnCounter").textContent = `${game.turnNumber}`;
document.getElementById("rollsLeft").textContent = `${game.rollsLeft}`;

  
  renderDice();
  renderScoreboard();
  renderLeaderboard();
  
  if (game.isFinished) {
    showToast("Partita finita! Controlla la classifica.");
  }
}

function renderDice() {
  const container = document.getElementById("diceContainer");
  container.innerHTML = "";
  game.dice.forEach(die => {
    const el = document.createElement("div");
    el.className = `die${die.locked ? " locked" : ""} show-${die.value}`;
    el.dataset.id = die.id;
    
    el.innerHTML = `
      <div class="cube">
        <div class="face front">
          <div class="pip"></div><div class="pip"></div><div class="pip"></div>
          <div class="pip"></div><div class="pip"></div><div class="pip"></div>
          <div class="pip"></div><div class="pip"></div><div class="pip"></div>
        </div>
        <div class="face back">
          <div class="pip"></div><div class="pip"></div><div class="pip"></div>
          <div class="pip"></div><div class="pip"></div><div class="pip"></div>
          <div

function renderScoreboard() {
  const container = document.getElementById("scoreboardContainer");
  container.innerHTML = "";
  const labelCell = document.createElement("div"); 
  labelCell.className = "score-cell-label"; 
  labelCell.textContent = "Categoria"; 
  container.appendChild(labelCell);
  
  game.players.forEach(p => { 
    const cell = document.createElement("div"); 
    cell.className = "score-cell-label"; 
    cell.textContent = p.name; 
    container.appendChild(cell); 
  });
  
  const categoriesOrder = ["ones","twos","threes","fours","fives","sixes","pair","twoPairs","threeOfKind","fourOfKind","fullHouse","smallStraight","largeStraight","yahtzee","chance"];
  categoriesOrder.forEach(cat => {
    const label = document.createElement("div"); 
    label.className = "score-cell-label"; 
    label.textContent = CATEGORY_LABELS[cat]; 
    container.appendChild(label);

    game.players.forEach(player => {
      const cell = document.createElement("div"); 
      const entry = player.scorecard[cat]; 
      cell.className = "score-cell";
      
      if (entry.used) { 
        cell.classList.add("assigned"); 
        cell.textContent = entry.value ?? 0; 
      } else if (player === game.currentPlayer && !game.isFinished && !game.isAiTurnInProgress) {
        cell.classList.add("available"); 
        cell.textContent = calcPreview(cat);
        cell.addEventListener("click", () => {
          if (game.rollsLeft === 3) { 
            showToast("Devi lanciare almeno una volta prima di assegnare."); 
            return; 
          }
          const ok = game.assignScore(cat);
          if (!ok) showToast("Categoria già usata o non valida."); else render();
        });
      } else { 
        cell.classList.add("disabled"); 
        cell.textContent = entry.value != null ? entry.value : "-"; 
      }
      container.appendChild(cell);
    });
  });
  
  const totalLabel = document.createElement("div"); 
  totalLabel.className = "score-cell-label"; 
  totalLabel.textContent = "Totale"; 
  container.appendChild(totalLabel);
  
  game.players.forEach(p => { 
    const cell = document.createElement("div"); 
    cell.className = "score-cell assigned"; 
    cell.textContent = p.totalScore; 
    container.appendChild(cell); 
  });
}

function calcPreview(category) {
  const values = game.diceValues;
  const calc = {
    countFaces(vals) { const m = new Map(); vals.forEach(v => m.set(v, (m.get(v) || 0) + 1)); return m; },
    upper(vals,
