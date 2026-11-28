import { Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../../core/services/confirmacion';
import { mensajeDeError, Persona, PersonasService } from '../personas.service';

function passwordsIguales(grupo: AbstractControl): ValidationErrors | null {
  const p = grupo.get('passwd')?.value;
  const r = grupo.get('repetir')?.value;
  return p && r && p !== r ? { distintos: true } : null;
}

//P-Asignar Datos de Acceso y Modificar Datos de Acceso:
@Component({
  selector: 'app-acceso-form',
  imports: [ReactiveFormsModule],
  templateUrl: './acceso-form.html',
  styleUrl: './acceso-form.css'
})
export class AccesoForm implements OnInit {
  private readonly personasService = inject(PersonasService);
  private readonly confirmacion = inject(Confirmacion);

  @Input({ required: true }) persona!: Persona;
  @Output() guardado = new EventEmitter<string>();
  @Output() cerrado = new EventEmitter<void>();

  enviado = signal(false);
  guardando = signal(false);
  errorGeneral = signal('');

  form = new FormGroup({

    login: new FormControl<string>('', [Validators.required, Validators.maxLength(15), Validators.pattern(/^[A-Za-z0-9._-]+$/)]),
    passwd: new FormControl<string>('', [Validators.required, Validators.minLength(4), Validators.maxLength(72)]),
    repetir: new FormControl<string>('', [Validators.required])
  }, { validators: passwordsIguales });

  get f() { return this.form.controls; }
  get esModificar() { return !!this.persona.login; }
  get nombreCompleto() {
    return [this.persona.nombre, this.persona.ap, this.persona.am].filter(x => x && x.trim()).join(' ');
  }

  ngOnInit(): void {
    if (this.esModificar) {
      this.f.login.setValue(this.persona.login);
      this.f.login.disable();
    }
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorGeneral.set('');
    if (this.form.invalid) return;

    const pregunta = this.esModificar
      ? `¿Seguro de modificar el password de ${this.nombreCompleto}?`
      : `¿Seguro de asignar los datos de acceso a ${this.nombreCompleto}?`;
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const v = this.form.getRawValue();
    this.guardando.set(true);
    try {
      const respuesta = this.esModificar
        ? await firstValueFrom(this.personasService.cambiarPassword(this.persona.login!, v.passwd!))
        : await firstValueFrom(this.personasService.asignarAcceso(this.persona.codper, v.login!.trim(), v.passwd!));
      this.guardado.emit(respuesta.message);
    } catch (err) {
      this.errorGeneral.set(mensajeDeError(err));
    } finally {
      this.guardando.set(false);
    }
  }

  async cancelar(): Promise<void> {
    if (this.form.dirty && !(await this.confirmacion.preguntar('¿Desea cancelar? Se perderán los datos ingresados.'))) {
      return;
    }
    this.cerrado.emit();
  }
}
