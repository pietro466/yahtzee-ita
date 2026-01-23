// AIPlayer.js
import { ScoreCalculator } from "./ScoreCalculator.js";

export class AIPlayer {
  /**
   * Sceglie la categoria migliore tra quelle disponibili, con qualche regola extra:
   * - Preferisce completare la sezione superiore se è vicino al bonus.
   * - Usa Chance solo se non ha altre buone opzioni.
   */
  static chooseCategory(player, diceValues) {
    const scores = ScoreCalculator.allScores(diceValues);
    const available = player.availableCategories();
    if (available.length === 0) return null;

    // 1) Sezione superiore: se siamo vicini al bonus, favoriamo le facce che aiutano.
    const upperKeys = ["ones","twos","threes","fours","fives","sixes"];
    const upperLeft = upperKeys.filter(k => available.includes(k));
    const currentUpper = player.upperSectionTotal;
    const bonusTarget = 63;
    const nearBonus = bonusTarget - currentUpper <= 10; // vicino al bonus

    let bestCat = available[0];
    let bestScore = -1;

    for (const cat of available) {
      const s = scores[cat] ?? 0;
      let scoreAdj = s;

      // Sezione superiore: se vicino al bonus, aggiungiamo un piccolo peso.
      if (nearBonus && upperKeys.includes(cat) && s > 0) {
        scoreAdj += 5;
      }

      // Chance: penalizziamo un po', così non la usa subito.
      if (cat === "chance") {
        scoreAdj -= 3;
      }

      // Yahtzee: se effettivamente è un Yahtzee, enorme priorità.
      if (cat === "yahtzee" && s === 50) {
        scoreAdj += 30;
      }

      if (scoreAdj > bestScore) {
        bestScore = scoreAdj;
        bestCat = cat;
      }
    }

    return bestCat;
  }

  /**
   * Strategia di lock spettacolare ma semplice:
   * - Se ha quasi una scala, blocca la sequenza.
   * - Se ha tris o poker, blocca quel valore.
   * - Altrimenti blocca i 3 dadi più alti.
   */
  static chooseLocks(diceArray, rollsLeft) {
    if (rollsLeft <= 1) return; // ultimo lancio: non cambiamo lock

    const values = diceArray.map(d => d.value);
    const counts = ScoreCalculator.countFaces(values);

    // 1) Cerca opportunità di scala (sequenze 1-2-3-4, 2-3-4-5, 3-4-5-6)
    const set = new Set(values);
    const seqs = [
      [1,2,3,4],
      [2,3,4,5],
      [3,4,5,6]
    ];
    for (const seq of seqs) {
      const have = seq.filter(v => set.has(v));
      if (have.length >= 3) {
        // blocca i dadi che stanno nella sequenza
        diceArray.forEach(d => {
          d.locked = seq.includes(d.value);
        });
        return;
      }
    }

    // 2) Cerca tris/poker: puntiamo a full/poker/yahtzee
    let targetVal = null;
    for (const [val,count] of counts.entries()) {
      if (count >= 3) {
        targetVal = val;
        break;
      }
    }
    if (targetVal != null) {
      diceArray.forEach(d => {
        d.locked = (d.value === targetVal);
      });
      return;
    }

    // 3) Fallback: blocca i tre dadi più alti
    const sorted = [...diceArray].sort((a,b) => b.value - a.value).slice(0,3);
    const idsToLock = new Set(sorted.map(d => d.id));
    diceArray.forEach(d => {
      d.locked = idsToLock.has(d.id);
    });
  }
}
