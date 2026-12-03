# Red Social

Aplicación web de una red social desarrollada como proyecto académico para la materia **Programación IV**.

El sistema permite a los usuarios registrarse, iniciar sesión, publicar contenido, interactuar con otras publicaciones y administrar sus perfiles. También cuenta con funcionalidades administrativas y un panel de estadísticas.

## Tecnologías utilizadas

### Frontend
- Angular
- TypeScript
- HTML
- SCSS
- Chart.js

### Backend
- NestJS
- Node.js
- TypeScript
- MongoDB Atlas
- Mongoose
- JWT (JSON Web Tokens)

## Estructura del proyecto

```text
red-social/
│
├── red-social-back/       # Backend - NestJS
│   ├── src/
│   ├── test/
│   ├── package.json
│   └── ...
│
├── red-social-front/      # Frontend - Angular
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
│
└── README.md
```

## Funcionalidades

### Usuarios y autenticación
- Registro de usuarios.
- Inicio de sesión mediante JWT.
- Validación de credenciales.
- Protección de rutas privadas.
- Roles de usuario y administrador.
- Edición del perfil personal.

### Publicaciones e interacciones
- Creación de publicaciones con título, contenido e imagen opcional.
- Visualización de publicaciones.
- Edición y eliminación de publicaciones según los permisos.
- Eliminación lógica de publicaciones por parte del administrador.
- Sistema de comentarios.
- Sistema de Me gusta.
- Carga progresiva de publicaciones mediante scroll infinito.

### Perfiles
- Visualización del perfil propio.
- Perfiles públicos de otros usuarios.
- Visualización de las últimas tres publicaciones de cada perfil.
- Registro de visitas a perfiles.

### Administración y estadísticas
- Panel de administración.
- Gestión de usuarios.
- Visualización de estadísticas de publicaciones y comentarios.
- Cantidad de inicios de sesión por usuario.
- Cantidad de visitas recibidas por perfil.
- Estadísticas de Me gusta por día.

## Requisitos previos

Para ejecutar el proyecto necesitás:

- Node.js y npm.
- MongoDB Atlas o una instancia de MongoDB.
- Git.
- Un navegador web moderno.

## Instalación y ejecución

Clonar el repositorio:

```bash
git clone https://github.com/thiagorodriguez05/red-social-thiago-rodriguez.git
cd red-social-thiago-rodriguez
```

### 1. Backend

Ingresar a la carpeta del backend:

```bash
cd red-social-back
```

Instalar dependencias:

```bash
npm install
```

Crear un archivo `.env` con las variables de entorno necesarias para la conexión a MongoDB Atlas y la configuración de JWT.

Iniciar el servidor en modo desarrollo:

```bash
npm run start:dev
```

### 2. Frontend

Abrir otra terminal y acceder a la carpeta del frontend:

```bash
cd red-social-front
```

Instalar dependencias:

```bash
npm install
```

Iniciar Angular:

```bash
npx ng serve
```

Luego acceder desde el navegador a:

```text
http://localhost:4200
```

El backend se ejecuta localmente en el puerto configurado en su aplicación (actualmente 3000).

## Seguridad

- Las credenciales y claves privadas se configuran mediante variables de entorno.
- Los archivos `.env` no deben subirse al repositorio.
- Las rutas protegidas utilizan autenticación y autorización mediante JWT.

## Repositorio

GitHub: https://github.com/thiagorodriguez05/red-social-thiago-rodriguez

---

**Proyecto académico — Programación IV**
