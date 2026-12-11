// Pengaturan outlet (tabel outlets PRD §6) — stub frontend; dari database nanti.

export type CafeSettingsDto = {
  cafeName: string;
  address: string;
  phone: string;
  taxPercent: number;
  servicePercent: number;
  taxInclusive: boolean;
  /** Lebar kertas struk termal: 58 atau 80 mm. */
  receiptPaperMm: number;
  footer: string;
};

export const SETTINGS: CafeSettingsDto = {
  cafeName: "Kedai Senja",
  address: "Jl. Kaliurang Km 5, Yogyakarta",
  phone: "0812-2700-1234",
  taxPercent: 10,
  servicePercent: 0,
  taxInclusive: false,
  receiptPaperMm: 80,
  footer: "Terima kasih, sampai jumpa lagi!",
};
