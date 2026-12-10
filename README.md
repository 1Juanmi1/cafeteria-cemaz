# La Pausa · Cafetería Cemaz

Sitio público y panel de administración para publicar menús, novedades, encuestas, opiniones y actividades de premios.

## Ejecutar y probar

Abre `index.html` para consultar la página. Las pruebas de lógica se ejecutan con:

```bash
npm test
```

La página y el panel usan Firebase Authentication y Firestore. El panel solo acepta el UID administrativo configurado en `src/admin.js` y `firestore.rules`.

## Desayunos

El catálogo está en `breakfastProducts`; el menú público del día se guarda en `dailyBreakfast/current`. La página diferencia entre domingo, una selección vacía, una publicación inexistente y un error de lectura. El menú de ejemplo ya no se presenta como si estuviera publicado.

## Actividades y códigos de premio

- El administrador abre una actividad indicando el premio, la cierra, realiza un sorteo y marca la entrega.
- Cada opinión enviada mientras la actividad está abierta recibe un código nuevo en formato `CAF-XXXXXX-XXXXXX`.
- El texto y el nombre opcional permanecen en `opinions`, con lectura solo administrativa. `prizeEntries` contiene únicamente el código y los datos mínimos de la actividad.
- La consulta pública permite leer un código exacto; no permite listar participaciones. Los códigos de actividades anteriores no se migran a las nuevas actividades.
- Sin cuenta de usuario, cada envío de opinión puede generar una participación; el sistema no puede garantizar una participación por persona.

## Publicación y reglas

El sitio estático puede publicarse en GitHub Pages. Antes de usar las funciones nuevas de premios, publica `firestore.rules` en el proyecto de Firebase `cafeteria-cemaz`; las reglas nuevas son necesarias para guardar conjuntamente opinión y participación y proteger las consultas. Este cambio no despliega reglas ni escribe datos en Firebase.

El logo oficial puede integrarse cuando esté disponible.
