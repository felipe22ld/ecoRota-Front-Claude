// Conversão entre os DTOs do EcoRota-Backend-TCC-2026 (nomes e enums em português)
// e os tipos usados pelas telas (models.ts).
import {
  AddressDto, AddressInput, AuthResult, Contact, CreatePickupRequest, LocationType, MaterialType, PickupPeriod,
  PickupRequest, PickupStatus, PickupType, PickupVolume, RegisterRequest, UpdateProfileRequest, UserProfile, UserRole, Weekday,
} from './models';

// ----- DTOs da API -----
export type TipoMaterial = 'Papel' | 'Plastico' | 'Metal' | 'Vidro' | 'Eletronicos' | 'Outros';
export type VolumeApi = 'Baixo' | 'Grande';
export type TipoRetirada = 'Unica' | 'Fixa';
export type Periodo = 'Manha' | 'Tarde' | 'Noite';
export type StatusSolicitacao = 'AguardandoPrestador' | 'Aceito' | 'Coletando' | 'Coletado' | 'Recusado';
export type PerfilUsuario = 'Catador' | 'Gerador';
export type TipoLocal = 'Casa' | 'Comercio';

export interface EnderecoApi { cep: string; logradouro: string; numero: string; complemento: string | null; bairro: string; cidade: string; }

export interface UsuarioApi { id: string; nome: string; email: string; telefone: string; perfil: PerfilUsuario; roles: string[]; }
export interface LoginResponseApi { accessToken: string; tokenType: string; expiraEm: string; usuario: UsuarioApi; }
export interface DadosGeradorApi { tipoLocal: TipoLocal; nomeEstabelecimento: string | null; endereco: EnderecoApi; }
export interface DadosCatadorApi { cidade: string; bairro: string; materiais: TipoMaterial[]; outrosMateriais: string | null; }
/** GET/PUT /api/perfil. Só um entre gerador e catador vem preenchido. */
export interface PerfilApi {
  id: string; nome: string; email: string; telefone: string; perfil: PerfilUsuario;
  gerador: DadosGeradorApi | null; catador: DadosCatadorApi | null;
}
export interface CadastroResponseApi { id: string; nome: string; email: string | null; telefone: string; perfil: PerfilUsuario; telefoneConfirmado: boolean; codigoEnviado?: boolean; mensagem: string; }

interface SolicitacaoBaseApi {
  id: string;
  materiais?: TipoMaterial[];
  outrosMateriais?: string | null;
  /** Formato antigo (um material só). Lido enquanto a API em produção ainda não tiver a lista. */
  material?: TipoMaterial;
  outroMaterial?: string | null;
  volume: VolumeApi;
  observacoes: string | null;
  tipoRetirada: TipoRetirada;
  data: string | null;
  diasSemana: Weekday[];
  periodo: Periodo;
  endereco: EnderecoApi;
  status: StatusSolicitacao;
  criadaEm: string;
  aceitaEm: string | null;
  coletandoEm: string | null;
  coletadoEm: string | null;
}
/** GET /api/solicitacoes (visão do Gerador). */
export interface SolicitacaoApi extends SolicitacaoBaseApi { prestador: string | null; }
/** GET /api/pedidos (visão do Catador). */
export interface PedidoApi extends SolicitacaoBaseApi { solicitante: string; mesmoBairro: boolean; telefone: string | null; recusadoEm: string | null; }

// ----- Tabelas de enums -----
function invert<A extends string, B extends string>(map: Record<A, B>): Record<B, A> {
  return Object.fromEntries(Object.entries(map).map(([a, b]) => [b, a])) as Record<B, A>;
}

const MATERIAL_TO_API: Record<MaterialType, TipoMaterial> = {
  Paper: 'Papel', Plastic: 'Plastico', Metal: 'Metal', Glass: 'Vidro', Electronics: 'Eletronicos', Other: 'Outros',
};
const MATERIAL_FROM_API = invert(MATERIAL_TO_API);
const VOLUME_TO_API: Record<PickupVolume, VolumeApi> = { Low: 'Baixo', Large: 'Grande' };
const VOLUME_FROM_API = invert(VOLUME_TO_API);
const TYPE_TO_API: Record<PickupType, TipoRetirada> = { Single: 'Unica', Recurring: 'Fixa' };
const TYPE_FROM_API = invert(TYPE_TO_API);
const PERIOD_TO_API: Record<PickupPeriod, Periodo> = { Morning: 'Manha', Afternoon: 'Tarde', Evening: 'Noite' };
const PERIOD_FROM_API = invert(PERIOD_TO_API);
const STATUS_FROM_API: Record<StatusSolicitacao, PickupStatus> = {
  AguardandoPrestador: 'AwaitingCollector', Aceito: 'Accepted', Coletando: 'Collecting', Coletado: 'Collected', Recusado: 'Refused',
};
const ROLE_FROM_API: Record<PerfilUsuario, UserRole> = { Catador: 'Collector', Gerador: 'Generator' };
const LOCATION_TO_API: Record<LocationType, TipoLocal> = { Home: 'Casa', Business: 'Comercio' };
const LOCATION_FROM_API = invert(LOCATION_TO_API);

export const toApiMaterial = (m: MaterialType): TipoMaterial => MATERIAL_TO_API[m];

/** Status da tela → status da API ('Cancelled' não existe na API). */
const STATUS_TO_API: Partial<Record<PickupStatus, StatusSolicitacao>> = invert(STATUS_FROM_API);
export const toApiStatus = (s: PickupStatus): StatusSolicitacao | undefined => STATUS_TO_API[s];

// ----- Contato / WhatsApp -----
function whatsAppUrl(phone: string | null | undefined): string {
  let digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 11) digits = `55${digits}`;
  return `https://wa.me/${digits}`;
}

function contact(id: string, name: string, phone: string | null): Contact {
  return { id, name, phone: phone ?? '', whatsAppUrl: whatsAppUrl(phone) };
}

// ----- Endereço -----
export function fromApiAddress(e: EnderecoApi): AddressDto {
  const street = [e.logradouro, e.numero].filter(Boolean).join(', ');
  const fullAddress = [street, e.complemento, e.bairro, e.cidade].filter(Boolean).join(' - ');
  return {
    locationType: 'Home',
    establishmentName: null,
    zipCode: e.cep,
    street: e.logradouro,
    number: e.numero,
    complement: e.complemento,
    neighborhood: e.bairro,
    city: e.cidade,
    fullAddress,
  };
}

function toApiAddress(a: AddressInput): EnderecoApi {
  return { cep: a.zipCode, logradouro: a.street, numero: a.number, complemento: a.complement || null, bairro: a.neighborhood, cidade: a.city };
}

// ----- Usuário / login -----
export function fromApiUser(u: UsuarioApi): UserProfile {
  return {
    id: u.id,
    name: u.nome,
    phone: u.telefone,
    email: u.email || null,
    role: ROLE_FROM_API[u.perfil],
    phoneVerified: true, // a API só emite token para telefone confirmado
    address: null,
    serviceArea: null,
  };
}

/** Perfil completo (GET/PUT /api/perfil): inclui endereço do Gerador ou região/materiais do Prestador. */
export function fromApiPerfil(p: PerfilApi): UserProfile {
  const g = p.gerador;
  const c = p.catador;
  return {
    ...fromApiUser({ id: p.id, nome: p.nome, email: p.email, telefone: p.telefone, perfil: p.perfil, roles: [] }),
    address: g
      ? {
          ...fromApiAddress(g.endereco),
          locationType: LOCATION_FROM_API[g.tipoLocal],
          establishmentName: g.nomeEstabelecimento,
        }
      : null,
    serviceArea: c
      ? {
          city: c.cidade,
          neighborhood: c.bairro,
          materials: c.materiais.map(m => MATERIAL_FROM_API[m]),
          otherMaterials: c.outrosMateriais,
        }
      : null,
  };
}

export function toApiAtualizarPerfil(r: UpdateProfileRequest) {
  const a = r.address;
  const s = r.serviceArea;
  return {
    nome: r.name,
    email: r.email ?? '',
    gerador: a
      ? {
          tipoLocal: LOCATION_TO_API[a.locationType],
          nomeEstabelecimento: a.locationType === 'Business' ? a.establishmentName || null : null,
          endereco: toApiAddress(a),
        }
      : null,
    catador: s
      ? {
          cidade: s.city,
          bairro: s.neighborhood,
          materiais: s.materials.map(toApiMaterial),
          outrosMateriais: s.materials.includes('Other') ? s.otherMaterials?.trim() || null : null,
        }
      : null,
  };
}

export function fromApiLogin(r: LoginResponseApi): AuthResult {
  return { token: r.accessToken, expiresAt: r.expiraEm, user: fromApiUser(r.usuario) };
}

// ----- Cadastro -----
export function toApiCadastroGerador(r: RegisterRequest) {
  const a = r.address!;
  return {
    nome: r.name,
    email: r.email,
    telefone: r.phone,
    senha: r.password,
    tipoLocal: LOCATION_TO_API[a.locationType],
    nomeEstabelecimento: a.locationType === 'Business' ? a.establishmentName || null : null,
    endereco: toApiAddress(a),
  };
}

export function toApiCadastroCatador(r: RegisterRequest) {
  const s = r.serviceArea!;
  return {
    nome: r.name,
    email: r.email,
    telefone: r.phone,
    senha: r.password,
    cidade: s.city,
    bairro: s.neighborhood,
    materiais: s.materials.map(toApiMaterial),
    outrosMateriais: s.materials.includes('Other') ? r.otherMaterials?.trim() || null : null,
  };
}

// ----- Solicitações / pedidos -----
export function toApiSolicitacao(r: CreatePickupRequest) {
  const single = r.pickupType === 'Single';
  const materiais = r.materials.map(toApiMaterial);
  const outros = r.materials.includes('Other') ? r.otherMaterials?.trim() || null : null;
  return {
    materiais,
    outrosMateriais: outros,
    // Formato antigo, para a API que ainda espera um material só (a nova ignora estes campos).
    // Remover quando a versão com lista de materiais estiver publicada.
    material: materiais.includes('Outros') && materiais.length === 1 ? 'Outros' : materiais.find(m => m !== 'Outros') ?? materiais[0],
    outroMaterial: materiais.includes('Outros') && materiais.length === 1 ? outros : null,
    volume: VOLUME_TO_API[r.volume],
    observacoes: r.notes || null,
    tipoRetirada: TYPE_TO_API[r.pickupType],
    data: single ? r.pickupDate : null,
    diasSemana: single ? null : r.weekdays,
    periodo: PERIOD_TO_API[r.period],
  };
}

/** A API grava as datas em UTC, mas o JSON vem sem o "Z": marca como UTC para o navegador converter certo. */
function apiDate(value: string | null | undefined): string | null {
  if (!value) return null;
  return /([zZ]|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`;
}

function fromApiBase(s: SolicitacaoBaseApi): Omit<PickupRequest, 'requesterName' | 'requester' | 'collector' | 'sameNeighborhood'> {
  return {
    id: s.id,
    materials: (s.materiais ?? (s.material ? [s.material] : [])).map(m => MATERIAL_FROM_API[m]),
    otherMaterials: s.outrosMateriais ?? s.outroMaterial ?? null,
    volume: VOLUME_FROM_API[s.volume],
    status: STATUS_FROM_API[s.status],
    pickupType: TYPE_FROM_API[s.tipoRetirada],
    pickupDate: s.data,
    weekdays: s.diasSemana ?? [],
    period: PERIOD_FROM_API[s.periodo],
    notes: s.observacoes,
    photoUrl: null,
    address: fromApiAddress(s.endereco),
    createdAt: apiDate(s.criadaEm)!,
    acceptedAt: apiDate(s.aceitaEm),
    collectingAt: apiDate(s.coletandoEm),
    completedAt: apiDate(s.coletadoEm),
    refusedAt: null,
  };
}

/** Solicitação vista pelo Gerador dono dela. */
export function fromApiSolicitacao(s: SolicitacaoApi, me: UserProfile | null): PickupRequest {
  return {
    ...fromApiBase(s),
    requesterName: me?.name ?? '',
    requester: null,
    // A API só devolve o nome do prestador (sem id/telefone).
    collector: s.prestador ? contact('', s.prestador, null) : null,
    sameNeighborhood: true,
  };
}

/**
 * Pedido visto pelo Catador. A API só mostra pedidos disponíveis ou aceitos por ele mesmo,
 * então um pedido que não está mais "AguardandoPrestador" é do catador logado.
 */
export function fromApiPedido(p: PedidoApi, me: UserProfile | null): PickupRequest {
  const base = fromApiBase(p);
  // A API só devolve Aceito/Coletando/Coletado para o catador que aceitou; "Recusado" não é dele.
  const mine = base.status === 'Accepted' || base.status === 'Collecting' || base.status === 'Collected';
  return {
    ...base,
    refusedAt: apiDate(p.recusadoEm),
    requesterName: p.solicitante,
    requester: p.telefone ? contact('', p.solicitante, p.telefone) : null,
    collector: mine && me ? contact(me.id, me.name, me.phone) : null,
    sameNeighborhood: p.mesmoBairro,
  };
}
