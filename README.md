# Red Social

Aplicación web de red social desarrollada como proyecto académico para la materia **Programación IV**.

Permite registrarse, iniciar sesión, publicar contenido con imagen opcional, comentar y dar me gusta. Incluye un perfil por usuario y un panel de administración de usuarios.

## Tecnologías

### Frontend
- Angular (componentes standalone y signals)
- TypeScript, HTML y SCSS

### Backend
- NestJS sobre Node.js, con TypeScript
- MongoDB con Mongoose
- JWT para la autenticación y bcrypt para las contraseñas
- class-validator para validar los datos y Multer para la subida de imágenes

## Estructura del proyecto

```text
red-social/
├── red-social-back/    # Backend (NestJS)
├── red-social-front/   # Frontend (Angular)
└── README.md
```

## Estado del proyecto

### Implementado
- Registro de usuarios con foto de perfil opcional.
- Inicio de sesión con nombre de usuario o correo. La sesión dura 15 minutos.
- Aviso antes del vencimiento de la sesión (a los 10 minutos) y cierre automático al vencer.
- Cambio de nombre de usuario desde el perfil.
- Rutas privadas protegidas con guards.
- Roles `usuario` y `administrador`.
- Publicaciones con título, descripción e imagen opcional.
- Listado paginado de publicaciones, con orden por fecha o por me gusta.
- Me gusta y quitar me gusta.
- Baja lógica de publicaciones, por el autor o por un administrador.
- Últimas publicaciones en el perfil de cada usuario.
- Comentarios con carga de a 5 y botón "Ver más". Eliminación por el autor o por un administrador.
- Backend de administración de usuarios: listar, crear, deshabilitar y habilitar. Un usuario deshabilitado no puede iniciar sesión.

### Pendiente
- Pantallas de administración de usuarios en el front (`dashboard/usuarios`).
- Estadísticas con gráficos (`dashboard/estadísticas`), tanto en el back como en el front.
- PWA.
- Tres pipes propias y tres directivas propias.

## Requisitos previos

- Node.js (versión LTS) y npm.
- MongoDB local o una cuenta de MongoDB Atlas.
- Git.
- Un navegador web moderno.

## Instalación y ejecución

Clonar el repositorio:

```bash
git clone https://github.com/thiagorodriguez05/red-social-thiago-rodriguez.git
cd red-social-thiago-rodriguez
```

### 1. Backend

```bash
cd red-social-back
npm install
```

Crear un archivo `.env` dentro de `red-social-back/` con estas variables:

```env
MONGO_URI=mongodb://localhost:27017/red-social
JWT_SECRET=una_clave_larga_y_aleatoria
JWT_EXPIRES=15m
```

Si usás MongoDB Atlas, reemplazá `MONGO_URI` por la cadena de conexión de tu cluster.

Si la carpeta `uploads/` no existe dentro de `red-social-back/`, creala: ahí se guardan las imágenes subidas.

Iniciar el servidor en modo desarrollo:

```bash
npm run start:dev
```

El backend queda disponible en `http://localhost:3000`.

### 2. Frontend

En otra terminal:

```bash
cd red-social-front
npm install
npx ng serve
```

Acceder desde el navegador a `http://localhost:4200`.

## Crear un administrador

El registro público siempre crea usuarios con perfil `usuario`. Para obtener un administrador:

1. Registrate desde la aplicación.
2. En la colección `users` de la base de datos, cambiá el campo `perfil` de ese usuario a `administrador`. No modifiques el campo `password`.
3. Cerrá sesión e iniciá sesión de nuevo, porque el perfil se toma al momento del login.

## Seguridad

- Las credenciales y claves privadas se configuran mediante variables de entorno.
- Los archivos `.env` no se suben al repositorio.
- Las rutas protegidas usan autenticación y autorización mediante JWT.

## Repositorio

https://github.com/thiagorodriguez05/red-social-thiago-rodriguez

---

**Proyecto académico, Programación IV**
