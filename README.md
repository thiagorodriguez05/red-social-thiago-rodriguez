# Red Social

Aplicación web de red social desarrollada como proyecto académico para la materia **Programación IV**.

Permite registrarse, iniciar sesión, publicar contenido con imagen opcional, comentar, dar me gusta y administrar usuarios. También incluye un panel de administración con estadísticas.

## Tecnologías

### Frontend
- Angular (componentes standalone y signals)
- TypeScript, HTML y SCSS
- Chart.js para los gráficos de estadísticas

### Backend
- NestJS sobre Node.js, con TypeScript
- MongoDB (local o MongoDB Atlas) con Mongoose
- JWT para autenticación y bcrypt para las contraseñas
- class-validator para validar los datos y Multer para las imágenes

## Estructura del proyecto

```text
red-social/
├── red-social-back/    # Backend (NestJS)
├── red-social-front/   # Frontend (Angular)
└── README.md
```

## Funcionalidades

### Usuarios y autenticación
- Registro de usuarios, con foto de perfil opcional.
- Inicio de sesión con nombre de usuario o correo. La sesión dura 15 minutos.
- Aviso antes de que expire la sesión y cierre automático al vencer.
- Cambio de nombre de usuario desde el perfil.
- Rutas privadas protegidas por guards.
- Roles `usuario` y `administrador`.
- Administración de usuarios (solo administradores): listar, crear, deshabilitar y habilitar. Un usuario deshabilitado no puede iniciar sesión.

### Publicaciones
- Creación de publicaciones con título, descripción e imagen opcional.
- Listado paginado, con orden por fecha o por me gusta.
- Me gusta y quitar me gusta.
- Baja lógica: la publicación puede darla de baja su autor o un administrador.
- Últimas publicaciones de cada usuario en su perfil.

### Comentarios
- Creación de comentarios.
- Carga de a 5 comentarios con el botón "Ver más".
- Eliminación de comentarios por su autor o por un administrador.

### Estadísticas (solo administradores)
- Publicaciones por usuario en un rango de fechas.
- Comentarios en un rango de fechas.
- Comentarios por publicación en un rango de fechas.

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
2. En la base de datos, en la colección `users`, cambiá el campo `perfil` de ese usuario a `administrador`. No modifiques el campo `password`.
3. Cerrá sesión e iniciá sesión de nuevo, porque el perfil se toma al momento del login.

## Seguridad

- Las credenciales y claves privadas se configuran mediante variables de entorno.
- Los archivos `.env` no deben subirse al repositorio.
- Las rutas protegidas usan autenticación y autorización mediante JWT.

## Repositorio

https://github.com/thiagorodriguez05/red-social-thiago-rodriguez

---

**Proyecto académico, Programación IV**
