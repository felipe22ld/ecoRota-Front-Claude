import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MATERIAL_LABEL, materialsText, shortWhen } from '../core/labels';
import { PickupRequest } from '../core/models';
import { MaterialIconComponent, StatusBadgeComponent } from './ui';

/** Tabela "Material · Prestador/Solicitante · Data/Período · Status · Ver detalhes". */
@Component({
  selector: 'app-requests-table',
  imports: [RouterLink, StatusBadgeComponent, MaterialIconComponent],
  template: `
    <div class="eco-table-wrap">
      <div class="table-responsive">
        <table class="table eco-table">
          <thead>
            <tr>
              <th>Material</th>
              <th>{{ personLabel() }}</th>
              <th>Data/ Período</th>
              <th>Status</th>
              <th class="text-end"><span class="visually-hidden">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.id) {
              <tr>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <app-material-icon />
                    <span class="fw-semibold">{{ materialsText(r.materials, r.otherMaterials) }}</span>
                  </div>
                </td>
                <td>{{ personLabel() === 'Prestador' ? (r.collector?.name ?? '--') : r.requesterName }}</td>
                <td>{{ when(r) }}</td>
                <td><app-status-badge [status]="r.status" /></td>
                <td class="text-end"><a class="link-action" [routerLink]="[detailBase(), r.id]">Ver detalhes <i class="bi bi-arrow-right ms-1"></i></a></td>
              </tr>
            } @empty {
              <tr><td colspan="5"><div class="empty-state"><i class="bi bi-inbox"></i>{{ emptyText() }}</div></td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class RequestsTableComponent {
  readonly rows = input.required<PickupRequest[]>();
  readonly detailBase = input.required<string>();
  readonly personLabel = input<'Prestador' | 'Solicitante'>('Prestador');
  readonly emptyText = input('Nenhuma solicitação por aqui ainda.');

  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected when(r: PickupRequest): string { return shortWhen(r.pickupDate, r.period, r.weekdays); }
}
