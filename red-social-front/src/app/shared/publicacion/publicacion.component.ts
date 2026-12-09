import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TruncarTextoPipe } from '../pipes/truncar-texto-pipe';
import { TiempoRelativoPipe } from '../pipes/tiempo-relativo-pipe';
import { AuthService } from '../../services/auth.service';

import {
  Publicacion,
  PublicacionesService,
} from '../../services/publicaciones.service';

import { UsersService, UsuarioSimple } from '../../services/users.service';

import { ModalComponent } from '../modal/modal.component';
import { ComentariosComponent } from '../comentarios/comentarios.component';

import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-publicacion',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    TiempoRelativoPipe,
    ModalComponent,
    ComentariosComponent,
    TruncarTextoPipe,
  ],
  templateUrl: './publicacion.component.html',
  styleUrl: './publicacion.component.scss',
})
export class PublicacionComponent {
  private auth = inject(AuthService);
  private servicio = inject(PublicacionesService);
  private usuariosServicio = inject(UsersService);

  readonly apiUrl = environment.apiUrl;

  // Cantidad de caracteres que se muestran antes de "Ver completo".
  readonly limiteDescripcion = 150;

  publicacion = input.required<Publicacion>();
  eliminada = output<string>();

  // Avisa a la página padre cuando cambia el estado de guardado.
  guardadoCambiado = output<{ id: string; guardado: boolean }>();

  likes = linkedSignal(() => this.publicacion().likesCount);
  meGusta = linkedSignal(() => this.publicacion().meGusta);
  guardada = linkedSignal(() => this.publicacion().guardado ?? false);

  // Contadores de veces guardada y compartida.
  guardadosCount = linkedSignal(() => this.publicacion().guardadosCount ?? 0);
  compartidosCount = linkedSignal(() => this.publicacion().compartidosCount ?? 0);

  // Controla si la descripción se muestra completa.
  descripcionExpandida = signal(false);

  // Solo hace falta el botón si el texto supera el límite.
  necesitaExpandir = computed(
    () => this.publicacion().descripcion.length > this.limiteDescripcion,
  );

  ocupado = signal(false);
  ocupadoGuardar = signal(false);
  confirmarEliminar = signal(false);

  // Compartir
  compartiendo = signal(false);
  usuarios = signal<UsuarioSimple[]>([]);
  cargandoUsuarios = signal(false);
  errorUsuarios = signal<string | null>(null);
  destinoId = signal('');
  ocupadoCompartir = signal(false);
  errorCompartir = signal<string | null>(null);

  imagenUrl = computed(() => {
    const img = this.publicacion().imagen;
    return img ? `${environment.apiUrl}${img}` : null;
  });

  puedeEliminar = computed(() => {
    const u = this.auth.usuario();

    if (!u) return false;

    return (
      u.perfil === 'administrador' ||
      u._id === this.publicacion().autor._id
    );
  });

  // No mostramos al usuario actual en el selector de compartir.
  usuariosDisponibles = computed(() => {
    const yo = this.auth.usuario()?._id;

    return this.usuarios().filter((u) => u._id !== yo);
  });

  alternarDescripcion(): void {
    this.descripcionExpandida.update((v) => !v);
  }

  alternarLike(): void {
    if (this.ocupado()) return;

    this.ocupado.set(true);

    const id = this.publicacion()._id;

    const peticion = this.meGusta()
      ? this.servicio.quitarLike(id)
      : this.servicio.darLike(id);

    peticion.subscribe({
      next: (res) => {
        this.meGusta.set(res.meGusta);
        this.likes.set(res.likesCount);
        this.ocupado.set(false);
      },
      error: () => this.ocupado.set(false),
    });
  }

  alternarGuardado(): void {
    if (this.ocupadoGuardar()) return;

    this.ocupadoGuardar.set(true);

    const id = this.publicacion()._id;

    const peticion = this.guardada()
      ? this.servicio.quitarGuardado(id)
      : this.servicio.guardar(id);

    peticion.subscribe({
      next: (res) => {
        this.guardada.set(res.guardado);
        this.guardadosCount.set(res.guardadosCount);
        this.ocupadoGuardar.set(false);
        this.guardadoCambiado.emit({ id, guardado: res.guardado });
      },
      error: () => this.ocupadoGuardar.set(false),
    });
  }

  abrirCompartir(): void {
    this.compartiendo.set(true);
    this.destinoId.set('');
    this.errorCompartir.set(null);

    // Si ya cargó la lista, o está cargando, no vuelve a pedirla.
    if (this.usuarios().length > 0 || this.cargandoUsuarios()) return;

    this.cargandoUsuarios.set(true);
    this.errorUsuarios.set(null);

    this.usuariosServicio.listarParaCompartir().subscribe({
      next: (lista) => {
        this.usuarios.set(lista);
        this.cargandoUsuarios.set(false);
      },
      error: () => {
        this.errorUsuarios.set('No se pudo cargar la lista de usuarios.');
        this.cargandoUsuarios.set(false);
      },
    });
  }

  cerrarCompartir(): void {
    if (this.ocupadoCompartir()) return;

    this.compartiendo.set(false);
  }

  compartir(): void {
    const destino = this.destinoId();

    if (!destino || this.ocupadoCompartir()) return;

    this.ocupadoCompartir.set(true);
    this.errorCompartir.set(null);

    this.servicio
      .compartir(this.publicacion()._id, destino)
      .subscribe({
        next: (res) => {
          this.compartidosCount.set(res.compartidosCount);
          this.ocupadoCompartir.set(false);
          this.compartiendo.set(false);
        },
        error: () => {
          this.errorCompartir.set(
            'No se pudo compartir la publicación. Intentá de nuevo.',
          );
          this.ocupadoCompartir.set(false);
        },
      });
  }

  eliminar(): void {
    this.confirmarEliminar.set(false);

    this.servicio.eliminar(this.publicacion()._id).subscribe({
      next: () => {
        this.eliminada.emit(this.publicacion()._id);
      },
    });
  }
}
