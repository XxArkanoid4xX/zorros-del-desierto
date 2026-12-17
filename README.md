# Zorros del Desierto 3D

Explorador del Estadio Municipal Zorros del Desierto de Calama, Región de Antofagasta, Chile. El propósito es comparar la vista a la cancha desde distintas localidades del estadio antes de elegir un asiento.

[Abrir Zorros del Desierto 3D](https://zorros-del-desierto.vercel.app/)

## Experiencia

- Modelo procedural con graderías de hormigón, mosaicos de butacas, cubiertas longitudinales y fachada de tonos cobre, cuatro esquinas abiertas al nivel de las gradas, accesos, casetas e iluminación. La cancha tiene líneas, arcos y red, con una franja perimetral de circulación a ras de césped.
- Giro orbital, vista aérea, zoom, cubierta completa o recortada y selección de tribunas por marcador, tarjeta o malla.
- Selección por bloque, fila y número o directamente sobre las butacas 3D. Cada localidad tiene identificador, sector, coordenadas, categoría, precio referencial y disponibilidad.
- Vista desde la butaca, giro desde una posición fija, cambio de localidad y confirmación simulada. El regreso conserva la selección durante la sesión.
- Controles con mouse, teclado, arrastre táctil y zoom con dos dedos.

## Guía y presentación audiovisual

Los enlaces **Guía de uso** y **Ver video** llevan a los apartados situados debajo del visor. La guía recorre los controles de cámara, la elección de sectores, la búsqueda y perspectiva de una butaca y el recorrido orientativo desde un ingreso. Sus cuatro imágenes WebP se capturaron en la plataforma publicada.

El [video comercial «El estadio, desde una nueva perspectiva»](https://zorros-del-desierto.vercel.app/presentacion/zorros-del-desierto.mp4) es una edición web vertical de 78 segundos, en 1080 × 1920 a 30 fps, con locución, música y subtítulos integrados. La edición editorial muestra capturas reales del visor 3D, la búsqueda de una butaca, su perspectiva y un recorrido orientativo. El MP4 y su portada, extraída de una escena del video, se sirven como archivos estáticos desde `public/presentacion/`. El reproductor nativo utiliza `preload="none"` y comienza por acción del visitante.

## Encuentra tu asiento

Abre el plano para elegir una tribuna y explorar los bloques de una fila. También puedes buscar por tribuna, fila y número o introducir un código como `P-2-1`. También se pueden escribir los nombres históricos de las tribunas. El buscador consulta las 12.102 localidades simuladas y utiliza sus coordenadas para centrar y resaltar la butaca. Desde la ficha puedes ver el campo desde esa posición, consultar su exposición solar o abrir el recorrido. La navegación conserva la localidad seleccionada. Al visitar una segunda perspectiva, el comparador alterna entre ambas y muestra su altura estimada sobre el campo.

### Iluminación de Calama

El simulador utiliza SunCalc con coordenadas de referencia de 22,46028° S y 68,92056° O. Temporal convierte la fecha y hora en `America/Santiago` y aplica los cambios de horario. El extremo norte de la cancha está orientado unos 11,5° al oeste del norte verdadero según la imagen satelital. La luz direccional de Three.js proyecta sombras de tribunas, cubiertas, estructuras y marcador. Cinco rayos alrededor de los ojos estiman exposición directa, parcial o sombra para la butaca seleccionada. Se trata de un índice visual en cielo despejado.

La fotografía nocturna de 2026 muestra cuatro conjuntos dobles de focos en cada tribuna larga. El modelo representa ocho grupos de luz y dos de ellos proyectan sombras artificiales. La elevación solar activa el encendido gradual en modo automático. También hay control manual y ajuste de intensidad. Las potencias, ubicaciones y estados son parámetros de simulación visual. [Fotografía nocturna de 2026](https://www.antofagasta.tv/categoria/calama/copa-sudamericana-municipalidad-calama-exige-informe-apagon-estadio-zorros-desierto) · [Vista satelital de Esri](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-68.9223,-22.4616,-68.9191,-22.4589&bboxSR=4326&imageSR=4326&size=1000,900&format=jpg&f=image)

### Cómo llegar a mi asiento

Dijkstra calcula un recorrido desde uno de cuatro puntos exteriores de aproximación. Cada alternativa utiliza el paso exterior hacia el ingreso modelado de la tribuna, la escalera, el pasillo superior, la escalera de las gradas y la fila. Se muestran el recorrido completo y cada tramo. Las ubicaciones de puertas, las escaleras exteriores y las conexiones interiores son estimadas. La red modelada carece de un camino continuo sin peldaños. La habilitación real de accesos depende del evento y de sus instrucciones. [Distribución de ingresos publicada para un partido de 2026](https://www.enlalinea.cl/cobreloa-informa-accesos-y-apertura-de-puertas-del-estadio-para-duelo-ante-santiago-wanderers/)

## Sectores

| Sector | Denominación | Localidades simuladas |
| --- | --- | ---: |
| Pacífico | Fernando Cornejo Jiménez | 2.722 |
| Andes | Héroes de Topater | 3.948 |
| Galería Norte | Río Loa | 2.758 |
| Galería Sur | Corazón de Minero | 2.674 |
| **Total** | | **12.102** |

El total y los subtotales reproducen la memoria anual de Cobreloa S.A.D.P. de 2022. Cada evento puede tener otro aforo. La autoridad informó 9.000 asistentes autorizados para uno de los partidos revisados en 2024. [Memoria anual, pág. 55](https://cobreloa.cl/shared-files/1773/?memorias-2022.pdf=#page=55) · [Delegación Presidencial Provincial El Loa](https://dpploa.dpp.gob.cl/2024/03/26/mejoramiento-de-infraestructura-y-observaciones-dejo-visita-inspectiva-al-estadio-zorros-del-desierto/)

## Investigación arquitectónica

- La ficha del club documenta los nombres de los sectores. El diagrama de Wikimedia sitúa a Pacífico al poniente, Andes al oriente, Río Loa al norte y Corazón de Minero al sur. El modelo alinea sus ejes a la cancha. [Cobreloa](https://cobreloa.cl/club/instalaciones/zorros-del-desierto/) · [Diagrama](https://commons.wikimedia.org/wiki/File:Zorros_del_desierto_plain.png)
- La planta satelital del recinto construido permite reconocer cubiertas sobre ambos costados largos, galerías abiertas, fachadas en diagonal en esquinas opuestas y un campo de fútbol sin pista. La memoria de diseño del IND respalda la cancha de 105 × 68 m, las casetas y el tratamiento cobrizo del conjunto. [Vista aérea de Esri](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-68.9223,-22.4616,-68.9191,-22.4589&bboxSR=4326&imageSR=4326&size=1000,900&format=jpg&f=image) · [Memoria del proyecto publicada en ArchDaily](https://www.archdaily.com/es/02-231321/en-construccion-noticias-se-aprueba-por-completo-el-diseno-del-nuevo-estadio-de-calama)
- Las fotografías del interior muestran butacas naranjas, claras y oscuras, pasillos escalonados y proyectores sobre soportes delgados. En el exterior se observan pilares expuestos, paños cobrizos y patios de ingreso con desniveles. Se estudiaron también las fotos de la cabina de transmisión y el acceso de Pacífico. [Galería de Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Estadio_Zorros_del_Desierto) · [Fotografía interior de 2017](https://commons.wikimedia.org/wiki/File:Estadiozorrosdeldesierto2017-01.jpg) · [Galería de StadiumDB](https://stadiumdb.com/stadiums/chi/estadio_zorros_del_desierto)

- Una foto aérea publicada en enero de 2026 muestra el tablero sobre el cierre de Galería Sur, cerca de su centro. La licitación adjudicada por el IND describe aproximadamente 28 m² de pantalla. Se modeló un frente de 7 × 4 m color marrón rojizo, con marco, gabinete, dos soportes y arriostres. La forma del bastidor, su cota y el estado de operación quedan pendientes de verificación. El frente queda en reposo y admite contenido configurable desde el modelo. [Foto aérea de 2026](https://www.soychile.cl/Calama/Deportes/2026/01/14/936359/municipio-estadio-calama.html) · [Licitación del IND](https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=jgryWu4+Fm6Vscxaj28FLQ%3D%3D)
- Se ajustó la separación de las butacas y su soporte, se reinterpretaron las figuras naranjas de las galerías, y se mantuvieron las dos cubiertas laterales, las esquinas abiertas al nivel de las gradas y la cancha de fútbol sin pista. [Panorama desde Pacífico](https://commons.wikimedia.org/wiki/File:PanoramaEstadioZorrosdelDesierto2025.jpg)

La forma y pendiente de gradas, numeración, pasillos, alturas, apoyos, proyectores, casetas y terreno se estimaron mediante observación. La coordenada del ojo se sitúa 1,21 m por encima del peldaño. Las fotos y los planos se usaron como referencia de modelado. Los recursos cargados por el sitio se sirven junto con la aplicación o se generan en el navegador.

## Tecnologías y arquitectura

React, TypeScript, Three.js y Vite. El visor carga su módulo 3D bajo demanda. La representación agrupa superficies estáticas y dibuja los asientos con instancias. La cámara se renderiza al cambiar la escena. El visor limita la resolución del lienzo y usa sombras más pequeñas en teléfonos.

| Directorio | Responsabilidad |
| --- | --- |
| `src/data` | Catálogo histórico y proveedor de inventario. La capacidad del generador puede configurarse y `Ticketing` admite otro proveedor. |
| `src/model` | Campo, graderías, fachadas, cubierta, perímetro, asientos y coordenadas. |
| `src/solar` | Reloj de Calama, cálculo solar y exposición por rayos. |
| `src/navigation` | Ingresos, red de tránsito modelada, Dijkstra y representación del recorrido. |
| `src/view` | Cámara orbital y de butaca, gestos, resolución de clics y ciclo de renderizado. |
| `src/ui` | Selección accesible, precios, ayuda y confirmación. |
| `tests` | Pruebas de datos y cámara. El recorrido en navegador se puede ejecutar localmente o contra producción. |

## Instalación, ejecución y compilación

Usa Node.js 24 y npm desde la raíz del repositorio.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Vercel usa Node.js 24, preset Vite, `npm ci`, `npm run build` y la salida estática `dist`. La aplicación funciona sin variables de entorno.

Para el recorrido automatizado, ejecuta `npx playwright install chromium --only-shell`. Sirve la compilación con `npm run preview -- --port 4176` y ejecuta `npm run test:browser` en otra terminal. También puedes pasar una URL como argumento a ese último comando. La prueba abre Chromium aislado, compara vistas y verifica la interacción con mouse y con pantalla táctil emulada. Cubre el flujo de selección y confirmación, el buscador, las rutas, los estados de luz y la adaptación en escritorio, móvil y tablet.

Con la misma URL, `npm run test:presentation` comprueba la navegación a la guía y el video, las imágenes, el enlace de regreso al visor y la reproducción, incluida la ausencia de solicitudes al archivo de video antes de pulsar reproducir.

## Límites

El entorno representa los tramos próximos de Avenida Matta y Bilbao basados en sus ejes de OpenStreetMap. Las fachadas y sus cotas son aproximaciones y los accesos interactivos conservan sus indicaciones referenciales. [Trazado de Matta](https://www.openstreetmap.org/way/111301708) · [Trazado de Bilbao](https://www.openstreetmap.org/way/507660429).

Las butacas, la disponibilidad, los precios en pesos chilenos y la confirmación son simulados. La numeración y la arquitectura están pendientes de validación oficial. La vista aproxima la línea de visión. Las ubicaciones reservadas, el coste y la configuración de apertura dependerían de cada evento y de un proveedor real. El visor requiere WebGL 2.
