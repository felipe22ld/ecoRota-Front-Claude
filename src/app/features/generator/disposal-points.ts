import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { DisposalPoint } from '../../core/models';
import { LoadingComponent } from '../../shared/ui';

type Scope = 'neighborhood' | 'city' | 'all';

@Component({
  selector: 'app-disposal-points',
  imports: [FormsModule, RouterLink, LoadingComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/gerador">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Pontos de descarte</li>
      </ol></nav>

      <p class="eyebrow">Descarte por conta própria</p>
      <h1 class="page-title">Pontos de descarte</h1>
      <p class="text-muted-eco small mb-4">Locais próximos para você levar seus recicláveis.</p>

      <div class="d-flex justify-content-between align-items-center mb-3">
        <select class="form-select filter-select" [ngModel]="scope()" (ngModelChange)="filter($event)" aria-label="Abrangência">
          <option value="all">Todos</option>
          <option value="city">Na minha cidade</option>
          <option value="neighborhood">No meu bairro</option>
        </select>
        <span class="small fw-semibold text-muted-eco">{{ rows().length }} {{ rows().length === 1 ? 'ponto encontrado' : 'pontos encontrados' }}</span>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else {
        <div class="d-grid gap-3">
          @for (p of rows(); track p.id) {
            <div class="eco-card p-3 d-flex flex-wrap align-items-center gap-3">
              <span class="icon-tile lg"><i class="bi bi-geo-alt"></i></span>
              <div class="flex-grow-1">
                <div class="fw-semibold mb-1">{{ p.name }}</div>
                <div class="small mb-1">{{ p.street }} — {{ p.neighborhood }}, {{ p.city }}</div>
                @if (p.openingHours) { <div class="text-muted-eco" style="font-size: .72rem"><i class="bi bi-clock me-1"></i>{{ p.openingHours }}</div> }
              </div>
              <div class="d-flex gap-2">
                <a class="btn btn-outline-eco btn-sm" [href]="mapsUrl(p)" target="_blank" rel="noopener"><i class="bi bi-map me-1"></i>Mapa</a>
                @if (p.phone) { <a class="btn btn-outline-eco btn-sm" [href]="'tel:' + p.phone"><i class="bi bi-telephone me-1"></i>{{ p.phone }}</a> }
              </div>
            </div>
          } @empty {
            <div class="eco-card empty-state"><i class="bi bi-geo"></i>Nenhum ponto de descarte encontrado.</div>
          }
        </div>
      }
    </div>
  `,
})
export class DisposalPointsComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  protected readonly scope = signal<Scope>('all');
  protected readonly rows = signal<DisposalPoint[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() { this.load(); }

  filter(scope: Scope): void { this.scope.set(scope); this.load(); }

  mapsUrl(p: DisposalPoint): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.street}, ${p.neighborhood}, ${p.city}`)}`;
  }

  private load(): void {
    const a = this.auth.user()?.address;
    const city = this.scope() !== 'all' ? a?.city : null;
    const hood = this.scope() === 'neighborhood' ? a?.neighborhood : null;
    this.loading.set(true);
    this.api.disposalPoints(city, hood).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
