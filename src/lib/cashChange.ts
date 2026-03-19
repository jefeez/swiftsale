import { roundBRL, sumBRL, toCents } from '@/lib/money';

/**
 * Troco em Real: decomposição com mínimo de peças.
 *
 * O sistema de denominações do BRL é canônico; o algoritmo guloso (maior valor primeiro)
 * sempre produz a menor quantidade total de cédulas e moedas — equivalente à programação dinâmica.
 * Cálculo em centavos evita erro de ponto flutuante.
 */

export type CashDenomination = {
  /** Valor unitário em reais */
  value: number;
  count: number;
  /** Cédula ou moeda */
  kind: 'note' | 'coin';
  /** Texto para exibição curta */
  label: string;
};

export type ChangeBreakdownSummary = {
  notes: CashDenomination[];
  coins: CashDenomination[];
  /** Total de cédulas + moedas a manusear */
  totalPieces: number;
  piecesNotes: number;
  piecesCoins: number;
  /** Soma dos subtotais (conferência) */
  sumReais: number;
};

/** Valores em centavos, do maior para o menor (circulação usual). */
const DENOMS_CENTS: { cents: number; kind: 'note' | 'coin'; label: string }[] = [
  { cents: 20000, kind: 'note', label: 'R$ 200' },
  { cents: 10000, kind: 'note', label: 'R$ 100' },
  { cents: 5000, kind: 'note', label: 'R$ 50' },
  { cents: 2000, kind: 'note', label: 'R$ 20' },
  { cents: 1000, kind: 'note', label: 'R$ 10' },
  { cents: 500, kind: 'note', label: 'R$ 5' },
  { cents: 200, kind: 'note', label: 'R$ 2' },
  { cents: 100, kind: 'coin', label: 'R$ 1' },
  { cents: 50, kind: 'coin', label: 'R$ 0,50' },
  { cents: 25, kind: 'coin', label: 'R$ 0,25' },
  { cents: 10, kind: 'coin', label: 'R$ 0,10' },
  { cents: 5, kind: 'coin', label: 'R$ 0,05' },
  { cents: 1, kind: 'coin', label: 'R$ 0,01' },
];

/**
 * Decompõe o troco usando o mínimo possível de peças (guloso otimizado para o Real).
 */
export function breakDownChangeBRL(changeReais: number): CashDenomination[] {
  if (!Number.isFinite(changeReais) || changeReais <= 0) return [];

  let cents = toCents(changeReais);
  if (cents <= 0) return [];

  const out: CashDenomination[] = [];

  for (const d of DENOMS_CENTS) {
    if (cents < d.cents) continue;
    const count = Math.floor(cents / d.cents);
    if (count <= 0) continue;
    cents -= count * d.cents;
    out.push({
      value: d.cents / 100,
      count,
      kind: d.kind,
      label: d.label,
    });
    if (cents === 0) break;
  }

  return out;
}

/**
 * Agrupa o breakdown por cédulas/moedas e totais — útil para UI compacta.
 */
export function summarizeChangeBreakdown(rows: CashDenomination[]): ChangeBreakdownSummary {
  const notes = rows.filter((r) => r.kind === 'note');
  const coins = rows.filter((r) => r.kind === 'coin');
  const piecesNotes = notes.reduce((s, r) => s + r.count, 0);
  const piecesCoins = coins.reduce((s, r) => s + r.count, 0);
  const sumReais = rows.reduce((s, r) => s + r.value * r.count, 0);
  return {
    notes,
    coins,
    totalPieces: piecesNotes + piecesCoins,
    piecesNotes,
    piecesCoins,
    sumReais: roundBRL(sumReais),
  };
}

/** Soma total recebida em dinheiro (pagamentos já adicionados + valor em digitação, se for dinheiro). */
export function sumCashReceived(
  payments: { method: string; amount: number }[],
  currentMethod: string,
  draftAmount: number,
): number {
  const fromList = sumBRL(...payments.filter((p) => p.method === 'cash').map((p) => p.amount));
  const draft = currentMethod === 'cash' && draftAmount > 0 ? draftAmount : 0;
  return sumBRL(fromList, draft);
}
