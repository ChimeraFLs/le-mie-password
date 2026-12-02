/*
 * Le mie password - lettura e scrittura del formato KeePass KDBX 4.0
 * Cifratura esterna: AES-256-CBC (in lettura anche ChaCha20)
 * Derivazione della chiave: Argon2id (in lettura anche Argon2d)
 * Integrità: blocchi HMAC-SHA-256, come da specifica KDBX 4
 * Valori protetti (password, PIN): flusso interno ChaCha20
 */
(function (root) {
  'use strict';
  const C = root.LMPCrypto;
  const subtle = root.crypto.subtle;
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  const UUID = {
    AES256: '31c1f2e6bf714350be5805216afc5aff',
    CHACHA20: 'd6038a2b8b6f4cb5a524339a31dbb59a',
    ARGON2D: 'ef636ddf8c29444b91f7a9a403e30a0c',
    ARGON2ID: '9e298b1956db4773b23dfc3ec6f0a1e6',
    AESKDF: 'c9d9f39a628a4460bf740d08c18a4fea'
  };
  const SIG1 = 0x9AA2D903, SIG2 = 0xB54BFB67;
  const DEFAULT_KDF = { type: 'id', memoryKiB: 32768, iterations: 3, parallelism: 2 };

  class KdbxError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }

  // ------------------------------------------------------------ utilità
  const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
  function concat(parts) {
    let n = 0; parts.forEach((p) => { n += p.length; });
    const out = new Uint8Array(n); let o = 0;
    parts.forEach((p) => { out.set(p, o); o += p.length; });
    return out;
  }
  function u32(n) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; }
  function i32(n) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, n, true); return b; }
  function u64(n) {
    const b = new Uint8Array(8); const dv = new DataView(b.buffer);
    dv.setUint32(0, n % 4294967296, true); dv.setUint32(4, Math.floor(n / 4294967296), true);
    return b;
  }
  function random(n) { const b = new Uint8Array(n); root.crypto.getRandomValues(b); return b; }
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  function unb64(s) { const bin = atob((s || '').trim()); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function equal(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
  async function sha256(d) { return new Uint8Array(await subtle.digest('SHA-256', d)); }
  async function sha512(d) { return new Uint8Array(await subtle.digest('SHA-512', d)); }
  async function hmac256(key, data) {
    const k = await subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await subtle.sign('HMAC', k, data));
  }
  function xmlEsc(s) {
    return String(s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  const EPOCH_OFFSET = 62135596800; // secondi dall'anno 1 al 1970
  function timeToXml(date) { return b64(u64(Math.floor(date.getTime() / 1000) + EPOCH_OFFSET)); }
  function xmlToTime(text) {
    if (!text) return null;
    if (/^\d{4}-\d{2}-\d{2}T/.test(text)) { const d = new Date(text); return isNaN(d) ? null : d; }
    const b = unb64(text); if (b.length !== 8) return null;
    const dv = new DataView(b.buffer);
    const secs = dv.getUint32(0, true) + dv.getUint32(4, true) * 4294967296;
    return new Date((secs - EPOCH_OFFSET) * 1000);
  }
  function newUuid() { return b64(random(16)); }

  // ------------------------------------------------------------ VariantDictionary
  function readVarDict(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let o = 2; const out = {};
    while (o < bytes.length) {
      const type = bytes[o]; o += 1;
      if (type === 0) break;
      const kl = dv.getInt32(o, true); o += 4;
      const key = dec.decode(bytes.subarray(o, o + kl)); o += kl;
      const vl = dv.getInt32(o, true); o += 4;
      const v = bytes.subarray(o, o + vl); o += vl;
      const vdv = new DataView(v.buffer, v.byteOffset, v.byteLength);
      if (type === 0x04) out[key] = vdv.getUint32(0, true);
      else if (type === 0x05) out[key] = vdv.getUint32(0, true) + vdv.getUint32(4, true) * 4294967296;
      else if (type === 0x08) out[key] = v[0] !== 0;
      else if (type === 0x0C) out[key] = vdv.getInt32(0, true);
      else if (type === 0x18) out[key] = dec.decode(v);
      else out[key] = new Uint8Array(v);
    }
    return out;
  }
  function writeVarDict(items) {
    const parts = [new Uint8Array([0x00, 0x01])];
    items.forEach(([type, key, value]) => {
      const k = enc.encode(key);
      let v;
      if (type === 0x04) v = u32(value);
      else if (type === 0x05) v = u64(value);
      else v = value;
      parts.push(new Uint8Array([type]), i32(k.length), k, i32(v.length), v);
    });
    parts.push(new Uint8Array([0]));
    return concat(parts);
  }

  // ------------------------------------------------------------ chiavi
  let argon2Runner = async (opts) => C.argon2(opts);
  function setArgon2Runner(fn) { argon2Runner = fn; }

  async function compositeKey(password) { return sha256(await sha256(enc.encode(password))); }

  async function transformKey(password, kdf, onProgress) {
    const composite = await compositeKey(password);
    if (kdf.uuid === UUID.AESKDF) throw new KdbxError('kdf', 'Questo file usa un vecchio metodo di protezione (AES-KDF). Aprilo con KeePassXC, imposta Argon2 nelle impostazioni dell\'archivio e salvalo di nuovo.');
    if (kdf.uuid !== UUID.ARGON2ID && kdf.uuid !== UUID.ARGON2D) throw new KdbxError('kdf', 'Metodo di protezione del file non supportato.');
    if (kdf.memoryKiB > 1024 * 1024) throw new KdbxError('kdf', 'Il file richiede troppa memoria per essere aperto su questo dispositivo.');
    return argon2Runner({
      password: composite, salt: kdf.salt, memoryKiB: kdf.memoryKiB, iterations: kdf.iterations,
      parallelism: kdf.parallelism, hashLength: 32, type: kdf.uuid === UUID.ARGON2D ? 'd' : 'id', onProgress: onProgress
    });
  }
  async function keysFrom(masterSeed, transformed) {
    const cipherKey = await sha256(concat([masterSeed, transformed]));
    const hmacBase = await sha512(concat([masterSeed, transformed, new Uint8Array([1])]));
    return { cipherKey, hmacBase };
  }
  async function blockHmacKey(hmacBase, index) {
    const idx = index === 'header' ? new Uint8Array(8).fill(0xff) : u64(index);
    return sha512(concat([idx, hmacBase]));
  }

  // ------------------------------------------------------------ lettura
  function parseHeader(bytes) {
    if (bytes.length < 12) throw new KdbxError('format', 'Il file non è un archivio di password.');
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (dv.getUint32(0, true) !== SIG1 || dv.getUint32(4, true) !== SIG2) throw new KdbxError('format', 'Il file non è un archivio KeePass.');
    const ver = dv.getUint32(8, true);
    const major = ver >>> 16;
    if (major < 4) throw new KdbxError('version', 'Questo file è di una versione vecchia di KeePass. Aprilo con KeePassXC e salvalo di nuovo: poi potrai ripristinarlo qui.');
    if (major > 4) throw new KdbxError('version', 'Questo file è di una versione di KeePass troppo nuova.');
    let o = 12; const fields = {};
    for (;;) {
      const id = bytes[o]; const size = dv.getInt32(o + 1, true); o += 5;
      fields[id] = bytes.subarray(o, o + size); o += size;
      if (id === 0) break;
      if (o > bytes.length) throw new KdbxError('format', 'Il file è danneggiato.');
    }
    const kdfDict = readVarDict(fields[11]);
    const kdf = {
      uuid: hex(kdfDict.$UUID), salt: kdfDict.S, parallelism: kdfDict.P,
      memoryKiB: Math.floor(kdfDict.M / 1024), iterations: kdfDict.I, version: kdfDict.V
    };
    return {
      headerEnd: o, minor: ver & 0xffff, cipher: hex(fields[2]),
      compression: new DataView(fields[3].buffer, fields[3].byteOffset, 4).getUint32(0, true),
      masterSeed: fields[4], iv: fields[7], kdf: kdf
    };
  }

  async function gunzip(data) {
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([data]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /**
   * Apre un file KDBX 4. Restituisce { db, kdf, transformed }.
   * transformedKey (facoltativo) evita di ricalcolare Argon2 se è già noto.
   */
  async function open(bytes, password, options) {
    options = options || {};
    bytes = new Uint8Array(bytes);
    const h = parseHeader(bytes);
    const headerBytes = bytes.subarray(0, h.headerEnd);
    const storedSha = bytes.subarray(h.headerEnd, h.headerEnd + 32);
    const storedHmac = bytes.subarray(h.headerEnd + 32, h.headerEnd + 64);
    if (!equal(await sha256(headerBytes), storedSha)) throw new KdbxError('corrupt', 'Il file è danneggiato (intestazione non valida).');
    const transformed = options.transformedKey || await transformKey(password, h.kdf, options.onProgress);
    const keys = await keysFrom(h.masterSeed, transformed);
    const headHmac = await hmac256(await blockHmacKey(keys.hmacBase, 'header'), headerBytes);
    if (!equal(headHmac, storedHmac)) throw new KdbxError('password', 'Password principale sbagliata.');

    // blocchi con HMAC
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let o = h.headerEnd + 64; const chunks = [];
    for (let index = 0; ; index++) {
      const mac = bytes.subarray(o, o + 32); const size = dv.getInt32(o + 32, true);
      const data = bytes.subarray(o + 36, o + 36 + size);
      const expected = await hmac256(await blockHmacKey(keys.hmacBase, index), concat([u64(index), i32(size), data]));
      if (!equal(expected, mac)) throw new KdbxError('corrupt', 'Il file è danneggiato (blocco ' + index + ').');
      o += 36 + size;
      if (size === 0) break;
      chunks.push(data);
    }
    const encrypted = concat(chunks);
    let plain;
    if (h.cipher === UUID.AES256) {
      const k = await subtle.importKey('raw', keys.cipherKey, 'AES-CBC', false, ['decrypt']);
      plain = new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv: h.iv }, k, encrypted));
    } else if (h.cipher === UUID.CHACHA20) {
      plain = new C.ChaCha20(keys.cipherKey, h.iv, 0).xor(encrypted);
    } else {
      throw new KdbxError('cipher', 'Questo file usa un tipo di cifratura non supportato (es. Twofish). In KeePassXC scegli AES-256 o ChaCha20 e salvalo di nuovo.');
    }
    if (h.compression === 1) plain = await gunzip(plain);

    // intestazione interna
    const pdv = new DataView(plain.buffer, plain.byteOffset, plain.byteLength);
    let p = 0; let streamId = 0; let streamKey = null;
    for (;;) {
      const id = plain[p]; const size = pdv.getInt32(p + 1, true); p += 5;
      const data = plain.subarray(p, p + size); p += size;
      if (id === 0) break;
      if (id === 1) streamId = new DataView(data.buffer, data.byteOffset, 4).getUint32(0, true);
      if (id === 2) streamKey = new Uint8Array(data);
    }
    if (streamId !== 3) throw new KdbxError('stream', 'Questo file usa una protezione interna non supportata.');
    const sk = await sha512(streamKey);
    const inner = new C.ChaCha20(sk.subarray(0, 32), sk.subarray(32, 44), 0);
    const xmlText = dec.decode(plain.subarray(p));
    const db = parseXml(xmlText, inner);
    return {
      db: db,
      transformed: transformed,
      kdf: { uuid: h.kdf.uuid, salt: h.kdf.salt, memoryKiB: h.kdf.memoryKiB, iterations: h.kdf.iterations, parallelism: h.kdf.parallelism },
      foreign: db.meta.generator !== 'Le mie password'
    };
  }

  function childText(el, name) {
    for (const c of el.children) if (c.tagName === name) return c.textContent;
    return null;
  }
  function child(el, name) { for (const c of el.children) if (c.tagName === name) return c; return null; }

  function parseXml(xmlText, inner) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new KdbxError('xml', 'Il contenuto del file non è leggibile.');
    // decifra i valori protetti nell'ordine del documento
    const all = doc.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el.getAttribute('Protected') === 'True') {
        const raw = unb64(el.textContent);
        el.textContent = dec.decode(inner.xor(raw));
        el.removeAttribute('Protected');
        el.setAttribute('WasProtected', 'True');
      }
    }
    const meta = child(doc.documentElement, 'Meta');
    const custom = {};
    const cd = meta && child(meta, 'CustomData');
    if (cd) for (const item of cd.children) if (item.tagName === 'Item') custom[childText(item, 'Key')] = childText(item, 'Value') || '';
    const recycle = meta ? childText(meta, 'RecycleBinUUID') : null;
    const db = {
      meta: { name: (meta && childText(meta, 'DatabaseName')) || 'Le mie password', generator: meta ? childText(meta, 'Generator') : '', settings: {} },
      categories: [], entries: []
    };
    // impostazioni e dati per voce salvati nei CustomData di Meta
    const perEntry = {};
    Object.keys(custom).forEach((k) => {
      let m = /^lmp\.(printed|kind)\.(.+)$/.exec(k);
      if (m) { (perEntry[m[2]] = perEntry[m[2]] || {})[m[1]] = custom[k]; return; }
      m = /^lmp\.setting\.(.+)$/.exec(k);
      if (m) db.meta.settings[m[1]] = custom[k];
    });
    const rootEl = child(doc.documentElement, 'Root');
    const top = rootEl && child(rootEl, 'Group');
    if (!top) return db;
    function addCategory(name) { if (name && db.categories.indexOf(name) < 0) db.categories.push(name); }
    function walk(group, categoryName) {
      const uuid = childText(group, 'UUID');
      if (recycle && uuid === recycle && recycle !== 'AAAAAAAAAAAAAAAAAAAAAA==') return;
      for (const el of group.children) {
        if (el.tagName === 'Entry') readEntry(el, categoryName);
        else if (el.tagName === 'Group') {
          const name = childText(el, 'Name') || 'Altro';
          addCategory(group === top ? name : categoryName);
          walk(el, group === top ? name : categoryName);
        }
      }
    }
    function readEntry(el, categoryName) {
      const uuid = childText(el, 'UUID');
      const e = { uuid: uuid, category: categoryName || 'Altro', kind: 'site', title: '', url: '', username: '', password: '', email: '', pin: '', notes: '', extra: [], printed: null, created: new Date(), modified: new Date() };
      for (const s of el.children) {
        if (s.tagName !== 'String') continue;
        const key = childText(s, 'Key'); const valEl = child(s, 'Value');
        const value = valEl ? valEl.textContent : '';
        const prot = valEl && valEl.getAttribute('WasProtected') === 'True';
        if (key === 'Title') e.title = value;
        else if (key === 'URL') e.url = value;
        else if (key === 'UserName') e.username = value;
        else if (key === 'Password') e.password = value;
        else if (key === 'Notes') e.notes = value;
        else if (key === 'Email' || key === 'E-mail') e.email = value;
        else if (key === 'PIN') e.pin = value;
        else e.extra.push({ key: key, value: value, protected: prot });
      }
      const times = child(el, 'Times');
      if (times) {
        e.created = xmlToTime(childText(times, 'CreationTime')) || e.created;
        e.modified = xmlToTime(childText(times, 'LastModificationTime')) || e.modified;
      }
      const pe = perEntry[uuid] || {};
      if (pe.kind === 'pin') e.kind = 'pin';
      if (pe.printed) { const d = new Date(pe.printed); if (!isNaN(d)) e.printed = d; }
      addCategory(e.category);
      db.entries.push(e);
    }
    walk(top, 'Altro');
    if (db.entries.some((e) => e.category === 'Altro')) addCategory('Altro');
    db.meta.groupUuid = childText(top, 'UUID');
    return db;
  }

  // ------------------------------------------------------------ scrittura
  function buildXml(db, inner) {
    const now = new Date();
    const out = [];
    const prot = (v) => b64(inner.xor(enc.encode(v)));
    const times = (c, m) => '<Times><CreationTime>' + timeToXml(c) + '</CreationTime><LastModificationTime>' + timeToXml(m) +
      '</LastModificationTime><LastAccessTime>' + timeToXml(m) + '</LastAccessTime><ExpiryTime>' + timeToXml(m) +
      '</ExpiryTime><Expires>False</Expires><UsageCount>0</UsageCount><LocationChanged>' + timeToXml(m) + '</LocationChanged></Times>';
    const str = (key, value, isProtected) => {
      if (isProtected) return '<String><Key>' + xmlEsc(key) + '</Key><Value Protected="True">' + prot(value || '') + '</Value></String>';
      return '<String><Key>' + xmlEsc(key) + '</Key><Value>' + xmlEsc(value || '') + '</Value></String>';
    };
    const custom = [];
    Object.keys(db.meta.settings || {}).forEach((k) => custom.push(['lmp.setting.' + k, String(db.meta.settings[k])]));
    db.entries.forEach((e) => {
      if (e.kind === 'pin') custom.push(['lmp.kind.' + e.uuid, 'pin']);
      if (e.printed) custom.push(['lmp.printed.' + e.uuid, e.printed.toISOString()]);
    });

    out.push('<?xml version="1.0" encoding="utf-8" standalone="yes"?>\n<KeePassFile><Meta>');
    out.push('<Generator>Le mie password</Generator><DatabaseName>' + xmlEsc(db.meta.name || 'Le mie password') + '</DatabaseName>');
    out.push('<DatabaseNameChanged>' + timeToXml(now) + '</DatabaseNameChanged><DatabaseDescription></DatabaseDescription>');
    out.push('<MemoryProtection><ProtectTitle>False</ProtectTitle><ProtectUserName>False</ProtectUserName><ProtectPassword>True</ProtectPassword><ProtectURL>False</ProtectURL><ProtectNotes>False</ProtectNotes></MemoryProtection>');
    out.push('<RecycleBinEnabled>False</RecycleBinEnabled><RecycleBinUUID>AAAAAAAAAAAAAAAAAAAAAA==</RecycleBinUUID><HistoryMaxItems>0</HistoryMaxItems>');
    out.push('<CustomData>');
    custom.forEach(([k, v]) => out.push('<Item><Key>' + xmlEsc(k) + '</Key><Value>' + xmlEsc(v) + '</Value></Item>'));
    out.push('</CustomData></Meta><Root>');
    const rootUuid = db.meta.groupUuid || (db.meta.groupUuid = newUuid());
    db.groupUuids = db.groupUuids || {};
    out.push('<Group><UUID>' + rootUuid + '</UUID><Name>' + xmlEsc(db.meta.name || 'Le mie password') + '</Name><Notes></Notes><IconID>48</IconID>' + times(now, now) + '<IsExpanded>True</IsExpanded>');
    const cats = db.categories.slice();
    db.entries.forEach((e) => { if (cats.indexOf(e.category) < 0) cats.push(e.category); });
    cats.forEach((cat) => {
      const gid = db.groupUuids[cat] || (db.groupUuids[cat] = newUuid());
      out.push('<Group><UUID>' + gid + '</UUID><Name>' + xmlEsc(cat) + '</Name><Notes></Notes><IconID>48</IconID>' + times(now, now) + '<IsExpanded>True</IsExpanded>');
      db.entries.filter((e) => e.category === cat).forEach((e) => {
        out.push('<Entry><UUID>' + e.uuid + '</UUID><IconID>0</IconID>' + times(e.created || now, e.modified || now));
        out.push(str('Title', e.title));
        out.push(str('UserName', e.username));
        out.push(str('Password', e.password, true));
        out.push(str('URL', e.url));
        out.push(str('Notes', e.notes));
        if (e.email) out.push(str('Email', e.email));
        if (e.pin) out.push(str('PIN', e.pin, true));
        (e.extra || []).forEach((x) => out.push(str(x.key, x.value, x.protected)));
        out.push('<AutoType><Enabled>True</Enabled><DataTransferObfuscation>0</DataTransferObfuscation></AutoType><History></History></Entry>');
      });
      out.push('</Group>');
    });
    out.push('</Group><DeletedObjects></DeletedObjects></Root></KeePassFile>');
    return out.join('');
  }

  /** Salva l'archivio. kdf e transformed vengono da open() o da createKey(). */
  async function save(db, kdf, transformed) {
    const masterSeed = random(32);
    const iv = random(16);
    const kdfDict = writeVarDict([
      [0x42, '$UUID', unhex(kdf.uuid)],
      [0x05, 'I', kdf.iterations],
      [0x05, 'M', kdf.memoryKiB * 1024],
      [0x04, 'P', kdf.parallelism],
      [0x42, 'S', kdf.salt],
      [0x04, 'V', 0x13]
    ]);
    const field = (id, data) => concat([new Uint8Array([id]), i32(data.length), data]);
    const header = concat([
      u32(SIG1), u32(SIG2), u32(0x00040000),
      field(2, unhex(UUID.AES256)),
      field(3, u32(0)),
      field(4, masterSeed),
      field(7, iv),
      field(11, kdfDict),
      field(0, new Uint8Array([13, 10, 13, 10]))
    ]);
    const keys = await keysFrom(masterSeed, transformed);
    const headerHmac = await hmac256(await blockHmacKey(keys.hmacBase, 'header'), header);

    const streamKey = random(64);
    const sk = await sha512(streamKey);
    const inner = new C.ChaCha20(sk.subarray(0, 32), sk.subarray(32, 44), 0);
    const xml = enc.encode(buildXml(db, inner));
    const innerHeader = concat([field(1, u32(3)), field(2, streamKey), field(0, new Uint8Array(0))]);
    const plain = concat([innerHeader, xml]);
    const k = await subtle.importKey('raw', keys.cipherKey, 'AES-CBC', false, ['encrypt']);
    const encrypted = new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv: iv }, k, plain));

    const blocks = [];
    const BLOCK = 1024 * 1024;
    let index = 0;
    for (let o = 0; o < encrypted.length; o += BLOCK, index++) {
      const data = encrypted.subarray(o, Math.min(o + BLOCK, encrypted.length));
      const mac = await hmac256(await blockHmacKey(keys.hmacBase, index), concat([u64(index), i32(data.length), data]));
      blocks.push(mac, i32(data.length), data);
    }
    const endMac = await hmac256(await blockHmacKey(keys.hmacBase, index), concat([u64(index), i32(0)]));
    blocks.push(endMac, i32(0));
    return concat([header, await sha256(header), headerHmac].concat(blocks));
  }

  /** Nuova chiave (nuovo sale) per una password: usata alla creazione e al cambio password. */
  async function createKey(password, kdfOptions, onProgress) {
    const o = Object.assign({}, DEFAULT_KDF, kdfOptions || {});
    const kdf = { uuid: o.type === 'd' ? UUID.ARGON2D : UUID.ARGON2ID, salt: random(32), memoryKiB: o.memoryKiB, iterations: o.iterations, parallelism: o.parallelism };
    const transformed = await transformKey(password, kdf, onProgress);
    return { kdf: kdf, transformed: transformed };
  }

  function emptyDb(categories) {
    return { meta: { name: 'Le mie password', generator: 'Le mie password', settings: {} }, categories: categories.slice(), entries: [] };
  }

  root.KDBX = { open, save, createKey, emptyDb, newUuid, setArgon2Runner, KdbxError, DEFAULT_KDF, _buildXml: buildXml };
})(typeof self !== 'undefined' ? self : this);
