export class Player {
  constructor(id, name, isAI = false) {
    this.id = id;
    this.name = name;
    this.isAI = isAI;
    this.scorecard = this._createEmptyScorecard();
    this.totalScore = 0;
  }
  _createEmptyScorecard() {
    const categories = ["ones","twos","threes","fours","fives","sixes","pair","twoPairs","threeOfKind","fourOfKind","fullHouse","smallStraight","largeStraight","yahtzee","chance"];
    const card = {};
    categories.forEach(cat => { card[cat] = { value: null, used: false }; });
    return card;
  }
  get upperSectionTotal() {
    const keys = ["ones","twos","threes","fours","fives","sixes"];
    return keys.reduce((sum, k) => sum + (this.scorecard[k].value ?? 0), 0);
  }
  get lowerSectionTotal() {
    const keys = ["pair","twoPairs","threeOfKind","fourOfKind","fullHouse","smallStraight","largeStraight","yahtzee","chance"];
    return keys.reduce((sum, k) => sum + (this.scorecard[k].value ?? 0), 0);
  }
  recalcTotal() {
    const upper = this.upperSectionTotal;
    const bonus = upper >= 63 ? upper : 0;
    this.totalScore = upper + bonus + this.lowerSectionTotal;
  }
  setScore(category, value) {
    if (!this.scorecard[category] || this.scorecard[category].used) return false;
    this.scorecard[category].value = value;
    this.scorecard[category].used = true;
    this.recalcTotal();
    return true;
  }
  availableCategories() {
    return Object.entries(this.scorecard).filter(([_, v]) => !v.used).map(([k]) => k);
  }
  serialize() { return { id: this.id, name: this.name, isAI: this.isAI, scorecard: this.scorecard, totalScore: this.totalScore }; }
  static fromJSON(json) {
    const p = new Player(json.id, json.name, json.isAI);
    p.scorecard = json.scorecard;
    p.totalScore = json.totalScore;
    return p;
  }
}