import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { firstName } from '../../core/labels';
import { PickupRequest } from '../../core/models';
import { RequestsTableComponent } from '../../shared/requests-table';
import { LoadingComponent } from '../../shared/ui';

@Component({
  selector: 'app-generator-home',
  imports: [RouterLink, RequestsTableComponent, LoadingComponent],
  template: `
    <div class="page-container">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Sua área</p>
          <h1 class="page-title">Olá, {{ name() }}</h1>
          <p class="text-muted-eco small mb-0">O que você quer fazer hoje?</p>
        </div>
        @if (location()) {
          <span class="location-pill"><i class="bi bi-house"></i> {{ location() }}</span>
        }
      </div>

      <div class="row g-3 mb-5">
        <div class="col-md-6">
          <a routerLink="nova-solicitacao" class="hero-card green">
            <span class="icon-tile lg white"><i class="bi bi-plus-lg"></i></span>
            <span class="flex-grow-1">
              <span class="d-block hero-card-title">Pedir retirada</span>
              <span class="d-block hero-card-sub">Informe o material e encontre quem recolhe perto de você.</span>
            </span>
            <i class="bi bi-arrow-right fs-4"></i>
          </a>
        </div>
        <div class="col-md-6">
          <a routerLink="pontos-de-descarte" class="hero-card white">
            <span class="icon-tile lg white border"><i class="bi bi-geo-alt"></i></span>
            <span class="flex-grow-1">
              <span class="d-block hero-card-title">Ver pontos de descarte</span>
              <span class="d-block hero-card-sub">Encontre ecopontos e locais de entrega na sua região.</span>
            </span>
            <i class="bi bi-arrow-right fs-4 text-secondary"></i>
          </a>
        </div>
      </div>

      <h2 class="section-title mb-3">Acessos rápidos</h2>
      <div class="row g-3 mb-5">
        <div class="col-md-6">
          <a routerLink="solicitacoes" class="quick-link"><span class="icon-tile"><i class="bi bi-list-ul"></i></span> Minhas solicitações <i class="bi bi-arrow-right ms-auto"></i></a>
        </div>
        <div class="col-md-6">
          <a routerLink="prestadores" class="quick-link"><span class="icon-tile"><i class="bi bi-person"></i></span> Prestadores próximos <i class="bi bi-arrow-right ms-auto"></i></a>
        </div>
      </div>

      <div class="d-flex justify-content-between align-items-end mb-3">
        <div>
          <h2 class="section-title">Atividade recente</h2>
          <p class="text-muted-eco small mb-0">Acompanhe suas últimas solicitações.</p>
        </div>
        <a routerLink="solicitacoes" class="link-action">Ver todas <i class="bi bi-arrow-right ms-1"></i></a>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else { <app-requests-table [rows]="recent()" detailBase="/gerador/solicitacoes" emptyText="Você ainda não pediu nenhuma retirada." /> }
    </div>
  `,
})
export class GeneratorHomeComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  protected readonly name = computed(() => firstName(this.auth.user()?.name));
  protected readonly location = computed(() => {
    const a = this.auth.user()?.address;
    return a ? `${a.neighborhood}, ${a.city}` : null;
  });
  protected readonly recent = signal<PickupRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.api.myPickups(null, 5).subscribe({
      next: rows => { this.recent.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
