/* Configuración general del configurador Fil 45.
   Cambia aquí el correo que recibe las solicitudes de oferta y las URL base de LAMP. */
window.FIL45_CONFIG = {
  // Dirección que recibe las solicitudes de oferta. El formulario las envía automáticamente (con el PDF
  // adjunto) a través del servicio FormSubmit. La primera vez, FormSubmit manda a esta dirección un correo
  // de activación que hay que confirmar. Déjala vacía para que el botón solo genere el PDF.
  offerEmail: "manon_idiart@lamp.es",
  // Servicio de envío (sin servidor propio). Tras activarlo, FormSubmit da un alias para no mostrar el correo.
  offerEndpoint: "https://formsubmit.co/ajax/",
  // Alternativa recomendada si FormSubmit no responde: Web3Forms (gratis). La persona que recibe los correos
  // pone su email en https://web3forms.com, recibe una "access key" y se pega aquí. Si está rellena, se usa
  // Web3Forms en lugar de FormSubmit. La clave es pública por diseño (solo permite enviar a ese correo).
  offerAccessKey: "e95e4f7f-76fe-4756-bd8c-81420148f715",

  // Base de los archivos de producto de LAMP (fichas, IES, LDT, BIM, instrucciones).
  filesBase: "https://www.lamp.es",

  // Página de familia en lamp.es (enlaces "Descargar todo").
  // Dirección pública del configurador: se usa en el enlace que llega por correo a LAMP, para que funcione
  // siempre (también si la solicitud se prueba desde un ordenador local). Cámbiala si cambia el dominio.
  publicUrl: "https://manonidiart.github.io/fil45-configurador/",
  familyUrl: "https://www.lamp.es/es/family/fil-45_413951",
  familyPacks: {
    TECH: "/product-files/packed/by-family/413951_TECH_all__es.zip",
    INS: "/product-files/packed/by-family/413951_INS_all.zip",
    CAD: "/product-files/packed/by-family/413951_CAD_all.zip",
    IES: "/product-files/packed/by-family/413951_IES_all.zip",
    ELU: "/product-files/packed/by-family/413951_ELU_all.zip",
    BIM: "/product-files/packed/by-family/413951_BIM_all.zip"
  },
  privacyUrl: "https://www.lamp.es/es/politica-de-privacidad",

  // Paso de longitud de los tramos (las luminarias Fil 45 miden múltiplos de 280 mm).
  lengthStep: 280,
  minRun: 840,
  maxRun: 30000,

  // Geometría usada para dibujar (mm). Sección del perfil: 45 x 79 mm.
  profileWidth: 45,
  cornerLeg: 313, // brazo exterior del corner CR según catálogo (313 × 313 mm)
  profileHeight: 79,
  suspensionDrop: 700
};
