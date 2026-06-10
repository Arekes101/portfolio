import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Image, useCursor } from '@react-three/drei';
import * as THREE from 'three';

const Scene = ({ url }) => {
  const mesh = useRef();
  const [hovered, setHover] = useState(false);
  useCursor(hovered);

  useFrame((state) => {
    const { x, y } = state.mouse;
    if (mesh.current) {
      // Gentle floating animation
      mesh.current.position.y = THREE.MathUtils.lerp(mesh.current.position.y, y * 0.5, 0.1);
      mesh.current.position.x = THREE.MathUtils.lerp(mesh.current.position.x, x * 0.5, 0.1);
      
      // Gentle rotation based on mouse
      mesh.current.rotation.y = THREE.MathUtils.lerp(mesh.current.rotation.y, x * 0.2, 0.1);
      mesh.current.rotation.x = THREE.MathUtils.lerp(mesh.current.rotation.x, -y * 0.2, 0.1);
    }
  });

  return (
    <Image
      ref={mesh}
      url={url}
      transparent
      onPointerOver={() => setHover(true)}
      onPointerOut={() => setHover(false)}
      scale={[100, 140, 1]}
    />
  );
};

const ThreeImage = ({ url }) => {
  return (
    <div className="w-full h-full">
      <Canvas camera={{ position: [0, 0, 50], fov: 110 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        <Scene url={url} />
      </Canvas>
    </div>
  );
};

export default ThreeImage;
