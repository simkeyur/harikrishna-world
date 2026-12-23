// Deep space for Akshar Udaan: Milky Way, stars, sun and a photographic Earth.
import * as THREE from '../../lib/three.module.min.js'
import { TAU, random, glow } from './kit.js?v=181'

const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 onSphere(vec2 uv){float a=uv.x*6.2831853,b=uv.y*3.14159265;return vec3(-cos(a)*sin(b),-cos(b),sin(a)*sin(b));}`

// Draws a shader once into a picture, so phones do not repeat the heavy work on every frame.
function bake(renderer, w, h, body) {
    const target = new THREE.WebGLRenderTarget(w, h, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        wrapS: THREE.RepeatWrapping,
    })
    const mat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
        fragmentShader: `varying vec2 vUv;${NOISE}void main(){${body}}`,
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
    quad.frustumCulled = false
    renderer.setRenderTarget(target)
    renderer.render(new THREE.Scene().add(quad), new THREE.Camera())
    renderer.setRenderTarget(null)
    quad.geometry.dispose()
    mat.dispose()
    return target.texture
}
export function pictures(renderer) {
    return {
        space: bake(
            renderer,
            2048,
            1024,
            `
            vec3 p=onSphere(vUv),axis=normalize(vec3(.5,.62,.6));
            float d=dot(p,axis)+(fbm(p*2.2)-.5)*.34;
            float band=exp(-d*d*15.),core=exp(-d*d*42.);
            float dust=smoothstep(.42,.74,fbm(p*4.6+3.));
            float wisps=pow(fbm(p*2.6+11.),2.2);
            vec3 c=vec3(.0006,.0009,.0028);
            c+=vec3(.02,.026,.07)*band*(.25+wisps*2.2);
            c+=vec3(.2,.15,.16)*core*(1.-dust*.92)*(.2+wisps*2.);
            c+=vec3(.1,.022,.085)*pow(fbm(p*3.1+30.),4.)*2.2*(.15+band);
            c+=vec3(.012,.06,.095)*pow(fbm(p*2.7+50.),4.)*1.5;
            c=max(c-.0022,0.)*1.05+vec3(.0004,.0006,.0018);
            // Stored brighter than real, then darkened again when shown, so dark colours stay smooth.
            gl_FragColor=vec4(pow(c,vec3(1./2.2))+(hash(vec3(gl_FragCoord.xy,1.))-.5)/255.,1.);`,
        ),
        clouds: bake(
            renderer,
            1024,
            512,
            `
            vec3 p=onSphere(vUv);vec3 w=vec3(fbm(p*2.+4.),fbm(p*2.+9.),fbm(p*2.+15.))-.5;
            float lat=abs(p.y),n=fbm(p*vec3(3.2,5.4,3.2)+w*2.6);
            float belt=.5-.07*exp(-lat*lat*60.)-.1*smoothstep(.55,.9,lat)+.05*exp(-pow(lat-.4,2.)*30.);
            float c=smoothstep(belt,belt+.27,n);
            gl_FragColor=vec4(vec3(c*(.55+.45*fbm(p*22.))),1.);`,
        ),
    }
}

export function sky(pics) {
    const g = new THREE.Group(),
        r = random(77)
    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(400, 48, 32),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            depthTest: false,
            toneMapped: false,
            uniforms: { map: { value: pics.space }, light: { value: 0 }, toward: { value: new THREE.Vector3(0, 0, -1) } },
            vertexShader:
                'varying vec2 vUv;varying vec3 dir;void main(){vUv=uv;dir=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            // light: how much of the divine glow of Golok reaches this part of the sky
            fragmentShader: `uniform sampler2D map;uniform float light;uniform vec3 toward;varying vec2 vUv;varying vec3 dir;
                void main(){vec3 d=normalize(dir);float k=max(0.,dot(d,normalize(toward)));
                 vec3 c=pow(texture2D(map,vUv).rgb,vec3(2.2));
                 c+=light*(vec3(.55,.16,.03)*pow(k,5.)*.3+vec3(1.,.5,.13)*pow(k,22.)*.5+vec3(1.,.8,.45)*pow(k,90.)*.5);
                 float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
                 gl_FragColor=vec4(pow(c,vec3(1./2.2))+n/200.,1.);}`,
        }),
    )
    dome.renderOrder = -10
    const n = 9000,
        pos = new Float32Array(n * 3),
        col = new Float32Array(n * 3),
        size = new Float32Array(n),
        c = new THREE.Color()
    for (let i = 0; i < n; i++) {
        const u = r() * 2 - 1,
            a = r() * TAU,
            q = Math.sqrt(1 - u * u)
        pos.set([Math.cos(a) * q * 380, u * 380, Math.sin(a) * q * 380], i * 3)
        const heat = r()
        c.setHSL(heat < 0.3 ? 0.07 + r() * 0.05 : 0.6, heat < 0.3 ? 0.6 : heat > 0.6 ? 0.5 : 0.08, 0.86).toArray(col, i * 3)
        size[i] = 1.5 + Math.pow(r(), 9) * 7
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1))
    const stars = new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
            uniforms: { time: { value: 0 }, ratio: { value: 1 }, dim: { value: 1 } },
            vertexShader: `attribute float size;attribute vec3 color;uniform float time,ratio;varying vec3 vC;varying float big;
            void main(){float tw=.72+.28*sin(time*(1.+fract(position.x)*2.)+position.y);vC=color*tw;big=size;gl_PointSize=size*ratio*1.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `uniform float dim;varying vec3 vC;varying float big;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);
            float a=smoothstep(.5,.0,d);a*=a;if(big>3.)a+=.5*exp(-abs(p.x)*38.)*exp(-abs(p.y)*7.)+.5*exp(-abs(p.y)*38.)*exp(-abs(p.x)*7.);
            gl_FragColor=vec4(vC*a*dim*smoothstep(.5,.4,d),1.);}`,
        }),
    )
    stars.renderOrder = -9
    stars.frustumCulled = dome.frustumCulled = false
    g.add(dome, stars)
    g.userData = { dome: dome.material.uniforms, stars: stars.material.uniforms }
    return g
}
export function sun(m) {
    const g = new THREE.Group()
    g.add(glow(m, '#ff9a3c', 26, 0.42), glow(m, '#ffd9a0', 11, 0.9), glow(m, '#ffffff', 4.6))
    return g
}

// Small specks of dust that slide past while climbing, so height can be felt.
export function dust(m, height) {
    const r = random(31),
        n = 1100,
        pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 90, r() * height - 20, 14 - r() * 70], i * 3)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return new THREE.Points(
        geo,
        new THREE.PointsMaterial({
            map: m.glowMap,
            color: '#cfdcff',
            size: 0.17,
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        }),
    )
}

// Large cities as [longitude, latitude, size], for the lights on the night side.
const CITIES = [
    72.8, 19, 9, 77.2, 28.6, 9, 88.4, 22.6, 8, 80.3, 13, 7, 77.6, 13, 7, 78.5, 17.4, 7, 72.6, 23, 7, 72.8, 21.2, 5, 73.9, 18.5, 5,
    75.8, 26.9, 5, 81, 26.8, 5, 79.1, 21.1, 4, 75.9, 22.7, 4, 85.1, 25.6, 5, 76.3, 10, 5, 90.4, 23.8, 8, 67, 24.9, 8, 74.3, 31.5,
    8, 73, 33.6, 5, 79.9, 6.9, 5, 85.3, 27.7, 4, 69.2, 34.5, 3, 51.4, 35.7, 7, 44.4, 33.3, 6, 46.7, 24.7, 6, 39.2, 21.5, 5, 55.3,
    25.2, 7, 51.5, 25.3, 5, 47.9, 29.4, 5, 31.2, 30, 9, 29, 41, 8, 32.8, 39.9, 5, 35, 32, 5, 37.6, 55.7, 9, 30.3, 59.9, 6, 30.5,
    50.4, 5, 21, 52.2, 5, 13.4, 52.5, 6, 2.3, 48.8, 8, -0.1, 51.5, 8, 4.9, 52.3, 7, 7, 51.4, 7, 9.2, 45.5, 6, 12.5, 41.9, 5, 23.7,
    38, 5, 16.4, 48.2, 5, -3.7, 40.4, 6, 2.2, 41.4, 5, -9.1, 38.7, 4, 3.4, 6.5, 7, 7.5, 9, 4, 36.8, -1.3, 5, 38.7, 9, 4, 28,
    -26.2, 7, 18.4, -33.9, 4, 31, -29.9, 4, 32.6, 15.6, 4, 15.3, -4.3, 4, 39.3, -6.8, 4, 100.5, 13.7, 8, 96.2, 16.8, 5, 106.7,
    10.8, 7, 105.8, 21, 6, 103.8, 1.3, 7, 101.7, 3.1, 6, 106.8, -6.2, 9, 112.7, -7.3, 6, 121, 14.6, 8, 114.1, 22.4, 9, 113.3,
    23.1, 9, 121.5, 31.2, 9, 120, 30.2, 7, 118.8, 32, 6, 116.4, 39.9, 9, 117.2, 39.1, 7, 114.3, 30.6, 6, 104.1, 30.7, 6, 106.5,
    29.5, 6, 108.9, 34.3, 5, 121.5, 25, 6, 127, 37.5, 9, 129, 35.2, 5, 139.7, 35.7, 10, 135.5, 34.7, 8, 136.9, 35.2, 6, 123.4,
    41.8, 5, 126.6, 45.8, 5, 82.9, 55, 4, 60.6, 56.8, 4, 69.3, 41.3, 5, 76.9, 43.2, 4, 151.2, -33.9, 6, 145, -37.8, 6, 153, -27.5,
    4, 115.9, -31.9, 4,
]
function cityMap() {
    const c = document.createElement('canvas'),
        r = random(9)
    c.width = 2048
    c.height = 1024
    const g = c.getContext('2d')
    g.fillRect(0, 0, 2048, 1024)
    g.globalCompositeOperation = 'lighter'
    const spot = (lon, lat, s, a) => {
        const x = ((lon + 180) / 360) * 2048,
            y = ((90 - lat) / 180) * 1024,
            q = g.createRadialGradient(x, y, 0, x, y, s)
        q.addColorStop(0, `rgba(255,214,140,${a})`)
        q.addColorStop(0.35, `rgba(255,150,60,${a * 0.35})`)
        q.addColorStop(1, 'rgba(255,120,30,0)')
        g.fillStyle = q
        g.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < CITIES.length; i += 3) {
        const [lon, lat, s] = CITIES.slice(i, i + 3)
        spot(lon, lat, s * 0.7, 0.8)
        for (let k = 0; k < s * 7; k++) {
            const a = r() * TAU,
                d = Math.pow(r(), 1.6) * 6.5
            spot(lon + Math.cos(a) * d, lat + Math.sin(a) * d, 0.9 + r() * 1.1, 0.12 + r() * 0.3)
        }
    }
    return new THREE.CanvasTexture(c)
}

export async function earthMaps() {
    const map = await new THREE.TextureLoader().loadAsync(new URL('earth.webp', import.meta.url).href)
    map.anisotropy = 8
    map.wrapS = THREE.RepeatWrapping
    return { map, lights: cityMap() }
}
// Turn that brings India to the front, a little left of centre.
const INDIA = Math.PI * 1.06
export function earth(maps, pics, radius, detail = 96) {
    const uniforms = {
        map: { value: maps.map },
        lights: { value: maps.lights },
        clouds: { value: pics.clouds },
        sun: { value: new THREE.Vector3(-0.8, 0.35, 0.5).normalize() },
        drift: { value: 0 },
        season: { value: 0 },
        seasons: { value: 0 },
    }
    const globe = new THREE.Mesh(
        new THREE.SphereGeometry(radius, detail, detail * 0.66),
        new THREE.ShaderMaterial({
            uniforms,
            toneMapped: false,
            vertexShader: `varying vec2 vUv;varying vec3 vN,vP,vL;void main(){vUv=uv;vL=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
            fragmentShader: `uniform sampler2D map,lights,clouds;uniform vec3 sun;uniform float drift,season,seasons;varying vec2 vUv;varying vec3 vN,vP,vL;
            float relief(vec2 p){return dot(texture2D(map,p).rgb,vec3(.5,.4,-.25));}
            void main(){
             vec3 base=pow(texture2D(map,vUv).rgb,vec3(2.2));
             float water=smoothstep(.0,.05,base.b-max(base.r,base.g)*.9)*smoothstep(.25,.05,base.r);
             vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
             float hx=relief(vUv+vec2(.0009,0.))-relief(vUv-vec2(.0009,0.)),hy=relief(vUv+vec2(0.,.0014))-relief(vUv-vec2(0.,.0014));
             vec3 east=normalize(cross(vec3(0.,1.,0.),N)+1e-4),north=cross(N,east);
             vec3 B=normalize(N-(east*hx+north*hy)*1.1*(1.-water));
             // summer, monsoon and winter colours, used only while years are flying past
             if(seasons>.5){float s=season*3.;float hot=clamp(1.-abs(s-.5),0.,1.),rain=clamp(1.-abs(s-1.5),0.,1.),cold=clamp(1.-min(abs(s-2.5),abs(s+.5)),0.,1.);
              float land=1.-water;vec3 grey=vec3(dot(base,vec3(.3,.6,.1)));
              base=mix(base,base*vec3(1.5,1.12,.6),hot*land);base=mix(base,(base*vec3(.5,1.45,.5)+vec3(0.,.012,0.)),rain*land);
              base=mix(base,vec3(.72,.78,.86),cold*land*smoothstep(.34,.62,vL.y+grey.r*.3));}
             float day=dot(B,sun),soft=smoothstep(-.12,.2,dot(N,sun));
             vec2 cu=vUv+vec2(drift,0.);
             float cloud=texture2D(clouds,cu).r,shade=texture2D(clouds,cu+vec2(.004,.003)).r;
             vec3 c=base*1.75*max(day,0.)*(1.-shade*.5);
             vec3 R=reflect(-sun,N);c+=water*vec3(1.,.85,.6)*pow(max(dot(R,V),0.),34.)*.55*soft;
             c=mix(c,vec3(1.)*(max(dot(N,sun),0.)*1.05+.015),cloud*.88);
             c+=texture2D(lights,vUv).rgb*vec3(1.5,1.1,.62)*(1.-soft)*(1.-cloud*.7);
             c+=base*vec3(.012,.02,.05);
             float rim=pow(1.-max(dot(N,V),0.),2.6);
             c=mix(c,vec3(.22,.5,1.)*1.15,rim*.78*soft);
             c+=vec3(1.,.36,.1)*rim*smoothstep(-.22,.04,dot(N,sun))*smoothstep(.32,.04,dot(N,sun))*.5;
             c=c/(1.+c*.22);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
        }),
    )
    const air = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.13, 64, 48),
        new THREE.ShaderMaterial({
            uniforms: { sun: uniforms.sun },
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
            vertexShader:
                'varying vec3 vN,vP;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
            fragmentShader: `uniform vec3 sun;varying vec3 vN,vP;void main(){vec3 V=normalize(cameraPosition-vP);float k=pow(clamp(-dot(normalize(vN),V)*2.05,0.,1.),3.2);
            float lit=smoothstep(-.35,.5,dot(normalize(vN),sun));gl_FragColor=vec4(vec3(.24,.52,1.)*k*(.04+lit)*1.15,1.);}`,
        }),
    )
    const tilt = new THREE.Group(),
        g = new THREE.Group()
    tilt.rotation.x = 0.27
    tilt.add(globe)
    g.add(tilt, air)
    g.userData = {
        uniforms,
        turn: k => {
            globe.rotation.y = INDIA + k * TAU
        },
        globe,
    }
    return g
}
