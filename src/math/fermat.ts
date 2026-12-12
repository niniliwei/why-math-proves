export interface FermatCheckResult {
  a: bigint;
  b: bigint;
  c: bigint;
  n: number;
  left: bigint;
  right: bigint;
  diff: bigint;
  isExact: boolean;
  closestC: bigint;
  relativeError: number;
  mod3Left: number;
  mod3Right: number;
  mod3Disproves: boolean;
}

export function bigIntPow(base: bigint, exp: number): bigint {
  if (exp < 0) throw new Error('Exponent must be non-negative');
  let result = 1n;
  let b = base;
  let e = exp;
  while (e > 0) {
    if (e & 1) result *= b;
    b *= b;
    e >>= 1;
  }
  return result;
}

export function checkFermat(
  aInput: number | bigint,
  bInput: number | bigint,
  cInput: number | bigint,
  n: number,
): FermatCheckResult {
  const a = BigInt(aInput);
  const b = BigInt(bInput);
  const c = BigInt(cInput);
  const left = bigIntPow(a, n) + bigIntPow(b, n);
  const right = bigIntPow(c, n);
  const diff = left - right;

  const approxC = Math.pow(Number(a) ** n + Number(b) ** n, 1 / n);
  const closestC = BigInt(Math.max(1, Math.round(approxC)));
  const relErr =
    right === 0n ? 0 : Math.abs(Number(diff) / Number(right));

  const mod3Left = Number(((left % 3n) + 3n) % 3n);
  const mod3Right = Number(((right % 3n) + 3n) % 3n);

  return {
    a,
    b,
    c,
    n,
    left,
    right,
    diff,
    isExact: diff === 0n,
    closestC,
    relativeError: relErr,
    mod3Left,
    mod3Right,
    mod3Disproves: mod3Left !== mod3Right,
  };
}

/** Famous Simpsons near-miss: 3987^12 + 4365^12 ≈ 4472^12 (fools 10-digit calculators!) */
export const SIMPSONS_NEAR_MISS = checkFermat(3987n, 4365n, 4472n, 12);

/** Famous Euler refutation of Fermat number F_5 = 2^(2^5) + 1 */
export const EULER_FERMAT_REFUTATION = {
  n: 5,
  value: 4294967297n,
  factorA: 641n,
  factorB: 6700417n,
  verified: 641n * 6700417n === (1n << 32n) + 1n,
};
