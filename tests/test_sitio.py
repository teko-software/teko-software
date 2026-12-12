"""
Pruebas automatizadas del sitio de teko software (versión formal).

Cómo correrlas (desde la carpeta teko/web-formal):
    python -m unittest discover -s tests -v

Requisitos: Python 3 y Playwright (pip install playwright) con Google Chrome instalado.
Las pruebas levantan su propio servidor local, no hace falta tener otro corriendo.
"""
import functools
import http.server
import json
import re
import threading
import unittest
from pathlib import Path
from urllib.parse import unquote, urlparse, parse_qs

from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[1]          # teko/web
ROOT = WEB.parents[1]                               # carpeta del portafolio (sirve también MiniBURG y Coffee Break)
PAGE = "/" + WEB.relative_to(ROOT).as_posix() + "/index.html"
WA_NUMBER = re.search(r"whatsapp:\s*'(\d*)'", (WEB / "app.js").read_text(encoding="utf-8")).group(1)

PHONE = dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
DESKTOP = dict(viewport={"width": 1440, "height": 900})
WIDTHS = [320, 360, 390, 412, 768, 1024, 1280, 1440, 1920]


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def setUpModule():
    global SERVER, BASE, PW, BROWSER
    handler = functools.partial(_QuietHandler, directory=str(ROOT))
    SERVER = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=SERVER.serve_forever, daemon=True).start()
    BASE = f"http://127.0.0.1:{SERVER.server_address[1]}"
    PW = sync_playwright().start()
    BROWSER = PW.chromium.launch(channel="chrome")


def tearDownModule():
    BROWSER.close()
    PW.stop()
    SERVER.shutdown()


def open_page(ctx_kwargs=DESKTOP, wait_loader=True):
    """Abre la página y devuelve (contexto, página, errores, respuestas fallidas)."""
    ctx = BROWSER.new_context(**ctx_kwargs)
    page = ctx.new_page()
    errors, failed = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.on("response", lambda r: r.status >= 400 and failed.append(f"{r.status} {r.url}"))
    page.on("requestfailed", lambda r: failed.append(f"FALLÓ {r.url}"))
    # window.open se intercepta para leer el mensaje de WhatsApp sin abrir pestañas
    page.add_init_script("window.__opened=[]; window.open=(u)=>{window.__opened.push(u); return null;};")
    page.goto(BASE + PAGE)
    if wait_loader:
        page.wait_for_selector("#loader", state="detached", timeout=12000)
    return ctx, page, errors, failed


def scroll_all(page):
    h = page.evaluate("document.documentElement.scrollHeight")
    for _ in range(0, h, 400):
        page.mouse.wheel(0, 400)
        page.wait_for_timeout(60)
    page.wait_for_timeout(1200)


def wa_text(url):
    q = parse_qs(urlparse(url).query)
    return q.get("text", [""])[0]


def boxes_overlap(a, b):
    return not (a["x"] + a["width"] <= b["x"] or b["x"] + b["width"] <= a["x"]
                or a["y"] + a["height"] <= b["y"] or b["y"] + b["height"] <= a["y"])


# ---------------------------------------------------------------- carga
class TestCarga(unittest.TestCase):
    def test_pantalla_de_carga_aparece_y_se_va(self):
        ctx, page, errors, failed = open_page(wait_loader=False)
        self.assertTrue(page.locator("#loader").is_visible(), "la pantalla de carga no se muestra al entrar")
        self.assertTrue(page.locator("#loader .loader__logo").is_visible(), "falta el logo en la pantalla de carga")
        page.wait_for_selector("#loader", state="detached", timeout=12000)
        self.assertTrue(page.evaluate("document.body.classList.contains('is-ready')"))
        self.assertFalse(page.evaluate("document.documentElement.classList.contains('is-loading')"),
                         "la página queda bloqueada sin scroll después de cargar")
        ctx.close()

    def test_sin_errores_ni_recursos_rotos(self):
        for name, kw in (("computadora", DESKTOP), ("celular", PHONE)):
            with self.subTest(dispositivo=name):
                ctx, page, errors, failed = open_page(kw)
                scroll_all(page)
                self.assertEqual(errors, [], f"errores de JavaScript/consola: {errors}")
                self.assertEqual(failed, [], f"recursos que no cargan: {failed}")
                broken = page.evaluate("[...document.images].filter(i=>i.complete && !i.naturalWidth).map(i=>i.src)")
                self.assertEqual(broken, [], f"imágenes rotas: {broken}")
                ctx.close()

    def test_secciones_aparecen_al_bajar(self):
        ctx, page, *_ = open_page()
        scroll_all(page)
        hidden = page.evaluate("[...document.querySelectorAll('.reveal,[data-split],.pfeat')]"
                               ".filter(e=>!e.classList.contains('is-in')).map(e=>e.className)")
        self.assertEqual(hidden, [], f"elementos que nunca aparecen: {hidden}")
        ctx.close()


# ---------------------------------------------------------------- estructura y accesibilidad
class TestEstructura(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ctx, cls.page, *_ = open_page()

    @classmethod
    def tearDownClass(cls):
        cls.ctx.close()

    def test_ids_unicos(self):
        dups = self.page.evaluate("""(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>c[e.id]=(c[e.id]||0)+1);
                                      return Object.entries(c).filter(([k,v])=>v>1)})()""")
        self.assertEqual(dups, [], f"ids repetidos: {dups}")

    def test_anclas_internas_apuntan_a_algo(self):
        missing = self.page.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href'))"
                                     ".filter(h=>h.length>1 && !document.querySelector(h))")
        self.assertEqual(missing, [], f"enlaces internos sin destino: {missing}")
        bad = self.page.evaluate("[...document.querySelectorAll('[aria-controls],[aria-labelledby]')]"
                                 ".flatMap(e=>[e.getAttribute('aria-controls'),e.getAttribute('aria-labelledby')])"
                                 ".filter(Boolean).filter(id=>!document.getElementById(id))")
        self.assertEqual(bad, [], f"aria-controls/labelledby sin destino: {bad}")

    def test_jerarquia_de_titulos(self):
        levels = self.page.evaluate("[...document.querySelectorAll('main h1,main h2,main h3,main h4')]"
                                    ".filter(h=>!h.closest('[hidden]')).map(h=>+h.tagName[1])")
        self.assertEqual(levels.count(1), 1, "debe haber un solo h1")
        for prev, cur in zip(levels, levels[1:]):
            self.assertLessEqual(cur - prev, 1, f"salto de nivel de título h{prev} → h{cur}")

    def test_imagenes_con_texto_alternativo(self):
        no_alt = self.page.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>i.src)")
        self.assertEqual(no_alt, [], f"imágenes sin atributo alt: {no_alt}")

    def test_controles_con_nombre_accesible(self):
        unnamed = self.page.evaluate("""[...document.querySelectorAll('a[href],button,input,textarea,[role=button]')]
          .filter(e=>!e.closest('[hidden]') && e.type!=='hidden')
          .filter(e=>{const n=(e.getAttribute('aria-label')||e.textContent||e.placeholder||'').trim();
                      const lab=e.labels&&e.labels.length; return !n && !lab;})
          .map(e=>e.outerHTML.slice(0,90))""")
        self.assertEqual(unnamed, [], f"controles sin nombre para lectores de pantalla: {unnamed}")

    def test_campos_del_formulario_con_etiqueta(self):
        unlabeled = self.page.evaluate("[...document.querySelectorAll('#form input:not([type=checkbox]),#form textarea')]"
                                       ".filter(e=>!e.labels.length).map(e=>e.name)")
        self.assertEqual(unlabeled, [])

    def test_enlaces_externos_seguros(self):
        unsafe = self.page.evaluate("[...document.querySelectorAll('a[target=_blank]')]"
                                    ".filter(a=>!(a.rel||'').includes('noopener')).map(a=>a.href)")
        self.assertEqual(unsafe, [], f"enlaces que abren pestaña sin rel=noopener: {unsafe}")

    def test_salto_al_contenido_es_lo_primero_con_tab(self):
        self.page.keyboard.press("Tab")
        self.assertEqual(self.page.evaluate("document.activeElement.className"), "skip")

    def test_idioma_y_metadatos(self):
        self.assertEqual(self.page.evaluate("document.documentElement.lang"), "es")
        self.assertTrue(self.page.title())
        self.assertTrue(self.page.evaluate("!!document.querySelector('meta[name=description]').content"))
        self.assertTrue(self.page.evaluate("!!document.querySelector('meta[name=viewport]')"))


class TestContraste(unittest.TestCase):
    """Contraste WCAG 2.1 de las combinaciones de color que usa el sitio (mínimo AA: 4.5 texto, 3 texto grande)."""
    PAIRS = [  # (texto, fondo, mínimo, dónde se usa)
        ("#EAF6EF", "#0D2B22", 4.5, "texto principal"),
        ("#9db8ad", "#0D2B22", 4.5, "texto secundario"),
        ("#9db8ad", "#0f3226", 4.5, "texto secundario en tarjetas"),
        ("#5EE6A8", "#0D2B22", 4.5, "acentos y enlaces"),
        ("#E8D8B4", "#0D2B22", 4.5, "etiquetas arena"),
        ("#E8D8B4", "#0f3226", 4.5, "etiquetas arena en tarjetas"),
        ("#0D2B22", "#5EE6A8", 4.5, "texto de botones menta"),
        ("#9db8ad", "#071a15", 4.5, "texto secundario en fondo profundo"),
        ("#6f9486", "#0f3226", 3.0, "texto de ejemplo en campos (placeholder)"),
        ("#6f9486", "#071a15", 4.5, "pie de página"),
    ]

    @staticmethod
    def ratio(a, b):
        def lum(h):
            c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
            c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        la, lb = sorted((lum(a), lum(b)), reverse=True)
        return (la + 0.05) / (lb + 0.05)

    def test_contrastes(self):
        for fg, bg, minimum, where in self.PAIRS:
            with self.subTest(uso=where):
                self.assertGreaterEqual(round(self.ratio(fg, bg), 2), minimum, f"{fg} sobre {bg}")


# ---------------------------------------------------------------- contacto y contenido
class TestContacto(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ctx, cls.page, *_ = open_page()

    @classmethod
    def tearDownClass(cls):
        cls.ctx.close()

    def test_enlaces_de_whatsapp(self):
        links = self.page.evaluate("[...document.querySelectorAll('[data-wa]')].map(a=>a.href)")
        self.assertGreater(len(links), 5)
        for href in links:
            with self.subTest(href=href[:60]):
                self.assertTrue(href.startswith(f"https://wa.me/{WA_NUMBER}"), href)
                self.assertTrue(wa_text(href), "el enlace no trae mensaje")

    def test_instagram_y_email(self):
        ig = set(self.page.evaluate("[...document.querySelectorAll('[data-ig]')].map(a=>a.href)"))
        self.assertEqual(ig, {"https://instagram.com/teko.software"})
        mail = set(self.page.evaluate("[...document.querySelectorAll('[data-mail]')].map(a=>a.href)"))
        self.assertEqual(mail, {"mailto:tekosoftware@gmail.com"})

    def test_planes_sin_precios(self):
        # Por ahora los planes se muestran sin precio (se consulta por WhatsApp)
        self.assertEqual(self.page.locator(".plan__price").count(), 0)
        self.assertNotIn("$", self.page.inner_text(".plans"))
        msgs = [wa_text(h) for h in self.page.evaluate("[...document.querySelectorAll('.plan [data-wa]')].map(a=>a.href)")]
        self.assertEqual(len(msgs), 3)
        for msg, plan in zip(msgs, ("Carta", "Carta + Pedidos", "Web del negocio")):
            self.assertIn(f"el plan {plan}.", msg)
            self.assertNotIn("$", msg)

    def test_abono_mensual_sin_cuotas(self):
        # El esquema es un abono mensual con mantenimiento incluido, no 12 cuotas
        html = self.page.content().lower()
        self.assertNotIn("cuota", html)
        self.assertIn("abono mensual", self.page.inner_text("#planes").lower())

    def test_plan_a_medida_y_dominio_fuera_de_planes(self):
        plans = self.page.inner_text(".plans")
        self.assertNotIn("A medida", plans)
        self.assertNotIn(".com.ar", plans)

    def test_enlaces_a_los_proyectos_funcionan(self):
        for url in self.page.evaluate("PROYECTOS.map(p=>new URL(encodeURI(p.url), location.href).href)"):
            with self.subTest(url=url):
                r = self.page.request.get(url)
                self.assertEqual(r.status, 200, url)


# ---------------------------------------------------------------- funcionalidades
class TestDemoPedido(unittest.TestCase):
    def setUp(self):
        self.ctx, self.page, self.errors, _ = open_page()
        self.page.locator("#demo").scroll_into_view_if_needed()

    def tearDown(self):
        self.ctx.close()

    def click(self, dish, op, times=1):
        for _ in range(times):
            self.page.click(f'.dish[data-id="{dish}"] [data-op="{op}"]')

    def bubble(self):
        return self.page.inner_text("#orderBubble")

    def test_pedido_inicial(self):
        text = self.bubble()
        self.assertIn("2x Mini Clásica = $7.000", text)
        self.assertIn("1x Combo x3 + papas = $9.800", text)
        self.assertIn("Envío: $800", text)
        self.assertIn("Total: $17.600", text)

    def test_sumar_quitar_y_total(self):
        self.click("bacon", "1", 2)
        self.click("clasica", "-1")
        text = self.bubble()
        self.assertIn("2x Mini Bacon = $8.400", text)
        self.assertIn("1x Mini Clásica = $3.500", text)
        self.assertIn("Total: $22.500", text)          # 3500 + 8400 + 9800 + 800

    def test_retiro_no_cobra_envio(self):
        self.page.click('[data-entrega="Retiro en el local"]')
        text = self.bubble()
        self.assertNotIn("Envío", text)
        self.assertIn("Total: $16.800", text)
        self.assertEqual(self.page.get_attribute('[data-entrega="Retiro en el local"]', "aria-checked"), "true")

    def test_limites_de_cantidad(self):
        self.click("veggie", "-1", 3)
        self.assertEqual(self.page.inner_text('.dish[data-id="veggie"] output'), "0")
        self.click("gaseosa", "1", 25)
        self.assertEqual(self.page.inner_text('.dish[data-id="gaseosa"] output'), "20")

    def test_vaciar(self):
        self.page.click("#demoReset")
        self.assertIn("Sumá productos", self.bubble())
        self.assertTrue(self.page.locator("#replyBubble").is_hidden())

    def test_respuesta_del_local_aparece(self):
        self.click("cheddar", "1")
        self.page.wait_for_selector("#replyBubble", state="visible", timeout=4000)


class TestFormulario(unittest.TestCase):
    def setUp(self):
        self.ctx, self.page, *_ = open_page()
        self.page.locator("#contacto").scroll_into_view_if_needed()

    def tearDown(self):
        self.ctx.close()

    def submit(self):
        self.page.click("#form button[type=submit]")

    def test_nombre_obligatorio(self):
        self.submit()
        self.assertIn("nombre", self.page.inner_text("#formErr"))
        self.assertEqual(self.page.evaluate("window.__opened"), [])

    def test_al_menos_un_plan(self):
        self.page.fill("[name=nombre]", "Ana")
        self.page.evaluate("document.querySelectorAll('#form [name=servicio]').forEach(c=>c.checked=false)")
        self.submit()
        self.assertIn("opción", self.page.inner_text("#formErr"))
        self.assertEqual(self.page.evaluate("window.__opened"), [])

    def test_mensaje_completo(self):
        self.page.fill("[name=nombre]", "Ana")
        self.page.fill("[name=negocio]", "Pizzería & Co")
        self.page.fill("[name=mensaje]", "Necesito delivery")
        self.submit()
        opened = self.page.evaluate("window.__opened")
        self.assertEqual(len(opened), 1)
        self.assertTrue(opened[0].startswith(f"https://wa.me/{WA_NUMBER}?text="))
        text = wa_text(opened[0])
        self.assertIn("mi nombre es Ana, de Pizzería & Co.", text)       # el & no rompe el enlace
        self.assertIn("Quisiera consultar por: Carta + Pedidos.", text)
        self.assertIn("Necesito delivery", text)
        self.assertEqual(self.page.inner_text("#formErr"), "")


class TestNavegacion(unittest.TestCase):
    def test_menu_del_celular(self):
        ctx, page, *_ = open_page(PHONE)
        burger = page.locator("#burger")
        self.assertTrue(burger.is_visible())
        burger.click()
        self.assertEqual(burger.get_attribute("aria-expanded"), "true")
        self.assertTrue(page.evaluate("document.querySelector('#navLinks').classList.contains('is-open')"))
        page.keyboard.press("Escape")
        self.assertEqual(burger.get_attribute("aria-expanded"), "false")
        burger.click()
        page.click('#navLinks a[href="#planes"]')
        page.wait_for_timeout(1500)
        self.assertEqual(burger.get_attribute("aria-expanded"), "false")
        top = page.evaluate("document.querySelector('#planes').getBoundingClientRect().top")
        self.assertLess(abs(top), 120, "el enlace del menú no lleva a la sección")
        ctx.close()

    def test_seccion_activa_en_el_menu(self):
        ctx, page, *_ = open_page()
        page.evaluate("document.querySelector('#planes').scrollIntoView()")
        page.wait_for_timeout(800)
        self.assertEqual(page.evaluate("document.querySelector('#navLinks a.is-active')?.getAttribute('href')"), "#planes")
        ctx.close()

    def test_boton_flotante_whatsapp(self):
        ctx, page, *_ = open_page(PHONE)
        page.wait_for_timeout(2500)
        b = page.locator(".wa-float").bounding_box()
        s = page.locator(".wa-float svg").bounding_box()
        self.assertAlmostEqual(b["width"], b["height"], delta=0.5, msg="el botón no es un círculo")
        self.assertAlmostEqual(s["x"] + s["width"] / 2, b["x"] + b["width"] / 2, delta=1, msg="logo no centrado")
        self.assertAlmostEqual(s["y"] + s["height"] / 2, b["y"] + b["height"] / 2, delta=1, msg="logo no centrado")
        page.evaluate("document.querySelector('#contacto').scrollIntoView()")
        page.wait_for_timeout(800)
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.wa-float')).opacity"), "0",
                         "el botón flotante tapa el formulario de contacto")
        ctx.close()


class TestVisorProyectos(unittest.TestCase):
    def check_viewer(self, kw, label):
        ctx, page, errors, failed = open_page(kw)
        for i, pid in enumerate(page.evaluate("PROYECTOS.map(p=>p.id)"), start=1):
            for view in ("desktop", "mobile"):
                with self.subTest(dispositivo=label, proyecto=pid, vista=view):
                    page.evaluate(f"document.querySelector('.pfeat:nth-child({i}) [data-open={view}]').click()")
                    page.wait_for_timeout(900)
                    self.assertTrue(page.locator("#modal").is_visible())
                    self.assertTrue(page.evaluate("document.body.classList.contains('is-locked')"))
                    expected = page.evaluate(f"PROYECTOS[{i-1}].partes['{view}']")
                    self.assertEqual(page.locator(".mf-scroll img").count(), expected)
                    # se puede recorrer
                    page.evaluate("document.querySelector('.mf-scroll').scrollTop=1200")
                    self.assertGreater(page.evaluate("document.querySelector('.mf-scroll').scrollTop"), 0,
                                       "la pantalla del visor no se puede deslizar")
                    # la pantalla no tapa el texto del proyecto
                    frame = page.locator(".mf-desk, .mf-mob").bounding_box()
                    for sel in ("#mKicker", "#mTitle", "#mDesc", ".modal__hint"):
                        self.assertFalse(boxes_overlap(frame, page.locator(sel).bounding_box()),
                                         f"la pantalla tapa {sel}")
                    page.keyboard.press("Escape")
                    page.wait_for_timeout(200)
                    self.assertTrue(page.locator("#modal").is_hidden())
                    self.assertFalse(page.evaluate("document.body.classList.contains('is-locked')"))
        self.assertEqual(errors, [])
        ctx.close()

    def test_visor_en_computadora(self):
        self.check_viewer(DESKTOP, "computadora")

    def test_visor_en_celular(self):
        self.check_viewer(PHONE, "celular")

    def test_visor_en_pantalla_baja(self):
        self.check_viewer(dict(viewport={"width": 1280, "height": 650}), "notebook baja")

    def test_foco_atrapado_dentro_del_visor(self):
        ctx, page, *_ = open_page()
        page.focus(".pfeat:nth-child(1) [data-open=desktop]")
        page.keyboard.press("Enter")
        page.wait_for_timeout(600)
        for _ in range(12):
            page.keyboard.press("Tab")
            self.assertTrue(page.evaluate("!!document.activeElement.closest('#modal')"), "el foco se escapa del visor")
        page.keyboard.press("Escape")
        self.assertIn("data-open", page.evaluate("document.activeElement.outerHTML"),
                      "al cerrar, el foco no vuelve al botón que abrió el visor")
        ctx.close()


# ---------------------------------------------------------------- diseño adaptable
class TestResponsive(unittest.TestCase):
    def test_sin_desplazamiento_horizontal_ni_superposiciones(self):
        for w in WIDTHS:
            mobile = w < 768
            kw = dict(viewport={"width": w, "height": 860})
            if mobile:
                kw.update(is_mobile=True, has_touch=True)
            with self.subTest(ancho=w):
                ctx, page, errors, _ = open_page(kw)
                page.wait_for_timeout(2500)   # animaciones de entrada terminadas
                self.assertFalse(page.evaluate("document.documentElement.scrollWidth > innerWidth"),
                                 "aparece scroll horizontal")
                lap, ph = page.locator(".hero__show .pfeat__desk").bounding_box(), page.locator(".hero__show .pfeat__mob").bounding_box()
                self.assertFalse(boxes_overlap(lap, ph), "en la portada la compu y el celu se superponen")
                scroll_all(page)
                for i in (1, 2):
                    d = page.locator(f".pfeat:nth-child({i}) .pfeat__desk").bounding_box()
                    m = page.locator(f".pfeat:nth-child({i}) .pfeat__mob").bounding_box()
                    self.assertFalse(boxes_overlap(d, m), f"proyecto {i}: compu y celu se superponen")
                small = page.evaluate("""[...document.querySelectorAll('main p, main li, main a, main button')]
                    .filter(e=>e.offsetParent && e.textContent.trim() && !e.closest('.pfeat__media,.hero__stage,.chat'))
                    .map(e=>parseFloat(getComputedStyle(e).fontSize)).filter(s=>s<11).length""")
                self.assertEqual(small, 0, "hay texto menor a 11 px")
                if mobile:
                    tiny = page.evaluate("""[...document.querySelectorAll('a[href],button')].filter(e=>e.offsetParent)
                        .map(e=>e.getBoundingClientRect()).filter(r=>r.width && (r.width<28 || r.height<28)).length""")
                    self.assertEqual(tiny, 0, "botones demasiado chicos para tocar con el dedo (<28 px)")
                self.assertEqual(errors, [])
                ctx.close()


# ---------------------------------------------------------------- rendimiento
class TestRendimiento(unittest.TestCase):
    def test_peso_y_tiempo_de_carga(self):
        ctx = BROWSER.new_context(**PHONE)
        page = ctx.new_page()
        page.goto(BASE + PAGE)
        page.wait_for_selector("#loader", state="detached", timeout=12000)
        loaded_ms = page.evaluate("performance.now()")
        sizes = page.evaluate("""[[location.href, performance.getEntriesByType('navigation')[0].encodedBodySize],
            ...performance.getEntriesByType('resource').map(r=>[r.name, r.encodedBodySize])]""")
        total = sum(s for _, s in sizes)
        biggest = max(sizes, key=lambda x: x[1])
        print(f"\n    Carga inicial (celular): {len(sizes)} archivos, {total/1024:.0f} KB, "
              f"página lista en {loaded_ms/1000:.1f} s, archivo más pesado {biggest[1]/1024:.0f} KB "
              f"({unquote(biggest[0].rsplit('/',1)[-1])})")
        self.assertLess(total, 2.5 * 1024 * 1024, "la carga inicial supera 2,5 MB")
        self.assertLess(loaded_ms, 8000)
        ctx.close()

    def test_imagenes_no_desproporcionadas(self):
        ctx, page, *_ = open_page(PHONE)
        scroll_all(page)
        # imagen mucho más grande que el lugar donde se muestra = peso desperdiciado
        waste = page.evaluate("""[...document.images].filter(i=>i.offsetParent && !i.closest('.mf-scroll'))
            .map(i=>({src:i.src.split('/').pop(), ratio:i.naturalWidth/(i.getBoundingClientRect().width*devicePixelRatio)}))
            .filter(x=>x.ratio>3)""")
        self.assertEqual(waste, [], f"imágenes más de 3 veces más grandes que su tamaño en pantalla: {waste}")
        ctx.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
