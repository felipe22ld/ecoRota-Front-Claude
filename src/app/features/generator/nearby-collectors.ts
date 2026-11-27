import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { MATERIALS, MATERIAL_SHORT } from '../../core/labels';
import { MaterialType, NearbyCollector } from '../../core/models';
import { LoadingComponent, MaterialBadgeComponent } from '../../shared/ui';

@Component({
  selector: 'app-nearby-collectors',
  imports: [FormsModule, RouterLink, LoadingComponent, MaterialBadgeComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/gerador">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Prestadores próximos</li>
      </ol></nav>

      <p class="eyebrow">Perto de você</p>
      <h1 class="page-title">Prestadores próximos</h1>
      <p class="text-muted-eco small mb-4">Explore quem recolhe na sua região e filtre pelo material.</p>

      <div class="d-flex justify-content-between align-items-center mb-3">
        <select class="form-select filter-select" [ngModel]="material()" (ngModelChange)="filter($event)" aria-label="Tipo de material">
          <option [ngValue]="null">Tipo de material</option>
          @for (m of materials; track m) { <option [ngValue]="m">{{ materialShort[m] }}</option> }
        </select>
        <span class="small fw-semibold text-muted-eco">{{ rows().length }} {{ rows().length === 1 ? 'prestador encontrado' : 'prestadores encontrados' }}</span>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else {
        <div class="d-grid gap-3">
          @for (c of rows(); track c.id) {
            <div class="eco-card p-3 d-flex flex-wrap align-items-center gap-3">
              <span class="icon-tile lg" style="background: var(--eco-bg); color: var(--eco-muted)"><i class="bi bi-person"></i></span>
              <div class="flex-grow-1">
                <div class="fw-semibold">{{ c.name }}</div>
                <div class="small text-muted-eco mb-2"><i class="bi bi-geo-alt text-success me-1"></i>{{ c.neighborhood }}, {{ c.city }}
                  @if (c.sameNeighborhood) { <span class="ms-1">• mesmo bairro</span> }
                </div>
                <div class="d-flex flex-wrap gap-1">
                  @for (m of c.materials; track m) { <app-material-badge [material]="m" /> }
                </div>
              </div>
              <a class="btn btn-primary btn-sm" [href]="c.whatsAppUrl" target="_blank" rel="noopener">Entrar em Contato</a>
            </div>
          } @empty {
            <div class="eco-card empty-state"><i class="bi bi-people"></i>Nenhum prestador atende a sua cidade ainda.</div>
          }
        </div>
      }
    </div>
  `,
})
export class NearbyCollectorsComponent {
  private api = inject(ApiService);
  protected readonly materials = MATERIALS;
  protected readonly materialShort = MATERIAL_SHORT;
  protected readonly material = signal<MaterialType | null>(null);
  protected readonly rows = signal<NearbyCollector[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() { this.load(); }

  filter(m: MaterialType | null): void { this.material.set(m); this.load(); }

  private load(): void {
    this.loading.set(true);
    this.api.nearbyCollectors(this.material()).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
