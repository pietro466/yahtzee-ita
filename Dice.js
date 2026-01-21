export class Dice {
  constructor(id) {
    this.id = id;
    this.value = 1;
    this.locked = false;
  }
  roll() {
    if (this.locked) return this.value;
    this.value = Math.floor(Math.random() * 6) + 1;
    return this.value;
  }
  toggleLock() { this.locked = !this.locked; }
  resetLock() { this.locked = false; }
  serialize() { return { id: this.id, value: this.value, locked: this.locked }; }
  static fromJSON(json) {
    const d = new Dice(json.id);
    d.value = json.value;
    d.locked = json.locked;
    return d;
  }
}