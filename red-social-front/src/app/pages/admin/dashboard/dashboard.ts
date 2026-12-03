
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { StatsService } from '../../../services/stats.service';
import { AdminNavbarComponent } from '../../../shared/admin-navbar/admin-navbar';

import {
  PublicacionesPorUsuario,
  ComentariosPorPublicacion
} from '../../../services/stats.service';

import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminNavbarComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {

  private statsService = inject(StatsService);

  // Filtros de fechas
  desde = '2026-01-01';
  hasta = '2026-12-31';

  // Estados de la pantalla
  cargando = signal(false);
  error = signal('');

  // Datos de las estadísticas
  publicacionesUsuarios = signal<PublicacionesPorUsuario[]>([]);
  comentariosPublicaciones = signal<ComentariosPorPublicacion[]>([]);
  totalComentarios = signal(0);

  // Indicadores calculados
  totalPublicaciones = signal(0);
  usuariosConPublicaciones = signal(0);
  publicacionesConComentarios = signal(0);

  ngOnInit(): void {
    this.cargarEstadisticas();
  }

  cargarEstadisticas(): void {

    if (!this.desde || !this.hasta) {
      this.error.set('Seleccioná ambas fechas.');
      return;
    }

    if (this.desde > this.hasta) {
      this.error.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    forkJoin({
      publicaciones: this.statsService.publicacionesPorUsuario(
        this.desde,
        this.hasta
      ),

      comentarios: this.statsService.cantidadComentarios(
        this.desde,
        this.hasta
      ),

      comentariosPorPublicacion: this.statsService.comentariosPorPublicacion(
        this.desde,
        this.hasta
      )
    }).subscribe({
      next: (resultado) => {

        this.publicacionesUsuarios.set(resultado.publicaciones);

        this.comentariosPublicaciones.set(
          resultado.comentariosPorPublicacion
        );

        this.totalComentarios.set(resultado.comentarios.total);

        // Sumar las publicaciones de todos los usuarios
        const cantidadPublicaciones = resultado.publicaciones.reduce(
          (total, usuario) => total + usuario.cantidad,
          0
        );

        this.totalPublicaciones.set(cantidadPublicaciones);

        this.usuariosConPublicaciones.set(
          resultado.publicaciones.length
        );

        this.publicacionesConComentarios.set(
          resultado.comentariosPorPublicacion.length
        );

        this.cargando.set(false);
      },

      error: (err) => {
        console.error('Error al cargar estadísticas:', err);

        this.error.set(
          'No se pudieron cargar las estadísticas. Verificá tu sesión y la conexión con el servidor.'
        );

        this.cargando.set(false);
      }
    });
  }
}
