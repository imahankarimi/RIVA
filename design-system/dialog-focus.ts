/** DOM-only dialog behavior for custom overlays. Native <dialog>.showModal()
 * already supplies top-layer focus and should not be given a second trap. */
const FOCUSABLE = [
  "a[href]", "button:not([disabled])", "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])", "textarea:not([disabled])", "[contenteditable=true]", "[tabindex]:not([tabindex='-1'])",
].join(",");

export function dialogTabStops(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(node => {
    if (node.tabIndex < 0 || node.closest("[inert],[hidden],[aria-hidden=true]") || node.getAttribute("aria-disabled") === "true") return false;
    if (node.matches(":disabled")) return false;
    if (!node.getClientRects().length) return false;
    return getComputedStyle(node).visibility !== "hidden";
  });
}

export function focusDialog(dialog: HTMLElement) {
  if (dialog.contains(document.activeElement)) return;
  // Focus the container first: it announces the context without activating
  // the primary action, and a first Tab moves to the first real control.
  dialog.focus({ preventScroll: true });
}

export function containDialogTab(event: KeyboardEvent, dialog: HTMLElement) {
  if (event.key !== "Tab") return;
  const elements = dialogTabStops(dialog);
  const active = document.activeElement;
  const first = elements[0], last = elements[elements.length-1];
  if (!first || !last) { event.preventDefault(); dialog.focus({ preventScroll: true }); return; }
  if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
    event.preventDefault(); last.focus({ preventScroll: true });
  } else if (!event.shiftKey && (active === last || active === dialog || !dialog.contains(active))) {
    event.preventDefault(); first.focus({ preventScroll: true });
  }
}

export function isTopDialog(dialog: HTMLElement) {
  const active = Array.from(document.querySelectorAll<HTMLElement>("[role=dialog][aria-modal=true], dialog[open]"))
    .filter(node => node.getClientRects().length && !node.closest("[inert],[hidden],[aria-hidden=true]"));
  return active.at(-1) === dialog;
}
