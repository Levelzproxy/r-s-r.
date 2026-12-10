import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { useThree } from '@react-three/fiber';
import { AnimationMode, ExpressionId, PropId } from '../types/schema';
import { avatarIdForActor, getAvatarImage } from '../characters/avatarSprites';
import { Emotion, emotionForExpression } from '../characters/emotion';
import { createWordCounterTexture } from './R6Character';

interface AvatarSpriteProps {
  /** Story actor id: 'hero' uses the user's own Roblox avatar. */
  actorId: string;
  position: [number, number, number];
  rotationY: number;
  rotationX?: number;
  rotationZ?: number;
  anim: AnimationMode;
  expression: ExpressionId;
  /** Feeling of the narration line playing now. Drives the body language. */
  emotion?: Emotion;
  prop?: PropId;
  /** Whole-body size multiplier (1 = normal, 0.6 = toddler). */
  scale?: number;
}

// The real avatar PNG is a square. The character fills about 88% of its height,
// so a 6.0 stud plane gives a body close to the old 3D actor height.
const SPRITE = 5.4;
const SPRITE_CENTER_Y = SPRITE / 2;

/**
 * Renders a real Roblox avatar (full-body PNG from the public Roblox thumbnail
 * CDN) as a camera-facing animated character.
 */
export const AvatarSprite: React.FC<AvatarSpriteProps> = ({
  actorId,
  position,
  rotationY,
  rotationX = 0,
  rotationZ = 0,
  anim,
  expression,
  emotion = 'neutral',
  prop = 'none',
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const t = frame / 30;

  // The narration line wins; a keyframe expression is the fallback feeling.
  const feeling: Emotion = emotion === 'neutral' ? emotionForExpression(expression) : emotion;

  const userId = avatarIdForActor(actorId);
  const texture = useMemo(() => {
    const img = getAvatarImage(userId);
    if (!img) return null;
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [userId]);

  const counterTexture = useMemo(() => createWordCounterTexture(prop), [prop]);

  // ---- body language -------------------------------------------------------
  let yOff = 0;
  let xOff = 0;
  let zOff = 0;
  let rollZ = 0;
  let tiltX = 0;
  let squashY = 1;

  if (anim === 'idle' || anim === 'sleep') {
    const breath = Math.sin(t * 1.6);
    yOff = breath * 0.06;
    rollZ = Math.sin(t * 0.9) * 0.012;
    squashY = 1 - breath * 0.006;
  } else if (anim === 'walk') {
    const phase = t * 7.6;
    yOff = Math.abs(Math.sin(phase)) * 0.22;
    rollZ = Math.sin(phase) * 0.03;
    squashY = 1 - Math.abs(Math.cos(phase)) * 0.015;
  } else if (anim === 'sprint') {
    const phase = t * 13.0;
    yOff = Math.abs(Math.sin(phase)) * 0.34;
    rollZ = Math.sin(phase) * 0.05;
    tiltX = 0.05;
  } else if (anim === 'jump') {
    const k = Math.min(1, (t * 30 % 45) / 18);
    yOff = Math.sin(k * Math.PI) * 1.1;
    squashY = 1 + Math.sin(k * Math.PI) * 0.04;
  } else if (anim === 'wave' || anim === 'point' || anim === 'panting') {
    const speed = anim === 'panting' ? 9 : 2;
    yOff = Math.sin(t * speed) * (anim === 'panting' ? 0.1 : 0.05);
    rollZ = Math.sin(t * (anim === 'panting' ? 6 : 1.4)) * 0.02;
  } else if (anim === 'knocked') {
    rollZ = Math.min(1.45, t * 3.2);
    yOff = -0.25;
  } else if (anim === 'celebrate' || anim === 'dance') {
    const beat = t * 8;
    yOff = Math.abs(Math.sin(beat)) * 0.42;
    rollZ = Math.sin(beat * 0.5) * 0.09;
    xOff = Math.sin(beat * 0.5) * 0.12;
    squashY = 1 + Math.sin(beat) * 0.02;
  }

  // ---- reaction to the narration line that is playing now -------------------
  let shakeX = 0;
  let shakeZ = 0;
  let extraY = 0;
  if (feeling === 'shock') {
    shakeX = Math.sin(t * 44) * 0.05;
    extraY = 0.04;
  } else if (feeling === 'panic') {
    shakeX = Math.sin(t * 58) * 0.09;
    shakeZ = Math.cos(t * 37) * 0.03;
  } else if (feeling === 'laugh') {
    extraY = Math.abs(Math.sin(t * 11)) * 0.16;
    squashY *= 1 + Math.sin(t * 11) * 0.02;
  } else if (feeling === 'angry') {
    rollZ += Math.sin(t * 9) * 0.02;
    extraY = -0.05;
    squashY *= 1.02;
  } else if (feeling === 'sad') {
    extraY = -0.16;
    rollZ += 0.03;
  } else if (feeling === 'happy') {
    extraY = Math.abs(Math.sin(t * 3.2)) * 0.05;
  }

  // Face the camera so the avatar is always visible.
  const camYaw = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);

  const counterScale = prop === 'counter_2' || prop === 'counter_1' ? 1.2 : 1.05;

  return (
    <group
      position={[position[0] + xOff + shakeX, position[1] + yOff + extraY, position[2] + zOff]}
      rotation={[rotationX + tiltX, camYaw, rotationZ + rollZ + shakeZ]}
      scale={scale}
    >
      {/* Contact shadow so the avatar sits on the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[1.35, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      {texture ? (
        <mesh position={[0, SPRITE_CENTER_Y, 0]} scale={[1, squashY, 1]} castShadow>
          <planeGeometry args={[SPRITE, SPRITE]} />
          <meshBasicMaterial map={texture} transparent alphaTest={0.05} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ) : (
        // Fallback while the PNG loads: simple block so the scene is not empty.
        <mesh position={[0, 2.6, 0]}>
          <boxGeometry args={[1.6, 5.2, 1.0]} />
          <meshStandardMaterial color="#B9C2CC" />
        </mesh>
      )}

      {/* Golden / red halo (story prop) */}
      {(prop === 'halo_gold' || prop === 'halo_red' || prop === 'counter_0') && (
        <mesh position={[0, 5.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.09, 12, 32]} />
          <meshStandardMaterial
            color={prop === 'halo_red' ? '#EF4444' : '#FDE047'}
            emissive={prop === 'halo_red' ? '#DC2626' : '#FACC15'}
            emissiveIntensity={0.9}
            roughness={0.2}
          />
        </mesh>
      )}

      {/* Floating word-counter hologram (story prop) */}
      {counterTexture && (
        <group position={[0, 6.45 + Math.sin(t * 4) * 0.05, 0]} scale={counterScale}>
          <mesh>
            <planeGeometry args={[1.95, 0.84]} />
            <meshBasicMaterial map={counterTexture} transparent side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};
