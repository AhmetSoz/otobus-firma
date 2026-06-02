import { ConflictException, Injectable } from '@nestjs/common';

export interface SeatLite {
  seatNo: string;
  row: number;
  col: number;
  status: string;
  gender: string;
}
export type PickGender = 'male' | 'female';

/**
 * Cinsiyet koltuk kuralı (PLAN §18).
 * Aynı satırdaki koltuklar soldan sağa ikişerli "çift"lere ayrılır; eşi olmayan tekli
 * koltuk (2+1'deki "1") komşusuzdur ve her cinsiyete açıktır.
 */
@Injectable()
export class GenderRuleService {
  pairNeighbor(seats: SeatLite[], seatNo: string): SeatLite | null {
    const target = seats.find((s) => s.seatNo === seatNo);
    if (!target) return null;
    const rowSeats = seats
      .filter((s) => s.row === target.row)
      .sort((a, b) => a.col - b.col);
    const idx = rowSeats.findIndex((s) => s.seatNo === seatNo);
    const pairIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
    return rowSeats[pairIdx] ?? null;
  }

  /** Koltuk haritası için: bir koltuğa oturabilecek cinsiyet (any|male|female). */
  allowedGender(seats: SeatLite[], seatNo: string): 'any' | 'male' | 'female' {
    const nbr = this.pairNeighbor(seats, seatNo);
    if (!nbr || nbr.status === 'AVAILABLE' || nbr.gender === 'EMPTY') return 'any';
    return nbr.gender === 'MALE' ? 'male' : 'female';
  }

  /** Hold sırasında cinsiyet kuralını doğrula. Aynı rezervasyondaki yolcular muaftır. */
  validateHold(seats: SeatLite[], picks: { no: string; gender: PickGender }[]): void {
    const pickSet = new Set(picks.map((p) => p.no));
    for (const p of picks) {
      const nbr = this.pairNeighbor(seats, p.no);
      if (!nbr) continue;
      if (pickSet.has(nbr.seatNo)) continue; // aynı grup -> muaf
      if (nbr.status === 'AVAILABLE' || nbr.gender === 'EMPTY') continue;
      const pickUpper = p.gender === 'male' ? 'MALE' : 'FEMALE';
      if (nbr.gender !== pickUpper) {
        throw new ConflictException(
          `Cinsiyet kuralı: ${p.no} koltuğunun yanındaki ${nbr.seatNo} koltukta ${
            nbr.gender === 'MALE' ? 'erkek' : 'kadın'
          } yolcu var.`,
        );
      }
    }
  }
}
