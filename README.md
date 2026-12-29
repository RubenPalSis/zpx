# ZetaWeb

Web de servicios de desarrollo para autónomos y pequeños negocios, con un panel de administración independiente para organizar la gestión interna.

**[Visitar ZetaWeb](https://zetaweb.es/)**

## Funcionalidades

- Web corporativa con servicios, contacto, proyectos y diseño adaptado al móvil.
- Panel de gestión con acceso autenticado y base de datos Supabase.
- Gestión de clientes y cobros, estadísticas y exportación de datos autorizados.
- Metadatos SEO, sitemap y páginas de error.

El escaparate es público. El panel requiere autenticación y las acciones sobre datos privados se rigen por la seguridad de Supabase; no se deben compartir credenciales ni datos de clientes.

## Tecnologías

HTML5, CSS3, JavaScript, Supabase (Auth y PostgreSQL), GitHub Pages. Pruebas con Node.js y Playwright.

## Desarrollo local

La web estática se puede previsualizar sin configurar una base de datos:

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000/>. Para el panel, consulta el [manual técnico de administración](docs/admin.md); usa un proyecto o emulador de prueba, no los datos de producción.

```bash
npm ci
npm test
```

La suite de navegador y las pruebas de base de datos tienen requisitos adicionales descritos en el manual. Para un entorno de Supabase desechable, usa las migraciones versionadas y las instrucciones de pruebas, evitando ejecutar operaciones de reinicio sobre producción.

## Estructura

- `index.html`, `assets/`: web pública.
- `admin/`: interfaz y lógica del panel.
- `supabase/`: configuración y migraciones de base de datos.
- `tests/`: pruebas unitarias, de integración y navegador.
- `docs/admin.md`: puesta en marcha, seguridad, copias de seguridad y recuperación.

Publicación mediante GitHub Pages en el dominio propio. Supabase es un servicio separado; las claves privilegiadas deben mantenerse fuera del código público.
