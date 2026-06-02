export const UETDS_PORT = Symbol('UETDS_PORT');

export interface SendUetdsInput {
  tripId: string;
  pnr: string;
  passengers: {
    firstName: string;
    lastName: string;
    tckn?: string;
    passportNo?: string;
    gender: 'MALE' | 'FEMALE';
    seatNo: string;
  }[];
}

export interface UetdsPort {
  reportTrip(input: SendUetdsInput): Promise<{ success: boolean; refNo?: string; error?: string }>;
}
