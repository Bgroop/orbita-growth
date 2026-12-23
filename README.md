# Órbita Growth — sitio web

Sitio institucional de Órbita Growth, publicado en **https://orbitagrowth.cl**.

Es un sitio estático hecho con [Astro](https://astro.build), React y Tailwind CSS, alojado en Netlify. El formulario de contacto usa **Netlify Forms**: los mensajes llegan al panel de Netlify, en *Forms → contacto*.

## Requisitos

- Node.js 24
- pnpm 12 (con Node 24 basta con `corepack enable`)

## Correr en local

```sh
pnpm install
pnpm dev        # http://localhost:4321
```

Otros comandos:

| Comando        | Qué hace                                         |
| :------------- | :----------------------------------------------- |
| `pnpm build`   | Genera el sitio final en `dist/`                 |
| `pnpm preview` | Sirve `dist/` en local para revisarlo antes de publicar |

En local el formulario de contacto solo simula el envío. Los mensajes reales se reciben únicamente en el sitio publicado.

## Estructura

```text
public/            archivos estáticos (imágenes, videos, fuentes, _redirects)
src/pages/         páginas (index.astro, robots.txt, sitemap.xml)
src/landing/       componentes de la landing y textos (data.js)
src/styles/        estilos globales
netlify.toml       configuración de build, headers de seguridad y caché
```

Casi todos los textos del sitio (servicios, casos, métricas, clientes) están en `src/landing/data.js`.

## Cómo se publica

El sitio se publica solo: **cada push a la rama `main` de GitHub dispara un deploy en Netlify**. Netlify instala las dependencias, corre `pnpm build` y publica `dist/` con la configuración de `netlify.toml`.

- Si un deploy falla, el sitio sigue mostrando la última versión buena.
- Cada pull request genera una vista previa (deploy preview) con su propia URL.
- Para volver a una versión anterior: Netlify → *Deploys* → elegir el deploy → *Publish deploy*.

> ⚠️ **No publiques arrastrando carpetas a Netlify ni con `netlify deploy` manual.**
> Un deploy manual reemplaza el sitio por algo que no está en GitHub. Además se salta `netlify.toml`, así que se pierden los headers de seguridad y la caché, y el siguiente push lo vuelve a sobrescribir. Todo cambio debe pasar por un commit en `main`.

## Variables de entorno

El sitio **no necesita variables de entorno**. Si en el futuro hiciera falta alguna (por ejemplo, una clave de API), se carga en Netlify, en *Site configuration → Environment variables*, y **nunca** se sube al repositorio. Los archivos `.env` están excluidos en `.gitignore`.

## Dominios

- `orbitagrowth.cl` es el dominio principal.
- `orbitagrowth.com` y `www.orbitagrowth.com` redirigen al principal (ver `public/_redirects`).
