import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { Publicacion, PublicacionesService } from '../../services/publicaciones.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { PublicacionComponent } from '../../shared/publicacion/publicacion.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-mi-perfil',
  imports: [NavbarComponent, DatePipe, PublicacionComponent, FormsModule],
  templateUrl: './mi-perfil.component.html',
  styleUrl: './mi-perfil.component.scss',
})
export class MiPerfilComponent implements OnInit {
  private auth = inject(AuthService);
  private servicio = inject(PublicacionesService);

  usuario = this.auth.usuario;

  fotoUrl = computed(() => {
    const img = this.auth.usuario()?.imagenPerfil;
    return img ? `${environment.apiUrl}${img}` : null;
  });

  ultimas = signal<Publicacion[]>([]);

  editandoNombre = signal(false);
  nuevoNombre = signal('');
  guardandoNombre = signal(false);
  errorNombre = signal<string | null>(null);

  subiendoFoto = signal(false);
  errorFoto = signal<string | null>(null);

  // Misma regla que el DTO del back: 3 a 20 letras, números, _ o .
  nombreValido = computed(() =>
    /^[a-zA-Z0-9_.]{3,20}$/.test(this.nuevoNombre().trim())
  );

  ngOnInit(): void {
    const id = this.usuario()?._id;
    if (!id) return;

    this.servicio
      .listar({ usuario: id, orden: 'fecha', limit: 3, offset: 0 })
      .subscribe({
        next: (res) => this.ultimas.set(res.items),
        error: () => this.ultimas.set([]),
      });
  }

  abrirEdicion(): void {
    this.nuevoNombre.set(this.usuario()?.nombreUsuario ?? '');
    this.errorNombre.set(null);
    this.editandoNombre.set(true);
  }

  guardarNombre(): void {
    const nombre = this.nuevoNombre().trim();

    if (!this.nombreValido()) {
      this.errorNombre.set('Usá entre 3 y 20 letras, números, _ o .');
      return;
    }

    if (nombre === this.usuario()?.nombreUsuario) {
      this.editandoNombre.set(false);
      return;
    }

    this.guardandoNombre.set(true);
    this.errorNombre.set(null);

    this.auth.actualizarNombreUsuario(nombre).subscribe({
      next: () => {
        this.guardandoNombre.set(false);
        this.editandoNombre.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoNombre.set(false);
        const mensajes: Record<number, string> = {
          0: 'No se pudo conectar con el servidor.',
          400: 'El nombre no es válido: usá entre 3 y 20 letras, números, _ o .',
          401: 'Tu sesión venció. Volvé a iniciar sesión.',
          409: 'Ese nombre de usuario ya está en uso.',
        };
        this.errorNombre.set(
          mensajes[err.status] ?? 'Error del servidor. Revisá la terminal del back.'
        );
      },
    });
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    const tiposPermitidos = ['image/png', 'image/jpeg', 'image/webp'];
    if (!tiposPermitidos.includes(archivo.type)) {
      this.errorFoto.set('Solo se permiten imágenes PNG, JPG o WEBP.');
      return;
    }

    // Debe coincidir con el límite de multer en el back (aquí, 2 MB)
    if (archivo.size > 2 * 1024 * 1024) {
      this.errorFoto.set('La imagen no puede superar 2 MB.');
      return;
    }

    this.subiendoFoto.set(true);
    this.errorFoto.set(null);

    // Solo foto: el nombre de usuario va como null
    this.auth.actualizarNombreUsuario(null, archivo).subscribe({
      next: () => this.subiendoFoto.set(false),
      error: (err: HttpErrorResponse) => {
        this.subiendoFoto.set(false);
        this.errorFoto.set(
          err.status === 413
            ? 'La imagen es demasiado grande.'
            : 'No se pudo subir la foto. Intentá de nuevo.'
        );
      },
    });
  }

  onEliminada(id: string): void {
    this.ultimas.update((lista) => lista.filter((p) => p._id !== id));
  }
}
