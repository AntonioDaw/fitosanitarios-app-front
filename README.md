# Frontend de Fitosanitarios 2.0

Next.js App Router, TypeScript y Auth.js. Las páginas de `app/dashboard` leen datos de Laravel desde el servidor; los componentes de `app/components` gestionan la interacción. `app/lib` contiene contratos, validación y acciones por dominio. `requestLaravelWithAuth` es la frontera HTTP autenticada; Laravel conserva la autorización y las reglas de negocio definitivas.

## Desarrollo local

La configuración compartida, Docker Compose y las plantillas están en el repositorio de infraestructura. Desde esa raíz, `./dev.ps1 start` inicia el entorno. Usa solo las bases locales definidas por ese Compose. Las variables privadas se crean a partir de las plantillas de infraestructura y no se versionan.

Para trabajar fuera del contenedor, instala las dependencias del lockfile con `npm ci` y ejecuta `npm run dev`. La URL local habitual es `http://localhost:3000`; Next.js llama a Laravel desde el servidor mediante `LARAVEL_API_URL`. Auth.js usa las variables de sesión descritas en las plantillas.

## Verificación

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

Las pruebas Node ejercitan contratos y funciones sin la base persistente. El build puede requerir acceso a Google Fonts. `npm audit` requiere acceso al registro de npm; revisa el resultado antes de actualizar versiones. La regresión de navegador y la conciliación aislada se documentan en `VALIDATION.md` del repositorio de infraestructura.

## Territorio (8.1.6)

El administrador planta una variedad en uno o varios sectores vacíos de una sola parcela desde `/dashboard/cultivos/plantar`. «Seleccionar todos» envía los IDs explícitos de los sectores disponibles mostrados. El detalle de parcela y `/dashboard/sectores` permiten desplantar un sector con confirmación, desactivar con motivo obligatorio y reactivar. Ambos listados filtran activos, inactivos o todos; la disponibilidad de un sector depende también del estado de su parcela.

Las acciones territoriales validan IDs, rol, motivo y respuesta de Laravel. Un conflicto o una respuesta incierta exige actualizar el estado antes de repetir. El resumen de cada aplicación muestra la variedad copiada al registrarla por sector; si esa copia histórica es nula, presenta «Variedad no registrada». Las aplicaciones conservan la selección multiparcela y sus flujos de aprobación, rechazo y anulación.

La suite `../scripts/e2e.ps1` crea un proyecto Compose con MySQL `tmpfs`, verifica el aislamiento y retira sus recursos al terminar. Las migraciones nuevas se ejecutan únicamente allí hasta el ensayo de transición autorizado en 8.1.7.

## Convenciones

Las páginas servidor validan parámetros de URL y distinguen listas vacías de fallos. Las Server Actions comprueban entrada, sesión y rol antes de enviar mutaciones; un resultado incierto exige consultar el estado antes de reintentar. El inventario usa cadenas decimales para cantidades y EUR para costes. Los esquemas Zod en las fronteras críticas comprueban la respuesta antes de confirmar una operación.
