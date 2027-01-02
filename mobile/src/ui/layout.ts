// Pure responsive layout helpers for iPhone Duo, iPadOS and large Android tablets.
// Kept free of React Native / Expo imports so Node unit tests can import them directly.

export const DUO_SPLIT_WIDTH = 700;
export const IPAD_SPLIT_WIDTH = 768;
export const ANDROID_TABLET_SPLIT_WIDTH = 840;

export const SIDEBAR_SHARE = 0.32;
export const SIDEBAR_MIN_WIDTH = 300;
export const SIDEBAR_MAX_WIDTH = 380;

export const READABLE_MAX_WIDTH = 680;
export const TRANSCRIPT_MAX_WIDTH = 760;
export const SHEET_MAX_WIDTH = 620;
export const SIGN_IN_MAX_WIDTH = 480;

export interface SplitInput {
  os: string;
  isPad?: boolean;
  verticalBarEdge?: string | null;
  width: number;
}

/** True when the app should show the sidebar beside the detail pane:
 *  - iPhone Duo while iOS draws the side rail on a wide window (>= 700 pt)
 *  - iPadOS at >= 768 pt (portrait, landscape, wide Split View or Stage Manager)
 *  - Large Android tablets at >= 840 dp
 *  Every other phone (and narrow iPad Slide Over / Split View) keeps the single column. */
export function shouldUseSplit({ os, isPad = false, verticalBarEdge = null, width }: SplitInput): boolean {
  if (!Number.isFinite(width) || width <= 0) return false;
  if (verticalBarEdge != null && width >= DUO_SPLIT_WIDTH) return true;
  if (os === 'ios' && isPad && width >= IPAD_SPLIT_WIDTH) return true;
  if (os === 'android' && width >= ANDROID_TABLET_SPLIT_WIDTH) return true;
  return false;
}

/** Sidebar width clamped so ultra-wide tablets don't over-stretch the thread list. */
export function sidebarWidthFor(windowWidth: number): number {
  if (!Number.isFinite(windowWidth) || windowWidth <= 0) return SIDEBAR_MIN_WIDTH;
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, Math.round(windowWidth * SIDEBAR_SHARE)));
}

/** Horizontal padding that keeps content within maxWidth while letting scrollbars stay at the outer edge. */
export function readablePaddingX(containerWidth: number, maxWidth = READABLE_MAX_WIDTH, minPadding = 16): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return minPadding;
  return Math.max(minPadding, Math.round((containerWidth - maxWidth) / 2));
}

/** Left safe-area inset for the detail pane. iPhone Duo keeps its existing rail inset handling;
 *  on iPadOS/Android tablets, an open sidebar already occupies insets.left. */
export function detailLeftInset(insetsLeft: number, split: boolean, collapsed: boolean, hasVerticalBarEdge: boolean): number {
  if (hasVerticalBarEdge) return insetsLeft;
  return split && !collapsed ? 0 : insetsLeft;
}
