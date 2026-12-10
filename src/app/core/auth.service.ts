import { Injectable, computed, signal } from '@angular/core';
import { AuthResult, UserProfile, UserRole } from './models';

const TOKEN_KEY = 'ecorota.token';
const USER_KEY = 'ecorota.user';
const EXPIRES_KEY = 'ecorota.expires';
const PENDING_KEY = 'ecorota.pendingVerification';

/**
 * Cadastro criado mas com telefone ainda não confirmado (permite retomar a etapa 4).
 * A API confirma pelo telefone + código do SMS. A senha nunca é salva aqui.
 */
export interface PendingVerification { userId: string; email: string | null; phone: string; role: UserRole; }

function read<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<UserProfile | null>(this.restoreUser());
  private _token: string | null = this.restoreToken();

  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly role = computed(() => this._user()?.role ?? null);

  get token(): string | null { return this._token; }

  homePath(role: UserRole | null = this.role()): string {
    return role === 'Collector' ? '/prestador' : role === 'Generator' ? '/gerador' : '/login';
  }

  signIn(result: AuthResult): void {
    this._token = result.token;
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(EXPIRES_KEY, result.expiresAt);
    this.setUser(result.user);
    this.clearPending();
  }

  setUser(user: UserProfile): void {
    this._user.set(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  signOut(): void {
    this._token = null;
    this._user.set(null);
    [TOKEN_KEY, USER_KEY, EXPIRES_KEY].forEach(k => localStorage.removeItem(k));
  }

  // ----- Verificação pendente -----
  get pending(): PendingVerification | null { return read<PendingVerification>(localStorage, PENDING_KEY); }
  savePending(p: PendingVerification): void { localStorage.setItem(PENDING_KEY, JSON.stringify(p)); }
  clearPending(): void { localStorage.removeItem(PENDING_KEY); }

  private restoreToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const expires = localStorage.getItem(EXPIRES_KEY);
    if (!token || (expires && new Date(expires).getTime() <= Date.now())) return null;
    return token;
  }

  private restoreUser(): UserProfile | null {
    return this.restoreToken() ? read<UserProfile>(localStorage, USER_KEY) : null;
  }
}
