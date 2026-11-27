import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { STATUS_LABEL } from '../../core/labels';
import { PickupRequest, PickupStatus } from '../../core/models';
import { RequestsTableComponent } from '../../shared/requests-table';
import { LoadingComponent } from '../../shared/ui';

@Component({
  selector: 'app-collections',
  imports: [FormsModule, RouterLink, RequestsTableComponent, LoadingComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/prestador">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Minhas coletas</li>
      </ol></nav>

      <p class="eyebrow">Suas coletas</p>
      <h1 class="page-title">Minhas coletas</h1>
      <p class="text-muted-eco small mb-4">Pedidos que você aceitou e o andamento de cada um.</p>

      <div class="mb-3">
        <select class="form-select filter-select" [ngModel]="status()" (ngModelChange)="filter($event)" aria-label="Filtrar por status">
          <option [ngValue]="null">Status</option>
          @for (s of statuses; track s) { <option [ngValue]="s">{{ statusLabel[s] }}</option> }
        </select>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else { <app-requests-table [rows]="rows()" detailBase="/prestador/pedidos" personLabel="Solicitante" emptyText="Você ainda não aceitou nenhum pedido." /> }
    </div>
  `,
})
export class CollectionsComponent {
  private api = inject(ApiService);
  protected readonly statuses: PickupStatus[] = ['Accepted', 'Collecting', 'Collected'];
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly status = signal<PickupStatus | null>(null);
  protected readonly rows = signal<PickupRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() { this.load(); }

  filter(s: PickupStatus | null): void { this.status.set(s); this.load(); }

  private load(): void {
    this.loading.set(true);
    this.api.collections(this.status()).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
