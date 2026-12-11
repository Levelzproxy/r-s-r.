import json, os, sys, math, subprocess

def download(asset_id, out_path):
    if os.path.exists(out_path):
        return out_path
    import urllib.request
    key = os.environ.get('ROBLOX_API_KEY','')
    # use curl via subprocess for auth + gzip
    meta = subprocess.run(['curl','-s','-H',f'x-api-key: {key}',
        f'https://apis.roblox.com/asset-delivery-api/v1/assetId/{asset_id}'],
        capture_output=True, text=True).stdout
    import json as j
    loc = j.loads(meta)['location']
    subprocess.run(['curl','-sL','--compressed',loc,'-o',out_path], check=True)
    return out_path

def mat_to_euler(m):
    # m is 3x3 (list of lists). Convert to Euler XYZ (radians).
    # R = Rx * Ry * Rz? We'll use standard: extract yaw (Y), pitch (X), roll (Z) assuming R = Rz * Ry * Rx? 
    # Roblox uses (X,Y,Z) Euler. We'll approximate by decomposing matrix to Euler angles (XYZ order) using three.js convention.
    # m[row][col]
    # pitch (X) = atan2(-m[2][1], m[2][2])? Let's use a robust method.
    # We'll compute Euler angles for order XYZ: R = Rx * Ry * Rz.
    # From matrix:
    # sinY = -m[2][0]; if |sinY| < 1: X = atan2(m[2][1], m[2][2]); Z = atan2(m[1][0], m[0][0]); else: X = atan2(-m[1][2], m[1][1]); Z = 0
    import math
    m00,m01,m02 = m[0]
    m10,m11,m12 = m[1]
    m20,m21,m22 = m[2]
    if abs(m20) < 0.99999:
        x = math.atan2(m21, m22)
        y = math.asin(-m20)
        z = math.atan2(m10, m00)
    else:
        x = math.atan2(-m12, m11)
        y = math.asin(-m20)
        z = 0.0
    return [x,y,z]

def extract(asset_id):
    out_path = f'/tmp/anim_{asset_id}.bin'
    download(asset_id, out_path)
    from rbxm_parser import parse_rbxm
    rbxm = parse_rbxm(out_path)
    ks = rbxm.tree[0]
    clip = {'name': ks.get_property('Name'), 'duration': 0.0, 'keyframes': []}
    # map pose name -> joint key
    joint_map = {
        'UpperTorso': 'torso',
        'Head': 'neck',
        'LeftUpperArm': 'lshoulder',
        'RightUpperArm': 'rshoulder',
        'LeftUpperLeg': 'lhip',
        'RightUpperLeg': 'rhip',
        'LowerTorso': 'hip',
    }
    for kf in ks.children:
        if kf.class_name != 'Keyframe':
            continue
        t = float(kf.get_property('Time'))
        # find poses recursively
        poses = {}
        def collect(p):
            name = p.get_property('Name')
            if name in joint_map:
                cf = p.properties.get('CFrame')
                if cf is not None:
                    poses[joint_map[name]] = mat_to_euler(cf.rotation)
            for c in p.children:
                collect(c)
        hrp_list = [p for p in kf.children if p.get_property('Name')=='HumanoidRootPart']
        if hrp_list:
            collect(hrp_list[0])
        # also collect UpperTorso etc if directly present
        for p in kf.children:
            if p.get_property('Name') in joint_map:
                cf = p.properties.get('CFrame')
                if cf is not None:
                    poses[joint_map[p.get_property('Name')]] = mat_to_euler(cf.rotation)
        kf_entry = {'time': t, 'joints': poses}
        clip['keyframes'].append(kf_entry)
        if t > clip['duration']:
            clip['duration'] = t
    # Unwrap angles per joint/dimension to avoid lerp spin.
    joint_names = ['hip','torso','neck','lshoulder','rshoulder','lhip','rhip']
    for jn in joint_names:
        prev = None
        for kf in clip['keyframes']:
            v = kf['joints'].get(jn)
            if v is None:
                v = [0.0,0.0,0.0]
                kf['joints'][jn] = v
            if prev is not None:
                for d in range(3):
                    while v[d] - prev[d] > math.pi:
                        v[d] -= 2*math.pi
                    while v[d] - prev[d] < -math.pi:
                        v[d] += 2*math.pi
            prev = [x for x in v]
    return clip

if __name__ == '__main__':
    asset_id = sys.argv[1]
    out_json = sys.argv[2]
    clip = extract(asset_id)
    with open(out_json, 'w') as f:
        json.dump(clip, f)
    print('wrote', out_json, 'keyframes', len(clip['keyframes']), 'duration', clip['duration'])