
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';

import {
  UsersService,
  UsuarioAdmin,
  VisitasPorUsuario
} from '../../../services/users.service';

import {
  PublicacionesService,
  PublicacionAdmin
} from '../../../services/publicaciones.service';

import { EstadoUsuarioDirective } from '../../../shared/directives/estado-usuario';
import { AutoFocusDirective } from '../../../shared/directives/auto-focus';
import { AdminNavbarComponent } from '../../../shared/admin-navbar/admin-navbar';
import { RolUsuarioPipe } from '../../../shared/pipes/rol-usuario-pipe';
import { ResaltarHoverDirective } from '../../../shared/directives/resaltar-hover';

interface NuevoUsuario {
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  password: string;
  fechaNacimiento: string;
  descripcion: string;
  perfil: 'usuario' | 'administrador';
}

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    AdminNavbarComponent,
    RolUsuarioPipe,
    ResaltarHoverDirective,
    AutoFocusDirective,
    EstadoUsuarioDirective
  ],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.scss'
})
export class Usuarios implements OnInit {

  readonly apiUrl = environment.apiUrl;

  private usersService = inject(UsersService);
  private publicacionesService = inject(PublicacionesService);

  usuarios = signal<UsuarioAdmin[]>([]);
  cargando = signal(false);
  creando = signal(false);
  error = signal('');
  mensaje = signal('');

  // Estadísticas de visitas por usuario
  visitasPorUsuario = signal<Record<string, number>>({});
  cargandoEstadisticas = signal(false);

  mostrarFormulario = signal(false);
  archivoSeleccionado: File | null = null;

  // Gestión de publicaciones de usuarios
  mostrarPublicaciones = signal(false);
  usuarioSeleccionado = signal<UsuarioAdmin | null>(null);
  publicacionesUsuario = signal<PublicacionAdmin[]>([]);
  cargandoPublicaciones = signal(false);
  eliminandoPublicacion = signal<string | null>(null);

  // Confirmación personalizada para eliminar publicaciones
  publicacionAEliminar = signal<PublicacionAdmin | null>(null);

  busqueda = '';

  nuevoUsuario: NuevoUsuario = this.usuarioVacio();

  ngOnInit(): void {
    this.cargarUsuarios();
    this.cargarEstadisticasVisitas();
  }

  private usuarioVacio(): NuevoUsuario {
    return {
      nombre: '',
      apellido: '',
      correo: '',
      nombreUsuario: '',
      password: '',
      fechaNacimiento: '',
      descripcion: '',
      perfil: 'usuario'
    };
  }

  // CARGAR USUARIOS
  cargarUsuarios(): void {
    this.cargando.set(true);
    this.error.set('');

    this.usersService.listar().subscribe({
      next: (usuarios) => {
        this.usuarios.set(usuarios);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
        this.error.set('No se pudieron cargar los usuarios.');
        this.cargando.set(false);
      }
    });
  }

  // CARGAR ESTADÍSTICAS DE VISITAS
  cargarEstadisticasVisitas(): void {
    this.cargandoEstadisticas.set(true);

    this.usersService.obtenerEstadisticasVisitas().subscribe({
      next: (estadisticas: VisitasPorUsuario[]) => {
        const visitas: Record<string, number> = {};

        estadisticas.forEach((estadistica) => {
          visitas[estadistica.usuarioId] = estadistica.cantidadVisitas;
        });

        this.visitasPorUsuario.set(visitas);
        this.cargandoEstadisticas.set(false);
      },
      error: (err) => {
        console.error('Error al cargar estadísticas de visitas:', err);
        this.cargandoEstadisticas.set(false);
      }
    });
  }

  // OBTENER VISITAS DE UN USUARIO
  obtenerVisitas(usuarioId: string): number {
    return this.visitasPorUsuario()[usuarioId] ?? 0;
  }

  // FILTRAR USUARIOS
  usuariosFiltrados(): UsuarioAdmin[] {
    const termino = this.busqueda.toLowerCase().trim();

    if (!termino) {
      return this.usuarios();
    }

    return this.usuarios().filter(usuario =>
      `${usuario.nombre} ${usuario.apellido} ${usuario.correo} ${usuario.nombreUsuario}`
        .toLowerCase()
        .includes(termino)
    );
  }

  // CAMBIAR ESTADO DEL USUARIO
  cambiarEstado(usuario: UsuarioAdmin): void {
    this.error.set('');
    this.mensaje.set('');

    const operacion = usuario.activo
      ? this.usersService.deshabilitar(usuario._id)
      : this.usersService.habilitar(usuario._id);

    operacion.subscribe({
      next: () => {
        this.mensaje.set('El estado del usuario se actualizó correctamente.');
        this.cargarUsuarios();
      },
      error: (err) => {
        console.error('Error al cambiar estado:', err);
        this.error.set(
          err.error?.message || 'No se pudo modificar el estado del usuario.'
        );
      }
    });
  }

  // ABRIR LAS PUBLICACIONES DEL USUARIO SELECCIONADO
  abrirPublicaciones(usuario: UsuarioAdmin): void {
    this.usuarioSeleccionado.set(usuario);
    this.publicacionesUsuario.set([]);
    this.publicacionAEliminar.set(null);
    this.error.set('');
    this.mensaje.set('');
    this.mostrarPublicaciones.set(true);
    this.cargandoPublicaciones.set(true);

    this.publicacionesService.listarPorUsuario(usuario._id).subscribe({
      next: (publicaciones) => {
        this.publicacionesUsuario.set(publicaciones);
        this.cargandoPublicaciones.set(false);
      },
      error: (err) => {
        console.error('Error al cargar publicaciones:', err);
        this.error.set(
          err.error?.message || 'No se pudieron cargar las publicaciones.'
        );
        this.cargandoPublicaciones.set(false);
      }
    });
  }

  // CERRAR EL MODAL DE PUBLICACIONES
  cerrarPublicaciones(): void {
    if (this.eliminandoPublicacion()) return;

    this.publicacionAEliminar.set(null);
    this.mostrarPublicaciones.set(false);
    this.usuarioSeleccionado.set(null);
    this.publicacionesUsuario.set([]);
    this.error.set('');
  }

  // SOLICITAR CONFIRMACIÓN PARA ELIMINAR UNA PUBLICACIÓN
  solicitarEliminarPublicacion(publicacion: PublicacionAdmin): void {
    if (this.eliminandoPublicacion()) return;

    this.publicacionAEliminar.set(publicacion);
  }

  // CANCELAR LA ELIMINACIÓN
  cancelarEliminarPublicacion(): void {
    if (this.eliminandoPublicacion()) return;

    this.publicacionAEliminar.set(null);
  }

  // CONFIRMAR Y EJECUTAR LA ELIMINACIÓN
  confirmarEliminarPublicacion(): void {
    const publicacion = this.publicacionAEliminar();

    if (!publicacion || this.eliminandoPublicacion()) return;

    this.error.set('');
    this.mensaje.set('');
    this.eliminandoPublicacion.set(publicacion._id);

    this.publicacionesService.eliminar(publicacion._id).subscribe({
      next: () => {
        this.publicacionesUsuario.update(publicaciones =>
          publicaciones.filter(p => p._id !== publicacion._id)
        );

        this.publicacionAEliminar.set(null);
        this.mensaje.set('La publicación se eliminó correctamente.');
        this.eliminandoPublicacion.set(null);
      },
      error: (err) => {
        console.error('Error al eliminar publicación:', err);
        this.error.set(
          err.error?.message || 'No se pudo eliminar la publicación.'
        );
        this.eliminandoPublicacion.set(null);
      }
    });
  }

  // ABRIR FORMULARIO DE CREACIÓN
  abrirFormulario(): void {
    this.nuevoUsuario = this.usuarioVacio();
    this.archivoSeleccionado = null;
    this.error.set('');
    this.mensaje.set('');
    this.mostrarFormulario.set(true);
  }

  // CERRAR FORMULARIO
  cerrarFormulario(): void {
    if (this.creando()) return;

    this.mostrarFormulario.set(false);
    this.nuevoUsuario = this.usuarioVacio();
    this.archivoSeleccionado = null;
  }

  // SELECCIONAR IMAGEN
  seleccionarImagen(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivoSeleccionado = input.files?.[0] ?? null;
  }

  // CREAR USUARIO
  crearUsuario(): void {
    this.error.set('');
    this.mensaje.set('');

    const datos = this.nuevoUsuario;

    if (
      !datos.nombre.trim() ||
      !datos.apellido.trim() ||
      !datos.correo.trim() ||
      !datos.nombreUsuario.trim() ||
      !datos.password ||
      !datos.fechaNacimiento
    ) {
      this.error.set('Completá todos los campos obligatorios.');
      return;
    }

    if (datos.nombreUsuario.length < 3 || datos.nombreUsuario.length > 20) {
      this.error.set('El nombre de usuario debe tener entre 3 y 20 caracteres.');
      return;
    }

    if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(datos.password)) {
      this.error.set(
        'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.'
      );
      return;
    }

    const formData = new FormData();

    formData.append('nombre', datos.nombre.trim());
    formData.append('apellido', datos.apellido.trim());
    formData.append('correo', datos.correo.trim());
    formData.append('nombreUsuario', datos.nombreUsuario.trim());
    formData.append('password', datos.password);
    formData.append('fechaNacimiento', datos.fechaNacimiento);
    formData.append('descripcion', datos.descripcion.trim());
    formData.append('perfil', datos.perfil);

    if (this.archivoSeleccionado) {
      formData.append('imagenPerfil', this.archivoSeleccionado);
    }

    this.creando.set(true);

    this.usersService.crear(formData).subscribe({
      next: () => {
        this.creando.set(false);
        this.mostrarFormulario.set(false);
        this.nuevoUsuario = this.usuarioVacio();
        this.archivoSeleccionado = null;
        this.mensaje.set('El usuario se creó correctamente.');
        this.cargarUsuarios();
        this.cargarEstadisticasVisitas();
      },
      error: (err) => {
        console.error('Error al crear usuario:', err);
        this.error.set(
          err.error?.message || 'No se pudo crear el usuario.'
        );
        this.creando.set(false);
      }
    });
  }
}
