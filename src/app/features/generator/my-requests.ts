import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { STATUS_LABEL } from '../../core/labels';
import { PickupRequest, PickupStatus } from '../../core/models';
import { RequestsTableComponent } from '../../shared/requests-table';
import { LoadingComponent } from '../../shared/ui';

@Component({
  selector: 'app-my-requests',
  imports: [FormsModule, RouterLink, RequestsTableComponent, LoadingComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/gerador">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Minhas solicitações</li>
      </ol></nav>

      <p class="eyebrow">Suas Retiradas</p>
      <h1 class="page-title">Minhas solicitações</h1>
      <p class="text-muted-eco small mb-4">Acompanhe o status das suas retiradas.</p>

      <div class="d-flex justify-content-between align-items-center mb-3">
        <select class="form-select filter-select" [ngModel]="status()" (ngModelChange)="filter($event)" aria-label="Filtrar por status">
          <option [ngValue]="null">Status</option>
          @for (s of statuses; track s) { <option [ngValue]="s">{{ statusLabel[s] }}</option> }
        </select>
        <a routerLink="/gerador/nova-solicitacao" class="btn btn-primary btn-sm"><i class="bi bi-plus-lg me-1"></i>Pedir retirada</a>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      @else { <app-requests-table [rows]="rows()" detailBase="/gerador/solicitacoes" [emptyText]="status() ? 'Nenhuma solicitação com esse status.' : 'Você ainda não pediu nenhuma retirada.'" /> }
    </div>
  `,
})
export class MyRequestsComponent {
  private api = inject(ApiService);
  protected readonly statuses = Object.keys(STATUS_LABEL) as PickupStatus[];
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly status = signal<PickupStatus | null>(null);
  protected readonly rows = signal<PickupRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() { this.load(); }

  filter(status: PickupStatus | null): void {
    this.status.set(status);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.myPickups(this.status()).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }
}
