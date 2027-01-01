/** View-only helpers for posted monthly facts and saved targets. A target's
 * direction is not stored in the workspace contract, so comparison is neutral
 * (never assign a good/bad judgment merely from the metric name). */
export function compareTarget(current: string | undefined, target: string | null | undefined) {
  if (current === undefined || !target || !current.trim() || !target.trim()) return null;
  const actual=Number(current), wanted=Number(target);
  if (!Number.isFinite(actual) || !Number.isFinite(wanted) || wanted<=0) return null;
  const scale=Math.max(Math.abs(actual),wanted);
  return {actual,wanted,difference:actual-wanted,actualRatio:actual/scale,targetRatio:wanted/scale};
}
export function linkedActionProgress(items:readonly {status:string}[]) {
  const complete=items.filter(item=>item.status==='done').length;
  return {complete,total:items.length,ratio:items.length?complete/items.length:0};
}
