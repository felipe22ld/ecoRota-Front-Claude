import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { MATERIAL_LABEL, materialsText, firstName, shortWhen } from '../../core/labels';
import { CollectorSummary, PickupRequest } from '../../core/models';
import { LoadingComponent, MaterialIconComponent, StatusBadgeComponent } from '../../shared/ui';

@Component({
  selector: 'app-collector-home',
  imports: [RouterLink, LoadingComponent, MaterialIconComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Sua área</p>
          <h1 class="page-title">Olá, {{ name() }}</h1>
          <p class="text-muted-eco small mb-0">Veja os pedidos perto de você e organize suas próximas coletas.</p>
        </div>
        @if (location()) { <span class="location-pill"><i class="bi bi-geo-alt"></i> {{ location() }}</span> }
      </div>

      <a routerLink="pedidos" class="hero-card green banner mb-5">
        <span class="icon-tile lg white"><i class="bi bi-geo-alt"></i></span>
        <span class="flex-grow-1">
          <span class="d-block small opacity-75 mb-1">Pedidos na sua região</span>
          <span class="d-block hero-card-title fs-3">Ver pedidos próximos</span>
          <span class="d-block hero-card-sub">Encontre materiais disponíveis e organize sua próxima coleta.</span>
        </span>
        <span class="count-box d-none d-sm-flex"><strong>{{ pad(summary()?.availableRequests) }}</strong><small>disponíveis</small></span>
        <i class="bi bi-arrow-right fs-4"></i>
      </a>

      <h2 class="section-title mb-3">Resumo do dia</h2>
      <div class="row g-3 mb-5">
        @for (s of stats(); track s.title) {
          <div class="col-md-4">
            <div class="eco-card p-3 d-flex justify-content-between align-items-center h-100">
              <div><div class="fw-semibold small mb-2">{{ s.title }}</div><div class="text-muted-eco" style="font-size: .72rem">{{ s.sub }}</div></div>
              <div class="stat-num">{{ s.value }}</div>
            </div>
          </div>
        }
      </div>

      <h2 class="section-title mb-3">Acessos rápidos</h2>
      <div class="row g-3 mb-5">
        <div class="col-md-4">
          <a routerLink="coletas" class="quick-link"><span class="icon-tile"><i class="bi bi-list-ul"></i></span> Minhas coletas <i class="bi bi-arrow-right ms-auto"></i></a>
        </div>
      </div>

      <div class="d-flex justify-content-between align-items-end mb-3">
        <div>
          <h2 class="section-title">Próximos pedidos</h2>
          <p class="text-muted-eco small mb-0">Ordenados por proximidade da sua região.</p>
        </div>
        <a routerLink="pedidos" class="link-action">Ver todos <i class="bi bi-arrow-right ms-1"></i></a>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else {
        <div class="row g-3">
          @for (r of next(); track r.id) {
            <div class="col-md-4">
              <div class="eco-card p-3 h-100 d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start mb-3">
                  <app-material-icon />
                  <app-status-badge [status]="r.status" [available]="true" />
                </div>
                <div class="fw-semibold mb-2">{{ materialsText(r.materials, r.otherMaterials) }}</div>
                <div class="small text-muted-eco mb-1"><i class="bi bi-geo-alt text-success me-1"></i>{{ r.address.neighborhood }}, {{ r.address.city }}</div>
                <div class="small text-muted-eco mb-3"><i class="bi bi-clock text-success me-1"></i>{{ when(r) }}</div>
                <a class="link-action mt-auto pt-2 border-top d-flex justify-content-between" [routerLink]="['pedidos', r.id]">Ver detalhes <i class="bi bi-arrow-right"></i></a>
              </div>
            </div>
          } @empty {
            <div class="col-12"><div class="eco-card empty-state"><i class="bi bi-inbox"></i>Nenhum pedido disponível na sua região agora.</div></div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .banner { padding: 1.75rem 2rem; box-shadow: 0 10px 30px rgba(20, 90, 60, .25); }
    .count-box { flex-direction: column; align-items: center; justify-content: center; min-width: 5rem; padding: .6rem .9rem;
      border: 1px solid rgba(255,255,255,.45); border-radius: .6rem; background: rgba(255,255,255,.1);
      strong { font-size: 1.5rem; line-height: 1; } small { font-size: .65rem; opacity: .85; } }
    .stat-num { font-size: 2rem; font-weight: 300; }
  `,
})
export class CollectorHomeComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected readonly name = computed(() => firstName(this.auth.user()?.name));
  protected readonly location = computed(() => {
    const a = this.auth.user()?.serviceArea;
    return a ? `${a.neighborhood}, ${a.city}` : null;
  });
  protected readonly summary = signal<CollectorSummary | null>(null);
  protected readonly next = signal<PickupRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly stats = computed(() => {
    const s = this.summary();
    return [
      { title: 'Pedidos disponíveis', sub: 'Na sua região de atuação', value: this.pad(s?.availableRequests) },
      { title: 'Pedidos aceitos', sub: 'Aguardando a sua coleta', value: this.pad(s?.acceptedRequests) },
      { title: 'Coletas concluídas', sub: 'Concluídas hoje', value: this.pad(s?.completedToday) },
    ];
  });

  constructor() {
    forkJoin({ summary: this.api.collectorSummary(), available: this.api.available() }).subscribe({
      next: ({ summary, available }) => {
        this.summary.set(summary);
        this.next.set(available.slice(0, 3));
        this.loading.set(false);
      },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }

  pad(n: number | undefined): string { return n === undefined ? '--' : String(n).padStart(2, '0'); }
  when(r: PickupRequest): string { return shortWhen(r.pickupDate, r.period, r.weekdays); }
}
