const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./MainMenu-BHakmyVH.js","./HapticService-CPKpKV-k.js","./GuardianShowcaseCanvas-dYGkfY4f.js","./ModeSelect-5QOhVrOE.js","./PlayerSetup-DbfY87xE.js","./playerNames-BDyzcvGC.js","./Player-B7lpTbqt.js","./GameScreen-OE5R7BM1.js","./phaser-fGW2HAxI.js","./RandomService-SrMpc7YZ.js","./FatalityPreviewCanvas-1De4eQwW.js","./ResultsScreen-DB72L9E0.js","./SettingsScreen-BRF9Wc3d.js","./ProfileScreen-CG_26t86.js"])))=>i.map(i=>d[i]);
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
const scriptRel = "modulepreload";
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p) => Promise.resolve(p).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = (cspNonceMeta == null ? void 0 : cspNonceMeta.nonce) || (cspNonceMeta == null ? void 0 : cspNonceMeta.getAttribute("nonce"));
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep, importerUrl);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        const isBaseRelative = !!importerUrl;
        if (isBaseRelative) {
          for (let i = links.length - 1; i >= 0; i--) {
            const link2 = links[i];
            if (link2.href === dep && (!isCss || link2.rel === "stylesheet")) {
              return;
            }
          }
        } else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode2) {
  ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
  ExceptionCode2["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
class CapacitorException extends Error {
  constructor(message, code, data) {
    super(message);
    this.message = message;
    this.code = code;
    this.data = data;
  }
}
const getPlatformId = (win) => {
  var _a, _b;
  if (win === null || win === void 0 ? void 0 : win.androidBridge) {
    return "android";
  } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
    return "ios";
  } else {
    return "web";
  }
};
const createCapacitor = (win) => {
  const capCustomPlatform = win.CapacitorCustomPlatform || null;
  const cap = win.Capacitor || {};
  const Plugins = cap.Plugins = cap.Plugins || {};
  const getPlatform = () => {
    return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
  };
  const isNativePlatform = () => getPlatform() !== "web";
  const isPluginAvailable = (pluginName) => {
    const plugin = registeredPlugins.get(pluginName);
    if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
      return true;
    }
    if (getPluginHeader(pluginName)) {
      return true;
    }
    return false;
  };
  const getPluginHeader = (pluginName) => {
    var _a;
    return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
  };
  const handleError = (err) => win.console.error(err);
  const registeredPlugins = /* @__PURE__ */ new Map();
  const registerPlugin2 = (pluginName, jsImplementations = {}) => {
    const registeredPlugin = registeredPlugins.get(pluginName);
    if (registeredPlugin) {
      console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
      return registeredPlugin.proxy;
    }
    const platform = getPlatform();
    const pluginHeader = getPluginHeader(pluginName);
    let jsImplementation;
    const loadPluginImplementation = async () => {
      if (!jsImplementation && platform in jsImplementations) {
        jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
      } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
        jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
      }
      return jsImplementation;
    };
    const createPluginMethod = (impl, prop) => {
      var _a, _b;
      if (pluginHeader) {
        const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
        if (methodHeader) {
          if (methodHeader.rtype === "promise") {
            return (options) => cap.nativePromise(pluginName, prop.toString(), options);
          } else {
            return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
          }
        } else if (impl) {
          return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
        }
      } else if (impl) {
        return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
      } else {
        throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
      }
    };
    const createPluginMethodWrapper = (prop) => {
      let remove;
      const wrapper = (...args) => {
        const p = loadPluginImplementation().then((impl) => {
          const fn = createPluginMethod(impl, prop);
          if (fn) {
            const p2 = fn(...args);
            remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
            return p2;
          } else {
            throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
          }
        });
        if (prop === "addListener") {
          p.remove = async () => remove();
        }
        return p;
      };
      wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
      Object.defineProperty(wrapper, "name", {
        value: prop,
        writable: false,
        configurable: false
      });
      return wrapper;
    };
    const addListener = createPluginMethodWrapper("addListener");
    const removeListener = createPluginMethodWrapper("removeListener");
    const addListenerNative = (eventName, callback) => {
      const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
      const remove = async () => {
        const callbackId = await call;
        await removeListener({
          eventName,
          callbackId
        });
      };
      const p = new Promise((resolve) => call.then(() => resolve({ remove })));
      p.remove = async () => {
        console.warn(`Using addListener() without 'await' is deprecated.`);
        await remove();
      };
      return p;
    };
    const proxy = new Proxy({}, {
      get(_, prop) {
        switch (prop) {
          // https://github.com/facebook/react/issues/20030
          case "$$typeof":
            return void 0;
          case "toJSON":
            return () => ({});
          case "addListener":
            return pluginHeader ? addListenerNative : addListener;
          case "removeListener":
            return removeListener;
          default:
            return createPluginMethodWrapper(prop);
        }
      }
    });
    Plugins[pluginName] = proxy;
    registeredPlugins.set(pluginName, {
      name: pluginName,
      proxy,
      platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
    });
    return proxy;
  };
  if (!cap.convertFileSrc) {
    cap.convertFileSrc = (filePath) => filePath;
  }
  cap.getPlatform = getPlatform;
  cap.handleError = handleError;
  cap.isNativePlatform = isNativePlatform;
  cap.isPluginAvailable = isPluginAvailable;
  cap.registerPlugin = registerPlugin2;
  cap.Exception = CapacitorException;
  cap.DEBUG = !!cap.DEBUG;
  cap.isLoggingEnabled = !!cap.isLoggingEnabled;
  return cap;
};
const initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
const Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
const registerPlugin = Capacitor.registerPlugin;
class WebPlugin {
  constructor() {
    this.listeners = {};
    this.retainedEventArguments = {};
    this.windowListeners = {};
  }
  addListener(eventName, listenerFunc) {
    let firstListener = false;
    const listeners = this.listeners[eventName];
    if (!listeners) {
      this.listeners[eventName] = [];
      firstListener = true;
    }
    this.listeners[eventName].push(listenerFunc);
    const windowListener = this.windowListeners[eventName];
    if (windowListener && !windowListener.registered) {
      this.addWindowListener(windowListener);
    }
    if (firstListener) {
      this.sendRetainedArgumentsForEvent(eventName);
    }
    const remove = async () => this.removeListener(eventName, listenerFunc);
    const p = Promise.resolve({ remove });
    return p;
  }
  async removeAllListeners() {
    this.listeners = {};
    for (const listener in this.windowListeners) {
      this.removeWindowListener(this.windowListeners[listener]);
    }
    this.windowListeners = {};
  }
  notifyListeners(eventName, data, retainUntilConsumed) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      if (retainUntilConsumed) {
        let args = this.retainedEventArguments[eventName];
        if (!args) {
          args = [];
        }
        args.push(data);
        this.retainedEventArguments[eventName] = args;
      }
      return;
    }
    listeners.forEach((listener) => listener(data));
  }
  hasListeners(eventName) {
    var _a;
    return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
  }
  registerWindowListener(windowEventName, pluginEventName) {
    this.windowListeners[pluginEventName] = {
      registered: false,
      windowEventName,
      pluginEventName,
      handler: (event) => {
        this.notifyListeners(pluginEventName, event);
      }
    };
  }
  unimplemented(msg = "not implemented") {
    return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
  }
  unavailable(msg = "not available") {
    return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
  }
  async removeListener(eventName, listenerFunc) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      return;
    }
    const index = listeners.indexOf(listenerFunc);
    if (index !== -1) {
      this.listeners[eventName].splice(index, 1);
    }
    if (!this.listeners[eventName].length) {
      this.removeWindowListener(this.windowListeners[eventName]);
    }
  }
  addWindowListener(handle) {
    window.addEventListener(handle.windowEventName, handle.handler);
    handle.registered = true;
  }
  removeWindowListener(handle) {
    if (!handle) {
      return;
    }
    window.removeEventListener(handle.windowEventName, handle.handler);
    handle.registered = false;
  }
  sendRetainedArgumentsForEvent(eventName) {
    const args = this.retainedEventArguments[eventName];
    if (!args) {
      return;
    }
    delete this.retainedEventArguments[eventName];
    args.forEach((arg) => {
      this.notifyListeners(eventName, arg);
    });
  }
}
const encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
const decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
class CapacitorCookiesPluginWeb extends WebPlugin {
  async getCookies() {
    const cookies = document.cookie;
    const cookieMap = {};
    cookies.split(";").forEach((cookie) => {
      if (cookie.length <= 0)
        return;
      let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
      key = decode(key).trim();
      value = decode(value).trim();
      cookieMap[key] = value;
    });
    return cookieMap;
  }
  async setCookie(options) {
    try {
      const encodedKey = encode(options.key);
      const encodedValue = encode(options.value);
      const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
      const path = (options.path || "/").replace("path=", "");
      const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
      document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async deleteCookie(options) {
    try {
      document.cookie = `${options.key}=; Max-Age=0`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearCookies() {
    try {
      const cookies = document.cookie.split(";") || [];
      for (const cookie of cookies) {
        document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
      }
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearAllCookies() {
    try {
      await this.clearCookies();
    } catch (error) {
      return Promise.reject(error);
    }
  }
}
registerPlugin("CapacitorCookies", {
  web: () => new CapacitorCookiesPluginWeb()
});
const readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    const base64String = reader.result;
    resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
  };
  reader.onerror = (error) => reject(error);
  reader.readAsDataURL(blob);
});
const normalizeHttpHeaders = (headers = {}) => {
  const originalKeys = Object.keys(headers);
  const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
  const normalized = loweredKeys.reduce((acc, key, index) => {
    acc[key] = headers[originalKeys[index]];
    return acc;
  }, {});
  return normalized;
};
const buildUrlParams = (params, shouldEncode = true) => {
  if (!params)
    return null;
  const output = Object.entries(params).reduce((accumulator, entry) => {
    const [key, value] = entry;
    let encodedValue;
    let item;
    if (Array.isArray(value)) {
      item = "";
      value.forEach((str) => {
        encodedValue = shouldEncode ? encodeURIComponent(str) : str;
        item += `${key}=${encodedValue}&`;
      });
      item.slice(0, -1);
    } else {
      encodedValue = shouldEncode ? encodeURIComponent(value) : value;
      item = `${key}=${encodedValue}`;
    }
    return `${accumulator}&${item}`;
  }, "");
  return output.substr(1);
};
const buildRequestInit = (options, extra = {}) => {
  const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
  const headers = normalizeHttpHeaders(options.headers);
  const type = headers["content-type"] || "";
  if (typeof options.data === "string") {
    output.body = options.data;
  } else if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options.data || {})) {
      params.set(key, value);
    }
    output.body = params.toString();
  } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
    const form = new FormData();
    if (options.data instanceof FormData) {
      options.data.forEach((value, key) => {
        form.append(key, value);
      });
    } else {
      for (const key of Object.keys(options.data)) {
        form.append(key, options.data[key]);
      }
    }
    output.body = form;
    const headers2 = new Headers(output.headers);
    headers2.delete("content-type");
    output.headers = headers2;
  } else if (type.includes("application/json") || typeof options.data === "object") {
    output.body = JSON.stringify(options.data);
  }
  return output;
};
class CapacitorHttpPluginWeb extends WebPlugin {
  /**
   * Perform an Http request given a set of options
   * @param options Options to build the HTTP request
   */
  async request(options) {
    const requestInit = buildRequestInit(options, options.webFetchExtra);
    const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
    const url = urlParams ? `${options.url}?${urlParams}` : options.url;
    const response = await fetch(url, requestInit);
    const contentType = response.headers.get("content-type") || "";
    let { responseType = "text" } = response.ok ? options : {};
    if (contentType.includes("application/json")) {
      responseType = "json";
    }
    let data;
    let blob;
    switch (responseType) {
      case "arraybuffer":
      case "blob":
        blob = await response.blob();
        data = await readBlobAsBase64(blob);
        break;
      case "json":
        data = await response.json();
        break;
      case "document":
      case "text":
      default:
        data = await response.text();
    }
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return {
      data,
      headers,
      status: response.status,
      url: response.url
    };
  }
  /**
   * Perform an Http GET request given a set of options
   * @param options Options to build the HTTP request
   */
  async get(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
  }
  /**
   * Perform an Http POST request given a set of options
   * @param options Options to build the HTTP request
   */
  async post(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
  }
  /**
   * Perform an Http PUT request given a set of options
   * @param options Options to build the HTTP request
   */
  async put(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
  }
  /**
   * Perform an Http PATCH request given a set of options
   * @param options Options to build the HTTP request
   */
  async patch(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
  }
  /**
   * Perform an Http DELETE request given a set of options
   * @param options Options to build the HTTP request
   */
  async delete(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
  }
}
registerPlugin("CapacitorHttp", {
  web: () => new CapacitorHttpPluginWeb()
});
var SystemBarsStyle;
(function(SystemBarsStyle2) {
  SystemBarsStyle2["Dark"] = "DARK";
  SystemBarsStyle2["Light"] = "LIGHT";
  SystemBarsStyle2["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
var SystemBarType;
(function(SystemBarType2) {
  SystemBarType2["StatusBar"] = "StatusBar";
  SystemBarType2["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
class SystemBarsPluginWeb extends WebPlugin {
  async setStyle() {
    this.unavailable("not available for web");
  }
  async setAnimation() {
    this.unavailable("not available for web");
  }
  async show() {
    this.unavailable("not available for web");
  }
  async hide() {
    this.unavailable("not available for web");
  }
}
registerPlugin("SystemBars", {
  web: () => new SystemBarsPluginWeb()
});
const SplashScreen = registerPlugin("SplashScreen", {
  web: () => __vitePreload(() => import("./web-C0DWKcTL.js"), true ? [] : void 0, import.meta.url).then((m) => new m.SplashScreenWeb())
});
const _NavigationService = class _NavigationService {
  constructor() {
    __publicField(this, "currentEntry", { screen: "MAIN_MENU" });
    __publicField(this, "history", []);
    __publicField(this, "listeners", []);
  }
  static getInstance() {
    if (!_NavigationService.instance) {
      _NavigationService.instance = new _NavigationService();
    }
    return _NavigationService.instance;
  }
  getCurrentScreen() {
    return this.currentEntry.screen;
  }
  navigate(to, params) {
    const forceReload = Boolean(params == null ? void 0 : params.forceReload);
    if (this.currentEntry.screen === to && !forceReload) return;
    if (this.currentEntry.screen !== to) {
      this.history.push(this.currentEntry);
    }
    this.currentEntry = { screen: to, params };
    this.notify(to, params);
  }
  refreshCurrentScreen() {
    this.notify(this.currentEntry.screen, this.currentEntry.params);
  }
  goBack() {
    if (this.history.length === 0) return false;
    const prev = this.history.pop();
    this.currentEntry = prev;
    this.notify(prev.screen, prev.params);
    return true;
  }
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }
  notify(screen, params) {
    for (const listener of this.listeners) {
      listener(screen, params);
    }
  }
};
__publicField(_NavigationService, "instance");
let NavigationService = _NavigationService;
const App$1 = registerPlugin("App", {
  web: () => __vitePreload(() => import("./web-Bb5lJMKW.js"), true ? [] : void 0, import.meta.url).then((m) => new m.AppWeb())
});
var PlayerColor = /* @__PURE__ */ ((PlayerColor2) => {
  PlayerColor2["RED"] = "RED";
  PlayerColor2["GREEN"] = "GREEN";
  PlayerColor2["YELLOW"] = "YELLOW";
  PlayerColor2["BLUE"] = "BLUE";
  return PlayerColor2;
})(PlayerColor || {});
var PieceState = /* @__PURE__ */ ((PieceState2) => {
  PieceState2["BASE"] = "BASE";
  PieceState2["BOARD"] = "BOARD";
  PieceState2["HOME_PATH"] = "HOME_PATH";
  PieceState2["FINISHED"] = "FINISHED";
  return PieceState2;
})(PieceState || {});
const GUARDIANS_MANIFEST = {
  "chrono-scarab": {
    id: "chrono-scarab",
    name: "Chrono-Scarab",
    realm: "Temporal",
    rarity: "Épica",
    colors: {
      primary: "#2B6CB0",
      secondary: "#D69E2E",
      vfx: "#63B3ED"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/chrono-scarab-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/chrono-scarab-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "scarab_idle", durationMs: 1150, loop: true, frames: 4 },
      offArena: { key: "scarab_yard_wait", durationMs: 1550, loop: true, frames: 4 },
      moveTile: { key: "scarab_temporal_dash", durationMs: 360, loop: false, frames: 4, sfxKey: "sfx_scarab_dash" },
      victoryCenter: { key: "scarab_victory_ascension", durationMs: 1350, loop: true, frames: 4, sfxKey: "sfx_scarab_win" },
      allyJubilee: { key: "scarab_ally_cheer", durationMs: 900, loop: false, frames: 4, sfxKey: "sfx_jubilee_chime" },
      fatality: { key: "scarab_fatality", durationMs: 2200, loop: false, frames: 4, sfxKey: "sfx_scarab_beam" }
    },
    fatality: {
      id: "temporal-disintegration",
      name: "Temporal Disintegration",
      durationMs: 2200,
      hitstopMs: 100,
      cameraPreset: "zoom-pan",
      vfxLayers: ["temporal_beam", "clockwork_ring", "golden_gears_dust"],
      sfxKey: "sfx_fatality_temporal"
    }
  },
  "void-leviathan": {
    id: "void-leviathan",
    name: "Void Leviathan",
    realm: "Abismo",
    rarity: "Épica",
    colors: {
      primary: "#0F766E",
      secondary: "#1E293B",
      vfx: "#38BDF8"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/void-leviathan-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/void-leviathan-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "leviathan_idle", durationMs: 1250, loop: true, frames: 4 },
      offArena: { key: "leviathan_submerged_ripple", durationMs: 1650, loop: true, frames: 4 },
      moveTile: { key: "leviathan_wave_surge", durationMs: 410, loop: false, frames: 4, sfxKey: "sfx_leviathan_wave" },
      victoryCenter: { key: "leviathan_abyssal_crown", durationMs: 1400, loop: true, frames: 4, sfxKey: "sfx_leviathan_win" },
      allyJubilee: { key: "leviathan_splash_celebration", durationMs: 950, loop: false, frames: 4, sfxKey: "sfx_jubilee_splash" },
      fatality: { key: "leviathan_fatality", durationMs: 3750, loop: false, frames: 4, sfxKey: "sfx_leviathan_whirlpool" }
    },
    fatality: {
      id: "abyssal-whirlpool",
      name: "Abyssal Whirlpool",
      durationMs: 3750,
      hitstopMs: 140,
      cameraPreset: "top-vortex",
      vfxLayers: ["abyss_vortex", "water_surge", "dark_shards"],
      sfxKey: "sfx_fatality_abyss"
    }
  },
  "solar-phoenix": {
    id: "solar-phoenix",
    name: "Solar Phoenix",
    realm: "Solar",
    rarity: "Mítica",
    colors: {
      primary: "#EA580C",
      secondary: "#FACC15",
      vfx: "#FB923C"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/solar-phoenix-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/solar-phoenix-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "phoenix_idle", durationMs: 980, loop: true, frames: 4 },
      offArena: { key: "phoenix_ember_roost", durationMs: 1320, loop: true, frames: 4 },
      moveTile: { key: "phoenix_winged_glide", durationMs: 360, loop: false, frames: 4, sfxKey: "sfx_phoenix_flap" },
      victoryCenter: { key: "phoenix_solar_ascension", durationMs: 1300, loop: true, frames: 4, sfxKey: "sfx_phoenix_win" },
      allyJubilee: { key: "phoenix_firework_roar", durationMs: 950, loop: false, frames: 4, sfxKey: "sfx_jubilee_firework" },
      fatality: { key: "phoenix_fatality", durationMs: 2250, loop: false, frames: 4, sfxKey: "sfx_phoenix_supernova" }
    },
    fatality: {
      id: "supernova-incineration",
      name: "Supernova Incineration",
      durationMs: 2250,
      hitstopMs: 105,
      cameraPreset: "vertical-pillar",
      vfxLayers: ["fire_tornado", "solar_pillar", "ember_sparks"],
      sfxKey: "sfx_fatality_supernova"
    }
  },
  "shadow-oni": {
    id: "shadow-oni",
    name: "Shadow Oni",
    realm: "Sombrio",
    rarity: "Épica",
    colors: {
      primary: "#16A34A",
      secondary: "#7E22CE",
      vfx: "#A855F7"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/shadow-oni-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/shadow-oni-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "oni_idle", durationMs: 1150, loop: true, frames: 4 },
      offArena: { key: "oni_crouch_taunt", durationMs: 1550, loop: true, frames: 4 },
      moveTile: { key: "oni_heavy_leap", durationMs: 400, loop: false, frames: 4, sfxKey: "sfx_oni_stomp" },
      victoryCenter: { key: "oni_war_banner", durationMs: 1350, loop: true, frames: 4, sfxKey: "sfx_oni_win" },
      allyJubilee: { key: "oni_kanabo_raise", durationMs: 900, loop: false, frames: 4, sfxKey: "sfx_jubilee_roar" },
      fatality: { key: "oni_fatality", durationMs: 3600, loop: false, frames: 4, sfxKey: "sfx_oni_slam" }
    },
    fatality: {
      id: "kanabo-slam",
      name: "Kanabo Slam",
      durationMs: 3600,
      hitstopMs: 155,
      cameraPreset: "dramatic-shake",
      vfxLayers: ["purple_lightning", "ground_crack", "shockwave_ring"],
      sfxKey: "sfx_fatality_kanabo"
    }
  },
  "astral-golem": {
    id: "astral-golem",
    name: "Astral Golem",
    realm: "Astral",
    rarity: "Mítica",
    colors: {
      primary: "#9333EA",
      secondary: "#64748B",
      vfx: "#C084FC"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/astral-golem-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/astral-golem-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "golem_idle", durationMs: 1300, loop: true, frames: 4 },
      offArena: { key: "golem_dormant_core", durationMs: 1700, loop: true, frames: 4 },
      moveTile: { key: "golem_gravity_hop", durationMs: 430, loop: false, frames: 4, sfxKey: "sfx_golem_thud" },
      victoryCenter: { key: "golem_astral_crown", durationMs: 1450, loop: true, frames: 4, sfxKey: "sfx_golem_win" },
      allyJubilee: { key: "golem_crystal_cheer", durationMs: 950, loop: false, frames: 4, sfxKey: "sfx_jubilee_crystal" },
      fatality: { key: "golem_fatality", durationMs: 3800, loop: false, frames: 4, sfxKey: "sfx_golem_implosion" }
    },
    fatality: {
      id: "gravity-implosion",
      name: "Gravity Implosion",
      durationMs: 3800,
      hitstopMs: 145,
      cameraPreset: "zoom-pan",
      vfxLayers: ["gravity_vortex", "amethyst_shards", "stone_rupture"],
      sfxKey: "sfx_fatality_gravity"
    }
  },
  "venomous-wyrm": {
    id: "venomous-wyrm",
    name: "Venomous Wyrm",
    realm: "Pantanal",
    rarity: "Rara",
    colors: {
      primary: "#65A30D",
      secondary: "#A855F7",
      vfx: "#84CC16"
    },
    assets: {
      baseAtlas: "./assets/sprites/guardians/venomous-wyrm-atlas.webp",
      fatalitySheet: "./assets/sprites/fatalities/venomous-wyrm-fatality.png"
    },
    defaultFacing: "right",
    animations: {
      idle: { key: "wyrm_idle", durationMs: 1180, loop: true, frames: 4 },
      offArena: { key: "wyrm_vine_coil", durationMs: 1580, loop: true, frames: 4 },
      moveTile: { key: "wyrm_slither_dash", durationMs: 360, loop: false, frames: 4, sfxKey: "sfx_wyrm_slither" },
      victoryCenter: { key: "wyrm_emerald_bloom", durationMs: 1380, loop: true, frames: 4, sfxKey: "sfx_wyrm_win" },
      allyJubilee: { key: "wyrm_venom_roar", durationMs: 900, loop: false, frames: 4, sfxKey: "sfx_jubilee_hiss" },
      fatality: { key: "wyrm_fatality", durationMs: 3700, loop: false, frames: 4, sfxKey: "sfx_wyrm_acid" }
    },
    fatality: {
      id: "toxic-constriction-breath",
      name: "Toxic Constriction & Breath",
      durationMs: 3700,
      hitstopMs: 125,
      cameraPreset: "zoom-pan",
      vfxLayers: ["acid_stream", "toxic_puddle", "green_fumes"],
      sfxKey: "sfx_fatality_acid"
    }
  }
};
const GUARDIAN_IDS = Object.keys(GUARDIANS_MANIFEST);
const GUARDIAN_TO_STYLE = {
  "chrono-scarab": "SCARAB",
  "void-leviathan": "LEVIATHAN",
  "solar-phoenix": "PHOENIX",
  "shadow-oni": "ONI",
  "astral-golem": "GOLEM",
  "venomous-wyrm": "WYRM"
};
const STYLE_TO_GUARDIAN_ID = {
  SCARAB: "chrono-scarab",
  LEVIATHAN: "void-leviathan",
  PHOENIX: "solar-phoenix",
  ONI: "shadow-oni",
  GOLEM: "astral-golem",
  WYRM: "venomous-wyrm"
};
const GUARDIAN_SUBTITLES = {
  "chrono-scarab": "Guardião Temporal",
  "void-leviathan": "Soberano do Abismo",
  "solar-phoenix": "Incineradora Celeste",
  "shadow-oni": "Colosso das Sombras",
  "astral-golem": "Titã de Ametista",
  "venomous-wyrm": "Serpente Cáustica"
};
const GUARDIAN_FATALITY_DESCS = {
  "chrono-scarab": "Dispara feixe temporal azul e dourado que desintegra o alvo em engrenagens e poeira.",
  "void-leviathan": "Invoca erupção aquática e redemoinho abissal que suga o inimigo entre estilhaços escuros.",
  "solar-phoenix": "Ergue um tornado de fogo culminando em um pilar supernova e explosão radial de brasas.",
  "shadow-oni": "Golpe sísmico colossal com clava Kanabo, raios roxos e rachaduras brutais no piso.",
  "astral-golem": "Anéis gravitacionais comprimem o oponente antes de estilhaçá-lo em cristais de ametista.",
  "venomous-wyrm": "Esmaga o inimigo em constrição e o dissolve com baforada ácida em névoa verde."
};
const GUARDIAN_FATALITY_LABELS = {
  "chrono-scarab": [
    "Abertura de Asas Temporais",
    "Mira Cronológica",
    "Feixe Temporal Azul & Dourado",
    "Desintegração em Engrenagens",
    "Pouso Soberano"
  ],
  "void-leviathan": [
    "Singularidade Abissal",
    "Enlace dos Tentáculos",
    "Erupção das Marés",
    "Redemoinho Abissal",
    "Submersão Profunda",
    "Rugido das Águas"
  ],
  "solar-phoenix": [
    "Ascensão Solar",
    "Chama Radiante",
    "Vórtice Incandescente",
    "Tornado de Fogo",
    "Pilar Supernova",
    "Brasas da Fênix"
  ],
  "shadow-oni": [
    "Fúria Espectral",
    "Salto de Kanabo",
    "Impacto Sísmico",
    "Ruptura de Raios Púrpura"
  ],
  "astral-golem": [
    "Singularidade Gravitacional",
    "Sobrecarga de Ametista",
    "Aprisionamento Astral",
    "Implosão Cristalina",
    "Estilhaçamento Gravitacional",
    "Estabilização do Núcleo"
  ],
  "venomous-wyrm": [
    "Avanço Peçonhento",
    "Constrição Tóxica",
    "Pressão Venenosa",
    "Baforada Corrosiva",
    "Dissolução Ácida",
    "Domínio do Pantanal"
  ]
};
function parseHexColor(hex) {
  return Number.parseInt(hex.replace("#", ""), 16);
}
function mapCameraPreset(preset) {
  switch (preset) {
    case "top-vortex":
      return { zoom: 2.45, shakeIntensity: 0.024, shakeDurationMs: 460, vignetteAlpha: 0.8 };
    case "vertical-pillar":
      return { zoom: 2.5, shakeIntensity: 0.026, shakeDurationMs: 480, vignetteAlpha: 0.8 };
    case "dramatic-shake":
      return { zoom: 2.55, shakeIntensity: 0.028, shakeDurationMs: 520, vignetteAlpha: 0.84 };
    case "zoom-pan":
    default:
      return { zoom: 2.38, shakeIntensity: 0.022, shakeDurationMs: 420, vignetteAlpha: 0.78 };
  }
}
const GUARDIAN_SPRITE_METRICS = {
  "chrono-scarab": {
    defaultFacing: "right",
    targetHeightPx: 62,
    yardHeightPx: 54,
    centerHeightPx: 56,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 136.2, contentWidth: 180, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 136.2, contentWidth: 180, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 145.8, contentWidth: 180, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 155, contentWidth: 180, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 155, contentWidth: 180, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 154.2, contentWidth: 179, footOriginY: 0.958 }
    }
  },
  "void-leviathan": {
    defaultFacing: "right",
    targetHeightPx: 66,
    yardHeightPx: 58,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 175.5, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 175.5, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 127.2, contentWidth: 180, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 156.2, contentWidth: 178.2, footOriginY: 0.958 }
    }
  },
  "solar-phoenix": {
    defaultFacing: "right",
    targetHeightPx: 68,
    yardHeightPx: 62,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 149.8, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 149.8, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 144.5, contentWidth: 166.5, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167.8, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167.8, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 168.5, footOriginY: 0.958 }
    }
  },
  "shadow-oni": {
    defaultFacing: "right",
    targetHeightPx: 66,
    yardHeightPx: 60,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 161.5, contentWidth: 180, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 161.5, contentWidth: 180, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 140, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 136.2, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 136.2, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 153.2, footOriginY: 0.958 }
    }
  },
  "astral-golem": {
    defaultFacing: "right",
    targetHeightPx: 68,
    yardHeightPx: 62,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167.5, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 167.5, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 177.2, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 165.8, contentWidth: 179.8, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 165.8, contentWidth: 179.8, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 157.2, footOriginY: 0.958 }
    }
  },
  "venomous-wyrm": {
    defaultFacing: "right",
    targetHeightPx: 66,
    yardHeightPx: 60,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 130.8, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 130.8, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 103.8, contentWidth: 180, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 145, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166, contentWidth: 145, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 164.8, contentWidth: 166, footOriginY: 0.958 }
    }
  }
};
function getMobilePieceTargetHeightPx(guardian, area, cellSize) {
  const metrics = GUARDIAN_SPRITE_METRICS[guardian];
  const prominence = guardian === "solar-phoenix" || guardian === "astral-golem" || guardian === "shadow-oni" ? 1.05 : 1;
  const cellRatio = Math.max(0.75, Math.min(1.4, cellSize / 48));
  if (area === "center") return Math.round(metrics.centerHeightPx * cellRatio);
  if (area === "yard") return Math.round(metrics.yardHeightPx * 1.02 * prominence * cellRatio);
  return Math.round(metrics.targetHeightPx * 0.9 * prominence * cellRatio);
}
function computeNormalizedSpriteSize(strip, targetContentHeightPx, maxWidthRatio = 1.9) {
  const safeContentH = Math.max(1, strip.contentHeight);
  let scale = targetContentHeightPx / safeContentH;
  const maxWidth = targetContentHeightPx * maxWidthRatio;
  if (strip.contentWidth * scale > maxWidth) {
    scale = maxWidth / Math.max(1, strip.contentWidth);
  }
  return {
    displayWidth: Math.round(strip.cellWidth * scale),
    displayHeight: Math.round(strip.cellHeight * scale),
    scale,
    originY: strip.footOriginY
  };
}
function resolveFlipXForTarget(defaultFacing, currentX, targetX, currentFlipX, epsilon = 2) {
  const dx = targetX - currentX;
  if (Math.abs(dx) <= epsilon) {
    return currentFlipX;
  }
  const desiredFacing = dx > 0 ? "right" : "left";
  return desiredFacing !== defaultFacing;
}
function getStepHopDurationMs(isBaseExit, speedMultiplier = 1) {
  const speed = Math.max(0.5, Math.min(3, speedMultiplier || 1));
  return Math.round((isBaseExit ? 300 : 215) / speed);
}
function getFatalityStageScale(reduced) {
  return reduced ? 1.24 : 1.54;
}
const GUARDIAN_LOCOMOTION = {
  "venomous-wyrm": { mode: "slither", hopApex: 0, baseExitApex: -16, wiggleAmp: 6.5, trailColor: 8702998 },
  "void-leviathan": { mode: "glide", hopApex: -5, baseExitApex: -22, wiggleAmp: 4, trailColor: 3718648 },
  "chrono-scarab": { mode: "hover", hopApex: -12, baseExitApex: -34, wiggleAmp: 2.2, trailColor: 16436245 },
  "solar-phoenix": { mode: "swoop", hopApex: -30, baseExitApex: -52, wiggleAmp: 0, trailColor: 16347926 },
  "shadow-oni": { mode: "stomp", hopApex: -4, baseExitApex: -10, wiggleAmp: 0, trailColor: 11032055 },
  "astral-golem": { mode: "levitate", hopApex: -16, baseExitApex: -32, wiggleAmp: 1.8, trailColor: 12616956 }
};
const PHOENIX_NOBASE_TEXTURE_KEY = "guardian-phoenix-nobase-strip";
const PHOENIX_NOBASE_STRIP_PATH = "./assets/sprites/fatalities/nobase/phoenix-nobase-strip.png";
const PHOENIX_NOBASE_FRAME_WIDTH = 192;
const PHOENIX_NOBASE_FRAME_HEIGHT = 150;
const GUARDIAN_FATALITY_PORTRAIT_PATHS = {
  "shadow-oni": "./assets/sprites/fatalities/portraits/shadow-oni-face.png",
  "void-leviathan": "./assets/sprites/fatalities/portraits/void-leviathan-face.png",
  "venomous-wyrm": "./assets/sprites/fatalities/portraits/venomous-wyrm-face.png",
  "solar-phoenix": "./assets/sprites/fatalities/portraits/solar-phoenix-face.png",
  "astral-golem": "./assets/sprites/fatalities/portraits/astral-golem-face.png",
  "chrono-scarab": "./assets/sprites/fatalities/portraits/chrono-scarab-face.png"
};
const GUARDIAN_FATALITY_BEATS = {
  "shadow-oni": [
    { frame: "strike_0", strip: "victoryCenter", durationRatio: 0.14, label: "Prepara agachado", motion: "crouch", fxCue: "windup" },
    { frame: "moveTile_2", strip: "moveTile", durationRatio: 0.16, label: "Corre erguendo o Kanabo", motion: "charge", fxCue: "approach" },
    { frame: "strike_1", strip: "victoryCenter", durationRatio: 0.16, label: "Salta para o golpe", motion: "leap", fxCue: "apex" },
    { frame: "strike_2", strip: "victoryCenter", durationRatio: 0.22, label: "Impacto sísmico!", motion: "slam", shake: 0.032, fxCue: "impact" },
    { frame: "victoryCenter_1", strip: "victoryCenter", durationRatio: 0.16, label: "Ruge após o abate", motion: "roar", shake: 0.014, fxCue: "show" },
    { frame: "strike_3", strip: "victoryCenter", durationRatio: 0.16, label: "Sorriso tenebroso", motion: "grin", fxCue: "triumph" }
  ],
  "astral-golem": [
    { frame: "idle_0", strip: "idle", durationRatio: 0.14, label: "Núcleo selado", motion: "coil", fxCue: "windup" },
    { frame: "strike_0", strip: "victoryCenter", durationRatio: 0.15, label: "Fissura astral", motion: "crouch", fxCue: "approach" },
    { frame: "strike_1", strip: "victoryCenter", durationRatio: 0.16, label: "Fragmentos em órbita", motion: "hover", shake: 0.01, fxCue: "apex" },
    { frame: "victoryCenter_2", strip: "victoryCenter", durationRatio: 0.17, label: "Coroa de cristais", motion: "crown", fxCue: "apex" },
    { frame: "strike_2", strip: "victoryCenter", durationRatio: 0.22, label: "Feixe gravitacional!", motion: "beam", shake: 0.034, fxCue: "impact" },
    { frame: "strike_3", strip: "victoryCenter", durationRatio: 0.16, label: "Ruptura cristalina", motion: "roar", shake: 0.015, fxCue: "triumph" }
  ],
  "void-leviathan": [
    { frame: "idle_0", strip: "idle", durationRatio: 0.14, label: "Maré desperta", motion: "emerge", fxCue: "windup" },
    { frame: "moveTile_1", strip: "moveTile", durationRatio: 0.17, label: "Onda crescente", motion: "charge", fxCue: "approach" },
    { frame: "strike_1", strip: "victoryCenter", durationRatio: 0.16, label: "Ataque do tsunami", motion: "lunge", fxCue: "apex" },
    { frame: "strike_2", strip: "victoryCenter", durationRatio: 0.2, label: "Inundação abissal!", motion: "whirlpool", shake: 0.028, fxCue: "impact" },
    { frame: "victoryCenter_2", strip: "victoryCenter", durationRatio: 0.17, label: "Coroa das marés", motion: "crown", shake: 0.018, fxCue: "show" },
    { frame: "victoryCenter_3", strip: "victoryCenter", durationRatio: 0.16, label: "Soberano do oceano", motion: "roar", fxCue: "triumph" }
  ],
  "venomous-wyrm": [
    { frame: "strike_0", strip: "victoryCenter", durationRatio: 0.14, label: "Enrodilha no bote", motion: "coil", fxCue: "windup" },
    { frame: "moveTile_1", strip: "moveTile", durationRatio: 0.16, label: "Rastejo tóxico", motion: "slither", fxCue: "approach" },
    { frame: "strike_1", strip: "victoryCenter", durationRatio: 0.15, label: "Presas abertas", motion: "lunge", fxCue: "apex" },
    { frame: "strike_2", strip: "victoryCenter", durationRatio: 0.23, label: "Ácido derrete tudo!", motion: "beam", shake: 0.024, fxCue: "impact" },
    { frame: "victoryCenter_2", strip: "victoryCenter", durationRatio: 0.16, label: "Capuz venenoso", motion: "crown", shake: 0.012, fxCue: "show" },
    { frame: "victoryCenter_3", strip: "victoryCenter", durationRatio: 0.16, label: "Névoa corrosiva", motion: "roar", fxCue: "triumph" }
  ],
  "chrono-scarab": [
    { frame: "strike_0", strip: "victoryCenter", durationRatio: 0.14, label: "Carapaça temporal", motion: "crouch", fxCue: "windup" },
    { frame: "moveTile_1", strip: "moveTile", durationRatio: 0.16, label: "Asas douradas abrem", motion: "hover", fxCue: "approach" },
    { frame: "strike_1", strip: "victoryCenter", durationRatio: 0.17, label: "Núcleo cronológico", motion: "charge", fxCue: "apex" },
    { frame: "strike_2", strip: "victoryCenter", durationRatio: 0.2, label: "Feixe temporal!", motion: "beam", shake: 0.028, fxCue: "impact" },
    { frame: "victoryCenter_2", strip: "victoryCenter", durationRatio: 0.17, label: "Halo de engrenagens", motion: "whirlpool", shake: 0.022, fxCue: "show" },
    { frame: "strike_3", strip: "victoryCenter", durationRatio: 0.16, label: "Triunfo temporal", motion: "roar", fxCue: "triumph" }
  ],
  "solar-phoenix": [
    { frame: "moveTile_0", strip: "moveTile", durationRatio: 0.14, label: "Alça voo solar", motion: "hover", customTexture: "phoenix-nobase", customFrameIndex: 0, fxCue: "windup" },
    { frame: "moveTile_1", strip: "moveTile", durationRatio: 0.16, label: "Rasante flamejante", motion: "swoop", customTexture: "phoenix-nobase", customFrameIndex: 1, fxCue: "approach" },
    { frame: "moveTile_2", strip: "moveTile", durationRatio: 0.15, label: "Giro incandescente", motion: "swoop", customTexture: "phoenix-nobase", customFrameIndex: 2, fxCue: "apex" },
    { frame: "moveTile_3", strip: "moveTile", durationRatio: 0.18, label: "Mergulho meteoro!", motion: "dive", shake: 0.026, customTexture: "phoenix-nobase", customFrameIndex: 3, fxCue: "impact" },
    { frame: "victoryCenter_2", strip: "victoryCenter", durationRatio: 0.18, label: "Mar de fogo!", motion: "ascend", shake: 0.02, customTexture: "phoenix-nobase", customFrameIndex: 4, fxCue: "show" },
    { frame: "victoryCenter_3", strip: "victoryCenter", durationRatio: 0.19, label: "Supernova celestial!", motion: "roar", shake: 0.032, customTexture: "phoenix-nobase", customFrameIndex: 5, fxCue: "triumph" }
  ]
};
function getAtlasTextureKey(id) {
  return `guardian-atlas-${id}`;
}
function getAtlasJsonPath(imagePath) {
  return imagePath.replace(/\.(?:png|webp)$/i, ".json");
}
function buildLegacyConfig(manifest) {
  const id = manifest.id;
  const frameCount = manifest.animations.fatality.frames;
  const stepDuration = Math.max(180, Math.round(manifest.fatality.durationMs / frameCount));
  const labels = GUARDIAN_FATALITY_LABELS[id];
  const fatalityFrames = Array.from({ length: frameCount }, (_, idx) => ({
    key: `fatality-${id}-${idx + 1}`,
    path: `./assets/sprites/fatalities/${id}_frame_${idx + 1}.png`,
    durationMs: stepDuration,
    label: labels[idx] || `Etapa ${idx + 1}`
  }));
  return {
    id,
    styleId: GUARDIAN_TO_STYLE[id],
    nome: manifest.name,
    subtitulo: GUARDIAN_SUBTITLES[id],
    realm: manifest.realm,
    raridade: manifest.rarity,
    corPrimaria: manifest.colors.primary,
    corSecundaria: manifest.colors.secondary,
    corVfx: manifest.colors.vfx,
    corPrimariaHex: parseHexColor(manifest.colors.vfx || manifest.colors.primary),
    corSecundariaHex: parseHexColor(manifest.colors.secondary),
    estados: {
      idle: `./assets/sprites/guardians/${id}_idle.png`,
      attack1: `./assets/sprites/guardians/${id}_idle.png`,
      attack2: `./assets/sprites/guardians/${id}_idle.png`,
      skill: `./assets/sprites/guardians/${id}_idle.png`,
      hero: `./assets/sprites/guardians/${id}_hero.png`
    },
    assets: manifest.assets,
    animations: manifest.animations,
    spriteMetrics: GUARDIAN_SPRITE_METRICS[id],
    fatalityFrames,
    fatalityId: manifest.fatality.id,
    fatalityNome: manifest.fatality.name,
    fatalityDesc: GUARDIAN_FATALITY_DESCS[id],
    duracaoMs: manifest.fatality.durationMs,
    cameraPreset: mapCameraPreset(manifest.fatality.cameraPreset),
    hitstopMs: manifest.fatality.hitstopMs,
    sfxKey: manifest.fatality.sfxKey
  };
}
const GUARDIANS_CONFIG = GUARDIAN_IDS.map(
  (id) => buildLegacyConfig(GUARDIANS_MANIFEST[id])
);
const GUARDIANS_BY_ID = GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {}
);
GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.styleId] = item;
    return acc;
  },
  {}
);
function normalizeGuardianId(raw) {
  if (!raw) return "chrono-scarab";
  const trimmed = raw.trim();
  if (trimmed in GUARDIANS_MANIFEST) {
    return trimmed;
  }
  const upper = trimmed.toUpperCase();
  if (upper in STYLE_TO_GUARDIAN_ID) {
    return STYLE_TO_GUARDIAN_ID[upper];
  }
  return "chrono-scarab";
}
function toPieceStyleId(guardianOrStyle) {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIAN_TO_STYLE[gid];
}
function getGuardianConfig(guardianOrStyle) {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIANS_BY_ID[gid];
}
const ASSET_KEYS = {
  SCARAB: "scarab",
  LEVIATHAN: "leviathan",
  PHOENIX: "phoenix",
  ONI: "oni",
  GOLEM: "golem",
  WYRM: "wyrm"
};
const PIECE_STYLES = GUARDIANS_CONFIG.map((cfg) => ({
  id: cfg.styleId,
  guardianId: cfg.id,
  assetKey: ASSET_KEYS[cfg.styleId],
  name: cfg.nome,
  subtitle: cfg.subtitulo,
  rarity: cfg.raridade,
  killTitle: cfg.fatalityNome,
  killDesc: cfg.fatalityDesc,
  accentHex: cfg.corPrimariaHex,
  primaryColor: cfg.corPrimaria,
  secondaryColor: cfg.corSecundaria
}));
const DEFAULT_BOT_STYLES = {
  [PlayerColor.RED]: "PHOENIX",
  [PlayerColor.GREEN]: "WYRM",
  [PlayerColor.YELLOW]: "SCARAB",
  [PlayerColor.BLUE]: "LEVIATHAN"
};
function normalizePieceStyleId(raw) {
  return toPieceStyleId(raw);
}
function getPieceStyleMeta(styleId) {
  const normalized = normalizePieceStyleId(styleId);
  return PIECE_STYLES.find((s) => s.id === normalized) || PIECE_STYLES[0];
}
function getCreatureHeroPath(styleId) {
  const cfg = getGuardianConfig(normalizeGuardianId(styleId));
  return cfg.estados.idle;
}
({
  [PlayerColor.RED]: {},
  [PlayerColor.GREEN]: {},
  [PlayerColor.YELLOW]: {},
  [PlayerColor.BLUE]: {}
});
function getDefaultGameConfig(mode = "Classic", playerCount = 4) {
  return {
    mode,
    playerCount,
    piecesPerPlayer: mode === "Quick" ? 2 : 4,
    needSixToLeaveBase: true,
    extraTurnOnSix: true,
    maxConsecutiveSixes: 3,
    captureEnabled: true,
    extraTurnOnCapture: true,
    exactRollToFinish: true,
    timerEnabled: mode === "Blitz",
    turnTimeLimitSeconds: mode === "Blitz" ? 15 : 30,
    powersEnabled: mode === "Power",
    animationSpeedMultiplier: 1,
    tournamentStage: mode === "Tournament" ? "ROUND_1" : void 0,
    finalStartDeployed: false
  };
}
const TOURNAMENT_SCHEMA_VERSION = 1;
const TOURNAMENT_STAGE_ORDER = ["ROUND_1", "SEMIFINAL", "FINAL"];
function getTournamentStageIndex(stage) {
  return TOURNAMENT_STAGE_ORDER.indexOf(stage);
}
function getNextTournamentStage(stage) {
  const idx = getTournamentStageIndex(stage);
  if (idx < 0 || idx >= TOURNAMENT_STAGE_ORDER.length - 1) return null;
  return TOURNAMENT_STAGE_ORDER[idx + 1];
}
function createTournamentState(params) {
  return {
    schemaVersion: TOURNAMENT_SCHEMA_VERSION,
    id: `cup-${Date.now()}`,
    stage: "ROUND_1",
    status: "IN_PROGRESS",
    playerCount: params.playerCount,
    powersEnabled: Boolean(params.powersEnabled),
    secondChanceUsed: false,
    bonusFinalStartCharge: false,
    lastHumanRank: null,
    lastStepsMissingToThrone: 0,
    seats: params.seats.map((s) => ({
      ...s,
      pieceStyle: normalizePieceStyleId(s.pieceStyle)
    })),
    qualifiedBotNames: [],
    updatedAt: Date.now()
  };
}
function computeStepsRemainingToThrone(player) {
  if (!player || !Array.isArray(player.pieces) || player.pieces.length === 0) return 0;
  const maxProgress = player.pieces.length * 56;
  const currentProgress = player.pieces.reduce((sum, pc) => sum + Math.max(0, Math.min(56, pc.progress || 0)), 0);
  return Math.max(0, maxProgress - currentProgress);
}
function buildTournamentMatchConfig(state) {
  const base = getDefaultGameConfig("Tournament", state.playerCount);
  base.powersEnabled = state.powersEnabled;
  base.tournamentStage = state.stage;
  if (state.bonusFinalStartCharge && (state.stage === "SEMIFINAL" || state.stage === "FINAL")) {
    base.finalBonusCharge = true;
  }
  if (state.stage === "FINAL") {
    base.finalStartDeployed = true;
    base.timerEnabled = true;
    base.turnTimeLimitSeconds = 18;
  }
  return base;
}
function resolveTournamentMatchResult(state, sortedStandings, humanPlayerId) {
  const resolvedHumanIdx = sortedStandings.findIndex(
    (p) => humanPlayerId ? p.id === humanPlayerId : p.type === "HUMAN"
  );
  const humanIdx = resolvedHumanIdx >= 0 ? resolvedHumanIdx : 0;
  const humanRank = humanIdx + 1;
  const humanPlayer = sortedStandings[humanIdx];
  const stepsMissing = computeStepsRemainingToThrone(humanPlayer);
  const passThreshold = state.playerCount >= 3 ? 2 : 1;
  const qualified = humanRank <= passThreshold;
  const updated = {
    ...state,
    lastHumanRank: humanRank,
    lastStepsMissingToThrone: humanRank === 1 ? 0 : stepsMissing,
    updatedAt: Date.now()
  };
  if (state.stage === "FINAL") {
    const isChampion = humanRank === 1;
    updated.status = isChampion ? "CHAMPION" : "ELIMINATED";
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: isChampion,
      canSecondChance: false,
      isChampion
    };
  }
  if (qualified) {
    updated.status = "ADVANCE_READY";
    if (state.playerCount === 2 && humanRank === 1) {
      updated.bonusFinalStartCharge = true;
    }
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: true,
      canSecondChance: false,
      isChampion: false
    };
  }
  const isLastPlace = humanRank >= state.playerCount;
  const canSecondChance = state.stage === "ROUND_1" && isLastPlace && !state.secondChanceUsed;
  updated.status = canSecondChance ? "REPESCAGEM_OFFERED" : "ELIMINATED";
  return {
    nextState: updated,
    humanRank,
    stepsMissingToThrone: updated.lastStepsMissingToThrone,
    advanced: false,
    canSecondChance,
    isChampion: false
  };
}
function advanceTournamentStage(state) {
  const next = getNextTournamentStage(state.stage);
  if (!next) return state;
  return {
    ...state,
    stage: next,
    status: "IN_PROGRESS",
    updatedAt: Date.now()
  };
}
function resolveSecondChanceDuel(state, humanRoll, botRoll) {
  const won = humanRoll >= botRoll;
  const nextState = {
    ...state,
    secondChanceUsed: true,
    stage: won ? "SEMIFINAL" : state.stage,
    status: won ? "IN_PROGRESS" : "ELIMINATED",
    updatedAt: Date.now()
  };
  return { won, nextState };
}
function isValidTournamentState(raw) {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw;
  return obj.schemaVersion === TOURNAMENT_SCHEMA_VERSION && typeof obj.id === "string" && (obj.stage === "ROUND_1" || obj.stage === "SEMIFINAL" || obj.stage === "FINAL") && Array.isArray(obj.seats) && obj.seats.length >= 2 && (obj.playerCount === 2 || obj.playerCount === 3 || obj.playerCount === 4);
}
const DEFAULT_POWER_HAND = ["IMPULSE", "MIST_SHIELD", "YARD_MAGNET"];
const POWER_CATALOG = {
  IMPULSE: {
    id: "IMPULSE",
    accentColor: "#f59e0b",
    accentHex: 16096779,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    `
  },
  WALL: {
    id: "WALL",
    accentColor: "#d97706",
    accentHex: 14251782,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2"/>
        <path d="M3 10h18M3 15h18M9 4v6M15 10v5M9 15v5"/>
      </svg>
    `
  },
  MIST_SHIELD: {
    id: "MIST_SHIELD",
    accentColor: "#38bdf8",
    accentHex: 3718648,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    `
  },
  SWAP: {
    id: "SWAP",
    accentColor: "#a855f7",
    accentHex: 11032055,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="17 1 21 5 17 9"/>
        <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
        <polyline points="7 23 3 19 7 15"/>
        <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
      </svg>
    `
  },
  YARD_MAGNET: {
    id: "YARD_MAGNET",
    accentColor: "#22c55e",
    accentHex: 2278750,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/>
        <path d="m5 8 4 4"/>
        <path d="m12 15 4 4"/>
      </svg>
    `
  },
  GUARDIAN_FURY: {
    id: "GUARDIAN_FURY",
    accentColor: "#ef4444",
    accentHex: 15680580,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
      </svg>
    `
  }
};
function normalizePowerHand(hand) {
  const unique = [];
  if (Array.isArray(hand)) {
    for (const id of hand) {
      if (POWER_CATALOG[id] && !unique.includes(id)) {
        unique.push(id);
      }
      if (unique.length >= 3) break;
    }
  }
  for (const fallback of DEFAULT_POWER_HAND) {
    if (unique.length >= 3) break;
    if (!unique.includes(fallback)) {
      unique.push(fallback);
    }
  }
  return unique.slice(0, 3);
}
function createInitialPowerSlots(hand) {
  return normalizePowerHand(hand).map((id) => ({
    id,
    charges: 1,
    maxCharges: 1
  }));
}
function createBotPowerHand(seedIndex) {
  const presets = [
    ["IMPULSE", "MIST_SHIELD", "YARD_MAGNET"],
    ["WALL", "SWAP", "IMPULSE"],
    ["MIST_SHIELD", "SWAP", "GUARDIAN_FURY"],
    ["IMPULSE", "WALL", "YARD_MAGNET"]
  ];
  return presets[Math.abs(seedIndex) % presets.length];
}
var TurnPhase = /* @__PURE__ */ ((TurnPhase2) => {
  TurnPhase2["WAITING_FOR_ROLL"] = "WAITING_FOR_ROLL";
  TurnPhase2["ROLLING"] = "ROLLING";
  TurnPhase2["SELECTING_PIECE"] = "SELECTING_PIECE";
  TurnPhase2["ANIMATING_MOVE"] = "ANIMATING_MOVE";
  TurnPhase2["RESOLVING"] = "RESOLVING";
  TurnPhase2["TURN_END"] = "TURN_END";
  TurnPhase2["GAME_OVER"] = "GAME_OVER";
  return TurnPhase2;
})(TurnPhase || {});
const SAVED_MATCH_SCHEMA_VERSION = 1;
function isValidSavedMatchSnapshot(value) {
  if (!value || typeof value !== "object") return false;
  const s = value;
  if (s.schemaVersion !== SAVED_MATCH_SCHEMA_VERSION) return false;
  if (!s.config || typeof s.config !== "object") return false;
  if (!Array.isArray(s.players) || s.players.length < 2) return false;
  if (typeof s.activePlayerIndex !== "number" || s.activePlayerIndex < 0 || s.activePlayerIndex >= s.players.length) {
    return false;
  }
  if (typeof s.currentTurn !== "number" || s.currentTurn < 1) return false;
  if (s.phase === TurnPhase.GAME_OVER) return false;
  if (!Array.isArray(s.diceRolls) || s.diceRolls.length !== 6) return false;
  return s.players.every(
    (p) => p && typeof p === "object" && typeof p.id === "string" && typeof p.color === "string" && Array.isArray(p.pieces) && p.pieces.length > 0 && p.stats && typeof p.stats === "object"
  );
}
function formatMatchDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1e3));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor(totalSec % 3600 / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  if (hrs > 0) return `${hrs}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}
function computeDiceRollStats(diceRolls) {
  const counts = [
    Math.max(0, Math.floor(diceRolls[0] || 0)),
    Math.max(0, Math.floor(diceRolls[1] || 0)),
    Math.max(0, Math.floor(diceRolls[2] || 0)),
    Math.max(0, Math.floor(diceRolls[3] || 0)),
    Math.max(0, Math.floor(diceRolls[4] || 0)),
    Math.max(0, Math.floor(diceRolls[5] || 0))
  ];
  let total = 0;
  let weightedSum = 0;
  let maxCount = 0;
  for (let i = 0; i < 6; i++) {
    const c = counts[i];
    total += c;
    weightedSum += c * (i + 1);
    if (c > maxCount) maxCount = c;
  }
  return {
    total,
    sixes: counts[5],
    average: total > 0 ? Math.round(weightedSum / total * 10) / 10 : 0,
    counts,
    maxCount: Math.max(1, maxCount)
  };
}
const DEFAULT_SETTINGS = {
  musicVolume: 0.85,
  sfxVolume: 0.8,
  hapticsEnabled: true,
  animationSpeed: "NORMAL",
  fatalityMode: "ALWAYS",
  language: "pt-BR"
};
const DEFAULT_STATS = {
  gamesPlayed: 0,
  gamesWon: 0,
  gamesLost: 0,
  captures: 0,
  piecesFinished: 0,
  sixesRolled: 0,
  favoriteMode: "Classic",
  totalPlayTime: 0
};
const DEFAULT_MASTERY = {
  version: 1,
  records: {}
};
const STORAGE_KEYS = {
  SETTINGS: "ludo_arena_settings",
  STATS: "ludo_arena_stats",
  PLAYER_NAME: "ludo_arena_player_name",
  PIECE_STYLE: "ludo_arena_piece_style",
  MASTERY: "ludo_arena_guardian_mastery_v1",
  TUTORIAL_COMPLETED: "ludo_arena_tutorial",
  TOURNAMENT: "ludo_arena_tournament_v1",
  POWER_HAND: "ludo_arena_power_hand_v1",
  SAVED_MATCH: "ludo_arena_saved_match_v1"
};
const _StorageService = class _StorageService {
  constructor() {
    __publicField(this, "memoryFallback", {});
  }
  getItem(key) {
    try {
      if (typeof localStorage !== "undefined") {
        return localStorage.getItem(key);
      }
      return this.memoryFallback[key] || null;
    } catch {
      return this.memoryFallback[key] || null;
    }
  }
  setItem(key, val) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, val);
      }
      this.memoryFallback[key] = val;
    } catch {
      this.memoryFallback[key] = val;
    }
  }
  static getInstance() {
    if (!_StorageService.instance) {
      _StorageService.instance = new _StorageService();
    }
    return _StorageService.instance;
  }
  getSettings() {
    try {
      const data = this.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }
  saveSettings(settings) {
    try {
      const current = this.getSettings();
      const updated = { ...current, ...settings };
      this.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    } catch (err) {
      console.warn("StorageService: failed to save settings", err);
    }
  }
  getStats() {
    try {
      const data = this.getItem(STORAGE_KEYS.STATS);
      return data ? { ...DEFAULT_STATS, ...JSON.parse(data) } : DEFAULT_STATS;
    } catch {
      return DEFAULT_STATS;
    }
  }
  saveStats(stats) {
    try {
      const current = this.getStats();
      const updated = { ...current, ...stats };
      this.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
    } catch (err) {
      console.warn("StorageService: failed to save stats", err);
    }
  }
  getPlayerName() {
    try {
      return this.getItem(STORAGE_KEYS.PLAYER_NAME) || "Jogador 1";
    } catch {
      return "Jogador 1";
    }
  }
  savePlayerName(name) {
    try {
      this.setItem(STORAGE_KEYS.PLAYER_NAME, name.trim() || "Jogador 1");
    } catch (err) {
      console.warn("StorageService: failed to save player name", err);
    }
  }
  getPieceStyle() {
    try {
      const val = this.getItem(STORAGE_KEYS.PIECE_STYLE);
      if (!val) return "PHOENIX";
      return normalizePieceStyleId(val);
    } catch {
      return "PHOENIX";
    }
  }
  savePieceStyle(style) {
    try {
      this.setItem(STORAGE_KEYS.PIECE_STYLE, style);
    } catch (err) {
      console.warn("StorageService: failed to save piece style", err);
    }
  }
  getGuardianMastery() {
    try {
      const data = this.getItem(STORAGE_KEYS.MASTERY);
      return data ? { ...DEFAULT_MASTERY, ...JSON.parse(data) } : DEFAULT_MASTERY;
    } catch {
      return DEFAULT_MASTERY;
    }
  }
  recordGuardianMatch(styleId, isWin, captures) {
    try {
      const mastery = this.getGuardianMastery();
      const existing = mastery.records[styleId] || { gamesPlayed: 0, wins: 0, captures: 0 };
      mastery.records[styleId] = {
        gamesPlayed: existing.gamesPlayed + 1,
        wins: existing.wins + (isWin ? 1 : 0),
        captures: existing.captures + captures
      };
      this.setItem(STORAGE_KEYS.MASTERY, JSON.stringify(mastery));
    } catch (err) {
      console.warn("StorageService: failed to record guardian mastery", err);
    }
  }
  getTournamentState() {
    try {
      const raw = this.getItem(STORAGE_KEYS.TOURNAMENT);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isValidTournamentState(parsed) || parsed.schemaVersion !== TOURNAMENT_SCHEMA_VERSION) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
  saveTournamentState(state) {
    try {
      const payload = {
        ...state,
        schemaVersion: TOURNAMENT_SCHEMA_VERSION,
        updatedAt: Date.now()
      };
      this.setItem(STORAGE_KEYS.TOURNAMENT, JSON.stringify(payload));
    } catch (err) {
      console.warn("StorageService: failed to save tournament state", err);
    }
  }
  clearTournamentState() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(STORAGE_KEYS.TOURNAMENT);
      }
      delete this.memoryFallback[STORAGE_KEYS.TOURNAMENT];
    } catch {
      delete this.memoryFallback[STORAGE_KEYS.TOURNAMENT];
    }
  }
  getPowerHand() {
    try {
      const raw = this.getItem(STORAGE_KEYS.POWER_HAND);
      if (!raw) return normalizePowerHand();
      return normalizePowerHand(JSON.parse(raw));
    } catch {
      return normalizePowerHand();
    }
  }
  savePowerHand(hand) {
    try {
      this.setItem(STORAGE_KEYS.POWER_HAND, JSON.stringify(normalizePowerHand(hand)));
    } catch (err) {
      console.warn("StorageService: failed to save power hand", err);
    }
  }
  getSavedMatch() {
    try {
      const raw = this.getItem(STORAGE_KEYS.SAVED_MATCH);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isValidSavedMatchSnapshot(parsed) || parsed.schemaVersion !== SAVED_MATCH_SCHEMA_VERSION) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
  saveMatch(snapshot) {
    try {
      const payload = {
        ...snapshot,
        schemaVersion: SAVED_MATCH_SCHEMA_VERSION,
        savedAt: Date.now()
      };
      this.setItem(STORAGE_KEYS.SAVED_MATCH, JSON.stringify(payload));
    } catch (err) {
      console.warn("StorageService: failed to save match snapshot", err);
    }
  }
  clearSavedMatch() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(STORAGE_KEYS.SAVED_MATCH);
      }
      delete this.memoryFallback[STORAGE_KEYS.SAVED_MATCH];
    } catch {
      delete this.memoryFallback[STORAGE_KEYS.SAVED_MATCH];
    }
  }
};
__publicField(_StorageService, "instance");
let StorageService = _StorageService;
const BASE_DICE_ROLL_MS = 580;
const DICE_IMPACT_RATIO = 0.74;
function clampDiceSpeed(speedMultiplier) {
  if (!Number.isFinite(speedMultiplier)) return 1;
  return Math.max(0.5, Math.min(3, speedMultiplier));
}
function getDiceRollDurationMs(speedMultiplier = 1) {
  const safe = clampDiceSpeed(speedMultiplier);
  return Math.max(220, Math.round(BASE_DICE_ROLL_MS / safe));
}
function getInterTurnDelayMs(speedMultiplier = 1) {
  return Math.max(120, Math.round(300 / clampDiceSpeed(speedMultiplier)));
}
function getBotPreRollDelayMs(speedMultiplier = 1) {
  return Math.max(150, Math.round(420 / clampDiceSpeed(speedMultiplier)));
}
function getBotMoveDelayMs(speedMultiplier = 1) {
  return Math.max(90, Math.round(210 / clampDiceSpeed(speedMultiplier)));
}
function getHumanAutoMoveDelayMs(speedMultiplier = 1) {
  return Math.max(80, Math.round(160 / clampDiceSpeed(speedMultiplier)));
}
function getNoMovesDelayMs(speedMultiplier = 1) {
  return Math.max(180, Math.round(440 / clampDiceSpeed(speedMultiplier)));
}
function getExtraTurnDelayMs(speedMultiplier = 1) {
  return Math.max(120, Math.round(240 / clampDiceSpeed(speedMultiplier)));
}
function getPostMoveSettleMs(speedMultiplier = 1) {
  return Math.max(80, Math.round(150 / clampDiceSpeed(speedMultiplier)));
}
const PROGRESSION_ROOTS_8 = [
  73.42,
  // Bar 1: D2
  65.41,
  // Bar 2: C2
  58.27,
  // Bar 3: Bb1
  55,
  // Bar 4: A1
  73.42,
  // Bar 5: D2
  87.31,
  // Bar 6: F2
  98,
  // Bar 7: G2
  55
  // Bar 8: A1 (turnaround)
];
const BAR_CHORDS_8 = [
  [146.83, 220, 261.63, 349.23],
  // Dm7
  [130.81, 196, 233.08, 293.66],
  // C7sus / Cm
  [116.54, 174.61, 220, 293.66],
  // Bbmaj7
  [110, 164.81, 220, 277.18],
  // A7
  [146.83, 220, 293.66, 349.23],
  // Dm
  [174.61, 220, 261.63, 349.23],
  // Fmaj
  [196, 233.08, 293.66, 392],
  // Gm7
  [110, 164.81, 220, 277.18]
  // A7 tension turnaround
];
const ARENA_LEAD_128 = [
  // Bar 1 (Dm) - fierce battle motif
  587.33,
  0,
  698.46,
  0,
  659.25,
  587.33,
  0,
  880,
  0,
  783.99,
  698.46,
  0,
  659.25,
  0,
  523.25,
  0,
  // Bar 2 (C) - syncopated answer
  523.25,
  0,
  659.25,
  0,
  587.33,
  523.25,
  0,
  783.99,
  0,
  698.46,
  659.25,
  0,
  587.33,
  0,
  440,
  0,
  // Bar 3 (Bb) - climbing tension
  466.16,
  0,
  587.33,
  0,
  698.46,
  0,
  880,
  0,
  783.99,
  0,
  698.46,
  659.25,
  587.33,
  0,
  659.25,
  0,
  // Bar 4 (A7) - heroic spike
  554.37,
  0,
  659.25,
  0,
  880,
  0,
  1046.5,
  880,
  783.99,
  698.46,
  659.25,
  0,
  554.37,
  0,
  440,
  0,
  // Bar 5 (Dm lift) - energetic octave leap
  587.33,
  0,
  880,
  0,
  783.99,
  0,
  698.46,
  659.25,
  587.33,
  0,
  698.46,
  0,
  880,
  0,
  1046.5,
  0,
  // Bar 6 (F) - triumphant crest
  880,
  0,
  1046.5,
  0,
  1174.66,
  1046.5,
  0,
  880,
  0,
  783.99,
  698.46,
  0,
  659.25,
  0,
  587.33,
  0,
  // Bar 7 (Gm) - driving momentum
  783.99,
  0,
  698.46,
  587.33,
  783.99,
  0,
  932.33,
  0,
  880,
  0,
  783.99,
  698.46,
  587.33,
  0,
  698.46,
  0,
  // Bar 8 (A7 turnaround) - fierce climax cascade
  880,
  0,
  1108.73,
  0,
  1046.5,
  880,
  783.99,
  0,
  698.46,
  659.25,
  587.33,
  554.37,
  440,
  554.37,
  659.25,
  0
];
const ARENA_ARP_PATTERN = [0, 2, 1, 3, 0, 2, 3, 1];
const MENU_LEAD_64 = [
  587.33,
  0,
  440,
  523.25,
  587.33,
  0,
  698.46,
  0,
  659.25,
  0,
  587.33,
  0,
  523.25,
  0,
  440,
  0,
  523.25,
  0,
  392,
  440,
  523.25,
  0,
  659.25,
  0,
  587.33,
  0,
  523.25,
  0,
  440,
  0,
  392,
  0,
  466.16,
  0,
  349.23,
  440,
  587.33,
  0,
  698.46,
  0,
  659.25,
  0,
  587.33,
  0,
  523.25,
  440,
  523.25,
  0,
  554.37,
  0,
  440,
  554.37,
  659.25,
  0,
  880,
  0,
  783.99,
  0,
  659.25,
  0,
  554.37,
  0,
  440,
  0
];
const VICTORY_FANFARE_EFFECTS = /* @__PURE__ */ new Set([
  "victory",
  "sfx_scarab_win",
  "sfx_leviathan_win",
  "sfx_phoenix_win",
  "sfx_oni_win",
  "sfx_golem_win",
  "sfx_wyrm_win"
]);
const FATALITY_EFFECTS = /* @__PURE__ */ new Set([
  "killScarab",
  "killLeviathan",
  "killPhoenix",
  "killOni",
  "killGolem",
  "killWyrm",
  "sfx_scarab_beam",
  "sfx_fatality_temporal",
  "sfx_leviathan_whirlpool",
  "sfx_fatality_abyss",
  "sfx_phoenix_supernova",
  "sfx_fatality_supernova",
  "sfx_oni_slam",
  "sfx_fatality_kanabo",
  "sfx_golem_implosion",
  "sfx_fatality_gravity",
  "sfx_wyrm_acid",
  "sfx_fatality_acid"
]);
const GUARDIAN_MOVE_EFFECTS = /* @__PURE__ */ new Set([
  "sfx_scarab_dash",
  "sfx_leviathan_wave",
  "sfx_phoenix_flap",
  "sfx_oni_stomp",
  "sfx_golem_thud",
  "sfx_wyrm_slither"
]);
const JUBILEE_EFFECTS = /* @__PURE__ */ new Set([
  "sfx_jubilee_chime",
  "sfx_jubilee_splash",
  "sfx_jubilee_firework",
  "sfx_jubilee_roar",
  "sfx_jubilee_crystal",
  "sfx_jubilee_hiss"
]);
const MAX_ACTIVE_SFX_VOICES = 10;
function getSfxChannel(effect) {
  if (effect === "diceRoll" || effect === "diceResult") return "dice";
  if (effect === "boost") return "bonus";
  if (VICTORY_FANFARE_EFFECTS.has(effect) || effect === "confettiPop") return "fanfare";
  if (FATALITY_EFFECTS.has(effect) || effect === "capture" || JUBILEE_EFFECTS.has(effect)) {
    return "fatality";
  }
  if (effect === "pieceMove" || effect === "pieceLand" || effect === "safeTile" || effect === "finish" || GUARDIAN_MOVE_EFFECTS.has(effect)) {
    return "move";
  }
  return "ui";
}
function getDiceRollClickOffsetsSec(speedMultiplier = 1) {
  const rollSec = getDiceRollDurationMs(speedMultiplier) / 1e3;
  const impactSec = rollSec * DICE_IMPACT_RATIO;
  return [0, 0.16, 0.36, 0.58].map((ratio) => Number((impactSec * ratio).toFixed(4)));
}
function getSfxDedupBucket(effect) {
  if (VICTORY_FANFARE_EFFECTS.has(effect)) return "victory_fanfare";
  if (FATALITY_EFFECTS.has(effect)) return "fatality_fx";
  if (GUARDIAN_MOVE_EFFECTS.has(effect)) return "guardian_move_fx";
  if (JUBILEE_EFFECTS.has(effect)) return "jubilee_fx";
  return effect;
}
function getDefaultSfxCooldownMs(effect) {
  if (VICTORY_FANFARE_EFFECTS.has(effect)) return 900;
  if (FATALITY_EFFECTS.has(effect)) return 650;
  if (GUARDIAN_MOVE_EFFECTS.has(effect)) return 180;
  if (JUBILEE_EFFECTS.has(effect)) return 260;
  switch (effect) {
    case "pieceLand":
      return 95;
    case "pieceMove":
      return 75;
    case "safeTile":
      return 240;
    case "boost":
      return 220;
    case "diceRoll":
      return 95;
    case "diceResult":
      return 95;
    case "capture":
      return 180;
    case "confettiPop":
      return 500;
    case "button":
      return 55;
    case "powerUse":
    case "powerShieldBlock":
    case "powerSwap":
      return 140;
    default:
      return 50;
  }
}
function shouldAllowSfx(lastPlayedMap, effect, nowMs = Date.now(), cooldownMs = getDefaultSfxCooldownMs(effect)) {
  const bucket = getSfxDedupBucket(effect);
  const prev = lastPlayedMap.get(bucket);
  if (typeof prev === "number" && nowMs - prev < cooldownMs) {
    return false;
  }
  lastPlayedMap.set(bucket, nowMs);
  return true;
}
const _AudioService = class _AudioService {
  constructor() {
    __publicField(this, "ctx", null);
    __publicField(this, "isInitialized", false);
    __publicField(this, "lifecycleListenersInstalled", false);
    __publicField(this, "isAppActive", true);
    __publicField(this, "resumeMusicAfterForeground", false);
    // Master & Bus Nodes (DynamicsCompressor eliminates clipping & keeps mix balanced)
    __publicField(this, "musicBus", null);
    __publicField(this, "musicFilter", null);
    __publicField(this, "sfxBus", null);
    __publicField(this, "noiseBuffer", null);
    __publicField(this, "lastSfxAtMs", /* @__PURE__ */ new Map());
    __publicField(this, "activeSfxVoices", 0);
    __publicField(this, "activeChannel", "ui");
    __publicField(this, "channelVoices", /* @__PURE__ */ new Map());
    __publicField(this, "cachedSettings", null);
    __publicField(this, "settingsFetchedAt", 0);
    // Web Audio Lookahead Scheduler State (prevents UI/Phaser frame jitter & audio stalls)
    __publicField(this, "currentTheme", "MENU");
    __publicField(this, "isMusicPlaying", false);
    __publicField(this, "musicTimer", null);
    __publicField(this, "musicStep", 0);
    __publicField(this, "nextNoteTime", 0);
    __publicField(this, "arenaTempoScale", 1);
  }
  static getInstance() {
    if (!_AudioService.instance) {
      _AudioService.instance = new _AudioService();
    }
    return _AudioService.instance;
  }
  init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.setupAudioGraph();
      this.installLifecycleListeners();
      if (this.ctx.state === "suspended") {
        const resume = () => {
          var _a;
          (_a = this.ctx) == null ? void 0 : _a.resume().then(() => {
            if (!this.isMusicPlaying && !this.isMusicMuted()) {
              this.startMusic(this.currentTheme);
            }
          });
          window.removeEventListener("click", resume);
          window.removeEventListener("touchstart", resume);
        };
        window.addEventListener("click", resume);
        window.addEventListener("touchstart", resume);
      }
      this.isInitialized = true;
    } catch (e) {
      console.warn("Web Audio not supported or failed to initialize", e);
    }
  }
  installLifecycleListeners() {
    if (this.lifecycleListenersInstalled) return;
    this.lifecycleListenersInstalled = true;
    this.isAppActive = document.visibilityState !== "hidden";
    document.addEventListener("visibilitychange", () => {
      this.setAppActive(document.visibilityState !== "hidden");
    });
    window.addEventListener("pagehide", () => this.setAppActive(false));
    window.addEventListener("pageshow", () => {
      if (document.visibilityState !== "hidden") this.setAppActive(true);
    });
    void App$1.addListener("appStateChange", ({ isActive }) => {
      this.setAppActive(isActive);
    }).catch(() => {
    });
  }
  setAppActive(isActive) {
    var _a, _b;
    if (this.isAppActive === isActive) return;
    this.isAppActive = isActive;
    if (!isActive) {
      this.resumeMusicAfterForeground = this.isMusicPlaying && !this.isMusicMuted();
      this.stopMusic();
      if (((_a = this.ctx) == null ? void 0 : _a.state) === "running") {
        void this.ctx.suspend().catch(() => {
        });
      }
      return;
    }
    const shouldResumeMusic = this.resumeMusicAfterForeground && !this.isMusicMuted();
    this.resumeMusicAfterForeground = false;
    if (shouldResumeMusic && ((_b = this.ctx) == null ? void 0 : _b.state) === "suspended") {
      void this.ctx.resume().then(() => {
        if (this.isAppActive && !this.isMusicMuted()) this.startMusic(this.currentTheme);
      }).catch(() => {
      });
    }
  }
  getNoiseBuffer(durationSec = 1.2) {
    if (!this.ctx) return null;
    if (this.noiseBuffer && this.noiseBuffer.duration >= durationSec) return this.noiseBuffer;
    const length = Math.floor(this.ctx.sampleRate * Math.max(1.2, durationSec));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }
  getCachedSettings() {
    const now = Date.now();
    if (!this.cachedSettings || now - this.settingsFetchedAt > 250) {
      this.cachedSettings = StorageService.getInstance().getSettings();
      this.settingsFetchedAt = now;
    }
    return this.cachedSettings;
  }
  refreshSettings() {
    this.cachedSettings = StorageService.getInstance().getSettings();
    this.settingsFetchedAt = Date.now();
    this.refreshMusicVolume();
  }
  setupAudioGraph() {
    if (!this.ctx || this.musicBus) return;
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
    compressor.knee.setValueAtTime(12, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(3.2, this.ctx.currentTime);
    compressor.attack.setValueAtTime(4e-3, this.ctx.currentTime);
    compressor.release.setValueAtTime(0.16, this.ctx.currentTime);
    compressor.connect(this.ctx.destination);
    const sfxBus = this.ctx.createGain();
    sfxBus.gain.setValueAtTime(0.9, this.ctx.currentTime);
    sfxBus.connect(compressor);
    this.sfxBus = sfxBus;
    const musicBus = this.ctx.createGain();
    const vol = this.getCachedSettings().musicVolume;
    musicBus.gain.setValueAtTime(Math.max(0, vol) * _AudioService.MUSIC_BUS_GAIN, this.ctx.currentTime);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(5200, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.9, this.ctx.currentTime);
    const delay = this.ctx.createDelay(1);
    delay.delayTime.setValueAtTime(0.227, this.ctx.currentTime);
    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.16, this.ctx.currentTime);
    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.16, this.ctx.currentTime);
    filter.connect(musicBus);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(musicBus);
    musicBus.connect(compressor);
    this.musicBus = musicBus;
    this.musicFilter = filter;
  }
  getSfxTarget() {
    return this.sfxBus || this.ctx.destination;
  }
  isMusicMuted() {
    return this.getCachedSettings().musicVolume <= 0;
  }
  toggleMusic() {
    const currentlyMuted = this.isMusicMuted();
    const nextVol = currentlyMuted ? 0.85 : 0;
    this.setMusicVolume(nextVol);
    return nextVol > 0;
  }
  setMusicVolume(volume) {
    const safeVol = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    const storage = StorageService.getInstance();
    storage.saveSettings({ musicVolume: safeVol });
    this.cachedSettings = storage.getSettings();
    this.settingsFetchedAt = Date.now();
    this.refreshMusicVolume();
    if (safeVol > 0) {
      if (!this.isMusicPlaying) {
        this.startMusic(this.currentTheme);
      }
    } else {
      this.stopMusic();
    }
  }
  setArenaTempoScale(scale) {
    const safe = Number.isFinite(scale) ? scale : 1;
    this.arenaTempoScale = Math.max(1, Math.min(1.18, safe));
  }
  refreshMusicVolume() {
    if (!this.ctx || !this.musicBus) return;
    const vol = this.getCachedSettings().musicVolume;
    const target = Math.max(0, vol) * _AudioService.MUSIC_BUS_GAIN;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }
  duckMusicTemporarily(durationSec = 1.2, duckRatio = 0.28) {
    if (!this.ctx || !this.musicBus || this.isMusicMuted()) return;
    const vol = this.getCachedSettings().musicVolume;
    const normal = Math.max(0, vol) * _AudioService.MUSIC_BUS_GAIN;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(normal * duckRatio, now, 0.03);
    this.musicBus.gain.setTargetAtTime(normal, now + durationSec * 0.72, 0.18);
  }
  startMusic(theme = this.currentTheme) {
    if (!this.isAppActive) return;
    const themeChanged = this.currentTheme !== theme;
    this.currentTheme = theme;
    if (this.isMusicMuted()) {
      this.stopMusic();
      return;
    }
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;
    this.setupAudioGraph();
    this.refreshMusicVolume();
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {
      });
    }
    if (this.isMusicPlaying && !themeChanged) {
      return;
    }
    this.stopMusic();
    this.isMusicPlaying = true;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;
    this.scheduleLookaheadNotes();
    this.musicTimer = setInterval(() => this.scheduleLookaheadNotes(), 25);
  }
  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }
  scheduleLookaheadNotes() {
    if (!this.ctx || !this.musicFilter || !this.isMusicPlaying || this.isMusicMuted()) return;
    if (this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (this.nextNoteTime < now - 0.25) {
      this.nextNoteTime = now + 0.03;
    }
    const bpm = this.currentTheme === "MENU" ? 116 : Math.round(132 * this.arenaTempoScale);
    const stepSec = 60 / bpm / 4;
    const scheduleAheadSec = 0.15;
    let guard = 0;
    while (this.nextNoteTime < now + scheduleAheadSec && guard < 8) {
      if (this.currentTheme === "MENU") {
        this.scheduleMenuStep(this.musicStep, this.nextNoteTime, stepSec);
      } else {
        this.scheduleArenaStep(this.musicStep, this.nextNoteTime, stepSec);
      }
      this.nextNoteTime += stepSec;
      this.musicStep++;
      guard++;
    }
  }
  scheduleMenuStep(rawStep, when, stepSec) {
    const step = rawStep % 64;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS_8[bar];
    const chord = BAR_CHORDS_8[bar];
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepInBar === 0 ? stepSec * 4.2 : stepSec * 2.2, 0.055, "triangle", 1700);
      });
    }
    if (stepInBar === 0 || stepInBar === 8 || stepInBar === 10) {
      this.playPunchyKick(when, stepInBar === 0 ? 0.34 : 0.24);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(when, 0.14);
    }
    if (step % 2 === 0 || stepInBar === 15) {
      this.playHiHat(when, stepInBar % 4 === 2 ? 0.075 : 0.036, stepInBar % 4 === 2 ? 0.065 : 0.026);
    }
    if (stepInBar % 2 === 0) {
      const bassHz = stepInBar % 4 === 2 ? root * 2 : root;
      this.playBassNote(bassHz, when, stepSec * 1.5, 0.16);
    }
    const leadHz = MENU_LEAD_64[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.85, 0.11, "sawtooth", 3e3);
      this.playSynthVoice(leadHz * 1.003, when, stepSec * 1.85, 0.055, "triangle", 4e3);
    }
  }
  scheduleArenaStep(rawStep, when, stepSec) {
    const step = rawStep % 128;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS_8[bar];
    const chord = BAR_CHORDS_8[bar];
    if (stepInBar % 4 === 0 || (bar === 1 || bar === 5) && stepInBar === 10 || (bar === 3 || bar === 7) && stepInBar === 14) {
      this.playPunchyKick(when, stepInBar === 0 ? 0.44 : 0.34);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(when, 0.21);
    } else if (bar === 7 && (stepInBar === 14 || stepInBar === 15)) {
      this.playCrispSnare(when, stepInBar === 14 ? 0.13 : 0.18);
    } else if (stepInBar === 15 && bar % 2 === 1) {
      this.playCrispSnare(when, 0.08);
    }
    const isOffbeat = stepInBar % 4 === 2;
    this.playHiHat(when, isOffbeat ? 0.09 : 0.04, isOffbeat ? 0.065 : 0.025);
    if (step % 2 === 0 || stepInBar === 11 || stepInBar === 15) {
      const octaveBoost = stepInBar % 4 === 2 || stepInBar === 11 ? 2 : 1;
      const gain = step % 2 === 0 ? 0.22 : 0.15;
      this.playBassNote(root * octaveBoost, when, stepSec * 1.35, gain);
    }
    if (stepInBar % 2 === 1) {
      const chordIdx = ARENA_ARP_PATTERN[(stepInBar >> 1) % ARENA_ARP_PATTERN.length];
      const arpHz = chord[chordIdx % chord.length] * 2;
      this.playSynthVoice(arpHz, when, stepSec * 1.1, 0.062, "triangle", 4600);
    }
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepSec * 1.5, 0.055, "sawtooth", 2300);
      });
    }
    const leadHz = ARENA_LEAD_128[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.9, 0.125, "sawtooth", 3900);
      this.playSynthVoice(leadHz * 0.5, when, stepSec * 1.6, 0.055, "square", 2200);
    }
  }
  playSynthVoice(freq, startTime, duration, peakGain, wave, cutoffHz) {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(cutoffHz, startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.35), startTime + duration);
    gain.gain.setValueAtTime(1e-4, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.025);
  }
  playBassNote(freq, startTime, duration, peakGain) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, startTime);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(980, startTime);
    filt.frequency.exponentialRampToValueAtTime(185, startTime + duration);
    filt.Q.setValueAtTime(3, startTime);
    gain.gain.setValueAtTime(1e-4, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 7e-3);
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
  playPunchyKick(startTime, peakGain) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(160, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.1);
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + 0.16);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.17);
  }
  playCrispSnare(startTime, peakGain) {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer(0.3);
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2350, startTime);
      filter.Q.setValueAtTime(0.85, startTime);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(peakGain, startTime);
      nGain.gain.exponentialRampToValueAtTime(1e-4, startTime + 0.12);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.musicBus);
      noise.start(startTime);
      noise.stop(startTime + 0.13);
    }
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(215, startTime);
    body.frequency.exponentialRampToValueAtTime(108, startTime + 0.055);
    bGain.gain.setValueAtTime(peakGain * 0.65, startTime);
    bGain.gain.exponentialRampToValueAtTime(1e-4, startTime + 0.075);
    body.connect(bGain);
    bGain.connect(this.musicBus);
    body.start(startTime);
    body.stop(startTime + 0.085);
  }
  playHiHat(startTime, peakGain, duration) {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer(0.2);
    if (!buf) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7600, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.01);
  }
  canSpawnSfxVoice(priority = false) {
    const cap = priority ? MAX_ACTIVE_SFX_VOICES + 4 : MAX_ACTIVE_SFX_VOICES;
    return this.activeSfxVoices < cap;
  }
  trackSfxNode(source, gain, nodesToDisconnect, channel = this.activeChannel) {
    this.activeSfxVoices++;
    let set = this.channelVoices.get(channel);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this.channelVoices.set(channel, set);
    }
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      set == null ? void 0 : set.delete(entry);
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      for (const n of nodesToDisconnect) {
        try {
          n.disconnect();
        } catch {
        }
      }
    };
    const entry = { source, gain, cleanup };
    set.add(entry);
    source.onended = cleanup;
  }
  stopChannel(channel, fadeSec = 0.018) {
    if (!this.ctx) return;
    const set = this.channelVoices.get(channel);
    if (!set || set.size === 0) return;
    const now = this.ctx.currentTime;
    const safeFade = Math.max(8e-3, fadeSec);
    const snapshot = Array.from(set);
    set.clear();
    snapshot.forEach((voice) => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(1e-4, voice.gain.gain.value || 0.02), now);
        voice.gain.gain.exponentialRampToValueAtTime(1e-4, now + safeFade);
        voice.source.stop(now + safeFade + 8e-3);
      } catch {
        voice.cleanup();
      }
    });
  }
  stopFatalityAudio() {
    this.stopChannel("fatality", 0.065);
  }
  stopDiceAudio() {
    this.stopChannel("dice", 0.012);
  }
  stopMoveAudio() {
    this.stopChannel("move", 0.02);
  }
  scheduleTone(startTime, duration, freqStart, freqEnd, peakGain, wave = "sine", filterFreq, filterType = "lowpass", filterQ = 1.5, priority = false) {
    if (!this.ctx || !this.canSpawnSfxVoice(priority)) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + Math.max(0.015, duration));
    gain.gain.setValueAtTime(1e-4, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(1e-3, peakGain), startTime + Math.min(0.025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
    const nodes = [osc, gain];
    if (filterFreq) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(filterFreq, startTime);
      filt.Q.setValueAtTime(filterQ, startTime);
      osc.connect(filt);
      filt.connect(gain);
      nodes.push(filt);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.getSfxTarget());
    this.trackSfxNode(osc, gain, nodes);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
  scheduleNoiseSweep(startTime, duration, freqStart, freqEnd, peakGain, filterType = "bandpass", Q = 1.6, priority = false) {
    if (!this.ctx || !this.canSpawnSfxVoice(priority)) return;
    const buf = this.getNoiseBuffer(duration + 0.05);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + Math.max(0.02, duration));
    filt.Q.setValueAtTime(Q, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(1e-4, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(1e-3, peakGain), startTime + Math.min(0.03, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.getSfxTarget());
    this.trackSfxNode(src, gain, [src, filt, gain]);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
  playSfx(effect, options = {}) {
    if (!this.isAppActive) return;
    const settings = this.getCachedSettings();
    if (settings.sfxVolume <= 0) return;
    if (!shouldAllowSfx(this.lastSfxAtMs, effect, Date.now())) {
      return;
    }
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;
    this.setupAudioGraph();
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {
      });
    }
    const channel = getSfxChannel(effect);
    this.activeChannel = channel;
    if (effect === "diceRoll") {
      this.stopChannel("dice", 0.012);
      this.stopChannel("bonus", 0.025);
      this.stopChannel("fatality", 0.055);
      this.stopChannel("move", 0.025);
      this.duckMusicTemporarily(0.42, 0.54);
    } else if (effect === "diceResult") {
      this.stopChannel("dice", 0.01);
    } else if (effect === "pieceLand" || effect === "safeTile") {
      this.stopChannel("move", 0.02);
    } else if (channel === "fatality") {
      if (!JUBILEE_EFFECTS.has(effect)) {
        this.stopChannel("fatality", 0.025);
      }
      this.stopChannel("dice", 0.018);
      this.stopChannel("move", 0.02);
      this.stopChannel("bonus", 0.02);
    } else if (effect === "boost") {
      this.stopChannel("bonus", 0.02);
      this.stopChannel("fatality", 0.05);
    } else if (channel === "fanfare") {
      this.stopChannel("fanfare", 0.03);
      this.stopChannel("fatality", 0.045);
      this.stopChannel("move", 0.025);
      this.stopChannel("dice", 0.02);
    }
    try {
      const v = settings.sfxVolume;
      const now = this.ctx.currentTime;
      const target = this.getSfxTarget();
      switch (effect) {
        case "button": {
          this.scheduleTone(now, 0.08, 460, 880, 0.14 * v, "sine");
          break;
        }
        case "diceRoll": {
          const clicks = getDiceRollClickOffsetsSec(options.speedMultiplier ?? 1);
          clicks.forEach((timeOffset, idx) => {
            const pitch = 230 + idx * 45 + Math.random() * 140;
            this.scheduleTone(
              now + timeOffset,
              0.026,
              pitch,
              92,
              (idx === clicks.length - 1 ? 0.28 : 0.17) * v,
              "triangle",
              920 + Math.random() * 420,
              "bandpass",
              3
            );
          });
          break;
        }
        case "diceResult": {
          this.scheduleTone(now, 0.075, 587.33, 587.33, 0.19 * v, "sine", void 0, "lowpass", 1.5, true);
          this.scheduleTone(now + 0.042, 0.18, 880, 880, 0.21 * v, "triangle", void 0, "lowpass", 1.5, true);
          break;
        }
        // 1) Crisp 0.2s wooden & stone tabletop tap (dry transient + subtle room tone)
        case "pieceMove":
        case "pieceLand": {
          const isLand = effect === "pieceLand";
          this.scheduleNoiseSweep(now, 0.022, isLand ? 1850 : 2400, isLand ? 780 : 1100, (isLand ? 0.34 : 0.24) * v, "bandpass", 2.6);
          this.scheduleTone(now, 0.065, isLand ? 290 : 390, isLand ? 115 : 165, (isLand ? 0.28 : 0.2) * v, "triangle", 1200, "lowpass", 1.2);
          this.scheduleTone(now, 0.04, isLand ? 920 : 1240, isLand ? 480 : 620, 0.09 * v, "sine");
          this.scheduleNoiseSweep(now + 0.015, 0.16, 620, 260, 0.045 * v, "bandpass", 0.9);
          break;
        }
        // Engaging crystalline sanctuary bell-chord when landing on a Safe star tile
        case "safeTile": {
          this.scheduleTone(now, 0.22, 293.66, 293.66, 0.14 * v, "triangle", 1400);
          [
            { offset: 0, freq: 587.33, dur: 0.28, gain: 0.2 },
            // D5
            { offset: 0.055, freq: 880, dur: 0.3, gain: 0.21 },
            // A5
            { offset: 0.11, freq: 1174.66, dur: 0.36, gain: 0.22 },
            // D6
            { offset: 0.165, freq: 1479.98, dur: 0.44, gain: 0.18 }
            // F#6 sparkle
          ].forEach((n) => {
            this.scheduleTone(now + n.offset, n.dur, n.freq, n.freq * 1.004, n.gain * v, "sine");
            this.scheduleTone(now + n.offset, n.dur * 0.6, n.freq * 2, n.freq * 2, n.gain * 0.28 * v, "triangle");
          });
          this.scheduleNoiseSweep(now + 0.04, 0.32, 3400, 6800, 0.065 * v, "highpass", 1.5);
          break;
        }
        // 2) Short 0.8s fantasy guardian elemental cues (punchy mid-range, clean ending)
        case "sfx_scarab_dash": {
          this.scheduleTone(now, 0.42, 880, 1320, 0.18 * v, "triangle", 3200, "bandpass", 2.4);
          this.scheduleTone(now + 0.06, 0.52, 1320, 1318.5, 0.14 * v, "sine");
          this.scheduleTone(now, 0.12, 540, 280, 0.16 * v, "square", 1800, "lowpass", 1.4);
          this.scheduleNoiseSweep(now, 0.28, 2200, 900, 0.12 * v, "bandpass", 2.2);
          break;
        }
        case "sfx_phoenix_flap": {
          this.scheduleNoiseSweep(now, 0.55, 380, 2400, 0.24 * v, "bandpass", 1.5);
          this.scheduleNoiseSweep(now + 0.2, 0.45, 1900, 620, 0.16 * v, "bandpass", 1.8);
          this.scheduleTone(now + 0.08, 0.48, 659.25, 987.77, 0.14 * v, "triangle", 2600);
          break;
        }
        case "sfx_leviathan_wave": {
          this.scheduleNoiseSweep(now, 0.62, 260, 1450, 0.2 * v, "bandpass", 1.9);
          this.scheduleTone(now, 0.42, 1480, 1468, 0.12 * v, "sine");
          this.scheduleTone(now + 0.12, 0.5, 987.77, 739.99, 0.13 * v, "triangle", 2400);
          break;
        }
        case "sfx_oni_stomp":
        case "sfx_golem_thud": {
          this.scheduleTone(now, 0.48, 175, 48, 0.36 * v, "sine");
          this.scheduleTone(now, 0.2, 310, 86, 0.22 * v, "triangle", 920);
          this.scheduleNoiseSweep(now, 0.34, 980, 240, 0.18 * v, "lowpass", 1.2);
          this.scheduleTone(now + 0.06, 0.58, 440, 329.63, 0.1 * v, "triangle", 1600);
          break;
        }
        case "sfx_wyrm_slither": {
          this.scheduleNoiseSweep(now, 0.52, 2400, 4200, 0.11 * v, "bandpass", 2.4);
          this.scheduleNoiseSweep(now + 0.14, 0.48, 1400, 620, 0.09 * v, "bandpass", 1.6);
          this.scheduleTone(now + 0.08, 0.36, 523.25, 440, 0.08 * v, "sine");
          break;
        }
        case "capture": {
          this.triggerBoomNoise(now, v, 1400, 0.28);
          this.scheduleTone(now, 0.22, 680, 140, 0.26 * v, "sawtooth", 1600);
          break;
        }
        // ==================== 3) 1.4s TWO-BEAT GUARDIAN FATALITIES ====================
        // Brief tension slice -> deep sub-bass impact + shattering stone & metallic slash + crisp tail
        case "killOni":
        case "sfx_oni_slam":
        case "sfx_fatality_kanabo": {
          this.duckMusicTemporarily(1.45);
          this.scheduleNoiseSweep(now, 0.28, 3200, 780, 0.26 * v, "bandpass", 2.8);
          this.scheduleTone(now, 0.34, 145, 88, 0.3 * v, "sawtooth", 540, "bandpass", 3.4);
          this.scheduleTone(now, 0.34, 72, 46, 0.28 * v, "triangle", 220, "lowpass", 1.2);
          const slamT = now + 0.34;
          this.triggerBoomNoise(slamT, v * 1.15, 520, 0.85);
          this.scheduleTone(slamT, 0.85, 130, 28, 0.56 * v, "sine");
          this.scheduleNoiseSweep(slamT, 0.22, 4200, 960, 0.3 * v, "highpass", 1.8);
          [0.02, 0.08, 0.16, 0.25].forEach((off, idx) => {
            this.scheduleNoiseSweep(slamT + off, 0.18, 1900 - idx * 240, 420, 0.16 * v, "bandpass", 2.2);
          });
          this.scheduleTone(slamT + 0.02, 0.72, 620, 380, 0.12 * v, "triangle");
          break;
        }
        case "killPhoenix":
        case "sfx_phoenix_supernova":
        case "sfx_fatality_supernova": {
          this.duckMusicTemporarily(1.45);
          this.scheduleNoiseSweep(now, 0.3, 620, 3400, 0.24 * v, "bandpass", 2);
          this.scheduleTone(now, 0.34, 1480, 2240, 0.2 * v, "sawtooth", 3200, "bandpass", 2.4);
          const blastT = now + 0.35;
          this.triggerBoomNoise(blastT, v * 1.12, 1300, 0.88);
          this.scheduleTone(blastT, 0.88, 155, 32, 0.52 * v, "sine");
          this.scheduleNoiseSweep(blastT, 0.28, 4600, 1200, 0.24 * v, "highpass", 1.6);
          this.scheduleTone(blastT + 0.03, 0.85, 880, 880, 0.12 * v, "sine");
          this.scheduleTone(blastT + 0.06, 0.9, 1318.5, 1318.5, 0.09 * v, "triangle");
          break;
        }
        case "killScarab":
        case "sfx_scarab_beam":
        case "sfx_fatality_temporal": {
          this.duckMusicTemporarily(1.4);
          [0, 0.055, 0.11, 0.16, 0.21, 0.26].forEach((offset, idx) => {
            const f = 1080 + idx * 240;
            this.scheduleTone(now + offset, 0.04, f, f * 0.72, 0.16 * v, "square", 3600);
          });
          this.scheduleNoiseSweep(now + 0.12, 0.22, 1800, 4800, 0.2 * v, "bandpass", 2.4);
          const hitT = now + 0.34;
          this.triggerBoomNoise(hitT, v * 1.05, 1900, 0.82);
          this.scheduleTone(hitT, 0.78, 145, 36, 0.48 * v, "sine");
          this.scheduleTone(hitT, 0.36, 1680, 420, 0.24 * v, "sawtooth", 4200, "bandpass", 2.2);
          [2100, 2790, 3520, 1760].forEach((f, idx) => {
            this.scheduleTone(hitT + 0.04 + idx * 0.055, 0.32, f, f * 0.86, 0.1 * v, "triangle");
          });
          break;
        }
        case "killLeviathan":
        case "sfx_leviathan_whirlpool":
        case "sfx_fatality_abyss": {
          this.duckMusicTemporarily(1.45);
          this.scheduleNoiseSweep(now, 0.32, 320, 1950, 0.24 * v, "bandpass", 2.4);
          this.scheduleTone(now, 0.36, 112, 52, 0.34 * v, "sawtooth", 320, "lowpass", 2.8);
          const crashT = now + 0.36;
          this.triggerBoomNoise(crashT, v * 1.12, 920, 0.9);
          this.scheduleTone(crashT, 0.84, 140, 30, 0.52 * v, "sine");
          [0.05, 0.13, 0.21, 0.29].forEach((tOff, idx) => {
            this.scheduleTone(crashT + tOff, 0.09, 360 + idx * 105, 780 + idx * 110, 0.12 * v, "sine");
          });
          this.scheduleNoiseSweep(crashT + 0.04, 0.65, 2200, 480, 0.2 * v, "bandpass", 1.4);
          break;
        }
        case "killGolem":
        case "sfx_golem_implosion":
        case "sfx_fatality_gravity": {
          this.duckMusicTemporarily(1.45);
          this.scheduleTone(now, 0.32, 70, 560, 0.26 * v, "sawtooth", 980);
          this.scheduleNoiseSweep(now, 0.3, 200, 2600, 0.24 * v, "bandpass", 2.6);
          const boomT = now + 0.35;
          this.triggerBoomNoise(boomT, v * 1.16, 680, 0.88);
          this.scheduleTone(boomT, 0.86, 170, 27, 0.56 * v, "sine");
          this.scheduleNoiseSweep(boomT, 0.22, 4e3, 880, 0.26 * v, "highpass", 1.8);
          [1318.5, 1760, 2349.3, 2960].forEach((hz, idx) => {
            this.scheduleTone(boomT + 0.04 + idx * 0.045, 0.42, hz, hz * 0.94, 0.1 * v, "triangle");
          });
          break;
        }
        case "killWyrm":
        case "sfx_wyrm_acid":
        case "sfx_fatality_acid": {
          this.duckMusicTemporarily(1.4);
          this.scheduleNoiseSweep(now, 0.28, 4200, 6600, 0.28 * v, "highpass", 1.8);
          this.scheduleTone(now + 0.04, 0.22, 580, 200, 0.22 * v, "sawtooth", 1400);
          const acidT = now + 0.34;
          this.triggerBoomNoise(acidT, v * 1.05, 1100, 0.8);
          this.scheduleTone(acidT, 0.78, 150, 34, 0.46 * v, "sine");
          this.scheduleNoiseSweep(acidT, 0.72, 2900, 860, 0.26 * v, "bandpass", 1.4);
          [0.06, 0.14, 0.22, 0.32, 0.42].forEach((tOff, idx) => {
            const startF = 440 + idx % 3 * 165;
            this.scheduleTone(acidT + tOff, 0.08, startF, startF * 1.6, 0.12 * v, "sine");
          });
          break;
        }
        case "sfx_jubilee_chime":
        case "sfx_jubilee_splash":
        case "sfx_jubilee_firework":
        case "sfx_jubilee_roar":
        case "sfx_jubilee_crystal":
        case "sfx_jubilee_hiss": {
          if (effect === "sfx_jubilee_roar") {
            this.scheduleTone(now, 0.24, 175, 115, 0.22 * v, "sawtooth", 780, "bandpass", 2.8);
          }
          this.scheduleTone(now, 0.12, 523.25, 523.25, 0.16 * v, "triangle");
          this.scheduleTone(now + 0.07, 0.14, 659.25, 659.25, 0.18 * v, "triangle");
          this.scheduleTone(now + 0.14, 0.22, 783.99, 1046.5, 0.18 * v, "sine");
          break;
        }
        case "boost": {
          this.scheduleTone(now, 0.14, 659.25, 880, 0.14 * v, "triangle", 2600);
          this.scheduleTone(now + 0.065, 0.2, 987.77, 1318.5, 0.14 * v, "sine");
          break;
        }
        case "confettiPop": {
          this.triggerBoomNoise(now, v, 1200, 0.22);
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.08, 0.24, f, f, 0.22 * v, "triangle");
          });
          break;
        }
        // 4) Triumphant 2.5s ascending brass & bell victory stinger with shimmering tail
        case "victory":
        case "sfx_scarab_win":
        case "sfx_leviathan_win":
        case "sfx_phoenix_win":
        case "sfx_oni_win":
        case "sfx_golem_win":
        case "sfx_wyrm_win": {
          this.duckMusicTemporarily(2.6);
          const fanfare = [
            { t: 0, f: 523.25, d: 0.36 },
            // C5
            { t: 0.18, f: 659.25, d: 0.36 },
            // E5
            { t: 0.36, f: 783.99, d: 0.38 },
            // G5
            { t: 0.58, f: 1046.5, d: 1.85 }
            // C6 triumphant hold
          ];
          fanfare.forEach(({ t: t2, f, d }) => {
            this.scheduleTone(now + t2, d, f, f, 0.19 * v, "sawtooth", 2600, "lowpass", 1.4);
            this.scheduleTone(now + t2, d * 1.05, f * 0.5, f * 0.5, 0.14 * v, "triangle", 1400);
          });
          const chordT = now + 0.58;
          [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
            this.scheduleTone(chordT, 1.85, f, f, 0.09 * v, "triangle", 2200);
            this.scheduleTone(chordT + 0.04, 1.65, f * 2, f * 2, 0.045 * v, "sine");
          });
          this.scheduleNoiseSweep(chordT, 1.35, 5800, 8200, 0.075 * v, "highpass", 1.4);
          break;
        }
        case "powerUse": {
          this.scheduleTone(now, 0.14, 523.25, 783.99, 0.18 * v, "triangle", 2800);
          this.scheduleTone(now + 0.06, 0.24, 783.99, 1174.66, 0.18 * v, "sine");
          this.scheduleNoiseSweep(now, 0.22, 1600, 4200, 0.09 * v, "bandpass", 1.8);
          break;
        }
        case "powerShieldBlock": {
          this.scheduleTone(now, 0.12, 920, 460, 0.24 * v, "triangle", 2400);
          this.scheduleTone(now + 0.04, 0.28, 660, 880, 0.16 * v, "sine");
          this.scheduleNoiseSweep(now, 0.26, 3200, 900, 0.14 * v, "bandpass", 2);
          break;
        }
        case "powerSwap": {
          this.scheduleTone(now, 0.16, 440, 880, 0.18 * v, "sine");
          this.scheduleTone(now + 0.1, 0.2, 987.77, 523.25, 0.18 * v, "triangle", 2600);
          this.scheduleNoiseSweep(now + 0.02, 0.25, 800, 3200, 0.12 * v, "bandpass", 1.5);
          break;
        }
        default: {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(440, now);
          gain.gain.setValueAtTime(0.1 * v, now);
          gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
          osc.connect(gain);
          gain.connect(target);
          osc.start(now);
          osc.stop(now + 0.05);
          break;
        }
      }
    } catch {
    }
  }
  triggerBoomNoise(now, masterVol, cutoffHz, duration) {
    if (!this.ctx || !this.canSpawnSfxVoice(true)) return;
    const buffer = this.getNoiseBuffer(Math.max(1, duration));
    if (!buffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffHz * 0.25), now + duration);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.38 * masterVol, now);
    nGain.gain.exponentialRampToValueAtTime(1e-3, now + duration);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.getSfxTarget());
    this.trackSfxNode(noise, nGain, [noise, filter, nGain]);
    noise.start(now);
    noise.stop(now + duration);
  }
};
__publicField(_AudioService, "instance");
__publicField(_AudioService, "MUSIC_BUS_GAIN", 0.58);
let AudioService = _AudioService;
const FLAG_PT_SVG = `
  <svg class="lang-flag-svg" width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
    <defs>
      <clipPath id="clip-pt-flag">
        <rect width="28" height="20" rx="3" ry="3"/>
      </clipPath>
    </defs>
    <g clip-path="url(#clip-pt-flag)">
      <rect width="11" height="20" x="0" y="0" fill="#15803d"/>
      <rect width="17" height="20" x="11" y="0" fill="#dc2626"/>
      <circle cx="11" cy="10" r="4.6" fill="#facc15" stroke="#ca8a04" stroke-width="0.8"/>
      <path d="M9.2 8.1h3.6v2.2c0 1.2-.8 2.1-1.8 2.5-1-.4-1.8-1.3-1.8-2.5V8.1z" fill="#ffffff" stroke="#1e3a8a" stroke-width="0.7"/>
      <circle cx="11" cy="10.2" r="0.7" fill="#1e3a8a"/>
    </g>
    <rect width="27" height="19" x="0.5" y="0.5" rx="2.8" fill="none" stroke="rgba(255,255,255,0.28)"/>
  </svg>
`;
const FLAG_EN_SVG = `
  <svg class="lang-flag-svg" width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
    <defs>
      <clipPath id="clip-en-flag">
        <rect width="28" height="20" rx="3" ry="3"/>
      </clipPath>
    </defs>
    <g clip-path="url(#clip-en-flag)">
      <rect width="28" height="20" fill="#1e3a8a"/>
      <path d="M0 0L28 20M28 0L0 20" stroke="#ffffff" stroke-width="3.6"/>
      <path d="M0 0L28 20M28 0L0 20" stroke="#dc2626" stroke-width="1.6"/>
      <path d="M14 0V20M0 10H28" stroke="#ffffff" stroke-width="5.2"/>
      <path d="M14 0V20M0 10H28" stroke="#dc2626" stroke-width="3"/>
    </g>
    <rect width="27" height="19" x="0.5" y="0.5" rx="2.8" fill="none" stroke="rgba(255,255,255,0.28)"/>
  </svg>
`;
const GUARDIAN_TRANSLATIONS = {
  "pt-BR": {
    "chrono-scarab": {
      name: "Escaravelho Cronos",
      subtitle: "Guardião Temporal",
      realm: "Temporal",
      rarity: "Épica",
      fatalityName: "Desintegração Temporal",
      fatalityDesc: "Dispara feixe temporal azul e dourado que desintegra o alvo em engrenagens e poeira.",
      beatLabels: [
        "Carapaça temporal",
        "Asas douradas abrem",
        "Tempestade de areia",
        "Poeira & engrenagens!",
        "Feixes cronológicos",
        "Triunfo temporal"
      ]
    },
    "void-leviathan": {
      name: "Leviatã do Abismo",
      subtitle: "Soberano do Abismo",
      realm: "Abismo",
      rarity: "Épica",
      fatalityName: "Redemoinho Abissal",
      fatalityDesc: "Invoca erupção aquática e redemoinho abissal que suga o inimigo entre estilhaços escuros.",
      beatLabels: [
        "Maré desperta",
        "Onda crescente",
        "Ataque do tsunami",
        "Inundação abissal!",
        "Coroa das marés",
        "Soberano do oceano"
      ]
    },
    "solar-phoenix": {
      name: "Fênix Solar",
      subtitle: "Incineradora Celeste",
      realm: "Solar",
      rarity: "Mítica",
      fatalityName: "Incineração Supernova",
      fatalityDesc: "Ergue um tornado de fogo culminando em um pilar supernova e explosão radial de brasas.",
      beatLabels: [
        "Alça voo solar",
        "Rasante flamejante",
        "Giro incandescente",
        "Mergulho meteoro!",
        "Mar de fogo!",
        "Supernova celestial!"
      ]
    },
    "shadow-oni": {
      name: "Oni das Sombras",
      subtitle: "Colosso das Sombras",
      realm: "Sombrio",
      rarity: "Épica",
      fatalityName: "Golpe Kanabo Sísmico",
      fatalityDesc: "Golpe sísmico colossal com clava Kanabo, raios roxos e rachaduras brutais no piso.",
      beatLabels: [
        "Prepara agachado",
        "Corre erguendo o Kanabo",
        "Salta para o golpe",
        "Impacto sísmico!",
        "Ruge após o abate",
        "Sorriso tenebroso"
      ]
    },
    "astral-golem": {
      name: "Golem Astral",
      subtitle: "Titã de Ametista",
      realm: "Astral",
      rarity: "Mítica",
      fatalityName: "Implosão Gravitacional",
      fatalityDesc: "Anéis gravitacionais comprimem o oponente antes de estilhaçá-lo em cristais de ametista.",
      beatLabels: [
        "Núcleo selado",
        "Fissura astral",
        "Fragmentos em órbita",
        "Coroa de cristais",
        "Feixe gravitacional!",
        "Ruptura cristalina"
      ]
    },
    "venomous-wyrm": {
      name: "Serpe Venenosa",
      subtitle: "Serpente Cáustica",
      realm: "Pantanal",
      rarity: "Rara",
      fatalityName: "Constrição & Baforada Ácida",
      fatalityDesc: "Esmaga o inimigo em constrição e o dissolve com baforada ácida em névoa verde.",
      beatLabels: [
        "Enrodilha no bote",
        "Rastejo tóxico",
        "Presas abertas",
        "Ácido derrete tudo!",
        "Lótus venenoso",
        "Névoa corrosiva"
      ]
    }
  },
  "en-US": {
    "chrono-scarab": {
      name: "Chrono-Scarab",
      subtitle: "Temporal Guardian",
      realm: "Temporal",
      rarity: "Epic",
      fatalityName: "Temporal Disintegration",
      fatalityDesc: "Fires a blue-and-gold temporal beam that disintegrates the target into gears and sand.",
      beatLabels: [
        "Temporal carapace",
        "Golden wings unfurl",
        "Chrono sandstorm",
        "Dust & clockwork!",
        "Chronological beams",
        "Temporal triumph"
      ]
    },
    "void-leviathan": {
      name: "Void Leviathan",
      subtitle: "Sovereign of the Abyss",
      realm: "Abyss",
      rarity: "Epic",
      fatalityName: "Abyssal Whirlpool",
      fatalityDesc: "Summons a hydro eruption and abyssal whirlpool that drags the enemy into dark shards.",
      beatLabels: [
        "Tide awakens",
        "Rising surge",
        "Tsunami strike",
        "Abyssal flood!",
        "Crown of tides",
        "Ocean sovereign"
      ]
    },
    "solar-phoenix": {
      name: "Solar Phoenix",
      subtitle: "Celestial Incinerator",
      realm: "Solar",
      rarity: "Mythic",
      fatalityName: "Supernova Incineration",
      fatalityDesc: "Raises a vortex of fire culminating in a supernova pillar and radial ember burst.",
      beatLabels: [
        "Solar takeoff",
        "Blazing swoop",
        "Incandescent spin",
        "Meteor dive!",
        "Sea of fire!",
        "Celestial supernova!"
      ]
    },
    "shadow-oni": {
      name: "Shadow Oni",
      subtitle: "Shadow Colossus",
      realm: "Shadow",
      rarity: "Epic",
      fatalityName: "Kanabo Slam",
      fatalityDesc: "Colossal seismic strike with a Kanabo club, purple lightning, and brutal floor cracks.",
      beatLabels: [
        "Crouched windup",
        "Charging with Kanabo",
        "Leaping strike",
        "Seismic impact!",
        "Post-kill roar",
        "Sinister grin"
      ]
    },
    "astral-golem": {
      name: "Astral Golem",
      subtitle: "Amethyst Titan",
      realm: "Astral",
      rarity: "Mythic",
      fatalityName: "Gravity Implosion",
      fatalityDesc: "Gravitational rings crush the opponent before shattering them into amethyst crystals.",
      beatLabels: [
        "Core sealed",
        "Astral rift",
        "Orbiting shards",
        "Crystal crown",
        "Gravity beam!",
        "Crystal rupture"
      ]
    },
    "venomous-wyrm": {
      name: "Venomous Wyrm",
      subtitle: "Caustic Serpent",
      realm: "Mire",
      rarity: "Rare",
      fatalityName: "Toxic Constriction & Breath",
      fatalityDesc: "Crushes the target in constriction and dissolves them with acid breath in green mist.",
      beatLabels: [
        "Coiling ambush",
        "Toxic slither",
        "Fangs bared",
        "Acid melts everything!",
        "Venomous lotus",
        "Corrosive mist"
      ]
    }
  }
};
const DICTIONARIES = {
  "pt-BR": {
    // Common
    back: "Voltar",
    save: "Salvar",
    close: "Fechar",
    continue: "Continuar",
    defaultPlayerName: "Jogador 1",
    you: "Você",
    bot: "Bot",
    winsShort: "vitórias",
    matchesShort: "partidas",
    // Main Menu
    menuTagline: "Batalha dos Seis Guardiões",
    menuPlay: "Jogar",
    menuModes: "Modos",
    menuGuardians: "Guardiões",
    menuProfile: "Perfil",
    menuSettings: "Ajustes",
    menuMusicOnAria: "Silenciar trilha sonora",
    menuMusicOffAria: "Ativar trilha sonora",
    menuMusicTitle: "Trilha Sonora",
    menuProfileAria: "Abrir perfil e estatísticas",
    menuSettingsAria: "Configurações",
    menuGuardianCurrent: "Guardião Atual",
    menuTapToAnimate: "Toque no guardião para animar",
    menuPrevGuardian: "Guardião anterior",
    menuNextGuardian: "Próximo guardião",
    menuChooseGuardian: "Escolher guardião ativo",
    menuPreviewFatality: "Despertar golpe supremo",
    fatalityRevealTitle: "GOLPE SUPREMO",
    menuReplayFatality: "Reiniciar Golpe",
    menuPhaseLabel: "Fase",
    // Mode Select
    modesTitle: "Modos de Jogo",
    modesSubtitle: "Escolha o formato da partida",
    modeClassicTitle: "Clássico",
    modeClassicSub: "Regras tradicionais completas",
    modeClassicDesc: "4 peões por jogador, saída com 6, barreiras duplas, 8 casas seguras, capturas e chegada exata ao centro.",
    modeClassicTag: "Recomendado",
    modeQuickTitle: "Rápido",
    modeQuickSub: "Partidas ágeis",
    modeQuickDesc: "2 peões por jogador para confrontos diretos e dinâmicos em menos tempo, mantendo todas as regras.",
    modeQuickTag: "Disponível",
    modeBlitzTitle: "Blitz",
    modeBlitzSub: "Turnos cronometrados",
    modeBlitzDesc: "Relógio de 15 segundos por jogada para decisões rápidas sob pressão na mesa.",
    modeBlitzTag: "Disponível",
    modePowerTitle: "Poderes",
    modeFeaturedBadge: "EM DESTAQUE",
    modePowerSub: "Casas arcanas dos Guardiões",
    modePowerDesc: "Cada território tem 3 poderes diferentes. Quando usados, somem e voltam noutro lugar após 3 rodadas.",
    modePowerTag: "Disponível",
    modeTournamentTitle: "Torneio",
    modeTournamentSub: "Copa em 3 fases",
    modeTournamentDesc: "Vença para avançar. Em mesas de 3 ou 4, os 2 primeiros passam; em duelos, passa o vencedor. O último da primeira fase tem uma segunda chance.",
    modeTournamentTag: "Novo",
    modeResumeTournamentBtn: "Retomar Torneio ({stage})",
    modeResumeTournamentSub: "Você tem uma copa em andamento salva neste dispositivo.",
    modeSoonToast: "O modo {mode} será desbloqueado na próxima fase.",
    // Player Setup & Power Selector
    setupTitle: "Configurar Mesa",
    setupSubtitle: "Modo {mode} · Escolha jogadores e guardiões",
    setupParticipants: "Participantes na Mesa",
    setupPlayersCount: "{count} Jogadores",
    setupSeatsTitle: "Jogadores e Guardiões",
    setupPowerHandTitle: "Casas especiais",
    setupPowerHandSub: "Não há escolhas antes da partida. Os efeitos acontecem ao parar numa casa especial.",
    setupPowerTerrainHint: "Há 3 poderes diferentes por Guardião. Cada poder some ao ser usado e volta noutro lugar após 3 rodadas.",
    powerTerrainNameBOOST: "Impulso",
    powerTerrainNameSHIELD: "Escudo",
    powerTerrainNameWALL: "Muralha",
    powerTerrainNameTRAP: "Armadilha",
    powerTerrainNamePOISON: "Veneno",
    powerTerrainNamePORTAL: "Portal sombra",
    powerTerrainNameFATALITY: "Execução",
    powerTerrainNameKILL_TRAP: "Runa letal",
    powerTerrainHelpBOOST: "Avança até 2 casas sem ultrapassar a chegada. Afeta qualquer peça que parar aqui.",
    powerTerrainHelpSHIELD: "Fica na peça até bloquear uma captura, armadilha, veneno ou Fatality. Não expira por tempo.",
    powerTerrainHelpWALL: "Impede captura, passagem e execução rival até começar a próxima vez do dono. Pode coexistir com escudo ou veneno.",
    powerTerrainHelpTRAP: "Recua 2 casas. Um escudo absorve a armadilha e é consumido.",
    powerTerrainHelpPOISON: "A peça perde a próxima vez e descongela no fim desse turno. Um escudo absorve o veneno.",
    powerTerrainHelpPORTAL: "Teleporta a peça para outro ponto da arena. Pode avançar ou recuar.",
    powerTerrainHelpFATALITY: "Elimina o rival vulnerável mais próximo até 5 casas e ocupa a casa dele. Se o escudo absorver o golpe, a execução termina; sem alvo, avança 2 casas.",
    powerTerrainHelpKILL_TRAP: "Ao pisar, elimina imediatamente a peça. O escudo absorve a runa e é consumido. Não inicia Fatality.",
    setupStartMatch: "Iniciar Partida",
    setupStartTourney: "Iniciar Copa",
    setupPlayerNameLabel: "Nome do jogador",
    setupPlayerTypeLabel: "Tipo de jogador",
    setupSelectGuardian: "Selecionar guardião",
    setupHuman: "Humano",
    setupBotEasy: "Bot Fácil",
    setupBotNormal: "Bot Normal",
    setupBotHard: "Bot Difícil",
    setupKillPrefix: "Fatality",
    colorRed: "Canto Superior Esquerdo",
    colorGreen: "Canto Superior Direito",
    colorYellow: "Canto Inferior Direito",
    colorBlue: "Canto Inferior Esquerdo",
    // Powers Catalog (Plain Language, 1 Sentence Max)
    powerIMPULSEName: "Impulso +2",
    powerIMPULSEDesc: "Soma +2 casas ao valor do seu dado nesta jogada.",
    powerIMPULSECallout: "IMPULSO +2!",
    powerWALLName: "Muralha",
    powerWALLDesc: "Transforma uma peça sua em barreira que bloqueia rivais até sua próxima vez.",
    powerWALLCallout: "MURALHA ATIVA!",
    powerMIST_SHIELDName: "Escudo de Bruma",
    powerMIST_SHIELDDesc: "Fica na peça até bloquear uma captura, armadilha, veneno ou Fatality. Não expira por tempo.",
    powerMIST_SHIELDCallout: "ESCUDO DE BRUMA!",
    powerSWAPName: "Troca-Troca",
    powerSWAPDesc: "Troca uma peça sua de lugar com uma peça rival fora de casa segura.",
    powerSWAPCallout: "TROCA-TROCA!",
    powerYARD_MAGNETName: "Imã do Pátio",
    powerYARD_MAGNETDesc: "Tira 1 peça sua do pátio para a casa inicial sem precisar tirar 6.",
    powerYARD_MAGNETCallout: "SAÍDA MAGNÉTICA!",
    powerGUARDIAN_FURYName: "Fúria do Guardião",
    powerGUARDIAN_FURYDesc: "Garante animação especial de Fatality na sua próxima captura.",
    powerGUARDIAN_FURYCallout: "FÚRIA ARMADA!",
    powerShieldAbsorbedCallout: "ESCUDO BLOQUEOU!",
    powerDockLabel: "Poderes",
    powerHintReady: "Use até 1 poder por turno. Cada poder tem 1 carga por partida.",
    gamePowerTerrainHint: "Poderes usados voltam após 3 rodadas · toca num símbolo para saber mais",
    gameArenaLoading: "Preparando a arena…",
    gameOverdriveLabel: "GOLPE",
    powerTerrainCalloutBOOST_ONE: "Avança +1 casa",
    powerTerrainCalloutBOOST_MANY: "Avança +{steps} casas",
    powerTerrainCalloutKILL_TRAP: "RUNA LETAL! PEÇA ELIMINADA!",
    powerImpulseMoveCue: "Dado {rolled} + impulso {extra} = {total} casas",
    powerTerrainCalloutSHIELD: "Escudo ativo até bloquear 1 golpe",
    powerTerrainCalloutWALL: "Muralha erguida",
    powerTerrainCalloutTRAP: "Armadilha: recua {steps} casas",
    powerTerrainCalloutPOISON: "Veneno: esta peça fica presa por uma vez",
    powerTerrainCalloutPORTAL: "Portal sombra: transporte!",
    powerTerrainCalloutFATALITY: "EXECUÇÃO DO GUARDIÃO!",
    powerTerrainBlockedByShield: "Escudo anulou {effect}",
    powerHintUsed: "Você já usou um poder neste turno.",
    powerHintWaitTurn: "Aguarde sua vez para usar poderes.",
    powerPassTurnBtn: "Passar Vez",
    powerSwapPickLabel: "Escolha o alvo da troca:",
    powerSwapCancelBtn: "Cancelar",
    // Tournament HUD & Results
    tourneyStageRound1: "1.ª Rodada",
    tourneyStageSemi: "Semifinal",
    tourneyStageFinal: "Final do Trono",
    tourneyStep1Short: "1/3",
    tourneyStep2Short: "2/3",
    tourneyStep3Short: "Final",
    tourneyBadgeTop2: "Top 2 passam",
    tourneyBadgeTop1: "1.º avança + bônus",
    tourneyBadgeDuel: "Vença cada duelo para avançar",
    tourneyBadgeFinalBoost: "Final · Saída Avançada",
    tourneyMissingSteps: "Faltaram {steps} casas para o Trono!",
    tourneyQualifiedSub: "Classificado para a próxima fase da Copa!",
    tourneyEliminatedSub: "Você ficou pelo caminho nesta etapa da Copa.",
    tourneyChampionTitle: "Campeão do Trono!",
    tourneyChampionSub: "Você venceu a Final do Torneio e conquistou a Coroa!",
    tourneyAdvanceBtn: "Ir para {stage}",
    tourneySecondChanceTitle: "Segunda Chance Relâmpago",
    tourneySecondChanceDesc: "Você terminou em último na 1.ª Rodada. Role 1 dado contra o Bot: empate ou maior coloca você na Semifinal!",
    tourneySecondChanceRollBtn: "Rolar Duelo (1 Dado)",
    tourneySecondChanceExitBtn: "Sair do Torneio",
    tourneySecondChanceWin: "Venceu o duelo! Você garantiu vaga na Semifinal!",
    tourneySecondChanceLoss: "Não foi desta vez. Fim de Copa na 1.ª Rodada.",
    tourneyDiceCompare: "Você tirou {you} × {bot} Bot",
    tourneyRematchBtn: "Revanche",
    tourneyNewCupBtn: "Novo Torneio",
    // Settings
    settingsTitle: "Ajustes da Mesa",
    settingsSubtitle: "Idioma, trilha sonora, efeitos e vibração",
    settingsLanguageSection: "Idioma Global / Language",
    settingsLanguageTitle: "Idioma do Jogo",
    settingsLanguageDesc: "Altera menus, HUD, nomes dos guardiões e Fatalities em todo o jogo",
    settingsAudioSection: "Trilha Sonora & Efeitos",
    settingsMusicTitle: "Trilha Sonora Exotic Realms",
    settingsMusicDesc: "Música temática mística no menu e batalha épica na arena",
    settingsMusicVolumeLabel: "Volume da música",
    settingsSfxTitle: "Efeitos Sonoros",
    settingsSfxDesc: "Dado, casas seguras, saltos, Fatalities e vitória",
    settingsHapticTitle: "Resposta Tátil",
    settingsHapticDesc: "Vibração leve nos movimentos e impactos",
    settingsFatalitySection: "Fatalities & Acessibilidade",
    settingsFatalityTitle: "Modo de Fatalities",
    settingsFatalityDesc: "Controle a intensidade cinematográfica das capturas",
    settingsFatalityAlways: "Sempre",
    settingsFatalityCritical: "Apenas Captura Crítica",
    settingsFatalityReduced: "Reduzido",
    settingsFatalityOff: "Desativado",
    settingsLocalSection: "Dados Locais",
    settingsResetTitle: "Zerar Histórico de Partidas",
    settingsResetDesc: "Reinicia contadores de vitórias e capturas",
    settingsResetBtn: "Limpar",
    settingsResetToast: "Estatísticas reiniciadas.",
    // Profile
    profileTitle: "Perfil e Histórico",
    profileSubtitle: "Desempenho salvo localmente",
    profileWinRate: "{pct}% aproveitamento",
    profilePiecesFinished: "{count} peças finalizadas",
    profileTableName: "Nome na Mesa",
    profileStatsSection: "Estatísticas Gerais",
    profileMatches: "Partidas",
    profileWins: "Vitórias",
    profileCaptures: "Capturas",
    profileSavedToast: "Nome salvo com sucesso.",
    // Game HUD & Controls
    gamePreparing: "Preparando mesa",
    gameLoading: "Carregando...",
    gameRoll: "Rolar",
    gameReroll: "⟳ Re-roll",
    gameRerollTitle: "Re-rolar dado",
    gameMinusTitle: "Ajustar -1",
    gamePlusTitle: "Ajustar +1",
    gamePlayersPieces: "{players} jogadores · {pieces} peças",
    gameTurnTimer: "Tempo do turno",
    gamePause: "Pausar",
    gamePauseAria: "Pausar ou sair da partida",
    gameSpeedAria: "Alternar velocidade do jogo",
    gameMoreOptions: "Mais opções",
    gameGuardianDiceOptions: "Dados do Guardião",
    gameGuardianDiceHelp: "Rolar consome 1 carga. +1 ou −1 ajusta o dado atual em uma casa e consome 1 carga.",
    menuHelpAria: "Ajuda e regras dos modos",
    menuHelpTitle: "Como jogar",
    menuHelpClassic: "Clássico · 4 peças, captura rivais e leva todas ao centro. Um 6 tira peça do pátio e dá nova jogada.",
    menuHelpQuick: "Rápido · 2 peças por jogador. Partidas mais curtas com as regras centrais do Ludo.",
    menuHelpPower: "Poderes · runas espalhadas pela arena concedem impulso, escudo, portal ou armadilhas. Algumas eliminam ao tocar; escudos bloqueiam um golpe hostil.",
    menuHelpDice: "Dados do Guardião · cada ajuste ou nova rolagem gasta uma carga. +1/−1 altera o resultado atual em uma casa.",
    menuHelpKills: "Bónus de eliminações · com 3, 6 e 10 eliminações ganhas cargas ou jogadas extra; depois, o bónus repete a cada 4 eliminações. O aviso explica o que recebeste.",
    menuHelpSafety: "Casas com estrela são seguras. A runa ativa aparece no tabuleiro; toque nela para ver o efeito. Os marcadores usados reaparecem após 3 rodadas.",
    gameMusicAria: "Alternar música de fundo",
    gameDebugAria: "Abrir menu Debug",
    gameBadgeYourTurn: "SUA VEZ",
    gameBadgeTurn: "VEZ",
    gameBadgeRolling: "ROLANDO",
    gameTrayHumanTurn: "{name} · Sua vez",
    gameTrayBotTurn: "{name} · Automático",
    gameTrayRolling: "{name} · Rolando",
    gameTapToRoll: "Toque para rolar",
    gameWaitingRoll: "Aguardando rolagem...",
    gameRollingDice: "Rolando dado...",
    gameRolledValue: "Tirou {value}",
    gameAutoMove: "Dado {value} · Avanço automático",
    gameSelectPiece: "Dado {value} · Selecione a peça",
    gameNoValidMoves: "Dado {value} · Sem jogadas válidas",
    gameExtraTurn: "Turno extra · {reason}",
    gameSkip: "Pular",
    gameSkipAria: "Pular animação de Fatality",
    diceRollAria: "Rolar dado",
    diceFaceAria: "Dado face {value}",
    gameDiceTrayAria: "Bandeja do Dado",
    gameMatchControlsAria: "Controles da Partida",
    gameRankSuffix: "º LUGAR",
    gamePlayerWonRank: "{name} venceu em {rank}º!",
    gamePlayerWon: "{name} venceu!",
    gameWinnerContinueDesc: "Todas as peças alcançaram o Trono Central! Ainda restam {count} jogadores na disputa.",
    gameWinnerContinueBtn: "Continuar sem {name}",
    gameWinnerPodiumDesc: "Todas as peças alcançaram o Trono Central! Indo para o pódio final...",
    gameViewResults: "Ver Resultados",
    gamePauseTitle: "Partida Pausada",
    gamePauseDesc: "Deseja continuar na mesa ou retornar ao menu principal?",
    gameResumeBtn: "Continuar Jogo",
    gameAbandonBtn: "Abandonar Partida",
    gameCapturesTitle: "Capturas",
    gameDeathsTitle: "Eliminações sofridas",
    gameFinishedTitle: "Peças finalizadas",
    gameOverdriveTitle: "Carga de Fatality / Overdrive",
    fatalityRevengeStamp: "VINGANÇA!",
    hudRevengeBadge: "⚔ Alvo",
    hudRevengeTitle: "Alvo de Vingança — elimine para ganhar +1 carga de dado",
    pickerTitle: "Qual peça deseja mover?",
    pickerCancel: "Cancelar",
    pickerPieceBase: "Na base",
    pickerPieceTrack: "Casa {pos}",
    pickerPieceHome: "Reta final ({step}/5)",
    hudExtraRollBadge: "+{count} GIRO",
    gameMilestoneHunter: "{name} · {kills} abates! +1 Dado do Guardião",
    gameMilestoneRampage: "{name} · {kills} abates! +{rolls} Giro Extra e +1 Dado",
    gameMilestoneApex: "{name} · {kills} abates! +{rolls} Giros Extras e Dado 3/3",
    // Auto-Save Resume Modal
    resumeTitle: "Continuar Partida?",
    resumeDesc: "Você tem uma partida salva em andamento. Deseja continuar de onde parou?",
    resumeBtn: "Continuar Partida",
    resumeDiscardBtn: "Nova Partida",
    resumeReopenBtn: "Continuar partida guardada",
    resumeTurnLabel: "Turno",
    resumeTimeLabel: "Tempo",
    resumeKillsLabel: "Abates",
    resumeDeathsLabel: "Mortes",
    // Engine Reasons
    reasonLivingYardFury: "Pátio Vivo · Fúria ativada! Saída garantida!",
    reasonThreeSixesLost: "Três 6 seguidos! Turno perdido.",
    reasonThreeSixesPenalty: "Penalidade: três 6 seguidos!",
    reasonRolledSix: "Rolou 6",
    reasonCaptureOrFinish: "Captura / Peça finalizada",
    reasonKillStreakExtraRoll: "Fúria {kills} Abates · Giro Extra!",
    reasonContinueNoWinner: "Partida continua sem o vencedor!",
    reasonTimeout: "Tempo esgotado",
    // Board floating callouts
    boardSafeCallout: "CASA SEGURA!",
    // Results
    resultsVictoryTitle: "Vitória na Mesa",
    resultsGameOverTitle: "Fim de Partida",
    resultsWinnerSub: "{name} conquistou o centro do tabuleiro.",
    resultsFallbackSub: "Resumo da partida concluída.",
    resultsStandings: "Classificação Final",
    resultsHumanLabel: "Jogador Local",
    resultsBotLabel: "CPU Bot",
    resultsCapturesInline: "{count} capturas",
    resultsPiecesInline: "{done}/{total} peças",
    resultsTurns: "Turnos",
    resultsTime: "Tempo",
    resultsCaptures: "Capturas",
    resultsDeaths: "Mortes",
    resultsSixes: "Dados 6",
    resultsDiceTitle: "Dados Sorteados",
    resultsTotalRolls: "Total: {count}",
    resultsAvgRoll: "Média: {avg}",
    resultsSixesLabel: "Seis: {count}",
    resultsGuardianTitle: "Taxa de Vitória por Guardião",
    resultsGuardianEmpty: "Jogue partidas para registrar o desempenho de cada guardião.",
    resultsWinRate: "{pct}% vitórias",
    resultsRecordInline: "{wins}/{matches} vitórias",
    resultsCapturesShort: "{count} abates",
    resultsPlayAgain: "Jogar Novamente",
    resultsMainMenu: "Menu Principal",
    // Debug
    debugTitle: "Debug Ludo · Exotic Realms",
    debugForceRoll: "Forçar Próximo Dado",
    debugTestStack: "Testar Pilha na Célula (1–4 peões)",
    debugPowerTerrain: "Testar casas Power",
    debugPowerOwnRune: "Testar casa própria 1",
    debugPowerOwnRune2: "Testar casa própria 2",
    debugPowerOwnRune3: "Testar casa própria 3",
    debugPowerRivalRune: "Testar casa rival 1",
    debugPowerRivalRune2: "Testar casa rival 2",
    debugPowerRivalRune3: "Testar casa rival 3",
    debugPowerAdvanceRounds: "Avançar 3 rodadas de poderes",
    debugPowerRoundsAdvanced: "{count} poderes reapareceram",
    debugPowerRuneFail: "Não foi possível preparar esta casa.",
    debugPowerRunePrepared: "Peão preparado para a runa {cell}; jogada iniciada.",
    debugTestKill: "Testar Kill Forçada (Todos os 6 Guardiões)",
    debugKillActive: "Kill Forçada (Atual)",
    debugThreeSixes: "3x Seis",
    debugTestWin: "Testar Vitória",
    debugHint: "Toque em um guardião acima para ver a animação de Fatality na arena.",
    debugForcedRollStatus: "Próximo dado forçado para: {val}",
    debugStackStatus: "Pilha de {count} peão(ões) colocada na célula #{cell}.",
    debugKillFail: "Não foi possível forçar Kill agora.",
    debugKillOff: "Kill forçada ({name}) — Fatalities estão Desativadas em Ajustes.",
    debugKillOk: "Fatality forçada [{mode}]: {name} ({move})!",
    debugGameAlreadyOver: "Partida já terminou.",
    debugWinTriggered: "Vitória acionada para {name}!",
    debugThreeSixesStatus: "Próximos 3 dados forçados para [6, 6, 6]!",
    debugPowersSection: "Poderes & Torneio (QA)",
    debugGrantPowers: "Recarregar Poderes",
    debugGrantedPowersStatus: "Poderes recarregados (1/1) e desbloqueados para este turno.",
    debugForceRound1: "1.ª Rodada",
    debugForceSemi: "Semifinal",
    debugForceFinal: "Final",
    debugSimSecondChance: "Simular 2.ª Chance",
    debugKillRevenge: "Simular Vingança",
    debugStageForcedStatus: "Abrindo fase do Torneio: {stage}..."
  },
  "en-US": {
    // Common
    back: "Back",
    save: "Save",
    close: "Close",
    continue: "Continue",
    defaultPlayerName: "Player 1",
    you: "You",
    bot: "Bot",
    winsShort: "wins",
    matchesShort: "matches",
    // Main Menu
    menuTagline: "Battle of the Six Guardians",
    menuPlay: "Play",
    menuModes: "Modes",
    menuGuardians: "Guardians",
    menuProfile: "Profile",
    menuSettings: "Settings",
    menuMusicOnAria: "Mute soundtrack",
    menuMusicOffAria: "Enable soundtrack",
    menuMusicTitle: "Soundtrack",
    menuProfileAria: "Open profile and stats",
    menuSettingsAria: "Settings",
    menuGuardianCurrent: "Active Guardian",
    menuTapToAnimate: "Tap guardian to animate",
    menuPrevGuardian: "Previous guardian",
    menuNextGuardian: "Next guardian",
    menuChooseGuardian: "Choose active guardian",
    menuPreviewFatality: "Awaken ultimate finisher",
    fatalityRevealTitle: "ULTIMATE FINISHER",
    menuReplayFatality: "Replay Strike",
    menuPhaseLabel: "Stage",
    // Mode Select
    modesTitle: "Game Modes",
    modesSubtitle: "Choose your match format",
    modeClassicTitle: "Classic",
    modeClassicSub: "Full traditional rules",
    modeClassicDesc: "4 pawns per player, roll 6 to deploy, double barriers, 8 safe stars, captures, and exact throne finish.",
    modeClassicTag: "Recommended",
    modeQuickTitle: "Quick",
    modeQuickSub: "Fast-paced matches",
    modeQuickDesc: "2 pawns per player for brisk, tactical battles in less time while keeping all core rules.",
    modeQuickTag: "Available",
    modeBlitzTitle: "Blitz",
    modeBlitzSub: "Timed turns",
    modeBlitzDesc: "15-second turn clock for sharp decisions under pressure at the table.",
    modeBlitzTag: "Available",
    modePowerTitle: "Powers",
    modeFeaturedBadge: "FEATURED",
    modePowerSub: "Guardian Arcane Tiles",
    modePowerDesc: "Each Guardian has 3 different powers. Used powers disappear and return somewhere else after 3 rounds.",
    modePowerTag: "Available",
    modeTournamentTitle: "Tournament",
    modeTournamentSub: "3-stage cup",
    modeTournamentDesc: "Win to advance. With 3 or 4 players, the top 2 advance; in duels, the winner advances. Last place in the first stage gets a second chance.",
    modeTournamentTag: "New",
    modeResumeTournamentBtn: "Resume Cup ({stage})",
    modeResumeTournamentSub: "You have an active tournament saved on this device.",
    modeSoonToast: "{mode} mode will unlock in an upcoming update.",
    // Player Setup & Power Selector
    setupTitle: "Match Setup",
    setupSubtitle: "{mode} mode · choose players and guardians",
    setupParticipants: "Table Players",
    setupPlayersCount: "{count} Players",
    setupSeatsTitle: "Players and guardians",
    setupPowerHandTitle: "Special spaces",
    setupPowerHandSub: "No choices before the match. Effects happen when you land on a special space.",
    setupPowerTerrainHint: "Each Guardian has 3 different powers. Each disappears when used and returns somewhere else after 3 rounds.",
    powerTerrainNameBOOST: "Boost",
    powerTerrainNameSHIELD: "Shield",
    powerTerrainNameWALL: "Wall",
    powerTerrainNameTRAP: "Trap",
    powerTerrainNamePOISON: "Poison",
    powerTerrainNamePORTAL: "Shadow portal",
    powerTerrainNameFATALITY: "Execution",
    powerTerrainNameKILL_TRAP: "Lethal rune",
    powerTerrainHelpBOOST: "Move forward up to 2 spaces without passing the finish. Affects any piece that lands here.",
    powerTerrainHelpSHIELD: "Stays on the piece until it blocks one capture, trap, poison, or Fatality. It does not expire over time.",
    powerTerrainHelpWALL: "Blocks rival passage, captures, and executions until the owner starts their next turn. It can coexist with a shield or poison.",
    powerTerrainHelpTRAP: "Move back 2 spaces. A shield absorbs the trap and is consumed.",
    powerTerrainHelpPOISON: "The piece loses its next turn and thaws at the end of that turn. A shield absorbs the poison.",
    powerTerrainHelpPORTAL: "Teleports the piece to another point on the board. It may move forward or back.",
    powerTerrainHelpFATALITY: "Eliminates the nearest vulnerable rival within 5 spaces and moves onto their square. If a shield absorbs the hit, the execution ends; with no target, move forward 2.",
    powerTerrainHelpKILL_TRAP: "Eliminates a piece immediately when stepped on. A shield absorbs the rune and is consumed. It does not start a Fatality.",
    setupStartMatch: "Start Match",
    setupStartTourney: "Start Cup",
    setupPlayerNameLabel: "Player name",
    setupPlayerTypeLabel: "Player type",
    setupSelectGuardian: "Select guardian",
    setupHuman: "Human",
    setupBotEasy: "Bot Easy",
    setupBotNormal: "Bot Normal",
    setupBotHard: "Bot Hard",
    setupKillPrefix: "Fatality",
    colorRed: "Top Left Corner",
    colorGreen: "Top Right Corner",
    colorYellow: "Bottom Right Corner",
    colorBlue: "Bottom Left Corner",
    // Powers Catalog (Plain Language, 1 Sentence Max)
    powerIMPULSEName: "Impulse +2",
    powerIMPULSEDesc: "Adds +2 steps to your dice roll for this move.",
    powerIMPULSECallout: "IMPULSE +2!",
    powerWALLName: "Barrier Wall",
    powerWALLDesc: "Turns your piece into a temporary wall that blocks rivals until your next turn.",
    powerWALLCallout: "WALL ERECTED!",
    powerMIST_SHIELDName: "Mist Shield",
    powerMIST_SHIELDDesc: "Stays on the piece until it blocks one capture, trap, poison, or Fatality. It does not expire over time.",
    powerMIST_SHIELDCallout: "MIST SHIELD!",
    powerSWAPName: "Swap",
    powerSWAPDesc: "Swaps one of your board pieces with a rival outside safe stars.",
    powerSWAPCallout: "POSITION SWAP!",
    powerYARD_MAGNETName: "Yard Magnet",
    powerYARD_MAGNETDesc: "Deploys 1 piece from base to start without rolling a 6.",
    powerYARD_MAGNETCallout: "MAGNET DEPLOY!",
    powerGUARDIAN_FURYName: "Guardian Fury",
    powerGUARDIAN_FURYDesc: "Arms your next capture to trigger a guaranteed Fatality.",
    powerGUARDIAN_FURYCallout: "FURY ARMED!",
    powerShieldAbsorbedCallout: "SHIELD BLOCKED!",
    powerDockLabel: "Powers",
    powerHintReady: "Use up to 1 power per turn. Each power has 1 match charge.",
    gamePowerTerrainHint: "Used powers return after 3 rounds · tap a symbol to learn more",
    gameArenaLoading: "Preparing the arena…",
    gameOverdriveLabel: "POWER",
    powerTerrainCalloutBOOST_ONE: "Advance +1 space",
    powerTerrainCalloutBOOST_MANY: "Advance +{steps} spaces",
    powerTerrainCalloutKILL_TRAP: "LETHAL RUNE! PIECE ELIMINATED!",
    powerImpulseMoveCue: "Die {rolled} + boost {extra} = {total} spaces",
    powerTerrainCalloutSHIELD: "Shield active until it blocks 1 hit",
    powerTerrainCalloutWALL: "Wall raised",
    powerTerrainCalloutTRAP: "Trap: move back {steps} spaces",
    powerTerrainCalloutPOISON: "Poison: this piece is stuck for one turn",
    powerTerrainCalloutPORTAL: "Shadow portal: transport!",
    powerTerrainCalloutFATALITY: "GUARDIAN EXECUTION!",
    powerTerrainBlockedByShield: "Shield blocked {effect}",
    powerHintUsed: "You already used a power this turn.",
    powerHintWaitTurn: "Wait for your turn to use powers.",
    powerPassTurnBtn: "Pass Turn",
    powerSwapPickLabel: "Pick rival piece to swap:",
    powerSwapCancelBtn: "Cancel",
    // Tournament HUD & Results
    tourneyStageRound1: "Round 1",
    tourneyStageSemi: "Semifinal",
    tourneyStageFinal: "Throne Final",
    tourneyStep1Short: "1/3",
    tourneyStep2Short: "2/3",
    tourneyStep3Short: "Final",
    tourneyBadgeTop2: "Top 2 advance",
    tourneyBadgeTop1: "1st advances + bonus",
    tourneyBadgeDuel: "Win each duel to advance",
    tourneyBadgeFinalBoost: "Final · Head Start",
    tourneyMissingSteps: "{steps} steps short of the Throne!",
    tourneyQualifiedSub: "Qualified for the next stage of the Cup!",
    tourneyEliminatedSub: "Eliminated in this stage of the Cup.",
    tourneyChampionTitle: "Throne Champion!",
    tourneyChampionSub: "You conquered the Tournament Final and claimed the Crown!",
    tourneyAdvanceBtn: "Advance to {stage}",
    tourneySecondChanceTitle: "Sudden Second Chance",
    tourneySecondChanceDesc: "You finished last in Round 1. Roll 1 die vs the Bot: tie or win sends you to the Semifinal!",
    tourneySecondChanceRollBtn: "Roll Duel (1 Die)",
    tourneySecondChanceExitBtn: "Leave Cup",
    tourneySecondChanceWin: "Duel won! You secured a spot in the Semifinal!",
    tourneySecondChanceLoss: "No luck this time. Knocked out in Round 1.",
    tourneyDiceCompare: "You rolled {you} × {bot} Bot",
    tourneyRematchBtn: "Rematch",
    tourneyNewCupBtn: "New Tournament",
    // Settings
    settingsTitle: "Table Settings",
    settingsSubtitle: "Language, soundtrack, SFX & haptics",
    settingsLanguageSection: "Global Language / Idioma",
    settingsLanguageTitle: "Game Language",
    settingsLanguageDesc: "Updates menus, HUD, guardian names & Fatalities globally",
    settingsAudioSection: "Soundtrack & SFX",
    settingsMusicTitle: "Exotic Realms Soundtrack",
    settingsMusicDesc: "Mystic theme in menus and heroic battle music in the arena",
    settingsMusicVolumeLabel: "Music volume",
    settingsSfxTitle: "Sound Effects",
    settingsSfxDesc: "Dice, safe tiles, hops, Fatalities & victory cues",
    settingsHapticTitle: "Haptic Feedback",
    settingsHapticDesc: "Subtle vibration on movement and impacts",
    settingsFatalitySection: "Fatalities & Accessibility",
    settingsFatalityTitle: "Fatality Mode",
    settingsFatalityDesc: "Control cinematic intensity during captures",
    settingsFatalityAlways: "Always",
    settingsFatalityCritical: "Critical Captures Only",
    settingsFatalityReduced: "Reduced",
    settingsFatalityOff: "Disabled",
    settingsLocalSection: "Local Data",
    settingsResetTitle: "Reset Match History",
    settingsResetDesc: "Clears win counters and capture stats",
    settingsResetBtn: "Reset",
    settingsResetToast: "Stats cleared.",
    // Profile
    profileTitle: "Profile & History",
    profileSubtitle: "Saved locally on this device",
    profileWinRate: "{pct}% win rate",
    profilePiecesFinished: "{count} pieces finished",
    profileTableName: "Display Name",
    profileStatsSection: "Overall Stats",
    profileMatches: "Matches",
    profileWins: "Wins",
    profileCaptures: "Captures",
    profileSavedToast: "Name saved.",
    // Game HUD & Controls
    gamePreparing: "Preparing table",
    gameLoading: "Loading...",
    gameRoll: "Roll",
    gameReroll: "⟳ Re-roll",
    gameRerollTitle: "Re-roll dice",
    gameMinusTitle: "Nudge -1",
    gamePlusTitle: "Nudge +1",
    gamePlayersPieces: "{players} players · {pieces} pieces",
    gameTurnTimer: "Turn clock",
    gamePause: "Pause",
    gamePauseAria: "Pause or leave match",
    gameSpeedAria: "Toggle match speed",
    gameMoreOptions: "More options",
    gameGuardianDiceOptions: "Guardian Dice",
    gameGuardianDiceHelp: "Reroll costs 1 charge. +1 or −1 shifts the current die by one space and costs 1 charge.",
    menuHelpAria: "Mode help and rules",
    menuHelpTitle: "How to play",
    menuHelpClassic: "Classic · 4 pieces; capture rivals and bring all pieces to the center. A 6 deploys a piece and grants another roll.",
    menuHelpQuick: "Quick · 2 pieces per player. Shorter matches with the core Ludo rules.",
    menuHelpPower: "Power · arena runes grant boosts, shields, portals, or traps. Some eliminate on contact; shields block one hostile hit.",
    menuHelpDice: "Guardian Dice · each adjustment or reroll spends one charge. +1/−1 changes the current result by one space.",
    menuHelpKills: "Kill bonuses · at 3, 6, and 10 eliminations you gain charges or extra rolls; later, rewards repeat every 4 eliminations. The on-screen notice shows what you earned.",
    menuHelpSafety: "Star spaces are safe. Active runes appear on the board; tap one to read its effect. Used markers return after 3 rounds.",
    gameMusicAria: "Toggle background music",
    gameDebugAria: "Open Debug panel",
    gameBadgeYourTurn: "YOUR TURN",
    gameBadgeTurn: "TURN",
    gameBadgeRolling: "ROLLING",
    gameTrayHumanTurn: "{name} · Your turn",
    gameTrayBotTurn: "{name} · Auto",
    gameTrayRolling: "{name} · Rolling",
    gameTapToRoll: "Tap to roll",
    gameWaitingRoll: "Waiting for roll...",
    gameRollingDice: "Rolling dice...",
    gameRolledValue: "Rolled {value}",
    gameAutoMove: "Rolled {value} · Auto-moving",
    gameSelectPiece: "Rolled {value} · Select piece",
    gameNoValidMoves: "Rolled {value} · No valid moves",
    gameExtraTurn: "Extra turn · {reason}",
    gameSkip: "Skip",
    gameSkipAria: "Skip Fatality animation",
    diceRollAria: "Roll dice",
    diceFaceAria: "Dice face {value}",
    gameDiceTrayAria: "Dice Tray",
    gameMatchControlsAria: "Match Controls",
    gameRankSuffix: " PLACE",
    gamePlayerWonRank: "{name} finished #{rank}!",
    gamePlayerWon: "{name} won!",
    gameWinnerContinueDesc: "All pieces reached the Center Throne! {count} players remain in the match.",
    gameWinnerContinueBtn: "Continue without {name}",
    gameWinnerPodiumDesc: "All pieces reached the Center Throne! Heading to final podium...",
    gameViewResults: "View Results",
    gamePauseTitle: "Match Paused",
    gamePauseDesc: "Continue playing or return to the main menu?",
    gameResumeBtn: "Resume Match",
    gameAbandonBtn: "Leave Match",
    gameCapturesTitle: "Captures",
    gameDeathsTitle: "Times captured",
    gameFinishedTitle: "Pieces finished",
    gameOverdriveTitle: "Fatality / Overdrive Charge",
    fatalityRevengeStamp: "REVENGE!",
    hudRevengeBadge: "⚔ Target",
    hudRevengeTitle: "Revenge target — eliminate to gain +1 dice charge",
    pickerTitle: "Which piece to move?",
    pickerCancel: "Cancel",
    pickerPieceBase: "At base",
    pickerPieceTrack: "Tile {pos}",
    pickerPieceHome: "Home lane ({step}/5)",
    hudExtraRollBadge: "+{count} ROLL",
    gameMilestoneHunter: "{name} · {kills} kills! +1 Guardian Dice",
    gameMilestoneRampage: "{name} · {kills} kills! +{rolls} Extra Roll & +1 Dice",
    gameMilestoneApex: "{name} · {kills} kills! +{rolls} Extra Rolls & Dice 3/3",
    // Auto-Save Resume Modal
    resumeTitle: "Resume Match?",
    resumeDesc: "You have a saved match in progress. Pick up right where you left off?",
    resumeBtn: "Resume Match",
    resumeDiscardBtn: "New Match",
    resumeReopenBtn: "Continue saved match",
    resumeTurnLabel: "Turn",
    resumeTimeLabel: "Time",
    resumeKillsLabel: "Kills",
    resumeDeathsLabel: "Deaths",
    // Engine Reasons
    reasonLivingYardFury: "Living Yard · Fury triggered! Free deploy!",
    reasonThreeSixesLost: "Three 6s in a row! Turn lost.",
    reasonThreeSixesPenalty: "Penalty: three 6s in a row!",
    reasonRolledSix: "Rolled 6",
    reasonCaptureOrFinish: "Capture / Piece finished",
    reasonKillStreakExtraRoll: "Rampage {kills} Kills · Extra Roll!",
    reasonContinueNoWinner: "Match continues without the winner!",
    reasonTimeout: "Time expired",
    // Board floating callouts
    boardSafeCallout: "SAFE ZONE!",
    // Results
    resultsVictoryTitle: "Table Victory",
    resultsGameOverTitle: "Match Complete",
    resultsWinnerSub: "{name} conquered the center throne.",
    resultsFallbackSub: "Completed match summary.",
    resultsStandings: "Final Standings",
    resultsHumanLabel: "Local Player",
    resultsBotLabel: "CPU Bot",
    resultsCapturesInline: "{count} captures",
    resultsPiecesInline: "{done}/{total} pieces",
    resultsTurns: "Turns",
    resultsTime: "Time",
    resultsCaptures: "Captures",
    resultsDeaths: "Deaths",
    resultsSixes: "Sixes",
    resultsDiceTitle: "Dice Rolled",
    resultsTotalRolls: "Total: {count}",
    resultsAvgRoll: "Avg: {avg}",
    resultsSixesLabel: "Sixes: {count}",
    resultsGuardianTitle: "Win Rate by Guardian",
    resultsGuardianEmpty: "Finish matches to track performance per guardian.",
    resultsWinRate: "{pct}% win rate",
    resultsRecordInline: "{wins}/{matches} wins",
    resultsCapturesShort: "{count} kills",
    resultsPlayAgain: "Play Again",
    resultsMainMenu: "Main Menu",
    // Debug
    debugTitle: "Debug Ludo · Exotic Realms",
    debugForceRoll: "Force Next Roll",
    debugTestStack: "Test Cell Stack (1–4 pawns)",
    debugPowerTerrain: "Test Power tiles",
    debugPowerOwnRune: "Test own space 1",
    debugPowerOwnRune2: "Test own space 2",
    debugPowerOwnRune3: "Test own space 3",
    debugPowerRivalRune: "Test rival space 1",
    debugPowerRivalRune2: "Test rival space 2",
    debugPowerRivalRune3: "Test rival space 3",
    debugPowerAdvanceRounds: "Advance powers by 3 rounds",
    debugPowerRoundsAdvanced: "{count} powers respawned",
    debugPowerRuneFail: "Could not prepare this tile.",
    debugPowerRunePrepared: "Pawn staged for rune {cell}; move started.",
    debugTestKill: "Test Forced Fatality (All 6 Guardians)",
    debugKillActive: "Force Kill (Active)",
    debugThreeSixes: "3x Sixes",
    debugTestWin: "Test Victory",
    debugHint: "Tap a guardian above to preview their Fatality animation in the arena.",
    debugForcedRollStatus: "Next die forced to: {val}",
    debugStackStatus: "Placed stack of {count} pawn(s) on tile #{cell}.",
    debugKillFail: "Cannot force a kill right now.",
    debugKillOff: "Forced kill ({name}) — Fatalities are Disabled in Settings.",
    debugKillOk: "Forced Fatality [{mode}]: {name} ({move})!",
    debugGameAlreadyOver: "Match is already over.",
    debugWinTriggered: "Victory triggered for {name}!",
    debugThreeSixesStatus: "Next 3 rolls forced to [6, 6, 6]!",
    debugPowersSection: "Powers & Tournament (QA)",
    debugGrantPowers: "Refill Powers",
    debugGrantedPowersStatus: "Powers refilled (1/1) and enabled for this turn.",
    debugForceRound1: "Round 1",
    debugForceSemi: "Semifinal",
    debugForceFinal: "Final",
    debugSimSecondChance: "Sim 2nd Chance",
    debugKillRevenge: "Test Revenge",
    debugStageForcedStatus: "Loading Tournament stage: {stage}..."
  }
};
function getLanguage() {
  try {
    const lang = StorageService.getInstance().getSettings().language;
    return lang === "en-US" ? "en-US" : "pt-BR";
  } catch {
    return "pt-BR";
  }
}
function applyDocumentLanguage(lang = getLanguage()) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang === "en-US" ? "en" : "pt-BR";
  const desc = lang === "en-US" ? "Ludo Exotic Realms — Battle of the Six Guardians across floating realms with cinematic Fatality finishers." : "Ludo Exotic Realms — Batalha dos Seis Guardiões em reinos flutuantes com habilidades especiais de captura.";
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", desc);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute("content", desc);
}
function setLanguage(lang) {
  try {
    StorageService.getInstance().saveSettings({ language: lang });
  } catch {
  }
  applyDocumentLanguage(lang);
}
function t(key, vars, langOverride) {
  const lang = getLanguage();
  const dict = DICTIONARIES[lang] || DICTIONARIES["pt-BR"];
  let text = dict[key] ?? DICTIONARIES["pt-BR"][key] ?? String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return text;
}
function getLocalizedGuardian(idOrStyle, langOverride) {
  const gid = normalizeGuardianId(idOrStyle);
  const lang = getLanguage();
  return GUARDIAN_TRANSLATIONS[lang][gid] || GUARDIAN_TRANSLATIONS["pt-BR"][gid];
}
function getLocalizedModeName(mode, langOverride) {
  const map = {
    Classic: "modeClassicTitle",
    Quick: "modeQuickTitle",
    Blitz: "modeBlitzTitle",
    Power: "modePowerTitle",
    Tournament: "modeTournamentTitle"
  };
  return t(map[mode] || "modeClassicTitle", void 0);
}
function formatOrdinalRank(rank, langOverride) {
  const lang = getLanguage();
  if (lang === "en-US") {
    const mod100 = rank % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${rank}TH`;
    switch (rank % 10) {
      case 1:
        return `${rank}ST`;
      case 2:
        return `${rank}ND`;
      case 3:
        return `${rank}RD`;
      default:
        return `${rank}TH`;
    }
  }
  return `${rank}º`;
}
class App {
  constructor() {
    __publicField(this, "appRoot");
    __publicField(this, "appContainer");
    __publicField(this, "screensContainer");
    __publicField(this, "currentScreenElement", null);
    __publicField(this, "renderToken", 0);
    __publicField(this, "launchPresentationFinished", false);
    const root = document.getElementById("app");
    if (!root) {
      throw new Error("Element with id #app not found in document");
    }
    this.appRoot = root;
    this.appContainer = document.createElement("div");
    this.appContainer.className = "app-container";
    this.appContainer.id = "app-viewport";
    this.screensContainer = document.createElement("div");
    this.screensContainer.id = "screens-container";
    this.screensContainer.style.width = "100%";
    this.screensContainer.style.height = "100%";
    this.screensContainer.style.position = "relative";
    this.appContainer.appendChild(this.screensContainer);
    this.appRoot.appendChild(this.appContainer);
    applyDocumentLanguage();
    this.setupServices();
    this.setupNavigation();
    window.setTimeout(() => void this.finishLaunchPresentation(), 7e3);
    const params = new URLSearchParams(window.location.search);
    const launchOverlay = document.getElementById("launch-splash-overlay");
    if (params.get("autostart") === "1") {
      launchOverlay == null ? void 0 : launchOverlay.remove();
      this.renderScreen("GAME");
    } else {
      launchOverlay == null ? void 0 : launchOverlay.addEventListener("click", () => this.dismissWebLaunchOverlay(), { once: true });
      this.renderScreen("MAIN_MENU");
    }
  }
  dismissWebLaunchOverlay() {
    const launchOverlay = document.getElementById("launch-splash-overlay");
    if (!launchOverlay || launchOverlay.classList.contains("is-hidden")) return;
    launchOverlay.classList.add("is-hidden");
    window.setTimeout(() => launchOverlay.remove(), 320);
  }
  setupServices() {
    const audio = AudioService.getInstance();
    const unlockAudio = () => {
      audio.init();
      audio.startMusic("MENU");
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
  }
  setupNavigation() {
    const nav = NavigationService.getInstance();
    nav.subscribe((screen, params) => {
      this.renderScreen(screen, params);
    });
    window.addEventListener("popstate", () => {
      nav.goBack();
    });
  }
  async renderScreen(screen, params) {
    var _a;
    const token = ++this.renderToken;
    if (this.currentScreenElement) {
      this.currentScreenElement.remove();
      this.currentScreenElement = null;
    }
    this.appContainer.classList.toggle("in-arena", screen === "GAME");
    document.body.dataset.state = screen === "GAME" ? "playing" : screen === "RESULTS" ? "gameover" : "title";
    const audio = AudioService.getInstance();
    if (screen === "GAME") {
      audio.startMusic("ARENA");
    } else {
      audio.startMusic("MENU");
    }
    switch (screen) {
      case "MAIN_MENU": {
        const { createMainMenu } = await __vitePreload(async () => {
          const { createMainMenu: createMainMenu2 } = await import("./MainMenu-BHakmyVH.js");
          return { createMainMenu: createMainMenu2 };
        }, true ? __vite__mapDeps([0,1,2]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const mainMenu = createMainMenu();
        this.screensContainer.appendChild(mainMenu);
        this.currentScreenElement = mainMenu;
        break;
      }
      case "MODE_SELECT": {
        const { createModeSelect } = await __vitePreload(async () => {
          const { createModeSelect: createModeSelect2 } = await import("./ModeSelect-5QOhVrOE.js");
          return { createModeSelect: createModeSelect2 };
        }, true ? __vite__mapDeps([3,1]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const modeSelect = createModeSelect();
        this.screensContainer.appendChild(modeSelect);
        this.currentScreenElement = modeSelect;
        break;
      }
      case "PLAYER_SETUP": {
        const { createPlayerSetup } = await __vitePreload(async () => {
          const { createPlayerSetup: createPlayerSetup2 } = await import("./PlayerSetup-DbfY87xE.js");
          return { createPlayerSetup: createPlayerSetup2 };
        }, true ? __vite__mapDeps([4,5,6,1]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const mode = (params == null ? void 0 : params.mode) || "Classic";
        const setup = createPlayerSetup(mode);
        this.screensContainer.appendChild(setup);
        this.currentScreenElement = setup;
        const warmArena = () => {
          if (token === this.renderToken) void __vitePreload(() => import("./GameScreen-OE5R7BM1.js"), true ? __vite__mapDeps([7,8,6,9,5,1,10,2]) : void 0, import.meta.url).catch(() => void 0);
        };
        const idleWindow = window;
        if (idleWindow.requestIdleCallback) {
          idleWindow.requestIdleCallback(warmArena, { timeout: 1200 });
        } else {
          window.setTimeout(warmArena, 400);
        }
        break;
      }
      case "GAME": {
        const { createGameScreen } = await __vitePreload(async () => {
          const { createGameScreen: createGameScreen2 } = await import("./GameScreen-OE5R7BM1.js");
          return { createGameScreen: createGameScreen2 };
        }, true ? __vite__mapDeps([7,8,6,9,5,1,10,2]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const config = params == null ? void 0 : params.config;
        const players = params == null ? void 0 : params.players;
        const resumeSnapshot = params == null ? void 0 : params.resumeSnapshot;
        const game = createGameScreen(config, players, resumeSnapshot);
        this.screensContainer.appendChild(game);
        this.currentScreenElement = game;
        break;
      }
      case "RESULTS": {
        const { createResultsScreen } = await __vitePreload(async () => {
          const { createResultsScreen: createResultsScreen2 } = await import("./ResultsScreen-DB72L9E0.js");
          return { createResultsScreen: createResultsScreen2 };
        }, true ? __vite__mapDeps([11,6,1,9]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const resultsData = params;
        const results = createResultsScreen(resultsData);
        this.screensContainer.appendChild(results);
        this.currentScreenElement = results;
        break;
      }
      case "SETTINGS": {
        const { createSettingsScreen } = await __vitePreload(async () => {
          const { createSettingsScreen: createSettingsScreen2 } = await import("./SettingsScreen-BRF9Wc3d.js");
          return { createSettingsScreen: createSettingsScreen2 };
        }, true ? __vite__mapDeps([12,1]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const settings = createSettingsScreen();
        this.screensContainer.appendChild(settings);
        this.currentScreenElement = settings;
        break;
      }
      case "PROFILE": {
        const { createProfileScreen } = await __vitePreload(async () => {
          const { createProfileScreen: createProfileScreen2 } = await import("./ProfileScreen-CG_26t86.js");
          return { createProfileScreen: createProfileScreen2 };
        }, true ? __vite__mapDeps([13,1]) : void 0, import.meta.url);
        if (token !== this.renderToken) return;
        const profile = createProfileScreen();
        this.screensContainer.appendChild(profile);
        this.currentScreenElement = profile;
        break;
      }
      default: {
        const placeholder = document.createElement("div");
        placeholder.className = "screen-view active";
        placeholder.style.padding = "24px";
        placeholder.style.display = "flex";
        placeholder.style.flexDirection = "column";
        placeholder.style.alignItems = "center";
        placeholder.style.justifyContent = "center";
        placeholder.style.textAlign = "center";
        placeholder.style.gap = "16px";
        placeholder.innerHTML = `
          <h2 style="font-size: 1.5rem; color: var(--accent);">${screen}</h2>
          <button class="btn-secondary" id="btn-back-to-menu">
            &larr; ${t("back")}
          </button>
        `;
        (_a = placeholder.querySelector("#btn-back-to-menu")) == null ? void 0 : _a.addEventListener("click", () => {
          NavigationService.getInstance().navigate("MAIN_MENU");
        });
        this.screensContainer.appendChild(placeholder);
        this.currentScreenElement = placeholder;
        break;
      }
    }
    await this.finishLaunchPresentation();
  }
  async finishLaunchPresentation() {
    if (this.launchPresentationFinished) return;
    this.launchPresentationFinished = true;
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    try {
      await SplashScreen.hide({ fadeOutDuration: 120 });
    } catch {
    }
    window.setTimeout(() => this.dismissWebLaunchOverlay(), 650);
  }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => new App());
} else {
  new App();
}
export {
  resolveTournamentMatchResult as $,
  AudioService as A,
  createBotPowerHand as B,
  getAtlasJsonPath as C,
  DEFAULT_BOT_STYLES as D,
  PHOENIX_NOBASE_TEXTURE_KEY as E,
  PHOENIX_NOBASE_STRIP_PATH as F,
  GUARDIANS_MANIFEST as G,
  PHOENIX_NOBASE_FRAME_HEIGHT as H,
  PHOENIX_NOBASE_FRAME_WIDTH as I,
  GUARDIAN_SPRITE_METRICS as J,
  getMobilePieceTargetHeightPx as K,
  computeNormalizedSpriteSize as L,
  resolveFlipXForTarget as M,
  NavigationService as N,
  GUARDIAN_LOCOMOTION as O,
  PIECE_STYLES as P,
  getFatalityStageScale as Q,
  GUARDIAN_FATALITY_BEATS as R,
  StorageService as S,
  TurnPhase as T,
  getAtlasTextureKey as U,
  DICE_IMPACT_RATIO as V,
  formatOrdinalRank as W,
  GUARDIAN_FATALITY_PORTRAIT_PATHS as X,
  GUARDIAN_IDS as Y,
  computeDiceRollStats as Z,
  __vitePreload as _,
  getCreatureHeroPath as a,
  getNextTournamentStage as a0,
  resolveSecondChanceDuel as a1,
  advanceTournamentStage as a2,
  getLanguage as a3,
  FLAG_PT_SVG as a4,
  FLAG_EN_SVG as a5,
  setLanguage as a6,
  registerPlugin as a7,
  WebPlugin as a8,
  getLocalizedModeName as b,
  getGuardianConfig as c,
  getPieceStyleMeta as d,
  normalizeGuardianId as e,
  formatMatchDuration as f,
  getLocalizedGuardian as g,
  PlayerColor as h,
  createTournamentState as i,
  buildTournamentMatchConfig as j,
  getDefaultGameConfig as k,
  PieceState as l,
  SAVED_MATCH_SCHEMA_VERSION as m,
  normalizePieceStyleId as n,
  getNoMovesDelayMs as o,
  getBotMoveDelayMs as p,
  getHumanAutoMoveDelayMs as q,
  getBotPreRollDelayMs as r,
  getDiceRollDurationMs as s,
  t,
  getExtraTurnDelayMs as u,
  getStepHopDurationMs as v,
  getPostMoveSettleMs as w,
  getInterTurnDelayMs as x,
  POWER_CATALOG as y,
  createInitialPowerSlots as z
};
