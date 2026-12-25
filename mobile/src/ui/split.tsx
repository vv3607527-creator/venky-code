// Responsive split view: the sidebar (Sidebar.tsx) beside the stack on the iPhone Duo (while iOS
// draws the side rail on a wide window), iPadOS (>= 768 pt) and large Android tablets (>= 840 dp).
// The sidebar's collapsed state; its toggle is a header item on the New thread pane and in tasks.
import { useVerticalBarEdgeIOS } from 'expo-status-bar';
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { detailLeftInset, shouldUseSplit } from './layout.ts';

export { shouldUseSplit };

export const useSidebar = create<{ collapsed: boolean }>(() => ({ collapsed: false }));
export const toggleSidebar = () => useSidebar.setState(s => ({ collapsed: !s.collapsed }));

/** True on the iPhone Duo with its side rail on a wide window, on iPadOS (>= 768 pt), or on a
 * large Android tablet (>= 840 dp). Every other phone keeps the single column. */
export function useSplit(): boolean {
  const edge = useVerticalBarEdgeIOS();
  const { width } = useWindowDimensions();
  return shouldUseSplit({ os: Platform.OS, isPad: Platform.OS === 'ios' && Platform.isPad, verticalBarEdge: edge, width });
}

/** Left safe-area inset for screens inside the detail pane: avoids double-padding on Android
 * tablets when the sidebar is open on the left, while leaving iPhone Duo unchanged. */
export function useDetailLeftInset(): number {
  const edge = useVerticalBarEdgeIOS();
  const insets = useSafeAreaInsets();
  const split = useSplit();
  const collapsed = useSidebar(s => s.collapsed);
  return detailLeftInset(insets.left, split, collapsed, edge != null);
}
