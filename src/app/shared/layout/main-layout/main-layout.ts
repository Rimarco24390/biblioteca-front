import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MenuGrupo, Navbar } from '../navbar/navbar';
import { Auth } from '../../../core/services/auth';
import { MenuService, Rol } from '../../../core/services/menu';
import { Perfil } from '../../../core/services/perfil';
import { mensajeDeError } from '../../../features/personas/personas.service';
import { urlFoto } from '../../../core/foto-url';
import { CambiarFoto } from '../cambiar-foto/cambiar-foto';
import { DialogoConfirmacion } from '../../components/dialogo-confirmacion/dialogo-confirmacion';

//P-Estructura General del Sitio Web y Conectarse o Desconectarse del Sistema:
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, CommonModule, ReactiveFormsModule, Navbar, CambiarFoto, DialogoConfirmacion],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css'
})
export class MainLayout implements OnInit {

  fechaLiteral = signal('');
  usuarioMenuAbierto = signal(false);
  mostrarModalLogin = signal(false);
  nombreUsuario = signal('');
  estaLogueado = signal(false);
  errorLogin = signal('');
  cargando = signal(false);
  enviado = signal(false);
  menuMovilAbierto = signal(false);

  roles = signal<Rol[]>([]);
  rolSeleccionado = signal<number | null>(null);
  grupos = signal<MenuGrupo[]>([]);
  cargandoMenu = signal(false);

  mostrarCambiarFoto = signal(false);
  protected readonly urlFoto = urlFoto;

  loginForm = new FormGroup({
    login: new FormControl('', [Validators.required, Validators.maxLength(15)]),
    passwd: new FormControl('', [Validators.required])
  });

  get f() { return this.loginForm.controls; }

  constructor(
    private auth: Auth,
    private menuService: MenuService,
    private router: Router,
    protected perfil: Perfil
  ) {}

  ngOnInit() {
    this.actualizarFecha();
    setInterval(() => this.actualizarFecha(), 60000);

    this.actualizarEstadoUsuario();
  }

  actualizarEstadoUsuario() {
    const logueado = this.auth.estaAutenticado();
    this.estaLogueado.set(logueado);
    this.nombreUsuario.set(logueado ? this.auth.getNombreUsuario() : 'Invitado');

    if (logueado) {
      this.cargarRoles();
      this.perfil.cargar();
    } else {
      this.limpiarMenu();
      this.perfil.limpiar();
    }
  }

  abrirCambiarFoto() {
    this.usuarioMenuAbierto.set(false);
    this.mostrarCambiarFoto.set(true);
  }

  fotoCambiada() {
    this.mostrarCambiarFoto.set(false);
    this.perfil.cargar();
    this.usuarioMenuAbierto.set(true);
  }

  private cargarRoles() {
    this.cargandoMenu.set(true);
    this.menuService.getRoles(this.auth.getLoginUsuario()).subscribe({
      next: (roles) => {
        this.roles.set(roles);
        if (roles.length > 0) {
          this.seleccionarRol(roles[0].codr);
        } else {
          this.grupos.set([]);
          this.cargandoMenu.set(false);
        }
      },
      error: () => {
        this.limpiarMenu();
      }
    });
  }

  private seleccionarRol(codr: number) {
    this.rolSeleccionado.set(codr);
    this.cargandoMenu.set(true);
    this.menuService.getMenus(codr).subscribe({
      next: (menus) => {
        this.grupos.set(menus.map(m => ({
          nombre: m.nombre,
          expandido: false,
          opciones: m.procesos.map(p => ({ nombre: p.nombre, ruta: p.enlace }))
        })));
        this.cargandoMenu.set(false);
      },
      error: () => {
        this.grupos.set([]);
        this.cargandoMenu.set(false);
      }
    });
  }

  cambiarRol(valor: string) {
    this.seleccionarRol(Number(valor));

    this.router.navigate(['/']);
  }

  private limpiarMenu() {
    this.roles.set([]);
    this.rolSeleccionado.set(null);
    this.grupos.set([]);
    this.cargandoMenu.set(false);
  }

  actualizarFecha() {
    const ahora = new Date();
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    };
    this.fechaLiteral.set(ahora.toLocaleDateString('es-ES', opciones));
  }

  toggleMenuMovil() {
    this.menuMovilAbierto.set(!this.menuMovilAbierto());
  }

  toggleUsuarioMenu() {
    this.usuarioMenuAbierto.set(!this.usuarioMenuAbierto());
    this.mostrarModalLogin.set(false);
  }

  abrirLogin() {
    this.usuarioMenuAbierto.set(false);
    this.limpiarFormulario();
    this.mostrarModalLogin.set(true);
  }

  cerrarModalLogin() {
    this.mostrarModalLogin.set(false);
    this.limpiarFormulario();
  }

  private limpiarFormulario() {
    this.loginForm.reset();
    this.enviado.set(false);
    this.errorLogin.set('');
  }

  //P-Autentificación:
  iniciarSesion() {
    this.enviado.set(true);
    this.errorLogin.set('');

    if (this.loginForm.invalid) {
      return;
    }

    const { login, passwd } = this.loginForm.value;
    this.cargando.set(true);
    this.auth.login(login!.trim(), passwd!).subscribe({
      next: () => {
        this.cargando.set(false);
        this.mostrarModalLogin.set(false);
        this.actualizarEstadoUsuario();
      },
      error: (err) => {
        this.cargando.set(false);

        const mensaje = mensajeDeError(err, '');
        this.errorLogin.set(mensaje.includes('dada de baja') || mensaje.includes('inactivo')
          ? mensaje
          : 'Usuario o contraseña incorrectos');
      }
    });
  }

  cerrarSesion() {
    this.auth.logout();
    this.usuarioMenuAbierto.set(false);
    this.actualizarEstadoUsuario();

    this.router.navigate(['/']);
  }
}
