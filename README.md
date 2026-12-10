# HITO MEMORY — guía de instalación

Proyecto inicial de galería NFC para HITO. Aplicación React + Vite + Supabase, lista para publicar en Vercel.

## Qué incluye
- Galerías públicas por evento: `tudominio.com/001-hito-001`
- Panel privado: `tudominio.com/admin`
- Inicio de sesión con Supabase Auth.
- Alta de eventos, publicación/ocultación, subida múltiple y eliminación de fotos.
- RLS en base de datos y permisos de Storage: solo usuarios añadidos a `admin_users` pueden administrar.

## Paso 1 — Crear Supabase
1. Entra en https://supabase.com y crea un proyecto.
2. Guarda la contraseña de la base de datos en un lugar seguro.
3. Abre **SQL Editor → New query**.
4. Abre `supabase/schema.sql` de este proyecto, copia todo y ejecútalo.
5. En **Project Settings → API** (o **Connect**), copia:
   - Project URL
   - Publishable/anon key (la clave pública, NO la `service_role`).

## Paso 2 — Crear tu usuario administrador
1. En Supabase, abre **Authentication → Users → Add user**.
2. Crea tu usuario con tu email y una contraseña segura.
3. Confirma el usuario si Supabase lo deja pendiente.
4. Copia su **User UID**.
5. En **SQL Editor**, ejecuta esta consulta sustituyendo el UUID:
   ```sql
   insert into public.admin_users (user_id)
   values ('PEGA-AQUI-TU-USER-UID');
   ```
Solo los UID que añadas a `admin_users` tendrán permisos de administración. No compartas ese usuario.

## Paso 3 — Subir el proyecto a GitHub
1. Entra en https://github.com y crea un repositorio nuevo llamado `hito-memory`.
2. Puedes dejarlo **Private**.
3. Descomprime el ZIP de este proyecto en tu ordenador.
4. En el repositorio, selecciona **Add file → Upload files**.
5. Arrastra el contenido de la carpeta del proyecto (no la carpeta ZIP).
6. Pulsa **Commit changes**.

También puedes subirlo con Git desde la terminal:
   ```bash
   npm install
   git init
   git add .
   git commit -m "Initial HITO Memory app"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/hito-memory.git
   git push -u origin main
   ```

## Paso 4 — Publicar en Vercel
1. Entra en https://vercel.com y regístrate con GitHub.
2. Pulsa **Add New → Project** e importa `hito-memory`.
3. Vercel detectará Vite. Framework preset: **Vite**; Build command: `npm run build`; Output directory: `dist`.
4. Antes de desplegar, añade en **Environment Variables**:
   - `VITE_SUPABASE_URL` = tu Project URL
   - `VITE_SUPABASE_ANON_KEY` = tu clave pública anon/publishable
5. Pulsa **Deploy**.
6. Cada cambio que subas a GitHub se publicará automáticamente.

## Paso 5 — Probar
1. Abre `https://TU-PROYECTO.vercel.app/admin`.
2. Inicia sesión con el usuario creado en Supabase.
3. Crea un evento, por ejemplo:
   - Nombre: `HITO #001`
   - Número: `001`
   - Fecha: `2026-12-12`
   - Ubicación: `MALLORCA`
4. Entra en el evento, sube unas fotos.
5. Pulsa **Ver galería**. La página pública tendrá una URL parecida a:
   `https://TU-PROYECTO.vercel.app/001-hito-001`

## Paso 6 — Programar el NFC
1. Abre una app de escritura NFC compatible con tus etiquetas.
2. Elige escribir un registro **URL / URI**.
3. Pega la URL pública del evento, por ejemplo:
   `https://TU-PROYECTO.vercel.app/001-hito-001`
4. Escribe el registro en la etiqueta y prueba con un iPhone y un Android.

El NFC contiene únicamente el enlace. Las fotografías se cambian en Supabase desde el panel, sin reprogramar la etiqueta mientras mantengas la misma URL.

## Dominio propio
En Vercel → Project → Settings → Domains, añade tu dominio o un subdominio, por ejemplo `memory.tudominio.es`. Configura los registros DNS que Vercel te indique. Cuando el dominio funcione, programa ese enlace definitivo en las etiquetas NFC.

## Seguridad y privacidad
- La clave `anon/publishable` está diseñada para usarse en el navegador; las políticas RLS son las que protegen los datos.
- Nunca pongas `service_role`, claves secretas ni contraseñas en variables `VITE_` o en GitHub.
- El bucket de fotos es público para que los asistentes puedan ver imágenes sin iniciar sesión. Esto significa que las fotos y sus URLs son accesibles para cualquiera que las obtenga; no es una galería privada ni un enlace secreto.
- Si necesitas fotos privadas o acceso restringido, habría que cambiar el bucket a privado y generar URLs firmadas.
- Antes de publicar fotos de asistentes, asegúrate de contar con los permisos/consentimientos necesarios.
- El borrado elimina el registro y el archivo de Storage. Haz copias de seguridad de las fotos originales.
- Para un lanzamiento real, añade límites de uso, compresión de imágenes y una política de privacidad/contacto.
