const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./web-CraHmhK_.js","./index-CdmhU4g6.js","./index-w7qE-8pL.css"])))=>i.map(i=>d[i]);
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { a7 as registerPlugin, _ as __vitePreload, S as StorageService } from "./index-CdmhU4g6.js";
var ImpactStyle;
(function(ImpactStyle2) {
  ImpactStyle2["Heavy"] = "HEAVY";
  ImpactStyle2["Medium"] = "MEDIUM";
  ImpactStyle2["Light"] = "LIGHT";
})(ImpactStyle || (ImpactStyle = {}));
var NotificationType;
(function(NotificationType2) {
  NotificationType2["Success"] = "SUCCESS";
  NotificationType2["Warning"] = "WARNING";
  NotificationType2["Error"] = "ERROR";
})(NotificationType || (NotificationType = {}));
const Haptics = registerPlugin("Haptics", {
  web: () => __vitePreload(() => import("./web-CraHmhK_.js"), true ? __vite__mapDeps([0,1,2]) : void 0, import.meta.url).then((m) => new m.HapticsWeb())
});
const _HapticService = class _HapticService {
  static getInstance() {
    if (!_HapticService.instance) {
      _HapticService.instance = new _HapticService();
    }
    return _HapticService.instance;
  }
  isEnabled() {
    return StorageService.getInstance().getSettings().hapticsEnabled;
  }
  async light() {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(10);
      }
    }
  }
  async medium() {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(25);
      }
    }
  }
  async heavy() {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(50);
      }
    }
  }
  async success() {
    if (!this.isEnabled()) return;
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([30, 40, 30]);
      }
    }
  }
};
__publicField(_HapticService, "instance");
let HapticService = _HapticService;
export {
  HapticService as H,
  ImpactStyle as I,
  NotificationType as N
};
