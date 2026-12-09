import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface UsuarioRef {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  imagenPerfil: string;
}

export interface Publicacion {
  _id: string;
  titulo: string;
  descripcion: string;
  imagen: string;
  createdAt: string;
  likesCount: number;
  meGusta: boolean;
  guardado?: boolean;
  guardadosCount?: number;
  compartidosCount?: number;
  // Solo viene en el listado de compartidos
  compartidoPor?: { usuario: UsuarioRef; fecha: string }[];
  autor: UsuarioRef;
}

export interface PublicacionAdmin {
  _id: string;
  titulo: string;
  descripcion: string;
  imagen: string;
  createdAt: string;
  autor: UsuarioRef;
}

export interface ListaPublicaciones {
  total: number;
  offset: number;
  limit: number;
  items: Publicacion[];
}

export interface Comentario {
  _id: string;
  texto: string;
  createdAt: string;
  editado?: boolean;
  autor: UsuarioRef;
}

export interface ListaComentarios {
  total: number;
  offset: number;
  limit: number;
  items: Comentario[];
}

// Estadísticas de Me gusta
export interface MeGustaPorDia {
  fecha: string;
  cantidad: number;
}

export type OrdenPublicaciones = 'fecha' | 'likes' | 'guardados' | 'compartidos';

const API_URL = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class PublicacionesService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  listar(opciones: {
    orden?: OrdenPublicaciones;
    offset?: number;
    limit?: number;
    usuario?: string;
  }): Observable<ListaPublicaciones> {
    let params = new HttpParams()
      .set('orden', opciones.orden ?? 'fecha')
      .set('offset', opciones.offset ?? 0)
      .set('limit', opciones.limit ?? 10);

    if (opciones.usuario) {
      params = params.set('usuario', opciones.usuario);
    }

    return this.http.get<ListaPublicaciones>(
      `${API_URL}/publicaciones`,
      { params, headers: this.headers() },
    );
  }

  // Listar publicaciones de un usuario (administrador)
  listarPorUsuario(usuarioId: string): Observable<PublicacionAdmin[]> {
    return this.http.get<PublicacionAdmin[]>(
      `${API_URL}/publicaciones/usuario/${usuarioId}`,
      { headers: this.headers() },
    );
  }

  // Obtener Me gusta agrupados por día (administrador)
  obtenerMeGustaPorDia(): Observable<MeGustaPorDia[]> {
    return this.http.get<MeGustaPorDia[]>(
      `${API_URL}/publicaciones/estadisticas/me-gusta-por-dia`,
      { headers: this.headers() },
    );
  }

  crear(datos: FormData): Observable<Publicacion> {
    return this.http.post<Publicacion>(
      `${API_URL}/publicaciones`,
      datos,
      { headers: this.headers() },
    );
  }

  darLike(id: string): Observable<{ meGusta: boolean; likesCount: number }> {
    return this.http.post<{ meGusta: boolean; likesCount: number }>(
      `${API_URL}/publicaciones/${id}/like`,
      {},
      { headers: this.headers() },
    );
  }

  quitarLike(id: string): Observable<{ meGusta: boolean; likesCount: number }> {
    return this.http.delete<{ meGusta: boolean; likesCount: number }>(
      `${API_URL}/publicaciones/${id}/like`,
      { headers: this.headers() },
    );
  }

  eliminar(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${API_URL}/publicaciones/${id}`,
      { headers: this.headers() },
    );
  }

  listarComentarios(
    publicacionId: string,
    offset = 0,
    limit = 5,
  ): Observable<ListaComentarios> {
    const params = new HttpParams()
      .set('offset', offset)
      .set('limit', limit);

    return this.http.get<ListaComentarios>(
      `${API_URL}/publicaciones/${publicacionId}/comentarios`,
      { params, headers: this.headers() },
    );
  }

  crearComentario(publicacionId: string, texto: string): Observable<Comentario> {
    return this.http.post<Comentario>(
      `${API_URL}/publicaciones/${publicacionId}/comentarios`,
      { texto },
      { headers: this.headers() },
    );
  }

  // Editar el texto de un comentario (solo el autor)
  editarComentario(id: string, texto: string): Observable<Comentario> {
    return this.http.patch<Comentario>(
      `${API_URL}/comentarios/${id}`,
      { texto },
      { headers: this.headers() },
    );
  }

  eliminarComentario(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${API_URL}/comentarios/${id}`,
      { headers: this.headers() },
    );
  }

  // ===== Sprint #6: guardados =====

  guardar(id: string): Observable<{ guardado: boolean; guardadosCount: number }> {
    return this.http.post<{ guardado: boolean; guardadosCount: number }>(
      `${API_URL}/publicaciones/${id}/guardar`,
      {},
      { headers: this.headers() },
    );
  }

  quitarGuardado(id: string): Observable<{ guardado: boolean; guardadosCount: number }> {
    return this.http.delete<{ guardado: boolean; guardadosCount: number }>(
      `${API_URL}/publicaciones/${id}/guardar`,
      { headers: this.headers() },
    );
  }

  listarGuardados(offset = 0, limit = 5): Observable<ListaPublicaciones> {
    const params = new HttpParams()
      .set('offset', offset)
      .set('limit', limit);

    return this.http.get<ListaPublicaciones>(
      `${API_URL}/publicaciones/guardados`,
      { params, headers: this.headers() },
    );
  }

  // ===== Sprint #6: compartidos =====

  compartir(
    id: string,
    destinatarioId: string,
  ): Observable<{ message: string; compartidosCount: number }> {
    return this.http.post<{ message: string; compartidosCount: number }>(
      `${API_URL}/publicaciones/${id}/compartir`,
      { destinatarioId },
      { headers: this.headers() },
    );
  }

  listarCompartidos(offset = 0, limit = 5): Observable<ListaPublicaciones> {
    const params = new HttpParams()
      .set('offset', offset)
      .set('limit', limit);

    return this.http.get<ListaPublicaciones>(
      `${API_URL}/publicaciones/compartidos`,
      { params, headers: this.headers() },
    );
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken() ?? ''}`,
    });
  }
}
