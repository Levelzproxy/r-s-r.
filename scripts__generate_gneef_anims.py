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

# ============================================================
# IDLE - Gneef style: breathing, weight shift, big gestures
# ============================================================
def gen_idle():
    kfs = []
    dur = 4.0
    n = 48
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Strong breathing
        breath = math.sin(phase * 2) * 0.10
        # Weight shift: big side-to-side
        weight = math.sin(phase) * 0.14
        # Occasional big arm gesture (raise hand every cycle)
        gesture = max(0.0, math.sin(phase * 0.5))  # 0..1 half the time
        arm_gest = gesture * 1.2
        # Head look: big turns
        head_y = math.sin(phase * 0.7) * 0.35
        head_x = math.sin(phase * 1.1) * 0.18
        # Torso
        torso_x = breath * 0.6 + weight * 0.4
        torso_y = weight * 0.6
        torso_z = weight * 0.25 + breath * 0.3
        # Shoulders: relaxed but expressive
        rs_x = -0.25 + (arm_gest if phase < math.pi else 0.0) + math.sin(phase * 1.3) * 0.12
        rs_z = -0.18 - breath * 0.08 - arm_gest * 0.3
        ls_x = -0.25 + math.sin(phase * 1.3) * 0.12
        ls_z = 0.18 + breath * 0.08
        # Hips: big weight shift
        rh_x = 0.12 + weight * 0.7
        rh_z = 0.06 + weight * 0.4
        lh_x = -0.12 - weight * 0.7
        lh_z = -0.06 - weight * 0.4
        # Neck
        neck_x = head_x
        neck_y = head_y
        neck_z = -head_y * 0.4
        hip_z = -weight * 0.15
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
# WALK - Gneef style: bouncy gait, big arm swing, forward lean
# ============================================================
def gen_walk():
    kfs = []
    dur = 0.7
    n = 28
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        swing = math.sin(phase)
        bob = abs(math.cos(phase))
        lean = 0.18
        torso_x = lean + bob * 0.12
        torso_y = swing * 0.12
        torso_z = swing * 0.08
        rs_x = swing * 1.3
        rs_z = -0.22 - swing * 0.15
        ls_x = -swing * 1.3
        ls_z = 0.22 + swing * 0.15
        rh_x = -swing * 1.1
        rh_z = swing * 0.12
        lh_x = swing * 1.1
        lh_z = -swing * 0.12
        neck_x = -0.08 + bob * 0.06
        neck_y = -swing * 0.10
        neck_z = swing * 0.04
        hip_z = swing * 0.05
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
    dur = 0.45
    n = 20
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        swing = math.sin(phase)
        bob = abs(math.cos(phase))
        lean = 0.45
        torso_x = lean + bob * 0.15
        torso_y = swing * 0.18
        torso_z = swing * 0.12
        rs_x = swing * 2.0
        rs_z = -0.3
        ls_x = -swing * 2.0
        ls_z = 0.3
        rh_x = -swing * 1.7
        rh_z = swing * 0.15
        lh_x = swing * 1.7
        lh_z = -swing * 0.15
        neck_x = -0.22 + bob * 0.08
        neck_y = swing * 0.15
        neck_z = swing * 0.06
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
# TALK - Gneef style: big hand gestures, head tilts, body turns
# ============================================================
def gen_talk():
    kfs = []
    dur = 2.5
    n = 36
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        beat = math.sin(phase * 3)
        beat2 = math.cos(phase * 2)
        body_y = math.sin(phase * 0.5) * 0.25
        torso_x = 0.06 + beat * 0.06
        torso_y = body_y
        torso_z = beat2 * 0.08
        neck_x = beat2 * 0.15
        neck_y = beat * 0.22 + body_y * 0.6
        neck_z = -beat * 0.10
        # Big right hand gestures
        rs_x = -0.9 + beat * 0.7
        rs_z = -0.45 + beat2 * 0.35
        # Left hand
        ls_x = -0.3 + beat2 * 0.5
        ls_z = 0.3 + beat * 0.25
        rh_x = 0.06 + beat * 0.08
        rh_z = 0.03
        lh_x = -0.06 - beat * 0.08
        lh_z = -0.03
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
# SCARED - Gneef style: hunched, arms up, shaking
# ============================================================
def gen_scared():
    kfs = []
    dur = 1.5
    n = 24
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        shake = math.sin(phase * 10) * 0.06
        torso_x = 0.35 + shake
        torso_y = 0.0
        torso_z = shake * 0.8
        rs_x = -2.1 + math.sin(phase * 5) * 0.15
        rs_z = -0.5
        ls_x = -2.1 + math.cos(phase * 5) * 0.15
        ls_z = 0.5
        neck_x = 0.4 + math.sin(phase * 4) * 0.15
        neck_y = math.sin(phase * 3) * 0.25
        neck_z = 0.0
        rh_x = 0.25
        rh_z = 0.08
        lh_x = -0.25
        lh_z = -0.08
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
# SURPRISED - Gneef style: arms fling out, head snaps back
# ============================================================
def gen_surprised():
    kfs = []
    dur = 1.2
    n = 20
    for i in range(n + 1):
        t = i / n * dur
        phase = t / dur * 2 * math.pi
        # Arms fling out then settle
        fling = 1.0 - (t / dur) * 0.3
        rs_x = -1.4 * fling + math.sin(phase * 2) * 0.12
        rs_z = -1.0 * fling
        ls_x = -1.4 * fling + math.cos(phase * 2) * 0.12
        ls_z = 1.0 * fling
        neck_x = -0.3 * fling
        neck_y = 0.0
        neck_z = 0.0
        torso_x = -0.08 * fling
        torso_y = 0.0
        torso_z = 0.0
        rh_x = 0.12
        rh_z = 0.2
        lh_x = -0.12
        lh_z = -0.2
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
