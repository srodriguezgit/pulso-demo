# PULSO — Creative Studio

Proyecto conceptual de diseño interactivo y programación gráfica desarrollado por SR. Digital Studio.

## Características

- Introducción cinematográfica mediante máscaras SVG.
- Animaciones vinculadas al scroll.
- Galería interactiva con perspectiva tridimensional.
- Transiciones cinematográficas entre páginas.
- Shaders personalizados mediante GLSL y WebGL.
- Explorador tridimensional mediante Three.js.
- Laboratorio de diseño generativo.
- Exportación de composiciones SVG y PNG.
- Asistente de brief creativo.
- Diseño responsive y accesibilidad.

## Tecnologías

HTML5, CSS3, JavaScript ES6+, SVG, Three.js, WebGL, GLSL, Canvas API, View Transition API y WebP.

## Arquitectura

Multi-Page Application estática, sin backend ni frameworks frontend.

Carga diferida de recursos gráficos y mecanismos de respaldo para dispositivos sin WebGL.

## Lighthouse

Auditoría móvil de la página principal en entorno local.

| Categoría | Puntuación |
|---|---:|
| Performance | 99/100 |
| Accessibility | 96/100 |
| Best Practices | 100/100 |
| SEO | 63/100 |

| Métrica | Resultado |
|---|---:|
| FCP | 1.5 s |
| LCP | 1.5 s |
| TBT | 70 ms |
| CLS | 0 |
| Speed Index | 1.5 s |

La indexación se encuentra deshabilitada deliberadamente por el carácter conceptual del proyecto.

## Desarrollo local

Ejecutar: npx --yes http-server . -p 5173 -c-1

## Créditos

Diseño y desarrollo: SR. Digital Studio.

Los créditos fotográficos se encuentran en photo-manifest.js.
Three.js conserva su licencia original en assets/vendor/three/LICENSE.

## Proyecto conceptual

PULSO y sus campañas representan marcas ficticias desarrolladas con fines demostrativos y de portfolio.
