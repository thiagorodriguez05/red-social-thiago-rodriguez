import {
  Directive,
  ElementRef,
  Input,
  OnChanges,
  Renderer2,
  SimpleChanges,
  inject
} from '@angular/core';

@Directive({
  selector: '[appEstadoUsuario]',
  standalone: true,
})
export class EstadoUsuarioDirective implements OnChanges {

  @Input() appEstadoUsuario = true;

  private elemento = inject(ElementRef);
  private renderer = inject(Renderer2);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appEstadoUsuario']) {
      this.actualizarEstado();
    }
  }

  private actualizarEstado(): void {
    const elemento = this.elemento.nativeElement;

    if (this.appEstadoUsuario) {
      this.renderer.setStyle(elemento, 'opacity', '1');
      this.renderer.setStyle(elemento, 'filter', 'none');
      this.renderer.setAttribute(elemento, 'title', 'Usuario activo');
    } else {
      this.renderer.setStyle(elemento, 'opacity', '0.65');
      this.renderer.setStyle(elemento, 'filter', 'grayscale(0.5)');
      this.renderer.setAttribute(elemento, 'title', 'Usuario deshabilitado');
    }
  }
}