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
  var CLAVE_CACHE = 'invita_xalapa_catalogo_v2';
  try { localStorage.removeItem('invita_xalapa_catalogo_v1'); } catch (e) {} // copia de versiones anteriores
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

  var S = { datos: null, categoria: leerCategoriaUrl(), texto: '', mostrados: POR_PAGINA, origen: '', error: '' };
  var DIAG = { activo: /(^|[?&])diagnostico=1(&|$)/.test(location.search), pasos: [] };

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
      if (c && c.datos && c.datos.ok && Array.isArray(c.datos.invitaciones) && Date.now() - c.t < 7 * 24 * 3600 * 1000) return c;
    } catch (e) {}
    return null;
  }
  function guardarCache(datos) {
    try { localStorage.setItem(CLAVE_CACHE, JSON.stringify({ t: Date.now(), datos: datos })); } catch (e) {}
  }

  /** Revisa la URL configurada en js/config.js antes de usarla. */
  function revisarUrl(url) {
    if (!url) return { ok: false, tipo: 'vacia', texto: 'js/config.js no tiene la URL de Apps Script (APPS_SCRIPT_URL está vacío).' };
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) return { ok: true, tipo: 'local', texto: 'URL local de pruebas.' };
    if (/\/dev(\?|$)/.test(url)) return { ok: false, tipo: 'dev', texto: 'La URL termina en /dev: es la dirección de prueba y solo funciona para el propietario con sesión iniciada. Usa la URL de la implementación, que termina en /exec.' };
    if (!/^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) return { ok: false, tipo: 'formato', texto: 'La URL no tiene el formato https://script.google.com/macros/s/…/exec.' };
    return { ok: true, tipo: 'ok', texto: 'Formato correcto.' };
  }

  var MOTIVOS = {
    tiempo: 'Apps Script no entregó datos del catálogo. Causas habituales: la implementación no tiene acceso «Cualquier usuario», la URL de js/config.js pertenece a otra implementación (o fue archivada) o se publicó una «Nueva implementación» con otra URL.',
    red: 'El navegador no pudo descargar la respuesta de Apps Script (URL inexistente, sin conexión o bloqueada por una extensión).',
    respuesta: 'Apps Script respondió, pero con un error.'
  };

  function datosRespaldo(sinConteos) {
    var lista = sinConteos ? [] : (CFG.INVITACIONES_RESPALDO || []).slice();
    var cats = {};
    lista.forEach(function (x) {
      cats[x.categoriaSlug] = cats[x.categoriaSlug] || { nombre: x.categoria, slug: x.categoriaSlug, orden: Object.keys(cats).length + 1, total: 0 };
      cats[x.categoriaSlug].total++;
    });
    (CFG.CATEGORIAS_RESPALDO || []).forEach(function (n, k) {
      var sl = sinAcentos(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!cats[sl]) cats[sl] = { nombre: n, slug: sl, orden: k + 1, total: sinConteos ? null : 0 };
      else cats[sl].orden = k + 1;
    });
    return { ok: true, invitaciones: lista, categorias: Object.keys(cats).map(function (k) { return cats[k]; }), ajustes: {}, precios: [] };
  }

  /**
   * Carga del catálogo:
   *  - Sin URL configurada: se muestra el respaldo de js/config.js (aviso en la consola).
   *  - Con URL: se muestra al instante la última copia guardada en este navegador y se actualiza
   *    con el servidor. Si el servidor no responde NO se inventan datos: se conserva la copia o se
   *    muestra un aviso con «Reintentar». La causa exacta queda en la consola y en ?diagnostico=1.
   */
  function cargar() {
    var url = String(CFG.APPS_SCRIPT_URL || '').trim();
    var rev = revisarUrl(url);
    var cache = leerCache();
    DIAG.url = url; DIAG.revision = rev; DIAG.cache = cache ? new Date(cache.t).toLocaleString('es-MX') + ' (' + cache.datos.invitaciones.length + ' invitaciones)' : 'no';
    S.error = '';
    if (cache) aplicar(cache.datos, 'cache');

    if (!rev.ok && rev.tipo === 'vacia') {
      avisar('aviso', rev.texto + ' Se muestra la invitación de respaldo.');
      if (!cache) aplicar(datosRespaldo(), 'respaldo');
      return;
    }
    if (!rev.ok) avisar('error', rev.texto);
    var inicio = Date.now();
    DIAG.estado = 'consultando…'; pintarDiagnostico();
    jsonp(url, Number(CFG.TIEMPO_ESPERA_MS) || 15000).then(function (d) {
      DIAG.ms = Date.now() - inicio;
      if (!d || !d.ok || !Array.isArray(d.invitaciones)) {
        var e = new Error('respuesta'); e.detalle = (d && d.error) || 'respuesta sin datos'; throw e;
      }
      DIAG.estado = 'correcto'; DIAG.servidor = d;
      guardarCache(d);
      aplicar(d, 'servidor');
    }).catch(function (err) {
      DIAG.ms = Date.now() - inicio;
      var motivo = MOTIVOS[err.message] || err.message;
      if (err.detalle) motivo += ' Respuesta: ' + (err.detalle === 'no_instalado' ? 'el sistema no está instalado en ese proyecto' : err.detalle) + '.';
      DIAG.estado = 'falló: ' + err.message;
      avisar('error', 'No se pudo cargar el catálogo desde Apps Script. ' + motivo + ' URL usada: ' + url);
      if (cache) {
        DIAG.estado += ' (se muestra la copia guardada en este navegador)';
        pintarDiagnostico();
        return;
      }
      S.error = motivo;
      aplicar(datosRespaldo(true), 'error');
    });
  }

  function avisar(nivel, texto) {
    DIAG.pasos.push(texto);
    if (window.console) console[nivel === 'error' ? 'error' : 'warn']('Catálogo Invita Xalapa: ' + texto);
    pintarDiagnostico();
  }

  /** Panel de diagnóstico: solo con ?diagnostico=1 en la dirección del sitio. */
  function pintarDiagnostico() {
    if (!DIAG.activo) return;
    var caja = document.getElementById('diagnostico-catalogo');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'diagnostico-catalogo';
      var st = caja.style;
      st.position = 'fixed'; st.left = '12px'; st.bottom = '12px'; st.zIndex = '200'; st.maxWidth = 'min(520px, calc(100vw - 24px))';
      st.maxHeight = '60vh'; st.overflow = 'auto'; st.background = '#fff'; st.color = '#38152F'; st.border = '2px solid #5E184F';
      st.borderRadius = '14px'; st.padding = '14px 16px'; st.font = '13px/1.45 system-ui, sans-serif'; st.boxShadow = '0 14px 40px rgba(0,0,0,.25)';
      document.body.appendChild(caja);
    }
    var srv = DIAG.servidor;
    var filas = [
      ['URL en js/config.js', DIAG.url || '(vacía)'],
      ['Revisión de la URL', DIAG.revision ? DIAG.revision.texto : ''],
      ['Consulta a Apps Script', (DIAG.estado || '') + (DIAG.ms ? ' · ' + DIAG.ms + ' ms' : '')],
      ['Copia en este navegador', DIAG.cache || 'no'],
      ['Datos mostrados', S.origen || '—']
    ];
    if (srv) {
      filas.push(['Versión del servidor', (srv.version || '¿anterior a 3.3?') + (srv.revision ? ' · revisión ' + srv.revision : '')]);
      filas.push(['Invitaciones publicadas', srv.invitaciones.length + ': ' + srv.invitaciones.map(function (x) { return x.nombre + ' (' + x.categoria + ')'; }).join(', ')]);
      filas.push(['Categorías con diseños', srv.categorias.filter(function (c) { return c.total > 0; }).map(function (c) { return c.nombre + ' → ' + c.slug + ': ' + c.total; }).join(', ') || '—']);
    }
    caja.textContent = '';
    var titulo = document.createElement('b'); titulo.textContent = 'Diagnóstico del catálogo'; titulo.style.fontSize = '14px';
    caja.appendChild(titulo);
    var tabla = document.createElement('table'); tabla.style.borderCollapse = 'collapse'; tabla.style.marginTop = '8px'; tabla.style.width = '100%';
    filas.forEach(function (f) {
      var tr = document.createElement('tr');
      var a = document.createElement('td'), b = document.createElement('td');
      a.textContent = f[0]; b.textContent = f[1];
      a.style.verticalAlign = 'top'; a.style.padding = '4px 10px 4px 0'; a.style.fontWeight = '700'; a.style.whiteSpace = 'nowrap';
      b.style.padding = '4px 0'; b.style.wordBreak = 'break-all';
      tr.appendChild(a); tr.appendChild(b); tabla.appendChild(tr);
    });
    caja.appendChild(tabla);
    DIAG.pasos.forEach(function (t) {
      var p = document.createElement('p'); p.textContent = t;
      p.style.margin = '8px 0 0'; p.style.color = '#B4263F'; p.style.fontWeight = '700';
      caja.appendChild(p);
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
    pintarDiagnostico();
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
        '<b>' + esc(c.nombre) + '</b><small>' + (c.total == null ? 'Ver diseños' : (c.total ? c.total + (c.total === 1 ? ' diseño' : ' diseños') : 'Próximamente')) + '</small></a>';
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
    if (S.error && !S.datos.invitaciones.length) {
      var waErr = document.querySelector('[data-wa="general"]');
      el.rejilla.innerHTML = '<div class="cat-vacio"><p><b>No pudimos cargar el catálogo en este momento.</b></p><p>Intenta de nuevo en unos segundos o escríbenos y te compartimos los diseños.</p>' +
        '<button class="btn btn-linea" type="button" data-reintentar>Reintentar</button> <a class="btn btn-primario" href="' + esc(waErr ? waErr.href : '#') + '" target="_blank" rel="noopener">Escríbenos por WhatsApp</a></div>';
    } else if (!S.datos.invitaciones.length) {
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
      var x = orden.length ? orden[(n + (S.heroOffset || 0)) % orden.length] : null;
      var frente = caja.classList.contains('hero-frente');
      if (x && caja.getAttribute('data-id') === x.id && caja.firstChild) return; // ya está
      caja.classList.remove('activo');
      caja.setAttribute('data-id', x ? x.id : '');
      caja.innerHTML = window.InvitaMovil.html({ imagen: x ? (frente ? x.imagen : (x.imagenes[0] || x.imagen)) : '', prioridad: frente, vivo: frente && !!x }) +
        (frente && x ? '<span class="hero-pie"><span class="hero-modelo">Modelo: <b>' + esc(x.nombre) + '</b></span>' +
          '<span class="hero-acciones"><button type="button" data-pantalla aria-label="Ver ' + esc(x.nombre) + ' en pantalla completa">Pantalla completa</button>' +
          (orden.length > 1 ? '<button type="button" data-otro aria-label="Mostrar otro diseño">Otro diseño ›</button>' : '') + '</span></span>' : '');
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
    if (e.target.closest('[data-otro]')) {
      S.heroOffset = (S.heroOffset || 0) + 1;
      caja.removeAttribute('data-id');
      renderHero();
      var m = document.querySelector('.hero-frente .movil');
      if (m) m.focus({ preventScroll: true });
      return;
    }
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

  el.rejilla.addEventListener('click', function (e) {
    if (!e.target.closest('[data-reintentar]')) return;
    el.rejilla.setAttribute('aria-busy', 'true');
    el.rejilla.innerHTML = '<div class="cat-vacio"><p>Cargando…</p></div>';
    cargar();
  });

  cargar();
})();
