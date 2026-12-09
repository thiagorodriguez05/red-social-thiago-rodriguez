import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

import { LoginComponent } from './pages/login/login.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { PublicacionesComponent } from './pages/publicaciones/publicaciones.component';
import { MiPerfilComponent } from './pages/mi-perfil/mi-perfil.component';
import { PerfilPublicoComponent } from './pages/perfil-publico/perfil-publico.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'publicaciones'
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'registro',
    component: RegistroComponent
  },
  {
    path: 'publicaciones',
    component: PublicacionesComponent,
    canActivate: [authGuard]
  },
  {
    path: 'guardados',
    loadComponent: () =>
      import('./pages/guardados/guardados.component')
        .then(m => m.GuardadosComponent),
    canActivate: [authGuard]
  },
  {
    path: 'compartidos',
    loadComponent: () =>
      import('./pages/compartidos/compartidos.component')
        .then(m => m.CompartidosComponent),
    canActivate: [authGuard]
  },
  {
    path: 'mi-perfil',
    component: MiPerfilComponent,
    canActivate: [authGuard]
  },
  {
    path: 'perfil/:id',
    component: PerfilPublicoComponent,
    canActivate: [authGuard]
  },
  {
    path: 'admin',
    pathMatch: 'full',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/admin/dashboard/dashboard')
        .then(m => m.Dashboard)
  },
  {
    path: 'admin/usuarios',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/admin/usuarios/usuarios')
        .then(m => m.Usuarios)
  },
  {
    path: 'admin/estadisticas',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/admin/estadisticas/estadisticas')
        .then(m => m.Estadisticas)
  },
  {
    path: '**',
    redirectTo: 'publicaciones'
  }
];
