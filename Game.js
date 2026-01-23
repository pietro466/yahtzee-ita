// Game.js
import { Dice } from "./Dice.js";
import { Player } from "./Player.js";
import { ScoreCalculator } from "./ScoreCalculator.js";
import { AIPlayer } from "./AIPlayer.js";

const STORAGE_KEY = "yahtzee_ita_state_v1";
const LEADERBOARD_KEY = "yahtzee_ita_leaderboard_v1";

// piccola utility per delay
const sleep = ms => new Promise(res => setTimeout(res, ms));

export class Game {
  constructor() {
    this.dice = [0,1,2,3,4].map(id => new Dice(id));
    this.players = [];
    this.currentPlayerIndex = 0;
    this.turnNumber = 1;
    this.rollsLeft = 3;
    this.totalTurns = 15;
    this.isFinished = false;
    this.mode = "single";
    this.isAiTurnInProgress = false; // blocca input utente mentre gioca l'AI
  }

  static newGame({ mode, playerCount }) {
    const g = new Game();
    g.mode = mode;
    if (mode === "single") {
      g.players.push(new Player(0, "Giocatore 1", false));
    } else if (mode === "local") {
      const count = Math.max(2, Math.min(playerCount || 2, 4));
      for (let i = 0; i < count; i++) {
        g.players.push(new Player(i, `Player ${i+1}`, false));
      }
    } else if (mode === "ai") {
      g.players.push(new Player(0, "Tu", false));
      g.players.push(new Player(1, "Computer", true));
    }
    g.save();
    return g;
  }

  static loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      const g = new Game();
      g.dice = data.dice.map(Dice.fromJSON);
      g.players = data.players.map(Player.fromJSON);
      g.currentPlayerIndex = data.currentPlayerIndex;
      g.turnNumber = data.turnNumber;
      g.rollsLeft = data.rollsLeft;
      g.totalTurns = data.totalTurns;
      g.isFinished = data.isFinished;
      g.mode = data.mode;
      g.isAiTurnInProgress = false;
      return g;
    } catch {
      return null;
    }
  }

  static clearSaved() {
    localStorage.removeItem(STORAGE_KEY);
  }

  save() {
    const data = {
      dice: this.dice.map(d => d.serialize()),
      players: this.players.map(p => p.serialize()),
      currentPlayerIndex: this.currentPlayerIndex,
      turnNumber: this.turnNumber,
      rollsLeft: this.rollsLeft,
      totalTurns: this.totalTurns,
      isFinished: this.isFinished,
      mode: this.mode
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  static loadLeaderboard() {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  static updateLeaderboard(entries) {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  get diceValues() {
    return this.dice.map(d => d.value);
  }

  rollDice() {
    if (this.rollsLeft <= 0 || this.isFinished) return;
    if (this.isAiTurnInProgress) return;
    this.dice.forEach(d => d.roll());
    this.rollsLeft -= 1;
    this.save();
  }

  toggleDieLock(id) {
    if (this.rollsLeft === 3) return;
    if (this.isAiTurnInProgress) return;
    const die = this.dice.find(d => d.id === id);
    if (!die) return;
    die.toggleLock();
    this.save();
  }

  assignScore(category) {
    if (this.isFinished) return false;
    if (this.isAiTurnInProgress) return false;
    const player = this.currentPlayer;
    if (!player.scorecard[category] || player.scorecard[category].used) return false;
    const scores = ScoreCalculator.allScores(this.diceValues);
    const value = scores[category] ?? 0;
    player.setScore(category, value);
    this.dice.forEach(d => d.resetLock());
    this.rollsLeft = 3;
    this._advanceTurn();
    this.save();
    return true;
  }

  _advanceTurn() {
    const allUsed = this.players.every(p => p.availableCategories().length === 0);
    if (allUsed || this.turnNumber >= this.totalTurns * this.players.length) {
      this.isFinished = true;
      this._updateLeaderboardOnFinish();
      Game.clearSaved();
      return;
    }
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    if (this.currentPlayerIndex === 0) {
      this.turnNumber += 1;
    }

    // Se il prossimo è AI, avvia il turno AI "spettacolare"
    if (this.currentPlayer.isAI && !this.isFinished) {
      this._playAITurnSlow();
    }
  }

  async _playAITurnSlow() {
    // Evita input utente
    this.isAiTurnInProgress = true;
    this.save();

    // Garantiamo che i dadi siano sbloccati all'inizio del turno AI
    this.dice.forEach(d => d.resetLock());
    this.rollsLeft = 3;
    this.save();

    // 3 lanci massimi
    while (this.rollsLeft > 0) {
      // Piccola pausa prima del lancio (così l'utente vede)
      await sleep(600);
      this.dice.forEach(d => d.roll());
      this.rollsLeft -= 1;
      this.save();
      // Notifica UI (se main.js fa render periodico)
      if (typeof window !== "undefined" && window.requestRender) {
        window.requestRender();
      }

      // Se ci sono lanci rimasti, decidiamo i lock e mostriamo il risultato
      if (this.rollsLeft > 0) {
        AIPlayer.chooseLocks(this.dice, this.rollsLeft);
        this.save();
        if (typeof window !== "undefined" && window.requestRender) {
          window.requestRender();
        }
        await sleep(600);
      }
    }

    // Dopo gli ultimi dadi, scegliamo categoria
    const category = AIPlayer.chooseCategory(this.currentPlayer, this.diceValues);
    if (category) {
      const scores = ScoreCalculator.allScores(this.diceValues);
      const value = scores[category] ?? 0;
      this.currentPlayer.setScore(category, value);
    }

    // Reset dadi per prossimo giocatore
    this.dice.forEach(d => d.resetLock());
    this.rollsLeft = 3;

    // turno AI finito
    this.isAiTurnInProgress = false;
    this._advanceTurn();
    this.save();

    if (typeof window !== "undefined" && window.requestRender) {
      window.requestRender();
    }
  }

  _updateLeaderboardOnFinish() {
    const leaderboard = Game.loadLeaderboard();
    this.players.forEach(p => {
      leaderboard.push({
        name: p.name,
        score: p.totalScore,
        date: new Date().toISOString()
      });
    });
    leaderboard.sort((a,b) => b.score - a.score);
    Game.updateLeaderboard(leaderboard.slice(0, 20));
  }
}
