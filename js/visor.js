/* ==========================================================================
   INVITA XALAPA — Teléfono y vista previa
   --------------------------------------------------------------------------
   • InvitaMovil.crear(): teléfono con el marco oficial y, dentro, la portada
     o la invitación REAL funcionando (iframe a la URL registrada).
   • InvitaVisor.abrir(): vista previa a pantalla completa, como en un
     teléfono, con barra inferior (volver, abrir como web, WhatsApp) y
     navegación entre diseños. En teléfonos se muestra a pantalla completa.
   • Demo en vivo del inicio: «Tócala para abrirla» carga la invitación
     dentro del teléfono de la portada.
   Las invitaciones no se reconstruyen: siempre se muestra su URL publicada.
   ========================================================================== */
(function () {
  'use strict';
  var ANCHO_MOVIL = 390; // ancho de pantalla simulado (iPhone) en píxeles CSS

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function alternaDrive(u) {
    var m = String(u || '').match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000' : '';
  }

  /* ---------------- Escalado del iframe a la pantalla del marco ---------------- */
  var observador = 'ResizeObserver' in window ? new ResizeObserver(function (entradas) {
    entradas.forEach(function (e) { ajustar(e.target); });
  }) : null;

  function ajustar(pantalla) {
    var iframe = pantalla.querySelector('iframe');
    if (!iframe) return;
    var movil = pantalla.closest('.movil');
    if (movil && movil.classList.contains('nativo')) {
      iframe.style.width = '100%'; iframe.style.height = '100%'; iframe.style.transform = 'none';
      return;
    }
    var w = pantalla.clientWidth, h = pantalla.clientHeight;
    if (!w || !h) return;
    var k = w / ANCHO_MOVIL;
    iframe.style.width = ANCHO_MOVIL + 'px';
    iframe.style.height = Math.round(h / k) + 'px';
    iframe.style.transform = 'scale(' + k + ')';
  }

  function crearIframe(url, titulo) {
    var f = document.createElement('iframe');
    f.src = url;
    f.title = titulo || 'Invitación digital';
    f.setAttribute('allow', 'autoplay; fullscreen; clipboard-write; geolocation; camera; web-share');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.setAttribute('loading', 'eager');
    return f;
  }

  /** Inserta la invitación en vivo dentro de un teléfono. Devuelve una promesa que se cumple al cargar. */
  function encender(movil, url, titulo) {
    var pantalla = movil.querySelector('.movil-pantalla');
    var previo = pantalla.querySelector('iframe');
    if (previo) previo.remove();
    movil.classList.add('cargando');
    movil.classList.remove('sin-respuesta');
    var f = crearIframe(url, titulo);
    pantalla.appendChild(f);
    ajustar(pantalla);
    if (observador) observador.observe(pantalla);
    return new Promise(function (resolver) {
      var listo = false;
      var t = setTimeout(function () { if (!listo) movil.classList.add('sin-respuesta'); }, 12000);
      f.addEventListener('load', function () {
        listo = true; clearTimeout(t);
        movil.classList.remove('cargando', 'sin-respuesta');
        movil.classList.add('en-vivo');
        resolver(f);
      });
    });
  }

  /**
   * HTML de un teléfono con el marco oficial.
   * op: { imagen, tamano:'chico'|'grande', vivo:bool(botón "Tócala para abrirla") }
   */
  function html(op) {
    op = op || {};
    var marco = op.tamano === 'chico' ? 'assets/img/marco-telefono-520.png' : 'assets/img/marco-telefono-900.png';
    var img = op.imagen
      ? '<img class="movil-portada" src="' + esc(op.imagen) + '" alt="" loading="' + (op.prioridad ? 'eager' : 'lazy') + '" decoding="async" data-alt="' + esc(alternaDrive(op.imagen)) + '">'
      : '';
    return '<span class="movil' + (op.imagen ? '' : ' sin-imagen') + (op.clase ? ' ' + op.clase : '') + '">' +
      '<span class="movil-pantalla">' + img +
        '<span class="movil-carga" aria-hidden="true"><span class="giro"></span></span>' +
        '<span class="movil-aviso">¿No carga? Ábrela como web ↗</span>' +
      '</span>' +
      '<img class="movil-marco" src="' + marco + '" alt="" aria-hidden="true" decoding="async"' + (op.prioridad ? '' : ' loading="lazy"') + '>' +
      (op.vivo ? '<span class="movil-tocar">Tócala para abrirla</span>' : '') +
    '</span>';
  }

  window.InvitaMovil = { html: html, encender: encender, ajustar: ajustar };

  /* ---------------- Vista previa a pantalla completa ---------------- */
  var V = { lista: [], i: 0, abierto: false, conHistorial: false };
  var visor = document.getElementById('visor');
  var esc_ = function (s) { return visor.querySelector(s); };
  var movilVisor = esc_('.visor-movil');
  var pantallaVisor = movilVisor.querySelector('.movil-pantalla');

  function modoNativo() { return window.matchMedia('(max-width: 640px)').matches; }

  function mostrar(i) {
    var x = V.lista[i];
    if (!x) return;
    V.i = i;
    movilVisor.classList.toggle('nativo', modoNativo());
    var portada = pantallaVisor.querySelector('.movil-portada');
    if (portada) { portada.src = x.imagen || ''; portada.hidden = !x.imagen; }
    esc_('.visor-nombre').textContent = x.nombre;
    esc_('.visor-cat').textContent = x.categoria || '';
    esc_('.visor-web').href = x.url;
    esc_('.visor-wa').href = window.InvitaWA ? window.InvitaWA.enlaceDiseno(x.nombre) : '#';
    esc_('.visor-aviso-web').href = x.url;
    var varios = V.lista.length > 1;
    esc_('.visor-prev').hidden = !varios;
    esc_('.visor-sig').hidden = !varios;
    encender(movilVisor, x.url, 'Invitación ' + x.nombre);
    try {
      var u = new URL(location.href);
      u.searchParams.set('ver', x.id);
      if (!V.conHistorial) {
        // La entrada «base» del historial queda sin ?ver para que «atrás» cierre la vista previa limpiamente.
        var base = new URL(location.href); base.searchParams.delete('ver');
        history.replaceState(null, '', base.pathname + base.search + base.hash);
        history.pushState({ visor: true }, '', u.pathname + u.search + u.hash);
        V.conHistorial = true;
      }
      else history.replaceState({ visor: true }, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  function abrir(lista, i) {
    V.lista = (lista || []).filter(function (x) { return x && x.url; });
    if (!V.lista.length) return;
    V.ultimoFoco = document.activeElement;
    visor.hidden = false;
    document.documentElement.classList.add('visor-abierto');
    V.abierto = true;
    mostrar(Math.max(0, Math.min(i || 0, V.lista.length - 1)));
    setTimeout(function () { esc_('.visor-volver').focus(); }, 30);
  }

  function cerrar(desdeHistorial) {
    if (!V.abierto) return;
    V.abierto = false;
    visor.hidden = true;
    document.documentElement.classList.remove('visor-abierto');
    var f = pantallaVisor.querySelector('iframe');
    if (f) f.remove(); // detiene música y videos de la invitación
    movilVisor.classList.remove('en-vivo', 'cargando', 'sin-respuesta');
    if (!desdeHistorial && V.conHistorial) { V.conHistorial = false; history.back(); }
    else {
      V.conHistorial = false;
      try { var u = new URL(location.href); u.searchParams.delete('ver'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
    }
    if (V.ultimoFoco && V.ultimoFoco.focus) try { V.ultimoFoco.focus({ preventScroll: true }); } catch (e) {}
  }

  esc_('.visor-volver').addEventListener('click', function () { cerrar(false); });
  esc_('.visor-prev').addEventListener('click', function () { mostrar((V.i - 1 + V.lista.length) % V.lista.length); });
  esc_('.visor-sig').addEventListener('click', function () { mostrar((V.i + 1) % V.lista.length); });
  visor.addEventListener('click', function (e) { if (e.target === visor || e.target.classList.contains('visor-escenario')) cerrar(false); });
  document.addEventListener('keydown', function (e) {
    if (!V.abierto) return;
    if (e.key === 'Escape') cerrar(false);
    if (e.key === 'ArrowLeft' && V.lista.length > 1) esc_('.visor-prev').click();
    if (e.key === 'ArrowRight' && V.lista.length > 1) esc_('.visor-sig').click();
  });
  window.addEventListener('popstate', function () { if (V.abierto) cerrar(true); });
  window.addEventListener('resize', function () {
    if (!V.abierto) return;
    movilVisor.classList.toggle('nativo', modoNativo());
    ajustar(pantallaVisor);
  });

  window.InvitaVisor = { abrir: abrir, cerrar: cerrar, estaAbierto: function () { return V.abierto; } };

  /* Imagen que falla dentro de un teléfono: miniatura alterna de Drive o marco de marca. */
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('movil-portada')) return;
    var alt = img.getAttribute('data-alt');
    if (alt) { img.removeAttribute('data-alt'); img.src = alt; return; }
    img.removeAttribute('src');
    var m = img.closest('.movil'); if (m) m.classList.add('sin-imagen');
  }, true);
})();
