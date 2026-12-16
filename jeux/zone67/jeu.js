import { tex as zTex, ledMur as zLedMur, chargerMeubles as zChargerMeubles, meuble as zMeuble, MEUBLES as zMEUBLES } from "./decor.js?v=6";
import { AL, chargerAliens, creerAlien, chargerHumain, creerHumain } from "./aliens.js?v=6";
var vn = Object.defineProperty;
var Da = (s, e, t) => (e in s ? vn(s, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : (s[e] = t));
var Na = (s, e) => {
  for (var t in e) vn(s, t, { get: e[t], enumerable: !0 });
};
var En = (s, e, t) => Da(s, typeof e != "symbol" ? e + "" : e, t);
import * as ee from "three";
import * as Be from "three";
import {
  Clock as er,
  HalfFloatType as tr,
  NoBlending as sr,
  Vector2 as Mn,
  WebGLRenderTarget as or,
} from "three";
var co = {
  name: "CopyShader",
  uniforms: { tDiffuse: { value: null }, opacity: { value: 1 } },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`,
};
import { ShaderMaterial as Tn, UniformsUtils as Ja } from "three";
import {
  BufferGeometry as _a,
  Float32BufferAttribute as wn,
  OrthographicCamera as Za,
  Mesh as Ya,
} from "three";
var vt = class {
    constructor() {
      ((this.isPass = !0), (this.enabled = !0), (this.needsSwap = !0), (this.clear = !1), (this.renderToScreen = !1));
    }
    setSize() {}
    render() {
      console.error("THREE.Pass: .render() must be implemented in derived pass.");
    }
    dispose() {}
  },
  Ka = new Za(-1, 1, 1, -1, 0, 1),
  Ei = class extends _a {
    constructor() {
      (super(),
        this.setAttribute("position", new wn([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)),
        this.setAttribute("uv", new wn([0, 2, 0, 0, 2, 0], 2)));
    }
  },
  Qa = new Ei(),
  qt = class {
    constructor(e) {
      this._mesh = new Ya(Qa, e);
    }
    dispose() {
      this._mesh.geometry.dispose();
    }
    render(e) {
      e.render(this._mesh, Ka);
    }
    get material() {
      return this._mesh.material;
    }
    set material(e) {
      this._mesh.material = e;
    }
  };
var Zt = class extends vt {
  constructor(e, t) {
    (super(),
      (this.textureID = t !== void 0 ? t : "tDiffuse"),
      e instanceof Tn
        ? ((this.uniforms = e.uniforms), (this.material = e))
        : e &&
          ((this.uniforms = Ja.clone(e.uniforms)),
          (this.material = new Tn({
            name: e.name !== void 0 ? e.name : "unspecified",
            defines: Object.assign({}, e.defines),
            uniforms: this.uniforms,
            vertexShader: e.vertexShader,
            fragmentShader: e.fragmentShader,
          }))),
      (this.fsQuad = new qt(this.material)));
  }
  render(e, t, i) {
    (this.uniforms[this.textureID] && (this.uniforms[this.textureID].value = i.texture),
      (this.fsQuad.material = this.material),
      this.renderToScreen
        ? (e.setRenderTarget(null), this.fsQuad.render(e))
        : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this.fsQuad.render(e)));
  }
  dispose() {
    (this.material.dispose(), this.fsQuad.dispose());
  }
};
var Cs = class extends vt {
    constructor(e, t) {
      (super(), (this.scene = e), (this.camera = t), (this.clear = !0), (this.needsSwap = !1), (this.inverse = !1));
    }
    render(e, t, i) {
      let o = e.getContext(),
        n = e.state;
      (n.buffers.color.setMask(!1), n.buffers.depth.setMask(!1), n.buffers.color.setLocked(!0), n.buffers.depth.setLocked(!0));
      let a, r;
      (this.inverse ? ((a = 0), (r = 1)) : ((a = 1), (r = 0)),
        n.buffers.stencil.setTest(!0),
        n.buffers.stencil.setOp(o.REPLACE, o.REPLACE, o.REPLACE),
        n.buffers.stencil.setFunc(o.ALWAYS, a, 4294967295),
        n.buffers.stencil.setClear(r),
        n.buffers.stencil.setLocked(!0),
        e.setRenderTarget(i),
        this.clear && e.clear(),
        e.render(this.scene, this.camera),
        e.setRenderTarget(t),
        this.clear && e.clear(),
        e.render(this.scene, this.camera),
        n.buffers.color.setLocked(!1),
        n.buffers.depth.setLocked(!1),
        n.buffers.color.setMask(!0),
        n.buffers.depth.setMask(!0),
        n.buffers.stencil.setLocked(!1),
        n.buffers.stencil.setFunc(o.EQUAL, 1, 4294967295),
        n.buffers.stencil.setOp(o.KEEP, o.KEEP, o.KEEP),
        n.buffers.stencil.setLocked(!0));
    }
  },
  ho = class extends vt {
    constructor() {
      (super(), (this.needsSwap = !1));
    }
    render(e) {
      (e.state.buffers.stencil.setLocked(!1), e.state.buffers.stencil.setTest(!1));
    }
  };
var uo = class {
  constructor(e, t) {
    if (((this.renderer = e), (this._pixelRatio = e.getPixelRatio()), t === void 0)) {
      let i = e.getSize(new Mn());
      ((this._width = i.width),
        (this._height = i.height),
        (t = new or(this._width * this._pixelRatio, this._height * this._pixelRatio, { type: tr })),
        (t.texture.name = "EffectComposer.rt1"));
    } else ((this._width = t.width), (this._height = t.height));
    ((this.renderTarget1 = t),
      (this.renderTarget2 = t.clone()),
      (this.renderTarget2.texture.name = "EffectComposer.rt2"),
      (this.writeBuffer = this.renderTarget1),
      (this.readBuffer = this.renderTarget2),
      (this.renderToScreen = !0),
      (this.passes = []),
      (this.copyPass = new Zt(co)),
      (this.copyPass.material.blending = sr),
      (this.clock = new er()));
  }
  swapBuffers() {
    let e = this.readBuffer;
    ((this.readBuffer = this.writeBuffer), (this.writeBuffer = e));
  }
  addPass(e) {
    (this.passes.push(e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
  }
  insertPass(e, t) {
    (this.passes.splice(t, 0, e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
  }
  removePass(e) {
    let t = this.passes.indexOf(e);
    t !== -1 && this.passes.splice(t, 1);
  }
  isLastEnabledPass(e) {
    for (let t = e + 1; t < this.passes.length; t++) if (this.passes[t].enabled) return !1;
    return !0;
  }
  render(e) {
    e === void 0 && (e = this.clock.getDelta());
    let t = this.renderer.getRenderTarget(),
      i = !1;
    for (let o = 0, n = this.passes.length; o < n; o++) {
      let a = this.passes[o];
      if (a.enabled !== !1) {
        if (
          ((a.renderToScreen = this.renderToScreen && this.isLastEnabledPass(o)),
          a.render(this.renderer, this.writeBuffer, this.readBuffer, e, i),
          a.needsSwap)
        ) {
          if (i) {
            let r = this.renderer.getContext(),
              l = this.renderer.state.buffers.stencil;
            (l.setFunc(r.NOTEQUAL, 1, 4294967295),
              this.copyPass.render(this.renderer, this.writeBuffer, this.readBuffer, e),
              l.setFunc(r.EQUAL, 1, 4294967295));
          }
          this.swapBuffers();
        }
        Cs !== void 0 && (a instanceof Cs ? (i = !0) : a instanceof ho && (i = !1));
      }
    }
    this.renderer.setRenderTarget(t);
  }
  reset(e) {
    if (e === void 0) {
      let t = this.renderer.getSize(new Mn());
      ((this._pixelRatio = this.renderer.getPixelRatio()),
        (this._width = t.width),
        (this._height = t.height),
        (e = this.renderTarget1.clone()),
        e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
    }
    (this.renderTarget1.dispose(),
      this.renderTarget2.dispose(),
      (this.renderTarget1 = e),
      (this.renderTarget2 = e.clone()),
      (this.writeBuffer = this.renderTarget1),
      (this.readBuffer = this.renderTarget2));
  }
  setSize(e, t) {
    ((this._width = e), (this._height = t));
    let i = this._width * this._pixelRatio,
      o = this._height * this._pixelRatio;
    (this.renderTarget1.setSize(i, o), this.renderTarget2.setSize(i, o));
    for (let n = 0; n < this.passes.length; n++) this.passes[n].setSize(i, o);
  }
  setPixelRatio(e) {
    ((this._pixelRatio = e), this.setSize(this._width, this._height));
  }
  dispose() {
    (this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose());
  }
};
import { Color as ir } from "three";
var fo = class extends vt {
  constructor(e, t, i = null, o = null, n = null) {
    (super(),
      (this.scene = e),
      (this.camera = t),
      (this.overrideMaterial = i),
      (this.clearColor = o),
      (this.clearAlpha = n),
      (this.clear = !0),
      (this.clearDepth = !1),
      (this.needsSwap = !1),
      (this._oldClearColor = new ir()));
  }
  render(e, t, i) {
    let o = e.autoClear;
    e.autoClear = !1;
    let n, a;
    (this.overrideMaterial !== null && ((a = this.scene.overrideMaterial), (this.scene.overrideMaterial = this.overrideMaterial)),
      this.clearColor !== null && (e.getClearColor(this._oldClearColor), e.setClearColor(this.clearColor, e.getClearAlpha())),
      this.clearAlpha !== null && ((n = e.getClearAlpha()), e.setClearAlpha(this.clearAlpha)),
      this.clearDepth == !0 && e.clearDepth(),
      e.setRenderTarget(this.renderToScreen ? null : i),
      this.clear === !0 && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil),
      e.render(this.scene, this.camera),
      this.clearColor !== null && e.setClearColor(this._oldClearColor),
      this.clearAlpha !== null && e.setClearAlpha(n),
      this.overrideMaterial !== null && (this.scene.overrideMaterial = a),
      (e.autoClear = o));
  }
};
import {
  AdditiveBlending as ar,
  Color as kn,
  HalfFloatType as wi,
  MeshBasicMaterial as rr,
  ShaderMaterial as po,
  UniformsUtils as Sn,
  Vector2 as Ot,
  Vector3 as zs,
  WebGLRenderTarget as Ti,
} from "three";
import { Color as nr } from "three";
var Rn = {
  name: "LuminosityHighPassShader",
  shaderID: "luminosityHighPass",
  uniforms: {
    tDiffuse: { value: null },
    luminosityThreshold: { value: 1 },
    smoothWidth: { value: 1 },
    defaultColor: { value: new nr(0) },
    defaultOpacity: { value: 0 },
  },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`,
};
var rs = class s extends vt {
  constructor(e, t, i, o) {
    (super(),
      (this.strength = t !== void 0 ? t : 1),
      (this.radius = i),
      (this.threshold = o),
      (this.resolution = e !== void 0 ? new Ot(e.x, e.y) : new Ot(256, 256)),
      (this.clearColor = new kn(0, 0, 0)),
      (this.renderTargetsHorizontal = []),
      (this.renderTargetsVertical = []),
      (this.nMips = 5));
    let n = Math.round(this.resolution.x / 2),
      a = Math.round(this.resolution.y / 2);
    ((this.renderTargetBright = new Ti(n, a, { type: wi })),
      (this.renderTargetBright.texture.name = "UnrealBloomPass.bright"),
      (this.renderTargetBright.texture.generateMipmaps = !1));
    for (let c = 0; c < this.nMips; c++) {
      let u = new Ti(n, a, { type: wi });
      ((u.texture.name = "UnrealBloomPass.h" + c), (u.texture.generateMipmaps = !1), this.renderTargetsHorizontal.push(u));
      let p = new Ti(n, a, { type: wi });
      ((p.texture.name = "UnrealBloomPass.v" + c),
        (p.texture.generateMipmaps = !1),
        this.renderTargetsVertical.push(p),
        (n = Math.round(n / 2)),
        (a = Math.round(a / 2)));
    }
    let r = Rn;
    ((this.highPassUniforms = Sn.clone(r.uniforms)),
      (this.highPassUniforms.luminosityThreshold.value = o),
      (this.highPassUniforms.smoothWidth.value = 0.01),
      (this.materialHighPassFilter = new po({
        uniforms: this.highPassUniforms,
        vertexShader: r.vertexShader,
        fragmentShader: r.fragmentShader,
      })),
      (this.separableBlurMaterials = []));
    let l = [3, 5, 7, 9, 11];
    ((n = Math.round(this.resolution.x / 2)), (a = Math.round(this.resolution.y / 2)));
    for (let c = 0; c < this.nMips; c++)
      (this.separableBlurMaterials.push(this.getSeperableBlurMaterial(l[c])),
        (this.separableBlurMaterials[c].uniforms.invSize.value = new Ot(1 / n, 1 / a)),
        (n = Math.round(n / 2)),
        (a = Math.round(a / 2)));
    ((this.compositeMaterial = this.getCompositeMaterial(this.nMips)),
      (this.compositeMaterial.uniforms.blurTexture1.value = this.renderTargetsVertical[0].texture),
      (this.compositeMaterial.uniforms.blurTexture2.value = this.renderTargetsVertical[1].texture),
      (this.compositeMaterial.uniforms.blurTexture3.value = this.renderTargetsVertical[2].texture),
      (this.compositeMaterial.uniforms.blurTexture4.value = this.renderTargetsVertical[3].texture),
      (this.compositeMaterial.uniforms.blurTexture5.value = this.renderTargetsVertical[4].texture),
      (this.compositeMaterial.uniforms.bloomStrength.value = t),
      (this.compositeMaterial.uniforms.bloomRadius.value = 0.1));
    let h = [1, 0.8, 0.6, 0.4, 0.2];
    ((this.compositeMaterial.uniforms.bloomFactors.value = h),
      (this.bloomTintColors = [new zs(1, 1, 1), new zs(1, 1, 1), new zs(1, 1, 1), new zs(1, 1, 1), new zs(1, 1, 1)]),
      (this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors));
    let f = co;
    ((this.copyUniforms = Sn.clone(f.uniforms)),
      (this.blendMaterial = new po({
        uniforms: this.copyUniforms,
        vertexShader: f.vertexShader,
        fragmentShader: f.fragmentShader,
        blending: ar,
        depthTest: !1,
        depthWrite: !1,
        transparent: !0,
      })),
      (this.enabled = !0),
      (this.needsSwap = !1),
      (this._oldClearColor = new kn()),
      (this.oldClearAlpha = 1),
      (this.basic = new rr()),
      (this.fsQuad = new qt(null)));
  }
  dispose() {
    for (let e = 0; e < this.renderTargetsHorizontal.length; e++) this.renderTargetsHorizontal[e].dispose();
    for (let e = 0; e < this.renderTargetsVertical.length; e++) this.renderTargetsVertical[e].dispose();
    this.renderTargetBright.dispose();
    for (let e = 0; e < this.separableBlurMaterials.length; e++) this.separableBlurMaterials[e].dispose();
    (this.compositeMaterial.dispose(), this.blendMaterial.dispose(), this.basic.dispose(), this.fsQuad.dispose());
  }
  setSize(e, t) {
    let i = Math.round(e / 2),
      o = Math.round(t / 2);
    this.renderTargetBright.setSize(i, o);
    for (let n = 0; n < this.nMips; n++)
      (this.renderTargetsHorizontal[n].setSize(i, o),
        this.renderTargetsVertical[n].setSize(i, o),
        (this.separableBlurMaterials[n].uniforms.invSize.value = new Ot(1 / i, 1 / o)),
        (i = Math.round(i / 2)),
        (o = Math.round(o / 2)));
  }
  render(e, t, i, o, n) {
    (e.getClearColor(this._oldClearColor), (this.oldClearAlpha = e.getClearAlpha()));
    let a = e.autoClear;
    ((e.autoClear = !1),
      e.setClearColor(this.clearColor, 0),
      n && e.state.buffers.stencil.setTest(!1),
      this.renderToScreen &&
        ((this.fsQuad.material = this.basic), (this.basic.map = i.texture), e.setRenderTarget(null), e.clear(), this.fsQuad.render(e)),
      (this.highPassUniforms.tDiffuse.value = i.texture),
      (this.highPassUniforms.luminosityThreshold.value = this.threshold),
      (this.fsQuad.material = this.materialHighPassFilter),
      e.setRenderTarget(this.renderTargetBright),
      e.clear(),
      this.fsQuad.render(e));
    let r = this.renderTargetBright;
    for (let l = 0; l < this.nMips; l++)
      ((this.fsQuad.material = this.separableBlurMaterials[l]),
        (this.separableBlurMaterials[l].uniforms.colorTexture.value = r.texture),
        (this.separableBlurMaterials[l].uniforms.direction.value = s.BlurDirectionX),
        e.setRenderTarget(this.renderTargetsHorizontal[l]),
        e.clear(),
        this.fsQuad.render(e),
        (this.separableBlurMaterials[l].uniforms.colorTexture.value = this.renderTargetsHorizontal[l].texture),
        (this.separableBlurMaterials[l].uniforms.direction.value = s.BlurDirectionY),
        e.setRenderTarget(this.renderTargetsVertical[l]),
        e.clear(),
        this.fsQuad.render(e),
        (r = this.renderTargetsVertical[l]));
    ((this.fsQuad.material = this.compositeMaterial),
      (this.compositeMaterial.uniforms.bloomStrength.value = this.strength),
      (this.compositeMaterial.uniforms.bloomRadius.value = this.radius),
      (this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors),
      e.setRenderTarget(this.renderTargetsHorizontal[0]),
      e.clear(),
      this.fsQuad.render(e),
      (this.fsQuad.material = this.blendMaterial),
      (this.copyUniforms.tDiffuse.value = this.renderTargetsHorizontal[0].texture),
      n && e.state.buffers.stencil.setTest(!0),
      this.renderToScreen ? (e.setRenderTarget(null), this.fsQuad.render(e)) : (e.setRenderTarget(i), this.fsQuad.render(e)),
      e.setClearColor(this._oldClearColor, this.oldClearAlpha),
      (e.autoClear = a));
  }
  getSeperableBlurMaterial(e) {
    let t = [];
    for (let i = 0; i < e; i++) t.push((0.39894 * Math.exp((-0.5 * i * i) / (e * e))) / e);
    return new po({
      defines: { KERNEL_RADIUS: e },
      uniforms: {
        colorTexture: { value: null },
        invSize: { value: new Ot(0.5, 0.5) },
        direction: { value: new Ot(0.5, 0.5) },
        gaussianCoefficients: { value: t },
      },
      vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
      fragmentShader: `#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`,
    });
  }
  getCompositeMaterial(e) {
    return new po({
      defines: { NUM_MIPS: e },
      uniforms: {
        blurTexture1: { value: null },
        blurTexture2: { value: null },
        blurTexture3: { value: null },
        blurTexture4: { value: null },
        blurTexture5: { value: null },
        bloomStrength: { value: 1 },
        bloomFactors: { value: null },
        bloomTintColors: { value: null },
        bloomRadius: { value: 0 },
      },
      vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
      fragmentShader: `varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`,
    });
  }
};
rs.BlurDirectionX = new Ot(1, 0);
rs.BlurDirectionY = new Ot(0, 1);
import {
  ColorManagement as lr,
  RawShaderMaterial as cr,
  UniformsUtils as hr,
  LinearToneMapping as ur,
  ReinhardToneMapping as fr,
  CineonToneMapping as dr,
  AgXToneMapping as pr,
  ACESFilmicToneMapping as mr,
  NeutralToneMapping as br,
  SRGBTransfer as gr,
} from "three";
var Hn = {
  name: "OutputShader",
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 } },
  vertexShader: `
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`,
};
var mo = class extends vt {
  constructor() {
    super();
    let e = Hn;
    ((this.uniforms = hr.clone(e.uniforms)),
      (this.material = new cr({ name: e.name, uniforms: this.uniforms, vertexShader: e.vertexShader, fragmentShader: e.fragmentShader })),
      (this.fsQuad = new qt(this.material)),
      (this._outputColorSpace = null),
      (this._toneMapping = null));
  }
  render(e, t, i) {
    ((this.uniforms.tDiffuse.value = i.texture),
      (this.uniforms.toneMappingExposure.value = e.toneMappingExposure),
      (this._outputColorSpace !== e.outputColorSpace || this._toneMapping !== e.toneMapping) &&
        ((this._outputColorSpace = e.outputColorSpace),
        (this._toneMapping = e.toneMapping),
        (this.material.defines = {}),
        lr.getTransfer(this._outputColorSpace) === gr && (this.material.defines.SRGB_TRANSFER = ""),
        this._toneMapping === ur
          ? (this.material.defines.LINEAR_TONE_MAPPING = "")
          : this._toneMapping === fr
            ? (this.material.defines.REINHARD_TONE_MAPPING = "")
            : this._toneMapping === dr
              ? (this.material.defines.CINEON_TONE_MAPPING = "")
              : this._toneMapping === mr
                ? (this.material.defines.ACES_FILMIC_TONE_MAPPING = "")
                : this._toneMapping === pr
                  ? (this.material.defines.AGX_TONE_MAPPING = "")
                  : this._toneMapping === br && (this.material.defines.NEUTRAL_TONE_MAPPING = ""),
        (this.material.needsUpdate = !0)),
      this.renderToScreen === !0
        ? (e.setRenderTarget(null), this.fsQuad.render(e))
        : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this.fsQuad.render(e)));
  }
  dispose() {
    (this.material.dispose(), this.fsQuad.dispose());
  }
};
var yr = {
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      vignette: { value: 1.05 },
      grain: { value: 0.05 },
      ca: { value: 1.1e-3 },
      tint: { value: new Be.Vector3(1, 1, 1) },
      sat: { value: 1.2 },
      flash: { value: new Be.Vector4(1, 1, 1, 0) },
      alarm: { value: 0 },
      fade: { value: 0 },
      warp: { value: 0 },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time,vignette,grain,ca,sat,alarm,fade,warp;
    uniform vec3 tint; uniform vec4 flash;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c=vUv-.5; float r2=dot(c,c);
      vec2 uv=vUv+c*warp*(r2*2.-.3)+vec2(sin(vUv.y*40.+time*9.)*.004*warp,0.);
      float k=ca*(1.+r2*5.+alarm*2.+warp*8.);
      vec3 col=vec3(texture2D(tDiffuse,uv+c*k).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-c*k).b);
      float l=dot(col,vec3(.299,.587,.114));
      col=mix(vec3(l),col,sat)*tint;
      col=mix(col,col*col*(3.-2.*col),.28);                     // courbe en S douce
      col+=vec3(.022,.004,.04)*(1.-l);                         // ombres teint\xE9es violet
      col*=1.-smoothstep(.18,.86,r2*vignette*1.75)*.72;
      col+=alarm*vec3(.12,.0,.0)*(.5+.5*sin(time*7.))*smoothstep(.1,.5,r2);
      col+=(h(vUv*vec2(1731.,977.)+fract(time)*91.)-.5)*grain;
      col=mix(col,flash.rgb,flash.a);
      col*=1.-fade;
      gl_FragColor=vec4(col,1.);
    }`,
  },
  xr = {
    uniforms: { tDiffuse: { value: null } },
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader:
      "varying vec2 vUv; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,vUv); c.rgb=(c.r==c.r&&c.g==c.g&&c.b==c.b)?min(c.rgb,vec3(24.)):vec3(0.); gl_FragColor=c; }",
  };
function $n(s) {
  let e = new Be.WebGLRenderer({ canvas: s, antialias: !1, powerPreference: "high-performance", stencil: !1 });
  ((e.toneMapping = Be.ACESFilmicToneMapping),
    (e.toneMappingExposure = 1),
    (e.shadowMap.enabled = !0),
    (e.shadowMap.type = Be.PCFSoftShadowMap),
    (e.shadowMap.autoUpdate = !1),
    e.setClearColor(0, 1));
  let t = new Be.Scene(),
    i = new Be.PerspectiveCamera(70, 1, 0.05, 700);
  (i.layers.enable(1), t.add(i));
  let o = new Be.WebGLRenderTarget(4, 4, { type: Be.HalfFloatType, samples: 4 }),
    n = new uo(e, o),
    a = new fo(t, i),
    r = new rs(new Be.Vector2(256, 256), 0.45, 0.55, 1.05),
    l = new mo(),
    h = new Zt(yr);
  (n.addPass(a), n.addPass(new Zt(xr)), n.addPass(r), n.addPass(l), n.addPass(h));
  let f = {
    rt: new Be.WebGLRenderTarget(4, 4, { type: Be.HalfFloatType, depthBuffer: !0 }),
    cam: new Be.PerspectiveCamera(),
    matrix: { value: new Be.Matrix4() },
    tex: { value: null },
    on: { value: 1 },
    hide: [],
  };
  ((f.tex.value = f.rt.texture), f.cam.layers.set(0));
  let c = new Be.Vector3(),
    u = new Be.Vector3(),
    p = new Be.Vector3();
  function g() {
    i.updateMatrixWorld();
    let E = f.cam;
    (c.setFromMatrixPosition(i.matrixWorld),
      u.set(0, 0, -1).transformDirection(i.matrixWorld).add(c),
      p.set(0, 1, 0).transformDirection(i.matrixWorld),
      E.position.set(c.x, -c.y, c.z),
      E.up.set(p.x, -p.y, p.z),
      E.lookAt(u.x, -u.y, u.z),
      (E.near = i.near),
      (E.far = i.far),
      E.projectionMatrix.copy(i.projectionMatrix),
      E.projectionMatrixInverse.copy(i.projectionMatrixInverse),
      E.updateMatrixWorld(),
      f.matrix.value
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(E.projectionMatrix)
        .multiply(E.matrixWorldInverse),
      f.hide.forEach((k) => (k.visible = !1)),
      v.mirrorPre && v.mirrorPre(!0));
    let S = e.getRenderTarget();
    (e.setRenderTarget(f.rt),
      e.clear(),
      e.render(t, E),
      e.setRenderTarget(S),
      f.hide.forEach((k) => (k.visible = !0)),
      v.mirrorPre && v.mirrorPre(!1));
  }
  let x = {
      low: { pr: 0.75, msaa: 0, mir: 0, bloom: 0.32 },
      med: { pr: 1, msaa: 2, mir: 0.33, bloom: 0.44 },
      high: { pr: 1.5, msaa: 4, mir: 0.5, bloom: 0.52 },
    },
    v = {
      renderer: e,
      scene: t,
      camera: i,
      composer: n,
      bloom: r,
      fin: h,
      mirror: f,
      quality: "high",
      frame: 0,
      resize() {
        let E = innerWidth,
          S = innerHeight,
          k = x[v.quality],
          B = Math.min(devicePixelRatio || 1, k.pr);
        (e.setPixelRatio(B),
          e.setSize(E, S, !1),
          n.setPixelRatio(B),
          n.setSize(E, S),
          (i.aspect = E / S),
          (i.fov = E < S ? 82 : 70),
          i.updateProjectionMatrix(),
          k.mir && f.rt.setSize(Math.ceil(E * B * k.mir), Math.ceil(S * B * k.mir)),
          r.resolution.set(E / 2, S / 2));
      },
      setQuality(E) {
        v.quality = E;
        let S = x[E];
        ((o.samples = S.msaa),
          (n.renderTarget1.samples = S.msaa),
          (n.renderTarget2.samples = S.msaa),
          n.renderTarget1.dispose(),
          n.renderTarget2.dispose(),
          (r.strength = S.bloom),
          (f.on.value = S.mir ? 1 : 0),
          (h.uniforms.grain.value = E === "low" ? 0.03 : 0.05),
          v.resize());
      },
      render(E) {
        (v.frame++,
          (h.uniforms.time.value = E),
          !v.skip && !v.mirrorOff && f.on.value && (v.quality === "high" || v.frame % 2 === 0) && g(),
          v.skip || n.render());
      },
      captureEnv(E) {
        let S = new Be.WebGLCubeRenderTarget(256, { type: Be.HalfFloatType, generateMipmaps: !1 }),
          k = new Be.CubeCamera(0.2, 80, S);
        (k.position.copy(E), t.add(k));
        let B = t.environment;
        t.environment = null;
        let U = e.toneMapping;
        ((e.toneMapping = Be.NoToneMapping), k.update(e, t), (e.toneMapping = U));
        let w = new Be.PMREMGenerator(e),
          F = w.fromCubemap(S.texture);
        ((t.environment = F.texture), t.remove(k), B && B.dispose(), S.dispose(), w.dispose());
      },
    };
  return (addEventListener("resize", () => v.resize()), v);
}
import * as de from "three";
import {
  BufferAttribute as vr,
  BufferGeometry as Er,
  Float32BufferAttribute as Al,
  InstancedBufferAttribute as Il,
  InterleavedBuffer as Bl,
  InterleavedBufferAttribute as Gl,
  TriangleFanDrawMode as Ll,
  TriangleStripDrawMode as ql,
  TrianglesDrawMode as Ol,
  Vector3 as Xl,
} from "three";
function bo(s, e = !1) {
  let t = s[0].index !== null,
    i = new Set(Object.keys(s[0].attributes)),
    o = new Set(Object.keys(s[0].morphAttributes)),
    n = {},
    a = {},
    r = s[0].morphTargetsRelative,
    l = new Er(),
    h = 0;
  for (let f = 0; f < s.length; ++f) {
    let c = s[f],
      u = 0;
    if (t !== (c.index !== null))
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
            f +
            ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.",
        ),
        null
      );
    for (let p in c.attributes) {
      if (!i.has(p))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              f +
              '. All geometries must have compatible attributes; make sure "' +
              p +
              '" attribute exists among all geometries, or in none of them.',
          ),
          null
        );
      (n[p] === void 0 && (n[p] = []), n[p].push(c.attributes[p]), u++);
    }
    if (u !== i.size)
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
            f +
            ". Make sure all geometries have the same number of attributes.",
        ),
        null
      );
    if (r !== c.morphTargetsRelative)
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
            f +
            ". .morphTargetsRelative must be consistent throughout all geometries.",
        ),
        null
      );
    for (let p in c.morphAttributes) {
      if (!o.has(p))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              f +
              ".  .morphAttributes must be consistent throughout all geometries.",
          ),
          null
        );
      (a[p] === void 0 && (a[p] = []), a[p].push(c.morphAttributes[p]));
    }
    if (e) {
      let p;
      if (t) p = c.index.count;
      else if (c.attributes.position !== void 0) p = c.attributes.position.count;
      else
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              f +
              ". The geometry must have either an index or a position attribute",
          ),
          null
        );
      (l.addGroup(h, p, f), (h += p));
    }
  }
  if (t) {
    let f = 0,
      c = [];
    for (let u = 0; u < s.length; ++u) {
      let p = s[u].index;
      for (let g = 0; g < p.count; ++g) c.push(p.getX(g) + f);
      f += s[u].attributes.position.count;
    }
    l.setIndex(c);
  }
  for (let f in n) {
    let c = Cn(n[f]);
    if (!c)
      return (console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + f + " attribute."), null);
    l.setAttribute(f, c);
  }
  for (let f in a) {
    let c = a[f][0].length;
    if (c === 0) break;
    ((l.morphAttributes = l.morphAttributes || {}), (l.morphAttributes[f] = []));
    for (let u = 0; u < c; ++u) {
      let p = [];
      for (let x = 0; x < a[f].length; ++x) p.push(a[f][x][u]);
      let g = Cn(p);
      if (!g)
        return (
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + f + " morphAttribute."),
          null
        );
      l.morphAttributes[f].push(g);
    }
  }
  return l;
}
function Cn(s) {
  let e,
    t,
    i,
    o = -1,
    n = 0;
  for (let h = 0; h < s.length; ++h) {
    let f = s[h];
    if ((e === void 0 && (e = f.array.constructor), e !== f.array.constructor))
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.",
        ),
        null
      );
    if ((t === void 0 && (t = f.itemSize), t !== f.itemSize))
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.",
        ),
        null
      );
    if ((i === void 0 && (i = f.normalized), i !== f.normalized))
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.",
        ),
        null
      );
    if ((o === -1 && (o = f.gpuType), o !== f.gpuType))
      return (
        console.error(
          "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.",
        ),
        null
      );
    n += f.count * t;
  }
  let a = new e(n),
    r = new vr(a, t, i),
    l = 0;
  for (let h = 0; h < s.length; ++h) {
    let f = s[h];
    if (f.isInterleavedBufferAttribute) {
      let c = l / t;
      for (let u = 0, p = f.count; u < p; u++)
        for (let g = 0; g < t; g++) {
          let x = f.getComponent(u, g);
          r.setComponent(u + c, g, x);
        }
    } else a.set(f.array, l);
    l += f.count * t;
  }
  return (o !== void 0 && (r.gpuType = o), r);
}
import * as ls from "three";
var Te = (s, e = 0, t = 1) => Math.min(t, Math.max(e, s)),
  et = (s, e, t) => s + (e - s) * t,
  it = (s, e, t, i) => et(s, e, 1 - Math.exp(-t * i)),
  G = Math.PI * 2,
  Ie = {
    linear: (s) => s,
    in: (s) => s * s * s,
    out: (s) => 1 - (1 - s) ** 3,
    inOut: (s) => s * s * (3 - 2 * s),
    expo: (s) => (s >= 1 ? 1 : 1 - 2 ** (-10 * s)),
    back: (s) => 1 + (1.70158 + 1) * (s - 1) ** 3 + 1.70158 * (s - 1) ** 2,
    bounce: (s) =>
      s < 1 / 2.75
        ? 7.5625 * s * s
        : s < 2 / 2.75
          ? 7.5625 * (s -= 1.5 / 2.75) * s + 0.75
          : s < 2.5 / 2.75
            ? 7.5625 * (s -= 2.25 / 2.75) * s + 0.9375
            : 7.5625 * (s -= 2.625 / 2.75) * s + 0.984375,
  },
  $ = (s = 1, e) => (e === void 0 ? Math.random() * s : s + Math.random() * (e - s)),
  Ke = (s) => Math.floor(Math.random() * s),
  We = (s) => s[Ke(s.length)],
  Yt = (s) => {
    for (let e = s.length - 1; e > 0; e--) {
      let t = Ke(e + 1);
      [s[e], s[t]] = [s[t], s[e]];
    }
    return s;
  },
  zn = "$",
  Ps = (s) => (zn = s),
  Q = (s) =>
    Math.round(s)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F") +
    "\xA0" +
    zn,
  go = [];
function ge(s, e, t = Ie.inOut) {
  return new Promise((i) => {
    (go.push({ t: 0, dur: s, fn: e, e: t, res: i }), e(t(0)));
  });
}
var we = (s) => ge(s, () => {}, Ie.linear);
function Mi(s) {
  let e = go;
  go = [];
  for (let t of e) {
    t.t += s;
    let i = Math.min(1, t.t / t.dur);
    (t.fn(t.e(i)), i >= 1 ? t.res() : go.push(t));
  }
}
function xe(s, e = s) {
  let t = document.createElement("canvas");
  return ((t.width = s), (t.height = e), { c: t, g: t.getContext("2d") });
}
var O = {
  neon: '"Tilt Neon","Bungee","Impact",sans-serif',
  deco: '"Bungee","Impact",sans-serif',
  body: '"Barlow Condensed","Arial Narrow",sans-serif',
  mono: '"Share Tech Mono","Courier New",monospace',
};
function ve(s, { rep: e, srgb: t = !0, aniso: i = 8 } = {}) {
  let o = new ls.CanvasTexture(s);
  return (
    t && (o.colorSpace = ls.SRGBColorSpace),
    (o.anisotropy = i),
    e && ((o.wrapS = o.wrapT = ls.RepeatWrapping), o.repeat.set(e[0], e[1])),
    o
  );
}
function Et(s, e, t, i, o, n, a = 3) {
  (s.save(), (s.strokeStyle = n), (s.lineWidth = a), (s.lineCap = "round"));
  for (let r = 0; r < o; r++) {
    let l = (r / o) * G,
      h = r % 2 ? i : i * 0.55;
    (s.beginPath(),
      s.moveTo(e + Math.cos(l) * i * 0.12, t + Math.sin(l) * i * 0.12),
      s.lineTo(e + Math.cos(l) * h, t + Math.sin(l) * h),
      s.stroke(),
      s.beginPath(),
      s.arc(e + Math.cos(l) * h, t + Math.sin(l) * h, a * 1.2, 0, G),
      (s.fillStyle = n),
      s.fill());
  }
  s.restore();
}
function An(s, e, t, i, o, n = 0.12) {
  s.save();
  for (let a = 0; a < i; a++) ((s.fillStyle = We(o)), (s.globalAlpha = $(n)), s.fillRect($(e), $(t), $(1, 3), $(1, 3)));
  s.restore();
}
function In() {
  let { c: e, g: t } = xe(1024);
  ((t.fillStyle = "#0d0619"), t.fillRect(0, 0, 1024, 1024));
  // trame fine : losanges dorés très discrets, motif art-déco moderne
  t.lineWidth = 2;
  for (let k = -1024; k < 2048; k += 128) {
    ((t.strokeStyle = "rgba(201,150,60,.16)"), t.beginPath(), t.moveTo(k, 0), t.lineTo(k + 1024, 1024), t.stroke(), t.beginPath(), t.moveTo(k, 1024), t.lineTo(k + 1024, 0), t.stroke());
  }
  for (let x = 0; x < 1024; x += 128)
    for (let y = 0; y < 1024; y += 128) {
      let cx = x + 64, cy = y + 64;
      ((t.fillStyle = "rgba(120,40,160,.35)"), t.beginPath(), t.moveTo(cx, cy - 34), t.lineTo(cx + 34, cy), t.lineTo(cx, cy + 34), t.lineTo(cx - 34, cy), t.fill());
      ((t.strokeStyle = "rgba(255,61,154,.28)"), (t.lineWidth = 2), t.stroke());
      ((t.fillStyle = "rgba(255,210,63,.35)"), t.beginPath(), t.arc(cx, cy, 5, 0, G), t.fill());
    }
  return (An(t, 1024, 1024, 12e4, ["#000", "#2a1440", "#3a1a50"], 0.18), ve(e, { rep: [16, 12], aniso: 12 }));
}
function Bn() {
  let { c: s, g: e } = xe(256);
  ((e.fillStyle = "#808080"), e.fillRect(0, 0, 256, 256));
  for (let t = 0; t < 26e3; t++) {
    let i = Ke(255);
    ((e.fillStyle = `rgb(${i},${i},${i})`), e.fillRect($(256), $(256), 1.6, 1.6));
  }
  return ve(s, { rep: [52, 40], srgb: !1 });
}
function Gn() {
  let { c: e, g: t } = xe(1024),
    i = xe(1024);
  ((t.fillStyle = "#10161b"), t.fillRect(0, 0, 1024, 1024), (i.g.fillStyle = "#272727"), i.g.fillRect(0, 0, 1024, 1024));
  for (let a = 0; a < 60; a++) {
    let r = $(1024),
      l = $(1024),
      h = $(G),
      f = We(["#c9a24f", "#6f8a8c", "#e8e0cc", "#355"]);
    ((t.strokeStyle = f), (t.globalAlpha = $(0.08, 0.5)), (t.lineWidth = $(0.5, 2.6)), t.beginPath(), t.moveTo(r, l));
    for (let c = 0; c < 70; c++) ((h += $(-0.5, 0.5)), (r += Math.cos(h) * 16), (l += Math.sin(h) * 16), t.lineTo(r, l));
    t.stroke();
  }
  t.globalAlpha = 1;
  for (let a = 0; a < 2; a++)
    for (let r of [t, i.g])
      ((r.fillStyle = r === t ? "#c79a3e" : "#555"), r.fillRect(a * 512 - 3, 0, 6, 1024), r.fillRect(0, a * 512 - 3, 1024, 6));
  let o = ve(e, { rep: [1, 1], aniso: 12 }),
    n = ve(i.c, { rep: [1, 1], srgb: !1 });
  return { map: o, rough: n };
}
function As(s = "#3a1d10") {
  let { c: e, g: t } = xe(512);
  ((t.fillStyle = s), t.fillRect(0, 0, 512, 512));
  for (let i = 0; i < 420; i++) {
    ((t.strokeStyle = i % 3 ? "rgba(0,0,0,.22)" : "rgba(255,120,220,.08)"), (t.lineWidth = $(0.5, 2.4)));
    let o = $(512),
      n = $(4, 14);
    (t.beginPath(), t.moveTo(o, 0), t.bezierCurveTo(o + n, 170, o - n, 340, o, 512), t.stroke());
  }
  return ve(e, { rep: [1, 1] });
}
function Ln() {
  let { c: t, g: i } = xe(1024, 1024),
    o = xe(1024, 1024),
    n = i.createLinearGradient(0, 0, 0, 1024);
  (n.addColorStop(0, "#120828"),
    n.addColorStop(0.55, "#2a0f4a"),
    n.addColorStop(0.56, "#2a0a26"),
    n.addColorStop(1, "#160614"),
    (i.fillStyle = n),
    i.fillRect(0, 0, 1024, 1024),
    (o.g.fillStyle = "#888"),
    o.g.fillRect(0, 0, 1024, 1024));
  for (let a = 0; a < 1024; a += 64) {
    ((i.fillStyle = "rgba(0,0,0,.55)"),
      i.fillRect(a, 1024 * 0.56, 4, 1024),
      (o.g.fillStyle = "#222"),
      o.g.fillRect(a, 1024 * 0.56, 5, 1024));
    for (let r = 0; r < 14; r++) {
      ((i.strokeStyle = "rgba(255,90,200,.05)"), i.beginPath());
      let l = a + $(64);
      (i.moveTo(l, 1024 * 0.56), i.lineTo(l + $(-3, 3), 1024), i.stroke());
    }
  }
  ((i.fillStyle = "#ffd23f"), i.fillRect(0, 1024 * 0.548, 1024, 10), i.fillRect(0, 1010, 1024, 14), (i.globalAlpha = 0.3));
  for (let a = 0; a < 2; a++) {
    let r = 256 + a * 512,
      l = 270;
    ((i.strokeStyle = a ? "#ff3d9a" : "#33e6ff"), (i.lineWidth = 4));
    for (let h = 0; h < 3; h++) (i.beginPath(), i.ellipse(r, l, 165, 58, (h * Math.PI) / 3, 0, G), i.stroke());
    Et(i, r, l, 54, 12, "#ffd23f", 3);
  }
  return ((i.globalAlpha = 1), { map: ve(t, { rep: [1, 1], aniso: 12 }), bump: ve(o.c, { rep: [1, 1], srgb: !1 }) });
}
function qn() {
  let { c: s, g: e } = xe(512);
  return (
    (e.fillStyle = "#100622"),
    e.fillRect(0, 0, 512, 512),
    (e.strokeStyle = "#2a1050"),
    (e.lineWidth = 16),
    e.strokeRect(0, 0, 512, 512),
    (e.strokeStyle = "#ff3d9a"),
    (e.lineWidth = 3),
    e.strokeRect(36, 36, 440, 440),
    ve(s, { rep: [12, 9] })
  );
}
function ki(s, e) {
  let { c: t, g: i } = xe(512);
  return ((i.fillStyle = s), i.fillRect(0, 0, 512, 512), An(i, 512, 512, 6e4, [e, "#fff"], 0.1), ve(t, { rep: [3, 3] }));
}
function On() {
  let { c: t, g: i } = xe(2048, 1024),
    o = i.createLinearGradient(0, 0, 0, 1024);
  (o.addColorStop(0, "#05020f"),
    o.addColorStop(0.36, "#1a0a40"),
    o.addColorStop(0.47, "#7a1a6a"),
    o.addColorStop(0.495, "#ff3d9a"),
    o.addColorStop(0.505, "#ffd23f"),
    o.addColorStop(0.512, "#110a10"),
    o.addColorStop(1, "#040305"),
    (i.fillStyle = o),
    i.fillRect(0, 0, 2048, 1024));
  for (let a = 0; a < 2600; a++) {
    i.fillStyle = `rgba(255,${200 + Ke(55)},${200 + Ke(55)},${$(0.15, 1)})`;
    let r = $(0.5, 1.9);
    i.fillRect($(2048), $(1024 * 0.47), r, r);
  }
  i.fillStyle = "#0a0509";
  let n = 0;
  for (i.beginPath(), i.moveTo(0, 1024 * 0.53); n < 2048; ) {
    let a = $(40, 200),
      r = $(6, 64);
    (i.lineTo(n + 8, 1024 * 0.51 - r),
      i.lineTo(n + a - 8, 1024 * 0.51 - r),
      i.lineTo(n + a, 1024 * 0.51),
      (n += a + $(0, 90)),
      i.lineTo(n, 1024 * 0.51));
  }
  return (i.lineTo(2048, 1024), i.lineTo(0, 1024), i.fill(), ve(t, { aniso: 4 }));
}
function Xn(s) {
  let { c: i, g: o } = xe(512, 768),
    n = [
      ["#e8573f", "#f6e6c6", "#0b2730", "THE GREYS", "Revue de minuit", "Salle Orbite \xB7 23h"],
      ["#17a398", "#f6e6c6", "#35183c", "BIG ZORG", "et son orchestre", "Tous les soirs \xB7 21h"],
      ["#d9a441", "#0b2730", "#e8573f", "NUIT DU", "GRAND ENL\xC8VEMENT", "Entr\xE9e libre \xB7 Sortie incertaine"],
    ][s % 3];
  ((o.fillStyle = n[0]), o.fillRect(0, 0, 512, 768));
  for (let a = 0; a < 18; a++) {
    ((o.fillStyle = a % 2 ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.05)"), o.beginPath(), o.moveTo(512 / 2, 330));
    let r = (a / 18) * G,
      l = ((a + 1) / 18) * G;
    (o.lineTo(512 / 2 + Math.cos(r) * 900, 330 + Math.sin(r) * 900),
      o.lineTo(512 / 2 + Math.cos(l) * 900, 330 + Math.sin(l) * 900),
      o.fill());
  }
  ((o.fillStyle = n[2]),
    o.beginPath(),
    o.moveTo(512 / 2, 480),
    o.bezierCurveTo(512 / 2 - 60, 450, 512 / 2 - 165, 300, 512 / 2 - 130, 230),
    o.bezierCurveTo(512 / 2 - 100, 130, 512 / 2 + 100, 130, 512 / 2 + 130, 230),
    o.bezierCurveTo(512 / 2 + 165, 300, 512 / 2 + 60, 450, 512 / 2, 480),
    o.fill(),
    (o.fillStyle = n[1]));
  for (let a of [-1, 1])
    (o.save(),
      o.translate(512 / 2 + a * 66, 305),
      o.rotate(a * 0.45),
      o.beginPath(),
      o.ellipse(0, 0, 32, 54, 0, 0, G),
      o.fill(),
      o.restore());
  return (
    (o.textAlign = "center"),
    (o.fillStyle = n[2]),
    (o.font = `76px ${O.deco}`),
    o.fillText(n[3], 512 / 2, 114),
    (o.font = `40px ${O.deco}`),
    o.fillText(n[4], 512 / 2, 590),
    (o.font = `600 28px ${O.body}`),
    o.fillText(n[5], 512 / 2, 650),
    Et(o, 70, 700, 40, 12, n[2], 3),
    Et(o, 442, 700, 40, 12, n[2], 3),
    ve(i)
  );
}
function Vn(s, { font: e = O.neon, size: t = 150, color: i = "#ffb36b", pad: o = 50, core: n = "#fff4e4" } = {}) {
  let a = xe(8),
    r = s.split(`
`);
  a.g.font = `${t}px ${e}`;
  let l = Math.ceil(Math.max(...r.map((u) => a.g.measureText(u).width)) + o * 2),
    h = Math.ceil(t * 1.25 * r.length + o * 1.4),
    { c: f, g: c } = xe(l, h);
  return (
    (c.font = `${t}px ${e}`),
    (c.textAlign = "center"),
    (c.textBaseline = "middle"),
    r.forEach((u, p) => {
      let g = h / 2 + (p - (r.length - 1) / 2) * t * 1.25;
      ((c.shadowColor = i),
        (c.shadowBlur = t * 0.32),
        (c.fillStyle = i),
        c.fillText(u, l / 2, g),
        c.fillText(u, l / 2, g),
        (c.shadowBlur = t * 0.06),
        (c.globalAlpha = 0.55),
        (c.fillStyle = n),
        c.fillText(u, l / 2, g),
        (c.globalAlpha = 1));
    }),
    { c: f, w: l, h }
  );
}
function Fn(s, e, t) {
  let { c: i, g: o } = xe(256);
  ((o.fillStyle = s), o.beginPath(), o.arc(128, 128, 127, 0, G), o.fill(), (o.fillStyle = e));
  for (let n = 0; n < 8; n++) (o.beginPath(), o.moveTo(128, 128), o.arc(128, 128, 127, (n * G) / 8 - 0.16, (n * G) / 8 + 0.16), o.fill());
  return (
    (o.fillStyle = s),
    o.beginPath(),
    o.arc(128, 128, 96, 0, G),
    o.fill(),
    (o.strokeStyle = e),
    (o.lineWidth = 5),
    o.beginPath(),
    o.arc(128, 128, 86, 0, G),
    o.stroke(),
    (o.fillStyle = e),
    (o.font = `bold 66px ${O.body}`),
    (o.textAlign = "center"),
    (o.textBaseline = "middle"),
    o.fillText(t, 128, 132),
    ve(i)
  );
}
var Ri = ["\u2660", "\u2665", "\u2666", "\u2663"],
  Pn = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "V", "D", "R"];
function Si(s, e, t, i, o, n, { held: a } = {}) {
  (s.save(), s.translate(e, t));
  let r = i * 0.07;
  ((s.fillStyle = "#fbf3e0"),
    s.beginPath(),
    s.roundRect(0, 0, i, o, r),
    s.fill(),
    (s.strokeStyle = "#c9b78e"),
    (s.lineWidth = Math.max(1, i * 0.01)),
    s.stroke());
  let l = n.s === 1 || n.s === 2;
  ((s.fillStyle = l ? "#c8321e" : "#101a24"),
    (s.textAlign = "center"),
    (s.textBaseline = "middle"),
    (s.font = `bold ${i * 0.26}px ${O.body}`),
    s.fillText(Pn[n.r], i * 0.17, o * 0.13),
    (s.font = `${i * 0.2}px Georgia,serif`),
    s.fillText(Ri[n.s], i * 0.17, o * 0.28),
    s.save(),
    s.translate(i, o),
    s.rotate(Math.PI),
    (s.font = `bold ${i * 0.26}px ${O.body}`),
    s.fillText(Pn[n.r], i * 0.17, o * 0.13),
    (s.font = `${i * 0.2}px Georgia,serif`),
    s.fillText(Ri[n.s], i * 0.17, o * 0.28),
    s.restore(),
    (s.font = `${i * 0.62}px Georgia,serif`),
    s.fillText(Ri[n.s], i * 0.55, o * 0.54),
    n.r >= 11 &&
      ((s.font = `${i * 0.2}px ${O.deco}`),
      (s.globalAlpha = 0.85),
      s.fillText(["Valet", "Dame", "Roi"][n.r - 11], i * 0.55, o * 0.84),
      (s.globalAlpha = 1)),
    s.restore());
}
function Hi(s, e, t, i, o) {
  (s.save(),
    s.translate(e, t),
    (s.fillStyle = "#fbf3e0"),
    s.beginPath(),
    s.roundRect(0, 0, i, o, i * 0.07),
    s.fill(),
    (s.fillStyle = "#b23a2a"),
    s.beginPath(),
    s.roundRect(i * 0.06, i * 0.06, i * 0.88, o - i * 0.12, i * 0.04),
    s.fill(),
    s.save(),
    s.clip(),
    (s.strokeStyle = "#f6e6c6"),
    (s.lineWidth = i * 0.012));
  for (let n = -8; n < 18; n++) (s.beginPath(), s.moveTo(i * 0.06, (n * o) / 10), s.lineTo(i * 0.94, (n * o) / 10 + i * 0.88), s.stroke());
  (s.restore(),
    (s.fillStyle = "#b23a2a"),
    s.beginPath(),
    s.ellipse(i / 2, o / 2, i * 0.32, i * 0.2, 0, 0, G),
    s.fill(),
    (s.fillStyle = "#f6e6c6"),
    s.beginPath(),
    s.ellipse(i / 2, o / 2 + i * 0.02, i * 0.25, i * 0.07, 0, 0, G),
    s.fill(),
    s.beginPath(),
    s.arc(i / 2, o / 2 - i * 0.015, i * 0.1, Math.PI, 0),
    s.fill(),
    s.restore());
}
function jn() {
  let { c: t, g: i } = xe(2380, 960);
  for (let o = 0; o < 4; o++) for (let n = 1; n <= 13; n++) Si(i, (n - 1) * 170 + 2, o * 240 + 2, 166, 236, { r: n, s: o });
  for (let o = 0; o < 4; o++) Hi(i, 2212, o * 240 + 2, 166, 236);
  return ve(t);
}
function Is(s, e, t, i, o = "#9fe8e0", n = "#7dff6a") {
  (s.save(),
    s.translate(e, t),
    s.scale(i, i),
    (s.fillStyle = n),
    (s.globalAlpha = 0.9),
    s.beginPath(),
    s.arc(0, -12, 26, Math.PI, 0),
    s.fill(),
    (s.globalAlpha = 1),
    (s.fillStyle = o),
    s.beginPath(),
    s.ellipse(0, 0, 62, 17, 0, 0, G),
    s.fill(),
    (s.fillStyle = "rgba(0,0,0,.25)"),
    s.beginPath(),
    s.ellipse(0, 6, 62, 11, 0, 0, Math.PI),
    s.fill(),
    (s.fillStyle = "#ffe9a8"));
  for (let a = -2; a <= 2; a++) (s.beginPath(), s.arc(a * 22, 3, 5, 0, G), s.fill());
  s.restore();
}
function yo(s, e, t, i, o) {
  if ((s.save(), s.translate(t, i), (s.textAlign = "center"), (s.textBaseline = "middle"), e === 0))
    ((s.font = `${o * 0.78}px ${O.deco}`),
      (s.lineWidth = o * 0.06),
      (s.strokeStyle = "#5a0a3a"),
      (s.fillStyle = "#ff2e88"),
      s.strokeText("67", 0, o * 0.05),
      s.fillText("67", 0, o * 0.05),
      (s.fillStyle = "rgba(255,255,255,.35)"),
      s.fillText("67", -o * 0.02, o * 0.02));
  else if (e === 1) Is(s, 0, 0, o / 112);
  else if (e === 2)
    ((s.fillStyle = "#101a24"),
      s.beginPath(),
      s.roundRect(-o * 0.48, -o * 0.24, o * 0.96, o * 0.48, o * 0.06),
      s.fill(),
      (s.fillStyle = "#e8c35a"),
      (s.font = `bold ${o * 0.38}px ${O.body}`),
      s.fillText("BAR", 0, o * 0.02));
  else if (e === 3)
    ((s.fillStyle = "#e4ad2a"),
      s.beginPath(),
      s.moveTo(-o * 0.36, o * 0.26),
      s.quadraticCurveTo(-o * 0.26, o * 0.14, -o * 0.24, -o * 0.1),
      s.bezierCurveTo(-o * 0.22, -o * 0.46, o * 0.22, -o * 0.46, o * 0.24, -o * 0.1),
      s.quadraticCurveTo(o * 0.26, o * 0.14, o * 0.36, o * 0.26),
      s.closePath(),
      s.fill(),
      (s.fillStyle = "#9e6c10"),
      s.beginPath(),
      s.arc(0, o * 0.3, o * 0.085, 0, G),
      s.fill());
  else if (e === 4) {
    ((s.strokeStyle = "#3f8d3a"),
      (s.lineWidth = o * 0.04),
      s.beginPath(),
      s.moveTo(-o * 0.2, o * 0.05),
      s.quadraticCurveTo(-o * 0.1, -o * 0.34, o * 0.08, -o * 0.38),
      s.moveTo(o * 0.2, o * 0.05),
      s.quadraticCurveTo(o * 0.14, -o * 0.26, o * 0.08, -o * 0.38),
      s.stroke(),
      (s.fillStyle = "#d3203a"));
    for (let n of [-1, 1]) (s.beginPath(), s.arc(n * o * 0.21, o * 0.2, o * 0.2, 0, G), s.fill());
    s.fillStyle = "rgba(255,255,255,.55)";
    for (let n of [-1, 1]) (s.beginPath(), s.arc(n * o * 0.21 - o * 0.07, o * 0.14, o * 0.05, 0, G), s.fill());
  } else
    ((s.fillStyle = "#f2d43c"),
      s.beginPath(),
      s.ellipse(0, 0, o * 0.38, o * 0.27, 0, 0, G),
      s.fill(),
      s.beginPath(),
      s.ellipse(o * 0.38, 0, o * 0.08, o * 0.05, 0, 0, G),
      s.fill(),
      (s.fillStyle = "rgba(255,255,255,.4)"),
      s.beginPath(),
      s.ellipse(-o * 0.1, -o * 0.08, o * 0.14, o * 0.06, -0.3, 0, G),
      s.fill());
  s.restore();
}
function Un() {
  let { c: s, g: e } = xe(512);
  ((e.fillStyle = "#1b1208"), e.fillRect(0, 0, 512, 512));
  let t = e.createRadialGradient(256, 256, 30, 256, 256, 256);
  (t.addColorStop(0, "#ffdca0"),
    t.addColorStop(0.5, "#c98f4a"),
    t.addColorStop(1, "#3a2410"),
    (e.fillStyle = t),
    e.beginPath(),
    e.arc(256, 256, 256, 0, G),
    e.fill(),
    (e.strokeStyle = "#20150a"),
    (e.lineWidth = 7));
  for (let i = 1; i < 6; i++) (e.beginPath(), e.arc(256, 256, i * 42, 0, G), e.stroke());
  for (let i = 0; i < 24; i++) {
    let o = (i / 24) * G;
    (e.beginPath(),
      e.moveTo(256 + Math.cos(o) * 42, 256 + Math.sin(o) * 42),
      e.lineTo(256 + Math.cos(o) * 256, 256 + Math.sin(o) * 256),
      e.stroke());
  }
  return ve(s);
}
var b = {};
function Wn() {
  let s = (t) => new de.MeshStandardMaterial(t),
    e = (t) => new de.MeshPhysicalMaterial(t);
  return (
    (b.brass = s({ color: 15120546, metalness: 1, roughness: 0.2 })),
    (b.brassDark = s({ color: 10118682, metalness: 1, roughness: 0.38 })),
    (b.chrome = s({ color: 15199471, metalness: 1, roughness: 0.14 })),
    (b.steel = s({ color: 7832202, metalness: 0.9, roughness: 0.42 })),
    (b.black = s({ color: 724240, roughness: 0.5 })),
    (b.gloss = e({ color: 919576, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 })),
    (b.coral = e({ color: 1313820, roughness: 0.22, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, sheen: 0.4, sheenColor: new de.Color(16727450) })),
    (b.teal = e({ color: 348255, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 })),
    (b.cream = e({ color: 13221080, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 })),
    (b.mint = e({ color: 7331071, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 })),
    (b.leather = e({ color: 2363942, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new de.Color(8930559) })),
    (b.leatherTeal = e({ color: 1709136, roughness: 0.44, clearcoat: 0.5, clearcoatRoughness: 0.35 })),
    (b.wood = e({ map: As("#2a0e2e"), roughness: 0.2, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 })),
    (b.woodDark = e({ map: As("#120616"), roughness: 0.22, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.08 })),
    (b.feltGreen = s({ map: ki("#2a0f62", "#0e0428"), roughness: 0.96 })),
    (b.feltRed = s({ map: ki("#8a0d4f", "#2a0418"), roughness: 0.96 })),
    (b.glass = e({ color: 12577252, roughness: 0.05, metalness: 0, transparent: !0, opacity: 0.16, envMapIntensity: 1.6, depthWrite: !1 })),
    (b.topMarble = e({ color: 1182744, roughness: 0.08, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 })),
    (b.bulb = new de.MeshBasicMaterial({ color: new de.Color(3.4, 2.1, 1.6) })),
    (b.bulbMint = new de.MeshBasicMaterial({ color: new de.Color(1.1, 3.8, 5.2) })),
    (b.bulbCoral = new de.MeshBasicMaterial({ color: new de.Color(5.2, 0.8, 2.6) })),
    (b.panelGlow = new de.MeshBasicMaterial({ map: Un(), color: new de.Color(1.3, 1.3, 1.3) })),
    (b.strip = new de.MeshBasicMaterial({ color: new de.Color(3.2, 2, 1) })),
    (b.stripAccent = new de.MeshBasicMaterial({ color: new de.Color(0.8, 3.2, 2.9) })),
    // LED animées (couleur mise à jour chaque image, aucune lumière ajoutée)
    (b.ledA = new de.MeshBasicMaterial({ color: new de.Color(3, 0.6, 2) })),
    (b.ledB = new de.MeshBasicMaterial({ color: new de.Color(0.5, 2.6, 3.2) })),
    b
  );
}
var ae = class {
    constructor() {
      this.map = new Map();
    }
    add(e, t, i) {
      let o = t.index ? t.toNonIndexed() : t.clone();
      i && o.applyMatrix4(i);
      for (let n of Object.keys(o.attributes)) ["position", "normal", "uv"].includes(n) || o.deleteAttribute(n);
      return (
        o.attributes.uv || o.setAttribute("uv", new de.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)),
        this.map.has(e) || this.map.set(e, []),
        this.map.get(e).push(o),
        this
      );
    }
    box(e, t, i, o, n, a, r, l = 0, h = 0, f = 0) {
      return this.add(e, new de.BoxGeometry(t, i, o), me(n, a, r, l, h, f));
    }
    cyl(e, t, i, o, n, a, r, l = 24, h = 0, f = 0, c = 0) {
      return this.add(e, new de.CylinderGeometry(t, i, o, l), me(n, a, r, c, h, f));
    }
    sph(e, t, i, o, n, a = 16) {
      return this.add(e, new de.SphereGeometry(t, a, Math.ceil(a * 0.7)), me(i, o, n));
    }
    lathe(e, t, i, o, n, a = 32) {
      return this.add(
        e,
        new de.LatheGeometry(
          t.map((r) => new de.Vector2(r[0], r[1])),
          a,
        ),
        me(i, o, n),
      );
    }
    build(e, { cast: t = !1, recv: i = !0 } = {}) {
      for (let [o, n] of this.map) {
        let a = new de.Mesh(bo(n, !1), o);
        ((a.castShadow = t), (a.receiveShadow = i), e.add(a), n.forEach((r) => r.dispose()));
      }
      return (this.map.clear(), e);
    }
  },
  wr = new de.Euler();
function me(s = 0, e = 0, t = 0, i = 0, o = 0, n = 0, a = 1) {
  let r = new de.Matrix4();
  return (r.compose(new de.Vector3(s, e, t), new de.Quaternion().setFromEuler(wr.set(o, i, n)), new de.Vector3(a, a, a)), r);
}
function Ge(s, { width: e = 3, color: t = "#ffb36b", font: i, size: o, intensity: n = 1.5 } = {}) {
  let a = Vn(s, { color: t, font: i || O.neon, size: o || 150 }),
    r = ve(a.c, { aniso: 4 }),
    l = new de.MeshBasicMaterial({
      map: r,
      transparent: !0,
      blending: de.AdditiveBlending,
      depthWrite: !1,
      color: new de.Color(n, n, n),
      side: de.DoubleSide,
    }),
    h = new de.Mesh(new de.PlaneGeometry(e, (e * a.h) / a.w), l);
  return ((h.userData.base = n), h);
}
function rt(s, e, t, i, o = 1.25) {
  let n = document.createElement("canvas");
  ((n.width = t), (n.height = i));
  let a = n.getContext("2d"),
    r = ve(n, { aniso: 8 }),
    l = new de.MeshBasicMaterial({ map: r, color: new de.Color(o, o, o) });
  return { mesh: new de.Mesh(new de.PlaneGeometry(s, e), l), c: n, g: a, t: r };
}
function Xt(s = 1, { lights: e = 14 } = {}) {
  let t = new de.Group(),
    i = new ae(),
    o = b.hull || (b.hull = new de.MeshStandardMaterial({ color: 11188413, metalness: 1, roughness: 0.26 }));
  (i.lathe(
    o,
    [
      [0, -0.42],
      [0.42, -0.4],
      [0.72, -0.3],
      [1.5, -0.1],
      [2, 0],
      [2.02, 0.05],
      [1.5, 0.2],
      [0.9, 0.34],
      [0.72, 0.42],
      [0, 0.45],
    ],
    0,
    0,
    0,
    56,
  ),
    i.lathe(
      b.brass,
      [
        [1.98, 0.04],
        [2.06, 0.03],
        [1.98, -0.02],
      ],
      0,
      0,
      0,
      56,
    ),
    i.build(t, { cast: !1 }));
  let n = new de.Mesh(
    new de.SphereGeometry(0.74, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new de.MeshPhysicalMaterial({
      color: 8257386,
      emissive: 3074122,
      emissiveIntensity: 1.2,
      roughness: 0.1,
      transparent: !0,
      opacity: 0.55,
    }),
  );
  ((n.position.y = 0.4), t.add(n));
  let a = new de.InstancedMesh(new de.SphereGeometry(0.075, 10, 8), new de.MeshBasicMaterial({ color: 16777215 }), e),
    r = new de.Color(),
    l = new de.Object3D();
  for (let h = 0; h < e; h++) {
    let f = (h / e) * Math.PI * 2;
    (l.position.set(Math.cos(f) * 1.72, -0.05, Math.sin(f) * 1.72),
      l.updateMatrix(),
      a.setMatrixAt(h, l.matrix),
      a.setColorAt(h, r.setRGB(5, 3.5, 1.5)));
  }
  return (
    t.add(a),
    (t.userData.bulbs = a),
    (t.userData.n = e),
    (t.userData.dome = n),
    (t.userData.spin = (h) => {
      for (let f = 0; f < e; f++) {
        let c = (f + Math.floor(h * 8)) % 3 === 0;
        a.setColorAt(f, c ? r.setRGB(0.8, 6, 2) : r.setRGB(3.4, 1.2, 0.5));
      }
      a.instanceColor.needsUpdate = !0;
    }),
    t.scale.setScalar(s),
    t
  );
}
import * as M from "three";
var Ee = { x: 20, z: 15, h: 7 },
  Dn = [
    { sky: 3806320, ground: 1705520, key: 16743120, zones: [16727450, 3401471, 8076799, 16765503], neon: "#ff3d9a", fog: 1312550, tint: [1.04, 0.97, 1.06], exp: 1.06, pools: ["#ff3d9a", "#33e6ff", "#7b3dff"] },
    { sky: 5903424, ground: 2755088, key: 16751194, zones: [16730746, 16747050, 13123071, 16765503], neon: "#ff7a3a", fog: 2361372, tint: [1.08, 0.96, 0.98], exp: 1.05, pools: ["#ff4a7a", "#ff9a2a", "#c83dff"] },
    { sky: 666218, ground: 395814, key: 8050943, zones: [3401471, 2779903, 10944317, 16727450], neon: "#33e6ff", fog: 397354, tint: [0.95, 1.02, 1.1], exp: 1.08, pools: ["#33e6ff", "#2a6aff", "#ff3d9a"] },
    { sky: 5900826, ground: 2229258, key: 16734794, zones: [16722490, 16727450, 16747034, 8076799], neon: "#ff2a4a", fog: 2229518, tint: [1.1, 0.92, 0.95], exp: 1.02, pools: ["#ff2a3a", "#ff3d9a", "#ff8a1a"] },
    { sky: 1002026, ground: 268814, key: 11992922, zones: [10944317, 3401471, 16727450, 4063152], neon: "#a6ff3d", fog: 399374, tint: [0.95, 1.08, 0.98], exp: 1.05, pools: ["#a6ff3d", "#33e6ff", "#ff3d9a"] },
    { sky: 3807850, ground: 1706532, key: 16765034, zones: [16765503, 8076799, 16727450, 3401471], neon: "#ffd23f", fog: 1444390, tint: [1.06, 1.0, 1.04], exp: 1.08, pools: ["#ffd23f", "#7b3dff", "#ff3d9a"] },
  ];
function Nn(s, e = {}) {
  let { scene: t } = s,
    i = { boxes: [], circles: [], neons: [], update: [], dome: [], palette: 0, accentMats: [] },
    o = (T, H, C, X) => i.boxes.push([Math.min(T, H), Math.max(T, H), Math.min(C, X), Math.max(C, X)]);
  ((i.addBox = o), (i.addCircle = (T, H, C) => i.circles.push([T, H, C])));
  let n = xe(1024, 768),
    a = ve(n.c, { aniso: 2 });
  a.channel = 1;
  let r = (T, H) => [((T + Ee.x) / (Ee.x * 2)) * 1024, (1 - (H + Ee.z) / (Ee.z * 2)) * 768],
    l = [];
  i.ao = (T, H, C, X) => l.push([T, H, C, X]);
  let h = (T, H, C, X, Z) => {
    let [V, pe] = r(T, H),
      ye = (C / 40) * 1024,
      Ce = n.g.createRadialGradient(V, pe, 0, V, pe, ye);
    (Ce.addColorStop(0, X),
      Ce.addColorStop(1, "rgba(0,0,0,0)"),
      (n.g.globalAlpha = Z),
      (n.g.fillStyle = Ce),
      n.g.fillRect(V - ye, pe - ye, ye * 2, ye * 2),
      (n.g.globalAlpha = 1));
  };
  i.paintFloor = (T) => {
    let H = n.g;
    ((H.globalCompositeOperation = "source-over"),
      (H.fillStyle = "#2b2a30"),
      H.fillRect(0, 0, 1024, 768),
      (H.globalCompositeOperation = "lighter"));
    let C = Dn[T].pools;
    for (let X = -1; X <= 1; X++) for (let Z = -1; Z <= 1; Z++) h(X * 12, Z * 9, 8, "#c98f52", 0.34);
    (h(0, 0, 13, C[0], 0.5),
      h(-5.5, -2, 6, "#ffe2b0", 0.6),
      h(5.5, -2, 6, "#ffe2b0", 0.6),
      h(-18, 0, 9, C[0], 0.7),
      h(18, 5, 8, C[1], 0.7),
      h(18, -5.5, 7, C[2], 0.7),
      h(0, -13, 10, "#ffd28a", 0.7),
      h(12, 13, 8, C[2], 0.7),
      h(-12, -7.5, 6, C[1], 0.5),
      h(-12, 7.5, 6, C[2], 0.5),
      h(13, -12, 6, C[0], 0.6),
      h(13, 0.5, 4, C[1], 0.6),
      (H.globalCompositeOperation = "multiply"));
    for (let [X, Z, V, pe] of l) {
      let [ye, Ce] = r(X, pe),
        [Re, Fe] = r(Z, V);
      ((H.filter = "blur(9px)"), (H.fillStyle = "#1a181c"), H.fillRect(ye, Ce, Re - ye, Fe - Ce), (H.filter = "none"));
    }
    ((H.globalCompositeOperation = "source-over"), (a.needsUpdate = !0));
  };
  let f = (T) => {
      let H = T.attributes.position,
        C = new Float32Array(H.count * 2);
      for (let X = 0; X < H.count; X++) ((C[X * 2] = (H.getX(X) + Ee.x) / (Ee.x * 2)), (C[X * 2 + 1] = (H.getZ(X) + Ee.z) / (Ee.z * 2)));
      T.setAttribute("uv1", new M.BufferAttribute(C, 2));
    },
    c = new M.PlaneGeometry(Ee.x * 2, Ee.z * 2).rotateX(-Math.PI / 2);
  f(c);
  let u = new M.Mesh(
    c,
    new M.MeshStandardMaterial({ map: In(), bumpMap: Bn(), bumpScale: 1.6, roughness: 0.95, lightMap: a, lightMapIntensity: 1.3 }),
  );
  ((u.receiveShadow = !0), t.add(u), s.mirror.hide.push(u));
  let p = new M.Shape();
  p.absarc(0, -3, 5.4, 0, G, !1);
  let g = [p],
    x = (T, H, C, X) => {
      let Z = new M.Shape();
      (Z.moveTo(T, -C), Z.lineTo(H, -C), Z.lineTo(H, -X), Z.lineTo(T, -X), Z.closePath(), g.push(Z));
    };
  (x(-2.6, 2.6, -15, 15), x(-20, 20, 1.3, 4.7));
  let v = new M.ShapeGeometry(g, 48).rotateX(-Math.PI / 2);
  {
    let T = v.attributes.position,
      H = v.attributes.uv;
    for (let C = 0; C < T.count; C++) H.setXY(C, T.getX(C) / 5, T.getZ(C) / 5);
    f(v);
  }
  let S = new M.MeshStandardMaterial({
      map: zTex("marble_01_d", [0.35, 0.35]),
      normalMap: zTex("marble_01_n", [0.35, 0.35], !1),
      roughnessMap: zTex("marble_01_r", [0.35, 0.35], !1),
      color: 3683652,
      roughness: 0.55,
      metalness: 0.1,
      lightMap: a,
      lightMapIntensity: 1.2,
      envMapIntensity: 1.1,
    });
  S.onBeforeCompile = (T) => {
    ((T.uniforms.mirTex = s.mirror.tex),
      (T.uniforms.mirMat = s.mirror.matrix),
      (T.uniforms.mirOn = s.mirror.on),
      (T.vertexShader = T.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec3 vWP;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vWP=(modelMatrix*vec4(position,1.)).xyz;`,
        )),
      (T.fragmentShader = T.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec3 vWP;uniform sampler2D mirTex;uniform mat4 mirMat;uniform float mirOn;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
      if(mirOn>.5){
        vec4 q=mirMat*vec4(vWP,1.); vec2 u=q.xy/q.w; vec3 r=vec3(0.);
        const vec2 o[5]=vec2[5](vec2(0.),vec2(1.,.4),vec2(-.7,1.),vec2(-.9,-.6),vec2(.6,-1.));
        for(int i=0;i<5;i++) r+=min(texture2D(mirTex,u+o[i]*vec2(.0014,.0026)).rgb,vec3(4.));
        float f=.2+.8*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        totalEmissiveRadiance+=r*.2*(1.-roughnessFactor)*f*1.5;
      }`,
        )
        .replace(
          "#include <aomap_fragment>",
          `reflectedLight.directSpecular*=.05; reflectedLight.indirectSpecular*=.45;
#include <aomap_fragment>`,
        )));
  };
  let k = new M.Mesh(v, S);
  ((k.position.y = 0.006), (k.receiveShadow = !0), t.add(k), s.mirror.hide.push(k));
  {
    let T = new M.Mesh(new M.RingGeometry(5.4, 5.47, 96).rotateX(-Math.PI / 2), b.brass);
    (T.position.set(0, 0.012, 3), t.add(T), s.mirror.hide.push(T));
  }
  let ledM = zLedMur(),
    U = (T) => {
      let led = ledM.clone();
      ((led.needsUpdate = !0), led.repeat.set(T / 4, 1));
      return new M.MeshStandardMaterial({
        map: zTex("dark_paneled_wood_d", [T / 3, 2.4]),
        normalMap: zTex("dark_paneled_wood_n", [T / 3, 2.4], !1),
        roughnessMap: zTex("dark_paneled_wood_r", [T / 3, 2.4], !1),
        color: 9070736,
        roughness: 0.8,
        metalness: 0.05,
        emissive: 16777215,
        emissiveMap: led,
        emissiveIntensity: 1.6,
      });
    },
    w = (T, H, C, X) => {
      let Z = new M.Mesh(new M.PlaneGeometry(T, Ee.h), U(T));
      (Z.position.set(H, Ee.h / 2, C), (Z.rotation.y = X), (Z.receiveShadow = !0), t.add(Z));
    };
  (w(40, 0, -Ee.z, 0),
    w(30, -Ee.x, 0, Math.PI / 2),
    w(30, Ee.x, 0, -Math.PI / 2),
    w(16, -12, Ee.z, Math.PI),
    w(16, 12, Ee.z, Math.PI),
    o(-Ee.x - 1, Ee.x + 1, -Ee.z - 1, -Ee.z),
    o(-Ee.x - 1, -Ee.x, -Ee.z, Ee.z),
    o(Ee.x, Ee.x + 1, -Ee.z, Ee.z),
    o(-Ee.x, Ee.x, Ee.z, Ee.z + 1));
  let F = new M.Shape();
  (F.moveTo(-Ee.x, -Ee.z), F.lineTo(Ee.x, -Ee.z), F.lineTo(Ee.x, Ee.z), F.lineTo(-Ee.x, Ee.z), F.closePath());
  let J = new M.Path();
  (J.absarc(0, 3, 6.2, 0, G, !0), F.holes.push(J));
  let y = qn();
  y.repeat.set(0.3, 0.3);
  let P = new M.Mesh(
    new M.ShapeGeometry(F, 64).rotateX(Math.PI / 2),
    new M.MeshStandardMaterial({ map: y, roughness: 0.6, side: M.DoubleSide }),
  );
  (P.position.set(0, Ee.h, 0), t.add(P));
  let I = new ae();
  for (let T of [-1, 1]) I.box(b.strip, 15.4, 0.035, 0.03, T * 12, 3.9, Ee.z - 0.03);
  I.box(b.strip, 39.6, 0.035, 0.03, 0, 3.9, -Ee.z + 0.03);
  for (let T of [-Ee.x + 0.03, Ee.x - 0.03]) I.box(b.strip, 0.03, 0.035, 29.6, T, 3.9, 0);
  let z = new M.InstancedMesh(new M.CylinderGeometry(0.16, 0.16, 0.02, 16), b.bulb, 80);
  {
    let T = 0,
      H = new M.Object3D();
    for (let C = -18; C <= 18; C += 3.6)
      for (let X = -13; X <= 13; X += 3.7)
        Math.hypot(C, X - 3) < 7 || T >= 80 || (H.position.set(C, Ee.h - 0.02, X), H.updateMatrix(), z.setMatrixAt(T++, H.matrix));
    z.count = T;
  }
  t.add(z);
  let W = new M.Group();
  (W.position.set(0, 0, 3), t.add(W));
  {
    let T = new ae();
    (T.add(b.brass, new M.TorusGeometry(6.2, 0.06, 8, 96).rotateX(Math.PI / 2), me(0, Ee.h, 0)),
      T.add(b.stripAccent, new M.TorusGeometry(6.6, 0.03, 8, 96).rotateX(Math.PI / 2), me(0, 12.55, 0)),
      T.build(W));
    let H = new M.MeshStandardMaterial({ color: 9411232, metalness: 1, roughness: 0.34 });
    for (let C = 0; C < 12; C++) {
      let X = (C / 12) * G,
        Z = new M.Shape();
      (Z.moveTo(0, 0), Z.lineTo(7, -0.05), Z.absarc(0, 0, 7, -0.02, G / 12 + 0.02, !1), Z.closePath());
      let V = new M.ExtrudeGeometry(Z, { depth: 0.08, bevelEnabled: !1, curveSegments: 12 }).rotateX(Math.PI / 2),
        pe = new M.Mesh(V, H);
      ((pe.position.y = 12.8), (pe.rotation.y = X), (pe.userData.a = X + G / 24), W.add(pe), i.dome.push(pe));
    }
  }
  let L = new M.Group();
  (L.position.set(0, 5.1, 3), t.add(L), (i.chandelier = L));
  {
    let T = new ae();
    (T.sph(b.brass, 0.62, 0, 0, 0, 32), T.cyl(b.brass, 0.02, 0.02, 7.8, 0, 3.9, 0, 8));
    let H = 44,
      C = new M.Object3D(),
      X = new M.InstancedMesh(new M.SphereGeometry(0.085, 12, 8), b.bulb, H);
    for (let Z = 0; Z < H; Z++) {
      let V = 1 - ((Z + 0.5) / H) * 2,
        pe = Math.sqrt(1 - V * V),
        ye = Z * 2.399963,
        Ce = new M.Vector3(Math.cos(ye) * pe, V, Math.sin(ye) * pe),
        Re = 1.05 + (Z % 3) * 0.55,
        Fe = new M.Quaternion().setFromUnitVectors(new M.Vector3(0, 1, 0), Ce),
        ot = new M.Matrix4().compose(Ce.clone().multiplyScalar(Re / 2), Fe, new M.Vector3(1, 1, 1));
      (T.add(b.brass, new M.CylinderGeometry(0.012, 0.012, Re, 6), ot),
        C.position.copy(Ce).multiplyScalar(Re),
        C.updateMatrix(),
        X.setMatrixAt(Z, C.matrix));
    }
    (T.build(L, { cast: !1 }),
      L.add(X),
      i.update.push((Z, V) => {
        L.rotation.y = V * 0.06;
      }));
  }
  i.setDome = (T) => {
    for (let H of i.dome) ((H.position.x = Math.sin(H.userData.a) * 7.6 * T), (H.position.z = Math.cos(H.userData.a) * 7.6 * T));
  };
  let re = new M.Mesh(new M.SphereGeometry(520, 32, 20), new M.MeshBasicMaterial({ map: On(), side: M.BackSide, fog: !1 }));
  t.add(re);
  let q = new M.Mesh(new M.CircleGeometry(500, 32).rotateX(-Math.PI / 2), new M.MeshStandardMaterial({ color: 1708564, roughness: 1 }));
  ((q.position.y = -0.12),
    t.add(q),
    (i.mother = Xt(16, { lights: 24 })),
    i.mother.position.set(0, 90, 3),
    (i.mother.visible = !1),
    t.add(i.mother));
  {
    let T = new M.Group();
    t.add(T);
    let H = new ae();
    (H.box(b.woodDark, 8.2, 3, 0.3, 0, 5.5, 15.1), H.box(b.brass, 8.2, 0.12, 0.34, 0, 4.02, 15.05));
    for (let Z of [-4, -2, 0, 2, 4]) H.box(b.brass, 0.1, 4, 0.22, Z, 2, 15.08);
    H.build(T);
    let C = new M.Mesh(new M.PlaneGeometry(8, 4), b.glass);
    (C.position.set(0, 2, 15.08), (C.rotation.y = Math.PI), T.add(C));
    let X = Ge("SORTIE IMPOSSIBLE", { width: 3.4, color: "#ff4a2a", font: O.deco, size: 90, intensity: 1.5 });
    (X.position.set(0, 4.5, 14.9), (X.rotation.y = Math.PI), T.add(X), i.neons.push(X));
  }
  let _ = new M.Group();
  t.add(_);
  {
    let T = new ae();
    (T.box(b.wood, 14, 1.16, 0.7, 0, 0.58, -12.7),
      T.box(b.topMarble, 14.2, 0.06, 0.86, 0, 1.19, -12.7),
      T.box(b.brass, 14.2, 0.05, 0.03, 0, 0.1, -12.33),
      T.box(b.brass, 14.2, 0.05, 0.03, 0, 1.1, -12.33),
      T.box(b.woodDark, 14.4, 0.6, 2.8, 0, 3.75, -13.5),
      T.box(b.brass, 14.4, 0.08, 0.05, 0, 3.42, -12.09),
      T.box(b.woodDark, 0.25, 4, 2.8, -7.1, 2, -13.5),
      T.box(b.woodDark, 0.25, 4, 2.8, 7.1, 2, -13.5),
      T.cyl(b.brass, 1.2, 1.2, 0.2, -4.6, 2.2, -14.82, 48, Math.PI / 2),
      T.cyl(b.steel, 1, 1.05, 0.26, -4.6, 2.2, -14.8, 48, Math.PI / 2),
      T.add(b.brass, new M.TorusGeometry(0.34, 0.035, 10, 32), me(-4.6, 2.2, -14.6)));
    for (let V = 0; V < 6; V++) T.box(b.brass, 0.76, 0.03, 0.03, -4.6, 2.2, -14.6, 0, 0, (V * Math.PI) / 3);
    (T.box(b.strip, 13.6, 0.03, 0.03, 0, 3.4, -12.8), T.build(_));
    let H = new M.InstancedMesh(new M.CylinderGeometry(0.018, 0.018, 2.2, 8), b.brass, 84),
      C = new M.Object3D(),
      X = 0;
    for (let V = -6.9; V <= 6.9; V += 0.165)
      Math.abs(V) < 0.8 || (C.position.set(V, 2.32, -12.42), C.updateMatrix(), X < 84 && H.setMatrixAt(X++, C.matrix));
    ((H.count = X), (H.visible = !1), _.add(H));
    {
      for (let sx of [-1, 1]) {
        let vg = new M.Mesh(new M.PlaneGeometry(6.15, 2.2), b.glass);
        (vg.position.set(sx * 3.875, 2.32, -12.42), _.add(vg));
      }
      let L = new ae();
      for (let vx of [-6.95, -4.9, -2.85, -0.8, 0.8, 2.85, 4.9, 6.95]) L.box(b.ledB, 0.02, 2.2, 0.02, vx, 2.32, -12.4);
      (L.box(b.ledB, 13.9, 0.02, 0.02, 0, 1.23, -12.4),
        L.box(b.ledA, 14, 0.02, 0.02, 0, 0.03, -12.3),
        L.box(b.ledA, 14, 0.012, 0.012, 0, 0.42, -12.33),
        L.box(b.ledA, 14, 0.012, 0.012, 0, 0.8, -12.33),
        L.build(_));
    }
    let Z = Ge("LA CAISSE", { width: 3, color: "#ffd28a", font: O.deco, size: 110, intensity: 1.6 });
    (Z.position.set(0, 3.75, -12.08), _.add(Z), i.neons.push(Z), o(-7.3, 7.3, -15, -12.3), i.ao(-7.3, 7.3, -13, -12.2));
  }
  let ue = rt(7.2, 1.5, 1440, 300, 1.6);
  (ue.mesh.position.set(0, 5.3, -14.93), t.add(ue.mesh));
  {
    let T = new ae();
    (T.box(b.brass, 7.5, 1.74, 0.08, 0, 5.3, -14.97), T.build(t));
  }
  i.drawBoard = (T, H, C, X, Z) => {
    let V = ue.g,
      pe = 1440,
      ye = 300;
    ((V.fillStyle = "#04100f"), V.fillRect(0, 0, pe, ye), (V.fillStyle = "rgba(127,231,214,.05)"));
    for (let Re = 0; Re < ye; Re += 6) V.fillRect(0, Re, pe, 2);
    let Ce = Z ? "#ff4a2a" : "#ffc873";
    ((V.textBaseline = "middle"),
      (V.textAlign = "left"),
      (V.fillStyle = Ce),
      (V.font = `34px ${O.mono}`),
      V.fillText(T ? "NUIT " + T + " / 6" : "SOIR\xC9E LIBRE", 40, 62),
      V.fillText(T ? "L\u2019ADDITION DES AUTRES" : "RETIR\xC9 CE SOIR", 480, 62),
      (V.textAlign = "right"),
      V.fillText(T ? "RAMASSAGE" : "HEURE", pe - 40, 62),
      (V.font = `128px ${O.mono}`),
      (V.fillStyle = Ce),
      V.fillText(X, pe - 40, 190),
      (V.textAlign = "left"),
      V.fillText(Q(H).replace("\xA0$", " $"), 470, 190),
      (V.fillStyle = "#7fe7d6"),
      (V.font = `60px ${O.mono}`),
      V.fillText("VOUS", 40, 150),
      (V.font = `60px ${O.mono}`),
      V.fillText(Q(C).replace("\xA0$", ""), 40, 222),
      (ue.t.needsUpdate = !0));
  };
  let ce = Ge("ZONE 67", { width: 11, color: "#ff3d9a", size: 170, intensity: 2.2 });
  (ce.position.set(0, 6.45, -14.86), ce.scale.setScalar(0.55), t.add(ce), i.neons.push(ce), (i.logo = ce));
  let Ye = (T, H, C, X, Z, V, pe) => {
    let ye = Ge(T, { width: V, color: pe, font: O.deco, size: 120, intensity: 1.5 });
    (ye.position.set(H, C, X), (ye.rotation.y = Z), (ye.material.side = M.FrontSide), t.add(ye), i.neons.push(ye));
    let Ce = ye.clone();
    return ((Ce.material = ye.material), (Ce.rotation.y = Z + Math.PI), t.add(Ce), ye);
  };
  i.hang = Ye;
  let K = new ae();
  for (let T of [-8.5, 8.5])
    for (let H of [-7.5, 7.5])
      (K.lathe(
        b.wood,
        [
          [0.56, 0],
          [0.56, 0.06],
          [0.44, 0.1],
          [0.42, 0.14],
          [0.38, 3.3],
          [0.42, 3.6],
          [0.5, 6.5],
          [0.72, 7],
        ],
        T,
        0,
        H,
        32,
      ),
        K.add(b.brass, new M.TorusGeometry(0.46, 0.03, 10, 40).rotateX(Math.PI / 2), me(T, 3.4, H)),
        K.add(b.stripAccent, new M.TorusGeometry(0.44, 0.022, 10, 40).rotateX(Math.PI / 2), me(T, 3, H)),
        K.add(b.stripAccent, new M.TorusGeometry(0.44, 0.022, 10, 40).rotateX(Math.PI / 2), me(T, 3.8, H)),
        i.addCircle(T, H, 0.62),
        i.ao(T - 0.8, T + 0.8, H - 0.8, H + 0.8));
  K.build(t, { cast: !0 });
  {
    let T = new M.Group();
    t.add(T);
    let H = new ae();
    (H.box(b.wood, 10.2, 1.08, 0.75, 12.4, 0.54, 12.3),
      H.box(b.topMarble, 10.4, 0.07, 0.92, 12.4, 1.11, 12.3),
      H.box(b.brass, 10.3, 0.04, 0.04, 12.4, 0.16, 11.9),
      H.box(b.strip, 10, 0.025, 0.025, 12.4, 1.05, 11.87),
      H.box(b.woodDark, 10.6, 3.4, 0.5, 12.4, 1.7, 14.75));
    for (let Re of [1.3, 1.85, 2.4])
      (H.box(b.brass, 10, 0.03, 0.34, 12.4, Re, 14.4), H.box(b.ledB, 9.8, 0.008, 0.012, 12.4, Re + 0.42, 14.5));
    H.box(b.ledA, 10.1, 0.02, 0.02, 12.4, 0.03, 11.9);
    for (let Re = 7.6; Re <= 17.2; Re += 0.6) H.box(b.ledB, 0.012, 0.86, 0.012, Re, 0.56, 11.92);
    H.build(T);
    let C = new M.Mesh(new M.PlaneGeometry(10, 1.8), new M.MeshStandardMaterial({ color: 1708068, metalness: 1, roughness: 0.14 }));
    (C.position.set(12.4, 2.05, 14.49), (C.rotation.y = Math.PI), T.add(C));
    let X = new M.InstancedMesh(
        new M.LatheGeometry(
          [
            [0, -0.2],
            [0.046, -0.2],
            [0.052, -0.18],
            [0.052, 0.04],
            [0.046, 0.08],
            [0.018, 0.13],
            [0.016, 0.24],
            [0.02, 0.25],
            [0.02, 0.28],
            [0, 0.28],
          ].map((Re) => new M.Vector2(Re[0], Re[1])),
          12,
        ),
        new M.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 }),
        110,
      ),
      Z = new M.InstancedMesh(new M.CylinderGeometry(0.0215, 0.0215, 0.05, 8), b.brass, 110),
      V = new M.Object3D(),
      pe = new M.Color(),
      ye = [8012562, 933677, 5903888, 1723736, 9071144, 3019318, 2364426];
    for (let Re = 0; Re < 110; Re++) {
      let Fe = Re % 3,
        ot = [1.3, 1.85, 2.4][Fe] + 0.2;
      (V.position.set(7.8 + $(9.2), ot, 14.42 + $(-0.07, 0.07)),
        V.scale.setScalar($(0.85, 1.25)),
        V.updateMatrix(),
        X.setMatrixAt(Re, V.matrix),
        X.setColorAt(Re, pe.set(We(ye))),
        (V.position.y += 0.255 * V.scale.y),
        V.updateMatrix(),
        Z.setMatrixAt(Re, V.matrix));
    }
    T.add(X, Z);
    let Ce = Ge("Bar de Zorg", { width: 4.2, color: "#ff6a9a", font: O.deco, size: 130 });
    (Ce.position.set(12.4, 4.1, 14.4),
      (Ce.rotation.y = Math.PI),
      T.add(Ce),
      i.neons.push(Ce),
      o(7.3, 17.7, 11.9, 15),
      i.ao(7.2, 17.6, 11.7, 13),
      fe(
        T,
        [8.2, 9.6, 11, 12.4, 13.8, 15.2, 16.6].map((Re) => [Re, 11.5]),
      ));
  }
  function fe(T, H) {
    if (zMEUBLES.bar_chair_round_01) {
      for (let [X, Z] of H) {
        let o = zMeuble("bar_chair_round_01", "y", 0.98);
        (o.position.set(X, 0, Z), (o.rotation.y = Math.random() * 6.28), T.add(o));
      }
      return;
    }
    let C = new ae();
    for (let [X, Z] of H)
      (C.cyl(b.chrome, 0.02, 0.03, 0.7, X, 0.36, Z, 12),
        C.cyl(b.chrome, 0.2, 0.22, 0.03, X, 0.02, Z, 24),
        C.add(b.leather, new M.CylinderGeometry(0.19, 0.17, 0.08, 24), me(X, 0.76, Z)),
        C.add(b.chrome, new M.TorusGeometry(0.185, 0.012, 8, 28).rotateX(Math.PI / 2), me(X, 0.74, Z)));
    C.build(T);
  }
  i.stools = fe;
  {
    let T = new M.Shape();
    (T.moveTo(-0.3, 0),
      T.lineTo(0.42, 0),
      T.lineTo(0.42, 0.84),
      T.lineTo(0.3, 0.92),
      T.lineTo(0.18, 1.72),
      T.quadraticCurveTo(0.12, 2.2, -0.12, 2.28),
      T.lineTo(-0.3, 2.28),
      T.closePath());
    let H = new M.ExtrudeGeometry(T, { depth: 0.68, bevelEnabled: !0, bevelSize: 0.014, bevelThickness: 0.014, curveSegments: 8 });
    (H.rotateY(-Math.PI / 2), H.translate(0.34, 0, 0), H.computeVertexNormals());
    let C = [],
      X = (Ve, gt, ns, $s) => {
        for (let as = gt; as <= ns; as += 0.86) C.push([Ve, as, $s]);
      };
    (X(-12.35, 4, 11.2, -Math.PI / 2),
      X(-11.65, 4, 11.2, Math.PI / 2),
      X(-12.35, -11.3, -8.4, -Math.PI / 2),
      X(-11.65, -11.3, -8.4, Math.PI / 2),
      X(-11.65, -5.2, -4, Math.PI / 2),
      X(-12.35, -7.1, -4, -Math.PI / 2));
    let V = [b.coral, b.gloss, b.teal].map((Ve) => new M.InstancedMesh(H, Ve, C.length)),
      pe = [0, 0, 0],
      ye = new M.Object3D(),
      Ce = new M.PlaneGeometry(0.58, 0.62),
      Re = xe(128, 768);
    { let gr = Re.g.createLinearGradient(0, 0, 0, 128); (gr.addColorStop(0, "#2a0f4a"), gr.addColorStop(0.5, "#120624"), gr.addColorStop(1, "#2a0f4a"), (Re.g.fillStyle = "#120624"), Re.g.fillRect(0, 0, 128, 768)); for (let k = 0; k < 6; k++) ((Re.g.fillStyle = gr), Re.g.save(), Re.g.translate(0, k * 128), Re.g.fillRect(0, 0, 128, 128), Re.g.restore()); }
    for (let Ve = 0; Ve < 6; Ve++) yo(Re.g, Ve, 64, 64 + Ve * 128, 100);
    let Fe = ve(Re.c, { aniso: 2 });
    ((Fe.wrapT = M.RepeatWrapping), (i.slotAtlas = Fe));
    let ot = new M.ShaderMaterial({
        uniforms: { t: { value: 0 }, map: { value: Fe } },
        vertexShader:
          "varying vec2 vUv; varying float vI; void main(){ vUv=uv; vI=instanceMatrix[3][0]*3.1+instanceMatrix[3][2]*7.7; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec2 vUv; varying float vI; uniform float t; uniform sampler2D map;
        void main(){
          vec2 u=vUv; float col=floor(u.x*3.); float sp=fract(sin(vI+col)*43.)*1.3;
          float phase=mod(t*.22+fract(vI*.37),1.); float run=step(phase,.22+.05*col);
          float y=(u.y/3.+floor((t+fract(sin(vI)*90.)*30.)*.22)*(.61+col*.17))+run*t*(1.8+sp);
          vec3 c=texture2D(map,vec2(fract(u.x*3.),fract(y))).rgb;
          float edge=smoothstep(.0,.02,fract(u.x*3.))*smoothstep(1.,.98,fract(u.x*3.));
          c*=mix(.25,1.,edge)*(.75+.25*sin(u.y*3.14));
          float rim=step(.96,max(abs(u.x-.5),abs(u.y-.5))*2.);
          c=mix(c,mix(vec3(3.4,.5,1.6),vec3(.5,2.6,3.4),step(.5,fract(vI*.13)))*step(.5,fract(u.x*7.+u.y*7.-t*2.+vI)),rim);
          gl_FragColor=vec4(c*1.25,1.);
        }`,
      }),
      _t = new M.InstancedMesh(Ce, ot, C.length),
      ao = new M.ShaderMaterial({
        uniforms: { t: { value: 0 } },
        vertexShader:
          "varying vec2 vUv; varying float vI; void main(){ vUv=uv; vI=instanceMatrix[3][2]*3.3+instanceMatrix[3][0]; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec2 vUv; varying float vI; uniform float t;
        void main(){ float s=step(.5,fract(vUv.x*10.-t*3.+vI)); vec3 a=vec3(3.6,1.1,.5),b=vec3(.5,2.8,2.5); vec3 c=mix(a,b,step(.5,fract(vI*.31)));
        float d=smoothstep(.5,.35,distance(fract(vUv*vec2(10.,1.)),vec2(.5)));
        gl_FragColor=vec4(mix(vec3(.05),c*(.25+.75*s),d),1.); }`,
      }),
      ro = new M.InstancedMesh(new M.PlaneGeometry(0.6, 0.06), ao, C.length),
      ledG = (() => {
        let g1 = new M.BoxGeometry(0.018, 0.82, 0.018), g2 = g1.clone();
        (g1.rotateX(0.15).translate(-0.335, 1.32, 0.245), g2.rotateX(0.15).translate(0.335, 1.32, 0.245));
        let g3 = new M.BoxGeometry(0.62, 0.018, 0.018).translate(0, 2.22, 0.02);
        return bo([g1, g2, g3], !1);
      })(),
      ledMat = new M.ShaderMaterial({
        uniforms: { t: { value: 0 } },
        vertexShader: "varying float vY; varying float vI; void main(){ vY=position.y+position.x; vI=instanceMatrix[3][2]*1.7+instanceMatrix[3][0]; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
        fragmentShader: "varying float vY; varying float vI; uniform float t; void main(){ float k=.5+.5*sin(vY*9.-t*4.+vI); vec3 a=vec3(4.,.6,2.2), b2=vec3(.6,3.,4.); gl_FragColor=vec4(mix(a,b2,k),1.); }",
      }),
      ledI = new M.InstancedMesh(ledG, ledMat, C.length);
    (C.forEach(([Ve, gt, ns], $s) => {
      let as = $s % 3;
      (ye.position.set(Ve, 0, gt),
        ye.rotation.set(0, ns, 0),
        ye.scale.setScalar(1),
        ye.updateMatrix(),
        V[as].setMatrixAt(pe[as]++, ye.matrix),
        ledI.setMatrixAt($s, ye.matrix));
      let xi = new M.Vector3(0, 1.32, 0.262).applyEuler(ye.rotation);
      (ye.position.set(Ve + xi.x, xi.y, gt + xi.z), ye.rotation.set(-0.15, ns, 0, "YXZ"), ye.updateMatrix(), _t.setMatrixAt($s, ye.matrix));
      let vi = new M.Vector3(0, 0.9, 0.436).applyEuler(new M.Euler(0, ns, 0));
      (ye.position.set(Ve + vi.x, vi.y, gt + vi.z), ye.rotation.set(0, ns, 0, "XYZ"), ye.updateMatrix(), ro.setMatrixAt($s, ye.matrix));
    }),
      V.forEach((Ve, gt) => {
        ((Ve.count = pe[gt]), (Ve.castShadow = !0), t.add(Ve));
      }),
      t.add(_t, ro, ledI),
      i.update.push((Ve, gt) => {
        ((ot.uniforms.t.value = gt), (ao.uniforms.t.value = gt), (ledMat.uniforms.t.value = gt));
      }),
      o(-12.85, -11.15, 3.5, 11.6),
      o(-12.85, -11.15, -11.7, -3.6),
      i.ao(-13, -11, 3.3, 11.8),
      i.ao(-13, -11, -11.9, -3.4));
    let lo = [];
    for (let [Ve, gt] of C) lo.push([Ve + (Ve > -12 ? 0.75 : -0.75), gt]);
    (fe(
      t,
      lo.filter((Ve, gt) => gt % 2 === 0),
    ),
      (i.slotSeats = C.filter((Ve) => Ve[0] > -12 && Ve[1] > 0).map((Ve) => [Ve[0] + 0.75, Ve[1], Ve[2]])));
  }
  {
    let T = new ae(),
      H = (Z, V, pe) => {
        let ye = me(Z, 0, V, pe),
          Ce = (Re, Fe, ot, _t, ao, ro, lo) => T.add(Re, new M.BoxGeometry(Fe, ot, _t), ye.clone().multiply(me(ao, ro, lo)));
        (Ce(b.leatherTeal, 2.2, 0.36, 0.86, 0, 0.3, 0),
          Ce(b.leatherTeal, 2.2, 0.72, 0.22, 0, 0.66, -0.36),
          Ce(b.leatherTeal, 0.2, 0.52, 0.86, -1.1, 0.42, 0),
          Ce(b.leatherTeal, 0.2, 0.52, 0.86, 1.1, 0.42, 0),
          Ce(b.brass, 2.3, 0.04, 0.9, 0, 0.1, 0));
      };
    (H(-16.9, 13.8, Math.PI),
      H(-18.9, 11, Math.PI / 2),
      o(-18.4, -15.6, 13.2, 15),
      o(-20, -18.3, 9.7, 12.3),
      i.ao(-18.4, -15.6, 13.2, 15),
      i.ao(-20, -18.3, 9.7, 12.3),
      T.cyl(b.topMarble, 0.6, 0.6, 0.05, -16.6, 0.46, 11.7, 32),
      T.cyl(b.brass, 0.05, 0.05, 0.44, -16.6, 0.22, 11.7, 12),
      T.cyl(b.brass, 0.3, 0.32, 0.03, -16.6, 0.02, 11.7, 24),
      i.addCircle(-16.6, 11.7, 0.62));
    let C = new M.MeshStandardMaterial({ color: 2914885, roughness: 0.55 });
    for (let [Z, V] of [
      [-19, -13.6],
      [19, -13.6],
      [-4.9, 14],
      [4.9, 14],
      [19, 13.8 - 3.2],
    ])
      (T.lathe(
        b.coral,
        [
          [0, 0],
          [0.34, 0],
          [0.42, 0.5],
          [0.4, 0.54],
          [0, 0.54],
        ],
        Z,
        0,
        V,
        24,
      ),
        T.cyl(C, 0.13, 0.16, 1.6, Z, 1.2, V, 12),
        T.sph(C, 0.13, Z, 2, V, 12),
        T.cyl(C, 0.07, 0.07, 0.42, Z + 0.28, 1.35, V, 10, 0, Math.PI / 2),
        T.cyl(C, 0.07, 0.08, 0.5, Z + 0.48, 1.6, V, 10),
        T.sph(C, 0.07, Z + 0.48, 1.85, V, 10),
        T.cyl(C, 0.06, 0.06, 0.36, Z - 0.24, 1.1, V, 10, 0, Math.PI / 2),
        T.cyl(C, 0.06, 0.07, 0.4, Z - 0.42, 1.3, V, 10),
        T.sph(C, 0.06, Z - 0.42, 1.5, V, 10),
        i.addCircle(Z, V, 0.5),
        i.ao(Z - 0.5, Z + 0.5, V - 0.5, V + 0.5));
    T.build(t, { cast: !1 });
    let X = (Z, V, pe, ye, Ce) => {
      let Re = new ae();
      (Re.box(b.brass, 1.3, 1.9, 0.05, 0, 0, 0), Re.build(new M.Group()));
      let Fe = new M.Mesh(new M.BoxGeometry(1.3, 1.9, 0.05), b.brass);
      (Fe.position.set(V, pe, ye), (Fe.rotation.y = Ce), t.add(Fe));
      let ot = new M.Mesh(new M.PlaneGeometry(1.18, 1.77), new M.MeshBasicMaterial({ map: Xn(Z), color: new M.Color(0.95, 0.95, 0.95) }));
      (ot.position.set(V + Math.sin(Ce) * 0.03, pe, ye + Math.cos(Ce) * 0.03), (ot.rotation.y = Ce), t.add(ot));
    };
    (X(0, -19.9, 5.2, -9, Math.PI / 2), X(1, -19.9, 5.2, 7.5, Math.PI / 2), X(2, -7.5 - 8.5, 5.2, -14.9, 0), X(0, -10, 5.2, 14.9, Math.PI));
  }
  [
    ["boss", "BIG ZORG", "Directeur"],
    ["croupier", "GLORP", "Croupier"],
    ["barman", "VELOURS", "Barman"],
    ["caissier", "M. KRILL", "Caissier"],
  ].forEach(([H, C, X], Z) => {
    if (!e[H]) return;
    let { c: V, g: pe } = xe(320, 420);
    ((pe.fillStyle = "#efe4c8"),
      pe.fillRect(0, 0, 320, 420),
      pe.drawImage(e[H], 24, 24, 272, 272),
      (pe.fillStyle = "#2a1608"),
      (pe.textAlign = "center"),
      (pe.font = `18px ${O.mono}`),
      pe.fillText("EMPLOY\xC9 DU MOIS", 160, 330),
      (pe.font = `38px ${O.deco}`),
      pe.fillText(C, 160, 372),
      (pe.font = `18px ${O.mono}`),
      pe.fillText(X, 160, 402));
    let ye = -11.4 + Z * 1.12,
      Ce = new M.Mesh(new M.BoxGeometry(0.96, 1.22, 0.05), b.brass);
    (Ce.position.set(ye, 2.5, -14.94), t.add(Ce));
    let Re = ve(V, { aniso: 8 }),
      Fe = new M.Mesh(
        new M.PlaneGeometry(0.86, 1.13),
        new M.MeshStandardMaterial({ map: Re, roughness: 0.3, emissive: 16777215, emissiveMap: Re, emissiveIntensity: 0.32 }),
      );
    (Fe.position.set(ye, 2.5, -14.9), t.add(Fe));
  });
  {
    let T = new M.ShaderMaterial({
        transparent: !0,
        depthWrite: !1,
        blending: M.AdditiveBlending,
        side: M.DoubleSide,
        uniforms: { c: { value: new M.Color(1, 0.72, 0.42) }, t: { value: 0 } },
        vertexShader:
          "varying vec2 vUv; varying vec3 vN,vV; varying float vS; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); vS=modelMatrix[3][0]; gl_Position=projectionMatrix*mv; }",
        fragmentShader:
          "varying vec2 vUv; varying vec3 vN,vV; varying float vS; uniform vec3 c; uniform float t; void main(){ float f=pow(abs(dot(vN,vV)),2.6); float h=smoothstep(0.,.9,vUv.y); float n=.82+.18*sin(vUv.y*9.+t*.4+vS+vUv.x*40.); gl_FragColor=vec4(c,f*h*n*.075); }",
      }),
      H = new M.CylinderGeometry(0.2, 1.75, 5.6, 28, 1, !0);
    i.cones = [];
    for (let [Re, Fe] of [
      [-5.5, -2.4],
      [5.5, -2.4],
      [-15, 0],
      [16, 0.5],
      [0, -10.6],
      [12.4, 9.8],
      [-9.6, 9],
      [9.6, 9],
    ]) {
      let ot = new M.Mesh(H, T);
      (ot.position.set(Re, Ee.h - 2.8, Fe), ot.layers.set(1), (ot.renderOrder = 5), t.add(ot), i.cones.push(ot));
    }
    (i.update.push((Re, Fe) =>
      i.cones.forEach((ot, _t) => {
        ((ot.rotation.z = Math.sin(Fe * 0.35 + _t * 1.7) * 0.2), (ot.rotation.x = Math.cos(Fe * 0.27 + _t) * 0.16));
      }),
    ),
      (i.hazeBeam = T));
    let C = 110,
      X = new Float32Array(C * 3),
      Z = new Float32Array(C),
      V = new Float32Array(C);
    for (let Re = 0; Re < C; Re++)
      ((X[Re * 3] = $(-19, 19)),
        (X[Re * 3 + 1] = $(1.4, 6.2)),
        (X[Re * 3 + 2] = $(-14, 14)),
        (Z[Re] = Re < 44 ? $(420, 900) : $(5, 13)),
        (V[Re] = $(G)));
    let pe = new M.BufferGeometry();
    (pe.setAttribute("position", new M.BufferAttribute(X, 3)),
      pe.setAttribute("sz", new M.BufferAttribute(Z, 1)),
      pe.setAttribute("ph", new M.BufferAttribute(V, 1)));
    let ye = new M.ShaderMaterial({
        transparent: !0,
        depthWrite: !1,
        blending: M.AdditiveBlending,
        uniforms: { t: { value: 0 }, c: { value: new M.Color(1, 0.74, 0.48) }, h: { value: 1 } },
        vertexShader:
          "attribute float sz,ph; uniform float t,h; varying float vA,vR,vB; void main(){ vec3 p=position; p.x+=sin(t*.05+ph)*1.6; p.z+=cos(t*.04+ph*2.)*1.4; p.y+=sin(t*.09+ph)*.4; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; gl_PointSize=min(sz*h/max(d,1.),h*520.); vR=ph+t*.03; vB=step(100.,sz); vA=vB>.5?smoothstep(.6,3.5,d):(smoothstep(.2,1.4,d)*(1.-smoothstep(5.,14.,d))*(.5+.5*sin(t*.8+ph*5.))); }",
        fragmentShader:
          "varying float vA,vR,vB; uniform vec3 c; void main(){ vec2 u=gl_PointCoord-.5; float r=length(u); if(r>.5) discard; if(vB>.5){ float s=sin(vR),k=cos(vR); vec2 q=vec2(k*u.x-s*u.y,s*u.x+k*u.y); float n=.55+.25*sin(q.x*9.+vR*3.)*sin(q.y*11.-vR)+.2*sin((q.x+q.y)*21.); gl_FragColor=vec4(c,pow(1.-r*2.,2.)*n*.022*vA); } else gl_FragColor=vec4(c*1.5,(1.-r*2.)*.34*vA); }",
      }),
      Ce = new M.Points(pe, ye);
    ((Ce.frustumCulled = !1),
      Ce.layers.set(1),
      (Ce.renderOrder = 6),
      t.add(Ce),
      (i.smoke = ye),
      i.update.push((Re, Fe) => {
        ((Ce.visible = s.quality !== "low"),
          (T.uniforms.t.value = Fe),
          (ye.uniforms.t.value = Fe),
          (ye.uniforms.h.value = s.renderer.domElement.height / 720));
      }));
  }
  {
    let T = new ae(),
      H = 8.7,
      C = -14.45;
    (T.box(b.steel, 1, 2.1, 0.7, H, 1.05, C),
      T.box(b.chrome, 1.04, 0.06, 0.74, H, 2.12, C),
      T.box(b.black, 0.6, 0.04, 0.05, H, 0.82, C + 0.36),
      T.box(b.gloss, 0.76, 0.3, 0.04, H, 1.14, C + 0.36));
    for (let V = 0; V < 12; V++) T.box(b.chrome, 0.07, 0.04, 0.02, H - 0.09 + (V % 3) * 0.09, 1.24 - Math.floor(V / 3) * 0.06, C + 0.385);
    T.build(t, { cast: !0 });
    let X = rt(0.56, 0.42, 448, 336, 1.3);
    (X.mesh.position.set(H, 1.62, C + 0.36), t.add(X.mesh));
    {
      let V = X.g;
      ((V.fillStyle = "#06284a"),
        V.fillRect(0, 0, 448, 336),
        (V.fillStyle = "#7fe7d6"),
        (V.font = `44px ${O.mono}`),
        (V.textAlign = "center"),
        V.fillText("RETRAIT", 224, 90),
        (V.fillStyle = "#ffe3a4"),
        (V.font = `30px ${O.mono}`),
        V.fillText("INS\xC9REZ VOTRE CARTE", 224, 170),
        V.fillText("ET VOTRE CONSCIENCE", 224, 214),
        (X.t.needsUpdate = !0));
    }
    let Z = Ge("Distributeur", { width: 1.7, color: "#7fe7d6", font: O.deco, size: 100, intensity: 1.4 });
    (Z.position.set(H, 2.5, C + 0.3), t.add(Z), i.neons.push(Z), o(H - 0.55, H + 0.55, -15, C + 0.42));
  }
  {
    let T = new ae(),
      H = new M.MeshBasicMaterial({ color: new M.Color(2.2, 1.5, 0.8) });
    for (let C = -18; C <= 18; C += 6)
      if (!(Math.abs(C) < 5))
        for (let [X, Z] of [[-14.92, 0.1]])
          (T.box(b.brass, 0.08, 0.5, 0.05, C, 3.05, X), T.add(H, new M.ConeGeometry(0.16, 0.26, 16, 1, !0), me(C, 3.25, X + 0.1)));
    for (let C = -12; C <= 12; C += 6)
      for (let X of [-1, 1])
        (T.box(b.brass, 0.05, 0.5, 0.08, X * 19.92, 3.05, C), T.add(H, new M.ConeGeometry(0.16, 0.26, 16, 1, !0), me(X * 19.82, 3.25, C)));
    (T.box(b.chrome, 1, 0.04, 0.6, -2.8, 0.9, -9.6), T.box(b.chrome, 1, 0.04, 0.6, -2.8, 0.35, -9.6));
    for (let [C, X] of [
      [-3.25, -9.85],
      [-2.35, -9.85],
      [-3.25, -9.35],
      [-2.35, -9.35],
    ])
      (T.cyl(b.chrome, 0.012, 0.012, 0.9, C, 0.47, X, 8), T.cyl(b.black, 0.05, 0.05, 0.03, C, 0.03, X, 12));
    for (let C = 0; C < 12; C++)
      T.cyl(
        [b.coral, b.teal, b.brass, b.cream][C % 4],
        0.08,
        0.08,
        0.1 + (C % 3) * 0.06,
        -3.15 + (C % 4) * 0.2,
        0.98,
        -9.75 + (C >> 2) * 0.17,
        16,
      );
    (T.build(t, { cast: !1 }), i.circles.push([-2.8, -9.6, 0.65]));
  }
  {
    let T = new M.Group();
    (T.position.set(0, 0, 3), t.add(T));
    let H = new ae();
    (H.lathe(
      b.wood,
      [
        [0, 0],
        [2.1, 0],
        [2.1, 0.1],
        [1.9, 0.14],
        [1.7, 0.6],
        [1.5, 0.66],
        [0.32, 0.8],
        [0.26, 1.5],
        [0.4, 1.7],
        [0, 1.74],
      ],
      0,
      0,
      0,
      56,
    ),
      H.add(b.brass, new M.TorusGeometry(1.9, 0.03, 10, 72).rotateX(Math.PI / 2), me(0, 0.16, 0)),
      H.add(b.stripAccent, new M.TorusGeometry(1.72, 0.024, 10, 72).rotateX(Math.PI / 2), me(0, 0.62, 0)),
      H.build(T, { cast: !0 }));
    let C = Xt(0.95, { lights: 16 });
    ((C.position.y = 2.5), T.add(C), (i.heroSaucer = C));
    let X = rt(1, 1, 2048, 128, 1.7),
      Z = new M.Mesh(new M.CylinderGeometry(1.42, 1.56, 0.28, 64, 1, !0), X.mesh.material);
    ((Z.position.y = 0.74),
      T.add(Z),
      (X.t.wrapS = M.RepeatWrapping),
      (i.drawJackpot = (V) => {
        let pe = X.g;
        ((pe.fillStyle = "#12051f"),
          pe.fillRect(0, 0, 2048, 128),
          (pe.fillStyle = "#a6ff3d"),
          (pe.font = `82px ${O.mono}`),
          (pe.textAlign = "center"),
          (pe.textBaseline = "middle"));
        for (let ye = 0; ye < 3; ye++) pe.fillText("JACKPOT " + Q(V).replace("\xA0$", " $"), 340 + ye * 684, 68);
        X.t.needsUpdate = !0;
      }),
      i.addCircle(0, 3, 2.25),
      i.ao(-2.2, 2.2, 0.8, 5.2),
      i.update.push((V, pe) => {
        ((C.rotation.y = pe * 0.5), (C.position.y = 2.5 + Math.sin(pe * 0.8) * 0.08), C.userData.spin(pe), (Z.rotation.y = -pe * 0.12));
      }));
  }
  // ---------- ZONE 67 : hologramme géant, lasers, anneaux lumineux ----------
  {
    let F67 = (i.fx67 = { fievre: 0, lasers: [] }),
      holo = new M.Group();
    holo.position.set(0, 4.75, 3);
    let h6 = Ge("67", { width: 2.2, color: "#a6ff3d", size: 220, intensity: 1.5 });
    h6.material.side = M.DoubleSide;
    let h7 = h6.clone();
    ((h7.material = h6.material), (h7.rotation.y = Math.PI / 2), holo.add(h6, h7), t.add(holo), (F67.holo = holo), (F67.holoMat = h6.material));
    // anneaux holographiques
    let anneau = (r, c) => {
      let m = new M.Mesh(new M.TorusGeometry(r, 0.018, 8, 96), new M.MeshBasicMaterial({ color: new M.Color(c).multiplyScalar(3), transparent: !0, opacity: 0.85, blending: M.AdditiveBlending, depthWrite: !1 }));
      return ((m.rotation.x = Math.PI / 2), holo.add(m), m);
    };
    F67.anneaux = [anneau(1.35, "#ff3d9a"), anneau(1.6, "#33e6ff"), anneau(1.15, "#ffd23f")];
    // cône de projection depuis la soucoupe
    let cone = new M.Mesh(
      new M.CylinderGeometry(1.5, 0.25, 1.7, 48, 1, !0),
      new M.ShaderMaterial({
        transparent: !0, depthWrite: !1, blending: M.AdditiveBlending, side: M.DoubleSide,
        uniforms: { t: { value: 0 }, c: { value: new M.Color(0.5, 1.4, 0.4) }, a: { value: 1 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: "varying vec2 vUv; uniform float t,a; uniform vec3 c; void main(){ float s=.55+.45*sin(vUv.y*60.-t*8.); float f=smoothstep(0.,.6,vUv.y)*(1.-vUv.y); gl_FragColor=vec4(c*s, f*.16*a); }",
      }),
    );
    ((cone.position.set(0, 3.85, 3), t.add(cone)), (F67.cone = cone));
    // lasers du plafond qui balaient la salle
    let couleurs = ["#ff3d9a", "#33e6ff", "#a6ff3d", "#ffd23f"],
      geoL = new M.CylinderGeometry(0.012, 0.012, 1, 6, 1, !0).translate(0, -0.5, 0);
    for (let k = 0; k < 12; k++) {
      let piv = new M.Group(),
        x = [-17, -9, 9, 17][k % 4],
        z = [-12, 0, 12][Math.floor(k / 4)];
      piv.position.set(x, Ee.h - 0.12, z);
      let mat = new M.MeshBasicMaterial({ color: new M.Color(couleurs[k % 4]).multiplyScalar(4), transparent: !0, opacity: 0.55, blending: M.AdditiveBlending, depthWrite: !1 }),
        l = new M.Mesh(geoL, mat);
      ((l.scale.y = 9), piv.add(l), t.add(piv), F67.lasers.push({ piv, mat, ph: k * 1.7, x, z }));
    }
    i.update.push((dt, T) => {
      let f = F67.fievre;
      ((holo.rotation.y = T * (0.7 + f * 2.2)),
        (holo.position.y = 4.75 + Math.sin(T * 1.3) * 0.12),
        holo.scale.setScalar(1 + f * 0.25 + (f > 0.5 ? Math.max(0, Math.sin(T * 10)) * 0.08 : 0)),
        (F67.holoMat.opacity = 0.75 + Math.sin(T * 23) * 0.1 * Math.random() + 0.15),
        F67.anneaux.forEach((m, k) => ((m.rotation.z = T * (k % 2 ? -1 : 1) * (0.6 + k * 0.3)), (m.position.y = Math.sin(T * 1.7 + k * 2) * 0.35))),
        (cone.material.uniforms.t.value = T),
        cone.material.uniforms.c.value.setRGB(0.5 + f * 1.2, 1.4 - f * 0.3, 0.4 + f * 1.4));
      for (let L of F67.lasers) {
        let v = 0.35 + f * 1.4,
          ax = Math.sin(T * v + L.ph) * (0.55 + f * 0.25),
          az = Math.cos(T * v * 0.8 + L.ph * 1.3) * (0.55 + f * 0.25);
        (L.piv.rotation.set(ax, 0, az), (L.mat.opacity = (0.18 + f * 0.5) * (0.85 + 0.15 * Math.sin(T * 30 + L.ph))));
      }
    });
  }
  let ie = new M.HemisphereLight(16777215, 0, 0.62);
  (t.add(ie), (i.hemi = ie));
  let $e = (T, H, C, X) => {
    let Z = new M.PointLight(16777215, X, 22, 1.7);
    return (Z.position.set(T, H, C), t.add(Z), Z);
  };
  i.zoneLights = [$e(-15, 4.6, 0, 62), $e(16, 4.6, 0, 62), $e(12, 3.6, 11, 36), $e(0, 3.6, -10, 42)];
  let D = new M.SpotLight(16777215, 230, 40, 1.15, 0.65, 1.5);
  (D.position.set(0, 6.5, 3),
    D.target.position.set(0, 0, 3),
    (D.castShadow = !0),
    D.shadow.mapSize.set(2048, 2048),
    (D.shadow.camera.near = 0.5),
    (D.shadow.camera.far = 30),
    (D.shadow.bias = -8e-4),
    (D.shadow.radius = 5),
    t.add(D, D.target),
    (i.key = D));
  let Le = new M.PointLight(16769712, 34, 12, 1.6);
  (Le.position.set(0, 3.8, -2), t.add(Le), (i.tableLight = Le));
  let qe = new M.PointLight(16773328, 0, 7, 1.8);
  (qe.position.set(0, 3, 0), t.add(qe), (i.seatLight = qe));
  let dt = new M.PointLight(16777215, 0, 26, 1.7);
  (t.add(dt), (i.cineA = dt));
  let bt = new M.ShaderMaterial({
      transparent: !0,
      depthWrite: !1,
      blending: M.AdditiveBlending,
      side: M.DoubleSide,
      uniforms: { c: { value: new M.Color(1, 0.55, 0.15) }, t: { value: 0 }, a: { value: 1 } },
      vertexShader:
        "varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
      fragmentShader:
        "varying vec2 vUv; varying vec3 vN,vV; uniform vec3 c; uniform float t,a; void main(){ float f=pow(abs(dot(vN,vV)),1.6); float s=.75+.25*sin(vUv.y*30.-t*5.); gl_FragColor=vec4(c*1.6,f*s*a*(.14+.5*(1.-vUv.y)*0.)+f*s*a*.3*vUv.y); }",
    }),
    ht = new M.Mesh(new M.CylinderGeometry(0.3, 1.5, Ee.h, 32, 1, !0), bt);
  ((ht.position.y = Ee.h / 2),
    (ht.visible = !1),
    ht.layers.set(1),
    t.add(ht),
    (i.hotBeam = ht),
    i.update.push((T, H) => {
      bt.uniforms.t.value = H;
    }),
    (i.beamMat = bt));
  {
    let T = ht.clone();
    ((T.material = bt.clone()),
      (T.material.uniforms.c.value = new M.Color(0.2, 1, 0.4)),
      (T.visible = !1),
      t.add(T),
      (i.hackBeam = T),
      i.update.push((H, C) => {
        T.material.uniforms.t.value = C;
      }));
  }
  // ---------- ZONE 67 : mobilier réaliste ----------
  if (zMEUBLES.pret) {
    let pose = (n, dim, val, x, z, ry = 0, y = 0) => {
      let m = zMeuble(n, dim, val);
      return m ? (m.position.set(x, y, z), (m.rotation.y = ry), t.add(m), m) : null;
    };
    // salon d'attente près de l'entrée
    (pose("sofa_03", "x", 2.3, -8.2, 13.9, Math.PI), pose("modern_arm_chair_01", "y", 0.9, -10.3, 12.3, Math.PI * 0.62), pose("modern_arm_chair_01", "y", 0.9, -6.1, 12.3, -Math.PI * 0.62), pose("modern_coffee_table_01", "x", 1.2, -8.2, 12.4),
      o(-9.5, -6.9, 13.2, 14.8), o(-10.9, -9.7, 11.7, 12.9), o(-6.7, -5.5, 11.7, 12.9), o(-8.8, -7.6, 12, 12.8));
    pose("wine_bottles_01", "x", 0.5, -8.2, 12.4, 0.4, 0.42);
    // salon de fumeurs (côté machines)
    (pose("mid_century_lounge_chair", "y", 0.85, -17.5, -9, Math.PI / 2), pose("mid_century_lounge_chair", "y", 0.85, -17.5, -6.8, Math.PI / 2), o(-18.1, -16.9, -9.6, -6.2));
    // plantes
    for (let [x, z] of [[19.2, 14.2], [-10.8, 14.3], [-3.3, 14.3], [3.3, 14.3], [-19.2, -8], [19.2, 1.5], [-14, -14.3], [8.2, -12.9]]) (pose("potted_plant_04", "y", 1.5 + Math.random() * 0.4, x, z, Math.random() * 6.28), i.addCircle(x, z, 0.45));
    // suspensions modernes au-dessus des tables
    for (let [x, z] of [[-5.45, -1.95], [5.55, -1.6]]) {
      let l = pose("modern_ceiling_lamp_01", "y", 0.5, x, z, 0, 3.35);
      if (l) {
        let fil = new M.Mesh(new M.CylinderGeometry(0.006, 0.006, Ee.h - 3.8, 6), b.black);
        ((fil.position.y = (Ee.h - 3.8) / 2 + 0.45), l.add(fil));
      }
    }
  }
  return (
    (i.setNight = (T) => {
      i.palette = T;
      let H = Dn[T];
      (ie.color.set(H.sky).multiplyScalar(2.2),
        ie.groundColor.set(H.ground).multiplyScalar(1.4),
        i.zoneLights.forEach((C, X) => C.color.set(H.zones[X])),
        D.color.set(H.key),
        (t.fog = new M.FogExp2(H.fog, 0.012)),
        b.stripAccent.color.set(H.zones[1]).multiplyScalar(3.2),
        b.strip.color.set(H.zones[0]).multiplyScalar(2.8),
        b.bulb.color.set(H.key).multiplyScalar(3),
        s.fin.uniforms.tint.value.set(...H.tint),
        (s.renderer.toneMappingExposure = H.exp),
        i.hazeBeam.uniforms.c.value.set(H.key),
        i.smoke.uniforms.c.value.set(H.key).lerp(new M.Color(1, 1, 1), 0.2),
        i.paintFloor(T),
        (s.renderer.shadowMap.needsUpdate = !0));
    }),
    i.update.push((T, H) => {
      let f = i.fx67 ? i.fx67.fievre : 0,
        k = 0.5 + 0.5 * Math.sin(H * (0.35 + f * 2.2)),
        k2 = 1 - k;
      (b.ledA.color.setRGB(3 * k + 0.4 * k2, 0.5 * k + 2.4 * k2, 2 * k + 3.2 * k2), b.ledB.color.setRGB(0.4 * k + 2.2 * k2, 2.4 * k + 0.6 * k2, 3.2 * k + 2.8 * k2));
    }),
    i.update.push((T, H) => {
      for (let C = 0; C < i.neons.length; C++) {
        let X = i.neons[C],
          Z = X.userData.base,
          V = X.userData.force;
        if (V !== void 0) {
          X.material.color.setScalar(Z * V);
          continue;
        }
        let pe = Math.sin(H * 2.3 + C * 3.1) + Math.sin(H * 17 + C) * 0.4;
        X.material.color.setScalar(Z * (pe > 1.27 ? 0.45 : 1));
      }
    }),
    I.build(t),
    i
  );
}
import * as ne from "three";
var te = {},
  tt = {},
  cs = (s, e, t) => {
    let i = Te((t - s) / (e - s));
    return i * i * (3 - 2 * i);
  },
  nt = (s, e) => Math.exp(-(s * s) / (e * e)),
  Tr = (s, e, t, i, o) => 0.5 * (2 * e + (t - s) * o + (2 * s - 5 * e + 4 * t - i) * o * o + (3 * e - s - 3 * t + i) * o * o * o);
function Mr(s, e) {
  let t = [],
    i = ["y", "rx", "rz", "x", "z"],
    o = s.map((r) => ({ x: 0, z: 0, ...r })),
    n = o.length;
  for (let r = 0; r < n - 1; r++)
    for (let l = 0; l < e; l++) {
      let h = l / e,
        f = o[Math.max(0, r - 1)],
        c = o[r],
        u = o[r + 1],
        p = o[Math.min(n - 1, r + 2)],
        g = {};
      (i.forEach((x) => (g[x] = Tr(f[x], c[x], u[x], p[x], h))), (g.rx = Math.max(5e-4, g.rx)), (g.rz = Math.max(5e-4, g.rz)), t.push(g));
    }
  let a = { ...o[n - 1] };
  return ((a.rx = Math.max(5e-4, a.rx)), (a.rz = Math.max(5e-4, a.rz)), t.push(a), t);
}
function at(s, e = 18, t = 3, i) {
  let o = Mr(s, t),
    n = o.length,
    a = e + 1,
    r = new Float32Array(n * a * 3),
    l = new Float32Array(n * a * 2),
    h = [],
    f = new ne.Vector3(),
    c = i ? new Float32Array(n * a * 3) : null;
  for (let g = 0; g < n; g++)
    for (let x = 0; x < a; x++) {
      let v = (x / e) * G - Math.PI,
        E = o[g],
        S = g * a + x;
      f.set(E.x + Math.sin(v) * E.rx, E.y, E.z + Math.cos(v) * E.rz);
      let k = i ? i(f, x / e, g / (n - 1)) : 1;
      (r.set([f.x, f.y, f.z], S * 3), l.set([x / e, g / (n - 1)], S * 2), c && c.set([k, k, k], S * 3));
    }
  for (let g = 0; g < n - 1; g++)
    for (let x = 0; x < e; x++) {
      let v = g * a + x,
        E = v + a;
      h.push(v, v + 1, E, E, v + 1, E + 1);
    }
  let u = new ne.BufferGeometry();
  (u.setAttribute("position", new ne.BufferAttribute(r, 3)),
    u.setAttribute("uv", new ne.BufferAttribute(l, 2)),
    u.setIndex(h),
    c && u.setAttribute("color", new ne.BufferAttribute(c, 3)),
    u.computeVertexNormals());
  let p = u.attributes.normal;
  for (let g = 0; g < n; g++) {
    let x = g * a,
      v = x + e,
      E = p.getX(x) + p.getX(v),
      S = p.getY(x) + p.getY(v),
      k = p.getZ(x) + p.getZ(v),
      B = Math.hypot(E, S, k) || 1;
    (p.setXYZ(x, E / B, S / B, k / B), p.setXYZ(v, E / B, S / B, k / B));
  }
  return ((u.userData.rows = o), u);
}
var Rr = (s, e) => {
  for (let t = 0; t < s.length - 1; t++) {
    let i = s[t],
      o = s[t + 1];
    if (e >= i.y && e <= o.y) {
      let n = (e - i.y) / (o.y - i.y || 1);
      return { rx: i.rx + (o.rx - i.rx) * n, rz: i.rz + (o.rz - i.rz) * n };
    }
  }
  return s[e < s[0].y ? 0 : s.length - 1];
};
function hs(s, e, t, i, o, n, a = 14, r = 6) {
  let l = r + 1,
    h = a + 1,
    f = new Float32Array(h * l * 3),
    c = new Float32Array(h * l * 2),
    u = [];
  for (let g = 0; g < h; g++)
    for (let x = 0; x < l; x++) {
      let v = e + (t - e) * (g / a),
        E = i(v),
        S = o(v),
        k = E + (S - E) * (x / r),
        B = Rr(s, v),
        U = g * l + x,
        w = Te(Math.abs(k) / B.rx, 0, 0.995),
        F = B.rz * Math.sqrt(1 - w * w) + n(v, x / r);
      (f.set([k, v, F], U * 3), c.set([x / r, g / a], U * 2));
    }
  for (let g = 0; g < a; g++)
    for (let x = 0; x < r; x++) {
      let v = g * l + x,
        E = v + l;
      u.push(v, v + 1, E, E, v + 1, E + 1);
    }
  let p = new ne.BufferGeometry();
  return (
    p.setAttribute("position", new ne.BufferAttribute(f, 3)),
    p.setAttribute("uv", new ne.BufferAttribute(c, 2)),
    p.setIndex(u),
    p.computeVertexNormals(),
    p
  );
}
var Kt = (s) =>
    bo(
      s.map(([e, t]) => {
        let i = e.index ? e.toNonIndexed() : e.clone();
        return (t && i.applyMatrix4(t), ["color"].forEach((o) => i.deleteAttribute(o)), i);
      }),
    ),
  kt = (s = 0, e = 0, t = 0, i = 0, o = 0, n = 0, a = 1, r = a, l = a) =>
    new ne.Matrix4().compose(new ne.Vector3(s, e, t), new ne.Quaternion().setFromEuler(new ne.Euler(i, o, n)), new ne.Vector3(a, r, l));
function kr() {
  return at(
    [
      [-0.212, 0.0015],
      [-0.205, 0.022],
      [-0.178, 0.044],
      [-0.14, 0.066],
      [-0.09, 0.094],
      [-0.03, 0.128],
      [0.03, 0.156],
      [0.09, 0.172],
      [0.155, 0.181],
      [0.215, 0.171],
      [0.265, 0.138],
      [0.3, 0.09],
      [0.318, 0.04],
      [0.323, 0.0015],
    ].map(([e, t]) => ({ y: e, rx: t, rz: t * 0.98 })),
    56,
    4,
    (e, t, i) => {
      let { x: o, y: n } = e,
        a = e.z,
        r = 1;
      ((a *= 1 + 0.2 * cs(0.02, -0.12, a) * cs(-0.1, 0.12, n)), (a *= 1 - 0.1 * cs(0, 0.1, a) * cs(0.2, -0.05, n)));
      let l = Math.abs(o),
        h = cs(0.02, 0.09, a),
        f = nt(l - 0.086, 0.066) * nt(n - 0.032 - (l - 0.08) * 0.42, 0.048) * h,
        c = nt(n - 0.092 + l * 0.26, 0.018) * nt(l - 0.075, 0.075) * h,
        u = nt(l - 0.104, 0.038) * nt(n + 0.047, 0.03) * h,
        p = nt(o, 0.0115) * nt(n + 0.04, 0.05) * h,
        g = nt(l - 0.0115, 0.0055) * nt(n + 0.071, 0.0055) * h,
        x = nt(n + 0.126, 0.0042) * nt(o, 0.031) * h,
        v = nt(n + 0.116, 0.008) * nt(o, 0.032) * h,
        E = nt(n + 0.137, 0.009) * nt(o, 0.024) * h,
        S = nt(l - 0.165, 0.03) * nt(n - 0.09, 0.06),
        k = nt(l - 0.09, 0.03) * nt(n + 0.1, 0.03) * h,
        B = -0.03 * f + 0.0062 * c + 0.0085 * u + 0.0075 * p - 0.0085 * g - 0.0055 * x + 0.0028 * v + 0.0026 * E - 0.005 * S - 0.0062 * k,
        U = Math.hypot(o, n - 0.06, a) || 1;
      return (
        (e.x = o + (o / U) * B),
        (e.y = n + ((n - 0.06) / U) * B),
        (e.z = a + (a / U) * B),
        (r -= 0.62 * f + 0.72 * g + 0.6 * x + 0.2 * k),
        (r -= 0.3 * cs(-0.13, -0.21, n)),
        (r += 0.1 * u + 0.07 * c),
        Te(r, 0.2, 1.1)
      );
    },
  );
}
function Sr() {
  if (tt.skinT) return tt.skinT;
  let s = 512,
    e = xe(s),
    t = xe(s);
  ((e.g.fillStyle = "#e6e6e0"), e.g.fillRect(0, 0, s, s), (t.g.fillStyle = "#808080"), t.g.fillRect(0, 0, s, s));
  for (let a = 0; a < 240; a++) {
    let r = $(s),
      l = $(s),
      h = $(10, 54),
      f = e.g.createRadialGradient(r, l, 0, r, l, h),
      c = Math.random() < 0.5 ? "120,110,100" : "255,250,240";
    (f.addColorStop(0, `rgba(${c},.13)`), f.addColorStop(1, `rgba(${c},0)`), (e.g.fillStyle = f), e.g.fillRect(r - h, l - h, h * 2, h * 2));
  }
  for (let a = 0; a < 900; a++)
    ((e.g.fillStyle = `rgba(70,60,55,${$(0.05, 0.26)})`), e.g.beginPath(), e.g.arc($(s), $(s), $(0.5, 1.8), 0, G), e.g.fill());
  for (let a = 0; a < 3e4; a++) {
    let r = (118 + Math.random() * 20) | 0;
    ((t.g.fillStyle = `rgb(${r},${r},${r})`), t.g.fillRect($(s), $(s), 1.5, 1.5));
  }
  let i = (a, r, l, h, f, c, u) => {
    ((t.g.strokeStyle = f), (t.g.globalAlpha = u), (t.g.lineWidth = c), t.g.beginPath());
    for (let p = 0; p <= 30; p++) {
      let g = p / 30,
        x = a - l / 2 + l * g,
        v = r + Math.sin(g * Math.PI) * h + Math.sin(g * 19 + a) * 1.2;
      p ? t.g.lineTo(x, v) : t.g.moveTo(x, v);
    }
    (t.g.stroke(), (t.g.globalAlpha = 1));
  };
  for (let a = 0; a < 6; a++) {
    let r = s * (0.32 - a * 0.022);
    (i(s * 0.5, r, s * (0.2 + a * 0.015), -8 - a, "#2c2c2c", 3.4, 0.62),
      i(s * 0.5, r + 4, s * (0.2 + a * 0.015), -8 - a, "#d0d0d0", 2.4, 0.4));
  }
  for (let a of [-1, 1])
    for (let r = 0; r < 5; r++) {
      let l = s * (0.5 + a * $(0.12, 0.24)),
        h = s * $(0.12, 0.34),
        f = $(G);
      ((t.g.strokeStyle = "#a8a8a8"), (t.g.lineWidth = $(1.4, 2.8)), (t.g.globalAlpha = 0.65), t.g.beginPath(), t.g.moveTo(l, h));
      for (let c = 0; c < 18; c++) ((f += $(-0.45, 0.45)), (l += Math.cos(f) * 7), (h += Math.sin(f) * 7), t.g.lineTo(l, h));
      (t.g.stroke(), (t.g.globalAlpha = 1));
    }
  let o = ve(e.c, { aniso: 4 }),
    n = ve(t.c, { aniso: 4, srgb: !1 });
  return (tt.skinT = [o, n]);
}
function Hr(s) {
  let e = "wv" + s;
  if (tt[e]) return tt[e];
  let t = 128,
    { c: i, g: o } = xe(t);
  if (((o.fillStyle = "#808080"), o.fillRect(0, 0, t, t), s === "seq"))
    for (let n = 0; n < 2600; n++) {
      let a = (Math.random() * 255) | 0;
      ((o.fillStyle = `rgb(${a},${a},${a})`), o.beginPath(), o.arc($(t), $(t), 2.1, 0, G), o.fill());
    }
  else if (s === "vel")
    for (let n = 0; n < 1800; n++) {
      let a = (90 + Math.random() * 80) | 0;
      ((o.fillStyle = `rgba(${a},${a},${a},.5)`), o.beginPath(), o.ellipse($(t), $(t), $(2, 8), $(1, 3), $(3), 0, G), o.fill());
    }
  else
    for (let n = 0; n < t; n += 2)
      for (let a = 0; a < t; a += 2) {
        let r = (a + n) % 4 ? 96 : 164;
        ((o.fillStyle = `rgb(${r},${r},${r})`), o.fillRect(a, n, 2, 2));
      }
  return (tt[e] = ve(i, { rep: s === "seq" ? [5, 5] : [6, 6], srgb: !1, aniso: 2 }));
}
function wt(s, e = {}) {
  let t = "cl" + s + JSON.stringify(e);
  if (tt[t]) return tt[t];
  let { kind: i = "wool", ...o } = e,
    n = new ne.MeshPhysicalMaterial({
      color: s,
      roughness: 0.78,
      bumpMap: Hr(i),
      bumpScale: i === "wool" ? 0.45 : 1,
      sheen: 0.7,
      sheenRoughness: 0.5,
      sheenColor: new ne.Color(s).lerp(new ne.Color(16777215), 0.3),
      ...o,
    });
  return (tt[t] = n);
}
function $r() {
  if (te.head) return;
  ((te.head = kr()),
    (te.neck = at(
      [
        { y: -0.1, rx: 0.052, rz: 0.05 },
        { y: -0.04, rx: 0.04, rz: 0.04 },
        { y: 0.06, rx: 0.033, rz: 0.035, z: 0.004 },
        { y: 0.13, rx: 0.042, rz: 0.042, z: 0.008 },
      ],
      14,
      3,
    )),
    (te.jacket = at(
      [
        { y: -0.16, rx: 0, rz: 0 },
        { y: -0.155, rx: 0.176, rz: 0.13 },
        { y: -0.05, rx: 0.17, rz: 0.125 },
        { y: 0.1, rx: 0.15, rz: 0.11 },
        { y: 0.24, rx: 0.164, rz: 0.118 },
        { y: 0.36, rx: 0.192, rz: 0.125, z: 0.004 },
        { y: 0.455, rx: 0.226, rz: 0.112 },
        { y: 0.51, rx: 0.216, rz: 0.09 },
        { y: 0.552, rx: 0.13, rz: 0.076 },
        { y: 0.585, rx: 0.066, rz: 0.058 },
        { y: 0.6, rx: 0, rz: 0 },
      ],
      28,
      3,
    )),
    (te.belly = at(
      [
        { y: -0.12, rx: 0, rz: 0 },
        { y: -0.115, rx: 0.19, rz: 0.17 },
        { y: 0.04, rx: 0.205, rz: 0.19, z: 0.03 },
        { y: 0.2, rx: 0.2, rz: 0.17, z: 0.02 },
        { y: 0.36, rx: 0.2, rz: 0.13 },
        { y: 0.455, rx: 0.226, rz: 0.112 },
        { y: 0.51, rx: 0.216, rz: 0.09 },
        { y: 0.552, rx: 0.13, rz: 0.076 },
        { y: 0.585, rx: 0.066, rz: 0.058 },
        { y: 0.6, rx: 0, rz: 0 },
      ],
      28,
      3,
    )),
    (te.bodice = at(
      [
        { y: -0.04, rx: 0, rz: 0 },
        { y: -0.03, rx: 0.15, rz: 0.11 },
        { y: 0.1, rx: 0.125, rz: 0.092 },
        { y: 0.24, rx: 0.14, rz: 0.1 },
        { y: 0.36, rx: 0.165, rz: 0.118 },
        { y: 0.44, rx: 0.17, rz: 0.098 },
        { y: 0.47, rx: 0, rz: 0 },
      ],
      24,
      3,
    )),
    (te.shoulders = at(
      [
        { y: 0.42, rx: 0, rz: 0 },
        { y: 0.43, rx: 0.17, rz: 0.08 },
        { y: 0.49, rx: 0.226, rz: 0.08 },
        { y: 0.525, rx: 0.17, rz: 0.075 },
        { y: 0.56, rx: 0.085, rz: 0.06 },
        { y: 0.6, rx: 0, rz: 0 },
      ],
      20,
      3,
    )),
    (te.skirt = at(
      [
        { y: 0, rx: 0, rz: 0 },
        { y: 0.002, rx: 0.4, rz: 0.36 },
        { y: 0.12, rx: 0.31, rz: 0.28 },
        { y: 0.4, rx: 0.2, rz: 0.17 },
        { y: 0.72, rx: 0.165, rz: 0.125 },
        { y: 0.92, rx: 0.15, rz: 0.11 },
        { y: 0.93, rx: 0, rz: 0 },
      ],
      28,
      3,
    )));
  let s = te.jacket.userData.rows,
    e = (f) => 0.004 + Te((f - 0.265) / 0.29) * 0.074,
    t = (f) => 0.024 + 0.05 * nt(f - 0.44, 0.1) * (f > 0.475 ? 0.56 : 1),
    i = (f) => (c, u) => f;
  te.shirt = hs(
    s,
    0.255,
    0.578,
    (f) => -e(f),
    (f) => e(f),
    i(0.0035),
  );
  let o = (f) =>
    hs(
      s,
      0.255,
      0.565,
      (c) => (f > 0 ? e(c) : -e(c) - t(c)),
      (c) => (f > 0 ? e(c) + t(c) : -e(c)),
      (c, u) => 0.0065 + 0.004 * Math.sin((f > 0 ? u : 1 - u) * Math.PI),
      22,
      5,
    );
  ((te.lapels = Kt([[o(1)], [o(-1)]])),
    (te.vestV = hs(
      s,
      0.2,
      0.578,
      (f) => -e(f) * 1.3,
      (f) => e(f) * 1.3,
      i(0.0035),
    )),
    (te.collar = Kt(
      [1, -1].map((f) => [
        hs(
          s,
          0.525,
          0.585,
          (c) => (f > 0 ? e(c) * 0.2 : -e(c) * 1.05 - 0.018),
          (c) => (f > 0 ? e(c) * 1.05 + 0.018 : -e(c) * 0.2),
          i(0.0075),
          6,
          4,
        ),
      ]),
    )),
    (te.pocket = hs(
      s,
      0.335,
      0.372,
      () => 0.09,
      () => 0.15,
      i(0.0075),
      2,
      3,
    )),
    (te.pocketSq = hs(
      s,
      0.368,
      0.4,
      () => 0.102,
      () => 0.14,
      (f, c) => 0.009 + 0.004 * Math.sin(c * 9),
      3,
      6,
    )));
  let n = new ne.SphereGeometry(0.0085, 8, 6);
  (n.scale(1, 1, 0.5),
    (te.buttons = Kt([
      [n, kt(0, 0.205, 0.126)],
      [n, kt(0, 0.135, 0.118)],
    ])),
    (te.studs = Kt([
      [n, kt(0, 0.33, 0.134, 0, 0, 0, 0.6)],
      [n, kt(0, 0.42, 0.126, 0, 0, 0, 0.6)],
      [n, kt(0, 0.5, 0.098, 0, 0, 0, 0.6)],
    ])));
  {
    let f = new ne.Shape();
    (f.moveTo(0, -0.012),
      f.quadraticCurveTo(0.03, -0.042, 0.066, -0.036),
      f.quadraticCurveTo(0.058, 0, 0.066, 0.036),
      f.quadraticCurveTo(0.03, 0.042, 0, 0.012),
      f.closePath());
    let c = new ne.ExtrudeGeometry(f, {
        depth: 0.012,
        bevelEnabled: !0,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
        curveSegments: 8,
      }),
      u = new ne.SphereGeometry(0.016, 10, 8);
    (u.scale(1, 1.12, 0.75),
      (te.bow = Kt([
        [c, kt(0, 0, 0)],
        [c, kt(0, 0, 0.012, 0, Math.PI)],
        [u, kt(0, 0, 0.012)],
      ])));
  }
  ((te.limb = at(
    [
      { y: -0.31, rx: 0.042, rz: 0.044 },
      { y: -0.27, rx: 0.046, rz: 0.048 },
      { y: -0.13, rx: 0.056, rz: 0.058 },
      { y: -0.03, rx: 0.066, rz: 0.066 },
      { y: 0.03, rx: 0.058, rz: 0.058 },
      { y: 0.06, rx: 0, rz: 0 },
    ],
    14,
    3,
  )),
    (te.fore = at(
      [
        { y: -0.285, rx: 0.042, rz: 0.038 },
        { y: -0.27, rx: 0.042, rz: 0.038 },
        { y: -0.12, rx: 0.042, rz: 0.042 },
        { y: -0.01, rx: 0.046, rz: 0.048 },
        { y: 0.03, rx: 0.044, rz: 0.046 },
        { y: 0.05, rx: 0, rz: 0 },
      ],
      14,
      3,
    )),
    (te.armBare = at(
      [
        { y: -0.3, rx: 0.026, rz: 0.028 },
        { y: -0.14, rx: 0.031, rz: 0.033 },
        { y: -0.03, rx: 0.036, rz: 0.038 },
        { y: 0.04, rx: 0.044, rz: 0.044 },
        { y: 0.06, rx: 0, rz: 0 },
      ],
      12,
      3,
    )),
    (te.foreBare = at(
      [
        { y: -0.28, rx: 0.018, rz: 0.021 },
        { y: -0.12, rx: 0.025, rz: 0.028 },
        { y: 0, rx: 0.03, rz: 0.031 },
        { y: 0.03, rx: 0, rz: 0 },
      ],
      12,
      3,
    )),
    (te.cuff = at(
      [
        { y: -0.3, rx: 0.033, rz: 0.03 },
        { y: -0.27, rx: 0.036, rz: 0.033 },
        { y: -0.25, rx: 0, rz: 0 },
      ],
      12,
      2,
    )),
    (te.garter = new ne.TorusGeometry(0.056, 0.008, 6, 18).rotateX(Math.PI / 2)));
  let a = at(
      [
        { y: -0.082, rx: 0.02, rz: 0.008 },
        { y: -0.07, rx: 0.031, rz: 0.012 },
        { y: -0.03, rx: 0.034, rz: 0.015 },
        { y: 0, rx: 0.022, rz: 0.015 },
        { y: 0.02, rx: 0.016, rz: 0.015 },
      ],
      10,
      2,
    ),
    r = at(
      [
        { y: -0.138, rx: 0, rz: 0 },
        { y: -0.134, rx: 0.0088, rz: 0.0075 },
        { y: -0.122, rx: 0.0115, rz: 0.0088 },
        { y: -0.106, rx: 0.0062, rz: 0.0058 },
        { y: -0.05, rx: 0.0066, rz: 0.0062 },
        { y: 0, rx: 0.0072, rz: 0.0068 },
      ],
      8,
      2,
    ),
    l = (f, c, u, p, g) => [r, kt(f, c, 0.002, p, 0, u, 1, g, 1)];
  ((te.hand = Kt([
    [a],
    l(-0.022, -0.07, -0.13, 0.24, 0.92),
    l(0, -0.075, 0, 0.3, 1.04),
    l(0.022, -0.07, 0.13, 0.24, 0.92),
    l(-0.032, -0.02, -0.8, 0.3, 0.62),
  ])),
    (te.hip = new ne.SphereGeometry(0.08, 12, 10)),
    (te.thigh = at(
      [
        { y: -0.45, rx: 0.052, rz: 0.054 },
        { y: -0.3, rx: 0.058, rz: 0.062 },
        { y: -0.1, rx: 0.071, rz: 0.078 },
        { y: 0.04, rx: 0.076, rz: 0.08 },
        { y: 0.09, rx: 0, rz: 0 },
      ],
      14,
      3,
    )),
    (te.shin = at(
      [
        { y: -0.425, rx: 0.047, rz: 0.055 },
        { y: -0.4, rx: 0.046, rz: 0.053 },
        { y: -0.2, rx: 0.05, rz: 0.056 },
        { y: -0.03, rx: 0.054, rz: 0.058 },
        { y: 0.03, rx: 0, rz: 0 },
      ],
      14,
      3,
    )),
    (te.ankle = at(
      [
        { y: -0.42, rx: 0.024, rz: 0.026 },
        { y: -0.2, rx: 0.03, rz: 0.034 },
        { y: -0.03, rx: 0.036, rz: 0.038 },
        { y: 0.03, rx: 0, rz: 0 },
      ],
      12,
      3,
    )));
  let h = at(
    [
      { y: -0.09, rx: 0, rz: 0 },
      { y: -0.085, rx: 0.04, rz: 0.034, z: 0.014 },
      { y: -0.03, rx: 0.042, rz: 0.044, z: 0.024 },
      { y: 0.05, rx: 0.043, rz: 0.03, z: 0.008 },
      { y: 0.14, rx: 0.05, rz: 0.028 },
      { y: 0.2, rx: 0.041, rz: 0.026 },
      { y: 0.236, rx: 0.018, rz: 0.018 },
      { y: 0.242, rx: 0, rz: 0 },
    ],
    14,
    3,
  );
  ((te.foot = Kt([[h, kt(0, -0.052, 0.018, Math.PI / 2)]])), (te.eye = new ne.SphereGeometry(1, 24, 16)));
  {
    let f = te.eye.attributes.position;
    for (let c = 0; c < f.count; c++) {
      let u = f.getX(c),
        p = f.getY(c);
      (f.setY(c, p * (1 - 0.34 * Math.abs(u) * Math.abs(u))), f.setX(c, u + 0.14 * u * p));
    }
    te.eye.computeVertexNormals();
  }
  ((te.glint = new ne.SphereGeometry(1, 8, 6)),
    (te.hatCrown = at(
      [
        { y: 0, rx: 0.138, rz: 0.17 },
        { y: 0.02, rx: 0.14, rz: 0.172 },
        { y: 0.09, rx: 0.128, rz: 0.156 },
        { y: 0.13, rx: 0.105, rz: 0.13 },
        { y: 0.144, rx: 0.06, rz: 0.1 },
        { y: 0.146, rx: 0, rz: 0 },
      ],
      26,
      3,
    )),
    (te.hatBrim = at(
      [
        { y: -0.006, rx: 0, rz: 0 },
        { y: -0.005, rx: 0.205, rz: 0.245 },
        { y: 0.006, rx: 0.2, rz: 0.24 },
        { y: 0.008, rx: 0, rz: 0 },
      ],
      30,
      2,
    )),
    (te.hatBand = at(
      [
        { y: 0, rx: 0.143, rz: 0.175 },
        { y: 0.03, rx: 0.14, rz: 0.17 },
      ],
      26,
      2,
    )),
    (te.fez = new ne.CylinderGeometry(0.1, 0.125, 0.15, 24)),
    (te.visor = new ne.CylinderGeometry(0.183, 0.235, 0.05, 28, 1, !0, -1.15, 2.3)),
    (te.visorBand = new ne.TorusGeometry(0.178, 0.009, 8, 40).rotateX(Math.PI / 2)));
}
var Gs = () =>
  tt.eye ||
  (tt.eye = new ne.MeshPhysicalMaterial({
    color: 197383,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
    emissive: 8257386,
    emissiveIntensity: 0,
  }));
function Cr() {
  if (tt.haw) return tt.haw;
  let { c: s, g: e } = xe(512);
  ((e.fillStyle = "#17473f"), e.fillRect(0, 0, 512, 512));
  for (let t = 0; t < 34; t++) {
    let i = $(512),
      o = $(512),
      n = $(8, 16);
    e.fillStyle = We(["#d9a441", "#c9462c", "#e6dcc0"]);
    for (let a = 0; a < 5; a++)
      (e.beginPath(),
        e.ellipse(i + Math.cos((a * G) / 5) * n, o + Math.sin((a * G) / 5) * n, n * 0.9, n * 0.5, (a * G) / 5, 0, G),
        e.fill());
    ((e.fillStyle = "#20150c"), e.beginPath(), e.arc(i, o, n * 0.36, 0, G), e.fill());
  }
  for (let t = 0; t < 24; t++) {
    let i = $(512),
      o = $(512);
    ((e.strokeStyle = "#2b8f6e"),
      (e.lineWidth = 7),
      e.beginPath(),
      e.moveTo(i, o),
      e.quadraticCurveTo(i + 18, o - 26, i + 42, o - 12),
      e.stroke());
  }
  return (tt.haw = new ne.MeshPhysicalMaterial({ map: ve(s, { rep: [1.5, 1.5] }), roughness: 0.62, sheen: 0.4, sheenRoughness: 0.5 }));
}
var Bs = [11054500, 9412496, 10525352, 8299167, 11840406];
var zr = 15525592;
function Vt({ skin: s = 11054500, outfit: e = "tux", hat: t = null, scale: i = 1, humain: hu = null } = {}) {
  if (hu && AL.humain) return creerHumain(hu, { scale: i });
  if (AL.pret) return creerAlien({ skin: s, outfit: e, hat: t, scale: i });
  $r();
  let [o, n] = Sr(),
    a =
      tt["sk" + s] ||
      (tt["sk" + s] = new ne.MeshPhysicalMaterial({
        color: s,
        map: o,
        bumpMap: n,
        bumpScale: 1.3,
        roughness: 0.5,
        sheen: 0.8,
        sheenColor: new ne.Color(s).lerp(new ne.Color(14221288), 0.45),
        sheenRoughness: 0.42,
        clearcoat: 0.3,
        clearcoatRoughness: 0.42,
      })),
    r =
      tt["hd" + s] ||
      (tt["hd" + s] = (() => {
        let _ = a.clone();
        return ((_.vertexColors = !0), _);
      })()),
    l = {
      tux: { top: 921622, leg: 921622, shoes: 394758, lap: 1842984, bow: 526346 },
      vest: { top: 1184794, leg: 1184794, shoes: 394758, lap: 1184794, bow: 9051930 },
      hawaii: { top: 16777215, leg: 12101764, shoes: 6965804 },
      gown: { top: 1010272, leg: 1010272, shoes: 12094008 },
      suit: { top: 1195850, leg: 1195850, shoes: 3020813, lap: 863799, bow: 10828322 },
      velvet: { top: 2885136, leg: 1181964, shoes: 394758, lap: 2754063, bow: 13211183 },
      gold: { top: 13212222, leg: 1183756, shoes: 394758, lap: 657930, bow: 657930 },
      blanc: { top: 15790320, leg: 15790320, shoes: 394758, lap: 13421772, bow: 657930 },
      alien: { top: 2272834, leg: 1184274, shoes: 394758, lap: 1185822, bow: 8191861 },
      rose: { top: 16732067, leg: 3020850, shoes: 394758, lap: 12705650, bow: 16777215 },
      neon: { top: 2282478, leg: 1250858, shoes: 394758, lap: 1056841, bow: 16732067 },
      noir: { top: 657930, leg: 657930, shoes: 394758, lap: 328965, bow: 10828322 },
    }[e],
    h =
      e === "hawaii"
        ? Cr()
        : e === "gown"
          ? wt(l.top, { kind: "seq", metalness: 0.85, roughness: 0.34, sheen: 0 })
          : e === "velvet"
            ? wt(l.top, { kind: "vel", roughness: 0.9, sheen: 1, sheenRoughness: 0.3, sheenColor: new ne.Color(9185858) })
            : e === "gold"
              ? wt(l.top, { kind: "seq", metalness: 1, roughness: 0.3, sheen: 0 })
              : wt(l.top),
    f = wt(l.leg),
    c =
      tt["sh" + l.shoes] ||
      (tt["sh" + l.shoes] = new ne.MeshPhysicalMaterial({ color: l.shoes, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 })),
    u = wt(zr, { roughness: 0.72 }),
    p = l.lap !== void 0 ? wt(l.lap, { roughness: 0.34, kind: "wool", sheen: 0.3 }) : null,
    g = e === "vest" ? u : e === "gown" ? a : h,
    x = e === "gown",
    v = e === "hawaii",
    E = new ne.Group(),
    S = new ne.Group();
  (E.add(S), (S.position.y = 0.92));
  let k = (_, ue, ce, Ye = 0, K = 0, fe = 0) => {
      let ie = new ne.Mesh(ue, ce);
      return (ie.position.set(Ye, K, fe), (ie.castShadow = !1), _.add(ie), ie);
    },
    B = new ne.Group();
  if (
    (S.add(B),
    e === "gown"
      ? (k(B, te.bodice, h), k(B, te.shoulders, a), k(S, te.skirt, h, 0, -0.92, 0))
      : k(B, e === "hawaii" ? te.belly : te.jacket, h),
    e === "hawaii" && k(B, te.collar, h),
    p)
  ) {
    (k(B, e === "vest" ? te.vestV : te.shirt, u),
      k(B, te.collar, u),
      e === "vest"
        ? k(B, te.studs, b.brass)
        : (k(B, te.lapels, p),
          k(B, te.studs, b.black),
          k(B, te.buttons, e === "tux" ? b.black : b.brass),
          k(B, te.pocket, p),
          k(B, te.pocketSq, e === "velvet" ? wt(13211183, { roughness: 0.4 }) : u)));
    let _ = k(B, te.bow, wt(l.bow, { roughness: 0.42 }), 0, 0.532, 0.094);
    _.rotation.x = 0.14;
  }
  let U = new ne.Group();
  ((U.position.y = 0.6), B.add(U), k(U, te.neck, a));
  let w = new ne.Group();
  ((w.position.y = 0.21), U.add(w), k(w, te.head, r));
  let F = Gs(),
    J = tt.glint || (tt.glint = new ne.MeshBasicMaterial({ color: new ne.Color(2.4, 2.4, 2.3) })),
    y = [-1, 1].map((_) => {
      let ue = k(w, te.eye, F, _ * 0.086, 0.05, 0.128);
      return (
        ue.rotation.set(-0.12, _ * 0.42, _ * 0.5),
        ue.scale.set(0.078, 0.056, 0.024),
        k(ue, te.glint, J, 0.24 * -_, 0.42, 0.86).scale.set(0.09, 0.12, 0.08),
        ue
      );
    });
  if (t === "fedora") {
    let _ = new ne.Group(),
      ue = wt(2102286, { roughness: 0.82 });
    (k(_, te.hatBrim, ue),
      k(_, te.hatCrown, ue, 0, 0.004),
      k(_, te.hatBand, wt(4983836, { roughness: 0.4 }), 0, 0.012),
      _.position.set(0, 0.27, -0.02),
      _.rotation.set(-0.16, 0, 0.07),
      _.scale.set(0.98, 1, 0.92),
      w.add(_));
  }
  if ((t === "fez" && k(w, te.fez, wt(8133140, { roughness: 0.7 }), 0, 0.345, -0.01), t === "visor")) {
    let _ = new ne.MeshPhysicalMaterial({
        color: 1220714,
        transparent: !0,
        opacity: 0.74,
        roughness: 0.2,
        side: ne.DoubleSide,
        emissive: 682568,
        emissiveIntensity: 0.5,
      }),
      ue = k(w, te.visor, _, 0, 0.2, 0.012);
    (k(w, te.visorBand, _, 0, 0.212, 0), (ue.rotation.x = 0));
  }
  let P = (_) => {
      let ue = new ne.Group();
      (ue.position.set(_ * 0.215, 0.47, 0),
        B.add(ue),
        k(ue, x ? te.armBare : te.limb, g),
        e === "vest" && k(ue, te.garter, wt(9051930, { roughness: 0.4 }), 0, -0.12, 0));
      let ce = new ne.Group();
      ((ce.position.y = -0.28), ue.add(ce), k(ce, x || v ? te.foreBare : te.fore, v || x ? a : g), !x && !v && k(ce, te.cuff, u));
      let Ye = new ne.Group();
      ((Ye.position.y = -0.285), ce.add(Ye));
      let K = k(Ye, te.hand, a);
      return ((K.scale.x = _), { sh: ue, el: ce, hd: Ye });
    },
    I = (_) => {
      let ue = new ne.Group();
      (ue.position.set(_ * 0.09, 0.02, 0), S.add(ue), k(ue, te.thigh, f));
      let ce = new ne.Group();
      return (
        (ce.position.y = -0.43),
        ue.add(ce),
        k(ce, e === "hawaii" ? te.ankle : te.shin, e === "hawaii" ? a : f),
        k(ce, te.foot, c, 0, -0.45, 0),
        { hip: ue, kn: ce }
      );
    },
    z = P(-1),
    W = P(1),
    L = I(-1),
    re = I(1);
  (e === "gown" && (L.hip.visible = re.hip.visible = !1),
    E.scale.setScalar(i),
    E.traverse((_) => {
      _.isMesh && _.layers.set(0);
    }));
  let q = {
    root: E,
    head: w,
    headP: U,
    torso: B,
    body: S,
    aL: z,
    aR: W,
    lL: L,
    lR: re,
    mode: "idle",
    t: $(10),
    blink: $(2, 6),
    yaw: 0,
    pitch: 0,
    look: null,
    gestureT: 0,
    gesture: null,
    gestureDur: 1,
    walkAmt: 0,
    seed: $(10),
    cheer: 0,
    play(_, ue = 1.2) {
      ((q.gesture = _), (q.gestureT = 0), (q.gestureDur = ue));
    },
    update(_, ue) {
      q.t += _;
      let ce = q.t,
        Ye = Math.sin(ce * 1.6 + q.seed);
      q.blink -= _;
      {
        let T = q.blink < 0 ? Math.sin(Te(-q.blink / 0.16) * Math.PI) : 0,
          H = 0.056 * (1 - T * 0.9);
        ((y[0].scale.y = y[1].scale.y = H), q.blink < -0.16 && (q.blink = $(2.5, 7)));
      }
      let K = q.walkAmt,
        fe = q.phase || 0,
        ie = 0.05,
        $e = 0.05,
        D = -0.25,
        Le = -0.25,
        qe = 0.08,
        dt = -0.08;
      if ((B.rotation.set(0, 0, 0), (S.position.y = 0.92 + Ye * 0.003), q.mode === "sit")) {
        if (
          ((S.position.y = 0.72 + Ye * 0.003),
          (L.hip.rotation.x = re.hip.rotation.x = -1.4),
          (L.kn.rotation.x = re.kn.rotation.x = 1.5),
          (ie = $e = -0.75),
          (D = Le = -1.1),
          q.playing)
        ) {
          let T = Math.sin(ce * 0.9 + q.seed);
          $e += Math.max(0, T - 0.75) * -1.6;
        }
      } else
        q.mode === "deal"
          ? ((ie = -0.5),
            ($e = -0.5),
            (D = -1.05),
            (Le = -1.05),
            (L.hip.rotation.x = re.hip.rotation.x = 0),
            (L.kn.rotation.x = re.kn.rotation.x = 0))
          : ((L.hip.rotation.x = Math.sin(fe) * 0.52 * K),
            (re.hip.rotation.x = -Math.sin(fe) * 0.52 * K),
            (L.kn.rotation.x = Math.max(0, -Math.sin(fe - 0.5)) * 0.9 * K),
            (re.kn.rotation.x = Math.max(0, Math.sin(fe - 0.5)) * 0.9 * K),
            (ie += -Math.sin(fe) * 0.42 * K),
            ($e += Math.sin(fe) * 0.42 * K),
            (S.position.y += Math.abs(Math.cos(fe)) * 0.022 * K),
            (B.rotation.y = Math.sin(fe) * 0.1 * K),
            (B.rotation.x = 0.05 * K));
      if (q.gesture) {
        q.gestureT += _;
        let T = q.gestureT / q.gestureDur,
          H = Math.sin(Te(T) * Math.PI);
        (q.gesture === "cheer" &&
          ((ie = -2.9 * H + ie * (1 - H)),
          ($e = -2.9 * H + $e * (1 - H)),
          (D = -0.3 + Math.sin(ce * 14) * 0.3 * H),
          (Le = -0.3 - Math.sin(ce * 14) * 0.3 * H),
          (S.position.y += Math.abs(Math.sin(ce * 8)) * 0.05 * H)),
          q.gesture === "wave" &&
            (($e = -2.5 * H + $e * (1 - H)), (Le = -0.4 + Math.sin(ce * 12) * 0.4 * H), (dt = -0.2 - Math.sin(ce * 12) * 0.2 * H)),
          q.gesture === "deal" && (($e = xo($e, -1.25, H)), (Le = xo(Le, -0.3, H)), (dt = -0.3 * H)),
          q.gesture === "nod" && (w.rotation.x = Math.sin(T * G * 2) * 0.22 * H),
          q.gesture === "shake" && (q.yawOff = Math.sin(T * G * 2.5) * 0.35 * H),
          q.gesture === "point" && (($e = xo($e, -1.5, H)), (Le = xo(Le, -0.1, H))),
          T >= 1 && ((q.gesture = null), (q.yawOff = 0), (w.rotation.x = 0)));
      }
      (q.tray && (($e = -1.1), (Le = -1)),
        q.pianist &&
          ((ie = $e = -0.85),
          (D = Le = -0.7),
          (z.hd.rotation.x = Math.sin(ce * 9) * 0.25),
          (W.hd.rotation.x = Math.sin(ce * 7 + 1) * 0.25),
          (ie += Math.sin(ce * 2.3) * 0.1),
          ($e += Math.cos(ce * 1.7) * 0.1)),
        z.sh.rotation.set(ie, 0, qe * -1 - 0.1),
        W.sh.rotation.set($e, 0, -dt * -1 + 0.1),
        (z.el.rotation.x = D),
        (W.el.rotation.x = Le),
        (B.scale.y = 1 + Ye * 0.006));
      let bt = 0,
        ht = 0;
      if (q.look) {
        (E.updateWorldMatrix(!0, !1), _n.setFromMatrixPosition(U.matrixWorld), us.copy(q.look).sub(_n));
        let T = Math.atan2(us.x, us.z) - (E.rotation.y + (q.rootYawExtra || 0));
        ((bt = Te(Math.atan2(Math.sin(T), Math.cos(T)), -1.25, 1.25)), (ht = Te(-Math.atan2(us.y, Math.hypot(us.x, us.z)), -0.6, 0.6)));
      } else ((bt = Math.sin(ce * 0.3 + q.seed) * 0.35), (ht = 0.05));
      ((q.yaw = it(q.yaw, bt + (q.yawOff || 0), 6, _)),
        (q.pitch = it(q.pitch, ht, 6, _)),
        (U.rotation.y = q.yaw),
        (U.rotation.x = q.pitch),
        (U.rotation.z = Math.sin(ce * 0.7 + q.seed) * 0.03));
    },
  };
  return q;
}
var _n = new ne.Vector3(),
  us = new ne.Vector3(),
  xo = (s, e, t) => s + (e - s) * t,
  Pr = [
    [-2, 7],
    [-7, 5.5],
    [-9.6, 1.5],
    [-9.8, -5],
    [-9.9, -8.8],
    [-7, -10.8],
    [-2, -10.8],
    [3.4, -10.8],
    [7, -9.8],
    [10.1, -6.6],
    [9.8, 1.5],
    [10.2, 8.6],
    [5.5, 10.4],
    [0, 8.2],
  ],
  Ar = [
    [-9.6, 2.8],
    [-14.8, 2.8],
    [-14.8, 12],
    [-14.8, 2.8],
    [-14.8, -3],
    [-15, -11],
    [-14.8, -3],
  ];
function Zn(s, e, t) {
  let i = [],
    o = [],
    n = new ne.MeshBasicMaterial({ map: t, transparent: !0, depthWrite: !1, color: 0, opacity: 0.65 }),
    a = new ne.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    r = (h, f = 0.75) => {
      (i.push(h), s.scene.add(h.root));
      let c = new ne.Mesh(a, n);
      return (c.scale.setScalar(f), (c.position.y = 0.018), c.layers.set(1), h.root.add(c), h);
    },
    l = {
      list: i,
      hideFar(h, f) {
        for (let c of i)
          c.root.visible = !c.shy && !c.off && !c.lvOff && (f ? Math.hypot(c.root.position.x - h.x, c.root.position.z - h.z) < 9 : !0);
      },
      add: (h, f, c, u = "idle") => {
        let p = r(Vt(h));
        return (p.root.position.set(f[0], f[1] ?? 0, f[2]), (p.root.rotation.y = c), (p.mode = u), p);
      },
      walker(h, f, c, u = 0) {
        let p = r(Vt(h));
        return (
          (p.route = f),
          (p.i = c),
          p.root.position.set(f[c][0], u, f[c][1]),
          (p.speed = $(0.9, 1.3)),
          (p.pause = $(4)),
          (p.mode = "idle"),
          o.push(p),
          p
        );
      },
      populate() {
        ([
          { outfit: "hawaii", hat: "fedora" },
          { outfit: "gown" },
          { outfit: "suit", hat: "fedora" },
          { outfit: "hawaii" },
          { outfit: "gown" },
          { outfit: "tux", hat: "fez" },
          { outfit: "suit" },
        ].forEach((f, c) => {
          let u = c % 3 === 2 ? Ar : Pr;
          l.walker({ ...f, skin: Bs[c % 5], scale: $(0.95, 1.05) }, u, (c * 3) % u.length);
        }),
          (e.slotSeats || [])
            .filter((f, c) => c % 3 === 0)
            .slice(0, 3)
            .forEach((f, c) => {
              let u = l.add({ outfit: We(["hawaii", "suit", "gown"]), skin: Bs[(c + 2) % 5] }, [f[0], 0, f[1]], f[2] + Math.PI, "sit");
              ((u.root.rotation.y = -Math.PI / 2), (u.playing = !0));
            }));
      },
      update(h, f, c) {
        for (let u of o) {
          if (u.off || u.lvOff) {
            u.root.visible = !1;
            continue;
          }
          if (((u.shy = l.shy && Math.hypot(u.root.position.x - f.x, u.root.position.z - f.z) < 3.2), (u.root.visible = !u.shy), c)) {
            ((u.walkAmt = it(u.walkAmt, 0, 8, h)), (u.mode = "idle"));
            continue;
          }
          let p = Math.hypot(u.root.position.x - f.x, u.root.position.z - f.z);
          if (u.pause > 0) ((u.pause -= h), (u.walkAmt = it(u.walkAmt, 0, 6, h)));
          else {
            let g = u.route[u.i],
              x = g[0] - u.root.position.x,
              v = g[1] - u.root.position.z;
            if (Math.hypot(x, v) < 0.4) ((u.i = (u.i + 1) % u.route.length), Math.random() < 0.35 && (u.pause = $(1.5, 6)));
            else if (p < 1) u.walkAmt = it(u.walkAmt, 0, 8, h);
            else {
              let S = Math.atan2(x, v),
                k = u.root.rotation.y,
                B = Math.atan2(Math.sin(S - k), Math.cos(S - k));
              u.root.rotation.y = k + B * Math.min(1, h * 4);
              let U = u.speed * h * Math.max(0.2, 1 - Math.abs(B));
              ((u.root.position.x += Math.sin(u.root.rotation.y) * U),
                (u.root.position.z += Math.cos(u.root.rotation.y) * U),
                (u.walkAmt = it(u.walkAmt, 1, 6, h)),
                (u.phase = (u.phase || 0) + U * 5.2));
            }
          }
        }
        for (let u of i) {
          if (u.lvOff) {
            u.root.visible = !1;
            continue;
          }
          let p = Math.hypot(u.root.position.x - f.x, u.root.position.z - f.z);
          ((u.look = c || (u.alwaysLook && p < 9) || p < 3.2 ? f : u.forceLook || null), p < 30 && u.update(h));
        }
      },
      cheer(h, f = 11) {
        for (let c of i)
          Math.hypot(c.root.position.x - h.x, c.root.position.z - h.z) < f &&
            c.mode !== "sit" &&
            c.play(We(["cheer", "cheer", "wave"]), $(1.4, 2.2));
      },
    };
  return l;
}
var Ir = [
  [
    [2, 5, 8, 12, 16],
    [7, 11, 14, 17, 21],
    [0, 4, 7, 11, 14],
    [9, 13, 16, 19, 22],
  ],
  [
    [5, 9, 12, 16, 19],
    [2, 5, 9, 12, 16],
    [7, 10, 14, 17, 21],
    [0, 3, 7, 10, 14],
  ],
];
function Yn() {
  let s = null,
    e = null,
    t,
    i,
    o,
    n,
    a,
    r,
    l,
    h,
    f,
    c = null,
    u = { vol: 0.85, tension: 0, keyShift: 0, started: !1, muted: !1, fever: 0 },
    p = (y) => 440 * 2 ** ((y - 69) / 12);
  function g() {
    if (e) {
      e.resume && e.resume();
      return;
    }
    let y = window.AudioContext || window.webkitAudioContext;
    if (!y) return;
    ((e = new y()), (t = e.createGain()), (t.gain.value = u.vol));
    let P = e.createDynamicsCompressor();
    ((P.threshold.value = -14),
      (P.ratio.value = 5),
      t.connect(P),
      P.connect(e.destination),
      (i = e.createGain()),
      (i.gain.value = 0.34),
      i.connect(t),
      (o = e.createGain()),
      (o.gain.value = 0.9),
      o.connect(t),
      (n = e.createGain()),
      (n.gain.value = 0.2),
      n.connect(t),
      (a = e.createConvolver()));
    let I = e.sampleRate * 2.4,
      z = e.createBuffer(2, I, e.sampleRate);
    for (let L = 0; L < 2; L++) {
      let re = z.getChannelData(L);
      for (let q = 0; q < I; q++) re[q] = (Math.random() * 2 - 1) * (1 - q / I) ** 3.2;
    }
    a.buffer = z;
    let W = e.createGain();
    ((W.gain.value = 0.5), a.connect(W), W.connect(t), (f = e.createBuffer(1, e.sampleRate * 2, e.sampleRate)));
    {
      let L = f.getChannelData(0);
      for (let re = 0; re < L.length; re++) L[re] = Math.random() * 2 - 1;
    }
    {
      let L = x(),
        re = e.createBiquadFilter();
      ((re.type = "bandpass"), (re.frequency.value = 480), (re.Q.value = 0.8));
      let q = e.createGain();
      q.gain.value = 0.3;
      let _ = e.createOscillator(),
        ue = e.createGain();
      ((_.frequency.value = 0.17),
        (ue.gain.value = 0.12),
        _.connect(ue),
        ue.connect(q.gain),
        _.start(),
        L.connect(re),
        re.connect(q),
        q.connect(n),
        L.start());
    }
    {
      ((r = e.createGain()), (r.gain.value = 0), r.connect(t));
      for (let [L, re] of [
        [42, 0],
        [42.7, 0],
        [84.5, 0],
      ]) {
        let q = e.createOscillator();
        ((q.type = "sawtooth"), (q.frequency.value = L));
        let _ = e.createBiquadFilter();
        ((_.frequency.value = 180), q.connect(_), _.connect(r), q.start());
      }
    }
    {
      let L = x(),
        re = e.createBiquadFilter();
      ((re.type = "bandpass"),
        (re.frequency.value = 900),
        (re.Q.value = 0.5),
        (s = e.createGain()),
        (s.gain.value = 0),
        L.connect(re),
        re.connect(s),
        s.connect(t),
        L.start());
    }
    {
      l = x();
      let L = e.createBiquadFilter();
      ((L.type = "bandpass"),
        (L.frequency.value = 2400),
        (L.Q.value = 3),
        (h = e.createGain()),
        (h.gain.value = 0),
        l.connect(L),
        L.connect(h),
        h.connect(o),
        h.connect(a),
        l.start(),
        (u._rollF = L.frequency));
    }
    ((u.started = !0), B(), setInterval(U, 2600));
  }
  function x() {
    let y = e.createBufferSource();
    return ((y.buffer = f), (y.loop = !0), y);
  }
  function v(y, P, I, z) {
    let W = e.createOscillator(),
      L = e.createOscillator(),
      re = e.createGain(),
      q = e.createGain();
    ((W.frequency.value = p(P)),
      (L.frequency.value = p(P) * 7),
      re.gain.setValueAtTime(p(P) * 0.9, y),
      re.gain.exponentialRampToValueAtTime(1, y + 0.5),
      L.connect(re),
      re.connect(W.frequency),
      W.connect(q),
      q.gain.setValueAtTime(0, y),
      q.gain.linearRampToValueAtTime(z, y + 0.012),
      q.gain.exponentialRampToValueAtTime(0.001, y + I),
      q.connect(i),
      q.connect(a),
      W.start(y),
      L.start(y),
      W.stop(y + I + 0.1),
      L.stop(y + I + 0.1));
  }
  function E(y, P, I) {
    let z = e.createOscillator(),
      W = e.createBiquadFilter(),
      L = e.createGain();
    ((z.type = "triangle"),
      (z.frequency.value = p(P)),
      (W.frequency.value = 520),
      L.gain.setValueAtTime(0.5, y),
      L.gain.exponentialRampToValueAtTime(0.04, y + I),
      z.connect(W),
      W.connect(L),
      L.connect(i),
      z.start(y),
      z.stop(y + I));
  }
  function S(y, P) {
    let I = e.createBufferSource();
    ((I.buffer = f), (I.loop = !0));
    let z = e.createBiquadFilter();
    ((z.type = "highpass"), (z.frequency.value = 6e3));
    let W = e.createGain();
    (W.gain.setValueAtTime(P, y),
      W.gain.exponentialRampToValueAtTime(0.001, y + 0.09),
      I.connect(z),
      z.connect(W),
      W.connect(i),
      I.start(y, $(1)),
      I.stop(y + 0.1));
  }
  function k(y, P) {
    let I = e.createOscillator(),
      z = e.createOscillator(),
      W = e.createGain();
    ((I.frequency.value = p(P)),
      (z.frequency.value = p(P) * 4.01),
      W.gain.setValueAtTime(0.14, y),
      W.gain.exponentialRampToValueAtTime(0.001, y + 1.5));
    let L = e.createGain();
    ((L.gain.value = 0.15),
      z.connect(L),
      L.connect(W),
      I.connect(W),
      W.connect(i),
      W.connect(a),
      I.start(y),
      z.start(y),
      I.stop(y + 1.6),
      z.stop(y + 1.6));
  }
  // ---------- ZONE 67 : batterie, basse funk, accords, arpège, et le « six-seven » ----------
  let dly = null;
  function kick(t, g = 1) {
    let O = e.createOscillator(), G2 = e.createGain();
    (O.frequency.setValueAtTime(155, t), O.frequency.exponentialRampToValueAtTime(42, t + 0.16),
      G2.gain.setValueAtTime(0.0001, t), G2.gain.exponentialRampToValueAtTime(0.95 * g, t + 0.004), G2.gain.exponentialRampToValueAtTime(0.001, t + 0.34),
      O.connect(G2), G2.connect(i), O.start(t), O.stop(t + 0.36));
    let N2 = e.createBufferSource(); N2.buffer = f; let H = e.createBiquadFilter(); ((H.type = "highpass"), (H.frequency.value = 3000)); let G3 = e.createGain();
    (G3.gain.setValueAtTime(0.12 * g, t), G3.gain.exponentialRampToValueAtTime(0.001, t + 0.02), N2.connect(H), H.connect(G3), G3.connect(i), N2.start(t, $(1)), N2.stop(t + 0.03));
  }
  function caisse(t, g = 0.7) {
    let N2 = e.createBufferSource(); N2.buffer = f;
    let H = e.createBiquadFilter(); ((H.type = "bandpass"), (H.frequency.value = 1700), (H.Q.value = 0.7));
    let G3 = e.createGain();
    for (let k2 = 0; k2 < 3; k2++) (G3.gain.setValueAtTime(0.55 * g, t + k2 * 0.011), G3.gain.exponentialRampToValueAtTime(0.08 * g, t + k2 * 0.011 + 0.009));
    (G3.gain.setValueAtTime(0.5 * g, t + 0.034), G3.gain.exponentialRampToValueAtTime(0.001, t + 0.22), N2.connect(H), H.connect(G3), G3.connect(i), G3.connect(a), N2.start(t, $(1)), N2.stop(t + 0.24));
    let O = e.createOscillator(), G2 = e.createGain();
    (O.frequency.setValueAtTime(210, t), O.frequency.exponentialRampToValueAtTime(140, t + 0.08), G2.gain.setValueAtTime(0.25 * g, t), G2.gain.exponentialRampToValueAtTime(0.001, t + 0.12), O.connect(G2), G2.connect(i), O.start(t), O.stop(t + 0.14));
  }
  function basse(t, n, d2, g = 0.8) {
    let G2 = e.createGain(), L2 = e.createBiquadFilter();
    ((L2.type = "lowpass"), (L2.Q.value = 7), L2.frequency.setValueAtTime(1900 + u.fever * 1400, t), L2.frequency.exponentialRampToValueAtTime(260, t + Math.max(0.08, d2 * 0.9)));
    (G2.gain.setValueAtTime(0.0001, t), G2.gain.exponentialRampToValueAtTime(0.3 * g, t + 0.006), G2.gain.exponentialRampToValueAtTime(0.001, t + d2));
    for (let dt2 of [0, 0.09]) { let O = e.createOscillator(); ((O.type = "sawtooth"), (O.frequency.value = p(n) * (1 + dt2 * 0.01)), O.connect(L2), O.start(t), O.stop(t + d2 + 0.02)); }
    let Sb = e.createOscillator(); ((Sb.frequency.value = p(n - 12)), Sb.connect(G2), Sb.start(t), Sb.stop(t + d2 + 0.02));
    (L2.connect(G2), G2.connect(i));
  }
  function stab(t, notes, d2, g = 0.6) {
    let G2 = e.createGain(), L2 = e.createBiquadFilter();
    ((L2.type = "lowpass"), L2.frequency.setValueAtTime(3600 + u.fever * 2500, t), L2.frequency.exponentialRampToValueAtTime(700, t + d2));
    (G2.gain.setValueAtTime(0.0001, t), G2.gain.exponentialRampToValueAtTime(0.045 * g, t + 0.008), G2.gain.exponentialRampToValueAtTime(0.001, t + d2));
    for (let n of notes) for (let dt2 of [-7, 7]) { let O = e.createOscillator(); ((O.type = "sawtooth"), (O.frequency.value = p(n)), (O.detune.value = dt2), O.connect(L2), O.start(t), O.stop(t + d2 + 0.03)); }
    (L2.connect(G2), G2.connect(i), G2.connect(a));
  }
  function lead(t, n, d2, g = 0.05) {
    if (!dly) {
      ((dly = e.createDelay(1)), (dly.delayTime.value = 0.33));
      let fb = e.createGain(); fb.gain.value = 0.38; let w2 = e.createGain(); w2.gain.value = 0.5; let L3 = e.createBiquadFilter(); ((L3.type = "lowpass"), (L3.frequency.value = 3200));
      (dly.connect(L3), L3.connect(fb), fb.connect(dly), L3.connect(w2), w2.connect(i));
    }
    let O = e.createOscillator(), G2 = e.createGain();
    ((O.type = "square"), (O.frequency.value = p(n)), G2.gain.setValueAtTime(0.0001, t), G2.gain.exponentialRampToValueAtTime(g, t + 0.005), G2.gain.exponentialRampToValueAtTime(0.0008, t + d2));
    (O.connect(G2), G2.connect(i), G2.connect(dly), O.start(t), O.stop(t + d2 + 0.02));
  }
  // voix d'alien qui scande « six-seven »
  function syllabe(t, hz, f1, f2, d2, g, s0) {
    if (s0) { let N2 = e.createBufferSource(); N2.buffer = f; let H = e.createBiquadFilter(); ((H.type = "highpass"), (H.frequency.value = 4500)); let G3 = e.createGain();
      (G3.gain.setValueAtTime(0.0001, t), G3.gain.exponentialRampToValueAtTime(0.22 * g, t + 0.02), G3.gain.exponentialRampToValueAtTime(0.001, t + s0), N2.connect(H), H.connect(G3), G3.connect(o), N2.start(t, $(1)), N2.stop(t + s0 + 0.02)); t += s0 * 0.8; }
    let O = e.createOscillator(); ((O.type = "sawtooth"), O.frequency.setValueAtTime(hz, t), O.frequency.linearRampToValueAtTime(hz * 0.93, t + d2));
    let V2 = e.createOscillator(), VG = e.createGain(); ((V2.frequency.value = 6), (VG.gain.value = hz * 0.02), V2.connect(VG), VG.connect(O.frequency));
    let G2 = e.createGain(); (G2.gain.setValueAtTime(0.0001, t), G2.gain.exponentialRampToValueAtTime(g, t + 0.02), G2.gain.setValueAtTime(g, t + d2 * 0.7), G2.gain.exponentialRampToValueAtTime(0.001, t + d2));
    for (let [fq, q2, k2] of [[f1, 9, 1], [f2, 12, 0.6], [3000, 8, 0.25]]) { let B2 = e.createBiquadFilter(); ((B2.type = "bandpass"), (B2.frequency.value = fq), (B2.Q.value = q2)); let K2 = e.createGain(); K2.gain.value = k2 * 6; (O.connect(B2), B2.connect(K2), K2.connect(G2)); }
    (G2.connect(o), G2.connect(a), O.start(t), V2.start(t), O.stop(t + d2 + 0.03), V2.stop(t + d2 + 0.03));
    return t + d2;
  }
  function sixSept(t, g = 0.09, hz = 250) {
    let t2 = syllabe(t, hz, 330, 2350, 0.16, g, 0.08);
    (F(0.05, 5200, 2, 0.12 * g * 10, "highpass", t2 - e.currentTime + 0.005), (t2 += 0.11));
    t2 = syllabe(t2, hz * 0.89, 520, 1850, 0.12, g, 0.07);
    syllabe(t2 + 0.02, hz * 0.8, 480, 1700, 0.22, g);
  }
  u.sixSept = (g, hz) => e && sixSept(e.currentTime + 0.02, g, hz);
  function B() {
    let I = e.currentTime + 0.2, pas = 0, mes = 0, ch = 0;
    const PROG = [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 7]],
      BL = [0, null, null, 12, null, null, 0, null, 0, null, 12, 7, null, null, 10, null],
      ARP = [0, 7, 12, 3, 10, 12, 7, 15];
    c = setInterval(() => {
      let bpm = 104 + u.tension * 18 + u.fever * 22, d16 = 60 / bpm / 4;
      for (; I < e.currentTime + 0.3; ) {
        let st = pas % 16, crd = PROG[ch], k0 = u.keyShift, fv = u.fever > 0.5, ten = u.tension;
        ((st === 0 || st === 8 || (fv && (st === 4 || st === 12)) || (!fv && ten > 0.35 && st === 10)) && kick(I, fv ? 1 : 0.8),
          (st === 4 || st === 12) && caisse(I, fv ? 0.9 : 0.6),
          st % 2 === 0 && S(I, st % 4 === 2 ? 0.05 : 0.022),
          fv && st % 2 === 1 && S(I, 0.016));
        let bn = BL[st];
        (bn !== null && basse(I, 33 + k0 + crd[0] + bn, d16 * (st === 0 ? 2.4 : 1.5), fv ? 1 : 0.8),
          (st === 2 || st === 10 || (fv && st === 14)) && stab(I, crd.map((x) => 57 + k0 + x), d16 * 1.8, fv ? 1 : 0.7),
          st === 0 && !fv && mes % 2 === 0 && crd.forEach((x, K) => v(I + K * 0.014, 57 + k0 + x, 2.6, 0.05)),
          (fv || (ten > 0.4 && st % 2 === 0)) && lead(I, 69 + k0 + crd[0] + ARP[st % 8] - (fv ? 0 : 12), d16 * 0.9, fv ? 0.06 : 0.035),
          mes % 4 === 3 && st === 12 && sixSept(I, fv ? 0.1 : 0.06),
          !fv && st === 6 && Math.random() < 0.22 && k(I, 81 + k0 + crd[Ke(4)]));
        ((I += d16), pas++, pas % 16 === 0 && (mes++, mes % 2 === 0 && (ch = (ch + 1) % 4)));
      }
    }, 60);
  }
  function U() {
    if (!e || Math.random() > 0.7) return;
    let y = 72 + We([0, 4, 7, 12]);
    for (let P = 0; P < Ke(5) + 2; P++) w(y + P * 2, "square", 0.03, 0.09, P * 0.08, 0.018, n);
  }
  function w(y, P = "sine", I = 0.2, z = 0.2, W = 0, L = 0.2, re) {
    if (!e) return;
    let q = e.currentTime + W,
      _ = e.createOscillator(),
      ue = e.createGain();
    return (
      (_.type = P),
      (_.frequency.value = p(y)),
      ue.gain.setValueAtTime(1e-4, q),
      ue.gain.exponentialRampToValueAtTime(L, q + 0.006),
      ue.gain.exponentialRampToValueAtTime(1e-4, q + z),
      _.connect(ue),
      ue.connect(re || o),
      _.start(q),
      _.stop(q + z + 0.02),
      ue
    );
  }
  function F(y = 0.06, P = 3e3, I = 1, z = 0.3, W = "bandpass", L = 0, re = !1) {
    if (!e) return;
    let q = e.currentTime + L,
      _ = e.createBufferSource();
    _.buffer = f;
    let ue = e.createBiquadFilter();
    ((ue.type = W), (ue.frequency.value = P), (ue.Q.value = I));
    let ce = e.createGain();
    (ce.gain.setValueAtTime(z, q),
      ce.gain.exponentialRampToValueAtTime(1e-4, q + y),
      _.connect(ue),
      ue.connect(ce),
      ce.connect(o),
      re && ce.connect(a),
      _.start(q, $(1.5)),
      _.stop(q + y + 0.02));
  }
  let J = {
    click: () => {
      w(84, "square", 0, 0.03, 0, 0.05);
    },
    hover: () => {
      w(96, "sine", 0, 0.02, 0, 0.02);
    },
    chip: (y = 0) => {
      (F(0.03, 5200, 6, 0.3, "bandpass", y), F(0.05, 3100, 8, 0.2, "bandpass", y + 0.018));
    },
    chips: () => {
      for (let y = 0; y < 6; y++) J.chip(y * 0.05 + $(0.02));
    },
    card: (y = 0) => {
      F(0.08, 2600, 0.8, 0.22, "highpass", y);
    },
    lever: () => {
      (F(0.2, 400, 2, 0.5), w(38, "sawtooth", 0, 0.22, 0, 0.14));
    },
    reelTick: () => F(0.012, 2800, 4, 0.11),
    reelStop: () => {
      (F(0.09, 700, 2, 0.6), w(45, "square", 0, 0.08, 0, 0.1));
    },
    coin: (y = 0) => {
      (w($(100, 106) | 0, "sine", 0, 0.2, y, 0.05), w($(107, 112) | 0, "sine", 0, 0.12, y + 0.01, 0.03));
    },
    coins: (y) => {
      for (let P = 0; P < y; P++) J.coin(P * 0.05 + $(0.03));
    },
    peg: (y) => w(76 + y * 1.5, "sine", 0, 0.09, 0, 0.09),
    drop: () => w(60, "triangle", 0, 0.2, 0, 0.14),
    wheelTick: () => {
      F(0.02, 1900, 3, 0.26);
    },
    win: () => [0, 4, 7, 12].forEach((y, P) => w(72 + y, "triangle", 0, 0.28, P * 0.08, 0.16)),
    bigwin: () => {
      (F(0.8, 140, 0.7, 0.9, "lowpass", 0, !0), w(33, "sine", 0, 0.6, 0, 0.35));
      ([0, 4, 7, 12, 16, 19, 24].forEach((y, P) => {
        (w(72 + y, "square", 0, 0.3, P * 0.08, 0.09), w(60 + y, "triangle", 0, 0.36, P * 0.08, 0.14));
      }),
        J.coins(26));
    },
    combo: (n = 2) => {
      for (let y = 0; y < Math.min(n, 7); y++) w(76 + y * 2 + n, "square", 0, 0.09, y * 0.04, 0.05);
    },
    fever: () => {
      if (!e) return;
      let t0 = e.currentTime, O = e.createOscillator(), G2 = e.createGain(), L2 = e.createBiquadFilter();
      ((O.type = "sawtooth"), O.frequency.setValueAtTime(110, t0), O.frequency.exponentialRampToValueAtTime(880, t0 + 0.9), (L2.type = "lowpass"), L2.frequency.setValueAtTime(400, t0), L2.frequency.exponentialRampToValueAtTime(6000, t0 + 0.9),
        G2.gain.setValueAtTime(0.0001, t0), G2.gain.exponentialRampToValueAtTime(0.22, t0 + 0.85), G2.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1), O.connect(L2), L2.connect(G2), G2.connect(o), G2.connect(a), O.start(t0), O.stop(t0 + 1.15));
      ([0, 4, 7, 11, 14].forEach((y, P) => (w(69 + y, "sawtooth", 0, 0.9, 0.9 + P * 0.03, 0.07), w(81 + y, "square", 0, 0.5, 0.9 + P * 0.06, 0.04))), F(1.2, 180, 0.6, 0.8, "lowpass", 0.9, !0));
      setTimeout(() => u.sixSept(0.16, 230), 1050);
      J.coins(20);
    },
    magic: () => {
      ([0, 2, 4, 5, 7, 9].forEach((y, P) => w(84 + y, "triangle", 0, 0.18, P * 0.05, 0.1)), setTimeout(() => u.sixSept(0.1, 300), 350));
    },
    pluie: () => {
      (F(0.9, 900, 0.5, 0.25, "bandpass", 0, !0), J.coins(30), w(91, "sine", 0, 0.4, 0, 0.08), w(98, "sine", 0, 0.4, 0.1, 0.08));
    },
    lose: () => {
      (w(52, "triangle", 0, 0.35, 0, 0.14), w(47, "triangle", 0, 0.45, 0.14, 0.14));
    },
    boom: () => {
      (F(1.1, 240, 0.5, 1, "lowpass", 0, !0), w(30, "sawtooth", 0, 0.7, 0, 0.3));
    },
    gem: () => {
      (w(88, "sine", 0, 0.3, 0, 0.1), w(95, "sine", 0, 0.3, 0.06, 0.1));
    },
    bell: () => {
      for (let y = 0; y < 3; y++) (w(88, "sine", 0, 1.2, y * 0.5, 0.14), w(100, "sine", 0, 0.8, y * 0.5, 0.06));
    },
    alarm: () => {
      for (let y = 0; y < 3; y++) (w(64, "sawtooth", 0, 0.3, y * 0.42, 0.13), w(59, "sawtooth", 0, 0.3, y * 0.42 + 0.2, 0.13));
    },
    step: (y) => {
      F(y ? 0.04 : 0.07, y ? 1300 : 420, 1, y ? 0.1 : 0.12, "lowpass");
    },
    pickup: () => [0, 7, 12].forEach((y, P) => w(84 + y, "sine", 0, 0.16, P * 0.05, 0.12)),
    cash: () => {
      (w(96, "square", 0, 0.08, 0, 0.08), w(103, "square", 0, 0.3, 0.09, 0.08), J.coins(10));
    },
    ring: () => {
      for (let y = 0; y < 2; y++) (w(88, "square", 0, 0.16, y * 0.24, 0.1), w(93, "square", 0, 0.16, y * 0.24 + 0.08, 0.08));
      F(0.5, 160, 1, 0.3, "lowpass");
    },
    sms: () => {
      (w(91, "sine", 0, 0.12, 0, 0.14), w(96, "sine", 0, 0.18, 0.12, 0.14));
    },
    whistle: () => {
      for (let y = 0; y < 3; y++) (w(98, "sine", 0, 0.16, y * 0.2, 0.16), w(99, "square", 0, 0.16, y * 0.2, 0.05));
    },
    static: (y) => {
      y && F(y, 3800, 0.4, 0.3, "highpass");
    },
    rumble: () => {
      (F(3, 110, 0.6, 1, "lowpass", 0, !0), w(29, "sawtooth", 0, 3, 0, 0.3));
    },
    beam: () => {
      if (!e) return;
      let y = e.currentTime,
        P = e.createOscillator(),
        I = e.createOscillator(),
        z = e.createGain();
      ((P.type = "sawtooth"),
        (I.type = "sine"),
        P.frequency.setValueAtTime(50, y),
        P.frequency.exponentialRampToValueAtTime(900, y + 7),
        I.frequency.setValueAtTime(400, y),
        I.frequency.exponentialRampToValueAtTime(2400, y + 7),
        z.gain.setValueAtTime(0.001, y),
        z.gain.linearRampToValueAtTime(0.3, y + 2),
        z.gain.linearRampToValueAtTime(0, y + 8),
        P.connect(z),
        I.connect(z),
        z.connect(o),
        z.connect(a),
        P.start(y),
        I.start(y),
        P.stop(y + 8.2),
        I.stop(y + 8.2));
    },
    voice: (y = 5, P = 1) => {
      if (!e) return;
      let I = e.currentTime;
      for (let z = 0; z < y; z++) {
        let W = e.createOscillator(),
          L = e.createOscillator(),
          re = e.createGain(),
          q = e.createBiquadFilter(),
          _ = e.createGain(),
          ue = $(0.07, 0.17);
        W.type = "sawtooth";
        let ce = $(170, 300) * P;
        (W.frequency.setValueAtTime(ce, I),
          W.frequency.exponentialRampToValueAtTime(ce * $(0.6, 1.5), I + ue),
          (L.frequency.value = $(24, 44)),
          (re.gain.value = 42),
          L.connect(re),
          re.connect(W.frequency),
          (q.type = "bandpass"),
          (q.frequency.value = $(600, 1900)),
          (q.Q.value = 3.5),
          _.gain.setValueAtTime(1e-4, I),
          _.gain.exponentialRampToValueAtTime(0.32, I + 0.02),
          _.gain.exponentialRampToValueAtTime(1e-4, I + ue),
          W.connect(q),
          q.connect(_),
          _.connect(o),
          _.connect(a),
          W.start(I),
          L.start(I),
          W.stop(I + ue + 0.02),
          L.stop(I + ue + 0.02),
          (I += ue + $(0.01, 0.05)));
      }
    },
  };
  return (
    Object.assign(u, {
      init: g,
      S: J,
      setVolume(y) {
        ((u.vol = y), t && (t.gain.value = y));
      },
      setTension(y) {
        ((u.tension = Te(y)),
          r &&
            (r.gain.setTargetAtTime(u.tension ** 2 * 0.2, e.currentTime, 0.6),
            i.gain.setTargetAtTime(0.34 * (1 - u.tension * 0.45), e.currentTime, 0.6)));
      },
      setKey(y) {
        u.keyShift = y;
      },
      roll(y, P = 1) {
        h && (h.gain.setTargetAtTime(y * 0.22, e.currentTime, 0.04), u._rollF.setTargetAtTime(1100 + 2e3 * P, e.currentTime, 0.05));
      },
      tv(y) {
        s && s.gain.setTargetAtTime(y * 0.34, e.currentTime, 0.12);
      },
      ambient(y) {
        n && n.gain.setTargetAtTime(y * 0.2, e.currentTime, 0.4);
      },
      ambientOut(y) {
        n && (n.gain.setTargetAtTime((y ? 0.3 : 1) * 0.2, e.currentTime, 0.5), i.gain.setTargetAtTime(y ? 0.09 : 0.34, e.currentTime, 0.5));
      },
      setFever(y) {
        u.fever = y;
      },
      duck(y) {
        i && i.gain.setTargetAtTime(y, e.currentTime, 0.5);
      },
    }),
    u
  );
}
function Kn(s) {
  let e = {
    keys: new Set(),
    dx: 0,
    dy: 0,
    locked: !1,
    drag: !1,
    touch: "ontouchstart" in window || navigator.maxTouchPoints > 0,
    move: { x: 0, y: 0 },
    sens: 1,
    onInteract: null,
    onEsc: null,
    wantLock: !1,
    mouse: { x: 0, y: 0, nx: 0, ny: 0 },
    onClick: null,
    onMove: null,
    enabled: !1,
    lock() {
      if (((e.wantLock = !0), !e.touch))
        try {
          let c = s.requestPointerLock && s.requestPointerLock();
          c && c.catch && c.catch(() => {});
        } catch {}
    },
    unlock() {
      ((e.wantLock = !1), document.pointerLockElement && document.exitPointerLock());
    },
    consume() {
      let c = [e.dx, e.dy];
      return ((e.dx = e.dy = 0), c);
    },
  };
  (document.addEventListener("pointerlockchange", () => {
    ((e.locked = document.pointerLockElement === s), !e.locked && e.wantLock && e.onLockLost && e.onLockLost());
  }),
    addEventListener("keydown", (c) => {
      (c.target && /INPUT|TEXTAREA|SELECT/.test(c.target.tagName)) ||
        (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Tab"].includes(c.key) && c.preventDefault(),
        !c.repeat &&
          (e.keys.add(c.code),
          (c.code === "KeyE" || c.code === "Enter") && e.onInteract && e.onInteract(),
          (c.code === "Escape" || c.code === "KeyP") && e.onEsc && e.onEsc(),
          e.onKey && e.onKey(c.code)));
    }),
    addEventListener("keyup", (c) => e.keys.delete(c.code)),
    addEventListener("blur", () => e.keys.clear()),
    addEventListener("mousemove", (c) => {
      ((e.mouse.x = c.clientX),
        (e.mouse.y = c.clientY),
        (e.mouse.nx = (c.clientX / innerWidth) * 2 - 1),
        (e.mouse.ny = -(c.clientY / innerHeight) * 2 + 1),
        e.locked
          ? ((e.dx += c.movementX), (e.dy += c.movementY))
          : e.dragging && ((e.dx += c.movementX * 1.6), (e.dy += c.movementY * 1.6)),
        e.onMove && e.onMove());
    }),
    s.addEventListener("mousedown", (c) => {
      (e.onClick && e.onClick(c)) || (e.enabled && !e.locked && ((e.dragging = !0), e.wantLock && e.lock()));
    }),
    addEventListener("mouseup", () => (e.dragging = !1)));
  let t = document.getElementById("stick"),
    i = document.getElementById("knob"),
    o = null,
    n = null,
    a = 0,
    r = 0,
    l = 0,
    h = 0;
  (s.addEventListener(
    "touchstart",
    (c) => {
      for (let u of c.changedTouches)
        e.enabled && u.clientX < innerWidth * 0.42 && o === null
          ? ((o = u.identifier),
            (a = u.clientX),
            (r = u.clientY),
            (t.hidden = !1),
            (t.style.left = a - 60 + "px"),
            (t.style.top = r - 60 + "px"))
          : n === null && ((n = u.identifier), (l = u.clientX), (h = u.clientY), (e.tapStart = [u.clientX, u.clientY, performance.now()]));
      c.preventDefault();
    },
    { passive: !1 },
  ),
    s.addEventListener(
      "touchmove",
      (c) => {
        for (let u of c.changedTouches)
          if (u.identifier === o) {
            let p = u.clientX - a,
              g = u.clientY - r,
              x = Math.min(1, Math.hypot(p, g) / 50),
              v = Math.atan2(g, p);
            ((e.move.x = Math.cos(v) * x),
              (e.move.y = Math.sin(v) * x),
              (i.style.transform = `translate(${e.move.x * 40}px,${e.move.y * 40}px)`));
          } else u.identifier === n && ((e.dx += (u.clientX - l) * 2.4), (e.dy += (u.clientY - h) * 2.4), (l = u.clientX), (h = u.clientY));
        c.preventDefault();
      },
      { passive: !1 },
    ));
  let f = (c) => {
    for (let u of c.changedTouches)
      if ((u.identifier === o && ((o = null), (e.move.x = e.move.y = 0), (t.hidden = !0), (i.style.transform = "")), u.identifier === n)) {
        n = null;
        let p = e.tapStart;
        p &&
          Math.hypot(u.clientX - p[0], u.clientY - p[1]) < 12 &&
          performance.now() - p[2] < 350 &&
          e.onClick &&
          ((e.mouse.nx = (u.clientX / innerWidth) * 2 - 1), (e.mouse.ny = -(u.clientY / innerHeight) * 2 + 1), e.onClick({}));
      }
  };
  return (s.addEventListener("touchend", f), s.addEventListener("touchcancel", f), e);
}
var Se = (s) => document.getElementById(s),
  Br = {
    clover: '<path d="M12 12c-4-6-9-3-7 1 1 2 4 2 7-1zm0 0c4-6 9-3 7 1-1 2-4 2-7-1zm0 0c-4 6-9 3-7-1m7 1c4 6 9 3 7-1M12 12c1 4 2 7 4 9"/>',
    eye: '<path d="M2 12c4-7 16-7 20 0-4 7-16 7-20 0z"/><circle cx="12" cy="12" r="3.4"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l7-6"/>',
    shield: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>',
    zero: '<ellipse cx="12" cy="12" rx="6" ry="9"/><path d="M4 20L20 4"/>',
    reel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16M3 12h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
    flame: '<path d="M12 22c-5 0-8-4-7-8 1-3 4-4 4-9 3 2 4 5 4 7 1-1 2-2 2-4 3 3 5 6 4 9-1 3-3 5-7 5z"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
    beer: '<path d="M6 4h10v17H6zM16 8h3a2 2 0 012 2v5a2 2 0 01-2 2h-3"/><path d="M9 8v9M13 8v9"/>',
    paper: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>',
    boot: '<path d="M8 3h6v10l6 3a2 2 0 011 2v2H8z"/><path d="M8 16h13"/>',
    beacon: '<path d="M9 21h6l-1-11h-4zM12 10V7"/><circle cx="12" cy="5" r="2"/><path d="M6 3a8 8 0 000 6M18 3a8 8 0 010 6"/>',
    antenna: '<rect x="4" y="12" width="16" height="9" rx="1"/><path d="M8 12L6 3M12 12V2M16 12l2-9"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-2-2-6-1-6 1.5s6 1.5 6 4-4 3.500-6 1.500M12 5.500v13"/>',
    clone: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7"/><path d="M16 4.500a4 4 0 010 7M18 14c2 1 4 3 4 7"/>',
  },
  Ls = (s) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${Br[s] || ""}</svg>`;
function Qn(s) {
  let e = 25,
    t = 0,
    i = 0,
    o = 0,
    n = 0,
    a = 0,
    r = {
      get bet() {
        return e;
      },
      run: null,
      onLeave: null,
      show(l, h = !0) {
        Se(l).hidden = !h;
      },
      html(l, h) {
        Se(l).innerHTML = h;
      },
      betCtl(l = "Mise") {
        return `<div class="betctl" role="group" aria-label="${l}"><small>${l}${r.limit ? " \xB7 limite " + Q(r.limit) : ""}</small><div class="stepper"><button data-b="half" aria-label="Diviser par deux">\xBD</button><button data-b="dn" aria-label="Moins">\u2212</button><output id="betval">${Q(e)}</output><button data-b="up" aria-label="Plus">+</button><button data-b="dbl" aria-label="Doubler">\xD72</button><button data-b="max">Max</button></div></div>`;
      },
      bindBet() {
        document.querySelectorAll(".betctl button").forEach(
          (l) =>
            (l.onclick = () => {
              let h = r.run ? r.run.money : 0,
                f = l.dataset.b,
                c = e >= 1e3 ? 250 : e >= 200 ? 50 : e >= 50 ? 10 : 5;
              (f === "half" && (e = Math.ceil(e / 2)),
                f === "dbl" && (e *= 2),
                f === "dn" && (e -= c),
                f === "up" && (e += c),
                f === "max" && (e = h),
                r.setBet(e),
                s.S.click());
            }),
        );
      },
      setBet(l) {
        e = Math.max(1, Math.floor(Math.min(l, r.limit || l, Math.max(1, r.run ? r.run.money : l))));
        let h = Se("betval");
        h && (h.textContent = Q(e));
      },
      panel(l) {
        let h = Se("panel");
        ((h.innerHTML = `<header><h2 id="p-name"></h2><p id="p-hint"></p><span class="keys">ZQSD se d\xE9placer \xB7 F ou molette zoomer</span><button id="p-zoom" class="ghost" aria-label="Zoom">Zoom <kbd>F</kbd></button><button id="p-leave" class="ghost">Quitter <kbd>\xC9chap</kbd></button></header><div class="body">${l}</div>`),
          (h.hidden = !1),
          r.bindBet(),
          r.setBet(e),
          (Se("p-name").textContent = r.gameName || ""),
          (Se("p-leave").onclick = () => r.onLeave && r.onLeave()),
          (Se("p-zoom").onclick = () => r.onZoom && r.onZoom()));
      },
      hidePanel() {
        ((Se("panel").hidden = !0), (Se("panel").innerHTML = ""));
      },
      hint(l) {
        let h = Se("p-hint");
        h && (h.textContent = l);
      },
      setBusy(l) {
        let h = Se("p-leave");
        (h && (h.disabled = l), document.querySelectorAll(".betctl button").forEach((f) => (f.disabled = l)));
      },
      say(l) {
        let h = Se("say"),
          f = r.face && r.faces ? `<img src="${r.faces[r.face]}" alt="">` : "";
        ((h.innerHTML = f + "<span></span>"),
          (h.lastChild.textContent = l),
          h.classList.toggle("f", !!f),
          (h.hidden = !1),
          h.classList.remove("in"),
          h.offsetWidth,
          h.classList.add("in"),
          (t = 2.2 + l.length * 0.04));
      },
      toast(l, h = "") {
        let f = Se("toast");
        ((f.textContent = l), (f.className = h), (f.hidden = !1), (i = 2.8));
      },
      banner(l, h) {
        let f = Se("banner");
        ((f.innerHTML = `<b>${l}</b><span>+ ${Q(h)}</span>`),
          (f.hidden = !1),
          f.classList.remove("pop"),
          f.offsetWidth,
          f.classList.add("pop"),
          (a = 3));
      },
      prompt(l) {
        let h = Se("prompt");
        (l ? ((h.innerHTML = l), (h.hidden = !1)) : (h.hidden = !0), (Se("btn-use").hidden = !(l && "ontouchstart" in window)));
      },
      setMoney(l, h) {
        let f = l - n;
        if (((n = l), h)) {
          o = l;
          return;
        }
        if (Math.abs(f) >= 1) {
          let c = Se("h-delta");
          ((c.textContent = (f > 0 ? "+ " : "\u2212 ") + Q(Math.abs(f))),
            (c.className = f > 0 ? "up" : "dn"),
            c.offsetWidth,
            c.classList.add("go"));
        }
      },
      hud(l, h, f) {
        let c = Te((l.online ? l.team : l.money) / l.quota),
          u = Se("q-fill");
        ((u.style.width = c * 100 + "%"),
          Se("q-bar").classList.toggle("ok", c >= 1),
          (Se("h-quota").textContent = Q(l.quota)),
          (Se("h-time").textContent = h),
          (Se("h-night").textContent = `Nuit ${l.night + 1}/6`),
          Se("clockbox").classList.toggle("late", f),
          (Se("q-lab").textContent = "Quota avant 5 h"),
          Se("q-bar").classList.remove("bad"));
        let p = Se("h-dial");
        p && p.style.setProperty("--a", `${(1 - l.time / l.total) * 360}deg`);
      },
      hudFree(l, h, f) {
        let c = Se("q-fill");
        ((c.style.width = 100 - f + "%"),
          Se("q-bar").classList.toggle("ok", f < 30),
          Se("q-bar").classList.toggle("bad", f >= 60),
          Se("clockbox").classList.remove("late"),
          (Se("h-quota").textContent = "Compte " + Q(l.bank)),
          (Se("h-time").textContent = h),
          (Se("h-night").textContent = "Soir\xE9e libre"),
          (Se("q-lab").textContent = "Humeur \xE0 la maison"));
        let u = Se("h-dial");
        u && u.style.setProperty("--a", `${((l.hour % 12) / 12) * 360}deg`);
      },
      tick(l) {
        (t > 0 && (t -= l) <= 0 && (Se("say").hidden = !0),
          i > 0 && (i -= l) <= 0 && (Se("toast").hidden = !0),
          a > 0 && (a -= l) <= 0 && (Se("banner").hidden = !0),
          Math.abs(n - o) >= 0.5 &&
            ((o += (n - o) * Math.min(1, l * 7)), Math.abs(n - o) < 1 && (o = n), (Se("h-money").textContent = Q(o))));
      },
      bar(l, h) {
        let f = Se("bar");
        if (!f) return;
        let c = Array.from({ length: 8 }, (x, v) => {
            let E = l.inv[v],
              S = E && r.item(E);
            return `<button class="sl ${v === h ? "on" : ""}" data-i="${v}" ${E ? "" : "disabled"} aria-label="${S ? S.name : "Vide"}"><span>${v + 1}</span>${S ? Ls(S.icon) : ""}</button>`;
          }).join(""),
          u = h >= 0 && l.inv[h] && r.item(l.inv[h]),
          p = document.body.classList.contains("seated");
        ((f.innerHTML =
          c +
          `<button class="big use" id="bar-use" ${u ? "" : "disabled"}>Utiliser <kbd>G</kbd></button><button class="ghost sac" id="bar-sac">Sac <kbd>Tab</kbd></button>`),
          (f.hidden = !1),
          f.querySelectorAll(".sl").forEach(
            (x) =>
              (x.onclick = (v) => {
                (v.stopPropagation(), r.onSlot && r.onSlot(+x.dataset.i));
              }),
          ),
          (Se("bar-use").onclick = () => r.onUse && r.onUse()),
          (Se("bar-sac").onclick = () => r.onBag && r.onBag()));
        let g = Se("bar-n");
        u
          ? ((g.innerHTML = `<b>${u.name}</b> ${u.desc}<em>${p ? "Bouton Utiliser ou G" : "Clic gauche ou G pour utiliser"}</em>`),
            (g.hidden = !1))
          : (g.hidden = !0);
      },
      barOff() {
        ((Se("bar").hidden = !0), (Se("bar-n").hidden = !0));
      },
      cineBars(l) {
        document.body.classList.toggle("cine", l);
      },
      hudOn(l) {
        Se("hud").hidden = !l;
      },
      perks(l, h) {
        Se("h-perks").innerHTML =
          h
            .filter((f) => l.perks.has(f.id))
            .map((f) => `<i title="${f.name}: ${f.desc}">${Ls(f.icon)}</i>`)
            .join("") +
          (l.gadgets || []).map((f) => `<i class="${f.good ? "" : "bad"}" title="${f.name}: ${f.txt}">${Ls(f.icon)}</i>`).join("");
      },
    };
  return r;
}
var pt = {};
Na(pt, {
  FREE: () => es,
  HOT_PROFIT: () => Oi,
  ITEMS: () => Us,
  KENO_PAY: () => ko,
  MG_LINES: () => $o,
  MG_PAY: () => sa,
  MG_SYM: () => Ho,
  NIGHTS: () => js,
  NIGHT_NEWS: () => Vi,
  PERKS: () => At,
  PLINKO: () => wo,
  REDS: () => Ft,
  REEL_STRIP: () => Xs,
  REEL_WEIGHTS: () => Ci,
  SLOT_PAY: () => Qt,
  START_MONEY: () => Mo,
  SYMBOLS: () => Gr,
  VP_PAY: () => Vs,
  WHEEL_ORDER: () => vo,
  WHEEL_SEG: () => ea,
  WIFE: () => Di,
  WIFE_CALM: () => _i,
  WIFE_LATE: () => Ni,
  WIFE_MISSED: () => zo,
  bacDeal: () => Ui,
  bacPay: () => Wi,
  bacScore: () => fs,
  bjPair: () => Ai,
  bjSettle: () => Pi,
  bjValue: () => Pt,
  crashMult: () => Gi,
  crashPoint: () => Bi,
  crashTime: () => Lr,
  freeVerdict: () => Zi,
  isBlackjack: () => ps,
  itemById: () => Jt,
  kenoDraw: () => So,
  lightning: () => Ro,
  mgSpin: () => Co,
  minesMult: () => To,
  newFx: () => jt,
  newShoe: () => zt,
  perfectPairs: () => ji,
  plinkoPath: () => Ii,
  rouletteCovers: () => zi,
  roulettePays: () => Eo,
  slotResult: () => Os,
  slotWild: () => Fi,
  spinReel: () => ds,
  tableLimit: () => Xi,
  vpEval: () => Fs,
  wheelLayout: () => qi,
  wheelPay: () => Li,
});
var Tt = () => Math.random(),
  Gr = ["7", "UFO", "BAR", "BELL", "CHERRY", "LEMON"],
  Ci = [2, 2, 4, 6, 8, 14],
  Xs = [5, 4, 3, 5, 2, 5, 4, 0, 5, 3, 4, 1, 5, 2, 3, 4],
  Qt = { 777: 150, UFO: "JACKPOT", BAR: 40, BELL: 22, CHERRY: 12, LEMON: 5, TWO_CHERRY: 3 };
function ds() {
  let s = Ci.reduce((t, i) => t + i),
    e = Tt() * s;
  for (let t = 0; t < 6; t++) if (((e -= Ci[t]), e < 0)) return t;
  return 5;
}
function Os(s, e, t) {
  return s === e && e === t
    ? s === 0
      ? { mult: Qt[777], label: "TRIPLE 67" }
      : s === 1
        ? { mult: 60, jackpot: !0, label: "JACKPOT SOUCOUPE" }
        : { mult: [0, 0, Qt.BAR, Qt.BELL, Qt.CHERRY, Qt.LEMON][s], label: "BRELAN " + ["", "", "BAR", "CLOCHES", "CERISES", "CITRONS"][s] }
    : [s, e, t].filter((o) => o === 4).length === 2
      ? { mult: Qt.TWO_CHERRY, label: "DEUX CERISES" }
      : { mult: 0 };
}
var vo = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3,
    26,
  ],
  Ft = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function zi(s, e) {
  if (s.startsWith("n")) return +s.slice(1) === e;
  if (s[0] === "x") return s.slice(1).split("-").map(Number).includes(e);
  if (e === 0) return !1;
  switch (s) {
    case "red":
      return Ft.has(e);
    case "black":
      return !Ft.has(e);
    case "even":
      return e % 2 === 0;
    case "odd":
      return e % 2 === 1;
    case "low":
      return e <= 18;
    case "high":
      return e >= 19;
    case "d1":
      return e <= 12;
    case "d2":
      return e > 12 && e <= 24;
    case "d3":
      return e > 24;
    case "c1":
      return e % 3 === 1;
    case "c2":
      return e % 3 === 2;
    case "c3":
      return e % 3 === 0;
  }
  return !1;
}
function Eo(s) {
  return s.startsWith("n") ? 35 : s[0] === "x" ? 36 / s.slice(1).split("-").length - 1 : s[0] === "d" || s[0] === "c" ? 2 : 1;
}
function zt(s = 6) {
  let e = [];
  for (let t = 0; t < s; t++) for (let i = 0; i < 4; i++) for (let o = 1; o <= 13; o++) e.push({ r: o, s: i });
  for (let t = e.length - 1; t > 0; t--) {
    let i = Math.floor(Tt() * (t + 1));
    [e[t], e[i]] = [e[i], e[t]];
  }
  return e;
}
function Pt(s) {
  let e = 0,
    t = 0;
  for (let i of s) i.r === 1 ? (t++, (e += 11)) : (e += Math.min(10, i.r));
  for (; e > 21 && t; ) ((e -= 10), t--);
  return { v: e, soft: t > 0 };
}
var ps = (s) => s.length === 2 && Pt(s).v === 21;
function Pi(s, e, { hb: t, hv: i, sur: o, bust: n, split: a }) {
  let r = Pt(s).v,
    l = !a && ps(s);
  return o
    ? [e / 2, "Abandon : la moiti\xE9 est rendue.", !1]
    : n
      ? [0, "Trop tir\xE9.", !1]
      : l && t
        ? [e, "\xC9galit\xE9 de blackjacks.", !1]
        : l
          ? [e * 2.5, "Blackjack !", !0]
          : t
            ? [0, "Blackjack de la maison.", !1]
            : i > 21
              ? [e * 2, "Le croupier saute.", !1]
              : r > i
                ? [e * 2, r + " contre " + i + ".", !1]
                : r === i
                  ? [e, "\xC9galit\xE9.", !1]
                  : [0, i + " contre " + r + ".", !1];
}
var Ai = (s, e) => Math.min(10, s.r) === Math.min(10, e.r),
  Vs = [
    ["Quinte flush royale", 800],
    ["Quinte flush", 50],
    ["Carr\xE9", 25],
    ["Full", 9],
    ["Couleur", 6],
    ["Quinte", 4],
    ["Brelan", 3],
    ["Deux paires", 2],
    ["Paire de valets ou mieux", 1],
  ];
function Fs(s) {
  let e = s.map((h) => h.r),
    t = {};
  e.forEach((h) => (t[h] = (t[h] || 0) + 1));
  let i = Object.entries(t)
      .map(([h, f]) => [+h, f])
      .sort((h, f) => f[1] - h[1]),
    o = s.every((h) => h.s === s[0].s),
    n = [...e].sort((h, f) => h - f),
    a = i.length === 5,
    r = a && n.join() === "1,10,11,12,13",
    l = a && (r || n[4] - n[0] === 4);
  return r && o
    ? 0
    : l && o
      ? 1
      : i[0][1] === 4
        ? 2
        : i[0][1] === 3 && i[1][1] === 2
          ? 3
          : o
            ? 4
            : l
              ? 5
              : i[0][1] === 3
                ? 6
                : i[0][1] === 2 && i[1][1] === 2
                  ? 7
                  : i[0][1] === 2 && (i[0][0] === 1 || i[0][0] >= 11)
                    ? 8
                    : -1;
}
var wo = {
    Prudent: [9, 3.2, 1.8, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.8, 3.2, 9],
    Normal: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    Extrême: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
  },
  Ii = (s = 12) => Array.from({ length: s }, () => (Tt() < 0.5 ? 0 : 1)),
  Bi = () => Math.max(1, Math.floor((0.985 / (1 - Tt())) * 100) / 100),
  Gi = (s) => Math.exp(0.13 * s),
  Lr = (s) => Math.log(s) / 0.13;
function To(s, e, t = 25) {
  let i = 0.985;
  for (let o = 0; o < e; o++) i *= (t - o) / (t - s - o);
  return i;
}
var ea = { 1: 24, 2: 15, 5: 7, 10: 4, 20: 2, 45: 1, 46: 1 },
  Li = (s) => Math.min(s, 45);
function qi() {
  let e = new Array(54).fill(0),
    t = [46, 45, 20, 10, 5, 2];
  for (let i of t) {
    let o = ea[i];
    for (let n = 0; n < o; n++) {
      let a = Math.floor(((n + 0.37) * 54) / o + i * 3) % 54;
      for (; e[a]; ) a = (a + 1) % 54;
      e[a] = i;
    }
  }
  return e.map((i) => i || 1);
}
var js = [
    { quota: 1500, shop: 800, name: "Lune d\u2019Or", minutes: 5 },
    { quota: 3e3, shop: 1500, name: "Corail", minutes: 5 },
    { quota: 5e3, shop: 2800, name: "Mar\xE9e Haute", minutes: 6 },
    { quota: 1e4, shop: 5e3, name: "Sang de Mars", minutes: 6 },
    { quota: 25e3, shop: 9e3, name: "Phosphore", minutes: 7 },
    { quota: 5e4, shop: 16e3, name: "La Grande Ran\xE7on", minutes: 7 },
  ],
  Mo = 600,
  Oi = 1.5,
  At = [
    { id: "clover", name: "Tr\xE8fle irradi\xE9", desc: "Tous tes b\xE9n\xE9fices augmentent de 10 %.", cost: 0.35, icon: "clover" },
    { id: "lens", name: "Lentilles de Zorg", desc: "Au blackjack, tu vois la carte cach\xE9e du croupier.", cost: 0.25, icon: "eye" },
    {
      id: "radar",
      name: "Sonde \xE0 mines",
      desc: "Aux Mines, quatre cases s\u2019\xE9clairent au d\xE9but de chaque partie : deux sont s\xFBres, deux sont pi\xE9g\xE9es.",
      cost: 0.3,
      icon: "radar",
    },
    { id: "shield", name: "Bouclier thermique", desc: "Une fois par nuit, le Crash te rembourse ta mise.", cost: 0.25, icon: "shield" },
    {
      id: "zero",
      name: "Z\xE9ro effac\xE9",
      desc: "\xC0 la roulette, le 0 te rend la moiti\xE9 de tes mises perdues.",
      cost: 0.2,
      icon: "zero",
    },
    { id: "reel", name: "Rouleau truqu\xE9", desc: "Au bandit, le 3e rouleau copie parfois le 1er.", cost: 0.35, icon: "reel" },
    { id: "clock", name: "Montre antimati\xE8re", desc: "Chaque nuit dure 60 secondes de plus.", cost: 0.25, icon: "clock" },
    { id: "hot", name: "Cote du syndicat", desc: "La machine chaude paie \xD72 au lieu de \xD71,5.", cost: 0.45, icon: "flame" },
    { id: "tip", name: "Rente galactique", desc: "Tu touches 12 % de ton argent au d\xE9but de chaque nuit.", cost: 0.4, icon: "coin" },
    {
      id: "clone",
      name: "Clone de secours",
      desc: "Si les aliens t\u2019embarquent, ton clone part \xE0 ta place. Une seule fois.",
      cost: 0.6,
      icon: "clone",
    },
  ],
  jt = () => ({ gain: 1, hot: 38, speed: 1, drunk: !1, xray: 0, clockStop: 0 }),
  qs = (s) => Tt() < s,
  Us = [
    {
      id: "pirate",
      name: "Bo\xEEtier de piratage",
      desc: "Se branche sur une machine : limite de mise lev\xE9e et b\xE9n\xE9fices \xD71,5 pendant 60 s. Si tu rates, la s\xE9curit\xE9 te tombe dessus.",
      cost: 0.2,
      icon: "chip",
      where: "seat",
    },
    {
      id: "rayons",
      name: "Lunettes \xE0 rayons X",
      desc: "Pendant 60 s : voit la carte cach\xE9e au blackjack et au baccarat, et, aux Mines, cinq cases dont trois s\xFBres seulement.",
      cost: 0.14,
      icon: "eye",
      where: "seat",
      act: (s) => ((s.xray = 60), [1, "Rayons X actifs pendant 60 secondes."]),
    },
    {
      id: "jeton",
      name: "Jeton lest\xE9",
      desc: "Ta prochaine mise perdue t\u2019est rendue.",
      cost: 0.1,
      icon: "coin",
      where: "seat",
      act: (s, e) => ((e.loaded = !0), [1, "Jeton lest\xE9 en place : la prochaine perte est annul\xE9e."]),
    },
    {
      id: "fer",
      name: "Fer \xE0 cheval rouill\xE9",
      desc: "Il porte chance, ou il porte malheur. Le vendeur le tient avec des gants.",
      cost: 0.12,
      icon: "clover",
      where: "any",
      act: (s) =>
        qs(0.65)
          ? ((s.gain *= 1.2), [1, "B\xE9ni : b\xE9n\xE9fices +20 % cette nuit."])
          : ((s.gain *= 0.8), [0, "Maudit : b\xE9n\xE9fices \u221220 % cette nuit."]),
    },
    {
      id: "montre",
      name: "Montre de contrebande",
      desc: "Elle avance. Ou elle retarde. Personne ne sait.",
      cost: 0.1,
      icon: "clock",
      where: "any",
      act: (s, e) =>
        qs(0.6)
          ? ((e.time += 60), [1, "Elle retarde : 60 secondes de plus."])
          : ((e.time = Math.max(10, e.time - 40)), [0, "Elle avance : 40 secondes de moins."]),
    },
    {
      id: "ticket",
      name: "Ticket \xE0 gratter martien",
      desc: "Peut rapporter gros, souvent rien.",
      cost: 0.1,
      icon: "ticket",
      where: "any",
      act: (s, e) => {
        let t = Tt(),
          i = t < 0.5 ? 0 : t < 0.8 ? 2 : t < 0.95 ? 4 : 15,
          o = Math.round(e.quota * 0.1 * i);
        return i ? [1, `Gagn\xE9 : ${Q(o)} !`, o] : [0, "Perdu. Il ne reste que la poussi\xE8re."];
      },
    },
    {
      id: "biere",
      name: "Bi\xE8re de com\xE8te",
      desc: "Donne du courage. Attention aux effets secondaires.",
      cost: 0.08,
      icon: "beer",
      where: "any",
      act: (s) => ((s.gain *= 1.25), (s.drunk = !0), [1, "B\xE9n\xE9fices +25 %, mais tu vois trouble toute la nuit."]),
    },
    {
      id: "grigri",
      name: "Gri-gri du quota",
      desc: "Il parle \xE0 la caisse. On ignore ce qu\u2019il lui dit.",
      cost: 0.15,
      icon: "shield",
      where: "any",
      act: (s, e) =>
        qs(0.55)
          ? ((e.quota = Math.round(e.quota * 0.85)), [1, "Quota r\xE9duit de 15 %."])
          : ((e.quota = Math.round(e.quota * 1.15)), [0, "Quota augment\xE9 de 15 %."]),
    },
    {
      id: "contrat",
      name: "Contrat en petits caract\xE8res",
      desc: "De l\u2019argent tout de suite, sans frais. Lis bien.",
      cost: 0,
      icon: "paper",
      where: "any",
      act: (s, e) => {
        let t = Math.round(e.quota * 0.35),
          i = Math.round(t * 1.6);
        return ((e.quota += i), [0, `Tu touches ${Q(t)}, mais le quota monte de ${Q(i)}.`, t]);
      },
    },
    {
      id: "detect",
      name: "D\xE9tecteur de jackpot",
      desc: "R\xE9veille tout de suite une machine chaude. Son signal est capricieux.",
      cost: 0.12,
      icon: "radar",
      where: "any",
      act: (s) =>
        qs(0.7)
          ? ((s.hot = 60), (s.wakeHot = !0), [1, "Une machine chaude s\u2019allume pour 60 secondes."])
          : ((s.hot = 18), (s.wakeHot = !0), [0, "Signal faible : la machine ne chauffe que 18 secondes."]),
    },
    {
      id: "bottes",
      name: "Bottes \xE0 r\xE9action",
      desc: "Mieux que tes chaussettes. Normalement.",
      cost: 0.06,
      icon: "boot",
      where: "walk",
      act: (s) =>
        qs(0.7)
          ? ((s.speed = 1.45), [1, "Tu te d\xE9places 45 % plus vite cette nuit."])
          : ((s.speed = 0.72), [0, "Une botte se coince : tu marches au ralenti."]),
    },
    {
      id: "balise",
      name: "Balise de repli",
      desc: "Te t\xE9l\xE9porte devant la caisse. Pratique \xE0 4 h 59.",
      cost: 0.1,
      icon: "beacon",
      where: "walk",
    },
    {
      id: "brouilleur",
      name: "Brouilleur de soucoupe",
      desc: "Fige l\u2019horloge de la nuit pendant 30 secondes.",
      cost: 0.16,
      icon: "antenna",
      where: "any",
      act: (s) => ((s.clockStop = 30), [1, "Horloge fig\xE9e pendant 30 secondes."]),
    },
  ],
  Jt = (s) => Us.find((e) => e.id === s),
  Xi = (s, e) => Math.max(50, Math.round((s * (e ? 1 : 0.3)) / 10) * 10),
  Vi = [
    [
      "Fièvre 67 : enchaîne les gains pour remplir la jauge, puis tous les gains valent × 1,67",
      "Chiffre magique : un gain qui contient « 67 » rapporte 67 de plus",
      "Pluie de jetons : promène-toi, des jetons tombent parfois du plafond",
    ],
    [
      "Bandit : le symbole soucoupe devient joker, et tu peux relancer un rouleau",
      "Roulette : la foudre multiplie des num\xE9ros pleins",
      "Vid\xE9o poker : double ou rien apr\xE8s un gain",
      "Plinko : une case dor\xE9e double le gain",
    ],
    [
      "Le Salon Orbital ouvre \xE0 l\u2019\xE9tage : prends l\u2019ascenseur",
      "Blackjack : mise annexe Perfect Pairs",
      "D\xE9collage : retrait de la moiti\xE9 en vol",
    ],
    ["Mines : un coffre cach\xE9 double le gain", "Grande Roue : le Top Slot multiplie une case"],
    ["Surtension : deux machines chaudes \xE0 la fois"],
    ["La s\xE9curit\xE9 patrouille partout. Derni\xE8re nuit."],
  ];
function Fi(s, e, t) {
  let i = Os(s, e, t),
    o = [s, e, t].filter((l) => l === 1).length;
  if (i.mult || o !== 1) return i;
  let [n, a] = [s, e, t].filter((l) => l !== 1);
  if (n !== a) return i;
  let r = Os(n, n, n);
  return { mult: Math.round(r.mult * 0.2), label: r.label + " + JOKER" };
}
function Ro() {
  let s = 1 + Math.floor(Tt() * 4),
    e = new Set(),
    t = [];
  for (; t.length < s; ) {
    let i = Math.floor(Tt() * 37);
    if (e.has(i)) continue;
    e.add(i);
    let o = Tt();
    t.push({ n: i, m: o < 0.5 ? 50 : o < 0.8 ? 100 : o < 0.95 ? 200 : 500 });
  }
  return t;
}
function ji(s, e) {
  return s.r !== e.r ? 0 : s.s === e.s ? 25 : s.s < 2 == e.s < 2 ? 12 : 6;
}
var ta = (s) => (s.r >= 10 ? 0 : s.r),
  fs = (s) => s.reduce((e, t) => e + ta(t), 0) % 10;
function Ui(s) {
  let e = [s(), s()],
    t = [s(), s()],
    i = [
      ["p", e[0]],
      ["b", t[0]],
      ["p", e[1]],
      ["b", t[1]],
    ],
    o = fs(e),
    n = fs(t);
  if (o < 8 && n < 8) {
    let a = null;
    (o <= 5 && ((a = s()), e.push(a), i.push(["p", a])), (n = fs(t)));
    let r;
    if (a === null) r = n <= 5;
    else {
      let l = ta(a);
      r = n <= 2 || (n === 3 && l !== 8) || (n === 4 && l >= 2 && l <= 7) || (n === 5 && l >= 4 && l <= 7) || (n === 6 && l >= 6 && l <= 7);
    }
    if (r) {
      let l = s();
      (t.push(l), i.push(["b", l]));
    }
  }
  return (
    (o = fs(e)),
    (n = fs(t)),
    { p: e, b: t, seq: i, ps: o, bs: n, win: o > n ? "p" : n > o ? "b" : "t", pairP: e[0].r === e[1].r, pairB: t[0].r === t[1].r }
  );
}
function Wi(s, e) {
  return s === "p"
    ? e.win === "p"
      ? 2
      : e.win === "t"
        ? 1
        : 0
    : s === "b"
      ? e.win === "b"
        ? 1.95
        : e.win === "t"
          ? 1
          : 0
      : s === "t"
        ? e.win === "t"
          ? 9
          : 0
        : s === "pp"
          ? e.pairP
            ? 12
            : 0
          : s === "bp" && e.pairB
            ? 12
            : 0;
}
var ko = {
    1: { 1: 3.6 },
    2: { 2: 14 },
    3: { 2: 2, 3: 44 },
    4: { 2: 1, 3: 5, 4: 120 },
    5: { 3: 3, 4: 15, 5: 820 },
    6: { 3: 2, 4: 5, 5: 90, 6: 1800 },
    7: { 3: 1, 4: 2, 5: 20, 6: 380, 7: 7e3 },
    8: { 4: 2, 5: 12, 6: 90, 7: 1600, 8: 25e3 },
  },
  So = () => {
    let s = Array.from({ length: 80 }, (e, t) => t + 1);
    for (let e = 79; e > 0; e--) {
      let t = Math.floor(Tt() * (e + 1));
      [s[e], s[t]] = [s[t], s[e]];
    }
    return s.slice(0, 20);
  },
  Ho = ["A", "K", "Q", "J", "M", "E", "S", "W", "P"],
  Jn = [14, 14, 12, 12, 9, 7, 5, 3, 2.6],
  sa = {
    A: [0, 0, 5, 14, 40],
    K: [0, 0, 5, 12, 35],
    Q: [0, 0, 4, 10, 30],
    J: [0, 0, 4, 10, 25],
    M: [0, 0, 9, 28, 90],
    E: [0, 0, 12, 45, 140],
    S: [0, 2, 25, 90, 320],
    W: [0, 2, 35, 150, 800],
  },
  $o = [
    [1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0],
    [2, 2, 2, 2, 2],
    [0, 1, 2, 1, 0],
    [2, 1, 0, 1, 2],
    [1, 0, 0, 0, 1],
    [1, 2, 2, 2, 1],
    [0, 0, 1, 2, 2],
    [2, 2, 1, 0, 0],
    [1, 2, 1, 0, 1],
  ],
  $i = () => {
    let s = Jn.reduce((t, i) => t + i),
      e = Tt() * s;
    for (let t = 0; t < 9; t++) if (((e -= Jn[t]), e < 0)) return Ho[t];
    return "A";
  };
function Co() {
  let s = Array.from({ length: 5 }, () => [$i(), $i(), $i()]),
    e = [],
    t = 0;
  $o.forEach((o, n) => {
    let a = o.map((f, c) => s[c][f]),
      r = a.find((f) => f !== "W" && f !== "P") || "W";
    if (r === "P") return;
    let l = 0;
    for (let f of a)
      if (f === r || f === "W") l++;
      else break;
    let h = (l >= 2 && sa[r][l - 1]) || 0;
    h && (e.push({ line: n, n: l, sym: r, pay: h }), (t += h));
  });
  let i = s.flat().filter((o) => o === "P").length;
  return { g: s, wins: e, total: t * 0.215, scat: i };
}
var es = { start: 1e3, bank: 4e3, startHour: 21 },
  Di = [
    { at: 300, sms: "Tu rentres \xE0 quelle heure ? Le petit dort." },
    { at: 600, sms: "La banque vient de m\u2019envoyer une alerte. C\u2019est quoi ce retrait ?" },
    {
      at: 1e3,
      call: [
        "All\xF4 ? C\u2019est moi. Tu peux m\u2019expliquer le retrait de ce soir ?",
        "Tu m\u2019avais dit \xAB un verre avec les coll\xE8gues \xBB.",
        "Un verre \xE0 mille euros, c\u2019est du champagne de la NASA ?",
        "Tu rentres. Maintenant.",
      ],
    },
    {
      at: 1800,
      call: [
        "Encore un retrait. J\u2019ai l\u2019appli sous les yeux, je te signale.",
        "Et le plombier, on le paie comment ? En jetons ?",
        "Je te pr\xE9viens, ta m\xE8re est au courant.",
      ],
    },
    {
      at: 2600,
      call: [
        "Non mais tu te moques de moi ?!",
        "Les vacances \xE0 la mer, c\u2019est fini, tu viens de les jouer \xE0 la roulette !",
        "J\u2019entends la musique derri\xE8re toi. Tu es o\xF9 exactement ?",
        "Ne me dis pas \xAB c\u2019est bient\xF4t fini \xBB. NE ME LE DIS PAS.",
      ],
    },
    {
      at: 3400,
      call: [
        "Trois mille quatre cents euros.",
        "Je r\xE9p\xE8te pour que ce soit bien clair : TROIS MILLE. QUATRE CENTS. EUROS.",
        "J\u2019ai sorti ta valise. Elle est sur le palier.",
        "Il te reste une chance de rentrer avec quelque chose dans les poches.",
      ],
    },
    {
      at: 4e3,
      call: [
        "Le compte est vide. Vide. Il reste z\xE9ro.",
        "J\u2019appelle ma s\u0153ur, je pars chez elle avec le chat.",
        "Ne rappelle pas.",
      ],
    },
  ],
  zo = [
    "R\xE9ponds.",
    "Je sais que tu vois mon nom s\u2019afficher.",
    "R\xC9PONDS \xC0 TON T\xC9L\xC9PHONE.",
    "D\u2019accord. Tr\xE8s bien. On en reparlera.",
  ],
  Ni = [
    {
      h: 25,
      call: ["Il est une heure du matin. Tu es encore l\xE0-bas ?", "Demain tu emm\xE8nes le petit \xE0 l\u2019\xE9cole, je te rappelle."],
    },
    { h: 27.5, sms: "Je vais me coucher. Le canap\xE9 t\u2019attend." },
  ],
  _i = "Le compte remonte. Bon. On en reparle quand m\xEAme.";
function Zi(s, e) {
  return s >= 2e3
    ? [
        "Le Roi du Tapis",
        "Tu rentres avec bien plus que pr\xE9vu. Elle ne dit rien, elle regarde le relev\xE9, et elle r\xE9serve les vacances.",
      ]
    : s >= 0
      ? [
          "Sauv\xE9",
          e > 50
            ? "Le compte est intact, ton couple un peu moins. Le canap\xE9 est \xE0 toi pour la semaine."
            : "Personne ne saura rien. Tu glisses les cl\xE9s sur la commode et tu fais semblant de dormir.",
        ]
      : s > -1500
        ? [
            "Le Canap\xE9",
            "Tu as perdu de l\u2019argent et l\u2019appartement est tr\xE8s calme. Trop calme. Ton oreiller est d\xE9j\xE0 sur le canap\xE9.",
          ]
        : s > -3500
          ? [
              "Sur le Palier",
              "Ta valise t\u2019attend devant la porte, avec un mot : \xAB Bon courage pour l\u2019explication \xE0 ta m\xE8re. \xBB",
            ]
          : [
              "\xC0 Pied",
              "Plus d\u2019argent, plus de carte, plus de batterie. Il reste douze kilom\xE8tres de d\xE9sert, et personne ne viendra te chercher.",
            ];
}
import * as _e from "three";
var Ze = class {
    constructor(e, t) {
      ((this.ctx = e),
        (this.level = 0),
        Object.assign(this, t),
        (this.clickables = []),
        (this.root = new _e.Group()),
        e.E.scene.add(this.root),
        (this.active = !1));
    }
    build() {}
    enter() {}
    leave() {}
    update() {}
    click() {}
    busy() {
      return !1;
    }
    get R() {
      return this.ctx.run;
    }
    get N() {
      return this.ctx.run.night;
    }
    get online() {
      return !!this.ctx.run.online;
    }
    get net() {
      return this.ctx.run.netObj;
    }
    cast(e) {
      this.online && this.net.send({ t: "g", g: this.id, ...e });
    }
    hostCast(e) {
      this.net.broadcast({ t: "g", g: this.id, ...e, from: -1 });
    }
    hostCall(e = 6) {
      this.hcd > 0 || ((this.hcd = e), this.hostCast({ a: "cd", t: e }));
    }
    tickHost(e) {
      this.hcd > 0 && (this.hcd -= e) <= 0 && ((this.hcd = 0), this.hostGo && this.hostGo());
    }
    onHost(e) {
      e.a === "call" && this.hostCall();
    }
    onCd(e) {
      ((this.cdOn = !0), this.active && this.ui.toast(`D\xE9part commun dans ${e.t} secondes : misez !`, "hot"));
    }
    get S() {
      return this.ctx.audio.S;
    }
    get ui() {
      return this.ctx.ui;
    }
    say(e, t) {
      (this.ui.say(t), this.ctx.audio.S.voice(4 + ((t.length / 14) | 0), 1), e && e.play("nod", 0.8));
    }
  },
  Ao = [
    [1e4, "#111418", "#d9a441", "10K"],
    [1e3, "#35183c", "#f6e6c6", "1K"],
    [500, "#d9a441", "#0b2730", "500"],
    [100, "#0e1216", "#f6e6c6", "100"],
    [25, "#0f7a55", "#f6e6c6", "25"],
    [5, "#c8321e", "#f6e6c6", "5"],
    [1, "#e9e0cc", "#0b2730", "1"],
  ],
  Qi,
  Io;
function qr() {
  Qi ||
    ((Qi = new _e.CylinderGeometry(0.03, 0.03, 0.009, 24)),
    (Io = Ao.map((s) => {
      let e = Fn(s[1], s[2], s[3]);
      return [new _e.MeshStandardMaterial({ color: s[1], roughness: 0.4 }), new _e.MeshStandardMaterial({ map: e, roughness: 0.34 })];
    })));
}
function ms(s, e = 1) {
  qr();
  let t = new _e.Group(),
    i = 0,
    o = Math.max(1, Math.round(s)),
    n = 0;
  for (let a = 0; a < Ao.length && n < 16; a++)
    for (; o >= Ao[a][0] && n < 16; ) {
      let r = new _e.Mesh(Qi, [Io[a][0], Io[a][1], Io[a][1]]);
      (r.position.set($(-0.0015, 0.0015), i + 0.0045, $(-0.0015, 0.0015)),
        (r.rotation.y = $(6.28)),
        t.add(r),
        (i += 0.0092),
        (o -= Ao[a][0]),
        n++);
    }
  return (t.scale.setScalar(e), t);
}
var Yi, Po, Or, Ki;
function bs(s, e = 1) {
  Yi || ((Yi = jn()), (Ki = new _e.MeshStandardMaterial({ map: Yi, roughness: 0.42 })), (Po = new _e.PlaneGeometry(0.1, 0.142)), (Or = Po));
  let t = (s.r - 1) / 14,
    i = 1 - (s.s + 1) / 4,
    o = Po.clone(),
    n = Po.clone(),
    a = (f, c, u) => {
      let p = f.attributes.uv;
      (p.setXY(0, c, u + 0.25), p.setXY(1, c + 1 / 14, u + 0.25), p.setXY(2, c, u), p.setXY(3, c + 1 / 14, u));
    };
  (a(o, t, i), a(n, 13 / 14, 0.75));
  let r = new _e.Group(),
    l = new _e.Mesh(o, Ki);
  ((l.rotation.x = -Math.PI / 2), (l.position.y = 6e-4), r.add(l));
  let h = new _e.Mesh(n, Ki);
  return ((h.rotation.x = Math.PI / 2), (h.rotation.z = Math.PI), r.add(h), r.scale.setScalar(e), r);
}
function Mt(s, e, t = 0.42, { arc: i = 0.14, rotTo: o, spin: n = 0 } = {}) {
  let a = s.position.clone(),
    r = s.rotation.clone();
  return ge(
    t,
    (l) => {
      (s.position.lerpVectors(a, e, l),
        (s.position.y += Math.sin(l * Math.PI) * i),
        o &&
          ((s.rotation.x = r.x + (o.x - r.x) * l),
          (s.rotation.y = r.y + (o.y - r.y) * l + n * (1 - l)),
          (s.rotation.z = r.z + (o.z - r.z) * l)));
    },
    Ie.out,
  );
}
function oa(s) {
  let t = new _e.CylinderGeometry(0.022, 0.022, 0.004, 14),
    i = new _e.InstancedMesh(t, b.brass, 90);
  ((i.frustumCulled = !1), (i.count = 0), i.layers.set(1), s.add(i));
  let o = [],
    n = new _e.Object3D();
  return {
    burst(a, r = 30, l = 1, h = 2.6) {
      for (let f = 0; f < r && o.length < 90; f++)
        o.push({
          p: a.clone(),
          v: new _e.Vector3($(-1, 1) * l, $(0.5, 1) * h, $(-1, 1) * l),
          r: new _e.Vector3($(6), $(6), $(6)),
          w: $(4, 16),
          t: 0,
        });
    },
    update(a) {
      for (let r = o.length - 1; r >= 0; r--) {
        let l = o[r];
        ((l.t += a),
          (l.v.y -= 7.5 * a),
          l.p.addScaledVector(l.v, a),
          (l.r.x += l.w * a),
          (l.r.z += l.w * 0.7 * a),
          l.p.y < 0.02 && ((l.p.y = 0.02), (l.v.y *= -0.34), (l.v.x *= 0.6), (l.v.z *= 0.6)),
          l.t > 2.2 && o.splice(r, 1));
      }
      ((i.count = o.length),
        o.forEach((r, l) => {
          (n.position.copy(r.p), n.rotation.set(r.r.x, 0, r.r.z), n.updateMatrix(), i.setMatrixAt(l, n.matrix));
        }),
        o.length && (i.instanceMatrix.needsUpdate = !0));
    },
  };
}
import * as N from "three";
import * as he from "three";
var Je = (s) => new he.MeshStandardMaterial({ transparent: !0, emissive: s.color ?? 0, emissiveIntensity: 0.3, ...s }),
  Ut = (s, e, t = 0, i = 0, o = 0, n = 0, a = 0, r = 0) => {
    let l = new he.Mesh(s, e);
    return (l.position.set(t, i, o), l.rotation.set(n, a, r), l);
  },
  st = (s, e, t) => new he.BoxGeometry(s, e, t),
  Qe = (s, e, t, i = 16) => new he.CylinderGeometry(s, e, t, i);
function Xr() {
  let s = document.createElement("canvas");
  ((s.width = 128), (s.height = 256));
  let e = s.getContext("2d");
  ((e.fillStyle = "#f6ecd4"), e.fillRect(0, 0, 128, 256), (e.font = "72px Georgia"), (e.textAlign = "center"), (e.fillStyle = "#c8321e"));
  for (let i = 0; i < 3; i++) e.fillText("7", 64, 70 + i * 85);
  let t = new he.CanvasTexture(s);
  return ((t.colorSpace = he.SRGBColorSpace), { c: t, g: e });
}
function Ji(s) {
  let e = new he.Group(),
    t = Je({ color: 1316380, roughness: 0.35, metalness: 0.4 }),
    i = Je({ color: 14198856, metalness: 1, roughness: 0.28 }),
    o = Je({ color: 9082268, metalness: 0.9, roughness: 0.3 }),
    n = (r, l = 2.2) => Je({ color: 0, emissive: r, emissiveIntensity: l }),
    a = (...r) => {
      let l = Ut(...r);
      return (e.add(l), l);
    };
  if (s === "pirate") {
    (a(st(0.075, 0.13, 0.024), t), a(st(0.056, 0.05, 0.002), n(8257386, 1.6), 0, 0.03, 0.0131));
    for (let r = 0; r < 6; r++) a(st(0.012, 0.01, 0.003), o, -0.018 + (r % 3) * 0.018, -0.018 - ((r >> 1) & 1) * 0, 0.0131);
    (a(Qe(0.005, 0.005, 0.09, 8), i, 0.024, 0.11, 0),
      a(st(0.012, 0.012, 0.012), n(16730666), -0.024, 0.071, 0),
      (e.userData.led = e.children[1]));
  } else if (s === "rayons") {
    let r = new he.TorusGeometry(0.03, 0.005, 8, 24),
      l = new he.CircleGeometry(0.029, 20),
      h = Je({ color: 1638304, emissive: 1638304, emissiveIntensity: 0.7, opacity: 0.55, side: he.DoubleSide });
    for (let f of [-0.036, 0.036]) (a(r, i, f, 0.05, 0), a(l, h, f, 0.05, 0));
    (a(st(0.016, 0.004, 0.004), i, 0, 0.056, 0),
      a(st(0.004, 0.004, 0.08), i, -0.066, 0.056, -0.04),
      a(st(0.004, 0.004, 0.08), i, 0.066, 0.056, -0.04));
  } else if (s === "jeton")
    (a(Qe(0.045, 0.045, 0.012, 28), i, 0, 0.05, 0, Math.PI / 2),
      a(Qe(0.03, 0.03, 0.0135, 24), Je({ color: 9051930, roughness: 0.3 }), 0, 0.05, 0, Math.PI / 2));
  else if (s === "fer")
    a(
      new he.TorusGeometry(0.05, 0.012, 8, 28, Math.PI * 1.45),
      Je({ color: 6965810, metalness: 0.7, roughness: 0.75 }),
      0,
      0.055,
      0,
      0,
      0,
      -0.75 + Math.PI / 2 - 0.7,
    );
  else if (s === "montre") {
    (a(Qe(0.038, 0.038, 0.014, 28), i, 0, 0.05, 0, Math.PI / 2), a(new he.CircleGeometry(0.032, 24), n(16773320, 0.9), 0, 0.05, 0.0075));
    let r = a(st(0.003, 0.027, 0.001), t, 0, 0.06, 0.0085);
    ((e.userData.spin = r), a(new he.TorusGeometry(0.01, 0.003, 6, 12), i, 0, 0.095, 0));
  } else if (s === "ticket")
    (a(st(0.08, 0.12, 0.002), Je({ color: 15254362, roughness: 0.5 }), 0, 0.055, 0),
      a(st(0.06, 0.05, 0.0025), Je({ color: 9211028, metalness: 0.9, roughness: 0.4 }), 0, 0.04, 2e-4),
      a(st(0.06, 0.018, 0.0025), Je({ color: 13120030, roughness: 0.6 }), 0, 0.095, 2e-4));
  else if (s === "biere")
    (a(Qe(0.033, 0.033, 0.12, 20), o, 0, 0.055, 0),
      a(Qe(0.0338, 0.0338, 0.06, 20), n(3997530, 1.2), 0, 0.05, 0),
      a(Qe(0.027, 0.033, 0.012, 20), o, 0, 0.12, 0));
  else if (s === "grigri") {
    (a(new he.SphereGeometry(0.026, 14, 10), Je({ color: 8018490, roughness: 0.9 }), 0, 0.09, 0),
      a(Qe(0.02, 0.03, 0.06, 12), Je({ color: 9054746, roughness: 0.9 }), 0, 0.04, 0));
    for (let r of [-0.01, 0.01]) a(new he.SphereGeometry(0.005, 8, 6), n(8257386), r, 0.095, 0.024);
    for (let r of [-0.5, 0, 0.5]) a(st(0.006, 0.05, 0.002), Je({ color: 14263361 }), Math.sin(r) * 0.02, 0.135, 0, 0, 0, r);
  } else if (s === "contrat")
    (a(Qe(0.018, 0.018, 0.13, 14), Je({ color: 15129792, roughness: 0.8 }), 0, 0.05, 0, 0, 0, 0.2),
      a(Qe(0.019, 0.019, 0.02, 14), Je({ color: 9051930, roughness: 0.4 }), 0, 0.05, 0, 0, 0, 0.2));
  else if (s === "detect") {
    a(st(0.065, 0.11, 0.028), t);
    let r = a(new he.SphereGeometry(0.04, 18, 10, 0, G, 0, 1.2), o, 0, 0.09, 0.012, -0.9);
    ((r.material.side = he.DoubleSide), (e.userData.spin = r), a(new he.SphereGeometry(0.006, 8, 6), n(16730666), -0.02, 0.04, 0.015));
  } else if (s === "bottes") {
    let r = Je({ color: 5913120, roughness: 0.5 });
    (a(st(0.06, 0.1, 0.06), r, 0, 0.07, -0.01),
      a(st(0.06, 0.04, 0.1), r, 0, 0.02, 0.03),
      a(Qe(0.018, 0.024, 0.03, 12), n(16747066, 2.4), 0, -0.01, -0.03));
  } else if (s === "balise")
    (a(Qe(0.024, 0.03, 0.09, 16), o, 0, 0.03, 0), a(new he.SphereGeometry(0.024, 14, 10), n(8382422, 2.4), 0, 0.09, 0));
  else if (s === "clover") {
    let r = Je({ color: 3067754, roughness: 0.4, emissive: 3067754, emissiveIntensity: 0.8 });
    for (let l = 0; l < 4; l++) {
      let h = (l / 4) * G + 0.78;
      a(new he.SphereGeometry(0.03, 14, 10), r, Math.cos(h) * 0.03, 0.07 + Math.sin(h) * 0.03, 0).scale.z = 0.3;
    }
    a(Qe(0.004, 0.006, 0.07, 8), r, 0.006, 0.02, 0, 0, 0, -0.2);
  } else if (s === "lens") {
    let r = Je({ color: 8257386, emissive: 8257386, emissiveIntensity: 1.1, opacity: 0.8, side: he.DoubleSide });
    for (let l of [-0.034, 0.034])
      (a(new he.SphereGeometry(0.03, 18, 10, 0, G, 0, 1.1), r, l, 0.05, 0, Math.PI / 2 - 0.3),
        a(new he.TorusGeometry(0.026, 0.002, 6, 24), i, l, 0.05, 0.012));
  } else if (s === "radar") {
    a(Qe(0.012, 0.03, 0.05, 12), o, 0, 0.015, 0);
    let r = a(new he.SphereGeometry(0.055, 20, 10, 0, G, 0, 1.1), o, 0, 0.08, 0, -0.8);
    ((r.material.side = he.DoubleSide), a(new he.SphereGeometry(0.008, 8, 6), n(16730666), 0, 0.1, 0.02), (e.userData.spin = r));
  } else if (s === "shield") {
    let r = new he.Shape();
    (r.moveTo(0, 0.07),
      r.lineTo(0.05, 0.055),
      r.lineTo(0.05, 0),
      r.quadraticCurveTo(0.04, -0.045, 0, -0.07),
      r.quadraticCurveTo(-0.04, -0.045, -0.05, 0),
      r.lineTo(-0.05, 0.055),
      r.closePath(),
      a(
        new he.ExtrudeGeometry(r, { depth: 0.012, bevelEnabled: !0, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }),
        i,
        0,
        0.06,
        -0.006,
      ),
      a(Qe(0.018, 0.018, 0.003, 18), n(8382422, 1.8), 0, 0.065, 0.013, Math.PI / 2));
  } else if (s === "zero")
    ((a(new he.TorusGeometry(0.042, 0.009, 10, 30), i, 0, 0.055, 0).scale.y = 1.25),
      a(st(0.012, 0.15, 0.012), n(16730666, 1.6), 0, 0.055, 0, 0, 0, -0.7));
  else if (s === "reel") {
    let { c: r, g: l } = Xr();
    (a(Qe(0.05, 0.05, 0.07, 24), Je({ map: r, color: 16777215, roughness: 0.4, emissiveIntensity: 0 }), 0, 0.055, 0, 0, 0, Math.PI / 2),
      a(Qe(0.054, 0.054, 0.006, 24), i, -0.036, 0.055, 0, 0, 0, Math.PI / 2),
      a(Qe(0.054, 0.054, 0.006, 24), i, 0.036, 0.055, 0, 0, 0, Math.PI / 2),
      (e.userData.roll = e.children[0]));
  } else if (s === "clock") {
    (a(Qe(0.045, 0.045, 0.016, 28), o, 0, 0.055, 0, Math.PI / 2),
      a(new he.TorusGeometry(0.03, 0.006, 8, 24), n(13142783, 2), 0, 0.055, 0.009));
    let r = a(st(0.003, 0.034, 0.002), n(16777215, 1.4), 0, 0.066, 0.011);
    e.userData.spin = r;
  } else if (s === "hot") {
    let r = (l, h, f) => {
      a(new he.ConeGeometry(0.04, 0.12, 14), n(l, 2), 0, f, 0).scale.set(h, 1, h);
    };
    (r(16734746, 1, 0.06), r(16760896, 0.6, 0.05));
  } else if (s === "tip") {
    for (let r = 0; r < 5; r++) a(Qe(0.04, 0.04, 0.012, 24), i, (r % 2) * 0.004, 0.012 + r * 0.013, 0);
    a(new he.TorusGeometry(0.058, 0.003, 6, 40), n(8382422, 2), 0, 0.05, 0, 1.2);
  } else if (s === "clone") {
    let r = Je({ color: 8257434, opacity: 0.72, emissive: 3997562, emissiveIntensity: 0.9 });
    (a(new he.SphereGeometry(0.024, 14, 10), r, 0, 0.115, 0), a(new he.CapsuleGeometry(0.02, 0.05, 4, 12), r, 0, 0.06, 0));
    for (let l of [-0.03, 0.03]) a(new he.CapsuleGeometry(0.008, 0.045, 3, 8), r, l, 0.065, 0);
    for (let l of [-0.011, 0.011]) a(new he.CapsuleGeometry(0.009, 0.04, 3, 8), r, l, 0.012, 0);
  } else if (s === "phone") (a(st(0.075, 0.15, 0.009), t, 0, 0.06, 0), a(st(0.066, 0.135, 0.001), n(9097471, 1.5), 0, 0.06, 0.0052));
  else if (s === "brouilleur") {
    a(st(0.08, 0.09, 0.03), t, 0, 0.03, 0);
    for (let r of [-0.028, 0, 0.028]) a(Qe(0.003, 0.004, 0.09, 8), o, r, 0.12, 0);
    a(st(0.05, 0.022, 0.002), n(16732064, 1.4), 0, 0.045, 0.016);
  }
  return e;
}
function ia(s) {
  let e = s.camera,
    t = new he.Group();
  (e.add(t), (t.visible = !1));
  let i = new he.Mesh(new he.PlaneGeometry(0.001, 0.001), new he.MeshBasicMaterial({ transparent: !0, colorWrite: !1, depthWrite: !1 }));
  ((i.position.z = -0.3), (i.renderOrder = 90), (i.onBeforeRender = (g) => g.clearDepth()), t.add(i));
  let o = Je({ color: 14198920, roughness: 0.62 }),
    n = Je({ color: 2372686, roughness: 0.88 }),
    a = Je({ color: 1713720, roughness: 0.9 }),
    r = new he.Group();
  t.add(r);
  let l = new he.Group();
  (l.position.set(0.25, -0.17, -0.42),
    l.rotation.set(0.3, -0.25, 0.12),
    l.scale.setScalar(1.15),
    r.add(l),
    l.add(Ut(new he.CapsuleGeometry(0.05, 0.4, 6, 14), n, 0.03, -0.27, 0.13, 0.55, 0, 0)),
    l.add(Ut(Qe(0.052, 0.054, 0.04, 16), a, 0.012, -0.075, 0.018, 0.55)),
    l.add(Ut(Qe(0.038, 0.042, 0.06, 14), o, 0, -0.04, 0, 0.45)));
  let h = Ut(st(0.078, 0.082, 0.032), o, 0, 0, 0.012);
  ((h.geometry = new he.CapsuleGeometry(0.036, 0.03, 4, 12)), h.scale.set(1.05, 1, 0.5), l.add(h));
  let f = [];
  for (let g = 0; g < 4; g++) {
    let x = new he.Group();
    (x.position.set(-0.03 + g * 0.02, 0.04, 0.03), (x.rotation.x = -0.9));
    let v = Ut(new he.CapsuleGeometry(0.0085, 0.04, 3, 8), o, 0, 0.025, 0);
    x.add(v);
    let E = new he.Group();
    ((E.position.y = 0.05),
      (E.rotation.x = -1.1),
      E.add(Ut(new he.CapsuleGeometry(0.008, 0.03, 3, 8), o, 0, 0.02, 0)),
      x.add(E),
      l.add(x),
      f.push(x));
  }
  {
    let g = new he.Group();
    (g.position.set(-0.04, -0.01, 0.022),
      g.rotation.set(-0.5, 0, 0.9),
      g.add(Ut(new he.CapsuleGeometry(0.01, 0.04, 3, 8), o, 0, 0.03, 0)),
      l.add(g));
  }
  (l.traverse((g) => {
    g.isMesh && ((g.renderOrder = 91), g.layers.set(1));
  }),
    i.layers.set(1));
  let c = new he.Group();
  (c.position.set(0, 0.04, 0.04), c.rotation.set(-0.12, 0, 0), c.scale.setScalar(0.92), l.add(c));
  let u = {},
    p = {
      id: null,
      up: 0,
      want: 0,
      swayX: 0,
      swayY: 0,
      bob: 0,
      act: 0,
      hold(g) {
        if (g === p.id) return;
        p.want = 0;
        let x = () => {
          if ((p.cur && (p.cur.visible = !1), (p.id = g), (p.cur = null), g)) {
            let v = u[g] || (u[g] = Ji(g));
            (v.parent ||
              (v.traverse((E) => {
                E.isMesh && ((E.renderOrder = 92), E.layers.set(1));
              }),
              c.add(v)),
              (v.visible = !0),
              (p.cur = v),
              (p.want = 1));
          }
        };
        p.up > 0.15 && p.id ? we(0.13).then(x) : x();
      },
      async gesture(g = "raise") {
        ((p.gest = g),
          await ge(0.28, (x) => (p.act = x), Ie.out),
          await ge(g === "plug" ? 0.5 : 0.34, () => {}, Ie.linear),
          await ge(0.28, (x) => (p.act = 1 - x), Ie.inOut),
          (p.gest = null));
      },
      update(g, x, v, E, S) {
        if (((p.up = it(p.up, p.want, 12, g)), (t.visible = p.up > 0.01), !t.visible)) return;
        ((p.swayX = it(p.swayX, Te(-v * 22e-5, -0.03, 0.03), 8, g)),
          (p.swayY = it(p.swayY, Te(E * 22e-5, -0.03, 0.03), 8, g)),
          (p.bob += g * (2 + x * 2.4)));
        let k = Math.min(1, x / 3);
        r.position.set(
          p.swayX + Math.cos(p.bob) * 0.006 * k,
          (1 - p.up) * -0.3 + p.swayY + Math.abs(Math.sin(p.bob)) * 0.008 * k + Math.sin(S * 1.4) * 0.0025,
          0,
        );
        let B = p.act,
          U = p.gest;
        (l.position.set(
          0.25 - (U === "raise" ? 0.14 * B : U === "plug" ? 0.12 * B : 0),
          -0.17 + (U === "raise" ? 0.12 * B : U === "scratch" ? 0.05 * B : 0.03 * B),
          -0.42 - (U === "plug" ? 0.16 * B : 0),
        ),
          l.rotation.set(0.3 + (U === "raise" ? 0.9 * B : 0) + (U === "scratch" ? Math.sin(S * 22) * 0.08 * B : 0), -0.25 + 0.2 * B, 0.12),
          p.cur && p.cur.userData.spin && (p.cur.userData.spin.rotation.z = S * 3),
          p.cur && p.cur.userData.led && (p.cur.userData.led.material.emissiveIntensity = 1.2 + Math.sin(S * 8) * 0.5));
      },
    };
  return p;
}
var na = new N.Vector3(-120, 0, 120),
  De = (s) => new N.MeshStandardMaterial(s);
function Vr() {
  let { c: s, g: e } = xe(512);
  ((e.fillStyle = "#6a5a44"), e.fillRect(0, 0, 512, 512));
  for (let t = 0; t < 512; t += 64)
    ((e.fillStyle = "rgba(40,28,16,.28)"),
      e.fillRect(t, 0, 30, 512),
      (e.fillStyle = "rgba(255,230,190,.05)"),
      e.fillRect(t + 30, 0, 4, 512));
  for (let t = 0; t < 9e3; t++)
    ((e.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`), e.fillRect(Math.random() * 512, Math.random() * 512, 2, 2));
  return ve(s, { rep: [2, 1], aniso: 4 });
}
function Fr(s) {
  let i = rt(1.9, 1.07, 960, 540, 1.5),
    o = i.g,
    n = [];
  for (let u = 0; u < 12; u++) n.push({ x: $(0.1, 0.9), y: $(0.15, 0.9), a: u < 6, p: $(G), v: $(0.5, 1.2) });
  let a = (u, p) => {
      let g = 0.42 + 0.58 * p;
      return [960 / 2 + (u - 0.5) * 960 * 1.15 * g, 540 * 0.2 + p * 540 * 0.8];
    },
    r = (u) => {
      ((o.fillStyle = "rgba(8,16,30,.86)"),
        o.fillRect(24, 20, 410, 42),
        (o.fillStyle = "#d9a441"),
        o.fillRect(24, 62, 410, 3),
        (o.fillStyle = "#fff"),
        (o.font = `600 24px ${O.body}`),
        (o.textAlign = "left"),
        (o.textBaseline = "middle"),
        o.fillText("TRIFOUILLY  1 \u2013 1  P\xC9TAOUCHNOK", 38, 41),
        (o.fillStyle = "#ffd28a"),
        (o.textAlign = "right"),
        o.fillText(u, 424, 41),
        (o.fillStyle = "rgba(200,30,20,.9)"),
        o.fillRect(850, 22, 84, 30),
        (o.fillStyle = "#fff"),
        (o.textAlign = "center"),
        (o.font = `700 20px ${O.body}`),
        o.fillText("DIRECT", 892, 37));
    },
    l = (u) => {
      let p = o.createLinearGradient(0, 0, 0, 108);
      (p.addColorStop(0, "#1a2230"), p.addColorStop(1, "#2c3644"), (o.fillStyle = p), o.fillRect(0, 0, 960, 540 * 0.21));
      for (let x = 0; x < 260; x++)
        ((o.fillStyle = ["#c84b3a", "#e8e0cc", "#2f6fb0", "#d9a441"][x % 4]),
          (o.globalAlpha = 0.5 + 0.4 * Math.sin(u * 5 + x)),
          o.fillRect((x * 37.3) % 960, ((x * 13.7) % (540 * 0.17)) + 4, 3, 3));
      o.globalAlpha = 1;
      for (let x = 0; x < 10; x++) {
        let v = a(0, x / 10),
          E = a(1, x / 10),
          S = a(1, (x + 1) / 10),
          k = a(0, (x + 1) / 10);
        ((o.fillStyle = x % 2 ? "#2d8a3e" : "#279136"),
          o.beginPath(),
          o.moveTo(v[0] - 300, v[1]),
          o.lineTo(E[0] + 300, E[1]),
          o.lineTo(S[0] + 300, S[1]),
          o.lineTo(k[0] - 300, k[1]),
          o.fill());
      }
      ((o.strokeStyle = "rgba(255,255,255,.75)"), (o.lineWidth = 2.5));
      let g = (x, v, E, S) => {
        let k = [a(x, E), a(v, E), a(v, S), a(x, S)];
        (o.beginPath(), k.forEach((B, U) => (U ? o.lineTo(...B) : o.moveTo(...B))), o.closePath(), o.stroke());
      };
      (g(0.05, 0.95, 0.02, 1.02), g(0.2, 0.8, 0.02, 0.5), g(0.36, 0.64, 0.02, 0.2));
    },
    h = (u, p, g, x = 0) => {
      let [v, E] = a(u, p),
        S = 0.42 + 0.58 * p,
        k = 44 * S;
      ((o.fillStyle = "rgba(0,0,0,.28)"),
        o.beginPath(),
        o.ellipse(v, E, k * 0.3, k * 0.08, 0, 0, G),
        o.fill(),
        (o.fillStyle = g ? "#c8321e" : "#f2f2f2"),
        o.fillRect(v - k * 0.14, E - k * 0.82, k * 0.28, k * 0.42),
        (o.fillStyle = g ? "#fff" : "#1f3f80"),
        o.fillRect(v - k * 0.13, E - k * 0.42, k * 0.26, k * 0.14),
        (o.fillStyle = "#222"),
        o.fillRect(v - k * 0.1 + x * k * 0.1, E - k * 0.28, k * 0.07, k * 0.28),
        o.fillRect(v + k * 0.03 - x * k * 0.1, E - k * 0.28, k * 0.07, k * 0.28),
        (o.fillStyle = "#d8a884"),
        o.beginPath(),
        o.arc(v, E - k * 0.92, k * 0.11, 0, G),
        o.fill());
    },
    f = () => {
      let [u, p] = a(0.38, 0.02),
        [g] = a(0.62, 0.02);
      ((o.strokeStyle = "#fff"),
        (o.lineWidth = 5),
        o.strokeRect(u, p - 60, g - u, 60),
        (o.lineWidth = 1),
        (o.strokeStyle = "rgba(255,255,255,.3)"));
      for (let x = u; x < g; x += 10) (o.beginPath(), o.moveTo(x, p - 60), o.lineTo(x, p), o.stroke());
    },
    c = {
      mesh: i.mesh,
      mode: "match",
      t: 0,
      run: 0,
      draw(u) {
        c.t += u;
        let p = c.t;
        if (c.mode === "off") ((o.fillStyle = "#04060a"), o.fillRect(0, 0, 960, 540));
        else if (c.mode === "static") {
          let g = o.createImageData(240, 135);
          for (let v = 0; v < g.data.length; v += 4) {
            let E = Math.random() * 255;
            ((g.data[v] = g.data[v + 1] = g.data[v + 2] = E), (g.data[v + 3] = 255));
          }
          let x = c.off || (c.off = xe(240, 135));
          (x.g.putImageData(g, 0, 0), (o.imageSmoothingEnabled = !1), o.drawImage(x.c, 0, 0, 960, 540), (o.imageSmoothingEnabled = !0));
        } else if (c.mode === "zorg") {
          if (((o.fillStyle = "#031008"), o.fillRect(0, 0, 960, 540), s.boss)) {
            let g = Math.sin(p * 40) > 0.97 ? 8 : 0;
            o.drawImage(s.boss, 960 / 2 - 300, -45 + g, 600, 600);
          }
          o.fillStyle = "rgba(0,0,0,.26)";
          for (let g = 0; g < 540; g += 4) o.fillRect(0, g, 960, 2);
          ((o.fillStyle = "rgba(0,30,12,.8)"),
            o.fillRect(0, 486, 960, 54),
            (o.fillStyle = "#7dff6a"),
            (o.font = `26px ${O.mono}`),
            (o.textAlign = "center"),
            (o.textBaseline = "middle"),
            o.fillText("TRANSMISSION PRIORITAIRE \xB7 ZONE 67", 960 / 2, 513));
        } else if ((l(p), f(), c.mode === "match")) {
          for (let g of n) {
            let x = g.x + Math.sin(p * 0.5 * g.v + g.p) * 0.05,
              v = g.y + Math.cos(p * 0.4 * g.v + g.p) * 0.04;
            h(x, v, g.a, Math.sin(p * 8 + g.p));
          }
          (h(0.5, 0.05, !0), r("89:12"));
        } else {
          let g = Te(c.run);
          ([0.24, 0.3, 0.7, 0.76, 0.2, 0.8].forEach((E, S) => h(E, 0.58 + (S % 3) * 0.03, S % 2, 0)),
            h(0.5 + Math.sin(p * 3) * 0.04, 0.05, !0, Math.sin(p * 7)),
            h(et(0.36, 0.48, g), et(0.62, 0.36, g), !1, Math.sin(p * 14)));
          let [x, v] = a(0.5, 0.31);
          ((o.fillStyle = "#fff"),
            o.beginPath(),
            o.arc(x, v, 5, 0, G),
            o.fill(),
            r("90:00"),
            (o.fillStyle = "rgba(200,30,20,.9)"),
            o.fillRect(24, 78, 150, 34),
            (o.fillStyle = "#fff"),
            (o.textAlign = "left"),
            (o.font = `700 24px ${O.body}`),
            o.fillText("PENALTY", 40, 96));
        }
        i.t.needsUpdate = !0;
      },
    };
  return c;
}
function jr(s) {
  let e = new N.Group();
  (e.position.copy(na), (e.visible = !1));
  let t = De({ map: Vr(), roughness: 0.82 }),
    i = De({ map: As("#6a3e1c"), roughness: 0.46 }),
    o = De({ color: 7037266, roughness: 0.9 }),
    n = De({ color: 13221542, roughness: 0.6 }),
    a = De({ color: 2372686, roughness: 0.85 }),
    r = De({ color: 14210767, roughness: 0.9 }),
    l = De({ color: 11020832, metalness: 0.8, roughness: 0.32 }),
    h = De({ color: 4864556, roughness: 0.88 }),
    f = De({ color: 6047796, roughness: 0.92 }),
    c = new ae(),
    u = 2.8,
    p = 2.6;
  (c.box(i, u * 2, 0.1, 5.4, 0, -0.05, 0.1),
    c.box(t, u * 2, p, 0.1, 0, p / 2, -2.55),
    c.box(t, u * 2, p, 0.1, 0, p / 2, 2.8),
    c.box(t, 0.1, p, 1.4, -u, p / 2, -1.85),
    c.box(t, 0.1, p, 2.6, -u, p / 2, 1.5),
    c.box(t, 0.1, 0.8, 2, -u, 0.4, -0.15),
    c.box(t, 0.1, 0.4, 2, -u, 2.4, -0.15),
    c.box(t, 0.1, p, 0.9, u, p / 2, -2.1),
    c.box(t, 0.1, p, 3.1, u, p / 2, 1.25),
    c.box(t, 0.1, 0.5, 1.1, u, 2.35, -1.1),
    c.box(n, 0.04, 0.1, 5.4, -u + 0.07, 0.05, 0.1),
    c.box(n, 0.04, 0.1, 5.4, u - 0.07, 0.05, 0.1),
    c.box(n, u * 2, 0.1, 0.04, 0, 0.05, -2.48));
  for (let z = 0; z < 7; z++)
    c.box(De({ color: 7219746, roughness: 0.9 }), 0.06, 1.75, 0.12, -u + 0.1, 1.5, -1.3 - z * 0.05 + (z > 3 ? 2.6 : 0.2));
  (c.box(b.woodDark, 2.6, 0.5, 0.45, 0, 0.25, -2.25),
    c.box(b.gloss, 2, 1.17, 0.06, 0, 1.3, -2.46),
    c.box(b.gloss, 0.5, 0.05, 0.25, 0, 0.53, -2.3),
    c.box(b.gloss, 0.08, 0.2, 0.08, 0, 0.62, -2.42));
  for (let z of [-1.2, 1.2])
    (c.box(b.black, 0.2, 0.34, 0.2, z, 0.67, -2.25), c.cyl(b.steel, 0.05, 0.05, 0.01, z, 0.67, -2.15, 12, Math.PI / 2));
  (c.box(De({ color: 4859426, roughness: 0.95 }), 3.2, 0.012, 2.2, 0, 0.006, -0.1), c.box(b.wood, 1.5, 0.05, 0.75, 0, 0.42, 0.1));
  for (let [z, W] of [
    [-0.68, -0.2],
    [0.68, -0.2],
    [-0.68, 0.4],
    [0.68, 0.4],
  ])
    c.box(b.woodDark, 0.05, 0.4, 0.05, z, 0.2, W);
  (c.cyl(b.brass, 0.012, 0.012, 1.6, 2.1, 0.8, -1.9, 8), c.cyl(b.brass, 0.14, 0.16, 0.02, 2.1, 0.01, -1.9, 18));
  let g = De({ color: 16767392, emissive: 16756832, emissiveIntensity: 1.6, side: N.DoubleSide });
  c.add(g, new N.CylinderGeometry(0.15, 0.25, 0.26, 20, 1, !0), me(2.1, 1.66, -1.9));
  {
    let z = xe(512, 90);
    ((z.g.fillStyle = "#c8321e"), z.g.fillRect(0, 0, 512, 90), (z.g.fillStyle = "#f2ece0"));
    for (let L = 0; L < 512; L += 90) z.g.fillRect(L, 0, 30, 90);
    ((z.g.fillStyle = "#fff"),
      (z.g.font = `52px ${O.deco}`),
      (z.g.textAlign = "center"),
      (z.g.textBaseline = "middle"),
      (z.g.strokeStyle = "#7a140c"),
      (z.g.lineWidth = 6),
      z.g.strokeText("TRIFOUILLY", 256, 46),
      z.g.fillText("TRIFOUILLY", 256, 46));
    let W = new N.Mesh(new N.PlaneGeometry(1.5, 0.26), De({ map: ve(z.c), roughness: 0.9 }));
    (W.position.set(0, 2.2, -2.49), e.add(W));
  }
  c.cyl(De({ color: 9067068, roughness: 0.8 }), 0.17, 0.13, 0.3, -2.2, 0.15, -2.1, 14);
  for (let z = 0; z < 7; z++)
    c.add(
      De({ color: 3107388, roughness: 0.6 }),
      new N.ConeGeometry(0.06, 0.8, 6),
      me(-2.2 + Math.cos(z) * 0.1, 0.72, -2.1 + Math.sin(z) * 0.1, 0, Math.sin(z) * 0.3, Math.cos(z) * 0.3),
    );
  c.build(e);
  let x = [],
    v = new N.BoxGeometry(5.6 / 3, 0.1, 5.4 / 3);
  for (let z = 0; z < 3; z++)
    for (let W = 0; W < 3; W++) {
      let L = new N.Mesh(v, o);
      (L.position.set((z - 1) * (5.6 / 3), p + 0.05, 0.1 + (W - 1) * 1.8),
        (L.userData.p = L.position.clone()),
        (L.userData.r = new N.Vector3($(-3, 3), $(-2, 2), $(-3, 3))),
        e.add(L),
        x.push(L));
    }
  let E = new N.Group();
  (E.position.set(u, 0, -1.65), e.add(E));
  {
    let z = new ae();
    (z.box(b.wood, 0.05, 2.1, 1.1, 0, 1.05, 0.55), z.sph(b.brass, 0.035, -0.06, 1, 1, 12), z.build(E));
  }
  let S = new ae(),
    k = De({ color: 790296, roughness: 1 }),
    B = new N.MeshBasicMaterial({ color: new N.Color(1.6, 1.1, 0.5) });
  for (let [z, W, L] of [
    [-5, 4, 3.4],
    [1, 5, 4],
    [7, 4, 3],
  ])
    (S.box(k, 4, L, W, -13, L / 2, z),
      S.add(k, new N.ConeGeometry(W * 0.74, 1.8, 4), me(-13, L + 0.9, z, Math.PI / 4)),
      S.box(B, 0.05, 0.6, 0.8, -10.98, 1.7, z + 0.6),
      S.box(B, 0.05, 0.6, 0.8, -10.98, 1.7, z - 0.9));
  (S.box(De({ color: 658704, roughness: 1 }), 30, 0.08, 30, -16, -0.1, 0), S.build(e));
  let U = new N.Group();
  (U.position.set(0, 0, 1.45), e.add(U));
  {
    let z = new ae();
    (z.box(h, 2.4, 0.3, 1, 0, 0.2, 0.1),
      z.box(h, 2.4, 0.75, 0.24, 0, 0.72, 0.56),
      z.box(h, 0.24, 0.62, 1, -1.2, 0.34, 0.1),
      z.box(h, 0.24, 0.62, 1, 1.2, 0.34, 0.1));
    for (let re of [-0.73, 0, 0.73]) (z.box(f, 0.7, 0.16, 0.86, re, 0.42, 0.04), z.box(f, 0.7, 0.42, 0.14, re, 0.72, 0.4, 0, -0.12));
    for (let re of [-1, 1]) for (let q of [-0.3, 0.5]) z.cyl(b.woodDark, 0.03, 0.02, 0.06, re, 0.03, q, 8);
    let W = new N.CapsuleGeometry(0.075, 0.62, 4, 12),
      L = new N.CapsuleGeometry(0.05, 0.13, 4, 10);
    for (let re of [-0.17, 0.17]) (z.add(a, W, me(re, 0.63, -0.42, 0, 1.3, 0)), z.add(r, L, me(re, 0.62, -0.87, 0, 0.45, 0)));
    z.build(U);
  }
  let w = [],
    F = (z, W, L, re, q) => {
      let _ = new N.Mesh(z, W);
      return (_.position.set(L, re, q), (_.userData.y = re), (_.userData.p = $(G)), e.add(_), w.push(_), _);
    };
  (F(new N.CylinderGeometry(0.033, 0.033, 0.12, 14), l, -0.42, 0.51, 0),
    F(new N.CylinderGeometry(0.033, 0.033, 0.12, 14), l, -0.28, 0.51, 0.14),
    F(new N.CylinderGeometry(0.033, 0.033, 0.12, 14), l, 0.5, 0.51, -0.12),
    F(
      new N.LatheGeometry(
        [
          [0, 0],
          [0.1, 0.01],
          [0.15, 0.08],
          [0.14, 0.08],
          [0.09, 0.02],
          [0, 0.015],
        ].map((z) => new N.Vector2(...z)),
        18,
      ),
      De({ color: 13221542, roughness: 0.4, side: N.DoubleSide }),
      0.12,
      0.45,
      0.02,
    ),
    F(new N.BoxGeometry(0.05, 0.022, 0.17), b.gloss, 0.5, 0.457, 0.2));
  for (let z = 0; z < 8; z++)
    F(new N.BoxGeometry(0.035, 0.008, 0.03), De({ color: 14725194, roughness: 0.6 }), 0.12 + $(-0.07, 0.07), 0.5, 0.02 + $(-0.07, 0.07));
  let J = Fr(s);
  (J.mesh.position.set(0, 1.3, -2.42), e.add(J.mesh));
  let y = new N.Mesh(
    new N.CylinderGeometry(2.4, 1.5, 40, 36, 1, !0),
    new N.ShaderMaterial({
      transparent: !0,
      depthWrite: !1,
      blending: N.AdditiveBlending,
      side: N.DoubleSide,
      uniforms: { t: { value: 0 }, a: { value: 0 } },
      vertexShader:
        "varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying vec2 vUv;varying vec3 vN,vV;uniform float t,a;void main(){float f=pow(abs(dot(vN,vV)),1.3);float s=.7+.3*sin(vUv.y*90.-t*14.);gl_FragColor=vec4(vec3(.4,2.4,.7),(f*s*.4+.05)*a);}",
    }),
  );
  (y.position.set(0, 20, 1.3), (y.visible = !1), y.layers.set(1), e.add(y));
  let P = Xt(1.5, { lights: 18 });
  (P.position.set(-22, 5.5, -10), (P.visible = !1), e.add(P));
  let I = [
    [1, -0.9],
    [2.15, -1.3],
  ].map(([,], z) => {
    let W = Vt({ outfit: "tux", skin: z ? 9412496 : 11054500 });
    return (W.root.position.set(4.2 + z * 0.9, 0, -1.1), (W.root.rotation.y = -Math.PI / 2), e.add(W.root), W);
  });
  return { g: e, tv: J, door: E, tiles: x, floats: w, sofa: U, beam: y, ufo: P, agents: I };
}
function Ur(s, e) {
  let t = new N.Group();
  ((t.visible = !1), s.scene.add(t));
  let i = new ae(),
    o = De({ color: 862768, roughness: 0.7 }),
    n = De({ color: 1513244, roughness: 0.78 }),
    a = De({ color: 13156520, roughness: 0.7 });
  (i.box(o, 17, 14, 0.3, -12.5, 7, 15.35), i.box(o, 17, 14, 0.3, 12.5, 7, 15.35), i.box(o, 8, 10, 0.3, 0, 9, 15.35));
  for (let g = -20; g <= 20; g += 3) Math.abs(g) > 5 && i.box(b.brass, 0.1, 13.4, 0.14, g, 6.8, 15.52);
  i.box(b.brass, 42, 0.14, 0.18, 0, 13.9, 15.54);
  {
    let g = new N.MeshBasicMaterial({ color: new N.Color(0.9, 0.5, 1.5) });
    for (let x = -19; x <= 19; x += 3) i.box(g, 2, 1.5, 0.05, x, 12, 15.52);
  }
  (i.box(b.stripAccent, 34, 0.05, 0.06, 0, 0.5, 15.54),
    i.box(b.woodDark, 12, 0.8, 4.4, 0, 4.4, 17.5),
    i.box(b.brass, 12.1, 0.08, 4.5, 0, 4, 17.5));
  for (let g of [-5.6, 5.6]) i.cyl(b.brass, 0.1, 0.12, 4, g, 2, 19.3, 16);
  i.box(n, 130, 0.1, 80, 0, -0.05, 55);
  for (let g = -21; g <= 21; g += 3.2) Math.abs(g) > 6 && i.box(a, 0.09, 0.012, 5, g, 0.006, 27);
  i.box(a, 44, 0.012, 0.09, 0, 0.006, 24.5);
  for (let g = -3.2; g <= 3.2; g += 1.6) i.box(De({ color: 9187106, roughness: 0.8 }), 0.7, 0.012, 6.5, g, 0.007, 18.9);
  (i.box(De({ color: 4983836, roughness: 0.9 }), 1.9, 0.82, 0.75, 3.7, 0.41, 21.6),
    i.box(b.brass, 1.94, 0.03, 0.79, 3.7, 0.83, 21.6),
    i.add(b.gloss, new N.BoxGeometry(0.34, 0.2, 0.24), me(3, 0.95, 21.6)),
    i.add(b.brass, new N.TorusGeometry(0.1, 0.022, 8, 20), me(3.45, 0.96, 21.6, 0, 0.4)),
    i.cyl(b.teal, 0.05, 0.08, 0.26, 3.82, 0.98, 21.65, 12),
    i.sph(b.chrome, 0.1, 4.2, 0.95, 21.6, 18),
    i.box(b.cream, 0.28, 0.02, 0.2, 4.45, 0.86, 21.7, 0.3),
    i.cyl(b.steel, 0.02, 0.02, 1.9, 4.75, 0.95, 21.3, 8),
    i.add(b.bulb, new N.SphereGeometry(0.09, 14, 10), me(4.75, 1.95, 21.3)),
    i.build(t));
  let r = (g, x, v, E) => (g.position.set(x, v, E), (g.material.side = N.FrontSide), t.add(g), e.neons.push(g), g);
  (r(Ge("ZONE 67", { width: 19, color: "#ff3d9a", size: 170, intensity: 2.3 }), 0, 8.15, 15.6),
    r(Ge("CASINO DU D\xC9SERT", { width: 8, color: "#ffd28a", font: O.deco, size: 110, intensity: 1.7 }), 0, 4.45, 19.74));
  let l = 92,
    h = new N.InstancedMesh(new N.SphereGeometry(0.05, 8, 6), new N.MeshBasicMaterial({ color: 16777215 }), l),
    f = new N.Object3D(),
    c = new N.Color();
  for (let g = 0; g < l; g++) {
    let x = g / l,
      v = g % 2;
    (f.position.set(-5.9 + ((g >> 1) / (l >> 1)) * 11.8, v ? 4.86 : 4, 19.74),
      f.updateMatrix(),
      h.setMatrixAt(g, f.matrix),
      h.setColorAt(g, c.setRGB(4, 2.6, 1)));
  }
  t.add(h);
  let u = 0;
  e.update.push((g, x) => {
    if (!t.visible || ((u += g), u < 0.09)) return;
    u = 0;
    let v = Math.floor(x * 11);
    for (let E = 0; E < l; E++) h.setColorAt(E, (E + v) % 4 < 2 ? c.setRGB(5, 3, 1.1) : c.setRGB(0.5, 0.25, 0.1));
    h.instanceColor.needsUpdate = !0;
  });
  for (let [g, x, v] of [
    [-11.6, 27, 0.3],
    [-14.8, 27.5, 1],
    [11.2, 27, 2],
  ]) {
    let E = Xt(0.68, { lights: 12 });
    (E.position.set(g, 0.42, x), (E.rotation.y = v), t.add(E));
  }
  let p = Vt({ outfit: "suit", skin: 8299167, hat: "fedora" });
  return (
    p.root.position.set(3.7, 0, 20.95),
    (p.mode = "idle"),
    t.add(p.root),
    e.update.push((g) => {
      t.visible && p.update(g);
    }),
    { g: t, seller: p }
  );
}
function Wr(s, e) {
  let t = new N.Group(),
    i = 6,
    o = 22.9,
    n = 1.15,
    a = 0.82,
    r = 1,
    l = [],
    h = new ae(),
    f = De({ color: 3803672, roughness: 0.95 });
  (h.box(f, a * i + 0.5, 0.7, 0.9, n + (a * (i - 1)) / 2, 0.35, o),
    h.box(b.brass, a * i + 0.54, 0.03, 0.94, n + (a * (i - 1)) / 2, 0.71, o),
    h.box(b.woodDark, a * i + 0.8, 0.12, 1.1, n + (a * (i - 1)) / 2, 0.06, o),
    h.build(t));
  let c = new N.CylinderGeometry(0.26, 0.14, 0.95, 28, 1, !0),
    u = () =>
      new N.ShaderMaterial({
        transparent: !0,
        depthWrite: !1,
        blending: N.AdditiveBlending,
        side: N.DoubleSide,
        uniforms: { c: { value: new N.Color() }, a: { value: 1 } },
        vertexShader:
          "varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }",
        fragmentShader:
          "varying vec2 vUv; varying vec3 vN,vV; uniform vec3 c; uniform float a; void main(){ float f=pow(abs(dot(vN,vV)),1.6); gl_FragColor=vec4(c,f*.13*(1.-vUv.y)*(1.-vUv.y)*a); }",
      });
  for (let g = 0; g < i; g++) {
    let x = n + g * a,
      v = new N.Group();
    (v.position.set(x, 0, o), t.add(v));
    let E = new ae();
    (E.cyl(b.brass, 0.13, 0.18, 0.06, 0, 0.75, 0, 28), E.cyl(b.gloss, 0.1, 0.13, 0.18, 0, 0.87, 0, 28), E.build(v));
    let S = new N.MeshBasicMaterial({ color: 16777215 }),
      k = new N.Mesh(new N.TorusGeometry(0.1, 0.012, 8, 36).rotateX(Math.PI / 2), S);
    ((k.position.y = r - 0.03), v.add(k));
    let B = new N.Mesh(c, u());
    ((B.position.y = r + 0.45), B.layers.set(1), (B.renderOrder = 8), v.add(B));
    let U = new N.Group();
    ((U.position.y = r + 0.42), v.add(U));
    let w = new N.Mesh(new N.SphereGeometry(0.4, 10, 8), new N.MeshBasicMaterial({ visible: !1 }));
    ((w.position.y = r + 0.5), (w.userData.i = g), v.add(w));
    let F = xe(360, 130),
      J = ve(F.c, { aniso: 4 }),
      y = new N.SpriteMaterial({ map: J, transparent: !0, depthTest: !1, fog: !1, toneMapped: !1 }),
      P = new N.Sprite(y);
    (P.scale.set(0.72, 0.26, 1),
      (P.position.y = r + 0.98),
      P.layers.set(1),
      (P.renderOrder = 12),
      v.add(P),
      l.push({ o: v, ring: k, ringM: S, beam: B, carry: U, hit: w, tag: P, tc: F, tt: J, phase: g * 1.3, k: 1, m: null, sold: !1 }));
  }
  let p = {
    g: t,
    slots: l,
    hov: -1,
    centerX: n + (a * (i - 1)) / 2,
    Z: o,
    set(g) {
      g.forEach((x, v) => {
        let E = l[v];
        (E.m && E.carry.remove(E.m),
          (E.sold = !1),
          (E.o.visible = !0),
          (E.m = Ji(x.id)),
          E.m.scale.setScalar(3.1),
          (E.m.position.y = -0.16),
          E.m.traverse((k) => {
            k.isMesh &&
              k.material.emissiveIntensity !== void 0 &&
              ((k.material = k.material.clone()),
              (k.material.emissiveIntensity = Math.max(k.material.emissiveIntensity, 0.32)),
              (k.material.transparent = k.material.opacity < 1));
          }),
          E.carry.add(E.m),
          (E.carry.visible = !0));
        let S = new N.Color(x.kind === "perk" ? 16762995 : 16736192);
        (E.ringM.color.copy(S).multiplyScalar(3), E.beam.material.uniforms.c.value.copy(S), (E.beam.visible = !0), (E.f = x), p.tag(v));
      });
    },
    tag(g, x = !0) {
      let v = l[g],
        E = v.tc.g,
        S = v.f;
      (E.clearRect(0, 0, 360, 130),
        (E.fillStyle = "rgba(5,14,18,.84)"),
        E.beginPath(),
        E.roundRect(4, 4, 352, 122, 14),
        E.fill(),
        (E.strokeStyle = S.kind === "perk" ? "#d9a441" : "#ff5fc0"),
        (E.lineWidth = 3),
        E.stroke(),
        (E.textAlign = "center"),
        (E.textBaseline = "middle"),
        (E.fillStyle = "#ffe3a4"),
        (E.font = `38px ${O.deco}`),
        E.fillText(S.name, 180, 46, 330),
        (E.font = `40px ${O.mono}`),
        (E.fillStyle = v.sold ? "#7fe7d6" : x ? "#ffc873" : "#ff7a5c"),
        E.fillText(v.sold ? "Dans ton sac" : S.cost ? Q(S.cost) : "Gratuit", 180, 96, 330),
        (v.tt.needsUpdate = !0));
    },
    sold(g) {
      let x = l[g];
      ((x.sold = !0), (x.beam.visible = !1), p.tag(g));
      let v = x.carry,
        E = v.position.y;
      ge(
        0.5,
        (S) => {
          ((v.position.y = E + S * 0.9), v.scale.setScalar(1 - S));
        },
        Ie.in,
      ).then(() => {
        ((v.visible = !1), (v.position.y = E), v.scale.setScalar(1));
      });
    },
    update(g, x) {
      for (let v = 0; v < i; v++) {
        let E = l[v],
          S = v === p.hov;
        ((E.k = it(E.k, S ? 1.3 : 1, 10, g)),
          (E.carry.position.y = r + 0.42 + Math.sin(x * 1.5 + E.phase) * 0.035),
          (E.carry.rotation.y += g * (S ? 2 : 0.7)),
          (E.carry.rotation.z = Math.sin(x * 0.8 + E.phase) * 0.08),
          E.m && E.m.scale.setScalar(3.1 * E.k),
          (E.beam.material.uniforms.a.value = S ? 2 : 1),
          (E.ring.rotation.y = x),
          E.m && E.m.userData.spin && (E.m.userData.spin.rotation.z = x * 3),
          E.m && E.m.userData.roll && (E.m.userData.roll.rotation.x = x * 2));
      }
    },
  };
  return p;
}
function aa({ E: s, W: e, audio: t, ui: i, ART: o, flash: n, nudge: a }) {
  let r = (y) => document.getElementById(y),
    l = s.camera,
    h = t.S,
    f = s.fin.uniforms,
    c = jr(o),
    u = Ur(s, e);
  s.scene.add(c.g);
  let p = Wr(s, e);
  (u.g.add(p.g),
    (p.g.visible = !1),
    e.update.push((y, P) => {
      p.g.visible && p.update(y, P);
    }));
  let g = { on: !1, t: 0 },
    x = e.cineA,
    v = e.seatLight,
    E = (y, P, I) => new N.Vector3(y, P, I).add(na);
  e.update.push((y, P) => {
    g.on &&
      ((g.t += y),
      c.tv.draw(y),
      (c.beam.material.uniforms.t.value = P),
      c.agents.forEach((I) => I.update(y)),
      c.ufo.visible && (c.ufo.userData.spin(P), (c.ufo.rotation.y += y * 0.5)),
      (v.intensity = (c.tv.mode === "off" ? 0 : 4) * (0.8 + 0.2 * Math.sin(P * 13) * Math.sin(P * 5.3))),
      g.lift &&
        c.floats.forEach((I) => {
          ((I.position.y = I.userData.y + g.lift * (0.5 + Math.sin(P * 2 + I.userData.p) * 0.22 + (I.userData.p / G) * 0.8)),
            (I.rotation.x += y * I.userData.p * 0.5),
            (I.rotation.z += y));
        }));
  });
  let S = (y, P) => {
      let I = r("sub");
      if (!y) return void (I.hidden = !0);
      ((I.innerHTML = (P ? `<b>${P}</b> ` : "") + "<span></span>"), (I.lastChild.textContent = y), (I.hidden = !1));
    },
    k = (y, P, I) => {
      l.lookAt(E(y, P, I));
    };
  function B() {
    ((c.g.visible = !1),
      (g.on = !1),
      (g.lift = 0),
      u.g.add(c.sofa),
      c.sofa.position.set(-0.6, 0, 31.4),
      c.sofa.rotation.set(0, 0, 0),
      (u.g.visible = !0),
      x.position.set(2, 3.6, 19.5),
      x.color.set(16761466),
      (x.intensity = 90),
      v.position.set(4.6, 2, 22),
      v.color.set(16769712),
      (v.intensity = 5),
      (c.beam.visible = !1),
      (c.ufo.visible = !1),
      S(null),
      i.cineBars(!1));
  }
  async function U() {
    let y = !1,
      P,
      I = new Promise((ce) => (P = ce)),
      z = () => {
        y || ((y = !0), P());
      };
    ((r("skip").hidden = !1), (r("skip").onclick = z), (i.onSkip = z));
    let W = (ce) => Promise.race([we(ce), I]),
      L = (ce, Ye, K) =>
        Promise.race([
          ge(
            ce,
            (fe) => {
              y || Ye(fe);
            },
            K,
          ),
          I,
        ]),
      re = new N.Vector3(0, 1.08, 1.5);
    (t.duck(0),
      t.ambient(0),
      t.tv(0.5),
      (f.fade.value = 1),
      (c.g.visible = !0),
      (c.tv.mode = "match"),
      (g.on = !0),
      (g.lift = 0),
      i.cineBars(!0),
      (l.fov = 56),
      l.updateProjectionMatrix(),
      l.position.copy(E(re.x, re.y, re.z)),
      k(0, 0.72, -2.4),
      x.position.copy(E(2.1, 1.7, -1.7)),
      x.color.set(16756848),
      (x.intensity = 9),
      v.position.copy(E(0, 1.4, -1.5)),
      v.color.set(12376319),
      await (async () => {
        if (
          (await L(1.2, (D) => (f.fade.value = 1 - D)),
          S("Dimanche soir. 89e minute. Ton \xE9quipe n\u2019a pas gagn\xE9 depuis onze ans."),
          await W(3.6),
          y ||
            (h.whistle(),
            t.tv(0.8),
            S("Faute dans la surface ! Penalty pour Trifouilly \xE0 la derni\xE8re seconde !", "Le commentateur"),
            (c.tv.mode = "pen"),
            (c.tv.run = 0),
            await L(3.6, (D) => l.position.copy(E(0, 1.08, et(1.5, 1.25, D)))),
            y) ||
            (S("Tout le stade retient son souffle\u2026 Il s\u2019\xE9lance\u2026", "Le commentateur"),
            t.tv(0.3),
            await L(
              2.4,
              (D) => {
                c.tv.run = D;
              },
              Ie.linear,
            ),
            y) ||
            ((c.tv.mode = "static"),
            t.tv(0),
            h.static(1.4),
            (x.intensity = 2),
            S("Non. Non non non. PAS MAINTENANT !", "Toi"),
            a(0.012),
            await W(1),
            (x.intensity = 9),
            await W(0.12),
            (x.intensity = 1),
            await W(1.1),
            y) ||
            ((c.tv.mode = "zorg"),
            (x.intensity = 4),
            x.color.set(9109402),
            h.voice(7, 0.8),
            S("Bonsoir, terrien. Ici Big Zorg, directeur du Zone 67.", "La t\xE9l\xE9"),
            await W(3.4),
            y) ||
            (h.voice(9, 0.8),
            S("Ton pari de 5 $ sur ce match passe par nos serveurs. F\xE9licitations : ton num\xE9ro est sorti.", "La t\xE9l\xE9"),
            await W(4),
            y) ||
            (h.voice(5, 0.8), S("Ne te l\xE8ve pas. On vient te chercher.", "La t\xE9l\xE9"), await W(2.4), y))
        )
          return;
        ((c.tv.mode = "off"),
          S(null),
          h.rumble(),
          (c.ufo.visible = !0),
          x.color.set(6487962),
          x.position.copy(E(-2.2, 1.6, -0.2)),
          a(0.02));
        let ce = l.quaternion.clone(),
          Ye = (() => {
            let D = l.clone();
            return (D.lookAt(E(-2.8, 1.5, -0.2)), D.quaternion.clone());
          })();
        if (
          (L(
            3.2,
            (D) => {
              ((g.lift = D), (x.intensity = 4 + D * 26), c.ufo.position.set(et(-22, -9, D), 5.5 - D * 2.6, et(-10, -0.3, D)));
            },
            Ie.out,
          ),
          await L(1.6, (D) => l.quaternion.slerpQuaternions(ce, Ye, D), Ie.inOut),
          y || (S("C\u2019est quoi, cette lumi\xE8re ?", "Toi"), await W(1.9), y))
        )
          return;
        (h.boom(), a(0.03), (c.door.rotation.y = 0), L(0.28, (D) => (c.door.rotation.y = D * 1.9), Ie.out));
        let K = (() => {
          let D = l.clone();
          return (D.lookAt(E(2.2, 1.7, -1.1)), D.quaternion.clone());
        })();
        if (
          (await L(0.9, (D) => l.quaternion.slerpQuaternions(Ye, K, D), Ie.inOut),
          y ||
            (c.agents.forEach((D, Le) => {
              ((D.look = l.position),
                (D.walkAmt = 1),
                L(
                  2.1,
                  (qe) => {
                    ((D.root.position.x = et(4.2 + Le * 0.9, 1.25 + Le * 0.5, qe)),
                      (D.root.position.z = et(-1.1, -0.2 - Le * 0.9, qe)),
                      (D.phase = qe * 12));
                  },
                  Ie.linear,
                ));
            }),
            await W(2.1),
            c.agents.forEach((D) => (D.walkAmt = 0)),
            c.agents[0].play("wave", 1.5),
            h.voice(6, 1),
            S("Monsieur a une invitation. Tenue correcte non exig\xE9e.", "L\u2019agent"),
            await W(2.8),
            y))
        )
          return;
        (S(null),
          h.boom(),
          h.beam(),
          a(0.04),
          L(
            1.6,
            (D) =>
              c.tiles.forEach((Le) => {
                let qe = Le.userData;
                (Le.position.set(qe.p.x * (1 + D * 1.4), qe.p.y + D * D * 16, qe.p.z * (1 + D)),
                  Le.rotation.set(qe.r.x * D, qe.r.y * D, qe.r.z * D));
              }),
            Ie.inOut,
          ),
          (c.beam.visible = !0),
          L(1, (D) => (c.beam.material.uniforms.a.value = D)));
        let fe = (() => {
          let D = l.clone();
          return (D.position.copy(E(0, 3, 1.3)), D.lookAt(E(0.3, 0.6, -1.4)), D.quaternion.clone());
        })();
        await W(0.9);
        let ie = c.sofa.position.y,
          $e = l.position.clone();
        (await L(
          3,
          (D) => {
            ((c.sofa.position.y = ie + D * D * 22),
              l.position.set($e.x, $e.y + D * D * 22, $e.z),
              l.quaternion.slerpQuaternions(K, fe, Te(D * 1.6)),
              (f.warp.value = D * 0.8),
              a(0.008),
              (c.sofa.rotation.z = Math.sin(D * 9) * 0.05));
          },
          Ie.linear,
        ),
          !y &&
            (await L(
              0.7,
              (D) => {
                f.flash.value.set(0.75, 1, 0.8, D);
              },
              Ie.linear,
            )));
      })(),
      h.static(0),
      t.tv(0),
      (r("skip").hidden = !0),
      (i.onSkip = null),
      (f.warp.value = 0),
      (f.flash.value.w = 1),
      (f.fade.value = 0),
      (c.tv.mode = "off"),
      c.agents.forEach((ce) => (ce.look = null)),
      B(),
      (l.fov = 60),
      l.updateProjectionMatrix());
    let _ = new N.Vector3(-0.6, 1.08, 31),
      ue = new N.Quaternion();
    (l.position.set(_.x, 7, _.z),
      l.lookAt(0, 9.6, 15),
      ue.copy(l.quaternion),
      (c.sofa.position.y = 6),
      ge(0.9, (ce) => (f.flash.value.w = 1 - ce)),
      t.ambientOut(1),
      y
        ? ((c.sofa.position.y = 0), (l.position.y = 1.08))
        : await ge(
            0.75,
            (ce) => {
              ((c.sofa.position.y = 6 * (1 - ce * ce)), (l.position.y = 1.08 + 5.92 * (1 - ce * ce)));
            },
            Ie.linear,
          ),
      // cinématique passée : on enchaîne directement, sans la chute ni la réplique
      y ||
        (h.boom(),
        a(0.05),
        await ge(0.4, (ce) => {
          l.position.y = 1.08 - Math.sin(ce * Math.PI) * 0.09;
        }),
        S("Nevada, zone interdite. Tu es en chaussettes."),
        await we(2.6)),
      (l.position.y = 1.08),
      S(null));
  }
  async function w(y) {
    ((u.g.visible = !0),
      x.position.set(2, 3.6, 19.5),
      x.color.set(16761466),
      (x.intensity = 90),
      v.position.set(4.6, 2, 22),
      v.color.set(16769712),
      (v.intensity = 5),
      (p.g.visible = !0));
    let P = innerWidth / innerHeight,
      I = Math.max(3.1, 5.6 / (2 * Math.tan((60 * Math.PI) / 360) * P)),
      z = new N.Vector3(p.centerX, 1.34, p.Z);
    (v.position.set(p.centerX, 2.5, p.Z + 1.5), (v.intensity = 14));
    let W = l.position.clone(),
      L = new N.Vector3(p.centerX, 1.72, p.Z + I),
      re = l.quaternion.clone(),
      q = l.clone();
    (q.position.copy(L),
      q.lookAt(z),
      (u.seller.look = L.clone()),
      y
        ? await ge(
            1.4,
            (_) => {
              (l.position.lerpVectors(W, L, _), l.quaternion.slerpQuaternions(re, q.quaternion, _));
            },
            Ie.inOut,
          )
        : (l.position.copy(L), l.quaternion.copy(q.quaternion), (l.fov = 60), l.updateProjectionMatrix()),
      u.seller.play("wave", 1.2),
      h.voice(6, 0.9));
  }
  async function F() {
    ((u.g.visible = !0),
      (p.g.visible = !1),
      (c.sofa.visible = !1),
      x.position.set(2, 3.6, 19.5),
      x.color.set(16761466),
      (x.intensity = 90),
      (v.intensity = 0),
      (f.fade.value = 1),
      (l.fov = 60),
      l.updateProjectionMatrix(),
      l.position.set(0, 1.66, 34),
      l.lookAt(0, 6, 15),
      i.cineBars(!0),
      t.ambientOut(1),
      ge(0.8, (I) => (f.fade.value = 1 - I)),
      S("Vendredi soir. 1 000 \u20AC en poche. Promis, tu ne restes pas longtemps."));
    let y = l.quaternion.clone(),
      P = l.clone();
    (P.position.set(0, 1.66, 22),
      P.lookAt(0, 3, 15),
      ge(
        3.4,
        (I) => {
          ((l.position.z = et(34, 22, I)), l.quaternion.slerpQuaternions(y, P.quaternion, I));
        },
        Ie.linear,
      ),
      await we(3.4),
      S(null),
      i.cineBars(!1),
      (c.sofa.visible = !0));
  }
  async function J() {
    let y = l.position.clone(),
      P = l.quaternion.clone(),
      I = l.clone(),
      z = new N.Vector3(0, 1.66, 16.4);
    (I.position.copy(z),
      I.lookAt(0, 1.7, 8),
      h.step(!0),
      ge(
        1.7,
        (W) => {
          (l.position.lerpVectors(y, z, W), l.quaternion.slerpQuaternions(P, I.quaternion, Te(W * 1.5)));
        },
        Ie.inOut,
      ),
      await we(1.2),
      await ge(0.5, (W) => (f.fade.value = W)),
      (u.g.visible = !1),
      (p.g.visible = !1),
      (x.intensity = 0),
      (v.intensity = 0),
      v.color.set(16773328),
      t.ambientOut(0));
  }
  return { intro: U, toStall: w, enterDoors: J, freeArrive: F, home: c, park: u, arrive: B, vit: p };
}
import * as ke from "three";
var Ae = 7.4,
  je = { x: 17.2, z: -13.6, front: -11.7 },
  Wt = (s) => new ke.MeshStandardMaterial(s);
function Dr() {
  let { c: e, g: t } = xe(1024);
  ((t.fillStyle = "#160a22"), t.fillRect(0, 0, 1024, 1024));
  for (let i = 0; i < 8; i++)
    for (let o = 0; o < 8; o++) {
      let n = (o + 0.5) * 128 + (i % 2) * 64,
        a = (i + 0.5) * 128;
      ((t.strokeStyle = (o + i) % 3 ? "#3a1f52" : "#8a6426"), (t.lineWidth = 3), t.beginPath());
      for (let r = 0; r <= 6; r++) {
        let l = (r / 6) * G;
        t[r ? "lineTo" : "moveTo"](n + Math.cos(l) * 54, a + Math.sin(l) * 54);
      }
      (t.stroke(), (t.fillStyle = (o * i) % 2 ? "#2a1540" : "#4a2a14"), t.beginPath(), t.arc(n, a, 11, 0, G), t.fill());
    }
  return ve(e, { rep: [5, 4], aniso: 8 });
}
function Nr() {
  let { c: t, g: i } = xe(2048, 1536);
  ((i.fillStyle = "#04061a"), i.fillRect(0, 0, 2048, 1536));
  for (let o = 0; o < 1500; o++) {
    i.fillStyle = `rgba(255,${210 + Ke(45)},${200 + Ke(55)},${$(0.2, 1)})`;
    let n = $(0.7, 2.8);
    i.fillRect($(2048), $(1536), n, n);
  }
  ((i.strokeStyle = "rgba(217,164,65,.5)"), (i.lineWidth = 2));
  for (let o = 0; o < 16; o++) {
    let n = $(2048),
      a = $(1536);
    (i.beginPath(), i.moveTo(n, a));
    for (let r = 0; r < 5; r++)
      ((n += $(-130, 130)), (a += $(-130, 130)), i.lineTo(n, a), (i.fillStyle = "#ffe3a4"), i.fillRect(n - 3, a - 3, 6, 6));
    i.stroke();
  }
  return ve(t, { aniso: 4 });
}
function ra(s, e, t) {
  let i = s.scene,
    o = Ae,
    n = 12.6,
    a = new ae(),
    r = 20,
    l = 15;
  ((e.boxes2 = []), (e.circles2 = []));
  let h = (K, fe, ie, $e) => e.boxes2.push([Math.min(K, fe), Math.max(K, fe), Math.min(ie, $e), Math.max(ie, $e)]);
  ((e.addBox2 = h),
    (e.addCircle2 = (K, fe, ie) => e.circles2.push([K, fe, ie])),
    h(-r - 1, r + 1, -l - 1, -l + 0.2),
    h(-r - 1, r + 1, l - 0.2, l + 1),
    h(-r - 1, -r + 0.2, -l, l),
    h(r - 0.2, r + 1, -l, l),
    e.circles2.push([0, 3, 6.7]));
  let f = new ke.Shape();
  (f.moveTo(-r, -l), f.lineTo(r, -l), f.lineTo(r, l), f.lineTo(-r, l), f.closePath());
  let c = new ke.Path();
  (c.absarc(0, -3, 6.2, 0, G, !0), f.holes.push(c));
  let u = new ke.ShapeGeometry(f, 64);
  {
    let K = u.attributes.position,
      fe = u.attributes.uv;
    for (let ie = 0; ie < K.count; ie++) fe.setXY(ie, (K.getX(ie) + r) / (r * 2), (K.getY(ie) + l) / (l * 2));
  }
  let p = Dr(),
    g = new ke.Mesh(
      u.clone().rotateX(-Math.PI / 2),
      Wt({ map: p, roughness: 0.9, emissive: 16777215, emissiveMap: p, emissiveIntensity: 0.95 }),
    );
  ((g.position.y = o), i.add(g));
  let x = new ke.Shape(f.getPoints()),
    v = new ke.Path();
  (v.absarc(0, 3, 6.7, 0, G, !0), x.holes.push(v));
  let E = new ke.ShapeGeometry(x, 64);
  {
    let K = E.attributes.position,
      fe = E.attributes.uv;
    for (let ie = 0; ie < K.count; ie++) fe.setXY(ie, (K.getX(ie) + r) / (r * 2), (K.getY(ie) + l) / (l * 2));
  }
  let S = Nr(),
    k = new ke.Mesh(E.rotateX(Math.PI / 2), new ke.MeshBasicMaterial({ map: S, color: new ke.Color(1.8, 1.8, 2), side: ke.DoubleSide }));
  ((k.position.y = n), i.add(k));
  let B = Wt({ color: 2758464, roughness: 0.5, metalness: 0.15, emissive: 2758464, emissiveIntensity: 0.6 }),
    U = Wt({ color: 4860522, roughness: 0.42, emissive: 4860522, emissiveIntensity: 0.5 }),
    w = n - o,
    F = o + w / 2;
  (a.box(B, 40, w, 0.2, 0, F, l),
    a.box(B, 0.2, w, 30, -r, F, 0),
    a.box(B, 0.2, w, 30, r, F, 0),
    a.box(B, 40, 0.9, 0.2, 0, o + 0.45, -l),
    a.box(B, 40, 0.5, 0.2, 0, n - 0.25, -l));
  for (let K = -20; K <= 20; K += 4) a.box(b.brass, 0.1, w - 1.3, 0.14, K, o + 0.9 + (w - 1.4) / 2, -l);
  for (let K of [-1, 1]) {
    a.box(b.stripAccent, 0.03, 0.03, 29.6, K * (r - 0.12), o + 3.5, 0);
    for (let fe = -12; fe <= 12; fe += 4)
      (a.box(U, 0.04, 2.2, 3.4, K * (r - 0.1), o + 1.9, fe), a.box(b.brass, 0.05, 2.3, 0.04, K * (r - 0.1), o + 1.9, fe + 1.75));
  }
  (a.box(b.stripAccent, 39.4, 0.03, 0.03, 0, o + 3.5, l - 0.12), a.box(b.brass, 39.6, 0.04, 0.06, 0, o + 0.9, -l + 0.12));
  let J = new ke.Mesh(new ke.PlaneGeometry(40, w - 1.4), b.glass);
  (J.position.set(0, o + 0.9 + (w - 1.4) / 2, -l),
    i.add(J),
    a.add(b.brass, new ke.TorusGeometry(6.32, 0.035, 10, 96).rotateX(Math.PI / 2), me(0, o + 1.06, 3)),
    a.add(b.brass, new ke.TorusGeometry(6.32, 0.02, 8, 96).rotateX(Math.PI / 2), me(0, o + 0.12, 3)),
    a.add(b.stripAccent, new ke.TorusGeometry(6.26, 0.016, 8, 96).rotateX(Math.PI / 2), me(0, o + 0.03, 3)));
  for (let K = 0; K < 36; K++) {
    let fe = (K / 36) * G;
    a.cyl(b.brass, 0.012, 0.012, 1.04, Math.cos(fe) * 6.32, o + 0.54, 3 + Math.sin(fe) * 6.32, 8);
  }
  let y = new ke.Mesh(new ke.CylinderGeometry(6.31, 6.31, 0.94, 96, 1, !0), b.glass);
  (y.position.set(0, o + 0.58, 3), i.add(y), a.add(b.woodDark, new ke.CylinderGeometry(6.2, 6.2, 0.45, 96, 1, !0), me(0, o - 0.22, 3)));
  let P = (K, fe, ie) => {
    let $e = me(K, o, fe, ie),
      D = (Le, qe, dt, bt, ht, T, H) => a.add(Le, new ke.BoxGeometry(qe, dt, bt), $e.clone().multiply(me(ht, T, H)));
    (D(b.leather, 2.4, 0.36, 0.9, 0, 0.3, 0),
      D(b.leather, 2.4, 0.74, 0.22, 0, 0.66, -0.36),
      D(b.leather, 0.22, 0.54, 0.9, -1.2, 0.42, 0),
      D(b.leather, 0.22, 0.54, 0.9, 1.2, 0.42, 0),
      D(b.brass, 2.5, 0.04, 0.95, 0, 0.1, 0));
  };
  (P(6.5, 13.7, Math.PI),
    P(11.5, 13.7, Math.PI),
    P(18.8, 11.5, -Math.PI / 2),
    h(5.2, 12.8, 13.2, 15),
    h(18.2, 20, 10.2, 12.8),
    a.cyl(b.topMarble, 0.55, 0.55, 0.05, 9, o + 0.46, 12.1, 32),
    a.cyl(b.brass, 0.05, 0.05, 0.44, 9, o + 0.22, 12.1, 12),
    e.circles2.push([9, 12.1, 0.62]));
  {
    let K = new ke.Shape();
    (K.moveTo(-0.75, -1),
      K.lineTo(0.75, -1),
      K.lineTo(0.75, 0.2),
      K.bezierCurveTo(0.75, 0.9, 0.1, 0.5, 0, 1.1),
      K.bezierCurveTo(-0.3, 1.3, -0.75, 1, -0.75, 0.3),
      K.closePath());
    let fe = new ke.ExtrudeGeometry(K, { depth: 0.22, bevelEnabled: !0, bevelSize: 0.012, bevelThickness: 0.012 }).rotateX(Math.PI / 2);
    (a.add(b.gloss, fe, me(-14, o + 1.02, 10)),
      a.box(b.gloss, 1.5, 0.1, 0.34, -14, o + 0.72, 8.9),
      a.box(Wt({ color: 15525592, roughness: 0.3 }), 1.4, 0.03, 0.18, -14, o + 0.79, 8.84));
    for (let ie = 0; ie < 28; ie++) (ie % 7) % 3 !== 2 && a.box(b.black, 0.026, 0.02, 0.1, -14.66 + ie * 0.05, o + 0.81, 8.8);
    for (let [ie, $e] of [
      [-14.6, 9.2],
      [-13.4, 9.2],
      [-14, 10.8],
    ])
      a.cyl(b.gloss, 0.04, 0.03, 0.72, ie, o + 0.36, $e, 12);
    h(-14.9, -13.1, 8.7, 11.2);
  }
  (a.cyl(b.brass, 0.05, 0.08, 1.1, 8, o + 1.2, -14.3, 14, 0.6),
    a.cyl(b.brass, 0.02, 0.2, 0.03, 8, o + 0.02, -14.6, 16),
    a.cyl(b.brassDark, 0.012, 0.012, 1.1, 8, o + 0.55, -14.6, 8),
    e.circles2.push([8, -14.5, 0.4]));
  let I = Wt({ color: 2054708, roughness: 0.55, side: ke.DoubleSide });
  for (let [K, fe] of [
    [-19, 14],
    [19, 14],
    [-19, -14],
    [2.5, 14],
    [-2.5, 14],
  ]) {
    (a.lathe(
      b.brass,
      [
        [0, 0],
        [0.26, 0],
        [0.34, 0.5],
        [0.3, 0.54],
        [0, 0.54],
      ],
      K,
      o,
      fe,
      20,
    ),
      a.cyl(Wt({ color: 4862754, roughness: 0.9 }), 0.05, 0.08, 1.5, K, o + 1.2, fe, 10));
    for (let ie = 0; ie < 9; ie++) {
      let $e = (ie / 9) * G,
        D = new ke.PlaneGeometry(0.22, 1.1, 1, 4),
        Le = D.attributes.position;
      for (let qe = 0; qe < Le.count; qe++) {
        let dt = (Le.getY(qe) + 0.55) / 1.1;
        (Le.setX(qe, Le.getX(qe) * (1 - dt * 0.8)), Le.setZ(qe, -dt * dt * 0.5));
      }
      (D.translate(0, 0.55, 0), D.computeVertexNormals(), a.add(I, D, me(K, o + 1.92, fe, $e, 1)));
    }
    e.circles2.push([K, fe, 0.45]);
  }
  a.build(i);
  let z = Ge("Salon Orbital", { width: 7, color: "#c88aff", font: O.deco, size: 130, intensity: 1.8 });
  (z.position.set(0, o + 4, l - 0.16), (z.rotation.y = Math.PI), i.add(z), e.neons.push(z));
  let W = Xt(9, { lights: 18 });
  (W.position.set(-30, 46, -150),
    i.add(W),
    e.update.push((K, fe) => {
      ((W.rotation.y = fe * 0.1),
        W.userData.spin(fe),
        (W.position.x = Math.sin(fe * 0.04) * 70),
        (W.position.y = 46 + Math.sin(fe * 0.3) * 3));
    }));
  let L = new ae(),
    re = [],
    q = Wt({ color: 13213776, metalness: 1, roughness: 0.3 });
  for (let K of [0, 1]) {
    let fe = K ? o : 0,
      ie = je.x,
      $e = je.z,
      D = $e + 1.25;
    (L.box(b.woodDark, 0.25, 3, 2.6, ie - 1.5, fe + 1.5, $e - 0.05),
      L.box(b.woodDark, 0.25, 3, 2.6, ie + 1.5, fe + 1.5, $e - 0.05),
      L.box(b.woodDark, 3.2, 0.5, 2.6, ie, fe + 3.2, $e - 0.05),
      L.box(b.wood, 3, 3, 0.1, ie, fe + 1.5, $e - 1.25),
      L.box(b.brass, 3.3, 0.1, 0.1, ie, fe + 2.96, D),
      L.box(b.brass, 0.1, 3, 0.1, ie - 1.42, fe + 1.5, D),
      L.box(b.brass, 0.1, 3, 0.1, ie + 1.42, fe + 1.5, D));
    let Le = [-1, 1].map((bt) => {
      let ht = new ke.Mesh(new ke.BoxGeometry(1.36, 2.9, 0.05), q);
      return (ht.position.set(ie + bt * 0.69, fe + 1.46, D), (ht.userData.s = bt), (ht.userData.x = ie + bt * 0.69), i.add(ht), ht);
    });
    re[K] = Le;
    let qe = K ? h : e.addBox;
    (qe(ie - 1.65, ie - 0.95, $e - 1.4, D + 0.1),
      qe(ie + 0.95, ie + 1.65, $e - 1.4, D + 0.1),
      qe(ie - 1.65, ie + 1.65, $e - 1.5, $e - 1.1));
    let dt = Ge(K ? "Grande salle" : "Salon Orbital", {
      width: 2.4,
      color: K ? "#ffd28a" : "#c88aff",
      font: O.deco,
      size: 100,
      intensity: 1.5,
    });
    (dt.position.set(ie, fe + 3.7, D + 0.02), i.add(dt), e.neons.push(dt));
  }
  (L.build(i),
    (e.lift = {
      doors: re,
      set(K, fe) {
        re[K].forEach((ie) => (ie.position.x = ie.userData.x + ie.userData.s * 1.25 * fe));
      },
      block: null,
    }));
  let _ = new ke.Group(),
    ue = Wt({ color: 7999520, roughness: 0.6 });
  {
    let K = new ae();
    for (let fe of [-1, 1])
      (K.cyl(b.brass, 0.022, 0.03, 1, je.x + fe, 0.5, -11.9, 12),
        K.sph(b.brass, 0.04, je.x + fe, 1.02, -11.9, 12),
        K.cyl(b.brass, 0.14, 0.15, 0.03, je.x + fe, 0.015, -11.9, 18));
    (K.add(
      ue,
      new ke.TubeGeometry(
        new ke.QuadraticBezierCurve3(
          new ke.Vector3(je.x - 1, 0.95, -11.9),
          new ke.Vector3(je.x, 0.62, -11.9),
          new ke.Vector3(je.x + 1, 0.95, -11.9),
        ),
        16,
        0.02,
        8,
      ),
    ),
      K.build(_));
  }
  (i.add(_), (e.liftRope = _));
  let ce = e.zoneLights.map((K) => K.position.clone()),
    Ye = e.tableLight.position.clone();
  ((e.setLevel = (K) => {
    ((e.level = K),
      (s.mirrorOff = !!K),
      e.lift.set(0, 0),
      e.lift.set(1, 0),
      K
        ? (e.zoneLights[0].position.set(-13, o + 3.9, -2),
          e.zoneLights[1].position.set(14, o + 3.9, 2),
          e.tableLight.position.set(-3, o + 4, 11),
          e.cineA.position.set(0, o + 4, -10),
          e.cineA.color.set(13142783),
          (e.cineA.intensity = 130),
          e.seatLight.color.set(16773328))
        : (e.zoneLights.forEach((fe, ie) => fe.position.copy(ce[ie])), e.tableLight.position.copy(Ye), (e.cineA.intensity = 0)));
  }),
    e.setLevel(0));
}
import * as Ne from "three";
var Bo = [
    [-2, 8],
    [-8, 6.4],
    [-9.8, 0],
    [-9.6, -9.6],
    [-3, -10.6],
    [4, -10.6],
    [9.6, -9],
    [9.8, 0],
    [9.5, 8.6],
    [3, 10],
  ],
  _r = [
    [-8, 3],
    [-5.6, 10.6],
    [5.6, 10.6],
    [8, 3],
    [5.6, -4.6],
    [-5.6, -4.6],
  ],
  zc = new Ne.Vector3();
function la({ E: s, W: e, crowd: t, audio: i, run: o, fx: n, ui: a, cam: r }) {
  let l = i.S,
    h = [],
    f = { waitress: null, given: -1, guards: [] },
    c = t.walker({ outfit: "gown", skin: 9412496 }, Bo, 2);
  ((c.tray = !0), (f.waitress = c), (c.speed = 1.25));
  {
    let w = new ae();
    (w.cyl(b.chrome, 0.2, 0.2, 0.012, 0, 0, 0, 24),
      w.cyl(b.teal, 0.03, 0.022, 0.12, 0.07, 0.065, 0.03, 10),
      w.cyl(b.coral, 0.03, 0.022, 0.12, -0.08, 0.065, -0.02, 10));
    let F = new Ne.Group();
    (w.build(F), F.position.set(0, -0.08, 0.1), c.aR.hd.add(F));
  }
  ([
    [0, 0],
    [3, 3],
    [6, 4],
  ].forEach(([w, F], J) => {
    let y = t.walker({ outfit: "tux", skin: 9412496, hat: "fedora", scale: 1.1 }, [...Bo].reverse(), w);
    ((y.speed = 0.85), (y.from = F), f.guards.push(y));
  }),
    [0, 2, 4].forEach((w, F) => {
      let J = t.walker({ outfit: We(["gown", "velvet", "gold"]), skin: Bs[F], hat: F === 1 ? "fez" : null }, _r, w, Ae);
      J.speed = 0.7;
    }),
    (t.add({ outfit: "tux", skin: 8299167 }, [-14, Ae, 8.25], 0, "idle").pianist = !0));
  for (let [w, F, J] of [
    [-5, 10.2, 2.3],
    [6, -4.4, 0.6],
    [-7, 0.2, 1.3],
  ])
    t.add({ outfit: We(["suit", "gown", "gold"]), skin: We(Bs) }, [w, Ae, F], J + Math.PI, "idle");
  let u = new Ne.Group();
  {
    let w = new ae();
    (w.cyl(b.steel, 0.3, 0.34, 0.18, 0, 0.14, 0, 28),
      w.cyl(b.black, 0.34, 0.34, 0.05, 0, 0.03, 0, 28),
      w.cyl(b.chrome, 0.16, 0.2, 0.22, 0, 0.32, 0, 20),
      w.build(u));
    let F = new Ne.Mesh(new Ne.SphereGeometry(0.05, 10, 8), new Ne.MeshBasicMaterial({ color: new Ne.Color(0.5, 5, 2) }));
    ((F.position.y = 0.46), u.add(F), (u.userData.led = F));
    let J = new Ne.Mesh(new Ne.BoxGeometry(0.6, 0.02, 0.06), b.brass);
    (J.position.set(0, 0.03, 0.34),
      u.add(J),
      (u.userData.br = J),
      (u.userData.i = 0),
      u.position.set(-9.6, 0, 8),
      s.scene.add(u),
      e.circles.push((u.userData.c = [-9.6, 8, 0.4])));
  }
  let p = () => {
      let w = xe(420, 110),
        F = ve(w.c, { aniso: 2 }),
        J = new Ne.SpriteMaterial({ map: F, transparent: !0, depthTest: !1, fog: !1, toneMapped: !1 }),
        y = new Ne.Sprite(J);
      return (
        (y.visible = !1),
        y.scale.set(2.1, 0.55, 1),
        y.layers.set(1),
        (y.renderOrder = 19),
        s.scene.add(y),
        { c: w, t: F, m: J, s: y, life: 0 }
      );
    },
    g = [p(), p(), p()],
    x = new Ne.Mesh(new Ne.CylinderGeometry(0.2, 1.2, 6, 24, 1, !0), e.beamMat.clone());
  ((x.visible = !1), x.layers.set(1), s.scene.add(x), (x.material.uniforms.c.value = new Ne.Color(1, 0.7, 0.2)));
  let v = 0;
  function E(w, F, J, y) {
    let P = g.find((z) => z.life <= 0) || g[0],
      I = P.c.g;
    (I.clearRect(0, 0, 420, 110),
      (I.font = `62px ${O.deco}`),
      (I.textAlign = "center"),
      (I.textBaseline = "middle"),
      (I.strokeStyle = "rgba(0,0,0,.8)"),
      (I.lineWidth = 8),
      I.strokeText(y, 210, 56),
      (I.fillStyle = "#ffd06a"),
      I.fillText(y, 210, 56),
      (P.t.needsUpdate = !0),
      P.s.position.set(w, F, J),
      (P.s.visible = !0),
      (P.life = 2.6),
      (P.m.opacity = 1));
  }
  f.npcWin = () => {
    let w = e.slotSeats || [];
    if (!w.length) return;
    let F = We(w),
      J = e.level || 0,
      y = new Ne.Vector3(F[0] - 0.4, 1.1, F[1]),
      P = Math.hypot(r.position.x - y.x, r.position.z - y.z),
      I = S();
    (n.coins.burst(y, 26, 0.8, 2.4),
      E(y.x, 2.7, y.z, "+ " + I),
      x.position.set(y.x, 3, y.z),
      (x.visible = !0),
      (v = 2.6),
      t.cheer(y, 8),
      !J && P < 26 && (l.coins(Math.round(10 - P / 3) | 0 || 2), P < 12 && l.pickup()));
  };
  let S = () => Q(Math.round((o.quota * $(0.3, 2.2)) / 10) * 10),
    k = 0;
  f.alarm = () => {
    (l.alarm(),
      f.guards.forEach((w) => {
        ((w.pause = 3), (w.forceLook = r.position));
      }),
      setTimeout(() => f.guards.forEach((w) => (w.forceLook = null)), 4e3));
  };
  let B = 9,
    U = 0;
  return (
    (f.setNight = (w) => {
      (f.guards.forEach((F) => (F.off = w < F.from)), (f.given = -1), (B = 7));
    }),
    (f.nearDrink = () => {
      let w = f.waitress.root.position;
      return f.given !== o.night ? [w.x, w.z] : null;
    }),
    (f.update = (w, F, J) => {
      (g.forEach((y) => {
        y.life > 0 && ((y.life -= w), (y.s.position.y += w * 0.5), (y.m.opacity = Te(y.life)), y.life <= 0 && (y.s.visible = !1));
      }),
        v > 0 && ((v -= w), (x.material.uniforms.t.value = F), (x.material.uniforms.a.value = Te(v)), v <= 0 && (x.visible = !1)),
        (u.userData.br.rotation.y = F * 12),
        u.userData.led.material.color.setRGB(Math.sin(F * 5) > 0 ? 0.5 : 4, 4, 1));
      {
        let y = Bo[u.userData.i],
          P = y[0] - u.position.x,
          I = y[1] - u.position.z,
          z = Math.hypot(P, I);
        z < 0.3
          ? (u.userData.i = (u.userData.i + 1) % Bo.length)
          : ((u.position.x += (P / z) * w * 0.55),
            (u.position.z += (I / z) * w * 0.55),
            (u.rotation.y = Math.atan2(P, I)),
            (u.userData.c[0] = u.position.x),
            (u.userData.c[1] = u.position.z));
      }
      J &&
        ((B -= w),
        B <= 0 &&
          ((B = $(12, 24) * (o.night > 2 ? 0.75 : 1)),
          o.night >= 4 && Math.random() < 0.3
            ? ((k = 3),
              l.lever(),
              e.zoneLights.forEach((y) => {
                ((y.userData.i = y.userData.i ?? y.intensity), (y.intensity = y.userData.i * 0.2));
              }),
              e.neons.forEach((y) => {
                Math.random() < 0.5 && (y.userData.force = 0.15);
              }),
              a.toast("Surtension : les lumi\xE8res vacillent", "hot"))
            : f.npcWin()),
        k > 0 &&
          ((k -= w),
          k <= 0 &&
            (e.zoneLights.forEach((y) => {
              y.userData.i !== void 0 && (y.intensity = y.userData.i);
            }),
            e.neons.forEach((y) => (y.userData.force = void 0)))));
    }),
    f
  );
}
import * as mt from "three";
var Dt = -12,
  gs = -8,
  en = [
    ["p", "Joueur", "1:1", "#5ab0ff"],
    ["b", "Banque", "0,95:1", "#ff7a5c"],
    ["t", "\xC9galit\xE9", "8:1", "#7dff6a"],
    ["pp", "Paire J.", "11:1", "#ffd28a"],
    ["bp", "Paire B.", "11:1", "#ffd28a"],
  ],
  Go = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "baccarat",
        name: "Baccarat",
        short: "Baccarat",
        level: 1,
        pad: [Dt, -5.4],
        ry: 0,
        view: { pos: [Dt, Ae + 2, -5], look: [Dt, Ae + 0.86, gs] },
      }),
        (this.state = "bet"),
        (this.bets = {}),
        (this.cards = []),
        (this.shoe = zt(8)));
    }
    build() {
      let e = this.root;
      e.position.set(Dt, Ae, gs);
      let t = new ae(),
        { c: i, g: o } = xe(1536, 900);
      ((o.fillStyle = "#23104a"),
        o.fillRect(0, 0, 1536, 900),
        (o.textAlign = "center"),
        (o.textBaseline = "middle"),
        (o.strokeStyle = "#d9a441"),
        (o.lineWidth = 5),
        (o.fillStyle = "#ffe3a4"),
        (o.font = `70px ${O.deco}`),
        o.fillText("JOUEUR", 400, 90),
        o.fillText("BANQUE", 1136, 90),
        o.strokeRect(120, 150, 560, 340),
        o.strokeRect(856, 150, 560, 340),
        (o.font = `52px ${O.body}`),
        o.fillText("BANQUE PAIE 0,95 \xB7 \xC9GALIT\xC9 PAIE 8 CONTRE 1", 768, 590),
        (o.font = `38px ${O.body}`),
        (o.fillStyle = "#c9b8e8"),
        o.fillText("8 jeux \xB7 tirage de la troisi\xE8me carte selon le r\xE8glement", 768, 660));
      let n = new mt.Mesh(
        new mt.PlaneGeometry(3, 1.76).rotateX(-Math.PI / 2),
        new mt.MeshStandardMaterial({ map: ve(i, { aniso: 12 }), roughness: 0.9 }),
      );
      ((n.position.y = 0.862),
        e.add(n),
        t.box(b.woodDark, 3.2, 0.82, 1.95, 0, 0.42, 0),
        t.add(b.leather, new mt.BoxGeometry(3.3, 0.06, 0.12), me(0, 0.86, 1)),
        t.add(b.leather, new mt.BoxGeometry(3.3, 0.06, 0.12), me(0, 0.86, -1)),
        t.add(b.leather, new mt.BoxGeometry(0.12, 0.06, 2.1), me(1.62, 0.86, 0)),
        t.add(b.leather, new mt.BoxGeometry(0.12, 0.06, 2.1), me(-1.62, 0.86, 0)),
        t.box(b.gloss, 0.2, 0.12, 0.36, 1.25, 0.92, -0.6, -0.4),
        t.build(e, { cast: !0 }),
        this.ctx.W.addBox2(Dt - 1.7, Dt + 1.7, gs - 1.1, gs + 1.1),
        this.ctx.W.stools(e, [
          [-1, 1.45],
          [1, 1.45],
          [0, 1.55],
        ]),
        (this.dealer = this.ctx.crowd.add({ outfit: "tux", skin: 10525352 }, [Dt, Ae, gs - 1.35], 0, "deal")),
        (this.dealer.alwaysLook = !0),
        (this.ctx.crowd.add({ outfit: "gown", skin: 8299167 }, [Dt + 2.2, Ae, gs - 0.3], -Math.PI / 2, "idle").alwaysLook = !0));
      let a = Ge("Baccarat", { width: 2.2, color: "#c88aff", font: O.deco, size: 110 });
      (a.position.set(0, 3.3, -1.6), e.add(a), this.ctx.W.neons.push(a), (this.shoePos = new mt.Vector3(1.2, 0.98, -0.55)));
    }
    busy() {
      return this.state !== "bet" && Object.keys(this.bets).length > 0;
    }
    enter() {
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl("Jeton")}<div class="wbets">${en.map((e) => `<button class="wb" data-k="${e[0]}" style="--c:${e[3]}"><b>${e[1]}</b><small id="ba-${e[0]}">${e[2]}</small></button>`).join("")}</div><button class="ghost" id="ba-clear" disabled>Reprendre</button><button class="big" id="ba-go" disabled>Distribuer <kbd>Espace</kbd></button></div>`,
      ),
        document.querySelectorAll(".wb").forEach((e) => (e.onclick = () => this.place(e.dataset.k))),
        (document.getElementById("ba-go").onclick = () => this.deal()),
        (document.getElementById("ba-clear").onclick = () => this.clear()),
        this.ui.hint("Mise sur Joueur, Banque ou \xC9galit\xE9. Le plus proche de 9 gagne."),
        this.say(this.dealer, "Les cartes parlent seules ici."),
        this.refresh());
    }
    leave() {
      this.state === "bet" && this.clear();
    }
    key(e) {
      e === "Space" && this.deal();
    }
    place(e) {
      if (this.state !== "bet") return;
      let t = this.R.placeBet(this.ui.bet);
      t &&
        ((this.bets[e] = (this.bets[e] || 0) + t),
        this.S.chip(),
        this.refresh(),
        this.cast({ a: "bet", l: en.find((i) => i[0] === e)[1], name: this.R.myName }));
    }
    clear() {
      if (this.state === "bet") {
        for (let e in this.bets) this.R.refund(this.bets[e]);
        ((this.bets = {}), this.refresh());
      }
    }
    refresh() {
      let e = 0;
      en.forEach((o) => {
        let n = document.getElementById("ba-" + o[0]),
          a = this.bets[o[0]] || 0;
        ((e += a), n && ((n.textContent = a ? Q(a) : o[2]), n.parentNode.classList.toggle("on", a > 0)));
      });
      let t = document.getElementById("ba-go"),
        i = document.getElementById("ba-clear");
      (t && (t.disabled = !e || this.state !== "bet"), i && (i.disabled = !e || this.state !== "bet"));
    }
    draw() {
      return (this.shoe.length < 30 && (this.shoe = zt(8)), Ui(() => this.shoe.pop()));
    }
    deal() {
      if (!(this.state !== "bet" || !Object.keys(this.bets).length)) {
        if (this.online) {
          this.cast({ a: "call" });
          return;
        }
        this.run(this.draw());
      }
    }
    hostGo() {
      this.hostCast({ a: "go", res: this.draw() });
    }
    onNet(e) {
      if (e.a === "cd") return this.onCd(e);
      if (e.a === "go") return this.run(e.res);
      e.a === "bet" && this.active && this.ui.toast(`${e.name} mise sur ${e.l}`);
    }
    async run(e) {
      if (this.state !== "bet") return;
      ((this.state = "deal"),
        this.active && this.ui.setBusy(!0),
        this.refresh(),
        this.cards.forEach((a) => this.root.remove(a)),
        (this.cards = []));
      let t = { p: 0, b: 0 };
      this.ctx.run.fx.xray > 0 &&
        this.active &&
        this.ui.toast(`Rayons X : ${e.win === "p" ? "le Joueur" : e.win === "b" ? "la Banque" : "\xE9galit\xE9"} va l\u2019emporter`);
      for (let [a, r] of e.seq) {
        let l = bs(r, 2.1);
        (l.position.copy(this.shoePos),
          l.rotation.set(0, 0, Math.PI),
          this.root.add(l),
          this.cards.push(l),
          this.active && this.S.card(),
          this.dealer.play("deal", 0.4));
        let h = t[a]++,
          f = (a === "p" ? -0.75 : 0.72) + (h - 1) * 0.24;
        (await Mt(l, new mt.Vector3(f, 0.87, -0.37), 0.34, { arc: 0.1, rotTo: new mt.Vector3(0, 0, 0) }), await we(0.22));
      }
      await we(0.4);
      let i = Object.values(this.bets).reduce((a, r) => a + r, 0),
        o = 0;
      for (let a in this.bets) o += this.bets[a] * Wi(a, e);
      let n =
        e.win === "t"
          ? `\xC9galit\xE9 ${e.ps} partout`
          : `${e.win === "p" ? "Joueur" : "Banque"} gagne ${Math.max(e.ps, e.bs)} \xE0 ${Math.min(e.ps, e.bs)}`;
      if ((this.active && this.say(this.dealer, n), i))
        if (o > i) {
          let a = this.R.payWin(i, o);
          this.R.announce(n, a, o >= i * 6);
        } else o === i ? (this.R.refund(o), this.ui.toast("Mise rendue")) : (o && this.R.refund(o), this.R.lost());
      (await we(1.5),
        this.cards.forEach((a) => this.root.remove(a)),
        (this.cards = []),
        (this.bets = {}),
        (this.state = "bet"),
        this.active && this.ui.setBusy(!1),
        this.refresh());
    }
  };
import "three";
var Lo = 1600,
  Ws = 960,
  ca = 40,
  ha = 90,
  Ds = 92,
  Ns = 82,
  qo = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "keno",
        name: "Keno",
        short: "Keno",
        level: 1,
        pad: [-14.6, 5],
        ry: Math.PI / 2,
        view: { pos: [-14, Ae + 2, 5], look: [-19.7, Ae + 2.6, 5] },
      }),
        (this.sel = new Set()),
        (this.drawn = []),
        (this.state = "bet"));
    }
    build() {
      let e = (this.scr = rt(7, 4.2, Lo, Ws, 1.4));
      (e.mesh.position.set(-19.76, Ae + 2.6, 5), (e.mesh.rotation.y = Math.PI / 2), this.root.add(e.mesh), (this.clickables = [e.mesh]));
      let t = new ae();
      (t.box(b.brass, 0.1, 4.4, 7.2, -19.86, Ae + 2.6, 5),
        t.box(b.gloss, 0.6, 0.9, 1.4, -14.2, Ae + 0.45, 5),
        t.box(b.topMarble, 0.68, 0.03, 1.48, -14.2, Ae + 0.91, 5),
        t.build(this.root),
        this.ctx.W.addBox2(-14.6, -13.8, 4.2, 5.8),
        this.ctx.W.addBox2(-20, -19.5, 1.3, 8.7));
      let i = Ge("Keno", { width: 1.8, color: "#7fe7d6", font: O.deco, size: 110 });
      (i.position.set(-19.7, Ae + 4.9, 5), (i.rotation.y = Math.PI / 2), this.root.add(i), this.ctx.W.neons.push(i), this.render());
    }
    busy() {
      return !!this.myBet;
    }
    cell(e) {
      let t = e - 1;
      return [ca + (t % 10) * Ds, ha + Math.floor(t / 10) * Ns];
    }
    render(e) {
      let { g: t, t: i } = this.scr;
      ((t.fillStyle = "#0a0a2a"),
        t.fillRect(0, 0, Lo, Ws),
        (t.textBaseline = "middle"),
        (t.textAlign = "center"),
        (t.fillStyle = "#ffe3a4"),
        (t.font = `50px ${O.deco}`),
        t.fillText("KENO \xB7 20 boules sur 80", 490, 46));
      let o = this.drawn.filter((h) => this.sel.has(h)).length;
      for (let h = 1; h <= 80; h++) {
        let [f, c] = this.cell(h),
          u = this.sel.has(h),
          p = this.drawn.includes(h);
        ((t.fillStyle = p && u ? "#2ee84a" : p ? "#d9a441" : u ? "#c8321e" : "#16204a"),
          t.fillRect(f + 3, c + 3, Ds - 6, Ns - 6),
          (t.strokeStyle = "rgba(217,164,65,.4)"),
          (t.lineWidth = 2),
          t.strokeRect(f + 3, c + 3, Ds - 6, Ns - 6),
          (t.fillStyle = p || u ? "#0a0a2a" : "#c9d8f0"),
          u && !p && (t.fillStyle = "#fff"),
          (t.font = `bold 40px ${O.body}`),
          t.fillText(h, f + Ds / 2, c + Ns / 2 + 2));
      }
      let n = this.sel.size,
        a = ko[n] || {},
        r = 1e3;
      ((t.textAlign = "left"),
        (t.fillStyle = "#ffe3a4"),
        (t.font = `44px ${O.deco}`),
        t.fillText(n ? `${n} num\xE9ro${n > 1 ? "s" : ""} choisi${n > 1 ? "s" : ""}` : "Choisis 1 \xE0 8 num\xE9ros", r, 130),
        (t.font = `40px ${O.mono}`));
      let l = 210;
      for (let [h, f] of Object.entries(a))
        ((t.fillStyle = o === +h && this.drawn.length === 20 ? "#7dff6a" : "#c9d8f0"),
          t.fillText(`${h} trouv\xE9${+h > 1 ? "s" : ""}`, r, l),
          (t.textAlign = "right"),
          t.fillText("\xD7" + f, Lo - 60, l),
          (t.textAlign = "left"),
          (l += 52));
      ((t.fillStyle = "#7fe7d6"),
        (t.font = `44px ${O.mono}`),
        t.fillText(`Tir\xE9es ${this.drawn.length}/20 \xB7 Trouv\xE9s ${o}`, r, Ws - 170),
        e && ((t.fillStyle = "#ffd06a"), (t.font = `52px ${O.deco}`), t.fillText(e, r, Ws - 90)),
        (i.needsUpdate = !0));
    }
    enter() {
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl()}<button class="ghost" id="k-rnd">Num\xE9ros au hasard</button><button class="ghost" id="k-clr">Effacer</button><button class="big" id="k-go">Lancer le tirage <kbd>Espace</kbd></button></div>`,
      ),
        (document.getElementById("k-rnd").onclick = () => this.quick()),
        (document.getElementById("k-clr").onclick = () => {
          this.state === "bet" && (this.sel.clear(), (this.drawn = []), this.render());
        }),
        (document.getElementById("k-go").onclick = () => this.go()),
        this.ui.hint("Clique sur 1 \xE0 8 num\xE9ros au tableau. Vingt boules sont tir\xE9es."),
        this.render());
    }
    key(e) {
      e === "Space" && this.go();
    }
    quick() {
      if (this.state === "bet") {
        for (this.sel.clear(), this.drawn = []; this.sel.size < 6; ) this.sel.add(1 + Ke(80));
        (this.S.click(), this.render());
      }
    }
    click(e, t) {
      if (this.state !== "bet") return;
      this.drawn.length && (this.drawn = []);
      let i = t.uv.x * Lo,
        o = (1 - t.uv.y) * Ws,
        n = Math.floor((i - ca) / Ds),
        a = Math.floor((o - ha) / Ns);
      if (n < 0 || n > 9 || a < 0 || a > 7) return;
      let r = a * 10 + n + 1;
      (this.sel.has(r) ? this.sel.delete(r) : this.sel.size < 8 && this.sel.add(r), this.S.click(), this.render());
    }
    async go() {
      if (this.state !== "bet") return;
      if (!this.sel.size) return this.ui.toast("Choisis d\u2019abord des num\xE9ros");
      if (this.myBet) return;
      let e = this.R.placeBet(this.ui.bet);
      if (e) {
        if (((this.myBet = e), this.S.chips(), this.ui.setBusy(!0), this.online)) {
          (this.cast({ a: "call" }), this.render("Mise pos\xE9e"));
          return;
        }
        this.run(So());
      }
    }
    hostGo() {
      this.hostCast({ a: "go", d: So() });
    }
    onNet(e) {
      if (e.a === "cd") return this.onCd(e);
      if (e.a === "go") return this.run(e.d);
    }
    async run(e) {
      if (this.state !== "bet") return;
      let t = this.myBet;
      ((this.state = "draw"), (this.drawn = []));
      for (let n of e)
        (this.drawn.push(n),
          this.active && (this.sel.has(n) ? this.S.gem() : this.S.peg(this.drawn.length % 12)),
          this.render(),
          await we(0.16));
      let i = this.drawn.filter((n) => this.sel.has(n)).length,
        o = (t && (ko[this.sel.size] || {})[i]) || 0;
      if ((this.render(t ? (o ? `Gagn\xE9 \xD7${o}` : "Rien cette fois") : "Tirage termin\xE9"), t))
        if (o) {
          let n = this.R.payWin(t, t * o);
          this.R.announce(`Keno : ${i} trouv\xE9s`, n, o >= 15);
        } else this.R.lost();
      ((this.myBet = 0), await we(1), (this.state = "bet"), this.active && this.ui.setBusy(!1));
    }
  };
import * as xs from "three";
var _s = 1200,
  Oo = 760,
  ys = 208,
  St = 186,
  ua = 80,
  Xo = 92,
  tn = { A: "#ff6a50", K: "#62c8ff", Q: "#ffd06a", J: "#7dff6a", M: "#e8573f", E: "#ffe680", S: "#c88aff", W: "#7dff6a", P: "#ff4fa0" };
function Zr(s, e, t, i, o = 1) {
  if ((s.save(), s.translate(t, i), s.scale(o, o), (s.textAlign = "center"), (s.textBaseline = "middle"), "AKQJ".includes(e)))
    ((s.font = `110px ${O.deco}`), (s.fillStyle = tn[e]), (s.shadowColor = tn[e]), (s.shadowBlur = 18), s.fillText(e, 0, 6));
  else if (e === "M") {
    let n = s.createRadialGradient(-20, -24, 6, 0, 0, 62);
    (n.addColorStop(0, "#ffb08a"),
      n.addColorStop(1, "#8a2a14"),
      (s.fillStyle = n),
      s.beginPath(),
      s.arc(0, 0, 58, 0, G),
      s.fill(),
      (s.fillStyle = "rgba(60,10,5,.4)"),
      s.beginPath(),
      s.ellipse(-12, 16, 24, 10, 0.3, 0, G),
      s.fill());
  } else if (e === "E") {
    ((s.fillStyle = "#ffe680"), (s.shadowColor = "#ffc040"), (s.shadowBlur = 24), s.beginPath());
    for (let n = 0; n < 10; n++) {
      let a = (n / 10) * G - Math.PI / 2,
        r = n % 2 ? 26 : 62;
      s[n ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    (s.closePath(), s.fill());
  } else if (e === "S") {
    let n = s.createRadialGradient(-14, -18, 4, 0, 0, 46);
    (n.addColorStop(0, "#f4e2ff"),
      n.addColorStop(1, "#6a3aa8"),
      (s.fillStyle = n),
      s.beginPath(),
      s.arc(0, 0, 44, 0, G),
      s.fill(),
      (s.strokeStyle = "#ffd28a"),
      (s.lineWidth = 8),
      s.beginPath(),
      s.ellipse(0, 0, 80, 20, -0.3, 0, G),
      s.stroke());
  } else if (e === "W") (Is(s, 0, 8, 1.1), (s.font = `30px ${O.body}`), (s.fillStyle = "#fff"), s.fillText("JOKER", 0, 66));
  else {
    let n = s.createRadialGradient(-10, -14, 4, 0, 0, 54);
    (n.addColorStop(0, "#ffd0e8"),
      n.addColorStop(1, "#a01868"),
      (s.fillStyle = n),
      s.beginPath(),
      s.arc(0, -4, 50, 0, G),
      s.fill(),
      (s.font = `26px ${O.body}`),
      (s.fillStyle = "#fff"),
      s.fillText("BONUS", 0, -4));
  }
  s.restore();
}
var Vo = class extends Ze {
  constructor(e) {
    (super(e, {
      id: "mega",
      name: "M\xE9ga Galaxie",
      short: "M\xE9ga Galaxie",
      level: 1,
      pad: [16.9, 3],
      ry: -Math.PI / 2,
      view: { pos: [16, Ae + 1.8, 3], look: [19, Ae + 1.7, 3] },
    }),
      (this.state = "idle"),
      (this.grid = Co().g),
      (this.off = [0, 0, 0, 0, 0]),
      (this.free = 0),
      (this.wins = []),
      (this.mult = 1),
      (this.fsWin = 0));
  }
  build() {
    let e = this.root;
    (e.position.set(19.1, Ae, 3), (e.rotation.y = -Math.PI / 2));
    let t = new ae(),
      i = new xs.Shape();
    (i.moveTo(-0.45, 0),
      i.lineTo(0.42, 0),
      i.lineTo(0.42, 0.9),
      i.lineTo(0.56, 0.98),
      i.lineTo(0.56, 1.03),
      i.lineTo(0.26, 1.1),
      i.lineTo(0.14, 2.28),
      i.quadraticCurveTo(0.08, 2.5, -0.1, 2.54),
      i.lineTo(-0.45, 2.54),
      i.closePath());
    let o = new xs.ExtrudeGeometry(i, { depth: 1.7, bevelEnabled: !0, bevelSize: 0.02, bevelThickness: 0.02 })
      .translate(0, 0, -0.85)
      .rotateY(-Math.PI / 2);
    (t.add(b.teal, o), t.box(b.chrome, 1.76, 0.04, 0.6, 0, 1.03, 0.28));
    for (let r of [-1.9, 1.9]) t.add(b.coral, o, me(r, 0, 0));
    t.build(e, { cast: !0 });
    let n = (this.scr = rt(1.56, 0.99, _s, Oo, 1.4));
    (n.mesh.position.set(0, 1.72, 0.235), (n.mesh.rotation.x = -0.1), e.add(n.mesh));
    for (let r of [-1.9, 1.9]) {
      let l = rt(1.56, 0.99, 256, 164, 1.2);
      ((l.g.fillStyle = "#0a0a2a"),
        l.g.fillRect(0, 0, 256, 164),
        (l.g.font = `36px ${O.deco}`),
        (l.g.fillStyle = "#c88aff"),
        (l.g.textAlign = "center"),
        l.g.fillText("M\xE9ga", 128, 70),
        l.g.fillText("Galaxie", 128, 112),
        (l.t.needsUpdate = !0),
        l.mesh.position.set(r, 1.72, 0.235),
        (l.mesh.rotation.x = -0.1),
        e.add(l.mesh));
    }
    let a = Ge("M\xE9ga Galaxie", { width: 2.6, color: "#ff7ad0", font: O.deco, size: 120, intensity: 1.8 });
    (a.position.set(0, 2.9, 0.06),
      e.add(a),
      this.ctx.W.neons.push(a),
      this.ctx.W.addBox2(17.9, 20, 0.2, 5.8),
      this.render(),
      (this.bg = 0));
  }
  busy() {
    return this.state !== "idle";
  }
  render() {
    let { g: e, t } = this.scr,
      i = Math.sin(this.bg) * 0.5 + 0.5,
      o = this.free ? "#2a0838" : "#0a0a2a";
    ((e.fillStyle = o), e.fillRect(0, 0, _s, Oo), (e.fillStyle = "rgba(200,138,255,.08)"));
    for (let n = 0; n < 30; n++) e.fillRect((n * 79 + this.bg * 40) % _s, (n * 47) % Oo, 3, 3);
    ((e.textAlign = "center"),
      (e.textBaseline = "middle"),
      (e.fillStyle = "#ffd06a"),
      (e.font = `50px ${O.deco}`),
      e.fillText(this.free ? `Tours gratuits : ${this.free}  \xB7  gains \xD72` : "M\xE9ga Galaxie \xB7 10 lignes", _s / 2, 44));
    for (let n = 0; n < 5; n++) {
      let a = ua + n * ys;
      (e.save(),
        e.beginPath(),
        e.rect(a, Xo, ys - 8, St * 3),
        e.clip(),
        (e.fillStyle = "rgba(255,255,255,.04)"),
        e.fillRect(a, Xo, ys - 8, St * 3));
      let r = this.off[n];
      for (let l = -1; l < 3; l++) {
        let h = Xo + l * St + St / 2 + (((r % St) + St) % St),
          f = l < 0 || r ? this.rs(n, l, r) : this.grid[n][l];
        Zr(e, f, a + ys / 2 - 4, h, 0.86);
      }
      e.restore();
    }
    for (let n of this.wins)
      ((e.strokeStyle = tn[n.sym]),
        (e.lineWidth = 7),
        (e.globalAlpha = 0.75 + i * 0.25),
        e.beginPath(),
        $o[n.line].forEach((a, r) => {
          let l = ua + r * ys + ys / 2 - 4,
            h = Xo + a * St + St / 2;
          r ? e.lineTo(l, h) : e.moveTo(l, h);
        }),
        e.stroke(),
        (e.globalAlpha = 1));
    ((e.fillStyle = "#7fe7d6"),
      (e.font = `38px ${O.mono}`),
      e.fillText(this.msg || "Trois plan\xE8tes BONUS : 8 tours gratuits", _s / 2, Oo - 42),
      (t.needsUpdate = !0));
  }
  rs(e, t, i) {
    let o = Math.floor(i / St) + t * 3 + e * 7;
    return Ho[((o % 9) + 9) % 9];
  }
  enter() {
    (this.ui.panel(`<div class="row">${this.ui.betCtl()}<button class="big" id="mg-go">Lancer <kbd>Espace</kbd></button></div>`),
      (document.getElementById("mg-go").onclick = () => this.spin()),
      this.ui.hint("10 lignes. Le joker remplace tout sauf le bonus. 3 plan\xE8tes : 8 tours gratuits \xE0 gains doubl\xE9s."));
  }
  key(e) {
    e === "Space" && this.spin();
  }
  onHost() {}
  onNet(e) {
    e.a === "grid" &&
      !this.active &&
      this.state === "idle" &&
      ((this.grid = e.grid), (this.wins = e.wins), (this.free = e.free), (this.msg = ""), this.render());
  }
  async spin() {
    if (this.state !== "idle") return;
    let e = this.R.placeBet(this.ui.bet);
    if (!e) return;
    ((this.state = "spin"), this.ui.setBusy(!0), (this.betAmt = e));
    let t = await this.roll(),
      i = t.total,
      o = e * i;
    if (t.scat >= 3) {
      for (
        this.free = 8,
          this.msg = "BONUS ! 8 tours gratuits",
          this.S.bigwin(),
          this.ctx.flash(1, 0.3, 0.8, 0.2),
          this.render(),
          await we(1.4);
        this.free > 0;
      ) {
        this.render();
        let n = await this.roll();
        ((o += e * n.total * 2), this.free--, n.scat >= 3 && ((this.free += 4), this.ui.toast("4 tours de plus !", "hot")), await we(0.35));
      }
      this.msg = "";
    }
    if (((this.wins = this.wins || []), o > 0)) {
      let n = this.R.payWin(e, o);
      (this.R.announce(t.scat >= 3 ? "Tours gratuits" : "M\xE9ga Galaxie", n, o >= e * 15),
        this.ctx.fx.coins.burst(new xs.Vector3(17.9, Ae + 0.6, 3), Math.min(50, (8 + (o / e) * 3) | 0), 0.7, 1.8));
    } else this.R.lost();
    ((this.state = "idle"), this.ui.setBusy(!1));
  }
  async roll() {
    let e = Co();
    ((this.wins = []), (this.msg = ""), (this.spinning = [1, 1, 1, 1, 1]));
    for (let t = 0; t < 5; t++)
      (await we(t ? 0.16 : 0.5), (this.grid[t] = e.g[t]), (this.spinning[t] = 0), (this.off[t] = 0), this.S.reelStop());
    return (
      this.cast({ a: "grid", grid: e.g, wins: e.wins, free: this.free }),
      (this.wins = e.wins),
      e.total && ((this.msg = `Gain \xD7${e.total.toFixed(1).replace(".", ",")}`), this.S.coins(4)),
      this.render(),
      await we(e.total ? 0.5 : 0.1),
      e
    );
  }
  update(e) {
    ((this.bg += e * 3),
      this.spinning && this.spinning.some(Boolean)
        ? (this.spinning.forEach((t, i) => {
            t && (this.off[i] += e * 2600);
          }),
          this.active && this.render())
        : this.active && this.wins.length && this.render());
  }
};
import * as Pe from "three";
var Ys = 16,
  Zs = G / Ys,
  Fo = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "slot",
        name: "Bandit 67",
        short: "Bandit",
        pad: [-10.3, -6.65],
        ry: Math.PI / 2,
        view: { pos: [-9.6, 1.75, -6.65], look: [-11.6, 1.62, -6.65] },
      }),
        (this.state = "idle"));
    }
    build() {
      let e = this.root;
      (e.position.set(-11.65, 0, -6.65), (e.rotation.y = Math.PI / 2));
      let t = new ae(),
        i = 1.3,
        o = 2.4,
        n = new Pe.Shape();
      (n.moveTo(-0.35, 0),
        n.lineTo(0.5, 0),
        n.lineTo(0.56, 0.84),
        n.lineTo(0.56, 0.98),
        n.lineTo(0.3, 1.02),
        n.lineTo(-0.28, 1.02),
        n.lineTo(-0.28, 1.78),
        n.lineTo(0.3, 1.78),
        n.quadraticCurveTo(0.26, o, -0.1, o),
        n.lineTo(-0.35, o),
        n.closePath());
      let a = new Pe.ExtrudeGeometry(n, { depth: i, bevelEnabled: !0, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 })
        .translate(0, 0, -i / 2)
        .rotateY(-Math.PI / 2);
      (t.add(b.coral, a),
        t.box(b.chrome, i + 0.06, 0.05, 0.58, 0, 1.01, 0.28),
        t.box(b.chrome, i + 0.08, 0.04, 0.05, 0, 1.78, 0.28),
        t.box(b.chrome, 0.05, 0.8, 0.05, -i / 2 - 0.02, 1.4, 0.28),
        t.box(b.chrome, 0.05, 0.8, 0.05, i / 2 + 0.02, 1.4, 0.28),
        t.box(b.coral, 0.1, 0.8, 0.6, -i / 2 + 0.03, 1.4, 0.02),
        t.box(b.coral, 0.1, 0.8, 0.6, i / 2 - 0.03, 1.4, 0.02),
        t.box(b.black, i - 0.1, 0.78, 0.02, 0, 1.4, -0.27),
        t.box(b.chrome, 0.8, 0.14, 0.14, 0, 0.32, 0.5),
        t.box(b.black, 0.72, 0.09, 0.1, 0, 0.34, 0.52),
        t.build(e, { cast: !0 }));
      let r = xe(256, 256 * Ys);
      ((r.g.fillStyle = "#170833"),
        r.g.fillRect(0, 0, 256, 256 * Ys),
        Xs.forEach((v, E) => {
          let S = 256 * Ys - (E + 0.5) * 256;
          (yo(r.g, v, 128, S, 170), (r.g.fillStyle = "rgba(0,0,0,.08)"), r.g.fillRect(0, S + 127, 256, 2));
        }));
      let l = ve(r.c, { aniso: 8 }),
        h = new Pe.MeshStandardMaterial({ map: l, roughness: 0.3, emissive: 16777215, emissiveMap: l, emissiveIntensity: 0.85 }),
        f = (() => {
          let k = [],
            B = [],
            U = [],
            w = [];
          for (let J = 0; J <= 64; J++) {
            let y = (J / 64) * G,
              P = Math.sin(y),
              I = Math.cos(y);
            for (let z of [0, 1]) (k.push((z - 0.5) * 0.34, P * 0.42, I * 0.42), U.push(0, P, I), B.push(z, J / 64));
          }
          for (let J = 0; J < 64; J++) {
            let y = J * 2;
            w.push(y, y + 1, y + 2, y + 1, y + 3, y + 2);
          }
          let F = new Pe.BufferGeometry();
          return (
            F.setAttribute("position", new Pe.Float32BufferAttribute(k, 3)),
            F.setAttribute("normal", new Pe.Float32BufferAttribute(U, 3)),
            F.setAttribute("uv", new Pe.Float32BufferAttribute(B, 2)),
            F.setIndex(w),
            F
          );
        })();
      ((this.reels = [-0.385, 0, 0.385].map((v) => {
        let E = new Pe.Mesh(f, h);
        (E.position.set(v, 1.4, -0.135), e.add(E));
        let S = Ke(Ys);
        return { m: E, a: (S + 0.5) * Zs, v: 0 };
      })),
        this.reels.forEach((v) => (v.m.rotation.x = v.a)));
      let c = new Pe.Mesh(
        new Pe.PlaneGeometry(1.14, 0.6),
        new Pe.ShaderMaterial({
          transparent: !0,
          depthWrite: !1,
          vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "varying vec2 vUv;void main(){float s=abs(vUv.y-.5)*2.;float l=smoothstep(.008,.0,abs(vUv.y-.5));gl_FragColor=vec4(mix(vec3(0.),vec3(4.,.7,.3),l),max(s*s*.85,l));}",
        }),
      );
      (c.position.set(0, 1.4, 0.292), e.add(c));
      let u = new Pe.Mesh(new Pe.PlaneGeometry(1.2, 0.68), b.glass);
      (u.position.set(0, 1.4, 0.3), e.add(u));
      let p = new ae();
      (p.box(b.black, i - 0.1, 0.08, 0.04, 0, 1.06, 0.28),
        p.box(b.black, i - 0.1, 0.08, 0.04, 0, 1.74, 0.28),
        p.build(e),
        (this.top = rt(1.2, 0.5, 720, 300, 1.3)),
        this.top.mesh.position.set(0, 2.08, 0.27),
        (this.top.mesh.rotation.x = -0.5),
        e.add(this.top.mesh),
        this.drawTop(0),
        (this.arm = new Pe.Group()),
        this.arm.position.set(i / 2 + 0.08, 1.1, 0.24),
        e.add(this.arm));
      {
        let v = new ae();
        (v.cyl(b.chrome, 0.018, 0.024, 0.74, 0, 0.37, 0, 12), v.sph(b.bulbCoral, 0.07, 0, 0.78, 0, 24), v.build(this.arm));
      }
      {
        let v = new ae();
        (v.cyl(b.chrome, 0.075, 0.075, 0.1, i / 2 + 0.06, 1.1, 0.24, 24, 0, Math.PI / 2), v.build(e));
      }
      ((this.leverHit = new Pe.Mesh(new Pe.BoxGeometry(0.3, 1, 0.3), new Pe.MeshBasicMaterial({ visible: !1 }))),
        this.leverHit.position.copy(this.arm.position).add(new Pe.Vector3(0, 0.4, 0)),
        e.add(this.leverHit),
        (this.clickables = [this.leverHit]));
      let g = (this.chase = new Pe.InstancedMesh(new Pe.SphereGeometry(0.018, 8, 6), new Pe.MeshBasicMaterial({ color: 16777215 }), 44));
      {
        let v = new Pe.Object3D(),
          E = new Pe.Color();
        for (let S = 0; S < 44; S++) {
          let k = S / 44,
            B = S < 22;
          (v.position.set(B ? (k * 2 - 0.5) * 1.26 : ((k - 0.5) * 2 - 0.5) * 1.26, B ? 0.86 : 0.74, 0.585),
            B || (v.position.y = 0.76),
            v.updateMatrix(),
            g.setMatrixAt(S, v.matrix),
            g.setColorAt(S, E.setRGB(4, 2, 0.6)));
        }
      }
      e.add(g);
      let x = Ge("Bandit", { width: 1.5, color: "#ff7a5c", font: O.deco, size: 110 });
      (x.position.set(0, 2.72, -0.1), e.add(x), this.ctx.W.neons.push(x), this.ctx.W.ao(-12.3, -10.9, -7.5, -5.8));
    }
    drawTop(e) {
      let { g: t, t: i } = this.top,
        o = 720,
        n = 300;
      ((t.fillStyle = "#12051f"),
        t.fillRect(0, 0, o, n),
        (t.strokeStyle = "#ff3d9a"),
        (t.lineWidth = 6),
        t.strokeRect(10, 10, o - 20, n - 20));
      let a = [
        ["67 67 67", "\xD7150", 0],
        ["UFO UFO UFO", "JACKPOT", 1],
        ["BAR BAR BAR", "\xD740", 2],
        ["Cloches", "\xD722", 3],
        ["Cerises", "\xD712", 4],
        ["Citrons", "\xD75", 5],
        ["2 cerises", "\xD73", 6],
      ];
      ((t.font = `38px ${O.body}`),
        (t.textBaseline = "middle"),
        a.forEach((r, l) => {
          let h = 36 + l * 38;
          (e === r[2] + 1 && ((t.fillStyle = "#ff3d9a"), t.fillRect(20, h - 19, o - 40, 38)),
            (t.fillStyle = "#fff1d6"),
            (t.textAlign = "left"),
            t.fillText(r[0], 44, h),
            (t.textAlign = "right"),
            (t.fillStyle = e === r[2] + 1 ? "#fff" : "#33e6ff"),
            t.fillText(r[1], o - 44, h));
        }),
        (i.needsUpdate = !0));
    }
    busy() {
      return this.state === "spin";
    }
    enter() {
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl()}<div class="row" id="b-re"></div><button class="big" id="b-spin">Tirer le levier <kbd>Espace</kbd></button></div>`,
      ),
        (document.getElementById("b-spin").onclick = () => this.spin()),
        this.ui.hint("Clique sur le levier ou appuie sur Espace."),
        this.drawTop(0));
    }
    onHost() {}
    async onNet(e) {
      if (!(e.a !== "spin" || this.active || this.state !== "idle")) {
        ((this.state = "ghost"), this.reels.forEach((t) => (t.v = 14)), (this.spinning = !0));
        for (let t = 0; t < 3; t++) (await we(0.5), await this.stopReel(t, e.idx[t]));
        ((this.spinning = !1), (this.state = "idle"));
      }
    }
    key(e) {
      e === "Space" && this.spin();
      let t = e.match(/^Digit([1-3])$/);
      t && this.canRe && this.respin(+t[1] - 1);
    }
    click(e) {
      e === this.leverHit && this.spin();
    }
    async spin() {
      if (this.state !== "idle") return;
      let e = this.R.placeBet(this.ui.bet);
      if (!e) return;
      ((this.canRe = !1),
        this.offer(!1),
        (this.state = "spin"),
        this.drawTop(0),
        this.ui.setBusy(!0),
        this.S.lever(),
        await ge(0.22, (n) => (this.arm.rotation.x = n * 1.15), Ie.out),
        ge(0.5, (n) => (this.arm.rotation.x = 1.15 * (1 - n)), Ie.bounce));
      let t = [ds(), ds(), ds()];
      this.R.has("reel") && Math.random() < 0.18 && (t[2] = t[0]);
      let i = t.map((n) => {
        let a = [];
        return (Xs.forEach((r, l) => r === n && a.push(l)), a[Ke(a.length)]);
      });
      (this.cast({ a: "spin", idx: i }), this.reels.forEach((n) => (n.v = 14)));
      let o = t[0] === t[1] && t[0] <= 3;
      this.spinning = !0;
      for (let n = 0; n < 3; n++)
        (await we(n === 2 && o ? 1.5 : 0.5), n === 2 && o && this.ctx.camNudge(0.012), await this.stopReel(n, i[n]));
      ((this.spinning = !1), (this.out = t), (this.betAmt = e), await this.resolve(t, e, !0), (this.state = "idle"), this.ui.setBusy(!1));
    }
    offer(e) {
      let t = document.getElementById("b-re");
      t &&
        ((t.innerHTML = e
          ? [0, 1, 2].map((i) => `<button class="ghost" data-i="${i}">Relancer ${i + 1} <kbd>${i + 1}</kbd></button>`).join("") +
            `<small>co\xFBte ${Q(Math.ceil(this.betAmt * 0.4))}</small>`
          : ""),
        t.querySelectorAll("button").forEach((i) => (i.onclick = () => this.respin(+i.dataset.i))));
    }
    async respin(e) {
      if (this.state !== "idle" || !this.canRe) return;
      let t = this.R.placeBet(Math.ceil(this.betAmt * 0.4));
      if (!t) return;
      ((this.canRe = !1), this.offer(!1), (this.state = "spin"), this.ui.setBusy(!0), this.S.lever());
      let i = ds(),
        o = [];
      (Xs.forEach((n, a) => n === i && o.push(a)),
        (this.reels[e].v = 14),
        (this.spinning = !0),
        await we(0.7),
        await this.stopReel(e, o[Ke(o.length)]),
        (this.spinning = !1),
        (this.out[e] = i),
        await this.resolve(this.out, this.betAmt + t, !1),
        (this.state = "idle"),
        this.ui.setBusy(!1));
    }
    async resolve(e, t, i) {
      let o = this.N >= 1 ? Fi(e[0], e[1], e[2]) : Os(e[0], e[1], e[2]);
      if (o.mult) {
        let n = this.R.payWin(t, this.betAmt * o.mult, { jackpot: o.jackpot });
        (this.drawTop([0, 2, 3, 4, 5, 6][[0, null, 2, 3, 4, 5].indexOf(e[0])] || (o.jackpot ? 2 : o.label === "DEUX CERISES" ? 7 : 0)),
          this.ctx.fx.coins.burst(new Pe.Vector3(-10.9, 0.36, -6.65), Math.min(70, 12 + o.mult), 0.7, 1.9),
          this.R.announce(o.label, n, o.mult >= 20),
          (this.canRe = !1),
          this.offer(!1));
      } else (this.R.lost(), (this.canRe = i && this.N >= 1), this.offer(this.canRe));
    }
    async stopReel(e, t) {
      let i = this.reels[e];
      i.v = 0;
      let o = i.a,
        n = (t + 0.5) * Zs + G * (Math.ceil((o - (t + 0.5) * Zs) / G) + 1);
      (await ge(
        0.34,
        (a) => {
          ((i.a = o + (n - o) * a), (i.m.rotation.x = i.a));
        },
        Ie.back,
      ),
        (i.a = n),
        this.active && this.S.reelStop());
    }
    update(e, t) {
      let i = !1;
      for (let n of this.reels)
        if (n.v) {
          let a = Math.floor(n.a / Zs);
          ((n.a += n.v * e), (n.m.rotation.x = n.a), Math.floor(n.a / Zs) !== a && (i = !0));
        }
      i && this.S.reelTick();
      let o = new Pe.Color();
      for (let n = 0; n < 44; n++) {
        let a = (n + Math.floor(t * (this.spinning ? 22 : 7))) % 4 === 0;
        this.chase.setColorAt(n, a ? o.setRGB(6, 3.4, 0.9) : o.setRGB(0.4, 0.12, 0.04));
      }
      this.chase.instanceColor.needsUpdate = !0;
    }
  };
import * as He from "three";
var fa = 2.2,
  da = 1.05,
  jo = 2048,
  Uo = 980,
  No = { x0: 170, y0: 40, cw: 134, ch: 190 },
  Wo = new Map(),
  It = (s, e) => s * 3 + (3 - e),
  Nt = (s, e, t) => {
    let i = "x" + [...s].sort((o, n) => o - n).join("-");
    return (Wo.set(i, [e, t]), i);
  };
function Yr(s, e) {
  let { x0: t, y0: i, cw: o, ch: n } = No,
    a = (s - t) / o,
    r = (e - i) / n;
  if (a < -0.2 || a > 12.2 || r < 0 || r > 3.16) return null;
  let l = Math.round(a),
    h = Math.round(r),
    f = Math.abs(a - l) < 0.2,
    c = Math.abs(r - h) < 0.18,
    u = Te(Math.floor(a), 0, 11),
    p = Te(Math.floor(r), 0, 2),
    g = (v) => t + v * o,
    x = (v) => i + v * n;
  if (r > 2.84)
    return f && l === 0
      ? Nt([0, 1, 2, 3], g(0), x(3))
      : f && l > 0 && l < 12
        ? Nt(
            [l - 1, l].flatMap((v) => [v * 3 + 1, v * 3 + 2, v * 3 + 3]),
            g(l),
            x(3),
          )
        : Nt([u * 3 + 1, u * 3 + 2, u * 3 + 3], g(u + 0.5), x(3));
  if (f && c && h > 0 && h < 3) {
    if (l === 0) return Nt(h === 1 ? [0, 2, 3] : [0, 1, 2], g(0), x(h));
    if (l < 12) return Nt([It(l - 1, h - 1), It(l, h - 1), It(l - 1, h), It(l, h)], g(l), x(h));
  }
  return f && l === 0
    ? Nt([0, It(0, p)], g(0), x(p + 0.5))
    : f && l > 0 && l < 12
      ? Nt([It(l - 1, p), It(l, p)], g(l), x(p + 0.5))
      : c && h > 0 && h < 3 && a < 12
        ? Nt([It(u, h - 1), It(u, h)], g(u + 0.5), x(h))
        : null;
}
var Kr = (s) => {
  if (s[0] !== "x")
    return (
      { red: "Rouge", black: "Noir", even: "Pair", odd: "Impair", low: "1 \xE0 18", high: "19 \xE0 36" }[s] ||
      (s[0] === "n" ? "Plein " + s.slice(1) : s[0] === "d" ? s[1] + "e douzaine" : s[1] === void 0 ? "" : "Colonne " + s[1])
    );
  let e = s.slice(1).split("-");
  return { 2: "Cheval ", 3: "Transversale ", 4: "Carr\xE9 ", 6: "Sixain " }[e.length] + e.join("-");
};
function Qr(s, e) {
  let { x0: t, y0: i, cw: o, ch: n } = No,
    a = Yr(s, e);
  if (a) return a;
  if (e < i || e > i + n * 3 + 300) return null;
  if (s < t && s > 40 && e < i + n * 3) return "n0";
  if (e < i + n * 3) {
    if (s >= t + o * 12 && s < t + o * 13) return "c" + (3 - Math.floor((e - i) / n));
    if (s >= t && s < t + o * 12) {
      let r = Math.floor((s - t) / o),
        l = Math.floor((e - i) / n);
      return "n" + (r * 3 + (3 - l));
    }
    return null;
  }
  return s < t || s >= t + o * 12
    ? null
    : e < i + n * 3 + 130
      ? "d" + (Math.floor((s - t) / (o * 4)) + 1)
      : ["low", "even", "red", "black", "odd", "high"][Math.floor((s - t) / (o * 2))];
}
function Jr(s) {
  let { x0: e, y0: t, cw: i, ch: o } = No;
  if (s[0] === "x") return Wo.get(s);
  if (s === "n0") return [100, t + o * 1.5];
  if (s[0] === "n") {
    let a = +s.slice(1),
      r = Math.floor((a - 1) / 3),
      l = 2 - ((a - 1) % 3);
    return [e + (r + 0.5) * i, t + (l + 0.5) * o];
  }
  if (s[0] === "c") return [e + 12.5 * i, t + (3 - +s[1] + 0.5) * o];
  if (s[0] === "d") return [e + (+s[1] - 1 + 0.5) * i * 4, t + o * 3 + 65];
  let n = ["low", "even", "red", "black", "odd", "high"].indexOf(s);
  return [e + (n + 0.5) * i * 2, t + o * 3 + 215];
}
var Do = class extends Ze {
  constructor(t) {
    super(t, {
      id: "roulette",
      name: "Roulette europ\xE9enne",
      short: "Roulette",
      pad: [-5.2, 0.15],
      ry: 0,
      view: { pos: [-5, 1.98, -0.3], look: [-5, 0.82, -2.08] },
    });
    En(this, "ghost", []);
    ((this.bets = new Map()),
      (this.chips = new Map()),
      (this.state = "bet"),
      (this.rot = 0),
      (this.omega = 0.32),
      (this.ballOn = !1),
      (this.last = []));
  }
  build() {
    let t = this.root;
    t.position.set(-5.5, 0, -2);
    let i = new ae(),
      o = 4.2,
      n = 1.5;
    (i.box(b.wood, o, 0.78, n, 0, 0.39, 0),
      i.box(b.black, o - 0.5, 0.72, n - 0.4, 0, 0.36, 0),
      i.box(b.wood, o + 0.14, 0.05, n + 0.14, 0, 0.82, 0));
    for (let [w, F, J, y] of [
      [o + 0.16, 0.08, 0, n / 2 + 0.05],
      [o + 0.16, 0.08, 0, -n / 2 - 0.05],
      [0.08, n + 0.16, o / 2 + 0.05, 0],
      [0.08, n + 0.16, -o / 2 - 0.05, 0],
    ])
      (i.box(b.leather, w, 0.1, F, J, 0.88, y), i.box(b.brass, w + 0.005, 0.012, F + 0.005, J, 0.84, y));
    i.build(t, { cast: !0 });
    // LED : halo au sol et liseré sous le rebord
    {
      let L = new ae();
      for (let [w, F, J, y, Y, M2] of [
        [o + 0.02, 0.02, 0, n / 2 + 0.01, 0.03, b.ledA],
        [o + 0.02, 0.02, 0, -n / 2 - 0.01, 0.03, b.ledA],
        [0.02, n + 0.02, o / 2 + 0.01, 0, 0.03, b.ledA],
        [0.02, n + 0.02, -o / 2 - 0.01, 0, 0.03, b.ledA],
        [o + 0.2, 0.014, 0, n / 2 + 0.1, 0.8, b.ledB],
        [o + 0.2, 0.014, 0, -n / 2 - 0.1, 0.8, b.ledB],
        [0.014, n + 0.2, o / 2 + 0.1, 0, 0.8, b.ledB],
        [0.014, n + 0.2, -o / 2 - 0.1, 0, 0.8, b.ledB],
      ])
        L.box(M2, w, 0.014, F, J, Y, y);
      L.build(t);
    }
    let { c: a, g: r } = xe(jo, Uo);
    this.drawLayout(r);
    let l = ve(a, { aniso: 16 }),
      h = new He.Mesh(new He.PlaneGeometry(fa, da).rotateX(-Math.PI / 2), new He.MeshStandardMaterial({ map: l, roughness: 0.85, emissive: 16777215, emissiveMap: l, emissiveIntensity: 0.12 }));
    (h.position.set(0.82, 0.848, 0), t.add(h), (this.felt = h), (this.clickables = [h]));
    let f = new He.Mesh(new He.PlaneGeometry(o, n).rotateX(-Math.PI / 2), b.feltGreen);
    (f.position.set(0, 0.846, 0),
      t.add(f),
      (this.hl = new He.Mesh(
        new He.PlaneGeometry(0.1, 0.1).rotateX(-Math.PI / 2),
        new He.MeshBasicMaterial({
          color: new He.Color(1.4, 1.2, 0.5),
          transparent: !0,
          opacity: 0.36,
          blending: He.AdditiveBlending,
          depthWrite: !1,
        }),
      )),
      (this.hl.position.y = 0.851),
      (this.hl.visible = !1),
      t.add(this.hl),
      this.hl.layers.set(1),
      (this.winMark = new He.Mesh(
        new He.RingGeometry(0.03, 0.05, 28).rotateX(-Math.PI / 2),
        new He.MeshBasicMaterial({ color: new He.Color(5, 3.6, 1) }),
      )),
      (this.winMark.position.y = 0.855),
      (this.winMark.visible = !1),
      t.add(this.winMark));
    let c = -1.25,
      u = (this.wheel = new He.Group());
    (u.position.set(c, 0.86, 0), t.add(u));
    let p = new ae();
    (p.lathe(
      b.woodDark,
      [
        [0.66, 0],
        [0.68, 0.02],
        [0.68, 0.1],
        [0.64, 0.12],
        [0.6, 0.1],
        [0.58, 0.06],
        [0.45, 0],
        [0.4, -0.02],
      ],
      0,
      0,
      0,
      64,
    ),
      p.add(b.brass, new He.TorusGeometry(0.665, 0.012, 8, 72).rotateX(Math.PI / 2), me(0, 0.118, 0)),
      p.add(b.ledB, new He.TorusGeometry(0.69, 0.008, 6, 96).rotateX(Math.PI / 2), me(0, 0.03, 0)),
      p.build(u),
      (this.rotor = new He.Group()),
      u.add(this.rotor));
    let g = xe(1024);
    {
      let w = g.g,
        F = 1024,
        J = F / 2,
        y = G / 37;
      (vo.forEach((P, I) => {
        let z = I * y - y / 2 - Math.PI / 2;
        ((w.fillStyle = P === 0 ? "#0b8f7a" : Ft.has(P) ? "#d0124f" : "#0c0912"),
          w.beginPath(),
          w.moveTo(J, J),
          w.arc(J, J, 510, z, z + y),
          w.fill(),
          w.save(),
          w.translate(J, J),
          w.rotate(I * y),
          (w.fillStyle = "#f6e6c6"),
          (w.font = `bold 40px ${O.body}`),
          (w.textAlign = "center"),
          w.fillText(P, 0, -462),
          w.restore());
      }),
        (w.fillStyle = "#1a0d24"),
        w.beginPath(),
        w.arc(J, J, 330, 0, G),
        w.fill(),
        (w.strokeStyle = "#d9a441"),
        (w.lineWidth = 8),
        w.beginPath(),
        w.arc(J, J, 430, 0, G),
        w.stroke(),
        w.beginPath(),
        w.arc(J, J, 332, 0, G),
        w.stroke());
      for (let P = 0; P < 4; P++)
        (w.save(),
          w.translate(J, J),
          w.rotate((P * G) / 4),
          (w.fillStyle = "#d9a441"),
          w.beginPath(),
          w.moveTo(0, -320),
          w.lineTo(22, -40),
          w.lineTo(-22, -40),
          w.fill(),
          w.restore());
    }
    let x = new He.MeshStandardMaterial({ map: ve(g.c, { aniso: 16 }), roughness: 0.3, metalness: 0.2 }),
      v = new He.Mesh(new He.CircleGeometry(0.46, 74).rotateX(-Math.PI / 2), x);
    ((v.position.y = 0), (v.rotation.y = 0), this.rotor.add(v));
    let E = new ae();
    E.lathe(
      b.brass,
      [
        [0.1, 0],
        [0.07, 0.02],
        [0.03, 0.05],
        [0.02, 0.14],
        [0.03, 0.16],
        [0, 0.17],
      ],
      0,
      0,
      0,
      24,
    );
    for (let w = 0; w < 37; w++) {
      let F = (w + 0.5) * (G / 37);
      E.box(b.brass, 0.003, 0.012, 0.075, Math.sin(F) * 0.42, 0.006, Math.cos(F) * 0.42, F);
    }
    E.build(this.rotor);
    for (let w = 0; w < 4; w++) {
      let F = new He.Mesh(new He.CapsuleGeometry(0.006, 0.09, 3, 6), b.brass);
      ((F.rotation.z = Math.PI / 2), F.position.set(0.05, 0.12, 0));
      let J = new He.Group();
      ((J.rotation.y = (w * G) / 4), J.add(F), this.rotor.add(J));
    }
    ((this.ball = new He.Mesh(new He.SphereGeometry(0.014, 16, 12), new He.MeshStandardMaterial({ color: 16777215, roughness: 0.15 }))),
      (this.ball.visible = !1),
      u.add(this.ball));
    let S = Ge("Roulette", { width: 2, color: "#ffd28a", font: O.deco, size: 110 });
    (S.position.set(0, 3.1, -1.1), t.add(S), this.ctx.W.neons.push(S));
    let k = new He.Group();
    (t.add(k), (this.seatHide = [k, S]));
    let B = new ae();
    (B.cyl(b.brass, 0.012, 0.012, 3.9, 0, 5, 0, 8),
      B.lathe(
        b.brass,
        [
          [0.02, 0.5],
          [0.3, 0.44],
          [1.9, 0],
          [1.92, 0.04],
          [0.3, 0.5],
          [0.02, 0.54],
        ],
        0,
        2.5,
        0,
        48,
      ),
      B.build(k));
    let U = new ae();
    (U.add(b.panelGlow, new He.CircleGeometry(1.7, 48).rotateX(Math.PI / 2), me(0, 2.54, 0)),
      U.build(k),
      this.ctx.W.addBox(-7.75, -3.25, -2.85, -1.15),
      this.ctx.W.ao(-7.9, -3.1, -3, -1),
      (this.dealer = this.ctx.crowd.add({ outfit: "vest", skin: 9420703 }, [-5.2, 0, -3.25], 0, "deal")),
      (this.dealer.alwaysLook = !0),
      (this.ctx.crowd.add({ outfit: "gown", skin: 10984376 }, [-8.15, 0, -2.5], Math.PI * 0.6, "idle").alwaysLook = !0));
  }
  drawLayout(t) {
    let { x0: i, y0: o, cw: n, ch: a } = No;
    ((t.fillStyle = "#1a0a33"),
      t.fillRect(0, 0, jo, Uo),
      (t.strokeStyle = "#f6e6c6"),
      (t.lineWidth = 5),
      (t.textAlign = "center"),
      (t.textBaseline = "middle"),
      (t.fillStyle = "#0b8f7a"),
      t.fillRect(40, o, i - 40, a * 3),
      t.strokeRect(40, o, i - 40, a * 3),
      (t.fillStyle = "#f6e6c6"),
      (t.font = `bold 92px ${O.body}`),
      t.fillText("0", 105, o + a * 1.5));
    for (let l = 0; l < 12; l++)
      for (let h = 0; h < 3; h++) {
        let f = l * 3 + (3 - h),
          c = i + l * n,
          u = o + h * a;
        ((t.fillStyle = Ft.has(f) ? "#d0124f" : "#0c0912"),
          t.fillRect(c, u, n, a),
          t.strokeRect(c, u, n, a),
          (t.fillStyle = "#f6e6c6"),
          (t.font = `bold 78px ${O.body}`),
          t.fillText(f, c + n / 2, u + a / 2 + 4));
      }
    for (let l = 0; l < 3; l++)
      (t.strokeRect(i + 12 * n, o + l * a, n, a), (t.font = `bold 44px ${O.body}`), t.fillText("2:1", i + 12.5 * n, o + (l + 0.5) * a));
    let r = o + 3 * a;
    ((t.font = `bold 58px ${O.body}`),
      ["1re douzaine", "2e douzaine", "3e douzaine"].forEach((l, h) => {
        (t.strokeRect(i + h * 4 * n, r, 4 * n, 130), t.fillText(l, i + (h * 4 + 2) * n, r + 67));
      }),
      ["1-18", "PAIR", "", "", "IMPAIR", "19-36"].forEach((l, h) => {
        let f = i + h * 2 * n,
          c = r + 130;
        (t.strokeRect(f, c, 2 * n, 170),
          (t.fillStyle = "#f6e6c6"),
          t.fillText(l, f + n, c + 88),
          (h === 2 || h === 3) &&
            ((t.fillStyle = h === 2 ? "#d0124f" : "#0c0912"),
            t.beginPath(),
            t.moveTo(f + n, c + 26),
            t.lineTo(f + n + 100, c + 85),
            t.lineTo(f + n, c + 144),
            t.lineTo(f + n - 100, c + 85),
            t.fill(),
            t.stroke(),
            (t.fillStyle = "#f6e6c6")));
      }));
  }
  feltPos(t) {
    let [i, o] = Jr(t);
    return new He.Vector3(0.82 + (i / jo - 0.5) * fa, 0.85, (o / Uo - 0.5) * da);
  }
  pick(t) {
    return !t || t.object !== this.felt ? null : Qr(t.uv.x * jo, (1 - t.uv.y) * Uo);
  }
  hover(t) {
    let i = this.state === "bet" ? this.pick(t) : null,
      o = document.getElementById("r-name");
    if ((o && (o.textContent = i ? `${Kr(i)} \xB7 ${Eo(i)} contre 1` : "\u2014"), !i)) {
      this.hl.visible = !1;
      return;
    }
    let n = this.feltPos(i);
    ((this.hl.visible = !0), (this.hl.position.x = n.x), (this.hl.position.z = n.z));
    let a = i[0] === "x" ? 0.42 : (i[0] === "n" && i !== "n0") || i === "n0" || i[0] === "c" ? 1.1 : i[0] === "d" ? 4.3 : 2.2;
    (this.hl.scale.set(a, 1, i === "n0" ? 3 : 1), i !== this._hk && (this._hk = i));
  }
  click(t, i) {
    if (this.state !== "bet") return;
    let o = this.pick(i);
    if (!o) return;
    let n = this.R.placeBet(this.ui.bet);
    if (!n) return;
    (this.bets.set(o, (this.bets.get(o) || 0) + n), this.chips.has(o) && this.root.remove(this.chips.get(o)));
    let a = ms(this.bets.get(o), 1.15),
      r = this.feltPos(o);
    (a.position.copy(r),
      this.root.add(a),
      this.chips.set(o, a),
      this.S.chip(),
      this.refresh(),
      this.cast({ a: "bet", k: o, amt: n, uv: Wo.get(o), name: this.R.myName }));
  }
  refresh() {
    let t = [...this.bets.values()].reduce((a, r) => a + r, 0),
      i = document.getElementById("r-total");
    i && (i.textContent = Q(t));
    let o = document.getElementById("r-spin");
    o && (o.disabled = !t || this.state !== "bet");
    let n = document.getElementById("r-clear");
    n && (n.disabled = !t || this.state !== "bet");
  }
  busy() {
    return this.state !== "bet" && this.bets.size > 0;
  }
  leave() {
    (this.state === "bet" && this.clear(), (this.hl.visible = !1));
  }
  clear() {
    for (let [t, i] of this.bets) this.R.refund(i);
    for (let t of this.chips.values()) this.root.remove(t);
    (this.bets.clear(), this.chips.clear(), this.refresh());
  }
  enter() {
    (this.ui.panel(
      `<div class="row">${this.ui.betCtl("Jeton")}<div class="stat"><small>Sur le tapis</small><b id="r-total">0 $</b></div><div class="stat rn"><small>Mise vis\xE9e</small><b id="r-name">\u2014</b></div><button id="r-clear" class="ghost" disabled>Reprendre</button><button class="big" id="r-spin" disabled>Lancer la bille <kbd>Espace</kbd></button></div><div class="last" id="r-last"></div>`,
    ),
      (document.getElementById("r-spin").onclick = () => this.spin()),
      (document.getElementById("r-clear").onclick = () => {
        (this.clear(), this.S.chips());
      }),
      this.ui.hint(
        this.N >= 1
          ? "Foudre : les pleins paient 29, mais les num\xE9ros frapp\xE9s paient 50 \xE0 500 contre 1."
          : "Case = plein, ligne = cheval, coin = carr\xE9, bord bas = transversale ou sixain.",
      ),
      this.drawLast(),
      this.say(this.dealer, "Faites vos jeux, terrien."));
  }
  key(t) {
    t === "Space" && this.spin();
  }
  drawLast() {
    let t = document.getElementById("r-last");
    t &&
      (t.innerHTML = this.last
        .slice(-10)
        .map((i) => `<i class="${i === 0 ? "g" : Ft.has(i) ? "r" : "k"}">${i}</i>`)
        .join(""));
  }
  showBolts(t) {
    ((this.boltM = this.boltM || []),
      this.boltM.forEach((i) => (i.visible = !1)),
      t &&
        this.bolts.forEach((i, o) => {
          let n =
              this.boltM[o] ||
              (this.boltM[o] = (() => {
                let r = new He.Mesh(
                  new He.RingGeometry(0.03, 0.062, 24).rotateX(-Math.PI / 2),
                  new He.MeshBasicMaterial({ color: new He.Color(4, 3.4, 1), transparent: !0 }),
                );
                return (this.root.add(r), r);
              })()),
            a = this.feltPos("n" + i.n);
          (n.position.set(a.x, 0.858, a.z), (n.visible = !0));
        }));
  }
  spin() {
    if (!(this.state !== "bet" || !this.bets.size)) {
      if (this.online) {
        this.cast({ a: "call" });
        return;
      }
      this.run(Math.floor(Math.random() * 37), this.N >= 1 ? Ro() : []);
    }
  }
  hostGo() {
    this.hostCast({ a: "go", n: Math.floor(Math.random() * 37), bolts: this.N >= 1 ? Ro() : [] });
  }
  onNet(t) {
    if (t.a === "cd") return this.onCd(t);
    if (t.a === "go") return this.run(t.n, t.bolts);
    if (t.a === "bet" && this.state === "bet") {
      t.uv && Wo.set(t.k, t.uv);
      let i = ms(t.amt, 1.15),
        o = this.feltPos(t.k);
      (i.position.copy(o),
        (i.position.y += 0.03),
        this.root.add(i),
        this.ghost.push(i),
        this.active && this.ui.toast(`${t.name} mise ${Q(t.amt)}`));
    }
  }
  async run(t, i) {
    if (this.state !== "bet") return;
    ((this.state = "spin"),
      (this.hl.visible = !1),
      this.active && this.ui.setBusy(!0),
      this.refresh(),
      this.active && this.say(this.dealer, "Rien ne va plus."),
      this.dealer.play("deal", 1.2),
      (this.bolts = i),
      this.bolts.length &&
        (this.active &&
          (this.ctx.flash(0.8, 0.9, 1, 0.35),
          this.S.boom(),
          this.ui.toast("Foudre : " + this.bolts.map((U) => `${U.n} \xD7${U.m}`).join(" \xB7 "), "hot")),
        this.showBolts(!0)));
    let o = vo.indexOf(t);
    if (this.active) {
      let U = this.ctx.viewOf(this, { c: [-6.75, 0.86, -2], d: [0, 0.8, 0.6], hw: 0.8, hh: 0.8 });
      this.ctx.seatTo(U.pos, U.look, 1.1);
    }
    let n = 6.2,
      a = 4.2,
      r = this.rot,
      l = (U) => {
        let w = Math.min(U, n + 2.2);
        return r + a * w - ((a - 0.32) * w * w) / (2 * (n + 2.2));
      },
      h = (U) => l(U) + (o * G) / 37,
      f = $(G),
      c = h(n),
      u = c - G * Math.ceil((c - f) / G + 11);
    ((this.ball.visible = !0), (this.ballOn = !0));
    let p = 0,
      g = !1,
      x = 0;
    ((this.spinFn = (U) => {
      p += U;
      let w = Te(p / n);
      ((this.rot = l(p)), (this.rotor.rotation.y = -this.rot + 0));
      let F, J, y;
      if (w < 1) {
        F = f + (u - f) * (1 - (1 - w) ** 2.3);
        let P = Te((w - 0.62) / 0.3),
          I = w > 0.8 ? Math.abs(Math.sin(w * 76)) * (1 - w) * 0.45 : 0;
        ((J = et(0.562, 0.425, Ie.inOut(P)) + I * 0.08),
          (y = et(0.058, 0.012, Ie.inOut(P)) + I * 0.1),
          I > 0.06 && p - x > 0.13 && ((x = p), this.active && this.S.chip()),
          this.active && this.ctx.audio.roll(1 - w * 0.8, 1 - w * 0.7));
      } else (g || ((g = !0), this.ctx.audio.roll(0), this.active && this.S.chip()), (F = h(p)), (J = 0.425), (y = 0.012));
      this.ball.position.set(Math.sin(F) * J, y, -Math.cos(F) * J);
    }),
      await we(n + 0.9),
      this.last.push(t),
      this.drawLast());
    let v = t === 0 ? "vert" : Ft.has(t) ? "rouge" : "noir";
    if (this.active) {
      this.say(this.dealer, `Le ${t}, ${v}.`);
      let U = this.ctx.viewOf(this);
      await this.ctx.seatTo(U.pos, U.look, 0.9);
    }
    let E = this.feltPos("n" + t);
    (this.winMark.position.set(E.x, 0.855, E.z), (this.winMark.visible = !0));
    let S = 0,
      k = 0,
      B = 0;
    for (let [U, w] of this.bets)
      if (((k += w), zi(U, t))) {
        let F = U[0] === "n" && this.bolts.find((y) => y.n === t),
          J = F ? F.m : U[0] === "n" && this.N >= 1 ? 29 : Eo(U);
        ((S += w * (J + 1)), F && this.ctx.flash(1, 0.9, 0.5, 0.4));
      } else (t === 0 && (B += w), Mt(this.chips.get(U), new He.Vector3(-2, 1.2, -1.2), 0.6));
    if (
      (k && this.S.chips(),
      t === 0 && this.R.has("zero") && B && (this.R.refund(B / 2), this.ui.toast("Z\xE9ro effac\xE9 : " + Q(B / 2) + " rendus")),
      await we(0.7),
      S > 0)
    ) {
      let U = this.R.payWin(k, S);
      this.R.announce(t + " " + v, U, S >= k * 8);
    } else k && this.R.lost();
    (await we(0.9), this.ghost.forEach((U) => this.root.remove(U)), (this.ghost = []));
    for (let U of this.chips.values()) this.root.remove(U);
    (this.showBolts(!1),
      this.chips.clear(),
      this.bets.clear(),
      (this.winMark.visible = !1),
      (this.ball.visible = !1),
      (this.spinFn = null),
      (this.ballOn = !1),
      (this.state = "bet"),
      this.active && this.ui.setBusy(!1),
      this.refresh());
  }
  update(t, i) {
    this.spinFn ? this.spinFn(t) : ((this.rot += this.omega * t), (this.rotor.rotation.y = -this.rot));
  }
};
import * as ze from "three";
var _o = class extends Ze {
  constructor(e) {
    (super(e, {
      id: "blackjack",
      name: "Blackjack",
      short: "Blackjack",
      pad: [5.5, 0.6],
      ry: 0,
      view: { pos: [5.5, 2.3, -0.42], look: [5.5, 0.82, -1.62] },
    }),
      (this.shoe = zt()),
      (this.state = "bet"),
      (this.cards = []),
      (this.hands = []),
      (this.house = []),
      (this.act = 0),
      (this.ins = 0));
  }
  build() {
    let e = this.root;
    (e.position.set(5.5, 0, -2),
      (this.mark = new ze.Mesh(
        new ze.RingGeometry(0.085, 0.105, 32).rotateX(-Math.PI / 2),
        new ze.MeshBasicMaterial({ color: new ze.Color(2.4, 2, 0.8), transparent: !0 }),
      )),
      (this.mark.visible = !1),
      e.add(this.mark));
    let t = 1.7,
      i = new ze.Shape();
    (i.moveTo(-t, 0.55),
      i.absarc(0, 0.55, t, Math.PI, 0, !0),
      i.lineTo(t, 0.55),
      i.lineTo(t, -0.8),
      i.quadraticCurveTo(0, -1.15, -t, -0.8),
      i.closePath());
    let o = new ze.ShapeGeometry(i, 64);
    o.rotateX(Math.PI / 2);
    {
      let k = o.attributes.position,
        B = o.attributes.uv;
      for (let U = 0; U < k.count; U++) B.setXY(U, (k.getX(U) + t) / (t * 2), 1 - (k.getZ(U) + 1.15) / (t + 1.7));
      o.computeVertexNormals();
    }
    let { c: n, g: a } = xe(1536, 1536);
    ((a.fillStyle = "#062a36"), a.fillRect(0, 0, 1536, 1536));
    for (let k = 0; k < 4e4; k++)
      ((a.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`), a.fillRect(Math.random() * 1536, Math.random() * 1536, 2, 2));
    ((a.textAlign = "center"), (a.fillStyle = "#f6e6c6"));
    let r = (k, B, U, w, F, J) => {
      a.font = `${F}px ${J}`;
      let y = a.measureText(k).width / w;
      [...k].reduce((P, I) => {
        let z = a.measureText(I).width / w;
        return (
          a.save(),
          a.translate(B + Math.sin(P + z / 2) * w, U - Math.cos(P + z / 2) * w * -1 * -1),
          a.rotate(P + z / 2),
          a.fillText(I, 0, 0),
          a.restore(),
          P + z
        );
      }, -y / 2);
    };
    (r("BLACKJACK PAIE 3 CONTRE 2", 768, 1320, 620, 62, O.deco),
      r("LE CROUPIER TIRE JUSQU\u2019\xC0 16, RESTE \xC0 17", 768, 1320, 515, 34, O.body),
      (a.strokeStyle = "#f6e6c6"),
      (a.lineWidth = 5),
      a.beginPath(),
      a.ellipse(768, 1160, 118, 118, 0, 0, G),
      a.stroke(),
      (a.font = `34px ${O.body}`),
      a.fillText("MISE", 768, 1172),
      Et(a, 768, 300, 90, 16, "#d9a441", 4));
    let Tf = ve(n, { aniso: 12 }), l = new ze.MeshStandardMaterial({ map: Tf, roughness: 0.85, side: ze.DoubleSide, emissive: 16777215, emissiveMap: Tf, emissiveIntensity: 0.1 }),
      h = new ze.Mesh(o, l);
    ((h.position.y = 0.85), (h.receiveShadow = !0), e.add(h));
    let f = new ae(),
      c = i.getPoints(40).map((k) => new ze.Vector3(k.x, 0, k.y)),
      u = new ze.CatmullRomCurve3(c, !0);
    f.add(b.leather, new ze.TubeGeometry(u, 160, 0.06, 10, !0), me(0, 0.87, 0));
    let p = new ze.ExtrudeGeometry(i, { depth: 0.76, bevelEnabled: !1, curveSegments: 48 }).rotateX(Math.PI / 2);
    (f.add(b.wood, p, me(0, 0.84, 0)), f.add(b.ledA, new ze.TubeGeometry(u, 160, 0.008, 6, !0), me(0, 0.8, 0)), f.build(e, { cast: !0 }));
    { let L = new ae(); L.add(b.ledB, new ze.TubeGeometry(u, 120, 0.01, 5, !0), me(0, 0.05, 0, 0, 0, 0, 0.97)); L.build(e); }
    let g = new ae();
    (g.box(b.gloss, 0.2, 0.12, 0.38, 1.05, 0.92, -0.42, -0.4),
      g.box(b.chrome, 0.2, 0.012, 0.012, 1.1, 0.96, -0.24),
      g.box(b.woodDark, 0.8, 0.03, 0.26, 0, 0.87, -0.7),
      g.build(e));
    for (let k = 0; k < 8; k++) {
      let B = ms([100, 500, 25, 1e3, 5][k % 5] * 8, 1.1);
      (B.position.set(-0.33 + k * 0.094, 0.885, -0.7), e.add(B));
    }
    ((this.shoePos = new ze.Vector3(1.03, 0.98, -0.34)),
      this.ctx.W.addBox(3.75, 7.25, -3, -0.2),
      this.ctx.W.ao(3.6, 7.4, -3.1, 0),
      (this.dealer = this.ctx.crowd.add({ outfit: "tux", skin: 10135716, hat: null }, [5.5, 0, -3.35], 0, "deal")),
      (this.dealer.alwaysLook = !0));
    for (let [k, B, U] of [
      [3.42, -1.55, Math.PI / 2],
      [7.58, -1.55, -Math.PI / 2],
    ]) {
      let w = this.ctx.crowd.add({ outfit: k < 5 ? "suit" : "hawaii", skin: 8300456 }, [k, 0, B], U, "sit");
      w.playing = !0;
    }
    this.ctx.W.stools(e, [
      [-2.08, 0.45],
      [2.08, 0.45],
      [0, 2.1],
    ]);
    let x = Ge("Blackjack", { width: 2.2, color: "#7fe7d6", font: O.deco, size: 110 });
    (x.position.set(0, 3.1, -1.3), e.add(x), this.ctx.W.neons.push(x));
    let v = new ze.Group();
    (e.add(v), (this.seatHide = [v, x]));
    let E = new ae();
    (E.cyl(b.brass, 0.012, 0.012, 3.9, 0, 5, 0, 8),
      E.lathe(
        b.brass,
        [
          [0.02, 0.5],
          [0.3, 0.44],
          [1.9, 0],
          [1.92, 0.04],
          [0.3, 0.5],
          [0.02, 0.54],
        ],
        0,
        2.5,
        0,
        48,
      ),
      E.build(v));
    let S = new ae();
    (S.add(b.panelGlow, new ze.CircleGeometry(1.7, 48).rotateX(Math.PI / 2), me(0, 2.54, 0)), S.build(v));
  }
  busy() {
    return this.state !== "bet";
  }
  draw() {
    return (this.shoe.length < 60 && (this.shoe = zt()), this.shoe.pop());
  }
  get R2() {
    return this.R;
  }
  handX(e) {
    let t = this.hands.length;
    return (e - (t - 1) / 2) * (t > 2 ? 0.46 : 0.62);
  }
  cardPos(e, t) {
    return new ze.Vector3(this.handX(e) + t * 0.085, 0.856 + t * 0.0012, 0.42 - t * 0.05);
  }
  housePos(e, t) {
    return new ze.Vector3((e - (t - 1) / 2) * Math.min(0.27, 1.5 / t), 0.856 + e * 0.001, -0.3);
  }
  cardObj(e, t) {
    let i = bs(e, this.hands.length > 2 ? 2 : 2.5);
    return (
      i.position.copy(this.shoePos),
      i.rotation.set(0, 0, Math.PI),
      this.root.add(i),
      this.cards.push(i),
      this.S.card(),
      this.dealer.play("deal", 0.4),
      { c: e, m: i, up: t }
    );
  }
  async dealTo(e) {
    let t = this.hands[e],
      i = this.cardObj(this.draw(), !0);
    (t.cards.push(i), await Mt(i.m, this.cardPos(e, t.cards.length - 1), 0.3, { arc: 0.09, rotTo: new ze.Vector3(0, 0, 0) }), this.pub());
  }
  async dealHouse(e) {
    let t = this.cardObj(this.hq ? this.hq.shift() : this.draw(), e);
    this.house.push(t);
    let i = this.house.length;
    (this.house.slice(0, -1).forEach((o, n) => Mt(o.m, this.housePos(n, i), 0.2, { arc: 0 })),
      await Mt(t.m, this.housePos(i - 1, i), 0.3, { arc: 0.09, rotTo: new ze.Vector3(0, 0, e ? 0 : Math.PI) }));
  }
  chipFor(e, t) {
    (e.stack && this.root.remove(e.stack),
      (e.stack = ms(e.bet, 1.4)),
      e.stack.position.set(this.handX(t), 0.855, 0.82),
      this.root.add(e.stack),
      this.S.chips());
  }
  layout() {
    this.hands.forEach((e, t) => {
      (e.cards.forEach((i, o) => Mt(i.m, this.cardPos(t, o), 0.22, { arc: 0.02 })),
        e.stack && Mt(e.stack, new ze.Vector3(this.handX(t), 0.855, 0.82), 0.22, { arc: 0 }));
    });
  }
  val(e) {
    return Pt(e.cards.map((t) => t.c)).v;
  }
  get hand() {
    return this.hands[this.act];
  }
  async reveal() {
    let e = this.house[1];
    !e ||
      e.up ||
      ((e.up = !0),
      this.S.card(),
      await ge(0.3, (t) => {
        ((e.m.rotation.z = Math.PI * (1 - t)), (e.m.position.y = 0.86 + Math.sin(t * Math.PI) * 0.08));
      }));
  }
  score() {
    let e = document.getElementById("bj-info");
    if (!e) return;
    let t = this.house.filter((o) => o.up).map((o) => o.c),
      i = Pt(t).v;
    if (
      ((e.innerHTML = this.hands.length
        ? this.hands
            .map(
              (o, n) =>
                `<div class="stat ${n === this.act && this.state === "play" ? "act" : ""}"><small>${this.hands.length > 1 ? "Main " + (n + 1) : "Toi"}</small><b>${o.cards.length ? this.val(o) : ""}</b></div>`,
            )
            .join("") + `<div class="stat"><small>Croupier</small><b>${i}${this.house.some((o) => !o.up) ? " + ?" : ""}</b></div>`
        : ""),
      this.state === "play" && this.hand)
    ) {
      let o = this.handX(this.act);
      (this.mark.position.set(o, 0.86, 0.82), (this.mark.visible = this.hands.length > 1));
    } else this.mark.visible = !1;
  }
  can(e) {
    let t = this.hand;
    if (this.state !== "play" || !t) return !1;
    let i = t.cards.length === 2,
      o = this.R.money >= t.bet;
    return e === "dbl"
      ? i && o && !t.aces
      : e === "split"
        ? i && o && this.hands.length < 4 && !t.aces && Ai(t.cards[0].c, t.cards[1].c)
        : e === "sur"
          ? i && this.hands.length === 1
          : !0;
  }
  setButtons() {
    let e = document.getElementById("bj-actions");
    if (!e) return;
    let t = (i, o) => {
      let n = document.getElementById(i);
      n && (n.onclick = o);
    };
    (this.state === "bet"
      ? ((e.innerHTML = `${this.ui.betCtl()}${this.N >= 2 ? `<button class="ghost ${this.pp ? "on" : ""}" id="bj-pp">Perfect Pairs ${this.pp ? "oui" : "non"}</button>` : ""}<button class="big" id="bj-deal">Distribuer <kbd>Espace</kbd></button>`),
        this.ui.bindBet(),
        t("bj-deal", () => this.start()),
        t("bj-pp", () => {
          ((this.pp = !this.pp), this.setButtons());
        }))
      : this.state === "ins"
        ? ((e.innerHTML = `<div class="stat"><small>Le croupier montre un as</small><b>Assurance ?</b></div><button class="big alt" id="bj-ins">Assurer ${Q(Math.floor(this.hands[0].bet / 2))} <kbd>I</kbd></button><button class="ghost" id="bj-noins">Non merci <kbd>N</kbd></button>`),
          t("bj-ins", () => this.insure(!0)),
          t("bj-noins", () => this.insure(!1)))
        : this.state === "play"
          ? ((e.innerHTML = `<button class="big alt" id="bj-hit">Carte <kbd>C</kbd></button><button class="big" id="bj-stand">Rester <kbd>R</kbd></button><button class="ghost" id="bj-dbl" ${this.can("dbl") ? "" : "disabled"}>Doubler <kbd>V</kbd></button><button class="ghost" id="bj-split" ${this.can("split") ? "" : "disabled"}>S\xE9parer <kbd>X</kbd></button><button class="ghost" id="bj-sur" ${this.can("sur") ? "" : "disabled"}>Abandonner <kbd>B</kbd></button>`),
            t("bj-hit", () => this.hit()),
            t("bj-stand", () => this.stand()),
            t("bj-dbl", () => this.dbl()),
            t("bj-split", () => this.split()),
            t("bj-sur", () => this.surrender()))
          : (e.innerHTML =
              '<div class="stat"><small>' +
              (this.state === "wait"
                ? "Attente des autres joueurs"
                : this.state === "waitH"
                  ? "Le croupier attend les autres mains"
                  : "Mise en jeu") +
              "</small><b>" +
              Q(this.hands.reduce((i, o) => i + o.bet, 0) + this.ins) +
              "</b></div>"),
      this.score());
  }
  enter() {
    (this.ui.panel('<div class="row"><div id="bj-info" class="row"></div><div class="row" id="bj-actions"></div></div>'),
      this.ui.hint("6 jeux, croupier reste sur 17. Doubler, s\xE9parer, assurance et abandon possibles."),
      this.setButtons(),
      this.say(this.dealer, "Asseyez-vous. La maison a tout son temps."));
  }
  key(e) {
    (this.state === "bet" && e === "Space" && this.start(),
      this.state === "ins" && (e === "KeyI" && this.insure(!0), e === "KeyN" && this.insure(!1)),
      this.state === "play" &&
        (e === "KeyC" && this.hit(),
        e === "KeyR" && this.stand(),
        e === "KeyV" && this.dbl(),
        e === "KeyX" && this.split(),
        e === "KeyB" && this.surrender()));
  }
  async start() {
    if (this.state !== "bet") return;
    let e = this.R.placeBet(this.ui.bet);
    if (e) {
      if (
        (this.clearTable(),
        (this.hands = [{ cards: [], bet: e }]),
        (this.act = 0),
        (this.ins = 0),
        (this.state = "deal"),
        this.ui.setBusy(!0),
        this.chipFor(this.hands[0], 0),
        this.online)
      ) {
        ((this.state = "wait"), (this.hq = null), (this.sent = !1), this.setButtons(), this.cast({ a: "join" }));
        return;
      }
      ((this.hq = null), this.setButtons(), this.begin(e));
    }
  }
  async begin(e) {
    let t = this.pp && this.N >= 2 ? this.R.placeBet(Math.max(1, Math.round(e / 5))) : 0;
    if ((await this.dealTo(0), await this.dealHouse(!0), await this.dealTo(0), await this.dealHouse(!1), t)) {
      let i = this.hands[0].cards,
        o = ji(i[0].c, i[1].c);
      if (o) {
        let n = this.R.payWin(t, t * (o + 1));
        this.R.announce(`Perfect Pairs ${o} contre 1`, n, !0);
      } else this.ui.toast("Perfect Pairs perdu");
    }
    if (
      (this.R.has("lens") && this.ui.toast("Lentilles de Zorg : carte cach\xE9e " + this.cardName(this.house[1].c)),
      this.onXray(),
      this.score(),
      this.house[0].c.r === 1 && this.R.money >= 1)
    ) {
      ((this.state = "ins"), this.setButtons());
      return;
    }
    this.afterPeek();
  }
  async insure(e) {
    this.state === "ins" &&
      ((this.state = "deal"),
      this.setButtons(),
      e && ((this.ins = this.R.placeBet(Math.floor(this.hands[0].bet / 2))), this.S.chips()),
      this.afterPeek());
  }
  afterPeek() {
    let e = ps(this.house.map((i) => i.c)),
      t = ps(this.hands[0].cards.map((i) => i.c));
    if (e || t) return this.settle();
    (this.ins && this.say(this.dealer, "Pas de blackjack. Assurance perdue."), (this.state = "play"), this.setButtons());
  }
  onXray() {
    this.R.fx.xray > 0 &&
      this.house[1] &&
      this.ui.toast(
        `Rayons X : carte cach\xE9e ${this.cardName(this.house[1].c)}, prochaine carte ${this.cardName(this.shoe[this.shoe.length - 1])}`,
        "hot",
      );
  }
  cardName(e) {
    return ["", "As", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Valet", "Dame", "Roi"][e.r];
  }
  async next() {
    for (; this.act < this.hands.length - 1; ) {
      this.act++;
      let e = this.hand;
      if ((e.cards.length < 2 && ((this.state = "deal"), this.setButtons(), await this.dealTo(this.act)), !e.aces && this.val(e) < 21)) {
        ((this.state = "play"), this.setButtons());
        return;
      }
    }
    this.houseTurn();
  }
  async hit() {
    if (!this.can("hit")) return;
    ((this.state = "deal"), this.setButtons(), await this.dealTo(this.act), this.score());
    let e = this.val(this.hand);
    if (e > 21) return ((this.hand.bust = !0), this.say(this.dealer, "Trop tir\xE9."), this.next());
    if (e === 21) return this.next();
    ((this.state = "play"), this.setButtons());
  }
  stand() {
    this.state === "play" && ((this.state = "deal"), this.setButtons(), this.next());
  }
  async dbl() {
    if (!this.can("dbl")) return;
    let e = this.hand,
      t = this.R.placeBet(e.bet);
    t &&
      ((e.bet += t),
      (this.state = "deal"),
      this.setButtons(),
      this.chipFor(e, this.act),
      await this.dealTo(this.act),
      this.score(),
      this.val(e) > 21 && (e.bust = !0),
      this.next());
  }
  async split() {
    if (!this.can("split")) return;
    let e = this.hand,
      t = this.R.placeBet(e.bet);
    if (!t) return;
    this.state = "deal";
    let i = e.cards[0].c.r === 1,
      o = e.cards.pop(),
      n = { cards: [o], bet: t, split: !0, aces: i };
    if (
      ((e.split = !0),
      (e.aces = i),
      this.hands.splice(this.act + 1, 0, n),
      this.setButtons(),
      this.chipFor(n, this.act + 1),
      this.layout(),
      await we(0.25),
      await this.dealTo(this.act),
      this.score(),
      i)
    ) {
      await this.next();
      return;
    }
    if (this.val(this.hand) === 21) return this.next();
    ((this.state = "play"), this.setButtons());
  }
  surrender() {
    this.can("sur") &&
      ((this.hand.sur = !0), (this.state = "deal"), this.setButtons(), this.say(this.dealer, "Sage d\xE9cision."), this.settle());
  }
  pub() {
    this.online &&
      this.cast({ a: "hand", name: this.R.myName, hands: this.hands.map((e) => e.cards.map((t) => ({ r: t.c.r, s: t.c.s }))) });
  }
  over() {
    this.online && !this.sent && ((this.sent = !0), this.cast({ a: "done" }));
  }
  onHost(e) {
    let t = this.T || (this.T = { seats: new Set(), done: new Set(), next: new Set() });
    (e.a === "join" && (t.live ? t.next.add(e.from) : (t.seats.add(e.from), this.hostCall(6))),
      e.a === "done" && (t.done.add(e.from), this.hostMaybe()));
  }
  hostGo() {
    let e = this.T;
    ((e.live = !0), (e.done = new Set()), (e.limit = 45));
    let t = [this.draw(), this.draw()];
    for (; Pt(t).v < 17; ) t.push(this.draw());
    this.hostCast({ a: "deal", house: t });
  }
  hostMaybe() {
    let e = this.T;
    if (!e || !e.live) return;
    ([...e.seats].filter((i) => this.net.players.has(i)).every((i) => e.done.has(i)) || e.limit <= 0) &&
      ((e.live = !1), (e.seats = e.next), (e.next = new Set()), this.hostCast({ a: "reveal" }), e.seats.size && this.hostCall(7));
  }
  tickHost(e) {
    (super.tickHost(e), this.T && this.T.live && ((this.T.limit -= e), this.T.limit <= 0 && this.hostMaybe()));
  }
  onNet(e) {
    if (e.a === "cd") return this.onCd(e);
    if (e.a === "hand") return this.ghostHand(e);
    if (e.a === "deal") {
      this.state === "wait"
        ? ((this.hq = e.house.slice()), (this.shown = !1), (this.state = "deal"), this.setButtons(), this.begin(this.hands[0].bet))
        : this.state === "bet" && this.specDeal(e.house);
      return;
    }
    e.a === "reveal" &&
      ((this.shown = !0),
      this.state === "waitH" ? this.houseTurn(!0) : this.spec && this.specEnd(),
      setTimeout(() => this.ghostClear(), 3800));
  }
  specDeal(e) {
    this.spec = e.map((t, i) => {
      let o = bs(t, 2.5);
      return (o.position.copy(this.housePos(i, 2)), o.rotation.set(0, 0, i === 1 ? Math.PI : 0), (o.visible = i < 2), this.root.add(o), o);
    });
  }
  specEnd() {
    let e = this.spec;
    ((this.spec = null),
      e.forEach((t, i) => {
        ((t.visible = !0), (t.rotation.z = 0), t.position.copy(this.housePos(i, e.length)));
      }),
      setTimeout(() => e.forEach((t) => this.root.remove(t)), 3200));
  }
  ghostHand(e) {
    this.ghosts = this.ghosts || new Map();
    let t = this.ghosts.get(e.from);
    (t && this.root.remove(t), (t = new ze.Group()), this.ghosts.set(e.from, t), this.root.add(t));
    let i = [...this.ghosts.keys()].indexOf(e.from),
      o = [
        [-1.08, 0.22],
        [1.08, 0.22],
        [-1.2, -0.28],
        [1.2, -0.28],
        [-0.62, 0.8],
      ][i % 5],
      { c: n, g: a } = xe(320, 64);
    ((a.font = `600 40px ${O.body}`), (a.textAlign = "center"), (a.fillStyle = "#ffc873"), a.fillText(e.name || "Joueur", 160, 46));
    let r = new ze.Sprite(new ze.SpriteMaterial({ map: ve(n), transparent: !0, depthWrite: !1 }));
    (r.scale.set(0.5, 0.1, 1),
      r.position.set(o[0], 0.98, o[1] + 0.16),
      t.add(r),
      e.hands.forEach((l, h) =>
        l.forEach((f, c) => {
          let u = bs(f, 1.55);
          (u.position.set(o[0] + h * 0.3 + c * 0.06, 0.857 + c * 0.001, o[1] - c * 0.04), t.add(u));
        }),
      ));
  }
  ghostClear() {
    this.ghosts && (this.ghosts.forEach((e) => this.root.remove(e)), this.ghosts.clear());
  }
  async houseTurn(e) {
    if (this.online && !e && !this.shown) {
      ((this.state = "waitH"), this.setButtons(), this.over());
      return;
    }
    if (((this.state = "deal"), await this.reveal(), this.score(), await we(0.45), this.online || this.hands.some((t) => !t.bust)))
      for (; Pt(this.house.map((t) => t.c)).v < 17; ) (await this.dealHouse(!0), this.score(), await we(0.42));
    this.settle();
  }
  async settle() {
    (this.over(), (this.state = "over"), this.setButtons(), await this.reveal(), this.score());
    let e = this.house.map((l) => l.c),
      t = ps(e),
      i = Pt(e).v,
      o = this.hands.reduce((l, h) => l + h.bet, 0) + this.ins,
      n = this.ins && t ? this.ins * 3 : 0,
      a = "",
      r = !1;
    for (let l of this.hands) {
      let h = this.settleHand(l, t, i, e);
      ((n += h[0]), (a = h[1]), (r = r || h[2]));
    }
    if (
      (this.hands.length > 1 && (a = n > o ? "Tes mains gagnent." : n === o ? "\xC9galit\xE9." : "La maison gagne."),
      this.ins && t && (a = "Assurance pay\xE9e 2 contre 1."),
      this.say(this.dealer, a),
      await we(0.5),
      n > o)
    ) {
      let l = this.R.payWin(o, n);
      (this.R.announce(a, l, r), this.S.chips());
    } else
      n === o
        ? (this.R.refund(n), this.ui.toast("Mise rendue"))
        : (n > 0 && this.R.refund(n),
          this.R.lost(),
          this.hands.forEach((l) => l.stack && Mt(l.stack, new ze.Vector3(0, 1.1, -0.7), 0.5)),
          this.dealer.play("shake", 0.8));
    (await we(1.1), this.clearTable(), (this.state = "bet"), this.ui.setBusy(!1), this.setButtons());
  }
  settleHand(e, t, i, o) {
    return Pi(
      e.cards.map((n) => n.c),
      e.bet,
      { hb: t, hv: i, sur: e.sur, bust: e.bust, split: e.split },
    );
  }
  clearTable() {
    for (let e of this.cards) this.root.remove(e);
    for (let e of this.hands || []) e.stack && this.root.remove(e.stack);
    ((this.cards = []), (this.hands = []), (this.house = []), (this.act = 0), (this.ins = 0), (this.mark.visible = !1));
  }
};
import * as Es from "three";
var vs = 1024,
  Zo = 768,
  Yo = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "poker",
        name: "Vid\xE9o Poker",
        short: "Vid\xE9o Poker",
        pad: [12.5, -12.4],
        ry: Math.PI,
        view: { pos: [12.5, 1.48, -12.86], look: [12.5, 1.3, -14.2] },
      }),
        (this.state = "bet"),
        (this.hand = []),
        (this.held = [!1, !1, !1, !1, !1]),
        (this.flash = -1),
        (this.t = 0));
    }
    build() {
      let e = this.root;
      e.position.set(12.5, 0, -13.8);
      let t = new ae(),
        i = new Es.Shape();
      (i.moveTo(-0.45, 0),
        i.lineTo(0.42, 0),
        i.lineTo(0.42, 0.92),
        i.lineTo(0.5, 1),
        i.lineTo(0.5, 1.04),
        i.lineTo(0.2, 1.08),
        i.lineTo(0.08, 1.72),
        i.lineTo(0.1, 2.05),
        i.lineTo(-0.45, 2.1),
        i.closePath());
      let o = new Es.ExtrudeGeometry(i, { depth: 1, bevelEnabled: !0, bevelSize: 0.015, bevelThickness: 0.015 })
        .translate(0, 0, -0.5)
        .rotateY(-Math.PI / 2);
      for (let l of [-1.05, 0, 1.05])
        (t.add(l ? b.teal : b.cream, o, me(l, 0, 0)),
          t.box(b.chrome, 0.98, 0.03, 0.54, l, 1.05, 0.26),
          t.cyl(b.bulbCoral, 0.04, 0.04, 0.02, l + 0.3, 1.075, 0.32, 16),
          t.cyl(b.bulbMint, 0.04, 0.04, 0.02, l + 0.15, 1.075, 0.32, 16),
          t.cyl(b.bulb, 0.04, 0.04, 0.02, l, 1.075, 0.32, 16),
          t.cyl(b.bulb, 0.04, 0.04, 0.02, l - 0.15, 1.075, 0.32, 16),
          t.cyl(b.bulb, 0.04, 0.04, 0.02, l - 0.3, 1.075, 0.32, 16));
      t.build(e, { cast: !0 });
      let n = (this.scr = rt(0.8, 0.6, vs, Zo, 1.35)),
        a = new Es.PlaneGeometry(0.8, 0.6, 16, 12);
      {
        let l = a.attributes.position;
        for (let h = 0; h < l.count; h++) l.setZ(h, 0.03 * (1 - (l.getX(h) / 0.4) ** 2) * (1 - (l.getY(h) / 0.3) ** 2));
      }
      ((n.mesh.geometry = a), n.mesh.position.set(0, 1.4, 0.158), (n.mesh.rotation.x = -0.19), e.add(n.mesh), (this.clickables = [n.mesh]));
      for (let l of [-1.05, 1.05]) {
        let h = rt(0.8, 0.6, 256, 192, 1),
          f = h.g;
        ((f.fillStyle = "#04201c"),
          f.fillRect(0, 0, 256, 192),
          (f.fillStyle = "#7fe7d6"),
          (f.font = `38px ${O.deco}`),
          (f.textAlign = "center"),
          f.fillText("Hors", 128, 86),
          f.fillText("service", 128, 130),
          (h.t.needsUpdate = !0),
          h.mesh.position.set(l, 1.4, 0.16),
          (h.mesh.rotation.x = -0.19),
          e.add(h.mesh));
      }
      let r = Ge("Vid\xE9o Poker", { width: 2.4, color: "#ffd28a", font: O.deco, size: 110 });
      (r.position.set(0, 2.75, -0.5),
        e.add(r),
        this.ctx.W.neons.push(r),
        this.ctx.W.addBox(10.8, 14.2, -14.4, -13.2),
        this.ctx.W.ao(10.8, 14.2, -14.5, -13.1),
        this.ctx.W.stools(this.ctx.E.scene, [
          [11.45, -12.6],
          [13.55, -12.6],
        ]),
        this.render());
    }
    busy() {
      return this.state === "draw" || this.state === "busy";
    }
    cardRect(e) {
      return [38 + e * 192, 470, 172, 244];
    }
    onHost() {}
    onNet(e) {
      e.a === "vp" &&
        !this.active &&
        this.state === "bet" &&
        ((this.hand = e.hand), (this.held = e.held), (this.result = e.res), this.render());
    }
    render() {
      this.active && this.cast({ a: "vp", hand: this.hand, held: this.held, res: this.state === "held" ? Fs(this.hand) : this.result });
      let { g: e, t } = this.scr;
      ((e.fillStyle = "#03224a"), e.fillRect(0, 0, vs, Zo));
      let i = this.state === "held" ? Fs(this.hand) : this.result;
      if (
        (Vs.forEach(([o, n], a) => {
          let r = 28 + a * 42;
          (i === a && ((e.fillStyle = "#c8321e"), e.fillRect(20, r - 22, vs - 40, 42)),
            (e.fillStyle = i === a ? "#fff" : "#f7d65c"),
            (e.font = `36px ${O.mono}`),
            (e.textBaseline = "middle"),
            (e.textAlign = "left"),
            e.fillText(o.toUpperCase(), 40, r),
            (e.textAlign = "right"),
            e.fillText("\xD7" + n, vs - 40, r));
        }),
        this.hand.forEach((o, n) => {
          let [a, r, l, h] = this.cardRect(n);
          (Si(e, a, r, l, h, o),
            this.held[n] &&
              ((e.fillStyle = "#f7d65c"),
              (e.font = `bold 40px ${O.mono}`),
              (e.textAlign = "center"),
              e.fillText("GARD\xC9E", a + l / 2, r - 28),
              (e.strokeStyle = "#f7d65c"),
              (e.lineWidth = 6),
              e.strokeRect(a - 3, r - 3, l + 6, h + 6)));
        }),
        !this.hand.length)
      )
        for (let o = 0; o < 5; o++) {
          let [n, a, r, l] = this.cardRect(o);
          Hi(e, n, a, r, l);
        }
      e.fillStyle = "rgba(0,0,0,.2)";
      for (let o = 0; o < Zo; o += 4) e.fillRect(0, o, vs, 2);
      t.needsUpdate = !0;
    }
    enter() {
      (this.ui.panel('<div class="row" id="vp-row"></div>'),
        this.buttons(),
        this.ui.hint("Jacks or Better : clique sur les cartes \xE0 garder, puis tire."));
    }
    buttons() {
      let e = document.getElementById("vp-row");
      e &&
        (this.state === "held"
          ? ((e.innerHTML =
              [0, 1, 2, 3, 4].map((t) => `<button class="hold ${this.held[t] ? "on" : ""}" data-i="${t}">${t + 1}</button>`).join("") +
              '<button class="big" id="vp-go">Tirer <kbd>Espace</kbd></button>'),
            e.querySelectorAll(".hold").forEach((t) => (t.onclick = () => this.toggle(+t.dataset.i))),
            (document.getElementById("vp-go").onclick = () => this.draw()))
          : this.state === "bet"
            ? ((e.innerHTML = `${this.ui.betCtl()}<button class="big" id="vp-go">Distribuer <kbd>Espace</kbd></button>`),
              this.ui.bindBet(),
              (document.getElementById("vp-go").onclick = () => this.deal()))
            : (e.innerHTML = ""));
    }
    key(e) {
      if (e === "Space") {
        if (this.gamb) return this.gamb("stop");
        this.state === "held" ? this.draw() : this.state === "bet" && this.deal();
      }
      let t = e.match(/^(Digit|Numpad)([1-5])$/);
      t && this.state === "held" && this.toggle(+t[2] - 1);
    }
    toggle(e) {
      ((this.held[e] = !this.held[e]), this.S.click(), this.render(), this.buttons());
    }
    click(e, t) {
      if (this.state !== "held") return;
      let i = t.uv.x * vs,
        o = (1 - t.uv.y) * Zo;
      for (let n = 0; n < 5; n++) {
        let [a, r, l, h] = this.cardRect(n);
        if (i >= a && i <= a + l && o >= r - 40 && o <= r + h) return this.toggle(n);
      }
    }
    gamble(e) {
      return new Promise((t) => {
        let i = 0,
          o = () => {
            let n = document.getElementById("vp-row");
            if (!n) return t(e);
            ((this.gamb = (a) => {
              if (a === "stop" || !e) return ((this.gamb = null), t(e));
              let r = this.deck.pop() || { r: 1, s: 0 },
                l = r.s === 1 || r.s === 2 ? 1 : 0,
                h = l === a;
              if (
                (this.S.card(),
                this.ui.toast(`${h ? "Doubl\xE9" : "Perdu"} : la carte est ${l ? "rouge" : "noire"}`, h ? "win" : "hot"),
                (e = h ? e * 2 : 0),
                i++,
                !h || i >= 4)
              )
                return ((this.gamb = null), t(e));
              o();
            }),
              (n.innerHTML = `<div class="stat"><small>Gain en jeu</small><b>${Q(this.betAmt * e)}</b></div><button class="big" id="vp-r">Rouge</button><button class="big alt" id="vp-b">Noir</button><button class="big hot" id="vp-s">Encaisser <kbd>Espace</kbd></button>`),
              (document.getElementById("vp-r").onclick = () => this.gamb(1)),
              (document.getElementById("vp-b").onclick = () => this.gamb(0)),
              (document.getElementById("vp-s").onclick = () => this.gamb("stop")));
          };
        o();
      });
    }
    async deal() {
      if (this.state !== "bet") return;
      let e = this.R.placeBet(this.ui.bet);
      if (e) {
        ((this.betAmt = e),
          (this.state = "busy"),
          (this.result = void 0),
          this.ui.setBusy(!0),
          (this.deck = zt(1)),
          (this.hand = []),
          (this.held = [!1, !1, !1, !1, !1]),
          this.buttons());
        for (let t = 0; t < 5; t++) (this.hand.push(this.deck.pop()), this.render(), this.S.card(), await we(0.1));
        ((this.state = "held"), this.render(), this.buttons());
      }
    }
    async draw() {
      if (this.state !== "held") return;
      ((this.state = "draw"), this.buttons());
      for (let t = 0; t < 5; t++) this.held[t] || (await we(0.1), (this.hand[t] = this.deck.pop()), this.render(), this.S.card());
      await we(0.25);
      let e = Fs(this.hand);
      if (((this.result = e), (this.state = "busy"), this.render(), e >= 0)) {
        let t = Vs[e][1];
        if ((this.N >= 1 && (t = await this.gamble(t)), t)) {
          let i = this.R.payWin(this.betAmt, this.betAmt * t);
          this.R.announce(Vs[e][0], i, t >= 9);
        } else this.R.lost();
      } else this.R.lost();
      (await we(0.7), (this.state = "bet"), (this.held = [!1, !1, !1, !1, !1]), this.ui.setBusy(!1), this.render(), this.buttons());
    }
  };
import * as Ue from "three";
var Ht = 12,
  ts = 0.25,
  ws = 0.235,
  Bt = 3.95,
  Ko = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "plinko",
        name: "Plinko",
        short: "Plinko",
        pad: [16.7, -5.5],
        ry: -Math.PI / 2,
        view: { pos: [15.75, 2.3, -5.5], look: [19.3, 1.96, -5.5] },
      }),
        (this.risk = "Normal"),
        (this.balls = []),
        (this.flash = new Float32Array(200)),
        (this.pegOf = []));
    }
    build() {
      let e = this.root;
      (e.position.set(19.6, 0, -5.5), (e.rotation.y = -Math.PI / 2));
      let t = new ae();
      t.box(b.woodDark, 4.3, 4.7, 0.2, 0, 2.4, -0.05);
      for (let [c, u, p, g] of [
        [4.5, 0.12, 0, 4.72],
        [4.5, 0.12, 0, 0.08],
        [0.12, 4.7, -2.2, 2.4],
        [0.12, 4.7, 2.2, 2.4],
      ])
        t.box(b.brass, c, u, 0.24, p, g, 0.02);
      t.build(e);
      let i = new Ue.Mesh(new Ue.PlaneGeometry(4.2, 4.6), new Ue.MeshBasicMaterial({ map: this.boardTex() }));
      (i.position.set(0, 2.4, 0.06), e.add(i));
      let o = [];
      for (let c = 0; c < Ht; c++)
        for (let u = 0; u < c + 3; u++) (o.push([(u - (c + 2) / 2) * ts, Bt - c * ws]), (this.pegOf[c * 100 + u] = o.length - 1));
      ((this.pegPos = o),
        (this.pegs = new Ue.InstancedMesh(new Ue.SphereGeometry(0.034, 12, 8), new Ue.MeshBasicMaterial({ color: 16777215 }), o.length)));
      let n = new Ue.Object3D(),
        a = new Ue.Color(0.8, 1, 1);
      (o.forEach((c, u) => {
        (n.position.set(c[0], c[1], 0.14), n.updateMatrix(), this.pegs.setMatrixAt(u, n.matrix), this.pegs.setColorAt(u, a));
      }),
        e.add(this.pegs),
        (this.buckets = []));
      let r = Ht + 1,
        l = Bt - Ht * ws - 0.1;
      for (let c = 0; c < r; c++) {
        let u = rt(ts * 0.94, 0.24, 96, 96, 1.5);
        (u.mesh.position.set((c - (r - 1) / 2) * ts, l, 0.13), e.add(u.mesh), this.buckets.push({ ...u, f: 0 }));
      }
      (this.drawBuckets(),
        (this.ballG = new Ue.SphereGeometry(0.052, 16, 12)),
        (this.ballM = new Ue.MeshBasicMaterial({ color: new Ue.Color(6, 2.2, 0.9) })));
      let h = Ge("Plinko", { width: 2.4, color: "#7fe7d6", font: O.deco, size: 120 });
      (h.position.set(0, 5.35, 0.1), e.add(h), this.ctx.W.neons.push(h));
      let f = new ae();
      (f.box(b.gloss, 1, 1, 0.5, 0, 0.5, 1.15),
        f.box(b.brass, 1.02, 0.03, 0.52, 0, 1, 1.15),
        f.build(e, { cast: !0 }),
        this.ctx.W.addBox(18.4, 20, -6.1, -4.9),
        this.ctx.W.ao(18.2, 20, -7.6, -3.4),
        (this.btn = new Ue.Mesh(new Ue.CylinderGeometry(0.11, 0.12, 0.05, 24), b.bulbCoral)),
        this.btn.position.set(0, 1.04, 1.15),
        e.add(this.btn),
        (this.clickables = [this.btn]));
    }
    boardTex() {
      let { c: e, g: t } = xe(1024, 1120);
      ((t.fillStyle = "#061b24"), t.fillRect(0, 0, 1024, 1120));
      for (let i = 0; i < 28; i++) {
        ((t.fillStyle = i % 2 ? "rgba(127,231,214,.05)" : "rgba(217,164,65,.045)"), t.beginPath(), t.moveTo(512, 120));
        let o = (i / 28) * G,
          n = ((i + 1) / 28) * G;
        (t.lineTo(512 + Math.cos(o) * 1500, 120 + Math.sin(o) * 1500),
          t.lineTo(512 + Math.cos(n) * 1500, 120 + Math.sin(n) * 1500),
          t.fill());
      }
      return (Et(t, 110, 110, 74, 14, "#d9a441", 3), Et(t, 914, 110, 74, 14, "#7fe7d6", 3), ve(e));
    }
    mults() {
      return wo[this.risk];
    }
    drawBuckets() {
      let e = this.mults();
      this.buckets.forEach((t, i) => {
        let o = t.g,
          n = e[i],
          a = Te(Math.log(n + 0.2) / Math.log(40));
        ((o.fillStyle =
          this.N >= 1 && i === this.gold ? "#fff3b0" : n >= 4 ? "#e8331f" : n >= 1.5 ? "#e89a2c" : n >= 1 ? "#d9c34a" : "#17a398"),
          o.fillRect(0, 0, 96, 96),
          (o.fillStyle = "#071a21"),
          (o.font = `bold ${n >= 10 ? 42 : 44}px ${O.body}`),
          (o.textAlign = "center"),
          (o.textBaseline = "middle"),
          o.fillText((n + "").replace(".", ","), 48, 50),
          (t.t.needsUpdate = !0));
      });
    }
    enter() {
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl()}<div class="seg" id="pl-risk">${Object.keys(wo)
          .map((e) => `<button class="${e === this.risk ? "on" : ""}" data-k="${e}">${e}</button>`)
          .join("")}</div><button class="big" id="pl-go">L\xE2cher la bille <kbd>Espace</kbd></button></div>`,
      ),
        document.querySelectorAll("#pl-risk button").forEach(
          (e) =>
            (e.onclick = () => {
              if (this.busy()) return this.ui.toast("Attends que les billes soient tomb\xE9es");
              ((this.risk = e.dataset.k),
                document.querySelectorAll("#pl-risk button").forEach((t) => t.classList.toggle("on", t === e)),
                this.drawBuckets(),
                this.S.click());
            }),
        ),
        (document.getElementById("pl-go").onclick = () => this.drop()),
        this.ui.hint("Plusieurs billes peuvent tomber en m\xEAme temps. Les bords paient le plus."));
    }
    busy() {
      return this.balls.some((e) => !e.ghost);
    }
    key(e) {
      e === "Space" && this.drop();
    }
    click() {
      this.drop();
    }
    drop() {
      if (this.balls.length >= 12) return;
      let e = this.R.placeBet(this.ui.bet);
      if (!e) return;
      let t = new Ue.Mesh(this.ballG, this.ballM);
      (t.position.set($(-0.02, 0.02), Bt + 0.45, 0.14), this.root.add(t));
      let i = Ii(Ht);
      (this.balls.push({ m: t, bet: e, path: i, row: -1, x: 0, k: 0, t: 0, dur: 0.22 }),
        this.S.drop(),
        this.cast({ a: "ball", path: i, name: this.R.myName }));
    }
    onHost() {}
    onNet(e) {
      if (e.a !== "ball") return;
      let t = new Ue.Mesh(this.ballG, this.ghostM || (this.ghostM = new Ue.MeshBasicMaterial({ color: new Ue.Color(0.5, 2.6, 2.2) })));
      (t.position.set(0, Bt + 0.45, 0.14),
        this.root.add(t),
        this.balls.push({ m: t, bet: 0, ghost: !0, path: e.path, row: -1, x: 0, k: 0, t: 0, dur: 0.22 }));
    }
    update(e, t) {
      ((this.gT = (this.gT || 0) - e),
        this.gT <= 0 && this.N >= 1 && ((this.gT = 7), (this.gold = 2 + Math.floor(Math.random() * 9)), this.active && this.drawBuckets()));
      let i = new Ue.Color();
      for (let o = this.balls.length - 1; o >= 0; o--) {
        let n = this.balls[o];
        n.t += e / n.dur;
        let a = n.row,
          r = a < 0 ? 0 : n.x,
          l = a < 0 ? 0 : n.x + (n.path[a] ? ts / 2 : -ts / 2),
          h = a < 0 ? Bt + 0.45 : Bt - a * ws + 0.078,
          f = a + 1 >= Ht ? Bt - Ht * ws - 0.02 : Bt - (a + 1) * ws + 0.078,
          c = Math.min(1, n.t);
        if (((n.m.position.x = et(r, l, c)), (n.m.position.y = et(h, f, c * c) + Math.sin(c * Math.PI) * 0.07 * (a < 0 ? 0 : 1)), c >= 1))
          if (((n.t = 0), (n.x = l), n.row++, n.row < Ht)) {
            let u = this.pegOf[n.row * 100 + Math.round(n.x / ts + (n.row + 2) / 2)];
            (u !== void 0 && (this.flash[u] = 1), !n.ghost && this.active && this.S.peg(n.row), (n.dur = 0.13 + $(0.02)));
          } else {
            let u = Te(Math.round(n.x / ts + Ht / 2), 0, Ht),
              p = this.mults()[u];
            if (
              (this.N >= 1 && u === this.gold && !n.ghost && ((p *= 2), this.ui.toast("Case dor\xE9e : gain doubl\xE9", "hot")),
              this.root.remove(n.m),
              this.balls.splice(o, 1),
              (this.buckets[u].f = 1),
              n.ghost)
            )
              continue;
            let g = n.bet * p;
            if (p >= 1) {
              let x = this.R.payWin(n.bet, g);
              this.R.announce("Plinko \xD7" + (p + "").replace(".", ","), x, p >= 8);
            } else (this.R.refund(g, !0), this.S.click());
          }
      }
      for (let o = 0; o < this.pegPos.length; o++)
        if (this.flash[o] > 0 || this._dirty) {
          this.flash[o] = Math.max(0, this.flash[o] - e * 3.5);
          let n = this.flash[o];
          (this.pegs.setColorAt(o, i.setRGB(0.8 + n * 6, 1 + n * 2.4, 1 + n * 0.2)), (this.pegs.instanceColor.needsUpdate = !0));
        }
      this.buckets.forEach((o, n) => {
        ((o.f = Math.max(0, o.f - e * 2.2)),
          (o.mesh.position.y = Bt - Ht * ws - 0.1 - o.f * 0.06),
          o.mesh.material.color.setScalar(1.3 + o.f * 2.6));
      });
    }
  };
import * as Ts from "three";
var $t = 1600,
  Rt = 800,
  e0 = ["Zorg_77", "Xlorp", "Gnirb", "Mme Vrrk", "Ur-Tak", "Kzzt", "Pilote 9", "Oolon", "Bzzlt", "Yog III"],
  Qo = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "crash",
        name: "D\xE9collage",
        short: "D\xE9collage",
        pad: [14.7, 5],
        ry: -Math.PI / 2,
        view: { pos: [13.9, 2.3, 5], look: [19.6, 2.72, 5] },
      }),
        (this.phase = "wait"),
        (this.tw = 5),
        (this.m = 1),
        (this.t = 0),
        (this.crashAt = 2),
        (this.myBet = 0),
        (this.cashed = !1),
        (this.nextBet = 0),
        (this.auto = 0),
        (this.hist = [2.31, 1.14, 7.9, 1.02, 3.3]),
        (this.pl = []),
        (this.stars = []),
        (this.parts = []),
        (this.shake = 0));
    }
    build() {
      let e = this.root,
        t = (this.scr = rt(9, 4.5, $t, Rt, 1.5));
      (t.mesh.position.set(19.85, 3, 5), (t.mesh.rotation.y = -Math.PI / 2), e.add(t.mesh));
      let i = new ae();
      i.box(b.brass, 0.1, 4.7, 9.2, 19.92, 3, 5);
      for (let n of [3.2, 5, 6.8])
        (i.box(b.leatherTeal, 0.7, 0.42, 1.2, 14.1, 0.21, n),
          i.box(b.leatherTeal, 0.18, 0.7, 1.2, 13.72, 0.6, n),
          i.box(b.brass, 0.72, 0.02, 1.22, 14.1, 0.43, n),
          i.box(b.gloss, 0.5, 0.86, 0.9, 15.2, 0.43, n),
          i.box(b.topMarble, 0.56, 0.03, 0.98, 15.2, 0.875, n),
          i.box(b.stripAccent, 0.02, 0.02, 0.86, 15.47, 0.8, n),
          this.ctx.W.addBox(13.6, 15.5, n - 0.6, n + 0.6),
          this.ctx.W.ao(13.6, 15.6, n - 0.7, n + 0.7));
      i.build(e, { cast: !0 });
      let o = Ge("D\xE9collage", { width: 3.2, color: "#ff7a5c", font: O.deco, size: 120 });
      (o.position.set(19.7, 5.8, 5),
        (o.rotation.y = -Math.PI / 2),
        e.add(o),
        this.ctx.W.neons.push(o),
        (this.btn = new Ts.Mesh(new Ts.CylinderGeometry(0.13, 0.14, 0.04, 28), b.bulbCoral)),
        this.btn.position.set(15.2, 0.91, 5),
        e.add(this.btn),
        (this.clickables = [this.btn]));
      for (let n = 0; n < 90; n++) this.stars.push([$($t), $(Rt), $(0.4, 2.2), $(0.2, 1)]);
      for (let n of [3.2, 6.8]) {
        let a = this.ctx.crowd.add({ outfit: "hawaii", skin: 12038298 }, [14.2, 0, n], Math.PI / 2, "sit");
        ((a.playing = !0), (a.forceLook = new Ts.Vector3(19.6, 3, 5)), (this.watchers = (this.watchers || []).concat(a)));
      }
      this.newRound();
    }
    newRound(e) {
      ((this.phase = "wait"),
        (this.tw = 5.5),
        (this.m = 1),
        (this.t = 0),
        (this.parts = []),
        (this.crashAt = e ?? Bi()),
        (this.cashed = !1),
        (this.flashR = 0),
        (this.pl = Array.from({ length: 7 }, () => ({ n: We(e0), b: 10 * (1 + Ke(40)), at: 1 + $(0.1, 1) ** 3 * $(0.3, 6), out: !1 }))),
        this.online && e == null && (this.net.isHost ? this.hostCast({ a: "round", c: this.crashAt }) : (this.tw = 99)));
    }
    busy() {
      return this.myBet > 0 && !this.cashed && this.phase !== "crashed";
    }
    enter() {
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl()}<label class="auto" for="cr-auto">Retrait auto <input id="cr-auto" type="number" min="1.1" step="0.1" placeholder="\xD72,00"></label><button class="ghost" id="cr-half" hidden>Retirer 50 % <kbd>H</kbd></button><button class="big" id="cr-go">Miser <kbd>Espace</kbd></button></div>`,
      ),
        this.ui.hint("Mise avant le d\xE9part, puis retire avant que la soucoupe explose."),
        (document.getElementById("cr-go").onclick = () => this.action()),
        (document.getElementById("cr-half").onclick = () => this.half()));
      let e = document.getElementById("cr-auto");
      ((e.value = this.auto || ""), (e.oninput = () => (this.auto = +e.value || 0)), this.refresh());
    }
    key(e) {
      (e === "Space" && this.action(), e === "KeyH" && this.half());
    }
    onHost() {}
    onNet(e) {
      if (e.a === "round") {
        if (this.phase === "fly" && this.myBet && !this.cashed) return;
        (this.phase !== "wait" && ((this.myBet = 0), (this.cashed = !1), (this.halved = !1)), this.newRound(e.c), this.refresh());
        return;
      }
      if (e.a === "bet") {
        (this.pl.unshift({ n: e.name, b: e.b, at: 1 / 0, out: !1, real: !0 }),
          (this.pl.length = Math.min(this.pl.length, 8)),
          this.active && this.ui.toast(`${e.name} embarque ${Q(e.b)}`));
        return;
      }
      if (e.a === "out") {
        let t = this.pl.find((i) => i.real && i.n === e.name);
        (t && ((t.out = !0), (t.at = e.m)),
          this.active && this.ui.toast(`${e.name} retire \xE0 \xD7${e.m.toFixed(2).replace(".", ",")}`, "win"));
      }
    }
    half() {
      if (this.N < 2 || this.phase !== "fly" || !this.myBet || this.cashed || this.halved) return;
      this.halved = !0;
      let e = this.myBet / 2,
        t = this.R.payWin(e, e * this.m);
      ((this.myBet -= e), this.ui.toast("Moiti\xE9 retir\xE9e : + " + Q(t), "win"), this.S.coins(5), this.refresh());
    }
    click() {
      this.action();
    }
    action() {
      if (this.phase === "wait") {
        if (this.myBet) return;
        let e = this.R.placeBet(this.ui.bet);
        if (!e) return;
        ((this.myBet = e), (this.cashed = !1), this.S.chips(), this.refresh(), this.cast({ a: "bet", name: this.R.myName, b: e }));
      } else
        this.phase === "fly" && this.myBet && !this.cashed
          ? this.cashout()
          : this.phase === "fly" && !this.myBet && this.ui.toast("Vol en cours, mise au prochain d\xE9part");
    }
    cashout() {
      this.cashed = !0;
      let e = this.myBet * this.m,
        t = this.R.payWin(this.myBet, e);
      (this.R.announce("Retrait \xE0 \xD7" + this.m.toFixed(2).replace(".", ","), t, this.m >= 8),
        (this.myWin = this.m),
        this.refresh(),
        this.cast({ a: "out", name: this.R.myName, m: this.m }));
    }
    refresh() {
      let e = document.getElementById("cr-go");
      if (!e) return;
      let t = document.getElementById("cr-half");
      t && (t.hidden = !(this.N >= 2 && this.phase === "fly" && this.myBet && !this.cashed && !this.halved));
      let i = "<kbd>Espace</kbd>";
      this.phase === "wait"
        ? ((e.innerHTML = this.myBet ? "Mise pos\xE9e : " + Q(this.myBet) : "Miser " + i),
          (e.disabled = !!this.myBet),
          (e.className = "big"))
        : this.phase === "fly" && this.myBet && !this.cashed
          ? ((e.innerHTML = "Retirer " + Q(this.myBet * this.m) + " " + i), (e.disabled = !1), (e.className = "big hot"))
          : ((e.innerHTML = "Prochain d\xE9part\u2026"), (e.disabled = !0), (e.className = "big"));
    }
    explode(e, t) {
      for (let i = 0; i < 90; i++) {
        let o = $(G),
          n = $(60, 620);
        this.parts.push([e, t, Math.cos(o) * n, Math.sin(o) * n, $(0.4, 1), We(["#ff4a2a", "#ffc873", "#fff", "#7dff6a"])]);
      }
    }
    update(e, t) {
      let i = !this.active && this.ctx.E.frame % 3 !== 0;
      if (((this.t += e), this.phase === "wait"))
        ((this.tw -= e), this.tw <= 0 && ((this.phase = "fly"), (this.t = 0), this.refresh(), this.active && this.S.lever()));
      else if (this.phase === "fly") {
        this.m = Gi(this.t);
        for (let o of this.pl) !o.out && this.m >= o.at && this.crashAt >= o.at && (o.out = !0);
        if (
          (this.auto >= 1.01 && this.myBet && !this.cashed && this.m >= this.auto && this.m < this.crashAt && this.cashout(),
          this.active && this.myBet && !this.cashed && this.refresh(),
          this.m >= this.crashAt)
        ) {
          ((this.m = this.crashAt),
            (this.phase = "crashed"),
            (this.tw = 3.2),
            this.hist.push(this.crashAt),
            this.hist.length > 9 && this.hist.shift());
          let o = this.pos();
          (this.explode(o[0], o[1]),
            (this.shake = 1),
            this.active && (this.S.boom(), this.ctx.camNudge(0.05)),
            this.myBet &&
              !this.cashed &&
              (this.R.has("shield") && !this.R.shieldUsed
                ? ((this.R.shieldUsed = !0), this.R.refund(this.myBet), this.ui.toast("Bouclier thermique : mise rembours\xE9e"))
                : this.R.lost()),
            this.refresh());
        }
      } else ((this.tw -= e), this.tw <= 0 && ((this.myBet = 0), (this.cashed = !1), (this.halved = !1), this.newRound(), this.refresh()));
      ((this.shake = Math.max(0, this.shake - e * 2)),
        this.parts.forEach((o) => {
          ((o[0] += o[2] * e), (o[1] += o[3] * e), (o[3] += 300 * e), (o[4] -= e * 0.7));
        }),
        i || this.draw(t));
    }
    pos() {
      let e = Te(Math.log(this.m) / Math.log(Math.max(4, this.m * 1.3)));
      return [150 + 1e3 * Te(this.t / Math.max(8, this.t + 1.2)), Rt - 130 - 520 * e ** 1.2];
    }
    draw(e) {
      let { g: t, t: i } = this.scr,
        o = this.phase === "crashed";
      (t.save(), this.shake && t.translate($(-1, 1) * 22 * this.shake, $(-1, 1) * 22 * this.shake));
      let n = t.createLinearGradient(0, 0, 0, Rt);
      (n.addColorStop(0, o ? "#2a0806" : "#05122b"),
        n.addColorStop(1, o ? "#120304" : "#0b2d3a"),
        (t.fillStyle = n),
        t.fillRect(-30, -30, $t + 60, Rt + 60));
      let a = this.phase === "fly" ? 40 + this.m * 45 : 14;
      for (let r of this.stars)
        ((r[0] -= a * r[3] * 0.016 * 3),
          r[0] < 0 && (r[0] += $t),
          (t.fillStyle = `rgba(255,255,255,${r[3]})`),
          t.fillRect(r[0], r[1], r[2] * (this.phase === "fly" ? 1 + this.m * 0.8 : 1), r[2]));
      if (
        ((t.textAlign = "left"),
        (t.textBaseline = "middle"),
        (t.font = `30px ${O.mono}`),
        this.pl.forEach((r, l) => {
          let h = 120 + l * 42;
          ((t.fillStyle = r.out ? "#7dff6a" : o ? "#7a3b35" : r.real ? "#ffc873" : "rgba(246,230,198,.7)"),
            t.fillText(r.n.padEnd(10) + (r.out ? "\xD7" + r.at.toFixed(2) : ""), $t - 370, h));
        }),
        this.phase !== "wait")
      ) {
        let r = this.pos();
        ((t.strokeStyle = o ? "#ff4a2a" : "#ffc873"),
          (t.lineWidth = 9),
          (t.lineCap = "round"),
          t.beginPath(),
          t.moveTo(150, Rt - 130),
          t.quadraticCurveTo(r[0] * 0.7, Rt - 130, r[0], r[1]),
          t.stroke(),
          t.beginPath(),
          t.moveTo(150, Rt - 130),
          t.quadraticCurveTo(r[0] * 0.7, Rt - 130, r[0], r[1]),
          t.lineTo(r[0], Rt - 130),
          t.closePath(),
          (t.fillStyle = o ? "rgba(255,74,42,.14)" : "rgba(255,200,115,.14)"),
          t.fill(),
          o || (t.save(), t.translate(r[0], r[1]), t.rotate(-0.28 + Math.sin(e * 9) * 0.05), Is(t, 0, 0, 1.25), t.restore()));
      }
      ((t.fillStyle = "rgba(246,230,198,.35)"), t.fillRect(150, Rt - 130, $t - 300, 3));
      for (let r of this.parts) r[4] > 0 && ((t.globalAlpha = Te(r[4])), (t.fillStyle = r[5]), t.fillRect(r[0], r[1], 7, 7));
      ((t.globalAlpha = 1),
        (t.textAlign = "center"),
        (t.fillStyle = o ? "#ff4a2a" : this.phase === "fly" ? "#fff3dc" : "#7fe7d6"),
        this.phase === "wait"
          ? ((t.font = `52px ${O.deco}`),
            t.fillText("D\xE9part dans", $t / 2 - 100, 200),
            (t.font = `170px ${O.mono}`),
            t.fillText(Math.max(0, this.tw).toFixed(1), $t / 2 - 100, 330))
          : ((t.font = `200px ${O.mono}`),
            t.fillText("\xD7" + this.m.toFixed(2), $t / 2 - 100, 300),
            o && ((t.font = `64px ${O.deco}`), t.fillText("Soucoupe perdue", $t / 2 - 100, 440))),
        (t.font = `32px ${O.mono}`),
        (t.textAlign = "left"),
        this.hist.forEach((r, l) => {
          ((t.fillStyle = r >= 2 ? "#7dff6a" : "#ff6a50"), t.fillText("\xD7" + r.toFixed(2), 60 + l * 160, 56));
        }),
        this.myBet &&
          ((t.fillStyle = this.cashed ? "#7dff6a" : "#ffc873"),
          (t.font = `40px ${O.mono}`),
          t.fillText((this.cashed ? "Retir\xE9 " : "Ta mise ") + Q(this.myBet).replace("\xA0", " ").replace("\u202F", " "), 60, 110)),
        t.restore(),
        (i.needsUpdate = !0));
    }
  };
import * as ut from "three";
var Jo = 0.17,
  pa = 0.018,
  ei = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "mines",
        name: "Champ de Mines",
        short: "Mines",
        pad: [13, 2.45],
        ry: 0,
        view: { pos: [13, 1.68, 1.42], look: [13, 0.88, 0.25] },
      }),
        (this.state = "bet"),
        (this.count = 5),
        (this.tiles = []),
        (this.safe = 0));
    }
    build() {
      let e = this.root;
      e.position.set(13, 0, 0.3);
      let t = new ae();
      (t.lathe(
        b.brass,
        [
          [0.5, 0],
          [0.42, 0.04],
          [0.16, 0.1],
          [0.12, 0.6],
          [0.4, 0.74],
          [0, 0.74],
        ],
        0,
        0,
        0,
        32,
      ),
        t.box(b.gloss, 1.32, 0.1, 1.32, 0, 0.8, 0),
        t.box(b.brass, 1.36, 0.02, 1.36, 0, 0.85, 0),
        t.box(b.black, 1.2, 0.012, 1.2, 0, 0.865, 0),
        t.build(e, { cast: !0 }));
      let i = new ut.BoxGeometry(Jo, 0.03, Jo),
        o = xe(128);
      {
        let p = o.g;
        ((p.fillStyle = "#0d4f4c"),
          p.fillRect(0, 0, 128, 128),
          (p.strokeStyle = "#d9a441"),
          (p.lineWidth = 5),
          p.strokeRect(7, 7, 114, 114),
          Et(p, 64, 64, 34, 10, "#7fe7d6", 2.4));
      }
      let n = ve(o.c),
        a = new ut.MeshStandardMaterial({
          map: n,
          metalness: 0.45,
          roughness: 0.3,
          emissive: 16777215,
          emissiveMap: n,
          emissiveIntensity: 0.3,
        });
      {
        let p = new ae();
        for (let g of [-1, 1])
          (p.box(b.stripAccent, 1.2, 0.012, 0.012, 0, 0.872, g * 0.585), p.box(b.stripAccent, 0.012, 0.012, 1.18, g * 0.595, 0.872, 0));
        p.build(e);
      }
      let r = new ut.OctahedronGeometry(0.058, 1),
        l = new ut.MeshStandardMaterial({ color: 8257386, emissive: 3997530, emissiveIntensity: 2.3, roughness: 0.14, flatShading: !0 }),
        h = new ut.IcosahedronGeometry(0.052, 1),
        f = new ut.MeshStandardMaterial({ color: 1118481, emissive: 16722448, emissiveIntensity: 2.6, roughness: 0.3 });
      for (let p = 0; p < 25; p++) {
        let g = new ut.Group(),
          x = ((p % 5) - 2) * (Jo + pa),
          v = (Math.floor(p / 5) - 2) * (Jo + pa);
        g.position.set(x, 0.89, v);
        let E = new ut.Mesh(i, a.clone());
        (g.add(E), (E.userData.i = p), this.clickables.push(E));
        let S = new ut.Mesh(r, l);
        ((S.position.y = -0.07), (S.rotation.x = Math.PI), g.add(S));
        let k = new ut.Mesh(h, f);
        ((k.position.y = -0.07),
          g.add(k),
          (S.visible = k.visible = !1),
          e.add(g),
          this.tiles.push({ g, m: E, gem: S, mine: k, open: !1, x, z: v }));
      }
      let c = Ge("Mines", { width: 1.5, color: "#7dff6a", font: O.deco, size: 110 });
      (c.position.set(0, 3.1, 0), e.add(c), this.ctx.W.neons.push(c));
      let u = new ae();
      (u.cyl(b.brass, 0.01, 0.01, 3.9, 0, 5, 0, 8),
        u.lathe(
          b.brass,
          [
            [0.02, 0.3],
            [0.8, 0],
            [0.82, 0.02],
            [0.02, 0.34],
          ],
          0,
          2.6,
          0,
          40,
        ),
        u.add(b.bulb, new ut.CircleGeometry(0.76, 32).rotateX(Math.PI / 2), me(0, 2.62, 0)),
        u.build(e),
        this.ctx.W.addBox(12.3, 13.7, -0.4, 1),
        this.ctx.W.ao(12.3, 13.7, -0.4, 1));
    }
    busy() {
      return this.state === "play" || this.state === "anim";
    }
    mult() {
      return To(this.count, this.safe);
    }
    enter() {
      (this.ui.panel('<div class="row" id="mi-row"></div>'),
        this.buttons(),
        this.ui.hint("Chaque case s\xFBre augmente le gain. Encaisse avant de toucher une mine."));
    }
    buttons() {
      let e = document.getElementById("mi-row");
      if (e)
        if (this.state === "bet")
          ((e.innerHTML = `${this.ui.betCtl()}<div class="seg" id="mi-count">${[1, 3, 5, 10, 18].map((t) => `<button class="${t === this.count ? "on" : ""}" data-n="${t}">${t}</button>`).join("")}</div><span class="seglab">mines</span><button class="big" id="mi-go">Commencer <kbd>Espace</kbd></button>`),
            this.ui.bindBet(),
            e.querySelectorAll("#mi-count button").forEach(
              (t) =>
                (t.onclick = () => {
                  ((this.count = +t.dataset.n), this.buttons(), this.S.click());
                }),
            ),
            (document.getElementById("mi-go").onclick = () => this.start()));
        else {
          let t = To(this.count, this.safe + 1);
          ((e.innerHTML = `<div class="stat"><small>Mise</small><b>${Q(this.betAmt)}</b></div><div class="stat"><small>Case suivante</small><b>\xD7${t.toFixed(2).replace(".", ",")}</b></div><button class="big hot" id="mi-out" ${this.safe ? "" : "disabled"}>Encaisser ${Q(this.betAmt * this.mult())} <kbd>Espace</kbd></button>`),
            (document.getElementById("mi-out").onclick = () => this.cash()));
        }
    }
    key(e) {
      e === "Space" && (this.state === "bet" ? this.start() : this.state === "play" && this.safe && this.cash());
    }
    reset() {
      for (let e of this.tiles)
        ((e.open = !1),
          (e.g.rotation.x = 0),
          (e.g.position.y = 0.89),
          (e.gem.visible = e.mine.visible = !1),
          e.m.material.emissive.set(16777215),
          (e.m.material.emissiveIntensity = 0.3));
    }
    start() {
      if (this.state !== "bet") return;
      let e = this.R.placeBet(this.ui.bet);
      if (!e) return;
      ((this.betAmt = e), (this.safe = 0), this.reset(), (this.state = "play"), this.ui.setBusy(!0), this.S.chips());
      let t = Yt([...Array(25).keys()]);
      ((this.mines = new Set(t.slice(0, this.count))),
        this.tiles.forEach((i, o) => {
          ((i.isMine = this.mines.has(o)), ((i.isMine ? i.mine : i.gem).visible = !0));
        }),
        (this.xraySet = null),
        this.R.has("radar") &&
          this.leurre(2, 2).forEach((i) => {
            let o = this.tiles[i].m.material;
            (o.emissive.set(8257386), (o.emissiveIntensity = 1.1));
          }),
        (this.chestI = this.N >= 3 ? t[this.count + 3] : -1),
        (this.bonus = 1),
        this.onXray(),
        this.cast({ a: "new" }),
        this.buttons());
    }
    leurre(b, f) {
      let c = [...Array(25).keys()].filter((e) => !this.tiles[e].open),
        o = Yt(c.filter((e) => !this.tiles[e].isMine)).slice(0, b),
        m = Yt(c.filter((e) => this.tiles[e].isMine)).slice(0, f);
      return Yt([...o, ...m]);
    }
    onXray() {
      this.state === "play" &&
        this.R.fx.xray > 0 &&
        (this.xraySet || (this.xraySet = this.leurre(3, 2)))
          .filter((e) => !this.tiles[e].open)
          .forEach((e) => {
            let t = this.tiles[e].m.material;
            (t.emissive.set(8257386), (t.emissiveIntensity = 1.1));
          });
    }
    async flip(e) {
      ((e.open = !0),
        await ge(0.26, (t) => {
          ((e.g.rotation.x = Math.PI * t), (e.g.position.y = 0.89 + Math.sin(t * Math.PI) * 0.1 + (t > 0.5 ? 0.02 : 0)));
        }));
    }
    async click(e) {
      if (this.state !== "play") return;
      let t = this.tiles[e.userData.i];
      if (!t.open)
        if (
          ((this.state = "anim"), this.S.card(), this.cast({ a: "flip", i: e.userData.i, mine: t.isMine }), await this.flip(t), t.isMine)
        ) {
          (this.S.boom(), this.ctx.camNudge(0.06), this.ctx.flash(1, 0.3, 0.1, 0.5));
          for (let i of this.tiles) !i.open && i.isMine && (this.flip(i), await we(0.05));
          (this.R.lost(), await we(0.9));
          for (let i of this.tiles) i.open || this.flip(i);
          (await we(0.7), this.endRound());
        } else {
          if (
            (this.safe++,
            this.S.gem(),
            this.tiles.indexOf(t) === this.chestI &&
              ((this.bonus = 2),
              this.ctx.flash(1, 0.85, 0.3, 0.3),
              this.S.bigwin(),
              this.ui.toast("Coffre trouv\xE9 : gain doubl\xE9 !", "hot")),
            this.safe >= 25 - this.count)
          )
            return this.cash();
          ((this.state = "play"), this.buttons());
        }
    }
    async cash() {
      if (!this.safe || (this.state !== "play" && this.state !== "anim")) return;
      this.state = "anim";
      let e = Math.min(20, this.mult() * (this.bonus || 1)),
        t = this.R.payWin(this.betAmt, this.betAmt * e);
      this.R.announce("Encaiss\xE9 \xE0 \xD7" + e.toFixed(2).replace(".", ","), t, e >= 8);
      for (let i of this.tiles) i.open || this.flip(i);
      (await we(1.1), this.endRound());
    }
    onHost() {}
    onNet(e) {
      if (!(this.active || this.state !== "bet")) {
        if (e.a === "new" || e.a === "end") return this.reset();
        if (e.a === "flip") {
          let t = this.tiles[e.i];
          ((t.isMine = e.mine), ((e.mine ? t.mine : t.gem).visible = !0), this.flip(t));
        }
      }
    }
    endRound() {
      (this.cast({ a: "end" }), this.reset(), (this.state = "bet"), this.ui.setBusy(!1), this.buttons());
    }
    update(e, t) {
      for (let i of this.tiles) i.open && i.gem.visible && (i.gem.rotation.y = t * 2);
    }
  };
import * as Oe from "three";
var ma = { 1: "#d9a441", 2: "#17a398", 5: "#e8573f", 10: "#8a4fd0", 20: "#f6e6c6", 45: "#7dff6a", 46: "#ff5fa2" },
  Ms = (s) => (s === 45 ? "JOKER" : s === 46 ? "LOGO" : "\xD7" + s),
  ti = [1, 2, 5, 10, 20, 45, 46],
  si = class extends Ze {
    constructor(e) {
      (super(e, {
        id: "wheel",
        name: "Grande Roue",
        short: "Grande Roue",
        pad: [-14.9, 0],
        ry: Math.PI / 2,
        view: { pos: [-13.9, 2.15, 0], look: [-19.4, 2.27, 0] },
      }),
        (this.seg = qi()),
        (this.n = this.seg.length),
        (this.a = 0),
        (this.v = 0),
        (this.bets = {}),
        (this.state = "bet"),
        (this.flap = 0));
    }
    build() {
      let e = this.root;
      (e.position.set(-19.45, 0, 0), (e.rotation.y = Math.PI / 2));
      let t = 2.35,
        i = new ae();
      (i.cyl(b.woodDark, t + 0.22, t + 0.22, 0.2, 0, 3, -0.1, 96, Math.PI / 2),
        i.add(b.brass, new Oe.TorusGeometry(t + 0.16, 0.06, 12, 128), me(0, 3, 0.05)),
        i.box(b.wood, 1.5, 0.76, 0.5, 0, 0.38, 0.05),
        i.build(e));
      let { c: o, g: n } = xe(2048),
        a = 1024,
        r = G / this.n;
      (this.seg.forEach((u, p) => {
        ((n.fillStyle = ma[u]),
          n.beginPath(),
          n.moveTo(a, a),
          n.arc(a, a, 1020, p * r - r / 2 - Math.PI / 2, p * r + r / 2 - Math.PI / 2),
          n.fill(),
          (n.strokeStyle = "#071a21"),
          (n.lineWidth = 4),
          n.stroke(),
          n.save(),
          n.translate(a, a),
          n.rotate(p * r),
          (n.fillStyle = "#071a21"),
          (n.textAlign = "center"),
          (n.textBaseline = "middle"),
          (n.font = `bold ${u >= 45 ? 44 : 66}px ${O.body}`),
          n.translate(0, -890),
          n.fillText(Ms(u), 0, 0),
          n.restore());
      }),
        (n.fillStyle = "#0b2730"),
        n.beginPath(),
        n.arc(a, a, 640, 0, G),
        n.fill(),
        (n.strokeStyle = "#d9a441"),
        (n.lineWidth = 12),
        n.stroke(),
        Et(n, a, a, 560, 24, "#d9a441", 10),
        (n.fillStyle = "#0b2730"),
        n.beginPath(),
        n.arc(a, a, 300, 0, G),
        n.fill(),
        (n.strokeStyle = "#d9a441"),
        (n.lineWidth = 8),
        n.stroke(),
        (n.fillStyle = "#ffd23f"),
        (n.font = `170px ${O.deco}`),
        (n.textAlign = "center"),
        (n.textBaseline = "middle"),
        n.fillText("67", a, a + 8),
        (this.disk = new Oe.Group()),
        this.disk.position.set(0, 3, 0.05),
        e.add(this.disk));
      let l = new Oe.Mesh(
        new Oe.CircleGeometry(t, 110),
        new Oe.MeshStandardMaterial({
          map: ve(o, { aniso: 16 }),
          roughness: 0.32,
          metalness: 0.1,
          emissive: 16777215,
          emissiveMap: t0(o),
          emissiveIntensity: 0.32,
        }),
      );
      this.disk.add(l);
      let h = new Oe.InstancedMesh(new Oe.CylinderGeometry(0.016, 0.016, 0.08, 8), b.brass, this.n),
        f = new Oe.Object3D();
      for (let u = 0; u < this.n; u++) {
        let p = ((u + 0.5) / this.n) * G;
        (f.position.set(Math.sin(p) * (t - 0.04), Math.cos(p) * (t - 0.04), 0.04),
          f.rotation.set(Math.PI / 2, 0, 0),
          f.updateMatrix(),
          h.setMatrixAt(u, f.matrix));
      }
      (this.disk.add(h), (this.flapper = new Oe.Group()), this.flapper.position.set(0, 3 + t + 0.32, 0.16), e.add(this.flapper));
      {
        let u = new ae(),
          p = new Oe.Shape();
        (p.moveTo(-0.08, 0),
          p.lineTo(0.08, 0),
          p.lineTo(0, -0.42),
          p.closePath(),
          u.add(b.coral, new Oe.ExtrudeGeometry(p, { depth: 0.03, bevelEnabled: !1 })),
          u.cyl(b.brass, 0.05, 0.05, 0.1, 0, 0, 0.01, 16, Math.PI / 2),
          u.build(this.flapper));
      }
      this.ring = new Oe.InstancedMesh(new Oe.SphereGeometry(0.038, 10, 8), new Oe.MeshBasicMaterial({ color: 16777215 }), 48);
      for (let u = 0; u < 48; u++) {
        let p = (u / 48) * G;
        (f.position.set(Math.sin(p) * (t + 0.16), 3 + Math.cos(p) * (t + 0.16), 0.12),
          f.rotation.set(0, 0, 0),
          f.updateMatrix(),
          this.ring.setMatrixAt(u, f.matrix),
          this.ring.setColorAt(u, new Oe.Color(5, 3, 1)));
      }
      e.add(this.ring);
      let c = Ge("Grande Roue", { width: 3, color: "#ffd28a", font: O.deco, size: 110 });
      (c.position.set(0, 6.25, 0.1),
        e.add(c),
        this.ctx.W.neons.push(c),
        (this.dealer = this.ctx.crowd.add({ outfit: "suit", skin: 10984376, hat: "fez" }, [-18.95, 0, -2.6], Math.PI / 2 - 0.5, "idle")),
        (this.dealer.alwaysLook = !0),
        this.ctx.W.addBox(-20, -19.1, -2.6, 2.6),
        this.ctx.W.ao(-20, -18.9, -2.8, 2.8));
    }
    busy() {
      return this.state !== "bet" && Object.keys(this.bets).length > 0;
    }
    enter() {
      let e = ti;
      (this.ui.panel(
        `<div class="row">${this.ui.betCtl("Jeton")}<div class="wbets">${e.map((t) => `<button class="wb" data-k="${t}" style="--c:${ma[t]}"><b>${Ms(t)}</b><small id="wb-${t}">0 $</small></button>`).join("")}</div><button class="ghost" id="w-clear">Reprendre</button><button class="big" id="w-go" disabled>Lancer <kbd>Espace</kbd></button></div>`,
      ),
        document.querySelectorAll(".wb").forEach((t) => (t.onclick = () => this.place(+t.dataset.k))),
        (document.getElementById("w-go").onclick = () => this.spin()),
        (document.getElementById("w-clear").onclick = () => this.clear()),
        this.ui.hint("Big Six : \xD71 paie 1 contre 1, \xD720 paie 20 contre 1, Joker et Logo paient 45 contre 1."),
        this.say(this.dealer, "La roue ne ment jamais. Presque."),
        this.refresh());
    }
    leave() {
      this.state === "bet" && this.clear();
    }
    key(e) {
      e === "Space" && this.spin();
    }
    place(e) {
      if (this.state !== "bet") return;
      let t = this.R.placeBet(this.ui.bet);
      t && ((this.bets[e] = (this.bets[e] || 0) + t), this.S.chip(), this.refresh(), this.cast({ a: "bet", k: e, name: this.R.myName }));
    }
    clear() {
      if (this.state === "bet") {
        for (let e in this.bets) this.R.refund(this.bets[e]);
        ((this.bets = {}), this.refresh());
      }
    }
    refresh() {
      let e = 0;
      for (let o of ti) {
        let n = document.getElementById("wb-" + o),
          a = this.bets[o] || 0;
        ((e += a), n && ((n.textContent = Q(a)), n.parentNode.classList.toggle("on", a > 0)));
      }
      let t = document.getElementById("w-go");
      t && (t.disabled = !e || this.state !== "bet");
      let i = document.getElementById("w-clear");
      i && (i.disabled = !e || this.state !== "bet");
    }
    roll() {
      return { idx: Ke(this.n), off: $(-0.34, 0.34), top: this.N >= 3 ? { k: ti[Ke(ti.length)], x: [2, 3, 5][Ke(3)] } : null };
    }
    spin() {
      if (!(this.state !== "bet" || !Object.keys(this.bets).length)) {
        if (this.online) {
          this.cast({ a: "call" });
          return;
        }
        this.run(this.roll());
      }
    }
    hostGo() {
      this.hostCast({ a: "go", r: this.roll() });
    }
    onNet(e) {
      if (e.a === "cd") return this.onCd(e);
      if (e.a === "go") return this.run(e.r);
      e.a === "bet" && this.active && this.ui.toast(`${e.name} mise sur ${Ms(e.k)}`);
    }
    async run(e) {
      if (this.state !== "bet") return;
      ((this.state = "spin"),
        this.refresh(),
        this.active && this.ui.setBusy(!0),
        this.dealer.play("point", 1.4),
        (this.top = e.top),
        this.top && this.active && this.ui.toast(`Top Slot : ${Ms(this.top.k)} paie \xD7${this.top.x} ce tour`, "hot"));
      let t = e.idx,
        i = G / this.n,
        o = e.off * i,
        n = this.a,
        a = -t * i + o,
        r = a + G * (Math.ceil((n - a) / G) + 5),
        l = n;
      await ge(
        7.6,
        (u) => {
          this.a = n + (r - n) * u;
          let p = Math.floor((l + i / 2) / i);
          (Math.floor((this.a + i / 2) / i) !== p && ((this.flap = 1), this.active && this.S.wheelTick()),
            (l = this.a),
            (this.disk.rotation.z = -this.a));
        },
        (u) => 1 - (1 - u) ** 3.4,
      );
      let h = this.seg[t],
        f = Object.values(this.bets).reduce((u, p) => u + p, 0),
        c = this.bets[h] || 0;
      if ((this.active && this.say(this.dealer, `Le ${Ms(h)}.`), c)) {
        let u = this.R.payWin(f, c * (Li(h) * (this.top && this.top.k === h ? this.top.x : 1) + 1));
        this.R.announce("Grande Roue " + Ms(h), u, h >= 10);
      } else f && this.R.lost();
      (await we(0.8), (this.bets = {}), (this.state = "bet"), this.active && this.ui.setBusy(!1), this.refresh());
    }
    update(e, t) {
      ((this.flap = Math.max(0, this.flap - e * 9)), (this.flapper.rotation.z = this.flap * 0.34));
      let i = this._c || (this._c = new Oe.Color());
      for (let o = 0; o < 48; o++)
        this.ring.setColorAt(
          o,
          (o + Math.floor(t * (this.state === "spin" ? 20 : 6))) % 3 === 0 ? i.setRGB(6, 3.8, 1.2) : i.setRGB(0.5, 0.2, 0.1),
        );
      this.ring.instanceColor.needsUpdate = !0;
    }
  };
function t0(s) {
  return ve(s, { aniso: 4 });
}
var ba =
  "data:image/jpeg;base64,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";
var ga =
  "data:image/jpeg;base64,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";
var ya =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAEAAQADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5eAJpwhLkAAknoBTo1z0rpNC0Ce5ltLlFEkJlCuR1X61x1q8aUeaR20qLqOyOcaBkJVlII6g0m3Fdlr/h0WUl3d3HyKZNsS92NcpKgB4rOhiY1o80S6tB0nZkFFKRzTea6DFgPvUqLmTpnmhetS2+BMpP94Um9ASuy7fYeAL5ITaOorPQZNdDqUkCxsBsfcmPpWEMLWFCV47G9eNpbnb+D/D97qfh3VLmGFGggXMhPU/SuLli8uRkxjBxXSaJ4qudJ0uazg4SYYf3FYF3KJbiR8Y3HOK5sPGoqs3LZ7GtZwdOCjuizYx3gtWEE6qkhwydzUMBaGcFQCynpVuO7dlixAoCrjI70xYMEtjBJ710whKTd1uc1WrCCWuw25M87MZV+fPWkX5UAJIOelTeUx5OPxoaBs8itlQS0OSWLbd0LBcrEjKQ/wA3pVacGWXcO/rV1bXjcQcUj2zHnHWmsPFO6J+uyejCGPFqp3jOcFait1CXXIOEOTiho9nAUqRUkE72+/CqQ42tkdawnhpJO2p1U8bCVubQ1Ne+wTW6vbXc08oClt46VzV6oKx45x19q6PVJ9K1JI5LCKWzn8sLLExyrEdwa5iZnWXYpyRww7Vz4SLirO6t3OvESU9VbXsa3hvWLbShDLJaLcSROWAY8e1dT4t+I03i5oP7Ts4JTEoVZEPzKB2rirOy80TIJIxImCFz9/PYVLbIYJi7x7nTojcYPqaith6U6ntHuvNmtKrVjBQ6egtxeXThpYoW+zCXCsR+lVQ7FxnOCwJH41pyFBo5/eP57T7iA48vH09aoQYeUOcZHP1NbQas9NjOpF3Wu5d1dFuLya4s18q3+QeWTgg4GeKzIAzXO3cFJPU9q6TztIn8PODZXsmpmXLXY+4q/wB3FZkdmiTxZy+8AnYOfp9azpVbR5WrW0KnSvLmT31K95pr2qBvPjmDgH5OozSHQb2S3S4WI7WYjnium8U2lst3ZSWtrdRI8SZ88DLfTHarUkq/YVXd0Y4GKzjjJOMZR6lywsU2n0OJl0a6FwscaAsxAVQepqLD2kzK8eJFbDq38jXQXspgullXhkIIPvWBqE8lxdSyucs5yT6muyE5TdnscjhGKutyO0RDIodtq55PpXq/w2g0aG8Jgup5iVBlVl+Qf/XryVAQa6bw/rUlq9rZwHy1aYNKw/i9vpXHmlCVak4xZ1YCrGnUTkjvviFfadby7xpwu0+6khb5VPoa8ovZI5ZWk8oRgn7q9q39e1e4+330Iy9vLJnaegPtWLNpd5ujD20yeaQE3Ljd9Kxy2gqFNKT/ABNMbVdWb5UZj4zxTdtdCng7VWR2NsQUlELAnkMa2x8MbhLyK3uNRtIvMXO7dnB/u/Wu2eYYeG8kcscHWltE4IDmkQ/N+Nb3iXQ7fRLxraC8W62j5mAxg+lYcMZbcQOa6qVWNSHPHZmFSnKEuWW5OHB4x2qM81JJDJHtYqefakAyw7E0CFVwF2kH29qtwWe9tz8iktLM7N8i8k8ZrViiAC5U89PehJXMqtTlVkMhg9R7VK0K56N9cVaht2UjPJ9u1TC3zyTj610xR5VSpqVLa2DyDIApjRlnJKk4NadtAFc5wOD1psVuC3I4qoxblYzlUtC5SWDeCp+XPf1pTZOy8kjaQOa10tF27QmR1JPalmtwIiyEqfQc4q+Uy9qzCmhdcs4DAcEjtVKRAPunOe1bNzGT8xUBgPm9Gqh5RcjPAFZydjopu5V2+WgJHLDioTBFcnEg2sP4h/WrcuXJbH0FRiLcC2MHNQ4XWp0wrtPTYyHtLiCUrtOQcqQf1FK8k9zM7TSYbHJPetQEhwrdB09qjgVQ8rEDg8gjtXLOTi9UerRSqJWZjOCseM5561Z09mBO08+9MvkVJHWMfLnIqTTQSzVpN3hcmnFqpYvx3t5HA8aTuF3ZKjoTUZupt3yyFcDPHrU/k/I3uah2KsrBgSK5Fy9jrakuo6S9u5mj86eVwoAG5icV2IUDTI/U84xXIPCNy7RjgV2gjI06Ek8YAArlxDXu2NqSdnc5nWB+8rnZgd7V1OqwZkOK524iZZSAM12UJI5KkWegWGieFF8Qppn2W5mbBVlc4ww5zU0GkaXe6DrV5bWS28iORbjuNvXFXYzjVNGvdQSODUmjkWcDjIwcE0/TNX0nTbCDTbkI0l2JiZd3Eec9a+ZnVqOzi23p1vs3f5aHuxpwWjSS16d0rfmWXgSfwyn2uzhSzFqjrOVwTLnpmrFy39pC7tbnZtskhlhbHKn0rGvPEemvpP8AY098rQJAGjK9A6npUOt+M9KSyKaWXku7gJ5zsMAbewrKOHqyekXvp5ba/mW60IrVrb/M07y+Om2Wq3u0u8N9G+31GKzb6wtptb0nW7Cd3tL2Ylo3P3H71X1Tx3p8umxpZ2e2ZpRLcb+RIQOlZWreN/tDWL2dpHbJaMXEQ6Fj1NdWHwlfdRs3dP0tb89jGriKXWV7Wf4mH4p41e7HbzW/nVPRiNz/ACg03Ur9tRuZLhwA0jFiB0pNIZQzhuhr6KMHGgovex4kpKVW6Ne+ZWhXgVThRXkL7B8vGas3Kgxoq96FiG3avJA6Duammugq03FXJljZ4NwxtU8irVtE8/IJyT0A6Ck00K7NG6gBhj8e1XYQ1qzkg7umK3Ts7Hmyd1qTxRhE8s9Dg4HUinCNZJOUC56J7UinjIXDMOTVkA8YAXjr3NdcNDzampHFEqZ75BqWOHcqsFI5xTkVmVw68gcAVbtEUkIx54C+xraNlJswnflSFitpmVQqA7uNp7/WoLyJ7VuFKOOGU112l6YDbyyEMzEbXCdveud1hSkrorlpFGMn+VS5ajUNEczdqP4eQO1VpUEcWVU72/QVorb+fI2wfKOWzUF1GzsSuTjtjpWTfNI6I+7EyVXDliMg9aayEBsHIx0q9JCQmSP8+9Z8zPEdrDBx09qphB3ehVYkZJ6Y61NZmPLnavI5LGqryfIc9DU+nWZ1K5jskxvmYKu7pu7Vy4lLkbZ7GBm41EkZ17iWaQrjGccVZ0mAs8gx2Fd5/wAKa1hLNpme3QbwCC3erulfD46ddzi9ubaBAgy7OK8epm+G5GoTue5Sy2t7TmmrHIRWDHqDjIpP7LkadsKfyr19dC8F2ekefLrkPmhxnkZ/L0rGGo+CtO1Rjdaitwgx/qgcGvMjmspN8kG/kzv+qQXxSR59JpkkTqrJyRXRQRzXVvFbwWjswwCa2/E/jLwD5y/2bbTOqqCHXrn0OaZB8atH0yZTYaFlABu34yx71bq4qok40n89DKSoR3mZUvhC/vXm8uIh4xkqwPI9q55vCeoXF0IorWV5GONqLk12GsfH65ubjzNP0i3tlxgq5zkVyWpfFXXLy4aaD7PZEvvAgXBHtn0rehDMLu8UvVmMquDS1bOUl1K9vpFeaeWSQcAk80+2s7y8nEEMMssv9wA5pNEAOp2ucY81etegxWFxaatqex4ra4uVBtpCw6Z5r1cRXVH3YroYYLBPErnk3vb8L/8AAOIh0HUJXKC2cESCMgjGGPatC38H6pOiP5QVWLLkngFetdql/YTXc0T30Mb27xySOx4cqBnFRaf400y1tmgnkLJKZScD7hPQ/jXDLGV5L3YnqxyzCwfvz/FdzlT4TaHTBdXF3HHOw3JARklc4zSeKfDEGhW0GJpnnkUMQUwvI7GtpvFultpjOQ5ujEIvKK5HB+9msvxX4ksddt4PLF15yKAd5+UYHarpTxDqLmTtczxFHBxpS5Gm7K39dzjiuGxUthKIWbcCaYxAbPFS2s8EW4yruJORivWlrE+cSXMahnV1UgHIXdT7Qhj8zYBHUUs+rW2oWyQwWqxNCuCw/iFGlQNO3AOAcVhSva7VhYi3R3LkCGJ1A5Y88dq2fL86E8HzP4h3p1vp4RQ+089P8atmCQuCicHqx71s1zbHlymkU0jVsBnxtHSpkKoyk4P49KtjT1lbCrsY8Fexqs1o1q5VkYEHBBFb02zlqWJrVGbeMAkqeTVmzVQOcEjkD1NQRMwwh54OM1ZsGiZQhJOT09TWik+axm4rludL9pMOmkxxBXdRyCcr/SueubV7jcN3znnOM5+h71oxLuTZh/LBztB7+/tT5IXkkBjVWzxjH3a15OrMnUsYUtmiQLGhIAyWYEfM1QrpjY3D5AvUnvXYjw4sFt9quWVB/DuOMn6Vzmq65ZWO5IRvCnr/AHvrSUOXYcpuT1Mq50/5jk8n8q53VLNohuBzjpWlc+JUcHbgevoKz5NUiuQysVIPXFRJm1KMk7mA3Cc/SpLWZoLlJVYhkYEEUl0gSbCn5eoqEHnA6k1lJc0WmenTfLJNGlP4l1mZXifULt42bJUucE+tUZLu8lJMkszk/wB5yarPe4Zhg8HFRNdn0rlhQUdopHpSrt7yZbLysPmI/Gm+W2fvqPpVM3T+1J9plPetPZszdRF4x5PMhppWMdSxqkZJW7tTcSH1pqm+5LqLsXswj+H8zTTJGOyiqyW8shwqsx9BzSG3YHB4+tCiu4c77D43KHIOCO9WWvppCGkmkdh0JbJFdXo3hS1uraKRoHYsMmt+PwtpVp5fn26JvOF3dzXnVsyoxdrXZ3UsHVaveyPM/OZuzGnhJ36ROfwr1mDTNFjAIjtx823kd6sm201JEjRFJbP3U4AHrXLLN49IG6wEuszyFLG+k+5byn/gNSjQtTkGfs0mPevWRHCXiWCJpRI+zcgGFNWrjRtoPzH8qzecSX2UWsuT+0zxG+sJbBwtwhRiM4qqrIevFdV8QLYW2pRqCTmPPNcjjmvcwtT2tJTfU8nEQ9nNxXQ1dJKGSRQMkrmur03yNPh/eFSfvEfWuO0pvLvosnAY7Sat6nev9pmQtsVWIJqJwvUsRPWmds3iCEfKhUg4zj0rQtNTguWEYIwfTvXl0V3Cys3lXDKmNzg9K0rK6WQD7Dd/OOfKlOCfoav2bWxxTp9z1qCzQxAxEHvj+lF1Y/ao8lAHUEkd65Hw74paOf7Pd5ilXhkcfrXf2t9DPECxDKcDI611UZN6M8ytTUWcnOuxCCcEkD/epbWVYW+6cj9KvavAoldgoBzxVOAhSCxzk11eyTaZyus4xaNq1VpmUKxIPc9SK27ZrfSozcTjJXjaeorLsZkiiVyQoHNc14x8UtgwxNuLHao71o1Za7GMLyl7u4eJPFN3qd59jtXMk75VRnhB/Sua1afTtHUo0p1O+Awyqf3cZ9DWPfas+mh7a2kzdSczTjqg/uj3rZ8M+J/DmkeFtVtL3Rftup3Q229y7fLBnqcd2965pzuevQw9leRy11rt7IflEUS9lVc1UXU5Hf8AegH/AGlGCKZdM3mHepU+hGKjs4zLdRoOcuKg7FCKRqvloRJ60xfvAYq/PFm13f3tx6ehqjGCFdueB1rKcrJmlFc1mU/LUkk55NKI0z0qdEKpwAQ3GDUUQyo4xWfMdNhVhLDKxkgd8U3G3jGK2NOGLSRd2OaoXif6UwB4rONS8mjSVO0U0NtLSW6LeXt+Uc5qGWNon2tjPtV7TwiCQPIE471WuVUuCjBhjqKak+awnFctzT8MzXcE8rWlxDA+PvydqoasJBP+9kSRjkll71c8PzvazSTLYJdgYyHGVFVdWm+1T+YbdYDz8q9Kyiv3zdjRv9ylc9c8Kwo2mWvIzsFbt5piXiQqqA7WySR04rI0u0Z9BsGileE5AJTuOeKs2NxezXkMd4zJEJsDnG4djXx9W7m5J9z6KDSiotFW48IXF8FMm2Fo5Nybe4Hc1e/4Rq4Missyqpz5mPSrmsyXMesTiOCWVjCViKnhQRVazN9/Z81o8E32t7by1J+7nJ6mpdSbincfJFPYsWOjRaXHEqMqosnmbS3WnXl/b7Ww8XDbCN2efSqkenXh8ky2zu8dt5DEt/HnqP8AGq72E9tahPs8hnjuN6s2MAevvU8qbvKV2O7Sskec/ExXGrRbwB+77VxAFd58U3Vtai2nOI+a4Qd6+yy1/wCzQ9D5zHL99IuQKhjVg5DgggAelSamry3ZlYAr988dyKns4h5AZYctg8+lSSRma0jZQNzoce5Xg/pWvP75lKPuGQjEqEzhW5xnAP1qS1ETOBMuVB6j+hqo3ysV6elIJHThScZyMV1JWOWTudbrE2nLPDbWmpPeReWphvJU2SRP3if1HvWr4d8Syxsbe5Yh0OMVwAlLgiQZz1NaFpcyT4YHM0I693T/AOtVW6o5atNSVj1eS7F2EZmDue9R+TIVLgFQhznt9KwvDd79rVVy2e5rvLOzia3mbJ+RdxXs9dsJ3VzwalNxk4s5y/1g2lq2flc1wN5qD7pr2Q7tvyx5/vGug8UfL8sf8Z4FcXrBZJY7XBwg3fjWVaV3Y78DSW5W3oI2MgZpy27dnjHfNRLPgFsfNuBB7AelLHFz8xAz1J7UrIAdkeX54wOtc60Z671RFNPJO5eRizE5JNaWk2rKhuSOWPlxD1Y9T+Ap9tobRgTahmFDyIv+Wkn4dh710On2TEfbJowiqu2CPsq02zKc7LQr3qCOFIz0SMj8aqfYXj09JW+RJW4J74q2MX96kROBI23Poo713/xN0rRLTw3oj6c5WcoA0Q6EeteRjMZy1oUu/wCh6eBw37lzfQ8ztbZbmBlWRQY27jrVZ7bynVa2NAtRKLlWAEhfC54puq28UIgZGBbcQyjtg1XtbTcf62N/Z3gpf1uc/fBopmUMw46A1LYwtJGpyST61YvYrV5lZ7gbnQkqB909h+NTaHGrgArjacEVvKpancwjT/eWIBYRzTkSuUAHWm/2f9njUjJVskE966H7IgDzkKf3gTB+hqjKheHrwCcD0rCOIb2NnQSYuhOkEFyrTLGzkYBOM1nakyO4KurYJHBqpfKFdc9ahtFy71vClZupcxlV2p2PoTwlao+k2e4swKA4Jq5qGppYzXK+XAEgj3Lv6lqpeGJzZ6FbzzOixpGMn8atz3Gl3F9LLLbzySLtibC/Kc9K+Hkr1JNq59QnaCSH22vTTLJIYo1RLTzs4+8e3PpUbaneXFglzFcRrutDLsRMndn1pwvNIj82RklTynW3ZT0OTxx6VPNd2kcE/lafLJGGEHygAMD6Umktoiu+rIZLi7DCGW6ZGe13xlQM7u+auxRMunQ+Y5lcxgs7dSazzqdhA4YWci7UMbv/AHMfw1BD4gj1JbYW6P5MpK7y2AuO31ocJNaIakk9zzL4rjGtQ/8AXKuCUc13fxTTbrcQBJ/d9642ytvtMoUnao5ZvSvs8uajhYt9j5vGpuvJI0IJXhhWPaBnPNPsz5sLQhtrI25T6f5NTi3e1gileBjEW4kPQimQ2pS6aZQXiY4z060Oad2PkeiM+604XUjbCsc/dDwGPqDVJrO4t2xLBKPfGf5V1VxYK5WO4RkZhlGxjK/1pi6XdRcQ3LsnoGxXTSrqSPPrLkZzrR+eg8uJlbABVVPze5pbeyu7W4SYwyKq9dwHI711EVlcjh5Z+P8AaxUy6SG6hunXPNdMdtDjddbMb4WPkXR8s/KxyM+ler6cgl0i9JbB2A8DrXmFhCIbuGNR82a9N0nP2G4iBBzHkj2rWlLVo8/EpOSZ51rMJmvGkOMR849TWMdF+2vLvgdmkfdydqj0rp7+DbdEOvyucgjoa1bOGCNfMlAOBgA8c/4VckpMKNR042OB/wCEd8ogfYIWPbLkj8aswabfIcW8dvb54zDHz+ddjcNbRrlUCdfl7YrKu9bjtlIQKuBjjiplCyuaKu5OyKMGgwWrfaLt/Ml6kMc/nWdquqefL9niYKgOCR0AqpqviOS5JVWwDxWbbO8hd+yDd9TXLUk0j0cPR5mnMv6c2NRjxyd36elbPiHWLqYwxSHzEiGFDD7orK0JEuLhnZ9sqjKqB941sasxfyhtWNo1xISOTXkVXH2yutj3aafs2kyjpO27kO8mMuxYn0FVtYjjhjV1JIVjknvXVaLZwTJ/aJdY4w2xgoztHrisPxRpVxJcpHbQvOm4khehqKdVOr2LnSap9znEgN5FcXQ8pfLAABPJ96l0a8jicxyHaxOd1Qz6VdWiSSz2rpGMjJPSobC3E0gUBi2M8V6bUZQeuhxJuM1pqdDDfqZdgTcpfdnOCeKZ9oRgAyY5PNRJpjeYBslZcdhzmmwwOmdwbPowrj5YW0Z03lezNDT9E/ta6WOO3EjE/ePQe1Ub/SWspZImiVHU9u9dR4Rvza3cUJihkjLAskj7VP1NUtei33lxMm0BCdio2QOelcsMRUVZxex1OhB0+ZLU7Wzcah4et7IMYQyjc2ewNbsMhWBozMu4sh3Fv7tfP0et6lGgVbuYKowMN0pG16/PW9n/AO+qylklSTfvIlZpBfZZ7tNplvKk0ZugqSy+c2G53dqtRTCKI2730bRBw6AsOMV8+/2vfOcfa5z/AMCNSGfUNwDPPkjIyx5pPJJ7SqfgNZnHpA9yuUsnuDK19GFYkvHvGGPY1nP/AGdaRpHBexJEknmmPcMM1eLSXVwGKvJLn3Y0iNPOwVPMYntk1pHJWlrU/Ah5mm9IHU/ELUFvtZjkDxsAmPkORWFo8kau6soO5u/pVGZJIpCkqMGHUHrViwtmZxgkBq9WFGNOiqd9jglVlOrz2O2vdRs59CtrExlHRyWfOQw7AVzU+pIJhGATFGeFHFT3UDxW8Y3lhmskQkzkeprnoUYJM6alSTdjprvxKNc8q2nAjhhjCxvj5o8VTfUJ7XA3LNH/AAyL3+tVNNshPPsJx71fl0kyWUqqSv8AEufUVMfZ0ZcsdERXoyrxvJali01mOXGcH61s290jrnGd3SvPI5Xgk4PP866LS78yKF3cenpXqRdj56rQtqi/qLXVtMJ7RQ87DKKf4sdvrWtZeMJJNO81EO/yyGTod392o4cXKqGAz2PofWn/ANmot1HcBQN7jIA4J9aOZp3QkoSVpdCHQ7XVJ41fUjlpWMwB/gTsK2JWMMXz8oOh9fatKTy0gYY5lOWY9zWLqVwpR13DaByP5V10nZWOGt77ujI1fUyiEA4UdDXF6lfySSHLE57f41taoxfOTnAyKxksfNcAnJY5Jqakrs68LTUVdlBFZjk5rW0y2W4Jt23AMpclevFQPEkfHQf0q5owaWSeRDtOzA+lcWJdoOx62F1mjY8EC2ttXhnmRXWGQOQ5wDg9K7DVdIl1+3lnis0F7dXJfcDhFj7AVwelfKzJ5fmFsjFejaPNqLRQEQnyljHy5+9XzmYzlCftIvXzPoMFCMo8kjmL6y1TQhJEY1ghk+UjdkN7ZqvpWpX8izB0dsMMMo6Cup8ZNFJp8LTxMQW+6eorP0q0EdtceWHjXaprKGJU6PPOOrNnQ5KlovRGB4muXuNKuN0TR4I6965fQJxBeh2zgLXYeMFK6NJ17da47QVDX6AjOR0r2MJZ4aR5WIuq6Onsr1/tDzLcFAOgk71U1SUyWcpGRuOavpYrIjI0bEHkb+x9qqXVt/xLZWPY1jGUbprub8stUYMJcuoBb86kBdRJ8zfnREh3gVP5RIYYrulJXM4QZlrbsYDIGUgcY71RcfNWmv7uAkBazW5cn3rrptts82olZFzS7UXNwqu2xM8t6V1SaebqZ5WJkt7ZNu5RzXOWBeOAlV4Pf0q1a6hdIpiikdQ5wea48RGU5Nxex1UJxhGzRV1OAGVnjO5R3qfRbKW6dSjBeepq9daXKIpZUXciqCx9KpW6tHF8r7UyDnOKFU5qdosbp8s7tE3iTSprC5YSklxjdznrU+g2DzmAgck8VS1S5Z3Cl9/Iyc5zW3oOtpYCxaBYhPG+WMv3WHvWVV1FRSWrLgoOq29EWtc0x7WONXBBJ9KpWPh6a7uSEUt9BW/478SvrE8TFrJCuCVg6VB4U8Yy6Jq63KfZmUYz5gyK4YzrqhzRWp2pUva2exSt9Lk09pZJFIKEjbUqTSNalXGAAceopviXxNNqVxduZYN1y+792MBfYVQldP7CG2+Vrgtyv8WKcYTmlKpu7FTnBNqGyRgXMe6Qv2J/Wn2s/wBn+cHBz+FWo54pbf7OYgrAYaQ9/cVVmh8iQoSrjrkdCK9inP7LPFr0uq2N+w1iEIGlnVVHqa2oPFmjSQ+W8zh1Od2OCPSuNto7VSG8lHA6qa14dW06BCP7KikJ6kIOK2TPOnSj1Ny48b2lwcRWk5wNp2Anism/1Oe6BNtZ3Az/AHxgCrK+K3eJYILRIFXgYUAn61BLeBuZGLseg9K1Umc8oQT0RlSF9pE42tt6e9QowiQsepHAqe9LyYLgAfrWRf3W99kZ9jSerN4R0I5ZTcSbByAea1NGlaG7SEf8tz5fNUrW22puYYzW54W0xr/WI3Zf3VspndvQAcfrU1YJxaZvRqOM04kugNHLqrQjKyRuysp6g16v4f0tpLe2kG4/KRXi95dyaP4oF9FjLtv2+oPUGvU/AvjYLNGbvUbe2tY+RHtBYg/WvlM7w1XlU6ex9PluIjrGW4/x7bmGyh3KciTnisiw1ixtYJhezrCWRQobvUnjzxL/AGrlLfVIZ4c5BKhW+lcL4hu0msoEaOKWbAxJG33QOxrHAYN1KMadTTX+tzbE4lQk5RNHxdq1jd6XLFBcI75GFBrmdBUC8jJ5+U59qoGJ3Ej+Wc5/KtfTr9fs8FrJbxxGNW/fg/M2fWvolR9jR5I6nje19rV55aHW6VBqMjMqRiZihKEDPy1DKIDpU1u86faSfud2NVdFuIbZGY69NbvsIASqkU8MF1vM0d0oP3zw1eb7OTk/Lyf6noRnFW8/MW00qSSZFCEk9BSyWLxu6FTn0rufAOseHxOW1S2ZiAdpVx17daxvFGu6Qbgvp0DRupOS7DB5rKOKqyrOnyM7nRpRp81zzYlmTGeKptkGui0jU7K0ZEuLNZlB+b3rP1q5tribdbwCFdx4HpX0EKkubl5dD5icFy83MbGkRwXNkttJsilI/dSHo7f3W9M9jUMFrcLLIi2c5kiJDoqElT71l2UrShLcuEVmALN0X3r3Dwr9gjtFR2LkLgt/E5x1J7152MrvDa2vc66MVVXoeOzalcxxTxMWXf8AKQe1Zk0zpCYRypIavTfHPh+znu0ukSJpX4ZVmEeffpzXMnwuTjFjG59HvFP9K1w2Jpygp2tcwrXva5yJLgjKnmlDt3U120HhB5GHm6RaYA/5+xWnffD4JbW8sOi2UQZcu8l6ACfauxV4NX/r8zlcrPc83Ln0agO3TBrs5fBskfL2ekRj3vh/hTY/C0BIDQaTnP8Az+f/AFqj6zD+rf5jUvM47efQ0GU+9dyvhDTmi3zGzjByqeRPks3pWfrvhWy0u0ll8+aOdMYhYZBJ7Z9aUcVTk7IbutTlxO2e/wCdSwO0kioikljjFMMLAZwcetaWi2pkvEIHG1sZ9cVrUkoxbNKalKSiEMG9tobBBxXS6XpluMGT5s9RXHxzPE5bnIJDD3rWs9aaIAEc/WrhozhxEHJe6dsum6Z9mLBFDjoc9axtQigtskMCayz4gaNME559az7nWZLjPrnj0FbuaaskcNPDz5ryZFqd6S5VDlscn0qpY2rTy57Dk0xkLtjOWJ5Nb2kabLK0cMETyzSHCIgyWNKKOmcuVWQkVnJcypbwxu7MQqqByxPYV6JHoieG9H/s4bWvZ8SXbj+Adkz7VreHfCMfhO3FzcBZ9XkXgdVtgfT/AGvesfxneLpOj3ErOTNJxnPJJ/zmuerPmfKjow9PlXPI8n8QXQuNXmkX7qtgfhVeC542nr2NVZmLSEk800ZBrVwTVjSNRpl2Z3Viroyt71F5uOxFasUaTwormM5HcZP51Wm0443QuHGAcdx7fWueNSOzOqUJbopeb9aQy/WleMocEEH0NNKVsrGDbDzB70vm+5pm3ml207IXMyZbor0JH0NNeffySTUYWneXmlyofOzQ0q0+0zjJwpYDJp/iDSm05l+cOrE8jtWnojx2GqWQhWOfy3DMkn3d3v7Vo+LJl1K7nmdYUeSXa0Ef3UPqDXE68lUWmh1KjFwfc5XS7M3b+VuwW4FeheGba6gnW2u5/KOdiy4JVvqa5Xw+DpMiSyoreadik9q9W07UrDWPDI0+aQWUjXJEMaLkrx1JrizCq27WvE3oUFKFlK0i1J4e0a9Aku7qGQL0MxO3Pt6VW/4RPw0xZIbqwbHLFsgiucW/m1AyWhm8yeHgqp4Zf7wHr61Y0q2HmGGRvnGSpP8AWuPklGO581OdanN05vU6TTfC/hZJf393ZBCeSrNXS6l4f8EXFtDIb6E4XCo7E498VzkGnRzIqlMvkZK96u3OiKsK5QqAOD1NZqq31ZjOvNPWRUudB8Kx/P8AbbIA9PlOKjg0Xwmz83tsxP8ACkff3qOfSuhYEgYOMYzUVp4ckuZwyLgHOAG/nS54pasuNWpLqaEmneHrW3kvFlj8uAfKu3AQjnIrybWr8a1NKUPAc+W7/wAQ/vH3rf8AGutCG4/su3/eCIYcj7ufeuLlk8zbtb94G5PYD6V3YWk0uZns4SnLl55u5FOwt2+ZFJYfhj1qbS5x/a9oq5O/c34Y4rLv3UkKrEknJqtDcyW0qzQuUkXow7V6qoc8H3NZV1CfkbGv2P2e4e5iH7qQ/OB/CayCeCOtaUfiJ5B5d1GpDcMwHB/Cql3ZhAJ7U7om6LnkfSqoqUVy1DGvyyfNAgUAjNTxCqaud2MHPoK1LKG2R1bUbgwQ90QZcj+ldL0OWzexo+GfDl74j1FYLKEyc/M5+6g9Sa9z8MeFbLwvATbAXF+ww9yw+77L6CvMrL4qaboFkthomiP5I6vK+0ufU4rvvAXjtvFcV6ktlHavalR8jFg4P1rOXNbyKhCN77s27zESlm+dz1Pqa8T+JOs/bdSazRsxWv3veQ/4CvVPF2sx6VptxeO2BGh2j1btXz9fzSTOzynMkjGRz6k0qUdbmk5dCjtyacqcgY70qrmrVhAs93HG6OyZ529RW8nZXM4q7SNgJuhUyttRk3RFR91qiidmHzkRkHL8ZLH1Aqw0zlUOyQxRDaobt7Ve1Ky046fFd2PzSyAB0c5MeOMD615jlbR9T0l5GfdNHeXGZlZgy+mDnGAR61DNp0KMihVJKhzjrip2k3W6S+YDKhKoGHKD+tRLI1rIVmGw/ewD94mlG62KlZ7kT2VmxZsNEudoB55qA2EZTcjI+4kDB6VeVFcszSqjAgbD3J71DJZ7YjEvLZ3Bl6YrSM33IdPsilLYlGQKGywyB61o2OoLZ2t1AbWF2mi2FpBkp7r71Yl06e7tZry1QpFZxqHOeSSe1YpiaT5ufQg96qMlUVm9jNxcNiWF5jGksSnJfBIq3bXjtdBJRlUbc2RV/TLVLt4rO3uYxHFyC3G9qVreS3vpojCJuu7aM4xWM6kXdWNo02rO4aiYNUspJ7WIRPAcgKevvVddTv41jCM6SKcl81eh0pRFHNK4VycrAh6j1NdMvhyOLQbTU7yNHtHn2zGM/Mh7VzyrQgrPVGypTk7rQ4qHVJdPure9t2ZZ0Ocn+L1B9jXp9m9trunw6xYjbj5Z4x1jfuPpXJ+KNE0o3QXSJjPbGIOzEcxN6Go/B+uyeFdSZZWE1rJhJ4x0dT3HuKmTjWgpR3PKzLBSlqt0eu+HYPPkUKARjJ9cV2U2jw/ZA21846kda4yyt3sJku7VhNZzKHjlBz8pr0e9v0/4ReKVY2IIOHIxmuBwWp87GO/Mec6ikhukjUlVzgDFVvEmsr4T8PtsVVv7zKxA9VXuxrYthHB52p6k6xxQLvG48sPTFeZ65rH9t6891fTSQwXMbBWK/wCqUDgD8cZrFQXNqtEerleEdZ80tkcrHp895dTxEltqCedlYEhOpP8A9asu9gtjBLPAGSBHKpGww5H94+1dFD5b6RcJH5UCwndcT5/eXWeFQD071y+vyfJhX3F25A7AV6uHlKVSx9JVioU7mGC0j9+fSopYZEOdrVOytDskHGelE0jyLuU8dT7V7sdtDxZ3vqVBIG4bg09VfK7X6cjnpShB12bm96UQyEZxiqJJBLcwur7wGPfAzURkCsTnJ7knk0pUbgJQSPUUpswo3qdyHo1CSG2xI5MuM8816p8HZdk+srz83l/1ryqJfnUY716l8J3jsrDV9TuDtgT5mY9MLUVPhHDcZ8U9ZE17b6TE/EY86ce/8IrzmY75CfWtO+v5NVu7vUZv9ZcyFseg7CqHlg804qysJu5CEx05rc8PW0aTRSzs0ayEsD2KjuPesrYDnH0rv/D+r/8ACK6NcNbafFePfxG0kuZ4yY417hM9G561z4qdo8vc3w0Lyv2Me7e28wRzWV5AsS7nGfvntx2qtKRJbR4BgEh+QHuP8asNbtsMlxcusoRtkO0lj6fXvVdJXS1Sd4AywHGXOeWrijqjsd0x9vbpNaHzoYYzbqS0zMdxOeOO5qNY/MAfyWuS45YDCKe2D61oWVuZrdlVhFO3MzSHahU9NuaYN6u9qseYeigdIj3YHuTU82rKS0RkG3LblCBSx2ozcGoiJoiU3vEdu1lPrW/PpMkTeaiyFSACzcgDuaoXNvM+F2kI/A+XlgO+a0jUUiXFoqQXcYBx5iADaxV+GPuKmWSOa3SNYgqRE/MP4ieuabHaAyY2qoH3i44I9RVW8EcAPllmOep4/Gq5U3oHO0tSvYTGO/OeOa6WzuS8RhsWMF6+4TyuflKegrCtbVvthOzPfmtS523cbx20BV05Yj0qcRaTQ6KauPn1SSysWjltYndkwk4POO9V49X1G5sYLW3Zym7dsz8ufU0+K0t5ApbMgC8J2z71Fcaj9nPlRIqIoxhRiqpUE1exz18VyPludNosYlu/KvbqN8qBIoGF+h9a7iTRtGvLYJLZQyR4wsiDDD3zXiiapLFN5pYcdia6PTvHM8SrkEL/ALPSreFiloeDjXXqy503oex6BokVvazWkeoFrQrm3JOJrdv7ue6mrp+1TaNDbXGvSI0k/lR27Jtfd2G6uD0Txpa3JRXYIxPLg8j8K1NR14BkufMEyK4aM4yVI6VzTwUnflONYibleqWPFsyxt/ZYWT7PZnM755uZMdM9wK5DS7K51OKJsvuBdYkJBMaAEnAPatS51SFbSae6LSzSfd3cbaxrbU7eTSbva6C9mbZH13InUt/SvPr4WcIc3Vu3ofU5Piuf93ayX9alCysTf3M9irbIJAXdmAHT+R9K5vV3sINVFqiySW0BwSw2s/1rpdLuLHT9IvXnhmluJ1/d7uEXackj149a4GaVp5XkbksSea68HByqSb2Wnz7noYmahCKW7HajeJL5e2IJGhJVR6H1qOztHu98kbCNV655zUMyNIQBzXV+D9GkuoS4j3nd8qZ+8fX6CvUk/Z0/dPN0qVLyM230J3wFVpJMbmwOgrqtN+Hd9c2hlYJE5bAjbuPWu50DQIrLR2OxWmk+++Ov/wBauosbNY4Il9Bms+aUtxWS2PDNb8GXmnowngCr3K9q5GeCW1Yo2dufvdq+n7rToLmCRZYg6vnII615hr3gWSASTWiCaPBdlx90VUajgDipHlSggE9ew+tdzqV8uheCLXQ4R/pOoESzkfwx+n1NZ1p4cikv4kKsoLg4HSq2v6gNT1qRo02QW48mNc54Hf6mtozU3p0M3HkWpnyDGEHQDFIo28GlJDZNIoDOBWxmWtPicXKvGBmIbsEZz7Yr0FPE15b2mneGroi60mJ/t0cKKNxYjsev4VS+HlrotlcWWp+ILaS7024MmWtTh4yBgZJ4681UvbkWup3cUGHEwbyjtAdYz0wR3xXkYmfPNo9GhDljcyJZJ5Jl1A5VXZgozyMmpIlhDmCWM+QvzZ6knuRUlskUotmaf7PNuYSCTO0IPu49+tPmRPtTvafu4goKMx3Djrj60nJbFpdTptF8NHxJ/ZWhafCi6vI7yyXc02IzFj5U9jUd7EbO4k0u5yjQSFBGhBTePu/N6ZzWbpd7JLe/uCse9wF2+uOea9B8aaf4el0WzudBspTaKAl1clsmaYDnaOoGe9cc5NPU3il0OPl8M32owxta215cLDH5k8ruNu7uVH93+dUItDl1HzLZE3TY3vJuwqH+59fb1rRttSmtI5tonbzEWGNmc/KR3K9wBmty0sbTTPCv9ryRs1zfP5UMMqtuZ1bIkGexxQ5yQ+VdTir4W2yFYNsawDD+Z94MOvHeuZvU3O5Yb1QZz049vWum1lnn8x8Ks7uQ2f4WPUEetc3qjhP3aMr7QOV6D2rsw9znqnRaemlPdCRb3ygYDI+9c/P6CqduVup3nglFvnhi3euWttUnt2DKFYj1FaGn3dxcsRHGDk5IraGE973noY18W1TvBanSQRW9pGcSwkZ5OeSary2NjfSeZIpHb5eA1ZVx5sSFhERjqcVUTU5ozwePc13cnLojxm3P3nudJBo2lrKB5CHGCQTk10GoeHbAWkUIiRiy7iU/hH1rzz+1JjIGY8joQa6LSfEcIws0rFT1B7mk1fc5atOaXNFlfUtFvNM23VvE0sI5JU/MB9Kv6J4heOeEu6rJGwdVfoT2zXSjWbS6t0SBACB3Oeax9Y8P2dzEbwKIZCMbh60KNtjH23PK1RfM1tV1Gy1izlaZVjJBLLnG0+ornLOc2mlXGRFi9/drIRllVeoB7ZxWK1ndxyJDJMX7bieAK3SUWyjuWS2QxMIhHg5Y4/1mK83G1FJpH02WYZ005X3IdRuYLTw3ImLl5JUCKzLhYufu5+lcXnHFdF4ivjJYrEkrMJZd0oLdWA6gemK5s9a1wFO1Nt9WbY2peaS6IfGMk/TFe1eF7GO10eMiJFcQhN2Oea8ZtI/MlRf70ij9a93sV22EES/xkD8q6a2yOOnqzasocadGnTHeteMKE49MVTiAjhjj96sq4EYPX1rJFsknH7krjqOlZUkeLOQqAGlIjH0q/dSfu+/PSoWUNJBEeiDcaYjjfG1pZ+GNGudRQRqyJ5dumPm8xuOvoOteKQgiM56nkn1PevQ/jTrf2nU7TR43ysCmaXH948AflXnO/jHSumlGyMpu7F3YNS26GVwo6sdozVYnn1FbnheyN5qtvEc5LfKAM5I5x+VOrLli2FOPNJI6q61GU6QLAmNGVAi4TapHZEHcnru96wy7RrcM8XnTlVQSHKtGfQCrviO/nub3zJY0g2ttEQIJjx6fzqa50tV0a3v5X3XMkhIcthmQe39a8ZWS16nqehU0CxW8vobbK+dNIIYxIeNxI656CtXxzpkuj6zeWlz9njeIqrLbkGMnHbHSsS03xyJcKSgU8AclSO59BmnXd82ozSeaAZCwwvU7h157iiSblca2sT6ZsjUEoQ2chQcfLjn8a6V2mKQ6jtnuEnYRpa24PyxpySw7detZ2h6S+oTmJfLKxgymR/lBI/hz2qxH4iNtqs9yc/aEtmgPk/KkIPGfRj61hJ3dzVK2hXm1Ge/u5WRi9yxGWRMLtHVT+nNX3vrrVbsTX0zw29tGXW3R8qg7KgPTNY+l3MS6Xexu5Ikx+/A/eKw6lT6H0pbSYXcqMsYVzxEjnj0yffNJq1/IZk30jyXKXEkLm4ZiVjJ+b2z9BWLfBoh8zh2P8SjjPcV3mt6UmmwQ3kd15t3PkOwTDo2Pu/QnjNcTqSABsgqO0Y6qfUmu3D1FKxy1YtHLIT2Ndtof2OxtE3M+8/MzjnmuKRW9K39KinniDqxwOMdq9d6s8etfkZ0j3UDZEdwNp7FcE1RbQrC6O4gqSf4TWZfvc2rAzIVz0bqDTbfWnhIwVYexqnLucapNK8WaI8IQSMFjkkyeBzVPVvC91pLnynZyoyyHqKt2fiPyplbBI9PStJtRbUZvNJyWOSSetS5JuyJcqsNW9DlrPVZ7cjDMCPSt+PxLLcwiGViQO1Q6npUUzGSEBZT2HRqqzWhQWwwYyYWfOMZIrKfum9OMK2q3N+wWG4iibILsc5PRT9KZf309y5WUbwr7FRRgqOmM+hrCtr2XbuT5TjLc8Vdju7rbE5dNu8sozjcfX8K83EwUpcy3PdwfNCHI9in4kUxzQq0aQtt5iUfd+p7msatDWpRLdg5Ytty7Mc5bPUVnZruw0WqSucuJleozS0RBJqNomM5lFe3WPzCBB/CM/nXjHhZd+t2QP94mva9IIeTceeB+VFfdE0jooDucBsYC0rzQiRkR+E5bFJAFLbgCSCKiFn5E8kskm5WOAAOnuaxZaJJ2V5IVVuCcmm3V1HbG5uXYKkSZbPoBk/yqLIa7A7IK474o65/ZvhaaJGInvpPJXB529SaqKu7CloeQ6zqb6zrN5qMhyZ5Sw9l6D9Kps2aaMAcDAHFJu/Gu1I52PTLNgV6H4Civ9Gt77XbbS3uVtods0joHjhDcAspPOc9a4TTIPtN1HEA2XP8ACMnpmvSr2Gx0TwTZXtrezC91MmOYRzBowqn7siZyORxxXDjJ7QR14WH2mc1YW0mq6oI/LU+axQnGAAepH07V0/i/xBca2dMs71ba4j0qHyEaFPLaQf7RHWsbw5aTvc/aJLcXMVqhkcFwo55/EgdKiuN4iuLyWMq0kuFi6cHoa4G7yOxLQZciQO0oDNviKgucBfwpNHiSbUI1mICkBST91c9T+VNuCJI2JKbSwXOThQOgFGnTRG7hacFQ7gMQMlRnsPXFEk3FpFLR3Z6X4/t7PwrpP9laZqcF6upQxySNBgKmOgwOh968qedXLQyEl1wgZfTv9a0fFOoQm/nhtJQ9vGMo4QLn0yPWsG4cReWMfvFXcTn+I0UqbtqEpFhLgpxucjcSBnjP0rf8OMv9oQrLIYC2IzKx3Bcnrj0Fc3bMXlyAqgjcSw6/4VvaCRJe2wVvLjkbLNjOfUUV0uWw6Tu7nWfEfUJV1dEa7tr6O0jEC3NigWJ/lyG927GvMdTeIOzJ5hiPQE8sP7xrf13UbS5uZTDGUs1nCKEyECj7xHvXPalhpLiGFNsUbBQxxkr2z71eFhy7kV5X2M610oTrlXU4GTzitnS9Rh09BFtQ7OCD3rBjmMcb7cjd6Uwu4KSlSu7ue9enDm5rtnm14qULJHXS3kN2rBk+U87SMiqjaDp91gkeUT0K8Vkfb5EVcgjP6/SlTWZYzjcpHoa6Oc8xUJLWLLq+Enm8x7S5wI1LneccCswXF1YSFHLEDuKvW+vTbWQyDBGBS/JPHh1De/pWbknuaJTXxakllrIPzH5yOg960LiQTWmmu3JMTk+1c4YljcsDjHetU+Y8FghBBEDYPrWU3sjopUFrJFZFTfIeTCvPHb61aWSNYD+8XfjBJGQFNZlvlYg2CD/e9PrV6KULGuYgSzHD+vHSuWpHU9Wm7Ioai5NzhmDYUAYGOKp5qW7yLh8n/wCtUFd9NWijz6jvNnReEQDrlrnsrGvZ9EAaLd0zxmvGPBx/4nkGenlmvZtN+Wy3jqpzj2rGtuVT2OisSpVTnnk8Gp5CGJO72IrOt5kUrlArAdjwac1yu1mIYMuTnsayuaWIEkJlnbI4OAa8a+KWsf2h4gSzRsx2abcf7R5NepTXi29hPdOxCRq0jfhXz/e3b6he3F25y00hkP4mtaK1uZ1HbQjLelIBTd2KFJJ64rqMTf8ADNq91eosSnzCdowfmXvmtHVbhnvypCeaTsACBf8AJpmkMLK1lOAwVNxz1iPrn+VVIMPdhnZ3QfMzN15615VR803I9OmuWKib1mZNPtRICHDK27ceAemeO9FxP9pWOSTMkgA8uX+Fj7+hqvHM9rlcJGiLvAfqqnv70yeQSKixhQSvzY5DE/yrmtdnRsV5ir5L5LYyVQZGPX2qxpYeG7AjxPkAHIJBHrxUccDsnlRYlMjiPYeCT/drUukjsNGdhfPDqUs7QiwCYEQXrub19qq99CXpqc5qWIz5eVfdI3PfrVZN7bpXOVY4weu0UXb+XcBmYM4OX9D6VBbyM0YDyLsXkBjyAfSumMbRMpPU0Y18yITb8kvsCAc4961EdbWJJHbEO/Zuj/gasyKRHjMUqHyUBfchxg/WrNvbi5wb6M/Z/LzEEbBL9AD61hON/iNIytsVLmYu6pFueMFgFH8THviqV2qJlojIzMvJIwG9cetaN7Z3GmoUmZLaR1y0WPmjHofTNZkrO0Cp5jMQMIg/hFdEPIxl5n//2Q==";
var xa =
  "data:image/jpeg;base64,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";
var va =
  "data:image/jpeg;base64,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";
function Ea({ audio: s, hand: e, run: t, FACES: i, onCall: o }) {
  let n = (u) => document.getElementById(u),
    a = s.S,
    r = {
      ringing: !1,
      inCall: !1,
      queue: [],
      done: new Set(),
      missed: 0,
      recall: 0,
      t: 0,
      lines: null,
      li: 0,
      lt: 0,
      ring: 0,
      rt: 0,
      calls: 0,
    };
  r.reset = () => {
    ((r.ringing = r.inCall = !1),
      (r.queue = []),
      (r.done = new Set()),
      (r.missed = 0),
      (r.recall = 0),
      (r.calls = 0),
      (r.again = null),
      (n("phone").hidden = !0),
      (n("sms").hidden = !0));
  };
  let l = () => {
    let u = Math.floor(t.hour) % 24,
      p = Math.floor((t.hour % 1) * 60);
    return String(u).padStart(2, "0") + ":" + String(p).padStart(2, "0");
  };
  function h(u) {
    let p = n("sms");
    ((p.innerHTML = `<img src="${i.femme}" alt=""><div><b>Ch\xE9rie</b><span></span></div>`),
      (p.lastChild.lastChild.textContent = u),
      (p.hidden = !1),
      p.classList.remove("in"),
      p.offsetWidth,
      p.classList.add("in"),
      (r.smsT = 6),
      a.sms());
  }
  function f(u) {
    ((r.ringing = !0),
      (r.lines = u),
      (r.ring = 11),
      (r.rt = 0),
      (n("ph-time").textContent = l()),
      (n("ph-face").src = i.femme),
      (n("ph-st").textContent = "Appel entrant"),
      (n("ph-t").textContent = ""),
      (n("ph-btn").hidden = !1),
      (n("phone").className = "ring"),
      (n("phone").hidden = !1),
      (n("ph-yes").onclick = r.answer),
      (n("ph-no").onclick = () => r.refuse()));
  }
  ((r.answer = () => {
    r.ringing &&
      ((r.ringing = !1),
      (r.inCall = !0),
      r.calls++,
      (r.li = -1),
      (r.lt = 0),
      (n("ph-btn").hidden = !0),
      (n("phone").className = "call"),
      (n("ph-st").textContent = "En ligne"),
      o && o(!0),
      (t.stats.calls = (t.stats.calls || 0) + 1));
  }),
    (r.refuse = () => {
      if (!r.ringing) return;
      ((r.ringing = !1), (n("phone").hidden = !0));
      let u = Math.min(r.missed, zo.length - 1);
      (r.missed++, (t.refused = (t.refused || 0) + 1), h(zo[u]), (r.recall = $(35, 55)), (r.again = r.lines));
    }));
  function c() {
    ((r.inCall = !1), (n("phone").hidden = !0), a.click(), o && o(!1));
  }
  return (
    (r.check = () => {
      for (let u of Di) t.drawn >= u.at && !r.done.has(u.at) && (r.done.add(u.at), r.queue.push(u));
      for (let u of Ni) t.hour >= u.h && !r.done.has(u.h) && (r.done.add(u.h), r.queue.push(u));
    }),
    (r.calm = () => h(_i)),
    (r.update = (u) => {
      if ((r.smsT > 0 && (r.smsT -= u) <= 0 && (n("sms").hidden = !0), !t.free || !t.running)) return;
      if (r.ringing) {
        ((r.rt -= u), r.rt <= 0 && ((r.rt = 1.6), a.ring()), (r.ring -= u), r.ring <= 0 && r.refuse());
        return;
      }
      if (r.inCall) {
        if (((r.lt -= u), r.lt <= 0)) {
          if ((r.li++, r.li >= r.lines.length)) return c();
          let g = r.lines[r.li];
          ((n("ph-t").textContent = g), a.voice(5 + ((g.length / 12) | 0), 1.5 + Te(t.drawn / 4e3) * 0.6), (r.lt = 1.9 + g.length * 0.045));
        }
        return;
      }
      if (r.recall > 0) {
        if (((r.recall -= u), r.recall <= 0 && r.again)) {
          let g = r.again;
          ((r.again = null), f(g));
        }
        return;
      }
      if (((r.t -= u), r.t > 0)) return;
      ((r.t = 2), r.check());
      let p = r.queue.shift();
      p && ((r.t = 9), p.sms ? h(p.sms) : f(p.call));
    }),
    r
  );
}
var r0 = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js",
  wa = "zone777-v1-",
  Ta = () =>
    new Promise((s, e) => {
      if (window.Peer) return s();
      let t = document.createElement("script");
      ((t.src = r0), (t.onload = s), (t.onerror = () => e(new Error("lib"))), document.head.appendChild(t));
    }),
  l0 = () => Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
function Ma() {
  let s = Math.random().toString(36).slice(2, 9),
    e = null;
  return {
    host: (t, i) =>
      new Promise((o) => {
        e = new BroadcastChannel("z777" + t);
        let n = new Map();
        ((e.onmessage = (a) => {
          let { from: r, to: l, d: h } = a.data;
          if (l === "host") {
            if (!n.has(r)) {
              let f = { id: r, send: (c) => e.postMessage({ to: r, d: c }), onData: null, onClose: null };
              (n.set(r, f), i(f));
            }
            h !== "_hi" && n.get(r).onData(h);
          }
        }),
          o());
      }),
    join: (t) =>
      new Promise((i) => {
        e = new BroadcastChannel("z777" + t);
        let o = { send: (n) => e.postMessage({ from: s, to: "host", d: n }), onData: null, onClose: null };
        ((e.onmessage = (n) => {
          n.data.to === s && o.onData(n.data.d);
        }),
          o.send("_hi"),
          i(o));
      }),
    close: () => e && e.close(),
  };
}
function Ra() {
  let s = null,
    e = (t) => {
      let i = {
        id: t.peer,
        send: (o) => {
          t.open && t.send(o);
        },
        onData: null,
        onClose: null,
      };
      return (
        t.on("data", (o) => i.onData && i.onData(o)),
        t.on("close", () => i.onClose && i.onClose()),
        t.on("error", () => i.onClose && i.onClose()),
        i
      );
    };
  return {
    host: async (t, i) => (
      await Ta(),
      new Promise((o, n) => {
        ((s = new window.Peer(wa + t)), s.on("open", o), s.on("error", n), s.on("connection", (a) => a.on("open", () => i(e(a)))));
      })
    ),
    join: async (t) => (
      await Ta(),
      new Promise((i, o) => {
        s = new window.Peer();
        let n = setTimeout(() => o(new Error("timeout")), 15e3);
        (s.on("error", (a) => {
          (clearTimeout(n), o(a));
        }),
          s.on("open", () => {
            let a = s.connect(wa + t, { reliable: !0 });
            a.on("open", () => {
              (clearTimeout(n), i(e(a)));
            });
          }));
      })
    ),
    close: () => s && s.destroy(),
  };
}
function ka(s) {
  let e = { isHost: !1, me: 0, code: "", players: new Map(), conns: new Map(), T: null, nextId: 1, on: !1 },
    t = (i) => {
      if (!e.players.has(i)) return;
      let o = e.players.get(i).name;
      (e.players.delete(i),
        e.conns.delete(i),
        e.relay({ t: "left", id: i, name: o }),
        s({ t: "left", id: i, name: o }),
        e.relay({ t: "lobby", players: e.list() }),
        s({ t: "lobby", players: e.list() }));
    };
  return (
    (e.list = () => [...e.players.values()].map((i) => ({ ...i }))),
    (e.relay = (i) => e.conns.forEach((o) => o.send(i))),
    (e.send = (i) => {
      ((i.from = e.me), e.isHost ? e.hostRx(i) : e.up && e.up.send(i));
    }),
    (e.hostRx = (i) => {
      if (i.t === "st") {
        Object.assign(e.players.get(i.from) || {}, i.p);
        return;
      }
      s(i);
    }),
    (e.broadcast = (i) => {
      (e.relay(i), s(i));
    }),
    (e.create = async (i) => (
      (e.T = window.__zNet === "bc" ? Ma() : Ra()),
      (e.isHost = !0),
      (e.me = 0),
      (e.code = window.__zCode || l0()),
      e.players.set(0, { id: 0, name: i, ready: !1, m: 0 }),
      await e.T.host(e.code, (o) => {
        let n = e.nextId++;
        ((o.onData = (a) => {
          if (a.t === "hello") {
            if (e.started) return o.send({ t: "refuse", why: "La partie a d\xE9j\xE0 commenc\xE9." });
            if (e.players.size >= 6) return o.send({ t: "refuse", why: "La table est compl\xE8te (6 joueurs)." });
            (e.players.set(n, { id: n, name: a.name.slice(0, 14), ready: !1, m: 0 }),
              e.conns.set(n, o),
              o.send({ t: "you", id: n }),
              e.broadcast({ t: "lobby", players: e.list() }));
          } else ((a.from = n), e.hostRx(a));
        }),
          (o.onClose = () => t(n)));
      }),
      (e.on = !0),
      s({ t: "lobby", players: e.list() }),
      e.code
    )),
    (e.join = async (i, o) => {
      ((e.T = window.__zNet === "bc" ? Ma() : Ra()),
        (e.code = i),
        (e.up = await e.T.join(i)),
        (e.up.onData = (n) => {
          (n.t === "you" && (e.me = n.id), n.t === "lobby" && (e.players = new Map(n.players.map((a) => [a.id, a]))), s(n));
        }),
        (e.up.onClose = () => s({ t: "hostgone" })),
        e.up.send({ t: "hello", name: o }),
        (e.on = !0));
    }),
    (e.close = () => {
      ((e.on = !1),
        (e.started = !1),
        (e.isHost = !1),
        (e.up = null),
        e.players.clear(),
        e.conns.clear(),
        (e.nextId = 1),
        e.T && e.T.close(),
        (e.T = null));
    }),
    e
  );
}
var R = (s) => document.getElementById(s),
  os = { boss: ba, croupier: ga, barman: ya, caissier: xa, femme: va },
  c0 = {
    zorg: ["boss", "Big Zorg", "Directeur du Zone 67"],
    teller: ["caissier", "M. Krill", "Caissier"],
    velours: ["barman", "Velours", "Barman"],
  },
  h0 = (s) =>
    new Promise((e) => {
      let t = new Image();
      ((t.onload = () => e(t)), (t.onerror = () => e(null)), (t.src = s));
    }),
  u0 = () => new Promise((s) => requestAnimationFrame(s)),
  Ks = (s) => ((R("l-fill").style.width = s + "%"), u0()),
  Y = { pos: new ee.Vector3(0, 1.66, 12.6), yaw: 0, pitch: 0, bob: 0, stepD: 0, speed: 0, level: 0 },
  ni = () => (Y.level ? Ae : 0),
  d = {
    money: 0,
    night: 0,
    quota: 1500,
    time: 240,
    total: 240,
    perks: new Set(),
    shieldUsed: !1,
    loan: 0,
    jackpot: 2500,
    hot: null,
    hotT: 8,
    hotCool: 0,
    stats: { best: 0, bets: 0, wagered: 0, nights: 0, chrono: 0 },
    fx: jt(),
    gadgets: [],
    inv: [],
    loaded: !1,
    stakeAcc: 0,
    hacked: null,
    hot2: null,
    has(s) {
      return this.perks.has(s);
    },
    placeBet(s) {
      return (
        (s = Math.floor(Math.min(s, this.money))),
        s < 1
          ? (A.toast("Plus assez d\u2019argent pour miser"), 0)
          : ((this.money -= s),
            (this.stakeAcc += s),
            this.stats.bets++,
            (this.stats.wagered += s),
            (this.jackpot += s * 0.03),
            A.setMoney(this.money),
            s)
      );
    },
    payWin(s, e, t = {}) {
      let i = Math.max(0, e - s),
        o = (this.has("clover") ? 1.1 : 1) * this.fx.gain;
      ((o *= Z67.mult()), m.game && (this.hot === m.game || this.hot2 === m.game) && (o *= this.has("hot") ? 2 : Oi),
        this.hacked && this.hacked.g === m.game && (o *= 1.5),
        (this.stakeAcc = 0));
      let n = i > 0 ? s + i * o : e;
      return (
        t.jackpot && ((n += this.jackpot), (this.jackpot = 2500 * (this.night + 1))),
        (this.money += n),
        A.setMoney(this.money),
        (this.stats.best = Math.max(this.stats.best, n - s)),
        i > 0 && (Z67.gagne(s, i), Z67.magique(n), Z67.on && Qs.coins && Qs.coins.burst(se.position.clone().add(new ee.Vector3(0, -0.3, 0)).addScaledVector(f0(), 0.8), 14, 0.7, 2)),
        n
      );
    },
    refund(s) {
      ((this.money += s), A.setMoney(this.money));
    },
    announce(s, e, t) {
      (this.online && t && be.send({ t: "evt", txt: `${m.myName} : ${s}, + ${Q(e)}` }),
        t
          ? (A.banner(s, e),
            le.S.bigwin(),
            lt.cheer(se.position),
            Rs(1, 0.8, 0.35, 0.16),
            Qs.coins.burst(
              se.position
                .clone()
                .add(new ee.Vector3(0, -0.6, 0))
                .addScaledVector(f0(), 0.9),
              34,
              0.9,
              2.2,
            ))
          : (A.toast(`${s} : + ${Q(e)}`, "win"), le.S.win(), le.S.coins(5)),
        !d.free &&
          is() >= d.quota &&
          !d._okShown &&
          ((d._okShown = !0), setTimeout(() => A.toast("Quota atteint. Passe \xE0 la caisse quand tu veux.", "ok"), 1600)));
    },
    lost() {
      if (this.loaded && this.stakeAcc > 0) {
        ((this.loaded = !1), this.refund(this.stakeAcc), (this.stakeAcc = 0), A.toast("Jeton lest\xE9 : mise rendue", "hot"), le.S.cash());
        return;
      }
      ((this.stakeAcc = 0), Z67.perd(), le.S.lose(), setTimeout(v0, 1400));
    },
  },
  be,
  yt,
  ft,
  Lt,
  Xe,
  oe,
  j,
  lt,
  le,
  A,
  Me,
  se,
  Qs = {},
  xt = [];
var an,
  ai,
  ri,
  m = {
    vo: 0,
    voT: 0,
    zoom: 0,
    zoomT: 0,
    seatOff: new ee.Vector2(),
    seatMax: 1,
    seatPos: new ee.Vector3(),
    state: "load",
    game: null,
    time: 0,
    nudge: 0,
    seatBase: null,
    flashA: 0,
    tension: 0,
    dialog: null,
    prompted: null,
    seatLook: { x: 0, y: 0 },
  },
  f0 = () => {
    let s = new ee.Vector3();
    return (se.getWorldDirection(s), s);
  };

// =====================================================================
// ZONE 67 : Fièvre 67, combos, chiffre magique, pluie de jetons
// =====================================================================
var Z67 = {
  val: 0, on: !1, t: 0, combo: 0, pluieT: 70, _aff: "",
  DUREE: 16.7,
  reset() {
    ((this.val = 0), (this.on = !1), (this.t = 0), (this.combo = 0), (this.pluieT = 55 + Math.random() * 35));
    document.body.classList.remove("fievre");
    j && j.fx67 && (j.fx67.fievre = 0);
    le && le.setFever && le.setFever(0);
    this.ui(!0);
  },
  mult() { return this.on ? 1.67 : 1; },
  gagne(mise, net) {
    this.combo++;
    if (!this.on) {
      this.val = Math.min(1, this.val + 0.07 + Math.min(0.16, (net / Math.max(1, mise)) * 0.025) + Math.min(0.1, (this.combo - 1) * 0.025));
      this.val >= 1 && this.lancer();
    }
    this.combo >= 2 && le.S.combo && le.S.combo(this.combo);
    (this.combo === 3 || this.combo === 6 || this.combo === 7) && A.toast(this.combo === 7 ? "COMBO ×7 · LÉGENDAIRE !" : this.combo === 6 ? "COMBO ×6 · encore un et c’est 67 !" : "COMBO ×3 · la fièvre monte", "hot");
    this.ui(!0);
  },
  perd() { ((this.combo = 0), this.on || (this.val = Math.max(0, this.val - 0.05)), this.ui()); },
  lancer() {
    ((this.on = !0), (this.t = this.DUREE), document.body.classList.add("fievre"));
    let a = R("fv-ann");
    a && ((a.innerHTML = "SIX-SEVEN !<small>Fièvre 67 · tous les gains × 1,67</small>"), (a.hidden = !1), a.classList.remove("go"), a.offsetWidth, a.classList.add("go"), clearTimeout(this._ta), (this._ta = setTimeout(() => (a.hidden = !0), 2500)));
    (le.S.fever && le.S.fever(), le.setFever && le.setFever(1), Rs(0.65, 1, 0.24, 0.42), (m.nudge = Math.max(m.nudge, 0.05)));
    Qs.coins && Qs.coins.burst(se.position.clone().add(new ee.Vector3(0, 0.4, 0)).addScaledVector(f0(), 1.1), 60, 1.3, 3);
    lt && lt.cheer && lt.cheer(se.position);
  },
  magique(n) {
    if (n > 0 && String(Math.round(n)).includes("67")) {
      ((d.money += 67), A.setMoney(d.money), A.toast(`Chiffre magique 67 ! Bonus + ${Q(67)}`, "win"), le.S.magic && le.S.magic(), Rs(0.2, 1, 0.5, 0.2));
    }
  },
  maj(dt) {
    if (this.on) {
      ((this.t -= dt), (this.val = Math.max(0, this.t / this.DUREE)));
      if (this.t <= 0) ((this.on = !1), (this.val = 0), document.body.classList.remove("fievre"), le.setFever && le.setFever(0), A.toast("La fièvre retombe… rejoue pour la rallumer", "hot"));
    } else this.val = Math.max(0, this.val - dt * 0.0025);
    if (j && j.fx67) {
      let c = this.on ? 1 : this.val * 0.3;
      j.fx67.fievre += (c - j.fx67.fievre) * Math.min(1, dt * 3);
      let f = j.fx67.fievre;
      ((oe.fin.uniforms.sat.value = 1.2 + f * 0.3), (oe.bloom.strength = ({ low: 0.32, med: 0.44, high: 0.52 }[oe.quality] || 0.44) + f * 0.35));
      this.on && (oe.fin.uniforms.ca.value = 0.0011 + Math.max(0, Math.sin(m.time * 9.4)) ** 4 * 0.0016);
      !this.on && (oe.fin.uniforms.ca.value = 0.0011);
    }
    // pluie de jetons quand on se promène
    m.state === "walk" && (this.pluieT -= dt);
    this.pluieT <= 0 && ((this.pluieT = 75 + Math.random() * 60), this.pluie());
    this.ui();
  },
  pluie() {
    let n = Math.random() < 0.5 ? 6 : 7, faits = 0, boxes = Y.level ? j.boxes2 : j.boxes;
    for (let k = 0; k < 40 && faits < n; k++) {
      let a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 2.6,
        x = Te(se.position.x + Math.cos(a) * r, -Ee.x + 0.8, Ee.x - 0.8), z = Te(se.position.z + Math.sin(a) * r, -Ee.z + 0.8, Ee.z - 0.8);
      if ((boxes || []).some((b) => x > b[0] - 0.35 && x < b[1] + 0.35 && z > b[2] - 0.35 && z < b[3] + 0.35)) continue;
      if (!Y.level && (j.circles || []).some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.35)) continue;
      let pc = new ee.Mesh(
        new ee.CylinderGeometry(0.13, 0.13, 0.026, 28),
        new ee.MeshStandardMaterial({ color: 16765503, metalness: 1, roughness: 0.2, emissive: faits % 2 ? 16727450 : 10944317, emissiveIntensity: 1.4 }),
      );
      ((pc.rotation.z = Math.PI / 2 - 0.3), pc.position.set(x, Ee.h, z), oe.scene.add(pc));
      m.pick.push({ m: pc, s: Math.random() * 6, lv: Y.level || 0, fall: Ee.h - 0.4 + faits * 0.5, vy: 0, vie: 22, v: d.free ? Math.round(6 + Math.random() * 14) : Math.max(5, Math.round(d.quota * (0.008 + Math.random() * 0.01))) });
      faits++;
    }
    faits && (A.toast(`Pluie de jetons 67 ! ${faits} jetons tombent du plafond, ramasse-les`, "win"), le.S.pluie ? le.S.pluie() : le.S.coins(12), Rs(1, 0.85, 0.3, 0.12));
  },
  ui(force) {
    let el = R("h-fever");
    if (!el) return;
    let v = Math.round(this.val * 100), cle = v + "|" + this.on + "|" + this.combo;
    if (!force && cle === this._aff) return;
    this._aff = cle;
    (el.querySelector("i").style.setProperty("--f", v + "%"), el.classList.toggle("on", this.on), el.classList.toggle("chaud", !this.on && this.val > 0.66));
    R("h-combo").textContent = this.on ? Math.ceil(this.t) + " s" : this.combo >= 2 ? "×" + this.combo : "";
  },
};
function Rs(s, e, t, i) {
  (oe.fin.uniforms.flash.value.set(s, e, t, i), (m.flashA = i));
}
async function d0() {
  let s = setTimeout(() => {}, 0);
  clearTimeout(s);
  try {
    await Promise.race([
      Promise.all(
        ['40px "Tilt Neon"', "40px Bungee", '600 20px "Barlow Condensed"', '20px "Share Tech Mono"'].map((a) => document.fonts.load(a)),
      ),
      p0(2500),
    ]);
  } catch {}
  ((oe = $n(R("gl"))),
    (se = oe.camera),
    (window.__z = {
      get net() {
        return be;
      },
      startFree: () => gn(),
      get boxes() { return j.boxes; },
      get circles() { return j.circles; },
      z67: Z67,
      showMenu: () => gi(),
      openAtm: () => Ua(),
      freeEnd: () => yn(),
      rideLift: () => Fa(),
      selectItem: (a, r) => to(a, r),
      useItem: () => so(),
      bagToggle: () => sn(),
      hackTry: () => ui(),
      L: pt,
      G: m,
      run: d,
      PL: Y,
      step: Sa,
      games: [],
      sit: (a) => La(a),
      stand: () => pn(),
      startRun: () => mn(),
      beginNight: (a) => pi(a),
      abduct: (a, r) => di(a, r),
      endNight: (a, r) => mi(a, r),
      get E() {
        return oe;
      },
      get W() {
        return j;
      },
      get crowd() {
        return lt;
      },
      get ui() {
        return A;
      },
      get cam() {
        return se;
      },
      T: Mi,
    }),
    (le = Yn()),
    (A = Qn(le)),
    (A.run = d),
    (Me = Kn(R("gl"))),
    await Ks(10),
    Wn());
  // barre de progression réelle pendant le téléchargement des modèles 3D (~10 Mo)
  {
    let zp = {};
    window.__zProg = (k, e) => {
      zp[k] = e.loaded || 0;
      let s = 0;
      for (let q in zp) s += zp[q];
      R("l-fill").style.width = (10 + 24 * Math.min(1, s / 6.9e6)).toFixed(1) + "%";
      let er = R("l-err");
      er && !er.hidden && (er.hidden = !0);
    };
  }
  try {
    (await Promise.all([chargerAliens(), zChargerMeubles()]), await chargerHumain());
  } catch (x) {
    console.warn("aliens", x);
  }
  let e = {};
  (await Promise.all(Object.entries(os).map(async ([a, r]) => (e[a] = await h0(r)))), (j = Nn(oe, e)), ra(oe, j, e), await Ks(35));
  let t = (() => {
    let { c: a, g: r } = xe(128),
      l = r.createRadialGradient(64, 64, 4, 64, 64, 62);
    (l.addColorStop(0, "rgba(255,255,255,1)"), l.addColorStop(1, "rgba(255,255,255,0)"), (r.fillStyle = l), r.fillRect(0, 0, 128, 128));
    let h = ve(a, { aniso: 1 });
    return ((h.colorSpace = ee.NoColorSpace), h);
  })();
  ((lt = Zn(oe, j, t)), (Qs.coins = oa(oe.scene)));
  let i = {
    E: oe,
    W: j,
    crowd: lt,
    audio: le,
    ui: A,
    run: d,
    fx: Qs,
    seatTo: dn,
    viewOf: rn,
    camNudge: (a) => (m.nudge = Math.max(m.nudge, a)),
    flash: Rs,
  };
  ((xt = [new Fo(i), new Do(i), new _o(i), new Yo(i), new Ko(i), new Qo(i), new ei(i), new si(i), new Go(i), new qo(i), new Vo(i)]),
    (window.__z.games = xt));
  for (let a of xt) (a.build(), await Ks(35 + (xt.indexOf(a) + 1) * 4));
  (lt.populate(),
    (Xe = aa({ E: oe, W: j, audio: le, ui: A, ART: e, flash: Rs, nudge: (a) => (m.nudge = Math.max(m.nudge, a)) })),
    (window.__z.story = Xe),
    z0(),
    (ft = ia(oe)),
    (Lt = la({ E: oe, W: j, crowd: lt, audio: le, run: d, fx: Qs, ui: A, cam: se })),
    (yt = Ea({
      audio: le,
      hand: ft,
      run: d,
      FACES: os,
      onCall: (a) => {
        a ? ((m.preHold = m.sel >= 0 ? d.inv[m.sel] : null), ft.hold("phone")) : ft.hold(m.preHold || null);
      },
    })),
    (window.__z.wife = yt),
    (window.__z.life = Lt),
    (window.__z.hand = ft),
    (A.item = Jt),
    (A.onSlot = (a) => to(a)),
    (A.onUse = () => so()),
    (A.onBag = () => sn()),
    (d.fx = jt()),
    (oe.mirrorPre = (a) => lt.hideFar(se.position, a)),
    (an = lt.add({ outfit: "velvet", skin: 11054500, scale: 1.08 }, [9.9, 0, 13.3], Math.PI, "idle")),
    (an.alwaysLook = !0),
    (ri = lt.add({ outfit: "gold", skin: 5216915 }, [14.2, 0, 13.3], Math.PI, "idle")),
    (ri.alwaysLook = !0),
    (ai = lt.add({ outfit: "vest", skin: 11054500, hat: "visor" }, [0, 0, -13.2], 0, "idle")),
    (ai.alwaysLook = !0),
    (lt.add({ outfit: "tux", skin: 10135716, hat: "fez" }, [3, 0, 13.6], Math.PI - 0.5, "idle").alwaysLook = !0),
    j.setNight(0),
    j.drawBoard(1, js[0].quota, 0, "22:00", !1),
    j.drawJackpot(d.jackpot),
    j.setDome(0),
    (Y.level = 0),
    Hs(),
    await Ks(80),
    oe.setQuality(m0()),
    se.position.set(0, 3, 9),
    (A.faces = os),
    (j.mother.visible = !0),
    (j.hotBeam.visible = !0),
    (Xe.home.g.visible = Xe.park.g.visible = !0),
    oe.renderer.compile(oe.scene, se),
    (j.mother.visible = !1),
    (j.hotBeam.visible = !1),
    (Xe.home.g.visible = Xe.park.g.visible = !1),
    oe.captureEnv(new ee.Vector3(0, 2.6, 2)),
    await Ks(100),
    (Me.onInteract = () => {
      if (m.dialog) return m.dialog();
      Ga();
    }),
    (Me.onEsc = w0),
    (Me.onLockLost = () => {
      m.state === "walk" && Js(!0);
    }),
    (Me.onKey = (a) => {
      if (m.hk) {
        a === "Space" && ui();
        return;
      }
      if (yt.ringing) {
        if (a === "KeyY") return yt.answer();
        if (a === "KeyN") return yt.refuse();
      }
      if (a === "Space" && A.onSkip) return A.onSkip();
      if (a === "KeyG") return so();
      if (a === "Tab" || (a === "KeyI" && !(m.game && m.game.state === "ins"))) return sn();
      {
        let r = a.match(/^Digit([1-8])$/),
          l = m.game && ((m.game.id === "poker" && m.game.state === "held") || (m.game.id === "slot" && m.game.canRe));
        if (r && !l && (m.state === "walk" || m.state === "seat")) return to(+r[1] - 1);
      }
      if (a === "KeyF" && (m.state === "seat" || m.state === "walk")) return $a();
      m.state === "seat" && m.game && m.game.key && m.game.key(a);
    }),
    (A.onZoom = $a),
    R("gl").addEventListener(
      "wheel",
      (a) => {
        (m.state === "seat" || m.state === "walk") && ((m.zoomT = Te(m.zoomT - Math.sign(a.deltaY) * 0.15)), a.preventDefault());
      },
      { passive: !1 },
    ),
    (Me.onClick = T0),
    (Me.onMove = M0),
    Z0(),
    (R("loader").hidden = !0),
    (R("title").hidden = !1),
    (m.state = "title"),
    addEventListener("resize", () => {
      if (m.state === "seat" && !m.moving && m.game) {
        let a = rn(m.game);
        m.seatPos.set(...a.pos);
      }
    }));
  let o = performance.now(),
    n = (a) => {
      let r = Math.min(0.05, (a - o) / 1e3);
      ((o = a), window.__z.manual || Sa(r), requestAnimationFrame(n));
    };
  requestAnimationFrame(n);
}
var p0 = (s) => new Promise((e) => setTimeout(e, s));
function m0() {
  try {
    let s = localStorage.getItem("z777q");
    if (s) return s;
  } catch {}
  return Me.touch ? "low" : "high";
}
var ss = { t: 0, n: 0 };
function Sa(s) {
  if (m.state === "pause") {
    oe.render(m.time);
    return;
  }
  m.time += s;
  let e = m.time;
  (Mi(s), A.tick(s), j.update.forEach((t) => t(s, e)), lt.update(s, se.position, m.stare));
  for (let t of xt) ((t.active = m.game === t), t.update(s, e), d.online && be.isHost && t.tickHost(s));
  if ((Qs.coins.update(s), m.state === "title")) {
    let t = e * 0.07;
    (se.position.set(Math.sin(t) * 9, 2.6 + Math.sin(e * 0.2) * 0.5, 2 + Math.cos(t) * 8.5), se.lookAt(0, 2.2, 2));
  }
  if ((m.state === "walk" && y0(s), m.state === "seat" && !m.moving && m.seatBase)) {
    let t = Me.mouse;
    ((m.seatLook.x = it(m.seatLook.x, -t.nx * 0.02, 5, s)),
      (m.seatLook.y = it(m.seatLook.y, t.ny * 0.014, 5, s)),
      se.quaternion.copy(m.seatBase),
      se.rotateY(m.seatLook.x),
      se.rotateX(m.seatLook.y));
    let i = Me.keys,
      o = 0,
      n = 0;
    ((i.has("KeyW") || i.has("KeyZ") || i.has("ArrowUp")) && (o += 1),
      (i.has("KeyS") || i.has("ArrowDown")) && (o -= 1),
      (i.has("KeyA") || i.has("KeyQ") || i.has("ArrowLeft")) && (n -= 1),
      (i.has("KeyD") || i.has("ArrowRight")) && (n += 1),
      (m.seatOff.x = Te(m.seatOff.x + n * s * 1.5, -1.1, 1.1)),
      (m.seatOff.y = Te(m.seatOff.y + o * s * 1.5, -0.7, m.seatMax)),
      se.position
        .copy(m.seatPos)
        .addScaledVector(Ha.set(0, 0, -1).applyQuaternion(m.seatBase), m.seatOff.y)
        .addScaledVector(Ha.set(1, 0, 0).applyQuaternion(m.seatBase), m.seatOff.x));
  }
  if (
    ((m.state === "walk" || (m.state === "seat" && !m.moving)) && b0(s),
    P0(s),
    E0(s),
    (lt.shy = m.state === "seat"),
    ft.update(s, m.state === "walk" ? Y.speed : 0, m.dx || 0, m.dy || 0, e),
    d.running &&
      d.stats &&
      m.state !== "pause" &&
      m.state !== "cine" &&
      ((d.stats.chrono = (d.stats.chrono || 0) + s), (d.stats.pic = Math.max(d.stats.pic || 0, (d.money || 0) - (d.loan || 0)))),
    Lt.update(s, e, !!d.running),
    d.running && m.state !== "pause" && Z67.maj(s),
    C0(s),
    yt.update(s),
    d.online && L0(s),
    ["walk", "seat", "cage", "ride", "bag"].includes(m.state) && d.running && x0(s),
    m.nudge > 5e-4 && ((se.position.x += $(-1, 1) * m.nudge), (se.position.y += $(-1, 1) * m.nudge), (m.nudge *= Math.exp(-s * 7))),
    m.flashA > 0 && ((m.flashA = Math.max(0, m.flashA - s * 0.9)), (oe.fin.uniforms.flash.value.w = m.flashA)),
    j.heroSaucer && ((j.jackT = (j.jackT || 0) + s), j.jackT > 0.5 && ((j.jackT = 0), j.drawJackpot(d.jackpot))),
    oe.render(e),
    m.state !== "pause" && m.state !== "cine" && d.running && !window.__z.noAuto && s < 0.5 && ((ss.t += s), ss.n++, ss.t > 3))
  ) {
    let t = ss.n / ss.t;
    if (((ss.t = ss.n = 0), t < 32 && oe.quality !== "low")) {
      oe.setQuality(oe.quality === "high" ? "med" : "low");
      let i = R("o-q");
      i && (i.value = oe.quality);
    }
  }
}
var Ha = new ee.Vector3();
function $a() {
  ((m.zoomT = m.zoomT > 0.3 ? 0 : 0.65), le.S.click());
}
function b0(s) {
  m.zoom = it(m.zoom, m.zoomT, 9, s);
  let e = (innerWidth < innerHeight ? 82 : 70) * (1 - m.zoom * 0.5) + (m.state === "walk" && Y.speed > 4.2 ? 5 : 0);
  Math.abs(se.fov - e) > 0.03 && ((se.fov = it(se.fov, e, 9, s)), se.updateProjectionMatrix());
}
function g0(s) {
  for (let t of Y.level ? j.boxes2 : j.boxes) {
    let i = Te(s.x, t[0], t[1]),
      o = Te(s.z, t[2], t[3]),
      n = s.x - i,
      a = s.z - o,
      r = Math.hypot(n, a);
    if (r < 0.32)
      if (r > 1e-4) ((s.x = i + (n / r) * 0.32), (s.z = o + (a / r) * 0.32));
      else {
        let l = [s.x - t[0], t[1] - s.x, s.z - t[2], t[3] - s.z],
          h = Math.min(...l),
          f = l.indexOf(h);
        (f === 0 && (s.x = t[0] - 0.32), f === 1 && (s.x = t[1] + 0.32), f === 2 && (s.z = t[2] - 0.32), f === 3 && (s.z = t[3] + 0.32));
      }
  }
  for (let t of Y.level ? j.circles2 : j.circles) {
    let i = s.x - t[0],
      o = s.z - t[1],
      n = Math.hypot(i, o),
      a = t[2] + 0.32;
    n < a && n > 1e-4 && ((s.x = t[0] + (i / n) * a), (s.z = t[1] + (o / n) * a));
  }
}
function y0(s) {
  let [e, t] = Me.consume(),
    i = 0.0021 * Me.sens;
  ((m.dx = e), (m.dy = t), (Y.yaw -= e * i), (Y.pitch = Te(Y.pitch - t * i, -1.35, 1.35)));
  let o = 0,
    n = 0,
    a = Me.keys;
  ((a.has("KeyW") || a.has("KeyZ") || a.has("ArrowUp")) && (o += 1),
    (a.has("KeyS") || a.has("ArrowDown")) && (o -= 1),
    (a.has("KeyA") || a.has("KeyQ") || a.has("ArrowLeft")) && (n -= 1),
    (a.has("KeyD") || a.has("ArrowRight")) && (n += 1),
    (o -= Me.move.y),
    (n += Me.move.x));
  let r = Math.hypot(o, n);
  r > 1 && ((o /= r), (n /= r));
  let l = a.has("ShiftLeft") || a.has("ShiftRight"),
    h = (l ? 5.6 : 3.5) * Math.min(1, r) * d.fx.speed;
  Y.speed = it(Y.speed, h, 9, s);
  let f = Math.sin(Y.yaw),
    c = Math.cos(Y.yaw);
  if (r > 0.02) {
    let S = (Y.speed * s) / Math.max(r, 0.001);
    if (
      ((Y.pos.x += (-f * o + c * n) * S),
      (Y.pos.z += (-c * o - f * n) * S),
      (Y.stepD += Y.speed * s),
      (Y.bob += Y.speed * s * 2.3),
      Y.stepD > 1.55)
    ) {
      Y.stepD = 0;
      let k = Math.abs(Y.pos.x) < 2.6 || Math.hypot(Y.pos.x, Y.pos.z - 3) < 5.4 || Math.abs(Y.pos.z - 3) < 1.7;
      le.S.step(k);
    }
  }
  (g0(Y.pos),
    se.position.set(Y.pos.x, ni() + 1.66 + Math.sin(Y.bob * 2) * 0.016 * Math.min(1, Y.speed / 3), Y.pos.z),
    (se.position.x += Math.cos(Y.yaw) * Math.sin(Y.bob) * 0.007),
    se.rotation.set(Y.pitch, Y.yaw, 0, "YXZ"));
  let u = null,
    p = 2.6,
    g = new ee.Vector2(-f, -c),
    x = (S, k, B) => {
      let U = new ee.Vector2(S - Y.pos.x, k - Y.pos.z),
        w = U.length();
      w < p && w > 0.001 && U.normalize().dot(g) > 0.2 && ((p = w), (u = B));
    };
  for (let S of xt) S.level === Y.level && x(S.pad[0], S.pad[1], S);
  if ((x(je.x, je.front, "lift"), !Y.level)) {
    (d.free ? (x(8.7, -13.3, "atm"), x(0, 13.4, "door")) : x(0, -11.6, "cage"), x(14.2, 10.9, "bar"));
    let S = Lt.nearDrink();
    S && x(S[0], S[1], "drink");
  }
  u !== m.prompted &&
    ((m.prompted = u),
    A.prompt(
      u === "atm"
        ? "Distributeur <kbd>E</kbd>"
        : u === "door"
          ? "Rentrer \xE0 la maison <kbd>E</kbd>"
          : u === "lift"
            ? d.night < 2
              ? "Salon Orbital : ferm\xE9 jusqu\u2019\xE0 la nuit 3"
              : `Ascenseur vers ${Y.level ? "la grande salle" : "le Salon Orbital"} <kbd>E</kbd>`
            : u === "drink"
              ? "Prendre un verre offert <kbd>E</kbd>"
              : u === "cage"
                ? "La caisse <kbd>E</kbd>"
                : u === "bar"
                  ? "Parler \xE0 Velours <kbd>E</kbd>"
                  : u
                    ? `${u.name} <span>${d.hot === u || d.hot2 === u ? "Machine chaude \xB7" : ""}</span> <kbd>E</kbd>`
                    : null,
    ));
  let v = d.free
      ? d.money < 50 && !Y.level
        ? [8.7, -13.4]
        : null
      : d.money >= d.quota && d.time < 50
        ? [0, -11.6]
        : d.hot && d.hot.level === Y.level
          ? d.hot.pad
          : null,
    E = R("h-arrow");
  if (v) {
    let S = Math.atan2(v[0] - Y.pos.x, v[1] - Y.pos.z) - Y.yaw - Math.PI;
    ((E.style.transform = `rotate(${-S}rad)`), (E.hidden = !1));
  } else E.hidden = !0;
}
function li(s, e) {
  let t = (1 - s / e) * 7 * 60 + 1320,
    i = Math.floor(t / 60) % 24,
    o = Math.floor(t % 60);
  return String(i).padStart(2, "0") + ":" + String(Math.floor(o / 5) * 5).padStart(2, "0");
}
function x0(s) {
  if (
    (d.free ? (d.hour += s / 120) : d.fx.clockStop > 0 ? (d.fx.clockStop -= s) : (d.time -= s),
    d.fx.xray > 0 && (d.fx.xray -= s),
    d.hacked &&
      ((d.hacked.t -= s),
      (R("h-pirate").textContent = `Machine pirat\xE9e : ${Math.ceil(d.hacked.t)} s`),
      d.hacked.t <= 0 &&
        ((d.hacked = null),
        (R("h-pirate").hidden = !0),
        (j.hackBeam.visible = !1),
        m.game && bi(m.game),
        A.toast("Le piratage a \xE9t\xE9 d\xE9tect\xE9 et coup\xE9"))),
    d.fx.wakeHot && ((d.fx.wakeHot = !1), (d.hot = null), (d.hotT = 0)),
    (d.hotT -= s),
    d.online && G0(s),
    d.hotT <= 0 && (!d.online || be.isHost))
  )
    if (d.hot) ((d.hot = null), (d.hot2 = null), (d.hotT = 6), (j.hotBeam.visible = !1), (R("h-hot").hidden = !0));
    else {
      let o = xt.filter((n) => n !== d.lastHot && (!n.level || d.night >= 2));
      ((d.hot = We(o)),
        (d.hot2 = d.night >= 4 ? We(o.filter((n) => n !== d.hot)) : null),
        (d.lastHot = d.hot),
        (d.hotT = d.fx.hot),
        j.hotBeam.position.set(d.hot.pad[0], Ee.h / 2 + (d.hot.level ? Ae : 0), d.hot.pad[1]),
        (j.hotBeam.visible = !0),
        (R("h-hot").hidden = !1),
        (R("h-hot-name").textContent = d.hot.short),
        A.toast("Machine chaude : " + d.hot.short + (d.hot2 ? " et " + d.hot2.short : ""), "hot"),
        le.S.pickup());
    }
  d.hot && (R("h-hot-t").textContent = Math.ceil(d.hotT) + " s");
  for (let o of m.pick)
    if (
      o.m.visible &&
      (o.vie !== void 0 && (o.vie -= s) <= 0 ? ((o.m.visible = !1), !1) : !0) &&
      ((o.m.rotation.y += s * (o.fall ? 9 : 2.4)),
      o.fall && ((o.vy += 9.8 * s), (o.fall = Math.max(0, o.fall - o.vy * s)), o.fall === 0 && le.S.coin && le.S.coin()),
      (o.m.position.y = (o.lv ? Ae : 0) + 0.3 + Math.sin(m.time * 2.4 + o.s) * 0.06 + (o.fall || 0)),
      !o.fall &&
      o.lv === Y.level && Math.hypot(o.m.position.x - se.position.x, o.m.position.z - se.position.z) < 0.85)
    ) {
      if (o.item) {
        if (d.inv.length >= 8) continue;
        ((o.m.visible = !1),
          d.inv.push(o.item),
          A.bar(d, m.sel),
          le.S.pickup(),
          A.toast(`Mallette trouv\xE9e : ${Jt(o.item).name}`, "win"),
          to(d.inv.length - 1, !0));
        continue;
      }
      ((o.m.visible = !1), (d.money += o.v), A.setMoney(d.money), le.S.pickup(), A.toast(`Jeton trouv\xE9 : + ${Q(o.v)}`, "win"));
    }
  if ((d.fx.drunk && (oe.fin.uniforms.warp.value = 0.05 + Math.sin(m.time * 0.9) * 0.03), d.free)) {
    A.setMoney(d.money);
    let o = Ba();
    (A.hudFree(d, ci(), o),
      Math.floor(m.time) !== m._boardK && ((m._boardK = Math.floor(m.time)), j.drawBoard(0, d.drawn, d.money, ci(), o > 60)));
    return;
  }
  let e = d.time,
    t = e < 60;
  (A.setMoney(d.money),
    A.hud(d, li(e, d.total), e < 30),
    Math.floor(e * 2) !== m._boardK && ((m._boardK = Math.floor(e * 2)), j.drawBoard(d.night + 1, d.quota, d.money, li(e, d.total), t)));
  let i = Te(1 - e / 60);
  if (
    (le.setTension(i * 0.95 + (e < 15 ? 0.05 : 0)),
    (oe.fin.uniforms.alarm.value = e < 30 ? Te((30 - e) / 30) * 0.9 : 0),
    t && !m.nearOn && ((m.nearOn = !0), le.S.bell(), A.toast("Il reste une minute. Va \xE0 la caisse.", "hot"), (j.mother.visible = !0)),
    e < 30 &&
      !m.stare &&
      ((m.stare = !0),
      le.S.alarm(),
      (Gs().emissiveIntensity = 1.1),
      j.neons.forEach((o) => {
        Math.random() < 0.4 && (o.userData.force = 0.25);
      }),
      j.zoneLights.forEach((o) => {
        ((o.userData.c = o.color.clone()), o.color.set(6487914));
      })),
    e < 30)
  ) {
    let o = 0.5 + 0.5 * Math.sin(m.time * 5);
    ((oe.fin.uniforms.alarm.value *= 0.6 + o * 0.4),
      e < 10 && Math.floor(e) !== m._sec && ((m._sec = Math.floor(e)), le.S.alarm(), (m.nudge = 0.012)));
  }
  (j.mother.visible && ((j.mother.rotation.y += s * 0.2), j.mother.userData.spin(m.time), (j.mother.position.y = et(26, 90, Te(e / 60)))),
    e <= 0 && (d.online ? be.isHost && be.broadcast({ t: "end", ok: d.team >= d.quota }) : mi(!0)));
}
var ci = () => String(Math.floor(d.hour) % 24).padStart(2, "0") + ":" + String(Math.floor((d.hour % 1) * 12) * 5).padStart(2, "0"),
  Ba = () => Te(d.drawn / es.bank + (d.refused || 0) * 0.08 + Math.max(0, d.hour - 25) * 0.04) * 100,
  is = () => (d.online ? d.team : d.money);
function v0() {
  if (!(d.money >= 1 || !d.running || m.state === "cine") && !xt.some((s) => s.busy())) {
    if (d.free) {
      d.bank > 0
        ? A.toast("Plus un sou. Le distributeur est au fond, \xE0 c\xF4t\xE9 de la caisse.", "hot")
        : m.game
          ? A.toast("Compte vide. Il est temps de rentrer.", "hot")
          : yn();
      return;
    }
    if (d.online) {
      A.toast("Tu es \xE0 sec. Un \xE9quipier peut te donner de l\u2019argent depuis son sac.", "hot");
      return;
    }
    if (d.loan === 0) {
      A.toast("Tu es \xE0 sec. Zorg pr\xEAte une avance \xE0 la caisse.", "hot");
      return;
    }
    ((d.running = !1), ks(), di("Tu n\u2019as plus un sou. Les aliens n\u2019aiment pas les invit\xE9s fauch\xE9s."));
  }
}
function ks() {
  if (((R("bag").hidden = !0), (m.voT = 0), document.body.classList.remove("seated"), m.game)) {
    let s = m.game;
    (fn(s, !0), s.leave(), (m.game = null), A.hidePanel());
  }
}
function Ga() {
  if (m.state === "title" || m.state !== "walk") return;
  let s = m.prompted;
  if (s) {
    if (s === "cage") return R0();
    if (s === "atm") return Ua();
    if (s === "door") return yn();
    if (s === "lift") return Fa();
    if (s === "drink") {
      Lt.given = d.night;
      let e = Math.random() < 0.6 ? "biere" : "jeton";
      (d.inv.length < 8 && (d.inv.push(e), A.bar(d, m.sel)),
        le.S.pickup(),
        Lt.waitress.play("nod", 0.8),
        A.toast(`La serveuse t\u2019offre : ${Jt(e).name}`, "win"),
        (m.prompted = null));
      return;
    }
    if (s === "bar") {
      let e = d.free
        ? [
            "Une petite mise, deux petites mises. C\u2019est toujours comme \xE7a que \xE7a commence.",
            "Le distributeur ne juge pas. Ta femme, si.",
            "La machine chaude paie mieux. Suis le faisceau.",
            "Il est tard, tu sais. Enfin, moi je dis \xE7a.",
          ]
        : [
            "La machine chaude paie 50 % de b\xE9n\xE9fice en plus. Suis le faisceau.",
            "Un jeton \xE9gar\xE9 tra\xEEne toujours quelque part. Regarde le sol.",
            "Au D\xE9collage, retire t\xF4t. Les vieux pilotes sont les prudents.",
            "Le Plinko ne ment pas : les bords paient, le centre mange.",
            "Passe \xE0 la caisse avant 5 h, chaque minute d\u2019avance rapporte.",
          ];
      (ri.play("nod", 0.8), (A.face = "barman"), A.say(We(e)), le.S.voice(7, 0.8));
      return;
    }
    La(s);
  }
}
async function La(s) {
  ((m.state = "seat"),
    (m.game = s),
    (m.prompted = null),
    A.prompt(null),
    Me.unlock(),
    (Me.enabled = !1),
    bi(s),
    document.body.classList.add("seated"),
    (R("cross").hidden = !0),
    (R("h-arrow").hidden = !0),
    (A.gameName = s.name + (d.hot === s ? " \xB7 Machine chaude" : "")),
    (A.face = { blackjack: "croupier", roulette: "croupier", wheel: "croupier" }[s.id] || null),
    (m.seatLook.x = m.seatLook.y = 0),
    j.seatLight.position.set(s.pad[0], 2.6, s.pad[1]),
    ge(0.6, (e) => (j.seatLight.intensity = e * 3)),
    m.seatOff.set(0, 0),
    (m.zoomT = 0),
    fn(s, !1),
    s.enter(),
    H0());
  {
    let e = rn(s);
    ((m.seatMax = new ee.Vector3(...e.pos).distanceTo(new ee.Vector3(...e.look)) * 0.6), await dn(e.pos, e.look, 0.8));
  }
}
var un = {
  slot: { c: [-11.3, 1.62, -6.65], d: [1, 0.06, 0], hw: 0.92, hh: 1 },
  roulette: { c: [-5.5, 0.85, -2], d: [0, 0.78, 0.63], hw: 2.05, hh: 0.86 },
  blackjack: { c: [5.5, 0.86, -1.82], d: [0, 0.78, 0.63], hw: 1.3, hh: 1.02 },
  poker: { c: [12.5, 1.4, -13.62], d: [0, 0.19, 0.98], hw: 0.46, hh: 0.36 },
  plinko: { c: [19.66, 2.4, -5.5], d: [-1, 0, 0], hw: 2.3, hh: 2.42 },
  crash: { c: [19.85, 3, 5], d: [-1, 0, 0], hw: 4.6, hh: 2.3 },
  mines: { c: [13, 0.88, 0.3], d: [0, 0.8, 0.6], hw: 0.72, hh: 0.72 },
  wheel: { c: [-19.4, 3, 0], d: [1, 0, 0], hw: 2.72, hh: 2.75 },
  baccarat: { c: [-12, Ae + 0.87, -8], d: [0, 0.78, 0.63], hw: 1.65, hh: 0.92 },
  keno: { c: [-19.76, Ae + 2.6, 5], d: [1, 0, 0], hw: 3.6, hh: 2.2 },
  mega: { c: [18.9, Ae + 1.72, 3], d: [-1, 0.1, 0], hw: 0.92, hh: 0.6 },
};
function rn(s, e = un[s.id]) {
  let t = innerHeight,
    i = innerWidth,
    o = R("panel"),
    n = o.hidden ? 130 : o.getBoundingClientRect().height,
    a = t < 520 ? 64 : 92,
    r = Math.tan(((i < t ? 82 : 70) * Math.PI) / 360),
    l = Math.max(0.3, (t - n - a) / t),
    h = Math.max(e.hh / (r * l), e.hw / (r * (i / t) * 0.94), 0.7),
    f = new ee.Vector3(...e.d).normalize();
  return ((m.voT = (n - a) / 2), { pos: [e.c[0] + f.x * h, e.c[1] + f.y * h, e.c[2] + f.z * h], look: e.c });
}
function E0(s) {
  let e = innerWidth,
    t = innerHeight;
  (Math.abs(m.vo - m.voT) > 0.3 ? (m.vo = it(m.vo, m.voT, 7, s)) : (m.vo = m.voT),
    Math.abs(m.vo) > 0.3 ? se.setViewOffset(e, t, 0, m.vo, e, t) : se.view && se.view.enabled && se.clearViewOffset());
}
var fn = (s, e) => (s.seatHide || []).forEach((t) => (t.visible = e));
function dn(s, e, t = 0.8) {
  m.moving = !0;
  let i = se.position.clone(),
    o = new ee.Vector3(...s),
    n = se.quaternion.clone(),
    a = new ee.Matrix4().lookAt(o, new ee.Vector3(...e), new ee.Vector3(0, 1, 0)),
    r = new ee.Quaternion().setFromRotationMatrix(a);
  return ge(t, (l) => {
    (se.position.lerpVectors(i, o, l), se.quaternion.slerpQuaternions(n, r, l));
  }).then(() => {
    ((m.seatBase = r), m.seatPos.copy(o), (m.moving = !1));
  });
}
function pn() {
  let s = m.game;
  if (!s || m.moving) return;
  if (s.busy()) return A.toast("Termine d\u2019abord la partie en cours");
  (s.leave(),
    (m.game = null),
    A.hidePanel(),
    (m.zoomT = 0),
    (m.voT = 0),
    fn(s, !0),
    (A.limit = 0),
    document.body.classList.remove("seated"),
    ge(0.4, (i) => (j.seatLight.intensity = 3 * (1 - i))),
    Y.pos.set(s.pad[0], 1.66, s.pad[1]));
  let e = ni(),
    t = new ee.Vector3(...un[s.id].d).negate();
  ((Y.yaw = Math.atan2(-t.x, -t.z)),
    (Y.pitch = -0.1),
    dn([Y.pos.x, e + 1.66, Y.pos.z], [Y.pos.x - Math.sin(Y.yaw), e + 1.56, Y.pos.z - Math.cos(Y.yaw)], 0.5).then(() => {
      m.state === "seat" && ((m.state = "walk"), (m.seatBase = null), (R("cross").hidden = !1), (Me.enabled = !0), Me.lock());
    }));
}
function w0() {
  if (!R("bag").hidden) return hi();
  if (d.online && !R("pause").hidden) return Js(!1);
  if (m.state === "seat") return pn();
  if (m.state === "walk") return Js(!0);
  if (m.state === "pause") return Js(!1);
  if (m.state === "cage") return eo();
}
function Js(s) {
  if (s) {
    if (m.state !== "walk") return;
    ((m.resume = "walk"), (m.state = d.online ? "bag" : "pause"), Me.unlock(), (R("pause").hidden = !1));
  } else ((m.state = m.resume), (R("pause").hidden = !0), (Me.enabled = !0), Me.lock());
}
var oo = new ee.Raycaster();
oo.layers.enableAll();
function qa() {
  let s = m.game;
  return !s || !s.clickables.length
    ? null
    : (oo.setFromCamera(new ee.Vector2(Me.mouse.nx, Me.mouse.ny), se), oo.intersectObjects(s.clickables, !1)[0] || null);
}
function T0() {
  if (yt.ringing && m.state === "walk") return (yt.answer(), !0);
  if (m.state === "shop" && m.shop) {
    let e = Oa();
    return (e >= 0 && (m.shop.focus(e), m.shop.buy(e)), !0);
  }
  if (m.hk) return (ui(), !0);
  if (m.state === "walk" && m.sel >= 0) return (so(), !0);
  if (m.state !== "seat" || !m.game || m.moving) return !1;
  let s = qa();
  return (s && m.game.click(s.object, s), !0);
}
var Ca = 0;
function Oa() {
  oo.setFromCamera(new ee.Vector2(Me.mouse.nx, Me.mouse.ny), se);
  let s = oo.intersectObjects(m.shop.hit(), !1)[0];
  return s ? s.object.userData.i : -1;
}
function M0() {
  if (m.state === "shop" && m.shop) {
    let t = Oa();
    ((document.body.style.cursor = t >= 0 ? "pointer" : ""), t >= 0 && m.shop.focus(t));
    return;
  }
  if (m.state !== "seat" || !m.game || m.moving) return;
  let s = performance.now();
  if (s - Ca < 40) return;
  Ca = s;
  let e = qa();
  ((document.body.style.cursor = e ? "pointer" : ""), m.game.hover && m.game.hover(e));
}
function R0() {
  ((m.state = "cage"), Me.unlock(), A.prompt(null), (R("cross").hidden = !0));
  let s = is() >= d.quota,
    e = Math.round(Math.max(0, d.time) * d.quota * 0.001);
  (ai.play("nod", 0.8), le.S.voice(6, 1));
  let t = d.loan === 0,
    i = Math.round(d.quota * 0.3);
  ((R("cage").innerHTML =
    `<div class="who"><img src="${os.caissier}" alt=""><div><h2>La Caisse</h2><small>M. Krill, caissier</small></div></div>
    <dl><div><dt>${d.online ? "Argent de l\u2019\xE9quipe" : "Ton argent"}</dt><dd>${Q(is())}</dd></div><div><dt>Quota de la nuit</dt><dd>${Q(d.quota)}</dd></div><div><dt>Après paiement</dt><dd>${s ? Q(Math.max(0, d.money - (d.online ? Math.round((d.quota * d.money) / Math.max(1, is())) : d.quota))) : "Atteins le quota"}</dd></div></dl>
    <p>${s ? "Le compte est bon. Si tu valides maintenant, tu paies le quota et la nuit s\u2019arr\xEAte." : `Il manque ${Q(d.quota - is())}. Reviens avant 5 h.`}</p>
    <div class="row"><button class="big" id="c-pay" ${s ? "" : "disabled"}>Valider la nuit</button>
    <button class="ghost" id="c-loan" ${t && !d.online ? "" : "disabled"} ${d.online ? "hidden" : ""}>${t ? `Avance de ${Q(i)} (quota + ${Q(i * 1.4)})` : "Avance d\xE9j\xE0 prise"}</button>
    <button class="ghost" id="c-back">Retour au jeu <kbd>\xC9chap</kbd></button></div>`),
    (R("cage").hidden = !1),
    (R("c-back").onclick = eo),
    (R("c-pay").onclick = () => {
      if (d.online) return (eo(), be.send({ t: "validate" }));
      ((R("cage").hidden = !0), (m.state = "walk"), mi(!1, 0));
    }),
    (R("c-loan").onclick = () => {
      ((d.loan = i),
        (d.money += i),
        (d.quota += Math.round(i * 1.4)),
        A.setMoney(d.money),
        le.S.cash(),
        A.toast(`Avance re\xE7ue : + ${Q(i)}`, "win"),
        eo());
    }));
}
function eo() {
  ((R("cage").hidden = !0),
    (R("atm").hidden = !0),
    (m.state = "walk"),
    (R("cross").hidden = !1),
    (Me.enabled = !0),
    Me.lock(),
    (m.prompted = null));
}
function k0(s, e) {
  return new Promise(async (t) => {
    let i = e || "zorg",
      [o, n, a] = c0[i],
      r = { zorg: an, teller: ai, velours: ri }[i];
    ((R("dlg-face").src = os[o]), (R("dlg-n").textContent = n), (R("dlg-r").textContent = a), (R("dlg").hidden = !1));
    for (let l of s)
      ((R("dlg-t").textContent = l),
        le.S.voice(5 + ((l.length / 18) | 0), i === "teller" ? 1 : 0.8),
        r.play("nod", 0.9),
        await new Promise((h) => {
          ((m.dialog = h), (R("dlg").onclick = h));
        }));
    ((m.dialog = null), (R("dlg").hidden = !0), t());
  });
}
function Ss() {
  ((m.stare = !1),
    (m.nearOn = !1),
    (Gs().emissiveIntensity = 0),
    (j.mother.visible = !1),
    j.setDome(0),
    j.neons.forEach((s) => (s.userData.force = void 0)),
    (oe.fin.uniforms.alarm.value = 0),
    le.setTension(0));
}
async function mn() {
  (le.init(),
    (R("title").hidden = !0),
    Ps("$"),
    yt.reset(),
    (j.liftRope.visible = !0),
    Object.assign(d, {
      free: !1,
      fx: jt(),
      gadgets: [],
      inv: [],
      loaded: !1,
      stakeAcc: 0,
      hacked: null,
      hot2: null,
      money: Mo,
      night: 0,
      perks: new Set(),
      loan: 0,
      jackpot: 2500,
      hot: null,
      stats: { best: 0, bets: 0, wagered: 0, nights: 0, chrono: 0 },
    }),
    A.setMoney(d.money, !0),
    (R("h-money").textContent = Q(d.money)),
    A.setBet(25),
    A.perks(d, At),
    (m.state = "cine"),
    Ss(),
    j.setNight(0),
    A.hudOn(!1),
    m.seenIntro
      ? (Xe.arrive(), await Xe.toStall(!1), (oe.fin.uniforms.fade.value = 1), await ge(0.7, (s) => (oe.fin.uniforms.fade.value = 1 - s)))
      : ((m.seenIntro = !0), await Xe.intro(), await Xe.toStall(!0)),
    await bn(0),
    await Xe.enterDoors(),
    j.setNight(0),
    se.position.set(9.9, 1.72, 11.5),
    se.lookAt(9.9, 1.66, 13.3),
    (se.fov = 48),
    se.updateProjectionMatrix(),
    j.seatLight.position.set(9.3, 2.5, 11.9),
    j.seatLight.color.set(13624550),
    (j.seatLight.intensity = 3.2),
    await ge(0.8, (s) => (oe.fin.uniforms.fade.value = 1 - s)),
    await k0([
      "Te voil\xE0, terrien. Bienvenue au Zone 67. Jolies chaussettes.",
      "Ici les portes ne s\u2019ouvrent que pour ceux qui paient. Chaque nuit, tu dois avoir le quota en poche avant 5 h.",
      "Sinon, mes cousins passent te chercher par le plafond. Ils n\u2019ont jamais ramen\xE9 personne.",
      "Six nuits, et tu retrouves ton canap\xE9. Il para\xEEt m\xEAme que ton \xE9quipe a marqu\xE9. Bonne chance. Vraiment.",
    ]),
    (j.seatLight.intensity = 0),
    j.seatLight.color.set(16773328),
    await ge(0.5, (s) => (oe.fin.uniforms.fade.value = s)),
    pi(0));
}
function S0() {
  let s = Yt([
    [-15.4, 8],
    [15.6, -3],
    [-7.8, -11.4],
    [10.4, 3.4],
    [-17, -5],
  ])
    .slice(0, 1 + (d.night > 0 ? 1 : 0))
    .map((e) => [...e, 0]);
  d.night >= 2 &&
    s.push(
      ...Yt([
        [-17, -2],
        [14, 9],
        [4, -12.4],
        [-3, 13.4],
      ])
        .slice(0, 2)
        .map((e) => [...e, 1]),
    );
  for (let [e, t, i] of s) {
    let o = new ee.Group();
    {
      let n = new ae();
      (n.box(b.leather, 0.42, 0.28, 0.1, 0, 0, 0),
        n.box(b.brass, 0.44, 0.03, 0.12, 0, 0, 0),
        n.add(b.brass, new ee.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), me(0, 0.14, 0)),
        n.build(o));
    }
    (o.position.set(e, 0.3, t),
      oe.scene.add(o),
      m.pick.push({
        m: o,
        s: $(6),
        lv: i,
        item: We(Us.filter((n) => !d.free || !["grigri", "montre", "brouilleur", "contrat"].includes(n.id))).id,
      }));
  }
}
function Xa() {
  (m.pick.forEach((e) => oe.scene.remove(e.m)), (m.pick = []));
  let s = Yt([
    [-9.4, 10],
    [9.6, 9],
    [-15, -2],
    [-15.5, 7],
    [4.4, 8.6],
    [-3.6, -6],
    [15.8, -1.6],
    [6, -10.6],
    [-7.8, -11.5],
    [11, 3.5],
    [-16.5, -12],
  ]).slice(0, 3 + (d.night > 1 ? 1 : 0));
  for (let [e, t] of s) {
    let i = new ee.Mesh(
      new ee.CylinderGeometry(0.11, 0.11, 0.022, 24),
      new ee.MeshStandardMaterial({ color: 14263361, metalness: 1, roughness: 0.25, emissive: 16752688, emissiveIntensity: 1.6 }),
    );
    ((i.rotation.z = Math.PI / 2 - 0.3),
      i.position.set(e, 0.3, t),
      oe.scene.add(i),
      m.pick.push({ m: i, s: $(6), lv: 0, v: Math.round(d.quota * $(0.04, 0.09)) }));
  }
  S0();
}
m.pick = [];
async function pi(s) {
  Z67.reset();
  let e = js[s];
  if (
    ((d.night = s),
    (d.quota = Math.round(e.quota * (d.teamK || 1))),
    (d.total = e.minutes * 60 + (d.has("clock") ? 60 : 0)),
    (d.time = d.total),
    (oe.fin.uniforms.warp.value = 0),
    (d.shieldUsed = !1),
    (d.loan = 0),
    (d.hot = null),
    (d.hot2 = null),
    (d.hacked = null),
    (R("h-pirate").hidden = !0),
    (j.hackBeam.visible = !1),
    (d.hotT = 9),
    (d._okShown = !1),
    (j.hotBeam.visible = !1),
    (R("h-hot").hidden = !0),
    d.has("tip") && s > 0)
  ) {
    let t = Math.round(d.money * 0.12);
    ((d.money += t), A.setMoney(d.money));
  }
  ((Y.level = 0),
    Hs(),
    Ss(),
    j.setNight(s),
    oe.captureEnv(new ee.Vector3(0, 2.6, 2)),
    le.setKey([0, 3, -2, 5, -4, 1][s]),
    (se.fov = innerWidth < innerHeight ? 82 : 70),
    se.updateProjectionMatrix(),
    Y.pos.set(0, 1.66, 12.6),
    (Y.yaw = 0),
    (Y.pitch = 0),
    se.position.copy(Y.pos),
    se.rotation.set(0, 0, 0, "YXZ"),
    Xa(),
    (R("nc-n").textContent = `Nuit ${s + 1} sur 6`),
    (R("nc-t").textContent = e.name),
    (R("nc-q").textContent = Q(d.quota)),
    (R("nc-m").textContent = `${Math.round((d.total / 60) * 10) / 10} minutes avant le ramassage`.replace(".", ",")),
    (R("nc-news").innerHTML = Vi[s].map((t) => `<li>${t}</li>`).join("")),
    Lt.setNight(s),
    (j.liftRope.visible = s < 2),
    (R("nightcard").hidden = !1),
    A.hudOn(!0),
    A.bar(d, m.sel),
    A.hud(d, li(d.total, d.total), !1),
    await ge(0.8, (t) => (oe.fin.uniforms.fade.value = 1 - t)),
    (m.state = "nightcard"),
    (m.dialog = () => {
      ((m.dialog = null),
        (R("nightcard").hidden = !0),
        (m.state = "walk"),
        (d.running = !0),
        (R("cross").hidden = !1),
        (Me.enabled = !0),
        Me.lock(),
        le.S.bell(),
        s === 0 && A.toast("Touches 1 \xE0 8 : sortir un objet. G : l\u2019utiliser.", "ok"),
        s === 2 && A.toast("L\u2019ascenseur du Salon Orbital est ouvert, au fond \xE0 droite de la caisse.", "hot"));
    }),
    (R("nc-go").onclick = () => m.dialog && m.dialog()),
    d.online && we(2.4).then(() => m.dialog && m.dialog()));
}
async function mi(s, e) {
  if (!d.running) return;
  if (
    ((d.running = !1),
    Me.unlock(),
    (Me.enabled = !1),
    A.prompt(null),
    (R("cross").hidden = !0),
    (R("h-arrow").hidden = !0),
    (R("h-hot").hidden = !0),
    (j.hotBeam.visible = !1),
    (d.hot = null),
    m.game && (ks(), ge(0.4, (i) => (j.seatLight.intensity = 3 * (1 - i)))),
    (R("cage").hidden = !0),
    (m.state = "cine"),
    (d.stats.nights = Math.max(d.stats.nights, is() >= d.quota ? d.night + 1 : d.night)),
    is() < d.quota)
  )
    if (d.has("clone") && !d.online) (d.perks.delete("clone"), A.perks(d, At), await di("", !0));
    else return di(`Il manquait ${Q(d.quota - is())} \xE0 ${li(0, 1)}.`);
  {
    let q = d.online ? Math.round((d.quota * d.money) / Math.max(1, d.team)) : d.quota;
    q = Math.min(q, d.money);
    ((d.money -= q), A.setMoney(d.money), q > 0 && A.toast(`Quota pay\xE9 : - ${Q(q)}`, "hot"));
  }
  if (d.night >= 5) return N0();
  (await ge(0.8, (i) => (oe.fin.uniforms.fade.value = i)),
    Ss(),
    A.hudOn(!1),
    (d.fx = jt()),
    (d.gadgets = []),
    A.perks(d, At),
    await Xe.toStall(!1),
    ge(0.8, (i) => (oe.fin.uniforms.fade.value = 1 - i)),
    await bn(d.night + 1),
    d.online && (await ja()),
    await Xe.enterDoors(),
    pi(d.night + 1));
}
function bn(s) {
  return new Promise((e) => {
    m.state = "shop";
    let t = js[s].shop,
      i = [
        ...At.filter((c) => !d.perks.has(c.id) && !(d.online && ["clone", "clock"].includes(c.id))).map((c) => ({ ...c, kind: "perk" })),
        ...Us.map((c) => ({ ...c, kind: "item" })),
      ],
      o = Yt(i)
        .slice(0, 6)
        .map((c) => ({ ...c, cost: Math.round(c.cost * t), sold: !1 }));
    (Xe.vit.set(o), (Xe.vit.hov = -1));
    let n =
        s === 0
          ? "Psst. Terrien. Tout est tomb\xE9 d\u2019un vaisseau. Regarde, touche pas."
          : `Encore en vie ? Ils veulent ${Q(t)} cette nuit.`,
      a = (c) => !c.sold && c.cost <= d.money && (c.kind === "perk" || d.inv.length < 8),
      r = 0,
      l = () => {
        let c = o[r];
        (o.forEach((u, p) => Xe.vit.tag(p, u.cost <= d.money)),
          (R("shop").innerHTML =
            `<div class="who"><img src="${os.barman}" alt="" style="filter:hue-rotate(60deg) saturate(.7) brightness(.8)"><div><h2>Le Receleur</h2><p>${n}</p></div></div>
        <div class="det ${c.kind === "perk" ? "" : "shady"}"><small>${c.kind === "perk" ? "Garanti, actif jusqu\u2019au bout de la partie" : `Objet \xE0 garder dans ton sac (${d.inv.length}/8)`}</small><b>${c.name}</b><p>${c.desc}</p></div>
        <div class="act"><span class="wallet">${Q(d.money)}</span><button class="big alt" id="s-buy" ${a(c) ? "" : "disabled"}>${c.sold ? "D\xE9j\xE0 achet\xE9" : c.cost > d.money ? "Trop cher" : `Acheter ${c.cost ? Q(c.cost) : "gratuit"}`}</button><button class="big" id="s-go">Entrer dans le casino</button></div>
        <div class="tabs">${o.map((u, p) => `<button data-i="${p}" class="${p === r ? "on" : ""}" ${u.sold ? "disabled" : ""}>${u.name}</button>`).join("")}</div>`),
          (R("s-buy").onclick = () => f(r)),
          document.querySelectorAll("#shop .tabs button").forEach((u) => {
            ((u.onclick = () => h(+u.dataset.i)), (u.onmouseenter = () => h(+u.dataset.i)));
          }),
          (R("s-go").onclick = () => {
            ((R("shop").hidden = !0),
              (m.shop = null),
              (m.voT = 0),
              (m.state = "cine"),
              (document.body.style.cursor = ""),
              (R("h-money").textContent = Q(d.money)),
              e());
          }));
      },
      h = (c) => {
        (c === r && Xe.vit.hov === c) || ((r = c), (Xe.vit.hov = c), (Xe.park.seller.lookT = c), le.S.hover(), l());
      },
      f = (c) => {
        let u = o[c];
        if (!a(u)) {
          le.S.click();
          return;
        }
        ((d.money -= u.cost),
          (u.sold = !0),
          A.setMoney(d.money, !0),
          le.S.cash(),
          Xe.vit.sold(c),
          Xe.park.seller.play("nod", 0.9),
          u.kind === "perk"
            ? (d.perks.add(u.id), A.perks(d, At), A.toast(`${u.name} : actif`, "win"))
            : (d.inv.push(u.id), ft.hold(u.id), clearTimeout(m.showT), (m.showT = setTimeout(() => ft.hold(null), 1400))));
        let p = o.findIndex((g) => !g.sold);
        (p >= 0 && ((r = p), (Xe.vit.hov = p)), l());
      };
    ((m.shop = { focus: h, buy: f, hit: () => Xe.vit.slots.filter((c) => !c.sold).map((c) => c.hit) }),
      (Xe.vit.hov = 0),
      l(),
      (R("shop").hidden = !1),
      (m.voT = Math.min(120, R("shop").getBoundingClientRect().height / 2)));
  });
}
function Hs() {
  j.setLevel(Y.level);
  for (let s of xt) s.root.visible = s.level === Y.level;
  for (let s of lt.list) ((s.lvOff = (s.root.position.y > 5 ? 1 : 0) !== Y.level), s.lvOff || (s.root.visible = !0));
}
m.sel = -1;
function H0() {
  let s = R("panel");
  document.documentElement.style.setProperty("--ph", (s.hidden ? 0 : s.getBoundingClientRect().height) + "px");
}
function bi(s) {
  A.limit = d.hacked && d.hacked.g === s ? 0 : Xi(d.quota, s.level > 0);
}
function to(s, e) {
  s >= d.inv.length ||
    (!e && m.hk) ||
    (m.showT && (clearTimeout(m.showT), (m.showT = 0)),
    (m.sel = m.sel === s && !e ? -1 : s),
    ft.hold(m.sel >= 0 ? d.inv[m.sel] : null),
    A.bar(d, m.sel),
    le.S.click());
}
async function so() {
  if (m.sel < 0 || !d.running || m.hk || !["walk", "seat"].includes(m.state)) return;
  let s = d.inv[m.sel],
    e = Jt(s);
  if (e.where === "seat" && m.state !== "seat") return A.toast(`${e.name} : \xE0 utiliser assis \xE0 un jeu`, "hot");
  if (e.where === "walk" && m.state !== "walk") return A.toast(`${e.name} : \xE0 utiliser debout`, "hot");
  if (s === "pirate" && (m.game.busy() || (d.hacked && d.hacked.g === m.game))) return A.toast("Pas pendant une partie en cours", "hot");
  d.inv.splice(m.sel, 1);
  let t = m.sel;
  if (((m.sel = -1), A.bar(d, -1), s === "pirate")) return (ft.gesture("plug"), $0());
  if ((await ft.gesture(s === "ticket" ? "scratch" : s === "biere" ? "raise" : "press"), ft.hold(null), s === "balise")) {
    (Rs(0.5, 1, 0.9, 0.7), le.S.beam(), (Y.level = 0), Hs(), Y.pos.set(0, 1.66, -10.8), (Y.yaw = 0), (m.prompted = null));
    return;
  }
  let i = d.quota,
    o = d.time,
    n = e.act(d.fx, d);
  (d.online &&
    (d.quota !== i || d.time !== o || d.fx.clockStop > 0) &&
    (be.send({ t: "adj", q: d.quota - i, dt: d.time - o, stop: d.fx.clockStop }), (d.fx.clockStop = 0)),
    n[2] && ((d.money += n[2]), A.setMoney(d.money)),
    A.toast(`${e.name} : ${n[1]}`, n[0] ? "win" : "hot"),
    n[0] ? le.S.win() : le.S.lose(),
    s === "rayons" && m.game && m.game.onXray && m.game.onXray(),
    (s === "grigri" || s === "contrat") && m.game && bi(m.game));
}
function sn() {
  if (!R("bag").hidden) return hi();
  !["walk", "seat"].includes(m.state) ||
    m.hk ||
    !d.running ||
    ((m.bagFrom = m.state),
    m.state === "walk" && ((m.state = "bag"), Me.unlock(), (Me.enabled = !1), (R("cross").hidden = !0)),
    Va(),
    (R("bag").hidden = !1),
    le.S.click());
}
function Va() {
  ((R("bag").innerHTML = `<h2>Ton sac</h2>${
    d.inv.length
      ? d.inv
          .map((s, e) => {
            let t = Jt(s);
            return `<div class="it"><span class="ic">${Ls(t.icon)}</span><div><b>${t.name}</b><small>${t.desc}</small></div><button class="big alt" data-i="${e}">Utiliser</button></div>`;
          })
          .join("")
      : "<p>Rien pour l\u2019instant. Le Receleur en vend, et des mallettes tra\xEEnent dans la salle.</p>"
  }${
    d.online
      ? `<h3>Ton \xE9quipe</h3>${be
          .list()
          .filter((s) => s.id !== be.me)
          .map(
            (s) =>
              `<div class="gift"><span>${fi(s.name)} \xB7 ${Q(s.m || 0)}</span><button class="ghost" data-to="${s.id}" ${d.money < 10 ? "disabled" : ""}>Donner ${Q(Math.floor(d.money * 0.2))}</button></div>`,
          )
          .join("")}`
      : ""
  }<div class="end"><button class="ghost" id="bag-x">Fermer <kbd>Tab</kbd></button></div>`),
    document.querySelectorAll("#bag [data-to]").forEach(
      (s) =>
        (s.onclick = () => {
          let e = Math.floor(d.money * 0.2);
          ((d.money -= e), A.setMoney(d.money), be.send({ t: "give", to: +s.dataset.to, a: e, name: m.myName }), le.S.cash(), Va());
        }),
    ),
    document.querySelectorAll("#bag .big").forEach(
      (s) =>
        (s.onclick = async () => {
          let e = +s.dataset.i;
          (hi(), (m.sel = -1), to(e), await we(0.3), so());
        }),
    ),
    (R("bag-x").onclick = hi));
}
function hi() {
  ((R("bag").hidden = !0), m.state === "bag" && ((m.state = "walk"), (Me.enabled = !0), Me.lock(), (R("cross").hidden = !1)));
}
function $0() {
  ((m.hk = { n: 0, miss: 0, x: 0, dir: 1, sp: 0.75, z: 0.42, w: 0.2 }),
    (R("hack").hidden = !1),
    (R("hack").onclick = ui),
    ln(),
    le.S.voice(4, 1.4));
}
function ln() {
  let s = m.hk;
  ((R("hk-z").style.left = s.z * 100 + "%"),
    (R("hk-z").style.width = s.w * 100 + "%"),
    (R("hk-t").textContent = `Verrou ${s.n + 1} sur 3 \xB7 erreurs ${s.miss}/2`));
}
function C0(s) {
  let e = m.hk;
  e &&
    ((e.x += e.dir * e.sp * s),
    e.x > 1 && ((e.x = 1), (e.dir = -1)),
    e.x < 0 && ((e.x = 0), (e.dir = 1)),
    (R("hk-n").style.left = e.x * 100 + "%"));
}
function ui() {
  let s = m.hk;
  if (s)
    if (s.x >= s.z && s.x <= s.z + s.w) {
      if ((s.n++, le.S.pickup(), s.n >= 3)) return za(!0);
      ((s.sp += 0.35), (s.w *= 0.8), (s.z = $(0.1, 0.9 - s.w)), ln());
    } else {
      if ((s.miss++, le.S.lose(), (m.nudge = 0.01), s.miss >= 2)) return za(!1);
      ln();
    }
}
function za(s) {
  if (((m.hk = null), (R("hack").hidden = !0), ft.hold(null), s)) {
    ((d.hacked = { g: m.game, t: 60 }),
      bi(m.game),
      A.setBet(A.bet),
      A.toast("Machine pirat\xE9e : plus de limite, b\xE9n\xE9fices \xD71,5", "win"),
      le.S.bigwin(),
      Rs(0.4, 1, 0.5, 0.25),
      (R("h-pirate").hidden = !1));
    let e = m.game;
    (j.hackBeam.position.set(e.pad[0], Ee.h / 2 + (e.level ? Ae : 0), e.pad[1]),
      (j.hackBeam.visible = !0),
      document.querySelectorAll(".betctl small").forEach((t) => (t.textContent = "Mise \xB7 sans limite")));
  } else {
    let e = Math.round(d.money * 0.1);
    ((d.money -= e),
      A.setMoney(d.money),
      Lt.alarm(),
      Rs(1, 0.15, 0.1, 0.35),
      A.toast(`La s\xE9curit\xE9 t\u2019a rep\xE9r\xE9 : amende de ${Q(e)}`, "hot"));
  }
}
async function Fa() {
  if (d.night < 2) {
    (A.toast("Le Salon Orbital ouvre \xE0 la nuit 3", "hot"), le.S.voice(4, 1));
    return;
  }
  ((m.state = "ride"), A.prompt(null), (Me.enabled = !1), (m.prompted = null), A.barOff());
  let s = Y.level ? 0 : 1,
    e = ni() + 1.66,
    t = se.position.clone(),
    i = se.quaternion.clone(),
    o = se.clone(),
    n = new ee.Vector3(je.x, e, je.z - 0.1);
  (j.lift.set(Y.level, 1),
    le.S.bell(),
    o.position.copy(n),
    o.lookAt(je.x, e - 0.1, je.z + 6),
    await ge(0.9, (r) => {
      (se.position.lerpVectors(t, n, r), se.quaternion.slerpQuaternions(i, o.quaternion, r));
    }),
    await ge(0.45, (r) => j.lift.set(Y.level, 1 - r)),
    await ge(0.4, (r) => (oe.fin.uniforms.fade.value = r)),
    le.S.rumble(),
    (Y.level = s),
    Hs(),
    j.lift.set(s, 0));
  let a = ni() + 1.66;
  (se.position.set(je.x, a, je.z - 0.1),
    s && !m.seenVip && (m.seenVip = !0),
    await we(0.9),
    le.S.bell(),
    await ge(0.4, (r) => (oe.fin.uniforms.fade.value = 1 - r)),
    await ge(0.45, (r) => j.lift.set(s, r)),
    Y.pos.set(je.x, 1.66, je.front),
    (Y.yaw = Math.PI),
    (Y.pitch = 0),
    await ge(0.8, (r) => {
      se.position.set(je.x, a, et(je.z - 0.1, je.front, r));
    }),
    await ge(0.3, (r) => j.lift.set(s, 1 - r)),
    m.state === "ride" &&
      ((m.state = "walk"),
      (Me.enabled = !0),
      Me.lock(),
      A.bar(d, m.sel),
      s && A.toast("Salon Orbital : Baccarat, Keno, M\xE9ga Galaxie. Limites de mise plus hautes.", "ok")));
}
var Ct = [];
function Pa(s, e, t) {
  let { c: i, g: o } = xe(640, 170),
    n = t ? "#ffb24a" : "#d9a441";
  return (
    (o.fillStyle = "rgba(5,16,20,.82)"),
    o.beginPath(),
    o.roundRect(6, 6, 628, 158, 22),
    o.fill(),
    (o.strokeStyle = n),
    (o.lineWidth = 4),
    o.stroke(),
    (o.textAlign = "center"),
    (o.textBaseline = "middle"),
    (o.fillStyle = t ? "#ffd98a" : "#ffe3a4"),
    (o.font = `64px ${O.deco}`),
    o.fillText(s, 320, 66, 590),
    (o.fillStyle = t ? "#ffb24a" : "#a8c9c0"),
    (o.font = `600 36px ${O.body}`),
    o.fillText(e, 320, 128, 590),
    ve(i, { aniso: 4 })
  );
}
function z0() {
  let s = (t, i, o, n, a, r) => {
      let l = new ee.SpriteMaterial({ map: Pa(n, a, !1), transparent: !0, depthTest: !1, depthWrite: !1, fog: !1, toneMapped: !1 }),
        h = new ee.Sprite(l);
      (h.position.set(t, i, o),
        h.layers.set(1),
        (h.renderOrder = 20),
        oe.scene.add(h),
        Ct.push({ s: h, mat: l, game: r, cold: l.map, hot: r ? Pa(n, "Machine chaude", !0) : null }));
    },
    e = {
      slot: [3.5, "Machine \xE0 sous"],
      roulette: [3.85, "Table de roulette"],
      blackjack: [3.85, "Table de cartes"],
      poker: [3.6, "Cartes contre la machine"],
      plinko: [5.3, "Bille et multiplicateurs"],
      crash: [5.4, "Retire avant l\u2019explosion"],
      mines: [2.1, "\xC9vite les mines"],
      wheel: [5.9, "Roue de la fortune"],
      baccarat: [Ae + 3.9, "Joueur ou Banque"],
      keno: [Ae + 5.3, "20 boules sur 80"],
      mega: [Ae + 3.7, "5 rouleaux et tours gratuits"],
    };
  for (let t of xt) {
    let i = t.view.look,
      [o, n] = e[t.id];
    (s(i[0], o, i[2], t.name, n, t), (Ct[Ct.length - 1].lv = t.level));
  }
  (s(0, 4.5, -11.9, "La Caisse", "Valide la nuit ici"),
    s(14.2, 3.1, 11.8, "Bar de Zorg", "Conseils de Velours"),
    s(je.x, 4.4, je.front, "Ascenseur", "Salon Orbital"),
    s(8.7, 3.3, -13.9, "Distributeur", "Retirer de l\u2019argent"),
    (Ct[Ct.length - 1].free = !0),
    s(0, 3.6, 14.6, "Sortie", "Rentrer \xE0 la maison"),
    (Ct[Ct.length - 1].free = !0),
    s(je.x, Ae + 4.4, je.front, "Ascenseur", "Retour en bas"),
    (Ct[Ct.length - 1].lv = 1));
}
function P0() {
  let s = m.state === "walk";
  for (let e of Ct) {
    if (((e.s.visible = s && (e.lv || 0) === Y.level && (!e.free || d.free)), !e.s.visible)) continue;
    let t = se.position.distanceTo(e.s.position),
      i = Te(t / 7, 0.6, 1.8),
      o = 2 * i;
    (e.s.scale.set(o, o * 0.2656, 1), (e.mat.opacity = Te(1.05 - t / 42, 0.5, 0.96) * Te((t - 1.2) / 1.2)));
    let n = e.game && (d.hot === e.game || d.hot2 === e.game) ? e.hot : e.cold;
    e.mat.map !== n && (e.mat.map = n);
  }
}
async function gn() {
  (le.init(),
    Z67.reset(),
    (R("title").hidden = !0),
    Ps("\u20AC"),
    yt.reset(),
    Object.assign(d, {
      free: !0,
      fx: jt(),
      gadgets: [],
      inv: [],
      loaded: !1,
      stakeAcc: 0,
      hacked: null,
      hot2: null,
      money: es.start,
      bank: es.bank,
      drawn: 0,
      refused: 0,
      hour: es.startHour,
      night: 3,
      quota: 2e3,
      perks: new Set(),
      loan: 0,
      jackpot: 5e3,
      hot: null,
      time: 1e9,
      total: 1e9,
      running: !1,
      stats: { best: 0, bets: 0, wagered: 0, nights: 0, calls: 0 },
    }),
    A.setMoney(d.money, !0),
    (R("h-money").textContent = Q(d.money)),
    A.setBet(25),
    A.perks(d, At),
    (m.sel = -1),
    (m.state = "cine"),
    Ss(),
    j.setNight(0),
    A.hudOn(!1),
    await Xe.freeArrive(),
    await Xe.enterDoors(),
    (Y.level = 0),
    Hs(),
    Lt.setNight(3),
    (j.liftRope.visible = !1),
    j.lift.set(0, 0),
    (se.fov = innerWidth < innerHeight ? 82 : 70),
    se.updateProjectionMatrix(),
    Y.pos.set(0, 1.66, 12.6),
    (Y.yaw = 0),
    (Y.pitch = 0),
    se.position.copy(Y.pos),
    se.rotation.set(0, 0, 0, "YXZ"),
    (d.hotT = 12),
    Xa(),
    A.hudOn(!0),
    A.bar(d, m.sel),
    le.ambientOut(0),
    j.drawBoard(0, 0, d.money, ci(), !1),
    await ge(0.7, (s) => (oe.fin.uniforms.fade.value = 1 - s)),
    (m.state = "walk"),
    (d.running = !0),
    (R("cross").hidden = !1),
    (Me.enabled = !0),
    Me.lock(),
    le.S.bell(),
    A.toast("Tout est ouvert, \xE0 l\u2019\xE9tage aussi. Distributeur au fond, sortie derri\xE8re toi.", "ok"));
}
var fi = (s) => String(s).replace(/[<>&"]/g, (e) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[e]),
  Gt = new Map(),
  A0 = ["velvet", "gold", "suit", "hawaii", "gown", "tux"],
  I0 = [11054500, 5216915, 10525352, 11840406, 9412496, 8299167];
function B0(s) {
  let e = Gt.get(s.id);
  if (e) return e;
  let t = lt.add(zsOpts(s.sk, s.id), [0, 0, 12], 0, "idle");
  t.isPlayer = !0;
  let i = xe(320, 76),
    o = i.g;
  ((o.fillStyle = "rgba(5,16,20,.8)"),
    o.beginPath(),
    o.roundRect(2, 2, 316, 72, 14),
    o.fill(),
    (o.strokeStyle = "#d9a441"),
    (o.lineWidth = 3),
    o.stroke(),
    (o.fillStyle = "#ffe3a4"),
    (o.font = `44px ${O.deco}`),
    (o.textAlign = "center"),
    (o.textBaseline = "middle"),
    o.fillText(s.name, 160, 40, 296));
  let n = new ee.Sprite(new ee.SpriteMaterial({ map: ve(i.c, { aniso: 2 }), transparent: !0, depthTest: !1, fog: !1 }));
  return (
    n.scale.set(0.84, 0.2, 1),
    (n.position.y = 2.28),
    n.layers.set(1),
    (n.renderOrder = 18),
    t.root.add(n),
    (e = { a: t, x: 0, z: 12, yaw: 0, lv: 0, sk: s.sk || "" }),
    Gt.set(s.id, e),
    e
  );
}
function io() {
  (Gt.forEach((s) => {
    oe.scene.remove(s.a.root);
    let e = lt.list.indexOf(s.a);
    e >= 0 && lt.list.splice(e, 1);
  }),
    Gt.clear(),
    be && be.close(),
    (R("h-team").hidden = !0),
    (R("wait").hidden = !0));
}
var on = 0,
  nn = 0;
function G0(s) {
  if (((on -= s), (nn -= s), on <= 0)) {
    on = 0.12;
    let e = {
      x: +Y.pos.x.toFixed(2),
      z: +Y.pos.z.toFixed(2),
      yaw: +Y.yaw.toFixed(2),
      lv: Y.level,
      m: Math.round(d.money),
      g: m.game ? m.game.short : "",
      sk: zsActuel(),
    };
    if (m.game) {
      let t = m.game.pad,
        i = un[m.game.id].d,
        o = Math.hypot(i[0], i[2]) || 1,
        n = ((be.me % 3) - 1) * 1;
      ((e.x = t[0] - (n * i[2]) / o), (e.z = t[1] + (n * i[0]) / o), (e.lv = m.game.level), (e.yaw = Math.atan2(i[0], i[2])));
    }
    (be.send({ t: "st", p: e }), be.isHost && be.broadcast({ t: "all", ps: be.list() }));
  }
  be.isHost &&
    nn <= 0 &&
    ((nn = 0.5),
    be.relay({ t: "clk", time: d.time, quota: d.quota, hot: d.hot ? d.hot.id : "", hot2: d.hot2 ? d.hot2.id : "", hotT: d.hotT }));
}
function L0(s) {
  Gt.forEach((e, t) => {
    if (t === be.me) return;
    let i = e.a.root,
      o = e.x - i.position.x,
      n = e.z - i.position.z,
      a = Math.hypot(o, n);
    (a > 6
      ? ((i.position.x = e.x), (i.position.z = e.z))
      : ((i.position.x += o * Math.min(1, s * 9)), (i.position.z += n * Math.min(1, s * 9))),
      (i.position.y = e.lv ? Ae : 0),
      (e.a.lvOff =
        e.lv !== Y.level || (m.state === "seat" && Math.hypot(i.position.x - se.position.x, i.position.z - se.position.z) < 1.2)));
    let r = a / Math.max(s, 0.001);
    ((e.a.walkAmt = it(e.a.walkAmt, a > 0.03 ? 1 : 0, 8, s)), (e.a.phase = (e.a.phase || 0) + a * 5.2), (i.rotation.y = e.yaw + Math.PI));
  });
}
function q0(s) {
  ((d.team = s.reduce((e, t) => e + (t.id === be.me ? d.money : t.m || 0), 0)),
    (R("h-team").innerHTML = s
      .map(
        (e) =>
          `<div class="${e.id === be.me ? "me" : ""}"><span>${fi(e.name)}${e.g ? " \xB7 " + fi(e.g) : ""}</span><b>${Q(e.id === be.me ? d.money : e.m || 0)}</b></div>`,
      )
      .join("")),
    (R("h-team").hidden = !1));
}
function O0(s, e, t) {
  let i = xt.find((n) => n.id === s) || null,
    o = xt.find((n) => n.id === e) || null;
  ((d.hotT = t),
    !(i === d.hot && o === d.hot2) &&
      ((d.hot = i),
      (d.hot2 = o),
      (j.hotBeam.visible = !!i),
      (R("h-hot").hidden = !i),
      i &&
        (j.hotBeam.position.set(i.pad[0], Ee.h / 2 + (i.level ? Ae : 0), i.pad[1]),
        (R("h-hot-name").textContent = i.short),
        A.toast("Machine chaude : " + i.short, "hot"),
        le.S.pickup())));
}
var ii = null;
function ja() {
  return new Promise((s) => {
    ((ii = s), be.send({ t: "ready" }), (R("wait").textContent = "En attente des autres joueurs\u2026"), (R("wait").hidden = !1));
  });
}
function X0(s) {
  if (s.t === "g") {
    let e = xt.find((t) => t.id === s.g);
    if (!e) return;
    (be.isHost && s.from !== -1 && (e.onHost(s), be.relay(s)), s.from !== be.me && e.onNet && e.onNet(s));
    return;
  }
  if (s.t === "lobby") return F0(s.players);
  if (s.t === "refuse") {
    ((R("lb-err").textContent = s.why), (R("lb-err").hidden = !1), io(), no(!1));
    return;
  }
  if (s.t === "hostgone") {
    R("lobby").hidden
      ? (A.toast("L\u2019h\xF4te a quitt\xE9 la partie", "hot"),
        (d.running = !1),
        yi("lose", "Partie finie", "<p>L\u2019h\xF4te a quitt\xE9 la table.</p>", "Rejouer"),
        (R("hud").hidden = !0),
        ks(),
        ft.hold(null),
        A.barOff(),
        (R("cross").hidden = !0),
        Me.unlock())
      : ((R("lb-err").textContent = "L\u2019h\xF4te a ferm\xE9 la partie."), (R("lb-err").hidden = !1), io(), no(!1));
    return;
  }
  if (s.t === "left") {
    if (Gt.has(s.id)) {
      let e = Gt.get(s.id);
      ((e.a.off = !0), (e.a.root.visible = !1), (e.a.lvOff = !0), Gt.delete(s.id));
    }
    if (!R("lobby").hidden) return;
    (A.toast(`${s.name} a quitt\xE9 la partie`, "hot"), be.isHost && R("wait").hidden === !1 && Aa());
    return;
  }
  if (s.t === "start") {
    ((d.teamK = s.k), V0());
    return;
  }
  if (s.t === "all") {
    (s.ps.forEach((e) => {
      if (e.id !== be.me) {
        zsMaj(e);
        let t = B0(e);
        ((t.x = e.x ?? t.x), (t.z = e.z ?? t.z), (t.yaw = e.yaw ?? t.yaw), (t.lv = e.lv ?? 0));
      }
      be.players.set(e.id, e);
    }),
      q0(s.ps));
    return;
  }
  if (s.t === "clk") {
    (Math.abs(d.time - s.time) > 0.6 && (d.time = s.time), (d.quota = s.quota), O0(s.hot, s.hot2, s.hotT));
    return;
  }
  if (s.t === "evt") {
    if ((be.isHost && be.relay(s), s.from !== be.me)) {
      (A.toast(s.txt, "win"), le.S.coins(4));
      let e = Gt.get(s.from);
      e && e.a.play("cheer", 1.6);
    }
    return;
  }
  if (s.t === "adj") {
    if (!be.isHost) return;
    ((d.quota += s.q || 0), (d.time += s.dt || 0), s.stop && (d.fx.clockStop = s.stop));
    return;
  }
  if (s.t === "give") {
    if (be.isHost && s.to !== be.me) {
      let e = be.conns.get(s.to);
      e && e.send(s);
      return;
    }
    ((d.money += s.a), A.setMoney(d.money), le.S.cash(), A.toast(`${s.name} te donne ${Q(s.a)}`, "win"));
    return;
  }
  if (s.t === "ready") {
    if (!be.isHost) return;
    let e = be.players.get(s.from);
    (e && (e.ready = !0), Aa());
    return;
  }
  if (s.t === "go") {
    if (((R("wait").hidden = !0), ii)) {
      let e = ii;
      ((ii = null), e());
    }
    return;
  }
  if (s.t === "validate") {
    be.isHost && d.team >= d.quota && be.broadcast({ t: "end", ok: !0 });
    return;
  }
  if (s.t === "end") {
    if (!d.running) return;
    if (s.ok) {
      d.team = Math.max(d.team, d.quota);
    }
    mi(!s.ok);
    return;
  }
}
function Aa() {
  be.list().every((s) => s.ready) && (be.players.forEach((s) => (s.ready = !1)), be.broadcast({ t: "go" }));
}
async function V0() {
  (le.init(),
    (R("lobby").hidden = !0),
    (R("title").hidden = !0),
    Ps("$"),
    yt.reset(),
    (j.liftRope.visible = !0),
    Object.assign(d, {
      free: !1,
      online: !0,
      team: 0,
      fx: jt(),
      gadgets: [],
      inv: [],
      loaded: !1,
      stakeAcc: 0,
      hacked: null,
      hot2: null,
      money: Mo,
      night: 0,
      perks: new Set(),
      loan: 0,
      jackpot: 2500,
      hot: null,
      stats: { best: 0, bets: 0, wagered: 0, nights: 0, chrono: 0 },
    }),
    A.setMoney(d.money, !0),
    (R("h-money").textContent = Q(d.money)),
    A.setBet(25),
    A.perks(d, At),
    (m.sel = -1),
    (m.seenIntro = !0),
    (m.state = "cine"),
    Ss(),
    j.setNight(0),
    A.hudOn(!1),
    Xe.arrive(),
    await Xe.toStall(!1),
    (oe.fin.uniforms.fade.value = 1),
    await ge(0.7, (s) => (oe.fin.uniforms.fade.value = 1 - s)),
    await bn(0),
    await ja(),
    await Xe.enterDoors(),
    pi(0),
    be.isHost && xt.find((s) => s.id === "crash").newRound());
}
function no(s) {
  ((R("lb-a").hidden = s), (R("lb-b").hidden = !s));
}
function F0(s) {
  (no(!0),
    (R("lb-show").textContent = be.code),
    (R("lb-list").innerHTML = s
      .map((e) => `<li><span>${fi(e.name)}</span><span>${e.id === 0 ? "H\xF4te" : "Pr\xEAt"}</span></li>`)
      .join("")),
    (R("lb-go").hidden = !be.isHost),
    (R("lb-go").disabled = s.length < 2),
    (R("lb-hint").textContent = be.isHost
      ? s.length < 2
        ? "Donne ce code \xE0 tes amis. Il faut au moins 2 joueurs."
        : `${s.length} joueurs. Quota de l\u2019\xE9quipe : \xD7${(s.length * 0.75).toFixed(2).replace(".", ",")}.`
      : "En attente du lancement par l\u2019h\xF4te."));
}
function Ia(s) {
  let e = s && s.type,
    t = "Connexion impossible. V\xE9rifie le code et r\xE9essaie.";
  (e === "peer-unavailable"
    ? (t = "Aucune partie avec ce code.")
    : s && s.message === "lib"
      ? (t = "Le module en ligne n\u2019a pas pu se charger. V\xE9rifie ta connexion.")
      : s && s.message === "timeout"
        ? (t = "La connexion n\u2019aboutit pas. Un pare-feu bloque peut-\xEAtre le jeu, surtout au bureau.")
        : (typeof RTCPeerConnection > "u" || e === "browser-incompatible" || e === "webrtc") &&
          (t = "Ce navigateur ou cette page bloque les connexions directes. Ouvre le jeu depuis ton site."),
    (R("lb-err").textContent = t),
    (R("lb-err").hidden = !1),
    io(),
    no(!1));
}
function j0() {
  ((be = ka(X0)), (d.netObj = be));
  let s = () => {
    let e = R("lb-name").value.trim() || "Joueur";
    ((m.myName = e), (d.myName = e));
    try {
      localStorage.setItem("z777name", e);
    } catch {}
    return e;
  };
  try {
    R("lb-name").value = (window.BS && BS.profil ? String(BS.profil.pseudo).slice(0, 16) : "") || localStorage.getItem("z777name") || "";
  } catch {}
  ((R("t-net").onclick = () => {
    (le.init(), (R("lb-err").hidden = !0), no(!1), (R("lobby").hidden = !1));
  }),
    (R("lb-x").onclick = () => {
      (io(), (R("lobby").hidden = !0));
    }),
    (R("lb-new").onclick = () => {
      ((R("lb-err").hidden = !0), be.create(s()).catch(Ia));
    }),
    (R("lb-join").onclick = () => {
      let e = R("lb-code").value.trim().toUpperCase();
      if (((R("lb-err").hidden = !0), e.length < 5)) {
        ((R("lb-err").textContent = "Le code fait 5 caract\xE8res."), (R("lb-err").hidden = !1));
        return;
      }
      be.join(e, s()).catch(Ia);
    }),
    (R("lb-copy").onclick = () => {
      navigator.clipboard && navigator.clipboard.writeText(be.code).catch(() => {});
    }),
    (R("lb-go").onclick = () => {
      be.players.size < 2 || ((be.started = !0), be.broadcast({ t: "start", k: Math.max(1, be.players.size * 0.75) }));
    }));
}
function cn(s) {
  let e = [100, 200, 500, 1e3];
  ((R("atm").innerHTML =
    `<h2>Distributeur</h2><dl><div><dt>Compte commun</dt><dd>${Q(d.bank)}</dd></div><div><dt>En poche</dt><dd>${Q(d.money)}</dd></div><div><dt>Retir\xE9 ce soir</dt><dd>${Q(d.drawn)}</dd></div></dl><p>${s || "Choisissez un montant."}</p>
    <div class="pad">${e.map((t) => `<button data-v="${t}" ${t > d.bank ? "disabled" : ""}>Retirer ${Q(t)}</button>`).join("")}</div>
    <div class="pad"><button id="a-dep" ${d.money < 100 ? "disabled" : ""}>D\xE9poser ${Q(Math.floor(d.money / 100) * 100)}</button><button id="a-x">Reprendre la carte <kbd>\xC9chap</kbd></button></div>`),
    document.querySelectorAll("#atm [data-v]").forEach(
      (t) =>
        (t.onclick = () => {
          let i = +t.dataset.v;
          ((d.bank -= i), (d.drawn += i), (d.money += i), A.setMoney(d.money), le.S.cash(), cn("Billets distribu\xE9s."));
        }),
    ),
    (R("a-dep").onclick = () => {
      let t = Math.floor(d.money / 100) * 100;
      ((d.money -= t), (d.bank += t));
      let i = d.drawn;
      ((d.drawn = Math.max(0, d.drawn - t)), A.setMoney(d.money), le.S.cash(), i >= 1e3 && yt.calm(), cn("D\xE9p\xF4t enregistr\xE9."));
    }),
    (R("a-x").onclick = eo));
}
function Ua() {
  ((m.state = "cage"), Me.unlock(), A.prompt(null), (R("cross").hidden = !0), cn(), (R("atm").hidden = !1), le.S.click());
}
async function yn() {
  if (!d.running) return;
  ((d.running = !1),
    (m.state = "cine"),
    Me.unlock(),
    (Me.enabled = !1),
    ks(),
    A.prompt(null),
    (R("cross").hidden = !0),
    (R("h-arrow").hidden = !0),
    yt.reset(),
    ft.hold(null),
    A.barOff(),
    (R("hud").hidden = !0),
    (R("atm").hidden = !0),
    await ge(0.8, (n) => (oe.fin.uniforms.fade.value = n)));
  let s = d.money - es.start - d.drawn,
    e = Ba(),
    [t, i] = Zi(s, e),
    o = d.stats;
  try {
    let n = +(localStorage.getItem("z777free") ?? -1e9);
    s > n && localStorage.setItem("z777free", s);
  } catch {}
  yi(
    "free",
    t,
    `<p>${i}</p><dl><div><dt>Heure de retour</dt><dd>${ci()}</dd></div><div><dt>Argent en poche</dt><dd>${Q(d.money)}</dd></div><div><dt>Retir\xE9 au distributeur</dt><dd>${Q(d.drawn)}</dd></div><div><dt>Bilan de la soir\xE9e</dt><dd>${s >= 0 ? "+ " : "\u2212 "}${Q(Math.abs(s))}</dd></div><div><dt>Plus gros gain</dt><dd>${Q(o.best)}</dd></div><div><dt>Appels pris, refus\xE9s</dt><dd>${o.calls || 0}, ${d.refused || 0}</dd></div></dl>`,
    "Refaire une soir\xE9e",
  );
}
var U0 = {
  n: {
    img: "boss",
    t: "Les Six Nuits",
    d: "Le match, l\u2019enl\xE8vement, le Receleur. Six nuits, un quota \xE0 tenir, et un \xE9tage qui s\u2019ouvre \xE0 la troisi\xE8me.",
    rec: () => {
      let s = 0;
      try {
        s = +localStorage.getItem("z777best") || 0;
      } catch {}
      return ["Meilleure partie", s + " / 6 nuits"];
    },
  },
  o: {
    img: "croupier",
    t: "Entre amis",
    d: "De 2 \xE0 6 joueurs. Chacun son argent, mais c\u2019est la somme de l\u2019\xE9quipe qui compte pour le quota. Un seul qui valide \xE0 la caisse, et tout le monde passe.",
    rec: () => ["Sur ton site", "Cr\xE9e une partie, donne le code"],
  },
  f: {
    img: "femme",
    t: "Soir\xE9e libre",
    d: "Pas de quota, pas de soucoupe. Tu arrives avec 1 000 \u20AC, tout est ouvert. Le distributeur est l\xE0, mais ta femme voit chaque retrait.",
    rec: () => {
      let s = null;
      try {
        s = localStorage.getItem("z777free");
      } catch {}
      return [
        "Meilleur bilan",
        s === null ? "Aucune soir\xE9e" : (+s >= 0 ? "+ " : "\u2212 ") + Math.abs(+s).toLocaleString(window.BS_LOCALE || "fr-FR") + " \u20AC",
      ];
    },
  },
};
function hn(s) {
  let e = U0[s],
    t = e.rec();
  R("m-card").innerHTML = `<img src="${os[e.img]}" alt=""><h2>${e.t}</h2><p>${e.d}</p><dl><div><dt>${t[0]}</dt><dd>${t[1]}</dd></div></dl>`;
}
function gi() {
  ((d.running = !1),
    (d.free = !1),
    (d.online = !1),
    (d.team = 0),
    io(),
    Ps("$"),
    yt.reset(),
    ks(),
    (oe.fin.uniforms.flash.value.w = 0),
    (oe.fin.uniforms.warp.value = 0),
    xn(),
    j.setDome(0),
    (Y.level = 0),
    Hs(),
    (m.voT = 0),
    (m.zoomT = 0),
    ["hud", "end", "pause", "cage", "atm", "bag", "shop", "nightcard", "dlg"].forEach((s) => (R(s).hidden = !0)),
    A.barOff(),
    (R("cross").hidden = !0),
    A.prompt(null),
    ft.hold(null),
    Me.unlock(),
    (se.fov = 70),
    se.updateProjectionMatrix(),
    hn("n"),
    (R("title").hidden = !1),
    (m.state = "title"),
    (Me.enabled = !1),
    le.duck(0.2),
    ge(0.6, (s) => (oe.fin.uniforms.fade.value = 1 - s)));
}
var oi;
function W0() {
  if (oi) return oi;
  let s = new ee.Group();
  ((s.position.y = 300), oe.scene.add(s));
  let e = new ae(),
    t = new ee.MeshStandardMaterial({ color: 2700346, metalness: 0.9, roughness: 0.35, side: ee.BackSide });
  e.add(t, new ee.SphereGeometry(5, 48, 24));
  for (let a = 0; a < 16; a++) {
    let r = (a / 16) * G;
    e.add(b.bulbMint, new ee.TorusGeometry(4.86, 0.018, 6, 64), me(0, 0, 0, r));
  }
  (e.add(b.bulb, new ee.CircleGeometry(0.9, 32).rotateX(Math.PI / 2), me(0, 3.2, 0)),
    e.lathe(
      b.chrome,
      [
        [0.9, 3.25],
        [1.2, 3.5],
        [0.2, 3.9],
        [0, 4],
      ],
      0,
      0,
      0,
    ),
    e.box(b.chrome, 1, 0.2, 2.4, 0, 0.8, 0),
    e.build(s));
  let i = new ee.PointLight(14680040, 40, 12, 1.5);
  (i.position.set(0, 3, 0), s.add(i));
  let o = new ee.PointLight(6487962, 30, 12, 1.5);
  (o.position.set(2, 0.5, 2), s.add(o));
  let n = [
    [1.15, -1],
    [-1.15, -1],
    [0, -1.65],
  ].map(([a, r]) => {
    let l = Vt({ outfit: "tux", skin: 10135716, scale: 1.05 });
    return (
      l.root.position.set(a, 0.05, r),
      (l.root.rotation.y = Math.atan2(-a, 0.4 - r)),
      (l.look = new ee.Vector3(0, 301, 0.4)),
      s.add(l.root),
      l
    );
  });
  return (j.update.push((a) => n.forEach((r) => r.update(a))), (oi = { g: s, al: n }), oi);
}
async function di(s, e) {
  ((m.state = "cine"),
    (d.running = !1),
    A.prompt(null),
    A.hidePanel(),
    (R("hud").hidden = !0),
    (R("cross").hidden = !0),
    (R("cage").hidden = !0),
    Me.unlock(),
    (Me.enabled = !1),
    ks(),
    (m.stare = !0),
    (Gs().emissiveIntensity = 2),
    le.setTension(1),
    le.duck(0),
    le.S.alarm());
  let t = se.quaternion.clone(),
    i = se.position.clone(),
    o = se.position.y > Ae ? Ae : 0;
  (ft.hold(null), A.barOff(), (m.sel = -1), (R("h-pirate").hidden = !0), (j.hackBeam.visible = !1));
  for (let x of j.zoneLights) (await we(0.22), (x.intensity *= 0.15), le.S.lever());
  (j.neons.forEach((x) => (x.userData.force = 0.1)),
    (j.tableLight.intensity = 4),
    (j.key.intensity = 60),
    (j.hemi.intensity = 0.25),
    (j.mother.visible = !0),
    (j.mother.position.y = 30),
    await we(0.7),
    le.S.voice(8, 0.6),
    le.S.boom());
  let n = j.chandelier.position.y;
  (ge(
    3,
    (x) => {
      (j.setDome(x), (j.chandelier.position.y = n + x * 9));
    },
    Ie.inOut,
  ),
    (m.nudge = 0.04),
    await we(2));
  let a = new ee.ShaderMaterial({
      transparent: !0,
      depthWrite: !1,
      blending: ee.AdditiveBlending,
      side: ee.DoubleSide,
      uniforms: { t: { value: 0 } },
      vertexShader:
        "varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying vec2 vUv;varying vec3 vN,vV;uniform float t;void main(){float f=pow(abs(dot(vN,vV)),1.3);float s=.7+.3*sin(vUv.y*80.-t*14.);gl_FragColor=vec4(vec3(.4,2.4,.7),f*s*.42+.04);}",
    }),
    r = e ? i.x + Math.sin(Y.yaw) * -2.2 : i.x,
    l = e ? i.z + Math.cos(Y.yaw) * -2.2 : i.z,
    h = 34,
    f = new ee.Mesh(new ee.CylinderGeometry(3.6, 1.4, h, 40, 1, !0), a);
  (f.position.set(r, h / 2, l), f.layers.set(1), oe.scene.add(f));
  let c = new ee.PointLight(6487962, 80, 14, 1.4);
  if (
    (c.position.set(r, 3.2, l),
    oe.scene.add(c),
    j.update.push((x, v) => {
      a.uniforms.t.value = v;
    }),
    le.S.beam(),
    e)
  ) {
    let x = Vt({ outfit: "suit", skin: 14860192 });
    (x.root.position.set(r, 0, l),
      (x.root.rotation.y = Y.yaw),
      oe.scene.add(x.root),
      A.say("Ton clone de secours prend ta place dans le faisceau."),
      await ge(
        5,
        (v) => {
          ((x.root.position.y = v * v * 30), x.update(0.016), (x.gesture = "wave"), (x.gestureT = 0.5), (x.gestureDur = 1));
        },
        Ie.linear,
      ),
      oe.scene.remove(x.root),
      oe.scene.remove(f),
      oe.scene.remove(c),
      xn());
    return;
  }
  lt.list.forEach((x) => {
    Math.random() < 0.7 && x.play("wave", 5);
  });
  let u = new ee.Quaternion().setFromRotationMatrix(
      new ee.Matrix4().lookAt(new ee.Vector3(r, 3, l), new ee.Vector3(r + 1.9, 0.6, l + 1.9), new ee.Vector3(0, 1, 0)),
    ),
    p = new ee.Quaternion().setFromRotationMatrix(
      new ee.Matrix4().lookAt(new ee.Vector3(r, 8, l), new ee.Vector3(r, 30, l), new ee.Vector3(0, 0, -1)),
    );
  ((R("abd").textContent = s),
    (R("abd").hidden = !1),
    await ge(
      2.6,
      (x) => {
        (se.position.set(r, et(i.y, o + 4.2, x), l),
          se.quaternion.slerpQuaternions(t, u, Ie.inOut(x)),
          (oe.fin.uniforms.warp.value = x * 0.3),
          (m.nudge = 0.012));
      },
      Ie.inOut,
    ),
    await ge(
      3.4,
      (x) => {
        (se.position.set(r, et(o + 4.2, o + 26, x * x), l),
          se.quaternion.slerpQuaternions(u, p, Ie.inOut(Te(x * 1.4))),
          (oe.fin.uniforms.warp.value = 0.3 + x * 1.3),
          (m.nudge = 0.012 + x * 0.03));
      },
      Ie.linear,
    ),
    await ge(0.7, (x) => {
      (oe.fin.uniforms.flash.value.set(0.7, 1, 0.75, x), (m.flashA = 0));
    }));
  let g = W0();
  (oe.scene.remove(f),
    oe.scene.remove(c),
    (R("abd").hidden = !0),
    (oe.fin.uniforms.warp.value = 0),
    se.position.set(0, 301, 0.4),
    se.lookAt(0, 302.5, -1.1),
    (se.fov = 78),
    se.updateProjectionMatrix(),
    await ge(1.5, (x) => (oe.fin.uniforms.flash.value.w = 1 - x)),
    le.S.voice(10, 0.7),
    g.al[0].play("point", 2),
    await we(2.2),
    D0());
}
function xn() {
  (j.zoneLights.forEach((s) => (s.intensity = s === j.zoneLights[0] || s === j.zoneLights[1] ? 62 : s === j.zoneLights[2] ? 36 : 42)),
    (j.key.intensity = 500),
    (j.hemi.intensity = 0.62),
    (j.tableLight.intensity = 34),
    (j.chandelier.position.y = 5.1),
    le.duck(0.34),
    (R("hud").hidden = !1));
}
function yi(s, e, t, i) {
  ((R("end").className = "screen " + s),
    (R("end").innerHTML =
      `<h1>${e}</h1>${t}<div class="row"><button class="big" id="e-go" ${d.online ? "hidden" : ""}>${i}</button><button class="ghost" id="e-menu">Menu principal</button></div>`),
    (R("end").hidden = !1),
    (R("e-menu").onclick = gi),
    (R("e-go").onclick = () => {
      ((location.hash = ""), (m.reload = !0), (R("end").hidden = !0), _0());
    }));
}
function Wa() {
  let s = d.stats,
    e = 0;
  try {
    s.nights > 0 && window.BS && BS.evenement && BS.evenement("nuit");
  } catch {}
  try {
    ((e = Math.max(+localStorage.getItem("z777best") || 0, s.nights)), localStorage.setItem("z777best", e));
  } catch {
    e = s.nights;
  }
  return `<dl><div><dt>Nuits tenues</dt><dd>${s.nights} / 6</dd></div><div><dt>Temps de jeu</dt><dd>${Math.floor((s.chrono || 0) / 60)} min ${String(Math.floor((s.chrono || 0) % 60)).padStart(2, "0")} s</dd></div><div><dt>Plus gros gain</dt><dd>${Q(s.best)}</dd></div><div><dt>Paris plac\xE9s</dt><dd>${s.bets}</dd></div><div><dt>Argent mis\xE9</dt><dd>${Q(s.wagered)}</dd></div><div><dt>Record</dt><dd>${e} / 6</dd></div></dl>`;
}
function D0() {
  yi(
    "lose",
    "Embarqu\xE9",
    `<p>Les cousins de Zorg t\u2019ont gard\xE9 pour leur collection. Les tests commencent \xE0 l\u2019aube.</p>${Wa()}`,
    "Retenter sa chance",
  );
}
async function N0() {
  ((d.running = !1),
    (m.state = "cine"),
    A.hudOn(!1),
    Ss(),
    oe.fin.uniforms.flash.value.set(1, 0.72, 0.45, 0),
    se.position.set(0, 1.66, 12),
    se.rotation.set(0, Math.PI, 0, "YXZ"),
    await ge(0.8, (s) => (oe.fin.uniforms.fade.value = 1 - s)),
    lt.cheer(se.position, 40),
    le.S.bigwin(),
    await ge(
      3.4,
      (s) => {
        ((se.position.z = et(12, 15.8, s)), (oe.fin.uniforms.flash.value.w = s));
      },
      Ie.inOut,
    ),
    (() => {
      try {
        if (window.BS && !d.free && !d.online) {
          let t = Math.max(1, Math.round(d.stats.chrono || 0)),
            a = Math.min(9999999, Math.max(0, Math.floor(Math.max(d.stats.pic || 0, (d.money || 0) - (d.loan || 0)))));
          BS.score(t - a / 1e7, { ordre: "bas", libelle: "chrono+max" });
        }
      } catch {}
    })(),
    yi(
      "win",
      "Libre",
      `<p>La Grande Ran\xE7on est pay\xE9e. Le soleil se l\xE8ve sur le d\xE9sert et Zorg te tient la porte. Il te laisse m\xEAme garder ${Q(d.money)}.</p>${Wa()}`,
      "Rejouer",
    ));
}
async function _0() {
  if (
    ((oe.fin.uniforms.flash.value.w = 0),
    (oe.fin.uniforms.fade.value = 0),
    (oe.fin.uniforms.warp.value = 0),
    xn(),
    (R("hud").hidden = !0),
    j.setDome(0),
    lt.list.forEach((s) => (s.gesture = null)),
    d.free)
  )
    return ((oe.fin.uniforms.fade.value = 1), gn());
  if (d.online) return gi();
  mn();
}
function Z0() {
  ((R("t-go").onclick = mn),
    (R("t-free").onclick = gn),
    hn("n"),
    j0(),
    document.querySelectorAll(".mode").forEach((i) => {
      i.onmouseenter = i.onfocus = () => hn(i.dataset.m);
    }),
    (R("t-how").onclick = () => (R("how").hidden = !1)),
    (R("how-x").onclick = () => (R("how").hidden = !0)),
    (R("t-opt").onclick = () => {
      ((m.optMenu = !0), (R("p-quit").hidden = !0), (R("p-res").textContent = "Fermer"), (R("pause").hidden = !1));
    }),
    (R("p-res").onclick = () => {
      if (m.optMenu) {
        ((m.optMenu = !1), (R("pause").hidden = !0), (R("p-quit").hidden = !1), (R("p-res").textContent = "Reprendre"));
        return;
      }
      Js(!1);
    }),
    (R("btn-use").onclick = () => Ga()),
    (R("p-quit").onclick = () => {
      ((R("pause").hidden = !0), gi());
    }));
  let s = R("o-q");
  ((s.value = oe.quality),
    (s.onchange = () => {
      oe.setQuality(s.value);
      try {
        localStorage.setItem("z777q", s.value);
      } catch {}
    }));
  let e = R("o-v");
  e.oninput = () => le.setVolume(+e.value);
  let t = R("o-s");
  ((t.oninput = () => (Me.sens = +t.value)), (A.onLeave = pn));
}
window.addEventListener("error", (s) => {
  let e = R("l-err");
  e && !R("loader").hidden && ((e.hidden = !1), (e.textContent = "Le jeu n\u2019a pas pu d\xE9marrer : " + s.message));
});
d0().catch((s) => {
  console.error(s);
  let e = R("l-err");
  ((e.hidden = !1), (e.textContent = "Ton navigateur ne peut pas lancer le rendu 3D (WebGL2 requis). " + s.message));
});
// ---------- Garde-robe : skins de base + skin de la semaine gagné avec les missions du site ----------
var ZS = {
  classique: { nom: "Smoking classique", outfit: "tux", skin: 11054500, c: "#0e1016" },
  costard: { nom: "Costard bleu", outfit: "suit", skin: 10525352, hat: "fedora", c: "#123f4a" },
  chemise: { nom: "Chemise hawaïenne", outfit: "hawaii", skin: 11840406, c: "#f5f5f5" },
  robe: { nom: "Paillettes émeraude", outfit: "gown", skin: 9412496, c: "#0f6a60" },
  pacha: { nom: "Le Pacha", outfit: "velvet", skin: 8299167, hat: "fez", c: "#2c0610", s: 1 },
  jackpot: { nom: "Roi du Jackpot", outfit: "gold", skin: 5216915, hat: "visor", c: "#c99a3e", s: 1 },
  blanc: { nom: "Smoking blanc", outfit: "blanc", skin: 11054500, hat: "fedora", c: "#f0f0f0", s: 1 },
  alien: { nom: "Déguisement d'alien", outfit: "alien", skin: 9427307, hat: "visor", c: "#22ae42", s: 1 },
  flamant: { nom: "Flamant du désert", outfit: "rose", skin: 11840406, hat: "fedora", c: "#ff4fa3", s: 1 },
  neon: { nom: "Néon de minuit", outfit: "neon", skin: 10525352, hat: "visor", c: "#22d3ee", s: 1 },
  croupier: { nom: "Croupier de minuit", outfit: "vest", skin: 9420703, hat: "fez", c: "#12141a", s: 1 },
  parrain: { nom: "Parrain du désert", outfit: "noir", skin: 8300456, hat: "fedora", c: "#0a0a0a", s: 1 },
};
var ZS_BASE = ["classique", "costard", "chemise", "robe"];
function zsGagnes() {
  try {
    return JSON.parse(localStorage.getItem("z777skins") || "[]");
  } catch (e) {
    return [];
  }
}
function zsPossede(k) {
  return ZS_BASE.includes(k) || zsGagnes().includes(k);
}
function zsActuel() {
  var k = "";
  try {
    k = localStorage.getItem("z777skin") || "";
  } catch (e) {}
  return ZS[k] && zsPossede(k) ? k : "";
}
function zsOpts(k, id) {
  var z = ZS[k];
  if (z) return { outfit: z.outfit, skin: z.skin, hat: z.hat || null, humain: k };
  return { outfit: A0[(id || 0) % 6], skin: I0[(id || 0) % 6], humain: ZS_BASE[(id || 0) % ZS_BASE.length] };
}
// Un joueur a changé de skin : on reconstruit son personnage
function zsMaj(e) {
  var g = Gt.get(e.id);
  if (!g || (e.sk || "") === g.sk) return;
  oe.scene.remove(g.a.root);
  var i = lt.list.indexOf(g.a);
  i >= 0 && lt.list.splice(i, 1);
  Gt.delete(e.id);
}
var zwR = null,
  zwH = null,
  zwVu = "";
function zwVue(k) {
  var c = R("wr-c");
  try {
    if (!zwR) {
      zwR = {
        r: new Be.WebGLRenderer({ canvas: c, antialias: !0, alpha: !0 }),
        sc: new Be.Scene(),
        cam: new Be.PerspectiveCamera(26, c.width / c.height, 0.1, 40),
      };
      zwR.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      zwR.r.setSize(c.width, c.height, !1);
      zwR.r.toneMapping = Be.ACESFilmicToneMapping;
      zwR.r.toneMappingExposure = 1.1;
      zwR.cam.position.set(0, 1.0, 6.6);
      zwR.cam.lookAt(0, 0.92, 0);
      zwR.sc.add(new Be.HemisphereLight(16777215, 3355443, 1.8));
      var l1 = new Be.DirectionalLight(16777215, 2.4);
      l1.position.set(2, 4, 3);
      zwR.sc.add(l1);
      var l2 = new Be.DirectionalLight(14263619, 1.4);
      l2.position.set(-3, 2, -2);
      zwR.sc.add(l2);
    }
    if (zwR.perso) zwR.sc.remove(zwR.perso.root);
    zwR.perso = Vt(zsOpts(k, 0));
    zwR.sc.add(zwR.perso.root);
    if (!zwR.anim) {
      var t0 = performance.now(),
        f = function (t) {
          if (R("wardrobe").hidden) {
            zwR.anim = 0;
            return;
          }
          if (zwR.perso) zwR.perso.root.rotation.y = Math.sin((t - t0) / 1500) * 0.8;
          zwR.r.render(zwR.sc, zwR.cam);
          zwR.anim = requestAnimationFrame(f);
        };
      zwR.anim = requestAnimationFrame(f);
    }
  } catch (err) {
    console.warn(err);
  }
}
function zwTemps(o) {
  return o.type === "secondes" ? Math.floor(o.val / 60) + " / " + Math.floor(o.but / 60) + " min" : o.val + " / " + o.but;
}
function zwDessiner() {
  var actuel = zsActuel() || "classique",
    gagnes = zsGagnes(),
    h = zwH;
  if (!zwVu) zwVu = actuel;
  var hb = R("wr-hebdo");
  if (h && ZS[h.skin]) {
    var eu = gagnes.includes(h.skin);
    hb.innerHTML =
      "<b>Skin de la semaine : " +
      fi(ZS[h.skin].nom) +
      "</b><p>" +
      (eu ? "Gagné ! Il est à toi pour toujours." : "À gagner avec les missions de la semaine.") +
      '</p><button class="mi" id="wr-mis">Voir les missions</button>';
    R("wr-mis").onclick = msOuvrir;
  } else hb.innerHTML = "<b>Un skin à gagner chaque semaine</b><p>Les missions sont dans l’onglet « Missions » du menu.</p>";
  R("wr-g").innerHTML = Object.keys(ZS)
    .map(function (k) {
      var z = ZS[k],
        a = zsPossede(k),
        sem = h && h.skin === k && !a;
      return (
        '<button class="wr-s' +
        (a ? "" : " verrou") +
        (sem ? " semaine" : "") +
        (k === zwVu ? " vu" : "") +
        (k === actuel ? " porte" : "") +
        '" data-sk="' +
        k +
        '">' +
        (sem ? '<span class="badge">Skin de la semaine</span>' : "") +
        '<span class="pastilles"><i style="background:' +
        z.c +
        '"></i><i style="background:#' +
        z.skin.toString(16).padStart(6, "0") +
        '"></i></span>' +
        "<b>" +
        fi(z.nom) +
        "</b><small>" +
        (k === actuel ? "Porté" : a ? (z.s ? "Gagné" : "Disponible") : sem ? "Missions de la semaine" : "🔒 Revient une autre semaine") +
        "</small></button>"
      );
    })
    .join("");
  R("wr-nom").textContent = ZS[zwVu].nom;
  var p = R("wr-porter"),
    ok = zsPossede(zwVu);
  p.disabled = !ok || zwVu === actuel;
  p.textContent = zwVu === actuel ? "Tu portes ce skin" : ok ? "Porter ce skin" : "🔒 Pas encore gagné";
}
async function zwOuvrir() {
  try {
    le.init();
  } catch (e) {}
  R("title").hidden = !0;
  R("wardrobe").hidden = !1;
  zwVu = zsActuel() || "classique";
  zwDessiner();
  zwVue(zwVu);
  try {
    var h = window.BS && BS.recompenses ? await BS.recompenses() : null;
    if (h) {
      zwH = h;
      try {
        localStorage.setItem("z777skins", JSON.stringify(h.obtenus || []));
      } catch (e) {}
      zwDessiner();
    }
  } catch (e) {
    console.warn(e);
  }
}
R("t-skin").onclick = zwOuvrir;
R("wr-x").onclick = function () {
  R("wardrobe").hidden = !0;
  R("title").hidden = !1;
};
R("wr-g").onclick = function (ev) {
  var b = ev.target.closest("[data-sk]");
  if (!b) return;
  zwVu = b.dataset.sk;
  zwDessiner();
  zwVue(zwVu);
};
R("wr-porter").onclick = function () {
  if (!zsPossede(zwVu)) return;
  try {
    localStorage.setItem("z777skin", zwVu);
  } catch (e) {}
  zwDessiner();
};

// ---------- Missions : objectifs du jour (cadre « Pluie de pièces ») et missions de la semaine (skin) ----------
function msListe(l) {
  return (
    "<ul>" +
    l
      .map(function (o) {
        return (
          '<li class="' +
          (o.fait ? "ok" : "") +
          '"><span class="c">' +
          (o.fait ? "✓" : "") +
          "</span><b>" +
          fi(o.nom) +
          "</b><small>" +
          zwTemps(o) +
          '</small><i style="--p:' +
          Math.round((o.val / o.but) * 100) +
          '%"></i></li>'
        );
      })
      .join("") +
    "</ul>"
  );
}
async function msOuvrir() {
  try {
    le.init();
  } catch (e) {}
  R("title").hidden = !0;
  R("wardrobe").hidden = !0;
  R("missions").hidden = !1;
  var c = R("ms-c");
  c.innerHTML = '<p class="ms-vide">Chargement des missions…</p>';
  var h = null;
  try {
    h = window.BS && BS.recompenses ? await BS.recompenses() : null;
  } catch (e) {
    console.warn(e);
  }
  if (!h) {
    c.innerHTML =
      '<div class="ms-vide"><b>Connecte-toi pour jouer les missions</b><br>Ouvre Zone 67 depuis le site BS arcade center, connecté à ton compte : tu auras 3 objectifs chaque jour (pour gagner le cadre « Pluie de pièces ») et 3 missions chaque semaine (pour gagner le skin de la semaine).</div>';
    return;
  }
  zwH = h;
  try {
    localStorage.setItem("z777skins", JSON.stringify(h.obtenus || []));
  } catch (e) {}
  var j = h.jour,
    fin = Math.max(1, Math.ceil((new Date(h.fin + "T00:00:00") - Date.now()) / 864e5)),
    eu = (h.obtenus || []).includes(h.skin),
    sk = ZS[h.skin];
  c.innerHTML =
    '<div class="ms-grille">' +
    (j
      ? '<div class="ms-bloc"><h3>Objectifs du jour</h3><p class="meta">Ils reviennent chaque jour à minuit. Le temps compte quand le jeu est ouvert à l’écran.</p>' +
        msListe(j.objectifs) +
        '<p class="ms-prix">' +
        (j.debloque
          ? "Cadre <b>Pluie de pièces</b> débloqué ! Mets-le depuis ton profil sur le site."
          : "Récompense : le cadre de profil <b>Pluie de pièces</b>. Réussis les 3 objectifs " +
            j.jours_but +
            " jours différents (" +
            j.jours +
            " / " +
            j.jours_but +
            ").") +
        "</p></div>"
      : "") +
    '<div class="ms-bloc or"><h3>Missions de la semaine</h3><p class="meta">Encore ' +
    fin +
    " jour" +
    (fin > 1 ? "s" : "") +
    ". Chaque lundi : 3 nouvelles missions et un nouveau skin.</p>" +
    msListe(h.missions) +
    '<p class="ms-prix">' +
    (eu
      ? "Skin <b>" + fi(sk ? sk.nom : h.skin_nom) + "</b> gagné ! Il est dans ta garde-robe."
      : "Récompense : le skin <b>" + fi(sk ? sk.nom : h.skin_nom) + "</b>, à toi pour toujours.") +
    ' <button class="mi" id="ms-gr">Voir dans la garde-robe</button></p></div></div>';
  R("ms-gr").onclick = function () {
    R("missions").hidden = !0;
    zwOuvrir().then(function () {
      if (sk) {
        zwVu = h.skin;
        zwDessiner();
        zwVue(zwVu);
      }
    });
  };
}
R("t-mis").onclick = msOuvrir;
R("ms-x").onclick = function () {
  R("missions").hidden = !0;
  R("title").hidden = !1;
};
export { os as FACES };
