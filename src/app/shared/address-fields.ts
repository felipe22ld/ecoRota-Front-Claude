import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AddressDto, AddressInput, LocationType } from '../core/models';
import { maskCep } from '../core/labels';

/** Cria o grupo de formulário do endereço (cadastro e perfil usam o mesmo). */
export function buildAddressGroup(fb: FormBuilder, value?: AddressDto | null): FormGroup {
  return fb.nonNullable.group({
    locationType: [value?.locationType ?? ('Home' as LocationType)],
    establishmentName: [value?.establishmentName ?? ''],
    zipCode: [value?.zipCode ? maskCep(value.zipCode) : '', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
    street: [value?.street ?? '', Validators.required],
    number: [value?.number ?? '', Validators.required],
    complement: [value?.complement ?? ''],
    neighborhood: [value?.neighborhood ?? '', Validators.required],
    city: [value?.city ?? '', Validators.required],
  });
}

export function addressValue(group: FormGroup): AddressInput {
  const v = group.getRawValue();
  return {
    locationType: v.locationType,
    establishmentName: v.locationType === 'Business' ? v.establishmentName || null : null,
    zipCode: v.zipCode.replace(/\D/g, ''),
    street: v.street.trim(),
    number: v.number.trim(),
    complement: v.complement?.trim() || null,
    neighborhood: v.neighborhood.trim(),
    city: v.city.trim(),
  };
}

@Component({
  selector: 'app-address-fields',
  imports: [ReactiveFormsModule],
  template: `
    <div [formGroup]="group()">
      <label class="small-label">Tipo de local</label>
      <div class="segmented mb-3">
        <button type="button" [class.active]="group().value.locationType === 'Home'" (click)="setType('Home')">Casa</button>
        <button type="button" [class.active]="group().value.locationType === 'Business'" (click)="setType('Business')">Comércio</button>
      </div>

      @if (group().value.locationType === 'Business') {
        <div class="mb-3">
          <label class="small-label" for="est">Nome do estabelecimento</label>
          <input id="est" class="form-control" formControlName="establishmentName" placeholder="Ex.: Padaria Central" />
        </div>
      }

      <div class="row g-3">
        <div class="col-sm-4">
          <label class="small-label" for="cep">CEP</label>
          <input id="cep" class="form-control" formControlName="zipCode" placeholder="00000-000" inputmode="numeric"
                 (input)="onCep($event)" [class.is-invalid]="invalid('zipCode')" />
          @if (cepState() === 'loading') { <div class="form-text">Buscando endereço...</div> }
          @if (cepState() === 'notfound') { <div class="form-text text-danger">CEP não encontrado. Preencha manualmente.</div> }
        </div>
        <div class="col-sm-8">
          <label class="small-label" for="street">Rua/ Endereço</label>
          <input id="street" class="form-control" formControlName="street" placeholder="Nome da rua ou avenida" [class.is-invalid]="invalid('street')" />
        </div>
        <div class="col-sm-4">
          <label class="small-label" for="number">Número</label>
          <input id="number" class="form-control" formControlName="number" placeholder="123" [class.is-invalid]="invalid('number')" />
        </div>
        <div class="col-sm-8">
          <label class="small-label" for="compl">Complemento</label>
          <input id="compl" class="form-control" formControlName="complement" placeholder="Apto, bloco ou referência" />
          <div class="form-text">Opcional</div>
        </div>
        <div class="col-sm-4">
          <label class="small-label" for="bairro">Bairro</label>
          <input id="bairro" class="form-control" formControlName="neighborhood" placeholder="Seu bairro" [class.is-invalid]="invalid('neighborhood')" />
        </div>
        <div class="col-sm-8">
          <label class="small-label" for="city">Cidade</label>
          <input id="city" class="form-control" formControlName="city" placeholder="Sua cidade" [class.is-invalid]="invalid('city')" />
        </div>
      </div>
    </div>
  `,
})
export class AddressFieldsComponent {
  readonly group = input.required<FormGroup>();
  protected readonly cepState = signal<'idle' | 'loading' | 'notfound'>('idle');

  setType(type: LocationType): void {
    this.group().controls['locationType'].setValue(type);
    this.group().markAsDirty();
  }

  invalid(name: string): boolean {
    const c = this.group().controls[name];
    return c.invalid && c.touched;
  }

  /** Aplica a máscara e, com 8 dígitos, completa rua/bairro/cidade pelo ViaCEP (serviço público gratuito). */
  async onCep(event: Event): Promise<void> {
    const el = event.target as HTMLInputElement;
    const masked = maskCep(el.value);
    this.group().controls['zipCode'].setValue(masked, { emitEvent: false });
    const digits = masked.replace(/\D/g, '');
    if (digits.length !== 8) { this.cepState.set('idle'); return; }

    this.cepState.set('loading');
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (!res.ok || data.erro) { this.cepState.set('notfound'); return; }
      const c = this.group().controls;
      if (data.logradouro) c['street'].setValue(data.logradouro);
      if (data.bairro) c['neighborhood'].setValue(data.bairro);
      if (data.localidade) c['city'].setValue(data.localidade);
      this.cepState.set('idle');
    } catch {
      this.cepState.set('notfound');
    }
  }
}
