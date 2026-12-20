// WebGL2 batched quad renderer adapted from skornuta/geometry-web-dash-demo
// (web-port/src/engine/renderer.ts + atlas.ts). One draw call per texture and
// blend mode run. Textures stay premultiplied, and blend functions match
// TTGEngine/Phaser, including the custom additive (S) and multiply (E) modes.
(function () {
  "use strict";

  const VERT = `#version 300 es
precision mediump float;
in vec2 aPos;
in vec2 aUV;
in vec4 aColor;
uniform vec2 uResolution;
uniform vec4 uCamera;
uniform vec2 uRot;
out vec2 vUV;
out vec4 vColor;
void main() {
  vec2 p = (aPos - uCamera.xy) * uCamera.z;
  p.x *= uCamera.w;
  p = vec2(p.x * uRot.x + p.y * uRot.y, -p.x * uRot.y + p.y * uRot.x);
  vec2 clip = vec2(p.x / (uResolution.x * 0.5), p.y / (uResolution.y * 0.5));
  gl_Position = vec4(clip, 0.0, 1.0);
  vUV = aUV;
  vColor = aColor;
}`;

  const FRAG = `#version 300 es
precision mediump float;
in vec2 vUV;
in vec4 vColor;
uniform sampler2D uTex;
out vec4 outColor;
void main() {
  vec4 t = texture(uTex, vUV);
  // Textures are uploaded premultiplied, so t.rgb already holds t.rgb * t.a.
  // Phaser's shader outputs the same premultiplied value before blending.
  outColor = vec4(t.rgb * vColor.rgb * vColor.a, t.a * vColor.a);
}`;

  const FLOATS_PER_VERTEX = 8;
  const MAX_QUADS = 16384;

  // Window.S (custom additive) and window.E (custom multiply) are added to the
  // renderer after Phaser's 28 built-in modes.
  const CUSTOM_ADD = 28;
  const CUSTOM_MULTIPLY = 29;

  function makeProgram(ctx, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const s = ctx.createShader(type);
      ctx.shaderSource(s, src);
      ctx.compileShader(s);
      if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) {
        throw new Error("shader: " + ctx.getShaderInfoLog(s));
      }
      return s;
    };
    const prog = ctx.createProgram();
    ctx.attachShader(prog, compile(ctx.VERTEX_SHADER, vsSrc));
    ctx.attachShader(prog, compile(ctx.FRAGMENT_SHADER, fsSrc));
    ctx.linkProgram(prog);
    if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
      throw new Error("link: " + ctx.getProgramInfoLog(prog));
    }
    return prog;
  }

  function normalizeBlend(blend) {
    if (blend === undefined || blend === null || blend === "normal") return 0;
    if (blend === "additive") return 1;
    const n = Number(blend);
    return Number.isFinite(n) ? n : 0;
  }

  class GeoWebRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance"
      });
      if (!ctx) throw new Error("WebGL2 not supported");
      this.ctx = ctx;
      this.prog = makeProgram(ctx, VERT, FRAG);
      ctx.useProgram(this.prog);
      this.uResolution = ctx.getUniformLocation(this.prog, "uResolution");
      this.uCamera = ctx.getUniformLocation(this.prog, "uCamera");
      this.uRot = ctx.getUniformLocation(this.prog, "uRot");

      this.vao = ctx.createVertexArray();
      ctx.bindVertexArray(this.vao);
      this.vbo = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, this.vbo);
      this.data = new Float32Array(MAX_QUADS * 4 * FLOATS_PER_VERTEX);
      ctx.bufferData(ctx.ARRAY_BUFFER, this.data.byteLength, ctx.DYNAMIC_DRAW);

      const ibo = ctx.createBuffer();
      ctx.bindBuffer(ctx.ELEMENT_ARRAY_BUFFER, ibo);
      const idx = new Uint32Array(MAX_QUADS * 6);
      for (let i = 0; i < MAX_QUADS; i++) {
        const v = i * 4, o = i * 6;
        idx[o] = v; idx[o + 1] = v + 1; idx[o + 2] = v + 2;
        idx[o + 3] = v; idx[o + 4] = v + 2; idx[o + 5] = v + 3;
      }
      ctx.bufferData(ctx.ELEMENT_ARRAY_BUFFER, idx, ctx.STATIC_DRAW);

      const stride = FLOATS_PER_VERTEX * 4;
      const loc = (n) => ctx.getAttribLocation(this.prog, n);
      ctx.enableVertexAttribArray(loc("aPos"));
      ctx.vertexAttribPointer(loc("aPos"), 2, ctx.FLOAT, false, stride, 0);
      ctx.enableVertexAttribArray(loc("aUV"));
      ctx.vertexAttribPointer(loc("aUV"), 2, ctx.FLOAT, false, stride, 8);
      ctx.enableVertexAttribArray(loc("aColor"));
      ctx.vertexAttribPointer(loc("aColor"), 4, ctx.FLOAT, false, stride, 16);

      this.quadCount = 0;
      this.batchStart = 0;
      this.batches = [];
      this.curTex = null;
      this.curBlend = 0;
      this.currentCamera = { x: 0, y: 0, scale: 1 };
      this._corners = [[0, 0], [0, 0], [0, 0], [0, 0]];
      this._uvs = [[0, 0], [0, 0], [0, 0], [0, 0]];
    }

    get camera() { return this.currentCamera; }
    set camera(value) {
      this.closeBatch();
      this.currentCamera = { ...value };
    }

    resize(w, h) {
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.ctx.viewport(0, 0, w, h);
    }

    begin() {
      const ctx = this.ctx;
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
      // The layer replaces Phaser's canvas output, which clears to opaque black
      // before drawing. Keep destination alpha at 1 so Phaser ADD
      // (ONE, DST_ALPHA) matches the old renderer over transparent background art.
      ctx.clearColor(0, 0, 0, 1);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.useProgram(this.prog);
      ctx.bindVertexArray(this.vao);
      ctx.uniform2f(this.uResolution, this.canvas.width, this.canvas.height);
      this.quadCount = 0;
      this.curTex = null;
      this.curBlend = 0;
      this.batchStart = 0;
      this.batches.length = 0;
    }

    _setCurrent(tex, blend) {
      const mode = normalizeBlend(blend);
      if (tex !== this.curTex || mode !== this.curBlend) {
        this.closeBatch();
        this.curTex = tex;
        this.curBlend = mode;
      }
    }

    draw(tex, texW, texH, frame, cx, cy, w, h, rot, r, g, b, a, blend, flipX, flipY) {
      if (this.quadCount >= MAX_QUADS) this.flush();
      this._setCurrent(tex, blend);
      const d = this.data;
      let o = this.quadCount * 4 * FLOATS_PER_VERTEX;
      const cos = Math.cos(rot), sin = Math.sin(rot);
      const hw = w / 2, hh = h / 2;
      const corners = this._corners;
      corners[0][0] = -hw; corners[0][1] = hh;
      corners[1][0] = hw; corners[1][1] = hh;
      corners[2][0] = hw; corners[2][1] = -hh;
      corners[3][0] = -hw; corners[3][1] = -hh;

      let u0 = frame.x / texW, v0 = frame.y / texH;
      let u1 = (frame.x + (frame.rotated ? frame.h : frame.w)) / texW;
      let v1 = (frame.y + (frame.rotated ? frame.w : frame.h)) / texH;
      // Match main.js insetFrameUVs: sample at texel centres so LINEAR
      // filtering never reaches a neighbouring atlas frame or transparent
      // padding at a quad edge. Full-texture frames keep their raw UVs.
      if (!(frame.w >= texW && frame.h >= texH)) {
        const du = 0.5 / texW;
        const dv = 0.5 / texH;
        const cu = (u0 + u1) / 2;
        const cv = (v0 + v1) / 2;
        u0 += u0 < cu ? du : -du;
        u1 += u1 < cu ? du : -du;
        v0 += v0 < cv ? dv : -dv;
        v1 += v1 < cv ? dv : -dv;
      }
      const uvs = this._uvs;
      if (frame.rotated) {
        uvs[0][0] = u1; uvs[0][1] = v0;
        uvs[1][0] = u1; uvs[1][1] = v1;
        uvs[2][0] = u0; uvs[2][1] = v1;
        uvs[3][0] = u0; uvs[3][1] = v0;
      } else {
        uvs[0][0] = u0; uvs[0][1] = v0;
        uvs[1][0] = u1; uvs[1][1] = v0;
        uvs[2][0] = u1; uvs[2][1] = v1;
        uvs[3][0] = u0; uvs[3][1] = v1;
      }
      if (flipX) {
        const t0 = uvs[0][0], t1 = uvs[1][0], t2 = uvs[2][0], t3 = uvs[3][0];
        uvs[0][0] = t1; uvs[1][0] = t0; uvs[2][0] = t3; uvs[3][0] = t2;
      }
      if (flipY) {
        const t0 = uvs[0][1], t1 = uvs[1][1], t2 = uvs[2][1], t3 = uvs[3][1];
        uvs[0][1] = t3; uvs[1][1] = t2; uvs[2][1] = t1; uvs[3][1] = t0;
      }

      for (let k = 0; k < 4; k++) {
        const lx = corners[k][0], ly = corners[k][1];
        d[o] = cx + lx * cos - ly * sin;
        d[o + 1] = cy + lx * sin + ly * cos;
        d[o + 2] = uvs[k][0];
        d[o + 3] = uvs[k][1];
        d[o + 4] = r; d[o + 5] = g; d[o + 6] = b; d[o + 7] = a;
        o += FLOATS_PER_VERTEX;
      }
      this.quadCount++;
    }

    drawQuadRaw(tex, blend, x0, y0, u0, v0, a0, x1, y1, u1, v1, a1, x2, y2, u2, v2, a2, x3, y3, u3, v3, a3, r, g, b) {
      if (this.quadCount >= MAX_QUADS) this.flush();
      this._setCurrent(tex, blend);
      const d = this.data;
      let o = this.quadCount * 4 * FLOATS_PER_VERTEX;
      const put = (x, y, u, v, a) => {
        d[o] = x; d[o + 1] = y; d[o + 2] = u; d[o + 3] = v;
        d[o + 4] = r; d[o + 5] = g; d[o + 6] = b; d[o + 7] = a;
        o += FLOATS_PER_VERTEX;
      };
      put(x0, y0, u0, v0, a0);
      put(x1, y1, u1, v1, a1);
      put(x2, y2, u2, v2, a2);
      put(x3, y3, u3, v3, a3);
      this.quadCount++;
    }

    drawColorQuad(tex, u, v, blend, corners) {
      if (this.quadCount >= MAX_QUADS) this.flush();
      this._setCurrent(tex, blend);
      const d = this.data;
      let o = this.quadCount * 4 * FLOATS_PER_VERTEX;
      for (const c of corners) {
        d[o] = c.x; d[o + 1] = c.y; d[o + 2] = u; d[o + 3] = v;
        d[o + 4] = c.r; d[o + 5] = c.g; d[o + 6] = c.b; d[o + 7] = c.a;
        o += FLOATS_PER_VERTEX;
      }
      this.quadCount++;
    }

    closeBatch() {
      const n = this.quadCount - this.batchStart;
      if (n > 0 && this.curTex) {
        this.batches.push({ tex: this.curTex, blend: this.curBlend, camera: this.currentCamera, start: this.batchStart, count: n });
      }
      this.batchStart = this.quadCount;
    }

    _applyBlend(mode) {
      const ctx = this.ctx, gl = ctx;
      ctx.blendEquation(gl.FUNC_ADD);
      switch (mode) {
        case 1: // Phaser ADD: ONE, DST_ALPHA
          ctx.blendFunc(gl.ONE, gl.DST_ALPHA);
          break;
        case 2: // Phaser MULTIPLY
        case CUSTOM_MULTIPLY: // window.E: DST_COLOR, ONE_MINUS_SRC_ALPHA
          ctx.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
          break;
        case 3: // Phaser SCREEN
          ctx.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
          break;
        case 17: // Phaser ERASE
          ctx.blendEquation(gl.FUNC_REVERSE_SUBTRACT);
          ctx.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
          break;
        case CUSTOM_ADD: // window.S: SRC_ALPHA, ONE
          ctx.blendFunc(gl.SRC_ALPHA, gl.ONE);
          break;
        default: // NORMAL: ONE, ONE_MINUS_SRC_ALPHA (premultiplied)
          ctx.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          break;
      }
    }

    flush() {
      this.closeBatch();
      if (this.batches.length === 0) {
        this.quadCount = this.batchStart = 0;
        return;
      }
      const ctx = this.ctx;
      ctx.bindBuffer(ctx.ARRAY_BUFFER, this.vbo);
      ctx.bufferData(ctx.ARRAY_BUFFER, this.data.subarray(0, this.quadCount * 4 * FLOATS_PER_VERTEX), ctx.DYNAMIC_DRAW);
      ctx.enable(ctx.BLEND);
      let cam = null, tex = null, blend = -1;
      for (const b of this.batches) {
        if (b.blend !== blend) {
          blend = b.blend;
          this._applyBlend(blend);
        }
        if (b.camera !== cam) {
          cam = b.camera;
          ctx.uniform4f(this.uCamera, cam.x, cam.y, cam.scale, cam.flipScale ?? (cam.mirrorX ? -1 : 1));
          const a = ((cam.rotation ?? 0) * Math.PI) / 180;
          ctx.uniform2f(this.uRot, Math.cos(a), Math.sin(a));
        }
        if (b.tex !== tex) {
          tex = b.tex;
          ctx.bindTexture(ctx.TEXTURE_2D, tex);
        }
        ctx.drawElements(ctx.TRIANGLES, b.count * 6, ctx.UNSIGNED_INT, b.start * 6 * 4);
      }
      this.batches.length = 0;
      this.quadCount = this.batchStart = 0;
    }

    destroy() {
      try {
        const ext = this.ctx.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      } catch (e) {}
    }
  }

  function createTexture(ctx, img) {
    const tex = ctx.createTexture();
    ctx.bindTexture(ctx.TEXTURE_2D, tex);
    ctx.pixelStorei(ctx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, img);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
    return tex;
  }

  window.GeoWebRenderer = GeoWebRenderer;
  window.GeoWebRendererUtil = { createTexture };
})();
