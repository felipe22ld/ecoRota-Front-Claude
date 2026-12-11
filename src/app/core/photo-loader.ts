import { DestroyRef, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { PickupRequest } from './models';

/**
 * Busca a foto de uma solicitação (com o token) e expõe uma URL local para o <img>.
 * Use no construtor/campo do componente: a URL é liberada quando ele é destruído.
 */
export function photoLoader() {
  const api = inject(ApiService);
  const url = signal<string | null>(null);
  const loading = signal(false);
  const failed = signal(false);

  const release = () => {
    const current = url();
    if (current) URL.revokeObjectURL(current);
    url.set(null);
  };
  inject(DestroyRef).onDestroy(release);

  return {
    url: url.asReadonly(),
    loading: loading.asReadonly(),
    failed: failed.asReadonly(),
    load(request: PickupRequest): void {
      if (!request.hasPhoto) return;
      loading.set(true);
      failed.set(false);
      api.photo(request.id).subscribe({
        next: blob => { release(); url.set(URL.createObjectURL(blob)); loading.set(false); },
        error: () => { failed.set(true); loading.set(false); },
      });
    },
  };
}
