
import {
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';

import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { PublicacionComponent } from '../../shared/publicacion/publicacion.component';

import {
  UsersService,
  PerfilPublico,
} from '../../services/users.service';

import {
  PublicacionesService,
  Publicacion,
} from '../../services/publicaciones.service';

import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-perfil-publico',
  standalone: true,
  imports: [
    NavbarComponent,
    PublicacionComponent,
  ],
  templateUrl: './perfil-publico.component.html',
  styleUrl: './perfil-publico.component.scss',
})
export class PerfilPublicoComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private usersService = inject(UsersService);
  private publicacionesService = inject(PublicacionesService);

  readonly usuario = signal<PerfilPublico | null>(null);
  readonly publicaciones = signal<Publicacion[]>([]);

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly imagenPerfil = computed(() => {
    const imagen = this.usuario()?.imagenPerfil;

    return imagen ? `${environment.apiUrl}${imagen}` : null;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.error.set('No se encontró el identificador del usuario.');
      this.cargando.set(false);
      return;
    }

    this.cargarPerfil(id);
  }

  private cargarPerfil(id: string): void {
    this.cargando.set(true);
    this.error.set(null);

    // Obtener los datos del usuario.
    this.usersService.obtenerPerfil(id).subscribe({
      next: (usuario) => {
        this.usuario.set(usuario);

        // Registrar la visita al perfil.
        this.usersService.registrarVisita(id).subscribe({
          error: (err) => {
            console.error('No se pudo registrar la visita:', err);
          },
        });

        // Obtener las últimas tres publicaciones.
        this.cargarPublicaciones(id);
      },

      error: (err) => {
        this.error.set(
          err.status === 404
            ? 'Este usuario no existe o no está disponible.'
            : 'No se pudo cargar el perfil del usuario.'
        );

        this.cargando.set(false);
      },
    });
  }

  private cargarPublicaciones(id: string): void {
    this.publicacionesService.listar({
      usuario: id,
      offset: 0,
      limit: 3,
      orden: 'fecha',
    }).subscribe({
      next: (res) => {
        this.publicaciones.set(res.items);
        this.cargando.set(false);
      },

      error: () => {
        this.error.set(
          'No se pudieron cargar las publicaciones del usuario.'
        );

        this.cargando.set(false);
      },
    });
  }

  onEliminada(id: string): void {
    this.publicaciones.update(
      lista => lista.filter(publicacion => publicacion._id !== id)
    );
  }
}
