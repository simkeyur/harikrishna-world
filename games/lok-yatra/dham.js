// The way from Golok to Akshardham (Bhaktachintamani 159) and Harikrishna Maharaj's throne, in 3D.
import * as THREE from '../../lib/three.module.min.js'
import {
    TAU,
    GEMS,
    Kit,
    many,
    beads,
    random,
    clamp,
    mix,
    ease,
    fbm,
    noise,
    box,
    ball,
    rod,
    lathe,
    tube,
    reshape,
    glow,
    palace,
    pavilion,
    goldPillar,
    mountain,
    tree,
    lotus,
    devotee,
    muktas,
    cow,
    peacock,
    diya,
} from './kit.js?v=161'
import { sky } from './space.js?v=161'

export const STEP = 7 // world units for one step of the journey
const FIRST_GATE = 12.6,
    GATE_GAP = 0.56
const at = d => -d * STEP

function waterMaterial() {
    return new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
            THREE.UniformsLib.fog,
            { time: { value: 0 }, deep: { value: new THREE.Color('#0a4f86') }, shine: { value: new THREE.Color('#ffd89a') } },
        ]),
        vertexShader: `varying vec3 vP;#include <fog_pars_vertex>
            void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
            #include <fog_vertex>
            }`.replace('varying vec3 vP;#', 'varying vec3 vP;\n#'),
        fragmentShader: `uniform float time;uniform vec3 deep,shine;varying vec3 vP;
            #include <fog_pars_fragment>
            float wave(vec2 p){return sin(p.x*2.1+time*1.1)+sin(p.y*2.7-time*.9)+sin((p.x+p.y)*3.9+time*1.7)*.6+sin((p.x-p.y)*6.3-time*2.1)*.35;}
            void main(){vec2 p=vP.xz;float e=.08;vec3 N=normalize(vec3((wave(p+vec2(e,0.))-wave(p-vec2(e,0.)))*-.16,1.,(wave(p+vec2(0.,e))-wave(p-vec2(0.,e)))*-.16));
             vec3 V=normalize(cameraPosition-vP),R=reflect(-V,N);float f=.05+.95*pow(1.-max(dot(N,V),0.),4.);
             float spark=pow(max(dot(R,normalize(vec3(0.,.35,-1.))),0.),26.);
             vec3 c=mix(deep*(.65+.35*N.x),mix(shine,vec3(.25,.3,.62),clamp(R.y*1.3,0.,1.)),f*.85)+shine*spark*1.5;
             gl_FragColor=vec4(c,1.);
             #include <tonemapping_fragment>
             #include <colorspace_fragment>
             #include <fog_fragment>
            }`,
    })
}
function archShape(w, h, half, top) {
    // outer wall with an arched doorway cut from below
    const wall = new THREE.Shape()
    wall.moveTo(-half, 0)
    wall.lineTo(-w, 0)
    wall.lineTo(-w, h - w)
    for (let i = 1; i <= 28; i++) {
        const a = Math.PI - (i / 28) * Math.PI
        wall.lineTo(Math.cos(a) * w, h - w + Math.sin(a) * w * (1 + 0.16 * Math.pow(Math.sin(a), 9)))
    }
    wall.lineTo(w, 0)
    wall.lineTo(half, 0)
    wall.lineTo(half, top)
    wall.lineTo(-half, top)
    return wall
}
function gateModel(m, w, h, half, tone) {
    const k = new Kit(),
        top = h + 1.15,
        bevel = { bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }
    k.add(
        m.gold,
        new THREE.ExtrudeGeometry(archShape(w, h, half, top), { depth: 0.7, curveSegments: 20, ...bevel }),
        tone,
        0,
        0,
        -0.35,
        {
            tint: (c, v) =>
                c.multiplyScalar(0.7 + 0.24 * noise(v.x * 1.5, v.y * 1.5, 1) + (Math.abs(v.y % 1.1) < 0.06 ? -0.2 : 0)),
        },
    )
    // raised arch mouldings
    for (const [out, r, z] of [
        [0.12, 0.1, 0.42],
        [0.48, 0.055, 0.42],
    ]) {
        const pts = [
            [-w - out, 0, z],
            [-w - out, h - w, z],
        ]
        for (let i = 1; i < 16; i++) {
            const a = Math.PI - (i / 16) * Math.PI
            pts.push([Math.cos(a) * (w + out), h - w + Math.sin(a) * (w + out) * (1 + 0.16 * Math.pow(Math.sin(a), 9)), z])
        }
        pts.push([w + out, h - w, z], [w + out, 0, z])
        k.add(m.gold, tube(pts, r, 90), '#fff0b8')
    }
    k.add(m.gold, box(half * 2, 0.16, 1), '#ffe08c', 0, top, 0)
    k.add(m.gold, box(half * 2, 0.1, 0.9), '#ffe08c', 0, top - 0.5, 0)
    for (const x of [-1, 1]) {
        k.add(m.gold, box(1.1, 0.35, 1), '#ffd36b', x * (w + 0.62), 0.17, 0.2)
        k.add(
            m.gold,
            lathe(
                [
                    [0.2, 0],
                    [0.18, 0.2],
                    [0.13, 0.3],
                    [0.15, 2.4],
                    [0.24, 2.5],
                    [0.26, 2.7],
                ],
                20,
            ),
            '#ffd98a',
            x * (w + 0.95),
            0.35,
            0.55,
        )
    }
    const g = k.build()
    return { g, top }
}
function gemsOn(w, h, top, half) {
    const list = []
    for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI
        list.push([
            Math.cos(a) * (w + 0.3),
            h - w + Math.sin(a) * (w + 0.3) * (1 + 0.16 * Math.pow(Math.sin(a), 9)),
            0.42,
            0.13,
            GEMS[i % 5],
        ])
    }
    for (let i = 0; i < 6; i++)
        for (const x of [-1, 1]) list.push([x * (w + 0.3), 0.6 + i * ((h - w - 0.6) / 5.5), 0.42, 0.13, GEMS[i % 5]])
    for (let x = -Math.min(half, 14); x <= Math.min(half, 14); x += 0.8)
        list.push([x, top - 0.25, 0.42, 0.14, GEMS[(((x / 0.8) | 0) + 50) % 5]])
    return list
}
// Mango leaves and marigolds hung across a doorway.
function toran(w, y, z = 0.55, count = 34) {
    const flowers = [],
        leaves = []
    for (let i = 0; i <= count; i++) {
        const k = i / count,
            x = mix(-w, w, k),
            sag = Math.abs(Math.sin(k * Math.PI * 3)) * 0.42
        flowers.push([x, y - sag, z, 0.085, i % 3 ? '#ff8c12' : '#ffd21f'])
        if (i % 2) leaves.push([x, y - sag - 0.2, z])
    }
    return { flowers, leaves }
}

export function createWay(m, pics) {
    const scene = new THREE.Scene(),
        r = random(2024),
        heaven = sky(pics)
    heaven.userData.dome.light.value = 1
    heaven.userData.dome.toward.value.set(0, 0.05, -1)
    scene.add(heaven)
    scene.fog = new THREE.FogExp2('#e8a95c', 0.0125)
    const key = new THREE.DirectionalLight('#ffe2b0', 2.7)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -17, right: 17, top: 20, bottom: -16, near: 1, far: 80 })
    key.shadow.bias = -0.0008
    key.shadow.normalBias = 0.05
    scene.add(key, key.target, new THREE.HemisphereLight('#ffe9c4', '#7a5a3c', 1.05))
    const inner = new THREE.PointLight('#fff0c8', 900, 70, 1.6)
    inner.position.set(0, 7, at(27.4))
    scene.add(inner)

    // ground by zone: gold dust, forest, city paving, gardens between the walls, courtyard
    const ground = (from, to, color, y, detail = 1, spread = 60) => {
        const len = (to - from) * STEP
        const geo = reshape(new THREE.PlaneGeometry(spread, len, 60, Math.ceil(len / 1.2)), v => {
            v.set(v.x, 0, -v.y)
        })
        const mesh = new Kit()
            .add(m.matte, geo, color, 0, y, at((from + to) / 2), {
                tint: (c, v) => c.multiplyScalar(0.62 + detail * 0.75 * fbm(v.x * 0.7, 3, v.z * 0.7 + from * 9)),
            })
            .build()
        mesh.children[0].castShadow = false
        scene.add(mesh)
    }
    ground(-3, 3.45, '#d9a04a', 0)
    ground(3.45, 8.65, '#3f7d2c', 0)
    ground(8.65, 12.25, '#ecd3a0', 0, 0.5)
    ground(21.55, 32, '#ffe9bd', -0.03, 0.4)
    // marble path with a gold edge
    const path = new Kit()
    for (let d = -1.5; d < 21.7; d += 0.2)
        path.add(m.stone, box(3, 0.12, 1.36), '#fff4df', 0, 0.02, at(d), {
            tint: c => c.multiplyScalar(0.8 + noise(d * 9, 1, 1) * 0.24),
        })
    for (const x of [-1.6, 1.6]) path.add(m.gold, box(0.16, 0.2, 23.4 * STEP), '#ffc552', x, 0.05, at(10))
    const road = path.build()
    road.children.forEach(c => (c.castShadow = false))
    scene.add(road)

    // 1. Shatashrung: golden peaks with ras pavilions on top
    ;[
        [1.1, -11, 6.6, 13],
        [1.2, 11.5, 6.8, 14],
        [2.1, -9.5, 5, 10],
        [2.2, 10, 5.4, 11.5],
        [3, -12.5, 6.4, 15],
        [3.1, 13, 6.6, 14],
        [0.2, -14, 8, 17],
        [0.3, 15, 8, 16],
    ].forEach(([d, x, w, h], i) => {
        const peak = mountain(m, w, h, i * 3.7 + 1)
        peak.position.set(x, -0.4, at(d))
        scene.add(peak)
        const p = pavilion(m)
        p.position.set(x, h * 0.86, at(d))
        p.scale.setScalar(1.15)
        scene.add(p)
    })
    // 2. Vrindavan: trees, grass, flowers and gentle animals
    const kinds = [
        tree(m, { seed: 1 }),
        tree(m, { seed: 2, leaf: '#3c8a35', fruit: '#ff7fb0' }),
        tree(m, { seed: 3, leaf: '#e58bb0', fruit: '#fff1f6' }),
    ]
    const spots = [[], [], []]
    for (let i = 0; i < 46; i++) {
        const side = i % 2 ? 1 : -1,
            d = 3.3 + r() * 5.1,
            x = side * (4.6 + Math.pow(r(), 1.3) * 15)
        spots[i % 7 === 3 ? 2 : i % 3 ? 0 : 1].push([x, 0, at(d), 1.15 + r() * 0.95, r() * TAU])
    }
    for (let i = 0; i < 16; i++)
        for (const x of [-1, 1])
            for (const q of [4.6, 7.6])
                spots[(i + (q > 5 ? 1 : 0)) % 2].push([
                    x * (q + r() * 0.8),
                    -0.05,
                    at(FIRST_GATE + (i + 0.5) * GATE_GAP),
                    0.95 + r() * 0.3,
                    r() * TAU,
                ])
    kinds.forEach((k, i) => scene.add(many(k, spots[i])))
    const blade = reshape(new THREE.PlaneGeometry(0.07, 0.34, 1, 3), v => {
        v.y += 0.17
        v.x *= 1 - v.y * 2.6
        v.z = v.y * v.y * 0.8
    })
    const grass = new Kit()
    for (let i = 0; i < 7; i++)
        grass.add(m.leaf, blade, ['#4f9a34', '#6bb03d', '#3b8230'][i % 3], (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3, {
            ry: r() * TAU,
            s: 0.7 + r() * 0.7,
        })
    const tufts = []
    for (let i = 0; i < 2600; i++)
        tufts.push([(r() < 0.5 ? -1 : 1) * (1.9 + Math.pow(r(), 1.6) * 13), 0, at(3.4 + r() * 5.2), 0.8 + r() * 0.8, r() * TAU])
    const lawn = many(grass.build(), tufts)
    lawn.children.forEach(c => (c.castShadow = false))
    scene.add(lawn)
    const blooms = []
    for (let i = 0; i < 700; i++)
        blooms.push([
            (r() < 0.5 ? -1 : 1) * (1.9 + r() * 9),
            0.16 + r() * 0.16,
            at(3.4 + r() * 5.2),
            0.05 + r() * 0.05,
            ['#ff5d9e', '#fff', '#ffd23c', '#ff8ac0', '#b98cff'][i % 5],
        ])
    scene.add(beads(ball(1, 8), m.matte, blooms))
    const place = (thing, x, d, s = 1, turn = 0) => {
        thing.position.set(x, 0, at(d))
        thing.scale.setScalar(s)
        thing.rotation.y = turn
        scene.add(thing)
        return thing
    }
    const herd = cow(m),
        stag = cow(m, { deer: true, hide: '#b9743c' }),
        bird = peacock(m)
    ;[
        [-3.6, 4.7, 1.25, -0.5],
        [3.9, 6.2, 1.25, 3.6],
        [-4.4, 7.6, 1.2, -0.3],
        [6.4, 7.3, 1.2, 2.6],
    ].forEach(a => place(herd.clone(), ...a))
    ;[
        [3.5, 4.4, 1.05, 3.5],
        [-3.4, 5.9, 1.05, -0.6],
        [4.6, 5.2, 1, 2.7],
        [3.2, 7.9, 1.05, 3.9],
    ].forEach(a => place(stag.clone(), ...a))
    ;[
        [3.1, 5.4, 1.3, -0.35],
        [-3.2, 7, 1.3, 0.35],
    ].forEach(a => place(bird.clone(), ...a))

    // 3. Golok city: the great gate, golden homes, gopis with pots
    const great = gateModel(m, 2.5, 6.4, 60, '#ffc04a')
    great.g.position.z = at(8.7)
    scene.add(great.g)
    const homes = [palace(m, { stone: '#ffe2a8' }), palace(m, { stone: '#ffd1a0', towers: false })]
    for (let i = 0; i < 8; i++)
        place(
            homes[i % 2].clone(),
            (i % 2 ? 1 : -1) * (6.6 + (i % 3) * 0.9),
            9.35 + Math.floor(i / 2) * 0.78,
            1.25,
            (i % 2 ? -1 : 1) * 0.95,
        )
    for (const [x, d, robe, veil] of [
        [-2.7, 9.5, '#d8327c', '#ffcf3d'],
        [2.7, 10, '#f08a1c', '#fff3dc'],
        [-2.8, 10.8, '#2a7fd0', '#ffcf3d'],
        [2.8, 11.5, '#a8328c', '#ffd9e8'],
        [3.9, 9.3, '#1f9a6c', '#ffe7a0'],
    ])
        place(devotee(m, robe, veil, true), x, d, 1.3, x < 0 ? 0.7 : -0.7)

    // 4. Sixteen golden walls, each with its moat
    const gate = gateModel(m, 2.1, 5.3, 34, '#ffbd45'),
        gates = [],
        gems = [],
        flowers = [],
        leaves = []
    for (let i = 0; i < 16; i++) {
        const z = at(FIRST_GATE + i * GATE_GAP),
            t = toran(2.05, 4.1)
        gates.push([0, 0, z])
        gemsOn(2.1, 5.3, gate.top, 9).forEach(([a, b, c, s, q]) => gems.push([a, b, z + c, s, q]))
        t.flowers.forEach(([a, b, c, s, q]) => flowers.push([a, b, z + c, s, q]))
        t.leaves.forEach(([a, b, c]) => leaves.push([a, b, z + c, 1, 0]))
        for (const x of [-1, 1]) gems.push([x * 3.05, 3.35, z + 0.55, 0.26, GEMS[(i + (x > 0 ? 2 : 0)) % 5]])
    }
    gemsOn(2.5, 6.4, great.top, 14).forEach(([a, b, c, s, q]) => gems.push([a, b, at(8.7) + c, s * 1.2, q]))
    toran(2.45, 5.1).flowers.forEach(([a, b, c, s, q]) => flowers.push([a, b, at(8.7) + c, s, q]))
    scene.add(many(gate.g, gates), beads(ball(1, 12), m.gem, gems), beads(ball(1, 8), m.matte, flowers))
    const leaf = new Kit()
        .add(
            m.leaf,
            reshape(new THREE.CircleGeometry(0.2, 10), v => {
                v.x *= 0.36
                v.z = v.x * v.x * 3
            }),
            '#3f9436',
        )
        .build()
    scene.add(many(leaf, leaves))
    const water = waterMaterial(),
        moat = new THREE.Mesh(new THREE.PlaneGeometry(68, 9.3 * STEP), water)
    moat.rotation.x = -Math.PI / 2
    moat.position.set(0, -0.12, at(16.95))
    scene.add(moat)
    const banks = new Kit()
    for (let i = 0; i < 16; i++)
        for (const x of [-1, 1])
            banks.add(m.matte, box(8, 0.3, 1.5), '#3f7d2c', x * 6.2, -0.1, at(FIRST_GATE + (i + 0.5) * GATE_GAP), {
                tint: (c, v) => c.multiplyScalar(0.7 + noise(v.x * 3, 1, v.z * 3 + i) * 0.5),
            })
    scene.add(banks.build())
    const flower = lotus(m, 0.42),
        pads = []
    for (let i = 0; i < 30; i++)
        pads.push([
            (i % 2 ? 1 : -1) * (2.2 + r() * 7),
            -0.1,
            at(FIRST_GATE + (Math.floor(i / 2) + (r() < 0.5 ? 0.24 : 0.77)) * GATE_GAP),
            0.8 + r() * 0.5,
            r() * TAU,
        ])
    scene.add(many(flower, pads))

    // 5. Courtyard of five-coloured gems, gem pillars, and the light
    const tile = reshape(box(1.16, 0.12, 1.16), v => {
            if (v.y > 0) {
                v.x *= 0.94
                v.z *= 0.94
            }
        }),
        tiles = []
    for (let x = -11; x <= 11; x++)
        for (let z = 0; z < 44; z++) tiles.push([x * 1.2, 0, at(21.72) - z * 1.2, 1, GEMS[(((x + z * 2) % 5) + 5) % 5]])
    const floor = beads(tile, m.gem, tiles)
    floor.receiveShadow = true
    scene.add(floor)
    const pillar = goldPillar(m, 6.4),
        posts = []
    for (let i = 0; i < 6; i++) for (const x of [-4.2, 4.2]) posts.push([x, 0.05, at(22 + i * 0.72)])
    scene.add(many(pillar, posts))
    const drapes = []
    for (let i = 0; i < 6; i++)
        for (let j = 0; j <= 40; j++)
            drapes.push([
                mix(-4.2, 4.2, j / 40),
                6 - Math.sin((j / 40) * Math.PI) * 1.1,
                at(22 + i * 0.72),
                0.085,
                j % 2 ? '#ffffff' : '#ffeef4',
            ])
    scene.add(beads(ball(1, 10), m.gem, drapes))
    const light = new THREE.Group()
    light.position.set(0, 4.4, at(28.2))
    light.add(glow(m, '#ff8a2c', 110, 0.3), glow(m, '#ffc060', 58, 0.5), glow(m, '#fff0c8', 30, 0.95), glow(m, '#ffffff', 15, 1))
    scene.add(light)
    // petals in the air
    const air = beads(
        reshape(new THREE.CircleGeometry(0.075, 8), v => {
            v.y *= 0.6
            v.z = v.x * v.x * 4
        }),
        m.leaf,
        Array.from({ length: 90 }, () => [0, 0, 0, 1, r() < 0.5 ? '#ff9cc6' : '#ffe0ec']),
    )
    air.frustumCulled = false
    scene.add(air)
    const fly = Array.from({ length: 90 }, () => [r() * 14 - 7, r() * 7, r() * 24, r() * TAU]),
        o = new THREE.Object3D()

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900)
    return {
        scene,
        camera,
        rider: null,
        update(s) {
            const z = at(s.pz),
                portrait = clamp((1.25 - camera.aspect) / 0.8)
            camera.fov = mix(52, 80, portrait)
            camera.position.set(Math.sin(s.T * 0.35) * 0.12 * s.move, 3.05 + Math.sin(s.T * 0.8) * 0.05 * s.move, z + 0.2)
            camera.rotation.set(-0.045, 0, 0)
            camera.updateProjectionMatrix()
            heaven.position.copy(camera.position)
            heaven.userData.stars.time.value = s.T
            heaven.userData.stars.dim.value = 0.85
            key.position.set(-11, 19, z + 5)
            key.target.position.set(0, 0, z - 11)
            water.uniforms.time.value = s.T * s.move
            scene.fog.density = mix(0.0125, 0.009, clamp(s.pz / 20))
            const near = clamp((s.pz - 20) / 6)
            light.scale.setScalar(0.85 + near * 0.5 + Math.sin(s.T * 1.4) * 0.02 * s.move)
            fly.forEach(([x, y, q, a], i) => {
                const fall = s.T * s.move
                o.position.set(x + Math.sin(fall * 0.7 + a) * 0.7, (((y - fall * 0.5) % 7) + 7) % 7, z - 2 - q)
                o.rotation.set(fall + a, a, fall * 0.8)
                o.updateMatrix()
                air.setMatrixAt(i, o.matrix)
            })
            air.instanceMatrix.needsUpdate = true
            this.rider.position.set(0, 0.95 + Math.sin(s.T * 2) * 0.05 * s.move, z - 4.5)
            this.rider.rotation.y = Math.PI
            this.rider.scale.setScalar(0.85)
        },
    }
}

// The assembly of Loya 14 and Gadhada Madhya 13: endless light, the throne in the middle, and countless
// muktas seated on all four sides. The circles behind the throne rise so that every face can be seen.
const seatHeight = (x, z) => {
    const r = Math.hypot(x, z),
        back = clamp((0.35 - z / r) / 1.35)
    return -2.7 + Math.max(0, r - 9) * 0.4 * ease(back)
}
function assembly() {
    const g = new THREE.Group(),
        near = [],
        far = [],
        r = random(14)
    for (let i = 0, R = 10; i < 20; i++, R += 2 + i * 0.09) {
        const n = Math.floor((TAU * R) / (i < 5 ? 2.1 : 2.3 + i * 0.09))
        for (let j = 0; j < n; j++) {
            const a = ((j + (i % 2) / 2) / n) * TAU,
                q = R + (r() - 0.5) * 0.3,
                x = Math.sin(a) * q,
                z = Math.cos(a) * q
            ;(i < 5 ? near : far).push([x, seatHeight(x, z), z, R])
        }
    }
    const people = [muktas(near, true), muktas(far, false)]
    // floor of light with the same gentle waves
    const floor = new THREE.RingGeometry(6.4, 95, 96, 48),
        p = floor.attributes.position
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
            z = -p.getY(i)
        p.setXYZ(i, x, seatHeight(x, z) - 0.03, z)
    }
    const light = new THREE.Mesh(
        floor,
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: people[0].userData.light,
            vertexShader:
                'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader: `uniform float time,gather;varying vec3 p;void main(){float r=length(p.xz);
            float w=pow(.5+.5*sin(r*.16-time*1.1),10.),edge=smoothstep(6.4,7.6,r)*(1.-smoothstep(45.,95.,r));
            gl_FragColor=vec4(vec3(1.,.7,.32)*(.3+.3*exp(-(r-7.)*.12)+w*.14)*edge*smoothstep(0.,.25,gather),1.);}`,
        }),
    )
    // beyond the last circle the assembly goes on as points of light
    const spots = []
    for (let i = 0; i < 1500; i++) {
        const a = r() * TAU,
            q = 58 + Math.pow(r(), 0.7) * 130,
            x = Math.sin(a) * q,
            z = Math.cos(a) * q
        spots.push(x, seatHeight(x, z) + 0.8, z)
    }
    const endless = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)),
        new THREE.PointsMaterial({
            color: '#ffdf9a',
            size: 0.8,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        }),
    )
    g.add(light, ...people, endless)
    return {
        group: g,
        update(s) {
            for (const m of people) {
                m.userData.light.time.value = s.T * s.move
                m.userData.light.gather.value = s.gather
            }
            endless.material.opacity = clamp(s.gather * 4 - 3) * 0.75
        },
    }
}

export function createThrone(m, pics, photo) {
    const scene = new THREE.Scene(),
        heaven = sky(pics)
    heaven.userData.dome.light.value = 0.9
    heaven.userData.dome.toward.value.set(0, 0.1, -1)
    scene.add(heaven)
    const key = new THREE.DirectionalLight('#fff0d4', 2.5)
    key.position.set(-5, 11, 12)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 10, bottom: -5, near: 1, far: 40 })
    key.shadow.bias = -0.0008
    key.shadow.normalBias = 0.04
    const warm = new THREE.PointLight('#ffb65c', 60, 22, 1.7)
    warm.position.set(0, 3, 5)
    scene.add(key, warm, new THREE.HemisphereLight('#fff1d6', '#8a5a3c', 1))
    const halo = new THREE.Group()
    halo.position.set(0, 4.2, -5)
    halo.add(glow(m, '#ff9a34', 42, 0.42), glow(m, '#ffd27a', 23, 0.55), glow(m, '#fff3d0', 13, 0.5))
    scene.add(halo)
    // slow rays of light behind the throne
    const rays = new THREE.Mesh(
        new THREE.CircleGeometry(30, 64),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { time: { value: 0 } },
            vertexShader:
                'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader: `uniform float time;varying vec2 p;void main(){float a=atan(p.y,p.x),r=length(p)/30.;float k=.5+.5*sin(a*16.+time*.22);k*=.6+.4*sin(a*7.-time*.13);
            gl_FragColor=vec4(vec3(1.,.77,.4)*pow(max(k,0.),2.2)*pow(1.-min(r,1.),2.2)*.36,1.);}`,
        }),
    )
    rays.position.set(0, 4.2, -4.6)
    scene.add(rays)

    const k = new Kit(),
        W = 2.62,
        TOP = 7.55,
        FOOT = 1.42
    // round floor, steps and seat
    ;[
        [7.2, 0.3, '#fff0d8'],
        [6.6, 0.28, '#ffe0b0'],
    ].forEach(([r, h, c], i) => k.add(i ? m.gold : m.stone, rod(r, r + 0.12, h, 72), c, 0, -0.15 + i * 0.26, 0))
    ;[
        [8.4, 0.34, 4.6],
        [7.2, 0.34, 3.7],
        [6.4, 0.4, 2.9],
    ].forEach(([w, h, d], i) => {
        k.add(m.stone, box(w, h, d), '#fff3e2', 0, 0.42 + i * 0.35, -0.7)
        k.add(m.gold, box(w + 0.1, 0.07, d + 0.1), '#ffc552', 0, 0.42 + i * 0.35 + h / 2, -0.7)
        for (let x = -w / 2 + 0.35; x <= w / 2 - 0.3; x += 0.42)
            k.add(m.gem, ball(0.085, 12), GEMS[Math.round(x * 10 + 100) % 5], x, 0.42 + i * 0.35, d / 2 - 0.68)
    })
    // arched back, carved in rings
    const arch = (w, top, base) => {
        const s = new THREE.Shape()
        s.moveTo(-w, base)
        s.lineTo(-w, top - w)
        for (let i = 1; i <= 40; i++)
            s.lineTo(Math.cos(Math.PI - (i / 40) * Math.PI) * w, top - w + Math.sin((i / 40) * Math.PI) * w)
        s.lineTo(w, base)
        s.closePath()
        return s
    }
    for (const [o, z, c] of [
        [0.95, -1.25, '#e8a02c'],
        [0.68, -1.02, '#ffd070'],
        [0.34, -0.8, '#f3b03c'],
    ])
        k.add(
            m.gold,
            new THREE.ExtrudeGeometry(arch(W + o, TOP + o, FOOT), {
                depth: 0.2,
                bevelEnabled: true,
                bevelSize: 0.06,
                bevelThickness: 0.06,
                bevelSegments: 3,
            }),
            c,
            0,
            0,
            z,
        )
    const edge = (o, z, n, r, colors) => {
        for (let i = 0; i <= n; i++) {
            const a = (i / n) * Math.PI
            k.add(m.gem, ball(r, 12), colors[i % colors.length], Math.cos(a) * (W + o), TOP - W + Math.sin(a) * (W + o), z)
        }
        for (let y = FOOT + 0.25; y < TOP - W - 0.05; y += (Math.PI * (W + o)) / n)
            for (const x of [-1, 1]) k.add(m.gem, ball(r, 12), colors[Math.round(y * 9) % colors.length], x * (W + o), y, z)
    }
    edge(0.52, -0.74, 22, 0.115, GEMS)
    edge(0.13, -0.52, 46, 0.062, ['#ffffff', '#fff3f7'])
    // flame-like crest around the arch
    for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI
        k.add(
            m.gold,
            lathe(
                [
                    [0, 0],
                    [0.17, 0.12],
                    [0.2, 0.27],
                    [0.09, 0.5],
                    [0, 0.74],
                ],
                14,
            ),
            '#ffd36b',
            Math.cos(a) * (W + 0.93),
            TOP - W + Math.sin(a) * (W + 0.93),
            -1.1,
            { rz: a - Math.PI / 2, s: [1, 1, 0.5] },
        )
    }
    // arm rests with lotus-bud knobs
    for (const x of [-1, 1]) {
        k.add(
            m.gold,
            tube(
                [
                    [x * 2.98, 1.4, 1],
                    [x * 3.1, 2.2, 1],
                    [x * 3.05, 2.75, 0.5],
                    [x * 3, 2.9, -0.7],
                ],
                0.17,
                24,
            ),
            '#ffc552',
        )
        k.add(
            m.gold,
            lathe(
                [
                    [0.1, 0],
                    [0.26, 0.1],
                    [0.3, 0.28],
                    [0.16, 0.5],
                    [0, 0.66],
                ],
                24,
            ),
            '#ffd98a',
            x * 3.08,
            2.55,
            0.86,
        )
        k.add(m.gem, ball(0.13, 14), '#ff2f62', x * 3.08, 2.4, 1.06)
    }
    // jewelled umbrella
    k.add(
        m.gold,
        reshape(
            lathe(
                [
                    [1.75, 0],
                    [1.8, 0.12],
                    [1.5, 0.5],
                    [0.95, 0.86],
                    [0.35, 1.05],
                    [0, 1.1],
                ],
                64,
            ),
            v => {
                const q = 1 + 0.03 * Math.cos(Math.atan2(v.x, v.z) * 16)
                v.x *= q
                v.z *= q
            },
        ),
        '#ffd070',
        0,
        8.95,
        -0.35,
    )
    k.add(
        m.gold,
        lathe(
            [
                [0, 0],
                [0.24, 0.1],
                [0.32, 0.3],
                [0.14, 0.5],
                [0.2, 0.56],
                [0.05, 0.75],
                [0, 1.05],
            ],
            24,
        ),
        '#ffe08c',
        0,
        10,
        -0.35,
    )
    for (let i = 0; i < 44; i++) {
        const a = (i / 44) * TAU
        for (let j = 0; j < 3; j++)
            k.add(
                m.gem,
                ball(0.055, 8),
                j === 2 ? GEMS[i % 5] : '#ffffff',
                Math.sin(a) * 1.78,
                8.85 - j * 0.14,
                Math.cos(a) * 1.78 - 0.35,
            )
    }
    scene.add(k.build())
    const cushion = new Kit()
    cushion.add(
        m.matte,
        reshape(box(5.3, 0.5, 1.7).toNonIndexed(), v => v),
        '#b3123c',
        0,
        1.55,
        0.05,
    )
    cushion.add(
        m.gold,
        tube(
            [
                [-2.65, 1.62, 0.92],
                [2.65, 1.62, 0.92],
            ],
            0.06,
            4,
        ),
        '#ffd36b',
    )
    scene.add(cushion.build())

    // Harikrishna Maharaj's murti photo, in its true colours, set inside the arch
    const niche = new THREE.ShapeGeometry(arch(W, TOP, FOOT + 0.1), 32),
        p = niche.attributes.position,
        uv = niche.attributes.uv
    const full = 1229,
        top = 16,
        height = 868
    for (let i = 0; i < p.count; i++)
        uv.setXY(i, (p.getX(i) + W) / (2 * W), 1 - (top + (1 - (p.getY(i) - FOOT - 0.1) / (TOP - FOOT - 0.1)) * height) / full)
    const murti = new THREE.Mesh(niche, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }))
    murti.position.z = -0.53
    scene.add(murti)

    const pillars = many(goldPillar(m, 7.6), [
        [-4.75, 0.2, -0.6],
        [4.75, 0.2, -0.6],
    ])
    scene.add(pillars)
    const strands = []
    for (const [y, sag, color, alt] of [
        [7.5, 0.75, '#ffffff', '#fff0f5'],
        [7.2, 0.95, '#ff8a12', '#ffd21f'],
        [6.9, 1.12, '#ff6aa2', '#ffffff'],
    ])
        for (const side of [-1, 1])
            for (let i = 0; i <= 18; i++) {
                const q = i / 18
                strands.push([
                    side * mix(4.7, 2.9, q),
                    y + q * 0.35 - Math.sin(q * Math.PI) * sag,
                    mix(-0.3, -0.6, q),
                    0.1,
                    i % 2 ? color : alt,
                ])
            }
    for (const x of [-4.2, 4.2])
        for (let i = 0; i < 22; i++) strands.push([x, 6.9 - i * 0.17, -0.1, 0.088, i % 4 === 3 ? '#fff' : '#ff8a12'])
    scene.add(beads(ball(1, 10), m.matte, strands))
    ;[
        [-5.1, 2.6, '#2a7fd0', '#ffcf3d', 0.7],
        [4, 3.1, '#d8327c', '#ffcf3d', -0.6],
        [5.4, 2.3, '#f08a1c', '#fff3dc', -0.75],
    ].forEach(([x, z, a, b, turn]) => {
        const d = devotee(m, a, b)
        d.position.set(x, 0.25, z)
        d.rotation.y = Math.PI + turn * 0.2 + (x < 0 ? -0.9 : 0.9)
        d.scale.setScalar(1.12)
        scene.add(d)
    })
    const lamp = diya(m)
    ;[-3.6, -2.5, 2.5, 3.6].forEach(x => {
        const d = lamp.clone()
        d.position.set(x, 0.62, 1.95)
        d.scale.setScalar(0.62)
        scene.add(d)
    })

    /* seva */
    const r = random(5)
    const petals = beads(
        reshape(new THREE.CircleGeometry(0.13, 10), v => {
            v.y *= 0.65
            v.z = v.x * v.x * 3
        }),
        m.leaf,
        Array.from({ length: 150 }, (_, i) => [0, -50, 0, 1, ['#ff6aa2', '#ffffff', '#ffb021', '#ff3d6e'][i % 4]]),
    )
    petals.frustumCulled = false
    const drops = Array.from({ length: 150 }, () => [(r() - 0.5) * 6.6, r() * 0.42, 0.1 + r() * 2.6, r() * TAU]),
        o = new THREE.Object3D()
    const dish = new Kit()
    dish.add(
        m.gold,
        lathe(
            [
                [0, 0],
                [1.15, 0.02],
                [1.3, 0.14],
                [1.24, 0.15],
                [1.12, 0.06],
                [0, 0.05],
            ],
            56,
        ),
        '#ffd070',
    )
    ;[
        ['#fffaf0', 0],
        ['#f0a51c', 1],
        ['#5fa83c', 2],
        ['#c9461c', 3],
        ['#fff0c0', 4],
    ].forEach(([c, i]) => {
        const a = (i / 5) * TAU + 0.6,
            x = Math.cos(a) * 0.76,
            z = Math.sin(a) * 0.76
        dish.add(
            m.gold,
            lathe(
                [
                    [0, 0],
                    [0.17, 0.01],
                    [0.25, 0.2],
                    [0.22, 0.2],
                    [0.15, 0.05],
                    [0, 0.04],
                ],
                28,
            ),
            '#ffe08c',
            x,
            0.05,
            z,
        )
        dish.add(
            m.matte,
            reshape(ball(0.21, 18), v => {
                v.y = Math.max(v.y, 0) * 0.5 + noise(v.x * 24, 2, v.z * 24) * 0.03
            }),
            c,
            x,
            0.2,
            z,
        )
    })
    for (let i = 0; i < 7; i++)
        dish.add(
            m.matte,
            ball(0.12, 16),
            '#f2a21a',
            i < 6 ? Math.cos((i / 6) * TAU) * 0.2 : 0,
            i < 6 ? 0.15 : 0.32,
            i < 6 ? Math.sin((i / 6) * TAU) * 0.2 : 0,
            { tint: (c, v) => c.multiplyScalar(0.8 + noise(v.x * 40, v.y * 40, v.z * 40) * 0.4) },
        )
    const thal = dish.build()
    const tray = new THREE.Group()
    tray.add(
        new Kit()
            .add(
                m.gold,
                lathe(
                    [
                        [0, 0],
                        [0.7, 0.02],
                        [0.84, 0.12],
                        [0.78, 0.13],
                        [0.66, 0.06],
                        [0, 0.05],
                    ],
                    48,
                ),
                '#ffd070',
            )
            .build(),
    )
    for (let i = 0; i < 6; i++) {
        const d = lamp.clone(),
            a = (i / 5) * TAU
        d.position.set(i < 5 ? Math.cos(a) * 0.5 : 0, 0.08, i < 5 ? Math.sin(a) * 0.5 : 0)
        d.scale.setScalar(0.48)
        tray.add(d)
    }
    const fire = new THREE.PointLight('#ff9a3c', 26, 9, 1.6)
    fire.position.y = 0.8
    tray.add(fire)
    scene.add(petals, thal, tray)

    const sabha = assembly()
    scene.add(sabha.group)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 900)
    return {
        scene,
        camera,
        rider: null,
        update(s) {
            sabha.update(s)
            const tan = Math.tan((camera.fov * Math.PI) / 360),
                wide = ease(s.wide),
                d = (1 + wide * 0.6) * Math.max(12.6 / (2 * tan * camera.aspect), (s.side ? 13.2 : 18.5) / (2 * tan))
            const sway = Math.sin(s.T * 0.22) * s.move
            camera.position.set(sway * d * 0.075, 5.4 + d * mix(0.035, 0.34, wide), d)
            camera.lookAt(0, mix(5, 3.5, wide), 0)
            heaven.position.copy(camera.position)
            heaven.userData.stars.time.value = s.T
            heaven.userData.stars.dim.value = 0.7
            rays.material.uniforms.time.value = s.T * s.move
            halo.scale.setScalar(1 + Math.sin(s.T * 0.9) * 0.025 * s.move)
            const k = s.sevaT
            petals.visible = s.seva === 'phool'
            if (petals.visible) {
                drops.forEach(([x, start, z, a], i) => {
                    const f = clamp((k - start) / 0.5)
                    o.position.set(
                        x + Math.sin(f * 7 + a) * 0.5,
                        f <= 0 ? -50 : mix(10.5, 0.4 + (z < 1.2 ? 0.95 : 0), ease(f) * 0.5 + f * 0.5),
                        z,
                    )
                    o.rotation.set(f * 9 + a, a, f * 6)
                    o.updateMatrix()
                    petals.setMatrixAt(i, o.matrix)
                })
                petals.instanceMatrix.needsUpdate = true
            }
            thal.visible = s.seva === 'thal'
            const e = ease(clamp(k * 2.2))
            thal.position.set(0, mix(-1, 1.28, e), mix(7, 2.1, e))
            thal.rotation.set(0.24, k * 0.6, 0)
            tray.visible = s.seva === 'aarti'
            const a = -Math.PI / 2 + k * TAU * 2
            tray.position.set(Math.cos(a) * 1.55, 3.5 + Math.sin(a) * 1.35, 2.2)
            this.rider.position.set(-2.9, 0.95 + Math.sin(s.T * 2) * 0.06 * s.move, 4.2)
            this.rider.rotation.y = 1.2
            this.rider.scale.setScalar(0.85)
        },
    }
}
