import React from 'react';
import * as THREE from 'three';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { CharacterId, CharacterKeyframe, CameraShot, ExpressionId, RobloxShortStory, AnimationMode } from './types/schema';
import { R6Character } from './components/R6Character';
import { EnvironmentSwitch } from './environments/Environments';
import { ShortsHUD } from './components/ShortsHUD';
import { CURRENT_STORY } from './story/currentStory';
import { lookForActor } from './characters/look';
import { preloadFaceImages } from './characters/faceImages';
import { preloadAvatarTextures } from './characters/avatarTextures';
import { Emotion, emotionForText } from './characters/emotion';
import { LOCATION_INFO } from './environments/locations';

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function dist3(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function fixAnim(anim: AnimationMode, moving: boolean): AnimationMode {
  if (!moving && (anim === 'walk' || anim === 'sprint')) return 'idle';
  return anim;
}

/** The narration line picks the face. If it has no clear feeling, keep the story face. */
function expressionForEmotion(emotion: Emotion, storyExpression: ExpressionId): ExpressionId {
  switch (emotion) {
    case 'shock':
      return 'shocked';
    case 'panic':
      return 'panic';
    case 'angry':
      return 'angry';
    case 'sad':
      return 'deadpan';
    case 'laugh':
      return 'laugh';
    case 'happy':
      return 'smile';
    default:
      return storyExpression;
  }
}

function evaluateCharacterKeyframes(keyframes: CharacterKeyframe[], frame: number): CharacterKeyframe {
  if (keyframes.length === 1 || frame <= keyframes[0].frame) {
    const k = keyframes[0];
    // No movement possible with a single keyframe: never play a walk cycle.
    return { ...k, anim: fixAnim(k.anim, false) };
  }
  const last = keyframes[keyframes.length - 1];
  if (frame >= last.frame) {
    // Holding the final pose: downgrade walk/sprint to idle.
    return { ...last, anim: fixAnim(last.anim, false) };
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (frame >= k0.frame && frame <= k1.frame) {
      const span = Math.max(1, k1.frame - k0.frame);
      const t = (frame - k0.frame) / span;
      const moving = dist3(k0.position, k1.position) > 0.05;
      return {
        frame,
        position: [
          THREE.MathUtils.lerp(k0.position[0], k1.position[0], t),
          THREE.MathUtils.lerp(k0.position[1], k1.position[1], t),
          THREE.MathUtils.lerp(k0.position[2], k1.position[2], t),
        ],
        rotationY: lerpAngle(k0.rotationY, k1.rotationY, t),
        rotationX: THREE.MathUtils.lerp(k0.rotationX ?? 0, k1.rotationX ?? 0, t),
        rotationZ: THREE.MathUtils.lerp(k0.rotationZ ?? 0, k1.rotationZ ?? 0, t),
        anim: fixAnim(k0.anim, moving),
        expression: k0.expression,
        prop: k0.prop,
        chatBubble: k0.chatBubble,
      };
    }
  }

  return { ...last, anim: fixAnim(last.anim, false) };
}

interface CameraActor {
  position: [number, number, number];
  scale: number;
}

const CameraRig: React.FC<{ shots: CameraShot[]; frame: number; actors: CameraActor[] }> = ({ shots, frame, actors }) => {
  const { camera } = useThree();
  const t = frame / 30;

  const activeShot =
    shots.find((s) => frame >= s.startFrame && frame <= s.endFrame) ||
    shots[shots.length - 1];

  const progress = interpolate(
    frame,
    [activeShot.startFrame, Math.max(activeShot.startFrame + 1, activeShot.endFrame)],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Keep a tiny hand-held drift, but never let it jitter: 0.05 stud shake at
  // 30 fps reads as a glitch, not as camera work.
  const shakeAmp = Math.min(activeShot.shake ?? 0, 0.012);
  const shakeX = shakeAmp ? Math.sin(t * 1.1) * shakeAmp : 0;
  const shakeY = shakeAmp ? Math.cos(t * 1.4) * shakeAmp : 0;

  let camX = THREE.MathUtils.lerp(activeShot.fromPos[0], activeShot.toPos[0], progress) + shakeX;
  let camY = THREE.MathUtils.lerp(activeShot.fromPos[1], activeShot.toPos[1], progress) + shakeY;
  let camZ = THREE.MathUtils.lerp(activeShot.fromPos[2], activeShot.toPos[2], progress);

  const targetX = THREE.MathUtils.lerp(activeShot.fromTarget[0], activeShot.toTarget[0], progress);
  const targetY = THREE.MathUtils.lerp(activeShot.fromTarget[1], activeShot.toTarget[1], progress);
  const targetZ = THREE.MathUtils.lerp(activeShot.fromTarget[2], activeShot.toTarget[2], progress);

  // Auto framing: keep every actor near the shot inside the frame. A shot
  // that is authored for one actor must not cut the head of the actor who
  // stands closer to the camera. Pull the camera back along its own view
  // line until head and feet fit.
  const fov = activeShot.fov ?? 46;
  let dx = camX - targetX;
  let dy = camY - targetY;
  let dz = camZ - targetZ;
  const dist0 = Math.hypot(dx, dy, dz);
  if (dist0 > 0.01) {
    const fx = -dx / dist0;
    const fy = -dy / dist0;
    const fz = -dz / dist0;
    // right = forward x up (0,1,0)
    let rx = -fz;
    let rz = fx;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl;
    rz /= rl;
    const ux = -rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy;
    const vFov = (fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (9 / 16));
    const tanV = Math.tan(vFov / 2);
    const tanH = Math.tan(hFov / 2);
    let back = 0;
    for (const a of actors) {
      const [ax, ay, az] = a.position;
      if (ay < -10) continue;
      if (Math.hypot(ax - targetX, az - targetZ) > 22) continue;
      const head = [ax, ay + 8.6 * a.scale, az];
      const feet = [ax, ay - 0.15, az];
      for (const p of [head, feet]) {
        const px = p[0] - targetX;
        const py = p[1] - targetY;
        const pz = p[2] - targetZ;
        const lateral = Math.abs(px * rx + pz * rz);
        const vert = Math.abs(px * ux + py * uy + pz * uz);
        const depth = px * fx + py * fy + pz * fz;
        back = Math.max(back, lateral / tanH - (dist0 - depth), vert / tanV - (dist0 - depth));
      }
    }
    back = Math.min(back, 12);
    if (back > 0.02) {
      camX = targetX + dx * ((dist0 + back) / dist0);
      camY = targetY + dy * ((dist0 + back) / dist0);
      camZ = targetZ + dz * ((dist0 + back) / dist0);
    }
  }

  camera.position.set(camX, camY, camZ);
  if ('fov' in camera && activeShot.fov) {
    (camera as THREE.PerspectiveCamera).fov = activeShot.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(targetX, targetY, targetZ);

  return null;
};

export const RobloxShortComposition: React.FC<{ story?: RobloxShortStory; shadows?: boolean }> = ({
  story = CURRENT_STORY,
  shadows = true,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Block the first frame until the face images are decoded.
  const [faceHandle] = React.useState(() => delayRender('faces'));
  const [avatarHandle] = React.useState(() => delayRender('avatars'));
  React.useEffect(() => {
    preloadFaceImages().then(() => continueRender(faceHandle));
  }, [faceHandle]);
  React.useEffect(() => {
    preloadAvatarTextures().then(() => continueRender(avatarHandle));
  }, [avatarHandle]);

  const currentScene =
    story.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    story.scenes[story.scenes.length - 1];

  // The narration line playing now sets the feeling, so the body language
  // always matches what the narrator says.
  const activeCaption = story.captions.find((c) => frame >= c.startFrame && frame < c.endFrame);
  const emotion = emotionForText(activeCaption?.text);
  const talking = Boolean(activeCaption);

  const exterior = LOCATION_INFO[currentScene.location]?.exterior ?? false;
  const overview = currentScene.location === 'town_overview';
  const skyColor = currentScene.skyColor || (currentScene.isNight ? '#090D16' : exterior ? '#38BDF8' : '#1E293B');
  const fogRange: [number, number] = overview ? [140, 360] : exterior ? [55, 190] : [26, 68];

  // Evaluate every actor once per frame. The camera uses the same data as the
  // renderer so it can keep heads and feet inside the frame.
  const actorStates = (Object.entries(currentScene.characters) as [CharacterId, CharacterKeyframe[]][])
    .map(([charId, keyframes]) => {
      if (!keyframes || keyframes.length === 0) return null;
      return {
        charId,
        state: evaluateCharacterKeyframes(keyframes, frame),
        look: lookForActor(charId, story.cast),
      };
    })
    .filter((v): v is { charId: CharacterId; state: CharacterKeyframe; look: ReturnType<typeof lookForActor> } => v !== null);

  return (
    <AbsoluteFill style={{ backgroundColor: skyColor }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={shadows}
        camera={{ fov: 46, near: 0.1, far: 500, position: [0, 5, 10] }}
      >
        <color attach="background" args={[skyColor]} />
        <fog attach="fog" args={[skyColor, fogRange[0], fogRange[1]]} />

        {/* Dynamic Camera Rig */}
        <CameraRig
          shots={currentScene.cameraShots}
          frame={frame}
          actors={actorStates.map((a) => ({ position: a.state.position, scale: a.look.scale ?? 1 }))}
        />

        {/* Roblox Studio Style Lighting */}
        <ambientLight
          intensity={currentScene.isNight ? 0.35 : 0.55}
          color={currentScene.isNight ? '#94A3B8' : '#E2E8F0'}
        />
        <hemisphereLight args={['#E2E8F0', '#64748B', 0.35]} position={[0, 25, 0]} />
        <directionalLight
          key={overview ? 'sun-overview' : exterior ? 'sun-exterior' : 'sun-interior'}
          position={overview ? [60, 110, 70] : exterior ? [24, 44, 28] : [12, 22, 14]}
          intensity={currentScene.isNight ? 0.8 : 1.4}
          color={currentScene.isNight ? '#CBD5E1' : '#FFF7ED'}
          castShadow
          shadow-mapSize-width={overview ? 1024 : 512}
          shadow-mapSize-height={overview ? 1024 : 512}
          shadow-camera-left={overview ? -110 : exterior ? -30 : -18}
          shadow-camera-right={overview ? 110 : exterior ? 30 : 18}
          shadow-camera-top={overview ? 110 : exterior ? 30 : 18}
          shadow-camera-bottom={overview ? -110 : exterior ? -30 : -18}
          shadow-camera-far={overview ? 260 : 120}
          shadow-bias={-0.0004}
        />

        {/* Active 3D location (town anchor or interior set) */}
        <EnvironmentSwitch
          location={currentScene.location}
          isNight={currentScene.isNight}
          variant={currentScene.variant}
          boardText={currentScene.boardText}
          schoolName={currentScene.schoolName}
        />

        {/* Active R6 Characters in Scene */}
        {actorStates.map(({ charId, state, look }) => (
          <R6Character
            key={charId}
            look={look}
            position={state.position}
            rotationY={state.rotationY}
            rotationX={state.rotationX}
            rotationZ={state.rotationZ}
            anim={state.anim}
            expression={expressionForEmotion(emotion, state.expression)}
            talking={talking && charId === 'hero'}
            prop={state.prop}
          />
        ))}
      </ThreeCanvas>

      {/* 2D Shorts Captions, Leaderboard & Chat Bubbles */}
      <ShortsHUD story={story} />

      {/* Voice + music + SFX, mixed by scripts/generate-kokoro-tts.py */}
      <Audio src={staticFile('soundtrack.wav')} />
    </AbsoluteFill>
  );
};
