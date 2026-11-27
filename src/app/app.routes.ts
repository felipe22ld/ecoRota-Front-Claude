import { Routes } from '@angular/router';
import { guestGuard, homeRedirectGuard, roleGuard } from './core/guards';
import { ShellComponent } from './layout/shell';

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [homeRedirectGuard], children: [] },
  { path: 'login', title: 'Entrar · EcoRota', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login').then(m => m.LoginComponent) },
  { path: 'cadastro', title: 'Criar conta · EcoRota', canActivate: [guestGuard], loadComponent: () => import('./features/auth/register').then(m => m.RegisterComponent) },

  // Área do Gerador ("Quero descartar")
  {
    path: 'gerador',
    component: ShellComponent,
    canActivate: [roleGuard('Generator')],
    children: [
      { path: '', title: 'Sua área · EcoRota', loadComponent: () => import('./features/generator/home').then(m => m.GeneratorHomeComponent) },
      { path: 'nova-solicitacao', title: 'Nova solicitação · EcoRota', loadComponent: () => import('./features/generator/new-request').then(m => m.NewRequestComponent) },
      { path: 'solicitacoes', title: 'Minhas solicitações · EcoRota', loadComponent: () => import('./features/generator/my-requests').then(m => m.MyRequestsComponent) },
      { path: 'solicitacoes/:id', title: 'Detalhes da solicitação · EcoRota', loadComponent: () => import('./features/generator/request-detail').then(m => m.RequestDetailComponent) },
      { path: 'prestadores', title: 'Prestadores próximos · EcoRota', loadComponent: () => import('./features/generator/nearby-collectors').then(m => m.NearbyCollectorsComponent) },
      { path: 'pontos-de-descarte', title: 'Pontos de descarte · EcoRota', loadComponent: () => import('./features/generator/disposal-points').then(m => m.DisposalPointsComponent) },
      { path: 'perfil', title: 'Meu perfil · EcoRota', loadComponent: () => import('./features/profile/profile').then(m => m.ProfileComponent) },
    ],
  },

  // Área do Prestador ("Quero recolher")
  {
    path: 'prestador',
    component: ShellComponent,
    canActivate: [roleGuard('Collector')],
    children: [
      { path: '', title: 'Sua área · EcoRota', loadComponent: () => import('./features/collector/home').then(m => m.CollectorHomeComponent) },
      { path: 'pedidos', title: 'Pedidos próximos · EcoRota', loadComponent: () => import('./features/collector/available').then(m => m.AvailableComponent) },
      { path: 'pedidos/:id', title: 'Detalhes do pedido · EcoRota', loadComponent: () => import('./features/collector/order-detail').then(m => m.OrderDetailComponent) },
      { path: 'coletas', title: 'Minhas coletas · EcoRota', loadComponent: () => import('./features/collector/collections').then(m => m.CollectionsComponent) },
      { path: 'perfil', title: 'Meu perfil · EcoRota', loadComponent: () => import('./features/profile/profile').then(m => m.ProfileComponent) },
    ],
  },

  { path: '**', redirectTo: '' },
];
