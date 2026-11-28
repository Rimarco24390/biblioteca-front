import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { fechaCorta, hoyIso } from '../../core/fechas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { Tipo } from '../tipos/tipos.service';
import { OpcionesTexto, Texto, TextoRequest, TextosService } from './textos.service';

const MAX_DOCUMENTO = 20 * 1024 * 1024;

function autoresValidos(lista: AbstractControl): ValidationErrors | null {
  const valores = (lista.value as (number | null)[]) ?? [];
  if (valores.length === 0) return { sinAutor: true };
  if (valores.some(v => !v)) return { autorVacio: true };
  return new Set(valores).size === valores.length ? null : { autorRepetido: true };
}

interface Opcion {
  codigo: number;
  nombre: string;
}

//P-Gestion Textos:
@Component({
  selector: 'app-textos',
  imports: [FormsModule, ReactiveFormsModule, Paginador],
  templateUrl: './textos.html',
  styleUrl: './textos.css'
})
export class Textos implements OnInit {
  private readonly textosService = inject(TextosService);
  private readonly confirmacion = inject(Confirmacion);

  protected readonly fechaCorta = fechaCorta;
  protected readonly hoy = hoyIso();

  opciones = signal<OpcionesTexto>({ areas: [], editoriales: [], tipos: [], autores: [] });

  textoFiltro = '';
  filtro = signal('');
  code = signal(0);
  coda = signal(0);
  codtipo = signal(0);
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Texto>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  //undefined=cerrada, null=adicionar, texto=modificar
  editando = signal<Texto | null | undefined>(undefined);
  viendo = signal<Texto | null>(null);
  enviado = signal(false);
  guardando = signal(false);
  errorForm = signal('');

  //Incluye los dados de baja del texto que se modifica
  areasForm = signal<Opcion[]>([]);
  editorialesForm = signal<Opcion[]>([]);
  tiposForm = signal<Tipo[]>([]);
  autoresForm = signal<Opcion[]>([]);

  //Documento digital (tipos con SW=1)
  private documento: File | null = null;
  nombreDocumento = signal('');
  errorDocumento = signal('');

  form = new FormGroup({
    titulo: new FormControl<string>('', [Validators.required, Validators.maxLength(150)]),
    isbn: new FormControl<string>('', [Validators.maxLength(20), Validators.pattern(/^[0-9Xx-]*$/)]),
    edicion: new FormControl<number | null>(null, [Validators.min(1), Validators.max(999)]),
    fechapub: new FormControl<string>(''),
    coda: new FormControl<number | null>(null, [Validators.required]),
    code: new FormControl<number | null>(null, [Validators.required]),
    codtipo: new FormControl<number | null>(null, [Validators.required]),
    resumen: new FormControl<string>('', [Validators.maxLength(1000)]),
    autores: new FormArray<FormControl<number | null>>([], { validators: autoresValidos })
  });

  get f() { return this.form.controls; }
  get autores() { return this.form.controls.autores; }

  ngOnInit(): void {
    this.textosService.opciones().subscribe({
      next: (op) => this.opciones.set(op),
      error: (err) => this.mostrarAviso(mensajeDeError(err), true)
    });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.textosService.listar({
      filtro: this.filtro(), code: this.code(), coda: this.coda(), codtipo: this.codtipo(),
      estado: this.estado(), pagina: this.numeroPagina()
    }).subscribe({
      next: (datos) => {
        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.numeroPagina.set(datos.pagina - 1);
          this.cargar();
          return;
        }
        this.pagina.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargando.set(false);
      }
    });
  }

  aplicarFiltro(): void {
    this.filtro.set(this.textoFiltro.trim());
    this.numeroPagina.set(0);
    this.cargar();
  }

  cambiarCombo(combo: 'code' | 'coda' | 'codtipo', valor: string): void {
    this[combo].set(Number(valor));
    this.numeroPagina.set(0);
    this.cargar();
  }

  cambiarEstado(estado: number): void {
    this.estado.set(estado);
    this.numeroPagina.set(0);
    this.cargar();
  }

  irAPagina(numero: number): void {
    this.numeroPagina.set(numero);
    this.cargar();
  }

  nombresTipos(t: Texto): string {
    return t.tipos.map(x => x.nombre).join(', ');
  }

  nombresAutores(t: Texto): string {
    return t.autores.map(a => a.nombre).join(', ');
  }

  urlDocumento(docum: string): string {
    return this.textosService.urlDocumento(docum);
  }

  //P-Eliminar Datos del Texto y Habilitar Textos Eliminados:
  async eliminar(t: Texto): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar Datos del Texto?'))) return;
    this.ejecutar(this.textosService.eliminar(t.codt));
  }

  async habilitar(t: Texto): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar el Texto?'))) return;
    this.ejecutar(this.textosService.habilitar(t.codt));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<Texto>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Nuevo Texto y Modificar Datos de Textos:
  abrirNuevo(): void {
    this.prepararListas(null);
    this.form.reset({ titulo: '', isbn: '', edicion: null, fechapub: '', coda: null, code: null, codtipo: null, resumen: '' });
    this.autores.clear();
    this.agregarAutor();
    this.form.markAsPristine();
    this.abrirVentana(null);
  }

  abrirModificar(t: Texto): void {
    this.prepararListas(t);
    const tipo = t.tipos[0];
    this.form.reset({
      titulo: t.titulo, isbn: t.isbn ?? '', edicion: t.edicion, fechapub: t.fechapub ?? '',
      coda: t.coda, code: t.code, codtipo: tipo?.codtipo ?? null, resumen: t.resumen ?? ''
    });
    this.autores.clear();
    t.autores.forEach(a => this.agregarAutor(a.coda));
    if (t.autores.length === 0) this.agregarAutor();
    this.form.markAsPristine();
    this.abrirVentana(t);
  }

  private abrirVentana(texto: Texto | null): void {
    this.documento = null;
    this.nombreDocumento.set(texto?.tipos[0]?.docum ?? '');
    this.errorDocumento.set('');
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(texto);
  }

  private prepararListas(t: Texto | null): void {
    const op = this.opciones();
    const areas: Opcion[] = op.areas.map(a => ({ codigo: a.coda, nombre: a.nombre }));
    const editoriales: Opcion[] = op.editoriales.map(e => ({ codigo: e.code, nombre: e.nombre }));
    const tipos: Tipo[] = [...op.tipos];
    const autores: Opcion[] = op.autores.map(a => ({ codigo: a.coda, nombre: [a.nombre, a.ap, a.am].filter(x => x).join(' ') }));
    if (t) {
      if (!areas.some(a => a.codigo === t.coda)) areas.push({ codigo: t.coda, nombre: `${t.area} (baja)` });
      if (!editoriales.some(e => e.codigo === t.code)) editoriales.push({ codigo: t.code, nombre: `${t.editorial} (baja)` });
      t.tipos.forEach(tp => {
        if (!tipos.some(x => x.codtipo === tp.codtipo)) tipos.push({ codtipo: tp.codtipo, nombre: `${tp.nombre} (baja)`, estado: 0, sw: tp.sw });
      });
      t.autores.forEach(a => {
        if (!autores.some(x => x.codigo === a.coda)) autores.push({ codigo: a.coda, nombre: `${a.nombre} (baja)` });
      });
    }
    this.areasForm.set(areas);
    this.editorialesForm.set(editoriales);
    this.tiposForm.set(tipos);
    this.autoresForm.set(autores);
  }

  agregarAutor(coda: number | null = null): void {
    this.autores.push(new FormControl<number | null>(coda, [Validators.required]));
    this.autores.markAsDirty();
  }

  quitarAutor(indice: number): void {
    this.autores.removeAt(indice);
    this.autores.markAsDirty();
  }

  tipoSeleccionado(): Tipo | undefined {
    return this.tiposForm().find(t => t.codtipo === this.form.value.codtipo);
  }

  requiereDocumento(): boolean {
    return this.tipoSeleccionado()?.sw === 1;
  }

  private documentoAnterior(): string | null {
    const texto = this.editando();
    const tipo = texto?.tipos.find(tp => tp.codtipo === this.form.value.codtipo);
    return tipo?.docum ?? null;
  }

  cambioTipo(): void {
    this.errorDocumento.set('');
    if (!this.requiereDocumento()) {
      this.documento = null;
      this.nombreDocumento.set('');
    } else if (!this.documento) {
      this.nombreDocumento.set(this.documentoAnterior() ?? '');
    }
  }

  elegirDocumento(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.errorDocumento.set('');
    if (!archivo) return;

    if (!archivo.name.toLowerCase().endsWith('.pdf')) {
      this.errorDocumento.set('El documento digital debe ser un archivo PDF.');
      input.value = '';
      return;
    }
    if (archivo.size > MAX_DOCUMENTO) {
      this.errorDocumento.set('El documento no puede pesar más de 20 MB.');
      input.value = '';
      return;
    }
    this.documento = archivo;
    this.nombreDocumento.set(archivo.name);
    this.form.markAsDirty();
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    this.errorDocumento.set('');
    if (this.requiereDocumento() && !this.documento && !this.documentoAnterior()) {
      this.errorDocumento.set('Debe subir el documento digital (PDF).');
    }
    if (this.form.invalid || this.errorDocumento()) return;

    const texto = this.editando();
    const pregunta = texto ? '¿Seguro de modificar los datos del Texto?' : '¿Seguro de guardar el nuevo Texto?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const v = this.form.getRawValue();
    const datos: TextoRequest = {
      titulo: v.titulo!.trim(),
      isbn: v.isbn?.trim() || null,
      edicion: v.edicion ?? null,
      fechapub: v.fechapub || null,
      coda: v.coda!,
      code: v.code!,
      codtipo: v.codtipo!,
      resumen: v.resumen?.trim() || null,
      autores: v.autores.map(a => a!)
    };
    const documento = this.requiereDocumento() ? this.documento : null;

    this.guardando.set(true);
    try {
      const respuesta = texto
        ? await firstValueFrom(this.textosService.modificar(texto.codt, datos, documento))
        : await firstValueFrom(this.textosService.crear(datos, documento));
      this.editando.set(undefined);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.errorForm.set(mensajeDeError(err));
    } finally {
      this.guardando.set(false);
    }
  }

  async cancelar(): Promise<void> {
    if (this.form.dirty && !(await this.confirmacion.preguntar('¿Desea cancelar? Se perderán los datos ingresados.'))) {
      return;
    }
    this.editando.set(undefined);
  }

  imprimir(): void {
    window.print();
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
