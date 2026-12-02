/* Calcolo Argon2 in un thread separato, così lo schermo non si blocca. */
importScripts('crypto-core.js');
self.onmessage = function (ev) {
  const o = ev.data;
  try {
    let last = 0;
    const out = self.LMPCrypto.argon2(Object.assign({}, o, {
      onProgress: function (p) { if (p - last >= 0.05 || p === 1) { last = p; self.postMessage({ progress: p }); } }
    }));
    self.postMessage({ result: out }, [out.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e && e.message || e) });
  }
};
