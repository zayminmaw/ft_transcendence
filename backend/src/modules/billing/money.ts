// Money columns are DECIMAL(12,2) and travel as strings like '12.50'. Sums are done in whole cents (BigInt) to avoid
// floating point. The column holds ten digits before the point.
const MONEY = /^(-?)(\d{1,10})\.(\d{2})$/;
const MAX_CENTS = 999_999_999_999n;

// Requires exactly two decimals, so a stray '12.5' or '1e3' never reaches a balance.
export function toCents(value: string): bigint {
  const match = MONEY.exec(value);
  if (!match) throw new Error(`"${value}" is not an amount with two decimals.`);
  const cents = BigInt(match[2]) * 100n + BigInt(match[3]);
  return match[1] === '-' ? -cents : cents;
}

// Throws for a value the column couldn't hold rather than storing it wrong.
export function fromCents(cents: bigint): string {
  if (cents > MAX_CENTS || cents < -MAX_CENTS) throw new Error('That amount is more than a balance can hold.');
  const size = cents < 0n ? -cents : cents;
  return `${cents < 0n ? '-' : ''}${size / 100n}.${String(size % 100n).padStart(2, '0')}`;
}
