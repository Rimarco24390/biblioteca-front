import { Routes } from '@angular/router';
import { MainLayout } from './shared/layout/main-layout/main-layout';
import { authGuard } from './core/guards/auth.guard';
import { Personas } from './features/personas/personas';
import { Areas } from './features/areas/areas';
import { Editoriales } from './features/editoriales/editoriales';
import { Tipos } from './features/tipos/tipos';
import { Autores } from './features/autores/autores';
import { Textos } from './features/textos/textos';
import { Ejemplares } from './features/ejemplares/ejemplares';
import { Prestamos } from './features/prestamos/prestamos';
import { Devoluciones } from './features/devoluciones/devoluciones';
import { AnularDevoluciones } from './features/anular-devoluciones/anular-devoluciones';
import { Roles } from './features/roles/roles';
import { Menus } from './features/menus/menus';
import { Asignacion } from './features/asignaciones/asignacion';
import { Catalogo } from './features/catalogo/catalogo';
import { VerEjemplar } from './features/catalogo/ver-ejemplar';
import { MisPrestamos } from './features/mis-prestamos/mis-prestamos';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      //P-Gestion Busquedas de Ejemplares Digitales:
      { path: '',                    component: Catalogo,           pathMatch: 'full' },
      { path: 'catalogo',            component: Catalogo },
      { path: 'catalogo/:codt',      component: VerEjemplar },

      { path: 'personas',            component: Personas,           canActivate: [authGuard] },
      { path: 'areas',               component: Areas,              canActivate: [authGuard] },
      { path: 'editoriales',         component: Editoriales,        canActivate: [authGuard] },
      { path: 'tipos',               component: Tipos,              canActivate: [authGuard] },
      { path: 'autores',             component: Autores,            canActivate: [authGuard] },
      { path: 'textos',              component: Textos,             canActivate: [authGuard] },
      { path: 'ejemplares',          component: Ejemplares,         canActivate: [authGuard] },
      { path: 'prestamos',           component: Prestamos,          canActivate: [authGuard] },
      { path: 'devoluciones',        component: Devoluciones,       canActivate: [authGuard] },
      { path: 'anular-devoluciones', component: AnularDevoluciones, canActivate: [authGuard] },
      { path: 'roles',               component: Roles,              canActivate: [authGuard] },
      { path: 'menus',               component: Menus,              canActivate: [authGuard] },
      { path: 'asignar-procesos',    component: Asignacion,         canActivate: [authGuard], data: { tipo: 'procesos' } },
      { path: 'asignar-menus',       component: Asignacion,         canActivate: [authGuard], data: { tipo: 'menus' } },
      { path: 'asignar-roles',       component: Asignacion,         canActivate: [authGuard], data: { tipo: 'roles' } },
      { path: 'mis-prestamos',       component: MisPrestamos,       canActivate: [authGuard] },

      //Enlaces antiguos de PROCESOS
      { path: 'libros',              redirectTo: 'textos' },
      { path: 'procesos',            redirectTo: 'asignar-procesos' }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
