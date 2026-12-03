/* Calcolo Argon2 in un thread separato, così lo schermo non si blocca.
   Usa la libreria hash-wasm (WebAssembly, veloce); se il browser non la permette,
   usa l'implementazione JavaScript inclusa (verificata con i vettori ufficiali RFC 9106). */
importScripts('vendor/hash-wasm-argon2.umd.min.js', 'crypto-core.js');
self.onmessage = async function (ev) {
  const o = ev.data;
  try {
    let out = null;
    if (self.hashwasm && typeof WebAssembly !== 'undefined') {
      try {
        out = await self.hashwasm[o.type === 'd' ? 'argon2d' : 'argon2id']({
          password: o.password, salt: o.salt, parallelism: o.parallelism, iterations: o.iterations,
          memorySize: o.memoryKiB, hashLength: o.hashLength, outputType: 'binary'
        });
      } catch (e) { out = null; }
    }
    if (!out) {
      let last = 0;
      out = self.LMPCrypto.argon2(Object.assign({}, o, {
        onProgress: function (p) { if (p - last >= 0.05 || p === 1) { last = p; self.postMessage({ progress: p }); } }
      }));
    }
    self.postMessage({ result: out }, [out.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e && e.message || e) });
  }
};
