/* Backup cifrado (AES-GCM, chave por PBKDF2-SHA-256 com 210 mil iterações). A restauração valida tudo antes de gravar. */
(function (g) {
  'use strict';
  const ITER = 210000, NAO = 'Este arquivo não é um backup do LME Pronto.';
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  async function chave(senha, sal) {
    const base = await g.crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
    return g.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function exportar(chaves, senha, st = g.localStorage) {
    const dados = {}; for (const k of chaves) { const v = st.getItem(k); if (v != null) dados[k] = JSON.parse(v); }
    const sal = g.crypto.getRandomValues(new Uint8Array(16)), iv = g.crypto.getRandomValues(new Uint8Array(12));
    const c = await g.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(senha, sal), new TextEncoder().encode(JSON.stringify(dados)));
    return new TextEncoder().encode(JSON.stringify({ v: 1, app: 'lme-pronto', sal: b64(sal), iv: b64(iv), dados: b64(new Uint8Array(c)) }));
  }
  const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
  function valido(d) {
    if (!objeto(d)) return false;
    for (const [k, v] of Object.entries(d)) if (/\.(guias|modelosLme)\./.test(k) ? !Array.isArray(v) : !/\.rascunho\./.test(k) && !objeto(v)) return false;
    return (d['lme.guias.v2'] || []).every(x => objeto(x) && objeto(x.snap) && Array.isArray(x.snap.meds) && objeto(x.snap.paciente));
  }
  async function restaurar(chaves, bytes, senha, st = g.localStorage) {
    let env; try { env = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { throw new Error(NAO); }
    if (!env || env.app !== 'lme-pronto' || env.v !== 1) throw new Error(NAO);
    let d;
    try { d = JSON.parse(new TextDecoder().decode(await g.crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(env.iv) }, await chave(senha, deB64(env.sal)), deB64(env.dados)))); }
    catch (e) { throw new Error('Senha incorreta. Nenhum dado foi alterado.'); }
    if (!valido(d)) throw new Error(NAO);
    const antes = chaves.map(k => [k, st.getItem(k)]), por = (k, v) => (v == null ? st.removeItem(k) : st.setItem(k, v));
    try { for (const k of chaves) por(k, k in d ? JSON.stringify(d[k]) : null); }
    catch (e) { for (const [k] of antes) st.removeItem(k); for (const [k, v] of antes) por(k, v); throw new Error('O armazenamento do aparelho está cheio. Nenhum dado foi alterado.'); }
    return { guias: (d['lme.guias.v2'] || []).length, pacientes: Object.keys(d['lme.pacientes.v2'] || {}).length };
  }
  const M = { exportar, restaurar };
  if (typeof module === 'object' && module.exports) module.exports = M; else g.LMEBackup = M;
})(typeof window !== 'undefined' ? window : globalThis);
