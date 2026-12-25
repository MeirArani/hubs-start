import { Canvas } from '@react-three/fiber';
import Hub from './Hub';

export default function HubCanvasRoot() {
  return (
    <Canvas>
      <Hub></Hub>
    </Canvas>
  );
}
