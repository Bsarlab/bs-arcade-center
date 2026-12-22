// Relais des salles de jeu : remplace les relais MQTT publics par les salles hébergées sur l'API du site.
// Même interface que la bibliothèque mqtt.js (connect, on, subscribe, publish, end), pour que les jeux
// n'aient rien à changer. Si l'API ne répond pas, on bascule tout seul sur le relais public d'origine.
(function () {
  "use strict";
  if (window.mqtt && window.mqtt.BS_RELAIS) return;
  var API = window.BS_RELAIS_URL || "wss://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/public/relais/";
  var jeu = ((location.pathname.split("/").pop() || "site").replace(/\.html$/, "").replace(/[^a-z0-9_-]/gi, "").slice(0, 40)) || "site";
  var publicForce = /[?&]relais=public/.test(location.search);
  var enc = new TextEncoder(), dec = new TextDecoder();
  var charge = function (s) { var u = enc.encode(s); u.toString = function () { return s; }; return u; };
  var texte = function (p) { return typeof p === "string" ? p : p == null ? "" : p instanceof Uint8Array ? dec.decode(p) : String(p); };
  // Messages reçus des autres joueurs : aucun texte ne peut contenir de code HTML (les jeux affichent ces valeurs à l'écran).
  var REMPLACE = { "<": "\u2039", ">": "\u203A", '"': "\u201D" };
  var propre = window.BS_PROPRE = function (v) {
    if (typeof v === "string") return v.replace(/[<>"]/g, function (c) { return REMPLACE[c]; });
    if (Array.isArray(v)) return v.map(propre);
    if (v && typeof v === "object" && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer)) { var o = {}; Object.keys(v).forEach(function (k) { if (k !== "__proto__") o[propre(k)] = propre(v[k]); }); return o; }
    return v;
  };
  var recu = function (s) { if (!s) return s; try { return JSON.stringify(propre(JSON.parse(s))); } catch (e) { return propre(s); } };
  // la vraie bibliothèque mqtt.js, chargée seulement en secours
  var reelP = null, reelDeja = window.mqtt && window.mqtt.connect ? window.mqtt : null;
  function reel() {
    if (reelDeja) return Promise.resolve(reelDeja);
    if (reelP) return reelP;
    reelP = new Promise(function (res, rej) {
      var urls = ["https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js", "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js"];
      var essai = function (i) {
        if (i >= urls.length) { reelP = null; rej(new Error("lib")); return; }
        var shim = window.mqtt, s = document.createElement("script"); s.src = urls[i];
        s.onload = function () { var r = window.mqtt; window.mqtt = shim; if (r && r.connect && !r.BS_RELAIS) { reelDeja = r; res(r); } else essai(i + 1); };
        s.onerror = function () { window.mqtt = shim; essai(i + 1); };
        document.head.appendChild(s);
      };
      essai(0);
    });
    return reelP;
  }

  function Client(url, opts) {
    this.url = url; this.options = Object.assign({ reconnectPeriod: 1000 }, opts || {});
    this.h = {}; this.subs = []; this.connected = false; this.fini = false; this.mode = null; this.file = []; this.fileP = []; this.essais = 0; this.bascule = false;
    var self = this; setTimeout(function () { self._demarrer(); }, 0);
  }
  Client.prototype.on = function (ev, f) { (this.h[ev] = this.h[ev] || []).push(f); return this; };
  Client.prototype.once = function (ev, f) { var self = this, g = function () { self.removeListener(ev, g); f.apply(null, arguments); }; return this.on(ev, g); };
  Client.prototype.removeListener = Client.prototype.off = function (ev, f) { this.h[ev] = (this.h[ev] || []).filter(function (x) { return x !== f; }); return this; };
  Client.prototype.removeAllListeners = function (ev) { if (ev) delete this.h[ev]; else this.h = {}; return this; };
  Client.prototype._emit = function (ev) { var a = [].slice.call(arguments, 1); (this.h[ev] || []).slice().forEach(function (f) { try { f.apply(null, a); } catch (e) { console.error(e); } }); };
  Client.prototype._demarrer = function () { if (this.fini) return; if (publicForce || typeof WebSocket === "undefined") this._public(); else this._api(); };
  Client.prototype._envoyer = function (o) { var m = JSON.stringify(o); if (this.ws && this.ws.readyState === 1) this.ws.send(m); else this.file.push(m); };
  Client.prototype._api = function () {
    var self = this, ouvert = false, ws;
    try { ws = new WebSocket(API + encodeURIComponent(jeu)); } catch (e) { this._public(); return; }
    this.ws = ws;
    var delai = setTimeout(function () { if (!ouvert) { try { ws.close(); } catch (e) {} if (self.mode !== "api") self._public(); } }, 3500);
    ws.onopen = function () {
      ouvert = true; clearTimeout(delai); self.mode = "api"; self.essais = 0;
      var w = self.options.will;
      ws.send(JSON.stringify({ o: "hello", will: w ? { t: w.topic, p: texte(w.payload), r: !!w.retain } : null }));
      self.subs.forEach(function (f) { ws.send(JSON.stringify({ o: "sub", t: f })); });
      self.connected = true;
      self.file.splice(0).forEach(function (m) { ws.send(m); });
      self._emit("connect", { sessionPresent: false });
      clearInterval(self.ping); self.ping = setInterval(function () { if (ws.readyState === 1) ws.send('{"o":"ping"}'); }, 25000);
    };
    ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || !m.t) return; self._emit("message", m.t, charge(m.p == null ? "" : recu(String(m.p))), { retain: !!m.r, topic: m.t }); };
    ws.onclose = function () {
      clearTimeout(delai); clearInterval(self.ping);
      var etait = self.connected; self.connected = false;
      if (self.mode !== "api") { if (!ouvert && !self.fini) self._public(); return; }
      if (etait) { self._emit("offline"); self._emit("close"); }
      if (self.fini) return;
      var rp = self.options.reconnectPeriod;
      if (rp > 0) { self.essais++; setTimeout(function () { if (!self.fini) { self._emit("reconnect"); self._api(); } }, Math.min(10000, rp * self.essais)); }
    };
  };
  Client.prototype._public = function () {
    if (this.bascule || this.fini) return;
    this.bascule = true; this.mode = "public"; var self = this;
    reel().then(function (R) {
      if (self.fini) return;
      var c = R.connect(self.url, self.options); self.reel = c;
      c.on("connect", function () {
        self.connected = true;
        self.subs.forEach(function (f) { c.subscribe(f); });
        self.fileP.splice(0).forEach(function (x) { c.publish(x[0], x[1], x[2]); });
        self._emit.apply(self, ["connect"].concat([].slice.call(arguments)));
      });
      ["message", "close", "offline", "reconnect", "error", "end"].forEach(function (ev) {
        c.on(ev, function () { if (ev === "message") { self._emit("message", arguments[0], charge(recu(texte(arguments[1]))), arguments[2]); return; } if (ev === "close" || ev === "offline") self.connected = false; self._emit.apply(self, [ev].concat([].slice.call(arguments))); });
      });
    }).catch(function (e) { self._emit("error", e); self._emit("close"); });
  };
  Client.prototype.subscribe = function (f, opts, cb) {
    if (typeof opts === "function") cb = opts;
    var liste = Array.isArray(f) ? f : typeof f === "object" ? Object.keys(f) : [f], self = this;
    liste.forEach(function (x) {
      if (self.subs.indexOf(x) < 0) self.subs.push(x);
      if (self.mode === "public") { if (self.reel) self.reel.subscribe(x); }
      else if (self.ws && self.ws.readyState === 1) self.ws.send(JSON.stringify({ o: "sub", t: x }));
    });
    if (cb) setTimeout(function () { cb(null, liste.map(function (t) { return { topic: t, qos: 0 }; })); }, 0);
    return this;
  };
  Client.prototype.unsubscribe = function (f, opts, cb) {
    if (typeof opts === "function") cb = opts;
    var liste = Array.isArray(f) ? f : [f], self = this;
    liste.forEach(function (x) { self.subs = self.subs.filter(function (y) { return y !== x; }); if (self.mode === "public") { if (self.reel) self.reel.unsubscribe(x); } else self._envoyer({ o: "unsub", t: x }); });
    if (cb) setTimeout(function () { cb(null); }, 0);
    return this;
  };
  Client.prototype.publish = function (t, p, opts, cb) {
    if (typeof opts === "function") { cb = opts; opts = {}; }
    opts = opts || {};
    if (this.mode === "public") { if (this.reel) this.reel.publish(t, p, opts, cb); else this.fileP.push([t, p, opts]); return this; }
    this._envoyer({ o: "pub", t: t, p: texte(p), r: !!opts.retain });
    if (cb) setTimeout(function () { cb(null); }, 0);
    return this;
  };
  Client.prototype.end = function (force, opts, cb) {
    if (typeof force === "function") cb = force; else if (typeof opts === "function") cb = opts;
    this.fini = true; this.connected = false; clearInterval(this.ping);
    if (this.reel) { try { this.reel.end(true); } catch (e) {} }
    if (this.ws) { try { if (this.ws.readyState === 1) this.ws.send('{"o":"bye"}'); this.ws.close(); } catch (e) {} }
    var self = this; setTimeout(function () { self._emit("end"); if (cb) cb(); }, 0);
    return this;
  };
  window.mqtt = { BS_RELAIS: true, connect: function (url, opts) { return new Client(url, opts); } };
})();
