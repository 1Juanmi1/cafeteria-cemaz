# La Pausa · Cafetería Cemaz

Primera versión visual de la comunidad digital de la cafetería.

## Qué incluye

- Portada cálida y responsive.
- Almuerzos de hoy.
- Encuesta rápida.
- Formulario de opinión privada con nombre opcional.
- Generación de código de participación.
- Consulta de código ganador.
- Noticias, actividades y sección “Lo que estamos escuchando”.
- Sección de desayunos con checklist de selección diaria para administración.
- Panel administrativo de demostración para publicar almuerzos, desayunos y comunicados.

## Ejecutar localmente

No requiere instalación de dependencias para visualizarla. Abre `index.html` en el navegador. Para ejecutar las pruebas de lógica:

```bash
npm test
```

## Estado de esta versión

Esta es una demo estática. Las opiniones, votos y códigos todavía no se guardan en una base de datos real. El panel administrativo usa almacenamiento local únicamente para demostrar el flujo de publicación; la siguiente etapa conectará Supabase y autenticación real.

El logo actual es un marcador temporal; debe reemplazarse cuando esté disponible el logo oficial. La contraseña de demostración no debe utilizarse en producción.

## Publicación inicial

Esta versión puede publicarse como sitio estático en GitHub Pages. Cuando se agregue la base de datos y el panel administrativo, se recomienda desplegar la aplicación completa en Vercel con Supabase.
