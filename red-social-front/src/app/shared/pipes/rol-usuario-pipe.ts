import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'rolUsuario',
  standalone: true,
})
export class RolUsuarioPipe implements PipeTransform {

  transform(rol: string | null | undefined): string {
    if (!rol) {
      return 'Sin rol';
    }

    switch (rol.toLowerCase()) {
      case 'administrador':
        return 'Administrador';

      case 'usuario':
        return 'Usuario';

      default:
        return 'Rol desconocido';
    }
  }
}