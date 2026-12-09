import { Component, OnInit, inject, signal } from '@angular/core';

import { PublicacionComponent } from '../../shared/publicacion/publicacion.component';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

import {
  Publicacion,
  PublicacionesService,
} from '../../services/publicaciones.service';

@Component({
  selector: 'app-guardados',
  standalone: true,
  imports: [PublicacionComponent, NavbarComponent],
  templateUrl: './guardados.component.html',
  styleUrl: './guardados.component.scss',
})
export class GuardadosComponent implements OnInit {
  private readonly servicio = inject(PublicacionesService);

  readonly limite = 5;
  readonly publicaciones = signal<Publicacion[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly hayMas = signal(true);

  private offset = 0;

  ngOnInit(): void {
    this.cargar();
  }

  // Carga la siguiente página de guardados.
  cargar(): void {
    if (this.cargando() || !this.hayMas()) return;

    this.cargando.set(true);
    this.error.set(null);

    this.servicio.listarGuardados(this.offset, this.limite).subscribe({
      next: (res) => {
        this.publicaciones.update((actuales) => [...actuales, ...res.items]);
        this.offset += res.items.length;
        this.hayMas.set(this.publicaciones().length < res.total);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar tus guardados.');
        this.cargando.set(false);
      },
    });
  }

  // Quita del listado una publicación eliminada.
  onEliminada(id: string): void {
    this.publicaciones.update((lista) => lista.filter((p) => p._id !== id));
  }
}
