import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { useCurrentFrame } from 'remotion';
import { HairSystem } from './HairSystem';
import { AnimationMode, ExpressionId, PropId } from '../types/schema';
import {
  CHARACTER_PRESETS,
  CharacterLook,
  normalizeAccessories,
  resolveColor,
  resolveHairColors,
  resolveSkin,
} from '../characters/look';
import { createJeansTexture, createSleeveTexture, createTopTexture, shade, sleeveColorFor } from '../characters/clothing';
import { FacialHairMesh, HeadAccessory } from '../characters/Accessories';
import { getFaceImage } from '../characters/faceImages';
import { getRegionTexture, SHIRT_REGIONS, PANTS_FRONT_REGION, PANTS_LEFT_FRONT_REGION } from '../characters/avatarTextures';

interface R6CharacterProps {
  /** Full look from the character constructor (see src/characters/look.ts). */
  look?: CharacterLook;
  position: [number, number, number];
  rotationY: number;
  rotationX?: number;
  rotationZ?: number;
  anim: AnimationMode;
  expression: ExpressionId;
  /** True while this scene's narration line is playing: hands and head move. */
  talking?: boolean;
  prop?: PropId;
}

interface FaceExtras {
  freckles?: boolean;
  blush?: boolean;
  stubble?: string;
}


function createFaceTexture(_skinColor: string, expression: ExpressionId, extras: FaceExtras = {}, visor = false): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Transparent background: this texture is drawn as a face decal on the head.
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const ink = '#151515';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // The hero's own Roblox face: a dark visor with glowing cyan eyes.
  if (visor) {
    ctx.fillStyle = '#0B0E14';
    ctx.beginPath();
    ctx.roundRect(w * 0.14, cy - 104, w * 0.72, 136, 32);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(w * 0.2, cy - 138, w * 0.23, 24, 11);
    ctx.roundRect(w * 0.57, cy - 138, w * 0.23, 24, 11);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.36, cy - 34, 52, 38, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.64, cy - 34, 52, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#062A33';
    ctx.beginPath();
    ctx.ellipse(w * 0.36, cy - 34, 20, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.64, cy - 34, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(w * 0.35, cy - 44, 7, 0, Math.PI * 2);
    ctx.arc(w * 0.63, cy - 44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy + 70, 48, 0.18 * Math.PI, 0.82 * Math.PI, false);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Freckles and blush sit under the eyes.
  if (extras.stubble) {
    ctx.fillStyle = extras.stubble;
    ctx.globalAlpha = 0.4;
    let sd = 7;
    const rnd = () => {
      sd = (sd * 16807) % 2147483647;
      return (sd - 1) / 2147483646;
    };
    for (let i = 0; i < 900; i++) {
      const a = rnd() * Math.PI;
      const r = Math.sqrt(rnd());
      const x = cx + Math.cos(a) * r * 200;
      const y = cy + 62 + Math.sin(a) * r * 150;
      if (Math.abs(x - cx) < 70 && y < cy + 108) continue;
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  if (extras.blush) {
    ctx.fillStyle = '#F472B6';
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(cx - 132, cy + 26, 44, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 132, cy + 26, 44, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (extras.freckles) {
    ctx.fillStyle = '#9A5B34';
    ctx.globalAlpha = 0.65;
    const dots = [[-146, 8], [-124, 22], [-104, 6], [-136, 34], [-102, 32], [146, 8], [124, 22], [104, 6], [136, 34], [102, 32]];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- eyes -------------------------------------------------------------
  type EyeStyle = 'open' | 'wide' | 'narrow' | 'happy' | 'closed';
  const eye = (ex: number, style: EyeStyle) => {
    const ew = style === 'wide' ? 56 : style === 'narrow' ? 46 : 50;
    const eh = style === 'wide' ? 64 : style === 'narrow' ? 42 : 56;
    if (style === 'closed' || style === 'happy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 13;
      ctx.beginPath();
      if (style === 'happy') ctx.arc(ex, cy - 22, 34, 1.12 * Math.PI, 1.88 * Math.PI, false);
      else ctx.arc(ex, cy - 34, 30, 0.12 * Math.PI, 0.88 * Math.PI, false);
      ctx.stroke();
      return;
    }
    // white
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, cy - 36, ew, eh, 0, 0, Math.PI * 2);
    ctx.fill();
    // pupil (always present)
    ctx.fillStyle = ink;
    const pr = style === 'wide' ? 15 : 20;
    ctx.beginPath();
    ctx.ellipse(ex, cy - 30, pr, pr * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    // highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 8, cy - 44, 7, 0, Math.PI * 2);
    ctx.fill();
    // upper lid line
    if (style === 'narrow') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(ex - ew + 4, cy - 54);
      ctx.lineTo(ex + ew - 4, cy - 54);
      ctx.stroke();
    }
  };

  const brow = (ex: number, inner: number, outer: number) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 16;
    ctx.beginPath();
    const s = ex < cx ? 1 : -1;
    ctx.moveTo(ex - s * 34, cy - 114 + outer);
    ctx.lineTo(ex + s * 30, cy - 118 + inner);
    ctx.stroke();
  };

  // ---- mouth ------------------------------------------------------------
  const smile = (r = 82, lw = 20) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy + 18, r, 0.2 * Math.PI, 0.8 * Math.PI, false);
    ctx.stroke();
  };
  const frown = (r = 74, lw = 20) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy + 132, r, 1.2 * Math.PI, 1.8 * Math.PI, false);
    ctx.stroke();
  };
  const flatMouth = (lw = 18) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy + 74);
    ctx.lineTo(cx + 60, cy + 74);
    ctx.stroke();
  };
  const openMouth = (rx = 62, ry = 58, teeth = true) => {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 80, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.stroke();
    if (teeth) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 52, rx * 0.82, 22, 0, 0, Math.PI);
      ctx.fill();
    }
  };

  switch (expression) {
    case 'shocked':
      eye(cx - 92, 'wide');
      eye(cx + 92, 'wide');
      brow(cx - 92, -16, -22);
      brow(cx + 92, -16, -22);
      openMouth(52, 46, false);
      break;
    case 'panic':
      eye(cx - 92, 'wide');
      eye(cx + 92, 'wide');
      brow(cx - 92, 18, -10);
      brow(cx + 92, 18, -10);
      openMouth(56, 52, false);
      // sweat drop
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(cx + 178, cy - 74);
      ctx.quadraticCurveTo(cx + 206, cy - 20, cx + 178, cy + 4);
      ctx.quadraticCurveTo(cx + 150, cy - 20, cx + 178, cy - 74);
      ctx.fill();
      break;
    case 'angry':
      eye(cx - 92, 'narrow');
      eye(cx + 92, 'narrow');
      brow(cx - 92, 24, -2);
      brow(cx + 92, 24, -2);
      frown();
      break;
    case 'laugh':
      eye(cx - 92, 'happy');
      eye(cx + 92, 'happy');
      brow(cx - 92, -12, -14);
      brow(cx + 92, -12, -14);
      openMouth(66, 60, true);
      break;
    case 'deadpan':
      eye(cx - 92, 'narrow');
      eye(cx + 92, 'narrow');
      brow(cx - 92, 0, 0);
      brow(cx + 92, 0, 0);
      flatMouth();
      break;
    case 'sleeping':
      eye(cx - 92, 'closed');
      eye(cx + 92, 'closed');
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy + 70, 26, 0.15 * Math.PI, 0.85 * Math.PI, false);
      ctx.stroke();
      break;
    case 'cool':
      // black shades with a cyan glint, plus a smirk
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(cx - 160, cy - 66, 320, 58, 18);
      ctx.fill();
      ctx.fillStyle = '#22D3EE';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(cx - 142, cy - 58, 70, 12, 6);
      ctx.roundRect(cx + 40, cy - 58, 70, 12, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(cx + 10, cy + 62, 58, 0.05 * Math.PI, 0.45 * Math.PI, false);
      ctx.stroke();
      break;
    default:
      eye(cx - 92, 'open');
      eye(cx + 92, 'open');
      brow(cx - 92, -6, -6);
      brow(cx + 92, -6, -6);
      smile();
      break;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function applyBoxUVs(mesh: THREE.Mesh | null, sx: number, sy: number, sz: number) {
  if (!mesh || !mesh.geometry) return;
  const geo = mesh.geometry;
  if (geo.userData.boxUvApplied) return;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (nz >= nx && nz >= ny) {
      uv.setXY(i, x / sx + 0.5, y / sy + 0.5);
    } else if (nx >= ny) {
      uv.setXY(i, z / sz + 0.5, y / sy + 0.5);
    } else {
      uv.setXY(i, x / sx + 0.5, z / sz + 0.5);
    }
  }
  uv.needsUpdate = true;
  geo.userData.boxUvApplied = true;
}

export function createWordCounterTexture(prop: PropId): THREE.CanvasTexture | null {
  const configs: Partial<Record<PropId, { label: string; sub?: string; border: string; glow: string; textCol: string }>> = {
    counter_high: { label: '912,450', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_mid: { label: '42,810', sub: 'WORDS LEFT', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC' },
    counter_bully: { label: '614,200', sub: 'WORDS LEFT', border: '#C084FC', glow: '#9333EA', textCol: '#F8FAFC' },
    mouth_tape: { label: '912,450', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_3: { label: '3', sub: 'WORDS LEFT', border: '#F59E0B', glow: '#D97706', textCol: '#FDE047' },
    counter_2: { label: '2', sub: 'WORDS LEFT!', border: '#F97316', glow: '#EA580C', textCol: '#FFEDD5' },
    counter_1: { label: '1', sub: 'WORD LEFT!', border: '#EF4444', glow: '#DC2626', textCol: '#FEE2E2' },
    counter_0: { label: '0', sub: 'SILENT FOREVER', border: '#FACC15', glow: '#EAB308', textCol: '#FEF08A' },
    counter_100: { label: '100', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_99: { label: '99', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_98: { label: '98', sub: 'WORDS LEFT', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC' },
    counter_50: { label: '50', sub: 'WORDS LEFT', border: '#C084FC', glow: '#9333EA', textCol: '#F8FAFC' },
    counter_12: { label: '12', sub: 'WORDS LEFT', border: '#F97316', glow: '#EA580C', textCol: '#FFEDD5' },
  };
  const cfg = configs[prop];
  if (!cfg) return null;

  const w = 512;
  const h = 220;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Dark rounded hologram pill with glowing border
  ctx.fillStyle = 'rgba(9, 13, 22, 0.90)';
  ctx.strokeStyle = cfg.border;
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.roundRect(16, 16, w - 32, h - 32, 48);
  ctx.fill();
  ctx.stroke();

  // Main number
  ctx.fillStyle = cfg.textCol;
  ctx.font = cfg.label.length <= 2 ? '900 112px "Segoe UI", Arial, sans-serif' : '900 84px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cfg.label, w / 2, h * 0.44);

  // Subtitle label
  if (cfg.sub) {
    ctx.fillStyle = cfg.border;
    ctx.font = '800 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText(cfg.sub, w / 2, h * 0.80);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smoothly beveled Roblox cylinder head geometry (rounded top and bottom rims).
 */
function buildBeveledHeadGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const r = 0.62;
  const h = 1.15;
  const bevel = 0.16;
  const halfH = h / 2;

  pts.push(new THREE.Vector2(0, -halfH));
  // Bottom bevel
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, -halfH + bevel + Math.sin(a) * bevel));
  }
  // Top bevel
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, halfH - bevel + Math.sin(a) * bevel));
  }
  pts.push(new THREE.Vector2(0, halfH));

  return new THREE.LatheGeometry(pts, 32);
}

// ---------------------------------------------------------------------------
// Body-part building blocks
// ---------------------------------------------------------------------------

const ArmSleeve: React.FC<{
  skin: string;
  sleeves: 'long' | 'short' | 'none';
  color: string;
  texture: THREE.Texture;
}> = ({ skin, sleeves, color, texture }) => {
  const long = sleeves === 'long';
  const cy = long ? -0.2 : 0.16;
  const hh = long ? 1.44 : 0.74;
  const th = long ? 1.34 : 0.66;
  // With sleeves the skin block only reaches a little inside the sleeve, so the
  // shoulder top is covered by clothing instead of showing a skin cap.
  const skinTop = sleeves === 'none' ? 0.5 : cy - hh / 2 + 0.2;
  const skinH = skinTop + 1.5;
  return (
    <>
      <RoundedBox position={[0, skinTop - skinH / 2, 0]} args={[0.98, skinH, 0.98]} radius={0.08} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color={skin} roughness={0.4} />
      </RoundedBox>
      {sleeves !== 'none' && (
        <>
          <RoundedBox position={[0, cy, 0]} args={[1.03, hh, 1.03]} radius={0.07} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.48} />
          </RoundedBox>
          {/* Dark armhole seam: without it a white sleeve melts into a white torso. */}
          <mesh position={[0, 0.47, 0]} castShadow>
            <boxGeometry args={[1.05, 0.07, 1.05]} />
            <meshStandardMaterial color={shade(color, 0.66)} roughness={0.6} />
          </mesh>
          {/* One clean sleeve box: two crossing boxes left a visible seam. */}
          <mesh position={[0, cy, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.035, th, 1.035]} />
            {/* Slightly darker than the torso: on a white suit the sleeve must
                read as its own volume, not as a shoulder pad. */}
            <meshStandardMaterial map={texture} color={shade(color, 0.9)} roughness={0.48} />
          </mesh>
        </>
      )}
    </>
  );
};

const Leg: React.FC<{
  bottomStyle: 'pants' | 'jeans' | 'shorts' | 'skirt';
  bottomColor: string;
  legColor: string;
  jeansTexture: THREE.Texture | null;
  pantsTexturePath?: string;
  legSide?: 'left' | 'right';
  shoeStyle: 'sneakers' | 'boots' | 'formal';
  shoeColor: string;
  soleColor: string;
}> = ({ bottomStyle, bottomColor, legColor, jeansTexture, pantsTexturePath, legSide, shoeStyle, shoeColor, soleColor }) => {
  const pantsFrontTex = getRegionTexture(
    pantsTexturePath,
    legSide === 'left' ? PANTS_LEFT_FRONT_REGION : PANTS_FRONT_REGION
  );
  const fullPants = bottomStyle === 'pants' || bottomStyle === 'jeans';
  return (
    <>
      <RoundedBox position={[0, -0.84, 0]} args={[1.0, 1.68, 1.0]} radius={0.06} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color={fullPants ? bottomColor : legColor} roughness={0.5} />
      </RoundedBox>
      {bottomStyle === 'jeans' && jeansTexture && (
        <>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[1.005, 1.6, 0.95]} />
            <meshStandardMaterial map={jeansTexture} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[0.95, 1.6, 1.005]} />
            <meshStandardMaterial map={jeansTexture} roughness={0.7} />
          </mesh>
        </>
      )}
      {pantsFrontTex && fullPants && (
        <>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[1.005, 1.6, 0.95]} />
            <meshStandardMaterial map={pantsFrontTex} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[0.95, 1.6, 1.005]} />
            <meshStandardMaterial map={pantsFrontTex} roughness={0.7} />
          </mesh>
        </>
      )}
      {bottomStyle === 'shorts' && (
        <RoundedBox position={[0, -0.38, 0]} args={[1.04, 0.8, 1.04]} radius={0.06} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial color={bottomColor} roughness={0.55} />
        </RoundedBox>
      )}
      {shoeStyle === 'boots' ? (
        <RoundedBox position={[0, -1.64, 0.03]} args={[1.05, 0.6, 1.08]} radius={0.06} castShadow>
          <meshStandardMaterial color={shoeColor} roughness={0.55} />
        </RoundedBox>
      ) : (
        <RoundedBox position={[0, -1.8, 0.02]} args={[1.01, 0.28, 1.04]} radius={0.05} castShadow>
          <meshStandardMaterial
            color={shoeColor}
            roughness={shoeStyle === 'formal' ? 0.18 : 0.45}
            metalness={shoeStyle === 'formal' ? 0.15 : 0}
          />
        </RoundedBox>
      )}
      <RoundedBox position={[0, -1.96, 0.02]} args={[1.02, 0.08, 1.05]} radius={0.02}>
        <meshStandardMaterial color={soleColor} roughness={0.4} />
      </RoundedBox>
    </>
  );
};

/** Flared skirt hanging from the hips (attached to the torso, so legs swing under it). */
const Skirt: React.FC<{ color: string }> = ({ color }) => (
  <group position={[0, -1.42, 0]} scale={[1, 1, 0.58]}>
    <mesh rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.43, 1.72, 0.92, 4, 1]} />
      <meshStandardMaterial color={color} roughness={0.55} flatShading />
    </mesh>
  </group>
);

export const R6Character: React.FC<R6CharacterProps> = ({
  look: lookProp,
  position,
  rotationY,
  rotationX = 0,
  rotationZ = 0,
  anim,
  expression,
  talking = false,
  prop = 'none',
}) => {
  const frame = useCurrentFrame();
  const look = lookProp ?? CHARACTER_PRESETS.kid_boy;

  // ---- resolve the constructor look into concrete colors ----
  const skin = resolveSkin(look.skin);
  const hair = resolveHairColors(look.hair);
  const topStyle = look.top.style;
  const topColor = resolveColor(look.top.color);
  const topSecondary = look.top.secondary
    ? resolveColor(look.top.secondary)
    : topStyle === 'tshirt'
    ? topColor
    : shade(topColor, 0.6);
  const sleeves =
    look.top.sleeves ??
    (topStyle === 'tank' ? 'none' : topStyle === 'tshirt' || topStyle === 'polo' || topStyle === 'dress' ? 'short' : 'long');
  const sleeveColor = sleeveColorFor(topStyle, topColor, topSecondary);
  const bottom =
    topStyle === 'dress' ? { style: 'skirt' as const, color: look.top.color, legs: look.bottom.legs } : look.bottom;
  const bottomColor = resolveColor(bottom.color);
  const legColor = resolveColor(bottom.legs, skin);
  const shoeStyle = look.shoes.style ?? 'sneakers';
  const shoeColor = resolveColor(look.shoes.color);
  const soleColor = resolveColor(look.shoes.sole, shoeStyle === 'sneakers' ? '#F8FAFC' : shade(shoeColor, 0.55));
  const accessories = normalizeAccessories(look.accessories);
  const facialHair = look.facialHair ?? 'none';
  const facialHairColor = resolveColor(look.facialHairColor, hair.color);

  const headGeo = useMemo(() => buildBeveledHeadGeometry(), []);
  const heroVisor = Boolean(look.faceTexture && look.faceTexture.includes('/hero/'));
  const faceTexture = useMemo(
    () =>
      createFaceTexture(skin, expression, {
        freckles: look.freckles,
        blush: look.blush,
        stubble: facialHair === 'stubble' || facialHair === 'beard' ? facialHairColor : undefined,
      }, heroVisor),
    [skin, expression, look.freckles, look.blush, facialHair, facialHairColor, heroVisor]
  );
  // Exact Roblox shirt template regions, when a downloaded texture is available.
  const shirtFrontTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.front);
  const shirtBackTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.back);
  const shirtLeftTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.left);
  const shirtRightTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.right);
  const shirtTopTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.top);
  const shirtBottomTex = getRegionTexture(look.shirtTexture, SHIRT_REGIONS.bottom);

  const torsoMaterials = useMemo(() => {
    const hasExact = !!shirtFrontTex && !!shirtBackTex;
    if (hasExact) {
      const mk = (tex: THREE.CanvasTexture | null, fallbackFace: 'front' | 'back' | 'side') =>
        new THREE.MeshStandardMaterial({
          map: tex ?? createTopTexture(topStyle, topColor, topSecondary, skin, fallbackFace),
          roughness: 0.5,
        });
      // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
      return [
        mk(shirtRightTex, 'side'),
        mk(shirtLeftTex, 'side'),
        mk(shirtTopTex, 'side'),
        mk(shirtBottomTex, 'side'),
        mk(shirtFrontTex, 'front'),
        mk(shirtBackTex, 'back'),
      ];
    }
    const mk = (face: 'front' | 'back' | 'side') =>
      new THREE.MeshStandardMaterial({ map: createTopTexture(topStyle, topColor, topSecondary, skin, face), roughness: 0.5 });
    const side = mk('side');
    return [side, side, side, side, mk('front'), mk('back')];
  }, [topStyle, topColor, topSecondary, skin, shirtFrontTex, shirtBackTex, shirtLeftTex, shirtRightTex, shirtTopTex, shirtBottomTex]);
  const sleeveTexture = useMemo(
    () => createSleeveTexture(topStyle, topColor, topSecondary),
    [topStyle, topColor, topSecondary]
  );
  const jeansTexture = useMemo(
    () => (bottom.style === 'jeans' ? createJeansTexture(bottomColor) : null),
    [bottom.style, bottomColor]
  );
  const counterTexture = useMemo(() => createWordCounterTexture(prop), [prop]);
  const legProps = {
    bottomStyle: bottom.style,
    bottomColor,
    legColor,
    jeansTexture,
    shoeStyle,
    shoeColor,
    soleColor,
  };

  // Deterministic frame-based procedural joint rotations (30 fps)
  const t = frame / 30;

  let torsoOffsetY = 3.0;
  let torsoOffsetX = 0;
  let torsoRotX = 0;
  let torsoRotY = 0;
  let torsoRotZ = 0;

  let neckRotX = 0;
  let neckRotY = 0;
  let neckRotZ = 0;

  let rShoulderX = 0;
  let rShoulderZ = 0;
  let lShoulderX = 0;
  let lShoulderZ = 0;

  let rHipX = 0;
  let rHipZ = 0;
  let lHipX = 0;
  let lHipZ = 0;

  if (anim === 'idle') {
    // Calm A-pose: arms rest close to the body with a light breathing sway.
    // (Roblox clip data used the wrong axes here and splayed the arms out.)
    const breath = Math.sin(t * 1.5);
    const sway = Math.sin(t * 0.7);
    torsoOffsetY = 3.0 + breath * 0.035;
    torsoOffsetX = sway * 0.025;
    rShoulderZ = -0.11 - breath * 0.015;
    lShoulderZ = 0.11 + breath * 0.015;
    rShoulderX = 0.02 + Math.sin(t * 1.1) * 0.045;
    lShoulderX = 0.02 - Math.sin(t * 1.1) * 0.045;
    neckRotY = sway * 0.12;
    neckRotX = Math.sin(t * 0.6) * 0.045;
    torsoRotY = sway * 0.03;
    torsoRotX = breath * 0.015;
    torsoRotZ = sway * 0.012;
  } else if (anim === 'sleep') {
    const snore = Math.sin(t * 3.0);
    torsoOffsetY = 3.0 + snore * 0.04;
    rShoulderZ = -0.15;
    lShoulderZ = 0.15;
    neckRotX = 0.1 + snore * 0.08;
  } else if (anim === 'walk') {
    const speed = 6.6;
    const phase = t * speed;
    const swing = Math.sin(phase);
    const bob = Math.abs(Math.cos(phase));
    torsoOffsetY = 3.0 + bob * 0.14;
    torsoOffsetX = Math.sin(phase * 0.5) * 0.03;
    rShoulderX = swing * 0.5;
    lShoulderX = -swing * 0.5;
    rShoulderZ = -0.09;
    lShoulderZ = 0.09;
    rHipX = -swing * 0.62;
    lHipX = swing * 0.62;
    rHipZ = swing * 0.04;
    lHipZ = -swing * 0.04;
    torsoRotY = swing * 0.06;
    torsoRotX = 0.03 + bob * 0.02;
    neckRotX = -0.03 + bob * 0.02;
    neckRotY = -swing * 0.04;
  } else if (anim === 'sprint') {
    const speed = 11.0;
    const phase = t * speed;
    const swing = Math.sin(phase);
    const bob = Math.abs(Math.cos(phase));
    torsoOffsetY = 3.0 + bob * 0.2;
    torsoRotX = 0.24;
    rShoulderX = swing * 1.05;
    lShoulderX = -swing * 1.05;
    rShoulderZ = -0.12;
    lShoulderZ = 0.12;
    rHipX = -swing * 1.05;
    lHipX = swing * 1.05;
    neckRotX = -0.16;
    neckRotY = swing * 0.06;
  } else if (anim === 'jump') {
    rShoulderX = -2.85;
    lShoulderX = -2.85;
    rShoulderZ = -0.2;
    lShoulderZ = 0.2;
    rHipX = -0.45;
    lHipX = 0.45;
    neckRotX = -0.15;
  } else if (anim === 'wave') {
    rShoulderX = -2.75;
    rShoulderZ = -0.25 + Math.sin(t * 12.0) * 0.4;
    lShoulderX = Math.sin(t * 2.0) * 0.08;
    neckRotY = -0.15;
  } else if (anim === 'point') {
    rShoulderX = -1.55 + Math.sin(t * 6.0) * 0.12;
    rShoulderZ = -0.1;
    neckRotY = -0.1;
  } else if (anim === 'panting') {
    const heave = Math.sin(t * 9.0);
    torsoOffsetY = 2.92 + heave * 0.08;
    torsoRotX = 0.35 + heave * 0.06;
    rShoulderX = 0.35;
    lShoulderX = 0.35;
    neckRotX = -0.2 + heave * 0.08;
  } else if (anim === 'knocked') {
    torsoRotY = t * 10.0;
    torsoRotZ = 0.35;
    rShoulderX = -2.2;
    lShoulderX = -2.2;
    rHipX = 0.5;
    lHipX = -0.5;
  } else if (anim === 'celebrate' || anim === 'dance') {
    const beat = t * 8.0;
    const sway = Math.sin(beat);
    torsoOffsetX = sway * 0.32;
    torsoOffsetY = 3.0 + Math.abs(Math.cos(beat * 2)) * 0.2;
    torsoRotZ = -sway * 0.14;
    torsoRotY = Math.cos(beat) * 0.4;
    rShoulderZ = -0.5 + Math.sin(beat * 2) * 0.22;
    lShoulderZ = 0.5 + Math.cos(beat * 2) * 0.22;
    rShoulderX = -1.75 + sway * 0.35;
    lShoulderX = -1.75 - sway * 0.35;
    rHipZ = sway * 0.25;
    lHipZ = sway * 0.25;
    neckRotY = -sway * 0.3;
  }

  // Talking gesture: one slow arm lift plus a head nod. It is an overlay, so
  // it never restarts and never snaps when a caption changes.
  if (talking && anim === 'idle') {
    const slow = Math.sin(t * 1.25);
    const lift = 0.5 + 0.5 * slow;
    rShoulderX -= 0.10 + lift * 0.16;
    rShoulderZ -= 0.02;
    lShoulderX -= 0.03 + lift * 0.04;
    neckRotX += Math.sin(t * 1.7) * 0.035;
    neckRotY += Math.sin(t * 0.9) * 0.06;
    torsoRotZ += Math.sin(t * 0.9) * 0.015;
  }

  return (
    <group position={position} rotation={[rotationX, rotationY, rotationZ]} scale={look.scale ?? 1}>
      {/* Optional Creepy Shadow Tendrils under feet (like Shadow Tag ref_4_t2) */}
      {prop === 'creepy_shadow' && (
        <group position={[0, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.45, 24]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + Math.sin(t * 4 + i) * 0.15;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 1.5, 0.01, Math.sin(ang) * 1.5]}
                rotation={[-Math.PI / 2, 0, -ang]}
              >
                <coneGeometry args={[0.22, 1.3, 4]} />
                <meshBasicMaterial color="#050505" />
              </mesh>
            );
          })}
        </group>
      )}

      {/* HumanoidRootPart / Torso Pivot */}
      <group
        position={[torsoOffsetX, torsoOffsetY, 0]}
        rotation={[torsoRotX, torsoRotY, torsoRotZ]}
      >
        {/* 1. TORSO (2 x 2 x 1 studs) with textured clothing */}
        <RoundedBox args={[2.0, 2.0, 1.0]} radius={0.08} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial color={topColor} roughness={0.5} />
        </RoundedBox>
        <mesh castShadow receiveShadow material={torsoMaterials}>
          <boxGeometry args={[1.90, 1.90, 1.01]} />
        </mesh>
        {bottom.style === 'skirt' && <Skirt color={bottomColor} />}

        {/* Backpack prop on back of torso */}
        {prop === 'backpack' && (
          <group position={[0, 0.1, -0.72]}>
            <RoundedBox args={[1.5, 1.6, 0.55]} radius={0.12} smoothness={3} castShadow>
              <meshStandardMaterial color="#EF4444" roughness={0.5} />
            </RoundedBox>
            <RoundedBox position={[0, -0.25, -0.25]} args={[1.1, 0.75, 0.25]} radius={0.08} castShadow>
              <meshStandardMaterial color="#B91C1C" roughness={0.5} />
            </RoundedBox>
          </group>
        )}

        {/* 2. NECK & HEAD */}
        <group position={[0, 1.0, 0]} rotation={[neckRotX, neckRotY, neckRotZ]}>
          <group position={[0, 0.62, 0]}>
            {/* Beveled Roblox Cylinder Head */}
            <mesh geometry={headGeo} castShadow receiveShadow>
              <meshStandardMaterial color={skin} roughness={0.38} />
            </mesh>
            {/* Flat face decal on the head front (+Z). Roblox faces are flat
                images; wrapping them on the cylinder stretched the eyes. */}
            <mesh position={[0, -0.01, 0.615]} renderOrder={2}>
              <planeGeometry args={[1.0, 0.9]} />
              <meshStandardMaterial
                map={faceTexture}
                transparent
                depthWrite={false}
                roughness={0.42}
                polygonOffset
                polygonOffsetFactor={-2}
              />
            </mesh>

            <FacialHairMesh type={facialHair} color={facialHairColor} />

            {/* Sculpted Layered Hair System */}
            <HairSystem style={look.hair.style} color={hair.color} highlight={hair.highlight} ombre={hair.ombre} />

            {/* Hats, glasses, headphones, bows... */}
            {accessories.map((acc, i) => (
              <HeadAccessory key={`${acc.type}-${i}`} spec={acc} />
            ))}

            {/* Optional Glowing Halo above Head (like The Three Tokens ref_5) */}
            {(prop === 'halo_gold' || prop === 'halo_red' || prop === 'counter_0') && (
              <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.58, 0.08, 12, 32]} />
                <meshStandardMaterial
                  color={prop === 'halo_red' ? '#EF4444' : '#FDE047'}
                  emissive={prop === 'halo_red' ? '#DC2626' : '#FACC15'}
                  emissiveIntensity={0.85}
                  roughness={0.2}
                />
              </mesh>
            )}

            {/* White X Tape over Mouth at Night (for 'mouth_tape' prop) */}
            {prop === 'mouth_tape' && (
              <group position={[0, -0.18, 0.635]}>
                <mesh rotation={[0, 0, 0.35]}>
                  <boxGeometry args={[0.46, 0.11, 0.02]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
                </mesh>
                <mesh rotation={[0, 0, -0.35]}>
                  <boxGeometry args={[0.46, 0.11, 0.02]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
                </mesh>
              </group>
            )}

            {/* Floating 3D Word Counter Hologram above Head */}
            {counterTexture && (
              <group
                position={[0, 1.62 + Math.sin(t * 4) * 0.04, 0]}
                rotation={[0, -rotationY - torsoRotY - neckRotY, 0]}
                scale={
                  prop === 'counter_2' || prop === 'counter_1'
                    ? [1.22, 1.22, 1.22]
                    : prop === 'counter_3' || prop === 'counter_0'
                    ? [1.12, 1.12, 1.12]
                    : [1.0, 1.0, 1.0]
                }
              >
                <mesh>
                  <planeGeometry args={[1.7, 0.73]} />
                  <meshBasicMaterial map={counterTexture} transparent side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* 3. RIGHT ARM (-1.5 X) with 3D Sleeve + Exposed Skin Hand */}
        <group position={[-1.5, 0.5, 0]} rotation={[rShoulderX, 0, rShoulderZ]}>
          <ArmSleeve skin={skin} sleeves={sleeves} color={sleeveColor} texture={sleeveTexture} />

          {/* Held Props in Right Hand */}
          {prop === 'bloxy_cola' && (
            <group position={[0, -1.55, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.72, 16]} />
                <meshStandardMaterial color="#92400E" roughness={0.25} metalness={0.3} />
              </mesh>
            </group>
          )}

          {prop === 'hammer' && (
            <group position={[0, -1.45, 0.55]} rotation={[Math.PI / 3, 0, 0]}>
              {/* Wooden handle */}
              <mesh castShadow>
                <cylinderGeometry args={[0.08, 0.10, 1.8, 12]} />
                <meshStandardMaterial color="#78350F" roughness={0.6} />
              </mesh>
              {/* Iron hammer head */}
              <RoundedBox position={[0, 0.85, 0]} args={[0.28, 0.28, 0.85]} radius={0.05} castShadow>
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
              </RoundedBox>
            </group>
          )}

          {prop === 'binoculars' && (
            <group position={[0.45, -1.35, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              {[-0.22, 0.22].map((bx, i) => (
                <group key={i} position={[bx, 0, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.18, 0.14, 0.65, 16]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.4} />
                  </mesh>
                  <mesh position={[0, 0.33, 0]}>
                    <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
                    <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {prop === 'pointer' && (
            <group position={[0, -1.45, 0.6]} rotation={[Math.PI / 3, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.05, 0.08, 2.6, 12]} />
                <meshStandardMaterial color="#FDE047" />
              </mesh>
            </group>
          )}

          {prop === 'pan' && (
            <group position={[0, -1.5, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.55, 0.5, 0.16, 20]} />
                <meshStandardMaterial color="#1F2937" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          )}
        </group>

        {/* 4. LEFT ARM (+1.5 X) with 3D Sleeve + Exposed Skin Hand */}
        <group position={[1.5, 0.5, 0]} rotation={[lShoulderX, 0, lShoulderZ]}>
          <ArmSleeve skin={skin} sleeves={sleeves} color={sleeveColor} texture={sleeveTexture} />
          {/* Red Lie Tokens on Left Arm (like ref_5_t10) */}
          {(prop === 'halo_gold' || prop === 'halo_red') &&
            [-0.45, -0.80, -1.15].map((ty, idx) => (
              <mesh key={idx} position={[0.52, ty, 0.12]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.13, 0.13, 0.06, 16]} />
                <meshStandardMaterial color="#DC2626" roughness={0.3} />
              </mesh>
            ))}
        </group>

        {/* 5. RIGHT LEG (-0.5 X) with Pants + Shoe + White Sole */}
        <group position={[-0.5, -1.0, 0]} rotation={[rHipX, 0, rHipZ]}>
          <Leg {...legProps} pantsTexturePath={look.pantsTexture} legSide="right" />
        </group>

        {/* 6. LEFT LEG (+0.5 X) with Pants + Shoe + White Sole */}
        <group position={[0.5, -1.0, 0]} rotation={[lHipX, 0, lHipZ]}>
          <Leg {...legProps} pantsTexturePath={look.pantsTexture} legSide="left" />
        </group>
      </group>
    </group>
  );
};
