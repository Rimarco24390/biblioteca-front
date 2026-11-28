import { Component, computed, input, output } from '@angular/core';

//Paginador de los listados
@Component({
  selector: 'app-paginador',
  templateUrl: './paginador.html'
})
export class Paginador {
  pagina = input(0);
  totalPaginas = input(0);
  cambiar = output<number>();

  total = computed(() => Math.max(1, this.totalPaginas()));
  numeros = computed(() => {
    const total = this.total();
    const desde = Math.max(0, Math.min(this.pagina() - 3, total - 7));
    const hasta = Math.min(total, desde + 7);
    return Array.from({ length: hasta - desde }, (_, i) => desde + i);
  });

  ir(numero: number): void {
    if (numero < 0 || numero >= this.total() || numero === this.pagina()) return;
    this.cambiar.emit(numero);
  }
}
