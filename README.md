# Zorros del Desierto 3D

Explorador del Estadio Municipal Zorros del Desierto de Calama, Región de Antofagasta, Chile. El propósito es comparar la vista a la cancha desde distintas localidades del estadio antes de elegir un asiento.

[Abrir Zorros del Desierto 3D](https://zorros-del-desierto.vercel.app/)

## Experiencia

- Modelo procedural con graderías de hormigón, mosaicos de butacas, cubiertas longitudinales y fachada de tonos cobre, cuatro esquinas abiertas al nivel de las gradas, accesos, casetas e iluminación. La cancha tiene líneas, arcos y red, con una franja perimetral de circulación a ras de césped.
- Giro orbital, vista aérea, zoom, cubierta completa o recortada y selección de tribunas por marcador, tarjeta o malla.
- Selección por bloque, fila y número o directamente sobre las butacas 3D. Cada localidad tiene identificador, sector, coordenadas, categoría, precio referencial y disponibilidad.
- Vista desde la butaca, giro desde una posición fija, cambio de localidad y confirmación simulada. El regreso conserva la selección durante la sesión.
- Controles con mouse, teclado, arrastre táctil y zoom con dos dedos.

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

La forma y pendiente de gradas, numeración, pasillos, alturas, apoyos, proyectores, casetas y terreno se estimaron mediante observación. La coordenada del ojo se sitúa 1,21 m por encima del peldaño. Las fotos y los planos se usaron como referencia de modelado. Los recursos cargados por el sitio se sirven junto con la aplicación o se generan en el navegador.

## Tecnologías y arquitectura

React, TypeScript, Three.js y Vite. El visor carga su módulo 3D bajo demanda. La representación agrupa superficies estáticas y dibuja los asientos con instancias. La cámara se renderiza al cambiar la escena. El visor limita la resolución del lienzo y usa sombras más pequeñas en teléfonos.

| Directorio | Responsabilidad |
| --- | --- |
| `src/data` | Catálogo histórico y proveedor de inventario. La capacidad del generador puede configurarse y `Ticketing` admite otro proveedor. |
| `src/model` | Campo, graderías, fachadas, cubierta, perímetro, asientos y coordenadas. |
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

Para el recorrido automatizado, ejecuta `npx playwright install chromium --only-shell`. Sirve la compilación con `npm run preview -- --port 4176` y ejecuta `npm run test:browser` en otra terminal. También puedes pasar una URL como argumento a ese último comando. La prueba abre Chromium aislado, compara vistas y verifica la interacción con mouse y con pantalla táctil emulada.

## Límites

Las butacas, la disponibilidad, los precios en pesos chilenos y la confirmación son simulados. La numeración y la arquitectura están pendientes de validación oficial. La vista aproxima la línea de visión. Las ubicaciones reservadas, el coste y la configuración de apertura dependerían de cada evento y de un proveedor real. El visor requiere WebGL 2.
