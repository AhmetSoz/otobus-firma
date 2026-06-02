/**
 * @otobus/api-client — web + admin için ortak, tipli REST istemcisi.
 * Kaynak olarak tüketilir (Next transpilePackages). RFC 7807 hatalarını ApiError'a çevirir.
 */
import type {
  TripSearch,
  HoldRequest,
  LoginInput,
  RegisterInput,
  CreateCityInput,
  CreateTerminalInput,
  CreateRouteInput,
  CreateTripInput,
  CreateBusInput,
  CreateBusTypeInput,
  CreateSeatLayoutInput,
  CreateBookingInput,
  InitiatePaymentInput,
} from '@otobus/validators';
import type { ProblemDetails } from '@otobus/types';

// ── API yanıt sözleşmeleri ──
export interface City {
  id: string;
  name: string;
  slug: string;
  plateCode: number | null;
}
export interface Terminal {
  id: string;
  cityId: string;
  name: string;
  code: string | null;
}
export interface RouteSummary {
  id: string;
  name: string;
  originCityId: string;
  destCityId: string;
  active: boolean;
}
export interface BusSummary {
  id: string;
  plate: string;
  busType: { id: string; name: string };
}
export interface BusTypeSummary {
  id: string;
  name: string;
  layoutId: string;
  features: string[];
}
export interface SeatLayoutSummary {
  id: string;
  name: string;
  type: string;
  rows: number | null;
}
export interface TripSummary {
  id: string;
  departureAt: string;
  arrivalEstimateAt: string | null;
  status: string;
  currency: string;
  basePrice: string;
  route: { id: string; name: string; originCity: City; destCity: City };
  bus: { id: string; plate: string; busType: { name: string } };
  totalSeatsCount: number;
  availableSeatsCount: number;
}
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD' | 'BLOCKED' | 'RELEASED';
export type SeatGender = 'EMPTY' | 'MALE' | 'FEMALE';
export interface SeatCell {
  id: string;
  seatNo: string;
  status: SeatStatus;
  gender: SeatGender;
  row: number;
  col: number;
  isAisle: boolean;
}
export interface TripDetail {
  id: string;
  departureAt: string;
  arrivalEstimateAt: string | null;
  status: string;
  currency: string;
  basePrice: string;
  route: { id: string; name: string; originCity: City; destCity: City };
  bus: { id: string; plate: string; busType: { name: string } };
  stops: Array<{ id: string; sequence: number; departAt: string | null; terminal: { name: string } }>;
  seats: SeatCell[];
  layoutType: string;
  layoutRows: number | null;
}
export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  phone: string | null;
  isActive: boolean;
}
export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
}
export interface HoldResult {
  holdToken: string;
  expiresAt: string;
  seats: string[];
}
export interface BookingResult {
  pnr: string;
  bookingId: string;
  status: string;
  totalAmount: string;
  currency: string;
}
export interface TicketResult {
  pnr: string;
  status: string;
  totalAmount: string;
  currency: string;
  trip: { departureAt: string; origin: string; dest: string };
  passengers: Array<{ seatNo: string; firstName: string; lastName: string; gender: string }>;
}

export class ApiError extends Error {
  status: number;
  problem?: ProblemDetails;
  constructor(message: string, status: number, problem?: ProblemDetails) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getToken?: () => string | null | undefined;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  }
  return sp.toString();
}

export function createApiClient(opts: ApiClientOptions) {
  async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (init.auth && opts.getToken) {
      const token = opts.getToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
    const res = await fetch(`${opts.baseUrl}${path}`, { ...init, headers, credentials: 'include' });
    const text = await res.text();
    const data: unknown = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const problem = (data ?? undefined) as ProblemDetails | undefined;
      throw new ApiError(problem?.title ?? `HTTP ${res.status}`, res.status, problem);
    }
    return data as T;
  }

  return {
    request,
    // ── public ──
    searchTrips: (q: TripSearch) =>
      request<TripSummary[]>(
        `/v1/trips?${toQuery({ from: q.from, to: q.to, date: q.date, passengers: q.passengers })}`,
      ),
    getTrip: (id: string) => request<TripDetail>(`/v1/trips/${id}`),
    listCities: () => request<City[]>(`/v1/catalog/cities`),
    listTerminals: (cityId?: string) =>
      request<Terminal[]>(`/v1/catalog/terminals${cityId ? `?cityId=${cityId}` : ''}`),
    listRoutes: () => request<RouteSummary[]>(`/v1/routes`),
    listBuses: () => request<BusSummary[]>(`/v1/bus`),
    listBusTypes: () => request<BusTypeSummary[]>(`/v1/bus/types`),
    listSeatLayouts: () => request<SeatLayoutSummary[]>(`/v1/bus/seat-layouts`),
    // ── auth ──
    login: (body: LoginInput) =>
      request<AuthTokens>(`/v1/auth/login`, { method: 'POST', body: JSON.stringify(body) }),
    register: (body: RegisterInput) =>
      request<UserProfile>(`/v1/auth/register`, { method: 'POST', body: JSON.stringify(body) }),
    me: () => request<UserProfile>(`/v1/auth/me`, { auth: true }),
    logout: () => request<{ message: string }>(`/v1/auth/logout`, { method: 'POST' }),
    // ── admin (yazma; auth gerekli) ──
    createCity: (b: CreateCityInput) =>
      request<City>(`/v1/catalog/cities`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createTerminal: (b: CreateTerminalInput) =>
      request<Terminal>(`/v1/catalog/terminals`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createRoute: (b: CreateRouteInput) =>
      request<RouteSummary>(`/v1/routes`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createBus: (b: CreateBusInput) =>
      request<BusSummary>(`/v1/bus`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createBusType: (b: CreateBusTypeInput) =>
      request(`/v1/bus/types`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createSeatLayout: (b: CreateSeatLayoutInput) =>
      request(`/v1/bus/seat-layouts`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    createTrip: (b: CreateTripInput) =>
      request<TripSummary>(`/v1/trips`, { method: 'POST', body: JSON.stringify(b), auth: true }),
    // ── rezervasyon (Faz 2) ──
    holdSeats: (body: HoldRequest) =>
      request<HoldResult>(`/v1/holds`, { method: 'POST', body: JSON.stringify(body) }),
    releaseHold: (token: string) =>
      request<{ released: number }>(`/v1/holds/${token}`, { method: 'DELETE' }),
    createBooking: (b: CreateBookingInput) =>
      request<BookingResult>(`/v1/bookings`, { method: 'POST', body: JSON.stringify(b) }),
    confirmBooking: (pnr: string) =>
      request<{ pnr: string; status: string }>(`/v1/bookings/${pnr}/confirm`, { method: 'POST' }),
    initiatePayment: (b: InitiatePaymentInput, idempotencyKey: string) =>
      request<{ bookingId: string; pnr: string; paymentId?: string; status: string }>(
        `/v1/payments/initiate`,
        {
          method: 'POST',
          body: JSON.stringify(b),
          headers: { 'Idempotency-Key': idempotencyKey },
        },
      ),
    getTicket: (pnr: string, lastName: string) =>
      request<TicketResult>(`/v1/tickets/${pnr}?lastName=${encodeURIComponent(lastName)}`),
    cancelBooking: (pnr: string, lastName: string) =>
      request<{ success: boolean; message: string }>(`/v1/bookings/${pnr}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ pnr, lastName }),
      }),
    getUserBookings: () =>
      request<any[]>(`/v1/bookings/me`, { auth: true }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
