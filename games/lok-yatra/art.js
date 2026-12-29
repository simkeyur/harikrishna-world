// Heights are world units. Keep the same anchor at ground level for every cutout.
import * as THREE from '../../lib/three.module.min.js'

const names = [
    'thaal', 'rose-red', 'rose-pink', 'rose-blush',
    'gopi-matki', 'gopi-kalash', 'gopi-phool', 'gopi-manjira',
    'jay', 'vijay', 'lakshmiji', 'radhikaji',
    'gajra', 'gold-wall', 'jewel-floor', 'sunburst', 'harikrishna', 'welcome',
    'child', 'back', 'brahma', 'rishi', 'prayer', 'mukta', 'mukta-front', 'mukta-turn', 'mukta-side',
    'garud', 'wing', 'viman', 'neck', 'horse', 'canopy', 'feather',
    'cow', 'airavat', 'tree', 'lotus', 'hibiscus', 'yellow-flower', 'flowers', 'cloud',
    'golok', 'carriage', 'spokes', 'maha-vishnu', 'bhuma-resting', 'sudarshan',
    'nar-narayan', 'kshirsagar', 'vaikunth', 'virat-purush',
    'palace', 'hut', 'mandir', 'throne', 'pillar', 'arch',
]

export async function loadArt(loader) {
    const maps = {}
    await Promise.all(names.map(async name => {
        try {
            const map = await loader.loadAsync(new URL('./art/' + name + '.webp', import.meta.url).href)
            map.colorSpace = THREE.SRGBColorSpace
            map.anisotropy = 4
            maps[name] = map
        } catch {
            // A partial offline cache can still run the original models.
            console.warn('Akshar Udaan artwork unavailable:', name)
        }
    }))
    function model(name, height, width, flip = false) {
        const map = maps[name]
        const group = new THREE.Group()
        if (!map) return group
        // Soft-edged pictures melt into what is behind them.
        const cloud = ['cloud', 'maha-vishnu', 'bhuma-resting', 'nar-narayan', 'kshirsagar', 'vaikunth', 'virat-purush'].includes(name)
        const w = width ?? height * map.image.width / map.image.height
        const geometry = new THREE.PlaneGeometry(w, height).translate(0, height / 2, 0)
        if (flip) geometry.scale(-1, 1, 1)
        const material = new THREE.MeshBasicMaterial({
            map, side: THREE.DoubleSide, toneMapped: false,
            alphaTest: cloud ? 0.01 : 0.38, alphaToCoverage: !cloud,
            transparent: cloud, depthWrite: !cloud,
        })
        const mesh = new THREE.Mesh(geometry, material)
        mesh.castShadow = !cloud
        group.add(mesh)
        return group
    }
    return { maps, model }
}

// The lesson depends on a visible blink. Fit curved lids to the eyes in the
// 475 by 504 portrait, using its pixel coordinates so the whole figure scales.
export function brahmaPortrait(art) {
    const unit = 3.05 / 504
    const body = art.model('brahma', 504 * unit)
    const lids = []
    for (const [x, y, width] of [[150, 94, 17], [218, 87, 20], [247, 87, 20], [310, 94, 17]]) {
        const lid = new THREE.Group()
        lid.position.set((x - 237.5) * unit, (504 - y + 4) * unit, 0.012)
        const skin = new THREE.Mesh(new THREE.CircleGeometry(1, 20),
            new THREE.MeshBasicMaterial({ color: '#c58052', toneMapped: false }))
        skin.scale.set(width * unit * 0.55, 6 * unit, 1)
        skin.position.y = -4 * unit
        const line = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-width * unit / 2, -6 * unit, 0.002),
            new THREE.Vector3(0, -11 * unit, 0.002),
            new THREE.Vector3(width * unit / 2, -6 * unit, 0.002),
        )
        lid.add(skin, new THREE.Mesh(new THREE.TubeGeometry(line, 8, unit, 5),
            new THREE.MeshBasicMaterial({ color: '#502619' })))
        body.add(lid)
        lids.push(lid)
    }
    return { body, lids }
}
