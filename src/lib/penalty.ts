import { getStudentInvestmentBalance, type StudentEconomyState } from './studentEconomy.js';

export type PenaltyTier = 1 | 2 | 3;

export const PENALTY_FLAT_AMOUNT = 50;
export const PENALTY_FLAT_THRESHOLD = 100;

export const isPenaltyTier = (value: unknown): value is PenaltyTier => (
  value === 1 || value === 2 || value === 3
);

export const getStudentTotalAssets = (
  wallet: number,
  state: Pick<StudentEconomyState, 'deposit' | 'investments'>,
): number => wallet + state.deposit + getStudentInvestmentBalance(state);

export const calculatePenaltyAmount = (totalAssets: number, tier: PenaltyTier): number => {
  if (totalAssets <= PENALTY_FLAT_THRESHOLD) return PENALTY_FLAT_AMOUNT;
  if (tier === 1) return Math.floor(totalAssets / 4);
  if (tier === 2) return Math.floor(totalAssets / 2);
  return totalAssets;
};
