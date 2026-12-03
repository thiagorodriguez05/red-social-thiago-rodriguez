import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Comentario, PublicacionesService } from '../../services/publicaciones.service';
import { ModalComponent } from '../modal/modal.component';

const LIMITE = 5;

@Component({
  selector: 'app-comentarios',
  imports: [DatePipe, FormsModule, ModalComponent],
  templateUrl: './comentarios.component.html',
  styleUrl: './comentarios.component.scss',
})
export class ComentariosComponent {
  private auth = inject(AuthService);
  private servicio = inject(PublicacionesService);

  publicacionId = input.required<string>();

  abierto = signal(false);
  cargado = signal(false);
  cargando = signal(false);
  items = signal<Comentario[]>([]);
  total = signal(0);
  error = signal<string | null>(null);

  texto = signal('');
  enviando = signal(false);
  comentarioAEliminar = signal<string | null>(null);

  hayMas = computed(() => this.items().length < this.total());

  alternar(): void {
    this.abierto.update((v) => !v);
    if (this.abierto() && !this.cargado()) this.recargar();
  }

  cargarMas(): void {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set(null);

    this.servicio
      .listarComentarios(this.publicacionId(), this.items().length, LIMITE)
      .subscribe({
        next: (res) => {
          this.items.update((lista) => [...lista, ...res.items]);
          this.total.set(res.total);
          this.cargado.set(true);
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar los comentarios.');
          this.cargando.set(false);
        },
      });
  }

  // Vuelve a la primera página. Se usa después de crear o eliminar,
  // porque el offset tiene que coincidir con el orden actual del servidor.
  recargar(): void {
    this.items.set([]);
    this.total.set(0);
    this.cargado.set(false);
    this.cargarMas();
  }

  publicar(): void {
    const texto = this.texto().trim();
    if (!texto || this.enviando()) return;

    this.enviando.set(true);
    this.error.set(null);

    this.servicio.crearComentario(this.publicacionId(), texto).subscribe({
      next: () => {
        this.texto.set('');
        this.enviando.set(false);
        this.recargar();
      },
      error: () => {
        this.error.set('No se pudo enviar el comentario.');
        this.enviando.set(false);
      },
    });
  }

  eliminar(): void {
    const id = this.comentarioAEliminar();
    if (!id) return;
    this.comentarioAEliminar.set(null);

    this.servicio.eliminarComentario(id).subscribe({
      next: () => this.recargar(),
      error: () => this.error.set('No se pudo eliminar el comentario.'),
    });
  }

  puedeEliminar(comentario: Comentario): boolean {
    const u = this.auth.usuario();
    return !!u && (u.perfil === 'administrador' || u._id === comentario.autor._id);
  }
}
