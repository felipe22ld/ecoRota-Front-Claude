import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from './models';
import { AuthService } from './auth.service';

/** Exige login com o perfil indicado; outro perfil é levado à própria área. */
export function roleGuard(role: UserRole): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
    return auth.role() === role ? true : router.createUrlTree([auth.homePath()]);
  };
}

/** Telas de login/cadastro: quem já entrou vai direto para a sua área. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).createUrlTree([auth.homePath()]) : true;
};

export const homeRedirectGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return inject(Router).createUrlTree([auth.isLoggedIn() ? auth.homePath() : '/login']);
};
