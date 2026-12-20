/* ============================================================
   Clics: cuenta cuántas veces se toca cada botón (WhatsApp, "Pedir el precio",
   Instagram, mail y los ejemplos). Se ven en el panel de teko (/panel/teko del bot).
   No manda nada de la persona: solo el nombre del botón. Sin cookies.
   El nombre sale de data-clic; si un botón no lo tiene, se adivina por su tipo.
   Si agregan un data-clic nuevo, súmenlo también a BOTONES en src/clics.js del bot
   (si no, el bot lo descarta).
   ============================================================ */
(() => {
  if (location.hostname !== 'teko-software.pages.dev' || !navigator.sendBeacon) return; // solo la web publicada
  const URL_CLIC = 'https://teko-bot-whatsapp.tekosoftware.workers.dev/clic?web=teko&b=';
  const EJEMPLOS = {
    'flora-y-miga': 'ejemplo-flora',
    'miniburg-obera': 'ejemplo-miniburg',
    'coffee-break-obera': 'ejemplo-coffeebreak',
    'golos-obera': 'ejemplo-golos',
    'bulonera-davis': 'ejemplo-davis',
  };
  const nombre = a => {
    if (a.dataset.clic) return a.dataset.clic;
    if (a.hasAttribute('data-wa') || a.href.startsWith('https://wa.me/')) return 'whatsapp-otro';
    if (a.hasAttribute('data-ig')) return 'instagram';
    if (a.hasAttribute('data-tt')) return 'tiktok';
    if (a.hasAttribute('data-mail')) return 'mail';
    const m = a.href.match(/^https:\/\/([a-z0-9-]+)\.pages\.dev/);
    if (m && m[1] !== 'teko-software') return EJEMPLOS[m[1]] || 'ejemplo-otro';
    return null;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    const b = a && nombre(a);
    if (b) try { navigator.sendBeacon(URL_CLIC + encodeURIComponent(b)); } catch { /* si falla, no pasa nada */ }
  }, { capture: true });
})();
