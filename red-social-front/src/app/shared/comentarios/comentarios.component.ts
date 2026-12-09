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

  // Edición
  editandoId = signal<string | null>(null);
  textoEdicion = signal('');
  guardandoEdicion = signal(false);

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

  iniciarEdicion(comentario: Comentario): void {
    this.editandoId.set(comentario._id);
    this.textoEdicion.set(comentario.texto);
    this.error.set(null);
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.textoEdicion.set('');
  }

  guardarEdicion(comentario: Comentario): void {
    const texto = this.textoEdicion().trim();
    if (!texto || this.guardandoEdicion()) return;

    // Si no cambió el texto, no hace falta llamar al servidor.
    if (texto === comentario.texto) {
      this.cancelarEdicion();
      return;
    }

    this.guardandoEdicion.set(true);
    this.error.set(null);

    this.servicio.editarComentario(comentario._id, texto).subscribe({
      next: (res) => {
        // Actualiza solo ese comentario, sin volver a cargar la lista.
        this.items.update((lista) =>
          lista.map((c) =>
            c._id === comentario._id
              ? { ...c, texto: res.texto, editado: true }
              : c,
          ),
        );

        this.guardandoEdicion.set(false);
        this.cancelarEdicion();
      },
      error: () => {
        this.error.set('No se pudo editar el comentario.');
        this.guardandoEdicion.set(false);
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

  // Solo el autor puede editar el texto.
  puedeEditar(comentario: Comentario): boolean {
    const u = this.auth.usuario();
    return !!u && u._id === comentario.autor._id;
  }

  // El autor o un administrador pueden eliminar.
  puedeEliminar(comentario: Comentario): boolean {
    const u = this.auth.usuario();
    return !!u && (u.perfil === 'administrador' || u._id === comentario.autor._id);
  }
}
