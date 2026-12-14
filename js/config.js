/* Configuración general del configurador Fil 45.
   Cambia aquí el correo que recibe las solicitudes de oferta y las URL base de LAMP. */
window.FIL45_CONFIG = {
  // Dirección a la que se envía la solicitud de oferta (se abre el cliente de correo con el resumen
  // y se descarga el PDF del proyecto para adjuntarlo). Déjala vacía para que el botón solo genere el PDF.
  offerEmail: "",

  // Base de los archivos de producto de LAMP (fichas, IES, LDT, BIM, instrucciones).
  filesBase: "https://www.lamp.es",

  // Página de familia en lamp.es (enlaces "Descargar todo").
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
