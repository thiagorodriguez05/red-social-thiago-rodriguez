import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Usuario {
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
}

export interface LoginResponse {
  token: string;
  user: Usuario;
}

const API_URL = environment.apiUrl;
const TOKEN_KEY = 'token';
const USER_KEY = 'usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  private usuarioSignal = signal<Usuario | null>(this.leerUsuario());
  readonly usuario = this.usuarioSignal.asReadonly();

  register(datos: FormData): Observable<Usuario> {
    return this.http.post<Usuario>(`${API_URL}/auth/register`, datos);
  }

  login(
    identificador: string,
    password: string
  ): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(
        `${API_URL}/auth/login`,
        { identificador, password }
      )
      .pipe(
        tap((res) => this.guardarSesion(res.token, res.user))
      );
  }

  // Actualiza el nombre de usuario y/o la foto. Cualquiera de los dos puede ir vacío.
  actualizarNombreUsuario(
    nombreUsuario: string | null,
    imagen: File | null = null,
  ): Observable<Usuario> {
    const datos = new FormData();

    if (nombreUsuario) {
      datos.append('nombreUsuario', nombreUsuario);
    }

    if (imagen) {
      datos.append('imagenPerfil', imagen);
    }

    // No se pone Content-Type: el navegador lo agrega con el boundary del multipart.
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.getToken() ?? ''}`,
    });

    return this.http
      .patch<Usuario>(`${API_URL}/auth/perfil`, datos, { headers })
      .pipe(
        tap((usuario) => this.actualizarUsuarioLocal(usuario))
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.usuarioSignal.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  estaLogueado(): boolean {
    return !!this.getToken();
  }

  esAdministrador(): boolean {
    const usuario = this.usuarioSignal() ?? this.leerUsuario();
    return usuario?.perfil === 'administrador';
  }

  private guardarSesion(token: string, usuario: Usuario): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    this.usuarioSignal.set(usuario);
  }

  private actualizarUsuarioLocal(usuario: Usuario): void {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    this.usuarioSignal.set(usuario);
  }

  private leerUsuario(): Usuario | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  }
}
