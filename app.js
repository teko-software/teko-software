/* ==========================================================
   teko software · sitio web
   Todo lo que se edita seguido está en CONFIG y PROYECTOS.
   ========================================================== */
const CONFIG = {
  // Número de WhatsApp con código de país, sin + ni espacios.
  whatsapp: '5493755667130',
  instagram: 'teko.software',
  tiktok: 'teko.software',
  email: 'tekosoftware@gmail.com',
};

// Las capturas completas están cortadas en partes (assets/img/full/<id>-<vista>-N.webp)
// porque los navegadores no muestran bien imágenes muy altas.
// Al rehacer capturas, cambiá CAPTURAS_V para que los celulares no muestren las viejas.
const CAPTURAS_V = '20261214';
const PROYECTOS = [
  {
    id: 'coffeebreak',
    nombre: 'Coffee Break',
    rubro: 'Cafetería & confitería',
    estado: 'Propuesta para el local',
    resumen: 'Web completa con carta por categorías y buscador, combos, cumpleaños, estado abierto o cerrado y pedido directo por WhatsApp.',
    detalle: 'Una web cálida como el local: portada con fotos propias, menú por categorías con buscador, combos, “Sorpresa Break”, reservas de cumpleaños y un horario que avisa solo si está abierto o cerrado. El carrito arma el pedido y lo manda por WhatsApp.',
    tags: ['Web del negocio', 'Carta digital', 'Carrito', 'WhatsApp', 'Reservas'],
    plan: 'Web del negocio',
    partes: { desktop: 7, mobile: 9 },
    url: 'https://coffee-break-obera.pages.dev',
  },
  {
    id: 'miniburg',
    nombre: 'MiniBURG',
    rubro: 'Hamburguesería',
    estado: 'Propuesta para el local',
    resumen: 'Página a medida con armador de packs, combos, carrito y pedido por WhatsApp, con toda la fuerza de la marca.',
    detalle: 'Identidad fuerte, colores de la marca y fotos de producto en primer plano. Incluye las minis, combos y un armador de packs que calcula el precio solo. El pedido llega al WhatsApp del local ordenado y con el total.',
    tags: ['Diseño a medida', 'Armador de packs', 'Carrito', 'WhatsApp'],
    plan: 'Carta + Pedidos',
    partes: { desktop: 3, mobile: 5 },
    url: 'https://miniburg-obera.pages.dev',
  },
  {
    id: 'golos',
    nombre: 'Golos',
    rubro: 'Heladería · Helado soft',
    estado: 'Propuesta para el local',
    resumen: 'Carta divertida con buscador, una ruleta que elige el helado por vos, carrito y pedido para retirar por WhatsApp.',
    detalle: 'Celeste, blanco y chispitas de colores, como la marca. Tiene la carta completa con buscador, una ruleta para los indecisos, el Golos Mix y el horario que avisa si está abierto. El pedido se arma en la web y llega por WhatsApp para retirar.',
    tags: ['Carta digital', 'Ruleta', 'Carrito', 'WhatsApp'],
    plan: 'Carta + Pedidos',
    partes: { desktop: 4, mobile: 5 },
    url: 'https://golos-obera.pages.dev',
  },
];

const DEMO_MENU = [
  { id: 'clasica', nombre: 'Mini Clásica', precio: 3500, icono: 'f-burger' },
  { id: 'bacon', nombre: 'Mini Bacon', precio: 4200, icono: 'f-bacon' },
  { id: 'combo', nombre: 'Combo x3 + papas', precio: 9800, icono: 'f-fries' },
  { id: 'veggie', nombre: 'Mini Veggie', precio: 3800, icono: 'f-leaf' },
  { id: 'cheddar', nombre: 'Papas cheddar', precio: 4000, icono: 'f-cheese' },
  { id: 'gaseosa', nombre: 'Gaseosa 500 ml', precio: 1800, icono: 'f-soda' },
];

/* ---------- Utilidades ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const money = n => '$' + n.toLocaleString('es-AR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = text => (CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}` : 'https://wa.me/') + (text ? `?text=${encodeURIComponent(text)}` : '');
const parts = (p, v) => Array.from({ length: p.partes[v] }, (_, i) => `assets/img/full/${p.id}-${v}-${i}.webp?v=${CAPTURAS_V}`);

/* ---------- Enlaces de contacto ---------- */
function bindContactLinks(root = document) {
  $$('[data-wa]', root).forEach(a => {
    a.href = waLink(a.dataset.wa || 'Hola, quisiera hacer una consulta.');
    a.target = '_blank'; a.rel = 'noopener';
  });
  $$('[data-ig]', root).forEach(a => { a.href = `https://instagram.com/${CONFIG.instagram}`; a.target = '_blank'; a.rel = 'noopener'; });
  $$('[data-tt]', root).forEach(a => { a.href = `https://www.tiktok.com/@${CONFIG.tiktok}`; a.target = '_blank'; a.rel = 'noopener'; });
  $$('[data-mail]', root).forEach(a => { a.href = `mailto:${CONFIG.email}`; });
}
bindContactLinks();
$('#igLabel').textContent = '@' + CONFIG.instagram;
$('#mailLabel').textContent = CONFIG.email;
if (CONFIG.whatsapp) {
  const n = CONFIG.whatsapp.replace(/^549/, '');
  $('#waLabel').textContent = n.length === 10 ? `${n.slice(0, 4)} ${n.slice(4)}` : n;
}
$('#year').textContent = new Date().getFullYear();

/* ---------- Insignia de Netlify ----------
   En el plan gratuito, Netlify agrega "Powered by Netlify" abajo a la derecha (200×64 px).
   Cuando el sitio se ve desde netlify.app, el botón de WhatsApp sube para no quedar tapado. */
if (/\.netlify\.app$/.test(location.hostname)) document.documentElement.classList.add('has-badge');

/* ---------- Navegación ---------- */
const nav = $('#nav'), progress = $('#progress'), burger = $('#burger'), links = $('#navLinks');
function setMenu(open) {
  links.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  burger.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
}
burger.addEventListener('click', () => setMenu(!links.classList.contains('is-open')));
$$('a', links).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); closeModal(); } });

const navMap = new Map($$('a', links).map(a => [a.getAttribute('href').slice(1), a]));
const alias = { demo: 'proyectos', faq: 'nosotros' };
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    $$('a', links).forEach(a => a.classList.remove('is-active'));
    navMap.get(alias[en.target.id] || en.target.id)?.classList.add('is-active');
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

/* ---------- Scroll: barra de progreso, parallax suave y línea del proceso ---------- */
let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  nav.classList.toggle('is-scrolled', y > 20);
  progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  $$('.pfeat').forEach(card => {
    const r = card.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) card.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * 0.06).toFixed(1) + 'px');
  });
  const steps = $('#steps');
  if (steps) {
    const r = steps.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .7 - r.top) / (r.width > 700 ? r.height + 120 : r.height)));
    steps.style.setProperty('--p', (p * 100).toFixed(1) + '%');
    $$('.step', steps).forEach((s, i, all) => s.classList.toggle('is-on', p >= (i + .3) / all.length || s.getBoundingClientRect().top < innerHeight * .55));
  }
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

/* ---------- Títulos palabra por palabra ---------- */
$$('[data-split]').forEach(h => {
  let i = 0;
  const wrapWords = node => {
    [...node.childNodes].forEach(ch => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--wi', i++);
          w.append(s); frag.append(w);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1) wrapWords(ch);
    });
  };
  wrapWords(h);
});

/* ---------- Aparición al hacer scroll ---------- */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    io.unobserve(en.target);
    en.target.querySelectorAll?.('[data-count]').forEach(countUp);
  });
}, { threshold: .15, rootMargin: '0px 0px -50px 0px' });
function observeReveals(root = document) {
  $$('.reveal:not(.is-in), [data-split]:not(.is-in), .pfeat:not(.is-in)', root).forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.1 + 's');
    io.observe(el);
  });
}

/* ---------- Contadores ---------- */
function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = 1;
  const to = Number(el.dataset.count), dur = 1400, t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(to * e).toLocaleString('es-AR');
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Pantalla de carga: espera las fuentes y las imágenes de la portada (lo demás carga después) ---------- */
document.documentElement.classList.add('is-loading');
function startLoader() {
  const box = $('#loader'), bar = $('#loaderBar'), pct = $('#loaderPct');
  const imgs = $$('.nav img, .hero img');
  const tasks = imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
  if (document.fonts?.ready) tasks.push(document.fonts.ready);
  let done = 0, shown = 0;
  const total = tasks.length || 1;
  tasks.forEach(t => t.then(() => { done++; }));
  const t0 = performance.now();
  let finished = false;
  const finish = () => {
    if (finished) return; finished = true;
    bar.style.transform = 'scaleX(1)'; pct.textContent = '100%';
    setTimeout(() => {
      box.classList.add('is-done');
      document.documentElement.classList.remove('is-loading');
      document.body.classList.add('is-ready');
      setTimeout(() => $$('.hero__stats [data-count]').forEach(countUp), 900);
      setTimeout(() => box.remove(), 700);
    }, 120);
  };
  (function tick() {
    if (finished) return;
    const target = done / total;
    shown += (target - shown) * .3;
    bar.style.transform = `scaleX(${shown})`;
    pct.textContent = Math.round(shown * 100) + '%';
    const elapsed = performance.now() - t0;
    if ((done >= total && elapsed > 500 && shown > .95) || elapsed > 3000) finish();
    else requestAnimationFrame(tick);
  })();
}


/* ---------- Proyectos ---------- */
$('#projects').innerHTML = PROYECTOS.map((p, i) => `
  <article class="pfeat${i % 2 ? ' pfeat--rev' : ''}" data-id="${p.id}">
    <div class="pfeat__media" tabindex="0" role="button" aria-label="Recorrer ${esc(p.nombre)}">
      <div class="pfeat__desk"><div class="laptop__bar"><i></i><i></i><i></i><span>${esc(p.nombre)}</span></div><div class="scr"><img src="assets/img/full/${p.id}-desktop-0.webp?v=${CAPTURAS_V}" alt="" loading="lazy"></div></div>
      <div class="pfeat__mob"><div class="scr"><img src="assets/img/${p.id}-mobile-thumb.webp?v=${CAPTURAS_V}" alt="" loading="lazy"></div></div>
      <span class="pfeat__play">Ver sitio completo <svg><use href="#i-arrow"/></svg></span>
    </div>
    <div class="pfeat__body">
      <div class="pfeat__meta"><span>${esc(p.rubro)}</span><span class="pfeat__state">${esc(p.estado)}</span></div>
      <h3>${esc(p.nombre)}</h3>
      <p>${esc(p.resumen)}</p>
      <ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="pfeat__btns">
        <button class="btn btn--mint btn--sm" data-open="desktop"><svg><use href="#i-desk"/></svg>Ver en computadora</button>
        <button class="btn btn--ghost btn--sm" data-open="mobile"><svg><use href="#i-phone"/></svg>Ver en celular</button>
        ${p.url ? `<a class="btn btn--ghost btn--sm" href="${p.url}" target="_blank" rel="noopener">Visitar sitio <svg><use href="#i-ext"/></svg></a>` : ''}
      </div>
    </div>
  </article>`).join('');
$('#projects').addEventListener('click', e => {
  const card = e.target.closest('.pfeat'); if (!card) return;
  const b = e.target.closest('[data-open]');
  if (b) openModal(card.dataset.id, b.dataset.open);
  else if (e.target.closest('.pfeat__media')) openModal(card.dataset.id);
});
$('#projects').addEventListener('keydown', e => {
  const m = e.target.closest('.pfeat__media');
  if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openModal(m.closest('.pfeat').dataset.id); }
});

/* ---------- Visor de proyecto ---------- */
const modal = $('#modal');
let lastFocus = null, current = null;
function renderFrame(view) {
  const p = current, frame = $('#mFrame');
  $$('#mSeg button').forEach(b => { const on = b.dataset.view === view; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
  const imgs = parts(p, view).map((src, i) => `<img src="${src}" alt="${i ? '' : `Página completa de ${esc(p.nombre)}`}" ${i > 1 ? 'loading="lazy"' : ''} draggable="false">`).join('');
  frame.innerHTML = view === 'desktop'
    ? `<div class="mf-desk"><div class="laptop__bar"><i></i><i></i><i></i><span>${esc(p.nombre)}</span></div><div class="mf-scroll" tabindex="0" aria-label="Página completa, deslizá para recorrerla">${imgs}</div></div>`
    : `<div class="mf-mob"><div class="mf-scroll" tabindex="0" aria-label="Página completa, deslizá para recorrerla">${imgs}</div></div>`;
  dragScroll($('.mf-scroll', frame));
}
// Con el mouse también se puede arrastrar la pantalla para recorrerla
function dragScroll(el) {
  let down = false, y0 = 0, s0 = 0;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; y0 = e.clientY; s0 = el.scrollTop; el.classList.add('is-drag'); el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => { if (down) el.scrollTop = s0 - (e.clientY - y0) * 1.6; });
  const up = () => { down = false; el.classList.remove('is-drag'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function openModal(id, view) {
  current = PROYECTOS.find(p => p.id === id); if (!current) return;
  const p = current;
  lastFocus = document.activeElement;
  $('#mKicker').textContent = `${p.rubro} · ${p.estado}`;
  $('#mTitle').textContent = p.nombre;
  $('#mDesc').textContent = p.detalle;
  $('#mTags').innerHTML = p.tags.map(t => `<li>${esc(t)}</li>`).join('');
  $('#mCtas').innerHTML =
    (p.url ? `<a class="btn btn--ghost" href="${encodeURI(p.url)}" target="_blank" rel="noopener">Visitar sitio en vivo <svg><use href="#i-ext"/></svg></a>` : '') +
    `<a class="btn btn--mint" data-wa="Hola, vi el proyecto ${esc(p.nombre)} y quisiera algo similar para mi negocio."><svg><use href="#i-wa"/></svg>Solicitar algo similar</a>`;
  bindContactLinks($('#mCtas'));
  modal.hidden = false;
  // reinicia las animaciones del panel
  $$('.modal__info > *').forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  renderFrame(view || (innerWidth > 640 ? 'desktop' : 'mobile'));
  document.body.classList.add('is-locked');
  $('.modal__x', modal).focus();
}
function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  $('#mFrame').innerHTML = '';
  document.body.classList.remove('is-locked');
  lastFocus?.focus();
}
$$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));
$$('#mSeg button').forEach(b => b.addEventListener('click', () => renderFrame(b.dataset.view)));
modal.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = $$('button, a[href], [tabindex="0"]', modal).filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ---------- Demo de pedido ---------- */
const cart = { clasica: 2, combo: 1 };
let entrega = 'Delivery', replyTimer;
const menuEl = $('#demoMenu');
menuEl.innerHTML = DEMO_MENU.map(d => `
  <div class="dish reveal" data-id="${d.id}">
    <span class="dish__ico" aria-hidden="true"><svg><use href="#${d.icono}"/></svg></span>
    <div class="dish__info"><b>${esc(d.nombre)}</b><span>${money(d.precio)}</span></div>
    <div class="qty">
      <button type="button" data-op="-1" aria-label="Quitar ${esc(d.nombre)}"><svg><use href="#i-minus"/></svg></button>
      <output aria-live="polite">0</output>
      <button type="button" data-op="1" aria-label="Agregar ${esc(d.nombre)}"><svg><use href="#i-plus"/></svg></button>
    </div>
  </div>`).join('');

function renderOrder(animate) {
  $$('.dish', menuEl).forEach(el => {
    const q = cart[el.dataset.id] || 0;
    $('output', el).textContent = q;
    el.classList.toggle('has', q > 0);
  });
  const items = DEMO_MENU.filter(d => cart[d.id] > 0);
  const total = items.reduce((s, d) => s + d.precio * cart[d.id], 0);
  const envio = entrega === 'Delivery' && items.length ? 800 : 0;
  const bubble = $('#orderBubble'), reply = $('#replyBubble'), typing = $('#typing');
  clearTimeout(replyTimer);
  reply.hidden = true; typing.hidden = true;
  if (!items.length) {
    bubble.innerHTML = `<span class="muted">Sumá productos del menú para ver cómo llega el pedido…</span><time>21:14</time>`;
    return;
  }
  bubble.innerHTML =
    `¡Hola! Quiero hacer un pedido.\n<b>Nombre:</b> Martina\n<b>Entrega:</b> ${entrega}\n<b>Detalle:</b>\n` +
    items.map(d => `· ${cart[d.id]}x ${esc(d.nombre)} = ${money(d.precio * cart[d.id])}`).join('\n') +
    (envio ? `\n<b>Envío:</b> ${money(envio)}` : '') +
    `\n<span class="hl">Total: ${money(total + envio)}</span>\n¿Me confirmás la demora? ¡Gracias!<time>21:14</time>`;
  if (animate) { bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  const body = $('#chatBody');
  replyTimer = setTimeout(() => {
    typing.hidden = false; body.scrollTop = body.scrollHeight;
    replyTimer = setTimeout(() => {
      typing.hidden = true; reply.hidden = false;
      reply.classList.remove('pop'); void reply.offsetWidth; reply.classList.add('pop');
      body.scrollTop = body.scrollHeight;
    }, 1300);
  }, 700);
  body.scrollTop = body.scrollHeight;
}
menuEl.addEventListener('click', e => {
  const b = e.target.closest('button[data-op]'); if (!b) return;
  const dish = b.closest('.dish'), id = dish.dataset.id;
  cart[id] = Math.max(0, Math.min(20, (cart[id] || 0) + Number(b.dataset.op)));
  dish.classList.remove('pulse'); void dish.offsetWidth; dish.classList.add('pulse');
  renderOrder(true);
});
$$('[data-entrega]').forEach(b => b.addEventListener('click', () => {
  entrega = b.dataset.entrega;
  $$('[data-entrega]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); });
  renderOrder(true);
}));
$('#demoReset').addEventListener('click', () => { Object.keys(cart).forEach(k => delete cart[k]); renderOrder(true); });
renderOrder(false);

/* ---------- Preguntas con apertura suave ---------- */
$$('.qa').forEach(d => {
  const summary = $('summary', d), body = $('div', d);
  summary.addEventListener('click', e => {
    e.preventDefault();
    if (d.open) {
      body.style.height = body.scrollHeight + 'px';
      requestAnimationFrame(() => { body.style.height = '0px'; });
      body.addEventListener('transitionend', () => { d.open = false; body.style.height = ''; }, { once: true });
    } else {
      d.open = true;
      body.style.height = '0px';
      requestAnimationFrame(() => { body.style.height = body.scrollHeight + 'px'; });
      body.addEventListener('transitionend', () => { body.style.height = ''; }, { once: true });
    }
  });
});

/* ---------- Formulario → WhatsApp ---------- */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, err = $('#formErr');
  const nombre = f.nombre.value.trim(), negocio = f.negocio.value.trim(), msg = f.mensaje.value.trim();
  const planes = $$('input[name="servicio"]:checked', f).map(i => i.value);
  f.nombre.classList.remove('is-bad');
  if (!nombre) { void f.nombre.offsetWidth; f.nombre.classList.add('is-bad'); err.textContent = 'Contanos tu nombre para saber a quién respondemos.'; f.nombre.focus(); return; }
  if (!planes.length) { err.textContent = 'Elegí al menos una opción.'; return; }
  err.textContent = '';
  const text = `Hola, mi nombre es ${nombre}${negocio ? `, de ${negocio}` : ''}.\nQuisiera consultar por: ${planes.join(', ')}.` + (msg ? `\n\n${msg}` : '');
  window.open(waLink(text), '_blank', 'noopener');
});

/* ---------- Botón flotante ---------- */
const waFloat = $('.wa-float');
new IntersectionObserver(([en]) => waFloat.classList.toggle('is-hidden', en.isIntersecting), { threshold: .25 })
  .observe($('#contacto'));

startLoader();
observeReveals();
onScroll();
