# Diseño: Comunidad digital de la cafetería

**Fecha:** 2026-12-08  
**Estado:** Propuesta pendiente de aprobación

## Intención

Crear una página web sencilla, estética y fácil de usar para la cafetería de una empresa. La página debe convertir la visita cotidiana de los colaboradores en participación: opiniones privadas, encuestas, noticias, actividades y premios.

La experiencia debe sentirse como un tablón digital moderno y acogedor de la cafetería, no como un formulario corporativo ni como una red social saturada.

## Objetivos

- Permitir enviar opiniones privadas sin crear una cuenta.
- Permitir participar en encuestas de forma rápida.
- Comunicar novedades como menús especiales, actividades y anuncios.
- Publicar diariamente los almuerzos disponibles.
- Comunicar qué opiniones se han escuchado y qué mejoras o respuestas ha tomado la cafetería.
- Generar códigos anónimos para participar en premios.
- Permitir consultar posteriormente si un código resultó ganador.
- Dar a los administradores un espacio protegido para revisar opiniones y gestionar contenido.
- Mantener una interfaz clara, ligera y usable desde teléfono y computadora.

## No objetivos

- No habrá perfiles públicos ni registro de colaboradores.
- No se publicarán las opiniones individuales.
- Sí se podrán publicar respuestas, conclusiones o mejoras inspiradas en las opiniones recibidas, sin revelar quién las envió.
- No se crearán funciones de chat o comunidad pública.
- No se inventará un logo: el logo oficial queda pendiente de recibir e integrar.
- No se enviarán notificaciones personales si no existe un medio de contacto.

## Principios de experiencia

- **Pocos caminos:** máximo cuatro entradas principales: Inicio, Encuestas, Noticias y actividades, y Consultar código.
- **Participación rápida:** cada acción importante debe poder comenzar en un clic.
- **Privacidad visible:** explicar con claridad que las opiniones solo las verá el equipo administrador.
- **Contenido vivo:** destacar la novedad actual sin llenar la pantalla de módulos.
- **Mobile first:** priorizar el uso desde un teléfono mientras la persona está en la cafetería.

## Dirección visual elegida

### Cálida-editorial con detalles dinámicos

- Paleta base propuesta: crema, café, terracota y verde suave.
- Tipografía legible, con una tipografía de personalidad para titulares y otra neutra para textos y controles.
- Tarjetas amplias, bordes suaves, espacios generosos y jerarquía visual clara.
- Fotografías o ilustraciones de comida solo como acentos, no como decoración en cada sección.
- Encuestas, premios y llamados a participar con un poco más de color y movimiento.
- El logo oficial se incorporará cuando esté disponible; su espacio y proporción deben poder cambiarse sin rehacer el diseño.

## Estructura pública

### Inicio

- Encabezado con logo pendiente, nombre de la cafetería y navegación sencilla.
- Mensaje breve que invite a participar de manera natural.
- Acción destacada para enviar una opinión privada.
- Encuesta activa o llamada a votar.
- Novedad principal, por ejemplo “Viernes de carnitas”.
- Bloque visible de **Almuerzos de hoy**, con el nombre de cada almuerzo disponible durante el día.
- Espacio **Lo que estamos escuchando**, donde la cafetería comparte respuestas, decisiones o mejoras basadas en las opiniones recibidas, sin mostrar opiniones privadas ni datos personales.
- Tarjeta de premio o actividad vigente.
- Acceso visible para consultar un código.

### Opinión privada

- Texto corto explicando quién puede verla.
- Campo de opinión o recomendación.
- Nombre opcional.
- Confirmación clara después de enviar.
- Si la opinión participa en un premio, generar y mostrar el código una sola vez con opción de copiar, descargar o escanear/guardar.

### Encuestas

- Una pregunta principal por pantalla o tarjeta.
- Opciones grandes y fáciles de tocar.
- Indicador de participación y mensaje de cierre.
- Si aplica, generación de código al terminar.

### Noticias y actividades

- Lista breve de novedades actuales.
- Fechas, horarios y detalles prácticos.
- Actividades o promociones separadas visualmente de las noticias para que no se mezclen.

### Almuerzos de hoy

- Sección pública y prioritaria para consultar los almuerzos disponibles ese día.
- Cada opción puede incluir nombre, descripción breve, precio u horario cuando sea necesario.
- El contenido debe poder actualizarse o reemplazarse diariamente desde el área administrativa.

### Lo que estamos escuchando

- Sección pública de comunicación entre la cafetería y sus clientes.
- Publicaciones breves como “Nos pidieron más opciones vegetarianas” o “A partir del lunes tendremos…”.
- Nunca debe mostrar el texto original de una opinión privada, el nombre de quien la envió ni información que permita identificarla.
- Las publicaciones pueden tener estado de respuesta, en proceso o implementado.

### Consultar código

- Campo para introducir el código anónimo.
- Resultado: pendiente, no ganador, ganador o premio reclamado.
- La página de ganadores puede mostrar códigos parcialmente ocultos; la comprobación completa se hace introduciendo el código privado.

## Sistema de premios sin registro

1. La persona completa una encuesta o actividad.
2. El sistema genera un código único y no asociado a nombre.
3. La persona lo guarda en su dispositivo o lo copia.
4. Al cerrar la actividad, el administrador selecciona o registra el código ganador.
5. Se publica un identificador parcialmente oculto o un aviso de resultados.
6. La persona consulta su código completo para confirmar el resultado.
7. La cafetería marca el premio como reclamado después de verificarlo.

La solución protege la privacidad, pero no puede garantizar que un código compartido no sea usado por otra persona. Para premios importantes, el administrador debe verificar el código y aplicar una regla operativa de entrega.

## Área administrativa

Debe existir una zona protegida para:

- Leer opiniones privadas.
- Crear, editar, activar y cerrar encuestas.
- Publicar noticias y actividades.
- Publicar y actualizar los almuerzos del día.
- Crear publicaciones de respuestas y mejoras en **Lo que estamos escuchando**.
- Gestionar códigos ganadores y marcar premios reclamados.
- Ver estados básicos de participación.

La forma exacta de autenticación y el número de administradores quedan como decisiones de implementación, pero el acceso no debe estar disponible para visitantes.

## Datos y privacidad

- El nombre de quien opina es opcional.
- No se requiere cuenta de usuario.
- No se debe mostrar públicamente el texto de las opiniones.
- Los códigos deben ser suficientemente difíciles de adivinar y no contener datos personales.
- Debe mostrarse un aviso sencillo sobre el uso privado de las opiniones.
- La retención y eliminación de opiniones debe poder definirse desde la administración o mediante una política acordada.

## Enfoques considerados

1. **Cálido-editorial:** elegido. Equilibra confianza, personalidad de cafetería y claridad.
2. **Fresco y dinámico:** más llamativo para encuestas y premios, pero aumenta el riesgo de saturación.
3. **Minimalista corporativo:** muy claro y fácil de mantener, pero menos memorable y menos conectado con la experiencia de una cafetería.

## Pendientes antes de construir

- Recibir el logo oficial y sus reglas de uso.
- Confirmar nombre exacto de la cafetería.
- Definir textos reales, colores oficiales y fotografías disponibles.
- Confirmar quiénes serán los administradores.
- Definir cuánto tiempo se guardarán las opiniones y los códigos.
- Confirmar reglas de selección y entrega de premios.

## Criterio de aprobación

Este documento debe aprobarse antes de crear la interfaz, instalar dependencias o implementar funcionalidades.

## Reglas operativas confirmadas

- El servicio de almuerzos inicia a las 11:30 y no se mostrará una hora de finalización.
- La página pública no mostrará la fecha del menú ni descripciones detalladas de sus ingredientes.
- Cada día se publicarán dos almuerzos: el precio normal es Q20.
- Solo se mostrará la etiqueta **Almuerzo especial** cuando corresponda; su precio es Q25.
- No se ofrecen postres ni opciones vegetarianas.
- Los viernes puede publicarse un aviso de almuerzo especial.
- Los desayunos tendrán una sección independiente y el administrador seleccionará mediante checklist los productos disponibles del día.
- Los domingos no hay servicio de cafetería; de lunes a sábado se utiliza el horario normal.
- El acceso administrativo será una ruta separada y discreta, no un enlace visible en la página pública.
- La autenticación de demostración es temporal; la versión publicada deberá usar autenticación real y no una contraseña expuesta en el código público.
