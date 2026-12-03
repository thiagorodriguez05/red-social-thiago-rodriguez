
import {
  Component,
  ElementRef,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  ChangeDetectorRef,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Chart, registerables } from 'chart.js';
import { forkJoin } from 'rxjs';

import { StatsService } from '../../../services/stats.service';
import { PublicacionesService } from '../../../services/publicaciones.service';
import { UsersService, UsuarioAdmin, VisitasPorUsuario } from '../../../services/users.service';
import { AdminNavbarComponent } from '../../../shared/admin-navbar/admin-navbar';

import {
  PublicacionesPorUsuario,
  ComentariosPorPublicacion
} from '../../../services/stats.service';

import {
  MeGustaPorDia
} from '../../../services/publicaciones.service';

Chart.register(...registerables);

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminNavbarComponent
  ],
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.scss'
})
export class Estadisticas implements AfterViewInit, OnDestroy {

  private statsService = inject(StatsService);
  private publicacionesService = inject(PublicacionesService);
  private usersService = inject(UsersService);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('publicacionesChart')
  publicacionesCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('comentariosChart')
  comentariosCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('meGustaChart')
  meGustaCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('ingresosChart')
  ingresosCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('visitasChart')
  visitasCanvas!: ElementRef<HTMLCanvasElement>;

  private graficoPublicaciones: Chart | null = null;
  private graficoComentarios: Chart | null = null;
  private graficoMeGusta: Chart | null = null;
  private graficoIngresos: Chart | null = null;
  private graficoVisitas: Chart | null = null;

  // Filtros de fechas
  desde = `${new Date().getFullYear()}-01-01`;
  hasta = new Date().toISOString().split('T')[0];

  // Estados de la pantalla
  cargando = signal(false);
  error = signal('');

  // Datos obtenidos del backend
  publicacionesUsuarios = signal<PublicacionesPorUsuario[]>([]);
  comentariosPublicaciones = signal<ComentariosPorPublicacion[]>([]);
  meGustaPorDia = signal<MeGustaPorDia[]>([]);

  // Datos de usuarios y visitas
  usuariosAdmin = signal<UsuarioAdmin[]>([]);
  visitasPorUsuario = signal<VisitasPorUsuario[]>([]);

  // Indicadores
  totalPublicaciones = signal(0);
  totalComentarios = signal(0);
  usuariosConPublicaciones = signal(0);
  publicacionesConComentarios = signal(0);

  ngAfterViewInit(): void {
    this.cargarEstadisticas();
  }

  // Cargar todas las estadísticas
  cargarEstadisticas(): void {

    if (!this.desde || !this.hasta) {
      this.error.set('Seleccioná ambas fechas.');
      return;
    }

    if (this.desde > this.hasta) {
      this.error.set(
        'La fecha inicial no puede ser posterior a la fecha final.'
      );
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

      comentariosPorPublicacion:
        this.statsService.comentariosPorPublicacion(
          this.desde,
          this.hasta
        ),

      meGusta: this.publicacionesService.obtenerMeGustaPorDia(),

      usuarios: this.usersService.listar(),

      visitas: this.usersService.obtenerEstadisticasVisitas()
    }).subscribe({

      next: (resultado) => {

        // Guardar publicaciones y comentarios
        this.publicacionesUsuarios.set(resultado.publicaciones);

        this.comentariosPublicaciones.set(
          resultado.comentariosPorPublicacion
        );

        // Guardar usuarios y visitas
        this.usuariosAdmin.set(resultado.usuarios);
        this.visitasPorUsuario.set(resultado.visitas);

        // Completar los días sin Me gusta con valor 0
        const meGustaCompletados = this.completarMeGustaPorDia(
          resultado.meGusta
        );

        this.meGustaPorDia.set(meGustaCompletados);

        // Calcular total de publicaciones
        const cantidadPublicaciones = resultado.publicaciones.reduce(
          (total, usuario) => total + usuario.cantidad,
          0
        );

        // Actualizar indicadores
        this.totalPublicaciones.set(cantidadPublicaciones);

        this.totalComentarios.set(resultado.comentarios.total);

        this.usuariosConPublicaciones.set(
          resultado.publicaciones.length
        );

        this.publicacionesConComentarios.set(
          resultado.comentariosPorPublicacion.length
        );

        // Finalizar carga y actualizar la vista
        this.cargando.set(false);
        this.cdr.detectChanges();

        // Crear gráficos
        this.crearGraficoPublicaciones();
        this.crearGraficoComentarios();
        this.crearGraficoMeGusta();
        this.crearGraficoIngresos();
        this.crearGraficoVisitas();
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

  // Completar fechas sin actividad con valor 0
  private completarMeGustaPorDia(
    datos: MeGustaPorDia[]
  ): MeGustaPorDia[] {

    const cantidadesPorFecha = new Map<string, number>();

    datos.forEach(dato => {
      cantidadesPorFecha.set(dato.fecha, dato.cantidad);
    });

    const resultado: MeGustaPorDia[] = [];

    const [anioInicio, mesInicio, diaInicio] =
      this.desde.split('-').map(Number);

    const [anioFin, mesFin, diaFin] =
      this.hasta.split('-').map(Number);

    const fechaActual = new Date(
      anioInicio,
      mesInicio - 1,
      diaInicio
    );

    const fechaFinal = new Date(
      anioFin,
      mesFin - 1,
      diaFin
    );

    while (fechaActual <= fechaFinal) {

      const anio = fechaActual.getFullYear();
      const mes = String(fechaActual.getMonth() + 1).padStart(2, '0');
      const dia = String(fechaActual.getDate()).padStart(2, '0');

      const fecha = `${anio}-${mes}-${dia}`;

      resultado.push({
        fecha,
        cantidad: cantidadesPorFecha.get(fecha) ?? 0
      });

      fechaActual.setDate(fechaActual.getDate() + 1);
    }

    return resultado;
  }

  // Gráfico de publicaciones por usuario
  private crearGraficoPublicaciones(): void {

    if (!this.publicacionesCanvas) {
      return;
    }

    if (this.graficoPublicaciones) {
      this.graficoPublicaciones.destroy();
      this.graficoPublicaciones = null;
    }

    const datos = this.publicacionesUsuarios();

    this.graficoPublicaciones = new Chart(
      this.publicacionesCanvas.nativeElement,
      {
        type: 'bar',

        data: {
          labels: datos.map(usuario => usuario.nombreUsuario),

          datasets: [{
            label: 'Publicaciones',
            data: datos.map(usuario => usuario.cantidad),
            backgroundColor: '#6366f1',
            borderRadius: 8,
            maxBarThickness: 55
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              display: false
            }
          },

          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0
              }
            }
          }
        }
      }
    );
  }

  // Gráfico de comentarios por publicación
  private crearGraficoComentarios(): void {

    if (!this.comentariosCanvas) {
      return;
    }

    if (this.graficoComentarios) {
      this.graficoComentarios.destroy();
      this.graficoComentarios = null;
    }

    const datos = this.comentariosPublicaciones();

    this.graficoComentarios = new Chart(
      this.comentariosCanvas.nativeElement,
      {
        type: 'doughnut',

        data: {
          labels: datos.map(publicacion => publicacion.titulo),

          datasets: [{
            data: datos.map(publicacion => publicacion.cantidad),

            backgroundColor: [
              '#6366f1',
              '#06b6d4',
              '#10b981',
              '#f59e0b',
              '#ec4899',
              '#8b5cf6',
              '#64748b',
              '#ef4444'
            ],

            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      }
    );
  }

  // Gráfico de Me gusta por día
  private crearGraficoMeGusta(): void {

    if (!this.meGustaCanvas) {
      return;
    }

    if (this.graficoMeGusta) {
      this.graficoMeGusta.destroy();
      this.graficoMeGusta = null;
    }

    const datos = this.meGustaPorDia();

    this.graficoMeGusta = new Chart(
      this.meGustaCanvas.nativeElement,
      {
        type: 'line',

        data: {
          labels: datos.map(dato => dato.fecha),

          datasets: [{
            label: 'Me gusta',
            data: datos.map(dato => dato.cantidad),

            borderColor: '#ec4899',
            backgroundColor: 'rgba(236, 72, 153, 0.12)',
            pointBackgroundColor: '#ec4899',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 7,

            fill: true,
            tension: 0.35
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              display: true,
              position: 'top'
            }
          },

          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0
              }
            },

            x: {
              ticks: {
                maxRotation: 45,
                minRotation: 0,
                autoSkip: true,
                maxTicksLimit: 15
              }
            }
          }
        }
      }
    );
  }

  // Gráfico de ingresos por usuario
  private crearGraficoIngresos(): void {

    if (!this.ingresosCanvas) {
      return;
    }

    if (this.graficoIngresos) {
      this.graficoIngresos.destroy();
      this.graficoIngresos = null;
    }

    const usuarios = this.usuariosAdmin();

    this.graficoIngresos = new Chart(
      this.ingresosCanvas.nativeElement,
      {
        type: 'bar',

        data: {
          labels: usuarios.map(usuario => usuario.nombreUsuario),

          datasets: [{
            label: 'Inicios de sesión',
            data: usuarios.map(
              usuario => usuario.cantidadIniciosSesion ?? 0
            ),
            backgroundColor: '#06b6d4',
            borderRadius: 8,
            maxBarThickness: 55
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              display: false
            }
          },

          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0
              }
            }
          }
        }
      }
    );
  }

  // Gráfico de visitas recibidas por usuario
  private crearGraficoVisitas(): void {

    if (!this.visitasCanvas) {
      return;
    }

    if (this.graficoVisitas) {
      this.graficoVisitas.destroy();
      this.graficoVisitas = null;
    }

    const usuarios = this.usuariosAdmin();
    const visitas = this.visitasPorUsuario();

    const visitasPorId = new Map<string, number>(
      visitas.map(visita => [
        visita.usuarioId,
        visita.cantidadVisitas
      ])
    );

    this.graficoVisitas = new Chart(
      this.visitasCanvas.nativeElement,
      {
        type: 'bar',

        data: {
          labels: usuarios.map(usuario => usuario.nombreUsuario),

          datasets: [{
            label: 'Visitas al perfil',
            data: usuarios.map(
              usuario => visitasPorId.get(usuario._id) ?? 0
            ),
            backgroundColor: '#10b981',
            borderRadius: 8,
            maxBarThickness: 55
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              display: false
            }
          },

          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0
              }
            }
          }
        }
      }
    );
  }

  // Liberar los gráficos al salir del componente
  ngOnDestroy(): void {

    if (this.graficoPublicaciones) {
      this.graficoPublicaciones.destroy();
      this.graficoPublicaciones = null;
    }

    if (this.graficoComentarios) {
      this.graficoComentarios.destroy();
      this.graficoComentarios = null;
    }

    if (this.graficoMeGusta) {
      this.graficoMeGusta.destroy();
      this.graficoMeGusta = null;
    }

    if (this.graficoIngresos) {
      this.graficoIngresos.destroy();
      this.graficoIngresos = null;
    }

    if (this.graficoVisitas) {
      this.graficoVisitas.destroy();
      this.graficoVisitas = null;
    }
  }
}
