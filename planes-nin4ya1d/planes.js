/* Página de planes sin enlazar: links de WhatsApp e Instagram, y la calculadora del combo.
   Los precios están en los data-precio de index.html. */
(function () {
  'use strict';

  const WHATSAPP = '5493755667130';   // el mismo de CONFIG en ../app.js
  const INSTAGRAM = 'teko.software';
  const DESCUENTO_COMBO = 0.15;       // con web + panel + bot

  const waLink = function (texto) { return 'https://wa.me/' + WHATSAPP + (texto ? '?text=' + encodeURIComponent(texto) : ''); };
  const plata = function (n) { return '$' + Math.round(n).toLocaleString('es-AR'); };

  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = waLink(a.dataset.wa);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  document.querySelectorAll('[data-ig]').forEach(function (a) {
    a.href = 'https://instagram.com/' + INSTAGRAM;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  const form = document.getElementById('combo-form');
  if (!form) return;
  const boton = document.getElementById('combo-wa');
  boton.target = '_blank';
  boton.rel = 'noopener';

  function calcular() {
    const web = form.querySelector('input[name="web"]:checked');
    const panel = form.elements.panel, bot = form.elements.bot;
    const elegidos = [web].concat([panel, bot].filter(function (i) { return i.checked; }));
    const suma = elegidos.reduce(function (t, i) { return t + Number(i.dataset.precio); }, 0);
    const combo = panel.checked && bot.checked;
    const total = combo ? suma * (1 - DESCUENTO_COMBO) : suma;

    document.getElementById('combo-lineas').innerHTML = elegidos.map(function (i) {
      return '<li><span>' + i.dataset.nombre + '</span><span>' + plata(Number(i.dataset.precio)) + '</span></li>';
    }).join('');
    document.getElementById('combo-desc').innerHTML = combo
      ? '<span>Descuento combo (15%)</span><span>−' + plata(suma - total) + '</span>' : '';
    document.getElementById('combo-antes').textContent = combo ? plata(suma) : '';
    document.getElementById('combo-total').textContent = plata(total);

    const nota = document.getElementById('combo-nota');
    if (combo) nota.textContent = 'Te ahorrás ' + plata(suma - total) + ' por mes.';
    else if (panel.checked || bot.checked) nota.textContent = 'Sumá ' + (panel.checked ? 'el bot' : 'el panel') + ' y tenés 15% de descuento en todo.';
    else nota.textContent = 'Sumá el panel y el bot y tenés 15% de descuento en todo.';

    const nombres = elegidos.map(function (i) { return i.dataset.nombre; }).join(' + ');
    boton.href = waLink('Hola, vi los planes y me interesa: ' + nombres + ' (' + plata(total) + ' por mes' + (combo ? ', con el 15% del combo' : '') + ').');
  }

  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  calcular();
})();
