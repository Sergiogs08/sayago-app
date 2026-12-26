import os, sys, numpy as np
from pathlib import Path

src = Path(sys.argv[1])
v = np.load(src / "morphs/L1/Default.npy").astype(float)
for key, f in [
    ("Gender_Male", 1),
    ("BodyType_MesoMorph", 0.83),
    ("BodyType_Muscular", 1),
    ("Jaw_Definition", 0.33),
    ("Face_FrontalBone_BrowRidge", 0.16),
]:
    a = np.load(src / f"morphs/L2/{key}.npz")
    v[a["idx"]] += a["delta"] * f


def groups(file):
    a = np.load(src / file)
    off = 0
    for name, n in zip(a["names"].item().decode().split("\0"), a["cnt"]):
        s = slice(off, off + int(n))
        off += int(n)
        yield name.split(":")[-1], a["idx"][s], a["weights"][s].astype(float)


J = {n: np.average(v[i], axis=0, weights=w) for n, i, w in groups("joints/Mixamo.npz")}
from scipy.spatial.transform import Rotation

out = Path(sys.argv[2])
out.mkdir(exist_ok=True)
weights = list(groups("weights/mixamo.npz"))


def unit(u):
    return u / np.linalg.norm(u)


def frame(y, x):
    y = unit(y)
    z = unit(np.cross(x, y))
    return np.column_stack((np.cross(y, z), y, z))


def rx(a):
    return Rotation.from_euler("x", a, degrees=True).as_matrix()


def mul(a, b):
    x, y = a[..., :3], b[..., :3]
    return np.concatenate(
        [
            a[..., 3:] * y + b[..., 3:] * x + np.cross(x, y),
            a[..., 3:] * b[..., 3:] - (x * y).sum(-1, keepdims=True),
        ],
        -1,
    )


def pose(k, t=0):
    # Z arriba, anterior hacia -Y. La barra permanece sobre el mediopié.
    T = rx(6 + 32 * k)
    origin = J["Hips_head"]
    bar = np.array([0, -0.038, 1.527 - 0.495 * k])
    h = bar - T @ np.array([0, 0.086, 0.49])
    body = (T, h - T @ origin)
    bones = dict.fromkeys(["Hips", "Spine", "Spine1", "Spine2"], body)

    def move(p):
        return h + T @ (p - origin)

    for b, ang, p in [("Neck", 0.73, "Neck_head"), ("Head", 0.48, "Head_head")]:
        r = rx((6 + 32 * k) * ang)
        bones[b] = r, move(J[p]) - r @ J[p]
    for s, side in [(1, "Left"), (-1, "Right")]:

        def j(key):
            return J[side + key]

        def chain(names, a, b, c, A, C, pole):
            d = C - A
            l = np.linalg.norm(d)
            u = unit(d)
            x = (np.linalg.norm(b - a) ** 2 - np.linalg.norm(c - b) ** 2 + l * l) / (
                2 * l
            )
            B = (
                A
                + u * x
                + unit(pole - u * (pole @ u))
                * np.sqrt(max(0, np.linalg.norm(b - a) ** 2 - x * x))
            )
            for name, P, Q, p, q in zip(names, [A, B], [B, C], [a, b], [b, c]):
                r = (
                    frame(Q - P, [s, -0.28 if name in ["Leg", "UpLeg"] else 0, 0])
                    @ frame(q - p, [s, 0, 0]).T
                )
                bones[side + name] = r, P - r @ p

        ankle = np.array([s * 0.166, 0.029, 0.111])
        chain(
            ["UpLeg", "Leg"],
            j("UpLeg_head"),
            j("UpLeg_tail"),
            j("Leg_tail"),
            move(j("UpLeg_head")),
            ankle,
            np.array([s * 0.41, -1, 0.03]),
        )
        r = Rotation.from_euler("z", s * 17, degrees=True).as_matrix()
        for name in ["Foot", "ToeBase"]:
            bones[side + name] = r, ankle - r @ j("Leg_tail")
        bones[side + "Shoulder"] = body
        w = bar + [s * 0.353, -0.034, -0.081]
        chain(
            ["Arm", "ForeArm"],
            j("Shoulder_tail"),
            j("Arm_tail"),
            j("ForeArm_tail"),
            move(j("Shoulder_tail")),
            w,
            np.array([s * 0.35, 0.87, -1]),
        )
        r = (
            frame([s * 0.015, 0.16, 1], [s, 0, 0])
            @ frame(
                j("HandMiddle1_head") - j("ForeArm_tail"),
                j("HandPinky1_head") - j("HandIndex1_head"),
            ).T
        )
        for n, _, _ in weights:
            if n.startswith(side + "Hand"):
                bones[n] = r, w - r @ j("ForeArm_tail")
        for digit in ["Index", "Middle", "Ring", "Pinky"]:
            begin = j("Hand" + digit + "1_head")
            pt = w + r @ (begin - j("ForeArm_tail"))
            for segment, angle in enumerate([65, 151, 214], 1):
                name = "Hand" + digit + str(segment)
                end = (
                    j(name + "_tail")
                    if side + name + "_tail" in J
                    else j("Hand" + digit + str(segment + 1) + "_head")
                )
                rot = (
                    frame(rx(-angle) @ [0, 0, 1], [s, 0, 0])
                    @ frame(end - begin, j("HandPinky1_head") - j("HandIndex1_head")).T
                )
                bones[side + name] = rot, pt - rot @ begin
                pt = pt + rot @ (end - begin)
                begin = end
    # Mezcla de cuaterniones duales para conservar el volumen en flexión
    real = np.zeros((len(v), 4))
    dual = real.copy()
    for n, i, f in weights:
        r, t = bones[n]
        q = Rotation.from_matrix(r).as_quat()
        f = np.where((real[i] @ q) < 0, -f, f)[:, None]
        real[i] += f * q
        dual[i] += f * mul(np.r_[t, 0], q) * 0.5
    norm = np.linalg.norm(real, axis=1, keepdims=True)
    norm[norm == 0] = 1
    q = real / norm
    p = (
        Rotation.from_quat(
            np.where((q * q).sum(1, keepdims=True) > 0, q, [0, 0, 0, 1])
        ).apply(v)
        + 2 * mul(dual / norm, q * [-1, -1, -1, 1])[:, :3]
    )
    # Respiración local en caja torácica, sin arrastrar muñecas ni hombros.
    pecho = np.exp(-(((v[:, 2] - 1.29) / 0.125) ** 2) - (v[:, 0] / 0.18) ** 4)
    p += (
        pecho[:, None]
        * (T @ [0, -0.004, 0])[None, :]
        * (1 - np.cos(t * np.pi / 2))
        * 0.5
    )
    return p, bar


np.save(out / "base", v)
for i, k in enumerate([0, 0.5, 1]):
    p, bar = pose(k)
    np.savez(out / f"pose{i}", p=p, bar=bar)


# Ciclo de cuatro segundos. El ascenso concentra el esfuerzo al salir del fondo.
def profundidad(t):
    t = t % 4

    def ease(x):
        return x * x * (3 - 2 * x)

    if t < 2.1:
        return ease(t / 2.1)
    if t < 2.36:
        return 1.0
    if t < 3.7:
        x = (t - 2.36) / 1.34
        # Frena al salir de la parte baja sin invertir la trayectoria.
        return 1 - ease(x + 0.046 * np.sin(2 * np.pi * x))
    return 0.0


if "--ciclo" in sys.argv:
    for paso in range(60):
        p, bar = pose(profundidad(paso / 15), paso / 15)
        np.savez(out / f"paso{paso:02}", p=p, bar=bar)
