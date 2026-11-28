/* ==========================================================================
   INVITA XALAPA — Interacción general del sitio
   Menú móvil, navegación activa, animaciones, enlaces de WhatsApp y acceso
   administrativo discreto (engrane al final de la página).
   ========================================================================== */
(function () {
  'use strict';
  var CFG = window.INVITA_CONFIG || {};

  /* ---------------- WhatsApp ---------------- */
  var WA = {
    numero: String(CFG.WHATSAPP || '529613805924').replace(/\D/g, ''),
    general: CFG.MENSAJE_GENERAL || '',
    diseno: CFG.MENSAJE_DISENO || 'Hola, me interesa la invitación digital {DISEÑO}.'
  };
  function enlaceWA(texto) {
    return 'https://wa.me/' + WA.numero + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }
  function mensajeDiseno(nombre) {
    var t = WA.diseno;
    if (/\{DISE[ÑN]O\}/i.test(t)) return t.replace(/\{DISE[ÑN]O\}/gi, nombre);
    return t + ' (' + nombre + ')';
  }
  function actualizarEnlacesGenerales() {
    var href = enlaceWA(WA.general);
    document.querySelectorAll('[data-wa="general"]').forEach(function (a) { a.href = href; });
    var tel = WA.numero.length === 12 && WA.numero.indexOf('52') === 0 ? WA.numero.slice(2) : WA.numero.slice(-10);
    var bonito = tel.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
    document.querySelectorAll('[data-telefono]').forEach(function (el) { el.textContent = bonito; });
  }
  // API compartida con catalogo.js
  window.InvitaWA = {
    enlaceDiseno: function (nombre) { return enlaceWA(mensajeDiseno(nombre)); },
    enlacePaquete: function (paquete) { return enlaceWA((WA.general ? WA.general + ' ' : '') + 'Me interesa el paquete «' + paquete + '».'); },
    configurar: function (aj) {
      if (!aj) return;
      if (aj.whatsapp && /^\d{11,15}$/.test(String(aj.whatsapp))) WA.numero = String(aj.whatsapp);
      if (aj.mensaje_general) WA.general = aj.mensaje_general;
      if (aj.mensaje_diseno) WA.diseno = aj.mensaje_diseno;
      actualizarEnlacesGenerales();
    }
  };
  actualizarEnlacesGenerales();

  /* ---------------- Menú móvil ---------------- */
  var menu = document.getElementById('menu');
  var boton = document.getElementById('hamburguesa');
  function cerrarMenu() {
    menu.classList.remove('abierto');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Abrir menú');
  }
  boton.addEventListener('click', function () {
    var abrir = !menu.classList.contains('abierto');
    menu.classList.toggle('abierto', abrir);
    boton.setAttribute('aria-expanded', String(abrir));
    boton.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenu(); });
  document.addEventListener('click', function (e) {
    if (menu.classList.contains('abierto') && !e.target.closest('#menu') && !e.target.closest('#hamburguesa')) cerrarMenu();
  });

  /* ---------------- Encabezado con sombra al desplazarse ---------------- */
  var cab = document.getElementById('cab');
  var flotante = document.querySelector('.flotante');
  var contacto = document.getElementById('contacto');
  function alDesplazar() {
    cab.classList.toggle('con-sombra', window.scrollY > 8);
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  /* ---------------- Sección activa en el menú y animaciones ---------------- */
  if ('IntersectionObserver' in window) {
    var enlaces = {};
    menu.querySelectorAll('a[href^="#"]').forEach(function (a) { enlaces[a.getAttribute('href').slice(1)] = a; });
    var obsSeccion = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(enlaces).forEach(function (k) { enlaces[k].classList.toggle('activo', k === en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { obsSeccion.observe(s); });

    var obsAparecer = new IntersectionObserver(function (entradas, o) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); o.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.aparecer').forEach(function (el) { obsAparecer.observe(el); });

    if (flotante && contacto) {
      new IntersectionObserver(function (e) { flotante.classList.toggle('oculto', e[0].isIntersecting); }, { threshold: 0.25 }).observe(contacto);
    }
  } else {
    document.querySelectorAll('.aparecer').forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------------- Acceso administrativo discreto ---------------- */
  // Engrane al final de la página: abre el inicio de sesión del panel (Apps Script).
  var engrane = document.getElementById('engrane');
  var url = String(CFG.APPS_SCRIPT_URL || '').trim();
  if (engrane) {
    if (/^https:\/\/script\.google\.com\/.+\/exec$/.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) {
      engrane.href = url;
    } else {
      // Aún no se pega la URL de Apps Script en js/config.js: el engrane se ve, pero avisa en lugar de abrir.
      engrane.removeAttribute('target');
      engrane.addEventListener('click', function (e) {
        e.preventDefault();
        alert('El panel aún no está conectado.\nPega la URL de tu aplicación de Apps Script (termina en /exec) en js/config.js → APPS_SCRIPT_URL.');
      });
    }
  }

  /* ---------------- Año del pie ---------------- */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();
})();
