import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';

interface MouseData {
  movementX: number;
  movementY: number;
}

const Reject = 2;

export default function useMouse() {
  const mouse = useRef<MouseData>({ movementX: 0, movementY: 0 });
  useEffect(() => {
    document.addEventListener('click', lockPointer);
    document.addEventListener('pointerlockchange', lockChange);
    return () => {
      document.removeEventListener('mousemove', updatePosition);
      document.removeEventListener('click', lockPointer);
      document.removeEventListener('pointerlockchange', lockChange);
    };
  }, []);

  const lockPointer = async () => {
    if (!document.pointerLockElement) {
      await document.body.requestPointerLock({
        unadjustedMovement: true,
      });
    }
  };

  const lockChange = () => {
    if (document.pointerLockElement === document.body) {
      console.log('The pointer is now locked');
      document.addEventListener('mousemove', updatePosition);
      return;
    }
    console.log('The pointer is now unlocked');
    document.removeEventListener('mousemove', updatePosition);
  };

  const updatePosition = (e: MouseEvent) => {
    mouse.current.movementX = Math.abs(e.movementX) > Reject ? e.movementX : 0;
    mouse.current.movementY = Math.abs(e.movementY) > Reject ? e.movementY : 0;
  };
  //   useFrame(() => {
  //     // Reset data to 0 after regular useFrame calls;
  //     mouse.current.movementX = 0;
  //     mouse.current.movementY = 0;
  //   });
  return mouse.current;
}
