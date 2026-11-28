/* ==========================================================================
   INVITA XALAPA — Configuración de conexión del sitio
   --------------------------------------------------------------------------
   ÚNICO dato que debes editar después de publicar Apps Script:
     APPS_SCRIPT_URL → la URL de tu aplicación web, termina en /exec
   Este archivo es público: NO pongas aquí contraseñas, tokens ni datos
   bancarios. El catálogo se administra desde el panel, no desde aquí.
   ========================================================================== */
window.INVITA_CONFIG = {
  // Ejemplo: 'https://script.google.com/macros/s/AKfycb.../exec'
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzbGQ55ZCuRPltjiSRHHyUp0_rDHy7RB0hfsHhNZsKfHCwe3Fs8T0Ed4qgu8BTI0vkK/exec',

  // Valores de respaldo. Cuando el catálogo carga, se usan los del panel
  // (Precios y ajustes → WhatsApp y mensajes).
  WHATSAPP: '529613805924',
  MENSAJE_GENERAL: 'Hola, me interesa una invitación digital de Invita Xalapa. Quisiera recibir información.',
  MENSAJE_DISENO: 'Hola, me interesa la invitación digital {DISEÑO}. Quisiera recibir información sobre la personalización y contratación.',

  // Diseños por página en el catálogo antes de «Ver más diseños».
  POR_PAGINA: 9,

  // Tiempo máximo de espera para el catálogo (milisegundos).
  TIEMPO_ESPERA_MS: 15000,

  // Categorías que se muestran mientras el catálogo aún no carga desde el panel.
  CATEGORIAS_RESPALDO: ['Bodas', 'XV años', 'Bautizos', 'Baby shower', 'Cumpleaños', 'Otras celebraciones'],

  // Respaldo mínimo: solo se muestra si Apps Script aún no está configurado
  // o no responde y el navegador no tiene una copia reciente del catálogo.
  INVITACIONES_RESPALDO: [
    {
      id: 'respaldo-abril-ricardo',
      nombre: 'Abril & Ricardo',
      categoria: 'Bodas',
      categoriaSlug: 'bodas',
      descripcion: 'Invitación de boda con sobre animado, música, galería, ubicación y confirmación de asistencia.',
      imagen: 'https://jorgearreolawebmx.github.io/abril-ricardo-nuestra-boda-invitacion-/assets/pareja-portada.webp',
      url: 'https://jorgearreolawebmx.github.io/abril-ricardo-nuestra-boda-invitacion-/',
      destacado: true,
      orden: 1
    }
  ]
};

// Activa las animaciones de aparición solo cuando JavaScript está disponible.
document.documentElement.classList.add('js');
