import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { maskPhone } from '../../core/labels';
import { AuthLayoutComponent } from './auth-layout';

@Component({
  selector: 'app-login',
  imports: [AuthLayoutComponent, ReactiveFormsModule, RouterLink],
  template: `
    <app-auth-layout eyebrow="Entre na sua conta" title="Bom te ver de volta." subtitle="Acesse sua área para pedir retiradas ou encontrar coletas perto de você.">
      <h2 class="section-title fs-3 mb-1">Entrar</h2>
      <p class="text-muted-eco small mb-4">Use o telefone e a senha do seu cadastro.</p>

      @if (expired) { <div class="alert alert-warning small py-2">Sua sessão expirou. Entre novamente.</div> }
      @if (confirmed) { <div class="alert alert-success small py-2">Telefone confirmado! Entre com seu telefone e senha.</div> }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="mb-3">
          <label class="small-label" for="phone">Telefone/ WhatsApp</label>
          <input id="phone" class="form-control" formControlName="phone" placeholder="(00) 00000-0000" inputmode="tel"
                 autocomplete="tel" (input)="onPhone($event)" />
        </div>
        <div class="mb-4">
          <label class="small-label" for="password">Senha</label>
          <div class="input-group">
            <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'" formControlName="password"
                   placeholder="Sua senha" autocomplete="current-password" />
            <button class="btn btn-outline-secondary border" type="button" (click)="showPassword.set(!showPassword())"
                    [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'">
              <i class="bi" [class.bi-eye]="!showPassword()" [class.bi-eye-slash]="showPassword()"></i>
            </button>
          </div>
        </div>

        @if (error()) {
          <div class="alert alert-danger small py-2">
            {{ error() }}
            @if (canResume()) { <a routerLink="/cadastro" class="alert-link d-block mt-1">Confirmar meu telefone agora</a> }
          </div>
        }

        <button class="btn btn-primary w-100" type="submit" [disabled]="form.invalid || loading()">
          @if (loading()) { <span class="spinner-border spinner-border-sm me-2"></span> }
          Entrar <i class="bi bi-arrow-right ms-1"></i>
        </button>
      </form>

      <p class="text-center small mt-4 mb-0">Ainda não tem conta? <a routerLink="/cadastro" class="fw-semibold">Criar conta</a></p>
    </app-auth-layout>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly expired = this.query.has('expired');
  protected readonly confirmed = this.query.has('confirmed');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly canResume = signal(false);
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    phone: ['', [Validators.required, Validators.minLength(14)]],
    password: ['', Validators.required],
  });

  onPhone(event: Event): void {
    this.form.controls.phone.setValue(maskPhone((event.target as HTMLInputElement).value));
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    this.canResume.set(false);
    const { phone, password } = this.form.getRawValue();

    this.api.login(phone, password).subscribe({
      next: result => {
        this.auth.signIn(result);
        this.router.navigateByUrl(this.auth.homePath(result.user.role));
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
        // Telefone ainda não confirmado: retoma a etapa 4 se o cadastro foi feito neste navegador.
        const pending = this.auth.pending;
        const digits = phone.replace(/\D/g, '');
        this.canResume.set(err.status === 403 && !!pending && pending.phone.endsWith(digits.slice(-8)));
      },
    });
  }
}
