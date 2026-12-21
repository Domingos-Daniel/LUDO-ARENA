var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const _RandomService = class _RandomService {
  constructor() {
    __publicField(this, "forcedRolls", []);
  }
  static getInstance() {
    if (!_RandomService.instance) {
      _RandomService.instance = new _RandomService();
    }
    return _RandomService.instance;
  }
  /**
   * For testing & dev debug: force the next dice rolls
   */
  forceNextRoll(...values) {
    this.forcedRolls.push(...values);
  }
  clearForcedRolls() {
    this.forcedRolls = [];
  }
  /**
   * Roll a d6 die (1 to 6)
   */
  rollDie() {
    if (this.forcedRolls.length > 0) {
      const forced = this.forcedRolls.shift();
      return Math.max(1, Math.min(6, Math.floor(forced)));
    }
    return Math.floor(Math.random() * 6) + 1;
  }
  /**
   * Return integer between min and max (inclusive)
   */
  range(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  /**
   * Return random element from array
   */
  pick(items) {
    return items[Math.floor(Math.random() * items.length)];
  }
};
__publicField(_RandomService, "instance");
let RandomService = _RandomService;
export {
  RandomService as R
};
