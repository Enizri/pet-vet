import { useEffect, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { petModelUrl } from '@/lib/petModels';
import { colors } from '@/lib/theme';

// Interactive 3D pet for the home hero (ticket 016). Google <model-viewer> in a
// WebView: press-drag orbits 360° with inertia. Offline/CDN failure degrades to
// a plain card-colored area — the RN overlay (name, VIEW PROFILE) is drawn by
// the caller.
// Coat swatches: if the GLB ships KHR_materials_variants (the Labrador does),
// a dot per variant appears top-left and swaps the coat instantly — no refetch.
// Touch lock: the page posts lock/unlock on touchstart/touchend so the caller
// can freeze the outer ScrollView while the user orbits (otherwise vertical
// drags sometimes scroll the screen instead of the model).
function html(modelUrl: string, interactive: boolean, anim: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<script type="module" src="https://unpkg.com/@google/model-viewer@4.1.0/dist/model-viewer.min.js"></script>
<style>
  html, body { margin: 0; height: 100%; background: ${colors.cardAlt}; overflow: hidden; }
  model-viewer { width: 100%; height: 100%; --poster-color: ${colors.cardAlt}; }
  #coats { position: absolute; top: 14px; left: 14px; display: flex; gap: 8px; align-items: center; }
  .dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.9);
         box-shadow: 0 1px 3px rgba(0,0,0,0.25); }
  .dot.on { border-color: ${colors.gold}; }
  /* fullscreen: collapsed picker — one circle, bottom-center; tap fans out the coats */
  #coats.collapsed { top: auto; bottom: 120px; left: 0; right: 0; justify-content: center; gap: 10px; transform: translateX(24px); }
  #coats.collapsed .main { width: 34px; height: 34px; border-width: 2.5px; }
  #coats.collapsed .dot:not(.main) { transform: scale(0); opacity: 0; width: 0; margin: 0;
    transition: transform .18s, opacity .18s, width .18s, margin .18s; }
  #coats.collapsed.open .dot:not(.main) { transform: scale(1); opacity: 1; width: 28px; height: 28px; }
</style>
</head>
<body>
<model-viewer
  src="${modelUrl}"
  camera-controls
  ${interactive ? '' : 'disable-zoom disable-pan'}
  interaction-prompt="none"
  shadow-intensity="0.6"
  camera-orbit="35deg 80deg 80%"
  touch-action="none">
</model-viewer>
<div id="coats"></div>
<script>
  const mv = document.querySelector('model-viewer');
  const post = (m) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(m);
  // Animation clips baked into dog.glb: Idle (breathing loop), Walk (loops),
  // Sit (plays once, holds the sit pose). RN swaps via injectJavaScript.
  // Unknown/absent clip names no-op safely.
  let animName = ${JSON.stringify(anim)};
  let sitRaf = 0;
  const applyAnim = () => {
    try {
      cancelAnimationFrame(sitRaf);
      mv.animationName = animName;
      mv.currentTime = 0;
      mv.play(animName === 'Sit' ? { repetitions: 1 } : undefined);
      // Sit holds its final seated frame. model-viewer's repetitions:1 is racy
      // when the clip changes in the same tick (it sometimes loops), so pause at
      // the end of the first pass by watching currentTime — frame-accurate and
      // robust to a stray loop. Idle/Walk just loop.
      if (animName === 'Sit') {
        const hold = () => {
          if (animName !== 'Sit') return;
          if (mv.currentTime >= (mv.duration || 2) - 0.05) { mv.pause(); return; }
          sitRaf = requestAnimationFrame(hold);
        };
        sitRaf = requestAnimationFrame(hold);
      }
    } catch (e) {}
  };
  window.__setAnim = (n) => { animName = n; applyAnim(); };
  mv.addEventListener('load', applyAnim);
  // Freeze the RN ScrollView while a finger is on the page so orbit drags
  // never fall through to page scroll.
  document.addEventListener('touchstart', () => post('lock'), { passive: true });
  document.addEventListener('touchend', () => post('unlock'), { passive: true });
  document.addEventListener('touchcancel', () => post('unlock'), { passive: true });
  // Offered coats (allowlist, in picker order — cream is the default). The GLB
  // also bakes black/choco variants; they're deliberately not offered.
  const coatColors = { cream: '#e6d3a8', golden: '#c1935c' };
  const collapsed = ${interactive};
  mv.addEventListener('load', () => {
    const row = document.getElementById('coats');
    const variants = Object.keys(coatColors).filter((v) => (mv.availableVariants || []).includes(v));
    if (!variants.length) return;
    // The GLB's own default variant may be an unoffered coat — force cream.
    try { mv.variantName = variants[0]; } catch (e) {}
    let busy = false;
    // Coat swaps are guarded: one at a time, next one only after the renderer
    // applied the variant — rapid taps mid-decode crashed the WebView content
    // process on iOS.
    mv.addEventListener('variant-applied', () => { busy = false; });
    const swap = (v, d) => {
      if (busy || mv.variantName === v) return;
      busy = true;
      setTimeout(() => { busy = false; }, 1500); // fallback if variant-applied never fires
      try { mv.variantName = v; } catch (e) { busy = false; return; }
      row.querySelectorAll('.dot').forEach((x) => x.classList.remove('on'));
      d.classList.add('on');
      if (collapsed) { main.style.background = d.style.background; row.classList.remove('open'); }
    };
    let main;
    if (collapsed) {
      row.classList.add('collapsed');
      main = document.createElement('div');
      main.className = 'dot main';
      main.style.background = coatColors[variants[0]] || '#999';
      main.onclick = () => row.classList.toggle('open');
      row.appendChild(main);
    }
    variants.forEach((v, i) => {
      const d = document.createElement('div');
      d.className = 'dot' + (i === 0 ? ' on' : '');
      d.style.background = coatColors[v] || '#999';
      d.onclick = () => swap(v, d);
      row.appendChild(d);
    });
  });
</script>
</body>
</html>`;
}

export function PetModel3D({
  species,
  style,
  interactive = false,
  anim = 'Idle',
  onTouchLock,
}: {
  species: string;
  style?: StyleProp<ViewStyle>;
  /** Enable pinch-zoom and pan (fullscreen viewer). Card mode keeps them off. */
  interactive?: boolean;
  /** Animation clip to play: 'Idle' | 'Walk' | 'Sit'. No-op if the clip is absent. */
  anim?: string;
  /** Called with true while a finger is down on the model, false on release. */
  onTouchLock?: (locked: boolean) => void;
}) {
  // Remount the WebView if its content process dies (iOS jetsam / Android GPU
  // process gone) — the reported "crash" on coat swap; otherwise it stays blank.
  const [webviewKey, setWebviewKey] = useState(0);
  const webviewRef = useRef<WebView>(null);
  // Live clip swap after mount; initial clip is baked into the html so a
  // crash-remount restarts on the right animation too.
  useEffect(() => {
    webviewRef.current?.injectJavaScript(
      `window.__setAnim && window.__setAnim(${JSON.stringify(anim)}); true;`,
    );
  }, [anim]);
  const modelUrl = petModelUrl[species];
  if (!modelUrl) return null;
  return (
    <View style={[{ backgroundColor: colors.cardAlt }, style]}>
      <WebView
        key={webviewKey}
        ref={webviewRef}
        source={{ html: html(modelUrl, interactive, anim) }}
        originWhitelist={['*']}
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures={false}
        onMessage={(e) => onTouchLock?.(e.nativeEvent.data === 'lock')}
        onContentProcessDidTerminate={() => setWebviewKey((k) => k + 1)}
        onRenderProcessGone={() => setWebviewKey((k) => k + 1)}
        style={{ backgroundColor: colors.cardAlt }}
      />
    </View>
  );
}
