export class ScoreCalculator {
  static countFaces(values) {
    const counts = new Map();
    values.forEach(v => counts.set(v, (counts.get(v) || 0) + 1));
    return counts;
  }
  static calcUpperCategory(values, face) { return values.filter(v => v === face).reduce((a,b) => a + b, 0); }
  static sum(values) { return values.reduce((a,b) => a + b, 0); }
  static pair(values) {
    const counts = this.countFaces(values);
    const pairs = [];
    for (const [val, count] of counts.entries()) { if (count >= 2) pairs.push(val); }
    if (!pairs.length) return 0;
    return Math.max(...pairs) * 2;
  }
  static twoPairs(values) {
    const counts = this.countFaces(values);
    const pairs = [];
    for (const [val, count] of counts.entries()) { if (count >= 2) pairs.push(val); }
    if (pairs.length < 2) return 0;
    pairs.sort((a,b) => b - a);
    return pairs[0]*2 + pairs[1]*2;
  }
  static threeOfKind(values) {
    const counts = this.countFaces(values);
    for (const [val,count] of counts.entries()) { if (count >= 3) return val * 3; }
    return 0;
  }
  static fourOfKind(values) {
    const counts = this.countFaces(values);
    for (const [val,count] of counts.entries()) { if (count >= 4) return val * 4; }
    return 0;
  }
  static fullHouse(values) {
    const counts = this.countFaces(values);
    let hasThree = false, hasTwo = false;
    for (const count of counts.values()) {
      if (count === 3) hasThree = true;
      if (count === 2) hasTwo = true;
    }
    return (hasThree && hasTwo) ? 25 : 0;
  }
  static smallStraight(values) {
    const set = new Set(values);
    return [1,2,3,4,5].every(v => set.has(v)) ? 15 : 0;
  }
  static largeStraight(values) {
    const set = new Set(values);
    return [2,3,4,5,6].every(v => set.has(v)) ? 20 : 0;
  }
  static yahtzee(values) { return values.every(v => v === values[0]) ? 50 : 0; }
  static chance(values) { return this.sum(values); }
  static allScores(values) {
    return {
      ones: this.calcUpperCategory(values, 1),
      twos: this.calcUpperCategory(values, 2),
      threes: this.calcUpperCategory(values, 3),
      fours: this.calcUpperCategory(values, 4),
      fives: this.calcUpperCategory(values, 5),
      sixes: this.calcUpperCategory(values, 6),
      pair: this.pair(values),
      twoPairs: this.twoPairs(values),
      threeOfKind: this.threeOfKind(values),
      fourOfKind: this.fourOfKind(values),
      fullHouse: this.fullHouse(values),
      smallStraight: this.smallStraight(values),
      largeStraight: this.largeStraight(values),
      yahtzee: this.yahtzee(values),
      chance: this.chance(values)
    };
  }
}