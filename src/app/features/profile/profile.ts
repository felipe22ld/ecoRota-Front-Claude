import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { API_FEATURES, ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { MATERIALS, MATERIAL_SHORT, ROLE_LABEL, formatPhone } from '../../core/labels';
import { MaterialType, UserProfile } from '../../core/models';
import { AddressFieldsComponent, addressValue, buildAddressGroup } from '../../shared/address-fields';
import { LoadingComponent } from '../../shared/ui';

/** "Meu perfil" dos dois perfis: dados pessoais + endereço (Gerador) ou região/materiais (Prestador). */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink, AddressFieldsComponent, LoadingComponent],
  template: `
    <div class="page-container">
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a [routerLink]="home()">Home</a></li>
        <li class="breadcrumb-item active fw-semibold">Meu perfil</li>
      </ol></nav>

      @if (!user()) { <app-loading /> }
      @else {
        <div class="row g-4">
          <div class="col-lg-3">
            <div class="eco-card p-4 text-center side-card">
              <span class="icon-tile lg mx-auto mb-3" style="width: 4.5rem; height: 4.5rem; font-size: 2rem"><i class="bi bi-person"></i></span>
              <div class="fs-5">{{ user()!.name }}</div>
              <div class="text-muted-eco small mb-4">{{ roleLabel() }}</div>
              <a class="side-link" [routerLink]="listLink()">{{ listLabel() }} <i class="bi bi-arrow-right"></i></a>
              <button type="button" class="side-link text-danger border-0 bg-transparent w-100 text-start" (click)="logout()">Sair</button>
            </div>
          </div>

          <form class="col-lg-7 d-grid gap-4" [formGroup]="personal" (ngSubmit)="save()" novalidate>
            <section class="eco-card p-4">
              <h2 class="section-title">Dados pessoais</h2>
              <p class="text-muted-eco small mb-3">Informações usadas para identificar e contatar você.</p>
              <div class="row g-3">
                <div class="col-sm-7">
                  <label class="small-label" for="pname">Nome</label>
                  <input id="pname" class="form-control" formControlName="name" />
                </div>
                <div class="col-sm-5">
                  <label class="small-label" for="pphone">Telefone</label>
                  <input id="pphone" class="form-control" [value]="phone()" disabled />
                </div>
                <div class="col-12">
                  <label class="small-label" for="pemail">E-mail</label>
                  <input id="pemail" class="form-control" type="email" formControlName="email" placeholder="email@email.com" />
                </div>
                <div class="col-12 small text-muted-eco"><i class="bi bi-info-circle me-1"></i>O telefone não pode ser alterado por aqui, pois é usado para entrar na conta.</div>
              </div>
            </section>

            @if (isCollector()) {
              <section class="eco-card p-4" [formGroup]="area">
                <h2 class="section-title">Região de atuação</h2>
                <p class="text-muted-eco small mb-3">Defina onde você deseja encontrar pedidos.</p>
                <div class="mb-3">
                  <label class="small-label" for="acity">Cidade</label>
                  <input id="acity" class="form-control" formControlName="city" placeholder="Cidade" />
                </div>
                <label class="small-label" for="ahood">Bairro de atuação</label>
                <input id="ahood" class="form-control" formControlName="neighborhood" placeholder="Bairro" />
              </section>
              <section class="eco-card p-4">
                <h2 class="section-title">Materiais que recolhe</h2>
                <p class="text-muted-eco small mb-3">Selecione todos os materiais que você aceita.</p>
                <div class="d-flex flex-wrap gap-2">
                  @for (m of materials; track m) {
                    <button type="button" class="chip" [class.active]="selected().includes(m)" (click)="toggle(m)">{{ materialShort[m] }}</button>
                  }
                </div>
                @if (selected().includes('Other')) {
                  <div class="mt-3">
                    <label class="small-label" for="pother">Quais outros materiais?</label>
                    <input id="pother" class="form-control" [formControl]="otherMaterials" placeholder="Ex.: óleo de cozinha, isopor" />
                  </div>
                }
              </section>
            } @else {
              <section class="eco-card p-4">
                <h2 class="section-title">Endereço principal</h2>
                <p class="text-muted-eco small mb-3">Este endereço será usado como padrão nas solicitações.</p>
                <app-address-fields [group]="address" />
              </section>
            }

            @if (!canEdit) {
              <div class="alert alert-light border small py-2 mb-0"><i class="bi bi-info-circle me-1"></i>A edição do perfil ainda não está disponível no backend.</div>
            }
            @if (error()) { <div class="alert alert-danger small py-2 mb-0">{{ error() }}</div> }
            @if (saved()) { <div class="alert alert-success small py-2 mb-0"><i class="bi bi-check-circle me-1"></i>Perfil atualizado.</div> }

            @if (canEdit) {
              <button class="btn btn-primary w-100" type="submit" [disabled]="!canSave() || saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Salvar alterações
              </button>
            }
          </form>
        </div>
      }
    </div>
  `,
  styles: `
    .side-link { display: flex; justify-content: space-between; align-items: center; padding: .7rem 0; font-size: .82rem; font-weight: 600;
      color: var(--eco-green-dark); text-decoration: none; border-bottom: 1px solid var(--eco-border) !important; }
    .side-link:last-child { border-bottom: 0 !important; }
  `,
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly materials = MATERIALS;
  protected readonly canEdit = API_FEATURES.profileEdit;
  protected readonly materialShort = MATERIAL_SHORT;
  protected readonly user = signal<UserProfile | null>(null);
  protected readonly isCollector = computed(() => this.user()?.role === 'Collector');
  protected readonly roleLabel = computed(() => (this.user() ? ROLE_LABEL[this.user()!.role] : ''));
  protected readonly phone = computed(() => formatPhone(this.user()?.phone));
  protected readonly home = computed(() => this.auth.homePath());
  protected readonly listLink = computed(() => (this.isCollector() ? '/prestador/coletas' : '/gerador/solicitacoes'));
  protected readonly listLabel = computed(() => (this.isCollector() ? 'Minhas coletas' : 'Minhas solicitações'));

  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selected = signal<MaterialType[]>([]);

  protected personal = this.fb.nonNullable.group({ name: ['', [Validators.required, Validators.minLength(3)]], email: ['', [Validators.required, Validators.email]] });
  protected otherMaterials = new FormControl('', { nonNullable: true });
  protected address: FormGroup = buildAddressGroup(this.fb);
  protected area = this.fb.nonNullable.group({ city: ['', Validators.required], neighborhood: ['', Validators.required] });

  constructor() {
    this.api.me().subscribe({
      next: u => this.fill(u),
      error: err => this.error.set(errorMessage(err)),
    });
  }

  private fill(u: UserProfile): void {
    this.auth.setUser(u);
    this.personal.reset({ name: u.name, email: u.email ?? '' });
    this.address = buildAddressGroup(this.fb, u.address);
    this.area.reset({ city: u.serviceArea?.city ?? '', neighborhood: u.serviceArea?.neighborhood ?? '' });
    this.selected.set([...(u.serviceArea?.materials ?? [])]);
    this.otherMaterials.reset(u.serviceArea?.otherMaterials ?? '');
    if (!this.canEdit) { this.personal.disable(); this.address.disable(); this.area.disable(); this.otherMaterials.disable(); }
    this.user.set(u);
  }

  toggle(m: MaterialType): void {
    if (!this.canEdit) return;
    this.selected.update(list => (list.includes(m) ? list.filter(x => x !== m) : [...list, m]));
  }

  canSave(): boolean {
    if (this.personal.invalid) return false;
    if (!this.isCollector()) return this.address.valid;
    const needsOther = this.selected().includes('Other') && !this.otherMaterials.value.trim();
    return this.area.valid && this.selected().length > 0 && !needsOther;
  }

  save(): void {
    if (!this.canSave()) { this.address.markAllAsTouched(); return; }
    const p = this.personal.getRawValue();
    this.saving.set(true);
    this.saved.set(false);
    this.error.set(null);
    this.api.updateMe({
      name: p.name.trim(),
      email: p.email.trim() || null,
      address: this.isCollector() ? null : addressValue(this.address),
      serviceArea: this.isCollector()
        ? {
            city: this.area.getRawValue().city.trim(),
            neighborhood: this.area.getRawValue().neighborhood.trim(),
            materials: this.selected(),
            otherMaterials: this.selected().includes('Other') ? this.otherMaterials.value.trim() : null,
          }
        : null,
    }).subscribe({
      next: u => { this.fill(u); this.saving.set(false); this.saved.set(true); },
      error: err => { this.saving.set(false); this.error.set(errorMessage(err)); },
    });
  }

  logout(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/login');
  }
}
