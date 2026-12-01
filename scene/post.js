// Post chain: the scene (MSAA, half-float, alpha kept) -> subtle architectural tilt-shift blur ->
// alpha-preserving HDR highlight bloom (warm lamp halation + sunlit specular sheen) ->
// OutputPass (ACESFilmic tone mapping + sRGB) -> StudioPass (gallery backdrop, grounded silhouette shadow, filmic grade).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { StudioPass } from './studio.js';

const QUAD_VS = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;

const TiltShiftShader = {
  name: 'BotHQTiltShift',
  uniforms: {
    tDiffuse: { value: null },
    dir: { value: new THREE.Vector2(1, 0) },
    focus: { value: 0.5 },
    band: { value: 0.32 },
    falloff: { value: 0.52 },
    strength: { value: 1.0 },
  },
  vertexShader: QUAD_VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 dir;
    uniform float focus, band, falloff, strength;
    varying vec2 vUv;
    void main() {
      float d = max( 0.0, abs( vUv.y - focus ) - band );
      float amt = smoothstep( 0.0, falloff, d );
      vec2 s = dir * strength * amt;
      vec4 c = texture2D( tDiffuse, vUv ) * 0.2270270270;
      c += texture2D( tDiffuse, vUv + s * 1.3846153846 ) * 0.3162162162;
      c += texture2D( tDiffuse, vUv - s * 1.3846153846 ) * 0.3162162162;
      c += texture2D( tDiffuse, vUv + s * 3.2307692308 ) * 0.0702702703;
      c += texture2D( tDiffuse, vUv - s * 3.2307692308 ) * 0.0702702703;
      gl_FragColor = c;
    }`,
};

// Lightweight, alpha-preserving HDR bloom pass: extracts bright HDR lamps & sun glints at quarter-res,
// blurs smoothly across two radii, and adds strictly into RGB inside opaque/premultiplied areas without clobbering alpha.
class SoftBloomPass extends Pass {
  constructor() {
    super();
    this.needsSwap = true;
    this.threshold = 0.96;
    this.strength = 0.18;

    this.extractMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, threshold: { value: this.threshold } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse;
        uniform float threshold;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D( tDiffuse, vUv );
          vec3 col = c.rgb;
          float luma = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
          float knee = 0.25;
          float soft = clamp( ( luma - threshold + knee ) / ( 2.0 * knee ), 0.0, 1.0 );
          float contrib = max( luma - threshold, 0.0 ) + soft * soft * knee;
          vec3 bloom = col * ( contrib / max( luma, 1e-4 ) ) * step( 0.05, c.a );
          gl_FragColor = vec4( min( bloom, vec3( 3.0 ) ), 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });

    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, stepDir: { value: new THREE.Vector2() } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tMap;
        uniform vec2 stepDir;
        varying vec2 vUv;
        void main() {
          vec3 s = texture2D( tMap, vUv ).rgb * 0.1964825501511404;
          s += ( texture2D( tMap, vUv + stepDir * 1.411764705882353 ).rgb + texture2D( tMap, vUv - stepDir * 1.411764705882353 ).rgb ) * 0.2969069646728344;
          s += ( texture2D( tMap, vUv + stepDir * 3.2941176470588234 ).rgb + texture2D( tMap, vUv - stepDir * 3.2941176470588234 ).rgb ) * 0.09447039785044732;
          s += ( texture2D( tMap, vUv + stepDir * 5.176470588235294 ).rgb + texture2D( tMap, vUv - stepDir * 5.176470588235294 ).rgb ) * 0.010381362401148057;
          gl_FragColor = vec4( s, 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });

    this.addMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tBloomA: { value: null }, tBloomB: { value: null }, strength: { value: this.strength } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse, tBloomA, tBloomB;
        uniform float strength;
        varying vec2 vUv;
        void main() {
          vec4 base = texture2D( tDiffuse, vUv );
          vec3 glow = texture2D( tBloomA, vUv ).rgb * 0.55 + texture2D( tBloomB, vUv ).rgb * 0.45;
          // Preserve alpha cleanly; only add gentle halation over the building silhouette
          gl_FragColor = vec4( base.rgb + glow * strength * base.a, base.a );
        }`,
      depthTest: false, depthWrite: false,
    });

    this.quad = new FullScreenQuad(this.extractMat);
    this.rt = null;
    this.setSize(4, 4);
  }

  setSize(w, h) {
    if (this.rt) Object.values(this.rt).forEach((x) => x.dispose());
    const mk = (k) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), {
      type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    this.rt = { a: mk(4), b: mk(4), c: mk(8), d: mk(8) };
  }

  blurPass(renderer, src, dst, dx, dy) {
    this.blurMat.uniforms.tMap.value = src.texture;
    this.blurMat.uniforms.stepDir.value.set(dx / src.width, dy / src.height);
    this.quad.material = this.blurMat;
    renderer.setRenderTarget(dst);
    this.quad.render(renderer);
  }

  render(renderer, writeBuffer, readBuffer) {
    const { a, b, c, d } = this.rt;
    this.extractMat.uniforms.tDiffuse.value = readBuffer.texture;
    this.extractMat.uniforms.threshold.value = this.threshold;
    this.quad.material = this.extractMat;
    renderer.setRenderTarget(a);
    this.quad.render(renderer);

    this.blurPass(renderer, a, b, 1.2, 0);
    this.blurPass(renderer, b, a, 0, 1.2);
    this.blurPass(renderer, a, c, 1.5, 0);
    this.blurPass(renderer, c, d, 0, 1.5);
    this.blurPass(renderer, d, c, 2.2, 0);
    this.blurPass(renderer, c, d, 0, 2.2);

    this.addMat.uniforms.tDiffuse.value = readBuffer.texture;
    this.addMat.uniforms.tBloomA.value = a.texture;
    this.addMat.uniforms.tBloomB.value = d.texture;
    this.addMat.uniforms.strength.value = this.strength;
    this.quad.material = this.addMat;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.quad.render(renderer);
  }

  dispose() {
    if (this.rt) Object.values(this.rt).forEach((x) => x.dispose());
    this.extractMat.dispose();
    this.blurMat.dispose();
    this.addMat.dispose();
    this.quad.dispose();
  }
}

export function tiltShiftEnabled() {
  return new URLSearchParams(location.search).get('tiltshift') !== '0';
}

export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.renderTarget2.dispose();
  composer.renderTarget2 = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType });
  composer.writeBuffer = composer.renderTarget2;
  composer.readBuffer = composer.renderTarget1;

  composer.addPass(new RenderPass(scene, camera));

  const h = new ShaderPass(TiltShiftShader);
  const v = new ShaderPass(TiltShiftShader);
  h.enabled = v.enabled = tiltShiftEnabled();
  composer.addPass(h);
  composer.addPass(v);

  const bloom = new SoftBloomPass();
  composer.addPass(bloom);

  composer.addPass(new OutputPass());
  const studio = new StudioPass(scene, camera);
  composer.addPass(studio);

  const api = {
    composer,
    setMood(night = 0, golden = 0) {
      studio.setMood(night, golden);
      bloom.strength = 0.16 + 0.10 * golden + 0.18 * night;
      bloom.threshold = 0.98 - 0.22 * night;
    },
    setSize(w, hgt) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, hgt);
      const pxW = w * renderer.getPixelRatio(), pxH = hgt * renderer.getPixelRatio();
      h.uniforms.dir.value.set(1 / pxW, 0);
      v.uniforms.dir.value.set(0, 1 / pxH);
      this.base = 0.85 * renderer.getPixelRatio();
      h.uniforms.strength.value = v.uniforms.strength.value = this.base;
    },
    render(focusV, dt, intensity = 1) {
      h.uniforms.focus.value = v.uniforms.focus.value = focusV;
      h.uniforms.strength.value = v.uniforms.strength.value = this.base * intensity;
      composer.render(dt);
    },
  };
  api.setSize(size.x, size.y);
  return api;
}
