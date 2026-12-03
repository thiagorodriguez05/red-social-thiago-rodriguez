
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

const API_URL = `${environment.apiUrl}/stats`;

export interface PublicacionesPorUsuario {
  cantidad: number;
  usuarioId: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
}

export interface TotalComentarios {
  total: number;
}

export interface ComentariosPorPublicacion {
  publicacionId: string;
  titulo: string;
  cantidad: number;
}

@Injectable({
  providedIn: 'root'
})
export class StatsService {

  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private obtenerHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken() ?? ''}`
    });
  }

  private obtenerParametros(desde: string, hasta: string): HttpParams {
    return new HttpParams()
      .set('desde', desde)
      .set('hasta', hasta);
  }

  publicacionesPorUsuario(
    desde: string,
    hasta: string
  ): Observable<PublicacionesPorUsuario[]> {

    return this.http.get<PublicacionesPorUsuario[]>(
      `${API_URL}/publicaciones-por-usuario`,
      {
        headers: this.obtenerHeaders(),
        params: this.obtenerParametros(desde, hasta)
      }
    );
  }

  cantidadComentarios(
    desde: string,
    hasta: string
  ): Observable<TotalComentarios> {

    return this.http.get<TotalComentarios>(
      `${API_URL}/cantidad-comentarios`,
      {
        headers: this.obtenerHeaders(),
        params: this.obtenerParametros(desde, hasta)
      }
    );
  }

  comentariosPorPublicacion(
    desde: string,
    hasta: string
  ): Observable<ComentariosPorPublicacion[]> {

    return this.http.get<ComentariosPorPublicacion[]>(
      `${API_URL}/comentarios-por-publicacion`,
      {
        headers: this.obtenerHeaders(),
        params: this.obtenerParametros(desde, hasta)
      }
    );
  }
}
