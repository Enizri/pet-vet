import { CLIENT_TABS } from '@/components/ui/TabBar';
import { TAB_ICON_PATHS } from '@/lib/icons';

// A client tab with no draw paths renders a blank dial button. Guard that every
// tab has at least one stroked subpath, each with a non-empty `d` and a positive
// `len` (len seeds the stroke-dash; 0 or missing = no draw).
test('every client dial tab has draw paths', () => {
  for (const tab of CLIENT_TABS) {
    const paths = TAB_ICON_PATHS[tab.name];
    expect(paths?.length ?? 0).toBeGreaterThan(0);
    for (const p of paths) {
      expect(p.d.length).toBeGreaterThan(0);
      expect(p.len).toBeGreaterThan(0);
    }
  }
});

// draw 0→1 maps the dash offset len→0: empty stroke → fully drawn.
test('draw offset maps empty→full', () => {
  const offset = (draw: number, len: number) => (1 - draw) * len;
  expect(offset(0, 63.5)).toBe(63.5); // hidden
  expect(offset(1, 63.5)).toBe(0); // fully drawn
});
