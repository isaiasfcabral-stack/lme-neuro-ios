/* Recursos do iPhone: trava com Face ID e pedido de avaliação. No navegador, tudo aqui é ignorado. */
(function (g) {
  'use strict';
  const plug = n => { const C = g.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins[n]) || null; };
  let disp = false, nome = 'Face ID', autenticando = false, fimAut = 0, tela = null, ligada = () => false;
  async function preparar() {
    const p = plug('NativeBiometric'); if (!p) return;
    try { const e = await p.isAvailable({ useFallback: true }); disp = !!(e && (e.isAvailable || e.deviceIsSecure)); nome = e.biometryType === 1 ? 'Touch ID' : e.biometryType === 2 ? 'Face ID' : 'código do aparelho'; } catch (e) { disp = false; }
  }
  async function autenticar() {
    const p = plug('NativeBiometric'); if (!p) return true;
    autenticando = true;
    try { await p.verifyIdentity({ reason: 'Desbloquear o LME Pronto', useFallback: true, fallbackTitle: 'Usar código' }); return true; }
    catch (e) { return false; } finally { autenticando = false; fimAut = Date.now(); }
  }
  async function desbloquear() { if (!tela || autenticando) return; if (await autenticar()) { if (tela) tela.remove(); tela = null; } }
  function bloquear() {
    if (tela || !disp || !ligada()) return;
    tela = document.createElement('div'); tela.className = 'trava'; tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true');
    tela.innerHTML = '<h2>LME Pronto está bloqueado</h2><p class="pequeno">Os dados dos pacientes ficam protegidos neste aparelho.</p>';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'botao'; b.textContent = 'Desbloquear com ' + nome; b.onclick = desbloquear;
    tela.append(b); document.body.append(tela); setTimeout(desbloquear, 300);
  }
  async function iniciarTrava(estaLigada) {
    ligada = estaLigada; await preparar(); bloquear();
    const A = plug('App');
    if (A && A.addListener) A.addListener('appStateChange', ({ isActive }) => {
      // A própria janela do Face ID deixa o app inativo por um instante: ignorar esses eventos.
      if (autenticando || Date.now() - fimAut < 1500) return;
      if (!isActive) bloquear(); else if (tela) desbloquear();
    });
  }
  /* O iOS limita quantas vezes a janela aparece por ano; o app só pede depois de um resultado útil. */
  const devePedir = n => [3, 15, 40].includes(n);
  async function pedirAvaliacao(n) { const p = plug('InAppReview'); if (!p || !devePedir(n)) return false; try { await p.requestReview(); return true; } catch (e) { return false; } }
  const APPS = [
    ['SIGTAP: Procedimentos SUS', 'Procedimentos, CID e compatibilidades, sem internet.', 'https://apps.apple.com/br/app/sigtap-procedimentos-sus/id6769912449'],
    ['Guia TISS e OPME: Neuro', 'Guias, materiais e recurso de glosa.', 'https://apps.apple.com/br/app/guia-tiss-e-opme-neuro/id6770237040'],
    ['Protocolo ME', 'Determinação de morte encefálica passo a passo.', 'https://apps.apple.com/br/app/protocolo-me/id6818590849'],
    ['Ver todos os apps', 'Página do desenvolvedor na App Store.', 'https://apps.apple.com/br/developer/isaias-fiuza-cabral/id1896699635']
  ];
  const M = { iniciarTrava, autenticar, temTrava: () => disp, nomeTrava: () => nome, devePedir, pedirAvaliacao, APPS, notificacoes: () => !!plug('LocalNotifications') };
  if (typeof module === 'object' && module.exports) module.exports = M; else g.LMENativo = M;
})(typeof window !== 'undefined' ? window : globalThis);
