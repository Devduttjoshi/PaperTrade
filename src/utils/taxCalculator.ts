/**
 * Indian Equity Statutory Charges & Taxation Calculator
 * Aligned with current FY 2025–26 / 2026–27 NSE regulations.
 *
 * References:
 * - Delivery STT: 0.1% on both buy and sell turnover
 * - Intraday STT: 0.025% on sell turnover only
 * - Stamp Duty: 0.015% buy (Delivery), 0.003% buy (Intraday)
 * - NSE Exchange Transaction Charge: 0.00297% on turnover (both sides)
 * - SEBI Turnover Fee: ₹10 per crore (0.0001%)
 * - GST: 18% on (Brokerage + Exchange Charges + SEBI Fee)
 * - DP Charge: ₹15.93 (₹13.50 + 18% GST) flat per sell scrip on Delivery
 * - STCG (≤ 12 months, Sec 111A): 20% on positive gains
 * - LTCG (> 12 months, Sec 112A): 12.5% on positive gains exceeding ₹1,25,000/FY
 * - Intraday: Speculative business income taxed at applicable income tax slab
 */

export type TradeSegment = 'DELIVERY' | 'INTRADAY';
export type TaxRegimeSlab = 0 | 10 | 15 | 20 | 30;

export const TAX_CONSTANTS = {
  DELIVERY_STT_RATE: 0.001, // 0.1% buy & sell
  INTRADAY_STT_SELL_RATE: 0.00025, // 0.025% sell only
  DELIVERY_STAMP_BUY_RATE: 0.00015, // 0.015% buy only
  INTRADAY_STAMP_BUY_RATE: 0.00003, // 0.003% buy only
  NSE_TXN_RATE: 0.0000297, // 0.00297%
  SEBI_RATE: 0.000001, // ₹10 per crore
  GST_RATE: 0.18, // 18%
  DELIVERY_DP_CHARGE_INCL_GST: 15.93, // ₹13.50 + 18% GST per sell scrip
  INTRADAY_BROKERAGE_RATE: 0.0003, // 0.03% capped at ₹20 per order
  INTRADAY_BROKERAGE_CAP: 20,
  STCG_RATE: 0.2, // 20% (Section 111A)
  LTCG_RATE: 0.125, // 12.5% (Section 112A)
  LTCG_EXEMPTION_INR: 125000, // ₹1.25 lakh per FY
} as const;

export interface OrderChargesBreakdown {
  turnover: number;
  brokerage: number;
  stt: number;
  exchangeCharges: number;
  sebiCharges: number;
  stampDuty: number;
  dpCharge: number;
  gst: number;
  totalCharges: number;
  netCashImpact: number; // BUY: turnover + charges | SELL: turnover - charges
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

export function calculateOrderCharges(params: {
  side: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  segment?: TradeSegment;
}): OrderChargesBreakdown {
  const { side, price, quantity, segment = 'DELIVERY' } = params;
  const turnover = Math.max(0, price * quantity);
  if (turnover === 0) {
    return {
      turnover: 0,
      brokerage: 0,
      stt: 0,
      exchangeCharges: 0,
      sebiCharges: 0,
      stampDuty: 0,
      dpCharge: 0,
      gst: 0,
      totalCharges: 0,
      netCashImpact: 0,
    };
  }

  const brokerage =
    segment === 'DELIVERY'
      ? 0 // Zero delivery brokerage (discount broker standard)
      : Math.min(TAX_CONSTANTS.INTRADAY_BROKERAGE_CAP, turnover * TAX_CONSTANTS.INTRADAY_BROKERAGE_RATE);

  const stt =
    segment === 'DELIVERY'
      ? turnover * TAX_CONSTANTS.DELIVERY_STT_RATE
      : side === 'SELL'
      ? turnover * TAX_CONSTANTS.INTRADAY_STT_SELL_RATE
      : 0;

  const exchangeCharges = turnover * TAX_CONSTANTS.NSE_TXN_RATE;
  const sebiCharges = turnover * TAX_CONSTANTS.SEBI_RATE;
  const stampDuty =
    side === 'BUY'
      ? turnover *
        (segment === 'DELIVERY'
          ? TAX_CONSTANTS.DELIVERY_STAMP_BUY_RATE
          : TAX_CONSTANTS.INTRADAY_STAMP_BUY_RATE)
      : 0;

  const dpCharge =
    segment === 'DELIVERY' && side === 'SELL' ? TAX_CONSTANTS.DELIVERY_DP_CHARGE_INCL_GST : 0;

  const gst = (brokerage + exchangeCharges + sebiCharges) * TAX_CONSTANTS.GST_RATE;

  const totalCharges = round2(brokerage + stt + exchangeCharges + sebiCharges + stampDuty + dpCharge + gst);
  const netCashImpact = round2(side === 'BUY' ? turnover + totalCharges : Math.max(0, turnover - totalCharges));

  return {
    turnover: round2(turnover),
    brokerage: round2(brokerage),
    stt: round2(stt),
    exchangeCharges: round2(exchangeCharges),
    sebiCharges: round2(sebiCharges),
    stampDuty: round2(stampDuty),
    dpCharge: round2(dpCharge),
    gst: round2(gst),
    totalCharges,
    netCashImpact,
  };
}

export interface CapitalGainsEstimate {
  grossRealizedProfit: number;
  estimatedChargesPaid: number;
  stcgTax: number;
  ltcgTax: number;
  intradayTax: number;
  totalEstimatedTax: number;
  postTaxNetProfit: number;
  effectiveTaxPct: number;
}

export function estimateCapitalGainsTax(params: {
  shortTermGain: number;
  longTermGain?: number;
  intradayGain?: number;
  chargesPaid: number;
  slabRate?: TaxRegimeSlab;
}): CapitalGainsEstimate {
  const {
    shortTermGain,
    longTermGain = 0,
    intradayGain = 0,
    chargesPaid,
    slabRate = 20,
  } = params;

  const taxableStcg = Math.max(0, shortTermGain);
  const stcgTax = round2(taxableStcg * TAX_CONSTANTS.STCG_RATE);

  const taxableLtcg = Math.max(0, longTermGain - TAX_CONSTANTS.LTCG_EXEMPTION_INR);
  const ltcgTax = round2(taxableLtcg * TAX_CONSTANTS.LTCG_RATE);

  const taxableIntraday = Math.max(0, intradayGain);
  const intradayTax = round2(taxableIntraday * (slabRate / 100));

  const grossRealizedProfit = round2(shortTermGain + longTermGain + intradayGain);
  const totalEstimatedTax = round2(stcgTax + ltcgTax + intradayTax);
  const postTaxNetProfit = round2(grossRealizedProfit - chargesPaid - totalEstimatedTax);
  const effectiveTaxPct =
    grossRealizedProfit > 0 ? round2((totalEstimatedTax / grossRealizedProfit) * 100) : 0;

  return {
    grossRealizedProfit,
    estimatedChargesPaid: round2(chargesPaid),
    stcgTax,
    ltcgTax,
    intradayTax,
    totalEstimatedTax,
    postTaxNetProfit,
    effectiveTaxPct,
  };
}
