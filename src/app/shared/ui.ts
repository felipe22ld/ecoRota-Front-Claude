import { Component, computed, input } from '@angular/core';
import { MaterialType, PickupRequest, PickupStatus } from '../core/models';
import { MATERIAL_SHORT, STATUS_LABEL, formatDateTime } from '../core/labels';

@Component({
  selector: 'app-logo',
  template: `<img src="logo.svg" alt="EcoRota" [style.height.px]="height()" />`,
  styles: `:host { display: inline-flex; align-items: center; } img { width: auto; display: block; }`,
})
export class LogoComponent {
  readonly height = input(30);
}

/** Pílula colorida de status ("Aguardando prestador", "Aceito"...). `available` mostra "Disponível". */
@Component({
  selector: 'app-status-badge',
  template: `<span class="status-badge" [class]="'st-' + cssKey()">{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<PickupStatus>();
  readonly available = input(false);
  protected readonly cssKey = computed(() => (this.available() ? 'Available' : this.status()));
  protected readonly label = computed(() => (this.available() ? 'Disponível' : STATUS_LABEL[this.status()]));
}

@Component({
  selector: 'app-material-badge',
  template: `<span class="mat-badge" [class]="'mat-' + material()">{{ label() }}</span>`,
})
export class MaterialBadgeComponent {
  readonly material = input.required<MaterialType>();
  protected readonly label = computed(() => MATERIAL_SHORT[this.material()]);
}

/** Ícone de material (reciclagem) dentro de um quadrado verde-claro. */
@Component({
  selector: 'app-material-icon',
  template: `<span class="icon-tile" [class.lg]="large()"><i class="bi bi-recycle"></i></span>`,
})
export class MaterialIconComponent {
  readonly large = input(false);
}

@Component({
  selector: 'app-loading',
  template: `<div class="text-center py-5 text-muted-eco"><div class="spinner-border spinner-border-sm text-success me-2"></div>{{ text() }}</div>`,
})
export class LoadingComponent {
  readonly text = input('Carregando...');
}

/**
 * Linha do tempo do pedido: Publicado → Aceito → Coleta iniciada → Coletado (com data e hora).
 * Para o prestador que recusou, mostra só "Publicado" e "Você recusou".
 */
@Component({
  selector: 'app-pickup-timeline',
  template: `
    <ol class="timeline">
      @for (s of steps(); track s.label) {
        <li [class.done]="!!s.at" [class.refused]="s.refused">
          <span class="dot"><i class="bi" [class]="s.at ? (s.refused ? 'bi-x' : 'bi-check') : ''"></i></span>
          <span class="small fw-semibold">{{ s.label }}</span>
          <span class="small text-muted-eco">{{ s.at ? formatDateTime(s.at) : 'Pendente' }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    .timeline { list-style: none; margin: 0; padding: 0; display: grid; gap: .55rem; }
    .timeline li { display: grid; grid-template-columns: 1.5rem 1fr auto; align-items: center; gap: .6rem; color: var(--eco-muted); }
    .dot { width: 1.25rem; height: 1.25rem; border-radius: 50%; border: 1.5px solid var(--eco-border); display: inline-flex;
      align-items: center; justify-content: center; font-size: .8rem; }
    li.done { color: inherit; }
    li.done .dot { background: var(--eco-green-dark); border-color: var(--eco-green-dark); color: #fff; }
    li.refused .dot { background: var(--eco-red); border-color: var(--eco-red); }
  `,
})
export class PickupTimelineComponent {
  readonly request = input.required<PickupRequest>();
  protected readonly formatDateTime = formatDateTime;
  protected readonly steps = computed(() => {
    const r = this.request();
    if (r.status === 'Refused') {
      return [
        { label: 'Publicado', at: r.createdAt, refused: false },
        { label: 'Você recusou', at: r.refusedAt, refused: true },
      ];
    }
    return [
      { label: 'Publicado', at: r.createdAt, refused: false },
      { label: 'Aceito pelo prestador', at: r.acceptedAt, refused: false },
      { label: 'Coleta iniciada', at: r.collectingAt, refused: false },
      { label: 'Coletado', at: r.completedAt, refused: false },
    ];
  });
}
