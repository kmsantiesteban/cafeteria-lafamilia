# Cafetería · Parte de Turno (Control en la Nube)

Aplicación web progresiva (PWA) móvil para gestionar en tiempo real los turnos, ventas, almacén y dinero de la cafetería, con sincronización en la nube (**Firebase Firestore**) y soporte **offline**.

## Stack y arquitectura

- **Frontend**: HTML5, JavaScript vanilla (`app.js`) y Tailwind CSS (vía CDN), sin paso de compilación.
- **Base de datos y tiempo real**: Firebase Firestore (SDK compat `10.12.2`) con listeners `onSnapshot` para actualización en vivo entre dispositivos y persistencia offline (`enablePersistence`).
- **PWA**: `manifest.json` y `sw.js` (Service Worker con caché de recursos principales) para instalarla en el móvil como app.

## Cómo usarla

### Opción 1 – Hosting estático (recomendada)
1. Sube los archivos del repositorio (`index.html`, `app.js`, `manifest.json`, `sw.js`) a cualquier hosting estático (GitHub Pages, Netlify, Cloudflare Pages, Vercel, etc.).
2. Abre la URL en Chrome (Android) o Safari (iOS).
3. En el menú del navegador elige **“Añadir a la pantalla de inicio”** o **“Instalar app”**.

### Opción 2 – Local
- Sirve la carpeta con un servidor HTTP local (por ejemplo `npx serve .` o Live Server). Evita abrir `index.html` con `file://` para no tener restricciones con el Service Worker ni la caché local.

### Configuración de Firebase
La configuración de Firebase se encuentra al inicio de `app.js` (`firebaseConfig`). Si deseas conectarla a tu propio proyecto de Firebase, reemplaza esas credenciales y asegúrate de tener Firestore habilitado.

## Roles y acceso

Al abrir la app se solicita seleccionar usuario (la sesión actual se recuerda en `localStorage`):
- **Administrador / Dueña**: accede con PIN numérico (por defecto `1234`, modificable desde **Más → Cambiar PIN de Administrador**). Tiene acceso completo: gestión de productos y precios, trabajadores, importación de compras, valor del inventario, auditoría de movimientos, exportación de respaldos y borrado de datos.
- **Trabajador**: accede eligiendo su nombre de la lista. Puede abrir/operar turnos, registrar movimientos de almacén y dinero, quedando su nombre registrado en cada operación.

## Funcionalidades incluidas

- **Inicio**: resumen del día, turnos abiertos en vivo, últimos partes cerrados, alerta de productos con stock bajo (`< 5`) y actividad reciente de almacén (visible para Admin).
- **Turno**:
  - Crear turno asignando una o varias personas.
  - Registrar entregas de mercancía y ventas (incluye alta rápida de productos).
  - Cerrar turno generando automáticamente el **Parte** (venta total, inversión, ganancia y unidades).
  - Opciones de **impresión en hoja carta** del parte de turno.
- **Almacén**:
  - Stock actual, filtros (todos, stock bajo, sin stock) y buscador.
  - Entradas, salidas y ajustes manuales de stock con historial de movimientos.
  - *(Solo Admin)* Valor total del inventario al costo, descarga de plantilla CSV, carga masiva de compras desde CSV e historial de compras e inversión.
- **Dinero**:
  - Registro de entradas y salidas en **CUP** indicando el medio (`Efectivo`, `Tarjeta BANDEC`, `Tarjeta BPA`, `Transferencia`, `USD`, `Otro`) y cálculo de saldo aproximado.
- **Más**:
  - Cambio de usuario/sesión.
  - *(Solo Admin)* Catálogo de productos y precios, gestión de trabajadores/personas, cambio de PIN, exportación de respaldo completo en JSON y reinicio de base de datos.

## Datos iniciales (Seed)

Si las colecciones en Firestore están vacías al iniciar la app, se cargan automáticamente:
- **49 productos** iniciales (`PRODUCTOS_SEED` en `app.js`) con costo, precio de venta y stock inicial `0`.
- **2 personas por defecto**: `Jose` y `Aniuska` (`PERSONAS_SEED` en `app.js`).
- **PIN inicial de administrador**: `1234`.
