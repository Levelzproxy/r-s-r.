#!/usr/bin/env python3
"""Generate Gneef-style animation clips as JSON for R6Character."""
import json, math

JOINTS = ['hip', 'torso', 'neck', 'lshoulder', 'rshoulder', 'lhip', 'rhip']

def kf(t, **joints):
    d = {'time': round(t, 4), 'joints': {}}
    for name, (x, y, z) in joints.items():
        d['joints'][name] = [round(x, 5), round(y, 5), round(z, 5)]
    for jn in JOINTS:
        if jn not in d['joints']:
            d['joints'][jn] = [0.0, 0.0, 0.0]
    return d

def save(path, name, duration, keyframes):
    clip = {'name': name, 'duration': round(duration, 4), 'keyframes': keyframes}
    with open(path, 'w') as f:
        json.dump(clip, f)
    print('wrote', path, 'keyframes', len(keyframes), 'duration', duration)

# Helper: interpolate between two poses
def lerp_pose(a, b, t):
    return tuple(a[i] + (b[i]-a[i])*t for i in range(3))

# ============================================================
# IDLE - Gneef style: breathing, weight shift, occasional look
# ============================================================
def gen_idle():
    kfs = []
    dur = 3.0
    n = 30  # keyframes
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Breathing
        breath = math.sin(phase * 2) * 0.06
        # Weight shift: slowly move weight left/right
        weight = math.sin(phase) * 0.08
        # Arm sway
        arm_sway = math.sin(phase * 1.3) * 0.05
        # Head look: occasional turns
        head_y = math.sin(phase * 0.7) * 0.15
        head_x = math.sin(phase * 1.1) * 0.08
        # Torso
        torso_x = breath * 0.5 + weight * 0.3
        torso_y = weight * 0.4
        torso_z = weight * 0.15 + breath * 0.2
        # Shoulders: relaxed, slightly out
        rs_x = -0.15 + arm_sway
        rs_z = -0.12 - breath * 0.05
        ls_x = -0.15 - arm_sway
        ls_z = 0.12 + breath * 0.05
        # Hips: weight shift
        rh_x = 0.1 + weight * 0.5
        rh_z = 0.05 + weight * 0.3
        lh_x = -0.1 - weight * 0.5
        lh_z = -0.05 - weight * 0.3
        # Neck
        neck_x = head_x
        neck_y = head_y
        neck_z = -head_y * 0.3
        # Hip
        hip_z = -weight * 0.1
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

# ============================================================
# WALK - Gneef style: bouncy gait, forward lean, arm swing
# ============================================================
def gen_walk():
    kfs = []
    dur = 0.8
    n = 24
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Gait cycle
        swing = math.sin(phase)
        bob = abs(math.cos(phase))
        # Forward lean
        lean = 0.12
        # Torso
        torso_x = lean + bob * 0.06
        torso_y = swing * 0.08
        torso_z = swing * 0.05
        # Bob (vertical) handled by torsoOffsetY in code, but we add slight
        # Shoulders: arm swing opposite to legs
        rs_x = swing * 0.9
        rs_z = -0.15 - swing * 0.1
        ls_x = -swing * 0.9
        ls_z = 0.15 + swing * 0.1
        # Hips: leg swing
        rh_x = -swing * 0.8
        rh_z = swing * 0.08
        lh_x = swing * 0.8
        lh_z = -swing * 0.08
        # Neck: slight bob
        neck_x = -0.05 + bob * 0.04
        neck_y = -swing * 0.06
        neck_z = 0.0
        hip_z = 0.0
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

# ============================================================
# RUN/SPRINT - Gneef style: aggressive lean, big swings
# ============================================================
def gen_run():
    kfs = []
    dur = 0.5
    n = 20
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        swing = math.sin(phase)
        bob = abs(math.cos(phase))
        lean = 0.35
        torso_x = lean + bob * 0.1
        torso_y = swing * 0.12
        torso_z = swing * 0.08
        rs_x = swing * 1.5
        rs_z = -0.2
        ls_x = -swing * 1.5
        ls_z = 0.2
        rh_x = -swing * 1.3
        rh_z = swing * 0.1
        lh_x = swing * 1.3
        lh_z = -swing * 0.1
        neck_x = -0.15 + bob * 0.06
        neck_y = swing * 0.1
        neck_z = 0.0
        hip_z = 0.0
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

# ============================================================
# TALK - Gneef style: hand gestures, head tilts, body turns
# ============================================================
def gen_talk():
    kfs = []
    dur = 2.0
    n = 24
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Talking beat
        beat = math.sin(phase * 3)
        beat2 = math.cos(phase * 2)
        # Body turns toward listener
        body_y = math.sin(phase * 0.5) * 0.15
        # Torso
        torso_x = 0.05 + beat * 0.03
        torso_y = body_y
        torso_z = beat2 * 0.04
        # Head nods and tilts
        neck_x = beat2 * 0.08
        neck_y = beat * 0.12 + body_y * 0.5
        neck_z = -beat * 0.05
        # Right hand gestures (pointing, explaining)
        rs_x = -0.6 + beat * 0.4
        rs_z = -0.3 + beat2 * 0.2
        # Left hand: resting or gesturing
        ls_x = -0.2 + beat2 * 0.3
        ls_z = 0.2 + beat * 0.15
        # Hips: slight weight shift
        rh_x = 0.05 + beat * 0.05
        rh_z = 0.02
        lh_x = -0.05 - beat * 0.05
        lh_z = -0.02
        hip_z = 0.0
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

# ============================================================
# SCARED - Gneef style: hunched, arms up, head down
# ============================================================
def gen_scared():
    kfs = []
    dur = 1.5
    n = 20
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        shake = math.sin(phase * 8) * 0.03
        # Hunched posture
        torso_x = 0.25 + shake
        torso_y = 0.0
        torso_z = shake * 0.5
        # Arms up (defensive)
        rs_x = -1.8 + math.sin(phase * 4) * 0.1
        rs_z = -0.4
        ls_x = -1.8 + math.cos(phase * 4) * 0.1
        ls_z = 0.4
        # Head down, looking around
        neck_x = 0.3 + math.sin(phase * 3) * 0.1
        neck_y = math.sin(phase * 2) * 0.15
        neck_z = 0.0
        # Hips: crouched
        rh_x = 0.2
        rh_z = 0.05
        lh_x = -0.2
        lh_z = -0.05
        hip_z = 0.0
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

# ============================================================
# SURPRISED - Gneef style: arms out, head back, wide stance
# ============================================================
def gen_surprised():
    kfs = []
    dur = 1.0
    n = 16
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Arms spread out
        rs_x = -1.2 + math.sin(phase * 2) * 0.1
        rs_z = -0.8
        ls_x = -1.2 + math.cos(phase * 2) * 0.1
        ls_z = 0.8
        # Head back
        neck_x = -0.2
        neck_y = 0.0
        neck_z = 0.0
        # Torso
        torso_x = -0.05
        torso_y = 0.0
        torso_z = 0.0
        # Hips: wide stance
        rh_x = 0.1
        rh_z = 0.15
        lh_x = -0.1
        lh_z = -0.15
        hip_z = 0.0
        kfs.append(kf(t,
            hip=(0.0, 0.0, hip_z),
            torso=(torso_x, torso_y, torso_z),
            neck=(neck_x, neck_y, neck_z),
            rshoulder=(rs_x, 0.0, rs_z),
            lshoulder=(ls_x, 0.0, ls_z),
            rhip=(rh_x, 0.0, rh_z),
            lhip=(lh_x, 0.0, lh_z),
        ))
    return kfs, dur

if __name__ == '__main__':
    import os
    out_dir = 'src/animations'
    os.makedirs(out_dir, exist_ok=True)
    
    kfs, dur = gen_idle()
    save(os.path.join(out_dir, 'idle.json'), 'gneef_idle', dur, kfs)
    
    kfs, dur = gen_walk()
    save(os.path.join(out_dir, 'walk.json'), 'gneef_walk', dur, kfs)
    
    kfs, dur = gen_run()
    save(os.path.join(out_dir, 'run.json'), 'gneef_run', dur, kfs)
    
    kfs, dur = gen_talk()
    save(os.path.join(out_dir, 'talk.json'), 'gneef_talk', dur, kfs)
    
    kfs, dur = gen_scared()
    save(os.path.join(out_dir, 'scared.json'), 'gneef_scared', dur, kfs)
    
    kfs, dur = gen_surprised()
    save(os.path.join(out_dir, 'surprised.json'), 'gneef_surprised', dur, kfs)
    
    print('Done generating all animation clips.')
