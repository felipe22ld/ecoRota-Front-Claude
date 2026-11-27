import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ROLE_LABEL, firstName } from '../core/labels';
import { LogoComponent } from '../shared/ui';

/** Layout das áreas logadas: cabeçalho branco com logo, sino e menu do usuário. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, LogoComponent],
  template: `
    <header class="app-header">
      <div class="header-inner">
        <a [routerLink]="home()" aria-label="Página inicial"><app-logo [height]="30" /></a>
        <div class="d-flex align-items-center gap-2">
          <button class="header-btn" type="button" title="Notificações (em breve)" aria-label="Notificações">
            <i class="bi bi-bell"></i>
          </button>
          <div class="position-relative">
            <button class="header-btn user-btn" type="button" (click)="menuOpen.set(!menuOpen())" [attr.aria-expanded]="menuOpen()">
              <span class="avatar"><i class="bi bi-person"></i></span>
              <span class="text-start d-none d-sm-block">
                <span class="d-block fw-semibold lh-1">{{ name() }}</span>
                <span class="d-block role">{{ roleLabel() }}</span>
              </span>
            </button>
            @if (menuOpen()) {
              <div class="dropdown-menu dropdown-menu-end show shadow-sm">
                <a class="dropdown-item" [routerLink]="[home(), 'perfil']" (click)="menuOpen.set(false)"><i class="bi bi-person me-2"></i>Meu perfil</a>
                <a class="dropdown-item" [routerLink]="listLink()" (click)="menuOpen.set(false)"><i class="bi bi-list-ul me-2"></i>{{ listLabel() }}</a>
                <hr class="dropdown-divider" />
                <button class="dropdown-item text-danger" type="button" (click)="logout()"><i class="bi bi-box-arrow-right me-2"></i>Sair</button>
              </div>
            }
          </div>
        </div>
      </div>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    .app-header { background: #fff; border-bottom: 1px solid var(--eco-border); position: sticky; top: 0; z-index: 1000; }
    .header-inner { max-width: 1440px; margin: 0 auto; padding: .7rem 1rem; display: flex; align-items: center; justify-content: space-between;
      @media (min-width: 768px) { padding: .8rem 3.5rem; } }
    .header-btn { background: #fff; border: 1px solid var(--eco-border); border-radius: .6rem; height: 2.75rem; min-width: 2.75rem;
      display: inline-flex; align-items: center; justify-content: center; gap: .55rem; padding: 0 .55rem; font-size: .85rem; color: inherit; }
    .header-btn .bi-bell { font-size: 1.1rem; color: var(--eco-green-dark); }
    .user-btn { padding-right: .8rem; }
    .avatar { width: 1.9rem; height: 1.9rem; border-radius: .4rem; background: var(--eco-bg); display: inline-flex; align-items: center; justify-content: center; color: var(--eco-muted); }
    .role { font-size: .7rem; color: var(--eco-muted); margin-top: .2rem; }
    .dropdown-menu { right: 0; top: calc(100% + .4rem); min-width: 12rem; font-size: .875rem; }
  `,
})
export class ShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private el = inject(ElementRef);

  protected readonly menuOpen = signal(false);
  protected readonly name = computed(() => firstName(this.auth.user()?.name));
  protected readonly roleLabel = computed(() => (this.auth.role() ? ROLE_LABEL[this.auth.role()!] : ''));
  protected readonly home = computed(() => this.auth.homePath());
  protected readonly listLink = computed(() => (this.auth.role() === 'Collector' ? '/prestador/coletas' : '/gerador/solicitacoes'));
  protected readonly listLabel = computed(() => (this.auth.role() === 'Collector' ? 'Minhas coletas' : 'Minhas solicitações'));

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.el.nativeElement.querySelector('.user-btn')?.parentElement?.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  logout(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/login');
  }
}
