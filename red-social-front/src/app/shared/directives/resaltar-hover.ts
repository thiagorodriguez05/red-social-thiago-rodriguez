import {
  Directive,
  ElementRef,
  HostListener,
  Renderer2
} from '@angular/core';

@Directive({
  selector: '[appResaltarHover]',
  standalone: true,
})
export class ResaltarHoverDirective {

  constructor(
    private elemento: ElementRef,
    private renderer: Renderer2
  ) {}

  @HostListener('mouseenter')
  alEntrar(): void {
    const elemento = this.elemento.nativeElement;

    this.renderer.setStyle(elemento, 'transform', 'translateY(-8px) scale(1.02)');
    this.renderer.setStyle(elemento, 'box-shadow', '0 12px 28px rgba(81, 69, 229, 0.30)');
    this.renderer.setStyle(elemento, 'border-color', '#5145e5');
    this.renderer.setStyle(elemento, 'z-index', '2');
  }

  @HostListener('mouseleave')
  alSalir(): void {
    const elemento = this.elemento.nativeElement;

    this.renderer.removeStyle(elemento, 'transform');
    this.renderer.removeStyle(elemento, 'box-shadow');
    this.renderer.removeStyle(elemento, 'border-color');
    this.renderer.removeStyle(elemento, 'z-index');
  }
}