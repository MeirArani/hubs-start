import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import RemoteAvatars from './RemoteAvatars';

export default function SpectateRoot() {
  return (
    <>
      <PerspectiveCamera
        position={[-55, 180, 90]}
        rotation-x={-0.9}
        rotation-y={-0.15}
        fov={90}
        makeDefault
      />
      <OrbitControls />
    </>
  );
}
