import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  applyStudioEnvironment,
  ArticulatedPlayerMesh,
  buildArticulatedPlayer,
  buildFootballStadium,
  buildStadiumLighting,
  createConsoleRenderer,
  createPlayerAssetPool,
  createSoccerBallTexture,
  detectSoftwareWebGL,
} from '../three/stadiumBuilder';
import { GraphicsQuality } from '../utils/gameSettings';

export type MenuCameraTarget =
  | 'new_career'
  | 'continue'
  | 'edit'
  | 'create_coach'
  | 'create_club'
  | 'settings';

interface Stadium3DBackdropProps {
  focusedMenu?: MenuCameraTarget;
  quality?: GraphicsQuality;
  primaryColor?: string;
  secondaryColor?: string;
  stadiumName?: string;
  paused?: boolean;
}

const CAMERA_PRESETS: Record<
  MenuCameraTarget,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  new_career: { pos: [-16, 13.5, 34], look: [4, 2.2, 0] },
  continue: { pos: [-6, 9.5, 25], look: [2, 2.0, -2] },
  edit: { pos: [14, 11.0, 29], look: [0, 1.8, -4] },
  create_coach: { pos: [-22, 6.8, 22], look: [0, 2.1, 0] },
  create_club: { pos: [20, 14.5, 32], look: [-3, 2.4, 2] },
  settings: { pos: [0, 24.0, 44], look: [0, 1.5, 0] },
};

// Reusable math objects outside animation loop (zero GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(2, 2, 0);

export const Stadium3DBackdrop: React.FC<Stadium3DBackdropProps> = React.memo(({
  focusedMenu = 'new_career',
  quality = 'alta',
  primaryColor = '#10b981',
  secondaryColor = '#f59e0b',
  stadiumName = 'FOOTBALL MANAGER BRASIL',
  paused = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef<MenuCameraTarget>(focusedMenu);
  const pausedRef = useRef<boolean>(paused);
  const resumeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    focusedRef.current = focusedMenu;
  }, [focusedMenu]);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) {
      resumeRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createConsoleRenderer(container, isSoftwareGl, quality);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071329);
    scene.fog = new THREE.FogExp2(0x071329, 0.0052);
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.2,
      400
    );
    camera.position.set(-16, 13.5, 34);

    buildStadiumLighting(scene, isSoftwareGl, 'modern', quality);

    const stadium = buildFootballStadium({
      renderer,
      homePrimaryHex: primaryColor,
      homeSecondaryHex: secondaryColor,
      awayPrimaryHex: '#38bdf8',
      stadiumLabel: stadiumName,
      quality,
      isSoftwareGl,
    });
    scene.add(stadium.stadiumGroup);

    // Build 3-part Championship Trophy Pedestal near center circle spotlight
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(7.5, 0, 4.5);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.7,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.6,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 1.1, 20), baseMat);
    pedestal.position.y = 0.55;
    const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 0.85, 16), goldMat);
    cupStem.position.y = 1.52;
    const cupBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.25, 0.95, 20, 1, false),
      goldMat
    );
    cupBowl.position.y = 2.3;
    const cupOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), goldMat);
    cupOrb.position.y = 2.95;
    trophyGroup.add(pedestal, cupStem, cupBowl, cupOrb);
    scene.add(trophyGroup);

    // Animated 3D Players warming up / passing ball on the pitch
    const actors: {
      mesh: ArticulatedPlayerMesh;
      baseX: number;
      baseZ: number;
      orbitR: number;
      speed: number;
      phase: number;
    }[] = [];

    const playerPool = createPlayerAssetPool(true);
    const playerSpecs = [
      { color: primaryColor, trim: secondaryColor, pat: 'vertical' as const, num: 10, x: -5, z: -2, r: 4.5, spd: 0.62, ph: 0 },
      { color: primaryColor, trim: secondaryColor, pat: 'vertical' as const, num: 9, x: 3, z: -5, r: 5.2, spd: 0.55, ph: 1.4 },
      { color: primaryColor, trim: secondaryColor, pat: 'vertical' as const, num: 8, x: 1, z: 6, r: 4.0, spd: 0.7, ph: 2.8 },
      { color: '#1d4ed8', trim: '#ffffff', pat: 'sash' as const, num: 7, x: 11, z: -3, r: 5.5, spd: 0.58, ph: 0.9 },
      { color: '#1d4ed8', trim: '#ffffff', pat: 'sash' as const, num: 11, x: -11, z: 4, r: 4.8, spd: 0.65, ph: 3.9 },
      { color: '#f59e0b', trim: '#0f172a', pat: 'solid' as const, num: 1, x: -34, z: 0, r: 1.6, spd: 0.42, ph: 1.1, gk: true },
    ];

    playerSpecs.forEach((spec, idx) => {
      const pMesh = buildArticulatedPlayer({
        primaryColor: spec.color,
        secondaryColor: spec.trim,
        kitPattern: spec.pat,
        shirtNumber: spec.num,
        playerId: `menu_actor_${idx}`,
        socksColor: spec.gk ? '#111827' : spec.color,
        isGoalkeeper: Boolean(spec.gk),
        scale: 1.12,
        castShadow: !isSoftwareGl && quality === 'alta',
        pool: playerPool,
      });
      pMesh.group.position.set(spec.x, 0, spec.z);
      scene.add(pMesh.group);
      actors.push({
        mesh: pMesh,
        baseX: spec.x,
        baseZ: spec.z,
        orbitR: spec.r,
        speed: spec.spd,
        phase: spec.ph,
      });
    });

    // Soccer ball passing between center players
    const ballTex = createSoccerBallTexture(renderer);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 14),
      new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42, metalness: 0.08 })
    );
    ball.position.set(0, 0.32, 0);
    ball.castShadow = !isSoftwareGl && quality === 'alta';
    scene.add(ball);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let isLoopScheduled = false;
    let menuRenderAccum = 0;
    const minRenderInterval = quality === 'desempenho' ? 0.032 : quality === 'media' ? 0.02 : 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : 1;
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      isLoopScheduled = false;
      if (disposed) return;
      if (pausedRef.current || document.hidden) {
        clock.getDelta();
        return;
      }

      const rawDelta = clock.getDelta();
      if (!isSoftwareGl && minRenderInterval > 0) {
        menuRenderAccum += rawDelta;
        if (menuRenderAccum < minRenderInterval) {
          isLoopScheduled = true;
          frameId = requestAnimationFrame(tick);
          return;
        }
        menuRenderAccum = 0;
      }
      const delta = Math.min(0.1, rawDelta || 0.016);
      const elapsed = clock.getElapsedTime();

      // Smooth cinematic camera glide toward hovered menu item preset + gentle breathing orbit
      const preset = CAMERA_PRESETS[focusedRef.current] || CAMERA_PRESETS.new_career;
      _targetPos.set(
        preset.pos[0] + Math.sin(elapsed * 0.22) * 2.4,
        preset.pos[1] + Math.cos(elapsed * 0.17) * 0.6,
        preset.pos[2] + Math.cos(elapsed * 0.19) * 1.8
      );
      _targetLook.set(preset.look[0], preset.look[1], preset.look[2]);

      const dampAlpha = 1 - Math.exp(-3.2 * delta);
      camera.position.lerp(_targetPos, dampAlpha);
      _currentLook.lerp(_targetLook, dampAlpha);
      camera.lookAt(_currentLook);

      // Animate PS2 players running & dribbling with articulated knees & elbows
      actors.forEach((a, idx) => {
        const t = elapsed * a.speed + a.phase;
        const nx = a.baseX + Math.cos(t) * a.orbitR;
        const nz = a.baseZ + Math.sin(t * 1.2) * (a.orbitR * 0.72);
        const dx = -Math.sin(t) * a.orbitR * a.speed;
        const dz = Math.cos(t * 1.2) * (a.orbitR * 0.72) * a.speed * 1.2;

        a.mesh.group.position.set(nx, 0, nz);
        a.mesh.group.rotation.y = Math.atan2(dx, dz);
        a.mesh.bodyGroup.rotation.x = 0.12;

        const stride = Math.sin(elapsed * 6.5 + idx * 1.3);
        a.mesh.leftLeg.rotation.x = stride * 0.58;
        a.mesh.rightLeg.rotation.x = -stride * 0.58;
        a.mesh.leftKnee.rotation.x = Math.max(0.08, -stride * 0.65 + 0.16);
        a.mesh.rightKnee.rotation.x = Math.max(0.08, stride * 0.65 + 0.16);
        a.mesh.leftArm.rotation.x = -stride * 0.45;
        a.mesh.rightArm.rotation.x = stride * 0.45;
        a.mesh.leftElbow.rotation.x = -0.5;
        a.mesh.rightElbow.rotation.x = -0.5;
      });

      // Animate ball bouncing softly between midfielders
      const bAngle = elapsed * 0.85;
      ball.position.x = Math.sin(bAngle) * 7.5;
      ball.position.z = Math.cos(bAngle * 1.3) * 4.5;
      ball.position.y = 0.32 + Math.abs(Math.sin(elapsed * 3.1)) * 0.45;
      ball.rotation.x += delta * 3.4;
      ball.rotation.z += delta * 2.2;

      // Trophy gentle spin
      trophyGroup.rotation.y = elapsed * 0.55;

      // Unified time-sliced stadium crowd, flags & LED boards
      stadium.updateAtmosphere(delta, elapsed, false, isSoftwareGl, quality);

      renderer.render(scene, camera);

      isLoopScheduled = true;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const resumeIfNeeded = () => {
      if (disposed || isLoopScheduled || pausedRef.current || document.hidden) return;
      clock.getDelta();
      isLoopScheduled = true;
      frameId = requestAnimationFrame(tick);
    };
    resumeRef.current = resumeIfNeeded;

    const handleVisibility = () => {
      if (!document.hidden) resumeIfNeeded();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    tick();

    return () => {
      disposed = true;
      resumeRef.current = null;
      document.removeEventListener('visibilitychange', handleVisibility);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      envTex.dispose();
      ballTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          if (obj.geometry && !playerPool.isPoolGeo(obj.geometry)) {
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            if (std.map && !playerPool.isPoolTex(std.map)) std.map.dispose();
            if (std.roughnessMap && !playerPool.isPoolTex(std.roughnessMap)) std.roughnessMap.dispose();
            if (std.emissiveMap && !playerPool.isPoolTex(std.emissiveMap)) std.emissiveMap.dispose();
            m.dispose();
          });
        } else if (obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (obj.material instanceof THREE.PointsMaterial) {
            obj.material.map?.dispose();
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          if (obj.material.map && !playerPool.isPoolTex(obj.material.map)) {
            obj.material.map.dispose();
          }
          obj.material.dispose();
        }
      });
      playerPool.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [quality, primaryColor, secondaryColor, stadiumName]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden"
      aria-hidden="true"
    />
  );
});
