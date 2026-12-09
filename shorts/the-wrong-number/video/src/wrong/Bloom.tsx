import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from "postprocessing";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

// Manual postprocessing chain (render -> bloom). @react-three/postprocessing's
// <EffectComposer> renders black under Remotion's manual frame loop, so we
// drive `postprocessing` ourselves and size it from the real canvas.
export const BloomPass: React.FC<{ intensity: number; width: number; height: number }> = ({
  intensity,
  width,
  height,
}) => {
  const { gl, scene, camera } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      intensity,
      luminanceThreshold: 0.92,
      luminanceSmoothing: 0.2,
      mipmapBlur: true,
      radius: 0.6,
    });
    c.addPass(new EffectPass(camera, bloom));
    return c;
  }, [gl, scene, camera, intensity]);
  useEffect(() => {
    composer.setSize(width, height, false);
    return () => composer.dispose();
  }, [composer, width, height]);
  useFrame(() => {
    composer.setSize(width, height, false);
    composer.render();
  }, 1);
  return null;
};
