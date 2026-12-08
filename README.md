# TecMarket SJR

Marketplace universitario diseñado para la comunidad estudiantil del **Tecnológico Nacional de México — Campus San Juan del Río (ITSJR)**.

## Estructura del proyecto

```text
TecMarket/
├── index.html                  # Página principal (punto de entrada para GitHub Pages)
├── .nojekyll                   # Evita el procesamiento de Jekyll en GitHub Pages
├── README.md                   # Documentación del proyecto
├── css/
│   └── styles.css              # Estilos personalizados complementarios a Tailwind CSS
└── js/
    ├── tailwind-config.js      # Configuración de tema, colores y animaciones de Tailwind
    ├── main.js                 # Punto de entrada: eventos globales, navbar y menú móvil
    ├── data/
    │   └── products.js         # Catálogo de productos y categorías de demostración
    └── ui/
        ├── catalog.js          # Renderizado, búsqueda y filtrado por categorías
        └── modals.js           # Control de modales (login, registro, publicar, avisos)
```

## Tecnologías utilizadas

- **HTML5** semántico
- **CSS3** + **Tailwind CSS** (Play CDN)
- **JavaScript (ES6+)** modularizado por responsabilidades
- **Phosphor Icons** y **Google Fonts** (`Inter` y `Poppins`)

## Cómo ejecutar localmente

Puedes abrir `index.html` directamente en tu navegador o levantar un servidor local sencillo:

```bash
# Con Python
python -m http.server 5500
```

Luego abre `http://localhost:5500` en tu navegador.

## Publicación en GitHub Pages

1. Sube todos los archivos de esta carpeta a tu repositorio en GitHub (en la rama `main`).
2. En GitHub, ve a **Settings → Pages**.
3. En **Build and deployment**, selecciona:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
4. Guarda los cambios. En unos minutos el sitio estará disponible en `https://<tu-usuario>.github.io/<tu-repositorio>/`.
