import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils, SRGBColorSpace, TextureLoader } from 'three';

function Portrait({ url, pointer }) {
  const mesh = useRef(null);
  const texture = useLoader(TextureLoader, url, (loader) => loader.setCrossOrigin('anonymous'));
  const { width, height } = texture.image;

  useFrame((_, delta) => {
    const { rotation } = mesh.current;
    rotation.y = MathUtils.damp(rotation.y, pointer.current.x * 0.5, 5, delta);
    rotation.x = MathUtils.damp(rotation.x, pointer.current.y * 0.35, 5, delta);
  });

  return (
    <mesh ref={mesh} scale={[(width / height) * 4.6, 4.6, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} map-colorSpace={SRGBColorSpace} transparent toneMapped={false} />
    </mesh>
  );
}

/** The portrait turns to face the pointer, wherever it is in the window. */
export default function TiltPortrait({ url }) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 50 }} dpr={[1, 2]}>
      <Portrait url={url} pointer={pointer} />
    </Canvas>
  );
}
