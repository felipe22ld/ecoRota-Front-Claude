import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../../shared/ui';

/** Tela dividida do cadastro/login: chamada à esquerda e cartão branco à direita. */
@Component({
  selector: 'app-auth-layout',
  imports: [LogoComponent, RouterLink],
  template: `
    <div class="auth-page">
      <header class="auth-top"><a routerLink="/"><app-logo [height]="32" /></a></header>
      <div class="auth-grid">
        <section class="hero">
          <p class="eyebrow upper">{{ eyebrow() }}</p>
          <h1 class="hero-title">{{ title() }}</h1>
          <p class="hero-sub">{{ subtitle() }}</p>
          <hr />
          <p class="hero-note"><i class="bi bi-shield-check"></i> Seus dados são protegidos e usados apenas para conectar você à rede.</p>
        </section>
        <section class="card-col"><div class="eco-panel"><ng-content /></div></section>
      </div>
    </div>
  `,
  styles: `
    .auth-page { min-height: 100vh; display: flex; flex-direction: column; }
    .auth-top { padding: 1.5rem 1rem; @media (min-width: 768px) { padding: 1.75rem 3.5rem; } }
    .auth-grid { flex: 1; display: grid; gap: 2rem; align-items: center; max-width: 1440px; width: 100%; margin: 0 auto;
      padding: 0 1rem 3rem; grid-template-columns: 1fr;
      @media (min-width: 992px) { grid-template-columns: minmax(0, 1fr) minmax(0, 640px); gap: 4rem; padding: 0 3.5rem 4rem; } }
    .hero-title { font-size: clamp(2.2rem, 4.5vw, 3.6rem); font-weight: 400; line-height: 1.12; letter-spacing: -.02em; max-width: 30rem; margin-bottom: 1.25rem; }
    .hero-sub { color: var(--eco-muted); max-width: 27rem; margin-bottom: 1.25rem; }
    hr { max-width: 30rem; border-color: var(--eco-border); opacity: 1; margin: 1.25rem 0; }
    .hero-note { font-size: .8rem; color: var(--eco-muted); max-width: 22rem; display: flex; gap: .6rem;
      i { color: var(--eco-green-dark); font-size: 1.25rem; line-height: 1; } }
    @media (max-width: 991.98px) { .hero-title { font-size: 2.1rem; } .hero hr, .hero-note { display: none; } }
  `,
})
export class AuthLayoutComponent {
  readonly eyebrow = input('Crie sua conta');
  readonly title = input('Faça parte de uma rede que transforma.');
  readonly subtitle = input('Leva poucos minutos. Você poderá editar suas informações depois.');
}
