# Plan Maestro de Limpieza, Reducción (< 100 MB) y Empaquetado Dual (Web + Portable Offline GAMS)

**Proyecto:** SIM-PRO / Tarify OS — GAM Sucre  
**Documento:** `PLAN_LIMPIEZA_Y_EMPAQUETADO_GAMS.md`  
**Fecha:** 2026-12-08  
**Objetivo:** Mantener **2 entregas limpias y 100% funcionales**:
1. **Versión Web Institucional** (Vercel + Supabase, repositorio depurado sin basura ni duplicados).
2. **Versión Portable + Instalador Windows para GAMS** (`< 100 MB`, **Opción B: 100% Offline / Autónoma**, con almacenamiento local en `%APPDATA%\TarifyOS-GAMS\`).

---

## 1. Diagnóstico Exacto de Peso (De 623 MB a < 100 MB)

Auditoría de disco realizada sobre `c:\Files ECOTRAFFIC A8\SIM-PRO_TARIFA` antes de la limpieza:

| Carpeta / Elemento | Peso Original | Naturaleza | Acción en Limpieza |
|---|---:|---|---|
| `.next` | **314,17 MB** | Caché de compilación Webpack (`.next/cache`) | **Depurado:** eliminar `.next/cache` (baja de ~314 MB a ~18 MB; en modo `standalone` ocupa ~35–40 MB con dependencias runtime incluidas). |
| `node_modules` | **306,90 MB** | Dependencias `dev` + `runtime` (TypeScript, SWC, ESLint, etc.) | **No se distribuye completo:** el build `output: 'standalone'` extrae solo el subconjunto mínimo requerido en producción (~25–30 MB), reduciendo ~275 MB. |
| `.git` | 1,33 MB | Historial Git | Excluido del instalador GAMS. |
| `src` | 0,62 MB | Código fuente de la aplicación | Núcleo compilado. |
| `.public` | 0,39 MB | Carpeta residual (`screen.png`, `code.html`, copia de `.xlsx`, plan viejo) | **Eliminada del repositorio.** |
| `public` | 0,17 MB | Activos públicos | **Depurada:** eliminados `Modelo_Profesional_...v3.2_Ecotraffic.xlsx` (duplicado exacto de `v3.2.1`) y `Modelo_Tarifario_Sucre_social2_descarga.xlsx`; reemplazados iconos dummy de 86 bytes (`favicon.ico`, `icon-192.png`, `icon-512.png`) por binarios reales. |
| `supabase`, `docs`, `tests`, `.agents`, `scripts`, `data` | ~0,15 MB | Migraciones, documentación, scripts de desarrollo | Excluidos del paquete portable final (excepto semilla base de solo lectura). |

### Resultado de Reducción de Tamaño
- **Repositorio Web limpio (Git / Vercel):** **< 3 MB** de código fuente y activos reales.
- **Paquete Portable / Instalador GAMS (`.next/standalone` + `node.exe` comprimido + lanzador WebView2/Edge):** **~45–75 MB descargables** y **< 95 MB instalados** (cumpliendo la meta `< 100 MB`).

---

## 2. Limpieza Ejecutada y Reglas de Exclusión

### 2.1 Limpieza ya aplicada en el repositorio
- Eliminado `public/Modelo_Profesional_Tarifario_Sucre_v3.2_Ecotraffic.xlsx` (duplicado).
- Eliminado `public/Modelo_Tarifario_Sucre_social2_descarga.xlsx` (obsoleto).
- Eliminada carpeta residual `.public/`.
- Regenerados con formato binario válido:
  - `public/icon-192.png` (192×192 RGBA PNG, 6.516 bytes)
  - `public/icon-512.png` (512×512 RGBA PNG, 18.021 bytes)
  - `public/favicon.ico` (32×32 ICO válido, 1.913 bytes)
- Limpiada caché `.next/cache` (recuperados ~295 MB locales).

### 2.2 Archivos excluidos del paquete final GAMS
Nunca se incluirán en el instalador ni en el portable:
- `.env.local` (prohibido empaquetar claves privadas o `GEMINI_API_KEY`).
- `generate_pdf_plan.py`, `PLAN_IMPLEMENTACION_SaaS_TARIFY_OS_BOLIVIA.pdf`.
- `scripts/`, `docs/`, `tests/`, `.agents/`, `supabase/`, `MEMORY.md`, `tsconfig.tsbuildinfo`, `.git/`.

---

## 3. Arquitectura de las 2 Versiones Limpias

```
                  ┌──────────────────────────────────────┐
                  │   Código Único Next.js + Motor COV   │
                  │   src/lib/engine/ (Calibración E6)   │
                  └──────────────────┬───────────────────┘
                                     │
            ┌────────────────────────┴────────────────────────┐
            ▼                                                 ▼
┌───────────────────────────────┐             ┌───────────────────────────────┐
│   VERSIÓN 1: WEB (Vercel)     │             │  VERSIÓN 2: PORTABLE GAMS     │
│  - TARIFY_OFFLINE_MODE=false  │             │  - TARIFY_OFFLINE_MODE=true   │
│  - Auth & DB: Supabase Cloud  │             │  - Auth & DB: Disco local     │
│  - IA: Gemini + Fallback      │             │    %APPDATA%\TarifyOS-GAMS\   │
│  - Despliegue: main -> Vercel │             │  - IA: Motor determinista     │
│                               │             │  - Sin internet / sin Node    │
└───────────────────────────────┘             └───────────────────────────────┘
```

### Regla de Oro de Integridad
- **Cero cambios en fórmulas del motor (`src/lib/engine/modules/*`)**: ambas versiones producen exactamente la misma matemática regulatoria (`Bs. 3,44` / `2,6818` / `18.761,03` / `2.840,17` a Diésel Bs. 17,95/l, y cálculo dinámico exacto ante cualquier precio como Bs. 20,57/l).

---

## 4. Diseño de la Versión 2: Portable 100% Offline para GAMS (`< 100 MB`)

### 4.1 Por qué NO usar Electron completo para cumplir `< 100 MB`
- **Electron** embebe un binario completo de Chromium (~115–140 MB solo el runtime), lo que eleva cualquier instalador a **150–190 MB**.
- **Solución < 100 MB nativa para Windows 10/11:**
  - Usar **Next.js `output: 'standalone'`** (~35 MB incluyendo dependencias mínimas y `public/`) + **`node.exe` embebido** (comprimido con UPX o empaquetado en NSIS/7z ~15–20 MB en descarga) + **Ventana de aplicación nativa mediante WebView2 / Microsoft Edge App Mode (`msedge.exe --app=http://127.0.0.1:<puerto> --user-data-dir=%APPDATA%\TarifyOS-GAMS\webview`)** lanzada por un pequeño binario host (`.NET` / `C#` / `PowerShell->EXE` o `Tauri` sin Chromium duplicado).
  - **Ventajas:**
    1. Peso del instalador / portable: **~45–65 MB** (`< 100 MB` garantizado).
    2. Cero dependencias externas en la PC del GAMS (no requiere Node.js, Git ni internet).
    3. Interfaz de escritorio limpia (sin barra de direcciones ni pestañas del navegador), icono institucional en barra de tareas e impresión/exportación PDF/Excel nativa.

### 4.2 Almacenamiento Local en `%APPDATA%\TarifyOS-GAMS\`

Cuando `TARIFY_OFFLINE_MODE=true`, las Server Actions usarán un adaptador local (`src/lib/storage/offline-store.ts`) que persiste de forma atómica (`write-temp + rename`) dentro de `%APPDATA%\TarifyOS-GAMS\data\`:

| Archivo Local | Contenido | Equivalente Cloud |
|---|---|---|
| `parameters.json` | Parámetros operativos vigentes (`system_parameters`) | `public.system_parameters` |
| `fares.json` | 6 categorías tarifarias y demandas | `public.fare_categories` |
| `scenarios.json` | Escenarios oficiales + personalizados + borrado lógico | `public.negotiation_scenarios` |
| `routes.json` | 32 rutas urbanas de Sucre | `public.network_routes` |
| `fleet_maintenance.json` | Flota multimodal y plantillas de mantenimiento | `vehicle_types` / `maintenance_*` |
| `audit_logs.jsonl` | Bitácora inmutable append-only con hash SHA-256 encadenado | `public.audit_logs` |
| `users.json` | Cuentas locales con hash `crypto.scryptSync` + salt aleatorio (nunca texto plano) y sesión por cookie firmada `HMAC-SHA256` en `127.0.0.1` | Supabase Auth + `profiles` |

### 4.3 Seguridad en Modo Portable Offline
1. **Primera ejecución (Onboarding local):** Si `users.json` no existe, el sistema crea una semilla segura o solicita configurar la contraseña inicial del Administrador Municipal / SuperAdmin local (mínimo 12 caracteres, hasheada con `scrypt`).
2. **Cookies en `http://127.0.0.1`:** El adaptador de sesión local firma cookies `HttpOnly`, `SameSite=Lax` (sin `Secure` en `127.0.0.1` HTTP local, pero restringido exclusivamente a loopback `127.0.0.1`).
3. **CSP compatible con localhost:** En modo `TARIFY_OFFLINE_MODE=true`, `connect-src 'self'` y sin `Strict-Transport-Security` sobre HTTP loopback.
4. **Asistente IA offline:** `/api/ai-chat` detecta ausencia de `GEMINI_API_KEY` / internet y responde en **< 50 ms** con el motor determinista local (sin errores ni timeouts).

---

## 5. Plan de Implementación Paso a Paso (Versión Portable + Web Limpia)

### Paso 1 · Configuración Dual y Build Standalone (Día 1)
1. Activar `output: 'standalone'` en `next.config.mjs`.
2. Ajustar `src/middleware.ts` para que en `TARIFY_OFFLINE_MODE=true` valide la cookie HMAC local en lugar de llamar a Supabase Auth.
3. Crear `src/lib/storage/offline-store.ts` apuntando a `process.env.TARIFY_DATA_DIR || path.join(process.env.APPDATA, 'TarifyOS-GAMS', 'data')`.

### Paso 2 · Adaptación Offline de Server Actions (Días 2–3)
1. Conectar `src/lib/auth/guard.ts` y `src/actions/auth.ts` al proveedor dual (`Supabase` si `TARIFY_OFFLINE_MODE !== 'true'`, `offline-store` con `scrypt` + HMAC si `TARIFY_OFFLINE_MODE === 'true'`).
2. Conectar `tenant.ts`, `parameters.ts`, `scenarios.ts`, `audit.ts`, `fleet.ts` y `maintenance.ts` al mismo patrón dual para que **100% de las pantallas** (incluyendo `/admin/flota`, `/admin/mantenimiento`, Gestión de Escenarios, Panel de Usuarios y Bitácora SHA-256) funcionen sin internet en el GAMS.

### Paso 3 · Empaquetado Launcher + Instalador NSIS + Portable (Día 4)
1. Crear `desktop/launcher/` (arranca `node.exe server.js` en `127.0.0.1` puerto libre, verifica `/api/health`, abre ventana Edge/WebView2 `--app` y cierra el proceso `node.exe` al cerrar la ventana).
2. Crear script `scripts/build-gams-package.ps1` que:
   - Ejecuta `npm run build` (`standalone`).
   - Copia `.next/static` y `public/` dentro del bundle standalone.
   - Copia `node.exe` (solo el binario runtime necesario).
   - Verifica tamaño total `< 100 MB`.
   - Genera con **NSIS** (`makensis`):
     - `release/Tarify-OS-GAMS-Setup-v4.1.0.exe` (Instalador Windows con ícono real, acceso directo Escritorio/Menú Inicio y desinstalador).
     - `release/Tarify-OS-GAMS-Portable-v4.1.0.zip` / `.exe` (Versión Portable para USB sin instalación).

### Paso 4 · QA de Entrega al GAMS y Medición Final (Día 5)
1. Validar en PC limpia (sin Node.js ni internet):
   - Arranque en frío `< 4 segundos`.
   - Persistencia de cambios en `%APPDATA%\TarifyOS-GAMS\` tras cerrar y reabrir la aplicación.
   - Exportación de `Excel Dinámico .xlsx`, `Reporte PDF`, `Informe Ejecutivo de Variación de Precio`, creación/edición/eliminación de escenarios y usuarios.
   - Calibración exacta intacta (`3,4431 / 2,6818 / 18.761,03 / 2.840,17`).
2. Verificar tamaño final `< 100 MB` y emitir checksum **SHA-256** del instalador para el acta de entrega al GAMS.

---

## 6. Matriz de Entregables Finales

| Entregable | Destino | Peso Objetivo | Persistencia | Internet |
|---|---|---:|---|---|
| **Tarify OS Web** (`main` → Vercel) | Uso institucional en la nube | ~2,5 MB repo | Supabase Cloud (RLS + AUD-002) | Sí |
| **Tarify-OS-GAMS-Setup.exe** | Instalación en equipos del GAMS | **< 75 MB** | `%APPDATA%\TarifyOS-GAMS\` | **No (100% Offline)** |
| **Tarify-OS-GAMS-Portable** | Ejecución directa desde USB | **< 75 MB** | `%APPDATA%\TarifyOS-GAMS\` | **No (100% Offline)** |
