"""THE CROWN DECIDES WHO YOU ARE - a town ruled by the crown you wear.

Hero = SinisterSlycee: white suit, white hair bun, silver crown, angry cyan-eyed face.

Build:   python scripts/make_short.py stories/sinister_slycee.py --stills
Render:  python scripts/make_short.py stories/sinister_slycee.py --skip-tts --render
"""
from shorts.scene import HALF, OFF, close_up, cover, face, hold, kf, medium, shot, wide  # noqa: F401

TITLE = "THE CROWN DECIDES WHO YOU ARE"

# 1. SCRIPT ------------------------------------------------------------------
BEATS = [
    {"id": "b1", "text": "In this town, your crown decides who you are.", "pause": 0.08},
    {"id": "b2", "text": "Gold crowns rule. Silver crowns judge. No crown means nothing.", "pause": 0.08},
    {"id": "b3", "text": "Then they put the silver crown on me, and the whole town bowed.", "pause": 0.08},
    {"id": "b4", "text": "Every morning, I read the crowns out loud in the square.", "pause": 0.07},
    {"id": "b5", "text": "Gold kids walked on the clean side of the street.", "pause": 0.07},
    {"id": "b6", "text": "Bare-headed kids swept the gutters before school.", "pause": 0.08},
    {"id": "b7", "text": "Then the mayor's son walked in with a gray crown.", "pause": 0.12},
    {"id": "w1", "text": "GRAY!", "voice": "am_michael", "shout": True, "pause": 0.12},
    {"id": "b8", "text": "Gray means you lied to this whole town.", "pause": 0.10},
    {"id": "b9", "text": "He begged me to call it silver, and the square went silent.", "pause": 0.12},
    {"id": "b10", "text": "So I took off my own crown and set it on his head.", "pause": 0.10},
    {"id": "w2", "text": "TAKE!", "voice": "am_michael", "shout": True, "pause": 0.10},
    {"id": "w3", "text": "THAT!", "voice": "am_michael", "shout": True, "pause": 0.16},
    {"id": "b11", "text": "A judge with no crown is nobody in this town.", "pause": 0.10},
    {"id": "b12", "text": "But my crown turned black on his head, and the lie showed.", "pause": 0.10},
    {"id": "b13", "text": "Last night, every kid in town left their crown on my porch.", "pause": 0.30},
]

# 2. MUSIC + SFX ---------------------------------------------------------------
MUSIC = {
    "file": "music/fallen-down.mp3",
    "under_voice": 0.022,
    "gaps": 0.05,
    "dropouts": [("b9+0.2", "b10.end")],
}

SFX = [
    ("b1", "whoosh"),
    ("b1+0.6", "sparkle"),
    ("b2+0.2", "pop", {"f": 520}),
    ("b2+0.9", "pop", {"f": 640}),
    ("b2+1.6", "pop_down"),
    ("b3", "ding_dong"),
    ("b3+1.4", "sparkle"),
    ("b4+0.5", "pop", {"f": 700}),
    ("b4+1.7", "pop", {"f": 780}),
    ("b5+0.9", "swish"),
    ("b6+0.8", "swish"),
    ("b7+1.5", "bell_low"),
    ("b8", "riser", {"dur": 1.6}),
    ("w1", "impact"),
    ("b9+0.6", "sad"),
    ("b10+0.8", "swish"),
    ("w2", "impact"),
    ("w3", "reveal"),
    ("b11+1.6", "bell_low"),
    ("b12+2.2", "twist"),
    ("b13+0.6", "sparkle"),
    ("b13+2.0", "twist"),
]

# 3. CAST ---------------------------------------------------------------------
HERO = {
    "skin": "fair",
    "hair": {"style": "bun", "color": "white"},
    "top": {"style": "suit", "color": "white", "secondary": "white"},
    "bottom": {"style": "pants", "color": "white"},
    "shoes": {"style": "formal", "color": "white", "sole": "white"},
    "accessories": [{"type": "crown", "color": "#C8CDD4"}],
}
HERO_BARE = {**HERO, "accessories": []}

CAST = {
    "hero": HERO,
    "hero_bare": HERO_BARE,
    "gold_kid": {
        "extends": "schoolboy",
        "hair": {"style": "messyFringe", "color": "blonde"},
        "top": {"style": "sweater", "color": "yellow", "secondary": "white"},
        "bottom": {"style": "pants", "color": "khaki"},
        "shoes": {"style": "sneakers", "color": "white"},
        "accessories": [{"type": "crown", "color": "#E6B325"}],
    },
    "sweeper": {
        "extends": "schoolboy",
        "skin": "tan",
        "hair": {"style": "curly", "color": "brown"},
        "top": {"style": "tshirt", "color": "lightGray"},
        "bottom": {"style": "jeans", "color": "darkDenim"},
        "shoes": {"style": "sneakers", "color": "gray"},
    },
    "mayor_son": {
        "extends": "schoolboy",
        "skin": "light",
        "hair": {"style": "slickBack", "color": "black"},
        "top": {"style": "uniform", "color": "navy", "secondary": "gold"},
        "bottom": {"style": "pants", "color": "navy"},
        "shoes": {"style": "boots", "color": "black"},
        "accessories": [{"type": "crown", "color": "#DCE2EA"}],
    },
    "son_black": {
        "extends": "schoolboy",
        "skin": "light",
        "hair": {"style": "slickBack", "color": "black"},
        "top": {"style": "uniform", "color": "navy", "secondary": "gold"},
        "bottom": {"style": "pants", "color": "navy"},
        "shoes": {"style": "boots", "color": "black"},
        "accessories": [{"type": "crown", "color": "#111111"}],
    },
    "principal": {
        "extends": "principal",
        "top": {"style": "suit", "color": "charcoal", "secondary": "maroon"},
    },
    "kid_a": {
        "extends": "kid_girl",
        "hair": {"style": "pigtails", "color": "brown"},
        "top": {"style": "hoodie", "color": "teal", "secondary": "white"},
        "accessories": [{"type": "crown", "color": "#B87333"}],
    },
    "kid_b": {
        "extends": "kid_boy",
        "hair": {"style": "spikyAnime", "color": "darkBrown"},
        "top": {"style": "pullover", "color": "purple", "secondary": "white"},
        "accessories": [{"type": "crown", "color": "#C0C0C0"}],
    },
}


# 4. SCENES -------------------------------------------------------------------
def scenes(T):
    B, END = T.B, T.END

    S2 = B["b2"] - 1
    S3 = B["b3"] - 1
    S4 = B["b4"] - 1
    S5 = B["b5"] - 1
    S6 = B["b6"] - 1
    S7 = B["b7"] - 1
    S9 = B["b9"] - 1
    S10 = B["b10"] - 1
    S11 = B["b11"] - 1
    S12 = B["b12"] - 1

    CROWNED = B["b3"] + 46      # the silver crown goes on
    GIFT = B["b10"] + 52        # the hero puts his crown on the son

    scenes = []

    # A. TOWN OVERVIEW - hook ------------------------------------------------
    scenes.append({
        "id": "hook",
        "location": "town_overview",
        "startFrame": 0,
        "endFrame": S2,
        "cameraShots": [shot(0, S2, [-10, 62, 74], [-2, 46, 56], [8, 0, -6], [6, 2, -8], 55)],
        "characters": {},
    })

    # B. CROSSROADS - gold rules, silver judges, nothing is nothing -----------
    H_POS, G_POS, W_POS = [0, 0, 1.5], [-4.8, 0, 0.5], [4.8, 0, 0.5]
    scenes.append({
        "id": "rules",
        "location": "crossroads",
        "startFrame": S2,
        "endFrame": S3,
        "cameraShots": cover(S2, S3, [
            lambda a, b: wide(a, b, [0, 0, 1]),
            lambda a, b: close_up(a, b, H_POS),
            lambda a, b: close_up(a, b, G_POS),
            lambda a, b: close_up(a, b, W_POS),
        ]),
        "characters": {
            "hero_bare": hold(S2, S3, H_POS, 0, "idle", "deadpan"),
            "gold_kid": hold(S2, S3, G_POS, 0.35, "idle", "cool"),
            "sweeper": hold(S2, S3, W_POS, -0.35, "idle", "deadpan"),
        },
    })

    # C. SCHOOLYARD - the crown goes on --------------------------------------
    PR_POS = [-6.5, 0, -4.2]
    scenes.append({
        "id": "crowning",
        "location": "school_exterior",
        "schoolName": "CROWNTOWN SCHOOL",
        "startFrame": S3,
        "endFrame": S4,
        "cameraShots": cover(S3, S4, [
            lambda a, b: wide(a, b, [0, 0, 0.5]),
            lambda a, b: close_up(a, b, H_POS),
            lambda a, b: medium(a, b, PR_POS),
            lambda a, b: close_up(a, b, G_POS),
        ]),
        "characters": {
            "hero_bare": [kf(S3, H_POS, 0, "idle", "deadpan"), kf(CROWNED, H_POS, 0, "idle", "deadpan"),
                          kf(CROWNED + 1, OFF, 0, "idle", "deadpan"), kf(S4, OFF, 0, "idle", "deadpan")],
            "hero": [kf(S3, OFF, 0, "idle", "deadpan"), kf(CROWNED, OFF, 0, "idle", "deadpan"),
                     kf(CROWNED + 1, H_POS, 0, "idle", "cool"), kf(S4, H_POS, 0, "idle", "cool")],
            "principal": [kf(S3, PR_POS, 0.5, "point", "deadpan", "clipboard"),
                          kf(S4, PR_POS, 0.5, "idle", "smile", "clipboard")],
            "gold_kid": hold(S3, S4, G_POS, 0.35, "wave", "laugh"),
        },
    })

    # D. STREET - reading the crowns out loud --------------------------------
    scenes.append({
        "id": "reading",
        "location": "street",
        "startFrame": S4,
        "endFrame": S5,
        "cameraShots": cover(S4, S5, [
            lambda a, b: wide(a, b, [0, 0, 0.8]),
            lambda a, b: close_up(a, b, H_POS),
            lambda a, b: medium(a, b, G_POS),
            lambda a, b: close_up(a, b, W_POS),
        ]),
        "characters": {
            "hero": [kf(S4, H_POS, 0, "point", "angry"), kf(S4 + 40, H_POS, 0, "point", "angry"),
                     kf(S5, H_POS, 0, "idle", "deadpan")],
            "gold_kid": hold(S4, S5, G_POS, 0.35, "idle", "cool"),
            "sweeper": hold(S4, S5, W_POS, -0.35, "idle", "deadpan"),
        },
    })

    # E. CROSSROADS - gold kids walk on the clean side -----------------------
    scenes.append({
        "id": "clean_side",
        "location": "crossroads",
        "startFrame": S5,
        "endFrame": S6,
        "cameraShots": cover(S5, S6, [
            lambda a, b: wide(a, b, [0, 0, 0.8]),
            lambda a, b: medium(a, b, [3.0, 0, 0.5]),
            lambda a, b: close_up(a, b, H_POS),
        ]),
        "characters": {
            "hero": hold(S5, S6, [-2.0, 0, 1.5], 0.2, "idle", "deadpan"),
            "gold_kid": [kf(S5, [6.6, 0, 0.5], HALF, "walk", "cool"),
                         kf(S6 - 20, [3.0, 0, 0.5], HALF, "walk", "cool"),
                         kf(S6, [3.0, 0, 0.5], 0.2, "idle", "cool")],
            "sweeper": hold(S5, S6, [-7.0, 0, -2.0], 0.1, "idle", "deadpan"),
        },
    })

    # F. SHOP - bare-headed kids sweep the gutters ---------------------------
    scenes.append({
        "id": "sweeping",
        "location": "shop",
        "startFrame": S6,
        "endFrame": S7,
        "cameraShots": cover(S6, S7, [
            lambda a, b: wide(a, b, [-1.5, 0, 0.5]),
            lambda a, b: medium(a, b, [-4.0, 0, 0.5]),
            lambda a, b: close_up(a, b, [1.0, 0, 1.5]),
        ]),
        "characters": {
            "sweeper": [kf(S6, [-4.0, 0, 0.5], 0.4, "walk", "deadpan"),
                        kf(S6 + 40, [-4.0, 0, 0.5], -0.4, "idle", "deadpan"),
                        kf(S6 + 80, [-4.0, 0, 0.5], 0.4, "idle", "deadpan"),
                        kf(S7, [-4.0, 0, 0.5], 0.4, "idle", "deadpan")],
            "hero": hold(S6, S7, [1.0, 0, 1.5], -0.3, "idle", "deadpan"),
        },
    })

    # G. CROSSROADS - the gray crown ----------------------------------------
    SON_POS = [3.0, 0, 0.5]
    scenes.append({
        "id": "gray_crown",
        "location": "crossroads",
        "startFrame": S7,
        "endFrame": S9,
        "cameraShots": cover(S7, S9, [
            lambda a, b: wide(a, b, [0, 0, 1.0]),
            lambda a, b: medium(a, b, SON_POS),
            lambda a, b: close_up(a, b, SON_POS),
            lambda a, b: close_up(a, b, [-3.0, 0, 2.5]),
        ]),
        "characters": {
            "hero": hold(S7, S9, [-3.0, 0, 2.5], 0.25, "idle", "angry"),
            "mayor_son": [kf(S7, [7.5, 0, 0.5], -HALF, "walk", "cool"),
                          kf(S7 + 46, SON_POS, 0.2, "walk", "cool"),
                          kf(S7 + 52, SON_POS, 0.2, "idle", "shocked"),
                          kf(S9, SON_POS, 0.2, "idle", "shocked")],
            "gold_kid": hold(S7, S9, [-3.0, 0, -2.0], 0, "idle", "shocked"),
        },
    })

    # H. CROSSROADS - he begs, the square goes silent -----------------------
    scenes.append({
        "id": "begging",
        "location": "crossroads",
        "startFrame": S9,
        "endFrame": S10,
        "cameraShots": cover(S9, S10, [
            lambda a, b: medium(a, b, [1.5, 0, 0.8]),
            lambda a, b: close_up(a, b, SON_POS),
            lambda a, b: close_up(a, b, [-3.0, 0, 2.5]),
        ]),
        "characters": {
            "hero": hold(S9, S10, [-3.0, 0, 2.5], 0.25, "idle", "angry"),
            "mayor_son": hold(S9, S10, SON_POS, 0.2, "idle", "panic"),
            "principal": hold(S9, S10, [-9.0, 0, -1.0], 0.4, "idle", "deadpan", "clipboard"),
        },
    })

    # I. CROSSROADS - the crown changes hands -------------------------------
    scenes.append({
        "id": "gift",
        "location": "crossroads",
        "startFrame": S10,
        "endFrame": S11,
        "cameraShots": cover(S10, S11, [
            lambda a, b: wide(a, b, [1.0, 0, 1.0]),
            lambda a, b: medium(a, b, [1.0, 0, 1.5]),
            lambda a, b: close_up(a, b, [0, 0, 2.5]),
            lambda a, b: close_up(a, b, [5.0, 0, 1.0]),
        ]),
        "characters": {
            "hero": [kf(S10, [0, 0, 2.5], 0.35, "point", "angry"), kf(GIFT - 1, [0, 0, 2.5], 0.35, "point", "angry"),
                     kf(GIFT, OFF, 0.35, "idle", "deadpan"), kf(S11, OFF, 0.35, "idle", "deadpan")],
            "hero_bare": [kf(S10, OFF, 0.35, "idle", "angry"), kf(GIFT - 1, OFF, 0.35, "idle", "angry"),
                          kf(GIFT, [0, 0, 2.5], 0.35, "idle", "angry"), kf(S11, [0, 0, 2.5], 0.35, "idle", "angry")],
            "mayor_son": [kf(S10, [5.0, 0, 1.0], 0.1, "idle", "panic"), kf(GIFT - 1, [5.0, 0, 1.0], 0.1, "idle", "panic"),
                          kf(GIFT, OFF, 0.1, "idle", "panic"), kf(S11, OFF, 0.1, "idle", "panic")],
            "son_black": [kf(S10, OFF, 0.1, "idle", "panic"), kf(GIFT - 1, OFF, 0.1, "idle", "panic"),
                          kf(GIFT, [5.0, 0, 1.0], 0.1, "idle", "panic"), kf(S11, [5.0, 0, 1.0], 0.1, "idle", "panic")],
        },
    })

    # J. CROSSROADS - a judge with no crown ---------------------------------
    scenes.append({
        "id": "nobody",
        "location": "crossroads",
        "startFrame": S11,
        "endFrame": S12,
        "cameraShots": cover(S11, S12, [
            lambda a, b: wide(a, b, [1.0, 0, 1.0]),
            lambda a, b: close_up(a, b, [0, 0, 2.5]),
            lambda a, b: medium(a, b, [6.0, 0, 1.0]),
        ]),
        "characters": {
            "hero_bare": [kf(S11, [0, 0, 2.5], 0.3, "idle", "deadpan"), kf(B["b12"], [0, 0, 2.5], 0.3, "idle", "deadpan"),
                          kf(S12, [0, 0, 2.5], 0.3, "idle", "shocked")],
            "son_black": hold(S11, S12, [5.5, 0, 1.0], 0.1, "idle", "panic"),
            "sweeper": hold(S11, S12, [-6.0, 0, 1.0], -0.3, "idle", "deadpan"),
        },
    })

    # K. YELLOW HOUSE, NIGHT - the crowns on the porch ----------------------
    scenes.append({
        "id": "porch",
        "location": "house",
        "variant": "yellow",
        "isNight": True,
        "startFrame": S12,
        "endFrame": END,
        "cameraShots": cover(S12, END, [
            lambda a, b: wide(a, b, [0, 0, -0.5]),
            lambda a, b: close_up(a, b, [0, 0, -1.2]),
            lambda a, b: close_up(a, b, [-4.4, 0, -2.6], side=1.2, dist=6.5),
            lambda a, b: close_up(a, b, [4.4, 0, -2.6], side=-1.2, dist=6.5),
        ]),
        "characters": {
            "hero_bare": [kf(S12, [0, 0, -1.2], 0, "idle", "deadpan"), kf(S12 + 60, [0, 0, -1.2], 0, "idle", "angry"),
                          kf(END - 40, [0, 0, -1.2], 0, "idle", "smile"), kf(END, [0, 0, -1.2], 0, "wave", "smile")],
            "kid_a": [kf(S12, [-4.4, 0, -2.6], 0.5, "walk", "smile"), kf(S12 + 50, [-4.4, 0, -2.6], 0.3, "idle", "smile"),
                      kf(END, [-4.4, 0, -2.6], 0.3, "wave", "laugh")],
            "kid_b": [kf(S12, [4.4, 0, -2.6], -0.5, "walk", "smile"), kf(S12 + 54, [4.4, 0, -2.6], -0.3, "idle", "smile"),
                      kf(END, [4.4, 0, -2.6], -0.3, "wave", "laugh")],
        },
    })

    return scenes
