/* ==========================================================================
   INVITA XALAPA — Catálogo dinámico
   --------------------------------------------------------------------------
   Lee las invitaciones PUBLICADAS desde Google Apps Script (JSONP, solo
   lectura) y construye filtros, tarjetas, teléfonos del inicio y precios.
   No genera ni reconstruye invitaciones: solo presenta y enlaza las URL
   registradas en el panel administrativo.
   ========================================================================== */
(function () {
  'use strict';
  var CFG = window.INVITA_CONFIG || {};
  var CLAVE_CACHE = 'invita_xalapa_catalogo_v1';
  var POR_PAGINA = Math.max(3, Number(CFG.POR_PAGINA) || 9);

  var el = {
    rejilla: document.getElementById('rejilla'),
    filtros: document.getElementById('filtros'),
    estado: document.getElementById('cat-estado'),
    verMas: document.getElementById('ver-mas'),
    buscarCaja: document.getElementById('buscar-caja'),
    buscar: document.getElementById('buscar'),
    precios: document.getElementById('precios'),
    preciosRejilla: document.getElementById('precios-rejilla'),
    preciosNota: document.getElementById('precios-nota')
  };

  var S = { datos: null, categoria: leerCategoriaUrl(), texto: '', mostrados: POR_PAGINA, origen: '' };

  /* ---------------- Utilidades ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function urlSegura(u) { return /^https:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function sinAcentos(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function alternaDrive(u) {
    var m = String(u || '').match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000' : '';
  }
  function leerCategoriaUrl() {
    try { return new URLSearchParams(location.search).get('categoria') || ''; } catch (e) { return ''; }
  }
  function guardarCategoriaUrl(slug) {
    try {
      var u = new URL(location.href);
      if (slug) u.searchParams.set('categoria', slug); else u.searchParams.delete('categoria');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  /* ---------------- Carga de datos ---------------- */
  /** JSONP: inserta un <script> con callback único; evita las restricciones CORS de Apps Script. */
  function jsonp(url, ms) {
    return new Promise(function (resolver, rechazar) {
      var nombre = '__invitaCatalogo' + Date.now().toString(36) + Math.floor(Math.random() * 1e6);
      var script = document.createElement('script');
      var terminado = false;
      var temporizador = setTimeout(function () { fin(); rechazar(new Error('tiempo')); }, ms);
      function fin() {
        terminado = true;
        clearTimeout(temporizador);
        try { delete window[nombre]; } catch (e) { window[nombre] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[nombre] = function (datos) { if (terminado) return; fin(); resolver(datos); };
      script.onerror = function () { if (terminado) return; fin(); rechazar(new Error('red')); };
      script.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'action=catalogo&callback=' + nombre + '&_=' + Date.now();
      script.async = true;
      document.head.appendChild(script);
    });
  }

  function leerCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CLAVE_CACHE) || 'null');
      if (c && c.datos && c.datos.ok && Date.now() - c.t < 7 * 24 * 3600 * 1000) return c.datos;
    } catch (e) {}
    return null;
  }
  function guardarCache(datos) {
    try { localStorage.setItem(CLAVE_CACHE, JSON.stringify({ t: Date.now(), datos: datos })); } catch (e) {}
  }

  function datosRespaldo() {
    var lista = (CFG.INVITACIONES_RESPALDO || []).slice();
    var cats = {};
    lista.forEach(function (x) {
      cats[x.categoriaSlug] = cats[x.categoriaSlug] || { nombre: x.categoria, slug: x.categoriaSlug, orden: Object.keys(cats).length + 1, total: 0 };
      cats[x.categoriaSlug].total++;
    });
    (CFG.CATEGORIAS_RESPALDO || []).forEach(function (n, k) {
      var sl = sinAcentos(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!cats[sl]) cats[sl] = { nombre: n, slug: sl, orden: k + 1, total: 0 };
      else cats[sl].orden = k + 1;
    });
    return { ok: true, invitaciones: lista, categorias: Object.keys(cats).map(function (k) { return cats[k]; }), ajustes: {}, precios: [] };
  }

  function cargar() {
    var url = String(CFG.APPS_SCRIPT_URL || '').trim();
    var enCache = leerCache();
    if (enCache) aplicar(enCache, 'cache');
    if (!url) {
      if (!enCache) aplicar(datosRespaldo(), 'respaldo');
      return;
    }
    jsonp(url, Number(CFG.TIEMPO_ESPERA_MS) || 15000).then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.invitaciones)) throw new Error((d && d.error) || 'respuesta');
      guardarCache(d);
      aplicar(d, 'servidor');
    }).catch(function (err) {
      if (window.console) console.warn('Catálogo: no se pudo actualizar desde Apps Script (' + err.message + ').');
      if (!enCache) aplicar(datosRespaldo(), 'respaldo');
    });
  }

  /* ---------------- Render ---------------- */
  function aplicar(d, origen) {
    S.datos = normalizar(d);
    S.origen = origen;
    if (window.InvitaWA) window.InvitaWA.configurar(d.ajustes || {});
    if (S.categoria && !S.datos.categorias.some(function (c) { return c.slug === S.categoria; })) S.categoria = '';
    renderCelebraciones();
    renderFiltros();
    renderRejilla();
    renderHero();
    renderPrecios(d);
    el.rejilla.setAttribute('aria-busy', 'false');
    if (origen !== 'cache') abrirPendiente();
  }

  function normalizar(d) {
    var invs = (d.invitaciones || []).filter(function (x) { return x && x.nombre && urlSegura(x.url); }).map(function (x) {
      return {
        id: String(x.id || ''), nombre: String(x.nombre), categoria: String(x.categoria || ''),
        categoriaSlug: String(x.categoriaSlug || sinAcentos(x.categoria).replace(/[^a-z0-9]+/g, '-')),
        descripcion: String(x.descripcion || ''), imagen: urlSegura(x.imagen), url: urlSegura(x.url),
        imagenes: (Array.isArray(x.imagenes) ? x.imagenes : []).map(urlSegura).filter(Boolean).slice(0, 2),
        destacado: !!x.destacado, orden: Number(x.orden) || 0
      };
    });
    var cats = (d.categorias || []).slice().sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    return { invitaciones: invs, categorias: cats };
  }

  function renderFiltros() {
    var total = S.datos.invitaciones.length;
    var html = '<button class="filtro" role="tab" data-cat="" aria-selected="' + (!S.categoria) + '">Todas<small>' + total + '</small></button>';
    S.datos.categorias.forEach(function (c) {
      if (!c.total && c.slug !== S.categoria) return;
      html += '<button class="filtro" role="tab" data-cat="' + esc(c.slug) + '" aria-selected="' + (S.categoria === c.slug) + '">' + esc(c.nombre) + '<small>' + (c.total || 0) + '</small></button>';
    });
    el.filtros.innerHTML = html;
    el.filtros.hidden = !S.datos.categorias.some(function (c) { return c.total > 0; });
    el.buscarCaja.hidden = total < 8;
  }

  function elegirCategoria(slug) {
    S.categoria = slug || '';
    S.mostrados = POR_PAGINA;
    guardarCategoriaUrl(S.categoria);
    renderFiltros();
    renderRejilla(false);
    var y = document.getElementById('invitaciones').getBoundingClientRect().top + window.scrollY - 60;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  /** Mosaico «¿Qué están festejando?»: una tarjeta por categoría, con la portada de su primer diseño. */
  function renderCelebraciones() {
    var caja = document.getElementById('cel-rejilla');
    if (!caja) return;
    caja.innerHTML = S.datos.categorias.map(function (c) {
      var primero = S.datos.invitaciones.filter(function (x) { return x.categoriaSlug === c.slug && x.imagen; })[0];
      var img = primero ? primero.imagen : '';
      return '<a class="cel' + (c.total ? '' : ' vacia') + '" href="?categoria=' + esc(c.slug) + '#invitaciones" data-cat-link="' + esc(c.slug) + '">' +
        (img ? '<span class="cel-fondo" data-fondo="' + esc(img) + '"></span>' : '') +
        window.InvitaMovil.html({ imagen: img, tamano: 'chico' }) +
        '<b>' + esc(c.nombre) + '</b><small>' + (c.total ? c.total + (c.total === 1 ? ' diseño' : ' diseños') : 'Próximamente') + '</small></a>';
    }).join('');
    caja.querySelectorAll('[data-fondo]').forEach(function (f) {
      f.style.backgroundImage = 'url("' + f.getAttribute('data-fondo').replace(/["\\]/g, '') + '")';
      f.removeAttribute('data-fondo');
    });
  }

  // Enlaces de categoría (menú y mosaico): filtran sin recargar la página.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-cat-link]');
    if (!a || !S.datos || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    var slug = a.getAttribute('data-cat-link');
    if (!S.datos.categorias.some(function (c) { return c.slug === slug; })) slug = '';
    elegirCategoria(slug);
  });

  el.filtros.addEventListener('click', function (e) {
    var b = e.target.closest('.filtro');
    if (!b) return;
    S.categoria = b.getAttribute('data-cat');
    S.mostrados = POR_PAGINA;
    guardarCategoriaUrl(S.categoria);
    el.filtros.querySelectorAll('.filtro').forEach(function (f) { f.setAttribute('aria-selected', String(f === b)); });
    renderRejilla(true);
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  });

  var temporizadorBusqueda;
  el.buscar.addEventListener('input', function () {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(function () {
      S.texto = sinAcentos(el.buscar.value.trim());
      S.mostrados = POR_PAGINA;
      renderRejilla(true);
    }, 160);
  });

  el.verMas.addEventListener('click', function () {
    S.mostrados += POR_PAGINA;
    renderRejilla(false, true);
  });

  function filtradas() {
    return S.datos.invitaciones.filter(function (x) {
      if (S.categoria && x.categoriaSlug !== S.categoria) return false;
      if (S.texto && sinAcentos(x.nombre + ' ' + x.descripcion + ' ' + x.categoria).indexOf(S.texto) === -1) return false;
      return true;
    });
  }

  function tarjeta(x, i) {
    var wa = window.InvitaWA ? window.InvitaWA.enlaceDiseno(x.nombre) : '#';
    var M = window.InvitaMovil;
    var moviles;
    if (x.imagenes.length) {
      moviles = M.html({ imagen: x.imagenes[0], tamano: 'chico', clase: 'lado lado-izq' }) +
        M.html({ imagen: x.imagen, tamano: 'chico', clase: 'centro' }) +
        M.html({ imagen: x.imagenes[1] || x.imagenes[0], tamano: 'chico', clase: 'lado lado-der' });
    } else {
      moviles = M.html({ imagen: x.imagen, tamano: 'chico', clase: 'centro' });
    }
    return '<article class="tarjeta entra" data-id="' + esc(x.id) + '" data-retraso="' + Math.min(i, 8) * 70 + '">' +
      '<a class="tarjeta-escena" href="' + esc(x.url) + '" data-ver="' + esc(x.id) + '" aria-label="Ver la invitación ' + esc(x.nombre) + ' en vista de teléfono">' +
        (x.imagen ? '<span class="tarjeta-fondo" data-fondo="' + esc(x.imagen) + '"></span>' : '') +
        '<span class="escena-moviles">' + moviles + '</span>' +
        (x.destacado ? '<span class="etiqueta">Destacado</span>' : '') +
        '<span class="escena-ver">Ábrela aquí →</span>' +
      '</a>' +
      '<div class="tarjeta-cuerpo">' +
        '<p class="tarjeta-cat">' + esc(x.categoria) + '</p>' +
        '<h3>' + esc(x.nombre) + '</h3>' +
        '<p class="tarjeta-desc">' + esc(x.descripcion) + '</p>' +
        '<div class="tarjeta-acciones">' +
          '<a class="btn btn-primario" href="' + esc(x.url) + '" data-ver="' + esc(x.id) + '">Ver invitación</a>' +
          '<a class="btn btn-wa" href="' + esc(wa) + '" target="_blank" rel="noopener" data-diseno="' + esc(x.nombre) + '">Solicitar información</a>' +
        '</div>' +
        '<a class="tarjeta-web" href="' + esc(x.url) + '" target="_blank" rel="noopener">o ábrela como página web ↗</a>' +
      '</div>' +
    '</article>';
  }

  /* «Ver invitación» y la escena abren la vista previa de teléfono con la lista filtrada actual.
     Ctrl/Cmd + clic o clic central siguen abriendo la URL en otra pestaña. */
  el.rejilla.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ver]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1 || !window.InvitaVisor) return;
    e.preventDefault();
    var lista = filtradas();
    var idx = 0;
    lista.forEach(function (x, k) { if (x.id === a.getAttribute('data-ver')) idx = k; });
    window.InvitaVisor.abrir(lista, idx);
  });

  function renderRejilla(desplazar, soloNuevas) {
    var lista = filtradas();
    var visibles = lista.slice(0, S.mostrados);
    if (!S.datos.invitaciones.length) {
      el.rejilla.innerHTML = '<div class="cat-vacio"><p><b>Muy pronto verás aquí nuestros diseños.</b></p><p>Mientras tanto, escríbenos y te compartimos ejemplos.</p><a class="btn btn-primario" data-wa="general" href="' + esc(document.querySelector('[data-wa="general"]').href) + '" target="_blank" rel="noopener">Escríbenos por WhatsApp</a></div>';
    } else if (!lista.length && S.categoria && !S.texto) {
      var nc = ''; S.datos.categorias.forEach(function (c) { if (c.slug === S.categoria) nc = c.nombre; });
      var waCat = window.InvitaWA ? window.InvitaWA.enlaceDiseno('para ' + nc) : '#';
      el.rejilla.innerHTML = '<div class="cat-vacio"><p><b>Muy pronto verás aquí nuestros diseños de ' + esc(nc) + '.</b></p><p>Escríbenos y creamos la invitación para tu celebración.</p><a class="btn btn-primario" href="' + esc(waCat) + '" target="_blank" rel="noopener">Pedir información por WhatsApp</a></div>';
    } else if (!lista.length) {
      el.rejilla.innerHTML = '<div class="cat-vacio"><p>No encontramos diseños con esa búsqueda.</p></div>';
    } else if (soloNuevas) {
      var ya = el.rejilla.children.length;
      el.rejilla.insertAdjacentHTML('beforeend', visibles.slice(ya).map(function (x, i) { return tarjeta(x, i); }).join(''));
    } else {
      el.rejilla.innerHTML = visibles.map(tarjeta).join('');
    }
    el.rejilla.querySelectorAll('[data-retraso]').forEach(function (t) {
      t.style.animationDelay = t.getAttribute('data-retraso') + 'ms';
      t.removeAttribute('data-retraso');
    });
    // Fondos difuminados: se aplican por JS para respetar la política de seguridad (sin estilos en línea con URL).
    el.rejilla.querySelectorAll('[data-fondo]').forEach(function (f) {
      f.style.backgroundImage = 'url("' + f.getAttribute('data-fondo').replace(/["\\]/g, '') + '")';
      f.removeAttribute('data-fondo');
    });
    el.verMas.hidden = lista.length <= S.mostrados;
    el.verMas.textContent = 'Ver más diseños (' + (lista.length - Math.min(S.mostrados, lista.length)) + ')';
    var nombreCat = '';
    S.datos.categorias.forEach(function (c) { if (c.slug === S.categoria) nombreCat = c.nombre; });
    el.estado.textContent = S.origen === 'respaldo' && !String(CFG.APPS_SCRIPT_URL || '') ? '' :
      (S.categoria || S.texto ? lista.length + (lista.length === 1 ? ' diseño' : ' diseños') + (nombreCat ? ' en ' + nombreCat : '') : '');
    if (desplazar) {
      var y = document.getElementById('invitaciones').getBoundingClientRect().top + window.scrollY - 70;
      if (window.scrollY > y + 200) window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  /** Teléfonos del inicio: portadas de los diseños destacados; al tocarlos se abre la invitación real dentro. */
  function renderHero() {
    var lista = S.datos.invitaciones.filter(function (x) { return x.url; });
    var orden = lista.filter(function (x) { return x.destacado; }).concat(lista.filter(function (x) { return !x.destacado; }));
    var cajas = document.querySelectorAll('.hero [data-hero]');
    cajas.forEach(function (caja) {
      var n = Number(caja.getAttribute('data-hero'));
      var x = orden.length ? orden[n % orden.length] : null;
      var frente = caja.classList.contains('hero-frente');
      if (x && caja.getAttribute('data-id') === x.id && caja.firstChild) return; // ya está
      caja.classList.remove('activo');
      caja.setAttribute('data-id', x ? x.id : '');
      caja.innerHTML = window.InvitaMovil.html({ imagen: x ? (frente ? x.imagen : (x.imagenes[0] || x.imagen)) : '', prioridad: frente, vivo: frente && !!x }) +
        (frente && x ? '<span class="hero-pie">Modelo <b>' + esc(x.nombre) + '</b><button type="button" data-pantalla aria-label="Ver ' + esc(x.nombre) + ' en pantalla completa">Pantalla completa ⤢</button></span>' : '');
      if (frente && x) {
        var movil = caja.querySelector('.movil');
        movil.setAttribute('role', 'button');
        movil.setAttribute('tabindex', '0');
        movil.setAttribute('aria-label', 'Abrir la invitación ' + x.nombre + ' dentro del teléfono');
      }
    });
    document.querySelectorAll('.hero-fonos').forEach(function (g) { g.classList.toggle('con-atras', orden.length >= 3); });
  }

  function heroItem(caja) {
    var id = caja.getAttribute('data-id');
    return S.datos.invitaciones.filter(function (x) { return x.id === id; })[0];
  }
  function activarHero(caja) {
    var x = heroItem(caja); if (!x) return;
    var movil = caja.querySelector('.movil');
    if (movil.classList.contains('en-vivo') || movil.classList.contains('cargando')) return;
    caja.classList.add('activo');
    movil.removeAttribute('role'); movil.removeAttribute('tabindex');
    window.InvitaMovil.encender(movil, x.url, 'Invitación ' + x.nombre);
  }
  document.querySelector('.hero').addEventListener('click', function (e) {
    var caja = e.target.closest('.hero-frente');
    if (!caja || !S.datos) return;
    if (e.target.closest('[data-pantalla]')) {
      var x = heroItem(caja);
      if (x) {
        var lista = S.datos.invitaciones, idx = lista.indexOf(x);
        window.InvitaVisor.abrir(lista, Math.max(0, idx));
      }
      return;
    }
    if (e.target.closest('.movil')) activarHero(caja);
  });
  document.querySelector('.hero').addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('movil')) {
      e.preventDefault(); activarHero(e.target.closest('.hero-frente'));
    }
  });

  /** Enlace directo a una vista previa: ?ver=ID */
  var verPendiente = (function () { try { return new URLSearchParams(location.search).get('ver'); } catch (e) { return null; } })();
  function abrirPendiente() {
    if (!verPendiente || !window.InvitaVisor || window.InvitaVisor.estaAbierto()) return;
    var lista = S.datos.invitaciones, idx = -1;
    lista.forEach(function (x, k) { if (x.id === verPendiente) idx = k; });
    verPendiente = null;
    if (idx > -1) window.InvitaVisor.abrir(lista, idx);
  }

  function renderPrecios(d) {
    var precios = Array.isArray(d.precios) ? d.precios : [];
    var mostrar = precios.length > 0;
    el.precios.hidden = !mostrar;
    document.querySelectorAll('[data-solo-precios]').forEach(function (a) { a.hidden = !mostrar; });
    if (!mostrar) return;
    el.preciosRejilla.innerHTML = precios.map(function (p) {
      var incluye = String(p.incluye || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
      var precio = Number(p.precio || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
      var wa = window.InvitaWA ? window.InvitaWA.enlacePaquete(p.paquete) : '#';
      return '<article class="precio">' +
        '<h3>' + esc(p.paquete) + '</h3>' +
        '<p class="precio-valor">$' + esc(precio) + '<small>MXN</small></p>' +
        (p.descripcion ? '<p class="precio-desc">' + esc(p.descripcion) + '</p>' : '') +
        (incluye.length ? '<ul>' + incluye.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') +
        '<a class="btn btn-primario" href="' + esc(wa) + '" target="_blank" rel="noopener">Solicitar información</a>' +
      '</article>';
    }).join('');
    el.preciosNota.textContent = (d.ajustes && d.ajustes.nota_precios) || '';
  }

  cargar();
})();
