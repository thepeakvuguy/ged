// Bridges TTG Dash's existing Phaser level sprites to the geometryweb WebGL2
// renderer. Phaser keeps input, physics, triggers, player, particles and UI;
// level art, ground and background are drawn by the batched WebGL2 layer on a
// canvas behind the transparent Phaser canvas.
(function () {
  "use strict";

  const BLEND_ADD = 1;

  class GeoWebLevelLayer {
    constructor(scene) {
      this.scene = scene;
      this.game = scene.game;
      this.canvas = document.createElement("canvas");
      this.canvas.id = "geoweb-layer";
      this.canvas.setAttribute("aria-hidden", "true");
      this.canvas.style.cssText = "position:fixed;left:0;top:0;width:100px;height:100px;pointer-events:none;z-index:0;background:transparent;";
      document.body.insertBefore(this.canvas, this.game.canvas);
      if (this.game.canvas && this.game.canvas.style) {
        this.game.canvas.style.position = "relative";
        this.game.canvas.style.zIndex = "1";
      }
      this.renderer = new window.GeoWebRenderer(this.canvas);
      this.textures = new Map();
      this.frames = new Map();
      this._spriteInfo = new WeakMap();
      this.hidden = new Set();
      this.active = false;
      this.lastW = 0;
      this.lastH = 0;
      this._contextLost = false;
      this._onContextLost = (event) => {
        event.preventDefault();
        this._contextLost = true;
      };
      this._onContextRestored = () => {
        this._contextLost = false;
        try {
          this.renderer = new window.GeoWebRenderer(this.canvas);
          this.textures.clear();
          this.frames.clear();
          this._spriteInfo = new WeakMap();
          this.lastW = 0;
          this.lastH = 0;
        } catch (e) {}
      };
      this.canvas.addEventListener("webglcontextlost", this._onContextLost, false);
      this.canvas.addEventListener("webglcontextrestored", this._onContextRestored, false);
      this._syncRect();
    }

    _syncRect() {
      const c = this.game.canvas;
      if (!c) return;
      const r = c.getBoundingClientRect();
      const s = this.canvas.style;
      s.left = r.left + "px";
      s.top = r.top + "px";
      s.width = r.width + "px";
      s.height = r.height + "px";
    }

    _getTexture(texture) {
      if (!texture) return null;
      const source = texture.source && texture.source[0];
      const img = source && (source.image || source.canvas);
      if (!img) return null;
      const key = texture.key || "tex";
      let entry = this.textures.get(key);
      if (entry && entry.source === img) return entry;
      if (entry && entry.tex) {
        try { this.renderer.ctx.deleteTexture(entry.tex); } catch (e) {}
      }
      const tex = window.GeoWebRendererUtil.createTexture(this.renderer.ctx, img);
      entry = { tex, w: img.width || source.width || 1, h: img.height || source.height || 1, source: img };
      this.textures.set(key, entry);
      return entry;
    }

    _getFrame(frame) {
      if (!frame) return null;
      const key = (frame.texture && frame.texture.key || "") + "|" + (frame.name || "");
      let f = this.frames.get(key);
      if (f && f._src === frame) return f;
      const cutW = frame.cutWidth || frame.width || 0;
      const cutH = frame.cutHeight || frame.height || 0;
      if (!cutW || !cutH) return null;
      const realW = frame.realWidth || (frame.source && frame.source.width) || cutW;
      const realH = frame.realHeight || (frame.source && frame.source.height) || cutH;
      const sss = (frame.data && frame.data.spriteSourceSize) || null;
      const trimX = frame.x !== undefined ? frame.x : (sss ? sss.x : 0);
      const trimY = frame.y !== undefined ? frame.y : (sss ? sss.y : 0);
      f = {
        _src: frame,
        x: frame.cutX || 0,
        y: frame.cutY || 0,
        w: cutW,
        h: cutH,
        rotated: !!frame.rotated,
        realW,
        realH,
        trimX,
        trimY
      };
      this.frames.set(key, f);
      return f;
    }

    _hide(sprite) {
      if (!sprite || sprite._geowebHidden) return;
      if (typeof sprite.renderWebGL !== "function" && typeof sprite.renderCanvas !== "function") return;
      sprite._geowebOrigRenderWebGL = sprite.renderWebGL;
      sprite._geowebOrigRenderCanvas = sprite.renderCanvas;
      sprite._geowebHidden = true;
      sprite.renderWebGL = function () {};
      sprite.renderCanvas = function () {};
      this.hidden.add(sprite);
    }

    _restore(sprite) {
      if (!sprite || !sprite._geowebHidden) return;
      sprite.renderWebGL = sprite._geowebOrigRenderWebGL;
      sprite.renderCanvas = sprite._geowebOrigRenderCanvas;
      sprite._geowebHidden = false;
      delete sprite._geowebOrigRenderWebGL;
      delete sprite._geowebOrigRenderCanvas;
    }

    _restoreAll() {
      for (const sprite of this.hidden) this._restore(sprite);
      this.hidden.clear();
    }

    _isDrawable(sprite) {
      if (!sprite || !sprite.active || !sprite.visible) return false;
      if (sprite.alpha !== undefined && sprite.alpha <= 0.001) return false;
      if (!sprite.frame || !sprite.texture) return false;
      const type = sprite.type;
      return type === "Image" || type === "Sprite" || type === "TileSprite";
    }

    _drawSprite(sprite, container, H) {
      let info = this._spriteInfo.get(sprite);
      if (!info || info.frameSrc !== sprite.frame || info.texSrc !== sprite.texture) {
        const frame = this._getFrame(sprite.frame);
        const tex = this._getTexture(sprite.texture);
        if (!frame || !tex) return;
        info = { frameSrc: sprite.frame, texSrc: sprite.texture, frame, tex };
        this._spriteInfo.set(sprite, info);
      }
      const frame = info.frame;
      const tex = info.tex;
      const rawSX = sprite.scaleX !== undefined ? sprite.scaleX : 1;
      const rawSY = sprite.scaleY !== undefined ? sprite.scaleY : 1;
      const spriteFlipX = !!sprite.flipX;
      const spriteFlipY = !!sprite.flipY;
      const rot = sprite.rotation || 0;
      const originX = sprite.originX !== undefined ? sprite.originX : 0.5;
      const originY = sprite.originY !== undefined ? sprite.originY : 0.5;
      const displayOriginX = sprite.displayOriginX !== undefined ? sprite.displayOriginX : originX * frame.realW;
      const displayOriginY = sprite.displayOriginY !== undefined ? sprite.displayOriginY : originY * frame.realH;
      const csx = container ? (container.scaleX !== undefined ? container.scaleX : 1) : 1;
      const csy = container ? (container.scaleY !== undefined ? container.scaleY : 1) : 1;
      const cx = container ? (container.x || 0) : 0;
      const cy = container ? (container.y || 0) : 0;
      const crot = container ? (container.rotation || 0) : 0;
      const tint = sprite.isTinted ? sprite.tintTopLeft : 0xffffff;
      const blend = sprite.blendMode !== undefined ? sprite.blendMode : 0;
      let parentAlpha = 1;
      for (let pc = sprite.parentContainer; pc; pc = pc.parentContainer) {
        if (pc.alpha !== undefined) parentAlpha *= pc.alpha;
      }
      let geom = info.geom;
      // Static sprites keep the same inputs every frame; reuse their computed
      // quad instead of rebuilding the full transform each frame.
      if (!geom || geom.x !== sprite.x || geom.y !== sprite.y || geom.rot !== rot ||
          geom.sx !== rawSX || geom.sy !== rawSY || geom.fx !== spriteFlipX || geom.fy !== spriteFlipY ||
          geom.ox !== originX || geom.oy !== originY || geom.dox !== displayOriginX || geom.doy !== displayOriginY ||
          geom.csx !== csx || geom.csy !== csy || geom.cx !== cx || geom.cy !== cy || geom.crot !== crot ||
          geom.tint !== tint || geom.blend !== blend || geom.pa !== parentAlpha || geom.sa !== sprite.alpha) {
        const cutW = frame.w, cutH = frame.h;
        const realW = frame.realW, realH = frame.realH;
        // Match Phaser's WebGL batchSprite exactly. Flip flags offset the
        // trimmed rect and negate scale; negative scaleX/scaleY mirrors around
        // the display origin without that trim offset. Both cases must keep the
        // signed local centre, then mirror only the UVs in the quad.
        let baseLX = -displayOriginX + frame.trimX;
        let baseLY = -displayOriginY + frame.trimY;
        if (spriteFlipX) baseLX += -realW + 2 * displayOriginX;
        if (spriteFlipY) baseLY += -realH + 2 * displayOriginY;
        const signedSX = rawSX * (spriteFlipX ? -1 : 1);
        const signedSY = rawSY * (spriteFlipY ? -1 : 1);
        const lx = signedSX * (baseLX + cutW / 2);
        const ly = signedSY * (baseLY + cutH / 2);
        const sx = Math.abs(rawSX);
        const sy = Math.abs(rawSY);
        let flipX = signedSX < 0;
        let flipY = signedSY < 0;
        const cos = rot ? Math.cos(rot) : 1;
        const sin = rot ? Math.sin(rot) : 0;
        let px = sprite.x + lx * cos - ly * sin;
        let py = sprite.y + lx * sin + ly * cos;
        let worldRot = rot;
        let worldSX = sx, worldSY = sy;
        if (container) {
          const ccos = crot ? Math.cos(crot) : 1;
          const csin = crot ? Math.sin(crot) : 0;
          const wx = px * csx, wy = py * csy;
          px = cx + wx * ccos - wy * csin;
          py = cy + wx * csin + wy * ccos;
          // A mirrored container (negative X or Y scale) reflects child
          // rotations; with one negative axis the combined angle is crot - rot.
          worldRot = (csx * csy < 0) ? (crot - rot) : (rot + crot);
          worldSX = sx * csx;
          worldSY = sy * csy;
          if (worldSX < 0) { worldSX = -worldSX; flipX = !flipX; }
          if (worldSY < 0) { worldSY = -worldSY; flipY = !flipY; }
        }
        geom = {
          x: sprite.x, y: sprite.y, rot, sx: rawSX, sy: rawSY, fx: spriteFlipX, fy: spriteFlipY,
          ox: originX, oy: originY, dox: displayOriginX, doy: displayOriginY,
          csx, csy, cx, cy, crot, tint, blend, pa: parentAlpha, sa: sprite.alpha,
          px, py, w: cutW * worldSX, h: cutH * worldSY, worldRot, flipX, flipY,
          cr: ((tint >> 16) & 255) / 255, cg: ((tint >> 8) & 255) / 255, cb: (tint & 255) / 255,
          a: (sprite.alpha !== undefined ? sprite.alpha : 1) * parentAlpha
        };
        info.geom = geom;
      }
      this.renderer.draw(tex.tex, tex.w, tex.h, frame, geom.px, H - geom.py, geom.w, geom.h, -geom.worldRot, geom.cr, geom.cg, geom.cb, geom.a, geom.blend, geom.flipX, geom.flipY);
    }

    _drawBackground(H) {
      const bg = this.scene._bg;
      if (!bg || !bg.visible || bg.alpha <= 0.001) return;
      this._hide(bg);
      // TileSprite.texture is its own fill canvas; the repeating tile is
      // displayTexture/displayFrame (the mirrored background image).
      const srcTex = bg.displayTexture || bg.texture;
      const tex = this._getTexture(srcTex);
      if (!tex) return;
      const df = bg.displayFrame || null;
      const fw = (df && df.cutWidth) || tex.w, fh = (df && df.cutHeight) || tex.h;
      const tsx = bg.tileScaleX !== undefined ? bg.tileScaleX : 1;
      const tsy = bg.tileScaleY !== undefined ? bg.tileScaleY : 1;
      const tileW = fw * tsx, tileH = fh * tsy;
      if (tileW <= 0 || tileH <= 0) return;
      const bw = bg.width || this.scene.game.canvas.width;
      const bh = bg.height || this.scene.game.canvas.height;
      const offX = -(bg.tilePositionX || 0) * tsx;
      const offY = -(bg.tilePositionY || 0) * tsy;
      let startX = offX - Math.floor(offX / tileW) * tileW;
      let startY = offY - Math.floor(offY / tileH) * tileH;
      if (startX > 0) startX -= tileW;
      if (startY > 0) startY -= tileH;
      const tint = bg.isTinted ? bg.tintTopLeft : 0xffffff;
      const r = ((tint >> 16) & 255) / 255;
      const g = ((tint >> 8) & 255) / 255;
      const b = (tint & 255) / 255;
      const a = bg.alpha !== undefined ? bg.alpha : 1;
      const bgRot = bg.rotation || 0;
      const bgSX = bg.scaleX !== undefined ? bg.scaleX : 1;
      const bgSY = bg.scaleY !== undefined ? bg.scaleY : 1;
      const cos = Math.cos(bgRot), sin = Math.sin(bgRot);
      const flipX = !!bg.flipX;
      const fullFrame = { x: (df && df.cutX) || 0, y: (df && df.cutY) || 0, w: fw, h: fh, rotated: false };
      for (let ty = startY; ty < bh; ty += tileH) {
        for (let tx = startX; tx < bw; tx += tileW) {
          const lx = (tx + tileW / 2) * bgSX;
          const ly = (ty + tileH / 2) * bgSY;
          const px = (bg.x || 0) + lx * cos - ly * sin;
          const py = (bg.y || 0) + lx * sin + ly * cos;
          this.renderer.draw(tex.tex, tex.w, tex.h, fullFrame, px, H - py, tileW * Math.abs(bgSX), tileH * Math.abs(bgSY), -bgRot, r, g, b, a, 0, flipX, false);
        }
      }
    }

    _drawLevelSprites(L, H) {
      const drawList = (list, container) => {
        if (!list) return;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          if (!this._isDrawable(s)) continue;
          this._hide(s);
          this._drawSprite(s, container, H);
        }
      };
      const fc = L._flatContainers;
      const additiveVisible = L.additiveContainer && L.additiveContainer.visible;
      const normalVisible = L.container && L.container.visible;
      if (L._flatDepth && fc) {
        if (fc.additive && fc.additive.visible && additiveVisible) drawList(fc.additive.list, L.additiveContainer);
        if (fc.normal && fc.normal.visible && normalVisible) drawList(fc.normal.list, L.container);
        return;
      }
      const sections = L._sectionContainers || [];
      for (let i = 0; i < sections.length; i++) {
        const sc = sections[i];
        if (!sc) continue;
        if (sc.additive && sc.additive.visible && additiveVisible) drawList(sc.additive.list, L.additiveContainer);
        if (sc.normal && sc.normal.visible && normalVisible) drawList(sc.normal.list, L.container);
      }
    }

    _drawGround(L, H) {
      const drawList = (tiles) => {
        if (!tiles) return;
        for (const tile of tiles) {
          if (!tile || !tile.visible) continue;
          this._hide(tile);
          this._drawSprite(tile, null, H);
        }
      };
      drawList(L._groundTiles);
      drawList(L._ceilingTiles);
      drawList(L._ground2Tiles);
      drawList(L._ceiling2Tiles);
      for (const line of [L._groundLine, L._ceilingLine, L._groundShadowL, L._groundShadowR, L._ceilingShadowL, L._ceilingShadowR]) {
        if (!line || !line.visible) continue;
        this._hide(line);
        this._drawSprite(line, null, H);
      }
    }

    _drawEmitter(em, bucketDepth, H) {
      if (!em || !em.scene) return;
      this._hide(em);
      if (!em.visible || (em.alpha !== undefined && em.alpha <= 0.001)) return;
      const alive = em.alive;
      if (!alive || !alive.length) return;
      if (!this._particleFrames) this._particleFrames = new WeakMap();
      const blend = em.blendMode !== undefined ? em.blendMode : 0;
      const esx = em.scaleX !== undefined ? em.scaleX : 1;
      const esy = em.scaleY !== undefined ? em.scaleY : 1;
      for (let i = 0; i < alive.length; i++) {
        const p = alive[i];
        if (!p || !p.frame) continue;
        const pAlpha = p.alpha !== undefined ? p.alpha : 1;
        if (pAlpha <= 0.001) continue;
        let entry = this._particleFrames.get(p.frame);
        if (!entry || entry.frameSrc !== p.frame || (p.frame.texture && entry.texSrc !== p.frame.texture)) {
          const frame = this._getFrame(p.frame);
          const tex = frame ? this._getTexture(p.frame.texture) : null;
          if (!frame || !tex) continue;
          entry = { frameSrc: p.frame, texSrc: p.frame.texture, frame, tex };
          this._particleFrames.set(p.frame, entry);
        }
        const frame = entry.frame, tex = entry.tex;
        let lx = (p.x || 0) * esx;
        let ly = (p.y || 0) * esy;
        if (em.rotation) {
          const c = Math.cos(em.rotation), s = Math.sin(em.rotation);
          const tx = lx * c - ly * s;
          ly = lx * s + ly * c;
          lx = tx;
        }
        lx += em.x || 0;
        ly += em.y || 0;
        let a = pAlpha * (em.alpha !== undefined ? em.alpha : 1);
        let sx = (p.scaleX !== undefined ? p.scaleX : 1) * esx;
        let sy = (p.scaleY !== undefined ? p.scaleY : 1) * esy;
        let rot = (p.rotation || 0) + (em.rotation || 0);
        let flipX = false, flipY = false;
        for (let pc = em.parentContainer; pc; pc = pc.parentContainer) {
          const csx = pc.scaleX !== undefined ? pc.scaleX : 1;
          const csy = pc.scaleY !== undefined ? pc.scaleY : 1;
          const crot = pc.rotation || 0;
          const ccos = crot ? Math.cos(crot) : 1;
          const csin = crot ? Math.sin(crot) : 0;
          const wx = lx * csx, wy = ly * csy;
          lx = (pc.x || 0) + wx * ccos - wy * csin;
          ly = (pc.y || 0) + wx * csin + wy * ccos;
          if (sx < 0) sx = -sx;
          if (sy < 0) sy = -sy;
          sx *= csx; sy *= csy;
          if (sx < 0) { sx = -sx; flipX = !flipX; }
          if (sy < 0) { sy = -sy; flipY = !flipY; }
          rot = (csx * csy < 0) ? (crot - rot) : (rot + crot);
          if (pc.alpha !== undefined) a *= pc.alpha;
        }
        const tint = Number.isFinite(p.tint) ? p.tint : 0xffffff;
        const r = ((tint >> 16) & 255) / 255;
        const g = ((tint >> 8) & 255) / 255;
        const b = (tint & 255) / 255;
        this.renderer.draw(tex.tex, tex.w, tex.h, frame, lx, H - ly, frame.w * Math.abs(sx), frame.h * Math.abs(sy), -rot, r, g, b, a, blend, flipX, flipY);
      }
    }

    _drawDynamicLayer(L, H) {
      const items = [];
      for (const player of [this.scene._player, this.scene._player2]) {
        if (!player) continue;
        for (const layer of (player._allLayers || [])) {
          const s = layer && layer.sprite ? layer.sprite : layer;
          if (s && this._isDrawable(s)) items.push({ depth: s.depth || 0, sprite: s });
        }
        for (const flame of (player._swingFlames || [])) {
          const s = flame && flame.sprite ? flame.sprite : flame;
          if (s && this._isDrawable(s)) items.push({ depth: s.depth || 0, sprite: s });
        }
      }
      const emitters = [];
      const seen = new Set();
      const addEmitter = (o) => {
        if (o && o.type === "ParticleEmitter" && o.scene && !seen.has(o)) {
          seen.add(o);
          emitters.push(o);
        }
      };
      // Never walk into the level art containers: their nested section/flat
      // containers hold every sprite in the level (64k+ in Apple Pro Max).
      const artContainers = new Set();
      if (L) {
        if (L.container) artContainers.add(L.container);
        if (L.additiveContainer) artContainers.add(L.additiveContainer);
        if (L.topContainer) artContainers.add(L.topContainer);
        const sections = L._sectionContainers || [];
        for (let i = 0; i < sections.length; i++) {
          const sc = sections[i];
          if (!sc) continue;
          if (sc.normal) artContainers.add(sc.normal);
          if (sc.additive) artContainers.add(sc.additive);
        }
        const fc = L._flatContainers;
        if (fc) {
          if (fc.normal) artContainers.add(fc.normal);
          if (fc.additive) artContainers.add(fc.additive);
        }
      }
      const scan = (list, depth) => {
        if (!list) return;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (!o) continue;
          if (o.type === "ParticleEmitter") {
            addEmitter(o);
          } else if (depth > 0 && Array.isArray(o.list) && !artContainers.has(o) && o.list.length <= 128) {
            scan(o.list, depth - 1);
          }
        }
      };
      scan(this.scene.children.list, 2);
      if (L) {
        // Level-owned emitters: registered emitters (pads, portals, coins) plus
        // direct children of the top/additive containers.
        if (Array.isArray(L._cullableEmitters)) {
          for (let i = 0; i < L._cullableEmitters.length; i++) addEmitter(L._cullableEmitters[i]);
        }
        if (Array.isArray(L._coinParticleEmitters)) {
          for (let i = 0; i < L._coinParticleEmitters.length; i++) addEmitter(L._coinParticleEmitters[i]);
        }
        scan(L.topContainer && L.topContainer.list, 0);
        scan(L.additiveContainer && L.additiveContainer.list, 0);
      }
      for (let i = 0; i < emitters.length; i++) {
        const em = emitters[i];
        let depth = em.depth || 0;
        let pc = em.parentContainer;
        for (; pc; pc = pc.parentContainer) {
          if (pc === L.container || pc === L.additiveContainer) { depth = -1000 + depth; break; }
          if (pc === L.topContainer) { depth = 1000 + depth; break; }
          depth += pc.depth || 0;
        }
        items.push({ depth, emitter: em });
      }
      items.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.sprite) {
          this._hide(it.sprite);
          this._drawSprite(it.sprite, null, H);
        } else {
          this._drawEmitter(it.emitter, it.depth, H);
        }
      }
    }

    render() {
      if (this._contextLost) return;
      const scene = this.scene;
      const L = scene && scene._level;
      const gameCanvas = this.game && this.game.canvas;
      if (!scene || !L || !gameCanvas) return;
      const shouldBeActive = !window.isEditor && !scene._menuActive && !(scene._levelSelectOverlay && scene._levelSelectOverlay.active) && !!L.container && L.container.visible;
      if (!shouldBeActive) {
        if (this.active) {
          this._restoreAll();
          this.active = false;
          this.canvas.style.display = "none";
        }
        return;
      }
      this.active = true;
      this.canvas.style.display = "block";
      this._syncRect();
      const canvasW = gameCanvas.width, canvasH = gameCanvas.height;
      if (canvasW <= 0 || canvasH <= 0) return;
      // In 480p mode Phaser shrinks the canvas but keeps the 1138x640 game
      // projection. Draw the overlay at the smaller target and scale the
      // geometryworld camera by the same factor so nothing is cropped.
      const baseW = scene._autoQualityBaseW || canvasW;
      const baseH = scene._autoQualityBaseH || canvasH;
      if (canvasW !== this.lastW || canvasH !== this.lastH) {
        this.renderer.resize(canvasW, canvasH);
        this.lastW = canvasW; this.lastH = canvasH;
      }
      const scale = Math.min(canvasW / baseW, canvasH / baseH) || 1;
      const r = this.renderer;
      r.camera = { x: baseW / 2, y: baseH / 2, scale };
      r.begin();

      // Background and level art are drawn in screen pixels, y-up.
      this._drawBackground(baseH);

      this._drawLevelSprites(L, baseH);

      // Ground sits above level art in TTG Dash's depth order.
      this._drawGround(L, baseH);

      // Draw player icon layers and particle emitters in the same WebGL batch
      // so they do not pay for separate Phaser draw batches. UI stays on Phaser.
      if (!window.isEditor) this._drawDynamicLayer(L, baseH);

      r.flush();
    }

    destroy() {
      this._restoreAll();
      if (this.canvas) {
        this.canvas.removeEventListener("webglcontextlost", this._onContextLost, false);
        this.canvas.removeEventListener("webglcontextrestored", this._onContextRestored, false);
      }
      if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
      if (this.renderer) this.renderer.destroy();
      this.textures.clear();
      this.frames.clear();
    }
  }

  window.GeoWebLevelLayer = GeoWebLevelLayer;
})();
