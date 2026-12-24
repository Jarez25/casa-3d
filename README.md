# casa-3d

Recorrido web en 3D por tres viviendas amuebladas, con catálogo de muebles y planos eléctricos y de agua. Funciona en el navegador, sin instalar nada.

**[Ver el recorrido en línea](https://casa-3d-eta.vercel.app)**

![Terraza y piscina del dúplex San Juan](docs/sanjuan-piscina.webp)

## Los tres diseños

### Casa de tres habitaciones

![Recorrido de la casa](docs/recorrido-casa.webp)

[Video en MP4](docs/recorrido-casa.mp4)

| Sala | Cocina |
|---|---|
| ![Sala con sofás azules](docs/casa-sala.webp) | ![Cocina con isla](docs/casa-cocina.webp) |

### Apartamento con terraza

![Recorrido del apartamento](docs/recorrido-apartamento.webp)

[Video en MP4](docs/recorrido-apartamento.mp4)

| Sala | Comedor |
|---|---|
| ![Sala con ventanal](docs/apartamento-sala.webp) | ![Comedor y cocina](docs/apartamento-comedor.webp) |

### Dúplex San Juan

![Recorrido del dúplex](docs/recorrido-sanjuan.webp)

[Video en MP4](docs/recorrido-sanjuan.mp4)

| Cocina | De noche |
|---|---|
| ![Cocina de bloque visto](docs/sanjuan-cocina.webp) | ![Terraza y piscina de noche](docs/sanjuan-noche.webp) |

## Qué se puede hacer

- **Recorrer** cada vivienda con el scroll, o caminar libremente con W A S D o con la palanca táctil.
- **Cambiar el escenario:** bosque, playa o ciudad, de día, al atardecer o de noche.
- **Tocar los muebles** para ver medidas y precio, cambiar colores o encender lámparas y televisores.
- **Abrir el catálogo** y saltar a cada mueble en su sitio.
- **Consultar los planos**, resaltar un circuito o una red, y descargarlos en PDF tamaño A3.

La elección queda en la dirección, así que se puede compartir: `?diseno=sanjuan&lugar=playa&hora=noche`.

![Catálogo de muebles](docs/catalogo.webp)

## Planos

Cada diseño tiene cinco láminas eléctricas (E-1 a E-5) y cinco de agua potable y aguas negras (H-1 a H-5). Los diámetros, las cargas y las pendientes se calculan en el código, con el NEC 2023 y el IPC 2021 como referencia.

| Tomas y equipos | Aguas negras y ventilación |
|---|---|
| ![Lámina E-2](docs/plano-electrico.webp) | ![Lámina H-2](docs/plano-agua.webp) |

> [!WARNING]
> Los planos son un anteproyecto. No deben usarse para construir sin la revisión y firma de un electricista y un ingeniero sanitario autorizados. Las medidas se estimaron a partir de imágenes, y los precios del catálogo son inventados, solo de referencia.

## Stack

| Parte | Tecnología |
|---|---|
| 3D | [Three.js](https://threejs.org) 0.188 sobre WebGL |
| Interfaz | HTML, CSS y JavaScript con módulos ES, sin framework |
| Compilación | [Vite](https://vite.dev) 8 |
| Tipografía | Familjen Grotesk, con Fontsource |
| Planos | SVG generado con JavaScript; PDF con Chrome sin interfaz |
| Texturas propias | Python, NumPy y Pillow |
| Alojamiento | Vercel, como sitio estático |

No hay servidor ni base de datos. Las viviendas y los muebles se generan por código, y la luz que rebota en cada cuarto se calcula antes y se guarda en `public/luz`.

## Ejecutarlo en local

Requiere Node.js 22.12 o posterior.

```bash
git clone https://github.com/Jarez25/casa-3d.git
cd casa-3d
npm install
npm run dev
```

Se abre en `http://localhost:5199`. Para compilar: `npm run build`, que deja el sitio en `dist/`.

### Regenerar archivos calculados

Las dos primeras herramientas necesitan Chrome o Edge en Windows.

| Comando | Cuándo |
|---|---|
| `node herramientas/planos-pdf.mjs` | Si cambian los datos de los planos |
| `node herramientas/hornear.mjs` | Si cambian muros, muebles, focos o el sol (con `npm run dev` abierto) |
| `python herramientas/texturas.py` | Si cambian las texturas propias del dúplex |

## Estructura

```text
src/
  main.js, tour.js, walk.js    escena, recorrido guiado y modo caminar
  house.js, apto.js, sanjuan.js  los tres diseños
  kit.js                       materiales, muros y muebles comunes
  disenos.js, escenarios.js    paradas y textos; lugares y horas
  catalogo.js, tienda.js       muebles, precios y fichas
  luz.js, hornear.js           luz por cuarto y su cálculo
  electrico.js, planos.js      cálculo y láminas eléctricas
  sanitario.js, planos-agua.js cálculo y láminas de agua y drenaje
  visor.js                     visor de planos
public/                        texturas, plantas, luz calculada y PDF
herramientas/                  generadores
docs/                          imágenes y videos de este README
```

## Créditos

Texturas, cielo, árboles y plantas de [Poly Haven](https://polyhaven.com) y [ambientCG](https://ambientcg.com), con licencia CC0. Las texturas del dúplex son propias.
