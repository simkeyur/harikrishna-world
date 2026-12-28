// Between Satyalok and Golok: Virat-Purush, the eight coverings, Pradhan-Purush, the line where maya ends,
// Mahapurush, Vaikunth and Bhuma Purush. The other dhams are in darshan.js.
// Heights are counted in loks, like the ride's own height. Sources are in context/brahma-time.md.
import * as THREE from '../../lib/three.module.min.js'
import { TAU, GEMS, Kit, beads, random, clamp, ease, box, glow, cloudBank, lotus } from './kit.js?v=187'

export const NOISE = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
    float cloud(vec2 p){return soft(p)*.55+soft(p*2.1+7.)*.28+soft(p*4.3+19.)*.17;}`
export const LOCAL = 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'

// Earth, water, fire, air, space, ahankar, mahat and prakruti, in the order of Vasudev Mahatmya 16.
const COVERINGS = [
    ['#6b3f1d', '#d99a55', 0.5],
    ['#0a5fb4', '#8fe6ff', 1.2],
    ['#e23a0c', '#ffd34a', 2.6],
    ['#7fa9bd', '#f4fbff', 2],
    ['#2b2f9e', '#a9b4ff', 0.5],
    ['#8d1f63', '#ff86c8', 0.8],
    ['#b27a10', '#fff0a0', 0.6],
    ['#2b1040', '#8a4fc0', 0.7],
]

export function createBeyond(m, art, GAP, at) {
    const group = new THREE.Group(),
        clocks = [],
        fades = []
    const material = (fragmentShader, uniforms = {}, more = {}) => {
        const mat = new THREE.ShaderMaterial({
            uniforms: { time: { value: 0 }, fade: { value: 1 }, ...uniforms },
            vertexShader: LOCAL,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            ...more,
        })
        clocks.push(mat.uniforms.time)
        fades.push(mat.uniforms.fade)
        return mat
    }
    const place = (thing, x, y, z) => {
        thing.position.set(x, y, z)
        group.add(thing)
        return thing
    }

    /* ---------- the eight coverings ---------- */
    COVERINGS.forEach(([deep, bright, speed], i) => {
        const mat = material(
            `uniform float time,fade;uniform vec3 deep,bright;varying vec2 p;${NOISE}
             void main(){float r=length(p),a=atan(p.y,p.x);
              float n=cloud(vec2(cos(a),sin(a))*r*.55+vec2(time*${speed.toFixed(1)}*.35,time*.12));
              float edge=smoothstep(6.6,9.4,r)*(1.-smoothstep(17.,25.,r));
              float rim=exp(-abs(r-9.3)*2.6);
              vec3 c=mix(deep,bright,smoothstep(.34,.72,n))+bright*rim*.7;
              gl_FragColor=vec4(c,(edge*(.46+.5*n)+rim*.5)*fade);
              #include <colorspace_fragment>
             }`,
            { deep: { value: new THREE.Color(deep) }, bright: { value: new THREE.Color(bright) } },
        )
        const layer = place(new THREE.Mesh(new THREE.RingGeometry(6.4, 25, 96, 1), mat), 0, at.covering(i) * GAP, 0)
        layer.rotation.x = Math.PI / 2 - 0.16
    })

    /* ---------- Virat-Purush, whose body is this universe ---------- */
    // No picture is used: a seated form with folded hands, made of stars, inside the golden egg and above its water.
    // Seven loks are below his waist and seven above (Satsangi Jivan 4.69.39-44).
    const virat = place(new THREE.Group(), 0, at.virat * GAP, 0)
    virat.add(glow(m, '#5a7bff', 30, 0.3), glow(m, '#ffc46a', 15, 0.35))
    virat.children[0].position.z = virat.children[1].position.z = -5
    virat.add(
        new THREE.Mesh(
            new THREE.PlaneGeometry(15, 15),
            material(`uniform float time,fade;varying vec2 p;${NOISE}
                float limb(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.))-r;}
                float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
                float body(vec2 q){q.x=abs(q.x);
                 float d=length((q-vec2(0.,3.5))*vec2(1.12,.95))-.92;
                 d=join(d,limb(q,vec2(0.,4.6),vec2(0.,4.9),.34),.3);
                 d=join(d,limb(q,vec2(0.,2.6),vec2(0.,1.9),.4),.3);
                 d=join(d,limb(q,vec2(0.,1.5),vec2(.95,1.45),.5),.4);
                 d=join(d,limb(q,vec2(0.,1.2),vec2(0.,-2.),1.12),.5);
                 d=join(d,limb(q,vec2(1.4,1.3),vec2(2.05,-.6),.36),.25);
                 d=join(d,limb(q,vec2(2.05,-.6),vec2(.15,.35),.3),.2);
                 return join(d,limb(q,vec2(.4,-2.9),vec2(3.1,-3.),.78),.5);}
                void main(){float d=body(p),inside=smoothstep(.06,-.06,d);
                 float mist=cloud(p*.8+vec2(time*.06,-time*.04));
                 vec3 c=mix(vec3(.03,.04,.2),vec3(.28,.16,.6),smoothstep(.3,.8,mist));
                 for(int k=0;k<2;k++){float z=k==0?3.2:6.;vec2 cell=floor(p*z),f=fract(p*z)-.5;float s=hash(cell+float(k)*31.);
                  c+=vec3(1.,.93,.78)*step(.72,s)*exp(-dot(f,f)*55.)*(.6+.4*sin(time*2.+s*70.));}
                 // Seven loks from the feet to the waist, and seven from the waist to the crown.
                 float low=step(p.y,-1.5),tall=mix(.88,.33,low),row=7.+(p.y+1.5)/tall,lane=(fract(row)-.5)*tall;
                 float band=exp(-lane*lane*mix(760.,1500.,low))*step(0.,row)*step(row,14.);
                 c+=mix(vec3(.4,.6,1.),vec3(1.,.8,.4),step(7.,row))*band*(.45+.25*sin(p.x*2.-time+floor(row)));
                 c+=vec3(1.,.75,.35)*exp(d*5.)*.75*inside;
                 float halo=exp(-max(d,0.)*1.7)*(1.-inside);
                 float a=inside*.96+halo*.5*(1.-smoothstep(5.8,7.4,length(p)));
                 vec3 o=mix(vec3(1.,.72,.3),c,inside);
                 // The golden egg, with water in its lowest part.
                 float egg=length((p-vec2(0.,.35))/vec2(5.35,6.7)),shell=exp(-abs(egg-1.)*34.)+.3*exp(-abs(egg-1.)*8.);
                 float top=-3.7+.1*sin(p.x*2.2+time*1.3)+.06*sin(p.x*4.6-time*1.7);
                 float water=smoothstep(.05,-.05,p.y-top)*smoothstep(1.,.97,egg);
                 vec3 wet=mix(vec3(.05,.28,.55),vec3(.3,.72,.92),cloud(p*vec2(.8,2.4)+vec2(time*.2,0.)))+vec3(.5,.6,.5)*exp(-abs(p.y-top)*16.);
                 o=mix(o,wet,water*.8);a=max(a,water*.8);
                 o=mix(o,vec3(1.,.8,.38),clamp(shell,0.,1.));a=max(a,clamp(shell,0.,1.));
                 gl_FragColor=vec4(o,a*fade);
                 #include <colorspace_fragment>
                }`),
        ),
    )

    /* ---------- Pradhan-Purush: countless pairs of lights, each bringing forth a universe ---------- */
    const pradhan = place(new THREE.Group(), 0, at.pradhan * GAP, 0)
    const PAIR = `vec4 pair(vec2 q,float turn){float a=turn;vec2 o=vec2(cos(a),sin(a)*.42)*.42;
        float g=exp(-dot(q-o,q-o)*42.),r=exp(-dot(q+o,q+o)*42.);
        float ang=atan(q.y/.42,q.x),ring=exp(-abs(length(q*vec2(1.,2.38))-.42)*24.)*(.35+.65*pow(.5+.5*cos(2.*(ang-a)+.9),2.));
        float l=length(q),egg=smoothstep(.2,.17,l)*(.35+.65*smoothstep(.03,.19,l));
        vec3 c=vec3(1.,.74,.26)*g*1.7+vec3(1.,.4,.66)*r*1.7+vec3(1.,.72,.62)*ring*.55+vec3(.4,.68,1.)*egg*.6+vec3(1.,.95,.85)*(exp(-dot(q-o,q-o)*260.)+exp(-dot(q+o,q+o)*260.)+exp(-l*l*420.)*.7);
        return vec4(c,1.)*(1.-smoothstep(.75,1.,l));}`
    pradhan.add(
        new THREE.Mesh(
            new THREE.PlaneGeometry(16, 16),
            material(`uniform float time,fade;varying vec2 p;${PAIR}void main(){gl_FragColor=vec4(pair(p/8.,time*.7).rgb*fade,1.);}`, {}, { blending: THREE.AdditiveBlending }),
        ),
    )
    const pr = random(31),
        pairAt = [],
        pairLook = []
    for (let i = 0; i < 90; i++) {
        pairAt.push((pr() - 0.5) * 50, (pr() - 0.5) * 34, -7 - pr() * 18)
        pairLook.push(2 + pr() * 2.6, pr())
    }
    const pairs = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, fade: { value: 1 }, scale: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec2 look;uniform float time,scale;varying float tone;void main(){tone=look.y;vec3 q=position;q.y+=sin(time*.5+tone*40.)*.4;
            vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=look.x*scale/-v.z;}`,
        fragmentShader: `uniform float time,fade;varying float tone;${PAIR}void main(){gl_FragColor=vec4(pair(gl_PointCoord*2.-1.,time*(.5+tone*.6)+tone*30.).rgb*.7*fade,1.);}`,
    })
    clocks.push(pairs.uniforms.time)
    fades.push(pairs.uniforms.fade)
    const little = new THREE.Points(
        new THREE.BufferGeometry()
            .setAttribute('position', new THREE.Float32BufferAttribute(pairAt, 3))
            .setAttribute('look', new THREE.Float32BufferAttribute(pairLook, 2)),
        pairs,
    )
    little.frustumCulled = false
    pradhan.add(little)

    /* ---------- maya's darkness below, light above, and the line between them ---------- */
    const FAR = -26,
        low = (at.pradhan + 0.3) * GAP,
        high = (at.bhuma + 1.15) * GAP,
        line = at.line * GAP
    place(
        new THREE.Mesh(
            new THREE.PlaneGeometry(300, high - low).translate(0, (high + low) / 2, 0),
            material(
                `uniform float time,fade;varying vec2 p;${NOISE}
                 void main(){float h=(p.y-${line.toFixed(1)})/${GAP.toFixed(1)};vec3 c;float a=1.;
                  if(h<0.){float n=cloud(p*.09+vec2(time*.05,-time*.03));
                   c=mix(vec3(.006,.002,.016),vec3(.07,.02,.12),smoothstep(.35,.8,n));
                   a=smoothstep(${((low - line) / GAP).toFixed(3)},${((low - line) / GAP + 0.32).toFixed(3)},h);
                  }else{float n=cloud(p*vec2(.035,.07)+vec2(time*.03,time*.02));
                   vec3 sea=mix(vec3(.05,.3,.62),vec3(.02,.13,.4),smoothstep(0.,1.3,h))+vec3(.1,.22,.3)*smoothstep(.45,.85,n);
                   vec3 day=mix(vec3(.86,.52,.16),vec3(1.,.83,.45),smoothstep(.3,.8,n));
                   c=mix(sea,day,smoothstep(1.35,2.05,h));
                   c=mix(c,vec3(.3,.72,.92),exp(-h*7.)*.55);
                   a=1.-smoothstep(${(at.bhuma - at.line + 0.55).toFixed(2)},${(at.bhuma - at.line + 1.12).toFixed(2)},h);}
                  gl_FragColor=vec4(c,a*fade);
                  #include <colorspace_fragment>
                 }`,
            ),
        ),
        0,
        0,
        FAR,
    )
    const border = place(
        new THREE.Mesh(
            new THREE.PlaneGeometry(300, 7),
            material(
                `uniform float time,fade;varying vec2 p;void main(){float y=abs(p.y);
                 float run=.75+.25*sin(p.x*.22-time*2.4)*sin(p.x*.07+time);
                 float band=1.-smoothstep(.5,.62,y),core=1.-smoothstep(.1,.3,y);
                 vec3 c=mix(vec3(1.,.66,.1),vec3(1.,.97,.8),core);
                 gl_FragColor=vec4(c,max(band,exp(-y*1.5)*.8*run)*fade);}`,
            ),
        ),
        0,
        line,
        FAR + 0.2,
    )
    border.renderOrder = 1

    /* ---------- the Sudarshan Chakra cuts the darkness ahead of the ride ---------- */
    // The picture faces straight ahead. Tilting it here lets it spin evenly, and a few copies give it an edge.
    const chakra = place(new THREE.Group(), 0, 0, 0),
        tilted = new THREE.Group(),
        disc = new THREE.Group()
    for (let i = 0; i < 5; i++) {
        const face = art.model('sudarshan', 4.4)
        face.position.set(0, -2.2, i * -0.05)
        face.traverse(o => i && o.isMesh && o.material.color.set('#c98a2a'))
        disc.add(face)
    }
    tilted.add(disc)
    chakra.add(tilted, glow(m, '#ffb23c', 12, 0.7), glow(m, '#fff2c4', 6, 0.45))
    chakra.children[1].position.z = chakra.children[2].position.z = -1.6
    const beam = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 26).translate(0, -13, 0),
        material(
            `uniform float fade;varying vec2 p;void main(){float down=-p.y/26.;
             gl_FragColor=vec4(vec3(1.,.72,.32)*exp(-abs(p.x)*(1.5-down*.7))*(1.-down)*.6*fade,1.);}`,
            {},
            { blending: THREE.AdditiveBlending },
        ),
    )
    beam.position.z = -1.4
    chakra.add(beam)

    /* ---------- an ocean around each darshan ---------- */
    const ocean = (y, deep, bright) => {
        const sea = place(
            new THREE.Mesh(
                new THREE.CircleGeometry(24, 72),
                material(
                    `uniform float time,fade;uniform vec3 deep,bright;varying vec2 p;${NOISE}
                     void main(){float r=length(p);vec2 q=p*vec2(.3,.75);
                      float n=cloud(q+vec2(time*.22,-time*.1)),k=cloud(q*1.9-vec2(time*.3,time*.12));
                      float crest=smoothstep(.56,.7,n*.6+k*.4);
                      vec3 c=mix(deep,bright,n)+vec3(1.,.97,.88)*crest*.6;
                      // Keep the near water clear, so the ride never dips behind it.
                      gl_FragColor=vec4(c,(1.-smoothstep(11.,24.,r))*smoothstep(-6.5,-1.5,p.y)*fade);
                      #include <colorspace_fragment>
                     }`,
                    { deep: { value: new THREE.Color(deep) }, bright: { value: new THREE.Color(bright) } },
                ),
            ),
            0,
            y,
            -1.5,
        )
        sea.rotation.x = -Math.PI / 2 + 0.1
        return sea
    }

    /* ---------- Mahapurush resting on the waters of creation, with countless golden universes (Satsangi Jivan 4.68-69) ---------- */
    const maha = place(new THREE.Group(), 0, at.maha * GAP, 0)
    ocean(at.maha * GAP - 4.1, '#06336f', '#3fa9e6')
    maha.add(glow(m, '#5fb4ff', 34, 0.3), glow(m, '#ffd98a', 19, 0.8))
    maha.children[0].position.set(0, 0.6, -5)
    maha.children[1].position.set(3.2, 0.8, -4)
    const resting = art.model('maha-vishnu', 7.7)
    resting.position.y = -4.5
    maha.add(resting)
    const r = random(48),
        count = 260,
        home = new Float32Array(count * 3),
        look = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
        home.set([(r() - 0.5) * 52, r() * 46, -4 - r() * 19], i * 3)
        look.set([0.9 + Math.pow(r(), 2.2) * 3, r()], i * 2)
    }
    const universes = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, fade: { value: 1 }, scale: { value: 1 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute vec2 look;uniform float time,scale;varying float tone,seen;void main(){vec3 q=position;
            q.y=mod(q.y+time*(.35+look.y*.5),46.)-20.;q.x+=sin(time*.4+look.y*40.)*.5;tone=look.y;
            seen=smoothstep(-20.,-14.,q.y)*(1.-smoothstep(18.,26.,q.y));
            vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;
            // Fainter behind the words at the top and bottom of the screen.
            float up=gl_Position.y/gl_Position.w;seen*=1.-.72*max(smoothstep(.74,.86,up),1.-smoothstep(-.66,-.42,up));
            gl_PointSize=look.x*scale/-v.z;}`,
        // Each golden sphere holds a small universe: deep space, a turning spiral of stars and coloured clouds.
        fragmentShader: `uniform float fade,time;varying float tone,seen;${NOISE}
            void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;
            float tilt=tone*37.,turn=time*(.25+fract(tone*7.)*.35);
            vec2 g=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q;g.y*=1.25+fract(tone*13.)*1.1;
            float d=length(g),a=atan(g.y,g.x);
            float arm=pow(.5+.5*cos(2.*a+7.*log(d+.09)-turn*2.),2.2);
            float disc=exp(-d*2.7),heart=exp(-d*d*42.);
            float k=fract(tone*5.);
            vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.45,.72),step(.5,k)),cool=mix(vec3(.35,.6,1.),vec3(.62,.42,1.),step(.25,fract(k*2.)));
            float mist=cloud(q*2.6+tone*50.);
            vec2 cell=floor((q+tone*9.)*11.);float s=hash(cell);
            vec2 at=fract((q+tone*9.)*11.)-.5;
            float star=step(.86,s)*exp(-dot(at,at)*34.)*(.65+.35*sin(time*2.+s*60.));
            vec3 c=mix(vec3(.3,.5,.86),cool*.45+vec3(.42,.46,.55),smoothstep(.34,.78,mist)*.75);
            c+=mix(warm,vec3(.8,.84,1.),smoothstep(.05,.5,d))*disc*(.1+.95*arm)+vec3(1.,.93,.78)*heart*.8+vec3(star*.6);
            float rim=smoothstep(.72,.97,r)*(1.-smoothstep(.96,1.,r));
            vec2 e=q-vec2(-.4,-.46);float shine=exp(-dot(e,e)*34.);
            c=mix(c,vec3(1.,.7,.24),.3*smoothstep(.25,.9,r)+.7*rim)+vec3(1.,.95,.8)*shine*.75;
            gl_FragColor=vec4(c,(1.-smoothstep(.95,1.,r))*(.5+.35*max(rim,disc))*seen*fade);}`,
    })
    clocks.push(universes.uniforms.time)
    fades.push(universes.uniforms.fade)
    const bubbles = new THREE.Points(
        new THREE.BufferGeometry()
            .setAttribute('position', new THREE.BufferAttribute(home, 3))
            .setAttribute('look', new THREE.BufferAttribute(look, 2)),
        universes,
    )
    bubbles.frustumCulled = false
    maha.add(bubbles)

    /* ---------- Bhuma Purush, in a jewelled palace in the light ---------- */
    const bhuma = place(new THREE.Group(), 0, at.bhuma * GAP, 0)
    ocean(at.bhuma * GAP - 4.5, '#1b78ad', '#a4ecf4')
    bhuma.add(glow(m, '#fff0bc', 40, 0.5), glow(m, '#ffffff', 17, 0.5))
    bhuma.children[0].position.set(0, 1, -7)
    bhuma.children[1].position.set(0, 1.4, -4)
    const hall = art.model('arch', 14.8, 17)
    hall.position.set(0, -5.2, -3)
    bhuma.add(hall)
    for (const side of [-1, 1])
        for (const [x, z, h] of [[9.8, -3.6, 11], [12.8, -5.2, 11], [15.8, -6.8, 11]]) {
            const pillar = art.model('pillar', h)
            pillar.position.set(side * x, -5.2, z)
            bhuma.add(pillar)
        }
    // Resting on Shesh, as in Satsangi Jivan 2.18.31.
    const reclining = art.model('bhuma-resting', 7.7)
    reclining.position.y = -5
    bhuma.add(reclining)
    const jewels = []
    for (let i = 0; i < 34; i++) {
        const a = (i / 33 - 0.5) * 2.7
        jewels.push([Math.sin(a) * 9.05, -5.32, -1.6 + Math.cos(a) * 3.67, 0.17, GEMS[i % 5]])
    }
    const floor = new Kit()
        .add(m.stone, new THREE.CylinderGeometry(9, 9, 0.5, 72), '#fff3da')
        .add(m.gold, new THREE.CylinderGeometry(9.12, 9.3, 0.3, 72), '#ffc552', 0, -0.34)
        .build(false)
    floor.scale.z = 0.4
    floor.position.set(0, -5.26, -1.6)
    bhuma.add(floor)
    bhuma.add(beads(new THREE.OctahedronGeometry(1), m.gem, jewels))
    for (const side of [-1, 1]) {
        const flower = lotus(m, 0.85)
        flower.position.set(side * 7.4, -4.95, 0.4)
        bhuma.add(flower)
    }

    /* ---------- Vaikunth: Vishnu Bhagwan and Lakshmiji before a bright mandir on golden clouds, with Jay and Vijay ---------- */
    const vaikunth = place(new THREE.Group(), 0, at.vaikunth * GAP, 0)
    vaikunth.add(glow(m, '#ffe2a0', 38, 0.45), glow(m, '#ffffff', 16, 0.4))
    vaikunth.children[0].position.set(0, 1, -8)
    vaikunth.children[1].position.set(0, 1, -5)
    const abode = art.model('mandir', 10.4)
    abode.position.set(0, -4.6, -2.4)
    const throne = art.model('vaikunth', 6.4)
    throne.position.set(0, -4.75, 0.3)
    const court = floor.clone()
    court.position.set(0, -4.9, -1.2)
    const mist = cloudBank(m, 11, 26, 5, '#ffe6b8', 12)
    mist.position.set(0, -7.2, -2)
    vaikunth.add(mist, court, abode, throne)
    for (const side of [-1, 1]) {
        const guard = art.model(side < 0 ? 'jay' : 'vijay', 4.7),
            flower = lotus(m, 0.8)
        guard.position.set(side * 3.95, -4.7, 0.9)
        flower.position.set(side * 6.6, -4.6, 0.6)
        vaikunth.add(guard, flower)
    }

    const spot = new THREE.Vector3()
    return {
        group,
        // h: height of the view. rider: height of the ride. gone: 1 once Golok fills the sky.
        update(s, h, rider, gone, scale) {
            group.visible = h > at.virat - 1.1 && gone < 1
            if (!group.visible) return
            const now = s.T * s.move
            for (const c of clocks) c.value = now
            for (const f of fades) f.value = 1 - gone
            universes.uniforms.scale.value = pairs.uniforms.scale.value = scale
            virat.visible = Math.abs(h - at.virat) < 0.9
            pradhan.visible = Math.abs(h - at.pradhan) < 1.1
            vaikunth.visible = Math.abs(h - at.vaikunth) < 1 && gone < 0.5
            virat.position.y = at.virat * GAP + Math.sin(s.T * 0.5) * 0.14 * s.move
            vaikunth.position.y = at.vaikunth * GAP + Math.sin(s.T * 0.6) * 0.14 * s.move
            maha.visible = Math.abs(h - at.maha) < 1.3
            bhuma.visible = Math.abs(h - at.bhuma) < 1.2 && gone < 0.5
            maha.position.y = at.maha * GAP + Math.sin(s.T * 0.7) * 0.16 * s.move
            bhuma.position.y = at.bhuma * GAP + Math.sin(s.T * 0.6) * 0.14 * s.move
            const cut = ease(clamp((h - at.pradhan - 0.35) / 0.2)) * (1 - ease(clamp((h - at.line - 0.2) / 0.25)))
            chakra.visible = cut > 0.01
            chakra.scale.setScalar(Math.max(cut, 0.01))
            chakra.position.set(0, rider * GAP + 8.4, 1)
            // Slow enough that the blades never seem to turn backwards.
            disc.rotation.z = -now * 3
            tilted.rotation.set(-0.42 + Math.sin(now * 0.9) * 0.06, 0.6 + Math.sin(now * 0.7) * 0.08, 0)
            beam.material.uniforms.fade.value = cut
        },
        // Where the line crosses the screen, from 0 at the top to 1 at the bottom.
        lineAt(camera) {
            if (!group.visible) return null
            spot.set(0, line, FAR).project(camera)
            return (1 - spot.y) / 2
        },
    }
}
