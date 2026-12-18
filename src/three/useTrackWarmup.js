import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector4 } from 'three';

// Warm the route and the car separately as each becomes available. Render
// into a tiny viewport before a regular frame, using the real fog, lights
// and canvas colour space. No extra render loop or offscreen framebuffer.
export function useTrackWarmup(root, still, shell) {
  const withLights = !!shell;
  const { gl, camera, scene } = useThree();
  const pending = useRef(false);

  useEffect(() => {
    const group = root.current;
    if (still || !group) return;
    let disposed = false;
    // Compile the scene itself for a light-bearing group so its lights
    // are counted only once in the program cache key.
    gl.compileAsync(withLights ? scene : group, camera, scene).then(() => {
      if (!disposed) pending.current = true;
    }).catch(() => { /* A lost context can fall back to the normal draw. */ });
    return () => { disposed = true; pending.current = false; };
  }, [root, gl, camera, scene, still, withLights]);

  useFrame(() => {
    if (!pending.current) return;
    pending.current = false;
    const group = root.current;
    // A direct deep link may already have drawn the real geometry.
    if (!group || (shell ? shell.current?.visible : group.visible) ||
        gl.getContext().isContextLost()) return;
    const box = gl.getViewport(new Vector4());
    const lens = camera.clone();
    lens.clearViewOffset();
    lens.position.set(0, 3, 6);
    lens.lookAt(0, 0, 0);
    const hidden = [], culled = [];
    group.traverse(o => {
      if (!o.visible) { hidden.push(o); o.visible = true; }
      if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; }
    });
    try {
      gl.setViewport(0, 0, 8, 8);
      gl.render(scene, lens);
    } finally {
      gl.setViewport(box);
      hidden.forEach(o => { o.visible = false; });
      culled.forEach(o => { o.frustumCulled = true; });
    }
  }, -2);
}
