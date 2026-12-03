
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { TruncarTextoPipe } from '../pipes/truncar-texto-pipe';
import { TiempoRelativoPipe } from '../pipes/tiempo-relativo-pipe';
import { AuthService } from '../../services/auth.service';

import {
  Publicacion,
  PublicacionesService,
} from '../../services/publicaciones.service';

import { ModalComponent } from '../modal/modal.component';
import { ComentariosComponent } from '../comentarios/comentarios.component';

import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-publicacion',
  standalone: true,
  imports: [
    RouterLink,
    TiempoRelativoPipe,
    ModalComponent,
    ComentariosComponent,
    TruncarTextoPipe
  ],
  templateUrl: './publicacion.component.html',
  styleUrl: './publicacion.component.scss',
})
export class PublicacionComponent {
  private auth = inject(AuthService);
  private servicio = inject(PublicacionesService);

  readonly apiUrl = environment.apiUrl;

  publicacion = input.required<Publicacion>();
  eliminada = output<string>();

  likes = linkedSignal(() => this.publicacion().likesCount);
  meGusta = linkedSignal(() => this.publicacion().meGusta);

  ocupado = signal(false);
  confirmarEliminar = signal(false);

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

  eliminar(): void {
    this.confirmarEliminar.set(false);

    this.servicio.eliminar(this.publicacion()._id).subscribe({
      next: () => {
        this.eliminada.emit(this.publicacion()._id);
      },
    });
  }
}
