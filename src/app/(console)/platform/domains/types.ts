/** One extension on the HostPinnacle price list, as the API returns it. */
export interface Preview {
  /** What HostPinnacle charges us, in US cents at today's rate. */
  costCents: number;
  /** What a customer pays, before tax. */
  chargeCents: number;
  taxCents: number;
}

export interface DomainPrice {
  extension: string;
  registrationKes: number;
  renewalKes: number;
  transferKes: number | null;
  active: boolean;
  updatedAt: string;
  registration: Preview;
  renewal: Preview;
}

export interface DomainPriceList {
  data: DomainPrice[];
  /** Extensions worth pricing that are not on the list yet. */
  suggested: string[];
  kesPerUsd: number;
  marginMultiplier: number;
  taxPercent: number;
}
