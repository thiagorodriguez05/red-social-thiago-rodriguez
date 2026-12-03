import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncarTexto',
  standalone: true,
})
export class TruncarTextoPipe implements PipeTransform {

  transform(
    texto: string | null | undefined,
    limite: number = 100
  ): string {

    if (!texto) {
      return '';
    }

    if (texto.length <= limite) {
      return texto;
    }

    return texto.substring(0, limite).trimEnd() + '...';
  }
}