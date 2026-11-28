/* ==========================================================================
   INVITA XALAPA — Paquetes, servicios adicionales y cotizador
   --------------------------------------------------------------------------
   TODOS LOS PRECIOS ESTÁN EN «PRECIOS» (abajo). Para actualizar un precio,
   un paquete o un servicio, cambia solo ese bloque: las tarjetas de paquetes,
   la lista de servicios, el cotizador, el PDF y el JPG se actualizan solos.

   Este archivo es independiente: no usa ni modifica el catálogo, el panel
   administrativo ni Google Apps Script.
   ========================================================================== */
(function () {
  'use strict';

  /* ======================================================================
     PRECIOS — único lugar para editar (pesos mexicanos, MXN)
     ====================================================================== */
  var PRECIOS = {
    moneda: 'MXN',

    /* Componentes con los que se arma una invitación (también desde cero).
       La suma de los componentes de cada paquete es igual a su precio. */
    componentes: [
      { id: 'diseno',     nombre: 'Diseño y estructura',                    precio: 150, requeridoDesdeCero: true },
      { id: 'portada',    nombre: 'Portada o fotografía',                   precio: 50 },
      { id: 'nombre',     nombre: 'Nombre y título del evento',             precio: 50 },
      { id: 'fecha',      nombre: 'Fecha, lugar y dirección',               precio: 50 },
      { id: 'whatsapp',   nombre: 'Confirmación por WhatsApp',              precio: 100 },
      { id: 'sobre',      nombre: 'Sobre animado',                          precio: 150 },
      { id: 'musica',     nombre: 'Música de fondo',                        precio: 50 },
      { id: 'cuenta',     nombre: 'Cuenta regresiva',                       precio: 50 },
      { id: 'mapa',       nombre: 'Ubicación Google Maps',                  precio: 50 },
      { id: 'galeria10',  nombre: 'Galería de hasta 10 fotografías',        precio: 100 },
      { id: 'video',      nombre: 'Video integrado',                        precio: 150 },
      { id: 'regalos',    nombre: 'Mesa de regalos',                        precio: 50 },
      { id: 'panel',      nombre: 'Panel administrativo de invitados',      precio: 150 },
      { id: 'animadv',    nombre: 'Animaciones e interacciones avanzadas',  precio: 50 }
    ],

    paquetes: [
      {
        id: 'basico', nombre: 'Básico', precio: 400,
        resumen: 'Lo esencial, con un diseño cuidado.',
        componentes: ['diseno', 'portada', 'nombre', 'fecha', 'whatsapp'],
        caracteristicas: [
          'Diseño de invitación digital', 'Fotografía o imagen de portada', 'Nombre de la persona o pareja',
          'Título del evento', 'Fecha del evento', 'Nombre del lugar', 'Dirección del evento',
          'Botón de confirmación por WhatsApp'
        ]
      },
      {
        id: 'intermedio', nombre: 'Intermedio', precio: 800,
        resumen: 'Una experiencia completa para tus invitados.',
        componentes: ['diseno', 'portada', 'nombre', 'fecha', 'whatsapp', 'sobre', 'musica', 'cuenta', 'mapa', 'galeria10'],
        caracteristicas: [
          'Diseño de invitación digital', 'Fotografía o imagen de portada', 'Nombre de la persona o pareja',
          'Título del evento', 'Fecha del evento', 'Nombre del lugar', 'Dirección del evento',
          'Botón de confirmación por WhatsApp', 'Introducción animada con sobre', 'Música de fondo',
          'Cuenta regresiva', 'Enlace de ubicación mediante Google Maps', 'Galería de hasta 10 fotografías'
        ]
      },
      {
        id: 'pro', nombre: 'Pro', precio: 1200,
        resumen: 'Todo para organizar y sorprender.',
        componentes: ['diseno', 'portada', 'nombre', 'fecha', 'whatsapp', 'sobre', 'musica', 'cuenta', 'mapa', 'galeria10', 'video', 'regalos', 'panel', 'animadv'],
        caracteristicas: [
          'Diseño de invitación digital', 'Fotografía o imagen de portada', 'Nombre de la persona o pareja',
          'Título del evento', 'Fecha del evento', 'Nombre del lugar', 'Dirección del evento',
          'Botón de confirmación por WhatsApp', 'Introducción animada con sobre', 'Música de fondo',
          'Cuenta regresiva', 'Enlace de ubicación mediante Google Maps', 'Galería de hasta 10 fotografías',
          'Video integrado en la invitación', 'Mesa de regalos con enlaces personalizados',
          'Panel administrativo para gestión de invitados y confirmaciones', 'Animaciones e interacciones especiales',
          'Efectos de aparición, transiciones y movimientos personalizados'
        ]
      }
    ],

    /* Servicios adicionales (se pueden sumar a cualquier paquete o a una invitación desde cero).
       grupo: los servicios del mismo grupo son excluyentes (solo se elige uno).
       reemplaza: componente que este servicio sustituye (no se cobra dos veces).
       cubiertoPor: componente que ya ofrece esta función (si está incluido, el servicio no se cobra). */
    adicionales: [
      { id: 'galinf',   nombre: 'Galería fotográfica infinita', precio: 300, reemplaza: 'galeria10',
        descripcion: 'Galería para mostrar una cantidad amplia de fotografías del evento.' },
      { id: 'galefx',   nombre: 'Galería personalizada con efectos', precio: 300,
        descripcion: 'Galería con presentación visual personalizada y efectos especiales incluidos en el precio.' },
      { id: 'pases',    nombre: 'Generador de pases personalizados', precio: 300,
        descripcion: 'Pases individuales, familiares o generales, con enlaces personalizados y cantidad de asistentes autorizados.' },
      { id: 'conteo',   nombre: 'Sistema general de confirmación y conteo de invitados', precio: 300, cubiertoPor: 'panel',
        descripcion: 'Registro de confirmaciones y consulta de cuántas personas asistirán. Independiente del generador de pases.' },
      { id: 'mesas',    nombre: 'Asignación de mesas', precio: 300,
        descripcion: 'Sistema para organizar invitados y asignarlos a mesas.' },
      { id: 'qr',       nombre: 'Validación de acceso mediante códigos QR', precio: 300,
        descripcion: 'Sistema para validar los pases de los invitados mediante códigos QR.' },
      { id: 'animbas',  nombre: 'Animaciones básicas', precio: 150, grupo: 'animacion',
        detalle: ['Apariciones sencillas', 'Desvanecimientos', 'Movimientos simples', 'Efectos hover', 'Transiciones'] },
      { id: 'animcomp', nombre: 'Animaciones complejas', precio: 300, grupo: 'animacion',
        detalle: ['Secuencias de animación', 'Parallax', 'Elementos flotantes', 'Pétalos o partículas', 'Efectos activados al desplazarse', 'Transiciones personalizadas'] },
      { id: 'animpro',  nombre: 'Animaciones Pro', precio: 500, grupo: 'animacion',
        detalle: ['Secuencias interactivas personalizadas', 'Animaciones de apertura y cierre', 'Animaciones en múltiples capas', 'Navegación animada', 'Interacciones personalizadas', 'Efectos visuales especiales'] }
    ],

    tiposEvento: ['Boda', 'XV años', 'Bautizo', 'Baby shower', 'Cumpleaños', 'Otra celebración']
  };
  window.INVITA_PRECIOS = PRECIOS;

  /* ======================================================================
     Utilidades
     ====================================================================== */
  var CFG = window.INVITA_CONFIG || {};
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dinero(n) { return '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 }); }
  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  var COMP = function (id) { return porId(PRECIOS.componentes, id); };
  var PAQ = function (id) { return porId(PRECIOS.paquetes, id); };
  var ADI = function (id) { return porId(PRECIOS.adicionales, id); };
  var ICONO_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';

  /* ======================================================================
     Paquetes y servicios (presentación)
     ====================================================================== */
  function renderPaquetes() {
    var caja = $('#paq-rejilla'); if (!caja) return;
    caja.innerHTML = PRECIOS.paquetes.map(function (p) {
      return '<article class="paquete paquete-' + esc(p.id) + '">' +
        '<header class="paquete-cab"><h3>' + esc(p.nombre) + '</h3><p class="paquete-resumen">' + esc(p.resumen) + '</p>' +
        '<p class="paquete-precio"><span>' + dinero(p.precio) + '</span> <small>' + PRECIOS.moneda + '</small></p></header>' +
        '<ul class="paquete-lista">' + p.caracteristicas.map(function (c) { return '<li>' + ICONO_OK + '<span>' + esc(c) + '</span></li>'; }).join('') + '</ul>' +
        '<button class="btn ' + (p.id === 'pro' ? 'btn-claro' : 'btn-primario') + ' paquete-btn" type="button" data-cotizar="' + esc(p.id) + '">Cotizar con ' + esc(p.nombre) + '</button>' +
      '</article>';
    }).join('');
  }

  function renderAdicionales() {
    var a = $('#adic-lista'), b = $('#anim-lista'); if (!a || !b) return;
    a.innerHTML = PRECIOS.adicionales.filter(function (s) { return !s.grupo; }).map(function (s) {
      return '<article class="adic"><div class="adic-txt"><h4>' + esc(s.nombre) + '</h4><p>' + esc(s.descripcion) + '</p></div>' +
        '<p class="adic-precio">' + dinero(s.precio) + ' <small>' + PRECIOS.moneda + '</small></p></article>';
    }).join('');
    b.innerHTML = PRECIOS.adicionales.filter(function (s) { return s.grupo === 'animacion'; }).map(function (s) {
      return '<article class="anim"><h4>' + esc(s.nombre) + '</h4><p class="adic-precio">' + dinero(s.precio) + ' <small>' + PRECIOS.moneda + '</small></p>' +
        '<ul>' + s.detalle.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></article>';
    }).join('');
  }

  /* ======================================================================
     Cotizador: estado y cálculo
     ====================================================================== */
  var E = { base: '', extras: {}, adic: {}, cliente: '', evento: '' };

  function limpiar() {
    E.base = ''; E.extras = {}; E.adic = {}; E.cliente = ''; E.evento = '';
    var n = $('#coti-cliente'), ev = $('#coti-evento');
    if (n) n.value = ''; if (ev) ev.value = '';
    pintar();
  }

  function elegirBase(id) {
    E.base = id;
    // Los extras que el paquete ya incluye se quitan: no se cobran dos veces.
    var p = PAQ(id);
    if (p) p.componentes.forEach(function (c) { delete E.extras[c]; });
    if (id === 'cero') PRECIOS.componentes.forEach(function (c) { if (c.requeridoDesdeCero) E.extras[c.id] = true; });
    pintar();
  }

  /** Componentes que el cliente tendrá (incluidos en el paquete + agregados). */
  function componentesEfectivos() {
    var set = {};
    var p = PAQ(E.base);
    if (p) p.componentes.forEach(function (c) { set[c] = 'incluido'; });
    Object.keys(E.extras).forEach(function (c) { if (!set[c]) set[c] = 'agregado'; });
    return set;
  }

  /** Estado de cada servicio adicional según las reglas (cubierto, reemplazos, grupos). */
  function estadoAdicional(s, efectivos) {
    if (s.cubiertoPor && efectivos[s.cubiertoPor]) return { bloqueado: true, nota: 'Incluido en tu selección (' + COMP(s.cubiertoPor).nombre + ')' };
    return { bloqueado: false, nota: '' };
  }

  /** Cálculo completo: líneas con precio individual, subtotales y total. */
  function calcular() {
    var lineas = [], subtotalBase = 0, subtotalAdic = 0;
    var efectivos = componentesEfectivos();
    var p = PAQ(E.base);
    var reemplazados = {};
    PRECIOS.adicionales.forEach(function (s) { if (E.adic[s.id] && s.reemplaza) reemplazados[s.reemplaza] = s.id; });

    if (p) {
      lineas.push({ tipo: 'paquete', concepto: 'Paquete ' + p.nombre, precio: p.precio, detalle: p.caracteristicas });
      subtotalBase += p.precio;
    }
    PRECIOS.componentes.forEach(function (c) {
      if (efectivos[c.id] !== 'agregado') return;
      if (reemplazados[c.id]) return; // sustituido por un servicio adicional: no se cobra
      lineas.push({ tipo: 'componente', concepto: c.nombre, precio: c.precio });
      subtotalBase += c.precio;
    });
    PRECIOS.adicionales.forEach(function (s) {
      if (!E.adic[s.id]) return;
      if (estadoAdicional(s, efectivos).bloqueado) return;
      lineas.push({ tipo: 'adicional', concepto: s.nombre, precio: s.precio, detalle: s.detalle || null });
      subtotalAdic += s.precio;
    });
    return {
      tipo: p ? 'Paquete' : (E.base === 'cero' ? 'Invitación personalizada desde cero' : ''),
      paquete: p ? p.nombre : '',
      lineas: lineas, subtotalBase: subtotalBase, subtotalAdic: subtotalAdic,
      total: subtotalBase + subtotalAdic, efectivos: efectivos, reemplazados: reemplazados
    };
  }

  /** Sugiere un paquete si cubre todo lo elegido por el mismo precio o menos. */
  function sugerencia(c) {
    if (!E.base) return null;
    var elegidos = Object.keys(c.efectivos).filter(function (k) { return !c.reemplazados[k]; });
    var mejor = null;
    PRECIOS.paquetes.forEach(function (p) {
      if (p.id === E.base) return;
      var cubre = elegidos.every(function (k) { return p.componentes.indexOf(k) > -1; });
      if (cubre && p.precio <= c.subtotalBase && (!mejor || p.precio < mejor.precio)) mejor = p;
    });
    return mejor;
  }

  /* ======================================================================
     Cotizador: interfaz
     ====================================================================== */
  function construir() {
    var pasos = $('#coti-pasos'); if (!pasos) return;
    var bases = PRECIOS.paquetes.map(function (p) {
      return '<button type="button" class="base" data-base="' + esc(p.id) + '" aria-pressed="false"><b>' + esc(p.nombre) + '</b><span>' + dinero(p.precio) + '</span></button>';
    }).join('') + '<button type="button" class="base" data-base="cero" aria-pressed="false"><b>Desde cero</b><span>Tú eliges</span></button>';

    pasos.innerHTML =
      '<fieldset class="paso-coti"><legend><span class="num">1</span>¿Cómo quieres empezar?</legend><div class="bases">' + bases + '</div></fieldset>' +
      '<fieldset class="paso-coti" id="coti-componentes-paso"><legend><span class="num">2</span>Elementos de tu invitación</legend>' +
        '<p class="coti-ayuda" id="coti-componentes-ayuda">Elige primero un paquete o «Desde cero».</p>' +
        '<div class="opciones" id="coti-componentes"></div></fieldset>' +
      '<fieldset class="paso-coti"><legend><span class="num">3</span>Servicios adicionales</legend>' +
        '<div class="opciones" id="coti-adicionales"></div></fieldset>' +
      '<fieldset class="paso-coti"><legend><span class="num">4</span>Tus datos <small>(opcional)</small></legend>' +
        '<div class="coti-datos"><label><span>Nombre</span><input id="coti-cliente" type="text" maxlength="60" autocomplete="name" placeholder="Tu nombre"></label>' +
        '<label><span>Tipo de evento</span><select id="coti-evento"><option value="">Selecciona…</option>' +
        PRECIOS.tiposEvento.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></label></div></fieldset>';

    pasos.addEventListener('click', function (e) {
      var b = e.target.closest('[data-base]');
      if (b) return elegirBase(b.getAttribute('data-base'));
    });
    pasos.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches('[data-comp]')) {
        var id = t.getAttribute('data-comp');
        if (t.checked) E.extras[id] = true; else delete E.extras[id];
        pintar();
      } else if (t.matches('[data-adic]')) {
        var s = ADI(t.getAttribute('data-adic'));
        if (t.checked) {
          if (s.grupo) PRECIOS.adicionales.forEach(function (o) { if (o.grupo === s.grupo && o.id !== s.id) delete E.adic[o.id]; });
          E.adic[s.id] = true;
          if (s.reemplaza) delete E.extras[s.reemplaza];
        } else delete E.adic[s.id];
        pintar();
      } else if (t.id === 'coti-evento') { E.evento = t.value; pintar(); }
    });
    pasos.addEventListener('input', function (e) {
      if (e.target.id === 'coti-cliente') { E.cliente = e.target.value; pintarResumen(calcular()); }
    });

    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cotizar]');
      if (!b) return;
      elegirBase(b.getAttribute('data-cotizar'));
      var y = $('#cotizador').getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });

    $('#coti-resumen').addEventListener('click', function (e) {
      var a = e.target.closest('[data-accion]'); if (!a) return;
      var acc = a.getAttribute('data-accion');
      if (acc === 'limpiar') return limpiar();
      if (acc === 'cambiar') return elegirBase(a.getAttribute('data-paquete'));
      if (acc === 'pdf') return exportar('pdf', a);
      if (acc === 'jpg') return exportar('jpg', a);
      if (acc === 'compartir') return compartir(a);
    });
  }

  function pintar() {
    var c = calcular();
    // Bases
    document.querySelectorAll('#coti-pasos .base').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-base') === E.base));
    });
    // Componentes
    var pc = PAQ(E.base);
    $('#coti-componentes-ayuda').textContent = !E.base ? 'Elige primero un paquete o «Desde cero».'
      : (pc ? 'Lo marcado como «Incluido» ya está en el paquete ' + pc.nombre + '. Puedes agregar otros elementos.' : 'Selecciona los elementos que quieres en tu invitación.');
    $('#coti-componentes').innerHTML = !E.base ? '' : PRECIOS.componentes.map(function (k) {
      var incluido = pc && pc.componentes.indexOf(k.id) > -1;
      var reemplazado = c.reemplazados[k.id];
      var requerido = E.base === 'cero' && k.requeridoDesdeCero;
      var marcado = incluido || (!!E.extras[k.id] && !reemplazado);
      var nota = incluido ? 'Incluido' : reemplazado ? 'Cubierto por ' + ADI(reemplazado).nombre : requerido ? dinero(k.precio) + ' · necesario' : dinero(k.precio);
      return '<label class="opcion' + (incluido || reemplazado ? ' fija' : '') + '"><input type="checkbox" data-comp="' + k.id + '"' +
        (marcado ? ' checked' : '') + (incluido || reemplazado || requerido ? ' disabled' : '') + '><span class="caja" aria-hidden="true">' + ICONO_OK + '</span>' +
        '<span class="opcion-txt">' + esc(k.nombre) + '</span><span class="opcion-precio">' + esc(nota) + '</span></label>';
    }).join('');
    // Adicionales
    $('#coti-adicionales').innerHTML = PRECIOS.adicionales.map(function (s) {
      var st = estadoAdicional(s, c.efectivos);
      var marcado = !!E.adic[s.id] && !st.bloqueado;
      var nota = st.bloqueado ? 'Incluido' : dinero(s.precio);
      var extra = s.grupo ? '<small class="opcion-sub">Elige un solo nivel de animación</small>' : (st.nota ? '<small class="opcion-sub">' + esc(st.nota) + '</small>' : '');
      return '<label class="opcion' + (st.bloqueado ? ' fija' : '') + '"><input type="checkbox" data-adic="' + s.id + '"' + (marcado ? ' checked' : '') + (st.bloqueado ? ' disabled' : '') + '>' +
        '<span class="caja" aria-hidden="true">' + ICONO_OK + '</span><span class="opcion-txt">' + esc(s.nombre) + extra + '</span><span class="opcion-precio">' + esc(nota) + '</span></label>';
    }).join('');
    pintarResumen(c);
  }

  /** Barra fija con el total en pantallas medianas y chicas (el resumen queda debajo de las opciones). */
  var barra = null;
  function barraTotal() {
    if (barra || !('IntersectionObserver' in window)) return;
    barra = document.createElement('div');
    barra.className = 'coti-barra';
    barra.setAttribute('aria-hidden', 'true');
    barra.innerHTML = '<div><span id="coti-barra-tipo">Tu cotización</span><b id="coti-barra-total">$0</b></div><a class="btn btn-claro" href="#coti-resumen">Ver resumen</a>';
    document.body.appendChild(barra);
    var enCotizador = false, resumenVisible = false;
    function actualizar() {
      var ver = enCotizador && !resumenVisible && !!E.base;
      barra.classList.toggle('visible', ver);
      document.body.classList.toggle('con-barra-coti', ver && getComputedStyle(barra).display !== 'none');
    }
    new IntersectionObserver(function (e) { enCotizador = e[0].isIntersecting; actualizar(); }, { rootMargin: '-30% 0px -10% 0px' }).observe($('#coti-pasos'));
    new IntersectionObserver(function (e) { resumenVisible = e[0].isIntersecting; actualizar(); }, { threshold: 0.15 }).observe($('#coti-resumen'));
    barra.actualizar = actualizar;
  }

  function pintarResumen(c) {
    if (barra) {
      $('#coti-barra-total').textContent = dinero(c.total) + ' MXN';
      $('#coti-barra-tipo').textContent = c.paquete ? 'Paquete ' + c.paquete : (E.base === 'cero' ? 'Desde cero' : 'Tu cotización');
      barra.actualizar();
    }
    var r = $('#coti-resumen');
    var hay = c.lineas.length > 0;
    var sug = sugerencia(c);
    var lineas = c.lineas.map(function (l) {
      return '<li><span>' + esc(l.concepto) + '</span><b>' + dinero(l.precio) + '</b></li>';
    }).join('');
    var tipo = c.tipo ? (c.paquete ? 'Paquete ' + c.paquete : c.tipo) : 'Sin seleccionar';
    r.innerHTML =
      '<p class="resumen-eyebrow">Tu cotización</p>' +
      '<p class="resumen-tipo">' + esc(tipo) + (E.evento ? ' · ' + esc(E.evento) : '') + '</p>' +
      (hay ? '<ul class="resumen-lineas">' + lineas + '</ul>' : '<p class="resumen-vacio">Elige un paquete o «Desde cero» para empezar.</p>') +
      (sug ? '<p class="resumen-sugerencia">Con el paquete <b>' + esc(sug.nombre) + '</b> (' + dinero(sug.precio) + ') tienes todo esto' + (sug.precio < c.subtotalBase ? ' por menos' : '') + '. <button type="button" class="enlace" data-accion="cambiar" data-paquete="' + esc(sug.id) + '">Usar paquete ' + esc(sug.nombre) + '</button></p>' : '') +
      '<dl class="resumen-totales">' +
        '<div><dt>Subtotal ' + (c.paquete ? 'paquete' : 'invitación') + (c.paquete && c.lineas.some(function (l) { return l.tipo === 'componente'; }) ? ' y elementos' : '') + '</dt><dd>' + dinero(c.subtotalBase) + '</dd></div>' +
        '<div><dt>Subtotal servicios adicionales</dt><dd>' + dinero(c.subtotalAdic) + '</dd></div>' +
        '<div class="total"><dt>Total</dt><dd><span id="coti-total">' + dinero(c.total) + '</span> <small>' + PRECIOS.moneda + '</small></dd></div>' +
      '</dl>' +
      '<div class="resumen-acciones">' +
        '<button type="button" class="btn btn-primario" data-accion="compartir"' + (hay ? '' : ' disabled') + '>' + ICONO_WA + ' Compartir por WhatsApp</button>' +
        '<div class="resumen-descargas"><button type="button" class="btn btn-linea" data-accion="pdf"' + (hay ? '' : ' disabled') + '>Descargar PDF</button>' +
        '<button type="button" class="btn btn-linea" data-accion="jpg"' + (hay ? '' : ' disabled') + '>Descargar JPG</button></div>' +
        '<button type="button" class="enlace resumen-limpiar" data-accion="limpiar">Limpiar selección</button>' +
      '</div>' +
      '<p class="resumen-nota" id="coti-nota">Los detalles y el pago se acuerdan por WhatsApp (transferencia bancaria).</p>';
  }
  var ICONO_WA = '<svg class="ico-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 000-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.3c0-.1-.2-.2-.5-.3z"/></svg>';

  /* ======================================================================
     Documento de cotización (datos comunes a PDF y JPG)
     ====================================================================== */
  function documento() {
    var c = calcular();
    var ahora = new Date();
    var p2 = function (n) { return ('0' + n).slice(-2); };
    var azar = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967295);
    var folio = 'IX-' + String(ahora.getFullYear()).slice(2) + p2(ahora.getMonth() + 1) + p2(ahora.getDate()) + '-' + azar.toString(36).toUpperCase().slice(-5).padStart(5, '0');
    var num = String(CFG.WHATSAPP || '529613805924').replace(/\D/g, '');
    var tel = (num.length === 12 ? num.slice(2) : num.slice(-10)).replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
    return {
      calc: c, folio: folio,
      fecha: ahora.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }),
      cliente: (E.cliente || '').trim(), evento: E.evento || '',
      tipo: c.paquete ? 'Paquete ' + c.paquete : c.tipo,
      whatsapp: tel, numero: num
    };
  }

  /* ---------------- Recursos para dibujar (logotipo y tipografías) ---------------- */
  var logoPromesa = null;
  function cargarRecursos() {
    if (!logoPromesa) {
      logoPromesa = new Promise(function (resolver) {
        var img = new Image();
        img.onload = function () { resolver(img); };
        img.onerror = function () { resolver(null); };
        img.src = 'assets/img/logo-invita-xalapa-960.png';
      });
    }
    var fuentes = [];
    if (document.fonts && document.fonts.load) {
      ['500 40px "Cormorant Garamond"', '700 30px "Epilogue"', '400 30px "Nunito"', '400 40px "Great Vibes"'].forEach(function (f) {
        fuentes.push(document.fonts.load(f).catch(function () {}));
      });
    }
    return Promise.all([logoPromesa].concat(fuentes)).then(function (r) { return r[0]; });
  }

  var COL = { vino: '#5E184F', hondo: '#3D0F33', rosa: '#DE497C', tinta: '#38152F', tinta2: '#6C5064', tinta3: '#9A8291', hilo: '#E8DCD0', marfil: '#FBF7F2', bruma: '#F8E9EC', beige: '#EFE4D8' };
  var F = {
    serif: function (px) { return '500 ' + px + 'px "Cormorant Garamond", Georgia, serif'; },
    titulo: function (px) { return '700 ' + px + 'px "Epilogue", "Segoe UI", Arial, sans-serif'; },
    texto: function (px) { return '400 ' + px + 'px "Nunito", "Segoe UI", Arial, sans-serif'; },
    script: function (px) { return '400 ' + px + 'px "Great Vibes", cursive'; }
  };

  /** Divide un texto en renglones que caben en «ancho». */
  function renglones(ctx, texto, ancho) {
    var palabras = String(texto).split(/\s+/), lineas = [], actual = '';
    palabras.forEach(function (p) {
      var prueba = actual ? actual + ' ' + p : p;
      if (ctx.measureText(prueba).width > ancho && actual) { lineas.push(actual); actual = p; } else actual = prueba;
    });
    if (actual) lineas.push(actual);
    return lineas;
  }
  function espaciado(ctx, texto, x, y, sep, alinear) {
    // texto con separación entre letras (compatible con todos los navegadores)
    var ancho = 0, i;
    for (i = 0; i < texto.length; i++) ancho += ctx.measureText(texto[i]).width + (i < texto.length - 1 ? sep : 0);
    var cx = alinear === 'center' ? x - ancho / 2 : alinear === 'right' ? x - ancho : x;
    var prev = ctx.textAlign; ctx.textAlign = 'left';
    for (i = 0; i < texto.length; i++) { ctx.fillText(texto[i], cx, y); cx += ctx.measureText(texto[i]).width + sep; }
    ctx.textAlign = prev;
  }
  function rectRedondo(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------------- PDF A4 (una o más páginas) ---------------- */
  var A4 = { w: 1654, h: 2339 }; // 200 ppp
  function paginasA4(doc, logo) {
    var M = 140, W = A4.w, H = A4.h, ancho = W - M * 2;
    var paginas = [], ctx, y;
    function nueva(primera) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      ctx = cv.getContext('2d'); paginas.push(cv);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = COL.vino; ctx.fillRect(0, 0, W, 14);
      ctx.fillStyle = COL.rosa; ctx.fillRect(0, 14, W, 5);
      y = 110;
      if (primera) {
        if (logo) { var lw = 300, lh = lw * logo.height / logo.width; ctx.drawImage(logo, M, y - 30, lw, lh); }
        ctx.textAlign = 'right'; ctx.fillStyle = COL.tinta3; ctx.font = F.titulo(24);
        espaciado(ctx, 'FOLIO', W - M, y + 20, 5, 'right');
        ctx.fillStyle = COL.hondo; ctx.font = F.titulo(40); ctx.fillText(doc.folio, W - M, y + 70);
        ctx.fillStyle = COL.tinta2; ctx.font = F.texto(28); ctx.fillText(doc.fecha, W - M, y + 112);
        y += 265;
        ctx.textAlign = 'left'; ctx.fillStyle = COL.rosa; ctx.font = F.titulo(26);
        espaciado(ctx, 'INVITA XALAPA · INVITACIONES DIGITALES', M, y, 6);
        y += 76; ctx.fillStyle = COL.hondo;
        var tt = 'COTIZACIÓN DE INVITACIÓN DIGITAL', tam = 70; ctx.font = F.serif(tam);
        while (ctx.measureText(tt).width > ancho && tam > 40) { tam -= 2; ctx.font = F.serif(tam); }
        ctx.fillText(tt, M, y);
        y += 40; ctx.fillStyle = COL.hilo; ctx.fillRect(M, y, ancho, 2); y += 70;
        var datos = [['Cliente', doc.cliente || '—'], ['Tipo de evento', doc.evento || '—'], ['Cotización', doc.tipo]];
        datos.forEach(function (d, i) {
          var x = M + i * (ancho / 3);
          ctx.fillStyle = COL.tinta3; ctx.font = F.titulo(22); espaciado(ctx, d[0].toUpperCase(), x, y, 4);
          ctx.fillStyle = COL.tinta; ctx.font = F.texto(32);
          renglones(ctx, d[1], ancho / 3 - 30).slice(0, 2).forEach(function (l, k) { ctx.fillText(l, x, y + 48 + k * 40); });
        });
        y += 140;
      } else {
        if (logo) { var lw2 = 170, lh2 = lw2 * logo.height / logo.width; ctx.drawImage(logo, M, y - 40, lw2, lh2); }
        ctx.textAlign = 'right'; ctx.fillStyle = COL.tinta2; ctx.font = F.texto(26);
        ctx.fillText('Cotización ' + doc.folio + ' · continuación', W - M, y + 30); ctx.textAlign = 'left';
        y += 170;
      }
    }
    function espacio(alto, limite) { if (y + alto > (limite || H - 330)) { pie(); nueva(false); } }
    function pie() {
      ctx.textAlign = 'center'; ctx.fillStyle = COL.tinta3; ctx.font = F.texto(24);
      ctx.fillText('Página ' + paginas.length, W / 2, H - 60); ctx.textAlign = 'left';
    }
    nueva(true);
    // Encabezado de tabla
    function encabezadoTabla(titulo) {
      espacio(140);
      ctx.fillStyle = COL.rosa; ctx.font = F.titulo(24); espaciado(ctx, titulo.toUpperCase(), M, y, 5);
      ctx.textAlign = 'right'; ctx.fillStyle = COL.tinta3; ctx.fillText('IMPORTE (MXN)', W - M, y); ctx.textAlign = 'left';
      y += 26; ctx.fillStyle = COL.vino; ctx.fillRect(M, y, ancho, 3); y += 58;
    }
    function fila(concepto, precio, detalle) {
      ctx.font = F.texto(32);
      var lineas = renglones(ctx, concepto, ancho - 280);
      var det = [];
      if (detalle && detalle.length) { ctx.font = F.texto(25); det = renglones(ctx, detalle.join(' · '), ancho - 280); }
      var alto = lineas.length * 42 + det.length * 34 + 34;
      espacio(alto);
      ctx.fillStyle = COL.tinta; ctx.font = F.texto(32);
      lineas.forEach(function (l, i) { ctx.fillText(l, M, y + i * 42); });
      ctx.textAlign = 'right'; ctx.font = F.titulo(32); ctx.fillStyle = COL.hondo; ctx.fillText(dinero(precio), W - M, y); ctx.textAlign = 'left';
      var yy = y + lineas.length * 42;
      if (det.length) { ctx.fillStyle = COL.tinta2; ctx.font = F.texto(25); det.forEach(function (l, i) { ctx.fillText(l, M, yy + i * 34 - 4); }); yy += det.length * 34; }
      y = yy + 4; ctx.fillStyle = COL.hilo; ctx.fillRect(M, y - 20, ancho, 2); y += 32;
    }
    var base = doc.calc.lineas.filter(function (l) { return l.tipo !== 'adicional'; });
    var adic = doc.calc.lineas.filter(function (l) { return l.tipo === 'adicional'; });
    if (base.length) {
      encabezadoTabla(doc.calc.paquete ? 'Paquete y elementos' : 'Componentes de la invitación');
      base.forEach(function (l) { fila(l.concepto, l.precio, l.tipo === 'paquete' ? ['Incluye: ' + l.detalle.join(', ')] : null); });
    }
    if (adic.length) {
      y += 20; encabezadoTabla('Servicios adicionales');
      adic.forEach(function (l) { fila(l.concepto, l.precio, l.detalle ? ['Incluye: ' + l.detalle.join(', ')] : null); });
    }
    // Totales
    espacio(240, H - 295);
    y += 10;
    var tx = W - M - 640;
    [['Subtotal ' + (doc.calc.paquete ? 'paquete y elementos' : 'invitación'), doc.calc.subtotalBase], ['Subtotal servicios adicionales', doc.calc.subtotalAdic]].forEach(function (t) {
      ctx.fillStyle = COL.tinta2; ctx.font = F.texto(30); ctx.fillText(t[0], tx, y);
      ctx.textAlign = 'right'; ctx.fillStyle = COL.tinta; ctx.fillText(dinero(t[1]), W - M, y); ctx.textAlign = 'left'; y += 48;
    });
    rectRedondo(ctx, tx - 40, y - 20, 640 + 40, 130, 22); ctx.fillStyle = COL.vino; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = F.titulo(30); ctx.fillText('TOTAL', tx, y + 62);
    ctx.textAlign = 'right'; ctx.font = F.titulo(58); ctx.fillText(dinero(doc.calc.total) + ' MXN', W - M - 30, y + 70); ctx.textAlign = 'left';
    y += 170;
    // Contacto (siempre al final de la última página)
    var yc = H - 250;
    ctx.fillStyle = COL.bruma; ctx.fillRect(0, yc - 40, W, 290);
    ctx.fillStyle = COL.hondo; ctx.font = F.serif(44); ctx.fillText('¿Lista, listo para tu invitación?', M, yc + 30);
    ctx.fillStyle = COL.tinta2; ctx.font = F.texto(28);
    ctx.fillText('Escríbenos por WhatsApp: ' + doc.whatsapp + '  ·  Xalapa, Veracruz · Servicio en todo México', M, yc + 82);
    ctx.fillText('Los detalles y el pago se acuerdan por WhatsApp (transferencia bancaria). Cotización folio ' + doc.folio + '.', M, yc + 124);
    pie();
    return paginas;
  }

  /** PDF mínimo (estándar) con una imagen JPEG por página A4. Sin librerías externas. */
  function crearPdf(jpegs) {
    var enc = new TextEncoder();
    var partes = [], offsets = [], largo = 0;
    function add(x) { var b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; }
    var n = jpegs.length;
    var pw = 595.28, ph = 841.89;
    add('%PDF-1.4\n');
    add(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A])); // marca binaria estándar
    function obj(num, cuerpo, flujo) {
      offsets[num] = largo;
      add(num + ' 0 obj\n' + cuerpo);
      if (flujo) { add('\nstream\n'); add(flujo); add('\nendstream'); }
      add('\nendobj\n');
    }
    // 1 catálogo, 2 páginas, luego por página: página, contenido, imagen
    var kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>');
    jpegs.forEach(function (j, i) {
      var pag = 3 + i * 3, cont = pag + 1, img = pag + 2;
      var flujo = enc.encode('q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im' + i + ' Do Q');
      obj(pag, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im' + i + ' ' + img + ' 0 R >> >> /Contents ' + cont + ' 0 R >>');
      obj(cont, '<< /Length ' + flujo.length + ' >>', flujo);
      obj(img, '<< /Type /XObject /Subtype /Image /Width ' + j.w + ' /Height ' + j.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.bytes.length + ' >>', j.bytes);
    });
    var total = 3 + n * 3;
    var xref = largo;
    var t = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var k = 1; k < total; k++) t += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
    t += 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info << /Title (Cotizacion Invita Xalapa) /Producer (Invita Xalapa) >> >>\nstartxref\n' + xref + '\n%%EOF\n';
    add(t);
    return new Blob(partes, { type: 'application/pdf' });
  }

  function canvasABytes(cv, calidad) {
    return new Promise(function (resolver, rechazar) {
      cv.toBlob(function (b) {
        if (!b) return rechazar(new Error('No se pudo generar la imagen.'));
        b.arrayBuffer().then(function (ab) { resolver({ bytes: new Uint8Array(ab), w: cv.width, h: cv.height, blob: b }); }, rechazar);
      }, 'image/jpeg', calidad);
    });
  }

  /* ---------------- JPG vertical para WhatsApp (plantilla propia) ---------------- */
  function imagenVertical(doc, logo) {
    var W = 1440, H = 2560, M = 110;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FBF7F2'); g.addColorStop(1, '#F6EAE6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(222,73,124,.10)'; ctx.beginPath(); ctx.arc(W - 120, 260, 360, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(94,24,79,.06)'; ctx.beginPath(); ctx.arc(80, H - 420, 420, 0, Math.PI * 2); ctx.fill();
    var y = 120;
    if (logo) { var lw = 520, lh = lw * logo.height / logo.width; ctx.drawImage(logo, (W - lw) / 2, y, lw, lh); y += lh + 70; }
    ctx.textAlign = 'center';
    ctx.fillStyle = COL.rosa; ctx.font = F.titulo(30); espaciado(ctx, 'COTIZACIÓN DE INVITACIÓN DIGITAL', W / 2, y, 7, 'center');
    y += 110; ctx.fillStyle = COL.hondo;
    var tam = 96; ctx.font = F.serif(tam);
    while (ctx.measureText(doc.tipo).width > W - M * 2 && tam > 60) { tam -= 4; ctx.font = F.serif(tam); }
    ctx.fillText(doc.tipo, W / 2, y);
    if (doc.evento || doc.cliente) {
      y += 110; ctx.fillStyle = COL.rosa;
      var sub = [doc.evento, doc.cliente].filter(Boolean).join(' · '), ts = 76; ctx.font = F.script(ts);
      while (ctx.measureText(sub).width > W - M * 2 && ts > 44) { ts -= 4; ctx.font = F.script(ts); }
      ctx.fillText(sub, W / 2, y);
    }
    y += 70; ctx.fillStyle = COL.tinta2; ctx.font = F.texto(34); ctx.fillText('Folio ' + doc.folio + ' · ' + doc.fecha, W / 2, y);
    // Tarjeta de conceptos
    y += 60;
    var items = doc.calc.lineas;
    var cuerpoAlto = 2560 - y - 620;
    var fila = Math.min(74, Math.max(48, Math.floor((cuerpoAlto - 60) / Math.max(items.length, 1))));
    var fuente = Math.round(fila * 0.5);
    var alto = items.length * fila + 70;
    rectRedondo(ctx, M, y, W - M * 2, alto, 36); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = COL.hilo; ctx.lineWidth = 2; ctx.stroke();
    var yy = y + 35 + fila * 0.65;
    items.forEach(function (l, i) {
      ctx.textAlign = 'left'; ctx.fillStyle = COL.tinta; ctx.font = (l.tipo === 'paquete' ? F.titulo(fuente) : F.texto(fuente));
      var txt = l.concepto, max = W - M * 2 - 360;
      while (ctx.measureText(txt).width > max && txt.length > 4) txt = txt.slice(0, -2);
      if (txt !== l.concepto) txt = txt.replace(/\s*\S?$/, '') + '…';
      ctx.fillText(txt, M + 50, yy);
      ctx.textAlign = 'right'; ctx.fillStyle = COL.hondo; ctx.font = F.titulo(fuente); ctx.fillText(dinero(l.precio), W - M - 50, yy);
      if (i < items.length - 1) { ctx.fillStyle = COL.hilo; ctx.fillRect(M + 50, yy + fila * 0.35, W - M * 2 - 100, 2); }
      yy += fila;
    });
    y += alto + 50;
    // Total
    rectRedondo(ctx, M, y, W - M * 2, 230, 36);
    var gt = ctx.createLinearGradient(M, 0, W - M, 0); gt.addColorStop(0, COL.vino); gt.addColorStop(1, '#8C2D6E');
    ctx.fillStyle = gt; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = F.titulo(30); ctx.textAlign = 'left'; espaciado(ctx, 'TOTAL', M + 60, y + 90, 6);
    ctx.fillStyle = '#FFFFFF'; ctx.font = F.texto(30);
    ctx.fillText('Paquete y elementos ' + dinero(doc.calc.subtotalBase) + ' · Adicionales ' + dinero(doc.calc.subtotalAdic), M + 60, y + 160);
    ctx.textAlign = 'right'; ctx.font = F.titulo(92); ctx.fillText(dinero(doc.calc.total), W - M - 60, y + 135);
    ctx.font = F.titulo(30); ctx.fillText('MXN', W - M - 60, y + 185);
    // Contacto
    ctx.textAlign = 'center'; ctx.fillStyle = COL.hondo; ctx.font = F.serif(58);
    ctx.fillText('Escríbenos por WhatsApp', W / 2, H - 250);
    ctx.fillStyle = COL.vino; ctx.font = F.titulo(64); ctx.fillText(doc.whatsapp, W / 2, H - 165);
    ctx.fillStyle = COL.tinta2; ctx.font = F.texto(30); ctx.fillText('Invita Xalapa · Xalapa, Veracruz · Servicio en todo México', W / 2, H - 95);
    return cv;
  }

  /* ---------------- Exportar y compartir ---------------- */
  function nombreArchivo(doc, ext) { return 'cotizacion-invita-xalapa-' + doc.folio.toLowerCase() + '.' + ext; }

  function generar(tipo) {
    var doc = documento();
    return cargarRecursos().then(function (logo) {
      if (tipo === 'pdf') {
        var pags = paginasA4(doc, logo);
        return Promise.all(pags.map(function (cv) { return canvasABytes(cv, 0.9); })).then(function (jpegs) {
          return { doc: doc, blob: crearPdf(jpegs), nombre: nombreArchivo(doc, 'pdf'), mime: 'application/pdf' };
        });
      }
      return canvasABytes(imagenVertical(doc, logo), 0.92).then(function (j) {
        return { doc: doc, blob: j.blob, nombre: nombreArchivo(doc, 'jpg'), mime: 'image/jpeg' };
      });
    });
  }

  function descargar(r) {
    var url = URL.createObjectURL(r.blob);
    var a = document.createElement('a');
    a.href = url; a.download = r.nombre; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
  }

  function nota(texto) { var n = $('#coti-nota'); if (n) n.textContent = texto; }

  function ocupado(boton, si, texto) {
    if (!boton) return;
    if (si) { boton.setAttribute('data-texto', boton.innerHTML); boton.disabled = true; boton.textContent = texto || 'Generando…'; }
    else { boton.disabled = false; if (boton.getAttribute('data-texto')) boton.innerHTML = boton.getAttribute('data-texto'); }
  }

  function exportar(tipo, boton) {
    if (!calcular().lineas.length) return;
    ocupado(boton, true);
    generar(tipo).then(function (r) {
      descargar(r);
      nota('Descargaste la cotización ' + r.doc.folio + ' (' + (tipo === 'pdf' ? 'PDF' : 'JPG') + ').');
    }).catch(function (e) {
      nota('No se pudo generar el archivo: ' + (e && e.message ? e.message : e));
    }).finally(function () { ocupado(boton, false); });
  }

  function compartir(boton) {
    if (!calcular().lineas.length) return;
    // La imagen se genera en milisegundos, dentro del margen de activación del clic, así que el
    // navegador permite abrir WhatsApp después (y si lo bloquea, se avisa con el número).
    var puedeArchivos = !!(navigator.canShare && navigator.share && window.File);
    var ventana = null;
    ocupado(boton, true, 'Preparando…');
    generar('jpg').then(function (r) {
      var texto = 'Hola, preparé mi cotización en Invita Xalapa: ' + r.doc.tipo + ' · total ' + dinero(r.doc.calc.total) + ' MXN (folio ' + r.doc.folio + ').';
      if (puedeArchivos) {
        var archivo = new File([r.blob], r.nombre, { type: r.mime });
        if (navigator.canShare({ files: [archivo] })) {
          return navigator.share({ files: [archivo], title: 'Cotización Invita Xalapa', text: texto }).then(function () {
            nota('Compartiste la cotización ' + r.doc.folio + '.');
          }, function (err) {
            if (err && err.name === 'AbortError') { nota('Compartir cancelado.'); return; }
            return alternativa(r, texto);
          });
        }
      }
      return alternativa(r, texto);
    }).catch(function (e) {
      nota('No se pudo preparar la cotización: ' + (e && e.message ? e.message : e));
    }).finally(function () { ocupado(boton, false); });

    function alternativa(r, texto) {
      descargar(r);
      var url = 'https://wa.me/' + r.doc.numero + '?text=' + encodeURIComponent(texto + ' Te envío el archivo de la cotización que acabo de descargar.');
      ventana = window.open(url, '_blank');
      if (ventana) { try { ventana.opener = null; } catch (e) { /* sin acceso: no pasa nada */ } }
      nota('Descargamos tu cotización (' + r.nombre + '). Se abrió WhatsApp con un mensaje listo: adjunta el archivo descargado antes de enviarlo.' +
        (ventana ? '' : ' Si WhatsApp no se abrió, escríbenos al ' + r.doc.whatsapp + '.'));
    }
  }

  // Exposición para pruebas automáticas (sin efectos en la página).
  window.InvitaCotizador = { calcular: calcular, elegirBase: elegirBase, limpiar: limpiar, estado: E, generar: generar };

  renderPaquetes();
  renderAdicionales();
  construir();
  barraTotal();
  pintar();
})();
