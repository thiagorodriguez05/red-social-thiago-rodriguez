import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'tiempoRelativo',
  standalone: true,
})
export class TiempoRelativoPipe implements PipeTransform {

  transform(fecha: string | Date | null | undefined): string {
    if (!fecha) {
      return '';
    }

    const fechaPublicacion =
      fecha instanceof Date ? fecha : new Date(fecha);

    if (isNaN(fechaPublicacion.getTime())) {
      return '';
    }

    const ahora = new Date();
    const diferencia = ahora.getTime() - fechaPublicacion.getTime();

    if (diferencia < 0) {
      return 'En el futuro';
    }

    const segundos = Math.floor(diferencia / 1000);
    const minutos = Math.floor(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const dias = Math.floor(horas / 24);

    if (segundos < 60) {
      return 'Hace unos segundos';
    }

    if (minutos < 60) {
      return `Hace ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
    }

    if (horas < 24) {
      return `Hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    }

    if (dias < 30) {
      return `Hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
    }

    const meses = Math.floor(dias / 30);

    if (meses < 12) {
      return `Hace ${meses} ${meses === 1 ? 'mes' : 'meses'}`;
    }

    const anios = Math.floor(dias / 365);

    return `Hace ${anios} ${anios === 1 ? 'año' : 'años'}`;
  }
}