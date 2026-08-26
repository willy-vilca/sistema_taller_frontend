# Aplicación de escritorio — Taller San Marcos

Esta versión funciona sin internet en una computadora con Windows de 64 bits. El instalador incluye la interfaz, el backend y el runtime de Java, por lo que no es necesario instalar Java, PostgreSQL, Node.js ni configurar servicios de Azure en la computadora del taller.

## Probar el instalador

1. Cierra cualquier instancia anterior de la aplicación.
2. Ejecuta `release/Taller San Marcos-Setup-0.0.1.exe`.
3. Completa el asistente de instalación y abre **Taller San Marcos** desde el acceso directo creado.
4. En el primer inicio, la aplicación crea automáticamente su base de datos SQLite local.

Credenciales de demostración iniciales:

- Administrador: `admin` / `Admin123!`
- Empleado: `empleado` / `Empleado123!`

Antes de entregar la aplicación, inicia sesión como administrador y cambia o reemplaza esas cuentas desde Administración.

## Dónde se guardan los datos

En la aplicación instalada, los datos se almacenan únicamente en esta computadora:

`C:\Users\<usuario-de-Windows>\AppData\Roaming\taller-frontend\data\taller.db`

No se debe borrar ese archivo ni desinstalar la aplicación marcando una opción que elimine los datos si se desea conservar la información del taller.

## Generar nuevamente el instalador (desarrollo)

Desde la carpeta `taller-frontend`, con Java 21 disponible para Maven:

```powershell
$env:JAVA_HOME = 'C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.1\jbr'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
npm.cmd run desktop:build
```

El resultado se genera en `taller-frontend/release/`. El proceso crea la interfaz para escritorio, empaqueta el backend Spring Boot con el perfil `desktop` y agrega un runtime Java autónomo.

## Desarrollo local

Para probar solo el backend de escritorio, el perfil que se utiliza es `desktop`. Este perfil abre el servidor únicamente en `127.0.0.1`, utiliza SQLite y deshabilita las notificaciones por correo.

La aplicación instalada no depende del frontend o backend desplegados en Azure: todo se ejecuta localmente dentro de la misma computadora.
