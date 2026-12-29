// Three dhams of Bhagwan above maya: Badrikashram, Kshirsagar and Shwetdwip.
// In Shwetdwip Bhagwan is shown as light, because we found no description of His form there. Sources are in context/brahma-time.md.
import * as THREE from '../../lib/three.module.min.js'
import { TAU, random, glow, cloudBank, island, mountain, tree, lotus, many, swan } from './kit.js?v=188'
import { NOISE, LOCAL } from './beyond.js?v=188'

const put = (g, thing, x, y, z, s = 1) => {
    thing.position.set(x, y, z)
    thing.scale.multiplyScalar(s)
    g.add(thing)
    return thing
}

// Narnarayan Dev in tap under a tree, with a hermitage and snow peaks.
function badrikashram(m, model) {
    const g = new THREE.Group()
    put(g, island(m, 6, '#5d8f58', 14, 0.4), 0, -2.6, 0)
    ;[
        [-4.6, -3, 2.3, 5],
        [-2.2, -4, 2.8, 7.2],
        [1, -4.6, 3, 8.4],
        [3.6, -3.6, 2.6, 6.4],
        [5.6, -2.8, 2, 4.4],
    ].forEach(([x, z, w, h], i) => put(g, mountain(m, w, h, i * 3.1 + 9, '#7d8ba6', true), x, -2.6, z))
    put(g, glow(m, '#ffd98a', 15, 0.6), 0, 1.6, -1.4)
    put(g, model('hut', 2.3), 4, -2.2, -0.6)
    put(g, model('tree', 6.6), 0, -2.3, -0.9)
    put(g, model('nar-narayan', 4), 0, -2.2, 1.9)
    put(g, model('flowers', 0.7), 3, -2.15, 2.5)
    g.add(
        many(tree(m, { leaf: '#2f6b45', fruit: '#ffd23c', seed: 9 }), [
            [-3.4, -2.2, 0.2, 0.75, 0],
            [-4.5, -2.2, 0.6, 0.6, 2],
        ]),
    )
    return g
}

export function createDhams(m, model, GAP, at) {
    const group = new THREE.Group()

    // Kshirsagar: Bhagwan rests on Shesh with Lakshmiji, among slow white waves.
    const kshir = new THREE.Group(),
        waves = new THREE.ShaderMaterial({
            uniforms: { time: { value: 0 } },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            vertexShader: LOCAL,
            fragmentShader: `uniform float time;varying vec2 p;${NOISE}
                void main(){float r=length(p);
                 float swell=sin(r*3.2-time*1.1+cloud(p*.7)*5.)*.5+.5,n=cloud(p*vec2(.8,1.9)+vec2(time*.16,-time*.07));
                 vec3 c=mix(vec3(.62,.74,.93),vec3(1.,.99,.95),smoothstep(.22,.72,n*.7+swell*.3));
                 c=mix(c,vec3(1.,.86,.58),exp(-r*.75)*.75);
                 c+=vec3(.25)*smoothstep(.62,.74,n);
                 gl_FragColor=vec4(c,1.-smoothstep(4.1,5.6,r+n*.9));
                 #include <colorspace_fragment>
                }`,
        })
    const sea = new THREE.Mesh(new THREE.CircleGeometry(5.8, 72), waves)
    sea.rotation.x = -Math.PI / 2 + 0.36
    sea.scale.set(1.7, 1.35, 1)
    put(kshir, sea, 0, -2.1, 0.4)
    put(kshir, glow(m, '#fff2cf', 9, 0.75), 0, 0.5, -0.6)
    put(kshir, model('kshirsagar', 6.1), 0, -2.35, 0).children.forEach(o => (o.renderOrder = 1))
    // Foam in front, so Shesh rests in the milk and not on top of it.
    const foam = put(kshir, cloudBank(m, 4.6, 26, 0.95, '#ffffff', 63), 0, -2.5, 0.9)
    foam.scale.z = 0.15
    foam.renderOrder = 2
    foam.children.forEach(s => (s.renderOrder = 2))
    put(kshir, cloudBank(m, 5, 9, 2.4, '#eaf1ff', 41), 0, -2.9, -1.4)
    const flowers = [
        [-3, -2.75, 3.6, 0.5],
        [2.9, -2.75, 3.7, 0.45],
    ].map(([x, y, z, s]) => put(kshir, lotus(m, s, '#ff6fa8', '#ffffff'), x, y, z))

    // Shwetdwip: a white land of fruit trees, a lake and swans, where muktas meditate around Bhagwan's light
    // (Vasudev Mahatmya 4.9-16).
    const shwet = new THREE.Group()
    put(shwet, island(m, 4.3, '#f4f8ff', 17, 0.5, '#e6eeff'), 0, -1.9, 0)
    put(shwet, glow(m, '#dfe9ff', 19, 0.85), 0, 0.6, -3.4)
    put(shwet, cloudBank(m, 4.4, 16, 2.6, '#f2f6ff', 23), 0, -3.4, 1.4)
    const light = put(shwet, glow(m, '#fff6da', 6.4, 0.95), 0, 0.6, -0.4)
    put(shwet, lotus(m, 1.15, '#ffffff', '#fff4d8'), 0, -1.35, -0.4)
    ;[
        ['mukta-front', -1.7, -1.5, false],
        ['mukta-front', 1.7, -1.5, true],
        ['mukta-side', -2.9, 0.2, false],
        ['mukta-side', 2.9, 0.2, true],
        ['mukta', -1.3, 1.7, false],
        ['mukta', 1.3, 1.7, true],
    ].forEach(([pic, x, z, flip]) => put(shwet, model(pic, 1.5, undefined, flip), x, -1.45, z))
    shwet.add(
        many(tree(m, { leaf: '#8fc9a0', fruit: '#ffc23c', seed: 4 }), [
            [-3.5, -1.6, -1.7, 0.95, 0],
            [3.5, -1.6, -1.7, 0.95, 2],
            [-2.3, -1.6, -2.7, 1.15, 1],
            [2.3, -1.6, -2.7, 1.15, 3],
        ]),
    )
    const lake = put(shwet, new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#79c4ea' })), 0, -1.2, 2.9)
    lake.rotation.x = -Math.PI / 2
    lake.scale.set(2.1, 1.15, 1)
    put(shwet, lotus(m, 0.2, '#ff9cc4', '#ffffff'), 0.1, -1.16, 3.4)
    const swans = [
        [-0.8, 2.9, 0],
        [0.85, 3.05, Math.PI],
    ].map(([x, z, turn]) => {
        const bird = put(shwet, swan(m), x, -1.18, z, 0.7)
        bird.rotation.y = turn
        return bird
    })
    const r = random(77),
        petals = put(shwet, new THREE.Group(), 0, 0, 0)
    for (let i = 0; i < 14; i++) {
        const a = r() * TAU
        put(petals, glow(m, '#ffffff', 0.35, 0.8), Math.cos(a) * (2 + r() * 2.6), -0.8 + r() * 4, Math.sin(a) * 2)
    }
    const badri = badrikashram(m, model)
    group.add(badri, kshir, shwet)
    const places = [
        [badri, at.badri, 1],
        [kshir, at.kshir, 1.15],
        [shwet, at.shwet, 1.15],
    ]
    return {
        group,
        update(s, h) {
            group.visible = h > at.badri - 1.3
            if (!group.visible) return
            const now = s.T * s.move
            waves.uniforms.time.value = now
            flowers.forEach((f, i) => (f.rotation.z = Math.sin(now * 0.8 + i * 2) * 0.06))
            swans.forEach((b, i) => (b.position.x = (i ? 0.85 : -0.8) + Math.sin(now * 0.5 + i * 2) * 0.12))
            light.scale.setScalar(6.4 + Math.sin(now * 1.2) * 0.3)
            petals.rotation.y = now * 0.12
            for (const [place, height, size] of places) {
                place.visible = Math.abs(h - height) < 1.1
                place.position.y = height * GAP + Math.sin(s.T * 0.6 + height) * 0.14 * s.move
                place.scale.setScalar(size)
            }
        },
    }
}
