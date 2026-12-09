import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

const API_URL = `${environment.apiUrl}/usuarios`;

export interface UsuarioAdmin {
  _id: string;
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  fechaNacimiento: string;
  descripcion: string;
  imagenPerfil: string;
  perfil: 'usuario' | 'administrador';
  activo: boolean;
  cantidadIniciosSesion?: number;
}

export interface PerfilPublico {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  descripcion: string;
  imagenPerfil: string;
}

export interface VisitasPorUsuario {
  usuarioId: string;
  cantidadVisitas: number;
}

// Datos mínimos de un usuario para el selector de compartir
export interface UsuarioSimple {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  imagenPerfil: string;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private obtenerHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken() ?? ''}`
    });
  }

  // Obtener todos los usuarios (administrador)
  listar(): Observable<UsuarioAdmin[]> {
    return this.http.get<UsuarioAdmin[]>(
      API_URL,
      { headers: this.obtenerHeaders() }
    );
  }

  // Lista mínima de usuarios activos para compartir (usuarios comunes)
  listarParaCompartir(): Observable<UsuarioSimple[]> {
    return this.http.get<UsuarioSimple[]>(
      `${API_URL}/para-compartir`,
      { headers: this.obtenerHeaders() }
    );
  }

  // Obtener estadísticas de visitas por usuario (administrador)
  obtenerEstadisticasVisitas(): Observable<VisitasPorUsuario[]> {
    return this.http.get<VisitasPorUsuario[]>(
      `${API_URL}/estadisticas/visitas`,
      { headers: this.obtenerHeaders() }
    );
  }

  // Obtener el perfil público de un usuario
  obtenerPerfil(id: string): Observable<PerfilPublico> {
    return this.http.get<PerfilPublico>(
      `${API_URL}/${id}/perfil`,
      { headers: this.obtenerHeaders() }
    );
  }

  // Registrar una visita a un perfil
  registrarVisita(id: string): Observable<{ registrada: boolean }> {
    return this.http.post<{ registrada: boolean }>(
      `${API_URL}/${id}/visitas`,
      {},
      { headers: this.obtenerHeaders() }
    );
  }

  // Deshabilitar un usuario
  deshabilitar(id: string): Observable<UsuarioAdmin> {
    return this.http.delete<UsuarioAdmin>(
      `${API_URL}/${id}`,
      { headers: this.obtenerHeaders() }
    );
  }

  // Volver a habilitar un usuario
  habilitar(id: string): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(
      `${API_URL}/${id}/habilitar`,
      {},
      { headers: this.obtenerHeaders() }
    );
  }

  // Crear un usuario
  crear(datos: FormData): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(
      API_URL,
      datos,
      { headers: this.obtenerHeaders() }
    );
  }
}
