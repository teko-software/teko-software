# teko software · sitio web

Sitio del estudio teko software (Oberá, Misiones). Versión formal.

- `index.html`, `styles.css`, `app.js`: el sitio. Lo que se edita seguido está en `CONFIG` y `PROYECTOS`, al principio de `app.js`.
- `assets/img`: logo, fotos y capturas de los proyectos.
- `tools/` (no se publica): `python tools/generar_og.py` regenera `assets/img/og-teko.png`, la imagen de las vistas previas. Lo importante va en el cuadrado central, que es lo que muestra WhatsApp. Después subir el `?v=` del og:image en `index.html`.
- `tests/`: pruebas automatizadas (`python -m unittest discover -s tests -v`, requiere Playwright y Google Chrome).

Después de cada cambio, subí el número `?v=` de `styles.css` y `app.js` en `index.html` para que los celulares no muestren la versión vieja guardada.
