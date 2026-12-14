# Configurador Fil 45 (LAMP)

Configurador web estático para la familia **Fil 45** de LAMP. Sigue el mismo flujo e interfaz que el configurador de Ocult System (configurador.lamp.es):

- **Estructura**: instalación, formato, dimensiones y acabado.
- **Módulos**: módulos lumínicos, temperatura de color, regulación y opciones.
- **Resumen**: resumen de la selección, descargas y solicitud de oferta.

## Cómo abrirlo

Hay que servir la carpeta por HTTP. Abrir `index.html` con doble clic no funciona porque el navegador bloquea algunos recursos con `file://`.

```bash
python3 -m http.server 8745 --directory .
```

Después abre http://localhost:8745. Para publicarlo, basta con subir la carpeta a cualquier hosting estático, por ejemplo un subdominio de lamp.es. Necesita conexión a internet porque three.js, jsPDF y SheetJS se cargan desde un CDN.

## Qué hace

- **Diseño del trazado en 2D**:
  - Formatos lineal, corner, U, cuadrado y personalizado.
  - Uniones con corner de 90° o con curva R365/R545 (las curvas solo existen en superficie y suspensión).
  - Medidas editables en pasos de 280 mm. El paso **Dimensiones va después de Regulación**, para cuadrar las medidas con la óptica elegida. Muestra las longitudes disponibles para esa configuración.
  - Geometría real de las uniones según el catálogo: corner CR en L de 313 × 313 mm (exterior), curva R365 de 387 × 387 mm y curva R545 de 568 × 568 mm. La medida de cada tramo es solo de luminarias; las cotas totales incluyen las uniones.
  - Botones ⊕ para añadir tramos y papelera para quitarlos; rotar y centrar.
- **Vista 3D**: techo, cables de suspensión y difusor encendido con el color de la temperatura elegida. Incluye captura de imagen.
- **Lógica de referencias**:
  - Las referencias se construyen con las **tablas de configuración del catálogo** (`tools/catalog_codes.py`, págs. 130, 132 y 134): familia, instalación, formato, flujo, óptica, IRC, K, equipo y acabado. En total son 1768 referencias.
  - Diferencias con lamp.es: el catálogo añade Opal IRC 90, Tunable White en HO, Confort 835, curvas 840 y más longitudes en D/I. En cambio, no recoge Tech 935, Confort TW, corners IRC 90, curvas 935 ni D/I en gris. Las 654 referencias nuevas aún no tienen ficha, IES ni LDT en lamp.es: solo se enlazan las instrucciones y el plano genérico.
  - Las opciones incompatibles se deshabilitan igual que en lamp.es.
  - Cada tramo se reparte automáticamente en el menor número de luminarias estándar.
- **Medidas especiales** (tabla `FIL45.xlsx`), en el paso Dimensiones:
  - *Menos piezas (recomendado, por defecto)*: cada tramo usa el menor número de luminarias contando las especiales; si empatan, se prefieren las estándar. Por ejemplo, 2240 mm en Confort = 1 × S 2240 en lugar de 2 × 1120.
  - *Priorizar estándar*: solo usa especiales cuando no hay otra forma (tramos de 560 mm o HO Confort).
  - *Solo estándar*: sin especiales.
  - Las 80 combinaciones del Excel (560 a 2800 mm) se cargan todas. En Dimensiones se ven las longitudes disponibles para la configuración elegida, con las especiales marcadas con S.
  - Solo se ofrecen las combinaciones permitidas de longitud, instalación, regulación, potencia y óptica. Opal admite 830/840; Confort admite 830/840/930/935/940.
  - Una opción que solo existe como especial se marca con "solo medida especial".
  - La referencia lleva una **S delante y la longitud entre paréntesis**, por ejemplo `SF41SF252MOOP830NW (2520 mm)`. Así aparece en el resumen, en las descargas, en el Excel, en el PDF y en el DXF.
  - En el plano 2D, las piezas especiales salen rayadas.
- **Lista de materiales**:
  - Luminarias, corners o curvas, uniones (F42JO en suspensión y empotrado, F4FX15G en superficie), tapas finales (F42SUEC* en superficie y suspensión, F4REEC* en empotrado) y, en suspensión, conexión electromecánica F42SUCAEMF más cables regulables F42SUWIDE de 1500 o 3000 mm.
  - El paso «Opciones y accesorios» solo muestra los accesorios automáticos y, en suspensión, la longitud del cable. Emergencia, sensor de luz y Push Dim no se ofrecen.
  - Totales de longitud, potencia y flujo.
- **Descargas por referencia**, enlazadas a los ficheros oficiales de lamp.es:
  - Ficha técnica (PDF), instrucciones de montaje, DWG, IES, LDT y BIM (.rfa).
  - Paquetes completos de la familia.
- **Exportaciones locales**:
  - Excel con las referencias.
  - PDF del proyecto con plano, vista 3D y lista de materiales.
  - DXF del trazado, con capas por perfil, luminarias, uniones, cotas y texto.
- **Solicitud de oferta**: mismo formulario que el original. Genera el PDF y, si hay un correo configurado, abre el correo con todo el pedido.
- **Diseño visual** inspirado en el catálogo *FIL 45 / Información técnica*:
  - "Fil 45" en serif cursiva azul.
  - Bandas grises con títulos azules.
  - Tablas con cabecera gris oscuro.
  - Tabla de configuración en vivo con los segmentos de la referencia en azul.
  - Iconos de certificación.
  - Barra de herramientas flotante.
- **Idiomas**: castellano, inglés y francés, seleccionables con el selector ES · EN · FR de la cabecera (o el icono del globo). Se traducen la interfaz, las descripciones de accesorios, el Excel, el PDF y el DXF.
- **Guardado**: la configuración se guarda en el navegador y en el enlace (`#c=…`), que se puede compartir.

## Configuración

Edita `js/config.js`:

| Clave | Uso |
|---|---|
| `offerEmail` | Correo comercial que recibe las solicitudes de oferta. Si está vacío, solo se descarga el PDF. |
| `filesBase` | Dominio de los ficheros descargables (por defecto `https://www.lamp.es`). |
| `suspensionDrop` | Descuelgue usado en la vista 3D. |

## Datos

`js/data.js` contiene:

- La lista de referencias.
- Las fichas técnicas: flujo, potencia, apertura, IP e IK.
- El mapa de DWG.
- Los nombres de los accesorios.

Origen de los flujos y potencias:
- **Catálogo**: los valores con `src: "cat"` vienen de las tablas de `FIL45 CATALOGO.pdf` (2026) y tienen prioridad sobre la web. Están en `tools/catalog_specs.py`.
- **Estimados**: las fichas con `est: true` no estaban ni en el catálogo ni en lamp.es. Se calculan proporcionalmente a la longitud a partir de una variante igual. Es el caso de Confort 935, Direct TW y corners 930/940.
- **Medidas especiales**: se estiman de la misma forma. HO Confort se calcula como HO Opal × (Confort / Opal en MO). En pantalla salen con "≈".

`special` contiene la tabla de medidas especiales (`tools/special.json`, extraída de `FIL45.xlsx` con `tools/readxlsx.py`).

## Puntos a validar con LAMP

1. **Medidas especiales**: plazo, precio, flujo y potencia exactos, y documentación (solo se enlazan las instrucciones de montaje). También falta confirmar si la nomenclatura `S` + referencia + `(longitud)` es la que usa LAMP en pedido.
2. **Cantidad de uniones**: se calcula como una referencia (de 2 unidades) entre luminarias consecutivas más dos por cada corner o curva. Es una estimación.
3. **Puntos de suspensión**: se calcula una conexión electromecánica más un cable regulable por cada punto restante (luminarias + extremo + uniones). Es una estimación.
4. **Corners y curvas** (catálogo pág. 134):
   - Corner CR: SF y RE · MO · Opal o Confort · IRC 80 · 3000K o 4000K · N o D · B, W o G.
   - Curvas CC3 y CC5: solo SF · MO · Opal o Confort · IRC 80 (B, W o G) o IRC 90 (solo B o W).
   - Si las luminarias son HO, D/I, Wellbeing o de otro IRC, se propone la unión más próxima y el configurador explica en qué difiere.
   - Tech, Tunable White y 3500K no tienen unión.
5. **DWG**: el plano se asigna por regla (instalación + longitud + óptica) entre los 24 DWG publicados en lamp.es. La web enlazaba planos de otras referencias. Las curvas y el Tech de superficie no tienen DWG publicado.
6. **IES y LDT**: Wellbeing no tiene fotometrías publicadas.

## Regenerar los datos

`tools/` contiene las reglas del catálogo (`catalog_codes.py`, `catalog_specs.py`), la lista de lamp.es (`codes.json`, 1380 referencias, usada para saber qué tiene ficheros publicados), las fichas leídas (`specs_raw.json`), la tabla de medidas especiales (`special.json`) y el generador:

```bash
python3 tools/build_data.py tools js/data.js
```

## Comprobación de descargas

Se comprobó con lamp.es una muestra de enlaces generados (ficha, IES, LDT, DWG y BIM de varias familias): todos respondieron 200 salvo un IES de Tunable White Confort empotrado, que ya está corregido. El resto no se pudo comprobar porque lamp.es limita las peticiones automáticas; los patrones salen de los datos de descarga que publica la propia web.
