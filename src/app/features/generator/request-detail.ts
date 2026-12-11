import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_FEATURES, ApiService, errorMessage } from '../../core/api.service';
import { MATERIAL_LABEL, materialsText, PICKUP_TYPE_LABEL, VOLUME_LABEL, formatPhone, longWhen } from '../../core/labels';
import { PickupRequest } from '../../core/models';
import { photoLoader } from '../../core/photo-loader';
import { LoadingComponent, StatusBadgeComponent, PickupTimelineComponent } from '../../shared/ui';

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, StatusBadgeComponent, LoadingComponent, PickupTimelineComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a routerLink="/gerador">Home</a></li>
        <li class="breadcrumb-item"><a routerLink="/gerador/solicitacoes">Minhas solicitações</a></li>
        <li class="breadcrumb-item active fw-semibold">Detalhes da solicitação</li>
      </ol></nav>

      @if (loading()) { <app-loading /> }
      @else if (req(); as r) {
        <div class="eco-panel mx-auto" style="max-width: 820px">
          <p class="eyebrow">Acompanhamento</p>
          <h1 class="page-title">{{ materialsText(r.materials, r.otherMaterials) }}</h1>
          <p class="text-muted-eco small mb-3">Veja as informações e o andamento desta solicitação.</p>
          <app-status-badge [status]="r.status" />

          <div class="row g-4 mt-1">
            <div [class]="r.hasPhoto ? 'col-md-7' : 'col-12'">
              <div class="info-grid">
                <div><span class="info-label"><i class="bi bi-house"></i> Local</span><span class="info-value">{{ r.address.fullAddress }}</span></div>
                <div>
                  <span class="info-label"><i class="bi bi-person"></i> Prestador</span>
                  @if (r.collector; as c) {
                    <span class="info-value d-block">{{ c.name }}@if (c.phone) { · {{ formatPhone(c.phone) }} }</span>
                    @if (c.whatsAppUrl) {
                      <a class="link-action d-inline-block mt-1" [href]="c.whatsAppUrl" target="_blank" rel="noopener"><i class="bi bi-whatsapp me-1"></i>Falar pelo WhatsApp</a>
                    }
                  } @else { <span class="info-value">--</span> }
                </div>
                <div><span class="info-label"><i class="bi bi-box-seam"></i> Volume</span><span class="info-value">{{ volumeLabel[r.volume] }}</span></div>
                <div><span class="info-label"><i class="bi bi-truck"></i> Retirada</span><span class="info-value">{{ typeLabel[r.pickupType] }} • {{ longWhen(r.pickupDate, r.period, r.weekdays) }}</span></div>
              </div>
              @if (r.notes) {
                <div class="mt-3 small"><span class="fw-semibold">Observações:</span> {{ r.notes }}</div>
              }
              <div class="mt-4">
                <div class="fw-semibold small mb-2"><i class="bi bi-signpost-split text-success me-2"></i>Andamento</div>
                <app-pickup-timeline [request]="r" />
              </div>
            </div>
            @if (r.hasPhoto) {
              <div class="col-md-5">
                @if (photo.url(); as url) {
                  <img [src]="url" alt="Foto dos materiais" class="img-fluid rounded-3 w-100" style="max-height: 320px; object-fit: cover" />
                } @else {
                  <div class="d-flex flex-column align-items-center justify-content-center rounded-3 text-muted-eco small" style="min-height: 200px; background: var(--eco-bg)">
                    <i class="bi bi-image fs-3"></i>
                    <span class="mt-2">{{ photo.failed() ? 'Não foi possível carregar a foto' : 'Carregando foto…' }}</span>
                  </div>
                }
              </div>
            }
          </div>

          @if (error()) { <div class="alert alert-danger small py-2 mt-3 mb-0">{{ error() }}</div> }

          @if (canCancel()) {
            <div class="d-flex justify-content-end mt-4">
              @if (!confirming()) {
                <button class="btn btn-outline-danger btn-sm" type="button" (click)="confirming.set(true)">Cancelar solicitação</button>
              } @else {
                <div class="d-flex align-items-center gap-2 small">
                  <span>Cancelar este pedido?</span>
                  <button class="btn btn-danger btn-sm" type="button" [disabled]="busy()" (click)="cancel()">Sim, cancelar</button>
                  <button class="btn btn-outline-secondary btn-sm" type="button" (click)="confirming.set(false)">Não</button>
                </div>
              }
            </div>
          }
        </div>
      } @else { <div class="alert alert-danger">{{ error() }}</div> }
    </div>
  `,
})
export class RequestDetailComponent {
  private api = inject(ApiService);
  readonly id = input.required<string>();

  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected readonly volumeLabel = VOLUME_LABEL;
  protected readonly typeLabel = PICKUP_TYPE_LABEL;
  protected readonly longWhen = longWhen;
  protected readonly formatPhone = formatPhone;

  protected readonly req = signal<PickupRequest | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly confirming = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly photo = photoLoader();

  ngOnInit(): void {
    this.api.pickup(this.id()).subscribe({
      next: r => { this.req.set(r); this.loading.set(false); this.photo.load(r); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }

  canCancel(): boolean {
    if (!API_FEATURES.cancelPickup) return false;
    const s = this.req()?.status;
    return s === 'AwaitingCollector' || s === 'Accepted';
  }

  cancel(): void {
    this.busy.set(true);
    this.api.cancelPickup(this.id()).subscribe({
      next: r => { this.req.set(r); this.busy.set(false); this.confirming.set(false); },
      error: err => { this.error.set(errorMessage(err)); this.busy.set(false); },
    });
  }
}
