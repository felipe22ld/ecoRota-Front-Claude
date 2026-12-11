import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { API_FEATURES, ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { MATERIAL_LABEL, materialsText, PICKUP_TYPE_LABEL, VOLUME_LABEL, formatDateTime, formatPhone, longWhen } from '../../core/labels';
import { PickupRequest } from '../../core/models';
import { photoLoader } from '../../core/photo-loader';
import { LoadingComponent, PickupTimelineComponent, StatusBadgeComponent } from '../../shared/ui';

/** Detalhes do pedido para o Prestador: aceitar → "Esta coleta agora é sua" → Coletando → Coletado, ou recusar. */
@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, LoadingComponent, StatusBadgeComponent, PickupTimelineComponent],
  templateUrl: './order-detail.html',
  styles: `
    .detail-list { border: 1px solid var(--eco-border); border-radius: .75rem; overflow: hidden;
      > div { padding: .8rem 1rem; border-bottom: 1px solid var(--eco-border); } > div:last-child { border-bottom: 0; } }
    .photo { width: 100%; height: 100%; min-height: 260px; max-height: 520px; object-fit: cover; border-radius: .75rem; }
    .no-photo { min-height: 260px; border-radius: .75rem; background: var(--eco-bg); display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--eco-muted);
      i { font-size: 2rem; } }
  `,
})
export class OrderDetailComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  readonly id = input.required<string>();

  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected readonly volumeLabel = VOLUME_LABEL;
  protected readonly typeLabel = PICKUP_TYPE_LABEL;
  protected readonly longWhen = longWhen;
  protected readonly formatPhone = formatPhone;
  protected readonly formatDateTime = formatDateTime;
  protected readonly canUpdateProgress = API_FEATURES.pickupProgress;

  protected readonly req = signal<PickupRequest | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Mostra a tela de confirmação logo após o aceite. */
  protected readonly justAccepted = signal(false);

  protected readonly isMine = computed(() => this.req()?.collector?.id === this.auth.user()?.id);
  protected readonly isAvailable = computed(() => this.req()?.status === 'AwaitingCollector');
  protected readonly isRefused = computed(() => this.req()?.status === 'Refused');
  protected readonly refusing = signal(false);
  protected readonly photo = photoLoader();

  ngOnInit(): void {
    this.api.pickup(this.id()).subscribe({
      next: r => { this.req.set(r); this.loading.set(false); this.photo.load(r); },
      error: err => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }

  accept(): void {
    this.run(this.api.accept(this.id()), () => { this.justAccepted.set(true); window.scrollTo({ top: 0 }); });
  }
  refuse(): void {
    this.refusing.set(true);
    this.run(this.api.refuse(this.id()), () => this.refusing.set(false), () => this.refusing.set(false));
  }
  start(): void { this.run(this.api.startCollecting(this.id())); }
  complete(): void { this.run(this.api.complete(this.id())); }

  private run(call: Observable<PickupRequest>, after?: () => void, onError?: () => void): void {
    this.busy.set(true);
    this.error.set(null);
    call.subscribe({
      next: r => { this.req.set(r); this.busy.set(false); after?.(); },
      error: err => { this.error.set(errorMessage(err)); this.busy.set(false); onError?.(); },
    });
  }
}
