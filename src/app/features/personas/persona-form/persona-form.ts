import { Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../../core/services/confirmacion';
import { urlFoto } from '../../../core/foto-url';
import { mensajeDeError, PersonaRequest, PersonasService } from '../personas.service';

const TELEFONO = /^[0-9+\- ]+$/;

function alMenosUnTelefono(lista: AbstractControl): ValidationErrors | null {
  const valores = (lista.value as (string | null)[]) ?? [];
  return valores.some(v => (v ?? '').trim() !== '') ? null : { sinTelefono: true };
}

function alMenosUnApellido(form: AbstractControl): ValidationErrors | null {
  const ap = (form.get('ap')?.value ?? '').trim();
  const am = (form.get('am')?.value ?? '').trim();
  return ap || am ? null : { sinApellido: true };
}
const TIPOS_FOTO = ['image/jpeg', 'image/png'];
const MAX_FOTO = 2 * 1024 * 1024;

//P-Adicionar Nuevo Usuario y Modificar Datos de Personas:
@Component({
  selector: 'app-persona-form',
  imports: [ReactiveFormsModule],
  templateUrl: './persona-form.html',
  styleUrl: './persona-form.css'
})
export class PersonaForm implements OnInit {
  private readonly personasService = inject(PersonasService);
  private readonly confirmacion = inject(Confirmacion);

  @Input() codper: number | null = null;
  @Output() guardado = new EventEmitter<string>();
  @Output() cerrado = new EventEmitter<void>();

  enviado = signal(false);
  cargando = signal(false);
  guardando = signal(false);
  errorGeneral = signal('');
  errorFoto = signal('');
  vistaFoto = signal('default.png');
  nombreArchivo = signal('');
  private archivoFoto: File | null = null;

  form = new FormGroup({
    ci: new FormControl<string>('', [Validators.required, Validators.pattern(/^\d{1,9}$/)]),
    nombre: new FormControl<string>('', [Validators.required, Validators.maxLength(60)]),
    ap: new FormControl<string>('', [Validators.maxLength(40)]),
    am: new FormControl<string>('', [Validators.maxLength(40)]),
    genero: new FormControl<string>('', [Validators.required]),
    tipoper: new FormControl<string>('', [Validators.required]),
    telefonos: new FormArray<FormControl<string | null>>([], { validators: alMenosUnTelefono })
  }, { validators: alMenosUnApellido });

  get f() { return this.form.controls; }
  get telefonos() { return this.form.controls.telefonos; }
  get esModificar() { return this.codper !== null; }

  ngOnInit(): void {
    if (this.codper === null) {
      this.agregarTelefono();
      return;
    }

    this.cargando.set(true);
    this.personasService.obtener(this.codper).subscribe({
      next: (p) => {
        this.form.patchValue({
          ci: p.ci !== null ? String(p.ci) : '',
          nombre: p.nombre,
          ap: p.ap ?? '',
          am: p.am ?? '',
          genero: p.genero,
          tipoper: p.tipoper
        });
        p.telefonos.forEach(t => this.agregarTelefono(t));
        if (p.telefonos.length === 0) this.agregarTelefono();
        this.vistaFoto.set(urlFoto(p.foto));
        this.form.markAsPristine();
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorGeneral.set(mensajeDeError(err));
        this.cargando.set(false);
      }
    });
  }

  agregarTelefono(valor = ''): void {
    this.telefonos.push(new FormControl<string>(valor, [Validators.maxLength(20), Validators.pattern(TELEFONO)]));
  }

  elegirFoto(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.errorFoto.set('');
    if (!archivo) return;

    if (!TIPOS_FOTO.includes(archivo.type)) {
      this.errorFoto.set('Solo se permiten fotos JPG o PNG.');
      input.value = '';
      return;
    }
    if (archivo.size > MAX_FOTO) {
      this.errorFoto.set('La foto no puede pesar más de 2 MB.');
      input.value = '';
      return;
    }
    this.archivoFoto = archivo;
    this.nombreArchivo.set(archivo.name);
    this.vistaFoto.set(URL.createObjectURL(archivo));
    this.form.markAsDirty();
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorGeneral.set('');
    if (this.form.invalid) return;

    const pregunta = this.esModificar
      ? '¿Seguro de modificar los datos de la persona?'
      : '¿Seguro de guardar los datos de la nueva persona?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const v = this.form.getRawValue();
    const datos: PersonaRequest = {
      ci: Number(v.ci),
      nombre: v.nombre!.trim(),
      ap: v.ap?.trim() || null,
      am: v.am?.trim() || null,
      genero: v.genero!,
      tipoper: v.tipoper!,
      telefonos: v.telefonos.map(t => (t ?? '').trim()).filter(t => t !== '')
    };

    this.guardando.set(true);
    try {
      const respuesta = this.esModificar
        ? await firstValueFrom(this.personasService.modificar(this.codper!, datos))
        : await firstValueFrom(this.personasService.crear(datos));

      let mensaje = respuesta.message;
      if (this.archivoFoto) {
        try {
          await firstValueFrom(this.personasService.subirFoto(respuesta.data.codper, this.archivoFoto));
        } catch (err) {
          mensaje += ' Pero la foto no se pudo guardar: ' + mensajeDeError(err);
        }
      }
      this.guardado.emit(mensaje);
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
