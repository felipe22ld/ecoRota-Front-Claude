import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService, PendingVerification } from '../../core/auth.service';
import { MATERIALS, MATERIAL_SHORT, formatPhone, maskPhone } from '../../core/labels';
import { MaterialType, UserRole } from '../../core/models';
import { AddressFieldsComponent, addressValue, buildAddressGroup } from '../../shared/address-fields';
import { AuthLayoutComponent } from './auth-layout';

type Step = 1 | 2 | 3 | 4 | 5;

const STEP_LABEL: Record<Step, string> = {
  1: 'Escolher Perfil', 2: 'Dados Básicos', 3: 'Dados do Perfil', 4: 'Confirmar Telefone', 5: '',
};

/** Cadastro em 4 etapas (Figma): perfil → dados básicos → endereço/região → confirmação do telefone por SMS. */
@Component({
  selector: 'app-register',
  imports: [AuthLayoutComponent, ReactiveFormsModule, RouterLink, AddressFieldsComponent],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly materials = MATERIALS;
  protected readonly materialShort = MATERIAL_SHORT;
  protected readonly formatPhone = formatPhone;

  protected readonly step = signal<Step>(1);
  protected readonly stepLabel = computed(() => STEP_LABEL[this.step()]);
  protected readonly role = signal<UserRole | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  // Etapa 2
  protected readonly basic = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(14)]],
    // Regras da API: 8+ caracteres com maiúscula, minúscula e número; o Identity também exige um símbolo.
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/)]],
    email: ['', Validators.email], // opcional na API
  });

  // Etapa 3 — Gerador
  protected readonly address = buildAddressGroup(this.fb);
  // Etapa 3 — Prestador
  protected readonly area = this.fb.nonNullable.group({
    city: ['', Validators.required],
    neighborhood: ['', Validators.required],
  });
  protected readonly selectedMaterials = signal<MaterialType[]>([]);
  protected readonly otherMaterials = this.fb.nonNullable.control('');

  // Etapa 4
  protected readonly pending = signal<PendingVerification | null>(null);
  protected readonly code = this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^\d{6}$/)]);
  protected readonly info = signal<string | null>(null);
  protected readonly resending = signal(false);

  ngOnInit(): void {
    // Retoma a confirmação de um cadastro já criado neste navegador.
    const pending = this.auth.pending;
    if (pending?.phone) this.enterVerification(pending);
    else if (pending) this.auth.clearPending();
  }

  // ----- Navegação entre etapas -----
  chooseRole(role: UserRole): void {
    this.role.set(role);
  }

  next(): void {
    this.error.set(null);
    if (this.step() === 1 && this.role()) this.step.set(2);
    else if (this.step() === 2) {
      if (this.basic.invalid) { this.basic.markAllAsTouched(); return; }
      this.step.set(3);
    }
  }

  back(): void {
    this.error.set(null);
    if (this.step() === 2 || this.step() === 3) this.step.set((this.step() - 1) as Step);
  }

  invalid(name: keyof typeof this.basic.controls): boolean {
    const c = this.basic.controls[name];
    return c.invalid && c.touched;
  }

  onPhone(event: Event): void {
    this.basic.controls.phone.setValue(maskPhone((event.target as HTMLInputElement).value));
  }

  toggleMaterial(m: MaterialType): void {
    this.selectedMaterials.update(list => (list.includes(m) ? list.filter(x => x !== m) : [...list, m]));
  }

  get step3Valid(): boolean {
    return this.role() === 'Generator'
      ? this.address.valid
      : this.area.valid && this.selectedMaterials().length > 0
        && (!this.selectedMaterials().includes('Other') || !!this.otherMaterials.value.trim());
  }

  // ----- Etapa 3 → cria a conta -----
  submitProfile(): void {
    if (!this.step3Valid) { this.address.markAllAsTouched(); this.area.markAllAsTouched(); return; }
    const b = this.basic.getRawValue();
    const role = this.role()!;
    this.loading.set(true);
    this.error.set(null);

    this.api.register({
      role,
      name: b.name.trim(),
      phone: b.phone,
      password: b.password,
      email: b.email.trim() || null,
      address: role === 'Generator' ? addressValue(this.address) : null,
      serviceArea: role === 'Collector'
        ? { city: this.area.value.city!.trim(), neighborhood: this.area.value.neighborhood!.trim(), materials: this.selectedMaterials() }
        : null,
      otherMaterials: this.otherMaterials.value,
    }).subscribe({
      next: res => {
        this.loading.set(false);
        const pending: PendingVerification = { userId: res.userId, email: res.email, phone: res.phone, role };
        this.auth.savePending(pending);
        this.enterVerification(pending);
        if (!res.codeSent) this.error.set('Não conseguimos enviar o SMS agora. Toque em "Reenviar código".');
      },
      error: err => { this.loading.set(false); this.error.set(errorMessage(err)); },
    });
  }

  // ----- Etapa 4: confirmação pelo código do SMS -----
  private enterVerification(pending: PendingVerification): void {
    this.pending.set(pending);
    this.role.set(pending.role);
    this.step.set(4);
  }

  onCode(event: Event): void {
    this.code.setValue((event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 6));
  }

  /** Confirma o telefone e, se a senha ainda está nesta tela, já entra na conta. */
  confirm(): void {
    const p = this.pending();
    if (!p || this.code.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.confirmPhone(p.phone, this.code.value).subscribe({
      next: () => {
        this.auth.clearPending();
        const password = this.basic.controls.password.value;
        if (!password) {
          // Cadastro retomado de outra visita: a senha não fica salva, então vai para o login.
          this.router.navigate(['/login'], { queryParams: { confirmed: 1 } });
          return;
        }
        this.api.login(p.phone, password).subscribe({
          next: result => {
            this.loading.set(false);
            this.auth.signIn(result);
            // A API não devolve endereço/região no login: guarda o que foi informado no cadastro.
            this.auth.setUser({
              ...result.user,
              serviceArea: p.role === 'Collector'
                ? { city: this.area.getRawValue().city.trim(), neighborhood: this.area.getRawValue().neighborhood.trim(), materials: this.selectedMaterials() }
                : null,
            });
            this.step.set(5);
          },
          error: () => this.router.navigate(['/login'], { queryParams: { confirmed: 1 } }),
        });
      },
      error: err => { this.loading.set(false); this.error.set(errorMessage(err)); },
    });
  }

  /** Pede um código novo (o anterior expira em 120 s). */
  resend(): void {
    const p = this.pending();
    if (!p || this.resending()) return;
    this.resending.set(true);
    this.error.set(null);
    this.info.set(null);
    this.api.resendCode(p.phone).subscribe({
      next: () => { this.resending.set(false); this.code.reset(); this.info.set('Enviamos um novo código por SMS.'); },
      error: err => { this.resending.set(false); this.error.set(errorMessage(err)); },
    });
  }

  restart(): void {
    this.auth.clearPending();
    this.pending.set(null);
    this.role.set(null);
    this.basic.reset();
    this.code.reset();
    this.otherMaterials.reset();
    this.step.set(1);
  }

  goHome(): void {
    this.router.navigateByUrl(this.auth.homePath());
  }
}
