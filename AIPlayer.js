import { ScoreCalculator } from "./ScoreCalculator.js";
export class AIPlayer {
  static chooseCategory(player, diceValues) {
    const scores = ScoreCalculator.allScores(diceValues);
    const available = player.availableCategories();
    let bestCat = available[0];
    let bestScore = -1;
    for (const cat of available) {
      const s = scores[cat] ?? 0;
      if (s > bestScore) { bestScore = s; bestCat = cat; }
    }
    return bestCat;
  }
  static chooseLocks(diceArray, rollsLeft) {
    if (rollsLeft <= 1) return;
    const values = diceArray.map(d => d.value);
    const counts = ScoreCalculator.countFaces(values);
    let targetVal = null;
    for (const [val,count] of counts.entries()) { if (count >= 3) { targetVal = val; break; } }
    if (targetVal != null) {
      diceArray.forEach(d => { d.locked = (d.value === targetVal); });
      return;
    }
    const sorted = [...diceArray].sort((a,b) => b.value - a.value).slice(0,3);
    const idsToLock = new Set(sorted.map(d => d.id));
    diceArray.forEach(d => { d.locked = idsToLock.has(d.id); });
  }
}