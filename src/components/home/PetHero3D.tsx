import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeroFrame } from '@/components/home/PetHeroPhoto';
import { PetModelView } from '@/components/home/PetModelView';
import type { DogMood } from '@/lib/petModels';
import { usePageVisible } from '@/lib/useLoad';

// 3D side of the home hero. Same frame as the photo; the page inside owns the
// orbit gesture and the button that swaps back. Unmounted when the pager has
// this tab in the background so a hidden WebView isn't spinning WebGL.
export function PetHero3D({
  mood,
  onShowPhoto,
  onTouchLock,
}: {
  mood: DogMood;
  onShowPhoto: () => void;
  onTouchLock: (locked: boolean) => void;
}) {
  const visible = usePageVisible();
  const insets = useSafeAreaInsets();
  // The clip starts 2px above the shell; nudge the button down with it.
  const top = insets.top + 10;

  return (
    <HeroFrame>
      {visible ? <PetModelView mood={mood} top={top} onTouchLock={onTouchLock} onShowPhoto={onShowPhoto} /> : null}
    </HeroFrame>
  );
}
