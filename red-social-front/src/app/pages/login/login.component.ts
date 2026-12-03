import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ModalComponent } from '../../shared/modal/modal.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, ModalComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  cargando = signal(false);
  modal = signal<{ titulo: string; mensaje: string } | null>(null);

  form = this.fb.nonNullable.group({
    identificador: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  

enviar(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }

  this.cargando.set(true);

  const { identificador, password } = this.form.getRawValue();

  this.auth.login(identificador, password).subscribe({
    next: (respuesta) => {
      this.cargando.set(false);

      if (respuesta.user.perfil === 'administrador') {
        this.router.navigateByUrl('/admin');
      } else {
        this.router.navigateByUrl('/publicaciones');
      }
    },

    error: (err) => {
      this.cargando.set(false);

      if (err.status === 401) {
        this.modal.set({
          titulo: 'No pudimos iniciar sesión',
          mensaje: 'El usuario o la contraseña no son correctos. Revisá los datos e intentá nuevamente.',
        });
      } else if (err.status === 403) {
        this.modal.set({
          titulo: 'Cuenta deshabilitada',
          mensaje: 'Tu cuenta está deshabilitada. Comunicate con un administrador para recuperar el acceso.',
        });
      } else {
        this.modal.set({
          titulo: 'Error de conexión',
          mensaje: 'No se pudo contactar con el servidor. Verificá que el backend esté en funcionamiento.',
        });
      }
    },
  });
}


}
