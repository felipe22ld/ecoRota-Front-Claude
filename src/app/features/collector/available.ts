import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { MATERIALS, MATERIAL_LABEL, materialsText, MATERIAL_SHORT, PERIOD_LABEL, VOLUME_LABEL, shortWhen } from '../../core/labels';
import { MaterialType, PickupRequest } from '../../core/models';
import { LoadingComponent, MaterialIconComponent, StatusBadgeComponent } from '../../shared/ui';

@Component({
  selector: 'app-available',
  imports: [FormsModule, RouterLink, LoadingComponent, MaterialIconComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/prestador">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Pedidos próximos</li>
      </ol></nav>

      <p class="eyebrow">Pedidos na sua região</p>
      <h1 class="page-title">Pedidos próximos</h1>
      <p class="text-muted-eco small mb-4">Ordenados por proximidade da sua região.</p>

      <div class="d-flex justify-content-between align-items-center mb-3">
        <select class="form-select filter-select" [ngModel]="material()" (ngModelChange)="filter($event)" aria-label="Tipo de material">
          <option [ngValue]="null">Tipo de material</option>
          @for (m of materials; track m) { <option [ngValue]="m">{{ materialShort[m] }}</option> }
        </select>
        <span class="small fw-semibold text-muted-eco">{{ rows().length }} {{ rows().length === 1 ? 'pedido disponível' : 'pedidos disponíveis' }}</span>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else {
        <div class="d-grid gap-3">
          @for (r of rows(); track r.id) {
            <a class="eco-card order-row" [routerLink]="[r.id]">
              <div class="d-flex align-items-center gap-3 col-main">
                <app-material-icon />
                <div>
                  <div class="fw-semibold">{{ materialsText(r.materials, r.otherMaterials) }}</div>
                  <div class="small text-muted-eco"><i class="bi bi-geo-alt text-success me-1"></i>{{ r.address.neighborhood }}, {{ r.address.city }}</div>
                </div>
              </div>
              <div class="col-info"><div class="small fw-semibold text-muted-eco">Período</div><div class="small fw-semibold">{{ when(r) }}</div></div>
              <div class="col-info"><div class="small fw-semibold text-muted-eco">Volume</div><div class="small fw-semibold">{{ volumeLabel[r.volume] }}</div></div>
              <div class="col-info"><app-status-badge [status]="r.status" [available]="true" /></div>
              <span class="link-action ms-auto">Ver detalhes <i class="bi bi-arrow-right ms-1"></i></span>
            </a>
          } @empty {
            <div class="eco-card empty-state"><i class="bi bi-inbox"></i>Nenhum pedido disponível na sua região agora. Volte mais tarde!</div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .order-row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 2rem; padding: 1rem 1.25rem; text-decoration: none; color: inherit;
      transition: border-color .15s; &:hover { border-color: var(--eco-green); } }
    .col-main { flex: 1 1 16rem; }
    .col-info { min-width: 6rem; }
  `,
})
export class AvailableComponent {
  private api = inject(ApiService);
  protected readonly materials = MATERIALS;
  protected readonly materialShort = MATERIAL_SHORT;
  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected readonly volumeLabel = VOLUME_LABEL;
  protected readonly periodLabel = PERIOD_LABEL;
  protected readonly material = signal<MaterialType | null>(null);
  protected readonly rows = signal<PickupRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() { this.load(); }

  filter(m: MaterialType | null): void { this.material.set(m); this.load(); }
  when(r: PickupRequest): string { return shortWhen(r.pickupDate, r.period, r.weekdays); }

  private load(): void {
    this.loading.set(true);
    this.api.available(this.material()).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
