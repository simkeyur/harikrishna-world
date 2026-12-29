// The 3D world of Akshar Udaan. lok.js decides what happens; this file only draws it.
import { loadArt, brahmaPortrait } from './art.js?v=188'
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
    noise,
    box,
    ball,
    lathe,
    materials,
    glow,
    cloudBank,
    mandir,
    palace,
    airavat,
    pavilion,
    island,
    mountain,
    tree,
    lotus,
    child,
    devotee,
    cow,
    brahma,
    mayurViman,
    garud,
    rath,
    reshape,
} from './kit.js?v=188'
import { pictures, sky, sun, dust, earthMaps, earth } from './space.js?v=188'
import { createWay, createThrone } from './dham.js?v=188'
import { createDhams } from './darshan.js?v=188'
import { createBeyond } from './beyond.js?v=188'

const GAP = 34 // height between two loks

// Light that metal and gems reflect: dark space with a few warm and cool lamps.
function reflections(renderer) {
    const room = new THREE.Scene(),
        lamp = (color, power, w, h, x, y, z) => {
            const p = new THREE.Mesh(
                new THREE.PlaneGeometry(w, h),
                new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
            )
            p.position.set(x, y, z)
            p.lookAt(0, 0, 0)
            room.add(p)
        }
    room.add(
        new THREE.Mesh(
            new THREE.SphereGeometry(30, 32, 16),
            new THREE.ShaderMaterial({
                side: THREE.BackSide,
                vertexShader:
                    'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                fragmentShader:
                    'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.3,.17,.08),vec3(.16,.2,.38),smoothstep(-.5,.7,h)),1.);}',
            }),
        ),
    )
    lamp('#fff0d0', 9, 9, 6, -10, 12, 8)
    lamp('#ffd08a', 4, 5, 14, 14, 3, 4)
    lamp('#a8c4ff', 2.6, 12, 4, 0, 6, -15)
    lamp('#ffffff', 5, 3, 12, -15, 0, -3)
    lamp('#ffb060', 2, 18, 5, 0, -12, 6)
    const gen = new THREE.PMREMGenerator(renderer),
        map = gen.fromScene(room, 0.03).texture
    gen.dispose()
    return map
}

// climb: the height of each stop in loks, from lok.js. Golok stands higher than its number, above the realms before it.
export async function createWorld(canvas, murti, climb) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.autoClear = false
    const loader = new THREE.TextureLoader()
    const [maps, photo, art] = await Promise.all([earthMaps(), loader.loadAsync(murti), loadArt(loader)])
    photo.colorSpace = THREE.SRGBColorSpace
    photo.anisotropy = 8
    const m = materials(),
        pics = pictures(renderer),
        shine = reflections(renderer)

    m.art = art
    const { maps: textures, model } = art
    /* ---------- the loks, one above another ---------- */
    const scene = new THREE.Scene(),
        space = sky(pics),
        camera = new THREE.PerspectiveCamera(35, 1, 0.5, 900)
    scene.environment = shine
    scene.environmentIntensity = 0.45
    scene.add(space, dust(m, GAP * 9))
    const key = new THREE.DirectionalLight('#fff1da', 3)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 })
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.05
    const fill = new THREE.HemisphereLight('#9db6ff', '#4a2f4a', 0.75)
    scene.add(key, key.target, fill)
    const TOP = climb.high(8),
        EXTRA = TOP - 8
    const stage = (i, z = 0, x = 0) => {
        const g = new THREE.Group()
        g.position.set(x, i * GAP, z)
        scene.add(g)
        return g
    }
    const put = (g, thing, x, y, z, s = 1, turn = 0) => {
        thing.position.set(x, y, z)
        thing.scale.multiplyScalar(s)
        thing.rotation.y = turn
        g.add(thing)
        return thing
    }

    const globe = earth(maps, pics, 4.7)
    stage(0).add(globe)
    // A small golden light marks home, in Gujarat.
    const home = new THREE.Group(),
        lon = ((72.5 + 180) / 360) * TAU,
        lat = (22.5 / 180) * Math.PI
    home.position.set(-Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)).multiplyScalar(4.74)
    home.add(
        new THREE.Mesh(ball(0.05, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false })),
        glow(m, '#ffb52e', 0.75, 0.9),
    )
    globe.userData.globe.add(home)
    const sol = sun(m)
    scene.add(sol)

    // Bhuvarlok: thin clouds and a moon with craters
    const bhuvar = stage(1, -7, 4)
    put(bhuvar, cloudBank(m, 12, 13, 5, '#8fa6d8', 3), -4, -2, 0)
    const moon = new Kit()
        .add(
            m.matte,
            reshape(new THREE.IcosahedronGeometry(2.1, 24), v => {
                let d = 1 + noise(v.x * 1.6, v.y * 1.6, v.z * 1.6) * 0.03
                const q = random(12)
                for (let i = 0; i < 26; i++) {
                    const a = q() * TAU,
                        u = q() * 2 - 1,
                        w = Math.sqrt(1 - u * u),
                        size = 0.09 + q() * 0.22
                    const far =
                        Math.acos(clamp((v.x * Math.cos(a) * w + v.y * u + v.z * Math.sin(a) * w) / v.length(), -1, 1)) / size
                    if (far < 1.25) d += far < 1 ? (far * far - 0.8) * 0.045 * size * 4 : (1.25 - far) * 0.03
                }
                v.multiplyScalar(d)
            }),
            '#cfcabf',
            0,
            0,
            0,
            { tint: (c, v) => c.multiplyScalar(0.55 + noise(v.x * 1.3 + 5, v.y * 1.3, v.z * 1.3) * 0.6) },
        )
        .build()
    for (const side of [-1, 1])
        put(bhuvar, model('cloud', 3.6, 8, side < 0), -4 + side * 5, -3.1, side * 2)
    put(bhuvar, moon, 2.5, 3.2, -3)

    // Swarglok: Amaravati, Indra's golden city, with Airavat and the wish trees of Nandan garden
    const swarg = stage(2)
    put(swarg, island(m, 5.6, '#5b9a45', 2), 0, -2.6, 0)
    const city = textures.palace ? model('palace', 5.6) : palace(m)
    put(swarg, city, 0, -2.15, -0.7, 1.05)
    const elephant = textures.airavat ? model('airavat', 2.35) : airavat(m)
    put(swarg, elephant, 0.9, -2.12, 2.5, textures.airavat ? 1 : 0.62, -0.12)
    ;[
        [-3.5, -1.2, 0.95],
        [3.5, -1.2, 0.95],
        [-2.6, 1.9, 0.62],
        [2.7, 1.9, 0.62],
    ].forEach(([x, z, s]) => put(swarg, pavilion(m, '#ffe2b0'), x, -2.1, z, s))
    const wish = tree(m, { leaf: '#4c9a3a', fruit: '#ffd23c', seed: 4 }),
        pink = tree(m, { leaf: '#e889ae', fruit: '#fff', seed: 6 })
    swarg.add(
        many(wish, [
            [-4.4, -2.1, 0.5, 0.72, 0],
            [4.5, -2.1, 0.7, 0.68, 2],
            [-1.7, -2.1, 2.9, 0.42, 1],
        ]),
        many(pink, [
            [-3.8, -2.1, 1.6, 0.55, 1],
            [3.7, -2.1, 1.8, 0.52, 3],
            [-0.9, -2.1, 3.3, 0.36, 2],
        ]),
    )
    const swargClouds = put(swarg, cloudBank(m, 8.5, 34, 4.6, '#ffe9d2', 8), 0, -4.4, 0)
    put(swarg, glow(m, '#ffb65c', 26, 0.3), 0, 1, -7)
    const lampS = new THREE.PointLight('#ffb35a', 40, 16, 1.7)
    lampS.position.set(0, 0.4, 4)
    swarg.add(lampS)

    // Maharlok: home of Aryama and the ancestors. Janlok and Taplok: forest homes of the rishis
    const hut = () => {
        const k = new Kit()
        k.add(
            m.matte,
            lathe(
                [
                    [1, 0],
                    [1, 0.9],
                    [0.96, 0.95],
                ],
                28,
            ),
            '#c99a66',
            0,
            0,
            0,
            { tint: (c, v) => c.multiplyScalar(0.7 + noise(v.x * 6, v.y * 14, v.z * 6) * 0.5) },
        )
        k.add(
            m.matte,
            lathe(
                [
                    [1.5, 0],
                    [1.05, 0.45],
                    [0.5, 1.05],
                    [0.06, 1.5],
                    [0, 1.55],
                ],
                40,
            ),
            '#b58a4a',
            0,
            0.75,
            0,
            { tint: (c, v) => c.multiplyScalar(0.55 + noise(Math.atan2(v.x, v.z) * 22, v.y * 2, 1) * 0.75) },
        )
        k.add(m.glow, box(0.5, 0.75, 0.05), '#ffbf66', 0, 0.38, 0.99)
        return k.build()
    }
    const upper = [3, 4, 5].map((i, n) => {
        const g = stage(i, -7, n % 2 ? -4.4 : 4.4)
        put(g, island(m, 4.6, ['#4e8f52', '#3f8540', '#5a8a55'][n], 5 + n), 0, -2, 0)
        if (n) {
            put(g, model('rishi', 2.1), n === 1 ? 0.7 : -0.4, -1.56, 2.35)
            put(g, model('flowers', 0.85), -2.1, -1.6, 2.4)
            put(g, textures.hut ? model('hut', 2.6) : hut(), -1.3, -1.6, 0.3, 1.15, 0.3)
            put(g, textures.hut ? model('hut', 2.6, undefined, true) : hut(), 1.9, -1.6, -1.3, 0.85, -0.4)
            g.add(
                many(wish, [
                    [-3, -1.6, -0.8, 0.95, n],
                    [3.2, -1.6, 0.9, 0.7, n + 2],
                    [0.4, -1.6, -2.4, 1, n + 1],
                ]),
            )
        } else {
            put(g, model('tree', 3.4), -2.4, -1.6, 1.2)
            put(g, palace(m, { stone: '#e9e4ff', towers: false }), 0, -1.6, -0.3, 0.72)
            g.add(
                many(pink, [
                    [-3, -1.6, 0.6, 0.7, 1],
                    [3, -1.6, 0.6, 0.7, 3],
                ]),
            )
        }
        put(g, cloudBank(m, 7, 14, 4, ['#d9c8ff', '#c8d4ff', '#c4c8f5'][n], 20 + n), 0, -4.4, 0)
        return g
    })

    // Satyalok: Brahma on his lotus
    const satya = stage(6)
    put(satya, lotus(m, 4.4, '#ff4a8c', '#ffdbe8', 2), 0, -3.4, 0)
    const { body, lids } = textures.brahma ? brahmaPortrait(art) : brahma(m)
    put(satya, body, 0, -2.75, 0.2, 2.05)
    put(satya, glow(m, '#ffa040', 24, 0.4), 0, 1.2, -5)
    put(satya, glow(m, '#fff0c8', 11, 0.35), 0, 1.6, -4)
    // The stem of Brahma's lotus goes down out of sight. He walked it for a hundred years without reaching the end.
    const DEEP = 31,
        stemLine = new THREE.CatmullRomCurve3(
            Array.from({ length: 12 }, (_, i) => new THREE.Vector3(Math.sin(i * 0.95) * 0.1 * i, (-DEEP * i) / 11, Math.cos(i * 0.8) * 0.3 - 0.3)),
        )
    const stem = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 } },
        vertexShader:
            'varying vec2 q;varying float face;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);face=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
        fragmentShader: `uniform float time;varying vec2 q;varying float face;void main(){
            float ridge=.5+.5*cos(q.y*50.265),pulse=pow(.5+.5*sin(q.x*42.+time*1.6),8.);
            vec3 c=mix(vec3(.02,.13,.06),vec3(.2,.52,.16),face*(.55+.45*ridge));
            c+=vec3(1.,.78,.32)*(pulse*.55+pow(1.-face,3.)*.5);
            gl_FragColor=vec4(c,1.-smoothstep(.45,1.,q.x));
            #include <colorspace_fragment>
        }`,
    })
    put(satya, new THREE.Mesh(new THREE.TubeGeometry(stemLine, 90, 0.42, 14), stem), 0, -3.05, 0)
    const lampB = new THREE.PointLight('#ffd9a0', 70, 20, 1.6)
    lampB.position.set(-2.5, 2.5, 6)
    satya.add(lampB)

    const beyond = createBeyond(m, art, GAP, climb)
    scene.add(beyond.group)
    const dhams = createDhams(m, model, GAP, climb)
    scene.add(dhams.group)
    const higher = dust(m, GAP * 13)
    higher.position.y = 9 * GAP
    scene.add(higher)

    // Viraja: a river of light and gems that circles Golok like a moat
    const golok = stage(TOP)
    const river = put(golok, new THREE.Group(), 0, -4.6, 0, 0.85)
    const flow = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { time: { value: 0 } },
        vertexShader:
            'varying vec2 p;varying vec3 w;void main(){p=position.xy;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
        // The current runs around the ring. q.x counts turns and every noise repeats after a whole turn, so no seam shows.
        fragmentShader: `uniform float time;varying vec2 p;varying vec3 w;
            float hash(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
            float noise(float x,float y,float n){
                vec2 i=floor(vec2(x,y)),f=fract(vec2(x,y));f=f*f*(3.-2.*f);
                float a=mod(i.x,n),b=mod(i.x+1.,n);
                return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);}
            float height(vec2 q){
                float bend=sin(q.x*37.699+time*.35)*.45;
                return noise(q.x*48.-time*.5,q.y*1.5+bend,48.)+noise(q.x*110.-time*1.7,q.y*3.1-bend,110.)*.42+noise(q.x*210.-time*3.7,q.y*5.6,210.)*.17;}
            void main(){
                float r=length(p);vec2 q=vec2(atan(p.y,p.x)/6.2831853,r);
                float h=height(q),e=.05;
                float along=(height(q+vec2(e/(6.2831853*r),0.))-h)/e,across=(height(q+vec2(0.,e))-h)/e;
                vec3 out_=vec3(p.x,0.,-p.y)/r,run=vec3(-p.y,0.,-p.x)/r;
                vec3 N=normalize(vec3(0.,1.,0.)-(run*along*1.3+out_*across*.8)*.17),V=normalize(cameraPosition-w);
                float glance=pow(1.-max(dot(N,V),0.),3.);
                vec3 R=reflect(-V,N);
                // Deep blue in the middle, turquoise in the shallows by the banks.
                float edge=min(r-8.6,13.4-r),shallow=1.-smoothstep(0.,1.5,edge);
                vec3 c=mix(vec3(.004,.07,.24),vec3(.01,.3,.42),shallow*.75+h*.22);
                c+=mix(vec3(.03,.3,.62),vec3(.95,.62,.34),smoothstep(.55,1.05,R.y*.5-R.z*.6)*.6)*(glance*.62+.04);
                // Long silk threads of light carried by the current.
                float silk=noise(q.x*20.-time*.42,q.y*3.2+h*.9,20.);
                silk=pow(1.-abs(silk*2.-1.),7.);
                c+=vec3(.22,.78,.95)*silk*.5;
                // Sunlight and small stars on the crests.
                c+=vec3(1.,.86,.6)*pow(max(dot(R,normalize(vec3(-.25,.55,-.7))),0.),70.)*.8;
                float star=noise(q.x*420.-time*3.2,r*9.,420.);
                c+=vec3(1.,.96,.85)*smoothstep(.93,1.,star)*(.5+.5*sin(time*4.+hash(floor(vec2(q.x*420.,r*9.)))*40.))*.8;
                // Foam breathes against the gem banks.
                float lap=.2+.13*sin(time*1.1+q.x*113.097)+h*.18;
                c+=vec3(.75,.95,1.)*(1.-smoothstep(lap*.4,lap+.12,edge))*(.3+.5*noise(q.x*190.-time*1.4,r*8.,190.));
                gl_FragColor=vec4(pow(c/(c*.35+.82),vec3(1./2.2)),1.);}`,
    })
    const stream = new THREE.Mesh(new THREE.RingGeometry(8.6, 13.4, 128, 4), flow)
    stream.rotation.x = -Math.PI / 2
    river.add(stream)
    const banks = new Kit(),
        stones = [],
        rr = random(8)
    for (const rad of [8.45, 13.6])
        banks.add(m.gold, new THREE.TorusGeometry(rad, 0.2, 10, 128), '#ffc552', 0, 0.05, 0, { rx: Math.PI / 2 })
    river.add(banks.build())
    for (const [rad, n] of [
        [8.4, 110],
        [13.65, 170],
    ])
        for (let i = 0; i < n; i++)
            stones.push([
                Math.cos((i / n) * TAU) * rad,
                0.26 + rr() * 0.1,
                Math.sin((i / n) * TAU) * rad,
                0.15 + rr() * 0.13,
                GEMS[i % 5],
            ])
    river.add(
        beads(new THREE.OctahedronGeometry(1), m.gem, stones),
    )
    // Lotuses drift around Golok at the speed of the current.
    const drift = many(
        lotus(m, 0.8),
        Array.from({ length: 16 }, (_, i) => [
            Math.cos(i * 0.39 + 0.2) * (9.6 + (i % 3) * 1.3),
            0.02,
            Math.sin(i * 0.39 + 0.2) * (9.6 + (i % 3) * 1.3),
            0.7 + (i % 3) * 0.2,
            i,
        ]),
    )
    river.add(drift)
    for (const side of [-1, 1]) put(river, model('lotus', 1.05), side * 3.8, 0.08, 8.4)
    const herd = textures.cow ? model('cow', 2.2) : cow(m)
    ;[
        [-6.2, -5.4, 0.5],
        [5.8, -5.6, 2.7],
    ].forEach(([x, z, turn]) => put(river, herd.clone(), x, 0.1, z, 1, textures.cow ? (x > 0 ? Math.PI : 0) : turn))

    // Golok: a shining land with golden peaks and a radiant mandir
    if (textures.golok) {
        // The distant peaks, mandir and lotus share one silhouette. Separate
        // foreground layers give parallax as the camera approaches the stairs.
        put(golok, model('golok', 10.7, 13), 0, -5.5, 0)
        for (const side of [-1, 1]) {
            put(golok, model('cloud', 2.5, 6.5, side > 0), side * 5.2, -3.8, -2.4)
            put(golok, model('flowers', 0.72, undefined, side > 0), side * 3.76, -0.84, 1.38)
            put(golok, herd.clone(), side * 2.36, -0.85, 1.12, 0.57, side > 0 ? Math.PI : 0)
        }
    } else {
        put(golok, island(m, 6.1, '#4f9a3c', 9, 0.6), 0, -2.8, 0)
        ;[
            [-4.4, -2.4, 1.7, 3.9],
            [-2.7, -3.6, 2, 5.4],
            [0, -4.4, 2.3, 5],
            [2.7, -3.7, 2, 5.6],
            [4.5, -2.5, 1.7, 4.1],
        ].forEach(([x, z, w, h], i) => put(golok, mountain(m, w, h, i * 2.3 + 40), x, -2.7, z))
        put(golok, textures.mandir ? model('mandir', 6.8) : mandir(m, { stone: '#fff6e0', spires: 5 }), 0, -2.35, -0.2, 0.86)
        golok.add(
            many(wish, [
                [-4, -2.35, 0.6, 0.72, 0],
                [4.1, -2.35, 0.7, 0.72, 2],
                [-2.9, -2.35, -0.6, 0.6, 4],
                [3, -2.35, -0.6, 0.6, 1],
            ]),
            many(pink, [
                [-3, -2.35, 2.2, 0.5, 1],
                [4.4, -2.35, 1.9, 0.44, 2],
            ]),
        )
        for (const side of [-1, 1]) {
            put(golok, model('tree', 3.5, undefined, side < 0), side * 3.55, -2.32, 1.5)
            put(golok, model('flowers', 0.84, undefined, side > 0), side * 3.15, -2.32, 3.6)
        }
        put(golok, herd.clone(), -1.9, -2.35, 2.7, 0.62, -0.4)
        put(golok, herd.clone(), 2.2, -2.35, 2.9, 0.62, 3.5)
    }
    // The upright temple artwork needs a continuous surface beneath it from above.
    put(golok, island(m, 7.15, '#598f59', 12, 0.45), 0, -4.72, 0)
    const petals = put(golok, lotus(m, 7.05, '#ec5086', '#fff1dc', 2), 0, -4.48, 0)
    petals.scale.y = 0.46
    put(golok, glow(m, '#ff7f22', 50, 0.3), 0, 0, -12)
    put(golok, glow(m, '#ffb44a', 26, 0.45), 0, 0.6, -8)
    put(golok, glow(m, '#fff0c0', 13, 0.5), 0, 1.4, -3)
    const lampG = new THREE.PointLight('#ffe0a8', 110, 24, 1.6)
    lampG.position.set(0, 2.2, 6)
    golok.add(lampG)

    // A soft corona around the spires and drifting points above the meadow.
    const dawn = put(golok, glow(m, '#ffdfa4', 14, 0.74), 0, 3.1, -2.2)
    const glitter = [], rand = random(108)
    for (let i = 0; i < 125; i++) {
        const x = (rand() - 0.5) * 17
        glitter.push(x, -3 + rand() * 8, Math.abs(x) < 3 ? -1 : rand() * 2)
    }
    const shimmer = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(glitter, 3)),
        new THREE.PointsMaterial({
            map: m.glowMap, color: '#ffdf87', size: 0.26, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
        }),
    )
    golok.add(shimmer)

    /* ---------- rider, flowers and feathers, clouds, sparkles ---------- */
    const rider = new THREE.Group()
    const rides = { garud: garud(m), rath: rath(m), viman: mayurViman(m) }
    for (const ride of Object.values(rides)) rider.add(ride.model)
    const portraits = textures.child && textures.back
    const kid = put(rider, portraits ? model('child', 1.42) : child(m), 0, 0, 0, 0.92)
    const back = portraits && put(rider, model('back', 1.42), 0, 0, 0, 0.92)
    // flat: seen from behind, so tails lie down. glance: how far the child turns to face the camera.
    const fly = (s, flat, glance) => {
        for (const name in rides) rides[name].model.visible = name === s.ride
        const { seat, move } = rides[s.ride]
        kid.position.set(...seat)
        if (portraits) {
            kid.scale.setScalar(s.ride === 'rath' ? 0.77 : 0.92)
            kid.visible = !flat
            back.visible = flat
            back.position.copy(kid.position)
            back.rotation.y = Math.PI
            kid.rotation.y = -rider.rotation.y * 0.85
        } else kid.rotation.y = glance
        move(s.T * s.move, Math.sin(s.T * (s.mode === 'climb' ? 5 : 2.6)) * s.move, flat)
    }
    const aura = put(rider, glow(m, '#ffb458', 4.6, 0.3), 0, 0.5, -0.7)
    const lampR = new THREE.PointLight('#ffd9a0', 7, 7, 1.7)
    lampR.position.set(-0.7, 1.7, 1.7)
    rider.add(lampR)
    // Flowers and peacock feathers to collect, centered, each with a soft light so it shows against dark space.
    const gifts = {}
    for (const [name, height, light] of [['lotus', 1.15, '#ff9ac4'], ['hibiscus', 1.2, '#ff8a9c'], ['yellow-flower', 1.1, '#ffd45a'], ['feather', 2, '#5fd0c0']]) {
        const g = (gifts[name] = new THREE.Group())
        put(g, glow(m, light, height * 1.9, 0.3), 0, 0, -0.1)
        put(g, textures[name] ? model(name, height) : lotus(m, 0.6), 0, textures[name] ? -height / 2 : 0, 0)
    }
    const things = new Map()
    const spark = new Float32Array(360).fill(-9999),
        speed = Array.from({ length: 120 }, () => new THREE.Vector3()),
        life = new Float32Array(120)
    const sparks = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spark, 3)),
        new THREE.PointsMaterial({
            map: m.glowMap,
            color: '#ffd67a',
            size: 0.85,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        }),
    )
    sparks.frustumCulled = false
    let next = 0

    const way = createWay(m, pics),
        throne = createThrone(m, pics, photo)
    for (const place of [way, throne]) {
        place.scene.environment = shine
        place.scene.environmentIntensity = 0.75
        place.rider = rider
    }

    /* ---------- round window that shows Earth from the higher loks ---------- */
    const flat = new THREE.Scene(),
        lens = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10)
    const view = new THREE.WebGLRenderTarget(320, 320, { samples: 4 }),
        little = new THREE.Scene(),
        eye = new THREE.PerspectiveCamera(32, 1, 0.1, 900)
    const small = earth(maps, pics, 1, 64),
        smallSky = sky(pics)
    small.userData.uniforms.seasons.value = 1
    little.add(smallSky, small)
    eye.position.z = 4.5
    const pane = new THREE.Mesh(
        new THREE.CircleGeometry(1, 64),
        new THREE.MeshBasicMaterial({ map: view.texture, toneMapped: false, depthTest: false }),
    )
    pane.material.onBeforeCompile = s => {
        s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', '')
    }
    const rim = new THREE.Mesh(
        new THREE.RingGeometry(0.97, 1.09, 64),
        new THREE.MeshBasicMaterial({ color: '#ffc552', toneMapped: false, depthTest: false }),
    )
    flat.add(pane, rim)

    let W = 1,
        H = 1,
        ratio = 1,
        slow = 0,
        settled = 0
    const seen = new THREE.Vector3(),
        light = new THREE.Vector3()
    function resize(w, h) {
        W = w
        H = h
        ratio = Math.min(devicePixelRatio || 1, 2)
        renderer.setPixelRatio(ratio)
        renderer.setSize(W, H, false)
        for (const c of [camera, way.camera, throne.camera]) c.aspect = W / H
        Object.assign(lens, { right: W, top: H })
        lens.updateProjectionMatrix()
    }
    // Move the middle of the picture away from the card of words.
    function aim(c, x, y) {
        c.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H)
    }
    // Slower phones get a slightly softer picture instead of a jerky one.
    function pace(dt) {
        if (++settled < 90) return
        slow = mix(slow, dt, 0.04)
        if (slow > 1 / 38 && ratio > 1) {
            ratio = Math.max(1, ratio - 0.25)
            renderer.setPixelRatio(ratio)
            settled = 0
            slow = 0
        }
    }
    // Half the width, in world units, that the ride can move across while climbing.
    const lane = () => Math.min(5.6, (camera.position.z - 6) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * 0.72)

    function burst(n, x, y, z) {
        for (let i = 0; i < n; i++) {
            next = (next + 1) % 120
            life[next] = 0.9
            spark.set([x, y, z], next * 3)
            speed[next].randomDirection().multiplyScalar(2 + Math.random() * 3.5)
        }
    }
    function drawSparks(dt, into) {
        into.add(sparks)
        for (let i = 0; i < 120; i++) {
            if (life[i] <= 0) continue
            life[i] -= dt
            for (let a = 0; a < 3; a++) spark[i * 3 + a] = life[i] > 0 ? spark[i * 3 + a] + speed[i].getComponent(a) * dt : -9999
        }
        sparks.geometry.attributes.position.needsUpdate = true
    }
    // Positive Z is toward the camera. Clear the near edge of the globe
    // and the island, including room for the tail of a banking ride.
    function clearance(y) {
        const distance = Math.min(Math.abs(y), Math.abs(y - 2 * GAP))
        return mix(3.2, 8.6, ease(clamp((16 - distance) / 7)))
    }
    function drawItems(s, lift, depth, width) {
        for (const [o, thing] of things)
            if (!s.items.includes(o) || (o.hit && o.k === 'gift')) {
                scene.remove(thing)
                things.delete(o)
            }
        for (const o of s.items) {
            if (o.hit && o.k === 'gift') continue
            let thing = things.get(o)
            if (!thing) {
                thing = o.k === 'gift' ? gifts[o.pic].clone() : cloudBank(m, 1.1, 7, 2.1, '#dfe6ff', Math.round(o.l * 1000) + 3)
                things.set(o, thing)
                scene.add(thing)
            }
            thing.position.set(o.x * width, o.l * GAP + lift + Math.sin(s.T * 1.6 + o.l * 9) * 0.12 * s.move, clearance(o.l * GAP) + depth)
            // They are flat pictures, so they sway instead of turning edge-on.
            if (o.k === 'gift') thing.rotation.z = Math.sin(s.T * 1.3 + o.l * 7) * 0.2 * s.move
        }
    }

    const skies = []
    for (const top of [scene, way.scene, throne.scene]) top.traverse(o => o.userData.stars && skies.push(o.userData.stars))
    let shown = 0.25
    const goal = new THREE.Vector3()
    function drawLoks(s, dt) {
        // Turn smoothly towards the asked time of day, the short way round.
        const gap = ((((s.day - shown) % 1) + 1.5) % 1) - 0.5
        shown += gap * (1 - Math.exp(-dt * 7))
        // near: the height counted down from Golok, so its approach is the same wherever it stands.
        const h = climb.high(s.alt),
            near = h - EXTRA
        const y = h * GAP,
            tan = Math.tan((camera.fov * Math.PI) / 360)
        // Rise above Viraja for a view of both banks, then descend toward the mandir.
        const reveal = ease(clamp((near - 6.45) / 0.64))
        const approach = ease(clamp((near - 7.38) / 0.62))
        const full = Math.max(13.4 / camera.aspect, s.side ? 15 : 22)
        const panorama = Math.max(26 / camera.aspect, 30)
        const close = Math.max(14.4 / (camera.aspect * (s.side ? 0.53 : 1)), s.side ? 15 : 17.5)
        const zoom = ease(clamp(s.zk * 2))
        const d = mix(mix(full, panorama, reveal), close, approach) / (2 * tan) * (1 - zoom * 0.72)
        const focusY = mix(y, TOP * GAP - 2.8, reveal) + 2.8 * approach
        const pitch = mix(s.mode === 'climb' ? 0.02 : 0.085, mix(0.69, 0.22, approach), reveal)
        dawn.material.opacity = 0.58 + 0.15 * Math.sin(s.T * 1.4) * s.move
        shimmer.position.y = Math.sin(s.T * 0.62) * 0.42 * s.move
        shimmer.material.opacity = 0.74 + Math.sin(s.T * 2.1) * 0.23 * s.move
        const sway = Math.sin(s.T * 0.17) * s.move
        camera.position.set(sway * d * 0.07, focusY + d * Math.sin(pitch) + Math.sin(s.T * 0.23) * 0.3 * s.move, d * Math.cos(pitch))
        seen.set(0, focusY - zoom * 0.6, 0)
        // Orbit the current lok while looking to either side, keeping the ride in view.
        const peek = (s.look || 0) * 0.27
        camera.position.x += d * Math.cos(pitch) * Math.sin(peek)
        camera.position.z *= Math.cos(peek)
        camera.lookAt(seen)
        camera.rotateZ(-s.lx * 0.025 * (s.mode === 'climb'))
        const center = s.side ? 0.52 : 0.39
        aim(camera, mix(s.cx, W / 2, s.mode === 'climb'), mix(s.cy, mix(H * 0.48, center * H, approach), reveal))

        space.position.copy(camera.position)
        space.rotation.set(s.alt * 0.075, s.alt * 0.05, 0)
        const heavenly = clamp((near - 6.8) / 1.2)
        space.userData.dome.light.value = heavenly * 0.03
        space.userData.dome.toward.value.set(0, 0, -1)
        space.userData.stars.time.value = s.T * s.move
        space.userData.stars.dim.value = 1

        // At Earth the globe turns under a still sun. In Swarglok the sun itself circles the palace.
        const atSwarg = clamp(1 - Math.abs(s.alt - 2) * 1.4),
            a = Math.PI - shown * TAU
        if (s.alt < 1) light.set(-0.85, 0.4, 0.42)
        else light.set(mix(-0.62, Math.cos(a) * 0.95, atSwarg), mix(0.62, Math.sin(a), atSwarg), mix(0.6, 0.42, atSwarg))
        light.normalize()
        const up = mix(1, clamp(light.y * 2.4 + 0.25), atSwarg)
        key.position.copy(seen).addScaledVector(light, 34)
        key.target.position.copy(seen)
        key.intensity = 2.7 * up * (1 - heavenly * 0.35)
        key.color.set('#ffb070').lerp(new THREE.Color('#fff3e0'), clamp(light.y * 1.6))
        fill.intensity = mix(0.75, 0.42 + up * 0.35, atSwarg)
        lampS.intensity = 26 + (1 - up) * 80
        if (textures.palace) city.children[0].material.color.setScalar(0.32 + 0.68 * up)
        if (textures.airavat) elephant.children[0].material.color.setScalar(0.45 + 0.55 * up)
        const showSun = Math.max(clamp(1 - s.alt * 1.3), atSwarg * clamp(light.y * 5 + 1.2))
        sol.visible = showSun > 0.01
        const reach = Math.min(d * tan * camera.aspect, 11)
        if (s.alt < 1) sol.position.set(-reach * 0.82, 8.6, -9)
        else sol.position.set(Math.cos(a) * reach * 0.95, 2 * GAP + Math.sin(a) * 8.6, -9)
        sol.children.forEach((c, i) => (c.material.opacity = [0.42, 0.9, 1][i] * showSun))

        globe.userData.turn(shown - 0.25)
        globe.userData.uniforms.sun.value.copy(light)
        globe.userData.uniforms.drift.value = s.T * 0.0009 * s.move
        moon.rotation.y = s.T * 0.03
        for (const c of swargClouds.children) c.position.y += Math.sin(s.T * 0.4 + c.userData.drift) * 0.0012 * s.move
        for (const g of [swarg, satya, golok, ...upper])
            g.position.y +=
                (Math.round(g.position.y / GAP) * GAP + Math.sin(s.T * 0.6 + g.id) * 0.12 * s.move - g.position.y) * 0.5
        for (const lid of lids) {
            if (textures.brahma) {
                lid.visible = s.blinkK > 0.01
                lid.scale.y = s.blinkK
            } else lid.rotation.x = mix(-0.62, 1.18, s.blinkK)
        }
        body.scale.y = 2.05 * (1 + Math.sin(s.T * 1.3) * 0.004 * s.move)
        flow.uniforms.time.value = stem.uniforms.time.value = s.T * s.move
        drift.rotation.y = s.T * s.move * 0.065
        drift.position.y = Math.sin(s.T * 0.9) * 0.03 * s.move
        for (let i = 0; i < 9; i++)
            for (const g of [bhuvar, swarg, ...upper, satya])
                if (Math.round(g.position.y / GAP) === i) g.visible = Math.abs(i - h) < 0.95

        golok.visible = near > 6.35

        // Bring a lok chosen from the dots into the center, then let it recede on departure.
        for (const [index, group, x] of [[1, bhuvar, 4], [3, upper[0], 4.4], [4, upper[1], -4.4], [5, upper[2], 4.4]]) {
            const focus = s.visiting === index ? 1 - ease(clamp(Math.abs(s.alt - index) / 0.45)) : 0
            group.position.x = x * (1 - focus)
            group.position.z = mix(-7, index === 1 ? 1.5 : -2, focus)
        }

        // Carry the ride and pickups over the outer bank, then across the water.
        const crossing = ease(clamp((near - 7.04) / 0.86))
        const riding = s.mode === 'climb'
        const riderY = riding ? s.riderL * GAP : y - 2.4
        const riderZ = riding ? clearance(riderY) : 5
        const flightY = mix(riderY, TOP * GAP - 1.4, reveal)
        const flightZ = mix(riderZ, mix(13.8, 5, crossing), reveal)
        // Even the outer steering lanes must land inside the circular bank.
        const width = mix(lane(), 3, crossing)
        drawItems(s, flightY - riderY, flightZ - riderZ, width)
        scene.add(rider)
        rider.visible = aura.visible = true
        lampR.intensity = 7
        rider.scale.setScalar(0.92 - 0.19 * approach)
        if (s.mode === 'climb') {
            goal.set(s.lx * width, flightY, flightZ)
            rider.rotation.set(-0.08, 0.8 + s.lean * 0.5, -s.lean * 0.3)
        } else if (s.choosing) {
            // Bring the ride close while the child chooses one.
            goal.set(camera.position.x * 0.6, y + d * 0.05 - 0.75, d * 0.6)
            rider.rotation.set(0, 0.92 + Math.sin(s.T * 0.7) * 0.22 * s.move, 0)
        } else {
            const x = -Math.min(reach * 0.54, s.alt < 1 ? 5.4 : 5)
            if (s.mode === 'fall') goal.set(0, flightY, flightZ)
            else goal.set(x, y + (s.low ? -s.low * GAP : s.alt < 1 ? -3.2 : -3) + Math.sin(s.T * 2) * 0.1 * s.move, 6.4)
            rider.rotation.set(0, 0.8, 0)
        }
        // The team extends to the right of the seat. Center the whole ride
        // in the picker and keep its nose in frame at the edge of a lane.
        if (s.ride === 'rath' && textures.carriage && textures.spokes && textures.horse) {
            if (s.choosing) goal.x -= 0.58
            if (s.mode === 'climb') goal.x -= 0.86
        }
        fly(s, false, -0.5)
        if (Math.abs(rider.position.y - goal.y) > 12) rider.position.copy(goal)
        else rider.position.lerp(goal, 1 - Math.exp(-dt * (s.mode === 'climb' ? 14 : 5)))
        // Interpolation and the fast trip home can skip part of the arc.
        // Apply the clearance to the actual rider position as well as the goal.
        rider.position.z = Math.max(rider.position.z, clearance(rider.position.y))
        dhams.update(s, h)
        beyond.update(s, h, riderY / GAP, ease(clamp((near - 6.42) / 0.3)), (H * ratio) / (2 * tan))
        drawSparks(dt, scene)
        renderer.render(scene, camera)
        return beyond.lineAt(camera)
    }
    function drawWindow(s) {
        const u = small.userData
        u.uniforms.season.value = ((s.seasons % 1) + 1) % 1
        u.turn(s.T * 0.12 * s.move + s.seasons * 1.4)
        u.uniforms.sun.value.set(-0.55, 0.3, 0.78).normalize()
        renderer.setRenderTarget(view)
        renderer.clear()
        renderer.render(little, eye)
        renderer.setRenderTarget(null)
        const { x, y, r } = s.window
        for (const o of [pane, rim]) {
            o.position.set(x, H - y, 0)
            o.scale.setScalar(r)
        }
        renderer.render(flat, lens)
    }
    function draw(s, dt) {
        pace(dt)
        for (const u of skies) u.ratio.value = ratio
        renderer.clear()
        let line = null
        if (s.zk < 0.5) line = drawLoks(s, dt)
        else {
            const place = s.inside === 'path' ? way : throne
            aim(place.camera, s.cx, s.inside === 'path' ? H * (s.side ? 0.42 : 0.36) : s.cy)
            place.scene.add(rider)
            aura.visible = s.inside !== 'path'
            lampR.intensity = 3
            rider.rotation.set(0, 0, 0)
            rider.visible = true
            place.update(s)
            fly(s, s.inside === 'path', s.inside === 'path' ? 0 : -0.35)
            drawSparks(dt, place.scene)
            renderer.render(place.scene, place.camera)
        }
        if (s.window) drawWindow(s)
        return line
    }
    // Where golden sparkles should appear for each part of the journey.
    function sparkle(n, s) {
        if (s.zk >= 0.5) {
            const c = s.inside === 'path' ? way.camera.position : { y: 5, z: 3 }
            return burst(n, 0, s.inside === 'path' ? 3 : 5, s.inside === 'path' ? c.z - 6 : 3)
        }
        if (s.mode === 'climb') burst(n, rider.position.x, rider.position.y + 0.8, rider.position.z + 0.4)
        else burst(n, 0, climb.high(s.alt) * GAP + 2, 5)
    }

    resize(canvas.clientWidth || 1, canvas.clientHeight || 1)
    // Prepare every scene now so nothing stutters on arrival.
    ;[
        [scene, camera],
        [way.scene, way.camera],
        [throne.scene, throne.camera],
    ].forEach(([a, b]) => renderer.compile(a, b))
    return {
        draw,
        resize,
        sparkle,
        dispose() {
            for (const top of [scene, way.scene, throne.scene, little, flat])
                top.traverse(o => {
                    o.geometry?.dispose()
                    for (const mat of [o.material].flat())
                        if (mat) {
                            for (const v of Object.values(mat)) if (v?.isTexture) v.dispose()
                            mat.dispose()
                        }
                })
            for (const tex of [...Object.values(pics), ...Object.values(textures), maps.map, maps.lights, photo, shine]) tex.dispose()
            view.dispose()
            renderer.dispose()
            renderer.forceContextLoss()
        },
    }
}
