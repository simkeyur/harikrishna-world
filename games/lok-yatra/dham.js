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
    seated,
    cow,
    peacock,
    diya,
} from './kit.js?v=189'
import { sky } from './space.js?v=189'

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
// A name in both languages on a maroon plate. Only the chosen language shows.
function namePlate(en, gu, width, height) {
    const plate = new THREE.Group()
    plate.userData.names = [en, gu].map(words => {
        const c = document.createElement('canvas'),
            g = c.getContext('2d')
        c.width = 512
        c.height = Math.round((512 * height) / width)
        const map = new THREE.CanvasTexture(c)
        map.colorSpace = THREE.SRGBColorSpace
        map.anisotropy = 4
        const draw = () => {
            g.fillStyle = '#6d1c12'
            g.fillRect(0, 0, c.width, c.height)
            g.strokeStyle = '#ffd877'
            g.lineWidth = 10
            g.strokeRect(9, 9, c.width - 18, c.height - 18)
            let size = c.height * 0.62
            const font = () => (g.font = `800 ${size}px "Baloo 2", "Noto Sans Gujarati", "Gujarati Sangam MN", sans-serif`)
            font()
            size *= Math.min(1, (c.width - 60) / g.measureText(words).width)
            font()
            g.fillStyle = '#fff6df'
            g.textAlign = 'center'
            g.textBaseline = 'middle'
            g.fillText(words, c.width / 2, c.height * 0.54)
            map.needsUpdate = true
        }
        draw()
        // The site's lettering can arrive after the scene is built.
        document.fonts?.load('800 40px "Baloo 2"', words).then(draw, () => {})
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, toneMapped: false }))
        plate.add(mesh)
        return mesh
    })
    return plate
}
// A figure on a golden pedestal with the name underneath.
function namedFigure(m, name, height, en, gu, width = 1.9) {
    const group = new THREE.Group(),
        k = new Kit()
    k.add(m.gold, box(width, 0.62, 0.8), '#e8a93a', 0, 0.31, 0)
    k.add(m.gold, box(width + 0.16, 0.08, 0.96), '#ffd877', 0, 0.62, 0)
    k.add(m.gold, box(width + 0.16, 0.08, 0.96), '#ffd877', 0, 0.04, 0)
    const figure = m.art.model(name, height)
    figure.position.y = 0.66
    const plate = namePlate(en, gu, width - 0.14, 0.46)
    plate.position.set(0, 0.33, 0.42)
    group.add(k.build(), figure, plate)
    group.userData.names = plate.userData.names
    return group
}
const speak = (figures, lang) => {
    for (const figure of figures) figure.userData.names.forEach((mesh, i) => (mesh.visible = i === (lang ? 1 : 0)))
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

// Carved panels face the approach side of each wall. Keep the opening and
// gold moulding in 3D, so the arch still has depth as the camera crosses it.
function wallPanels(m, width, height, half) {
    const group = new THREE.Group()
    const map = m.art.maps['gold-wall']
    if (!map) return group
    map.wrapS = THREE.MirroredRepeatWrapping
    const material = new THREE.MeshStandardMaterial({
        map, metalness: 0.55, roughness: 0.42, emissiveMap: map, emissive: 0x9a8058,
    })
    for (const side of [-1, 1]) {
        const inner = width + 1.05, span = half - inner
        const geo = new THREE.PlaneGeometry(span, height - 0.56)
        const uv = geo.attributes.uv
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * span / height)
        geo.translate(side * (inner + span / 2), (height - 0.56) / 2, 0.372)
        const panel = new THREE.Mesh(geo, material)
        panel.receiveShadow = true
        group.add(panel)
    }
    return group
}

function courtyard(m) {
    const map = m.art.maps['jewel-floor']
    if (map) {
        map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
        map.repeat.set(5, 10)
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(27, 54),
            new THREE.MeshStandardMaterial({
                map, color: 0xcdc4b9, metalness: 0.46, roughness: 0.31, envMapIntensity: 0.48,
                emissiveMap: map, emissive: 0x594f44,
            }))
        floor.rotation.x = -Math.PI / 2
        floor.position.set(0, 0.065, at(21.63) - 27)
        return floor
    }
    const tile = reshape(box(1.16, 0.12, 1.16), v => {
        if (v.y > 0) {
            v.x *= 0.94
            v.z *= 0.94
        }
    })
    const tiles = []
    for (let x = -11; x <= 11; x++)
        for (let z = 0; z < 44; z++) tiles.push([x * 1.2, 0, at(21.72) - z * 1.2, 1, GEMS[(((x + z * 2) % 5) + 5) % 5]])
    return beads(tile, m.gem, tiles)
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

    const { maps, model } = m.art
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
    // Keep depth in the outer forest. The inner trees face the approaching
    // camera, with smaller banks of flowers along the road.
    kinds.forEach((k, i) => {
        const woods = [], grove = []
        for (const spot of spots[i]) {
            const [x, y, z, scale] = spot
            if (maps.tree && Math.abs(x) < 9) grove.push([x, y, z, scale, -Math.sign(x) * 0.47])
            else woods.push(spot)
        }
        if (woods.length) scene.add(many(k, woods))
        if (grove.length) {
            const crown = model('tree', 3.9 + i * 0.33, undefined, i === 1)
            crown.children[0].material.color.set([0xfff3c9, 0xe1ffeb, 0xffddeb][i])
            scene.add(many(crown, grove))
        }
    })
    if (maps.flowers) {
        const border = []
        for (const side of [-1, 1]) {
            for (let i = 0; i < 16; i++) {
                const d = 3.6 + i * 0.31 + side * 0.06
                border.push([side * (2.4 + 0.38 * Math.cos(i)), 0, at(d), 0.74 + 0.2 * Math.sin(i * 3 + side), -side * 0.48])
            }
        }
        scene.add(many(model('flowers', 1.05), border))
    }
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
    const herd = maps.cow ? model('cow', 1.64) : cow(m),
        stag = cow(m, { deer: true, hide: '#b9743c' }),
        bird = maps.viman ? model('viman', 1.4) : peacock(m)
    ;[
        [-3.6, 4.7, 1.25, -0.5],
        [3.9, 6.2, 1.25, 3.6],
        [-4.4, 7.6, 1.2, -0.3],
        [6.4, 7.3, 1.2, 2.6],
    ].forEach(([x, d, size, turn]) => place(herd.clone(), x, d, size, maps.cow ? (x < 0 ? 0.48 : Math.PI - 0.48) : turn))
    ;[
        [3.5, 4.4, 1.05, 3.5],
        [-3.4, 5.9, 1.05, -0.6],
        [4.6, 5.2, 1, 2.7],
        [3.2, 7.9, 1.05, 3.9],
    ].forEach(a => place(stag.clone(), ...a))
    ;[
        [3.1, 5.4, 1.3, -0.35],
        [-3.2, 7, 1.3, 0.35],
    ].forEach(([x, d, size, turn]) => place(bird.clone(), x, d, size, maps.viman && x > 0 ? Math.PI + turn : turn))

    // 3. Golok city: the great gate, golden homes, gopis with pots
    const great = gateModel(m, 2.5, 6.4, 60, '#ffc04a')
    great.g.position.z = at(8.7)
    great.g.add(wallPanels(m, 2.5, great.top, 60))
    scene.add(great.g)
    const entrance = m.art.model('arch', 7.6, 8.15)
    entrance.position.set(0, 0, at(8.7) + 0.65)
    scene.add(entrance)
    const homes = maps.palace && maps.mandir
        ? [model('palace', 5.4), model('mandir', 5.1)]
        : [palace(m, { stone: '#ffe2a8' }), palace(m, { stone: '#ffd1a0', towers: false })]
    for (let i = 0; i < 8; i++)
        place(
            homes[Math.floor(i / 2) % 2].clone(),
            (i % 2 ? 1 : -1) * (6.6 + (i % 3) * 0.9),
            9.35 + Math.floor(i / 2) * 0.78,
            1.25,
            (i % 2 ? -1 : 1) * 0.58,
        )
    for (const [name, x, d, height] of [
        ['gopi-matki', -2.85, 9.52, 2.65],
        ['gopi-kalash', 2.95, 9.88, 2.95],
        ['gopi-phool', -2.55, 10.91, 2.62],
        ['gopi-manjira', 2.68, 11.34, 2.7],
    ]) {
        const person = maps[name] ? model(name, height) : devotee(m, '#d8327c', '#ffcf3d', true)
        place(person, x, d, maps[name] ? 1 : 1.3, x < 0 ? 0.42 : -0.42)
    }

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
    scene.add(many(gate.g, gates), beads(ball(1, 12), m.gem, gems))
    if (!maps.gajra) scene.add(beads(ball(1, 8), m.matte, flowers))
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
    if (!maps.gajra) scene.add(many(leaf, leaves))
    if (maps['gold-wall']) scene.add(many(wallPanels(m, 2.1, gate.top, 34), gates))
    if (maps.arch) scene.add(many(model('arch', 6.35, 6.85), gates.map(([x, y, z]) => [x, y, z + 0.52])))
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
    const floor = courtyard(m)
    floor.receiveShadow = true
    scene.add(floor)
    const pillar = goldPillar(m, 6.4),
        posts = []
    for (let i = 0; i < 6; i++) for (const x of [-4.2, 4.2]) posts.push([x, 0.05, at(22 + i * 0.72)])
    scene.add(many(pillar, posts))
    const drapes = []
    for (let i = 0; !maps.gajra && i < 6; i++)
        for (let j = 0; j <= 40; j++)
            drapes.push([
                mix(-4.2, 4.2, j / 40),
                6 - Math.sin((j / 40) * Math.PI) * 1.1,
                at(22 + i * 0.72),
                0.085,
                j % 2 ? '#ffffff' : '#ffeef4',
            ])
    if (maps.gajra) {
        const arches = Array.from({ length: 6 }, (_, i) => [0, 4.24, at(22 + i * 0.72)])
        scene.add(many(model('gajra', 2.18, 8.52), arches))
        scene.add(many(model('gajra', 1.1, 4.34), gates.map(([x, , z]) => [x, 3.78, z + 0.76])))
        const flowers = model('gajra', 1.45, 5.35)
        flowers.position.set(0, 4.35, at(8.7) + 0.81)
        scene.add(flowers)
    } else scene.add(beads(ball(1, 10), m.gem, drapes))
    // Jay and Vijay guard the threshold, beyond the last columns.
    const guards = []
    if (maps.jay && maps.vijay) {
        for (const [side, name, en, gu] of [[-1, 'jay', 'Jay', 'જય'], [1, 'vijay', 'Vijay', 'વિજય']])
            guards.push(place(namedFigure(m, name, 3, en, gu), side * 3, 25.96, 1, -side * 0.32))
    } else if (maps['gopi-phool']) {
        for (const side of [-1, 1])
            place(model('gopi-phool', 2.8, undefined, side > 0), side * 3, 25.96, 1, -side * 0.32)
    }
    const light = new THREE.Group()
    light.position.set(0, 4.4, at(28.2))
    light.add(glow(m, '#ff8a2c', 110, 0.3), glow(m, '#ffc060', 58, 0.5), glow(m, '#fff0c8', 30, 0.95), glow(m, '#ffffff', 15, 1))
    scene.add(light)
    const portal = model('sunburst', 15, 15)
    portal.position.set(0, -3.1, at(27.9))
    scene.add(portal)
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
            camera.rotation.set(-0.045, -(s.look || 0) * 0.98, 0, 'YXZ')
            camera.updateProjectionMatrix()
            heaven.position.copy(camera.position)
            heaven.userData.stars.time.value = s.T
            heaven.userData.stars.dim.value = 0.85
            key.position.set(-11, 19, z + 5)
            key.target.position.set(0, 0, z - 11)
            water.uniforms.time.value = s.T * s.move
            speak(guards, s.lang)
            scene.fog.density = mix(0.0125, 0.009, clamp(s.pz / 20))
            const near = clamp((s.pz - 20) / 6)
            const opening = ease(clamp((s.pz - 24.2) / 1.8))
            light.scale.setScalar(0.58 + near * 0.34 + opening * 0.65 + Math.sin(s.T * 1.4) * 0.02 * s.move)
            portal.scale.setScalar(0.82 + opening * 0.72)
            portal.position.y = 4.4 - portal.scale.y * 7.5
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
function assembly(art) {
    const g = new THREE.Group(), r = random(14)
    // Eight sectors share five views. When a seat crosses a boundary, the
    // adjacent sector picks it up at the same position with the next view.
    const views = ['mukta', 'prayer', 'mukta-side', 'mukta-turn', 'mukta-front']
    const illustrated = views.every(name => art.maps[name])
    const arc = TAU / 8
    const seats = []
    for (let i = 0, radius = 10; i < 20; i++, radius += 2 + i * 0.09) {
        const count = Math.round(arc * radius / (i < 5 ? 2.1 : 2.3 + i * 0.09))
        // Stagger the rows so the illustrated poses change at different times.
        const offset = (i * 0.618) % 1
        for (let j = 0; j < count; j++)
            seats.push([0, 0, 0, radius, (j + offset) / count])
    }
    const people = []
    if (illustrated) {
        for (let i = 0; i < 8; i++) {
            const name = views[Math.min(i, 8 - i)]
            const figure = art.model(name, 1.54, 1.54, i > 0 && i < 4).children[0]
            const mesh = seated(seats, figure.geometry, figure.material)
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
            people.push(mesh)
        }
    } else {
        // Keep the complete assembly available if the art hasn't cached yet.
        const near = [], far = []
        for (let i = 0; i < 8; i++)
            for (const [, , , radius, phase] of seats) {
                const a = (i + phase - 0.5) * arc
                const x = Math.sin(a) * radius, z = Math.cos(a) * radius
                ;(radius < 21 ? near : far).push([x, seatHeight(x, z), z, radius])
            }
        people.push(muktas(near, true), muktas(far, false))
    }
    const seat = new THREE.Matrix4().makeScale(1.2, 1.2, 1.2)
    let lastTime
    function rotateRows(time) {
        if (lastTime === time) return
        lastTime = time
        for (let i = 0; i < people.length; i++) {
            const mesh = people[i]
            for (let j = 0; j < seats.length; j++) {
                const [, , , radius, phase] = seats[j]
                const a = (i - 0.5 + (phase + time * 0.052) % 1) * arc
                const x = Math.sin(a) * radius, z = Math.cos(a) * radius
                mesh.setMatrixAt(j, seat.setPosition(x, seatHeight(x, z), z))
            }
            mesh.instanceMatrix.needsUpdate = true
        }
    }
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
            if (illustrated) rotateRows(s.T * s.move)
            for (const m of people) {
                m.userData.light.time.value = s.T * s.move
                m.userData.light.gather.value = s.gather
            }
            endless.material.opacity = clamp(s.gather * 4 - 3) * 0.75
        },
    }
}

function carvedBack(m, k, W, TOP, FOOT) {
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
    // Keep the outline of the sinhasan softly rounded. Pearls sit inside the gold rim.
    edge(0.81, -0.97, 60, 0.066, ['#fff7e1'])
    return arch
}

// Keep the original photographic darshan available for incomplete offline caches.
function photoThrone(scene, m, photo, k, W, TOP, FOOT) {
    const arch = carvedBack(m, k, W, TOP, FOOT)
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

    // Set the carved surround behind the photographic niche. Leave the
    // original murti, foreground cushion and interactive offerings in front.
    const surround = m.art.model('throne', 8.9, 8.5)
    surround.position.set(0, 0.36, -0.76)
    scene.add(surround)
}

// One draw call for floating gold motes. Leave the center clear for darshan.
function goldenLight(m) {
    const r = random(108), vertices = []
    for (let i = 0; i < 360; i++) {
        const a = r() * TAU, radius = 5.8 + r() * 14
        vertices.push(Math.cos(a) * radius, Math.sin(a) * radius, r() * 12 - 4)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    const motes = new THREE.Points(geometry, new THREE.PointsMaterial({
        color: '#ffe598', map: m.glowMap, size: 0.38, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }))
    motes.position.y = 5.4
    return motes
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
    const welcome = new THREE.Group()
    const seatedMaharaj = new THREE.Group()
    scene.add(welcome, seatedMaharaj)
    if (m.art.maps.harikrishna) {
        carvedBack(m, k, 2.54, 8.47, FOOT)
        // Build out the seat and rails around the original darshan. The
        // velvet, gold lip and carved posts project in front of the back.
        k.add(m.gold, box(6.04, 0.48, 2.46), '#d99025', 0, 1.66, -0.12)
        k.add(m.matte, box(5.92, 0.19, 2.32), '#9e1239', 0, 1.99, -0.08)
        for (const y of [1.43, 1.89, 2.09])
            k.add(m.gold, rod(0.055, 0.055, 6.16, 12), '#ffe3a1', 0, y, 1.13, { rz: Math.PI / 2 })
        for (let j = -12; j <= 12; j++) {
            const x = j * 0.23
            k.add(m.gold, ball(0.13, 10), '#ffe3a1', x, 1.67, 1.1)
            k.add(m.gem, ball(0.084, 10), GEMS[Math.abs(j) % 5], x, 1.67, 1.19)
        }
        for (const side of [-1, 1]) {
            const x = side * 2.99
            k.add(m.gold, lathe([[0.32,0],[0.34,0.12],[0.21,0.32],[0.16,0.7],
                [0.25,1.14],[0.16,1.35],[0.16,2.14],[0.31,2.36],[0.35,2.6]], 24),
                '#efac3f', x, 1.33, 1)
            k.add(m.gold, tube([[x,3.96,1],[x,4.22,0.6],[x,4.3,-0.2],[x,4.78,-0.94]], 0.22, 20), '#ffcc68')
            k.add(m.gold, ball(0.39, 20), '#ffcd69', x, 4, 1)
            k.add(m.gem, ball(0.18, 16), '#bd1744', x, 4, 1.36)
            for (let j = 0; j < 12; j++) {
                const a = TAU * j / 12
                k.add(m.gem, ball(0.053, 8), '#fffbe0', x + 0.24 * Math.cos(a), 4 + 0.24 * Math.sin(a), 1.31)
            }
        }
        scene.add(k.build())
        const maharaj = m.art.model('harikrishna', 8.35)
        maharaj.position.set(0, 1.29, 0)
        seatedMaharaj.add(maharaj)
        if (m.art.maps.welcome) {
            const throne = m.art.model('throne', 8.35, 6.68)
            throne.position.set(0, 1.29, 0)
            const standing = m.art.model('welcome', 9.35)
            standing.position.set(0, 0.22, 2.42)
            // Keep the light parallel to the murti, just behind it. A camera-facing
            // sprite could cross the face or palms during the descending approach.
            const radiance = new THREE.Mesh(
                new THREE.PlaneGeometry(19, 15),
                new THREE.ShaderMaterial({
                    transparent: true, depthWrite: false, toneMapped: false,
                    vertexShader: `varying vec2 p;
                        void main(){
                            p = position.xy;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                        }`,
                    fragmentShader: `varying vec2 p;
                        void main(){
                            float head = length(p - vec2(0., 1.4));
                            float halo = exp(-0.16 * head * head);
                            vec2 spread = p / vec2(5.6, 2.9);
                            float arms = exp(-dot(spread, spread));
                            float edge = 1. - smoothstep(0.76, 1., length(p / vec2(9.5, 7.5)));
                            vec3 gold = mix(vec3(1., .64, .09), vec3(1., .98, .78), halo);
                            gl_FragColor = vec4(gold, edge * min(.97, .84 * halo + .78 * arms));
                        }`,
                }),
            )
            radiance.position.set(0, 6.32, 2.37)
            welcome.add(throne, radiance, standing)
        }
    } else {
        photoThrone(scene, m, photo, k, W, TOP, FOOT)
    }
    const motes = goldenLight(m)
    scene.add(motes)

    const pillars = many(goldPillar(m, 7.6), [
        [-4.75, 0.2, -0.6],
        [4.75, 0.2, -0.6],
    ])
    scene.add(pillars)
    if (m.art.maps.pillar) {
        for (const side of [-1, 1]) {
            const carving = m.art.model('pillar', 7.6, 1.55)
            carving.position.set(side * 4.75, 0.2, 0.14)
            scene.add(carving)
        }
    }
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
    if (m.art.maps.gajra) {
        for (const side of [-1, 1]) {
            const garland = m.art.model('gajra', 1.87, 3.1)
            garland.position.set(side * 4.52, 5.73, -0.22)
            scene.add(garland)
        }
    } else scene.add(beads(ball(1, 10), m.matte, strands))
    // Radhikaji and Lakshmiji stand on both sides of the throne: Bhaktachintamani 159.65.
    const devis = []
    for (const [side, art, en, gu] of [[-1, 'lakshmiji', 'Lakshmiji', 'લક્ષ્મીજી'], [1, 'radhikaji', 'Radhikaji', 'રાધિકાજી']]) {
        if (m.art.maps[art]) {
            const devi = namedFigure(m, art, 3.9, en, gu, 1.6)
            devi.position.set(side * 4.2, 0.25, 1.85)
            devi.rotation.y = -side * 0.16
            scene.add(devi)
            devis.push(devi)
            continue
        }
        const name = side < 0 ? 'gopi-phool' : 'gopi-manjira'
        const attendant = m.art.maps[name] ? m.art.model(name, 2.65) : devotee(m, '#d8327c', '#ffcf3d')
        attendant.position.set(side * 4.71, 0.25, 1.85)
        attendant.rotation.y = -side * 0.23
        scene.add(attendant)
    }
    const lamp = diya(m)
    ;[-3.6, -2.5, 2.5, 3.6].forEach(x => {
        const d = lamp.clone()
        d.position.set(x, 0.62, 1.95)
        d.scale.setScalar(0.62)
        scene.add(d)
    })

    /* seva */
    // The shower: the same kinds the child collected, in the same mix, as many as were collected.
    // A small bucket is repeated so that it still feels like a shower, and a very full one is thinned evenly.
    const r = random(5),
        MOST = 120
    const kinds = Object.fromEntries([['lotus', 0.62], ['feather', 0.95], ['yellow-flower', 0.46], ['hibiscus', 0.56]].map(([name, tall]) => {
        const map = m.art.maps[name],
            wide = map ? (tall * map.image.width) / map.image.height : tall
        const mesh = new THREE.InstancedMesh(
            map ? new THREE.PlaneGeometry(wide, tall) : new THREE.CircleGeometry(0.2, 10),
            new THREE.MeshBasicMaterial({ map: map || null, color: map ? 0xffffff : 0xef385b, side: THREE.DoubleSide, alphaTest: 0.42, toneMapped: false }),
            MOST,
        )
        mesh.frustumCulled = false
        mesh.count = 0
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        scene.add(mesh)
        return [name, mesh]
    }))
    const drops = Array.from({ length: MOST }, () => [
        (r() - 0.5) * 9.4, r() * 0.42, 1.5 + r() * 2.1, r() * TAU, 0.8 + r() * 0.45,
    ])
    let poured = null,
        falling = []
    function mixOf(gave) {
        const names = Object.keys(kinds).filter(k => gave[k] > 0),
            all = names.reduce((a, k) => a + gave[k], 0),
            count = Math.min(MOST, Math.max(40, all)),
            used = Object.fromEntries(names.map(k => [k, 0]))
        // Always take the kind that is furthest behind its share, so the mix is even all the way through.
        return Array.from({ length: all ? count : 0 }, (_, i) => {
            const k = names.reduce((a, b) => ((gave[b] / all) * (i + 1) - used[b] > (gave[a] / all) * (i + 1) - used[a] ? b : a))
            used[k]++
            return k
        })
    }
    const o = new THREE.Object3D()
    const thal = m.art.model('thaal', 2.1)
    if (!m.art.maps.thaal) {
        const dish = new Kit()
        dish.add(m.gold, rod(1.25, 1.12, 0.15, 36), '#ffce60')
        for (let i = 0; i < 6; i++)
            dish.add(m.matte, ball(0.24, 12), '#ffab32', 0.6 * Math.cos(i), 0.2, 0.6 * Math.sin(i))
        thal.add(dish.build())
    }
    scene.add(thal)

    const sabha = assembly(m.art)
    scene.add(sabha.group)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 900)
    return {
        scene,
        camera,
        rider: null,
        update(s) {
            // Switch on the darshan tap, independently of camera easing and reduced motion.
            welcome.visible = Boolean(s.welcoming && welcome.children.length)
            seatedMaharaj.visible = !welcome.visible
            sabha.update(s)
            speak(devis, s.lang)
            const tan = Math.tan((camera.fov * Math.PI) / 360)
            const arrival = ease(s.arrival ?? 1)
            const wide = ease(s.wide)
            const distance = Math.max(11.2 / (2 * tan * camera.aspect), (s.side ? 12.2 : 16.8) / (2 * tan))
            const d = distance * (1 + wide * 0.38 + (1 - arrival) * 0.55)
            const elevation = mix(0.025, 0.24, wide) + (1 - arrival) * 0.21
            // A small arc on arrival reveals the side rails, settling head-on for seva.
            const arc = s.move * (0.18 * (1 - arrival) + 0.062 * wide * Math.sin(s.T * 0.28))
            camera.position.set(d * Math.sin(arc), 5.4 + d * elevation, d * Math.cos(arc))
            camera.lookAt(0, 5.4, 0)
            // Keep the halo aligned with the throne as the camera descends.
            for (const light of [halo, rays]) {
                const z = light.position.z
                light.position.set(z * Math.tan(arc), 5.4 + z * elevation / Math.cos(arc), z)
            }
            motes.rotation.z = s.T * 0.023 * s.move
            motes.scale.setScalar(0.8 + 0.2 * arrival)
            motes.material.opacity = 0.92 - 0.25 * arrival
            heaven.position.copy(camera.position)
            heaven.userData.stars.time.value = s.T
            heaven.userData.stars.dim.value = 0.7
            rays.material.uniforms.time.value = s.T * s.move
            halo.scale.setScalar(1 + (1 - arrival) * 0.86 + Math.sin(s.T * 0.9) * 0.025 * s.move)
            const k = s.sevaT
            if (poured !== s.shower) {
                poured = s.shower
                falling = poured ? mixOf(poured) : []
            }
            const next = Object.fromEntries(Object.keys(kinds).map(name => [name, 0]))
            falling.forEach((name, i) => {
                const [x, start, z, a, scale] = drops[i],
                    f = s.move ? clamp((s.showerT - start) / 0.55) : 1,
                    flutter = Math.sin(f * 10 + a) * (1 - ease(f))
                // They stay at Maharaj's feet after they land.
                o.position.set(x + flutter * 0.6, mix(12, (z < 1.65 ? 0.72 : 0.34) + (i % 7) * 0.012, f * (0.6 + f * 0.4)), z)
                o.rotation.set(-1.05 + flutter * 1.5, flutter * 0.8, a + f * 5)
                o.scale.setScalar(f > 0 ? scale : 0)
                o.updateMatrix()
                kinds[name].setMatrixAt(next[name]++, o.matrix)
            })
            for (const [name, mesh] of Object.entries(kinds)) {
                mesh.count = next[name]
                mesh.visible = next[name] > 0
                mesh.instanceMatrix.needsUpdate = true
            }
            thal.visible = s.seva === 'thal'
            const e = s.move ? ease(clamp(k * 2.2)) : 1
            // Bring the thal in above the silver platform and in front of its rim, so nothing hides it.
            thal.position.set(0, mix(2.9, 1.05, e), mix(9.4, 5.6, e))
            thal.scale.setScalar(mix(0.3, 1, e))
            thal.rotation.x = m.art.maps.thaal ? 0 : 0.24
            // Low and a little inside, so the ride never hides a name beside the throne.
            const tuck = devis.length && !thal.visible
            // The thal fills the middle, so the ride steps away while it is offered.
            this.rider.visible = !(devis.length && thal.visible)
            this.rider.position.set(tuck ? -1.9 : thal.visible || welcome.visible ? -3.8 : -2.9, (tuck ? 0.4 : 0.95) + Math.sin(s.T * 2) * 0.06 * s.move, 4.2)
            this.rider.rotation.y = 1.2
            this.rider.scale.setScalar(0.85)
        },
    }
}
