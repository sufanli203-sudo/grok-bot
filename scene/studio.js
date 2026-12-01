// Architectural gallery studio backdrop + grounded 3-layer silhouette shadow + subtle filmic grade & vignette.
// Replaces the sterile white product-shot sweep with a tactile warm gallery paper / dusk charcoal backdrop
// that shifts gracefully with daylight while grounding the cutaway building like an architectural photography plate.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const STUDIO = {
  centre: [0.5, 0.44],
  radii: [0.88, 0.84],
  // Day: warm architectural linen-stone gallery sweep (never chalky white)
  stops: [[0, '#EAE4DA'], [0.52, '#D8D1C6'], [1, '#BCB4A7']],
  // Golden hour: champagne-sand gallery warmth
  goldenStops: [[0, '#E5D5C3'], [0.52, '#CBB8A5'], [1, '#A39182']],
  // Night: deep charcoal-slate architectural diorama sweep
  nightStops: [[0, '#222631'], [0.52, '#161922'], [1, '#0C0E14']],
  shadow: '#110E0B',
  layers: [
    { sigma: 4.5, down: 2.5, w: 0.46 },
    { sigma: 32, down: 24, w: 0.42 },
    { sigma: 125, down: 72, w: 0.36 },
  ],
};

const srgb = (c) => {
  const k = new THREE.Color();
  k.setStyle(c, THREE.LinearSRGBColorSpace);
  return new THREE.Vector3(k.r, k.g, k.b);
};

export function studioCss() {
  const [cx, cy] = STUDIO.centre;
  const [rx, ry] = STUDIO.radii;
  const st = STUDIO.stops.map(([t, c]) => `${c} ${(t * 100).toFixed(1)}%`).join(', ');
  return `radial-gradient(ellipse ${rx * 100}% ${ry * 100}% at ${cx * 100}% ${cy * 100}%, ${st})`;
}

const QUAD_VS = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;

const BLUR_FS = /* glsl */`
  uniform sampler2D tMap;
  uniform vec2 texel;
  uniform float sigma;
  varying vec2 vUv;
  void main() {
    if ( sigma < 0.01 ) { gl_FragColor = vec4( texture2D( tMap, vUv ).r ); return; }
    float r = min( ceil( sigma * 3.0 ), 40.0 );
    float s = 0.0, ws = 0.0;
    for ( int i = -40; i <= 40; i++ ) {
      float f = float( i );
      if ( abs( f ) > r ) continue;
      float w = exp( -f * f / ( 2.0 * sigma * sigma ) );
      s += texture2D( tMap, vUv + texel * f ).r * w;
      ws += w;
    }
    gl_FragColor = vec4( s / ws );
  }`;

const COMPOSE_FS = /* glsl */`
  uniform sampler2D tDiffuse, tHold, tL0, tL1, tL2;
  uniform vec3 stop0, stop1, stop2, shadowC;
  uniform vec2 centre, radii, push[3];
  uniform vec3 layerW;
  uniform float stopMid, uNight, uGolden;
  varying vec2 vUv;

  float hash( vec2 p ) {
    vec3 q = fract( vec3( p.xyx ) * 0.1031 );
    q += dot( q, q.yzx + 33.33 );
    return fract( ( q.x + q.y ) * q.z );
  }

  // Editorial architectural film grade: subtle S-curve, warm highlights / cool-slate shadows, gentle micro-contrast
  vec3 filmGrade( vec3 col ) {
    float luma = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
    // Filmic contrast curve (gentle toe lift + rich midtone depth)
    vec3 curved = mix( col, smoothstep( -0.02, 1.02, col ), 0.14 );
    // Warm sunlight highlights, subtle cool-neutral architectural shadows
    vec3 shTint = mix( vec3( 0.96, 0.98, 1.02 ), vec3( 0.92, 0.95, 1.05 ), uNight );
    vec3 hiTint = mix( vec3( 1.03, 1.01, 0.97 ), vec3( 1.07, 1.00, 0.91 ), uGolden );
    vec3 split = mix( shTint, hiTint, smoothstep( 0.15, 0.78, luma ) );
    vec3 outC = curved * split;
    // Slight natural saturation polish (restrained, never candy)
    float l2 = dot( outC, vec3( 0.2126, 0.7152, 0.0722 ) );
    outC = mix( vec3( l2 ), outC, 1.05 );
    return clamp( outC, 0.0, 1.0 );
  }

  void main() {
    vec4 c = texture2D( tDiffuse, vUv );

    // Architectural studio gallery backdrop
    float d = length( ( vUv - vec2( centre.x, 1.0 - centre.y ) ) / radii );
    vec3 bg = d < stopMid
      ? mix( stop0, stop1, d / stopMid )
      : mix( stop1, stop2, clamp( ( d - stopMid ) / ( 1.0 - stopMid ), 0.0, 1.0 ) );

    // Grounded 3-scale silhouette shadow aura
    float a0 = min( 1.0, 2.0 * texture2D( tL0, vUv + push[0] ).r ) * layerW.x;
    float a1 = min( 1.0, 2.0 * texture2D( tL1, vUv + push[1] ).r ) * layerW.y;
    float a2 = min( 1.0, 2.0 * texture2D( tL2, vUv + push[2] ).r ) * layerW.z;
    float dens = 1.0 - ( 1.0 - a0 ) * ( 1.0 - a1 ) * ( 1.0 - a2 );
    dens *= 1.0 - smoothstep( 0.5, 0.9, texture2D( tHold, vUv ).r );
    bg = mix( bg, shadowC, dens * mix( 1.0, 0.85, uNight ) );

    // Apply editorial film grade smoothly to opaque building pixels without dividing by small translucent alpha
    vec3 graded = filmGrade( clamp( c.rgb, 0.0, 1.0 ) );
    vec3 fg = mix( c.rgb, graded, smoothstep( 0.25, 0.92, c.a ) );
    vec3 rgb = fg + bg * ( 1.0 - c.a );

    // Delicate photographic lens vignette
    vec2 vp = ( vUv - 0.5 ) * vec2( 1.15, 1.0 );
    float vig = smoothstep( 0.42, 1.18, length( vp ) );
    rgb *= 1.0 - vig * mix( 0.11, 0.20, uNight );

    // Subtle film micro-grain + triangular dither so gradients never band
    float n = hash( gl_FragCoord.xy ) + hash( gl_FragCoord.xy + 17.31 ) - 1.0;
    rgb += n * ( 1.4 / 255.0 );
    gl_FragColor = vec4( clamp( rgb, 0.0, 1.0 ), 1.0 );
  }`;

function target(w, h) {
  return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
    type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
  });
}

export class StudioPass extends Pass {
  constructor(scene, camera) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = true;
    this.maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false });
    this.blurMat = new THREE.ShaderMaterial({ uniforms: { tMap: { value: null }, texel: { value: new THREE.Vector2() }, sigma: { value: 0 } }, vertexShader: QUAD_VS, fragmentShader: BLUR_FS, depthTest: false, depthWrite: false });
    const [L0, L1, L2] = STUDIO.layers;
    this.dayStops = STUDIO.stops.map(([, c]) => srgb(c));
    this.goldenStops = STUDIO.goldenStops.map(([, c]) => srgb(c));
    this.nightStops = STUDIO.nightStops.map(([, c]) => srgb(c));
    this.tmpV = new THREE.Vector3();

    this.composeMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null }, tHold: { value: null }, tL0: { value: null }, tL1: { value: null }, tL2: { value: null },
        stop0: { value: this.dayStops[0].clone() }, stop1: { value: this.dayStops[1].clone() }, stop2: { value: this.dayStops[2].clone() },
        stopMid: { value: STUDIO.stops[1][0] },
        shadowC: { value: srgb(STUDIO.shadow) },
        centre: { value: new THREE.Vector2(...STUDIO.centre) }, radii: { value: new THREE.Vector2(...STUDIO.radii) },
        push: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
        layerW: { value: new THREE.Vector3(L0.w, L1.w, L2.w) },
        uNight: { value: 0 },
        uGolden: { value: 0 },
      },
      vertexShader: QUAD_VS, fragmentShader: COMPOSE_FS, depthTest: false, depthWrite: false,
    });
    this.fsQuad = new FullScreenQuad(this.blurMat);
    this.t = null;
    this.size = new THREE.Vector2(1, 1);
    this.setSize(1, 1);
  }

  setMood(night = 0, golden = 0) {
    const u = this.composeMat.uniforms;
    u.uNight.value = night;
    u.uGolden.value = golden;
    const keys = ['stop0', 'stop1', 'stop2'];
    for (let i = 0; i < 3; i++) {
      this.tmpV.copy(this.dayStops[i]).lerp(this.goldenStops[i], golden);
      u[keys[i]].value.copy(this.tmpV).lerp(this.nightStops[i], night);
    }
  }

  setSize(w, h) {
    this.size.set(w, h);
    const t = this.t;
    if (t) Object.values(t).forEach((x) => x.dispose());
    const at = (k) => target(Math.round(w / k), Math.round(h / k));
    this.t = { mask: at(4), cA: at(4), cB: at(4), mA: at(8), mB: at(8), hA: at(16), wA: at(32), wB: at(32) };
  }

  blur(renderer, src, dst, dx, dy, sigma) {
    const u = this.blurMat.uniforms;
    u.tMap.value = src.texture;
    u.texel.value.set(dx / src.width, dy / src.height);
    u.sigma.value = sigma;
    renderer.setRenderTarget(dst);
    this.fsQuad.material = this.blurMat;
    this.fsQuad.render(renderer);
  }

  buildAura(renderer, unit) {
    const prev = { target: renderer.getRenderTarget(), auto: renderer.autoClear, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), shadow: renderer.shadowMap.enabled };
    const t = this.t;
    renderer.shadowMap.enabled = false;
    renderer.autoClear = true;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(t.mask);
    const prevOverride = this.scene.overrideMaterial;
    this.scene.overrideMaterial = this.maskMat;
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = prevOverride;
    renderer.autoClear = false;

    const sig = STUDIO.layers.map((l, i) => Math.min(13, (l.sigma * unit) / [4, 8, 32][i]));
    this.blur(renderer, t.mask, t.cB, 1, 0, sig[0]);
    this.blur(renderer, t.cB, t.cA, 0, 1, sig[0]);
    this.blur(renderer, t.mask, t.mB, 0, 0, 0);
    this.blur(renderer, t.mB, t.hA, 0, 0, 0);
    this.blur(renderer, t.hA, t.wA, 0, 0, 0);
    this.blur(renderer, t.wA, t.wB, 1, 0, sig[2]);
    this.blur(renderer, t.wB, t.wA, 0, 1, sig[2]);
    this.blur(renderer, t.mB, t.mA, 1, 0, sig[1]);
    this.blur(renderer, t.mA, t.mB, 0, 1, sig[1]);

    renderer.setRenderTarget(prev.target);
    renderer.autoClear = prev.auto;
    renderer.setClearColor(prev.color, prev.alpha);
    renderer.shadowMap.enabled = prev.shadow;
  }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.composeMat.uniforms, H = this.size.y;
    const zoom = Math.max(0.3, this.camera.zoom || 1), unit = (H / 1080) * Math.pow(zoom, 0.55);
    const soften = 1 / (1 + 0.35 * Math.max(0, zoom - 1));
    this.buildAura(renderer, unit);
    const t = this.t;
    u.tDiffuse.value = readBuffer.texture;
    u.tHold.value = u.tL0.value = t.cA.texture;
    u.tL1.value = t.mB.texture;
    u.tL2.value = t.wA.texture;
    STUDIO.layers.forEach((l, i) => u.push.value[i].set(0, (l.down * unit) / H));
    u.layerW.value.set(STUDIO.layers[0].w, STUDIO.layers[1].w * soften, STUDIO.layers[2].w * soften);
    this.fsQuad.material = this.composeMat;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.fsQuad.render(renderer);
  }

  dispose() {
    Object.values(this.t).forEach((x) => x.dispose());
    this.maskMat.dispose(); this.blurMat.dispose(); this.composeMat.dispose();
    this.fsQuad.dispose();
  }
}
