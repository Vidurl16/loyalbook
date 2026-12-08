/**
 * Pure points maths, shared by server and client. Earning and redeeming are
 * configured independently:
 *   earn:   pointsPerUnit points for every currencyUnitAmount rand spent
 *   redeem: redemptionRate points are worth redemptionValue rand
 */
export type PointsConfig = {
  pointsPerUnit: number;
  currencyUnitAmount: number;
  redemptionRate: number;
  redemptionValue: number;
};

/** Points a treatment at this price earns (whole points, rounded down). */
export function pointsEarnedFor(price: number, c: Pick<PointsConfig, "pointsPerUnit" | "currencyUnitAmount">): number {
  if (!(price > 0) || !(c.currencyUnitAmount > 0) || !(c.pointsPerUnit > 0)) return 0;
  return Math.floor((price / c.currencyUnitAmount) * c.pointsPerUnit);
}

/** Rand value of a number of points, rounded to the nearest rand. */
export function pointsToRand(points: number, c: Pick<PointsConfig, "redemptionRate" | "redemptionValue">): number {
  if (!(points > 0) || !(c.redemptionRate > 0) || !(c.redemptionValue > 0)) return 0;
  return Math.round((points / c.redemptionRate) * c.redemptionValue);
}
