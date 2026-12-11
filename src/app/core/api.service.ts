import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, throwError } from 'rxjs';
import {
  CadastroResponseApi, LoginResponseApi, PedidoApi, PerfilApi, SolicitacaoApi,
  fromApiLogin, fromApiPedido, fromApiPerfil, fromApiSolicitacao,
  toApiAtualizarPerfil, toApiCadastroCatador, toApiCadastroGerador, toApiSolicitacao, toApiStatus,
} from './api.mappers';
import { AuthService } from './auth.service';
import { isToday } from './labels';
import {
  AuthResult, CollectorSummary, CreatePickupRequest, DisposalPoint, MaterialType, NearbyCollector,
  PickupRequest, PickupStatus, RegisterRequest, RegisterResult, UpdateProfileRequest, UserProfile,
} from './models';

/**
 * Recursos que o EcoRota-Backend-TCC-2026 ainda não expõe. As telas usam estas flags para
 * esconder botões; as chamadas correspondentes falham com uma mensagem amigável.
 */
export const API_FEATURES = {
  cancelPickup: false,
  photoUpload: true,
  pickupProgress: true, // iniciar coleta / marcar como coletado
  profileEdit: true,
  nearbyCollectors: false,
  disposalPoints: false,
} as const;

/** Erro local para recursos que a API ainda não tem (errorMessage() devolve o texto). */
export class NotSupportedError extends Error {}

function notSupported<T>(what: string): Observable<T> {
  return throwError(() => new NotSupportedError(`${what} ainda não está disponível no backend.`));
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  // ----- Autenticação e cadastro (/api/auth) -----
  register(body: RegisterRequest): Observable<RegisterResult> {
    const call = body.role === 'Generator'
      ? this.http.post<CadastroResponseApi>('/api/auth/cadastrar-gerador', toApiCadastroGerador(body))
      : this.http.post<CadastroResponseApi>('/api/auth/cadastrar-catador', toApiCadastroCatador(body));
    return call.pipe(map(r => ({ userId: r.id, phone: r.telefone, email: r.email, message: r.mensagem, codeSent: r.codigoEnviado !== false })));
  }

  /** Confirma o telefone com o código do SMS. A API responde 204 (sem token): depois é preciso fazer login. */
  confirmPhone(phone: string, code: string): Observable<void> {
    return this.http.post<void>('/api/auth/confirmar-telefone', { telefone: phone, codigo: code });
  }

  /** Gera e envia um novo código (o anterior vale por 120 s). */
  resendCode(phone: string): Observable<void> {
    return this.http.post<void>('/api/auth/reenviar-codigo', { telefone: phone });
  }

  login(phone: string, password: string): Observable<AuthResult> {
    return this.http.post<LoginResponseApi>('/api/auth/login', { telefone: phone, senha: password }).pipe(map(fromApiLogin));
  }

  // ----- Perfil — /api/perfil -----
  /** Dados do usuário logado, com o endereço (Gerador) ou a região e os materiais (Prestador). */
  me(): Observable<UserProfile> {
    return this.http.get<PerfilApi>('/api/perfil').pipe(map(fromApiPerfil));
  }

  /** Salva nome, e-mail e o endereço ou a região/materiais. O telefone não muda por aqui. */
  updateMe(body: UpdateProfileRequest): Observable<UserProfile> {
    return this.http.put<PerfilApi>('/api/perfil', toApiAtualizarPerfil(body)).pipe(map(fromApiPerfil));
  }

  // ----- Solicitações (Gerador) — /api/solicitacoes -----
  createPickup(body: CreatePickupRequest): Observable<PickupRequest> {
    return this.http.post<SolicitacaoApi>('/api/solicitacoes', toApiSolicitacao(body))
      .pipe(map(s => fromApiSolicitacao(s, this.auth.user())));
  }

  /** Anexa (ou troca) a foto da solicitação. Mande a foto já comprimida (core/image.ts). */
  uploadPhoto(id: string, file: File): Observable<PickupRequest> {
    const form = new FormData();
    form.append('arquivo', file, file.name);
    return this.http.post<SolicitacaoApi>(`/api/solicitacoes/${id}/foto`, form)
      .pipe(map(s => fromApiSolicitacao(s, this.auth.user())));
  }

  /**
   * Foto da solicitação como Blob. Vem pelo HttpClient (com o token do interceptor):
   * um <img src="/api/..."> direto não manda o Authorization. Exiba com URL.createObjectURL.
   */
  photo(id: string): Observable<Blob> {
    const url = this.auth.user()?.role === 'Collector' ? `/api/pedidos/${id}/foto` : `/api/solicitacoes/${id}/foto`;
    return this.http.get(url, { responseType: 'blob' });
  }

  myPickups(status?: PickupStatus | null, take?: number): Observable<PickupRequest[]> {
    return this.http.get<SolicitacaoApi[]>('/api/solicitacoes').pipe(
      map(list => list.map(s => fromApiSolicitacao(s, this.auth.user()))),
      map(list => (status ? list.filter(r => r.status === status) : list)),
      map(list => (take ? list.slice(0, take) : list)),
    );
  }

  cancelPickup(_id: string): Observable<PickupRequest> { return notSupported('O cancelamento de solicitações'); }

  /** Detalhe: o Gerador lê em /api/solicitacoes, o Prestador em /api/pedidos. */
  pickup(id: string): Observable<PickupRequest> {
    const me = this.auth.user();
    return me?.role === 'Collector'
      ? this.http.get<PedidoApi>(`/api/pedidos/${id}`).pipe(map(p => fromApiPedido(p, me)))
      : this.http.get<SolicitacaoApi>(`/api/solicitacoes/${id}`).pipe(map(s => fromApiSolicitacao(s, me)));
  }

  nearbyCollectors(_material?: MaterialType | null): Observable<NearbyCollector[]> { return notSupported('A busca de prestadores próximos'); }
  disposalPoints(_city?: string | null, _neighborhood?: string | null): Observable<DisposalPoint[]> { return notSupported('A lista de pontos de descarte'); }

  // ----- Pedidos (Prestador) — /api/pedidos -----
  available(material?: MaterialType | null): Observable<PickupRequest[]> {
    return this.http.get<PedidoApi[]>('/api/pedidos/disponiveis').pipe(
      map(list => list.map(p => fromApiPedido(p, this.auth.user()))),
      map(list => (material ? list.filter(r => r.materials.includes(material)) : list)),
    );
  }

  /** Coletas do prestador. O filtro de status é feito pela API (GET /api/pedidos/meus?status=...). */
  collections(status?: PickupStatus | null): Observable<PickupRequest[]> {
    const apiStatus = status ? toApiStatus(status) : undefined;
    const params = apiStatus ? new HttpParams().set('status', apiStatus) : undefined;
    return this.http.get<PedidoApi[]>('/api/pedidos/meus', { params }).pipe(
      map(list => list.map(p => fromApiPedido(p, this.auth.user()))),
    );
  }

  /** A API não tem um endpoint de resumo: calcula a partir das listas. */
  collectorSummary(): Observable<CollectorSummary> {
    return forkJoin({ available: this.available(), mine: this.collections() }).pipe(
      map(({ available, mine }) => ({
        availableRequests: available.length,
        acceptedRequests: mine.filter(r => r.status === 'Accepted' || r.status === 'Collecting').length,
        completedToday: mine.filter(r => r.status === 'Collected' && isToday(r.completedAt)).length,
      })),
    );
  }

  accept(id: string): Observable<PickupRequest> {
    return this.http.post<PedidoApi>(`/api/pedidos/${id}/aceitar`, {}).pipe(map(p => fromApiPedido(p, this.auth.user())));
  }

  /** Recusa o pedido só para o prestador logado: some da lista dele e passa a aparecer como "Recusado". */
  refuse(id: string): Observable<PickupRequest> {
    return this.http.post<PedidoApi>(`/api/pedidos/${id}/recusar`, {}).pipe(map(p => fromApiPedido(p, this.auth.user())));
  }

  /** Aceito → Coletando (só o prestador que aceitou). */
  startCollecting(id: string): Observable<PickupRequest> {
    return this.http.post<PedidoApi>(`/api/pedidos/${id}/iniciar`, {}).pipe(map(p => fromApiPedido(p, this.auth.user())));
  }

  /** Coletando → Coletado (só o prestador que aceitou). */
  complete(id: string): Observable<PickupRequest> {
    return this.http.post<PedidoApi>(`/api/pedidos/${id}/concluir`, {}).pipe(map(p => fromApiPedido(p, this.auth.user())));
  }
}

/** Extrai a mensagem amigável de um ProblemDetails da API. */
export function errorMessage(err: unknown, fallback = 'Não foi possível concluir. Tente novamente.'): string {
  if (err instanceof NotSupportedError) return err.message;
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Não foi possível falar com o servidor. A API está rodando?';
    const body = err.error;
    if (body && typeof body === 'object') {
      if (body.errors && typeof body.errors === 'object') {
        const first = Object.values(body.errors as Record<string, string[]>).flat()[0];
        if (first) return first;
      }
      // A API põe a mensagem específica em "detail" ("title" é genérico). Em 500 o detail pode ser o stack trace.
      if (err.status < 500 && typeof body.detail === 'string' && body.detail) return body.detail;
      if (typeof body.title === 'string' && body.title) return body.title;
    }
  }
  return fallback;
}
