// Curated catalog of common SPF (spray polyurethane foam) products.
// Used to power the live-search brand picker on Materials, Jobs, and Estimates.
// AI spec lookup fills in details on demand; this is the seed shortlist.

export type FoamCatalogEntry = {
  brand: string;
  product: string;
  type: "closed-cell" | "open-cell";
  // Nominal manufacturer figures — AI lookup can refine per product.
  nominalDensityLb?: number;
  nominalRPerIn?: number;
  nominalBfPerSet?: number;
  kitGallonsAB?: number; // total gallons (A+B combined) in one set
};

export const FOAM_CATALOG: FoamCatalogEntry[] = [
  // Huntsman / Demilec
  { brand: "Demilec (Huntsman)", product: "Heatlok HFO Pro", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Demilec (Huntsman)", product: "Heatlok Soy 200 Plus", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 6.5, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Demilec (Huntsman)", product: "Sealection 500", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.8, nominalBfPerSet: 16000, kitGallonsAB: 110 },
  { brand: "Demilec (Huntsman)", product: "Sealection Agribalance", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // Icynene-Lapolla (Huntsman Building Solutions)
  { brand: "Icynene-Lapolla", product: "FOAM-LOK 2000-4G HFO", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Icynene-Lapolla", product: "FOAM-LOK 500", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },
  { brand: "Icynene-Lapolla", product: "Classic Ultra Select", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // BASF
  { brand: "BASF", product: "WALLTITE HP+", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "BASF", product: "SPRAYTITE 178", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 6.6, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "BASF", product: "ENERTITE NM", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.8, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // NCFI Polyurethanes
  { brand: "NCFI", product: "InsulStar 12-024", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "NCFI", product: "InsulBloc 11-021", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.9, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // Gaco (Firestone / Holcim)
  { brand: "Gaco", product: "GacoOnePass F2100 HFO", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Gaco", product: "GacoProFill", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // SES / SprayFoam Enterprises
  { brand: "SES Foam", product: "SucraSeal", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },
  { brand: "SES Foam", product: "Nexseal 2.0 LE", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.1, nominalBfPerSet: 4000, kitGallonsAB: 110 },

  // Accella / Carlisle
  { brand: "Carlisle SFI", product: "SealTite Pro Closed Cell HFO", type: "closed-cell", nominalDensityLb: 2.0, nominalRPerIn: 7.0, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Carlisle SFI", product: "SealTite Pro Open Cell", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.8, nominalBfPerSet: 16000, kitGallonsAB: 110 },

  // Johns Manville
  { brand: "Johns Manville", product: "Corbond III", type: "closed-cell", nominalDensityLb: 1.9, nominalRPerIn: 6.9, nominalBfPerSet: 4000, kitGallonsAB: 110 },
  { brand: "Johns Manville", product: "JM Corbond oc", type: "open-cell", nominalDensityLb: 0.5, nominalRPerIn: 3.7, nominalBfPerSet: 16000, kitGallonsAB: 110 },
];

export function catalogKey(brand: string, product: string) {
  return `${brand.toLowerCase().trim()}::${product.toLowerCase().trim()}`;
}

export function searchCatalog(query: string, limit = 20): FoamCatalogEntry[] {
  const q = query.toLowerCase().trim();
  if (!q) return FOAM_CATALOG.slice(0, limit);
  return FOAM_CATALOG.filter((e) =>
    e.brand.toLowerCase().includes(q) ||
    e.product.toLowerCase().includes(q) ||
    e.type.includes(q),
  ).slice(0, limit);
}
