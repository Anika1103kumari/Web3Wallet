/** Floating pill tab bar layout — used so screens clear the overlay. */
export const FLOATING_TAB_BAR_PILL_HEIGHT = 66;
export const FLOATING_TAB_BAR_BOTTOM_GAP = 12;
/** Extra breathing room above the pill. */
export const FLOATING_TAB_BAR_CONTENT_GAP = 16;

/** Total bottom inset needed so content sits above the floating tab bar. */
export function getFloatingTabBarClearance(safeBottomInset: number): number {
  return (
    safeBottomInset +
    FLOATING_TAB_BAR_BOTTOM_GAP +
    FLOATING_TAB_BAR_PILL_HEIGHT +
    FLOATING_TAB_BAR_CONTENT_GAP
  );
}
