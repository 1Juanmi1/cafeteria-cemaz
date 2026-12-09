# Comunidad digital de la cafetería Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una web pública y un panel administrativo para opiniones privadas, encuestas, premios, noticias, almuerzos del día y respuestas de la cafetería.

**Architecture:** Aplicación Next.js con TypeScript y App Router. Supabase será la capa de persistencia, autenticación de administradores y políticas de acceso; las páginas públicas usarán consultas de solo lectura y acciones de servidor para recibir opiniones, votos y códigos. La interfaz será mobile-first y separará los componentes públicos del área administrativa protegida.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, Supabase JS, Vitest, Testing Library y Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-cafeteria-comunidad-design.md`

## Global Constraints

- No habrá perfiles públicos ni registro de colaboradores.
- El nombre de quien opina es opcional.
- Las opiniones individuales solo serán visibles para administradores.
- Sí se podrán publicar respuestas, conclusiones o mejoras inspiradas en las opiniones recibidas, sin revelar quién las envió.
- La página tendrá máximo cuatro entradas principales: Inicio, Encuestas, Noticias y actividades, y Consultar código.
- El logo oficial se incorporará cuando esté disponible; se usará un espacio provisional claramente reemplazable.
- La interfaz priorizará teléfonos y deberá funcionar también en computadora.
- Los códigos no contendrán datos personales.

## Review Focus

- Envío duplicado de una opinión o voto: debe evitar duplicados accidentales y no crear múltiples premios por una sola acción; test en Task 3.
- Código inválido, manipulado o ya reclamado: debe mostrar un resultado seguro y no filtrar datos internos; test en Task 4.
- Opinión con contenido vacío o excesivamente largo: debe validarse sin perder el texto útil del usuario; test en Task 3.
- Visitante sin sesión intentando acceder a administración: debe recibir rechazo y no datos parciales; test en Task 6.
- Encuesta o almuerzo fuera de vigencia: no debe aceptar votos ni aparecer como contenido activo; test en Task 4.

## File Map

- Create `app/`: rutas públicas y administrativas de Next.js.
- Create `components/`: componentes visuales reutilizables y accesibles.
- Create `lib/`: cliente Supabase, validaciones, generación de códigos y reglas de dominio.
- Create `supabase/migrations/001_initial_schema.sql`: tablas, índices, funciones y políticas RLS.
- Create `tests/unit/`: pruebas de validaciones, códigos y reglas de dominio.
- Create `tests/e2e/`: flujos públicos y administrativos con Playwright.
- Create `public/brand/logo-placeholder.svg`: marcador temporal reemplazable por el logo oficial.

### Task 1: Crear la aplicación base y el sistema visual

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`
- Create: `app/layout.tsx`, `app/globals.css`
- Create: `components/ui/`, `components/layout/`
- Create: `public/brand/logo-placeholder.svg`
- Test: `tests/unit/smoke.test.tsx`

**Interfaces:**
- Produces `SiteHeader`, `PrimaryNavigation`, `SectionCard`, `ActionButton` y tokens visuales reutilizables.

- [ ] **Step 1: Write the failing smoke test**

  Crear una prueba que renderice el layout y compruebe que existen las cuatro entradas principales y el marcador de logo.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npm test -- --run tests/unit/smoke.test.tsx`
  Expected: FAIL porque todavía no existen la aplicación ni los componentes.

- [ ] **Step 3: Implement the base**

  Inicializar Next.js con TypeScript, Tailwind y Vitest; crear el layout mobile-first y la paleta cálido-editorial propuesta. Mantener el logo en un componente reemplazable.

- [ ] **Step 4: Run test to verify it passes**

  Run: `npm test -- --run tests/unit/smoke.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `git add package.json tsconfig.json next.config.ts vitest.config.ts playwright.config.ts app components public tests && git commit -m "chore: scaffold cafeteria community app"`

### Task 2: Modelar datos, acceso administrativo y políticas de privacidad

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `lib/supabase/server.ts`, `lib/supabase/browser.ts`
- Create: `lib/domain/types.ts`
- Test: `tests/unit/schema-contract.test.ts`

**Interfaces:**
- Produces tablas `surveys`, `survey_options`, `survey_responses`, `feedback`, `participation_codes`, `daily_lunches`, `news_posts`, `listening_posts` y `admin_profiles`.
- Produces tipos `Survey`, `Feedback`, `ParticipationCode`, `DailyLunch`, `NewsPost` y `ListeningPost`.

- [ ] **Step 1: Write the failing schema contract test**

  Comprobar que los tipos contienen estados `draft`, `active`, `closed` y `claimed` donde corresponda, que `feedback.name` es opcional y que ninguna entidad pública contiene el texto de una opinión.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npm test -- --run tests/unit/schema-contract.test.ts`
  Expected: FAIL porque no existen tipos ni migración.

- [ ] **Step 3: Implement schema and RLS**

  Crear la migración con UUIDs, fechas de vigencia, índices por estado/fecha y políticas RLS: inserción pública limitada para feedback/respuestas, lectura pública solo de contenido activo y lectura/escritura completa solo para administradores autenticados.

- [ ] **Step 4: Run test and migration checks**

  Run: `npm test -- --run tests/unit/schema-contract.test.ts`
  Expected: PASS; además aplicar la migración en el proyecto Supabase de desarrollo y verificar que las políticas rechazan lecturas administrativas anónimas.

- [ ] **Step 5: Commit**

  `git add supabase lib tests && git commit -m "feat: add private feedback and cafeteria data model"`

### Task 3: Implement opiniones privadas y códigos anónimos

**Files:**
- Create: `lib/domain/feedback.ts`, `lib/domain/codes.ts`
- Create: `app/opinion/page.tsx`, `app/opinion/actions.ts`
- Create: `components/feedback/FeedbackForm.tsx`, `components/feedback/SubmissionReceipt.tsx`
- Test: `tests/unit/feedback.test.ts`, `tests/unit/codes.test.ts`

**Interfaces:**
- `validateFeedback(input: { message: string; name?: string }): { message: string; name?: string }`
- `createParticipationCode(): string`
- `submitPrivateFeedback(input): Promise<{ feedbackId: string; code?: string }>`

- [ ] **Step 1: Write failing tests**

  Probar mensaje requerido, límite de longitud, nombre opcional, generación de códigos no predecibles y que un envío válido no expone el texto de feedback en el recibo público.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npm test -- --run tests/unit/feedback.test.ts tests/unit/codes.test.ts`
  Expected: FAIL por funciones inexistentes.

- [ ] **Step 3: Implement validation, actions and UI**

  Crear el formulario con aviso de privacidad, confirmación clara y acciones para copiar/descargar el código. Usar acción de servidor para guardar la opinión y asociar el código solo cuando la actividad lo requiera.

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npm test -- --run tests/unit/feedback.test.ts tests/unit/codes.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `git add app/opinion components/feedback lib/domain tests && git commit -m "feat: add private feedback submission"`

### Task 4: Encuestas, premios y consulta de códigos

**Files:**
- Create: `lib/domain/surveys.ts`, `lib/domain/prizes.ts`
- Create: `app/encuestas/page.tsx`, `app/encuestas/[slug]/page.tsx`, `app/encuestas/actions.ts`
- Create: `app/codigo/page.tsx`, `app/codigo/actions.ts`
- Create: `components/surveys/SurveyCard.tsx`, `components/prizes/CodeLookup.tsx`
- Test: `tests/unit/surveys.test.ts`, `tests/unit/prizes.test.ts`, `tests/e2e/public-participation.spec.ts`

**Interfaces:**
- `getActiveSurvey(): Promise<Survey | null>`
- `submitSurveyResponse(surveyId: string, optionId: string): Promise<{ code?: string }>`
- `lookupParticipationCode(code: string): Promise<'pending' | 'not-winner' | 'winner' | 'claimed'>`

- [ ] **Step 1: Write failing tests**

  Cubrir encuesta activa, cierre por fecha, opciones inválidas, consulta de código inválido y código ya reclamado.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npm test -- --run tests/unit/surveys.test.ts tests/unit/prizes.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement flows**

  Mostrar una pregunta por tarjeta, opciones fáciles de tocar y recibo de código. La consulta pública devolverá solo el estado, nunca datos internos ni la opinión asociada.

- [ ] **Step 4: Run unit and E2E tests**

  Run: `npm test -- --run tests/unit/surveys.test.ts tests/unit/prizes.test.ts`; `npm run test:e2e -- tests/e2e/public-participation.spec.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `git add app/encuestas app/codigo components/surveys components/prizes lib/domain tests && git commit -m "feat: add surveys and anonymous prize lookup"`

### Task 5: Inicio, almuerzos, noticias y “Lo que estamos escuchando”

**Files:**
- Create: `app/page.tsx`, `app/noticias/page.tsx`
- Create: `components/home/TodayLunches.tsx`, `components/home/ListeningHighlights.tsx`, `components/home/NewsHighlight.tsx`
- Test: `tests/e2e/public-home.spec.ts`

**Interfaces:**
- `getTodayLunches(): Promise<DailyLunch[]>`
- `getPublishedListeningPosts(limit: number): Promise<ListeningPost[]>`
- `getPublishedNews(limit: number): Promise<NewsPost[]>`

- [ ] **Step 1: Write failing E2E test**

  Verificar que Inicio muestra los almuerzos del día, una publicación de “Lo que estamos escuchando”, una novedad, una encuesta y enlaces claros a opinión y código.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npm run test:e2e -- tests/e2e/public-home.spec.ts`
  Expected: FAIL porque las rutas y componentes no existen.

- [ ] **Step 3: Implement public content**

  Diseñar una portada con pocos bloques, prioridad visual para `Almuerzos de hoy`, y publicaciones administrativas sin revelar opiniones originales. Incluir estados vacíos útiles cuando no haya almuerzos, encuesta o noticias.

- [ ] **Step 4: Run test to verify it passes**

  Run: `npm run test:e2e -- tests/e2e/public-home.spec.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `git add app/page.tsx app/noticias components/home tests && git commit -m "feat: add cafeteria home content"`

### Task 6: Panel administrativo protegido

**Files:**
- Create: `app/admin/login/page.tsx`, `app/admin/(protected)/layout.tsx`, `app/admin/(protected)/page.tsx`
- Create: `app/admin/(protected)/opiniones/page.tsx`, `app/admin/(protected)/encuestas/page.tsx`
- Create: `app/admin/(protected)/contenido/page.tsx`, `app/admin/(protected)/premios/page.tsx`
- Create: `components/admin/`, `lib/admin/queries.ts`, `lib/admin/actions.ts`, `middleware.ts`
- Test: `tests/e2e/admin-access.spec.ts`, `tests/e2e/admin-content.spec.ts`

**Interfaces:**
- `requireAdmin(): Promise<AdminSession>`
- `createDailyLunch(input): Promise<DailyLunch>`
- `publishListeningPost(input): Promise<ListeningPost>`
- `resolveFeedback(feedbackId, status): Promise<void>`

- [ ] **Step 1: Write failing E2E tests**

  Comprobar redirección de visitantes no autenticados, lectura privada de opiniones y creación/edición de almuerzos, noticias, publicaciones de escucha, encuestas y ganadores.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npm run test:e2e -- tests/e2e/admin-access.spec.ts tests/e2e/admin-content.spec.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement protected dashboard**

  Proteger rutas con Supabase Auth y middleware. Crear formularios administrativos con validación, estados de publicación y confirmaciones para acciones sensibles. Nunca incluir opiniones privadas en respuestas públicas.

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npm run test:e2e -- tests/e2e/admin-access.spec.ts tests/e2e/admin-content.spec.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  `git add app/admin components/admin lib/admin middleware.ts tests && git commit -m "feat: add protected cafeteria admin panel"`

### Task 7: Accesibilidad, responsive y verificación final

**Files:**
- Modify: `app/globals.css`, `components/`, `app/`
- Create: `tests/e2e/accessibility.spec.ts`

- [ ] **Step 1: Write failing accessibility checks**

  Verificar navegación con teclado, labels de formularios, contraste básico, foco visible, diseño móvil y ausencia de desbordamiento horizontal.

- [ ] **Step 2: Run checks to verify failures**

  Run: `npm run test:e2e -- tests/e2e/accessibility.spec.ts`
  Expected: FAIL en cualquier ruta que no cumpla los criterios.

- [ ] **Step 3: Implement fixes**

  Ajustar semántica, foco, tamaños táctiles, estados de carga/error/vacío y responsive sin llenar la pantalla de elementos.

- [ ] **Step 4: Run complete verification**

  Run: `npm test -- --run`; `npm run test:e2e`; `npm run build`
  Expected: todas las pruebas PASS y build exitoso.

- [ ] **Step 5: Commit**

  `git add app components tests && git commit -m "chore: verify cafeteria community experience"`

