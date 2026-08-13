# Etapa 2A — Login y QR seguro

## Confirmación previa

La base fue validada con:

- cinco tablas con RLS: `true`;
- bucket privado de actas: `true`;
- cuatro funciones principales: `true`;
- primer administrador: activo.

## Antes de subir a GitHub

En Supabase revise **Authentication → URL Configuration**:

- Site URL:
  `https://gwmpdlqyaxksfjusdqol.supabase.co` no debe usarse como Site URL.
- Utilice como Site URL de la aplicación:
  `https://informaticaueai.github.io/sistema-control-digital/`
- Agregue como Redirect URL:
  `https://informaticaueai.github.io/sistema-control-digital/**`

En **Authentication → Providers → Email**:

- mantenga habilitado el acceso por correo y contraseña;
- desactive el registro público de nuevas cuentas si la opción está disponible;
- los controladores deben ser creados por el administrador.

## Publicación

1. Descomprima este ZIP.
2. En GitHub abra el repositorio `sistema-control-digital`.
3. Use **Add file → Upload files**.
4. Suba todos los archivos descomprimidos.
5. Confirme con **Commit changes**.
6. Espere el despliegue de GitHub Pages.
7. Abra:
   `https://informaticaueai.github.io/sistema-control-digital/?v=10`

## Prueba

1. Ingrese como controlador con el administrador creado.
2. Abra el registro del controlado y use datos ficticios.
3. Genere el QR.
4. Confirme visualmente que el QR fue creado.
5. Escanéelo desde el panel autenticado.
6. Verifique que aparecen los datos del servidor.
7. En Supabase, consulte `credential_events` para comprobar el evento `scanned`.

## Qué protege esta versión

- Login individual.
- Verificación de usuario activo y rol.
- QR con UUID, sin nombre, N.I. ni CUIL.
- Datos consultados desde Supabase.
- Auditoría del escaneo.
- RLS y publishable key.

## Qué falta antes del uso operativo real

- Guardado del acta y participantes en la base.
- Subida del PDF al bucket privado.
- Hash SHA-256 del PDF.
- Numeración institucional y estados de firma.
- Panel administrativo de alta, baja, revocación y reemisión.
- Protección contra registros automatizados en el formulario público.
- Revisión formal de seguridad y protección de datos.

Continúe utilizando datos ficticios durante esta etapa.
