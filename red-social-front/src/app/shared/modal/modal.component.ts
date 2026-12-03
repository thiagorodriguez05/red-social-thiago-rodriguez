import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  titulo = input.required<string>();
  mensaje = input.required<string>();
  textoConfirmar = input('Entendido');
  mostrarCancelar = input(false);
  cerrar = output<void>();
  confirmar = output<void>();
}
