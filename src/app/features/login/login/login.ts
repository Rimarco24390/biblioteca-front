import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  usuario = '';
  passwd = '';
  error = '';
  cargando = false;

  constructor(private auth: Auth, private router: Router) {}

  iniciarSesion() {
    this.error = '';
    this.cargando = true;

    this.auth.login(this.usuario, this.passwd).subscribe({
      next: () => {
        this.cargando = false;
        this.router.navigate(['/']);
      },
      error: () => {
        this.cargando = false;
        this.error = 'Usuario o contraseña incorrectos';
      }
    });
  }
}