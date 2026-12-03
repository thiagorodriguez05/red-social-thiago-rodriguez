import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ModalComponent } from '../../shared/modal/modal.component';

const passwordFuerte: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor: string = control.value ?? '';
  if (!valor) return null;
  const errores: ValidationErrors = {};
  if (valor.length < 8) errores['minlength'] = true;
  if (!/[A-Z]/.test(valor)) errores['mayuscula'] = true;
  if (!/\d/.test(valor)) errores['numero'] = true;
  return Object.keys(errores).length ? errores : null;
};

const contrasenasIguales: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const password = grupo.get('password')?.value;
  const repetir = grupo.get('repetir')?.value;
  return password && repetir && password !== repetir ? { noCoincide: true } : null;
};

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, ModalComponent],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.scss',
})
export class RegistroComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  cargando = signal(false);
  archivo = signal<File | null>(null);
  modal = signal<{ titulo: string; mensaje: string; destino?: string } | null>(null);

  form = this.fb.nonNullable.group(
    {
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      nombreUsuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
      password: ['', [Validators.required, passwordFuerte]],
      repetir: ['', Validators.required],
      fechaNacimiento: ['', Validators.required],
      descripcion: ['', Validators.maxLength(300)],
    },
    { validators: contrasenasIguales },
  );

  seleccionarArchivo(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivo.set(input.files?.[0] ?? null);
  }

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const datos = new FormData();
    datos.append('nombre', v.nombre);
    datos.append('apellido', v.apellido);
    datos.append('correo', v.correo);
    datos.append('nombreUsuario', v.nombreUsuario);
    datos.append('password', v.password);
    datos.append('fechaNacimiento', v.fechaNacimiento);
    datos.append('descripcion', v.descripcion);
    const archivo = this.archivo();
    if (archivo) datos.append('imagenPerfil', archivo);

    this.cargando.set(true);
    this.auth.register(datos).subscribe({
      next: () =>
        this.modal.set({
          titulo: '¡Cuenta creada!',
          mensaje: 'Tu cuenta se registró correctamente. Ya puedes iniciar sesión.',
          destino: '/login',
        }),
      error: (err) => {
        this.cargando.set(false);
        this.modal.set(this.mensajeDeError(err));
      },
    });
  }

  cerrarModal(): void {
    const destino = this.modal()?.destino;
    this.modal.set(null);
    if (destino) this.router.navigateByUrl(destino);
  }

  private mensajeDeError(err: any): { titulo: string; mensaje: string } {
    if (err.status === 409) {
      return {
        titulo: 'Usuario ya registrado',
        mensaje: 'Ya existe una cuenta con ese correo o nombre de usuario. Prueba con otros datos.',
      };
    }
    if (err.status === 400) {
      const msg = Array.isArray(err.error?.message) ? err.error.message.join('. ') : err.error?.message;
      return {
        titulo: 'Revisa los datos',
        mensaje: msg ?? 'Algún dato no cumple las reglas. Revisa el formulario.',
      };
    }
    return {
      titulo: 'Error de conexión',
      mensaje: 'No se pudo contactar con el servidor. Verifica que el backend esté en marcha.',
    };
  }
}
