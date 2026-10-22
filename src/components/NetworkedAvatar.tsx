import { useRapier } from '@react-three/rapier';
import { usePredictLoop, usePredict } from '@/routes/sandbox';

export default function NetworkedAvatar() {
  const { world } = useRapier();
  const predict = usePredict();
  const me = predict?.sim({
    input,
    world: { world, body },
    step: (ctx, w, cmd) => {},
    adopt: (w) => {},
    pose: (w) => {},
  });
}
