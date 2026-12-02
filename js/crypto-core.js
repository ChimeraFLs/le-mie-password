/*
 * Le mie password - primitive crittografiche standard
 *   - BLAKE2b (RFC 7693)
 *   - Argon2d / Argon2id versione 1.3 (RFC 9106)
 *   - ChaCha20 (RFC 8439)
 * Le funzioni AES, SHA-256, SHA-512 e HMAC arrivano invece dal browser (WebCrypto).
 * Questo file funziona nel browser, in un Web Worker e in Node (per i test).
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- BLAKE2b
  const B2B_IV32 = new Uint32Array([
    0xF3BCC908, 0x6A09E667, 0x84CAA73B, 0xBB67AE85, 0xFE94F82B, 0x3C6EF372, 0x5F1D36F1, 0xA54FF53A,
    0xADE682D1, 0x510E527F, 0x2B3E6C1F, 0x9B05688C, 0xFB41BD6B, 0x1F83D9AB, 0x137E2179, 0x5BE0CD19
  ]);
  const SIGMA = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3,
    11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4,
    7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8,
    9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13,
    2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9,
    12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11,
    13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10,
    6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5,
    10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0,
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3
  ];
  const SIGMA2 = new Uint8Array(SIGMA.map((x) => x * 2));
  const bv = new Uint32Array(32);
  const bm = new Uint32Array(32);

  function add64aa(v, a, b) {
    const o0 = v[a] + v[b];
    let o1 = v[a + 1] + v[b + 1];
    if (o0 >= 0x100000000) o1++;
    v[a] = o0; v[a + 1] = o1;
  }
  function add64ac(v, a, b0, b1) {
    const o0 = v[a] + b0;
    let o1 = v[a + 1] + b1;
    if (o0 >= 0x100000000) o1++;
    v[a] = o0; v[a + 1] = o1;
  }
  function b2bG(a, b, c, d, ix, iy) {
    const v = bv;
    const x0 = bm[ix], x1 = bm[ix + 1], y0 = bm[iy], y1 = bm[iy + 1];
    add64aa(v, a, b); add64ac(v, a, x0, x1);
    let xor0 = v[d] ^ v[a], xor1 = v[d + 1] ^ v[a + 1];
    v[d] = xor1; v[d + 1] = xor0;
    add64aa(v, c, d);
    xor0 = v[b] ^ v[c]; xor1 = v[b + 1] ^ v[c + 1];
    v[b] = (xor0 >>> 24) ^ (xor1 << 8); v[b + 1] = (xor1 >>> 24) ^ (xor0 << 8);
    add64aa(v, a, b); add64ac(v, a, y0, y1);
    xor0 = v[d] ^ v[a]; xor1 = v[d + 1] ^ v[a + 1];
    v[d] = (xor0 >>> 16) ^ (xor1 << 16); v[d + 1] = (xor1 >>> 16) ^ (xor0 << 16);
    add64aa(v, c, d);
    xor0 = v[b] ^ v[c]; xor1 = v[b + 1] ^ v[c + 1];
    v[b] = (xor1 >>> 31) ^ (xor0 << 1); v[b + 1] = (xor0 >>> 31) ^ (xor1 << 1);
  }
  function b2bCompress(ctx, last) {
    for (let i = 0; i < 16; i++) { bv[i] = ctx.h[i]; bv[i + 16] = B2B_IV32[i]; }
    bv[24] ^= ctx.t >>> 0;
    bv[25] ^= Math.floor(ctx.t / 0x100000000);
    if (last) { bv[28] = ~bv[28]; bv[29] = ~bv[29]; }
    const b = ctx.b;
    for (let i = 0; i < 32; i++) {
      const j = 4 * i;
      bm[i] = b[j] ^ (b[j + 1] << 8) ^ (b[j + 2] << 16) ^ (b[j + 3] << 24);
    }
    for (let i = 0; i < 12; i++) {
      const s = i * 16;
      b2bG(0, 8, 16, 24, SIGMA2[s], SIGMA2[s + 1]);
      b2bG(2, 10, 18, 26, SIGMA2[s + 2], SIGMA2[s + 3]);
      b2bG(4, 12, 20, 28, SIGMA2[s + 4], SIGMA2[s + 5]);
      b2bG(6, 14, 22, 30, SIGMA2[s + 6], SIGMA2[s + 7]);
      b2bG(0, 10, 20, 30, SIGMA2[s + 8], SIGMA2[s + 9]);
      b2bG(2, 12, 22, 24, SIGMA2[s + 10], SIGMA2[s + 11]);
      b2bG(4, 14, 16, 26, SIGMA2[s + 12], SIGMA2[s + 13]);
      b2bG(6, 8, 18, 28, SIGMA2[s + 14], SIGMA2[s + 15]);
    }
    for (let i = 0; i < 16; i++) ctx.h[i] = ctx.h[i] ^ bv[i] ^ bv[i + 16];
  }
  function blake2bInit(outlen, key) {
    if (!(outlen > 0 && outlen <= 64)) throw new Error('BLAKE2b: lunghezza non valida');
    const ctx = { b: new Uint8Array(128), h: new Uint32Array(16), t: 0, c: 0, outlen: outlen };
    for (let i = 0; i < 16; i++) ctx.h[i] = B2B_IV32[i];
    const keylen = key ? key.length : 0;
    ctx.h[0] ^= 0x01010000 ^ (keylen << 8) ^ outlen;
    if (keylen) { blake2bUpdate(ctx, key); ctx.c = 128; }
    return ctx;
  }
  function blake2bUpdate(ctx, input) {
    for (let i = 0; i < input.length; i++) {
      if (ctx.c === 128) { ctx.t += ctx.c; b2bCompress(ctx, false); ctx.c = 0; }
      ctx.b[ctx.c++] = input[i];
    }
  }
  function blake2bFinal(ctx) {
    ctx.t += ctx.c;
    while (ctx.c < 128) ctx.b[ctx.c++] = 0;
    b2bCompress(ctx, true);
    const out = new Uint8Array(ctx.outlen);
    for (let i = 0; i < ctx.outlen; i++) out[i] = ctx.h[i >> 2] >>> (8 * (i & 3));
    return out;
  }
  function blake2b(input, outlen, key) {
    const ctx = blake2bInit(outlen || 64, key);
    blake2bUpdate(ctx, input);
    return blake2bFinal(ctx);
  }

  // ---------------------------------------------------------------- Argon2
  function le32(n) { return new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]); }

  // H' (funzione di hash a lunghezza variabile di Argon2)
  function hPrime(input, outlen) {
    if (outlen <= 64) {
      const ctx = blake2bInit(outlen);
      blake2bUpdate(ctx, le32(outlen)); blake2bUpdate(ctx, input);
      return blake2bFinal(ctx);
    }
    const out = new Uint8Array(outlen);
    const r = Math.ceil(outlen / 32) - 2;
    let ctx = blake2bInit(64);
    blake2bUpdate(ctx, le32(outlen)); blake2bUpdate(ctx, input);
    let v = blake2bFinal(ctx);
    out.set(v.subarray(0, 32), 0);
    let pos = 32;
    for (let i = 2; i <= r; i++) {
      v = blake2b(v, 64);
      out.set(v.subarray(0, 32), pos); pos += 32;
    }
    v = blake2b(v, outlen - 32 * r);
    out.set(v, pos);
    return out;
  }

  // BlaMka: v[a] = v[a] + v[b] + 2 * lo32(v[a]) * lo32(v[b])  (indici in parole da 32 bit)
  function fBlaMka(v, a, b) {
    const al = v[a], bl = v[b];
    const a0 = al & 0xffff, a1 = al >>> 16, b0 = bl & 0xffff, b1 = bl >>> 16;
    const p00 = a0 * b0, p01 = a0 * b1, p10 = a1 * b0, p11 = a1 * b1;
    const mid = (p00 >>> 16) + (p01 & 0xffff) + (p10 & 0xffff);
    let plo = (((mid & 0xffff) << 16) | (p00 & 0xffff)) >>> 0;
    let phi = (p11 + (p01 >>> 16) + (p10 >>> 16) + (mid >>> 16)) >>> 0;
    phi = ((phi << 1) | (plo >>> 31)) >>> 0;
    plo = (plo << 1) >>> 0;
    const lo1 = al + bl;
    let hi = v[a + 1] + v[b + 1] + (lo1 > 0xffffffff ? 1 : 0);
    const lo2 = (lo1 >>> 0) + plo;
    hi = hi + phi + (lo2 > 0xffffffff ? 1 : 0);
    v[a] = lo2; v[a + 1] = hi;
  }
  function gb(v, a, b, c, d) {
    let xl, xh;
    fBlaMka(v, a, b);
    xl = v[d] ^ v[a]; xh = v[d + 1] ^ v[a + 1];
    v[d] = xh; v[d + 1] = xl;                                   // rotr 32
    fBlaMka(v, c, d);
    xl = v[b] ^ v[c]; xh = v[b + 1] ^ v[c + 1];
    v[b] = (xl >>> 24) | (xh << 8); v[b + 1] = (xh >>> 24) | (xl << 8);   // rotr 24
    fBlaMka(v, a, b);
    xl = v[d] ^ v[a]; xh = v[d + 1] ^ v[a + 1];
    v[d] = (xl >>> 16) | (xh << 16); v[d + 1] = (xh >>> 16) | (xl << 16); // rotr 16
    fBlaMka(v, c, d);
    xl = v[b] ^ v[c]; xh = v[b + 1] ^ v[c + 1];
    v[b] = (xl << 1) | (xh >>> 31); v[b + 1] = (xh << 1) | (xl >>> 31);   // rotr 63
  }
  // P sulle 16 parole da 64 bit indicate da idx (indici in parole da 32 bit)
  function permute(v, i0, i1, i2, i3, i4, i5, i6, i7, i8, i9, i10, i11, i12, i13, i14, i15) {
    gb(v, i0, i4, i8, i12); gb(v, i1, i5, i9, i13); gb(v, i2, i6, i10, i14); gb(v, i3, i7, i11, i15);
    gb(v, i0, i5, i10, i15); gb(v, i1, i6, i11, i12); gb(v, i2, i7, i8, i13); gb(v, i3, i4, i9, i14);
  }
  const gR = new Uint32Array(256);
  const gZ = new Uint32Array(256);
  // out[oo..] (=|^=) G(X[xo..], Y[yo..])
  function compressG(X, xo, Y, yo, out, oo, withXor) {
    for (let k = 0; k < 256; k++) { const r = X[xo + k] ^ Y[yo + k]; gR[k] = r; gZ[k] = r; }
    const z = gZ;
    for (let i = 0; i < 8; i++) {          // righe: 16 parole consecutive
      const b = 32 * i;
      permute(z, b, b + 2, b + 4, b + 6, b + 8, b + 10, b + 12, b + 14,
        b + 16, b + 18, b + 20, b + 22, b + 24, b + 26, b + 28, b + 30);
    }
    for (let i = 0; i < 8; i++) {          // colonne: coppie di parole 2i,2i+1 di ogni riga
      const b = 4 * i;
      permute(z, b, b + 2, b + 32, b + 34, b + 64, b + 66, b + 96, b + 98,
        b + 128, b + 130, b + 160, b + 162, b + 192, b + 194, b + 224, b + 226);
    }
    if (withXor) { for (let k = 0; k < 256; k++) out[oo + k] ^= z[k] ^ gR[k]; }
    else { for (let k = 0; k < 256; k++) out[oo + k] = z[k] ^ gR[k]; }
  }

  function bytesToWords(bytes, words, off) {
    for (let i = 0; i < 256; i++) {
      const j = 4 * i;
      words[off + i] = bytes[j] | (bytes[j + 1] << 8) | (bytes[j + 2] << 16) | (bytes[j + 3] << 24);
    }
  }

  /**
   * Argon2 v1.3.
   * opts: { password, salt, secret?, ad?, memoryKiB, iterations, parallelism, hashLength, type: 'd'|'id'|'i', onProgress? }
   */
  function argon2(opts) {
    const type = opts.type === 'd' ? 0 : opts.type === 'i' ? 1 : 2;
    const p = opts.parallelism >>> 0, t = opts.iterations >>> 0, T = opts.hashLength >>> 0;
    const P = opts.password, S = opts.salt;
    const K = opts.secret || new Uint8Array(0), X = opts.ad || new Uint8Array(0);
    if (p < 1 || t < 1 || T < 4) throw new Error('Argon2: parametri non validi');
    const mReq = opts.memoryKiB >>> 0;
    if (mReq < 8 * p) throw new Error('Argon2: memoria insufficiente');
    const mBlocks = 4 * p * Math.floor(mReq / (4 * p));
    const q = mBlocks / p;               // colonne per corsia
    const SL = q / 4;                    // lunghezza del segmento

    const h0ctx = blake2bInit(64);
    [le32(p), le32(T), le32(mReq), le32(t), le32(0x13), le32(type),
      le32(P.length), P, le32(S.length), S, le32(K.length), K, le32(X.length), X]
      .forEach((part) => blake2bUpdate(h0ctx, part));
    const H0 = blake2bFinal(h0ctx);

    const mem = new Uint32Array(mBlocks * 256);
    const seed = new Uint8Array(72);
    seed.set(H0, 0);
    for (let l = 0; l < p; l++) {
      seed.set(le32(l), 68);
      seed.set(le32(0), 64);
      bytesToWords(hPrime(seed, 1024), mem, (l * q) * 256);
      seed.set(le32(1), 64);
      bytesToWords(hPrime(seed, 1024), mem, (l * q + 1) * 256);
    }

    const zero = new Uint32Array(256);
    const input = new Uint32Array(256);
    const addr = new Uint32Array(256);
    const totalSegments = t * 4 * p;
    let doneSegments = 0;

    for (let r = 0; r < t; r++) {
      for (let s = 0; s < 4; s++) {
        for (let l = 0; l < p; l++) {
          const dataIndependent = type === 1 || (type === 2 && r === 0 && s < 2);
          if (dataIndependent) {
            input.fill(0);
            input[0] = r; input[2] = l; input[4] = s; input[6] = mBlocks; input[8] = t; input[10] = type;
          }
          let start = 0;
          if (r === 0 && s === 0) {
            start = 2;
            if (dataIndependent) {
              input[12]++;
              compressG(zero, 0, input, 0, addr, 0, false);
              compressG(zero, 0, addr, 0, addr, 0, false);
            }
          }
          let curr = l * q + s * SL + start;
          let prev = (curr % q === 0) ? curr + q - 1 : curr - 1;
          for (let i = start; i < SL; i++, curr++, prev++) {
            if (curr % q === 1) prev = curr - 1;
            let j1, j2;
            if (dataIndependent) {
              if (i % 128 === 0) {
                input[12]++;
                compressG(zero, 0, input, 0, addr, 0, false);
                compressG(zero, 0, addr, 0, addr, 0, false);
              }
              j1 = addr[2 * (i % 128)]; j2 = addr[2 * (i % 128) + 1];
            } else {
              j1 = mem[prev * 256]; j2 = mem[prev * 256 + 1];
            }
            let refLane = j2 % p;
            if (r === 0 && s === 0) refLane = l;
            const sameLane = refLane === l;
            let area;
            if (r === 0) {
              if (s === 0) area = i - 1;
              else area = sameLane ? s * SL + i - 1 : s * SL + (i === 0 ? -1 : 0);
            } else {
              area = sameLane ? q - SL + i - 1 : q - SL + (i === 0 ? -1 : 0);
            }
            // x = (j1 * j1) >> 32 ; y = (area * x) >> 32
            const a0 = j1 & 0xffff, a1 = j1 >>> 16;
            const low = a0 * a0 + 2 * a0 * a1 * 65536;        // < 2^50: esatto
            const xx = (a1 * a1 + Math.floor(low / 4294967296)) >>> 0;
            const y = Math.floor(area * xx / 4294967296);
            const rel = area - 1 - y;
            const startPos = (r === 0 || s === 3) ? 0 : (s + 1) * SL;
            const refIndex = refLane * q + ((startPos + rel) % q);
            compressG(mem, prev * 256, mem, refIndex * 256, mem, curr * 256, r > 0);
          }
          doneSegments++;
          if (opts.onProgress) opts.onProgress(doneSegments / totalSegments);
        }
      }
    }
    const C = new Uint32Array(256);
    for (let l = 0; l < p; l++) {
      const off = (l * q + q - 1) * 256;
      for (let k = 0; k < 256; k++) C[k] ^= mem[off + k];
    }
    const cb = new Uint8Array(1024);
    for (let k = 0; k < 256; k++) {
      cb[4 * k] = C[k] & 0xff; cb[4 * k + 1] = (C[k] >>> 8) & 0xff;
      cb[4 * k + 2] = (C[k] >>> 16) & 0xff; cb[4 * k + 3] = (C[k] >>> 24) & 0xff;
    }
    mem.fill(0);
    return hPrime(cb, T);
  }

  // ---------------------------------------------------------------- ChaCha20 (RFC 8439)
  function rotl(x, n) { return (x << n) | (x >>> (32 - n)); }
  function chachaBlock(state, out) {
    const x = new Uint32Array(state);
    for (let i = 0; i < 10; i++) {
      qr(x, 0, 4, 8, 12); qr(x, 1, 5, 9, 13); qr(x, 2, 6, 10, 14); qr(x, 3, 7, 11, 15);
      qr(x, 0, 5, 10, 15); qr(x, 1, 6, 11, 12); qr(x, 2, 7, 8, 13); qr(x, 3, 4, 9, 14);
    }
    for (let i = 0; i < 16; i++) {
      const w = (x[i] + state[i]) >>> 0;
      out[4 * i] = w & 0xff; out[4 * i + 1] = (w >>> 8) & 0xff;
      out[4 * i + 2] = (w >>> 16) & 0xff; out[4 * i + 3] = (w >>> 24) & 0xff;
    }
  }
  function qr(x, a, b, c, d) {
    x[a] = x[a] + x[b]; x[d] = rotl(x[d] ^ x[a], 16);
    x[c] = x[c] + x[d]; x[b] = rotl(x[b] ^ x[c], 12);
    x[a] = x[a] + x[b]; x[d] = rotl(x[d] ^ x[a], 8);
    x[c] = x[c] + x[d]; x[b] = rotl(x[b] ^ x[c], 7);
  }
  function rd32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  /** Flusso ChaCha20: chiave 32 byte, nonce 12 byte, contatore iniziale (di solito 0). */
  function ChaCha20(key, nonce, counter) {
    if (key.length !== 32 || nonce.length !== 12) throw new Error('ChaCha20: chiave o nonce non validi');
    this.state = new Uint32Array(16);
    this.state[0] = 0x61707865; this.state[1] = 0x3320646e; this.state[2] = 0x79622d32; this.state[3] = 0x6b206574;
    for (let i = 0; i < 8; i++) this.state[4 + i] = rd32(key, 4 * i);
    this.state[12] = counter || 0;
    for (let i = 0; i < 3; i++) this.state[13 + i] = rd32(nonce, 4 * i);
    this.block = new Uint8Array(64);
    this.pos = 64;
  }
  ChaCha20.prototype.xor = function (data) {
    const out = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) {
      if (this.pos === 64) {
        chachaBlock(this.state, this.block);
        this.state[12] = (this.state[12] + 1) >>> 0;
        this.pos = 0;
      }
      out[i] = data[i] ^ this.block[this.pos++];
    }
    return out;
  };

  const api = { blake2b: blake2b, argon2: argon2, ChaCha20: ChaCha20 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LMPCrypto = api;
})(typeof self !== 'undefined' ? self : this);
