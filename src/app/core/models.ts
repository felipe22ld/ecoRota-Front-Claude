// Tipos usados pelas telas. O ApiService converte de/para os DTOs em português do EcoRota-Backend-TCC-2026
// (veja api.mappers.ts), então as telas não dependem dos nomes da API.
export type UserRole = 'Generator' | 'Collector';
export type LocationType = 'Home' | 'Business';
export type MaterialType = 'Paper' | 'Plastic' | 'Metal' | 'Glass' | 'Electronics' | 'Other';
export type PickupVolume = 'Low' | 'Large';
export type PickupType = 'Single' | 'Recurring';
export type PickupPeriod = 'Morning' | 'Afternoon' | 'Evening';
/** 'Refused' só aparece para o prestador que recusou o pedido. */
export type PickupStatus = 'AwaitingCollector' | 'Accepted' | 'Collecting' | 'Collected' | 'Cancelled' | 'Refused';
/** Dias da retirada fixa (mesmos nomes do enum DiaSemana da API). */
export type Weekday = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex' | 'Sab' | 'Dom';

export interface AddressInput {
  locationType: LocationType;
  establishmentName?: string | null;
  zipCode: string;
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
}

export interface AddressDto extends AddressInput { fullAddress: string; }

export interface ServiceArea {
  city: string;
  neighborhood: string;
  materials: MaterialType[];
  /** Obrigatório quando "Outros" está entre os materiais. */
  otherMaterials?: string | null;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: UserRole;
  phoneVerified: boolean;
  address: AddressDto | null;
  serviceArea: ServiceArea | null;
}

/** whatsAppUrl vem vazio quando a API não informa o telefone. */
export interface Contact { id: string; name: string; phone: string; whatsAppUrl: string; }

export interface PickupRequest {
  id: string;
  /** Materiais a descartar (pelo menos um). */
  materials: MaterialType[];
  /** Descrição quando "Outros" está entre os materiais. */
  otherMaterials: string | null;
  volume: PickupVolume;
  status: PickupStatus;
  pickupType: PickupType;
  pickupDate: string | null; // yyyy-MM-dd (retirada única)
  weekdays: Weekday[]; // retirada fixa
  period: PickupPeriod;
  notes: string | null;
  /** Se o gerador anexou foto. A imagem vem de ApiService.photo(id), que exige o token. */
  hasPhoto: boolean;
  /** A API devolveu o campo temFoto, ou seja, já tem os endpoints de foto. */
  photoSupported: boolean;
  address: AddressDto;
  requesterName: string;
  requester: Contact | null;
  collector: Contact | null;
  sameNeighborhood: boolean;
  createdAt: string;
  acceptedAt: string | null;
  /** Quando o prestador iniciou a coleta (Coletando). */
  collectingAt: string | null;
  completedAt: string | null;
  /** Quando o prestador logado recusou o pedido (só para quem recusou). */
  refusedAt: string | null;
}

export interface RegisterRequest {
  role: UserRole;
  name: string;
  phone: string;
  password: string;
  email: string | null;
  address?: AddressInput | null;
  serviceArea?: ServiceArea | null;
  /** Obrigatório quando o Prestador marca "Outros". */
  otherMaterials?: string | null;
}

export interface RegisterResult { userId: string; phone: string; email: string | null; message: string; codeSent: boolean; }
export interface AuthResult { token: string; expiresAt: string; user: UserProfile; }

export interface CreatePickupRequest {
  materials: MaterialType[];
  /** Obrigatório quando "Outros" está entre os materiais. */
  otherMaterials?: string | null;
  volume: PickupVolume;
  notes?: string | null;
  pickupType: PickupType;
  pickupDate: string | null;
  weekdays: Weekday[];
  period: PickupPeriod;
}

export interface NearbyCollector {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  sameNeighborhood: boolean;
  materials: MaterialType[];
  whatsAppUrl: string;
}

export interface DisposalPoint {
  id: string;
  name: string;
  street: string;
  neighborhood: string;
  city: string;
  phone: string | null;
  openingHours: string | null;
}

export interface CollectorSummary { availableRequests: number; acceptedRequests: number; completedToday: number; }

export interface UpdateProfileRequest {
  name: string;
  email?: string | null;
  address?: AddressInput | null;
  serviceArea?: ServiceArea | null;
}
