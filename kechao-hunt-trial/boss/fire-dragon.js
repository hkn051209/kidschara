/*!
00GameDevs exported assets — original code only
This license applies only to original code delivered by the VFX, Shader and Object copy/download functions. Website UI code, branding, avatars and promotional images are not licensed by this notice. Third-party code retains its own copyright and license.

The MIT License

Copyright (c) 2026 00GameDevs (@00vchannel)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

Third-party dependency: Three.js (including its addons).
Keep the notices supplied with each dependency when distributing your game.
The notice below does not replace any additional notices in imported modules.

The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
// 00GameDevs — Fire Dragon / 火焰巨龍; three@0.187.0.
// const dragon = createGameObject(); scene.add(dragon.group);
// Switch animations: dragon.setAnimation('hover_idle' | 'hover_to_fly' | 'fly_forward' | 'fly_to_hover' | 'cast_fireball' | 'death' | 'demo_sequence');
// Fireball socket & event hook: dragon.onAnimationEvent((ev, spawn) => { ... }); or dragon.sockets.fireball / dragon.getFireballSpawnTransform().
// In your render loop: dragon.update(deltaSeconds). Or use dragon.setTime(seconds) / dragon.setQuality('high' | 'medium' | 'low').
// Units: meters; Y up; origin at base center. Call dragon.dispose() when finished.
// 変更あり(modified): Claude Duet が three r147 の ふつうの スクリプト用に かたちを かえた(tools/dragonkit.js)。
(function (g) {
  const THREE = g.THREE;
  if (!THREE.SRGBColorSpace) THREE.SRGBColorSpace = 'srgb';

var __vfxModule = (function(exports, three) {

Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
//#region \0rolldown/runtime.js
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) {
					__defProp(to, key, {
						get: ((k) => from[k]).bind(null, key),
						enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
					});
				}
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));

//#endregion
three = __toESM(three, 1);

//#region src/objects/fire-dragon-core.js
	const _DragonSharedTextures = {
		noiseTex: null,
		plateTex: null,
		refCount: 0,
		acquire(THREE) {
			this.refCount++;
			if (this.noiseTex && this.plateTex) return {
				noiseTex: this.noiseTex,
				plateTex: this.plateTex
			};
			const hash2 = (x, y, p) => {
				const xm = (x % p + p) % p;
				const ym = (y % p + p) % p;
				let h = Math.imul(xm, 374761393) ^ Math.imul(ym, 668265263) ^ Math.imul(p, 1442695041);
				h = Math.imul(h ^ h >>> 13, 1274126177);
				return ((h ^ h >>> 16) >>> 0) / 4294967296;
			};
			const tileNoise = (u, v, p) => {
				const gx = u * p, gy = v * p;
				const ix = gx | 0, iy = gy | 0;
				const fx = gx - ix, fy = gy - iy;
				const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
				const a = hash2(ix, iy, p), b = hash2(ix + 1, iy, p);
				const c = hash2(ix, iy + 1, p), d = hash2(ix + 1, iy + 1, p);
				return a + (b - a) * ux + (c + (d - c) * ux - (a + (b - a) * ux)) * uy;
			};
			const tileFbm = (u, v, baseP, oct) => {
				let val = 0, amp = .5, p = baseP, norm = 0;
				for (let o = 0; o < oct; o++) {
					val += amp * tileNoise(u, v, p);
					norm += amp;
					p <<= 1;
					amp *= .5;
				}
				return val / norm;
			};
			const nSize = 128;
			const nData = /* @__PURE__ */ new Uint8Array(65536);
			for (let y = 0; y < nSize; y++) {
				const v = y / nSize;
				for (let x = 0; x < nSize; x++) {
					const u = x / nSize;
					const idx = (y * nSize + x) * 4;
					nData[idx + 0] = tileNoise(u, v, 8) * 255 | 0;
					nData[idx + 1] = tileFbm(u, v, 4, 2) * 255 | 0;
					nData[idx + 2] = tileFbm(u, v, 4, 4) * 255 | 0;
					nData[idx + 3] = tileFbm(u + .37, v + .61, 6, 4) * 255 | 0;
				}
			}
			const noiseTex = new THREE.DataTexture(nData, nSize, nSize, THREE.RGBAFormat);
			noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
			noiseTex.magFilter = THREE.LinearFilter;
			noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
			noiseTex.generateMipmaps = true;
			noiseTex.needsUpdate = true;
			const pSize = 256;
			const cells = 5;
			const jitterX = /* @__PURE__ */ new Float32Array(25);
			const jitterY = /* @__PURE__ */ new Float32Array(25);
			const cellIds = /* @__PURE__ */ new Float32Array(25);
			for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
				const k = cy * cells + cx;
				jitterX[k] = hash2(cx, cy, 101) * .76;
				jitterY[k] = hash2(cx + 19, cy + 37, 107) * .76;
				cellIds[k] = hash2(cx + 53, cy + 71, 131);
			}
			const pData = new Uint8Array(pSize * pSize * 4);
			for (let y = 0; y < pSize; y++) {
				const v = y / pSize;
				for (let x = 0; x < pSize; x++) {
					const u = x / pSize;
					const wx = (tileFbm(u + .13, v + .41, 4, 2) - .5) * .32;
					const wy = (tileFbm(u + .67, v + .23, 4, 2) - .5) * .32;
					let gx = u * cells + wx;
					if (gx < 0) gx += cells;
					else if (gx >= cells) gx -= cells;
					let gy = v * cells + wy;
					if (gy < 0) gy += cells;
					else if (gy >= cells) gy -= cells;
					const ix = gx | 0, iy = gy | 0;
					const fx = gx - ix, fy = gy - iy;
					let md = 8, md2 = 8;
					let mrx = 0, mry = 0, mr2x = 1, mr2y = 0;
					let bestId = 0;
					for (let dj = -1; dj <= 1; dj++) {
						let ny = iy + dj;
						if (ny < 0) ny += cells;
						else if (ny >= cells) ny -= cells;
						const rowOff = ny * cells;
						for (let di = -1; di <= 1; di++) {
							let nx = ix + di;
							if (nx < 0) nx += cells;
							else if (nx >= cells) nx -= cells;
							const k = rowOff + nx;
							const rx = di + jitterX[k] - fx;
							const ry = dj + jitterY[k] - fy;
							const d = rx * rx + ry * ry;
							if (d < md) {
								md2 = md;
								mr2x = mrx;
								mr2y = mry;
								md = d;
								mrx = rx;
								mry = ry;
								bestId = cellIds[k];
							} else if (d < md2) {
								md2 = d;
								mr2x = rx;
								mr2y = ry;
							}
						}
					}
					const dx = mr2x - mrx, dy = mr2y - mry;
					const len = Math.sqrt(dx * dx + dy * dy) || 1;
					const edgeD = ((mrx + mr2x) * .5 * dx + (mry + mr2y) * .5 * dy) / len;
					const brush = tileFbm(u * 2, v * 2, 6, 2);
					const fault = tileFbm(u, v, 3, 3) * .72 + tileNoise(u + .51, v + .29, 5) * .28;
					const idx = (y * pSize + x) * 4;
					const eNorm = edgeD / .65;
					pData[idx + 0] = eNorm <= 0 ? 0 : eNorm >= 1 ? 255 : eNorm * 255 | 0;
					pData[idx + 1] = bestId * 255 | 0;
					pData[idx + 2] = brush <= 0 ? 0 : brush >= 1 ? 255 : brush * 255 | 0;
					pData[idx + 3] = fault <= 0 ? 0 : fault >= 1 ? 255 : fault * 255 | 0;
				}
			}
			const plateTex = new THREE.DataTexture(pData, pSize, pSize, THREE.RGBAFormat);
			plateTex.wrapS = plateTex.wrapT = THREE.RepeatWrapping;
			plateTex.magFilter = THREE.LinearFilter;
			plateTex.minFilter = THREE.LinearMipmapLinearFilter;
			plateTex.generateMipmaps = true;
			plateTex.needsUpdate = true;
			this.noiseTex = noiseTex;
			this.plateTex = plateTex;
			return {
				noiseTex,
				plateTex
			};
		},
		release() {
			this.refCount = Math.max(0, this.refCount - 1);
			if (this.refCount === 0) {
				if (this.noiseTex) {
					this.noiseTex.dispose();
					this.noiseTex = null;
				}
				if (this.plateTex) {
					this.plateTex.dispose();
					this.plateTex = null;
				}
			}
		}
	};
	function createFireDragon$1(THREE, mergeGeometriesFn, userOptions = {}) {
		const params = Object.assign({
			coreColor: "#fff5c0",
			midColor: "#ff9c1a",
			outerColor: "#d92600",
			armorColor: "#383e4d",
			inkColor: "#120e18",
			flameTurbulence: 1,
			magmaIntensity: 1.35,
			glowIntensity: 1,
			smokeIntensity: 1,
			emberIntensity: 1,
			outlineWidth: .024,
			wingAmplitude: 1,
			scale: 1
		}, userOptions);
		const root = new THREE.Group();
		root.name = "FireDragonRoot";
		const { noiseTex, plateTex } = _DragonSharedTextures.acquire(THREE);
		const disposables = {
			geometries: [],
			materials: [],
			instancedMeshes: []
		};
		const trackInst = (im) => {
			disposables.instancedMeshes.push(im);
			return im;
		};
		const trackGeo = (g) => {
			disposables.geometries.push(g);
			return g;
		};
		const trackMat = (m) => {
			disposables.materials.push(m);
			return m;
		};
		const GLSL_NOISE = `
    uniform sampler2D uNoiseTex;
    float fbm(vec2 p) { return texture2D(uNoiseTex, p * 0.25).b; }
    float fbm2(vec2 p) { return texture2D(uNoiseTex, p * 0.25).g; }
  `;
		const GLSL_EULER_ROT = `
    mat3 eulerXYZ(vec3 r) {
      vec3 c = cos(r), s = sin(r);
      return mat3(
        c.y*c.z, -c.y*s.z, s.y,
        c.x*s.z + c.z*s.x*s.y, c.x*c.z - s.x*s.y*s.z, -c.y*s.x,
        s.x*s.z - c.x*c.z*s.y, c.z*s.x + c.x*s.y*s.z, c.x*c.y
      );
    }
  `;
		const MAX_BONES = 20;
		const boneList = [];
		const boneIndexMap = /* @__PURE__ */ new Map();
		const boneMatrices = Array.from({ length: MAX_BONES }, () => new THREE.Matrix4());
		const _rootInv = new THREE.Matrix4();
		function getBoneIndex(obj) {
			let idx = boneIndexMap.get(obj);
			if (idx === void 0) {
				idx = boneList.length;
				boneList.push(obj);
				boneIndexMap.set(obj, idx);
			}
			return idx;
		}
		const batchedArmorGeos = [];
		const batchedFlameGeos = [];
		const batchedWingFireGeos = [];
		const batchedFurnaceGeos = [];
		const batchedToothGeos = [];
		function tagBoneGeo(geo, boneIdx) {
			const count = geo.attributes.position.count;
			const arr = new Float32Array(count);
			arr.fill(boneIdx);
			geo.setAttribute("aBoneIdx", new THREE.BufferAttribute(arr, 1));
			return geo;
		}
		function stripToCoreAttrs(geo) {
			for (const k of Object.keys(geo.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") geo.deleteAttribute(k);
			return geo;
		}
		const sharedUniforms = {
			uTime: { value: 0 },
			uVfxTime: { value: 0 },
			uNoiseTex: { value: noiseTex },
			uPlateTex: { value: plateTex },
			uCoreColor: { value: new THREE.Color(params.coreColor) },
			uMidColor: { value: new THREE.Color(params.midColor) },
			uOuterColor: { value: new THREE.Color(params.outerColor) },
			uArmorColor: { value: new THREE.Color(params.armorColor) },
			uInkColor: { value: new THREE.Color(params.inkColor) },
			uTurbulence: { value: params.flameTurbulence },
			uMagmaIntensity: { value: params.magmaIntensity },
			uGlowIntensity: { value: params.glowIntensity },
			uSmokeIntensity: { value: params.smokeIntensity },
			uOutlineWidth: { value: params.outlineWidth },
			uBoneMatrices: { value: boneMatrices },
			uLifeGlow: { value: 1 },
			uWingSlam: { value: 0 },
			uDownwashPhase: { value: 0 },
			uDownwashGain: { value: 1 },
			uDeathImpact: { value: 0 },
			uDeathCool: { value: 0 },
			uDeathFade: { value: 0 },
			uPTime: { value: 0 },
			uPNorm: { value: 0 },
			uPSlip: { value: 0 },
			uPEscale: { value: 1 },
			uPLoopDur: { value: 2.4 },
			uPIsLoop: { value: 1 }
		};
		const armorMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uPlateTex: sharedUniforms.uPlateTex,
				uArmorColor: sharedUniforms.uArmorColor,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uMagmaIntensity: sharedUniforms.uMagmaIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aMagma;
      attribute float aGlowTip;
      attribute float aBoneIdx;
      uniform mat4 uBoneMatrices[20];
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      varying vec3 vObjNormal;
      varying vec3 vViewNormal;
      varying float vMagma;
      varying float vGlowTip;
      void main() {
        vObjPos = position;
        vObjNormal = normal;
        vMagma = aMagma;
        vGlowTip = aGlowTip;
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        vec4 mvPos = modelViewMatrix * (bMat * vec4(position, 1.0));
        vViewPos = -mvPos.xyz;
        vViewNormal = normalize(normalMatrix * (mat3(bMat) * normal));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
			fragmentShader: `
      uniform float uVfxTime;
      uniform sampler2D uPlateTex;
      uniform vec3 uArmorColor;
      uniform vec3 uCoreColor;
      uniform vec3 uMidColor;
      uniform vec3 uOuterColor;
      uniform vec3 uInkColor;
      uniform float uMagmaIntensity;
      uniform float uLifeGlow;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      varying vec3 vObjNormal;
      varying vec3 vViewNormal;
      varying float vMagma;
      varying float vGlowTip;

      const vec3 KEY_DIR   = vec3(0.42, 0.78, 0.46);
      const vec3 FILL_DIR  = vec3(-0.68, 0.34, 0.65);
      const vec3 UNDER_DIR = vec3(-0.22, -0.82, 0.52);

      void main() {
        vec3 smoothN = normalize(vViewNormal);
        vec3 rawCross = cross(dFdx(-vViewPos), dFdy(-vViewPos));
        float rawLen = length(rawCross);
        vec3 rawFaceN = rawLen > 1e-6 ? (rawCross / rawLen) : smoothN;
        if (dot(rawFaceN, smoothN) < 0.0) rawFaceN = -rawFaceN;
        vec3 baseN = normalize(mix(smoothN, rawFaceN, 0.52));
        vec3 viewDir = normalize(vViewPos);

        // Sharp power-8 triplanar lookup into pre-baked 256x256 Voronoi Basalt Plate LUT (zero seams, ~15x faster!)
        vec3 wn = abs(normalize(vObjNormal));
        wn = wn * wn; wn = wn * wn; wn = wn * wn;
        wn /= (wn.x + wn.y + wn.z + 1e-5);
        vec3 sc = vec3(vObjPos.x * 0.76, vObjPos.y * 0.64, vObjPos.z * 0.58);
        vec4 pSample = texture2D(uPlateTex, sc.yz) * wn.x
                     + texture2D(uPlateTex, sc.xz) * wn.y
                     + texture2D(uPlateTex, sc.xy) * wn.z;
        float edgeDist = pSample.r * 0.65;
        float cellId = pSample.g;
        float brushGrain = pSample.b;
        float faultVal = pSample.a;

        vec3 plateTilt = vec3(
          fract(cellId * 13.7) - 0.5,
          fract(cellId * 29.3) - 0.5,
          fract(cellId * 41.1) - 0.5
        ) * 0.20;
        vec3 plateN = normalize(baseN + plateTilt);

        // Dark Fantasy Epic Painterly Lighting: cool moonlit-slate bevels vs warm molten under-bounce!
        float ndl = dot(plateN, KEY_DIR);
        float ndf = max(0.0, dot(plateN, FILL_DIR));
        float painterlyRamp = smoothstep(-0.35, 0.72, ndl + (brushGrain - 0.5) * 0.24);
        float celAccent = ndl > 0.42 ? 1.22 : (ndl > 0.02 ? 0.94 : 0.68);
        float toneStep = mix(0.54, 1.56, painterlyRamp) * celAccent;
        float plateTone = 0.84 + 0.32 * cellId;

        vec3 shadowTint = mix(uInkColor * 1.45, uArmorColor * vec3(0.72, 0.70, 0.88), 0.55);
        vec3 litTint = uArmorColor * vec3(1.18, 1.22, 1.36) + vec3(0.06, 0.08, 0.13);
        vec3 stoneCol = mix(shadowTint, litTint, clamp((toneStep - 0.48) * 0.92, 0.0, 1.0)) * plateTone;

        stoneCol += vec3(0.11, 0.14, 0.22) * ndf * (0.75 + 0.35 * brushGrain);
        float bevelBand = smoothstep(0.036, 0.080, edgeDist) * (1.0 - smoothstep(0.080, 0.175, edgeDist));
        stoneCol += vec3(0.24, 0.29, 0.40) * bevelBand * smoothstep(-0.18, 0.60, ndl + 0.22);

        float spec = smoothstep(0.74, 0.90, dot(reflect(-KEY_DIR, plateN), viewDir));
        stoneCol += vec3(0.28, 0.34, 0.46) * spec * (0.7 + 0.4 * brushGrain);
        stoneCol *= (0.88 + 0.24 * brushGrain);

        float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(plateN, viewDir))), 2.5);
        float skyUp = smoothstep(-0.2, 0.75, plateN.y);
        stoneCol += vec3(0.26, 0.33, 0.48) * fresnel * skyUp * 0.68;

        float underFire = max(0.0, dot(plateN, UNDER_DIR));
        float lifeScale = clamp(uLifeGlow, 0.08, 2.2);
        stoneCol += mix(uOuterColor, uMidColor, 0.38) * underFire * 0.46 * min(1.35, lifeScale);
        stoneCol += mix(uOuterColor, uMidColor, 0.45) * fresnel * (1.0 - skyUp * 0.65) * 0.44 * min(1.4, lifeScale);

        // Hand-inked dark volcanic crevices between basalt plates
        float aa = max(0.012, fwidth(edgeDist) * 1.15);
        float inkSeam = 1.0 - smoothstep(0.018 - aa, 0.054 + aa, edgeDist);
        vec3 baseCol = mix(stoneCol, uInkColor * 0.85, inkSeam * 0.82);

        // Focal-concentrated molten magma fissures clustered at chest, shoulders & wing roots
        float outerMagma = max(0.0, vMagma);
        float pulse = 0.86 + 0.14 * sin(uVfxTime * 3.2 + cellId * 6.2831 + vObjPos.y * 1.7);
        float veinMask = smoothstep(0.46, 0.72, faultVal);
        float magmaZone = smoothstep(0.40, 0.86, outerMagma) * (0.14 + 0.86 * veinMask);
        float crackW = 0.018 + 0.046 * magmaZone;
        float magmaCore = (1.0 - smoothstep(0.006, crackW * 0.48 + aa * 0.7, edgeDist)) * magmaZone;
        float magmaMid  = (1.0 - smoothstep(0.012, crackW * 1.05 + aa, edgeDist)) * magmaZone;
        float heatBleed = (1.0 - smoothstep(crackW * 0.5, crackW * 2.8 + aa, edgeDist)) * magmaZone * 0.52;

        float mGain = uMagmaIntensity * pulse * lifeScale;
        baseCol += uOuterColor * heatBleed * (0.78 * mGain);

        vec3 crackGlow = mix(uOuterColor, uMidColor, smoothstep(0.14, 0.68, magmaMid));
        crackGlow = mix(crackGlow, uCoreColor * 1.28, smoothstep(0.24, 0.82, magmaCore));
        float finalMagmaMask = smoothstep(0.16, 0.62, magmaMid);
        baseCol = mix(baseCol, crackGlow * (1.18 * mGain), finalMagmaMask);

        if (vGlowTip > 0.01) {
          float tipHeat = smoothstep(0.18, 0.96, vGlowTip + (brushGrain - 0.5) * 0.18);
          float tipCore = smoothstep(0.62, 1.0, vGlowTip);
          vec3 tipCol = mix(uOuterColor * 1.15, uMidColor * 1.22, smoothstep(0.20, 0.75, tipHeat));
          tipCol = mix(tipCol, uCoreColor * 1.25, tipCore);
          baseCol = mix(baseCol, tipCol * (0.95 + 0.35 * mGain), tipHeat * min(1.0, 0.35 + 0.65 * lifeScale));
        }

        // Distinct organic dragon inner-mouth mucosa, palate ridges, seared gums & glowing throat veins
        if (vMagma < -0.01) {
          float mouthMask = smoothstep(0.01, 0.30, -vMagma);
          float throatHeat = smoothstep(0.58, 1.0, -vMagma);
          float mouthPulse = 0.88 + 0.14 * sin(uVfxTime * 3.8 - vObjPos.z * 5.2 + brushGrain * 4.0);
          float palateWave = 0.5 + 0.5 * sin(vObjPos.z * 28.0 + abs(vObjPos.x) * 16.0 + (brushGrain - 0.5) * 2.8);
          float muscleFiber = 0.5 + 0.5 * sin(vObjPos.x * 40.0 + vObjPos.z * 7.5 + faultVal * 5.5);
          float fleshTex = mix(palateWave, muscleFiber, 0.32);

          vec3 mouthN = normalize(mix(smoothN, rawFaceN, 0.24));
          float mLit = 0.44 + 0.56 * max(0.0, dot(mouthN, KEY_DIR)) + 0.32 * max(0.0, dot(mouthN, FILL_DIR));
          vec3 deepGum = mix(uInkColor * 1.05, vec3(0.14, 0.014, 0.026), 0.78);
          vec3 ridgeFlesh = vec3(0.48, 0.068, 0.064) * (0.80 + 0.38 * brushGrain);
          float ribStep = smoothstep(0.24, 0.78, fleshTex);
          vec3 mouthCol = mix(deepGum, ridgeFlesh, ribStep) * mLit;

          // Glossy wet-heat specular sheen on raised fleshy ridges (contrasts sharply against dry basalt armor)
          float wetSpec = pow(max(0.0001, dot(reflect(-KEY_DIR, mouthN), viewDir)), 15.0);
          mouthCol += vec3(1.0, 0.62, 0.44) * wetSpec * (0.36 + 0.48 * ribStep);

          // Glowing fiery arterial veins inside recessed grooves & furnace throat glow deeper inside mouth
          float grooveGlow = (1.0 - ribStep) * smoothstep(0.42, 0.80, faultVal);
          float artery = grooveGlow * (0.45 + 0.55 * throatHeat);
          float mouthGain = uMagmaIntensity * mouthPulse * min(1.55, lifeScale);
          vec3 mouthEmber = mix(uOuterColor, uMidColor, smoothstep(0.16, 0.80, throatHeat + artery * 0.45));
          mouthEmber = mix(mouthEmber, uCoreColor * 1.15, smoothstep(0.76, 1.0, throatHeat * (0.65 + 0.45 * artery)));
          mouthCol += mouthEmber * (artery * 0.68 + throatHeat * 0.36) * mouthGain;

          baseCol = mix(baseCol, mouthCol, mouthMask);
        }

        gl_FragColor = vec4(baseCol, 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		const outlineMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uInkColor: sharedUniforms.uInkColor,
				uOutlineWidth: sharedUniforms.uOutlineWidth,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aOutlineScale;
      attribute float aBoneIdx;
      uniform mat4 uBoneMatrices[20];
      uniform float uOutlineWidth;
      void main() {
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        vec3 skinnedPos = (bMat * vec4(position, 1.0)).xyz;
        vec3 skinnedN = normalize(mat3(bMat) * normal);
        vec3 extruded = skinnedPos + skinnedN * (uOutlineWidth * aOutlineScale);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
			fragmentShader: `
      uniform vec3 uInkColor;
      void main() {
        gl_FragColor = vec4(uInkColor, 1.0);
      }
    `,
			side: THREE.BackSide
		}));
		const furnaceCoreMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uMagmaIntensity: sharedUniforms.uMagmaIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uTurbulence: sharedUniforms.uTurbulence,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aBoneIdx;
      uniform mat4 uBoneMatrices[20];
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        vec4 mvPos = modelViewMatrix * (bMat * vec4(position, 1.0));
        vViewNormal = normalize(normalMatrix * (mat3(bMat) * normal));
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uMagmaIntensity, uLifeGlow, uTurbulence;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      ${GLSL_NOISE}
      void main() {
        float t = uVfxTime * 1.8 * max(0.25, uTurbulence);
        float n1 = fbm(vec2(vUv.x * 6.0 + sin(vUv.y * 4.5 - t) * 0.45, vUv.y * 5.2 - t * 1.4));
        float n2 = fbm2(vec2(vUv.x * 13.0 - t * 0.8, vUv.y * 11.0 - t * 2.2));
        float facing = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
        float life = clamp(uLifeGlow, 0.08, 2.4);
        // Sculpted cooling magma crust islands over blazing molten furnace core (never looks like flat solid yellow/brown!)
        float crust = smoothstep(0.44, 0.72, (1.0 - n1) * 0.68 + (1.0 - facing) * 0.48 + (1.0 - clamp(life, 0.0, 1.0)) * 0.35);
        float heat = clamp(facing * 0.58 + n1 * 0.56 + n2 * 0.24 - crust * 0.55, 0.0, 1.45);
        vec3 darkCrust = mix(uInkColor * 1.25, uOuterColor * 0.45, 0.38);
        vec3 col = mix(darkCrust, uOuterColor * 1.05, smoothstep(0.10, 0.38, heat));
        col = mix(col, uMidColor * 1.22, smoothstep(0.36, 0.68, heat));
        col = mix(col, uCoreColor * 1.42, smoothstep(0.68, 0.98, heat * min(1.3, 0.65 + 0.35 * life)));
        float pulse = 0.92 + 0.14 * sin(uVfxTime * 4.6 + vUv.y * 6.0);
        float gain = mix(0.45, 1.0, clamp(life, 0.0, 1.0)) + max(0.0, life - 1.0) * 0.35;
        gl_FragColor = vec4(col * (0.90 + 0.24 * uMagmaIntensity) * pulse * gain, 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		const eyeMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uLifeGlow: sharedUniforms.uLifeGlow
			},
			vertexShader: `
      attribute vec3 aEyeLocal;
      varying vec3 vEyeLocal;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        vEyeLocal = aEyeLocal;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uLifeGlow;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec3 vEyeLocal;
      varying vec3 vViewNormal, vViewDir;
      void main() {
        vec3 p = normalize(vEyeLocal);
        // Outward-facing lateral/forward iris face (p.x > 0) with centered razor vertical reptilian slit pupil!
        float irisFace = smoothstep(-0.18, 0.22, p.x);
        float yNorm = clamp(abs(p.y) / 0.80, 0.0, 1.0);
        float slitHalfW = mix(0.120, 0.012, pow(max(0.0001, yNorm), 1.8));
        float slitMask = (1.0 - smoothstep(slitHalfW * 0.72, slitHalfW * 1.28, abs(p.z - 0.06)))
          * smoothstep(0.84, 0.60, abs(p.y)) * irisFace;

        float radial = length(vec2(p.z - 0.06, p.y));
        float life = clamp(uLifeGlow, 0.10, 1.85);
        float pulse = 0.94 + 0.08 * sin(uVfxTime * 5.2);
        float fresnel = pow(max(0.0001, 1.0 - abs(dot(normalize(vViewNormal), normalize(vViewDir)))), 2.0);

        // Glowing golden-white core around slit -> molten amber iris -> fiery crimson outer sclera edge
        // Plus recessed upper-brow shadow & socket rim occlusion so the eye reads deep-set under the brow hood!
        float browShade = 1.0 - smoothstep(0.28, 0.80, p.y) * 0.64;
        float rimOcc = 1.0 - smoothstep(0.56, 0.96, radial) * 0.45;
        vec3 irisCol = mix(uCoreColor * 1.48, uMidColor * 1.24, smoothstep(0.14, 0.56, radial));
        irisCol = mix(irisCol, uOuterColor * 1.02, smoothstep(0.54, 0.94, radial));
        irisCol += uCoreColor * 0.24 * (1.0 - fresnel);
        irisCol *= browShade * rimOcc * (pulse * mix(0.28, 1.12, clamp(life, 0.0, 1.0)) + max(0.0, life - 1.0) * 0.35);

        // Sharp volcanic dark-obsidian slit pupil + subtle specular glint
        vec3 pupilCol = uInkColor * 0.45;
        vec3 col = mix(irisCol, pupilCol, slitMask * 0.96);
        float glint = smoothstep(0.88, 0.96, dot(normalize(vViewNormal), normalize(vec3(0.35, 0.72, 0.60))));
        col += vec3(1.0, 0.98, 0.92) * glint * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		const eyeSocketMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uInkColor: sharedUniforms.uInkColor,
				uArmorColor: sharedUniforms.uArmorColor
			},
			vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
			fragmentShader: `
      uniform vec3 uInkColor, uArmorColor;
      void main() {
        gl_FragColor = vec4(mix(uInkColor * 0.65, uArmorColor * 0.25, 0.2), 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		const eyeStreakMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uTurbulence: sharedUniforms.uTurbulence,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uGlowIntensity: sharedUniforms.uGlowIntensity
			},
			vertexShader: `
      uniform float uVfxTime, uTurbulence;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float t = uVfxTime * 6.5 * max(0.3, uTurbulence);
        p.y += sin(t - uv.y * 5.0) * 0.06 * uv.y * uv.y;
        p.x += cos(t * 0.8 - uv.y * 4.0) * 0.04 * uv.y * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uTurbulence, uLifeGlow, uGlowIntensity;
      uniform vec3 uCoreColor, uMidColor, uOuterColor;
      varying vec2 vUv;
      ${GLSL_NOISE}
      void main() {
        float n = fbm2(vec2(vUv.x * 3.0, vUv.y * 4.5 - uVfxTime * 3.2 * max(0.25, uTurbulence)));
        float center = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float taper = pow(max(0.0001, 1.0 - vUv.y), 1.35);
        float alpha = smoothstep(0.08, 0.72, center * taper + (n - 0.45) * 0.35 * taper);
        alpha *= clamp(uLifeGlow, 0.0, 1.6) * (0.45 + 0.55 * min(1.5, uGlowIntensity));
        if (alpha < 0.02) discard;
        vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.1, 0.55, taper));
        col = mix(col, uCoreColor * 1.35, smoothstep(0.55, 0.95, taper * center));
        gl_FragColor = vec4(col, alpha * 0.92);
      }
    `,
			transparent: true,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const toothMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uArmorColor: sharedUniforms.uArmorColor,
				uCoreColor: sharedUniforms.uCoreColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uMidColor: sharedUniforms.uMidColor,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aBoneIdx;
      uniform mat4 uBoneMatrices[20];
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        vec4 mvPos = modelViewMatrix * (bMat * vec4(position, 1.0));
        vViewNormal = normalize(normalMatrix * (mat3(bMat) * normal));
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
			fragmentShader: `
      uniform vec3 uArmorColor, uCoreColor, uOuterColor, uMidColor;
      varying vec3 vViewNormal, vViewDir;
      void main() {
        vec3 n = normalize(vViewNormal);
        float ndl = dot(n, normalize(vec3(0.3, 0.8, 0.5)));
        vec3 ivory = mix(uArmorColor * 1.15 + vec3(0.18, 0.17, 0.20), uCoreColor * 0.92 + vec3(0.18), smoothstep(-0.15, 0.55, ndl));
        float rim = pow(max(0.0001, 1.0 - max(0.0, dot(n, normalize(vViewDir)))), 2.0);
        ivory += mix(uOuterColor, uMidColor, 0.55) * rim * 0.65;
        gl_FragColor = vec4(ivory, 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		const wingFireMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uTurbulence: sharedUniforms.uTurbulence,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uWingSlam: sharedUniforms.uWingSlam,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aBoneIdx;
      attribute vec2 aWingMeta;
      uniform mat4 uBoneMatrices[20];
      uniform float uVfxTime, uTurbulence, uWingSlam;
      varying vec2 vUv;
      varying vec2 vWingMeta;
      void main() {
        vUv = uv;
        vWingMeta = aWingMeta;
        vec3 pos = position;
        float t = uVfxTime * max(0.15, uTurbulence);
        float billowAmp = 0.12 + 0.14 * uWingSlam;
        float w1 = sin(uv.x * 7.5 - t * 4.4 + uv.y * 5.2 + aWingMeta.x * 4.0) * billowAmp * uv.y;
        float w2 = cos(uv.x * 13.0 + t * 6.0 - uv.y * 3.5) * 0.055 * uv.y * uv.y;
        pos += normal * (w1 + w2);
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        gl_Position = projectionMatrix * modelViewMatrix * (bMat * vec4(pos, 1.0));
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uTurbulence, uLifeGlow, uWingSlam;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying vec2 vWingMeta;
      ${GLSL_NOISE}
      void main() {
        float t = uVfxTime * 1.45 * uTurbulence;
        // Anisotropic painterly brush-stroke fire vortex sweeping outward along the wing span
        vec2 swirl = vec2(
          sin(vUv.y * 6.2 - t * 1.4 + vWingMeta.x * 5.0) * 0.36,
          cos(vUv.x * 5.0 - t * 1.1) * 0.18
        );
        vec2 uvA = vec2(vUv.x * 4.2 + swirl.x, vUv.y * 2.6 - t * 1.55);
        vec2 uvB = vec2(vUv.x * 9.5 - swirl.x * 0.7, vUv.y * 5.4 - t * 2.45);
        float n1 = fbm(uvA);
        float n2 = fbm2(uvB);
        float brush = n1 * 0.62 + n2 * 0.38;

        // Generous billowing fiery membrane with deeply torn painterly flame tongues (zero straight polygon cuts!)
        float scallop = -sin(vUv.x * 3.14159265) * 0.11;
        float tongues = sin(vUv.x * 7.4 + n1 * 5.2 - t * 1.5) * 0.24 * smoothstep(0.22, 0.88, vUv.y);
        float edgeGuard = smoothstep(0.76, 0.99, vUv.y) * 1.32;
        float lifeShrink = mix(0.45, 0.0, clamp(uLifeGlow, 0.0, 1.0));
        float flameField = (1.06 - vUv.y * 0.72) + (n1 - 0.36) * 0.78 + (n2 - 0.45) * 0.28 + scallop + tongues - edgeGuard - lifeShrink;

        if (flameField < 0.16) discard;

        // Rich dark-fantasy painterly color ramp:
        // Charred crimson-ink outer wisp -> deep vermilion -> solar amber -> luminous white-gold bone heat
        vec3 deepChar = mix(uInkColor * 1.3, uOuterColor * 0.58, 0.62);
        vec3 col = mix(deepChar, uOuterColor * 1.05, smoothstep(0.16, 0.34, flameField));
        col = mix(col, mix(uOuterColor, uMidColor, 0.72), smoothstep(0.32, 0.56, flameField));
        col = mix(col, uMidColor * 1.12, smoothstep(0.52, 0.78, flameField));
        col = mix(col, mix(uMidColor, uCoreColor, 0.84), smoothstep(0.76, 0.98, flameField));
        col = mix(col, uCoreColor * 1.24, smoothstep(0.96, 1.18, flameField));

        // Incandescent molten-gold river along the obsidian wing spars (vUv.y < 0.26)
        float boneGlow = smoothstep(0.28, 0.0, vUv.y) * (0.70 + 0.30 * uWingSlam);
        col = mix(col, uCoreColor * 1.26, boneGlow * 0.64);

        // Swirling dark-crimson painterly eddies inside the fire body for depth & oil-painted texture
        float crimsonEddy = smoothstep(0.48, 0.22, n2) * smoothstep(0.16, 0.82, vUv.y);
        col = mix(col, uOuterColor * 0.76, crimsonEddy * 0.56);

        // Subtle smoky dark-plum painterly rim at ragged outer flame tips
        float tipChar = 1.0 - smoothstep(0.17, 0.24, flameField);
        col = mix(col, mix(uInkColor * 1.15, uOuterColor * 0.42, 0.45), tipChar * 0.82);

        // Cooling glow attenuation during death
        float dim = mix(0.28, 1.0, clamp(uLifeGlow, 0.0, 1.0)) + max(0.0, uLifeGlow - 1.0) * 0.28;
        gl_FragColor = vec4(col * dim, 1.0);
      }
    `,
			side: THREE.DoubleSide,
			transparent: false,
			depthWrite: true
		}));
		const wingGlowMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uTurbulence: sharedUniforms.uTurbulence,
				uGlowIntensity: sharedUniforms.uGlowIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uWingSlam: sharedUniforms.uWingSlam,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aBoneIdx;
      attribute vec2 aWingMeta;
      uniform mat4 uBoneMatrices[20];
      uniform float uVfxTime, uTurbulence, uWingSlam;
      varying vec2 vUv;
      varying vec2 vWingMeta;
      void main() {
        vUv = uv;
        vWingMeta = aWingMeta;
        vec3 pos = position;
        float t = uVfxTime * max(0.15, uTurbulence);
        float billowAmp = 0.14 + 0.15 * uWingSlam;
        float w1 = sin(uv.x * 7.5 - t * 4.4 + uv.y * 5.2 + aWingMeta.x * 4.0) * billowAmp * uv.y;
        pos += normal * (w1 + 0.08 * aWingMeta.y);
        // Slightly expand outer flame edge for visible Level-2 soft halo overhang
        pos *= (1.0 + 0.085 * uv.y);
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        gl_Position = projectionMatrix * modelViewMatrix * (bMat * vec4(pos, 1.0));
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uTurbulence, uGlowIntensity, uLifeGlow, uWingSlam;
      uniform vec3 uCoreColor, uMidColor, uOuterColor;
      varying vec2 vUv;
      varying vec2 vWingMeta;
      ${GLSL_NOISE}
      void main() {
        if (uGlowIntensity < 0.01) discard;
        float t = uVfxTime * 1.45 * uTurbulence;
        float n = fbm2(vec2(vUv.x * 3.8, vUv.y * 2.8 - t * 1.4));
        float softBand = smoothstep(1.0, 0.08, vUv.y) * smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float glow = softBand * (0.50 + 0.50 * n) * (0.38 + 0.22 * uWingSlam);
        glow *= uGlowIntensity * clamp(uLifeGlow, 0.05, 1.85);
        if (glow < 0.006) discard;
        vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.75, 0.14, vUv.y));
        col = mix(col, uCoreColor, smoothstep(0.36, 0.0, vUv.y) * 0.62);
        gl_FragColor = vec4(col * glow, glow);
      }
    `,
			side: THREE.DoubleSide,
			transparent: true,
			blending: THREE.AdditiveBlending,
			depthWrite: false
		}));
		const flamePlumeMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uTurbulence: sharedUniforms.uTurbulence,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uPSlip: sharedUniforms.uPSlip,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aBoneIdx;
      attribute float aFlameSeed;
      uniform mat4 uBoneMatrices[20];
      uniform float uVfxTime, uTurbulence, uPSlip;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aFlameSeed;
        vec3 pos = position;
        float t = uVfxTime * max(0.15, uTurbulence);
        float tip = uv.y * uv.y;
        float ph = aFlameSeed * 6.2831;
        pos.x += sin(t * 5.6 - uv.y * 5.4 + ph) * 0.16 * tip;
        pos.z += (cos(t * 4.5 - uv.y * 4.2 + ph) * 0.11 - uPSlip * 0.42) * tip;
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        gl_Position = projectionMatrix * modelViewMatrix * (bMat * vec4(pos, 1.0));
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uTurbulence, uLifeGlow;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying float vSeed;
      ${GLSL_NOISE}
      void main() {
        float t = uVfxTime * 2.15 * uTurbulence;
        float n = fbm(vec2(vUv.x * 3.4 + vSeed * 4.1, vUv.y * 3.2 - t));
        float curveShift = sin(vUv.y * 4.6 - t * 1.2 + vSeed * 6.28) * 0.18 * vUv.y;
        float cDist = abs((vUv.x + curveShift) - 0.5) * 2.0;
        float lifeCut = mix(0.42, 0.0, clamp(uLifeGlow, 0.0, 1.0));
        float shape = (1.02 - vUv.y * 0.88) - cDist * (0.48 + vUv.y * 0.52) + (n - 0.40) * 0.56 - lifeCut;
        if (shape < 0.08) discard;

        // Painterly transition from incandescent white-gold base -> amber -> crimson -> smoky dark-plum tip
        vec3 col = mix(uInkColor * 1.25 + uOuterColor * 0.35, uOuterColor, smoothstep(0.08, 0.24, shape));
        col = mix(col, uMidColor * 1.08, smoothstep(0.24, 0.48, shape));
        col = mix(col, mix(uMidColor, uCoreColor, 0.82), smoothstep(0.48, 0.72, shape));
        col = mix(col, uCoreColor * 1.24, smoothstep(0.72, 0.94, shape));

        // Dark smoky lick at highest cooling flame tip
        float smokeTip = smoothstep(0.68, 0.98, vUv.y) * (1.0 - smoothstep(0.14, 0.42, shape));
        col = mix(col, uInkColor * 1.15 + uOuterColor * 0.22, smokeTip * 0.78);

        float dim = mix(0.25, 1.0, clamp(uLifeGlow, 0.0, 1.0)) + max(0.0, uLifeGlow - 1.0) * 0.25;
        gl_FragColor = vec4(col * dim, 1.0);
      }
    `,
			side: THREE.DoubleSide,
			transparent: false,
			depthWrite: true
		}));
		const tailWaveMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uTurbulence: sharedUniforms.uTurbulence,
				uLifeGlow: sharedUniforms.uLifeGlow
			},
			vertexShader: `
      uniform float uVfxTime, uTurbulence;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float t = uVfxTime * max(0.15, uTurbulence);
        float tip = uv.y * uv.y;
        pos.y += sin(t * 5.4 - uv.y * 5.2) * 0.18 * tip;
        pos.x += cos(t * 4.2 - uv.y * 4.4) * 0.14 * tip;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uTurbulence, uLifeGlow;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying vec3 vViewNormal, vViewDir;
      ${GLSL_NOISE}
      void main() {
        float t = uVfxTime * 2.2 * uTurbulence;
        float n1 = fbm(vec2(vUv.x * 3.6, vUv.y * 4.0 - t));
        float n2 = fbm2(vec2(vUv.x * 7.8 + 2.1, vUv.y * 7.2 - t * 1.6));
        float n = n1 * 0.62 + n2 * 0.38;
        float fresnel = 1.0 - abs(dot(normalize(vViewNormal), normalize(vViewDir)));
        float heat = (1.06 - vUv.y * 0.72) + (n - 0.42) * 0.66 - fresnel * 0.52;

        vec3 col = mix(uInkColor * 1.2 + uOuterColor * 0.35, uOuterColor, smoothstep(0.05, 0.24, heat));
        col = mix(col, uMidColor * 1.08, smoothstep(0.24, 0.54, heat));
        col = mix(col, mix(uMidColor, uCoreColor, 0.82), smoothstep(0.54, 0.78, heat));
        col = mix(col, uCoreColor * 1.26, smoothstep(0.78, 0.98, heat));

        // Painterly ink-crimson edge contour + cooling smoke tip
        float inkRim = smoothstep(0.64, 0.86, fresnel + (0.46 - n1) * 0.26);
        col = mix(col, uInkColor * 1.15 + uOuterColor * 0.28, inkRim * 0.78);
        float dim = mix(0.22, 1.0, clamp(uLifeGlow, 0.0, 1.0)) + max(0.0, uLifeGlow - 1.0) * 0.25;
        gl_FragColor = vec4(col * dim, 1.0);
      }
    `,
			side: THREE.FrontSide
		}));
		function ensureOutwardWinding(geo, sampleRingStart, sampleRingCount, ringCenter) {
			geo.computeVertexNormals();
			const pos = geo.attributes.position;
			const norm = geo.attributes.normal;
			let dotSum = 0;
			const v = new THREE.Vector3();
			const n = new THREE.Vector3();
			for (let j = 0; j < sampleRingCount; j++) {
				const idx = sampleRingStart + j;
				v.fromBufferAttribute(pos, idx).sub(ringCenter);
				n.fromBufferAttribute(norm, idx);
				dotSum += v.dot(n);
			}
			if (dotSum < 0) {
				const idxAttr = geo.index;
				const arr = idxAttr.array;
				for (let i = 0; i < arr.length; i += 3) {
					const tmp = arr[i + 1];
					arr[i + 1] = arr[i + 2];
					arr[i + 2] = tmp;
				}
				idxAttr.needsUpdate = true;
				geo.computeVertexNormals();
			}
			return geo;
		}
		function createSculptedLoft(points, radiiX, radiiY, radialSegs = 8, lengthSegs = 14, magmaProfile = null, keelTop = .24, profileMode = "default", glowTipStrength = 0, outlineScale = 1) {
			const curve = new THREE.CatmullRomCurve3(points);
			const tangents = [];
			const normals = [];
			const binormals = [];
			const worldUp = new THREE.Vector3(0, 1, 0);
			const altUp = new THREE.Vector3(0, 0, 1);
			for (let i = 0; i <= lengthSegs; i++) {
				const t = i / lengthSegs;
				const T = curve.getTangentAt(t).normalize();
				tangents.push(T);
				let N, B;
				if (i === 0) {
					const ref = Math.abs(T.dot(worldUp)) > .92 ? altUp : worldUp;
					B = new THREE.Vector3().crossVectors(ref, T).normalize();
					N = new THREE.Vector3().crossVectors(T, B).normalize();
				} else {
					const prevN = normals[i - 1];
					N = prevN.clone().addScaledVector(T, -prevN.dot(T));
					if (N.lengthSq() < 1e-6) {
						const ref = Math.abs(T.dot(worldUp)) > .92 ? altUp : worldUp;
						B = new THREE.Vector3().crossVectors(ref, T).normalize();
						N = new THREE.Vector3().crossVectors(T, B).normalize();
					} else {
						N.normalize();
						B = new THREE.Vector3().crossVectors(N, T).normalize();
					}
				}
				normals.push(N);
				binormals.push(B);
			}
			const positions = [];
			const uvs = [];
			const magmas = [];
			const glowTips = [];
			const outlineScales = [];
			const indices = [];
			const stride = radialSegs + 1;
			const sampleArray = (arr, t) => {
				const idx = t * (arr.length - 1);
				const i0 = Math.floor(idx);
				const i1 = Math.min(arr.length - 1, i0 + 1);
				return THREE.MathUtils.lerp(arr[i0], arr[i1], idx - i0);
			};
			const p = new THREE.Vector3();
			const v = new THREE.Vector3();
			const midCenter = new THREE.Vector3();
			const midRingIdx = Math.floor(lengthSegs * .5);
			for (let i = 0; i <= lengthSegs; i++) {
				const t = i / lengthSegs;
				curve.getPointAt(t, p);
				if (i === midRingIdx) midCenter.copy(p);
				const N = normals[i];
				const B = binormals[i];
				const rx = sampleArray(radiiX, t);
				const ry = sampleArray(radiiY, t);
				const mVal = magmaProfile ? sampleArray(magmaProfile, t) : .12 + .24 * Math.sin(t * Math.PI);
				const gTip = glowTipStrength > 0 ? Math.pow(Math.max(0, (t - .28) / .72), 1.45) * glowTipStrength : 0;
				for (let j = 0; j <= radialSegs; j++) {
					const u = j / radialSegs;
					const theta = u * Math.PI * 2;
					const cx = Math.cos(theta);
					const cy = Math.sin(theta);
					let localX = cx;
					let localY = cy;
					if (profileMode === "skull") {
						const sX = Math.sign(cx) * Math.pow(Math.abs(cx), .62);
						if (cy > 0) {
							const topFlat = Math.pow(cy, .82);
							localX = sX * (1 - .16 * topFlat);
							localY = topFlat * (1 + keelTop * .45);
						} else {
							localX = sX * .96;
							localY = cy * .34;
						}
					} else if (profileMode === "jaw") {
						const sX = Math.sign(cx) * Math.pow(Math.abs(cx), .64);
						if (cy > 0) {
							localX = sX * .92;
							localY = cy * .24;
						} else {
							const chin = Math.pow(-cy, .94);
							localX = sX * (1 - .28 * chin);
							localY = -chin * (1 + keelTop * .72);
						}
					} else if (profileMode === "plate") {
						const sx = Math.sign(cx) * Math.pow(Math.abs(cx), .68);
						const sy = Math.sign(cy) * Math.pow(Math.abs(cy), .78);
						localX = sx * (1 + .14 * (1 - Math.abs(cy)));
						localY = sy * (cy > .2 ? 1 + keelTop * 1.15 : .72);
					} else {
						const sx = Math.sign(cx) * Math.pow(Math.abs(cx), .8);
						const sy = Math.sign(cy) * Math.pow(Math.abs(cy), .84);
						const topBoost = cy > .36 ? 1 + keelTop * ((cy - .36) / .64) : 1;
						const botKeel = cy < -.5 ? 1 + .18 * ((-cy - .5) / .5) : 1;
						localX = sx * (1 - .1 * Math.max(0, cy));
						localY = sy * topBoost * botKeel;
					}
					v.copy(p).addScaledVector(B, localX * rx).addScaledVector(N, localY * ry);
					positions.push(v.x, v.y, v.z);
					uvs.push(u, t);
					let vertMagma;
					if (mVal < 0) vertMagma = mVal;
					else if (profileMode === "skull" && cy < -.1 && t > .2 && t < .96) vertMagma = -(.52 + .44 * (1 - THREE.MathUtils.clamp((t - .24) / .68, 0, 1)));
					else if (profileMode === "jaw" && cy > .1 && t > .08 && t < .95) vertMagma = -(.5 + .46 * (1 - THREE.MathUtils.clamp((t - .1) / .82, 0, 1)));
					else vertMagma = Math.min(1, mVal + (Math.abs(cx) > .68 || cy < -.46 ? .18 : 0));
					magmas.push(vertMagma);
					glowTips.push(gTip);
					outlineScales.push(outlineScale);
				}
			}
			for (let i = 0; i < lengthSegs; i++) for (let j = 0; j < radialSegs; j++) {
				const a = i * stride + j;
				const b = (i + 1) * stride + j;
				const c = (i + 1) * stride + (j + 1);
				const d = i * stride + (j + 1);
				indices.push(a, b, d, b, c, d);
			}
			const p0 = curve.getPointAt(0);
			const T0 = tangents[0];
			const r0Avg = (sampleArray(radiiX, 0) + sampleArray(radiiY, 0)) * .5;
			const cap0Depth = Math.min(r0Avg * .55, .22);
			const startDomeRing = positions.length / 3;
			const cap0Magma = magmaProfile && magmaProfile[0] < 0 ? magmaProfile[0] : .1;
			const cap1Magma = magmaProfile && magmaProfile[magmaProfile.length - 1] < 0 ? magmaProfile[magmaProfile.length - 1] : .12;
			for (let j = 0; j <= radialSegs; j++) {
				const baseIdx = j * 3;
				positions.push(THREE.MathUtils.lerp(p0.x, positions[baseIdx], .62) - T0.x * cap0Depth * .55, THREE.MathUtils.lerp(p0.y, positions[baseIdx + 1], .62) - T0.y * cap0Depth * .55, THREE.MathUtils.lerp(p0.z, positions[baseIdx + 2], .62) - T0.z * cap0Depth * .55);
				uvs.push(j / radialSegs, 0);
				magmas.push(cap0Magma);
				glowTips.push(0);
				outlineScales.push(outlineScale);
			}
			for (let j = 0; j < radialSegs; j++) indices.push(startDomeRing + j, j + 1, j, startDomeRing + j, startDomeRing + j + 1, j + 1);
			const startCenterIdx = positions.length / 3;
			positions.push(p0.x - T0.x * cap0Depth, p0.y - T0.y * cap0Depth, p0.z - T0.z * cap0Depth);
			uvs.push(.5, 0);
			magmas.push(cap0Magma < 0 ? cap0Magma : .08);
			glowTips.push(0);
			outlineScales.push(outlineScale);
			for (let j = 0; j < radialSegs; j++) indices.push(startCenterIdx, startDomeRing + j + 1, startDomeRing + j);
			const p1 = curve.getPointAt(1);
			const T1 = tangents[lengthSegs];
			const r1Avg = (sampleArray(radiiX, 1) + sampleArray(radiiY, 1)) * .5;
			const cap1Depth = Math.min(r1Avg * .55, .22);
			const lastRing = lengthSegs * stride;
			const endDomeRing = positions.length / 3;
			const tipGlowEnd = glowTipStrength;
			for (let j = 0; j <= radialSegs; j++) {
				const baseIdx = (lastRing + j) * 3;
				positions.push(THREE.MathUtils.lerp(p1.x, positions[baseIdx], .62) + T1.x * cap1Depth * .55, THREE.MathUtils.lerp(p1.y, positions[baseIdx + 1], .62) + T1.y * cap1Depth * .55, THREE.MathUtils.lerp(p1.z, positions[baseIdx + 2], .62) + T1.z * cap1Depth * .55);
				uvs.push(j / radialSegs, 1);
				magmas.push(cap1Magma);
				glowTips.push(tipGlowEnd);
				outlineScales.push(outlineScale * .85);
			}
			for (let j = 0; j < radialSegs; j++) indices.push(lastRing + j, endDomeRing + j, lastRing + j + 1, endDomeRing + j, endDomeRing + j + 1, lastRing + j + 1);
			const endCenterIdx = positions.length / 3;
			positions.push(p1.x + T1.x * cap1Depth, p1.y + T1.y * cap1Depth, p1.z + T1.z * cap1Depth);
			uvs.push(.5, 1);
			magmas.push(cap1Magma < 0 ? cap1Magma : .1);
			glowTips.push(tipGlowEnd);
			outlineScales.push(outlineScale * .7);
			for (let j = 0; j < radialSegs; j++) indices.push(endCenterIdx, endDomeRing + j, endDomeRing + j + 1);
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
			geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
			geo.setAttribute("aMagma", new THREE.Float32BufferAttribute(magmas, 1));
			geo.setAttribute("aGlowTip", new THREE.Float32BufferAttribute(glowTips, 1));
			geo.setAttribute("aOutlineScale", new THREE.Float32BufferAttribute(outlineScales, 1));
			geo.setIndex(indices);
			ensureOutwardWinding(geo, midRingIdx * stride, radialSegs, midCenter);
			return geo;
		}
		function createCurvedSpike(points, baseRadius, tipRadius = .014, radialSegs = 5, lengthSegs = 8, magma = .16, glowTip = 0, outlineScale = .72) {
			const rArr = [];
			const mArr = [];
			for (let i = 0; i <= 4; i++) {
				const t = i / 4;
				rArr.push(THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, .84)));
				mArr.push(magma * (1 - t * .7));
			}
			return createSculptedLoft(points, rArr, rArr, radialSegs, lengthSegs, mArr, .32, "default", glowTip, outlineScale);
		}
		function createOctagonalDiscGeo(diameter, xzPlane = false) {
			const r = diameter * .5 / Math.cos(Math.PI / 8);
			const positions = [
				0,
				0,
				0
			];
			const uvs = [.5, .5];
			const indices = [];
			for (let i = 0; i < 8; i++) {
				const a = i / 8 * Math.PI * 2 + Math.PI / 8;
				const cx = Math.cos(a) * r;
				const sy = Math.sin(a) * r;
				if (xzPlane) positions.push(cx, 0, -sy);
				else positions.push(cx, sy, 0);
				uvs.push(.5 + cx / diameter, .5 + sy / diameter);
				indices.push(0, i + 1, (i + 1) % 8 + 1);
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
			geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
			geo.setIndex(indices);
			return geo;
		}
		function addBatchedFurnace(geo, parent) {
			stripToCoreAttrs(geo);
			tagBoneGeo(geo, getBoneIndex(parent || dragonBody));
			batchedFurnaceGeos.push(geo);
		}
		function addBatchedTeeth(geo, parent) {
			stripToCoreAttrs(geo);
			tagBoneGeo(geo, getBoneIndex(parent || dragonBody));
			batchedToothGeos.push(geo);
		}
		function addMergedArmorGroup(geoList, parent) {
			const merged = mergeGeometriesFn(geoList, false);
			geoList.forEach((g) => g.dispose());
			tagBoneGeo(merged, getBoneIndex(parent || dragonBody));
			batchedArmorGeos.push(merged);
			return parent;
		}
		function createFlameBlade(width, height, bendZ = .28, bendX = 0, segsY = 8) {
			const positions = [];
			const uvs = [];
			const seeds = [];
			const indices = [];
			for (let i = 0; i <= segsY; i++) {
				const v = i / segsY;
				const halfW = width * .5 * Math.sin(Math.pow(1 - v, .7) * Math.PI * .86 + .14);
				const y = v * height;
				const z = bendZ * v * v;
				const xOff = bendX * v * v;
				positions.push(xOff - halfW, y, z + halfW * .22);
				positions.push(xOff, y, z - halfW * .16);
				positions.push(xOff + halfW, y, z + halfW * .22);
				uvs.push(0, v, .5, v, 1, v);
				seeds.push(0, 0, 0);
			}
			for (let i = 0; i < segsY; i++) {
				const r0 = i * 3;
				const r1 = (i + 1) * 3;
				indices.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);
				indices.push(r0 + 1, r0 + 2, r1 + 1, r0 + 2, r1 + 2, r1 + 1);
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
			geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
			geo.setAttribute("aFlameSeed", new THREE.Float32BufferAttribute(seeds, 1));
			geo.setIndex(indices);
			geo.computeVertexNormals();
			return geo;
		}
		const _tmpObj = new THREE.Object3D();
		new THREE.Color();
		function stampGeo(baseGeo, pos, rot, scl, seedVal = 0) {
			const g = baseGeo.clone();
			_tmpObj.position.set(pos[0], pos[1], pos[2]);
			_tmpObj.rotation.set(rot[0], rot[1], rot[2]);
			_tmpObj.scale.set(scl[0], scl[1], scl[2]);
			_tmpObj.updateMatrix();
			g.applyMatrix4(_tmpObj.matrix);
			if (g.attributes.aFlameSeed) g.attributes.aFlameSeed.array.fill(seedVal);
			return g;
		}
		function addMergedFlameGroup(geoList, mat, parent) {
			const merged = mergeGeometriesFn(geoList, false);
			geoList.forEach((g) => g.dispose());
			if (mat === flamePlumeMat) {
				tagBoneGeo(merged, getBoneIndex(parent || dragonBody));
				batchedFlameGeos.push(merged);
				return parent;
			} else if (mat === wingFireMat) {
				tagBoneGeo(merged, getBoneIndex(parent || dragonBody));
				batchedWingFireGeos.push(merged);
				return parent;
			}
			trackGeo(merged);
			const mesh = new THREE.Mesh(merged, mat);
			if (parent) parent.add(mesh);
			return mesh;
		}
		function createWingMembraneGeo(curveA, curveB, segU = 12, segV = 15, camber = .28, spanStart = 0, spanEnd = 1, side = 1) {
			const positions = [];
			const uvs = [];
			const wingMeta = [];
			const indices = [];
			const pA = new THREE.Vector3();
			const pB = new THREE.Vector3();
			const p = new THREE.Vector3();
			for (let iv = 0; iv <= segV; iv++) {
				const v = iv / segV;
				curveA.getPointAt(v, pA);
				curveB.getPointAt(v, pB);
				for (let iu = 0; iu <= segU; iu++) {
					const u = iu / segU;
					p.lerpVectors(pA, pB, u);
					const billow = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * Math.abs(camber);
					p.y += billow * .72;
					p.z -= billow * .22;
					positions.push(p.x, p.y, p.z);
					uvs.push(u, v);
					wingMeta.push(THREE.MathUtils.lerp(spanStart, spanEnd, u), side);
				}
			}
			const stride = segU + 1;
			for (let iv = 0; iv < segV; iv++) for (let iu = 0; iu < segU; iu++) {
				const a = iv * stride + iu;
				const b = (iv + 1) * stride + iu;
				const c = (iv + 1) * stride + (iu + 1);
				const d = iv * stride + (iu + 1);
				indices.push(a, b, d, b, c, d);
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
			geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
			geo.setAttribute("aWingMeta", new THREE.Float32BufferAttribute(wingMeta, 2));
			geo.setIndex(indices);
			geo.computeVertexNormals();
			return geo;
		}
		const dragonBody = new THREE.Group();
		root.add(dragonBody);
		const torsoGroup = new THREE.Group();
		torsoGroup.position.set(0, 1.45, 0);
		dragonBody.add(torsoGroup);
		const spinePts = [
			new THREE.Vector3(0, -.62, -.96),
			new THREE.Vector3(0, -.24, -.28),
			new THREE.Vector3(0, .22, .46),
			new THREE.Vector3(0, .58, 1.06),
			new THREE.Vector3(0, .86, 1.62),
			new THREE.Vector3(0, .76, 2.2)
		];
		const spineCurve = new THREE.CatmullRomCurve3(spinePts);
		const torsoGeos = [createSculptedLoft(spinePts, [
			.4,
			.56,
			.8,
			.5,
			.37,
			.28
		], [
			.44,
			.62,
			.86,
			.54,
			.4,
			.3
		], 8, 16, [
			.32,
			.52,
			.82,
			.62,
			.48,
			.36
		], .44, "default", 0, 1), createSculptedLoft([
			new THREE.Vector3(0, -.46, -.06),
			new THREE.Vector3(0, -.26, .48),
			new THREE.Vector3(0, .14, 1.02),
			new THREE.Vector3(0, .48, 1.38)
		], [
			.09,
			.28,
			.22,
			.08
		], [
			.07,
			.22,
			.18,
			.06
		], 5, 8, [
			.35,
			.72,
			.62,
			.3
		], .48, "plate", 0, .85)];
		for (const side of [-1, 1]) {
			for (let r = 0; r < 3; r++) {
				const zOff = .04 + r * .32;
				const yOff = -.16 + r * .22;
				const span = .86 - r * .07;
				torsoGeos.push(createSculptedLoft([
					new THREE.Vector3(side * .14, yOff + .34, zOff - .18),
					new THREE.Vector3(side * span, yOff + .14, zOff + .1),
					new THREE.Vector3(side * (span * .72), yOff - .28, zOff + .38),
					new THREE.Vector3(side * .08, yOff - .4, zOff + .46)
				], [
					.05,
					.16,
					.14,
					.07
				], [
					.05,
					.12,
					.11,
					.06
				], 5, 6, [
					.32,
					.56,
					.52,
					.44
				], .42, "plate", 0, .75));
			}
			torsoGeos.push(createSculptedLoft([
				new THREE.Vector3(side * .22, .42, -.14),
				new THREE.Vector3(side * .78, .7, .22),
				new THREE.Vector3(side * .66, .34, .66),
				new THREE.Vector3(side * .22, .22, .92)
			], [
				.06,
				.34,
				.24,
				.06
			], [
				.06,
				.28,
				.2,
				.05
			], 5, 7, [
				.3,
				.62,
				.48,
				.24
			], .48, "plate", 0, .92), createCurvedSpike([
				new THREE.Vector3(side * .56, .58, .16),
				new THREE.Vector3(side * .94, 1.06, -.14),
				new THREE.Vector3(side * 1.12, 1.48, -.46)
			], .16, .014, 4, 5, .38, .92, .72), createSculptedLoft([
				new THREE.Vector3(side * .22, -.5, -.74),
				new THREE.Vector3(side * .64, -.24, -.26),
				new THREE.Vector3(side * .52, -.02, .22),
				new THREE.Vector3(side * .18, .08, .46)
			], [
				.05,
				.28,
				.2,
				.05
			], [
				.05,
				.26,
				.18,
				.05
			], 5, 6, [
				.24,
				.48,
				.36,
				.2
			], .36, "plate", 0, .85));
		}
		for (let i = 0; i < 6; i++) {
			const t = .28 + i * .115;
			const pt = spineCurve.getPointAt(t);
			const sz = 1.18 - Math.abs(i - 2.2) * .13;
			torsoGeos.push(createCurvedSpike([
				pt.clone().add(new THREE.Vector3(0, .12, .04)),
				pt.clone().add(new THREE.Vector3(0, .58 * sz, -.26 * sz)),
				pt.clone().add(new THREE.Vector3(0, .96 * sz, -.62 * sz))
			], .135 * sz, .012, 4, 5, .34, .88, .68));
		}
		addMergedArmorGroup(torsoGeos, torsoGroup);
		addBatchedFurnace(createSculptedLoft([
			new THREE.Vector3(0, -.22, -.04),
			new THREE.Vector3(0, .04, .4),
			new THREE.Vector3(0, .34, .84),
			new THREE.Vector3(0, .54, 1.2)
		], [
			.32,
			.56,
			.44,
			.18
		], [
			.3,
			.56,
			.44,
			.18
		], 8, 9), torsoGroup);
		const maneTplBig = createFlameBlade(.95, 2.25, -.92, 0, 5);
		const maneTplMed = createFlameBlade(.68, 1.58, -.64, .14, 5);
		const maneFlameGeos = [];
		[
			{
				t: .2,
				lat: 0,
				sc: [
					1.18,
					1.32,
					1.15
				],
				rot: [
					-.72,
					0,
					0
				],
				big: true
			},
			{
				t: .28,
				lat: .22,
				sc: [
					.95,
					1.05,
					.95
				],
				rot: [
					-.66,
					.34,
					.24
				],
				big: false
			},
			{
				t: .3,
				lat: -.22,
				sc: [
					.92,
					1.08,
					.95
				],
				rot: [
					-.68,
					-.34,
					-.24
				],
				big: false
			},
			{
				t: .38,
				lat: .04,
				sc: [
					1.32,
					1.48,
					1.24
				],
				rot: [
					-.78,
					.08,
					.05
				],
				big: true
			},
			{
				t: .46,
				lat: .28,
				sc: [
					1.05,
					1.18,
					1
				],
				rot: [
					-.72,
					.42,
					.3
				],
				big: false
			},
			{
				t: .48,
				lat: -.28,
				sc: [
					1.02,
					1.14,
					1
				],
				rot: [
					-.7,
					-.42,
					-.3
				],
				big: false
			},
			{
				t: .56,
				lat: -.02,
				sc: [
					1.24,
					1.38,
					1.18
				],
				rot: [
					-.82,
					-.06,
					-.04
				],
				big: true
			},
			{
				t: .64,
				lat: .24,
				sc: [
					.88,
					1.04,
					.9
				],
				rot: [
					-.76,
					.36,
					.26
				],
				big: false
			},
			{
				t: .66,
				lat: -.24,
				sc: [
					.86,
					1.02,
					.9
				],
				rot: [
					-.78,
					-.36,
					-.26
				],
				big: false
			},
			{
				t: .74,
				lat: 0,
				sc: [
					1.1,
					1.24,
					1.06
				],
				rot: [
					-.86,
					0,
					0
				],
				big: true
			},
			{
				t: .82,
				lat: .18,
				sc: [
					.76,
					.92,
					.82
				],
				rot: [
					-.82,
					.28,
					.22
				],
				big: false
			},
			{
				t: .84,
				lat: -.18,
				sc: [
					.74,
					.9,
					.82
				],
				rot: [
					-.84,
					-.28,
					-.22
				],
				big: false
			},
			{
				t: .9,
				lat: 0,
				sc: [
					.85,
					.98,
					.88
				],
				rot: [
					-.9,
					0,
					0
				],
				big: false
			}
		].forEach((sp, idx) => {
			const pt = spineCurve.getPointAt(sp.t);
			maneFlameGeos.push(stampGeo(sp.big ? maneTplBig : maneTplMed, [
				sp.lat,
				pt.y + .24,
				pt.z - .08
			], sp.rot, sp.sc, idx * .37 % 1));
		});
		addMergedFlameGroup(maneFlameGeos, flamePlumeMat, torsoGroup);
		maneTplBig.dispose();
		maneTplMed.dispose();
		const neckGroup = new THREE.Group();
		neckGroup.position.set(0, .76, 2.2);
		torsoGroup.add(neckGroup);
		const headGroup = new THREE.Group();
		headGroup.position.set(0, 0, 0);
		headGroup.rotation.x = .2;
		neckGroup.add(headGroup);
		const headSkullPts = [
			new THREE.Vector3(0, .14, -.36),
			new THREE.Vector3(0, .29, .16),
			new THREE.Vector3(0, .23, .6),
			new THREE.Vector3(0, .16, 1.16),
			new THREE.Vector3(0, .12, 1.58),
			new THREE.Vector3(0, -.02, 1.78)
		];
		const headSkullRX = [
			.42,
			.48,
			.31,
			.29,
			.24,
			.042
		];
		const headSkullRY = [
			.36,
			.42,
			.29,
			.24,
			.2,
			.036
		];
		const headCurve = new THREE.CatmullRomCurve3(headSkullPts);
		const sampleProfileVal = (arr, t) => {
			const idx = t * (arr.length - 1);
			const i0 = Math.floor(idx);
			const i1 = Math.min(arr.length - 1, i0 + 1);
			return THREE.MathUtils.lerp(arr[i0], arr[i1], idx - i0);
		};
		const _gumP = new THREE.Vector3();
		const _gumT = new THREE.Vector3();
		const _gumB = new THREE.Vector3();
		const _gumN = new THREE.Vector3();
		const _gumUp = new THREE.Vector3(0, 1, 0);
		function sampleGumPoint(curve, rX, rY, t, side, xFrac, yFactor) {
			curve.getPointAt(t, _gumP);
			curve.getTangentAt(t, _gumT).normalize();
			_gumB.crossVectors(_gumUp, _gumT).normalize();
			_gumN.crossVectors(_gumT, _gumB).normalize();
			const rx = sampleProfileVal(rX, t);
			const ry = sampleProfileVal(rY, t);
			return {
				pos: _gumP.clone().addScaledVector(_gumB, side * rx * xFrac).addScaledVector(_gumN, ry * yFactor),
				normal: _gumN.clone()
			};
		}
		const headGeos = [
			createSculptedLoft(headSkullPts, headSkullRX, headSkullRY, 8, 14, [
				.16,
				.1,
				.06,
				.06,
				.08,
				.06
			], .28, "skull", 0, .56),
			createCurvedSpike([
				new THREE.Vector3(0, .22, 1.38),
				new THREE.Vector3(0, .42, 1.24),
				new THREE.Vector3(0, .52, .96)
			], .072, .008, 4, 5, .12, .82, .44),
			createCurvedSpike([
				new THREE.Vector3(0, .38, .2),
				new THREE.Vector3(0, .54, -.24),
				new THREE.Vector3(0, .62, -.72)
			], .084, .01, 4, 5, .16, .72, .48)
		];
		for (const side of [-1, 1]) headGeos.push(createSculptedLoft([
			new THREE.Vector3(side * .14, .27, 1.06),
			new THREE.Vector3(side * .36, .39, .64),
			new THREE.Vector3(side * .43, .42, .24),
			new THREE.Vector3(side * .36, .38, -.1)
		], [
			.055,
			.115,
			.125,
			.085
		], [
			.045,
			.085,
			.095,
			.07
		], 5, 6, [
			.06,
			.08,
			.1,
			.12
		], .3, "plate", 0, .44), createSculptedLoft([
			new THREE.Vector3(side * .22, .1, 1.22),
			new THREE.Vector3(side * .345, .125, .64),
			new THREE.Vector3(side * .43, .09, .14),
			new THREE.Vector3(side * .4, .09, -.26)
		], [
			.05,
			.1,
			.11,
			.075
		], [
			.04,
			.068,
			.078,
			.06
		], 5, 6, [
			.08,
			.08,
			.12,
			.14
		], .24, "plate", 0, .44), createSculptedLoft([
			new THREE.Vector3(side * .12, .2, 1.32),
			new THREE.Vector3(side * .21, .22, 1.5),
			new THREE.Vector3(side * .15, .15, 1.66)
		], [
			.04,
			.085,
			.04
		], [
			.04,
			.075,
			.04
		], 4, 4, [
			.08,
			.12,
			.08
		], .26, "plate", 0, .4), createCurvedSpike([
			new THREE.Vector3(side * .25, .36, .1),
			new THREE.Vector3(side * .52, .72, -.56),
			new THREE.Vector3(side * .76, 1.22, -1.36),
			new THREE.Vector3(side * .8, 1.72, -2.08)
		], .18, .015, 5, 8, .2, .98, .62), createCurvedSpike([
			new THREE.Vector3(side * .38, .09, -.06),
			new THREE.Vector3(side * .64, .22, -.68),
			new THREE.Vector3(side * .8, .42, -1.28)
		], .125, .012, 4, 6, .18, .88, .54));
		addMergedArmorGroup(headGeos, headGroup);
		for (const side of [-1, 1]) {
			const nGeo = new THREE.SphereGeometry(.055, 6, 5);
			_tmpObj.position.set(side * .185, .175, 1.52);
			_tmpObj.rotation.set(.1, side * .35, 0);
			_tmpObj.scale.set(.55, .72, 1.55);
			_tmpObj.updateMatrix();
			nGeo.applyMatrix4(_tmpObj.matrix);
			addBatchedFurnace(nGeo, headGroup);
		}
		const upToothGeos = [];
		[
			{
				t: .89,
				r: .044,
				h: .31,
				embed: .09,
				xFrac: .68
			},
			{
				t: .79,
				r: .036,
				h: .24,
				embed: .085,
				xFrac: .72
			},
			{
				t: .68,
				r: .04,
				h: .26,
				embed: .085,
				xFrac: .74
			},
			{
				t: .57,
				r: .035,
				h: .23,
				embed: .085,
				xFrac: .74
			},
			{
				t: .46,
				r: .032,
				h: .21,
				embed: .085,
				xFrac: .72
			}
		].forEach((f) => {
			for (const side of [-1, 1]) {
				const gum = sampleGumPoint(headCurve, headSkullRX, headSkullRY, f.t, side, f.xFrac, -.3);
				const tGeo = new THREE.ConeGeometry(f.r, f.h, 4);
				tGeo.rotateX(Math.PI - .08);
				tGeo.rotateZ(side * .05);
				const center = gum.pos.clone().addScaledVector(gum.normal, f.embed - f.h * .5);
				tGeo.translate(center.x, center.y, center.z);
				upToothGeos.push(tGeo);
			}
		});
		const mergedUpTeeth = mergeGeometriesFn(upToothGeos, false);
		upToothGeos.forEach((g) => g.dispose());
		addBatchedTeeth(mergedUpTeeth, headGroup);
		const socketGeos = [];
		const eyeGeos = [];
		for (const side of [-1, 1]) {
			const sGeo = new THREE.SphereGeometry(.14, 8, 6);
			_tmpObj.position.set(side * .284, .25, .6);
			_tmpObj.rotation.set(.06, side * .3, side * -.1);
			_tmpObj.scale.set(.44, .62, 1.42);
			_tmpObj.updateMatrix();
			sGeo.applyMatrix4(_tmpObj.matrix);
			socketGeos.push(sGeo);
			const eGeo = new THREE.SphereGeometry(.124, 10, 8);
			const ePos = eGeo.attributes.position;
			const localArr = new Float32Array(ePos.count * 3);
			for (let k = 0; k < ePos.count; k++) {
				localArr[k * 3 + 0] = side * ePos.getX(k);
				localArr[k * 3 + 1] = ePos.getY(k);
				localArr[k * 3 + 2] = ePos.getZ(k);
			}
			eGeo.setAttribute("aEyeLocal", new THREE.BufferAttribute(localArr, 3));
			_tmpObj.position.set(side * .302, .248, .61);
			_tmpObj.rotation.set(.06, side * .3, side * -.1);
			_tmpObj.scale.set(.41, .54, 1.38);
			_tmpObj.updateMatrix();
			eGeo.applyMatrix4(_tmpObj.matrix);
			eyeGeos.push(eGeo);
		}
		const mergedSockets = trackGeo(mergeGeometriesFn(socketGeos, false));
		socketGeos.forEach((g) => g.dispose());
		headGroup.add(new THREE.Mesh(mergedSockets, eyeSocketMat));
		const mergedEyes = trackGeo(mergeGeometriesFn(eyeGeos, false));
		eyeGeos.forEach((g) => g.dispose());
		headGroup.add(new THREE.Mesh(mergedEyes, eyeMat));
		const eyeStreakTpl = createFlameBlade(.11, .88, -.28, 0, 4);
		const eyeStreakGeos = [];
		for (const side of [-1, 1]) eyeStreakGeos.push(stampGeo(eyeStreakTpl, [
			side * .345,
			.25,
			.49
		], [
			-Math.PI * .46,
			side * .3,
			side * -.1
		], [
			1,
			1,
			1
		]));
		const mergedEyeStreaks = trackGeo(mergeGeometriesFn(eyeStreakGeos, false));
		eyeStreakGeos.forEach((g) => g.dispose());
		eyeStreakTpl.dispose();
		const eyeStreakMesh = new THREE.Mesh(mergedEyeStreaks, eyeStreakMat);
		eyeStreakMesh.name = "BlazingEyeStreaks";
		eyeStreakMesh.userData.objectEffect = true;
		headGroup.add(eyeStreakMesh);
		const lowerJawGroup = new THREE.Group();
		lowerJawGroup.position.set(0, -.02, .14);
		headGroup.add(lowerJawGroup);
		const jawPts = [
			new THREE.Vector3(0, -.05, -.14),
			new THREE.Vector3(0, -.13, .42),
			new THREE.Vector3(0, -.11, 1.06),
			new THREE.Vector3(0, 0, 1.5)
		];
		const jawRX = [
			.34,
			.3,
			.22,
			.046
		];
		const jawRY = [
			.2,
			.21,
			.17,
			.036
		];
		const jawCurve = new THREE.CatmullRomCurve3(jawPts);
		addMergedArmorGroup([
			createSculptedLoft(jawPts, jawRX, jawRY, 8, 10, [
				.18,
				.14,
				.1,
				.08
			], .36, "jaw", 0, .52),
			createSculptedLoft([
				new THREE.Vector3(0, -.025, .12),
				new THREE.Vector3(0, -.015, .54),
				new THREE.Vector3(0, -.004, .92),
				new THREE.Vector3(0, .028, 1.18)
			], [
				.148,
				.128,
				.088,
				.022
			], [
				.064,
				.058,
				.042,
				.015
			], 6, 6, [
				-.88,
				-.74,
				-.6,
				-.48
			], .14, "default", 0, 0),
			createCurvedSpike([
				new THREE.Vector3(0, -.22, .92),
				new THREE.Vector3(0, -.38, .52),
				new THREE.Vector3(0, -.46, .18)
			], .086, .012, 4, 5, .14, .72, .46)
		], lowerJawGroup);
		const lowToothGeos = [];
		[
			{
				t: .82,
				r: .038,
				h: .25,
				embed: .085,
				xFrac: .62
			},
			{
				t: .69,
				r: .034,
				h: .23,
				embed: .085,
				xFrac: .66
			},
			{
				t: .55,
				r: .032,
				h: .22,
				embed: .085,
				xFrac: .68
			},
			{
				t: .41,
				r: .029,
				h: .2,
				embed: .085,
				xFrac: .68
			}
		].forEach((f) => {
			for (const side of [-1, 1]) {
				const gum = sampleGumPoint(jawCurve, jawRX, jawRY, f.t, side, f.xFrac, .2);
				const tGeo = new THREE.ConeGeometry(f.r, f.h, 4);
				tGeo.rotateX(-.07);
				tGeo.rotateZ(-side * .04);
				const center = gum.pos.clone().addScaledVector(gum.normal, -f.embed + f.h * .5);
				tGeo.translate(center.x, center.y, center.z);
				lowToothGeos.push(tGeo);
			}
		});
		const mergedLowTeeth = mergeGeometriesFn(lowToothGeos, false);
		lowToothGeos.forEach((g) => g.dispose());
		addBatchedTeeth(mergedLowTeeth, lowerJawGroup);
		const wingRigs = [];
		function buildWing(side) {
			const wingRoot = new THREE.Group();
			wingRoot.position.set(side * .66, .62, .24);
			torsoGroup.add(wingRoot);
			const pShoulder = new THREE.Vector3(0, 0, 0);
			const pElbow = new THREE.Vector3(side * 1.55, .36, -.96);
			const pWrist = new THREE.Vector3(side * 2.95, 1.08, .22);
			const wristCapGeo = createSculptedLoft([
				pWrist.clone().add(new THREE.Vector3(side * -.22, -.18, -.24)),
				pWrist.clone(),
				pWrist.clone().add(new THREE.Vector3(side * .18, .24, .28))
			], [
				.1,
				.36,
				.08
			], [
				.1,
				.3,
				.08
			], 5, 4, [
				.3,
				.56,
				.24
			], .36, "plate", 0, .85);
			addMergedArmorGroup([
				createSculptedLoft([
					new THREE.Vector3(side * -.32, -.14, -.1),
					pShoulder,
					pShoulder.clone().lerp(pElbow, .52).add(new THREE.Vector3(0, -.06, -.1)),
					pElbow,
					pElbow.clone().lerp(pWrist, .5).add(new THREE.Vector3(side * .14, .1, .08)),
					pWrist
				], [
					.18,
					.32,
					.24,
					.3,
					.25,
					.3
				], [
					.18,
					.34,
					.26,
					.32,
					.26,
					.32
				], 6, 14, [
					.34,
					.54,
					.34,
					.48,
					.34,
					.52
				], .44, "default", 0, .9),
				wristCapGeo,
				createSculptedLoft([
					pElbow.clone().add(new THREE.Vector3(side * -.24, -.12, .2)),
					pElbow.clone().add(new THREE.Vector3(side * .06, -.04, -.12)),
					pElbow.clone().add(new THREE.Vector3(side * .22, .22, .16))
				], [
					.08,
					.32,
					.08
				], [
					.08,
					.28,
					.08
				], 4, 4, [
					.26,
					.52,
					.26
				], .44, "plate", 0, .8),
				createCurvedSpike([
					pElbow.clone().add(new THREE.Vector3(0, -.04, -.08)),
					pElbow.clone().add(new THREE.Vector3(side * -.14, -.22, -.44)),
					pElbow.clone().add(new THREE.Vector3(side * -.22, -.34, -.84))
				], .135, .014, 4, 4, .26, .86, .68),
				createCurvedSpike([
					pWrist.clone(),
					pWrist.clone().add(new THREE.Vector3(side * .16, .48, .56)),
					pWrist.clone().add(new THREE.Vector3(side * .04, .72, 1.18))
				], .165, .016, 4, 6, .28, .98, .72),
				createCurvedSpike([
					pWrist.clone().add(new THREE.Vector3(0, .06, .08)),
					pWrist.clone().add(new THREE.Vector3(side * .42, .54, .42)),
					pWrist.clone().add(new THREE.Vector3(side * .74, .86, .58))
				], .125, .014, 4, 5, .24, .9, .64)
			], wingRoot);
			const outerWing = new THREE.Group();
			outerWing.position.copy(pWrist);
			wingRoot.add(outerWing);
			const fingerSpecs = [
				[
					new THREE.Vector3(0, 0, 0),
					new THREE.Vector3(side * 1.72, .56, .14),
					new THREE.Vector3(side * 3.42, .78, -.44),
					new THREE.Vector3(side * 4.78, .68, -1.32)
				],
				[
					new THREE.Vector3(0, -.02, -.06),
					new THREE.Vector3(side * 1.82, .24, -.66),
					new THREE.Vector3(side * 3.38, .16, -1.78),
					new THREE.Vector3(side * 4.52, -.06, -3.02)
				],
				[
					new THREE.Vector3(0, -.04, -.1),
					new THREE.Vector3(side * 1.42, .04, -1.16),
					new THREE.Vector3(side * 2.52, -.14, -2.52),
					new THREE.Vector3(side * 3.24, -.34, -3.88)
				],
				[
					new THREE.Vector3(0, -.06, -.12),
					new THREE.Vector3(side * .82, -.08, -1.28),
					new THREE.Vector3(side * 1.42, -.22, -2.62),
					new THREE.Vector3(side * 1.72, -.38, -3.76)
				],
				[
					new THREE.Vector3(0, -.08, -.14),
					new THREE.Vector3(side * .22, -.12, -1.12),
					new THREE.Vector3(side * .26, -.24, -2.26),
					new THREE.Vector3(side * .14, -.34, -3.28)
				]
			];
			const fingerGeos = [];
			fingerSpecs.forEach((pts, idx) => {
				const baseR = idx === 0 ? .21 : .16 - idx * .012;
				fingerGeos.push(createCurvedSpike(pts, baseR, .022, 4, 7, .28, .92, .66));
			});
			addMergedArmorGroup(fingerGeos, outerWing);
			const memExtTips = [];
			const memCurves = fingerSpecs.map((pts) => {
				const tip = pts[pts.length - 1];
				const prev = pts[pts.length - 2];
				const extTip = tip.clone().addScaledVector(tip.clone().sub(prev), .42);
				memExtTips.push(extTip.clone());
				return new THREE.CatmullRomCurve3([...pts, extTip]);
			});
			const memGeos = [];
			for (let i = 0; i < 4; i++) memGeos.push(createWingMembraneGeo(memCurves[i], memCurves[i + 1], 7, 10, .34, i / 5, (i + 1) / 5, side));
			const elbowRel = pElbow.clone().sub(pWrist);
			const innerEdgeCurve = new THREE.CatmullRomCurve3([
				new THREE.Vector3(0, -.08, -.14),
				elbowRel.clone().multiplyScalar(.45).add(new THREE.Vector3(0, -.06, -.28)),
				elbowRel.clone().multiplyScalar(.92).add(new THREE.Vector3(0, -.14, -.62)),
				elbowRel.clone().multiplyScalar(1.18).add(new THREE.Vector3(side * -.18, -.26, -1.36)),
				elbowRel.clone().multiplyScalar(1.32).add(new THREE.Vector3(side * -.3, -.34, -2.18))
			]);
			memGeos.push(createWingMembraneGeo(memCurves[4], innerEdgeCurve, 7, 10, .36, .8, 1, side));
			addMergedFlameGroup(memGeos, wingFireMat, outerWing);
			wingRigs.push({
				side,
				wingRoot,
				outerWing,
				pElbow: pElbow.clone(),
				pWrist: pWrist.clone(),
				tipLocal: fingerSpecs[0][3].clone(),
				tipLocal2: fingerSpecs[1][3].clone(),
				rearTipLocal: fingerSpecs[2][3].clone(),
				memExtTips,
				innerEdgeTip: innerEdgeCurve.getPointAt(1)
			});
		}
		buildWing(1);
		buildWing(-1);
		const legRigs = [];
		for (const side of [-1, 1]) {
			const legGroup = new THREE.Group();
			legGroup.position.set(side * .44, -.44, -.48);
			torsoGroup.add(legGroup);
			const kneePos = new THREE.Vector3(side * .32, -.74, .62);
			const hockPos = new THREE.Vector3(side * .22, -1.26, .06);
			const footBase = new THREE.Vector3(side * .22, -1.58, .38);
			const legGeos = [
				createSculptedLoft([
					new THREE.Vector3(side * -.18, .16, -.1),
					new THREE.Vector3(side * .22, -.14, .14),
					new THREE.Vector3(side * .34, -.48, .42),
					kneePos.clone(),
					new THREE.Vector3(side * .26, -1.02, .32),
					hockPos.clone(),
					new THREE.Vector3(side * .22, -1.42, .22),
					footBase.clone()
				], [
					.15,
					.42,
					.34,
					.22,
					.23,
					.155,
					.125,
					.185
				], [
					.17,
					.46,
					.36,
					.23,
					.25,
					.175,
					.132,
					.14
				], 6, 16, [
					.28,
					.56,
					.58,
					.42,
					.38,
					.3,
					.24,
					.18
				], .38, "default", 0, .88),
				createSculptedLoft([
					kneePos.clone().add(new THREE.Vector3(0, .26, -.22)),
					kneePos.clone().add(new THREE.Vector3(side * .03, .03, .1)),
					kneePos.clone().add(new THREE.Vector3(0, -.26, -.12))
				], [
					.06,
					.26,
					.06
				], [
					.06,
					.22,
					.06
				], 4, 4, [
					.24,
					.52,
					.24
				], .46, "plate", 0, .78),
				createCurvedSpike([
					kneePos.clone().add(new THREE.Vector3(0, 0, -.1)),
					kneePos.clone().add(new THREE.Vector3(side * .05, .1, .28)),
					kneePos.clone().add(new THREE.Vector3(side * .04, .24, .5))
				], .098, .01, 4, 4, .22, .88, .62),
				createCurvedSpike([
					hockPos.clone().add(new THREE.Vector3(0, .03, .1)),
					hockPos.clone().add(new THREE.Vector3(side * .02, -.02, -.22)),
					hockPos.clone().add(new THREE.Vector3(side * .02, -.1, -.4))
				], .08, .008, 4, 4, .18, .82, .56)
			];
			for (let t = -1; t <= 1; t++) {
				const lenBoost = t === 0 ? 1.24 : 1;
				const splayX = t * .175;
				legGeos.push(createCurvedSpike([
					footBase.clone().add(new THREE.Vector3(t * .055, .02, -.02)),
					footBase.clone().add(new THREE.Vector3(t * .12, .02, .2 * lenBoost)),
					footBase.clone().add(new THREE.Vector3(splayX, -.16, .36 * lenBoost)),
					footBase.clone().add(new THREE.Vector3(splayX * .9, -.46 * lenBoost, .22 * lenBoost))
				], .074, .006, 4, 5, .16, .92, .5));
			}
			legGeos.push(createCurvedSpike([
				footBase.clone().add(new THREE.Vector3(0, .05, .02)),
				footBase.clone().add(new THREE.Vector3(0, -.06, -.2)),
				footBase.clone().add(new THREE.Vector3(0, -.32, -.17))
			], .06, .005, 4, 4, .14, .82, .48));
			addMergedArmorGroup(legGeos, legGroup);
			legRigs.push({
				side,
				legGroup,
				kneeLocal: kneePos.clone(),
				hockLocal: hockPos.clone(),
				talonLocal: footBase.clone().add(new THREE.Vector3(0, -.56, .28))
			});
		}
		const tailSegments = [];
		const tailJointSpecs = [
			{
				pos: new THREE.Vector3(0, -.48, -.92),
				rot: new THREE.Euler(-.14, .05, 0),
				len: .98,
				r0: .46,
				r1: .38
			},
			{
				rot: new THREE.Euler(-.06, .04, 0),
				len: .96,
				r0: .38,
				r1: .31
			},
			{
				rot: new THREE.Euler(.04, .02, 0),
				len: .94,
				r0: .31,
				r1: .25
			},
			{
				rot: new THREE.Euler(.1, -.02, 0),
				len: .9,
				r0: .25,
				r1: .19
			},
			{
				rot: new THREE.Euler(.1, -.04, 0),
				len: .86,
				r0: .19,
				r1: .145
			},
			{
				rot: new THREE.Euler(.08, -.04, 0),
				len: .82,
				r0: .145,
				r1: .105
			},
			{
				rot: new THREE.Euler(.04, -.02, 0),
				len: .74,
				r0: .105,
				r1: .065
			}
		];
		const tailFinTemplate = createFlameBlade(.56, 1.24, -.38, 0, 5);
		let tailParent = torsoGroup;
		tailJointSpecs.forEach((spec, idx) => {
			const segGroup = new THREE.Group();
			if (idx === 0) segGroup.position.copy(spec.pos);
			else segGroup.position.set(0, 0, -tailJointSpecs[idx - 1].len * .8);
			segGroup.rotation.copy(spec.rot);
			tailParent.add(segGroup);
			addMergedArmorGroup([createSculptedLoft([
				new THREE.Vector3(0, 0, spec.len * .16),
				new THREE.Vector3(0, -.02, -spec.len * .45),
				new THREE.Vector3(0, -.05, -spec.len)
			], [
				spec.r0 * .9,
				(spec.r0 + spec.r1) * .54,
				spec.r1
			], [
				spec.r0 * .96,
				(spec.r0 + spec.r1) * .58,
				spec.r1 * 1.1
			], 7, 6, [
				.52,
				.42,
				.56
			], .36, "default", 0, .86), createCurvedSpike([
				new THREE.Vector3(0, spec.r0 * .6, -spec.len * .2),
				new THREE.Vector3(0, spec.r0 * .6 + .34 - idx * .025, -spec.len * .54),
				new THREE.Vector3(0, spec.r0 * .6 + .56 - idx * .045, -spec.len * .88)
			], Math.max(.045, spec.r0 * .28), .008, 4, 4, .26, .86, .58)], segGroup);
			const sc = .98 - idx * .05;
			addMergedFlameGroup([stampGeo(tailFinTemplate, [
				idx % 2 === 0 ? .06 : -.06,
				spec.r0 * .8,
				-spec.len * .48
			], [
				-.78,
				idx % 2 === 0 ? .16 : -.16,
				0
			], [
				sc * 1.08,
				sc * 1.28,
				sc
			], idx * .31 % 1)], flamePlumeMat, segGroup);
			const delay = idx * .52;
			const delayY = delay * 1.08;
			tailSegments.push({
				group: segGroup,
				baseRot: spec.rot.clone(),
				idx,
				len: spec.len,
				radius: spec.r1,
				endLocal: new THREE.Vector3(0, -.04, -spec.len),
				gain: 1 + idx * .14,
				cosD: Math.cos(delay),
				sinD: Math.sin(delay),
				cosDY: Math.cos(delayY),
				sinDY: Math.sin(delayY)
			});
			tailParent = segGroup;
		});
		tailFinTemplate.dispose();
		const tailTorchGroup = new THREE.Group();
		tailTorchGroup.position.set(0, -.02, -.66);
		tailParent.add(tailTorchGroup);
		const mainWaveGeo = createSculptedLoft([
			new THREE.Vector3(0, 0, 0),
			new THREE.Vector3(.18, .08, -.82),
			new THREE.Vector3(.4, -.22, -1.78),
			new THREE.Vector3(.52, -.92, -2.68),
			new THREE.Vector3(.28, -1.72, -3.28),
			new THREE.Vector3(.06, -2.42, -3.48)
		], [
			.16,
			.54,
			.62,
			.42,
			.18,
			.024
		], [
			.16,
			.44,
			.52,
			.34,
			.15,
			.024
		], 7, 12, null, .26);
		const subWaveGeo1 = createSculptedLoft([
			new THREE.Vector3(.08, -.05, -.48),
			new THREE.Vector3(-.3, -.4, -1.36),
			new THREE.Vector3(-.46, -1.06, -2.1),
			new THREE.Vector3(-.3, -1.76, -2.48)
		], [
			.2,
			.28,
			.14,
			.024
		], [
			.18,
			.22,
			.11,
			.024
		], 6, 8, null, .24);
		const mergedTorchGeo = trackGeo(mergeGeometriesFn([mainWaveGeo, subWaveGeo1], false));
		mainWaveGeo.dispose();
		subWaveGeo1.dispose();
		tailTorchGroup.add(new THREE.Mesh(mergedTorchGeo, tailWaveMat));
		const torchLickTpl = createFlameBlade(1.12, 2.25, -.72, .24, 5);
		addMergedFlameGroup([
			stampGeo(torchLickTpl, [
				.22,
				-.08,
				-.92
			], [
				-Math.PI * .62,
				.2,
				.16
			], [
				1.02,
				1.08,
				1
			], .11),
			stampGeo(torchLickTpl, [
				.42,
				-.46,
				-1.86
			], [
				-Math.PI * .72,
				-.18,
				-.14
			], [
				1.1,
				1.18,
				1.05
			], .47),
			stampGeo(torchLickTpl, [
				-.16,
				-.28,
				-1.28
			], [
				-Math.PI * .66,
				-.26,
				.2
			], [
				.92,
				1.02,
				.94
			], .79),
			stampGeo(torchLickTpl, [
				.28,
				-1.3,
				-2.86
			], [
				-Math.PI * .84,
				.14,
				-.12
			], [
				.84,
				1.06,
				.88
			], .29)
		], flamePlumeMat, tailTorchGroup);
		torchLickTpl.dispose();
		const dragonBoundSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 18);
		const batchedArmorGeo = trackGeo(mergeGeometriesFn(batchedArmorGeos, false));
		batchedArmorGeos.forEach((g) => g.dispose());
		batchedArmorGeo.boundingSphere = dragonBoundSphere.clone();
		const batchedArmorMesh = new THREE.Mesh(batchedArmorGeo, armorMat);
		const batchedOutlineMesh = new THREE.Mesh(batchedArmorGeo, outlineMat);
		batchedArmorMesh.name = "BatchedDragonArmor";
		batchedOutlineMesh.name = "BatchedDragonOutline";
		root.add(batchedArmorMesh, batchedOutlineMesh);
		const batchedFurnaceGeo = trackGeo(mergeGeometriesFn(batchedFurnaceGeos, false));
		batchedFurnaceGeos.forEach((g) => g.dispose());
		batchedFurnaceGeo.boundingSphere = dragonBoundSphere.clone();
		const batchedFurnaceMesh = new THREE.Mesh(batchedFurnaceGeo, furnaceCoreMat);
		batchedFurnaceMesh.name = "BatchedFurnaceCore";
		root.add(batchedFurnaceMesh);
		const batchedToothGeo = trackGeo(mergeGeometriesFn(batchedToothGeos, false));
		batchedToothGeos.forEach((g) => g.dispose());
		batchedToothGeo.boundingSphere = dragonBoundSphere.clone();
		const batchedToothMesh = new THREE.Mesh(batchedToothGeo, toothMat);
		batchedToothMesh.name = "BatchedDragonTeeth";
		root.add(batchedToothMesh);
		const batchedFlameGeo = trackGeo(mergeGeometriesFn(batchedFlameGeos, false));
		batchedFlameGeos.forEach((g) => g.dispose());
		batchedFlameGeo.boundingSphere = dragonBoundSphere.clone();
		const batchedFlameMesh = new THREE.Mesh(batchedFlameGeo, flamePlumeMat);
		batchedFlameMesh.name = "BatchedDragonFlames";
		root.add(batchedFlameMesh);
		const batchedWingFireGeo = trackGeo(mergeGeometriesFn(batchedWingFireGeos, false));
		batchedWingFireGeos.forEach((g) => g.dispose());
		batchedWingFireGeo.boundingSphere = dragonBoundSphere.clone();
		const batchedWingFireMesh = new THREE.Mesh(batchedWingFireGeo, wingFireMat);
		const batchedWingGlowMesh = new THREE.Mesh(batchedWingFireGeo, wingGlowMat);
		batchedWingFireMesh.name = "BatchedDragonWingMembranes";
		batchedWingGlowMesh.name = "BatchedDragonWingGlowAura";
		batchedWingGlowMesh.userData.objectEffect = true;
		root.add(batchedWingFireMesh, batchedWingGlowMesh);
		const glowHaloMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uGlowIntensity: sharedUniforms.uGlowIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uTurbulence: sharedUniforms.uTurbulence,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute float aHaloScale;
      attribute float aHaloWeight;
      attribute float aBoneIdx;
      uniform mat4 uBoneMatrices[20];
      uniform float uVfxTime, uLifeGlow;
      varying vec2 vUv;
      varying float vWeight;
      void main() {
        vUv = uv;
        vWeight = aHaloWeight;
        // Center is encoded as the average quad origin via position; quad offset is stored in uv - 0.5
        mat4 bMat = uBoneMatrices[int(aBoneIdx + 0.5)];
        vec4 mvCenter = modelViewMatrix * (bMat * vec4(position, 1.0));
        float pulse = 1.0 + 0.06 * sin(uVfxTime * 3.8 + aBoneIdx * 1.9);
        float sz = aHaloScale * pulse * (0.72 + 0.28 * clamp(uLifeGlow, 0.1, 1.8));
        vec2 offset = (uv - 0.5) * 2.0 * sz;
        mvCenter.xy += offset;
        mvCenter.z += 0.34;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uGlowIntensity, uLifeGlow, uTurbulence;
      uniform vec3 uCoreColor, uMidColor, uOuterColor;
      varying vec2 vUv;
      varying float vWeight;
      ${GLSL_NOISE}
      void main() {
        if (uGlowIntensity < 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 >= 1.0) discard;
        float r = sqrt(r2);
        float t = uVfxTime * 1.25 * max(0.2, uTurbulence);
        // Fast Cartesian noise lookup (no expensive per-pixel atan() on large overlapping halos!)
        float wisp = 0.86 + 0.22 * texture2D(uNoiseTex, p * 0.42 + vec2(t * 0.08, -t * 0.14)).g;
        float edgeZero = smoothstep(1.0, 0.68, r);
        float innerCore = exp(-r2 * 6.5) * 0.42;
        float outerHalo = exp(-r2 * 2.15) * 0.58 * wisp;
        float alpha = (innerCore + outerHalo) * edgeZero * vWeight * uGlowIntensity * clamp(uLifeGlow, 0.04, 1.85);
        if (alpha < 0.005) discard;
        vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.85, 0.24, r));
        col = mix(col, uCoreColor, smoothstep(0.36, 0.0, r) * 0.72);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
			transparent: true,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
			depthTest: true,
			side: THREE.DoubleSide
		}));
		function createBillboardHaloGeo(anchors) {
			const positions = [];
			const uvs = [];
			const scales = [];
			const weights = [];
			const boneIdxs = [];
			const indices = [];
			const octR = .5 / Math.cos(Math.PI / 8);
			anchors.forEach((a, idx) => {
				const bIdx = getBoneIndex(a.bone);
				const base = idx * 9;
				positions.push(a.pos[0], a.pos[1], a.pos[2]);
				uvs.push(.5, .5);
				scales.push(a.size);
				weights.push(a.weight);
				boneIdxs.push(bIdx);
				for (let k = 0; k < 8; k++) {
					const ang = k / 8 * Math.PI * 2 + Math.PI / 8;
					positions.push(a.pos[0], a.pos[1], a.pos[2]);
					uvs.push(.5 + Math.cos(ang) * octR, .5 + Math.sin(ang) * octR);
					scales.push(a.size);
					weights.push(a.weight);
					boneIdxs.push(bIdx);
					indices.push(base, base + k + 1, base + (k + 1) % 8 + 1);
				}
			});
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
			geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
			geo.setAttribute("aHaloScale", new THREE.Float32BufferAttribute(scales, 1));
			geo.setAttribute("aHaloWeight", new THREE.Float32BufferAttribute(weights, 1));
			geo.setAttribute("aBoneIdx", new THREE.Float32BufferAttribute(boneIdxs, 1));
			geo.setIndex(indices);
			geo.boundingSphere = dragonBoundSphere.clone();
			return geo;
		}
		const haloGeo = trackGeo(createBillboardHaloGeo([
			{
				bone: torsoGroup,
				pos: [
					0,
					.14,
					.56
				],
				size: 2.35,
				weight: .62
			},
			{
				bone: headGroup,
				pos: [
					0,
					.04,
					.74
				],
				size: 1.65,
				weight: .48
			},
			{
				bone: tailTorchGroup,
				pos: [
					.24,
					-.58,
					-1.72
				],
				size: 2.85,
				weight: .58
			},
			{
				bone: wingRigs[0].outerWing,
				pos: [
					2.15,
					.15,
					-1.65
				],
				size: 3.15,
				weight: .36
			},
			{
				bone: wingRigs[1].outerWing,
				pos: [
					-2.15,
					.15,
					-1.65
				],
				size: 3.15,
				weight: .36
			}
		]));
		const glowHaloMesh = new THREE.Mesh(haloGeo, glowHaloMat);
		glowHaloMesh.name = "DragonRadiantGlowHalos";
		glowHaloMesh.userData.objectEffect = true;
		glowHaloMesh.renderOrder = 3;
		root.add(glowHaloMesh);
		const SMOKE_COUNT = 52;
		const smokeBaseGeo = createOctagonalDiscGeo(1, false);
		const smokeGeo = trackGeo(new THREE.InstancedBufferGeometry());
		smokeGeo.index = smokeBaseGeo.index;
		smokeGeo.attributes.position = smokeBaseGeo.attributes.position;
		smokeGeo.attributes.uv = smokeBaseGeo.attributes.uv;
		smokeBaseGeo.dispose();
		const smokeOrigins = /* @__PURE__ */ new Float32Array(156);
		const smokeMeta = /* @__PURE__ */ new Float32Array(208);
		const smokeDrift = /* @__PURE__ */ new Float32Array(156);
		const smokeSources = [
			{
				bone: torsoGroup,
				pos: [
					0,
					.85,
					.55
				],
				spread: [
					.55,
					.35,
					.9
				]
			},
			{
				bone: wingRigs[0].outerWing,
				pos: [
					2.65,
					.18,
					-2.05
				],
				spread: [
					1.75,
					.35,
					1.45
				]
			},
			{
				bone: wingRigs[1].outerWing,
				pos: [
					-2.65,
					.18,
					-2.05
				],
				spread: [
					1.75,
					.35,
					1.45
				]
			},
			{
				bone: tailTorchGroup,
				pos: [
					.22,
					-.85,
					-2.05
				],
				spread: [
					.65,
					.75,
					1.05
				]
			}
		];
		for (let i = 0; i < SMOKE_COUNT; i++) {
			const src = smokeSources[i % smokeSources.length];
			const h1 = (Math.sin(i * 127.1 + 3.1) * 43758.5453 % 1 + 1) % 1;
			const h2 = (Math.sin(i * 269.5 + 1.7) * 43758.5453 % 1 + 1) % 1;
			const h3 = (Math.sin(i * 419.2 + 5.3) * 43758.5453 % 1 + 1) % 1;
			const h4 = (Math.sin(i * 631.7 + 2.9) * 43758.5453 % 1 + 1) % 1;
			smokeOrigins[i * 3 + 0] = src.pos[0] + (h1 - .5) * 2 * src.spread[0];
			smokeOrigins[i * 3 + 1] = src.pos[1] + (h2 - .5) * 2 * src.spread[1];
			smokeOrigins[i * 3 + 2] = src.pos[2] + (h3 - .5) * 2 * src.spread[2];
			smokeMeta[i * 4 + 0] = i / SMOKE_COUNT;
			smokeMeta[i * 4 + 1] = 1.6 + h4 * 1.1;
			smokeMeta[i * 4 + 2] = .88 + h2 * .78;
			smokeMeta[i * 4 + 3] = getBoneIndex(src.bone);
			smokeDrift[i * 3 + 0] = 1.35 + h1 * 1.45;
			smokeDrift[i * 3 + 1] = (h3 - .5) * 1.25;
			smokeDrift[i * 3 + 2] = (h4 - .5) * 1.6;
		}
		smokeGeo.setAttribute("aOrigin", new THREE.InstancedBufferAttribute(smokeOrigins, 3));
		smokeGeo.setAttribute("aMeta", new THREE.InstancedBufferAttribute(smokeMeta, 4));
		smokeGeo.setAttribute("aDrift", new THREE.InstancedBufferAttribute(smokeDrift, 3));
		smokeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 22);
		smokeGeo.instanceCount = SMOKE_COUNT;
		const smokeMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uPTime: sharedUniforms.uPTime,
				uPLoopDur: sharedUniforms.uPLoopDur,
				uPIsLoop: sharedUniforms.uPIsLoop,
				uPSlip: sharedUniforms.uPSlip,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uSmokeIntensity: sharedUniforms.uSmokeIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uDeathCool: sharedUniforms.uDeathCool,
				uBoneMatrices: sharedUniforms.uBoneMatrices
			},
			vertexShader: `
      attribute vec3 aOrigin;
      attribute vec4 aMeta;
      attribute vec3 aDrift;
      uniform mat4 uBoneMatrices[20];
      uniform float uVfxTime, uPSlip, uSmokeIntensity, uDeathCool;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aMeta.x;
        float period = max(1.4, aMeta.y);
        float age = fract(aMeta.x + uVfxTime / period);
        vAge = age;

        mat4 bMat = uBoneMatrices[int(aMeta.w + 0.5)];
        vec3 spawn = (bMat * vec4(aOrigin, 1.0)).xyz;
        float t = age * period;
        float riseSpeed = aDrift.x * (1.0 - 0.30 * uDeathCool);
        float curlX = sin(t * 2.1 + aMeta.x * 18.0) * 0.42 * age + aDrift.y * age;
        float curlZ = cos(t * 1.8 + aMeta.x * 13.0) * 0.38 * age - uPSlip * 3.1 * age;
        vec3 worldPos = spawn + vec3(curlX, riseSpeed * age * 1.65, curlZ);

        float sz = aMeta.z * mix(0.42, 1.85 + 0.55 * uDeathCool, pow(max(0.0001, age), 0.72));
        sz *= step(0.01, uSmokeIntensity);
        float rot = aDrift.z * age + aMeta.x * 6.2831;
        float cr = cos(rot), sr = sin(rot);
        vec2 quad = mat2(cr, -sr, sr, cr) * position.xy * sz;

        vec4 mvCenter = modelViewMatrix * vec4(worldPos, 1.0);
        mvCenter.xy += quad;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
			fragmentShader: `
      uniform float uSmokeIntensity, uLifeGlow, uDeathCool;
      uniform vec3 uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      ${GLSL_NOISE}
      void main() {
        if (uSmokeIntensity < 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float n1 = fbm2(vUv * 3.2 + vec2(vSeed * 9.7, -vAge * 1.8));
        float n2 = fbm2(vUv * 6.5 - vec2(vAge * 1.2, vSeed * 5.3));
        float puff = (1.0 - r * 1.02) + (n1 - 0.46) * 0.62 + (n2 - 0.48) * 0.24;
        float mask = smoothstep(0.06, 0.36, puff) * smoothstep(1.0, 0.74, r);
        float fadeIn = smoothstep(0.0, 0.14, vAge);
        float fadeOut = smoothstep(1.0, 0.32, vAge);
        float alpha = mask * fadeIn * fadeOut * (0.34 + 0.18 * uDeathCool) * min(1.5, uSmokeIntensity);
        if (alpha < 0.012) discard;

        // Painterly dark-plum volcanic soot with fiery amber/crimson under-lit base!
        vec3 darkPlum = mix(uInkColor * 1.15, vec3(0.14, 0.10, 0.18), 0.58);
        vec3 midAsh = mix(darkPlum, vec3(0.28, 0.21, 0.28), smoothstep(0.22, 0.72, n1 + p.y * 0.25));
        float underLit = smoothstep(0.35, -0.65, p.y) * smoothstep(0.68, 0.04, vAge) * clamp(uLifeGlow, 0.12, 1.4);
        vec3 fireGlow = mix(uOuterColor, uMidColor, smoothstep(0.45, 0.0, vAge) * 0.65);
        vec3 col = mix(midAsh, fireGlow * 1.12, underLit * (0.72 - 0.32 * uDeathCool));
        gl_FragColor = vec4(col, alpha);
      }
    `,
			transparent: true,
			blending: THREE.NormalBlending,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const smokeMesh = new THREE.Mesh(smokeGeo, smokeMat);
		smokeMesh.name = "DragonVolcanicSmoke";
		smokeMesh.frustumCulled = false;
		smokeMesh.userData.objectEffect = true;
		smokeMesh.renderOrder = 2;
		root.add(smokeMesh);
		const groundEffectsMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uWingSlam: sharedUniforms.uWingSlam,
				uDownwashPhase: sharedUniforms.uDownwashPhase,
				uDownwashGain: sharedUniforms.uDownwashGain,
				uGlowIntensity: sharedUniforms.uGlowIntensity,
				uLifeGlow: sharedUniforms.uLifeGlow
			},
			vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uWingSlam, uDownwashPhase, uDownwashGain, uGlowIntensity, uLifeGlow;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      ${GLSL_NOISE}
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        // 1) Scorched Volcanic Ground Contact Pool & Swirling Ember Hearth (radius mapped to inner 11.6/13.2 = 0.879)
        float rPool = r / 0.879;
        vec3 poolCol = vec3(0.0);
        float poolAlpha = 0.0;
        if (rPool < 1.0) {
          vec2 pp = p / 0.879;
          float n1 = fbm2(pp * 3.4 + vec2(uVfxTime * 0.18, -uVfxTime * 0.24));
          float n2 = fbm2(pp * 6.8 - vec2(uVfxTime * 0.32, uVfxTime * 0.22));
          float shadow = exp(-rPool * rPool * 3.8) * 0.54;
          float hearthRing = exp(-rPool * rPool * 2.6) * smoothstep(0.32, 0.78, n1 * 0.65 + n2 * 0.35);
          float glowBoost = (0.34 + 0.24 * uWingSlam) * (0.55 + 0.45 * min(1.5, uGlowIntensity)) * clamp(uLifeGlow, 0.08, 1.5);
          float edgeZero = smoothstep(1.0, 0.66, rPool);
          vec3 darkScorch = mix(uInkColor * 0.72, vec3(0.06, 0.05, 0.09), 0.5);
          vec3 warmBounce = mix(uOuterColor * 0.85, uMidColor, smoothstep(0.25, 0.78, n2));
          poolCol = mix(darkScorch, warmBounce * 1.15, clamp(hearthRing * glowBoost * 1.85, 0.0, 1.0));
          poolAlpha = clamp(shadow + hearthRing * glowBoost * 0.68, 0.0, 0.78) * edgeZero;
        }

        // 2) Additive Wingbeat Downwash Heat Shock-Rings composited mathematically identically via premultiplied alpha!
        vec3 addRgb = vec3(0.0);
        if (uDownwashGain > 0.015) {
          float ang = atan(p.y, p.x);
          float ph1 = fract(uDownwashPhase);
          float ph2 = fract(uDownwashPhase + 0.52);
          float rad1 = mix(0.22, 0.94, pow(max(0.0001, ph1), 0.72));
          float rad2 = mix(0.20, 0.90, pow(max(0.0001, ph2), 0.78));
          float streaks = fbm2(vec2(ang * 5.0 + uVfxTime * 0.45, r * 7.5 - uVfxTime * 2.8));
          float jagged = (streaks - 0.48) * 0.14;
          float ring1 = exp(-pow((r - rad1 + jagged) * 14.5, 2.0)) * sin(ph1 * 3.14159265) * (1.0 - ph1 * 0.55);
          float ring2 = exp(-pow((r - rad2 - jagged * 0.8) * 11.5, 2.0)) * sin(ph2 * 3.14159265) * (1.0 - ph2 * 0.60) * 0.58;
          float radialEdge = smoothstep(1.0, 0.80, r);
          float band = (ring1 + ring2) * (0.52 + 0.68 * streaks) * radialEdge;
          float ringAlpha = band * uDownwashGain * (0.45 + 0.35 * min(1.5, uGlowIntensity)) * clamp(uLifeGlow, 0.0, 1.4);
          if (ringAlpha > 0.008) {
            vec3 rCol = mix(uOuterColor, uMidColor, smoothstep(0.15, 0.65, band));
            rCol = mix(rCol, uCoreColor * 1.25, smoothstep(0.55, 1.0, ring1) * 0.65);
            addRgb = rCol * ringAlpha;
          }
        }

        if (poolAlpha < 0.008 && dot(addRgb, vec3(1.0)) < 0.008) discard;
        // Premultiplied output: GPU computes 1.0 * (poolCol * poolAlpha + addRgb) + (1 - poolAlpha) * bg
        gl_FragColor = vec4(poolCol * poolAlpha + addRgb, poolAlpha);
      }
    `,
			transparent: true,
			blending: THREE.CustomBlending,
			blendSrc: THREE.OneFactor,
			blendDst: THREE.OneMinusSrcAlphaFactor,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const groundEffectsGeo = trackGeo(createOctagonalDiscGeo(13.2, true));
		const groundEffectsMesh = new THREE.Mesh(groundEffectsGeo, groundEffectsMat);
		groundEffectsMesh.name = "VolcanicGroundEffects";
		groundEffectsMesh.position.set(0, -2.66, .12);
		groundEffectsMesh.userData.objectEffect = true;
		groundEffectsMesh.renderOrder = 1;
		root.add(groundEffectsMesh);
		const EMBER_COUNT = 96;
		const emberShapePos = new Float32Array([
			0,
			1.25,
			0,
			-.28,
			.15,
			0,
			.28,
			.15,
			0,
			0,
			-1.1,
			0,
			0,
			1.25,
			0,
			0,
			.15,
			-.28,
			0,
			.15,
			.28,
			0,
			-1.1,
			0
		]);
		const emberShapeUv = new Float32Array([
			.5,
			1,
			0,
			.55,
			1,
			.55,
			.5,
			0,
			.5,
			1,
			0,
			.55,
			1,
			.55,
			.5,
			0
		]);
		const emberShapeIdx = [
			0,
			1,
			2,
			1,
			3,
			2,
			4,
			5,
			6,
			5,
			7,
			6
		];
		const emberGeo = trackGeo(new THREE.InstancedBufferGeometry());
		emberGeo.setAttribute("position", new THREE.Float32BufferAttribute(emberShapePos, 3));
		emberGeo.setAttribute("uv", new THREE.Float32BufferAttribute(emberShapeUv, 2));
		emberGeo.setIndex(emberShapeIdx);
		const detRand = (seed) => {
			const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
			return x - Math.floor(x);
		};
		const emberOriginArr = /* @__PURE__ */ new Float32Array(288);
		const emberParamsArr = /* @__PURE__ */ new Float32Array(384);
		const emberSpinArr = /* @__PURE__ */ new Float32Array(288);
		for (let i = 0; i < EMBER_COUNT; i++) {
			const r0 = detRand(i * 11 + 1);
			const r1 = detRand(i * 11 + 2);
			const r2 = detRand(i * 11 + 3);
			const r3 = detRand(i * 11 + 4);
			const r4 = detRand(i * 11 + 5);
			const r5 = detRand(i * 11 + 6);
			const r6 = detRand(i * 11 + 7);
			const r7 = detRand(i * 11 + 8);
			const r8 = detRand(i * 11 + 9);
			const zone = i % 5;
			let ox, oy, oz;
			if (zone === 0 || zone === 1) {
				ox = (zone === 0 ? 1 : -1) * (1.8 + r0 * 4.4);
				oy = .9 + r1 * 4.2;
				oz = -1.2 + r2 * 1.8;
			} else if (zone === 2) {
				ox = (r0 - .5) * 2.2;
				oy = -.8 + r1 * 1.9;
				oz = -2.2 - r2 * 4.2;
			} else if (zone === 3) {
				ox = (r0 - .5) * 2.6;
				oy = .8 + r1 * 2.4;
				oz = 0 + r2 * 2.4;
			} else {
				const ang = r0 * Math.PI * 2;
				const rad = .8 + r1 * 3.8;
				ox = Math.cos(ang) * rad;
				oy = -2.4 + r2 * 1.4;
				oz = Math.sin(ang) * rad;
			}
			emberOriginArr[i * 3 + 0] = ox;
			emberOriginArr[i * 3 + 1] = oy;
			emberOriginArr[i * 3 + 2] = oz;
			emberParamsArr[i * 4 + 0] = i / EMBER_COUNT;
			emberParamsArr[i * 4 + 1] = 1.1 + r3 * 1.4;
			emberParamsArr[i * 4 + 2] = .08 + r4 * .13;
			emberParamsArr[i * 4 + 3] = 1.8 + r5 * 2.6;
			emberSpinArr[i * 3 + 0] = (r6 - .5) * 1.8;
			emberSpinArr[i * 3 + 1] = .8 + r7 * 2.2;
			emberSpinArr[i * 3 + 2] = r8 * Math.PI * 2;
		}
		emberGeo.setAttribute("aOrigin", new THREE.InstancedBufferAttribute(emberOriginArr, 3));
		emberGeo.setAttribute("aParams", new THREE.InstancedBufferAttribute(emberParamsArr, 4));
		emberGeo.setAttribute("aSpin", new THREE.InstancedBufferAttribute(emberSpinArr, 3));
		emberGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 22);
		emberGeo.instanceCount = EMBER_COUNT;
		const emberMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uPTime: sharedUniforms.uPTime,
				uPSlip: sharedUniforms.uPSlip,
				uPEscale: sharedUniforms.uPEscale,
				uPLoopDur: sharedUniforms.uPLoopDur,
				uPIsLoop: sharedUniforms.uPIsLoop,
				uLifeGlow: sharedUniforms.uLifeGlow,
				uWingSlam: sharedUniforms.uWingSlam
			},
			vertexShader: `
      attribute vec3 aOrigin;
      attribute vec4 aParams;
      attribute vec3 aSpin;
      uniform float uVfxTime, uPSlip, uPEscale, uWingSlam;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aParams.x;
        float period = max(1.0, aParams.y);
        float age = fract(aParams.x + uVfxTime / period);
        vAge = age;

        float swirlFreq = aSpin.y;
        float swirlPh = age * period * swirlFreq + aSpin.z;
        float rise = aParams.w * (1.0 + 0.35 * uWingSlam);
        vec3 pos = vec3(
          aOrigin.x + sin(swirlPh) * 0.72 * age + aSpin.x * age * 0.65,
          aOrigin.y + rise * age,
          aOrigin.z + cos(swirlPh * 0.85) * 0.62 * age - uPSlip * 4.4 * age
        );
        // Analytical velocity vector to orient and stretch spark needle along flight direction!
        vec3 vel = vec3(
          cos(swirlPh) * 0.72 * swirlFreq * age + aSpin.x * 0.65,
          rise,
          -sin(swirlPh * 0.85) * 0.52 * swirlFreq * age - uPSlip * 4.4
        );
        vec3 upDir = normalize(vel + vec3(0.0, 0.001, 0.0));
        vec3 refVec = abs(upDir.y) > 0.94 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 rightDir = normalize(cross(refVec, upDir));
        vec3 fwdDir = cross(upDir, rightDir);

        float pulse = 0.78 + 0.35 * sin(uVfxTime * 11.0 + aParams.x * 37.0);
        float lifeEnv = sin(age * 3.14159265);
        float baseS = aParams.z * lifeEnv * pulse * uPEscale;
        float speedStretch = clamp(length(vel) * 0.55, 1.0, 3.6);
        vec3 localScaled = vec3(position.x * baseS * 0.78, position.y * baseS * speedStretch, position.z * baseS * 0.78);
        vec3 worldV = pos + rightDir * localScaled.x + upDir * localScaled.y + fwdDir * localScaled.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(worldV, 1.0);
      }
    `,
			fragmentShader: `
      uniform vec3 uCoreColor, uMidColor, uOuterColor;
      uniform float uLifeGlow;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      void main() {
        float hotHead = smoothstep(0.18, 0.92, vUv.y);
        float ageCool = smoothstep(0.95, 0.12, vAge);
        vec3 col = mix(uOuterColor, uMidColor, hotHead * 0.72 + ageCool * 0.28);
        col = mix(col, uCoreColor * 1.48, pow(max(0.0001, hotHead), 1.8) * ageCool);
        float alpha = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.86, vAge) * clamp(uLifeGlow, 0.12, 1.7);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
			transparent: true,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const emberMesh = trackInst(new THREE.Mesh(emberGeo, emberMat));
		emberMesh.name = "DragonLuminousEmberStreaks";
		emberMesh.frustumCulled = false;
		emberMesh.userData.objectEffect = true;
		emberMesh.renderOrder = 4;
		root.add(emberMesh);
		const CINDER_COUNT = 40;
		const cinderPos = new Float32Array([
			0,
			0,
			0,
			1.22,
			.22,
			0,
			.28,
			.64,
			0,
			-.96,
			.34,
			0,
			-.54,
			-.46,
			0,
			.42,
			-.52,
			0
		]);
		const cinderUv = new Float32Array([
			.5,
			.5,
			1,
			.62,
			.62,
			.92,
			.04,
			.72,
			.22,
			.14,
			.72,
			.1
		]);
		const cinderIdx = [
			0,
			1,
			2,
			0,
			2,
			3,
			0,
			3,
			4,
			0,
			4,
			5,
			0,
			5,
			1
		];
		const cinderGeo = trackGeo(new THREE.InstancedBufferGeometry());
		cinderGeo.setAttribute("position", new THREE.Float32BufferAttribute(cinderPos, 3));
		cinderGeo.setAttribute("uv", new THREE.Float32BufferAttribute(cinderUv, 2));
		cinderGeo.setIndex(cinderIdx);
		const cinderOriginArr = /* @__PURE__ */ new Float32Array(120);
		const cinderParamsArr = /* @__PURE__ */ new Float32Array(160);
		const cinderSpinArr = /* @__PURE__ */ new Float32Array(120);
		for (let i = 0; i < CINDER_COUNT; i++) {
			const c0 = detRand(2e3 + i * 13 + 1);
			const c1 = detRand(2e3 + i * 13 + 2);
			const c2 = detRand(2e3 + i * 13 + 3);
			const c3 = detRand(2e3 + i * 13 + 4);
			const c4 = detRand(2e3 + i * 13 + 5);
			const c5 = detRand(2e3 + i * 13 + 6);
			const c6 = detRand(2e3 + i * 13 + 7);
			const c7 = detRand(2e3 + i * 13 + 8);
			const c8 = detRand(2e3 + i * 13 + 9);
			const ang = c0 * Math.PI * 2;
			const rad = 1.4 + c1 * 4.4;
			cinderOriginArr[i * 3 + 0] = Math.cos(ang) * rad;
			cinderOriginArr[i * 3 + 1] = -1.6 + c2 * 4.8;
			cinderOriginArr[i * 3 + 2] = Math.sin(ang) * rad - .5;
			cinderParamsArr[i * 4 + 0] = i / CINDER_COUNT;
			cinderParamsArr[i * 4 + 1] = 1.8 + c3 * 1.4;
			cinderParamsArr[i * 4 + 2] = .075 + c4 * .095;
			cinderParamsArr[i * 4 + 3] = 1 + c5 * 1.6;
			cinderSpinArr[i * 3 + 0] = (c6 - .5) * 5.2;
			cinderSpinArr[i * 3 + 1] = (c7 - .5) * 5.2;
			cinderSpinArr[i * 3 + 2] = (c8 - .5) * 5.2;
		}
		cinderGeo.setAttribute("aOrigin", new THREE.InstancedBufferAttribute(cinderOriginArr, 3));
		cinderGeo.setAttribute("aParams", new THREE.InstancedBufferAttribute(cinderParamsArr, 4));
		cinderGeo.setAttribute("aSpin", new THREE.InstancedBufferAttribute(cinderSpinArr, 3));
		cinderGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 22);
		cinderGeo.instanceCount = CINDER_COUNT;
		const cinderMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uInkColor: sharedUniforms.uInkColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uMidColor: sharedUniforms.uMidColor,
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uPTime: sharedUniforms.uPTime,
				uPSlip: sharedUniforms.uPSlip,
				uPEscale: sharedUniforms.uPEscale,
				uPLoopDur: sharedUniforms.uPLoopDur,
				uPIsLoop: sharedUniforms.uPIsLoop,
				uLifeGlow: sharedUniforms.uLifeGlow
			},
			vertexShader: `
      attribute vec3 aOrigin;
      attribute vec4 aParams;
      attribute vec3 aSpin;
      uniform float uVfxTime, uPSlip, uPEscale;
      varying vec2 vUv;
      varying float vAge;
      ${GLSL_EULER_ROT}
      void main() {
        vUv = uv;
        float period = max(1.5, aParams.y);
        float age = fract(aParams.x + uVfxTime / period);
        vAge = age;

        float swirl = age * period * 1.35 + aParams.x * 16.0;
        vec3 pos = vec3(
          aOrigin.x + sin(swirl) * 0.95 * age,
          aOrigin.y + aParams.w * age,
          aOrigin.z + cos(swirl) * 0.85 * age - uPSlip * 3.8 * age
        );
        float s = aParams.z * sin(age * 3.14159265) * uPEscale;
        vec3 v = (eulerXYZ(aSpin * age * period) * (position * s)) + pos;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.0);
      }
    `,
			fragmentShader: `
      uniform vec3 uInkColor, uOuterColor, uMidColor;
      uniform float uLifeGlow;
      varying vec2 vUv;
      varying float vAge;
      void main() {
        // Organic directional smoldering cinder: one glowing ember tip tapering into charred dark volcanic flake!
        float tipBurn = smoothstep(0.28, 0.95, vUv.x * 0.75 + vUv.y * 0.35) * smoothstep(1.0, 0.10, vAge) * clamp(uLifeGlow, 0.12, 1.4);
        vec3 charCol = mix(uInkColor * 1.15, vec3(0.20, 0.16, 0.24), 0.52);
        vec3 emberTip = mix(uOuterColor * 1.25, uMidColor * 1.35, smoothstep(0.55, 0.96, vUv.x));
        vec3 col = mix(charCol, emberTip, tipBurn);
        float alpha = smoothstep(1.0, 0.58, vAge) * 0.88;
        gl_FragColor = vec4(col, alpha);
      }
    `,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const cinderMesh = trackInst(new THREE.Mesh(cinderGeo, cinderMat));
		cinderMesh.name = "DragonBurningCinders";
		cinderMesh.frustumCulled = false;
		cinderMesh.userData.objectEffect = true;
		cinderMesh.renderOrder = 3;
		root.add(cinderMesh);
		const fireballSocket = new THREE.Object3D();
		fireballSocket.name = "Socket_FireballSpawn";
		fireballSocket.position.set(0, -.18, .9);
		headGroup.add(fireballSocket);
		const deathImpactGroup = new THREE.Group();
		deathImpactGroup.name = "DeathGroundImpactVFX";
		deathImpactGroup.position.set(0, -2.65, .2);
		deathImpactGroup.visible = false;
		root.add(deathImpactGroup);
		const deathCraterMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uDeathImpact: sharedUniforms.uDeathImpact,
				uDeathCool: sharedUniforms.uDeathCool,
				uDeathFade: sharedUniforms.uDeathFade
			},
			vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uDeathImpact, uDeathCool, uDeathFade;
      uniform vec3 uCoreColor, uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      ${GLSL_NOISE}
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // Jagged radial earthquake/lava fissure branches + broken basalt crust rings
        float warp = fbm(p * 3.8 + vec2(1.4, -2.1));
        float radialSpokes = abs(sin(ang * 5.0 + warp * 3.6)) * abs(sin(ang * 3.0 - warp * 2.4 + 0.9));
        float crackLine = 1.0 - smoothstep(0.015, 0.145, radialSpokes);
        float subCrack = 1.0 - smoothstep(0.02, 0.11, abs(fbm2(p * 7.5 + warp * 1.4) - 0.5));
        float impactReach = smoothstep(0.0, 0.25, uDeathImpact);
        float maxRad = mix(0.28, 0.94, impactReach);
        float radMask = smoothstep(maxRad, maxRad * 0.22, r);

        float scorch = smoothstep(maxRad * 1.05, 0.12, r) * (0.62 + 0.38 * warp);
        float lavaMask = clamp((crackLine * 0.95 + subCrack * 0.55 + exp(-r * r * 6.5) * 0.72) * radMask, 0.0, 1.0);

        float cool = clamp(uDeathCool, 0.0, 1.0);
        float heat = mix(1.48, 0.34, cool) * (0.90 + 0.12 * sin(uVfxTime * 3.5 + warp * 6.0));
        // Narrow cracks as lava cools into dark charred volcanic crust with smoldering ember filaments!
        float cooledLava = smoothstep(mix(0.10, 0.42, cool), mix(0.56, 0.86, cool), lavaMask);

        vec3 scorchCol = mix(uInkColor * 0.85, vec3(0.10, 0.08, 0.13), 0.55);
        vec3 cooledChar = mix(scorchCol, uOuterColor * 0.55, 0.48);
        vec3 lavaCol = mix(cooledChar, uOuterColor * 1.08, smoothstep(0.15, 0.58, lavaMask * heat));
        lavaCol = mix(lavaCol, uMidColor * 1.28, smoothstep(0.42, 0.82, lavaMask * heat));
        lavaCol = mix(lavaCol, uCoreColor * 1.55, smoothstep(0.70, 1.08, lavaMask * heat) * (1.0 - cool * 0.72));

        vec3 col = mix(scorchCol, lavaCol, cooledLava);
        float alpha = clamp(scorch * 0.76 + cooledLava * 0.90, 0.0, 0.94) * smoothstep(1.0, 0.82, r) * smoothstep(0.01, 0.12, uDeathImpact) * clamp(uDeathFade, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const deathCraterGeo = trackGeo(createOctagonalDiscGeo(11.4, true));
		const deathCraterMesh = new THREE.Mesh(deathCraterGeo, deathCraterMat);
		deathCraterMesh.position.y = .02;
		deathCraterMesh.userData.objectEffect = true;
		deathCraterMesh.renderOrder = 2;
		deathImpactGroup.add(deathCraterMesh);
		const deathShockGeo = trackGeo(new THREE.CylinderGeometry(.95, 1.62, 1.18, 32, 3, true));
		deathShockGeo.translate(0, .52, 0);
		const deathShockMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uTime: sharedUniforms.uTime,
				uVfxTime: sharedUniforms.uVfxTime,
				uNoiseTex: sharedUniforms.uNoiseTex,
				uCoreColor: sharedUniforms.uCoreColor,
				uMidColor: sharedUniforms.uMidColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uInkColor: sharedUniforms.uInkColor,
				uDeathImpact: sharedUniforms.uDeathImpact,
				uDeathFade: sharedUniforms.uDeathFade
			},
			vertexShader: `
      uniform float uDeathImpact;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        float wave = clamp(uDeathImpact * 1.45, 0.0, 1.0);
        vWave = wave;
        float ang = uv.x * 6.2831853;
        float billow = 1.0 + 0.16 * sin(ang * 7.0 + 1.2) + 0.11 * cos(ang * 13.0 - 0.6);
        float rad = mix(1.05, 5.45, pow(max(0.0001, wave), 0.58)) * (1.0 + (billow - 1.0) * 0.55 * uv.y);
        float h = mix(1.38, 0.64, wave) * billow;
        vec3 p = vec3(position.x * rad, position.y * h, position.z * rad);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
			fragmentShader: `
      uniform float uVfxTime, uDeathImpact, uDeathFade;
      uniform vec3 uMidColor, uOuterColor, uInkColor;
      varying vec2 vUv;
      varying float vWave;
      ${GLSL_NOISE}
      void main() {
        float n1 = fbm(vec2(vUv.x * 10.0, vUv.y * 3.8 - uVfxTime * 1.4));
        float n2 = fbm2(vec2(vUv.x * 22.0 + 3.1, vUv.y * 6.5 - uVfxTime * 2.2));
        float cloud = n1 * 0.65 + n2 * 0.35;
        float raggedTop = smoothstep(0.95, 0.24, vUv.y + (0.52 - cloud) * 0.62);
        float baseSoft = smoothstep(0.0, 0.20, vUv.y);
        float life = smoothstep(0.0, 0.08, vWave) * smoothstep(1.0, 0.24, vWave);
        float alpha = raggedTop * baseSoft * life * smoothstep(0.24, 0.72, cloud) * 0.82 * clamp(uDeathFade, 0.0, 1.0);
        if (alpha < 0.015) discard;
        // Billowing dark-plum painterly volcanic ash cloud with burning lava underglow!
        vec3 ashDark = mix(uInkColor * 1.15, vec3(0.16, 0.12, 0.20), 0.55);
        vec3 ashMid = mix(ashDark, vec3(0.32, 0.25, 0.34), smoothstep(0.35, 0.80, n1));
        float underFire = smoothstep(0.56, 0.04, vUv.y) * (1.0 - vWave * 0.52) * (0.55 + 0.45 * n2);
        vec3 col = mix(ashMid, mix(uOuterColor, uMidColor, 0.42) * 1.18, underFire * 0.76);
        gl_FragColor = vec4(col, alpha);
      }
    `,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		const deathShockRingMesh = new THREE.Mesh(deathShockGeo, deathShockMat);
		deathShockRingMesh.userData.objectEffect = true;
		deathShockRingMesh.renderOrder = 4;
		deathImpactGroup.add(deathShockRingMesh);
		const DEBRIS_COUNT = 36;
		const debrisBaseGeo = new THREE.DodecahedronGeometry(.19, 0);
		const dPos = debrisBaseGeo.attributes.position;
		for (let i = 0; i < dPos.count; i++) {
			const vx = dPos.getX(i), vy = dPos.getY(i), vz = dPos.getZ(i);
			const crag = .72 + detRand(Math.round(vx * 53) * 17 + Math.round(vy * 37) * 31 + Math.round(vz * 41) * 13) * .62;
			dPos.setXYZ(i, vx * 1.38 * crag, vy * .68 * crag, vz * 1.08 * crag);
		}
		debrisBaseGeo.computeVertexNormals();
		const debrisGeo = trackGeo(new THREE.InstancedBufferGeometry());
		debrisGeo.index = debrisBaseGeo.index;
		debrisGeo.attributes.position = debrisBaseGeo.attributes.position;
		debrisGeo.attributes.normal = debrisBaseGeo.attributes.normal;
		debrisBaseGeo.dispose();
		const debrisVelArr = /* @__PURE__ */ new Float32Array(144);
		const debrisSpinArr = /* @__PURE__ */ new Float32Array(144);
		for (let i = 0; i < DEBRIS_COUNT; i++) {
			const ang = i / DEBRIS_COUNT * Math.PI * 2 + (i * 37 % 11 - 5) * .06;
			const spd = 2.6 + i * 53 % 100 / 100 * 4.4;
			const up = 4.2 + i * 29 % 100 / 100 * 4.8;
			debrisVelArr[i * 4 + 0] = Math.cos(ang) * spd;
			debrisVelArr[i * 4 + 1] = up;
			debrisVelArr[i * 4 + 2] = Math.sin(ang) * spd;
			debrisVelArr[i * 4 + 3] = .55 + i * 71 % 100 / 100 * 1.15;
			debrisSpinArr[i * 4 + 0] = (i * 19 % 10 - 5) * 1.8;
			debrisSpinArr[i * 4 + 1] = (i * 43 % 10 - 5) * 1.8;
			debrisSpinArr[i * 4 + 2] = (i * 67 % 10 - 5) * 1.8;
			debrisSpinArr[i * 4 + 3] = i % 7 / 7;
		}
		debrisGeo.setAttribute("aVel", new THREE.InstancedBufferAttribute(debrisVelArr, 4));
		debrisGeo.setAttribute("aSpin", new THREE.InstancedBufferAttribute(debrisSpinArr, 4));
		debrisGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 12);
		debrisGeo.instanceCount = DEBRIS_COUNT;
		const deathDebrisMat = trackMat(new THREE.ShaderMaterial({
			uniforms: {
				uArmorColor: sharedUniforms.uArmorColor,
				uOuterColor: sharedUniforms.uOuterColor,
				uMidColor: sharedUniforms.uMidColor,
				uInkColor: sharedUniforms.uInkColor,
				uDeathImpact: sharedUniforms.uDeathImpact,
				uDeathCool: sharedUniforms.uDeathCool,
				uDeathFade: sharedUniforms.uDeathFade
			},
			vertexShader: `
      attribute vec4 aVel;
      attribute vec4 aSpin;
      uniform float uDeathImpact, uDeathFade;
      varying vec3 vNormalV;
      varying float vHeat;
      ${GLSL_EULER_ROT}
      void main() {
        float t = uDeathImpact * 1.85;
        float g = 14.5;
        float y = aVel.y * t - 0.5 * g * t * t;
        // Ground bounce!
        float tLand = (2.0 * aVel.y) / g;
        float drag = 1.0;
        if (t > tLand) {
          float tb = t - tLand;
          float vy2 = aVel.y * 0.34;
          y = max(0.08, vy2 * tb - 0.5 * g * tb * tb);
          drag = 0.72;
        }
        vec3 origin = normalize(vec3(aVel.x, 0.0, aVel.z)) * (0.9 + aSpin.w * 0.8);
        vec3 pos = origin + vec3(aVel.x * t * drag, max(0.08, y), aVel.z * t * drag);
        float fade = smoothstep(0.0, 0.04, uDeathImpact) * smoothstep(1.0, 0.80, uDeathImpact);
        float sc = aVel.w * fade * clamp(uDeathFade, 0.0, 1.0);
        mat3 rotM = eulerXYZ(aSpin.xyz * min(t, tLand + 0.35));
        vec3 localP = rotM * (position * sc);
        vNormalV = normalize(normalMatrix * (rotM * normal));
        vHeat = (1.0 - smoothstep(0.0, 0.85, uDeathImpact)) * (0.55 + 0.45 * aSpin.w);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos + localP, 1.0);
      }
    `,
			fragmentShader: `
      uniform vec3 uArmorColor, uOuterColor, uMidColor, uInkColor;
      uniform float uDeathCool;
      varying vec3 vNormalV;
      varying float vHeat;
      void main() {
        vec3 n = normalize(vNormalV);
        float ndl = dot(n, normalize(vec3(0.4, 0.8, 0.45)));
        vec3 stone = mix(uInkColor * 1.1, uArmorColor * 1.35 + vec3(0.08, 0.10, 0.16), smoothstep(-0.2, 0.7, ndl));
        float underGlow = max(0.0, -n.y) * vHeat * (1.0 - uDeathCool * 0.55);
        stone += mix(uOuterColor, uMidColor, 0.4) * underGlow * 1.45;
        gl_FragColor = vec4(stone, 1.0);
      }
    `
		}));
		const deathDebrisMesh = trackInst(new THREE.Mesh(debrisGeo, deathDebrisMat));
		deathDebrisMesh.frustumCulled = false;
		deathDebrisMesh.userData.objectEffect = true;
		deathDebrisMesh.renderOrder = 3;
		deathImpactGroup.add(deathDebrisMesh);
		const ANIM_CLIPS = {
			hover_idle: {
				name: "hover_idle",
				duration: 2.4,
				loop: true
			},
			hover_to_fly: {
				name: "hover_to_fly",
				duration: 1.5,
				loop: false
			},
			fly_forward: {
				name: "fly_forward",
				duration: 1.8,
				loop: true
			},
			fly_to_hover: {
				name: "fly_to_hover",
				duration: 1.5,
				loop: false
			},
			cast_fireball: {
				name: "cast_fireball",
				duration: 2.4,
				loop: false
			},
			death: {
				name: "death",
				duration: 4.6,
				loop: false
			},
			demo_sequence: {
				name: "demo_sequence",
				duration: 20.2,
				loop: true
			}
		};
		const ANIM_EVENTS = {
			cast_fireball: [
				{
					time: .18,
					name: "fireball_charge_start"
				},
				{
					time: .96,
					name: "fireball_release"
				},
				{
					time: 1.75,
					name: "fireball_recover"
				}
			],
			death: [
				{
					time: .15,
					name: "death_roar"
				},
				{
					time: 2.02,
					name: "death_ground_impact"
				},
				{
					time: 3.6,
					name: "death_settled"
				}
			]
		};
		let currentAnimation = "hover_idle";
		const eventListeners = /* @__PURE__ */ new Set();
		const firedEvents = /* @__PURE__ */ new Set();
		let lastEventTime = -1;
		const TAU = Math.PI * 2;
		const smoothstep01 = (t) => {
			const x = Math.max(0, Math.min(1, t));
			return x * x * (3 - 2 * x);
		};
		const smootherstep01 = (t) => {
			const x = Math.max(0, Math.min(1, t));
			return x * x * x * (x * (x * 6 - 15) + 10);
		};
		const bellC1 = (t) => {
			if (t <= 0 || t >= 1) return 0;
			return .5 - .5 * Math.cos(t * TAU);
		};
		const hermitePhase = (u, s0, s1) => {
			const x = Math.max(0, Math.min(1, u));
			const x2 = x * x;
			return ((s0 + s1 - 2) * x + (3 - 2 * s0 - s1)) * x2 + s0 * x;
		};
		const lerp = THREE.MathUtils.lerp;
		const lerpPhase01 = (a, b, t) => {
			return ((a + (((b - a + .5) % 1 + 1) % 1 - .5) * t) % 1 + 1) % 1;
		};
		function makePoseBuf() {
			return {
				bodyY: 0,
				bodyZ: 0,
				torsoPitch: 0,
				torsoYaw: 0,
				torsoRoll: 0,
				neckPitch: 0,
				neckYaw: 0,
				neckRoll: 0,
				headPitch: .18,
				headYaw: 0,
				headRoll: 0,
				jawAngle: .36,
				wingRootZL: 0,
				wingRootZR: 0,
				wingRootYL: 0,
				wingRootYR: 0,
				wingRootXL: 0,
				wingRootXR: 0,
				outerZL: 0,
				outerZR: 0,
				outerYL: 0,
				outerYR: 0,
				outerXL: 0,
				outerXR: 0,
				legXL: 0,
				legXR: 0,
				legYL: 0,
				legYR: 0,
				legZL: 0,
				legZR: 0,
				tailPitchBase: 0,
				tailPitchCos: .14,
				tailPitchSin: 0,
				tailYawCos: .22,
				tailYawSin: 0,
				tailFlaccid: 0,
				deathGroundLock: 0,
				lifeGlow: 1,
				wingSlam: 0,
				downwashPhase: 0,
				downwashGain: 1,
				deathImpact: 0,
				deathCool: 0,
				deathFade: 0,
				particleSlip: 0,
				emberScale: 1
			};
		}
		const _poseA = makePoseBuf();
		const _poseB = makePoseBuf();
		const _poseDeathStart = makePoseBuf();
		const _poseOut = makePoseBuf();
		const _poseFadeFrom = makePoseBuf();
		const _poseFadeTarget = makePoseBuf();
		const _poseFadeOut = makePoseBuf();
		const _lastAppliedPose = makePoseBuf();
		let _hasLastPose = false;
		let _fadeActive = false;
		let _fadeNeedsAnchor = false;
		let _fadeStartVfxTime = 0;
		let _fadeDuration = 0;
		function setTailWave(out, pitchBase, pitchAmp, yawAmp, phase) {
			const c = Math.cos(phase);
			const s = Math.sin(phase);
			out.tailPitchBase = pitchBase;
			out.tailPitchCos = pitchAmp * c;
			out.tailPitchSin = pitchAmp * s;
			out.tailYawCos = yawAmp * c;
			out.tailYawSin = yawAmp * s;
		}
		function copyPose(src, dst) {
			dst.bodyY = src.bodyY;
			dst.bodyZ = src.bodyZ;
			dst.torsoPitch = src.torsoPitch;
			dst.torsoYaw = src.torsoYaw;
			dst.torsoRoll = src.torsoRoll;
			dst.neckPitch = src.neckPitch;
			dst.neckYaw = src.neckYaw;
			dst.neckRoll = src.neckRoll;
			dst.headPitch = src.headPitch;
			dst.headYaw = src.headYaw;
			dst.headRoll = src.headRoll;
			dst.jawAngle = src.jawAngle;
			dst.wingRootZL = src.wingRootZL;
			dst.wingRootZR = src.wingRootZR;
			dst.wingRootYL = src.wingRootYL;
			dst.wingRootYR = src.wingRootYR;
			dst.wingRootXL = src.wingRootXL;
			dst.wingRootXR = src.wingRootXR;
			dst.outerZL = src.outerZL;
			dst.outerZR = src.outerZR;
			dst.outerYL = src.outerYL;
			dst.outerYR = src.outerYR;
			dst.outerXL = src.outerXL;
			dst.outerXR = src.outerXR;
			dst.legXL = src.legXL;
			dst.legXR = src.legXR;
			dst.legYL = src.legYL;
			dst.legYR = src.legYR;
			dst.legZL = src.legZL;
			dst.legZR = src.legZR;
			dst.tailPitchBase = src.tailPitchBase;
			dst.tailPitchCos = src.tailPitchCos;
			dst.tailPitchSin = src.tailPitchSin;
			dst.tailYawCos = src.tailYawCos;
			dst.tailYawSin = src.tailYawSin;
			dst.tailFlaccid = src.tailFlaccid;
			dst.deathGroundLock = src.deathGroundLock;
			dst.lifeGlow = src.lifeGlow;
			dst.wingSlam = src.wingSlam;
			dst.downwashPhase = src.downwashPhase;
			dst.downwashGain = src.downwashGain;
			dst.deathImpact = src.deathImpact;
			dst.deathCool = src.deathCool;
			dst.deathFade = src.deathFade;
			dst.particleSlip = src.particleSlip;
			dst.emberScale = src.emberScale;
			return dst;
		}
		function poseDistance(a, b) {
			return Math.abs(a.bodyY - b.bodyY) + Math.abs(a.bodyZ - b.bodyZ) + Math.abs(a.torsoPitch - b.torsoPitch) + Math.abs(a.torsoRoll - b.torsoRoll) + Math.abs(a.neckPitch - b.neckPitch) + Math.abs(a.headPitch - b.headPitch) + Math.abs(a.jawAngle - b.jawAngle) + Math.abs(a.wingRootZL - b.wingRootZL) + Math.abs(a.wingRootZR - b.wingRootZR) + Math.abs(a.outerZL - b.outerZL) + Math.abs(a.outerZR - b.outerZR) + Math.abs(a.legXL - b.legXL) + Math.abs(a.legZL - b.legZL) + Math.abs(a.deathFade - b.deathFade) * 2 + Math.abs(a.deathGroundLock - b.deathGroundLock) * 2;
		}
		function setSymLimbs(out, wrZ, wrY, wrX, oZ, oY, oX, lX, lZ) {
			out.wingRootZL = out.wingRootZR = wrZ;
			out.wingRootYL = out.wingRootYR = wrY;
			out.wingRootXL = out.wingRootXR = wrX;
			out.outerZL = out.outerZR = oZ;
			out.outerYL = out.outerYR = oY;
			out.outerXL = out.outerXR = oX;
			out.legXL = out.legXR = lX;
			out.legYL = out.legYR = 0;
			out.legZL = out.legZR = lZ;
		}
		function blendPosesInto(a, b, w, out) {
			const t = Math.max(0, Math.min(1, w));
			out.bodyY = lerp(a.bodyY, b.bodyY, t);
			out.bodyZ = lerp(a.bodyZ, b.bodyZ, t);
			out.torsoPitch = lerp(a.torsoPitch, b.torsoPitch, t);
			out.torsoYaw = lerp(a.torsoYaw, b.torsoYaw, t);
			out.torsoRoll = lerp(a.torsoRoll, b.torsoRoll, t);
			out.neckPitch = lerp(a.neckPitch, b.neckPitch, t);
			out.neckYaw = lerp(a.neckYaw, b.neckYaw, t);
			out.neckRoll = lerp(a.neckRoll, b.neckRoll, t);
			out.headPitch = lerp(a.headPitch, b.headPitch, t);
			out.headYaw = lerp(a.headYaw, b.headYaw, t);
			out.headRoll = lerp(a.headRoll, b.headRoll, t);
			out.jawAngle = lerp(a.jawAngle, b.jawAngle, t);
			out.wingRootZL = lerp(a.wingRootZL, b.wingRootZL, t);
			out.wingRootZR = lerp(a.wingRootZR, b.wingRootZR, t);
			out.wingRootYL = lerp(a.wingRootYL, b.wingRootYL, t);
			out.wingRootYR = lerp(a.wingRootYR, b.wingRootYR, t);
			out.wingRootXL = lerp(a.wingRootXL, b.wingRootXL, t);
			out.wingRootXR = lerp(a.wingRootXR, b.wingRootXR, t);
			out.outerZL = lerp(a.outerZL, b.outerZL, t);
			out.outerZR = lerp(a.outerZR, b.outerZR, t);
			out.outerYL = lerp(a.outerYL, b.outerYL, t);
			out.outerYR = lerp(a.outerYR, b.outerYR, t);
			out.outerXL = lerp(a.outerXL, b.outerXL, t);
			out.outerXR = lerp(a.outerXR, b.outerXR, t);
			out.legXL = lerp(a.legXL, b.legXL, t);
			out.legXR = lerp(a.legXR, b.legXR, t);
			out.legYL = lerp(a.legYL, b.legYL, t);
			out.legYR = lerp(a.legYR, b.legYR, t);
			out.legZL = lerp(a.legZL, b.legZL, t);
			out.legZR = lerp(a.legZR, b.legZR, t);
			out.tailPitchBase = lerp(a.tailPitchBase, b.tailPitchBase, t);
			out.tailPitchCos = lerp(a.tailPitchCos, b.tailPitchCos, t);
			out.tailPitchSin = lerp(a.tailPitchSin, b.tailPitchSin, t);
			out.tailYawCos = lerp(a.tailYawCos, b.tailYawCos, t);
			out.tailYawSin = lerp(a.tailYawSin, b.tailYawSin, t);
			out.tailFlaccid = lerp(a.tailFlaccid, b.tailFlaccid, t);
			out.deathGroundLock = lerp(a.deathGroundLock, b.deathGroundLock, t);
			out.lifeGlow = lerp(a.lifeGlow, b.lifeGlow, t);
			out.wingSlam = lerp(a.wingSlam, b.wingSlam, t);
			const dwDiff = Math.abs(((b.downwashPhase - a.downwashPhase + .5) % 1 + 1) % 1 - .5);
			if (a.downwashGain <= .005) {
				out.downwashPhase = b.downwashPhase;
				out.downwashGain = lerp(a.downwashGain, b.downwashGain, t);
			} else if (b.downwashGain <= .005) {
				out.downwashPhase = a.downwashPhase;
				out.downwashGain = lerp(a.downwashGain, b.downwashGain, t);
			} else if (dwDiff < .08) {
				out.downwashPhase = lerpPhase01(a.downwashPhase, b.downwashPhase, t);
				out.downwashGain = lerp(a.downwashGain, b.downwashGain, t);
			} else if (t < .5) {
				out.downwashPhase = a.downwashPhase;
				out.downwashGain = a.downwashGain * (1 - smootherstep01(t * 2));
			} else {
				out.downwashPhase = b.downwashPhase;
				out.downwashGain = b.downwashGain * smootherstep01((t - .5) * 2);
			}
			if (a.deathFade > .001 && b.deathFade <= .001) {
				out.deathImpact = a.deathImpact;
				out.deathCool = a.deathCool;
			} else {
				out.deathImpact = lerp(a.deathImpact, b.deathImpact, t);
				out.deathCool = lerp(a.deathCool, b.deathCool, t);
			}
			out.deathFade = lerp(a.deathFade, b.deathFade, t);
			out.particleSlip = lerp(a.particleSlip, b.particleSlip, t);
			out.emberScale = lerp(a.emberScale, b.emberScale, t);
			return out;
		}
		function sampleHoverIdle(pNorm, out) {
			const amp = params.wingAmplitude;
			const ph = pNorm * TAU;
			const wingBeat = Math.sin(ph) + .16 * Math.sin(ph * 2 - .55);
			const wingVelDown = Math.max(0, -Math.cos(ph));
			const wingVelSmooth = Math.pow(wingVelDown, 1.45);
			out.bodyY = Math.sin(ph - .85) * .36 * amp;
			out.bodyZ = Math.cos(ph - .65) * .12 * amp;
			out.torsoPitch = -.08 + Math.sin(ph - .42) * .06 * amp;
			out.torsoYaw = Math.sin(ph) * .04;
			out.torsoRoll = Math.sin(ph) * .025;
			out.neckPitch = .02 - Math.sin(ph - .8) * .06 * amp;
			out.neckYaw = Math.sin(ph) * .06;
			out.neckRoll = 0;
			out.headPitch = .18 + Math.sin(ph - .9) * .05;
			out.headYaw = Math.sin(ph) * .07;
			out.headRoll = 0;
			out.jawAngle = .3 + (Math.sin(ph - .4) * .5 + .5) * .14;
			setSymLimbs(out, .08 + wingBeat * .46 * amp, .08 + Math.cos(ph - .3) * .14 * amp, -.06 + Math.cos(ph) * .12 * amp, -.02 + Math.sin(ph - .78) * .44 * amp, .04 + Math.cos(ph - .75) * .12 * amp, 0, -.14 + Math.sin(ph - .9) * .16 * amp, .05);
			setTailWave(out, -.05, .13, .2, ph);
			out.tailFlaccid = 0;
			out.deathGroundLock = 0;
			out.lifeGlow = 1 + wingVelSmooth * .14;
			out.wingSlam = wingVelSmooth * amp;
			out.downwashPhase = (pNorm + .68) % 1;
			out.downwashGain = .95 * amp;
			out.deathImpact = 0;
			out.deathCool = 0;
			out.deathFade = 0;
			out.particleSlip = .08;
			out.emberScale = 1;
			return out;
		}
		function sampleFlyForward(pNorm, out) {
			const amp = params.wingAmplitude;
			const ph = pNorm * TAU;
			const beat = Math.sin(ph) - .22 * Math.sin(ph * 2);
			const wingVelDown = Math.max(0, -Math.cos(ph));
			const wingVelSmooth = Math.pow(wingVelDown, 1.35);
			out.bodyY = .32 + Math.sin(ph - .95) * .32 * amp;
			out.bodyZ = .36 + Math.cos(ph - .35) * .22 * amp;
			out.torsoPitch = .24 + Math.sin(ph - .5) * .06 * amp;
			out.torsoYaw = 0;
			out.torsoRoll = Math.sin(ph) * .035;
			out.neckPitch = -.18 - Math.sin(ph - .7) * .05 * amp;
			out.neckYaw = 0;
			out.neckRoll = 0;
			out.headPitch = .04 + Math.sin(ph - .8) * .04;
			out.headYaw = 0;
			out.headRoll = 0;
			out.jawAngle = .24 + (Math.sin(ph) * .5 + .5) * .12;
			setSymLimbs(out, .04 + beat * .56 * amp, .26 + Math.cos(ph) * .16 * amp, .04 + Math.cos(ph) * .15 * amp, -.04 + Math.sin(ph - .82) * .52 * amp, .14 + Math.cos(ph - .8) * .12 * amp, 0, .86 + Math.sin(ph - .8) * .1 * amp, -.06);
			setTailWave(out, -.12, .06, .09, ph);
			out.tailFlaccid = 0;
			out.deathGroundLock = 0;
			out.lifeGlow = 1.12 + wingVelSmooth * .18;
			out.wingSlam = .35 + Math.pow(wingVelDown, 1.2) * .85 * amp;
			out.downwashPhase = (pNorm + .68) % 1;
			out.downwashGain = .3 * amp;
			out.deathImpact = 0;
			out.deathCool = 0;
			out.deathFade = 0;
			out.particleSlip = 1.25;
			out.emberScale = 1.18;
			return out;
		}
		function sampleHoverToFly(pNorm, out) {
			const phNorm = hermitePhase(pNorm, ANIM_CLIPS.hover_to_fly.duration / ANIM_CLIPS.hover_idle.duration, ANIM_CLIPS.hover_to_fly.duration / ANIM_CLIPS.fly_forward.duration);
			const hover = sampleHoverIdle(phNorm, _poseA);
			const fly = sampleFlyForward(phNorm, _poseB);
			const blend = smootherstep01(pNorm);
			blendPosesInto(hover, fly, blend, out);
			const windup = bellC1(pNorm / .52);
			const lunge = bellC1((pNorm - .28) / .64);
			out.bodyY += windup * .34 - lunge * .14;
			out.bodyZ += -windup * .28 + lunge * .5;
			out.torsoPitch += -windup * .16 + lunge * .14;
			const wz = windup * .42 - lunge * .52;
			const oz = windup * .3 - lunge * .38;
			out.wingRootZL += wz;
			out.wingRootZR += wz;
			out.outerZL += oz;
			out.outerZR += oz;
			out.jawAngle += windup * .2 + lunge * .12;
			out.wingSlam = out.wingSlam + lunge * Math.max(0, 1.15 - out.wingSlam);
			out.particleSlip = lerp(hover.particleSlip, fly.particleSlip, blend);
			return out;
		}
		function sampleFlyToHover(pNorm, out) {
			const phNorm = hermitePhase(pNorm, ANIM_CLIPS.fly_to_hover.duration / ANIM_CLIPS.fly_forward.duration, ANIM_CLIPS.fly_to_hover.duration / ANIM_CLIPS.hover_idle.duration);
			const fly = sampleFlyForward(phNorm, _poseA);
			const hover = sampleHoverIdle(phNorm, _poseB);
			const blend = smootherstep01(pNorm);
			blendPosesInto(fly, hover, blend, out);
			const flare = bellC1(pNorm / .72);
			const settle = bellC1((pNorm - .5) / .5);
			out.bodyY += flare * .34 - settle * .14;
			out.bodyZ += -flare * .26;
			out.torsoPitch += -flare * .32;
			out.neckPitch += flare * .18;
			out.wingRootZL += flare * .2;
			out.wingRootZR += flare * .2;
			out.wingRootYL -= flare * .2;
			out.wingRootYR -= flare * .2;
			out.wingRootXL -= flare * .22;
			out.wingRootXR -= flare * .22;
			out.outerZL += flare * .24;
			out.outerZR += flare * .24;
			out.legXL -= flare * .5;
			out.legXR -= flare * .5;
			out.jawAngle += flare * .22;
			out.wingSlam = out.wingSlam + flare * Math.max(0, 1.05 - out.wingSlam);
			out.particleSlip = lerp(fly.particleSlip, hover.particleSlip, blend);
			return out;
		}
		function sampleCastFireball(pNorm, out) {
			sampleHoverIdle(pNorm, out);
			const env = smootherstep01(pNorm / .16) * (1 - smootherstep01((pNorm - .72) / .28));
			const inhale = smootherstep01(pNorm / .34) * (1 - smootherstep01((pNorm - .34) / .08));
			const spit = smootherstep01((pNorm - .35) / .06) * (1 - smootherstep01((pNorm - .44) / .24));
			const recoil = bellC1((pNorm - .44) / .3);
			const groundedY = out.bodyY * .48 + (inhale * .14 - spit * .08 + recoil * .06);
			const groundedZ = -inhale * .24 + spit * .28 - recoil * .14;
			out.bodyY = lerp(out.bodyY, groundedY, env);
			out.bodyZ = lerp(out.bodyZ, groundedZ, env);
			out.torsoPitch = lerp(out.torsoPitch, -.14, inhale * .8 * env) + (spit * .12 - recoil * .06) * env;
			out.torsoYaw = lerp(out.torsoYaw, 0, env);
			out.torsoRoll = lerp(out.torsoRoll, out.torsoRoll * .4, env);
			const castNeckPitch = -inhale * .2 + spit * .12 - recoil * .06;
			out.neckPitch = lerp(out.neckPitch, castNeckPitch, env);
			out.neckYaw = lerp(out.neckYaw, 0, env);
			out.headPitch = lerp(out.headPitch, -.14, Math.min(1, inhale * .45 + spit * 1.15) * env) - inhale * .08 * env;
			out.headYaw = lerp(out.headYaw, 0, env);
			out.jawAngle = lerp(out.jawAngle, 1.04, Math.min(1, inhale * .78 + spit * 1.15 + recoil * .38) * env);
			const wLift = (inhale * .18 - spit * .22 + recoil * .08) * env;
			const wSweep = (-inhale * .12 + spit * .16) * env;
			out.wingRootZL += wLift;
			out.wingRootZR += wLift;
			out.wingRootYL += wSweep;
			out.wingRootYR += wSweep;
			out.outerZL += wLift * .75;
			out.outerZR += wLift * .75;
			out.lifeGlow = out.lifeGlow + (inhale * .34 + spit * .4) * env;
			out.wingSlam = out.wingSlam + spit * env * Math.max(0, .85 - out.wingSlam);
			out.emberScale = out.emberScale + (inhale * .22 + spit * .38) * env;
			out.particleSlip = out.particleSlip + spit * .35 * env;
			return out;
		}
		const DT_BODY_Y = -2.92;
		const DT_GROUND_Y = -2.68;
		function sampleDeath(pNorm, out) {
			const s0 = sampleHoverIdle(0, _poseDeathStart);
			copyPose(s0, out);
			const tailPh = pNorm * TAU;
			out.downwashPhase = (s0.downwashPhase + pNorm * 1.4) % 1;
			if (pNorm < .22) {
				const u = pNorm / .22;
				const s = smootherstep01(u);
				const snap = smootherstep01(Math.min(1, u * 1.35)) + bellC1(u / .85) * .08;
				const stall = smootherstep01((u - .52) / .48);
				const tremor = Math.sin(u * Math.PI * 8) * bellC1(u) * .09;
				out.bodyY = lerp(s0.bodyY, .62, snap) - stall * .1;
				out.bodyZ = lerp(s0.bodyZ, -.52, snap);
				out.torsoPitch = lerp(s0.torsoPitch, -.44, snap) + stall * .22 + tremor;
				out.torsoYaw = lerp(s0.torsoYaw, 0, s);
				out.torsoRoll = lerp(s0.torsoRoll, .12, s) + tremor * .8;
				out.neckPitch = lerp(s0.neckPitch, -.46, snap) + stall * .18;
				out.neckYaw = lerp(s0.neckYaw, .22, s);
				out.neckRoll = 0;
				out.headPitch = lerp(s0.headPitch, -.28, snap) + stall * .15;
				out.headYaw = lerp(s0.headYaw, 0, s);
				out.headRoll = 0;
				out.jawAngle = lerp(s0.jawAngle, 1.08, smootherstep01(u * 1.25));
				out.wingRootZL = lerp(s0.wingRootZL, .64, snap) + tremor * 1.4;
				out.wingRootZR = lerp(s0.wingRootZR, .5, snap) - tremor * 1.1;
				out.wingRootYL = lerp(s0.wingRootYL, .18, s);
				out.wingRootYR = lerp(s0.wingRootYR, .26, s);
				out.wingRootXL = lerp(s0.wingRootXL, -.18, snap);
				out.wingRootXR = lerp(s0.wingRootXR, -.18, snap);
				out.outerZL = lerp(s0.outerZL, .48, snap);
				out.outerZR = lerp(s0.outerZR, .36, snap);
				out.outerYL = lerp(s0.outerYL, .04, s);
				out.outerYR = lerp(s0.outerYR, .04, s);
				out.outerXL = 0;
				out.outerXR = 0;
				out.legXL = lerp(s0.legXL, -.42, snap);
				out.legXR = lerp(s0.legXR, -.42, snap);
				out.legYL = 0;
				out.legYR = 0;
				out.legZL = lerp(s0.legZL, .14, s);
				out.legZR = lerp(s0.legZR, .14, s);
				setTailWave(out, -.05, lerp(.13, .24, s), lerp(.2, .34, s), tailPh);
				out.tailFlaccid = 0;
				out.deathGroundLock = 0;
				out.lifeGlow = lerp(s0.lifeGlow, 1, s) + bellC1(u) * .44;
				out.wingSlam = lerp(s0.wingSlam, 0, s);
				out.downwashGain = lerp(s0.downwashGain, 0, s);
				out.deathImpact = 0;
				out.deathCool = 0;
				out.deathFade = 0;
				out.particleSlip = lerp(s0.particleSlip, 0, s);
				out.emberScale = lerp(s0.emberScale, 1.22, s) + bellC1(u) * .18;
			} else if (pNorm < .44) {
				const u = (pNorm - .22) / .22;
				const grav = Math.pow(u, 2.35);
				const smooth = smootherstep01(u);
				const airDrag = Math.pow(u, 1.4);
				out.bodyY = lerp(.52, DT_BODY_Y, grav);
				out.bodyZ = lerp(-.52, .18, smooth);
				out.torsoPitch = lerp(-.22, .1, smooth);
				out.torsoYaw = 0;
				out.torsoRoll = lerp(.12, .08, smooth);
				out.neckPitch = lerp(-.28, .14, smooth);
				out.neckYaw = lerp(.22, .26, smooth);
				out.neckRoll = 0;
				out.headPitch = lerp(-.13, .04, smooth);
				out.headYaw = 0;
				out.headRoll = 0;
				out.jawAngle = lerp(1.08, .68, smooth);
				out.wingRootZL = lerp(.64, .94, airDrag);
				out.wingRootZR = lerp(.5, .86, airDrag);
				out.wingRootYL = lerp(.18, .28, smooth);
				out.wingRootYR = lerp(.26, .34, smooth);
				out.wingRootXL = out.wingRootXR = lerp(-.18, .08, smooth);
				out.outerZL = lerp(.48, .66, airDrag);
				out.outerZR = lerp(.36, .58, airDrag);
				out.outerYL = .04;
				out.outerYR = .04;
				out.outerXL = 0;
				out.outerXR = 0;
				out.legXL = lerp(-.42, .08, smooth);
				out.legXR = lerp(-.42, .1, smooth);
				out.legYL = lerp(0, -.46, smooth);
				out.legYR = lerp(0, -.52, smooth);
				out.legZL = lerp(.14, 1.38, smooth);
				out.legZR = lerp(.14, 1.44, smooth);
				setTailWave(out, lerp(-.05, -.02, smooth), lerp(.24, .01, smooth), lerp(.34, .01, smooth), tailPh);
				out.tailFlaccid = smooth * .35;
				out.deathGroundLock = smootherstep01((u - .55) / .45);
				out.lifeGlow = lerp(1, .78, smooth);
				out.wingSlam = 0;
				out.downwashGain = 0;
				out.deathImpact = 0;
				out.deathCool = 0;
				out.deathFade = smoothstep01((u - .2) / .8);
				out.particleSlip = 0;
				out.emberScale = lerp(1.22, .92, smooth);
			} else if (pNorm < .66) {
				const u = (pNorm - .44) / .22;
				const thud = Math.sin(Math.min(1, u * 4.4) * Math.PI) * Math.exp(-u * 6.5) * .085;
				const shockJolt = Math.sin(u * Math.PI * 10) * Math.exp(-u * 7.5) * (1 - smoothstep01((u - .75) / .25)) * .035;
				const smooth = smootherstep01(u);
				const impactFlash = bellC1(u / .35);
				out.bodyY = DT_BODY_Y + thud;
				out.bodyZ = lerp(.18, .28, smooth);
				out.torsoPitch = lerp(.1, .24, smooth) - thud * .45 + shockJolt;
				out.torsoYaw = 0;
				out.torsoRoll = lerp(.08, .04, smooth);
				const uHead = Math.min(1, (pNorm - .44) / .11);
				const headDrop = Math.pow(uHead, 1.85);
				const headThud = bellC1((pNorm - .55) / .06) * .045;
				out.neckPitch = lerp(.14, .64, headDrop) - headThud;
				out.neckYaw = lerp(.26, .28, smooth);
				out.neckRoll = 0;
				out.headPitch = lerp(.04, -.24, headDrop) - headThud * .5;
				out.headYaw = lerp(0, .12, headDrop);
				out.headRoll = lerp(0, .22, headDrop);
				out.jawAngle = lerp(.68, .22, smooth) + headThud * 1.2;
				const uWR = Math.max(0, Math.min(1, (pNorm - .44) / .12));
				const dropWR = Math.pow(uWR, 2.25);
				const thudWR = bellC1((pNorm - .56) / .06) * .045;
				out.wingRootZR = lerp(.86, -.68, dropWR) + thudWR;
				out.outerZR = lerp(.58, .56, dropWR) - thudWR * .5;
				out.wingRootYR = lerp(.34, .14, dropWR);
				out.wingRootXR = lerp(.08, -.18, dropWR);
				out.outerXR = lerp(0, .02, dropWR);
				out.outerYR = lerp(.04, .04, dropWR);
				const uWL = Math.max(0, Math.min(1, (pNorm - .47) / .14));
				const dropWL = Math.pow(uWL, 2.25);
				const thudWL = bellC1((pNorm - .61) / .048) * .045;
				out.wingRootZL = lerp(.94, -.7, dropWL) + thudWL;
				out.outerZL = lerp(.66, .58, dropWL) - thudWL * .5;
				out.wingRootYL = lerp(.28, .18, dropWL);
				out.wingRootXL = lerp(.08, -.18, dropWL);
				out.outerXL = lerp(0, .02, dropWL);
				out.outerYL = lerp(.04, .06, dropWL);
				out.legXL = lerp(.08, .06, smooth);
				out.legXR = lerp(.1, .08, smooth);
				out.legYL = lerp(-.46, -.54, smooth);
				out.legYR = lerp(-.52, -.6, smooth);
				out.legZL = lerp(1.38, 1.44, smooth);
				out.legZR = lerp(1.44, 1.48, smooth);
				const uTail = Math.max(0, Math.min(1, (pNorm - .46) / .14));
				const dropTail = Math.pow(uTail, 2);
				const thudTail = bellC1((pNorm - .6) / .05) * .04;
				setTailWave(out, lerp(-.02, 0, smooth), lerp(.01, 0, smooth), lerp(.01, 0, smooth), tailPh);
				out.tailFlaccid = lerp(.35, 1, dropTail) - thudTail;
				out.deathGroundLock = 1;
				out.lifeGlow = lerp(.78, .46, smooth) + impactFlash * .48;
				out.wingSlam = 0;
				out.downwashGain = 0;
				out.deathImpact = u * .44;
				out.deathCool = smooth * .34;
				out.deathFade = 1;
				out.particleSlip = 0;
				out.emberScale = lerp(.92, .48, smooth) + impactFlash * .32;
			} else {
				const u = (pNorm - .66) / .34;
				const settle = smootherstep01(u);
				const exhale = bellC1(u / .36);
				out.bodyY = DT_BODY_Y + exhale * .055;
				out.bodyZ = .28;
				out.torsoPitch = .24 - exhale * .018;
				out.torsoYaw = 0;
				out.torsoRoll = .04;
				out.neckPitch = .64 - exhale * .026;
				out.neckYaw = .28;
				out.neckRoll = 0;
				out.headPitch = -.24 + exhale * .016;
				out.headYaw = .12;
				out.headRoll = .22;
				out.jawAngle = lerp(.22, .12, settle) + exhale * .05;
				out.wingRootZR = -.68 + exhale * .018;
				out.wingRootZL = -.7 + exhale * .014;
				out.outerZR = .56 - exhale * .012;
				out.outerZL = .58 - exhale * .01;
				out.wingRootYR = .14;
				out.wingRootYL = .18;
				out.wingRootXR = -.18;
				out.wingRootXL = -.18;
				out.outerXR = .02;
				out.outerXL = .02;
				out.outerYR = .04;
				out.outerYL = .06;
				out.legXL = .06;
				out.legXR = .08;
				out.legYL = -.54;
				out.legYR = -.6;
				out.legZL = 1.44;
				out.legZR = 1.48;
				setTailWave(out, 0, 0, 0, tailPh);
				out.tailFlaccid = 1;
				out.deathGroundLock = 1;
				out.lifeGlow = lerp(.46, .16, settle);
				out.wingSlam = 0;
				out.downwashGain = 0;
				out.deathImpact = .44 + u * .56;
				out.deathCool = .34 + settle * .66;
				out.deathFade = 1;
				out.particleSlip = 0;
				out.emberScale = lerp(.48, .16, settle);
			}
			return out;
		}
		const DEMO_SEGMENTS = [
			{
				clip: "hover_idle",
				dur: 2.4
			},
			{
				clip: "hover_to_fly",
				dur: 1.5
			},
			{
				clip: "fly_forward",
				dur: 3.6
			},
			{
				clip: "fly_to_hover",
				dur: 1.5
			},
			{
				clip: "cast_fireball",
				dur: 2.4
			},
			{
				clip: "hover_idle",
				dur: 2.4
			},
			{
				clip: "death",
				dur: 4.6
			},
			{
				clip: "respawn",
				dur: 1.8
			}
		];
		function sampleDemoSequence(localTime, out) {
			let t = (localTime % ANIM_CLIPS.demo_sequence.duration + ANIM_CLIPS.demo_sequence.duration) % ANIM_CLIPS.demo_sequence.duration;
			for (let i = 0; i < DEMO_SEGMENTS.length; i++) {
				const seg = DEMO_SEGMENTS[i];
				if (t < seg.dur || i === DEMO_SEGMENTS.length - 1) {
					const segNorm = Math.min(1, t / seg.dur);
					if (seg.clip === "hover_idle") return sampleHoverIdle(segNorm, out);
					if (seg.clip === "hover_to_fly") return sampleHoverToFly(segNorm, out);
					if (seg.clip === "fly_forward") return sampleFlyForward(t / ANIM_CLIPS.fly_forward.duration % 1, out);
					if (seg.clip === "fly_to_hover") return sampleFlyToHover(segNorm, out);
					if (seg.clip === "cast_fireball") return sampleCastFireball(segNorm, out);
					if (seg.clip === "death") return sampleDeath(segNorm, out);
					return blendPosesInto(sampleDeath(1, _poseA), sampleHoverIdle(0, _poseB), smootherstep01(segNorm), out);
				}
				t -= seg.dur;
			}
			return sampleHoverIdle(0, out);
		}
		function sampleClipByName(name, localTime, pNorm, out) {
			if (name === "hover_idle") return sampleHoverIdle(pNorm, out);
			if (name === "fly_forward") return sampleFlyForward(pNorm, out);
			if (name === "hover_to_fly") return sampleHoverToFly(pNorm, out);
			if (name === "fly_to_hover") return sampleFlyToHover(pNorm, out);
			if (name === "cast_fireball") return sampleCastFireball(pNorm, out);
			if (name === "death") return sampleDeath(pNorm, out);
			if (name === "demo_sequence") return sampleDemoSequence(localTime, out);
			return sampleHoverIdle(pNorm, out);
		}
		const _groundTestV = new THREE.Vector3();
		function localToRootY(obj, localPt) {
			_groundTestV.copy(localPt).applyMatrix4(obj.matrixWorld);
			return _groundTestV.y - root.matrixWorld.elements[13];
		}
		function applyPose(pose, pTime, pNorm, clipMeta) {
			dragonBody.position.y = pose.bodyY;
			dragonBody.position.z = pose.bodyZ;
			torsoGroup.rotation.set(pose.torsoPitch, pose.torsoYaw, pose.torsoRoll);
			neckGroup.rotation.set(pose.neckPitch, pose.neckYaw, pose.neckRoll);
			headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
			lowerJawGroup.rotation.x = pose.jawAngle;
			for (let i = 0; i < wingRigs.length; i++) {
				const rig = wingRigs[i];
				const s = rig.side;
				const wrZ = s > 0 ? pose.wingRootZR : pose.wingRootZL;
				const wrY = s > 0 ? pose.wingRootYR : pose.wingRootYL;
				const wrX = s > 0 ? pose.wingRootXR : pose.wingRootXL;
				const oZ = s > 0 ? pose.outerZR : pose.outerZL;
				const oY = s > 0 ? pose.outerYR : pose.outerYL;
				const oX = s > 0 ? pose.outerXR : pose.outerXL;
				rig.wingRoot.rotation.set(wrX, s * wrY, s * wrZ);
				rig.outerWing.rotation.set(oX, s * oY, s * oZ);
			}
			for (let i = 0; i < legRigs.length; i++) {
				const rig = legRigs[i];
				const s = rig.side;
				const lX = s > 0 ? pose.legXR : pose.legXL;
				const lY = s > 0 ? pose.legYR : pose.legYL;
				const lZ = s > 0 ? pose.legZR : pose.legZL;
				rig.legGroup.rotation.set(lX, s * lY, s * lZ);
			}
			const fl = pose.tailFlaccid;
			const flatPitchPattern = [
				-.64,
				.22,
				.2,
				.04,
				0,
				0,
				0
			];
			const coilYawPattern = [
				.18,
				.24,
				.14,
				-.1,
				-.18,
				-.12,
				-.06
			];
			for (let i = 0; i < tailSegments.length; i++) {
				const seg = tailSegments[i];
				const wavePitch = (pose.tailPitchSin * seg.cosD - pose.tailPitchCos * seg.sinD) * seg.gain;
				const waveYaw = (pose.tailYawCos * seg.cosDY + pose.tailYawSin * seg.sinDY) * seg.gain;
				const normalX = seg.baseRot.x + pose.tailPitchBase + wavePitch;
				seg.group.rotation.x = lerp(normalX, flatPitchPattern[i], fl);
				seg.group.rotation.y = seg.baseRot.y + waveYaw + fl * coilYawPattern[i];
			}
			const torchLift = Math.max(fl, pose.deathGroundLock);
			tailTorchGroup.rotation.x = torchLift * .98;
			tailTorchGroup.scale.setScalar(lerp(1, .56, torchLift));
			sharedUniforms.uLifeGlow.value = pose.lifeGlow;
			sharedUniforms.uWingSlam.value = pose.wingSlam;
			sharedUniforms.uDownwashPhase.value = pose.downwashPhase;
			sharedUniforms.uDownwashGain.value = pose.downwashGain;
			sharedUniforms.uDeathImpact.value = pose.deathImpact;
			sharedUniforms.uDeathCool.value = pose.deathCool;
			sharedUniforms.uDeathFade.value = pose.deathFade;
			sharedUniforms.uPTime.value = pTime;
			sharedUniforms.uPNorm.value = pNorm;
			sharedUniforms.uPSlip.value = pose.particleSlip;
			sharedUniforms.uPEscale.value = pose.emberScale;
			sharedUniforms.uPLoopDur.value = clipMeta.duration;
			sharedUniforms.uPIsLoop.value = clipMeta.loop ? 1 : 0;
			deathImpactGroup.visible = pose.deathImpact > .004 && pose.deathFade > .004;
			root.updateMatrixWorld(true);
			if (pose.deathGroundLock > .01 || pose.tailFlaccid > .15) {
				const groundLock = smoothstep01((pose.deathGroundLock - .01) / .15);
				const floorY = -2.6;
				if (groundLock > .001) for (let iter = 0; iter < 6; iter++) {
					let adjusted = false;
					for (let i = 0; i < legRigs.length; i++) {
						const rig = legRigs[i];
						const minLegY = Math.min(localToRootY(rig.legGroup, rig.kneeLocal), localToRootY(rig.legGroup, rig.hockLocal), localToRootY(rig.legGroup, rig.talonLocal));
						if (minLegY < floorY) {
							const pen = (floorY - minLegY) * groundLock;
							rig.legGroup.rotation.z += rig.side * pen * .48;
							adjusted = true;
						}
					}
					for (let i = 0; i < wingRigs.length; i++) {
						const rig = wingRigs[i];
						const minInnerY = Math.min(localToRootY(rig.wingRoot, rig.pElbow), localToRootY(rig.wingRoot, rig.pWrist), localToRootY(rig.outerWing, rig.innerEdgeTip));
						if (minInnerY < floorY) {
							rig.wingRoot.rotation.z += rig.side * (floorY - minInnerY) * .34 * groundLock;
							adjusted = true;
						}
						let minOuterTipY = Infinity;
						let minRearTipY = Infinity;
						for (let k = 0; k < rig.memExtTips.length; k++) {
							const ty = localToRootY(rig.outerWing, rig.memExtTips[k]);
							if (k <= 1 && ty < minOuterTipY) minOuterTipY = ty;
							if (k >= 2 && ty < minRearTipY) minRearTipY = ty;
						}
						if (minOuterTipY < floorY) {
							rig.outerWing.rotation.z += rig.side * (floorY - minOuterTipY) * .24 * groundLock;
							adjusted = true;
						}
						if (minRearTipY < floorY) {
							rig.outerWing.rotation.x += (floorY - minRearTipY) * .24 * groundLock;
							adjusted = true;
						}
					}
					const chinY = localToRootY(lowerJawGroup, _groundTestV.set(0, -.34, 1.35));
					if (chinY < floorY) {
						neckGroup.rotation.x -= (floorY - chinY) * .36 * groundLock;
						adjusted = true;
					}
					if (!adjusted) break;
					root.updateMatrixWorld(true);
				}
				const tailLock = smoothstep01((Math.max(pose.tailFlaccid, pose.deathGroundLock) - .1) / .25);
				if (tailLock > .001) {
					for (let iter = 0; iter < 4; iter++) {
						let tailAdj = false;
						for (let i = 0; i < tailSegments.length; i++) {
							const seg = tailSegments[i];
							const tipY = localToRootY(seg.group, seg.endLocal);
							const targetFloorY = DT_GROUND_Y + Math.max(.2, seg.radius * 1.2 + .12);
							if (tipY < targetFloorY) {
								seg.group.rotation.x += (targetFloorY - tipY) / seg.len * .72 * tailLock;
								tailAdj = true;
								seg.group.updateMatrixWorld(true);
							}
						}
						if (!tailAdj) break;
					}
					root.updateMatrixWorld(true);
				}
			}
			copyPose(pose, _lastAppliedPose);
			_hasLastPose = true;
			_rootInv.copy(root.matrixWorld).invert();
			for (let i = 0; i < boneList.length; i++) boneMatrices[i].multiplyMatrices(_rootInv, boneList[i].matrixWorld);
		}
		function dispatchAnimationEvents(clipName, localTime) {
			const evList = ANIM_EVENTS[clipName];
			if (!evList || eventListeners.size === 0) return;
			if (localTime < lastEventTime) firedEvents.clear();
			lastEventTime = localTime;
			for (let i = 0; i < evList.length; i++) {
				const ev = evList[i];
				const key = `${clipName}:${ev.name}`;
				if (localTime >= ev.time && !firedEvents.has(key)) {
					firedEvents.add(key);
					const isFireball = ev.name.startsWith("fireball");
					const payload = {
						name: ev.name,
						event: ev.name,
						animation: clipName,
						time: ev.time,
						socket: isFireball ? fireballSocket : null
					};
					const spawn = isFireball ? getFireballSpawnTransform() : null;
					eventListeners.forEach((fn) => fn(payload, spawn));
				}
			}
		}
		let currentQuality = "high";
		function applyParticleCounts() {
			const qMult = currentQuality === "low" ? .45 : currentQuality === "medium" ? .72 : 1;
			const eMult = Math.max(0, Math.min(2, params.emberIntensity));
			const sMult = Math.max(0, Math.min(2, params.smokeIntensity));
			emberGeo.instanceCount = Math.min(EMBER_COUNT, Math.round(EMBER_COUNT * Math.min(1, eMult) * qMult));
			cinderGeo.instanceCount = Math.min(CINDER_COUNT, Math.round(CINDER_COUNT * Math.min(1, eMult) * qMult));
			smokeGeo.instanceCount = Math.min(SMOKE_COUNT, Math.round(SMOKE_COUNT * Math.min(1, sMult) * qMult));
			debrisGeo.instanceCount = Math.max(16, Math.round(DEBRIS_COUNT * qMult));
			emberMesh.visible = eMult > .01 && emberGeo.instanceCount > 0;
			cinderMesh.visible = eMult > .01 && cinderGeo.instanceCount > 0;
			smokeMesh.visible = sMult > .01 && smokeGeo.instanceCount > 0;
		}
		function update(timeSec, vfxTimeSec) {
			const clip = ANIM_CLIPS[currentAnimation] || ANIM_CLIPS.hover_idle;
			const rawT = Number.isFinite(timeSec) ? timeSec : 0;
			const localTime = clip.loop ? (rawT % clip.duration + clip.duration) % clip.duration : Math.max(0, Math.min(clip.duration, rawT));
			const pNorm = clip.duration > 0 ? localTime / clip.duration : 0;
			const shaderT = Number.isFinite(vfxTimeSec) ? vfxTimeSec : rawT;
			sharedUniforms.uTime.value = localTime;
			sharedUniforms.uVfxTime.value = shaderT;
			let pose = sampleClipByName(currentAnimation, localTime, pNorm, _poseOut);
			if (_fadeActive) {
				if (_fadeNeedsAnchor) {
					_fadeStartVfxTime = shaderT;
					_fadeNeedsAnchor = false;
				}
				if (shaderT < _fadeStartVfxTime - 1e-6) _fadeActive = false;
				else {
					const fadeU = _fadeDuration > 1e-5 ? (shaderT - _fadeStartVfxTime) / _fadeDuration : 1;
					if (fadeU >= 1) _fadeActive = false;
					else pose = blendPosesInto(_poseFadeFrom, pose, smootherstep01(fadeU), _poseFadeOut);
				}
			}
			applyPose(pose, localTime, pNorm, clip);
			dispatchAnimationEvents(currentAnimation, localTime);
		}
		function cancelFade() {
			_fadeActive = false;
			_fadeNeedsAnchor = false;
		}
		function setAnimation(name, opts) {
			if (!ANIM_CLIPS[name]) return ANIM_CLIPS[currentAnimation];
			if ((!opts || opts.fade !== false) && _hasLastPose) {
				copyPose(_lastAppliedPose, _poseFadeFrom);
				sampleClipByName(name, 0, 0, _poseFadeTarget);
				const dist = poseDistance(_poseFadeFrom, _poseFadeTarget);
				if (dist >= .015) {
					const customDur = opts && Number.isFinite(opts.fadeDuration) ? opts.fadeDuration : null;
					const autoDur = dist > 6 ? .55 : Math.min(.4, Math.max(.2, .18 + dist * .06));
					_fadeDuration = customDur !== null ? Math.max(0, customDur) : autoDur;
					_fadeActive = _fadeDuration > 1e-5;
					_fadeNeedsAnchor = _fadeActive;
				} else {
					_fadeActive = false;
					_fadeNeedsAnchor = false;
				}
			} else {
				_fadeActive = false;
				_fadeNeedsAnchor = false;
			}
			currentAnimation = name;
			firedEvents.clear();
			lastEventTime = -1;
			return ANIM_CLIPS[currentAnimation];
		}
		function setParams(next = {}) {
			Object.assign(params, next);
			if (next.coreColor !== void 0) sharedUniforms.uCoreColor.value.set(params.coreColor);
			if (next.midColor !== void 0) sharedUniforms.uMidColor.value.set(params.midColor);
			if (next.outerColor !== void 0) sharedUniforms.uOuterColor.value.set(params.outerColor);
			if (next.armorColor !== void 0) sharedUniforms.uArmorColor.value.set(params.armorColor);
			if (next.inkColor !== void 0) sharedUniforms.uInkColor.value.set(params.inkColor);
			if (next.flameTurbulence !== void 0) sharedUniforms.uTurbulence.value = params.flameTurbulence;
			if (next.magmaIntensity !== void 0) sharedUniforms.uMagmaIntensity.value = params.magmaIntensity;
			if (next.glowIntensity !== void 0) {
				sharedUniforms.uGlowIntensity.value = params.glowIntensity;
				glowHaloMesh.visible = params.glowIntensity > .01;
				batchedWingGlowMesh.visible = params.glowIntensity > .01;
			}
			if (next.smokeIntensity !== void 0) {
				sharedUniforms.uSmokeIntensity.value = params.smokeIntensity;
				applyParticleCounts();
			}
			if (next.emberIntensity !== void 0) applyParticleCounts();
			if (next.outlineWidth !== void 0) {
				sharedUniforms.uOutlineWidth.value = params.outlineWidth;
				batchedOutlineMesh.visible = params.outlineWidth > 5e-4;
			}
			if (next.scale !== void 0) root.scale.setScalar(params.scale);
		}
		function setQuality(level = "high") {
			currentQuality = level === "low" || level === "medium" ? level : "high";
			applyParticleCounts();
		}
		const _spawnPos = new THREE.Vector3();
		const _spawnQuat = new THREE.Quaternion();
		const _spawnDir = new THREE.Vector3();
		function getFireballSpawnTransform() {
			root.updateMatrixWorld(true);
			fireballSocket.getWorldPosition(_spawnPos);
			fireballSocket.getWorldQuaternion(_spawnQuat);
			_spawnDir.set(0, 0, 1).applyQuaternion(_spawnQuat).normalize();
			return {
				position: _spawnPos.clone(),
				quaternion: _spawnQuat.clone(),
				direction: _spawnDir.clone()
			};
		}
		let disposed = false;
		function dispose() {
			if (disposed) return;
			disposed = true;
			eventListeners.clear();
			firedEvents.clear();
			disposables.instancedMeshes.forEach((m) => {
				if (m.dispose) m.dispose();
			});
			disposables.geometries.forEach((g) => g.dispose());
			disposables.materials.forEach((m) => m.dispose());
			root.clear();
			_DragonSharedTextures.release();
		}
		root.scale.setScalar(params.scale);
		applyParticleCounts();
		update(0, 0);
		return {
			group: root,
			params,
			sockets: { fireball: fireballSocket },
			get currentAnimation() {
				return currentAnimation;
			},
			get cycleDuration() {
				return (ANIM_CLIPS[currentAnimation] || ANIM_CLIPS.hover_idle).duration;
			},
			getAnimations: () => Object.values(ANIM_CLIPS).map((c) => ({ ...c })),
			getAnimationEvents: (name) => (ANIM_EVENTS[name || currentAnimation] || []).map((e) => ({ ...e })),
			onAnimationEvent: (fn) => {
				if (typeof fn !== "function") return () => {};
				eventListeners.add(fn);
				return () => eventListeners.delete(fn);
			},
			getFireballSpawnTransform,
			setAnimation,
			cancelFade,
			setParams,
			setQuality,
			update,
			dispose
		};
	}

//#endregion
//#region src/objects/fire-dragon-spec.js
/** @typedef {{key:string,label:string,en:string,type?:string,min?:number,max?:number,step?:number,default:number|string}} Control */
	/** @returns {Control} */
	const color = (key, label, en, value) => ({
		key,
		label,
		en,
		type: "color",
		default: value
	});
	/** @returns {Control} */
	const range = (key, label, en, min, max, step, value) => ({
		key,
		label,
		en,
		min,
		max,
		step,
		default: value
	});
	const fireDragonSpec = {
		model: "fire-dragon",
		zh: "火焰巨龍",
		english: "Fire Dragon",
		category: "creatures",
		description: {
			zh: "身披熔岩黑曜甲與烈焰巨翼的暗黑魔龍，附七種頭目動畫、火球掛點與墜地熔岩特效，適合當首領。",
			en: "A dark obsidian dragon with swept-back fire wings, volcanic smoke, a clean fireball socket and seven boss animations."
		},
		colors: [
			"#ff9c1a",
			"#383e4d",
			"#d92600"
		],
		weapon: false,
		plant: false,
		animated: true,
		materialFamily: "fire-dragon",
		builderSource: "fire-dragon",
		animations: [
			{
				id: "hover_idle",
				zh: "空中待機",
				en: "Hover idle"
			},
			{
				id: "hover_to_fly",
				zh: "待機→前飛",
				en: "Takeoff"
			},
			{
				id: "fly_forward",
				zh: "向前飛行",
				en: "Forward flight"
			},
			{
				id: "fly_to_hover",
				zh: "前飛→減速",
				en: "Air-brake"
			},
			{
				id: "cast_fireball",
				zh: "釋放火球",
				en: "Cast fireball"
			},
			{
				id: "death",
				zh: "死亡墜落",
				en: "Death fall"
			},
			{
				id: "demo_sequence",
				zh: "完整流程",
				en: "Full sequence"
			}
		],
		controls: [
			color("coreColor", "核心火光", "Core flame color", "#fff5c0"),
			color("midColor", "中層火焰", "Mid flame color", "#ff9c1a"),
			color("outerColor", "外層烈焰", "Outer flame color", "#d92600"),
			color("armorColor", "黑曜裝甲", "Armor color", "#383e4d"),
			color("inkColor", "墨線輪廓", "Ink outline color", "#120e18"),
			range("flameTurbulence", "火焰翻湧", "Flame turbulence", 0, 2, .05, 1),
			range("magmaIntensity", "熔岩裂紋亮度", "Magma vein glow", 0, 2.5, .05, 1.35),
			range("glowIntensity", "發光外暈強度", "Outer glow halo", 0, 2, .05, 1),
			range("smokeIntensity", "火山濃煙強度", "Volcanic smoke", 0, 2, .05, 1),
			range("emberIntensity", "火星與碎屑量", "Ember & cinder glow", 0, 2, .05, 1),
			range("outlineWidth", "描邊粗細", "Outline width", 0, .06, .002, .024),
			range("wingAmplitude", "振翅幅度", "Wing amplitude", .2, 1.5, .05, 1)
		]
	};

//#endregion
//#region src/objects/stats.js
	function countObjectTriangles(group) {
		let total = 0;
		group.traverse((o) => {
			if (!o.isMesh || o.userData.previewHelper || o.userData.objectEffect) return;
			const g = o.geometry, available = g.index?.count ?? g.attributes.position.count;
			const start = Math.min(available, g.drawRange.start), count = Math.min(available - start, g.drawRange.count);
			total += Math.floor(count / 3) * (o.isInstancedMesh ? o.count : 1);
		});
		return total;
	}

//#endregion
//#region src/objects/fire-dragon.js
	function mergeGeometries(geometries) {
		if (!geometries.length) return null;
		const isIndexed = geometries[0].index !== null;
		const attrMeta = Object.keys(geometries[0].attributes).map((name) => {
			const a = geometries[0].attributes[name];
			let totalCount = 0;
			for (let i = 0; i < geometries.length; i++) totalCount += geometries[i].attributes[name].count;
			return {
				name,
				itemSize: a.itemSize,
				normalized: a.normalized,
				ArrayType: a.array.constructor,
				out: new a.array.constructor(totalCount * a.itemSize),
				offset: 0
			};
		});
		let indexTotal = 0;
		let totalVertices = 0;
		for (let i = 0; i < geometries.length; i++) {
			const g = geometries[i];
			if (g.index !== null !== isIndexed) throw new Error("mergeGeometries: cannot mix indexed and non-indexed geometries");
			totalVertices += g.attributes.position.count;
			if (isIndexed) indexTotal += g.index.count;
		}
		const indexOut = isIndexed ? new (totalVertices > 65535 ? Uint32Array : Uint16Array)(indexTotal) : null;
		let vertexOffset = 0;
		let indexOffset = 0;
		for (let i = 0; i < geometries.length; i++) {
			const g = geometries[i];
			const vCount = g.attributes.position.count;
			for (let j = 0; j < attrMeta.length; j++) {
				const m = attrMeta[j];
				const attr = g.attributes[m.name];
				m.out.set(attr.array, m.offset);
				m.offset += attr.array.length;
			}
			if (isIndexed) {
				const idx = g.index.array;
				for (let k = 0; k < idx.length; k++) indexOut[indexOffset + k] = idx[k] + vertexOffset;
				indexOffset += idx.length;
			}
			vertexOffset += vCount;
		}
		const merged = new three.BufferGeometry();
		for (let j = 0; j < attrMeta.length; j++) {
			const m = attrMeta[j];
			merged.setAttribute(m.name, new three.BufferAttribute(m.out, m.itemSize, m.normalized));
		}
		if (isIndexed) merged.setIndex(new three.BufferAttribute(indexOut, 1));
		return merged;
	}
	const defaultOptions = Object.fromEntries(fireDragonSpec.controls.map((c) => [c.key, c.default]));
	const startTime = .78;
	const groundHeightOffset = 2.68;
	function createFireDragon(options = {}) {
		const settings = { ...defaultOptions };
		function apply(values) {
			for (const control of fireDragonSpec.controls) {
				const value = values[control.key];
				if (control.type === "color") {
					if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) settings[control.key] = value;
				} else if (Number.isFinite(value)) settings[control.key] = Math.min(control.max, Math.max(control.min, value));
			}
		}
		apply(options);
		const initial = { ...settings };
		const asset = createFireDragon$1(three, mergeGeometries, {
			...settings,
			scale: 1
		});
		const group = new three.Group();
		group.name = fireDragonSpec.model;
		group.userData = {
			units: "meters",
			origin: "base-center"
		};
		const materialSet = /* @__PURE__ */ new Set();
		asset.group.traverse((o) => {
			if (!o.isMesh) return;
			if (o.material) materialSet.add(o.material);
			if (o.isInstancedMesh || o.material?.transparent) o.userData.objectEffect = true;
		});
		const materials = [...materialSet];
		asset.group.position.y = groundHeightOffset;
		group.add(asset.group);
		let time = startTime;
		let vfxTime = startTime;
		let disposed = false;
		const clipMeta = new Map(asset.getAnimations().map((c) => [c.name, c]));
		function setTime(seconds) {
			if (disposed || !Number.isFinite(seconds)) return;
			const clip = clipMeta.get(asset.currentAnimation) || {
				duration: asset.cycleDuration,
				loop: true
			};
			const dur = clip.duration || 2.4;
			time = clip.loop ? (seconds % dur + dur) % dur : Math.max(0, Math.min(dur, seconds));
			vfxTime = seconds;
			asset.cancelFade();
			asset.update(time, vfxTime);
		}
		setTime(startTime);
		group.updateMatrixWorld(true);
		const modelBounds = new three.Box3();
		const tmpV = new three.Vector3();
		asset.group.traverse((o) => {
			if (!o.isMesh || o.userData.objectEffect) return;
			const pos = o.geometry.attributes.position;
			const boneIdx = o.geometry.attributes.aBoneIdx;
			const boneMats = o.material?.uniforms?.uBoneMatrices?.value;
			if (boneIdx && boneMats) for (let i = 0; i < pos.count; i++) {
				const b = boneMats[Math.round(boneIdx.getX(i))];
				tmpV.fromBufferAttribute(pos, i).applyMatrix4(b).applyMatrix4(asset.group.matrixWorld);
				modelBounds.expandByPoint(tmpV);
			}
			else for (let i = 0; i < pos.count; i++) {
				tmpV.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
				modelBounds.expandByPoint(tmpV);
			}
		});
		const animationBounds = modelBounds.clone().expandByScalar(.35);
		const stats = Object.freeze({ triangles: countObjectTriangles(group) });
		function setOptions(values = {}) {
			if (disposed) return;
			apply(values);
			asset.setParams({
				...settings,
				scale: 1
			});
			asset.update(time, vfxTime);
		}
		function setAnimation(name, opts) {
			if (disposed) return asset.getAnimations().find((c) => c.name === asset.currentAnimation);
			const clip = asset.setAnimation(name, opts);
			time = 0;
			asset.update(0, vfxTime);
			return clip;
		}
		return {
			group,
			materials,
			modelBounds,
			animationBounds,
			stats,
			sockets: asset.sockets,
			get currentAnimation() {
				return asset.currentAnimation;
			},
			get cycleDuration() {
				return asset.cycleDuration;
			},
			get currentTime() {
				return time;
			},
			get settings() {
				return { ...settings };
			},
			setTime,
			setOptions,
			setAnimation,
			getAnimations: () => asset.getAnimations(),
			getAnimationEvents: (name) => asset.getAnimationEvents(name),
			onAnimationEvent: (cb) => asset.onAnimationEvent(cb),
			getFireballSpawnTransform: () => asset.getFireballSpawnTransform(),
			setQuality: (level) => asset.setQuality(level),
			update(dt) {
				if (disposed || !Number.isFinite(dt) || dt <= 0) return;
				const clip = clipMeta.get(asset.currentAnimation) || {
					duration: asset.cycleDuration,
					loop: true
				};
				const dur = clip.duration || 2.4;
				vfxTime += dt;
				time = clip.loop ? ((time + dt) % dur + dur) % dur : Math.max(0, Math.min(dur, time + dt));
				asset.update(time, vfxTime);
			},
			reset() {
				if (disposed) return;
				setOptions(initial);
				asset.cancelFade();
				asset.setAnimation("hover_idle", { fade: false });
				setTime(startTime);
			},
			dispose() {
				if (disposed) return;
				disposed = true;
				group.removeFromParent();
				asset.dispose();
				group.clear();
			}
		};
	}

//#endregion
//#region src/objects/scifi-material.js
	const sciFiEnvironments = /* @__PURE__ */ new WeakMap();
	function createSciFiEnvironment(renderer) {
		let entry = sciFiEnvironments.get(renderer);
		if (!entry) {
			const width = 256, height = 128, data = new Float32Array(width * height * 4);
			for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
				const u = (x + .5) / width, v = (y + .5) / height, sky = .16 + .28 * Math.sin(v * Math.PI), i = (y * width + x) * 4;
				const softbox = (cx, cy, w, h) => Math.max(0, 1 - Math.pow(Math.abs(u - cx) / w, 10)) * Math.max(0, 1 - Math.pow(Math.abs(v - cy) / h, 10));
				const key = softbox(.2, .34, .07, .21) * 3.8, fill = softbox(.69, .4, .12, .13) * 2.1, rim = softbox(.92, .37, .025, .24) * 3;
				data[i] = sky + key + fill * .82 + rim;
				data[i + 1] = sky + key * .97 + fill * .92 + rim * .91;
				data[i + 2] = sky + key * .9 + fill + rim * .78;
				data[i + 3] = 1;
			}
			const source = new three.DataTexture(data, width, height, three.RGBAFormat, three.FloatType);
			source.mapping = three.EquirectangularReflectionMapping;
			source.needsUpdate = true;
			const saved = {
				target: renderer.getRenderTarget(),
				face: renderer.getActiveCubeFace(),
				mip: renderer.getActiveMipmapLevel(),
				viewport: renderer.getViewport(new three.Vector4()),
				scissor: renderer.getScissor(new three.Vector4()),
				test: renderer.getScissorTest(),
				auto: renderer.autoClear
			};
			const pmrem = new three.PMREMGenerator(renderer);
			let target;
			try {
				target = pmrem.fromEquirectangular(source);
			} finally {
				source.dispose();
				pmrem.dispose();
				renderer.setRenderTarget(saved.target, saved.face, saved.mip);
				renderer.setViewport(saved.viewport);
				renderer.setScissor(saved.scissor);
				renderer.setScissorTest(saved.test);
				renderer.autoClear = saved.auto;
			}
			entry = {
				target,
				refs: 0
			};
			sciFiEnvironments.set(renderer, entry);
		}
		entry.refs++;
		let released = false;
		return {
			texture: entry.target.texture,
			dispose() {
				if (released) return;
				released = true;
				if (--entry.refs === 0) {
					entry.target.dispose();
					sciFiEnvironments.delete(renderer);
				}
			}
		};
	}

//#endregion
//#region src/objects/demo.js
	function buildObjectDemo(T, spec, renderer, options, createObject) {
		const object = createObject(spec, options), scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, .01, 100);
		const authoredTree = spec.materialFamily === "watercolor-tree", spreadingTree = spec.model === "watercolor-tree-v4", fireDragon = spec.model === "fire-dragon";
		scene.background = new T.Color(fireDragon ? "#232732" : authoredTree ? "#1b2320" : "#e4e0d6");
		scene.add(object.group);
		const environment = spec.materialFamily === "scifi" ? createSciFiEnvironment(renderer) : null;
		if (environment) scene.environment = environment.texture;
		const light = new T.DirectionalLight("#fff4df", 2.5);
		light.position.set(-3, 6, 5);
		scene.add(light, light.target);
		scene.add(new T.HemisphereLight("#eff6ff", "#a19383", 2));
		const baseline = authoredTree || fireDragon ? [] : object.createBaseline?.() ?? object.materials.map((m) => new T.MeshStandardMaterial({
			color: m.color,
			roughness: 1,
			vertexColors: m.vertexColors
		}));
		let width = 640, height = 440, time = 0, turn = 0, disposed = false;
		let motion = {
			rotate: true,
			wind: !!spec.plant || !!spec.animated,
			fire: true
		};
		const settings = {
			...object.settings,
			...Object.fromEntries((spec.controls ?? []).filter((c) => c.type !== "color").map((c) => [c.key, options?.[c.key] ?? c.default]))
		};
		object.group.updateMatrixWorld(true);
		const bounds = object.animationBounds?.clone() ?? object.modelBounds?.clone() ?? new T.Box3().setFromObject(object.group), center = bounds.getCenter(new T.Vector3());
		let radius = 0;
		const point = new T.Vector3();
		if (fireDragon && object.animationBounds) radius = bounds.getBoundingSphere(new T.Sphere()).radius;
		else {
			object.group.traverse((o) => {
				if (!o.isMesh || o.userData.objectEffect || o.userData.previewHelper) return;
				const p = o.geometry.attributes.position;
				for (let i = 0; i < p.count; i++) {
					point.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
					radius = Math.max(radius, point.distanceTo(center));
				}
			});
			radius += spec.plant ? .18 : 0;
			if (object.animationBounds) radius = Math.max(radius, bounds.getBoundingSphere(new T.Sphere()).radius);
		}
		const baseCenter = center.clone(), orbitTarget = baseCenter.clone();
		const initialDirection = new T.Vector3(fireDragon ? 3.4 : 3, fireDragon ? 1.2 : spreadingTree ? 1.15 : 2, 4).normalize(), framingDirection = initialDirection.clone();
		let distance = 1, fireFraming = false;
		const markerResources = [], markers = [];
		if (object.firePoints) {
			const dot = new T.SphereGeometry(.033, 10, 6), tip = new T.ConeGeometry(.035, .09, 8), line = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, .2)]), material = new T.MeshBasicMaterial({
				color: "#f09034",
				depthWrite: false
			}), lineMaterial = new T.LineBasicMaterial({
				color: "#db7428",
				depthWrite: false
			});
			markerResources.push(dot, tip, line, material, lineMaterial);
			for (const anchor of object.firePoints) {
				const marker = new T.Group();
				marker.name = "preview-marker-" + anchor.name;
				marker.visible = false;
				if (spec.weapon) marker.scale.setScalar(.4);
				const sphere = new T.Mesh(dot, material), cone = new T.Mesh(tip, material);
				cone.rotation.x = Math.PI / 2;
				cone.position.z = .2;
				marker.add(sphere, cone, new T.Line(line, lineMaterial));
				marker.traverse((o) => o.userData.previewHelper = true);
				anchor.add(marker);
				markers.push({
					anchor,
					marker
				});
			}
		}
		function setFirePointMarkers(show, id = "auto") {
			for (const { anchor, marker } of markers) marker.visible = show && (id === "auto" || anchor.name === id);
		}
		function fit() {
			object.group.updateMatrixWorld(true);
			const framed = fireFraming && object.fireBounds ? bounds.clone().union(object.fireBounds).applyMatrix4(object.group.matrixWorld) : null, fitPoints = [];
			if (framed) {
				for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) fitPoints.push(new T.Vector3(x, y, z).applyMatrix4(object.group.matrixWorld));
				for (const anchor of object.firePoints) {
					const start = anchor.getWorldPosition(new T.Vector3()), direction = new T.Vector3(0, 0, 1).applyQuaternion(anchor.getWorldQuaternion(new T.Quaternion()));
					for (const d of [0, object.fireDistance]) {
						const p = start.clone().addScaledVector(direction, d), pad = spec.model === "arc-turret" ? .95 : spec.model === "missile-turret" ? .28 : .21;
						for (const x of [-pad, pad]) for (const y of [-pad, pad]) for (const z of [-pad, pad]) fitPoints.push(p.clone().add(new T.Vector3(x, y, z)));
					}
				}
				framed.setFromPoints(fitPoints);
			}
			const focus = framed ? framed.getCenter(new T.Vector3()) : baseCenter, extent = framed ? framed.getBoundingSphere(new T.Sphere()).radius : radius;
			orbitTarget.copy(focus).multiplyScalar(settings.scale ?? 1);
			distance = extent * (settings.scale === void 0 ? fireDragon ? 1.68 : spreadingTree ? 2.05 : 3.3 : 3.8 * Math.max(1, settings.scale / 1.2)) / Math.min(1, camera.aspect);
			if (framed) {
				const right = new T.Vector3().crossVectors(camera.up, framingDirection).normalize(), up = new T.Vector3().crossVectors(framingDirection, right).normalize(), tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * camera.aspect;
				distance = 0;
				for (const point of fitPoints) {
					const v = point.clone().sub(focus);
					distance = Math.max(distance, v.dot(framingDirection) + Math.max(Math.abs(v.dot(up)) / tanV, Math.abs(v.dot(right)) / tanH));
				}
				distance *= 1.08;
			}
			camera.position.copy(orbitTarget).addScaledVector(framed ? framingDirection : initialDirection, distance);
			camera.near = Math.max(.002, radius * .015);
			camera.far = Math.max(radius, extent) * 40 + 10;
			camera.lookAt(orbitTarget);
			camera.updateProjectionMatrix();
			camera.updateMatrixWorld();
		}
		function resize(w, h, ratio = 1) {
			width = Math.max(1, Math.round(w * ratio));
			height = Math.max(1, Math.round(h * ratio));
			const oldAspect = camera.aspect;
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			if (oldAspect !== camera.aspect) fit();
		}
		function render({ view = "after" } = {}) {
			if (disposed) return;
			const saved = {
				size: renderer.getSize(new T.Vector2()),
				ratio: renderer.getPixelRatio(),
				target: renderer.getRenderTarget(),
				viewport: renderer.getViewport(new T.Vector4()),
				scissor: renderer.getScissor(new T.Vector4()),
				test: renderer.getScissorTest(),
				auto: renderer.autoClear,
				color: renderer.getClearColor(new T.Color()),
				alpha: renderer.getClearAlpha(),
				space: renderer.outputColorSpace,
				tone: renderer.toneMapping,
				exposure: renderer.toneMappingExposure,
				shadow: renderer.shadowMap.enabled
			};
			const assign = (plain) => object.group.traverse((o) => {
				if (o.isMesh) {
					const i = (plain ? object.materials : baseline).indexOf(o.material);
					if (i >= 0) o.material = (plain ? baseline : object.materials)[i];
				}
			});
			baseline.forEach((m, i) => {
				const source = object.materials[i];
				if (m.uniforms) {
					for (const key of ["uTime", "uBrush"]) m.uniforms[key].value = source.uniforms[key].value;
					for (const key of [
						"uPrimary",
						"uSecondary",
						"uAccent"
					]) m.uniforms[key].value.copy(source.uniforms[key].value);
				} else m.color.copy(source.color);
			});
			try {
				renderer.setPixelRatio(1);
				renderer.setSize(width, height, false);
				renderer.setRenderTarget(null);
				renderer.setViewport(0, 0, width, height);
				renderer.setScissorTest(false);
				renderer.autoClear = true;
				renderer.outputColorSpace = T.SRGBColorSpace;
				renderer.toneMapping = spec.materialFamily === "scifi" ? T.ACESFilmicToneMapping : T.NoToneMapping;
				renderer.toneMappingExposure = 1;
				renderer.shadowMap.enabled = false;
				if (baseline.length && view === "before") {
					assign(true);
					renderer.render(scene, camera);
				} else if (baseline.length && view === "split") {
					renderer.setScissorTest(true);
					renderer.setScissor(0, 0, Math.floor(width / 2), height);
					assign(true);
					renderer.render(scene, camera);
					assign(false);
					renderer.setScissor(Math.floor(width / 2), 0, width - Math.floor(width / 2), height);
					renderer.render(scene, camera);
				} else renderer.render(scene, camera);
			} finally {
				assign(false);
				renderer.setRenderTarget(saved.target);
				renderer.setViewport(saved.viewport);
				renderer.setScissor(saved.scissor);
				renderer.setScissorTest(saved.test);
				renderer.autoClear = saved.auto;
				renderer.setClearColor(saved.color, saved.alpha);
				renderer.outputColorSpace = saved.space;
				renderer.toneMapping = saved.tone;
				renderer.toneMappingExposure = saved.exposure;
				renderer.shadowMap.enabled = saved.shadow;
			}
		}
		function setOptions(values = {}) {
			const v = { ...values };
			const oldScale = settings.scale;
			object.setOptions(v);
			Object.assign(settings, object.settings);
			for (const c of spec.controls ?? []) {
				if (c.type === "color" || !Number.isFinite(v[c.key])) continue;
				settings[c.key] = Math.min(c.max, Math.max(c.min, v[c.key]));
			}
			object.group.scale.setScalar(settings.scale ?? 1);
			for (const m of object.materials) {
				if (m.userData.watercolor) {
					for (const [u, k] of [
						["wcWash", "wash"],
						["wcPaper", "paper"],
						["wcPigment", "pigment"]
					]) if (settings[k] !== void 0) m.userData.watercolor[u].value = settings[k];
				}
				if (m.uniforms?.uBrush && settings.brush !== void 0) m.uniforms.uBrush.value = settings.brush;
			}
			if (oldScale !== settings.scale) fit();
		}
		function reset() {
			time = turn = 0;
			object.reset();
			setOptions(settings);
			object.group.rotation.y = 0;
			fireFraming = false;
			fit();
		}
		function fire(pointId) {
			if (!object.fire) return;
			framingDirection.copy(camera.position).sub(orbitTarget).normalize();
			motion.fire = true;
			fireFraming = true;
			object.fire(pointId && pointId !== "auto" ? { pointId } : {});
			fit();
		}
		function seek(seconds) {
			if (disposed || !Number.isFinite(seconds)) return;
			object.setTime?.(seconds);
			time = object.currentTime ?? seconds;
		}
		function timeline() {
			const duration = object.cycleDuration ?? 0;
			const current = object.currentTime ?? (duration ? (time % duration + duration) % duration : time);
			const clip = typeof object.getAnimations === "function" ? object.getAnimations().find((a) => a.name === object.currentAnimation) : null;
			return {
				time: current,
				duration,
				loop: clip ? clip.loop !== false : true
			};
		}
		setOptions(options);
		fit();
		resize(width, height);
		return {
			scene,
			camera,
			object,
			orbitTarget,
			orbitMin: radius * .7,
			orbitMax: radius * (spec.firing ? 20 : 12),
			render,
			resize,
			reset,
			seek,
			fire,
			stopFire() {
				object.stopFire?.();
			},
			setFirePointMarkers,
			setAnimation(name) {
				object.setAnimation?.(name);
			},
			setMotion(v) {
				motion = {
					...motion,
					...v
				};
			},
			update(dt) {
				const delta = Math.max(0, Math.min(.1, dt || 0));
				time += delta;
				if (motion.wind || motion.fire && object.firing?.active) object.update(delta);
				if (motion.rotate) {
					turn += delta;
					object.group.rotation.y = turn * .3;
				}
			},
			setOptions,
			dispose() {
				if (disposed) return;
				disposed = true;
				for (const { marker } of markers) marker.removeFromParent();
				markerResources.forEach((r) => r.dispose());
				object.dispose();
				baseline.forEach((m) => m.dispose());
				scene.environment = null;
				environment?.dispose();
				scene.clear();
			},
			get isAnimating() {
				return motion.rotate || motion.wind || !!(motion.fire && object.firing?.active);
			},
			get timeline() {
				return timeline();
			},
			get settings() {
				return { ...settings };
			},
			get dimensions() {
				return {
					width,
					height
				};
			},
			get elapsed() {
				return time;
			}
		};
	}

//#endregion
exports.buildObjectDemo = buildObjectDemo;
exports.createRuntimeObject = createFireDragon;
return exports;
})({}, THREE);
const buildObjectDemo = __vfxModule.buildObjectDemo;
const createRuntimeObject = __vfxModule.createRuntimeObject;


  const defaultOptions = {"coreColor":"#fff5c0","midColor":"#ff9c1a","outerColor":"#d92600","armorColor":"#383e4d","inkColor":"#120e18","flameTurbulence":1,"magmaIntensity":1.35,"glowIntensity":1,"smokeIntensity":1,"emberIntensity":1,"outlineWidth":0.024,"wingAmplitude":1};
  function createGameObject(options={}){return createRuntimeObject({...defaultOptions,...options});}
  g.BossKit = g.BossKit || {};
  g.BossKit['fire-dragon'] = {createGameObject, defaultOptions};
})(typeof window !== 'undefined' ? window : globalThis);
