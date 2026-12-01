import { I18nManager } from 'react-native';
import { colors } from '@/lib/theme';

// Home-hero 3D dog. CC0 Siberian Husky (black and white): a still standing
// pose with no skeleton, so the vaccine line is text only. ponytail: hotlinked
// from the 3DAssets CDN.
const DOG_MODEL_URL = 'https://cdn.3dassets.dev/assets/28145/v1/model.glb';
const CAMERA_ORBIT = '28deg 75deg auto';

export type DogMood = 'happy' | 'sad';

// Happy once any vaccine on this pet has a date. No row, or a row with no
// date, stays the missing-date line. The mesh does not change.
export function dogMood(events: { type: string; occurred_at: string | null }[]): DogMood {
  return events.some((event) => event.type === 'vaccine' && !!event.occurred_at) ? 'happy' : 'sad';
}

export function petModelAvailable(species: string): boolean {
  return species === 'Dog';
}

export type ModelViewProps = {
  mood: DogMood;
  // Distance from the top of the hero to the Photo button, already past the notch.
  top: number;
  onTouchLock: (locked: boolean) => void;
  onShowPhoto: () => void;
};

// Messages the viewer page posts: lock/unlock the outer scroll while a finger
// is on the model, or swap back to the pet photo.
export function handleModelMessage(data: string, onTouchLock: (locked: boolean) => void, onShowPhoto: () => void) {
  if (data === 'lock') onTouchLock(true);
  else if (data === 'unlock') onTouchLock(false);
  else if (data === 'photo') {
    onTouchLock(false);
    onShowPhoto();
  }
}

function esc(value: string): string {
  return value.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch);
}

// Page hosted in the native WebView and, on web, in an iframe. Google
// model-viewer is the viewer the old hero used: drag orbits, the Photo button
// is inside the page so it stays tappable above the GL surface.
export function dogModelHtml(top: number, label: string, caption: string): string {
  const buttonTop = Math.max(0, Math.round(top));
  return `<!DOCTYPE html>
<html dir="${I18nManager.isRTL ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<script type="module" src="https://unpkg.com/@google/model-viewer@4.1.0/dist/model-viewer.min.js"></script>
<style>
  html, body { margin: 0; height: 100%; background: ${colors.cardAlt}; overflow: hidden; }
  model-viewer { width: 100%; height: 100%; background: ${colors.cardAlt}; --poster-color: ${colors.cardAlt}; }
  button, .caption {
    position: absolute; z-index: 2;
    background: ${colors.card}; color: ${colors.ink};
    border: 1px solid ${colors.border}; border-radius: 30px;
    font: 700 12px/1 sans-serif;
  }
  button { top: ${buttonTop}px; inset-inline-end: 16px; padding: 8px 14px; }
  .caption { left: 16px; right: 16px; bottom: 28px; text-align: center; padding: 8px 12px; }
</style>
</head>
<body>
<model-viewer
  src="${DOG_MODEL_URL}"
  camera-controls
  disable-pan
  interaction-prompt="none"
  shadow-intensity="0.55"
  exposure="1"
  camera-orbit="${CAMERA_ORBIT}"
  touch-action="none">
</model-viewer>
<button type="button" id="photo">${esc(label)}</button>
<div class="caption">${esc(caption)}</div>
<script>
  const post = (m) => {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(m);
    else window.parent.postMessage(m, '*');
  };
  const mv = document.querySelector('model-viewer');
  mv.addEventListener('pointerdown', () => post('lock'));
  const unlock = () => post('unlock');
  window.addEventListener('pointerup', unlock);
  window.addEventListener('pointercancel', unlock);
  document.getElementById('photo').addEventListener('click', (e) => {
    e.stopPropagation();
    post('photo');
  });
</script>
</body>
</html>`;
}
