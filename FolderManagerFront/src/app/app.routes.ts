import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ProfileComponent } from './components/profile/profile.component';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';

// Auth guard function
const authGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.parseUrl('/login');
};

// Public guard function (for login/register pages)
const publicGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return router.parseUrl('/dashboard');
  }

  return true;
};

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: '/login', 
    pathMatch: 'full' 
  },
  { 
    path: 'login', 
    component: LoginComponent,
    canActivate: [() => publicGuard()]
  },
  { 
    path: 'register', 
    component: RegisterComponent,
    canActivate: [() => publicGuard()]
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [() => authGuard()]
  },
  {
    path: 'dashboard/:folderId',
    component: DashboardComponent,
    canActivate: [() => authGuard()]
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [() => authGuard()]
  },
  { 
    path: '**', 
    redirectTo: '/login' 
  }
];
