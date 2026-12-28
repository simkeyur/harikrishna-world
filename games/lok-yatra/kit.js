// Shapes, materials and figures shared by the 3D scenes of Akshar Udaan.
import * as THREE from '../../lib/three.module.min.js'

export const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a, b, k) => a + (b - a) * k
export const ease = k => k * k * (3 - 2 * k)
export const GEMS = ['#ff2f62', '#ffc21f', '#12b877', '#2f6bff', '#f4f8ff']

// Repeatable random numbers, so a scene looks the same on every visit.
export function random(seed) {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
function hash(x, y, z) {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
    return h - Math.floor(h)
}
export function noise(x, y, z) {
    const i = Math.floor(x),
        j = Math.floor(y),
        k = Math.floor(z)
    const a = ease(x - i),
        b = ease(y - j),
        c = ease(z - k)
    const row = (q, r) => mix(hash(i, q, r), hash(i + 1, q, r), a)
    return mix(mix(row(j, k), row(j + 1, k), b), mix(row(j, k + 1), row(j + 1, k + 1), b), c)
}
export const fbm = (x, y, z) =>
    noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.16

function softDot(stops) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d'),
        q = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    stops.forEach(([at, alpha]) => q.addColorStop(at, `rgba(255,255,255,${alpha})`))
    g.fillStyle = q
    g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
}
function cloudPuff() {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d'),
        d = g.createImageData(128, 128)
    for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
            const r = Math.hypot(x - 64, y - 64) / 64,
                n = fbm(x / 22, y / 22, 3)
            const a = clamp((1 - r) * 1.7 - (1 - n) * 0.95),
                v = 205 + 50 * clamp(n * 1.3 - (y - 64) / 200)
            d.data.set([v, v, v, a * 255], (y * 128 + x) * 4)
        }
    g.putImageData(d, 0, 0)
    return new THREE.CanvasTexture(c)
}

/* ---------- materials ---------- */
export function materials() {
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o })
    const glowMap = softDot([
        [0, 1],
        [0.12, 0.75],
        [0.35, 0.24],
        [0.7, 0.05],
        [1, 0],
    ])
    const m = {
        gold: std({ metalness: 1, roughness: 0.27, envMapIntensity: 1.25 }),
        stone: std({ metalness: 0.05, roughness: 0.55 }),
        matte: std({ metalness: 0, roughness: 0.85 }),
        leaf: std({ metalness: 0, roughness: 0.8, side: THREE.DoubleSide }),
        petal: std({ metalness: 0, roughness: 0.5, side: THREE.DoubleSide, emissive: '#5a1030', emissiveIntensity: 0.35 }),
        gem: std({ metalness: 0.15, roughness: 0.06, envMapIntensity: 2.4 }),
        glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
        glowMap,
        puff: cloudPuff(),
    }
    return m
}
export function glow(m, color, size, opacity = 1) {
    const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: m.glowMap,
            color,
            opacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            toneMapped: false,
        }),
    )
    s.scale.setScalar(size)
    return s
}
export function cloudBank(m, width, count, size, color = '#ffffff', seed = 5) {
    const g = new THREE.Group(),
        r = random(seed)
    for (let i = 0; i < count; i++) {
        const s = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: m.puff, color, opacity: 0.55 + r() * 0.35, depthWrite: false, rotation: r() * TAU }),
        )
        const a = r() * TAU,
            d = Math.sqrt(r()) * width
        s.position.set(Math.cos(a) * d, (r() - 0.5) * size * 0.45, Math.sin(a) * d * 0.6)
        s.scale.setScalar(size * (0.6 + r() * 0.8))
        s.userData.drift = r() * TAU
        g.add(s)
    }
    return g
}

/* ---------- geometry ---------- */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
export const ball = (r, seg = 20) => new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7))
export const rod = (a, b, h, seg = 14) => new THREE.CylinderGeometry(a, b, h, seg)
export const lathe = (pts, seg = 24) =>
    new THREE.LatheGeometry(
        pts.map(([x, y]) => new THREE.Vector2(x, y)),
        seg,
    )
export const tube = (pts, r, seg = 16) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8)
export function reshape(geo, fn) {
    const p = geo.attributes.position,
        v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        fn(v)
        p.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    if (!geo.index) smooth(geo)
    return geo
}
// Shapes stored as loose triangles look cut from glass. Share the normals of touching corners.
function smooth(geo) {
    const p = geo.attributes.position,
        n = geo.attributes.normal,
        sums = new Map(),
        keys = []
    for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e3)).join()
        keys.push(key)
        const s = sums.get(key) || [0, 0, 0]
        s[0] += n.getX(i)
        s[1] += n.getY(i)
        s[2] += n.getZ(i)
        sums.set(key, s)
    }
    keys.forEach((key, i) => {
        const [x, y, z] = sums.get(key),
            l = Math.hypot(x, y, z) || 1
        n.setXYZ(i, x / l, y / l, z / l)
    })
}

// Collects small coloured parts and joins them into one mesh per material.
export class Kit {
    constructor() {
        this.parts = new Map()
    }
    add(mat, geo, color, x = 0, y = 0, z = 0, { s = 1, rx = 0, ry = 0, rz = 0, tint } = {}) {
        const flat = geo.index ? geo.toNonIndexed() : geo.clone()
        const c = new THREE.Color(color),
            own = c.clone(),
            p = flat.attributes.position,
            v = new THREE.Vector3()
        const colors = new Float32Array(p.count * 3)
        for (let i = 0; i < p.count; i++) {
            own.copy(c)
            if (tint) tint(own, v.fromBufferAttribute(p, i))
            own.toArray(colors, i * 3)
        }
        flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        const scale = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)
        flat.applyMatrix4(
            new THREE.Matrix4().compose(
                new THREE.Vector3(x, y, z),
                new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
                scale,
            ),
        )
        if (!this.parts.has(mat)) this.parts.set(mat, [])
        this.parts.get(mat).push(flat)
        return this
    }
    geometry(mat) {
        const list = this.parts.get(mat),
            out = new THREE.BufferGeometry()
        const total = list.reduce((n, g) => n + g.attributes.position.count, 0)
        for (const key of ['position', 'normal', 'color']) {
            const all = new Float32Array(total * 3)
            let at = 0
            for (const g of list) {
                all.set(g.attributes[key].array, at)
                at += g.attributes[key].array.length
            }
            out.setAttribute(key, new THREE.BufferAttribute(all, 3))
        }
        list.forEach(g => g.dispose())
        return out
    }
    build(shadow = true) {
        const g = new THREE.Group()
        for (const mat of this.parts.keys()) {
            const mesh = new THREE.Mesh(this.geometry(mat), mat)
            mesh.castShadow = mesh.receiveShadow = shadow && mat.type !== 'MeshBasicMaterial'
            g.add(mesh)
        }
        return g
    }
}
// Many copies of one built model in a few draw calls. places: [x, y, z, scale, turn]
export function many(model, places) {
    const g = new THREE.Group(),
        o = new THREE.Object3D()
    model.children.forEach(part => {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, places.length)
        places.forEach(([x, y, z, s = 1, turn = 0], i) => {
            o.position.set(x, y, z)
            o.scale.setScalar(s)
            o.rotation.set(0, turn, 0)
            o.updateMatrix()
            mesh.setMatrixAt(i, o.matrix)
        })
        mesh.castShadow = part.castShadow
        mesh.receiveShadow = part.receiveShadow
        mesh.computeBoundingSphere()
        g.add(mesh)
    })
    return g
}
// Muktas seated with folded hands, looking at Maharaj without turning away.
// They rise out of the light circle by circle, and waves of His light pass over them. seats: [x, y, z, distance]
export function muktas(seats, near) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }),
        k = new Kit(),
        n = near ? 18 : 8,
        skin = '#e0a470',
        cloth = '#fff8ea'
    // crossed legs, body, shawl, head and folded hands
    k.add(mat, ball(0.5, near ? 20 : 12), cloth, 0, 0.17, 0.08, { s: [1.18, 0.36, 0.86] })
    k.add(
        mat,
        lathe(
            [
                [0, 0],
                [0.33, 0],
                [0.27, 0.35],
                [0.3, 0.6],
                [0.2, 0.75],
                [0, 0.8],
            ],
            n,
        ),
        cloth,
        0,
        0.18,
        -0.04,
    )
    k.add(mat, ball(0.24, n), skin, 0, 1.14, 0)
    k.add(mat, ball(0.255, n), '#2b1a14', 0, 1.2, -0.05, { s: [1, 0.92, 0.95] })
    k.add(mat, ball(0.075, near ? 10 : 5), skin, 0, 0.72, 0.31, { s: [0.7, 1.7, 0.8] })
    if (!near) k.add(mat, new THREE.TorusGeometry(0.28, 0.05, 3, 10), '#ffb52e', 0, 0.84, 0.02, { rx: Math.PI / 2 - 0.25 })
    else {
        for (const x of [-1, 1]) {
            k.add(
                mat,
                tube(
                    [
                        [x * 0.27, 0.86, 0],
                        [x * 0.37, 0.6, 0.1],
                        [x * 0.2, 0.55, 0.28],
                        [x * 0.03, 0.66, 0.31],
                    ],
                    0.06,
                    10,
                ),
                skin,
            )
            k.add(mat, ball(0.028, 8), '#1b1010', x * 0.085, 1.13, 0.222)
        }
        k.add(mat, new THREE.TorusGeometry(0.29, 0.035, 8, 28), '#ffb52e', 0, 0.84, 0.02, { rx: Math.PI / 2 - 0.25 })
        k.add(mat, new THREE.TorusGeometry(0.52, 0.03, 6, 32), '#ffc552', 0, 0.12, 0.08, { rx: Math.PI / 2, s: [1.1, 0.82, 1] })
        k.add(mat, box(0.022, 0.09, 0.02), '#f0a51c', 0, 1.24, 0.215)
    }
    return seated(seats, k.geometry(mat), mat, true)
}

// Both illustrated and modelled rows share the same arrival wave.
export function seated(seats, geo, mat, turn = false) {
    const mesh = new THREE.InstancedMesh(geo, mat, seats.length),
        o = new THREE.Object3D(),
        far = new Float32Array(seats.length)
    seats.forEach(([x, y, z, r], i) => {
        o.position.set(x, y, z)
        o.rotation.set(0, turn ? Math.atan2(-x, -z) : 0, 0)
        o.scale.setScalar(1.2)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
        far[i] = r
    })
    geo.setAttribute('far', new THREE.InstancedBufferAttribute(far, 1))
    const u = { time: { value: 0 }, gather: { value: 1 } }
    mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, u)
        s.vertexShader = s.vertexShader
            .replace(
                '#include <common>',
                '#include <common>\nattribute float far;uniform float time,gather;varying float vWave,vFar,vNew;',
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                float come=smoothstep(0.,1.,gather*9.-(far-10.)/7.5);
                transformed*=come;transformed.y-=(1.-come)*1.2;
                vNew=1.-come;vFar=clamp((far-10.)/52.,0.,1.)*(instanceMatrix[3].z<0.?1.:.3);
                vWave=pow(.5+.5*sin(far*.16-time*1.1),10.);`,
            )
        s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vWave,vFar,vNew;')
            .replace(
                '#include <opaque_fragment>',
                `outgoingLight=mix(outgoingLight,vec3(1.,.78,.42),vFar*.4);
                outgoingLight+=vec3(1.,.72,.32)*(vWave*.24+vNew*1.4+.05);
                #include <opaque_fragment>`,
            )
    }
    mesh.frustumCulled = false
    mesh.userData.light = u
    return mesh
}
// Coloured gems or beads. places: [x, y, z, scale, color]
export function beads(geo, mat, places) {
    const plain = geo.clone(),
        n = plain.attributes.position.count
    plain.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    const mesh = new THREE.InstancedMesh(plain, mat, places.length),
        o = new THREE.Object3D(),
        c = new THREE.Color()
    places.forEach(([x, y, z, s, color], i) => {
        o.position.set(x, y, z)
        o.scale.setScalar(s)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
        mesh.setColorAt(i, c.set(color))
    })
    mesh.computeBoundingSphere()
    return mesh
}

/* ---------- temples ---------- */
const KALASH = [
    [0, 0],
    [0.5, 0.02],
    [0.42, 0.14],
    [0.2, 0.2],
    [0.55, 0.36],
    [0.72, 0.62],
    [0.5, 0.9],
    [0.18, 1],
    [0.32, 1.1],
    [0.14, 1.2],
    [0.1, 1.5],
    [0, 1.9],
]
// A curved Nagara spire: square plan, ribbed sides, a ribbed disc and a golden kalash on top.
function spire(kit, m, w, h, x, y, z, color) {
    const pts = []
    for (let i = 0; i <= 40; i++) {
        const k = i / 40
        pts.push([w * (1 - Math.pow(k, 1.9) * 0.74) * (i % 4 === 0 ? 0.955 : 1), k * h])
    }
    const geo = reshape(lathe(pts, 48), v => {
        const a = Math.atan2(v.x, v.z),
            r = Math.hypot(v.x, v.z)
        const q = (0.86 / Math.pow(Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 0.75)) * (1 + 0.055 * Math.cos(a * 12))
        v.x = Math.sin(a) * r * q
        v.z = Math.cos(a) * r * q
    })
    kit.add(m.stone, geo, color, x, y, z, { tint: (c, v) => c.multiplyScalar(0.74 + 0.26 * clamp(v.y / h + 0.25)) })
    const disc = reshape(new THREE.TorusGeometry(w * 0.27, w * 0.12, 10, 40), v => {
        const a = Math.atan2(v.x, v.y),
            q = 1 + 0.07 * Math.cos(a * 16)
        v.x *= q
        v.y *= q
    })
    kit.add(m.gold, disc, '#ffc34d', x, y + h + w * 0.06, z, { rx: Math.PI / 2 })
    kit.add(m.gold, lathe(KALASH, 20), '#ffcf5e', x, y + h + w * 0.1, z, { s: w * 0.36 })
}
function column(kit, m, x, y, z, h, r, color) {
    const p = [
        [1.5, 0],
        [1.5, 0.05],
        [1.15, 0.08],
        [1.15, 0.13],
        [0.86, 0.16],
        [0.95, 0.48],
        [1.12, 0.5],
        [0.95, 0.52],
        [0.82, 0.82],
        [1.2, 0.86],
        [1.05, 0.9],
        [1.65, 0.96],
        [1.65, 1],
    ]
    kit.add(
        m.stone,
        lathe(
            p.map(([a, b]) => [a * r, b * h]),
            14,
        ),
        color,
        x,
        y,
        z,
    )
}
export function mandir(m, { stone = '#ffe9cf', trim = '#ffc34d', spires = 3, flag = '#ff5a1c', lit = true } = {}) {
    const k = new Kit()
    ;[
        [4.3, 0.2, 3.5],
        [4, 0.2, 3.2],
        [3.7, 0.2, 2.9],
    ].forEach(([w, h, d], i) =>
        k.add(m.stone, box(w, h, d), stone, 0, 0.1 + i * 0.2, 0, { tint: c => c.multiplyScalar(0.8 + i * 0.07) }),
    )
    for (let i = 0; i < 4; i++) k.add(m.stone, box(1.1, 0.15, 0.2), stone, 0, 0.075 + i * 0.15, 2.15 - i * 0.2)
    k.add(m.stone, box(2.5, 1.35, 1.7), stone, 0, 1.27, -0.3, { tint: c => c.multiplyScalar(0.72) })
    for (const x of [-1.6, -0.98, -0.42, 0.42, 0.98, 1.6]) column(k, m, x, 0.6, 1.15, 1.35, 0.105, stone)
    for (const x of [-1.6, 1.6]) for (const z of [0.4, -0.35, -1.1]) column(k, m, x, 0.6, z, 1.35, 0.105, stone)
    k.add(lit ? m.glow : m.matte, box(0.62, 1, 0.06), lit ? '#ffd98a' : '#5a2a14', 0, 1.1, 0.56)
    for (const x of [-0.85, 0.85]) k.add(lit ? m.glow : m.matte, box(0.3, 0.5, 0.06), lit ? '#ffb84f' : '#5a2a14', x, 1.35, 0.56)
    k.add(m.gold, box(3.85, 0.09, 2.95), trim, 0, 2, 0)
    k.add(m.stone, box(3.65, 0.2, 2.75), stone, 0, 2.13, 0)
    k.add(m.gold, box(3.75, 0.06, 2.85), trim, 0, 2.26, 0)
    // front porch roof
    k.add(
        m.stone,
        lathe(
            [
                [1.05, 0],
                [1, 0.12],
                [0.8, 0.36],
                [0.5, 0.54],
                [0.2, 0.64],
                [0, 0.66],
            ],
            28,
        ),
        stone,
        0,
        2.28,
        0.72,
        { tint: (c, v) => c.multiplyScalar(0.8 + 0.2 * Math.abs(Math.cos(Math.atan2(v.x, v.z) * 10))) },
    )
    k.add(m.gold, lathe(KALASH, 16), trim, 0, 2.92, 0.72, { s: 0.2 })
    spire(k, m, 0.92, 3, 0, 2.28, -0.45, stone)
    if (spires > 1) for (const x of [-1.28, 1.28]) spire(k, m, 0.5, 1.6, x, 2.28, -0.4, stone)
    if (spires > 3) for (const x of [-1.32, 1.32]) spire(k, m, 0.34, 0.95, x, 2.28, 0.82, stone)
    // quarter spires leaning on the main one
    for (const [x, z] of [
        [-0.62, -0.45],
        [0.62, -0.45],
        [0, 0.12],
    ])
        spire(k, m, 0.4, 1.7, x, 2.28, z, stone)
    k.add(m.gold, rod(0.02, 0.02, 1.2, 6), trim, 0.02, 6.2, -0.45)
    k.add(
        m.leaf,
        reshape(new THREE.PlaneGeometry(0.85, 0.42, 10, 3), v => {
            const q = v.x / 0.85 + 0.5
            v.y = v.y * (1 - q * 0.9) - q * 0.06
            v.z = Math.sin(q * 6) * 0.07
        }),
        flag,
        0.45,
        6.55,
        -0.45,
    )
    return k.build()
}
// A royal palace for devas: storeys, balconies, lit doorways and layered golden canopies, with no temple spire or flag.
export function palace(m, { stone = '#ffdf9e', dome = '#ffc34d', towers = true } = {}) {
    const k = new Kit(),
        gem = (x, y, z, i) => k.add(m.gem, ball(0.06, 10), GEMS[i % 5], x, y, z)
    // Layered golden canopies, like royal umbrellas, with a lotus bud on top.
    const canopy = (x, y, z, r, tiers) => {
        for (let i = 0; i < tiers; i++) {
            const w = r * (1.28 - i * 0.36),
                at = y + i * r * 0.5
            const roof = lathe(
                [
                    [1, 0],
                    [1.02, 0.05],
                    [0.8, 0.13],
                    [0.6, 0.25],
                    [0.44, 0.4],
                    [0.36, 0.5],
                    [0, 0.52],
                ],
                64,
            )
            k.add(
                m.gold,
                reshape(roof, v => {
                    const q = 1 + 0.035 * Math.cos(Math.atan2(v.x, v.z) * 16)
                    v.x *= q
                    v.z *= q
                }),
                dome,
                x,
                at,
                z,
                { s: [w, r, w] },
            )
            if (i) k.add(m.stone, rod(w * 0.62, w * 0.62, r * 0.16, 32), stone, x, at - r * 0.06, z)
            for (let j = 0; j < 12; j++)
                k.add(
                    m.gem,
                    ball(r * 0.045, 8),
                    GEMS[(i + j) % 5],
                    x + Math.sin((j / 12) * TAU) * w,
                    at - r * 0.03,
                    z + Math.cos((j / 12) * TAU) * w,
                )
        }
        k.add(m.gold, ball(r * 0.13, 16), dome, x, y + tiers * r * 0.5 + r * 0.1, z, { s: [1, 1.35, 1] })
    }
    const arch = (x, y, z, w, h) => {
        const s = new THREE.Shape()
        s.moveTo(-w / 2, 0)
        s.lineTo(-w / 2, h - w / 2)
        s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true)
        s.lineTo(w / 2, 0)
        const pane = new THREE.ShapeGeometry(s, 12)
        k.add(m.gold, pane, dome, x, y - 0.02, z, { s: [1.24, 1.12, 1] })
        k.add(m.glow, pane, '#ffc873', x, y, z + 0.012)
    }
    for (let i = 0; i < 3; i++)
        k.add(m.stone, box(5 - i * 0.24, 0.14, 3.2 - i * 0.24), stone, 0, 0.07 + i * 0.14, 0, {
            tint: c => c.multiplyScalar(0.78 + i * 0.08),
        })
    // Each storey is narrower than the one below, which leaves a balcony all round.
    ;[
        [3.9, 1.35, 2.1, 0.42, 7],
        [2.7, 1.05, 1.5, 1.95, 5],
    ].forEach(([w, h, d, y, n]) => {
        k.add(m.stone, box(w, h, d), stone, 0, y + h / 2, -0.15, {
            tint: (c, v) => c.multiplyScalar(0.8 + 0.2 * clamp(v.y / h + 0.5)),
        })
        const front = d / 2 - 0.15,
            step = (w - 0.4) / (n - 1)
        for (let i = 0; i < n; i++) {
            const x = -w / 2 + 0.2 + i * step
            column(k, m, x, y, front + 0.24, h, 0.075, stone)
            if (i < n - 1) arch(x + step / 2, y + 0.06, front + 0.02, step * 0.5, h * 0.74)
        }
        k.add(m.stone, box(w + 0.4, 0.13, d + 0.75), stone, 0, y + h + 0.06, -0.05)
        k.add(m.gold, box(w + 0.48, 0.05, d + 0.83), dome, 0, y + h + 0.15, -0.05)
        for (let i = 0; i <= n * 3; i++) {
            const x = (i / (n * 3) - 0.5) * (w + 0.3)
            k.add(m.stone, rod(0.025, 0.035, 0.2, 8), stone, x, y + h + 0.26, d / 2 + 0.28)
            if (i % 3 === 0) gem(x, y + h + 0.06, d / 2 + 0.34, i / 3)
        }
        k.add(m.gold, box(w + 0.36, 0.045, 0.07), dome, 0, y + h + 0.37, d / 2 + 0.28)
    })
    k.add(m.stone, rod(0.82, 0.86, 0.5, 40), stone, 0, 3.4, -0.15)
    for (let i = 0; i < 12; i++) gem(Math.sin((i / 12) * TAU) * 0.86, 3.46, Math.cos((i / 12) * TAU) * 0.86 - 0.15, i)
    canopy(0, 3.68, -0.15, 1.05, 3)
    for (const x of [-1.62, 1.62]) canopy(x, 1.97, 0.45, 0.34, 2)
    if (towers)
        for (const x of [-2.15, 2.15]) {
            k.add(m.stone, rod(0.4, 0.46, 2.7, 24), stone, x, 1.75, 0.2)
            for (const y of [1.2, 2.2]) k.add(m.gold, rod(0.47, 0.47, 0.07, 24), dome, x, y, 0.2)
            arch(x, 2.35, 0.63, 0.26, 0.5)
            canopy(x, 3.12, 0.2, 0.5, 2)
        }
    return k.build()
}
// Airavat, Indra's white elephant with four tusks.
export function airavat(m) {
    const k = new Kit(),
        skin = '#f3f1f4',
        cloth = '#c8244f'
    k.add(m.matte, ball(0.72, 32), skin, 0, 1.3, 0, { s: [1.3, 0.95, 0.88] })
    for (const x of [-0.55, 0.52])
        for (const z of [-0.32, 0.32]) {
            k.add(
                m.matte,
                lathe(
                    [
                        [0.25, 0],
                        [0.25, 0.06],
                        [0.2, 0.3],
                        [0.24, 0.8],
                        [0.26, 1.1],
                        [0, 1.15],
                    ],
                    20,
                ),
                skin,
                x,
                0,
                z,
            )
            k.add(m.gold, new THREE.TorusGeometry(0.215, 0.035, 8, 24), '#ffc34d', x, 0.24, z, { rx: Math.PI / 2 })
        }
    k.add(m.matte, ball(0.48, 28), skin, 1.12, 1.72, 0, { s: [0.95, 1.05, 0.9] })
    for (const z of [-0.17, 0.17]) k.add(m.matte, ball(0.25, 20), skin, 1.1, 2.03, z)
    // The trunk thins towards a raised tip.
    const path = new THREE.CatmullRomCurve3(
        [
            [1.42, 1.62, 0],
            [1.68, 1.25, 0],
            [1.76, 0.8, 0],
            [1.96, 0.55, 0],
            [2.2, 0.68, 0],
            [2.24, 0.88, 0],
        ].map(p => new THREE.Vector3(...p)),
    )
    for (let i = 0; i <= 34; i++) {
        const p = path.getPoint(i / 34)
        k.add(m.matte, ball(mix(0.22, 0.085, i / 34), 14), skin, p.x, p.y, p.z)
    }
    for (const z of [-1, 1]) {
        k.add(m.matte, ball(0.44, 24), '#eadfe3', 0.95, 1.68, z * 0.52, { s: [0.75, 1.05, 0.16], ry: z * 0.45 })
        k.add(m.gem, ball(0.045, 12), '#1a0f0c', 1.47, 1.84, z * 0.26)
        for (const [y, far] of [
            [1.5, 0.52],
            [1.38, 0.36],
        ])
            k.add(
                m.stone,
                tube(
                    [
                        [1.38, y, z * 0.2],
                        [1.6, y - 0.16, z * 0.32],
                        [1.4 + far, y - 0.06, z * 0.34],
                    ],
                    0.042,
                    12,
                ),
                '#fff6dc',
            )
    }
    k.add(
        m.matte,
        tube(
            [
                [-0.92, 1.45, 0],
                [-1.06, 1.1, 0],
                [-1.02, 0.7, 0.03],
            ],
            0.035,
            10,
        ),
        skin,
    )
    k.add(m.matte, ball(0.735, 32), cloth, -0.05, 1.33, 0, { s: [0.62, 0.95, 0.91] })
    for (const x of [-0.45, 0.35])
        k.add(m.gold, new THREE.TorusGeometry(0.62, 0.03, 8, 40), '#ffc34d', x, 1.32, 0, { ry: Math.PI / 2, s: [0.98, 1, 1] })
    k.add(m.gold, ball(0.2, 20), '#ffc34d', 1.4, 2.02, 0, { s: [0.5, 1, 0.9] })
    k.add(m.gem, ball(0.07, 12), GEMS[0], 1.5, 2.04, 0)
    return k.build()
}
export function pavilion(m, stone = '#fff0d8', dome = '#ffc34d') {
    const k = new Kit()
    k.add(m.stone, rod(1.25, 1.35, 0.25, 8), stone, 0, 0.12, 0)
    for (let i = 0; i < 8; i++)
        column(k, m, Math.cos((i / 8) * TAU) * 1.02, 0.25, Math.sin((i / 8) * TAU) * 1.02, 1.2, 0.075, stone)
    k.add(m.gold, rod(1.25, 1.25, 0.12, 32), dome, 0, 1.5, 0)
    k.add(
        m.gold,
        reshape(
            lathe(
                [
                    [1.1, 0],
                    [1.2, 0.2],
                    [1.12, 0.5],
                    [0.8, 0.85],
                    [0.38, 1.08],
                    [0.1, 1.2],
                    [0, 1.22],
                ],
                48,
            ),
            v => {
                const q = 1 + 0.035 * Math.cos(Math.atan2(v.x, v.z) * 12)
                v.x *= q
                v.z *= q
            },
        ),
        dome,
        0,
        1.56,
        0,
    )
    k.add(m.gold, lathe(KALASH, 16), dome, 0, 2.74, 0, { s: 0.24 })
    return k.build()
}
export function goldPillar(m, h = 6) {
    const k = new Kit()
    const p = [
        [0.62, 0],
        [0.62, 0.05],
        [0.5, 0.06],
        [0.52, 0.1],
        [0.36, 0.13],
        [0.31, 0.16],
        [0.36, 0.45],
        [0.4, 0.47],
        [0.36, 0.49],
        [0.29, 0.82],
        [0.4, 0.86],
        [0.34, 0.89],
        [0.56, 0.95],
        [0.62, 0.96],
        [0.62, 1],
    ]
    k.add(
        m.gold,
        reshape(
            lathe(
                p.map(([a, b]) => [a, b * h]),
                48,
            ),
            v => {
                if (v.y < h * 0.16 || v.y > h * 0.82) return
                const q = 1 + 0.05 * Math.cos(Math.atan2(v.x, v.z) * 12)
                v.x *= q
                v.z *= q
            },
        ),
        '#ffc552',
    )
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 8; j++) {
            const a = (j / 8) * TAU,
                y = h * [0.105, 0.47, 0.855, 0.955][i],
                r = [0.5, 0.39, 0.38, 0.6][i]
            k.add(m.gem, ball(0.07, 10), GEMS[(i + j) % 5], Math.sin(a) * r, y, Math.cos(a) * r)
        }
    return k.build()
}

/* ---------- nature ---------- */
export function island(m, r, top = '#3f8f3a', seed = 1, depth = 0.85, under = '#6e5a4c') {
    const geo = reshape(new THREE.IcosahedronGeometry(1, 26), v => {
        const n = fbm(v.x * 2.4 + seed * 7, v.y * 2.4, v.z * 2.4),
            rough = 1 + (fbm(v.x * 11, v.y * 11, v.z * 11) - 0.5) * 0.17
        if (v.y > 0) v.set(v.x * (1 + n * 0.1), v.y * 0.1 + (n - 0.5) * 0.06, v.z * (1 + n * 0.1))
        else {
            const taper = 1 - Math.pow(-v.y, 1.6) * 0.45
            v.set(
                v.x * taper * (0.96 + n * 0.3) * rough,
                v.y * depth * (0.6 + n * 0.9) * rough,
                v.z * taper * (0.96 + n * 0.3) * rough,
            )
        }
    })
    const green = new THREE.Color(top),
        k = new Kit()
    k.add(m.matte, geo, under, 0, 0, 0, {
        s: r,
        tint: (c, v) => {
            const n = fbm(v.x * 6, v.y * 6, v.z * 6)
            if (v.y > -0.05) c.copy(green).multiplyScalar(0.6 + n * 0.75)
            else c.multiplyScalar(0.45 + n * 0.8)
        },
    })
    return k.build()
}
export function mountain(m, r, h, seed, color = '#ffbf45', snow = false) {
    const geo = reshape(new THREE.ConeGeometry(r, h, 40, 22), v => {
        const k = clamp(0.5 - v.y / h),
            n = fbm(v.x * 0.5 + seed, v.y * 0.45, v.z * 0.5 + seed)
        const ridge = Math.abs(n - 0.5) * 2
        v.x *= 1 + (n - 0.5) * 1.1
        v.z *= 1 + (n - 0.5) * 1.1
        v.y -= ridge * h * 0.13 * k
    })
    return new Kit()
        .add(snow ? m.matte : m.gold, geo, color, 0, h / 2, 0, {
            tint: (c, v) => {
                const up = v.y / h + 0.5
                if (snow && up + (fbm(v.x * 2 + seed, v.y * 2, v.z * 2) - 0.5) * 0.5 > 0.42) c.set('#f6faff')
                else c.multiplyScalar(0.62 + 0.5 * clamp(up))
            },
        })
        .build()
}
export function tree(m, { leaf = '#2f7d33', fruit = '#ffc93a', seed = 1 } = {}) {
    const k = new Kit(),
        r = random(seed * 991 + 7)
    k.add(
        m.matte,
        tube(
            [
                [0, 0, 0],
                [0.08, 0.6, 0.03],
                [-0.04, 1.2, 0],
                [0.05, 1.75, 0],
            ],
            0.13,
        ),
        '#6a4630',
        0,
        0,
        0,
        { tint: (c, v) => c.multiplyScalar(0.65 + noise(v.x * 20, v.y * 5, v.z * 20) * 0.7) },
    )
    for (const a of [0.4, 2.5, 4.6])
        k.add(
            m.matte,
            tube(
                [
                    [0, 1.05, 0],
                    [Math.cos(a) * 0.3, 1.4, Math.sin(a) * 0.3],
                    [Math.cos(a) * 0.62, 1.85, Math.sin(a) * 0.62],
                ],
                0.06,
                8,
            ),
            '#5e3d2a',
        )
    // Leaf cards scattered over a crown, darker inside and below.
    const quad = reshape(new THREE.PlaneGeometry(0.3, 0.17, 2, 1), v => {
        v.z = -Math.abs(v.x) * 0.35
        if (Math.abs(v.x) > 0.1) v.y *= 0.25
    })
    const light = new THREE.Color()
    for (let i = 0; i < 420; i++) {
        const a = r() * TAU,
            u = r() * 2 - 1,
            q = Math.sqrt(1 - u * u),
            d = 0.55 + 0.45 * Math.cbrt(r())
        const lump = 0.82 + noise(Math.cos(a) * 2 + seed, u * 2, Math.sin(a) * 2) * 0.42
        const x = Math.cos(a) * q * d * 1.12 * lump,
            y = u * d * 0.86 * lump,
            z = Math.sin(a) * q * d * 1.12 * lump
        light.set(leaf).multiplyScalar(0.45 + d * 0.4 + clamp(y) * 0.6 + r() * 0.25)
        k.add(m.leaf, quad, light, x, 2.25 + y, z, { rx: r() * 3, ry: r() * TAU, rz: r() * 3, s: 0.9 + r() * 0.7 })
    }
    if (fruit)
        for (let i = 0; i < 14; i++) {
            const a = r() * TAU,
                u = r() * 1.5 - 0.7,
                q = Math.sqrt(1 - u * u)
            k.add(m.stone, ball(0.07, 8), fruit, Math.cos(a) * q * 1.08, 2.22 + u * 0.85, Math.sin(a) * q * 1.08)
        }
    return k.build()
}
function petalShape(w, l, lift, curl) {
    return reshape(new THREE.PlaneGeometry(1, 1, 8, 12), v => {
        const k = clamp(v.y + 0.5),
            side = v.x * 2,
            half = w * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.72) * 0.98 + 0.03), 0.75)
        v.set((side * half) / 2, lift * Math.pow(k, 1.35) + side * side * half * 0.35, l * (k - curl * k * k * k))
    })
}
export function lotus(m, r = 1, tip = '#ff4f93', base = '#ffe3ee', rows = 3) {
    const k = new Kit(),
        a = new THREE.Color(base),
        b = new THREE.Color(tip)
    for (let i = 0; i < rows; i++) {
        const n = 12 - i * 2,
            geo = petalShape(0.62 - i * 0.07, 1.02 - i * 0.16, 0.34 + i * 0.2, 0.1 + i * 0.13)
        for (let j = 0; j < n; j++)
            k.add(m.petal, geo, base, 0, 0, 0, {
                s: r,
                ry: ((j + (i % 2) / 2) / n) * TAU,
                tint: (c, v) => c.copy(a).lerp(b, clamp(v.length() * 1.05 - 0.08)),
            })
    }
    k.add(m.stone, rod(0.3 * r, 0.2 * r, 0.16 * r, 24), '#ffd23c', 0, 0.12 * r, 0)
    return k.build()
}

/* ---------- figures ---------- */
const SKIN = '#d9945f'
function face(k, m, y, z, s, { closed = false } = {}) {
    for (const x of [-0.105, 0.105]) {
        if (closed)
            k.add(
                m.matte,
                tube(
                    [
                        [-0.045, 0.012, 0],
                        [0, -0.012, 0.012],
                        [0.045, 0.012, 0],
                    ],
                    0.009,
                    8,
                ),
                '#3a1c10',
                x * s,
                y + 0.01 * s,
                z + 0.262 * s,
                { s },
            )
        else {
            k.add(m.stone, ball(0.05, 14), '#ffffff', x * s, y + 0.01 * s, z + 0.232 * s, { s: [s * 1.05, s, s * 0.6] })
            k.add(m.gem, ball(0.031, 12), '#2a1208', x * s, y + 0.008 * s, z + 0.254 * s, { s: [s, s, s * 0.6] })
        }
        k.add(
            m.matte,
            tube(
                [
                    [-0.055, 0, 0],
                    [0, 0.02, 0.012],
                    [0.055, 0, -0.008],
                ],
                0.0095,
                8,
            ),
            '#24120c',
            x * s,
            y + 0.092 * s,
            z + 0.252 * s,
            { s },
        )
    }
    k.add(m.matte, ball(0.032, 10), SKIN, 0, y - 0.045 * s, z + 0.287 * s, { s: [s * 0.8, s, s * 0.9] })
    k.add(
        m.matte,
        tube(
            [
                [-0.062, 0.014, 0],
                [0, -0.012, 0.018],
                [0.062, 0.014, 0],
            ],
            0.0115,
            10,
        ),
        '#b23a34',
        0,
        y - 0.115 * s,
        z + 0.258 * s,
        { s },
    )
    k.add(m.matte, box(0.012, 0.075, 0.01), '#ffb01f', -0.026 * s, y + 0.15 * s, z + 0.25 * s, { s, rx: -0.45 })
    k.add(m.matte, box(0.012, 0.075, 0.01), '#ffb01f', 0.026 * s, y + 0.15 * s, z + 0.25 * s, { s, rx: -0.45 })
    k.add(m.matte, ball(0.018, 10), '#d81f26', 0, y + 0.135 * s, z + 0.268 * s, { s })
}
// The child who rides the lotus, hands folded.
export function child(m) {
    const k = new Kit()
    k.add(
        m.matte,
        lathe(
            [
                [0, 0],
                [0.34, 0.02],
                [0.36, 0.12],
                [0.26, 0.34],
                [0.2, 0.5],
                [0.12, 0.6],
                [0, 0.62],
            ],
            28,
        ),
        '#ff8a1c',
        0,
        0.1,
        0,
    )
    for (const x of [-1, 1]) {
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.08, 0.08, 0.12],
                    [x * 0.38, 0.08, 0.12],
                    [x * 0.3, 0.06, 0.34],
                    [x * -0.06, 0.05, 0.36],
                ],
                0.095,
                14,
            ),
            '#fff4e2',
        )
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.17, 0.6, 0],
                    [x * 0.3, 0.42, 0.08],
                    [x * 0.2, 0.36, 0.24],
                    [x * 0.03, 0.46, 0.29],
                ],
                0.052,
                14,
            ),
            SKIN,
        )
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.15, 0.63, 0],
                    [x * 0.26, 0.5, 0.04],
                ],
                0.075,
                6,
            ),
            '#ff8a1c',
        )
        k.add(m.matte, ball(0.055, 10), SKIN, x * 0.02, 0.52, 0.29, { s: [0.5, 1.3, 0.8] })
        k.add(m.matte, ball(0.055, 10), SKIN, x * 0.285, 0.93, 0, { s: [0.5, 1, 0.8] })
    }
    k.add(m.gold, new THREE.TorusGeometry(0.13, 0.018, 8, 28), '#ffc552', 0, 0.68, 0.03, { rx: 1.25 })
    k.add(m.matte, rod(0.075, 0.085, 0.12), SKIN, 0, 0.71, 0)
    k.add(m.matte, ball(0.29, 32), SKIN, 0, 0.96, 0, { s: [0.96, 1.02, 0.94] })
    k.add(
        m.matte,
        reshape(new THREE.SphereGeometry(0.305, 32, 20, 0, TAU, 0, Math.PI * 0.56), v => {
            if (v.z > 0.02) v.y = Math.max(v.y, 0.13 + noise(v.x * 9, 1, 2) * 0.05)
            v.multiplyScalar(1 + noise(v.x * 14, v.y * 14, v.z * 14) * 0.05)
        }),
        '#1c100c',
        0,
        0.98,
        -0.025,
    )
    face(k, m, 0.94, -0.012, 1)
    return k.build()
}
export function devotee(m, robe = '#e0568e', veil = '#ffd34d', carry) {
    const k = new Kit()
    k.add(
        m.matte,
        reshape(
            lathe(
                [
                    [0, 0],
                    [0.46, 0],
                    [0.42, 0.2],
                    [0.27, 0.72],
                    [0.17, 0.95],
                    [0.21, 1.15],
                    [0.17, 1.32],
                    [0.07, 1.4],
                    [0, 1.4],
                ],
                36,
            ),
            v => {
                if (v.y > 0.8) return
                const q = 1 + 0.07 * Math.cos(Math.atan2(v.x, v.z) * 14) * (1 - v.y / 0.8)
                v.x *= q
                v.z *= q
            },
        ),
        robe,
    )
    k.add(m.gold, new THREE.TorusGeometry(0.43, 0.022, 8, 40), '#ffc552', 0, 0.06, 0, { rx: Math.PI / 2 })
    for (const x of [-1, 1]) {
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.18, 1.28, 0],
                    [x * 0.27, 1.08, 0.06],
                    [x * 0.17, 1.02, 0.2],
                    [x * 0.03, 1.12, 0.25],
                ],
                0.045,
                12,
            ),
            SKIN,
        )
        k.add(m.matte, ball(0.05, 10), SKIN, x * 0.02, 1.17, 0.25, { s: [0.5, 1.4, 0.8] })
    }
    k.add(m.matte, rod(0.06, 0.07, 0.12), SKIN, 0, 1.42, 0)
    k.add(m.matte, ball(0.2, 24), SKIN, 0, 1.6, 0)
    k.add(m.matte, new THREE.SphereGeometry(0.205, 24, 16, 0, TAU, 0, Math.PI * 0.45), '#1c100c', 0, 1.615, -0.012)
    k.add(
        m.leaf,
        reshape(new THREE.SphereGeometry(0.235, 28, 20, Math.PI * 0.94, Math.PI * 1.12, 0, Math.PI * 0.95), v => {
            if (v.y < 0) {
                v.y *= 2.7
                v.x *= 1.25
                v.z *= 1.05
            }
        }),
        veil,
        0,
        1.62,
        -0.02,
    )
    face(k, m, 1.585, -0.01, 0.7, { closed: !carry })
    if (carry)
        k.add(
            m.stone,
            lathe(
                [
                    [0, 0],
                    [0.12, 0.01],
                    [0.2, 0.1],
                    [0.19, 0.2],
                    [0.09, 0.27],
                    [0.12, 0.31],
                ],
                24,
            ),
            '#c7a14a',
            0,
            1.83,
            0,
        )
    return k.build()
}
const LEG = [
    [0.055, 0],
    [0.05, 0.12],
    [0.042, 0.35],
    [0.075, 0.62],
    [0.09, 0.75],
]
export function cow(m, { hide = '#fbf6ee', patch = '#c98a55', deer = false } = {}) {
    const k = new Kit(),
        thin = deer ? 0.74 : 1
    const dapple = (c, v) => {
        if (deer) c.multiplyScalar(noise(v.x * 16, v.y * 16, v.z * 16) > 0.74 ? 1.7 : v.y < -0.12 ? 1.5 : 1)
        else if (noise(v.x * 3.4 + 4, v.y * 3.4, v.z * 3.4) > 0.63) c.set(patch)
    }
    k.add(
        m.matte,
        reshape(ball(0.4, 32), v => {
            v.x *= 1.75
            v.y *= v.y < 0 ? 1 : 0.92
        }),
        hide,
        0,
        1,
        0,
        { s: [0.95, thin, thin * 0.95], tint: dapple },
    )
    if (!deer) k.add(m.matte, ball(0.18, 16), hide, 0.34, 1.32, 0, { s: [1.2, 0.8, 0.8] })
    for (const [x, z] of [
        [-0.42, -0.17],
        [-0.42, 0.17],
        [0.42, -0.17],
        [0.42, 0.17],
    ]) {
        k.add(m.matte, lathe(LEG, 14), hide, x, 0, z * thin, { s: [thin, deer ? 1.12 : 1, thin] })
        k.add(m.matte, rod(0.056, 0.064, 0.09), '#3a2a20', x, 0.045, z * thin, { s: [thin, 1, thin] })
    }
    const hy = deer ? 1.78 : 1.42,
        hx = deer ? 0.86 : 0.95
    k.add(
        m.matte,
        tube(
            [
                [0.45, 1.1, 0],
                [0.66, deer ? 1.4 : 1.25, 0],
                [hx - 0.05, hy, 0],
            ],
            deer ? 0.1 : 0.17,
            12,
        ),
        hide,
    )
    k.add(
        m.matte,
        reshape(ball(0.17, 24), v => {
            if (v.x > 0) {
                v.x *= 1.9
                v.y *= 0.8
                v.z *= 0.72
            }
        }),
        hide,
        hx,
        hy,
        0,
        { rz: -0.42, s: deer ? 0.85 : 1.1 },
    )
    k.add(m.matte, ball(0.075, 14), deer ? '#2a1a14' : '#e8a596', hx + 0.27 * (deer ? 0.86 : 1.1), hy - 0.125, 0, {
        s: deer ? 0.6 : 1.1,
    })
    for (const z of [-1, 1]) {
        k.add(m.gem, ball(0.026, 10), '#160b08', hx + 0.09, hy + 0.05, z * 0.125)
        k.add(m.matte, ball(0.09, 12), hide, hx - 0.09, hy + 0.09, z * 0.21, { s: [0.5, 0.45, 1.3], rx: z * 0.35 })
        if (deer)
            for (const [a, b] of [
                [0.05, 0.5],
                [0.2, 0.36],
            ])
                k.add(
                    m.matte,
                    tube(
                        [
                            [hx - 0.05, hy + 0.12, z * 0.06],
                            [hx - 0.14, hy + 0.3, z * 0.15],
                            [hx - 0.1 + a, hy + b + 0.1, z * 0.19],
                        ],
                        0.018,
                        8,
                    ),
                    '#7a5535',
                )
        else
            k.add(
                m.gold,
                tube(
                    [
                        [hx - 0.06, hy + 0.13, z * 0.09],
                        [hx - 0.04, hy + 0.27, z * 0.24],
                        [hx + 0.06, hy + 0.42, z * 0.18],
                    ],
                    0.03,
                    10,
                ),
                '#e8b45a',
            )
    }
    k.add(
        m.matte,
        tube(
            [
                [-0.68, 1.15, 0],
                [-0.82, 0.9, 0],
                [-0.8, deer ? 0.95 : 0.5, 0.02],
            ],
            0.025,
            10,
        ),
        hide,
    )
    if (!deer) {
        k.add(m.matte, ball(0.06, 10), '#3a2a20', -0.8, 0.46, 0.02, { s: [0.8, 1.8, 0.8] })
        for (let i = 0; i < 16; i++)
            k.add(
                m.matte,
                ball(0.05, 8),
                i % 2 ? '#ff8a1c' : '#ffd23c',
                0.62 + Math.cos((i / 16) * TAU) * 0.09,
                1.2 + Math.cos((i / 16) * TAU) * 0.21,
                Math.sin((i / 16) * TAU) * 0.23,
            )
    }
    return k.build()
}
/* ---------- the three rides of Vachanamrut Gadhada Pratham 1 ----------
   Each faces +z and returns its model, the child's seat, and move(time, beat from -1 to 1, tail flat or not). */
function wingPair(m, colors, length, wide) {
    return [-1, 1].map(side => {
        const w = new Kit(),
            q = length / 0.92
        colors.forEach((color, row) => {
            for (let i = 0; i < 8; i++) {
                const len = length * (1 - row * 0.3) * (1 - i * 0.065)
                const vane = reshape(new THREE.CircleGeometry(1, 20), v => {
                    v.x *= wide
                    v.y = (v.y * 0.5 + 0.5) * len
                })
                w.add(m.leaf, vane, color, 0, 0.02 + row * 0.03 + i * 0.004, (0.3 - i * 0.08) * q, {
                    rx: Math.PI / 2,
                    rz: -side * (1.25 + i * 0.13),
                    tint: (c, v) => c.multiplyScalar(0.62 + (v.y / len) * 0.5),
                })
            }
        })
        w.add(
            m.gold,
            tube(
                [
                    [0, 0.05, 0.36 * q],
                    [side * 0.3 * q, 0.09, 0.42 * q],
                    [side * 0.62 * q, 0.05, 0.3 * q],
                ],
                0.04,
                14,
            ),
            '#ffc34d',
        )
        return w.build()
    })
}
function flap(wings, beat) {
    wings[0].rotation.z = -0.22 - beat
    wings[1].rotation.z = 0.22 + beat
}
// Garud, the great golden eagle, with a crown and a folded-feather breast.
export function garud(m) {
    const k = new Kit(),
        brown = '#b8651c',
        gold = '#f0a52c',
        cream = '#fff1d2'
    const scales = (c, v) => c.multiplyScalar(0.8 + 0.25 * Math.abs(Math.sin(v.y * 22 + Math.sin(v.x * 26) * 0.9)))
    k.add(m.matte, ball(0.5, 36), brown, 0, 0, -0.05, { s: [0.95, 0.8, 1.5], tint: scales })
    k.add(m.matte, ball(0.42, 32), gold, 0, -0.06, 0.4, { s: [0.95, 0.95, 0.95], tint: scales })
    const path = new THREE.CatmullRomCurve3(
        [
            [0, 0.1, 0.55],
            [0, 0.42, 0.78],
            [0, 0.74, 0.84],
        ].map(p => new THREE.Vector3(...p)),
    )
    for (let i = 0; i <= 18; i++) {
        const p = path.getPoint(i / 18)
        k.add(m.matte, ball(mix(0.32, 0.2, i / 18), 18), i < 12 ? (i % 2 ? gold : '#d9861f') : cream, p.x, p.y, p.z)
    }
    k.add(m.matte, ball(0.24, 28), cream, 0, 0.88, 0.88, { s: [0.95, 0.95, 1.08] })
    // hooked beak
    const hook = new THREE.CatmullRomCurve3(
        [
            [0, 0.89, 1.06],
            [0, 0.9, 1.22],
            [0, 0.84, 1.33],
            [0, 0.73, 1.34],
        ].map(p => new THREE.Vector3(...p)),
    )
    for (let i = 0; i <= 16; i++) {
        const p = hook.getPoint(i / 16)
        k.add(m.stone, ball(mix(0.1, 0.018, i / 16), 14), '#ffb01f', p.x, p.y, p.z)
    }
    k.add(m.stone, ball(0.07, 14), '#f59a12', 0, 0.8, 1.13, { s: [0.9, 0.5, 1.4] })
    for (const x of [-1, 1]) {
        k.add(m.stone, ball(0.068, 16), '#ffffff', x * 0.175, 0.93, 1.02, { s: [0.55, 1, 1] })
        k.add(m.gem, ball(0.04, 14), '#1a0f0a', x * 0.205, 0.93, 1.045, { s: [0.55, 1, 1] })
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.09, 1.02, 1.11],
                    [x * 0.19, 1.03, 1.03],
                    [x * 0.24, 0.99, 0.93],
                ],
                0.024,
                8,
            ),
            brown,
        )
        // tucked talons
        k.add(
            m.stone,
            tube(
                [
                    [x * 0.2, -0.35, 0.1],
                    [x * 0.22, -0.52, 0],
                    [x * 0.22, -0.55, -0.2],
                ],
                0.055,
                10,
            ),
            '#ffb01f',
        )
        for (const t of [-1, 0, 1])
            k.add(
                m.stone,
                tube(
                    [
                        [x * 0.22, -0.55, -0.18],
                        [x * 0.22 + t * 0.07, -0.6, -0.32],
                        [x * 0.22 + t * 0.08, -0.56, -0.4],
                    ],
                    0.026,
                    8,
                ),
                '#f59a12',
            )
    }
    // crown, necklace and saddle
    k.add(
        m.gold,
        lathe(
            [
                [0.2, 0],
                [0.225, 0.04],
                [0.19, 0.1],
                [0.2, 0.2],
                [0.13, 0.3],
                [0.05, 0.4],
                [0.03, 0.48],
                [0, 0.5],
            ],
            32,
        ),
        '#ffc34d',
        0,
        1.03,
        0.84,
        { rx: -0.1 },
    )
    for (let i = 0; i < 9; i++)
        k.add(m.gem, ball(0.03, 10), GEMS[i % 5], Math.sin((i / 9) * TAU) * 0.215, 1.09, 0.835 + Math.cos((i / 9) * TAU) * 0.215)
    k.add(m.gold, new THREE.TorusGeometry(0.33, 0.035, 10, 40), '#ffc34d', 0, 0.26, 0.66, { rx: 1.0 })
    k.add(m.gem, ball(0.07, 14), GEMS[0], 0, 0.06, 0.92)
    k.add(m.matte, ball(0.42, 28), '#c8244f', 0, 0.36, -0.2, { s: [1, 0.3, 1.05] })
    k.add(m.gold, new THREE.TorusGeometry(0.42, 0.03, 8, 40), '#ffc34d', 0, 0.35, -0.2, { rx: Math.PI / 2 })
    const g = new THREE.Group(),
        fan = new Kit()
    for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 1.15
        const vane = reshape(new THREE.CircleGeometry(1, 24), v => {
            v.x *= 0.13
            v.y = (v.y * 0.5 + 0.5) * 1.05
        })
        fan.add(m.leaf, vane, i % 2 ? gold : brown, 0, 0, i * 0.004, {
            rz: a,
            tint: (c, v) => (v.y > 0.86 ? c.set(cream) : c.multiplyScalar(0.7 + v.y * 0.4)),
        })
    }
    const tail = fan.build(),
        wings = wingPair(m, [brown, gold, '#fff1d2'], 1.45, 0.15)
    tail.position.set(0, 0.05, -0.66)
    wings.forEach((w, i) => {
        w.position.set(i ? 0.38 : -0.38, 0.14, 0.02)
        if (!m.art.maps.wing) return
        // Keep the shoulder pivot as the view changes from side to rear.
        const plumage = m.art.model('wing', 1.02, 1.64, !i)
        plumage.position.set(i ? 0.76 : -0.76, 0, 0.48)
        w.children.forEach(part => (part.visible = false))
        w.add(plumage)
        w.userData.plumage = plumage
    })
    const eagle = k.build()
    const golden = m.art.model('garud', 1.87, 2.37)
    golden.position.set(0, -0.82, 0.12)
    g.add(eagle, golden, tail, ...wings)
    return {
        model: g,
        seat: [0, 0.38, -0.2],
        move(T, beat, flat) {
            flap(wings, beat * 0.3 + (flat ? -0.12 : 0.3))
            const illustrated = !flat && !!m.art.maps.garud
            eagle.visible = tail.visible = !illustrated
            golden.visible = illustrated
            for (const wing of wings) {
                const plume = wing.userData.plumage
                if (!plume) continue
                plume.rotation.x = flat ? -Math.PI / 2 : -1.4
                plume.position.y = flat ? 0.08 : 0
            }
            golden.rotation.y = -g.parent.rotation.y * 0.87
            g.rotation.x = flat || illustrated ? 0 : -0.3
            tail.rotation.x = (flat ? -1.5 : -1.15) + Math.sin(T * 1.3) * 0.04
        },
    }
}
function horse(m) {
    const k = new Kit(),
        white = '#fdf8ef',
        mane = '#e9c27a'
    k.add(m.matte, ball(0.3, 30), white, 0, 0.72, 0, { s: [0.82, 0.92, 1.6] })
    k.add(m.matte, ball(0.25, 24), white, 0, 0.74, 0.3, { s: [0.9, 1.05, 0.9] })
    const path = new THREE.CatmullRomCurve3(
        [
            [0, 0.82, 0.38],
            [0, 1.1, 0.58],
            [0, 1.34, 0.68],
        ].map(p => new THREE.Vector3(...p)),
    )
    for (let i = 0; i <= 16; i++) {
        const p = path.getPoint(i / 16)
        k.add(m.matte, ball(mix(0.21, 0.125, i / 16), 16), white, p.x, p.y, p.z)
        k.add(m.matte, ball(0.075, 10), mane, Math.sin(i * 1.7) * 0.025, p.y + 0.08, p.z - mix(0.2, 0.12, i / 16), {
            s: [0.7, 1.3, 0.8],
        })
    }
    k.add(
        m.matte,
        reshape(ball(0.14, 24), v => {
            if (v.z > 0) {
                v.z *= 2.3
                v.x *= 0.78
                v.y *= 0.82
            }
        }),
        white,
        0,
        1.38,
        0.74,
        { rx: 0.62 },
    )
    for (const x of [-1, 1]) {
        k.add(m.matte, new THREE.ConeGeometry(0.045, 0.15, 10), white, x * 0.075, 1.54, 0.67, { rz: -x * 0.15 })
        k.add(m.gem, ball(0.026, 10), '#1a0f0a', x * 0.115, 1.39, 0.83)
        // galloping legs
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.14, 0.6, 0.38],
                    [x * 0.14, 0.42, 0.62 + x * 0.05],
                    [x * 0.14, 0.18, 0.52 + x * 0.1],
                ],
                0.058,
                12,
            ),
            white,
        )
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.15, 0.62, -0.35],
                    [x * 0.15, 0.38, -0.42 + x * 0.05],
                    [x * 0.15, 0.12, -0.66 + x * 0.08],
                ],
                0.066,
                12,
            ),
            white,
        )
        k.add(m.gold, ball(0.066, 12), '#ffc34d', x * 0.14, 0.17, 0.52 + x * 0.1)
        k.add(m.gold, ball(0.072, 12), '#ffc34d', x * 0.15, 0.11, -0.66 + x * 0.08)
    }
    k.add(
        m.gold,
        tube(
            [
                [0, 1.55, 0.72],
                [0, 1.72, 0.7],
                [0, 1.84, 0.62],
            ],
            0.022,
            8,
        ),
        '#ffc34d',
    )
    k.add(m.matte, ball(0.06, 12), '#e02a5c', 0, 1.84, 0.62, { s: [0.7, 1.6, 0.7] })
    k.add(
        m.matte,
        tube(
            [
                [0, 0.8, -0.46],
                [0, 0.82, -0.68],
                [0.03, 0.52, -0.8],
            ],
            0.06,
            12,
        ),
        mane,
    )
    k.add(m.matte, ball(0.305, 28), '#d6245c', 0, 0.74, -0.04, { s: [0.85, 0.94, 0.75] })
    k.add(m.gold, new THREE.TorusGeometry(0.24, 0.025, 8, 32), '#ffc34d', 0, 0.82, 0.36, { rx: 0.55 })
    return k.build()
}
// Side view of the rath. The wheels have their own pivots and the horse
// harness sits behind the carriage and horses, clear of the passenger.
function sideRath(m) {
    const { model, maps } = m.art
    if (!maps.carriage || !maps.spokes || !maps.horse) return null
    const side = new THREE.Group()
    const unit = 0.0043
    const coach = model('carriage', 640 * unit, 514 * unit)
    // Extend only the straight section of the canopy posts to fit the avatar.
    const geo = new THREE.PlaneGeometry(514 * unit, 1, 1, 3)
    const { position, uv } = geo.attributes
    for (const [i, y] of [0, 273, 304, 640].entries()) {
        for (const j of [2 * i, 2 * i + 1]) {
            position.setY(j, (420 - y) * unit + (i < 2 ? 0.36 : 0))
            uv.setY(j, 1 - y / 640)
        }
    }
    const panel = coach.children[0]
    panel.geometry.dispose()
    panel.geometry = geo
    side.add(coach)
    const wheels = [[109, 544, 154], [411, 552, 135]].map(([x, y, diameter]) => {
        const w = diameter * unit
        const wheel = model('spokes', w, w)
        wheel.children[0].position.y = -w / 2
        wheel.position.set((x - 257) * unit, (420 - y) * unit, 0.012)
        side.add(wheel)
        return wheel
    })
    const team = new Kit()
    const horses = [0, 1].map(i => {
        const horse = model('horse', 1.76 + i * 0.09)
        horse.position.set(2.43 - i * 0.57, -0.78, 0.08 + i * 0.18)
        if (!i) horse.children[0].material.color.setScalar(0.8)
        side.add(horse)
        const x = horse.position.x, z = horse.position.z - 0.12
        team.add(m.gold, tube([[0.76, -0.33, -0.05], [1.32, -0.26, z], [x, 0.02, z]], 0.032, 12), '#ffc453')
        team.add(m.matte, tube([[0.93, 0.15, -0.05], [1.42, 0.04, z], [x + 0.42, 0.41, z]], 0.017, 12), '#ad5022')
        return horse
    })
    side.add(team.build())
    side.position.set(0, 0.19, -0.7)
    return {
        side,
        move(t, beat, yaw) {
            side.rotation.y = -yaw * 0.94
            wheels.forEach((wheel, i) => (wheel.rotation.z = -t * (i ? 2.74 : 2.4)))
            horses.forEach((horse, i) => {
                horse.rotation.z = (i ? -1 : 1) * beat * 0.035
                horse.position.y = -0.78 - i * 0.13 + beat * (i ? 0.07 : -0.07)
            })
        },
    }
}

// A golden rath drawn by two white horses.
export function rath(m) {
    const k = new Kit(),
        g = new THREE.Group(),
        gold = '#ffc34d'
    k.add(m.stone, box(1.12, 0.12, 1.15), '#a8321f', 0, 0.02, -0.35)
    k.add(m.gold, box(1.2, 0.05, 1.23), gold, 0, 0.09, -0.35)
    const panel = (w, h, x, z, ry) => {
        k.add(m.stone, box(w, h, 0.07), '#c8412a', x, 0.1 + h / 2, z, { ry })
        k.add(m.gold, rod(0.045, 0.045, w + 0.06, 12).rotateZ(Math.PI / 2), gold, x, 0.12 + h, z, { ry })
        const n = Math.round(w / 0.2)
        for (let i = 0; i < n; i++) {
            const at = (i + 0.5) / n - 0.5
            for (const side of [-1, 1])
                k.add(
                    m.gem,
                    ball(0.042, 10),
                    GEMS[i % 5],
                    x + Math.cos(ry) * at * w + Math.sin(ry) * side * 0.045,
                    0.1 + h * 0.55,
                    z - Math.sin(ry) * at * w + Math.cos(ry) * side * 0.045,
                )
        }
    }
    panel(1.1, 0.46, 0, 0.2, 0)
    panel(1.05, 0.3, -0.55, -0.35, Math.PI / 2)
    panel(1.05, 0.3, 0.55, -0.35, Math.PI / 2)
    panel(1.1, 0.24, 0, -0.9, 0)
    for (const x of [-0.55, 0.55])
        for (const z of [0.2, -0.9]) {
            const h = z > 0 ? 0.72 : 0.95
            k.add(m.gold, rod(0.045, 0.055, h, 14), gold, x, 0.05 + h / 2, z)
            k.add(m.gold, lathe(KALASH, 14), gold, x, 0.05 + h, z, { s: 0.13 })
            if (z < 0 && !m.art.maps.canopy)
                k.add(
                    m.leaf,
                    reshape(new THREE.PlaneGeometry(0.42, 0.26, 10, 3), v => {
                        const q = v.x / 0.42 + 0.5
                        v.y *= 1 - q * 0.9
                        v.z = Math.sin(q * 6) * 0.04
                    }),
                    '#ff8a1c',
                    x,
                    0.05 + h + 0.12,
                    z - 0.23,
                    { ry: Math.PI / 2 },
                )
        }
    k.add(m.matte, ball(0.44, 28), '#f0b62e', 0, 0.2, -0.4, { s: [1, 0.3, 1] })
    k.add(
        m.gold,
        tube(
            [
                [0, 0, 0.2],
                [0, 0.02, 0.9],
                [0, 0.42, 1.55],
            ],
            0.04,
            20,
        ),
        gold,
    )
    k.add(
        m.gold,
        tube(
            [
                [-0.42, 0.42, 1.52],
                [0, 0.46, 1.55],
                [0.42, 0.42, 1.52],
            ],
            0.032,
            12,
        ),
        gold,
    )
    for (const x of [-1, 1])
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.2, 0.6, 0.22],
                    [x * 0.3, 0.66, 1],
                    [x * 0.38, 0.82, 1.85],
                ],
                0.014,
                14,
            ),
            '#8a2a1c',
        )
    const wheels = [-1, 1].map(side => {
        const w = new Kit()
        w.add(m.gold, new THREE.TorusGeometry(0.44, 0.055, 12, 48), gold)
        w.add(m.stone, new THREE.TorusGeometry(0.36, 0.028, 8, 48), '#a8321f')
        w.add(m.gold, ball(0.1, 18), gold, 0, 0, 0, { s: [1, 1, 1.3] })
        for (let i = 0; i < 12; i++)
            w.add(m.gold, rod(0.016, 0.026, 0.38, 8).translate(0, 0.22, 0), gold, 0, 0, 0, { rz: (i / 12) * TAU })
        const wheel = w.build(),
            axle = new THREE.Group()
        axle.add(wheel)
        axle.rotation.y = Math.PI / 2
        axle.position.set(side * 0.69, -0.08, -0.4)
        g.add(axle)
        return wheel
    })
    const horses = [-0.34, 0.34].map(x => {
        const h = horse(m)
        h.position.set(x, -0.46, 1.5)
        g.add(h)
        return h
    })
    const roof = m.art.model('canopy', 1.32, 2.15)
    roof.position.set(0, 1.74, -0.48)
    if (m.art.maps.canopy) {
        for (const x of [-0.55, 0.55]) {
            k.add(m.gold, rod(0.038, 0.04, 1.08, 12), gold, x, 1.47, -0.9)
            if (x > 0) k.add(m.gold, rod(0.032, 0.035, 1.28, 12), gold, x, 1.39, 0.2)
        }
    }
    g.add(k.build(), roof)
    const whole = new THREE.Group()
    const view = sideRath(m)
    if (view) whole.add(view.side)
    whole.add(g)
    g.position.z = -0.35
    g.scale.setScalar(0.86)
    return {
        model: whole,
        seat: [0, 0.2, -0.7],
        move(T, beat, flat) {
            g.visible = flat || !view
            if (view) {
                view.side.visible = !flat
                if (!flat) return view.move(T, beat, whole.parent.rotation.y)
            }
            roof.rotation.y = flat ? Math.PI : -whole.parent.rotation.y * 0.88
            wheels.forEach(w => (w.rotation.z = -T * 2.4))
            horses.forEach((h, i) => {
                h.rotation.x = beat * (i ? 0.07 : -0.07)
                h.position.y = -0.46 + beat * (i ? 0.05 : -0.05)
            })
        },
    }
}
// The mayur viman: a golden boat with a peacock's neck, wings and tail.
export function mayurViman(m) {
    const blue = '#1448d8',
        teal = '#0fa39a',
        green = '#12805a'
    const feather = (kit, len, wide, a, z, eye) => {
        const vane = reshape(new THREE.CircleGeometry(1, 28), v => {
            v.x *= wide * (0.75 + 0.35 * v.y)
            v.y = (v.y * 0.5 + 0.5) * len
            v.z = -Math.abs(v.x) * 0.25
        })
        kit.add(m.leaf, vane, green, 0, 0, z, {
            rz: a,
            tint: (c, v) => c.multiplyScalar(0.55 + (v.y / len) * 0.8 + Math.sin(v.y * 60 + Math.abs(v.x) * 50) * 0.08),
        })
        const quill = rod(0.008, 0.014, len * 0.8, 6).translate(0, len * 0.42, 0)
        kit.add(m.gold, quill, '#ffc34d', 0, 0, z + 0.008, { rz: a })
        if (eye)
            [
                ['#d9a92c', 1],
                ['#17b8a8', 0.72],
                ['#132a9e', 0.42],
            ].forEach(([color, s], i) => {
                const spot = reshape(new THREE.CircleGeometry(wide * 0.74 * s, 20), v => (v.y *= 1.2)).translate(0, len * 0.84, 0)
                kit.add(m.leaf, spot, color, 0, 0, z + 0.014 + i * 0.006, { rz: a })
            })
    }
    const k = new Kit()
    // hull: a peacock's breast in front, open on top like a boat
    k.add(
        m.stone,
        reshape(ball(1, 40), v => {
            v.y = Math.min(v.y, 0.12)
            v.x *= 0.56 * (1 - 0.18 * v.z)
            v.y *= 0.46
            v.z *= 0.88
        }),
        blue,
        0,
        0.02,
        0.05,
        { tint: (c, v) => c.lerp(new THREE.Color(teal), clamp(0.45 - v.z * 0.7)) },
    )
    const rim = reshape(new THREE.TorusGeometry(1, 0.055, 12, 72), v => {
        const y = v.y
        v.x *= 0.57 * (1 - 0.18 * y)
        v.y *= 0.89
    })
    k.add(m.gold, rim, '#ffc34d', 0, 0.09, 0.05, { rx: Math.PI / 2 })
    for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU,
            z = Math.cos(a)
        k.add(m.gem, ball(0.042, 10), GEMS[i % 5], Math.sin(a) * 0.6 * (1 - 0.18 * z), 0.1, 0.05 + z * 0.93)
    }
    // cushion and golden keel
    k.add(m.matte, ball(0.42, 28), '#d6245c', 0, 0.12, -0.06, { s: [1.02, 0.3, 1.05] })
    k.add(
        m.gold,
        tube(
            [
                [0, -0.36, -0.6],
                [0, -0.5, 0],
                [0, -0.36, 0.62],
            ],
            0.05,
            20,
        ),
        '#ffc34d',
    )
    const hull = k.build()
    const neck = new Kit()
    // neck, thinner towards the head
    const path = new THREE.CatmullRomCurve3(
        [
            [0, 0.02, 0.72],
            [0, 0.26, 1.02],
            [0, 0.6, 1.08],
            [0, 0.9, 0.96],
            [0, 1.12, 1.02],
        ].map(p => new THREE.Vector3(...p)),
    )
    for (let i = 0; i <= 40; i++) {
        const p = path.getPoint(i / 40)
        neck.add(m.stone, ball(mix(0.25, 0.095, Math.pow(i / 40, 0.6)), 16), blue, p.x, p.y, p.z)
    }
    neck.add(m.gold, new THREE.TorusGeometry(0.17, 0.028, 10, 32), '#ffc34d', 0, 0.42, 1.08, { rx: 1.45 })
    neck.add(m.gem, ball(0.055, 12), GEMS[0], 0, 0.38, 1.26)
    neck.add(m.stone, ball(0.135, 24), blue, 0, 1.16, 1.05, { s: [0.92, 0.95, 1.12] })
    neck.add(m.gold, new THREE.ConeGeometry(0.05, 0.24, 14), '#ffb52e', 0, 1.13, 1.28, { rx: Math.PI / 2 + 0.12 })
    for (const x of [-1, 1]) {
        neck.add(m.stone, ball(0.05, 14), '#fffdf4', x * 0.105, 1.19, 1.1, { s: [0.5, 1, 1.2] })
        neck.add(m.gem, ball(0.028, 12), '#0a0a12', x * 0.125, 1.19, 1.115, { s: [0.6, 1, 1] })
    }
    for (let i = -2; i <= 2; i++) {
        neck.add(
            m.gold,
            tube(
                [
                    [0, 1.27, 1.02],
                    [i * 0.035, 1.4, 1 - Math.abs(i) * 0.01],
                    [i * 0.075, 1.5, 0.98],
                ],
                0.009,
                6,
            ),
            '#ffc34d',
        )
        neck.add(m.gem, ball(0.034, 10), '#17b8d8', i * 0.075, 1.52, 0.98)
    }
    const g = new THREE.Group(),
        body = neck.build()
    const face = m.art.model('neck', 1.58, 0.63)
    face.position.set(0, -0.07, 0.98)
    g.add(hull, face)
    // tail, built standing up and hinged where it meets the hull
    const fan = new Kit()
    ;[
        [13, 1.62, 0.17, 1.12, -0.03],
        [10, 1.2, 0.15, 0.98, 0.02],
        [7, 0.8, 0.13, 0.78, 0.07],
    ].forEach(([n, len, wide, spread, z]) => {
        for (let i = 0; i < n; i++) feather(fan, len, wide, (i / (n - 1) - 0.5) * 2 * spread, z + (i % 2) * 0.012, true)
    })
    const tail = fan.build()
    if (m.art.maps.feather) {
        const plume = m.art.model('feather', 1.68, 0.39)
        const row = Array.from({ length: 13 }, (_, i) => [0, 0, 0.08 + 0.002 * i, 1, 0])
        const detailed = many(plume, row)
        const transform = new THREE.Object3D()
        row.forEach(([, , z], i) => {
            transform.position.z = z
            transform.rotation.z = (i - 6) * 0.186
            transform.updateMatrix()
            detailed.children[0].setMatrixAt(i, transform.matrix)
        })
        detailed.children[0].computeBoundingSphere()
        tail.add(detailed)
    }
    tail.position.set(0, 0.08, -0.72)
    const wings = wingPair(m, [teal, '#ffb42e'], 0.92, 0.1)
    for (const [i, w] of wings.entries()) w.position.set(i ? 0.5 : -0.5, 0.02, 0.1)
    g.add(body, tail, ...wings)
    return {
        model: g,
        seat: [0, 0.1, -0.08],
        // The tail stands up behind the child, or lies flat so the way ahead stays clear.
        move(T, beat, flat) {
            face.visible = !flat && !!m.art.maps.neck
            body.visible = !face.visible
            face.rotation.y = -g.parent.rotation.y * 0.85
            flap(wings, beat * 0.2)
            tail.rotation.x = (flat ? -1.38 : -0.5) + Math.sin(T * 1.5) * 0.035
        },
    }
}
export function peacock(m) {
    const k = new Kit()
    const fan = reshape(new THREE.CircleGeometry(1.25, 72, 0, Math.PI), v => {
        v.z = Math.sin(Math.atan2(v.y, v.x) * 36) * 0.012 * v.length()
    })
    k.add(m.leaf, fan, '#0f7d55', 0, 0.42, -0.12, { rx: -0.12, tint: (c, v) => c.multiplyScalar(0.55 + v.length() * 0.75) })
    for (let row = 0; row < 3; row++)
        for (let i = 0; i <= 12; i++) {
            const a = 0.06 + ((Math.PI - 0.12) * (i + (row % 2) / 2)) / 12.5,
                r = 1.14 - row * 0.27,
                x = Math.cos(a) * r,
                y = 0.42 + Math.sin(a) * r
            ;[
                ['#c9a227', 0.085],
                ['#17b0a0', 0.06],
                ['#142a9c', 0.036],
            ].forEach(([c, s], j) =>
                k.add(m.stone, new THREE.CircleGeometry(s, 16), c, x, y, -0.09 - (y - 0.42) * 0.12 + j * 0.006, { rx: -0.12 }),
            )
        }
    k.add(m.stone, ball(0.2, 20), '#1239c8', 0, 0.42, 0.06, { s: [0.85, 1.1, 1.2] })
    k.add(
        m.stone,
        tube(
            [
                [0, 0.52, 0.16],
                [0, 0.78, 0.25],
                [0, 0.98, 0.2],
            ],
            0.065,
            12,
        ),
        '#1650e0',
    )
    k.add(m.stone, ball(0.085, 14), '#1650e0', 0, 1.02, 0.22)
    k.add(m.matte, new THREE.ConeGeometry(0.025, 0.1, 8), '#e8c070', 0, 1.01, 0.33, { rx: Math.PI / 2 })
    for (const x of [-1, 0, 1]) k.add(m.stone, ball(0.02, 8), '#17b0a0', x * 0.04, 1.19, 0.2)
    for (const x of [-1, 1]) {
        k.add(m.gem, ball(0.014, 8), '#0a0a0a', x * 0.07, 1.04, 0.26)
        k.add(m.matte, rod(0.013, 0.016, 0.26, 6), '#8a6a4a', x * 0.07, 0.13, 0.08)
    }
    return k.build()
}
// Brahma: four arms, faces on each side, white beard, Vedas and mala. Eyelids are returned so he can blink.
export function brahma(m) {
    const k = new Kit(),
        skin = '#e0a06c',
        H = 2.06
    k.add(
        m.matte,
        lathe(
            [
                [0, 0],
                [0.62, 0.02],
                [0.66, 0.2],
                [0.46, 0.42],
                [0.42, 0.7],
                [0.5, 1.02],
                [0.46, 1.24],
                [0.2, 1.42],
                [0.14, 1.56],
                [0, 1.56],
            ],
            40,
        ),
        skin,
        0,
        0,
        0,
        { s: [1, 1, 0.74] },
    )
    for (const x of [-1, 1]) {
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.2, 0.16, 0.1],
                    [x * 0.86, 0.17, 0.2],
                    [x * 0.7, 0.13, 0.6],
                    [x * -0.1, 0.12, 0.64],
                ],
                0.18,
                20,
            ),
            '#fff6e6',
        )
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.46, 1.22, 0.02],
                    [x * 0.68, 0.84, 0.12],
                    [x * 0.52, 0.5, 0.42],
                    [x * 0.3, 0.42, 0.54],
                ],
                0.1,
                18,
            ),
            skin,
        )
        k.add(m.matte, ball(0.11, 14), skin, x * 0.27, 0.42, 0.56, { s: [1.2, 0.6, 1] })
        k.add(
            m.matte,
            tube(
                [
                    [x * 0.44, 1.24, -0.06],
                    [x * 0.88, 1.12, -0.1],
                    [x * 1, 1.52, 0.02],
                    [x * 1.02, 1.72, 0.06],
                ],
                0.092,
                18,
            ),
            skin,
        )
        for (const [a, b, c] of [
            [0.6, 0.98, 0.07],
            [0.82, 1.14, -0.09],
        ])
            k.add(m.gold, new THREE.TorusGeometry(0.112, 0.024, 8, 24), '#ffc552', x * a, b, c, {
                rx: Math.PI / 2,
                rz: a > 0.7 ? x * 1.3 : x * 0.5,
            })
        k.add(m.gold, new THREE.TorusGeometry(0.1, 0.02, 8, 24), '#ffc552', x * 1.02, 1.6, 0.04, { rx: Math.PI / 2 })
    }
    // sash, necklaces, sacred thread
    k.add(
        m.matte,
        tube(
            [
                [-0.44, 1.26, 0.12],
                [-0.12, 0.98, 0.38],
                [0.24, 0.62, 0.36],
                [0.46, 0.34, 0.24],
            ],
            0.085,
            20,
        ),
        '#e8481c',
    )
    k.add(m.gold, new THREE.TorusGeometry(0.3, 0.035, 10, 40), '#ffc552', 0, 1.32, 0.12, { rx: 1.05 })
    for (let i = 0; i < 26; i++) {
        const a = (i / 25) * Math.PI
        k.add(m.stone, ball(0.034, 10), '#fffaf0', Math.cos(a) * 0.33, 1.26 - Math.sin(a) * 0.44, 0.24 + Math.sin(a) * 0.14)
    }
    // Vedas in one hand, mala in the other
    k.add(m.stone, box(0.42, 0.28, 0.09), '#fff3d8', -1.03, 1.94, 0.08)
    for (const y of [-0.15, 0.15]) k.add(m.matte, box(0.46, 0.05, 0.13), '#a8431c', -1.03, 1.94 + y, 0.08)
    for (let i = 0; i < 22; i++)
        k.add(
            m.matte,
            ball(0.032, 8),
            '#8a4a22',
            1.03 + Math.cos((i / 22) * TAU) * 0.17,
            1.95 + Math.sin((i / 22) * TAU) * 0.22,
            0.09,
        )
    // faces: one in front, one on each side
    const beard = reshape(new THREE.SphereGeometry(0.3, 32, 24, 0, TAU, Math.PI * 0.48, Math.PI * 0.52), v => {
        v.y = v.y < 0 ? v.y * 2 : v.y
        const q = 1 + 0.06 * Math.sin(Math.atan2(v.x, v.z) * 18)
        v.x *= q
        v.z *= q
    })
    const lids = []
    for (const [turn, x, z, s] of [
        [-1.35, -0.2, -0.05, 0.86],
        [1.35, 0.2, -0.05, 0.86],
        [0, 0, 0.05, 1],
    ]) {
        const f = new Kit()
        f.add(m.matte, ball(0.3, 32), skin, 0, 0, 0, { s: [0.95, 1.12, 0.96] })
        f.add(m.matte, beard, '#fbf8f2', 0, -0.1, 0.045)
        f.add(
            m.matte,
            tube(
                [
                    [-0.13, -0.135, 0.27],
                    [0, -0.095, 0.325],
                    [0.13, -0.135, 0.27],
                ],
                0.026,
                12,
            ),
            '#fbf8f2',
        )
        for (const e of [-1, 1]) {
            f.add(m.stone, ball(0.058, 16), '#ffffff', e * 0.108, 0.035, 0.236, { s: [1.1, 0.95, 0.7] })
            f.add(m.gem, ball(0.034, 14), '#2a1208', e * 0.108, 0.028, 0.264, { s: [1, 1, 0.6] })
            f.add(
                m.matte,
                tube(
                    [
                        [-0.07, 0, 0],
                        [0, 0.026, 0.014],
                        [0.07, 0, -0.012],
                    ],
                    0.015,
                    8,
                ),
                '#f3eee6',
                e * 0.108,
                0.122,
                0.262,
            )
            f.add(m.matte, ball(0.05, 10), skin, e * 0.285, 0, 0, { s: [0.5, 1.3, 0.8] })
        }
        f.add(m.matte, ball(0.042, 12), skin, 0, -0.04, 0.3, { s: [0.85, 1.3, 1] })
        f.add(
            m.matte,
            tube(
                [
                    [-0.05, 0.005, 0],
                    [0, -0.012, 0.012],
                    [0.05, 0.005, 0],
                ],
                0.014,
                8,
            ),
            '#b04a3c',
            0,
            -0.165,
            0.292,
        )
        f.add(m.matte, box(0.022, 0.11, 0.012), '#d81f26', 0, 0.2, 0.258, { rx: -0.42 })
        f.add(
            m.gold,
            reshape(
                lathe(
                    [
                        [0.31, 0],
                        [0.34, 0.05],
                        [0.31, 0.1],
                        [0.32, 0.24],
                        [0.23, 0.42],
                        [0.1, 0.55],
                        [0.05, 0.6],
                        [0.07, 0.66],
                        [0, 0.74],
                    ],
                    40,
                ),
                v => {
                    const q = 1 + 0.03 * Math.cos(Math.atan2(v.x, v.z) * 12)
                    v.x *= q
                    v.z *= q
                },
            ),
            '#ffc552',
            0,
            0.19,
            -0.01,
        )
        for (let i = -3; i <= 3; i++)
            f.add(
                m.gem,
                ball(i ? 0.03 : 0.05, 12),
                GEMS[(i + 5) % 5],
                Math.sin(i * 0.36) * 0.335,
                i ? 0.25 : 0.33,
                Math.cos(i * 0.36) * 0.335 - 0.01,
            )
        const part = f.build()
        part.position.set(x, H, z)
        part.rotation.y = turn
        part.scale.setScalar(s)
        for (const e of [-1, 1]) {
            const lid = new Kit()
                .add(m.matte, new THREE.SphereGeometry(0.064, 20, 12, 0, TAU, 0, Math.PI * 0.5), '#d08e5c')
                .build()
            lid.position.set(e * 0.108, 0.035, 0.236)
            lid.scale.set(1.12, 1, 0.82)
            part.add(lid)
            lids.push(lid)
        }
        k.extra = [...(k.extra || []), part]
    }
    const body = k.build()
    k.extra.forEach(p => body.add(p))
    return { body, lids }
}
export function diya(m) {
    const g = new Kit()
        .add(
            m.matte,
            lathe(
                [
                    [0, 0],
                    [0.2, 0.02],
                    [0.36, 0.14],
                    [0.4, 0.22],
                    [0.36, 0.22],
                    [0.28, 0.15],
                    [0, 0.12],
                ],
                28,
            ),
            '#b8542a',
        )
        .add(
            m.glow,
            lathe(
                [
                    [0, 0],
                    [0.07, 0.06],
                    [0.085, 0.14],
                    [0.05, 0.28],
                    [0, 0.42],
                ],
                12,
            ),
            '#ffd873',
            0,
            0.2,
            0,
        )
        .build(false)
    const light = glow(m, '#ff9a2e', 1.9, 0.75)
    light.position.y = 0.42
    g.add(light)
    return g
}

// A white swan facing right, resting on water at y = 0.
export function swan(m) {
    const k = new Kit()
    k.add(m.matte, ball(0.4, 20), '#ffffff', 0, 0.16, 0, { s: [1.25, 0.62, 0.72] })
    k.add(m.matte, ball(0.3, 16), '#eef3fb', -0.12, 0.3, 0, { s: [1.3, 0.6, 0.95], rz: 0.2 })
    k.add(m.matte, tube([[0.38, 0.2, 0], [0.62, 0.5, 0], [0.42, 0.85, 0], [0.62, 1.04, 0]], 0.075), '#ffffff')
    k.add(m.matte, ball(0.12, 14), '#ffffff', 0.64, 1.04, 0, { s: [1.2, 0.95, 0.9] })
    k.add(m.matte, new THREE.ConeGeometry(0.055, 0.22, 10), '#f08a2c', 0.86, 1, 0, { rz: -Math.PI / 2 - 0.12 })
    for (const z of [-0.09, 0.09]) k.add(m.matte, ball(0.022, 8), '#1c1a22', 0.69, 1.07, z)
    return k.build(false)
}
