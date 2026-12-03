
import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  inject,
  signal,
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  OrdenPublicaciones,
  Publicacion,
  PublicacionesService,
} from '../../services/publicaciones.service';

import { PublicacionComponent } from '../../shared/publicacion/publicacion.component';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-publicaciones',
  standalone: true,
  imports: [FormsModule, PublicacionComponent, NavbarComponent],
  templateUrl: './publicaciones.component.html',
  styleUrl: './publicaciones.component.scss',
})
export class PublicacionesComponent implements OnInit, OnDestroy {

  private readonly servicio = inject(PublicacionesService);

  private observer?: IntersectionObserver;
  private elementoSentinela?: HTMLElement;

  @ViewChild('sentinela')
  set sentinela(elemento: ElementRef<HTMLElement> | undefined) {
    if (elemento) {
      this.elementoSentinela = elemento.nativeElement;
      this.observarFinal(elemento.nativeElement);
    } else {
      this.elementoSentinela = undefined;
      this.observer?.disconnect();
    }
  }

  readonly limite = 5;

  readonly publicaciones = signal<Publicacion[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly orden = signal<OrdenPublicaciones>('fecha');

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly hayMas = signal(true);

  readonly titulo = signal('');
  readonly descripcion = signal('');
  readonly imagenArchivo = signal<File | null>(null);

  readonly publicando = signal(false);
  readonly errorCrear = signal<string | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  // Observa el elemento que se encuentra al final del feed.
  observarFinal(elemento: HTMLElement): void {
    this.observer?.disconnect();

    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          this.siguiente();
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0,
      },
    );

    this.observer.observe(elemento);
  }

  // Carga un bloque de publicaciones.
  cargar(): void {
    if (this.cargando() || !this.hayMas()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.servicio.listar({
      offset: this.pagina() * this.limite,
      limit: this.limite,
      orden: this.orden(),
    }).subscribe({
      next: (res) => {
        this.publicaciones.update((actuales) => [
          ...actuales,
          ...res.items,
        ]);

        this.total.set(res.total);
        this.pagina.update((p) => p + 1);

        this.hayMas.set(
          this.publicaciones().length < res.total
        );

        this.cargando.set(false);

        // Vuelve a observar el final después de actualizar el feed.
        if (this.hayMas() && this.elementoSentinela) {
          this.observarFinal(this.elementoSentinela);
        }
      },

      error: () => {
        this.error.set('No se pudieron cargar las publicaciones.');
        this.cargando.set(false);
      },
    });
  }

  // Cambia el orden y reinicia el feed.
  cambiarOrden(orden: OrdenPublicaciones): void {
    this.observer?.disconnect();

    this.orden.set(orden);
    this.pagina.set(0);
    this.publicaciones.set([]);
    this.total.set(0);
    this.hayMas.set(true);

    this.cargar();
  }

  // Solicita la siguiente página.
  siguiente(): void {
    this.cargar();
  }

  // Quita una publicación eliminada del feed.
  onEliminada(id: string): void {
    this.publicaciones.update((lista) =>
      lista.filter((p) => p._id !== id)
    );

    this.total.update((t) => Math.max(0, t - 1));
  }

  // Guarda la imagen seleccionada.
  onImagen(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.imagenArchivo.set(input.files?.[0] ?? null);
  }

  // Crea una publicación nueva.
  publicar(): void {
    if (!this.titulo().trim() || !this.descripcion().trim()) {
      this.errorCrear.set('Completá el título y la descripción.');
      return;
    }

    const datos = new FormData();

    datos.append('titulo', this.titulo().trim());
    datos.append('descripcion', this.descripcion().trim());

    const imagen = this.imagenArchivo();

    if (imagen) {
      datos.append('imagen', imagen);
    }

    this.publicando.set(true);
    this.errorCrear.set(null);

    this.servicio.crear(datos).subscribe({
      next: () => {
        this.titulo.set('');
        this.descripcion.set('');
        this.imagenArchivo.set(null);
        this.publicando.set(false);

        // Reinicia el feed para mostrar la publicación nueva.
        this.observer?.disconnect();

        this.pagina.set(0);
        this.publicaciones.set([]);
        this.total.set(0);
        this.hayMas.set(true);

        this.cargar();
      },

      error: () => {
        this.errorCrear.set(
          'No se pudo publicar. Revisá los datos o volvé a iniciar sesión.'
        );

        this.publicando.set(false);
      },
    });
  }
}
