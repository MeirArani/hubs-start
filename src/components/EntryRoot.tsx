import { PerspectiveCamera } from '@react-three/drei';

export default function EntryRoot() {
  return (
    <>
      <PerspectiveCamera
        position={[-55, 180, 90]}
        rotation-x={-0.9}
        rotation-y={-0.15}
        fov={90}
        makeDefault
      />
    </>
  );
}
