class Collider {
  constructor(objType, xPos, yPos, width, height, rotation = 0) {
    this.type = objType;
    this.x = xPos;
    this.y = yPos;
    this.w = width;
    this.h = height;
    this.activated = false;
    this.rotationDegrees = rotation;
    this.slopeAngleDeg = 0;
    this.slopeDir = 1;
    this.slopeIsFilled = false;
    this.slopeFlipY = false;
    this.hypoAx = 0; this.hypoAy = 0;
    this.hypoBx = 0; this.hypoBy = 0;
    this.rightAx = 0; this.rightAy = 0;
    this.slopeSolidBelow = true;
  }
  getSlopeSurfaceY(worldX) {
    if (this.type !== slopeType) return null;
    const ax = this.x + this.hypoAx, ay = this.y + this.hypoAy;
    const bx = this.x + this.hypoBx, by = this.y + this.hypoBy;
    const lo = ax <= bx ? { x: ax, y: ay } : { x: bx, y: by };
    const hi = ax <= bx ? { x: bx, y: by } : { x: ax, y: ay };
    if (hi.x - lo.x < 0.01) return null;
    if (worldX < lo.x || worldX > hi.x) return null;
    const t = (worldX - lo.x) / (hi.x - lo.x);
    return lo.y + t * (hi.y - lo.y);
  }
  getSlopeAngleRad() {
    if (this.type !== slopeType) return 0;
    return Math.atan2(this.hypoBy - this.hypoAy, this.hypoBx - this.hypoAx);
  }
  usesFloorLanding(gravityFlipped) {
    return this.isSolidBelowSurface(gravityFlipped);
  }
  isSolidBelowSurface(gravityFlipped) {
    return this.slopeSolidBelow !== gravityFlipped;
  }
  isSlopeSolidAt(worldX, worldY, gravityFlipped = false) {
    if (this.type !== slopeType) return false;
    const halfW = this.w / 2;
    const halfH = this.h / 2;
    const left = this.x - halfW;
    const right = this.x + halfW;
    const bboxBottom = this.y - halfH;
    const bboxTop = this.y + halfH;
    if (worldX < left || worldX > right || worldY < bboxBottom || worldY > bboxTop) {
      return false;
    }
    if (this.slopeIsFilled) {
      return true;
    }
    const surfaceY = this.getSlopeSurfaceY(worldX);
    if (surfaceY === null) return false;
    return this.isSolidBelowSurface(gravityFlipped) ? worldY < surfaceY : worldY > surfaceY;
  }
  getSlopeBackWallSide(gravityFlipped = false) {
    let leftWall = this.slopeDir > 0;
    if (!this.isSolidBelowSurface(gravityFlipped)) leftWall = !leftWall;
    return leftWall ? "left" : "right";
  }
}
const ldm_object = new Set([
  503,505,504,1888,1887,1012,1013,1011,1886,1762,1763,1761,1269,1760,1270,1271,1274,1272,1273,1764,1765,1766,1767,1769,1292,1758,1291,1293,1759,1051,1058,1060,1752,1050,1052,1059,1061
]);
 
function _decodeTextObjectString(value) {
  if (value === undefined || value === null) return "";
  const raw = String(value);
  if (raw === "") return "";
  try {
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(raw)) return raw;
    let base64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) base64 += "=";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (err) {
    return raw;
  }
}
 
function _encodeTextObjectString(value) {
  const bytes = new TextEncoder().encode(String(value ?? ""));
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
 
const LEGACY_COLOR_TRIGGER_CHANNELS = {
  104: 1002,
  105: 1004,
  221: 1,
  717: 2,
  718: 3,
  743: 4,
  744: 1003,
  899: 1,
  900: 1009,
  915: 1002
};
window.GD_LEGACY_COLOR_TRIGGER_CHANNELS = LEGACY_COLOR_TRIGGER_CHANNELS;

const LEGACY_19_COLOR_CHANNELS = {
  1: 1005,
  2: 1006,
  3: 1,
  4: 2,
  5: 1007,
  6: 3,
  7: 4,
  8: 1003
};

function parseObject(objectString) {
  let objectParts = objectString.split(",");
  let objectData = {};
  for (let index = 0; index + 1 < objectParts.length; index += 2) {
    let key = objectParts[index];
    let value = objectParts[index + 1];
    objectData[key] = value;
  }
  let objectId = parseInt(objectData[1] || "0", 10);
  const readScale = (raw) => {
    const value = parseFloat(raw);
    return Number.isFinite(value) && value !== 0 ? value : null;
  };
  const uniformScale = readScale(objectData[32]) ?? 1;
  const objectScaleX = readScale(objectData[128]) ?? uniformScale;
  const objectScaleY = readScale(objectData[129]) ?? uniformScale;
  let objectColor1 = parseInt(objectData[21] || "0", 10);
  let objectColor2 = parseInt(objectData[22] || "0", 10);
  const legacyColorId = LEGACY_19_COLOR_CHANNELS[parseInt(objectData[19] || "0", 10)];
  if (legacyColorId !== undefined) {
    objectColor1 = legacyColorId;
    objectColor2 = 0;
  }
  const rawGroupValues = [];
  const readFloat = (key, fallback) => {
    const value = parseFloat(objectData[key]);
    return Number.isFinite(value) ? value : fallback;
  };
  const addRawGroups = (rawValue) => {
    String(rawValue ?? "")
      .split(".")
      .map(value => parseInt(value, 10))
      .filter(value => Number.isFinite(value) && value > 0)
      .forEach(value => rawGroupValues.push(value));
  };
  addRawGroups(objectData[33]);
  addRawGroups(objectData[57]);
  const groupString = [...new Set(rawGroupValues)].join(".");

  const baseRotation = readFloat(6, 0);
  const rotationX = readFloat(131, baseRotation);
  const rotationY = readFloat(132, baseRotation);
  

  const warp = ((rotationY - rotationX) % 360 + 540) % 360 - 180;
  const rotation = rotationX + warp / 2;

  if (objectId === 0) {
    return null;
  } else {
    return {
      id: objectId,
      x: parseFloat(objectData[2] || "0"),
      y: parseFloat(objectData[3] || "0"),
      flipX: objectData[4] === "1",
      flipY: objectData[5] === "1",
      rot: rotation,
      scale: objectData[32] !== undefined ? uniformScale : (objectScaleX + objectScaleY) / 2,
      scaleX: objectScaleX,
      scaleY: objectScaleY,
      warp: warp,
      editorLayer: parseInt(objectData[20] || "0", 10),
      zLayer: parseInt(objectData[24] || "0", 10),
      zOrder: parseInt(objectData[25] || "0", 10),
      editorLayer2: parseInt(objectData[61] || "0", 10),
      groups: groupString,
      color1: objectColor1,
      color2: objectColor2,
      text: _decodeTextObjectString(objectData[31] ?? objectData["31"] ?? ""),
      gameMode: parseInt(objectData['kA2'] ?? '0', 10),
      miniMode: parseInt(objectData['kA3'] ?? '0', 10),
      speed: parseInt(objectData['kA4'] ?? '0', 10),
      dualMode: parseInt(objectData['kA8'] ?? '0', 10),
      mirrored: parseInt(objectData['kA28'] ?? '0', 10),
      flipGravity: '1' === (objectData['kA11'] ?? '0'),
      _raw: objectData
    };
  }
}
function parseLevel(levelString) {
  let decompressedString = null;
  levelString = String(levelString ?? "").replace(/^\uFEFF/, "").replace(/\0+$/g, "").trim();
  try{
    decompressedString = function (compressedString) {
      let getBase64 = function (compressedString) {
        let lessCluttered = compressedString.replace(/-/g, "+").replace(/_/g, "/");
        while (lessCluttered.length % 4 != 0) {
          lessCluttered += "=";
        }
        return lessCluttered;
      }(compressedString.trim());
      let decryptedString = atob(getBase64);
      let rawBytes = new Uint8Array(decryptedString.length);
      for (let byteStr = 0; byteStr < decryptedString.length; byteStr++) {
        rawBytes[byteStr] = decryptedString.charCodeAt(byteStr);
      }
      let inflatedBytes = pako.inflate(rawBytes);
      return new TextDecoder().decode(inflatedBytes);
    }(levelString);
  } catch(InvalidCharacterError) {
    decompressedString = levelString;
  }
  let stringParts = decompressedString.split(";");
  let settings = stringParts.length > 0 ? stringParts[0] : "";
  let objects = [];
  for (let id = 1; id < stringParts.length; id++) {
    if (stringParts[id].length === 0) {
      continue;
    }
    let object = parseObject(stringParts[id]);
    if (object) {
      objects.push(object);
    }
  }
  return {
    settings: settings,
    objects: objects
  };
 
}
function triggerIsInfinite(duration) {
  return Number(duration) === -1;
}
function triggerDuration(duration) {
  return normalizeTriggerDuration(duration);
}
function triggerProgress(duration, elapsedSeconds) {
  const d = Number(duration);
  if (d === -1) return elapsedSeconds;
  if (d > 0) return Math.min(elapsedSeconds / d, 1);
  return 1;
}
function triggerSample(type, rate, duration, progress) {
  if (triggerIsInfinite(duration)) return progress;
  return Easing.sample(type, rate, progress);
}
function triggerSampleClamped(type, rate, duration, progress) {
  if (triggerIsInfinite(duration)) return Math.min(progress, 1);
  return Easing.sample(type, rate, progress);
}
function getBackgroundTextureIndex(backgroundSetting) {
  const parsedBackgroundId = parseInt(String(backgroundSetting ?? "1"), 10);
  const gdBackgroundId = isNaN(parsedBackgroundId) || parsedBackgroundId <= 1 ? 1 : parsedBackgroundId;
  return gdBackgroundId - 1;
}
 
function getBackgroundDisplayId(backgroundSetting) {
  const parsedBackgroundId = parseInt(String(backgroundSetting ?? "1"), 10);
  const gdBackgroundId = isNaN(parsedBackgroundId) || parsedBackgroundId <= 1 ? 1 : parsedBackgroundId;
  return String(gdBackgroundId).padStart(2, "0");
}
 
function getGroundTextureId(groundSetting) {
  const parsedGroundId = parseInt(String(groundSetting ?? "1"), 10);
  const textureIndex = isNaN(parsedGroundId) || parsedGroundId <= 1 ? 0 : parsedGroundId - 1;
  return String(textureIndex).padStart(2, "0");
}
 
const PERSP_LINE_FRAME_OFFSET_Y = { block008_topcolor_15: -9.5 };
function hasInvisibleObjectVisual(objectDef) {
  if (!objectDef) return false;
  const hasInvisibleFrame = frame => typeof frame === "string"
    && frame.startsWith("invis_");
  return hasInvisibleFrame(objectDef.frame)
    || hasInvisibleFrame(objectDef.glow_frame)
    || (objectDef.children || []).some(child => hasInvisibleFrame(child?.frame));
}
function hasInvisibleOutlineVisual(objectDef) {
  if (!objectDef) return false;
  const hasInvisibleOutlineFrame = frame => typeof frame === "string"
    && frame.startsWith("invisibleOutline_");
  return hasInvisibleOutlineFrame(objectDef.frame)
    || hasInvisibleOutlineFrame(objectDef.glow_frame)
    || (objectDef.children || []).some(child => hasInvisibleOutlineFrame(child?.frame));
}
const solidType = "solid";
const hazardType = "hazard";
const decoType = "deco";
const coinType = "coin";
const portalType = "portal";
const padType = "pad";
const ringType = "ring";
const triggerType = "trigger";
const speedType = "speed";
const slopeType = "slope";
const dBlockType = "dblock";
const sBlockType = "sblock";
const hBlockType = "hblock";
const J_BLOCK_OBJECT_ID = 1813;
const S_BLOCK_OBJECT_ID = 1829;
const H_BLOCK_OBJECT_ID = 1859;
const LETTER_BLOCK_IDS = new Set([J_BLOCK_OBJECT_ID, S_BLOCK_OBJECT_ID, H_BLOCK_OBJECT_ID]);
const _SLOPE_DATA = {
  289:{gw:1,gh:1,angle:45,sq:false,dir:1}, 291:{gw:2,gh:1,angle:22.5,sq:false,dir:-1},
  294:{gw:1,gh:1,angle:45,sq:false},295:{gw:2,gh:1,angle:22.5,sq:false},
  296:{gw:0.367,gh:0.433,angle:45,sq:true},297:{gw:0.967,gh:0.45,angle:45,sq:true},
  299:{gw:1,gh:1,angle:45,sq:false},301:{gw:2,gh:1,angle:22.5,sq:false},
  305:{gw:1,gh:1,angle:45,sq:false},307:{gw:2,gh:1,angle:22.5,sq:false},
  349:{gw:1,gh:1,angle:45,sq:false},351:{gw:2,gh:1,angle:22.5,sq:false},
  673:{gw:1,gh:1,angle:45,sq:false},674:{gw:2,gh:1,angle:22.5,sq:false},
  309:{gw:1,gh:1,angle:45,sq:false},311:{gw:2,gh:1,angle:22.5,sq:false},
  315:{gw:1,gh:1,angle:45,sq:false},317:{gw:2,gh:1,angle:22.5,sq:false},
  321:{gw:1,gh:1,angle:45,sq:false},323:{gw:2,gh:1,angle:22.5,sq:false},
  324:{gw:1,gh:1,angle:45,sq:true},325:{gw:1,gh:1,angle:45,sq:true},
  326:{gw:1,gh:1,angle:45,sq:false},327:{gw:2,gh:1,angle:22.5,sq:false},
  328:{gw:0.733,gh:0.733,angle:45,sq:true},329:{gw:1.433,gh:0.733,angle:22.5,sq:true},
  331:{gw:1,gh:1,angle:45,sq:false},333:{gw:2,gh:1,angle:22.5,sq:false},
  337:{gw:1,gh:1,angle:45,sq:false},339:{gw:2,gh:1,angle:22.5,sq:false},
  343:{gw:1,gh:1,angle:45,sq:false},345:{gw:2,gh:1,angle:22.5,sq:false},
  353:{gw:1,gh:1,angle:45,sq:false},355:{gw:2,gh:1,angle:22.5,sq:false},
  358:{gw:1,gh:1,angle:45,sq:true},
  363:{gw:1,gh:1,angle:45,sq:false},364:{gw:2,gh:1,angle:22.5,sq:false},
  366:{gw:1,gh:1,angle:45,sq:false},367:{gw:2,gh:1,angle:22.5,sq:false},
  371:{gw:1,gh:1,angle:45,sq:false},372:{gw:2,gh:1,angle:22.5,sq:false},
  483:{gw:1,gh:1,angle:45,sq:false},484:{gw:2,gh:1,angle:22.5,sq:false},
  492:{gw:1,gh:1,angle:45,sq:false},493:{gw:2,gh:1,angle:22.5,sq:false},
  651:{gw:1,gh:1,angle:45,sq:false},652:{gw:2,gh:1,angle:22.5,sq:false},
  665:{gw:1,gh:1,angle:45,sq:false},666:{gw:2,gh:1,angle:22.5,sq:false},
  681:{gw:1,gh:1,angle:45,sq:false},682:{gw:2,gh:1,angle:22.5,sq:false},
  683:{gw:1,gh:1,angle:45,sq:false},684:{gw:2,gh:1,angle:22.5,sq:false},
  685:{gw:0.85,gh:0.85,angle:45,sq:false},686:{gw:1.85,gh:0.933,angle:22.5,sq:false},
  687:{gw:1,gh:1,angle:45,sq:false},688:{gw:2,gh:1,angle:22.5,sq:false},
  689:{gw:1,gh:1,angle:45,sq:false},690:{gw:2,gh:1,angle:22.5,sq:false},
  691:{gw:1,gh:1,angle:45,sq:false},692:{gw:2,gh:1,angle:22.5,sq:false},
  693:{gw:1,gh:1,angle:45,sq:false},694:{gw:2,gh:1,angle:22.5,sq:false},
  695:{gw:1,gh:1,angle:45,sq:false},696:{gw:2,gh:1,angle:22.5,sq:false},
  697:{gw:1,gh:1,angle:45,sq:false},698:{gw:2,gh:1,angle:22.5,sq:false},
  699:{gw:0.85,gh:0.85,angle:45,sq:false},700:{gw:1.85,gh:0.933,angle:22.5,sq:false},
  701:{gw:1,gh:1,angle:45,sq:false},702:{gw:2,gh:1,angle:22.5,sq:false},
  703:{gw:1,gh:1,angle:45,sq:false},704:{gw:2,gh:1,angle:22.5,sq:false},
  705:{gw:0.767,gh:0.767,angle:45,sq:false},706:{gw:1.733,gh:0.883,angle:22.5,sq:false},
  707:{gw:1,gh:1,angle:45,sq:false},708:{gw:2,gh:1,angle:22.5,sq:false},
  709:{gw:1,gh:1,angle:45,sq:false},710:{gw:2,gh:1,angle:22.5,sq:false},
  711:{gw:1,gh:1,angle:45,sq:false},712:{gw:2,gh:1,angle:22.5,sq:false},
  713:{gw:1,gh:1,angle:45,sq:false},714:{gw:2,gh:1,angle:22.5,sq:false},
  715:{gw:1,gh:1,angle:45,sq:false},716:{gw:2,gh:1,angle:22.5,sq:false},
  726:{gw:1,gh:1,angle:45,sq:false},727:{gw:2,gh:1,angle:22.5,sq:false},
  728:{gw:1,gh:1,angle:45,sq:false},729:{gw:2,gh:1,angle:22.5,sq:false},
  730:{gw:1,gh:1,angle:45,sq:false},731:{gw:2,gh:1,angle:22.5,sq:false},
  732:{gw:1,gh:1,angle:45,sq:false},733:{gw:2,gh:1,angle:22.5,sq:false},
  762:{gw:0.617,gh:0.583,angle:45,sq:false},763:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  764:{gw:1,gh:1,angle:45,sq:true},765:{gw:1,gh:1,angle:45,sq:true},766:{gw:1,gh:1,angle:45,sq:true},
  771:{gw:0.617,gh:0.583,angle:45,sq:false},772:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  773:{gw:0.9,gh:0.817,angle:45,sq:true},774:{gw:1,gh:0.85,angle:45,sq:true},775:{gw:0.867,gh:0.35,angle:22.5,sq:true},
  826:{gw:1,gh:1,angle:45,sq:false},827:{gw:1,gh:1,angle:45,sq:false},
  828:{gw:2,gh:1,angle:22.5,sq:false},829:{gw:2,gh:1,angle:22.5,sq:false},
  830:{gw:1,gh:1,angle:45,sq:true},831:{gw:1,gh:1,angle:45,sq:true},832:{gw:1,gh:1,angle:45,sq:true},833:{gw:1,gh:1,angle:45,sq:true},
  877:{gw:1,gh:1,angle:45,sq:false},878:{gw:2,gh:1,angle:22.5,sq:false},
  886:{gw:1,gh:1,angle:45,sq:false},887:{gw:2,gh:1,angle:22.5,sq:false},
  888:{gw:1,gh:1,angle:45,sq:false},889:{gw:2,gh:1,angle:22.5,sq:false},
  895:{gw:1,gh:1,angle:45,sq:false},896:{gw:2,gh:1,angle:22.5,sq:false},
  960:{gw:0.617,gh:0.583,angle:45,sq:false},961:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  964:{gw:1,gh:1,angle:45,sq:true},965:{gw:1,gh:1,angle:45,sq:true},966:{gw:1,gh:1,angle:45,sq:true},
  969:{gw:0.617,gh:0.583,angle:45,sq:false},970:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  971:{gw:0.9,gh:0.817,angle:45,sq:true},972:{gw:1,gh:0.85,angle:45,sq:true},973:{gw:0.867,gh:0.35,angle:22.5,sq:true},
  1014:{gw:1,gh:1,angle:45,sq:false},1015:{gw:2,gh:1,angle:22.5,sq:false},
  1016:{gw:1,gh:1,angle:45,sq:true},1017:{gw:1.008,gh:1,angle:45,sq:true},1018:{gw:1,gh:0.517,angle:22.5,sq:true},
  1033:{gw:0.617,gh:0.583,angle:45,sq:false},1034:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  1035:{gw:1,gh:1,angle:45,sq:true},1036:{gw:1,gh:1,angle:45,sq:true},
  1037:{gw:0.617,gh:0.583,angle:45,sq:false},1038:{gw:1.283,gh:0.6,angle:22.5,sq:false},
  1039:{gw:1,gh:1,angle:45,sq:true},1040:{gw:1,gh:1,angle:45,sq:true},
  1041:{gw:1,gh:1,angle:45,sq:false},1042:{gw:2,gh:1,angle:22.5,sq:false},
  1043:{gw:1,gh:1,angle:45,sq:false},1044:{gw:2,gh:1,angle:22.5,sq:false},
  1091:{gw:1,gh:1,angle:45,sq:false},1092:{gw:2,gh:1,angle:22.5,sq:false},
  1093:{gw:1,gh:1,angle:45,sq:true},1094:{gw:1,gh:1,angle:45,sq:true},1108:{gw:2,gh:1,angle:22.5,sq:false},
  1187:{gw:0.767,gh:0.767,angle:45,sq:false},1188:{gw:1.517,gh:0.767,angle:22.5,sq:false},
  1189:{gw:1,gh:1,angle:45,sq:true},1190:{gw:1,gh:1,angle:45,sq:true},
  1198:{gw:1,gh:1,angle:45,sq:false},1199:{gw:2,gh:1,angle:22.5,sq:false},
  1200:{gw:0.267,gh:0.267,angle:45,sq:true},1201:{gw:0.517,gh:0.267,angle:22.5,sq:true},
  1256:{gw:1,gh:1,angle:45,sq:false},1257:{gw:2,gh:1,angle:22.5,sq:false},
  1258:{gw:1,gh:1,angle:45,sq:false},1259:{gw:2,gh:1,angle:22.5,sq:false},
  1305:{gw:0.617,gh:0.583,angle:45,sq:false},1306:{gw:1.3,gh:0.6,angle:22.5,sq:false},
  1307:{gw:0.683,gh:0.6,angle:45,sq:true},1308:{gw:1,gh:0.617,angle:45,sq:true},1309:{gw:0.267,gh:0.117,angle:22.5,sq:true},
  1316:{gw:0.617,gh:0.583,angle:45,sq:false},1317:{gw:1.3,gh:0.6,angle:22.5,sq:false},
  1318:{gw:0.683,gh:0.6,angle:45,sq:true},1319:{gw:1,gh:0.617,angle:45,sq:true},1320:{gw:0.267,gh:0.117,angle:22.5,sq:true},
  1325:{gw:1,gh:1,angle:45,sq:true},1326:{gw:1,gh:1,angle:45,sq:true},
  1338:{gw:1,gh:1,angle:45,sq:false},1339:{gw:2,gh:1,angle:22.5,sq:false},
  1341:{gw:1,gh:1,angle:45,sq:false},1342:{gw:2,gh:1,angle:22.5,sq:false},
  1344:{gw:1,gh:1,angle:45,sq:false},1345:{gw:2,gh:1,angle:22.5,sq:false},
  1717:{gw:1,gh:1,angle:45,sq:false},1718:{gw:2,gh:1,angle:22.5,sq:false},
  1723:{gw:1,gh:1,angle:45,sq:false},1724:{gw:2,gh:1,angle:22.5,sq:false},
  1743:{gw:1,gh:1,angle:45,sq:false},1744:{gw:2,gh:1,angle:22.5,sq:false},
  1745:{gw:1,gh:1,angle:45,sq:false},1746:{gw:2,gh:1,angle:22.5,sq:false},
  1747:{gw:1,gh:1,angle:45,sq:false},1748:{gw:2,gh:1,angle:22.5,sq:false},
  1749:{gw:1,gh:1,angle:45,sq:false},1750:{gw:2,gh:1,angle:22.5,sq:false},
  1758:{gw:1,gh:1,angle:45,sq:false},1759:{gw:2,gh:1,angle:22.5,sq:false},
  1760:{gw:1,gh:1,angle:45,sq:false},1761:{gw:2,gh:1,angle:22.5,sq:false},
  1762:{gw:1,gh:1,angle:45,sq:false},1763:{gw:2,gh:1,angle:22.5,sq:false},
  1773:{gw:2,gh:1,angle:22.5,sq:false},1774:{gw:2,gh:1,angle:22.5,sq:false},
  1775:{gw:2,gh:1,angle:22.5,sq:false},1776:{gw:2,gh:1,angle:22.5,sq:false},
  1785:{gw:2,gh:1,angle:22.5,sq:false},1786:{gw:2,gh:1,angle:22.5,sq:false},
  1787:{gw:2,gh:1,angle:22.5,sq:false},1788:{gw:2,gh:1,angle:22.5,sq:false},
  1789:{gw:2,gh:1,angle:22.5,sq:false},1790:{gw:2,gh:1,angle:22.5,sq:false},
  1791:{gw:2,gh:1,angle:22.5,sq:false},1792:{gw:2,gh:1,angle:22.5,sq:false},
  1794:{gw:2,gh:1,angle:22.5,sq:false},1796:{gw:2,gh:1,angle:22.5,sq:false},
  1798:{gw:2,gh:1,angle:22.5,sq:false},1800:{gw:2,gh:1,angle:22.5,sq:false},
  1802:{gw:2,gh:1,angle:22.5,sq:false},1804:{gw:2,gh:1,angle:22.5,sq:false},
  1806:{gw:2,gh:1,angle:22.5,sq:false},1808:{gw:2,gh:1,angle:22.5,sq:false},
  1810:{gw:2,gh:1,angle:22.5,sq:false},
  1899:{gw:1,gh:1,angle:45,sq:false},1900:{gw:2,gh:1,angle:22.5,sq:false},
  1901:{gw:0.367,gh:0.433,angle:45,sq:true},1902:{gw:0.967,gh:0.45,angle:45,sq:true},
  1906:{gw:1,gh:1,angle:45,sq:false},1907:{gw:2,gh:1,angle:22.5,sq:false},
};
 
function _resolveSlopeDir(objectDef, flipX, objId) {
  const frames = [];
  if (objectDef) {
    if (objectDef.frame) frames.push(objectDef.frame);
    if (objectDef.children) {
      for (const child of objectDef.children) {
        if (child.frame) frames.push(child.frame);
      }
    }
  }
  const text = frames.join(" ");
  let dir = 1;

  /*
  if (/slope_02[^0-9]|slope_04|slope_06|slope_02[bcd]_|pit_0[14]_slope_02|plank_01_slope_02|slope_square_02|slope_square_04|slope_square_05/.test(text)) {
    dir = -1;
  }
  */
  
  if (flipX) dir = -dir;
  return dir;
}
 
function _resolveSlopeOrientation(objectDef, levelObj) {
  let dir = _resolveSlopeDir(objectDef, levelObj.flipX, levelObj.id);
  let flipY = !!levelObj.flipY;
  const rot90 = Math.round((((levelObj.rot || 0) % 360) + 360) % 360 / 90) % 4;
  if (rot90 === 1) {
    const nextDir = flipY ? 1 : -1;
    flipY = dir < 0;
    dir = nextDir;
  } else if (rot90 === 2) {
    dir = -dir;
    flipY = !flipY;
  } else if (rot90 === 3) {
    const nextDir = flipY ? -1 : 1;
    flipY = !(dir < 0);
    dir = nextDir;
  }
  return { dir, flipY };
}
 
function _gdSlopeType(flipX, flipY, rotationDegrees) {
  const rot = (parseInt(rotationDegrees, 10) || 0) % 360;
  const fx = !!flipX, fy = !!flipY;
  const r0 = rot === 0;
  const r180 = Math.abs(rot) === 180;
  const r90 = rot === 90 || rot === -270;
  const r270 = rot === -90 || rot === 270;
  if (!fx && !fy) return r0 ? 0 : r90 ? 4 : r180 ? 3 : r270 ? 5 : null;
  if (!fx && fy)  return r0 ? 1 : r90 ? 7 : r180 ? 2 : r270 ? 6 : null;
  if (fx && !fy)  return r0 ? 2 : r90 ? 6 : r180 ? 1 : r270 ? 7 : null;
  return            r0 ? 3 : r90 ? 5 : r180 ? 0 : r270 ? 4 : null;
}

function _gdSlopeSolidAbove(type) {
  return type !== null && type < 7 && ((0x6a >> type) & 1) !== 0;
}
function _gdSlopeWallOnLeft(type) {
  return type !== null && ((type - 2) >>> 0 < 3 || type === 6);
}

const _SLOPE_DECO_RANGES = [
  [681, 708], [713, 716], [730, 763], [771, 772], [826, 829], [877, 878],
  [888, 961], [969, 970], [1014, 1015], [1033, 1034], [1037, 1038],
  [1041, 1092], [1108, 1188], [1198, 1199], [1256, 1306], [1316, 1317],
  [1758, 1900]
];

function _isDecorationSlopeId(id) {
  const n = parseInt(id, 10);
  if (!Number.isFinite(n)) return false;
  for (const [lo, hi] of _SLOPE_DECO_RANGES) {
    if (n >= lo && n <= hi) return true;
  }
  return false;
}

function gdObjectScale(levelObj) {
  const uniform = Number(levelObj?.scale);
  const fallback = Number.isFinite(uniform) ? uniform : 1;
  const scaleX = Number(levelObj?.scaleX);
  const scaleY = Number(levelObj?.scaleY);
  return {
    x: Number.isFinite(scaleX) ? scaleX : fallback,
    y: Number.isFinite(scaleY) ? scaleY : fallback
  };
}

function gdObjectWarp(levelObj) {
  const warp = Number(levelObj?.warp);
  return Number.isFinite(warp) ? warp : 0;
}

function gdWarpAxes(rotationDeg, warpDeg) {
  const toRad = Math.PI / 180;
  return {
    rotX: (rotationDeg - warpDeg / 2) * toRad,
    rotY: (rotationDeg + warpDeg / 2) * toRad
  };
}

function gdTransformLocalPoint(x, y, rotationDeg, scaleX, scaleY, warpDeg) {
  const { rotX, rotY } = gdWarpAxes(rotationDeg, warpDeg);
  return {
    x: Math.cos(rotY) * scaleX * x - Math.sin(rotX) * scaleY * y,
    y: Math.sin(rotY) * scaleX * x + Math.cos(rotX) * scaleY * y
  };
}

const _gdWarpLinear = new TTGEngine.GameObjects.Components.TransformMatrix();
const _gdWarpParent = new TTGEngine.GameObjects.Components.TransformMatrix();

function _gdWarpParentMatrix(sprite, camera, parentMatrix) {
  const warp = sprite._gdWarp;
  const rotX = warp.rotationX;
  const rotY = warp.rotationY;

  _gdWarpLinear.setTransform(
    Math.cos(rotY) * warp.scaleX, Math.sin(rotY) * warp.scaleX,
    -Math.sin(rotX) * warp.scaleY, Math.cos(rotX) * warp.scaleY,
    0, 0
  );

  let originX = sprite.x;
  let originY = sprite.y;
  if (camera.roundPixels) {
    originX = Math.floor(originX);
    originY = Math.floor(originY);
  }

  if (parentMatrix) _gdWarpParent.copyFrom(parentMatrix);
  else _gdWarpParent.loadIdentity();

  _gdWarpParent.translate(originX, originY);
  _gdWarpParent.multiply(_gdWarpLinear, _gdWarpParent);
  _gdWarpParent.translate(-originX, -originY);
  return _gdWarpParent;
}

function gdApplyEffectScale(sprite, factor) {
  const nextX = factor * (sprite._eeBaseScaleX ?? 1);
  const nextY = factor * (sprite._eeBaseScaleY ?? 1);
  if (sprite.scaleX !== nextX || sprite.scaleY !== nextY) sprite.setScale(nextX, nextY);
}

function applyGDObjectTransform(sprite, rotationDeg, scaleX, scaleY, warpDeg) {
  if (!sprite) return sprite;

  if (!warpDeg) {
    if (rotationDeg) sprite.setAngle(rotationDeg);
    if (scaleX !== 1 || scaleY !== 1) sprite.setScale(scaleX, scaleY);
    sprite._eeBaseScaleX = scaleX;
    sprite._eeBaseScaleY = scaleY;
    return sprite;
  }

  sprite._eeBaseScaleX = 1;
  sprite._eeBaseScaleY = 1;

  const { rotX, rotY } = gdWarpAxes(rotationDeg, warpDeg);
  sprite._gdWarp = { rotationX: rotX, rotationY: rotY, scaleX: scaleX, scaleY: scaleY };

  if (sprite._gdWarpHooked) return sprite;
  sprite._gdWarpHooked = true;

  const drawWebGL = sprite.renderWebGL;
  const drawCanvas = sprite.renderCanvas;

  sprite.renderWebGL = function (renderer, src, camera, parentMatrix) {
    drawWebGL.call(this, renderer, src, camera, _gdWarpParentMatrix(src, camera, parentMatrix));
  };
  sprite.renderCanvas = function (renderer, src, camera, parentMatrix) {
    drawCanvas.call(this, renderer, src, camera, _gdWarpParentMatrix(src, camera, parentMatrix));
  };

  return sprite;
}

function rotateSlopePoint(localX, localY, rotDeg) {
  const theta = -rotDeg * Math.PI / 180;
  const cosT = Math.cos(theta), sinT = Math.sin(theta);
  return { x: localX * cosT - localY * sinT, y: localX * sinT + localY * cosT };
}

function _createSlopeCollider(levelObj, objectDef, worldX, worldY) {
  const slopeData = _SLOPE_DATA[levelObj.id];
  if (!slopeData) return null;
  if (slopeData.sq) return null;
  if (_isDecorationSlopeId(levelObj.id)) return null;
  const _scaleRaw = Number(levelObj.scale);
  const _scale = Number.isFinite(_scaleRaw) && _scaleRaw > 0 ? _scaleRaw : 1;
  const _scaleX = Math.abs(Number(levelObj.scaleX)) || _scale;
  const _scaleY = Math.abs(Number(levelObj.scaleY)) || _scale;
  const hw0 = (slopeData.gw * a * _scaleX) / 2;
  const hh0 = (slopeData.gh * a * _scaleY) / 2;
  let vRight = { x: hw0, y: -hh0 };
  let vLo = { x: -hw0, y: -hh0 };
  let vHi = { x: hw0, y: hh0 };
  const fx = levelObj.flipX ? -1 : 1;
  const fy = levelObj.flipY ? -1 : 1;
  const flip = pt => ({ x: pt.x * fx, y: pt.y * fy });
  vRight = flip(vRight); vLo = flip(vLo); vHi = flip(vHi);
  const rotDeg = levelObj.rot || 0;
  vRight = rotateSlopePoint(vRight.x, vRight.y, rotDeg);
  vLo = rotateSlopePoint(vLo.x, vLo.y, rotDeg);
  vHi = rotateSlopePoint(vHi.x, vHi.y, rotDeg);
  const snap = pt => ({ x: Math.round(pt.x * 1e6) / 1e6, y: Math.round(pt.y * 1e6) / 1e6 });
  vRight = snap(vRight); vLo = snap(vLo); vHi = snap(vHi);
  const xs = [vRight.x, vLo.x, vHi.x];
  const ys = [vRight.y, vLo.y, vHi.y];
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const collider = new Collider(slopeType, worldX, worldY, w, h, 0);
  collider.objid = levelObj.id;
  collider.hypoAx = vLo.x; collider.hypoAy = vLo.y;
  collider.hypoBx = vHi.x; collider.hypoBy = vHi.y;
  collider.rightAx = vRight.x; collider.rightAy = vRight.y;
  const hypoDx = vHi.x - vLo.x;
  collider.slopeSolidBelow = Math.abs(hypoDx) < 0.01
    ? vRight.x < vLo.x
    : vRight.y < (vLo.y + ((vRight.x - vLo.x) / hypoDx) * (vHi.y - vLo.y));
  const rot90 = Math.round(((rotDeg % 360) + 360) % 360 / 90) % 4;
  const steep = rot90 === 1 || rot90 === 3;
  collider.slopeAngleDeg = steep ? (90 - slopeData.angle) : slopeData.angle;
  const { dir } = _resolveSlopeOrientation(objectDef, levelObj);
  collider.slopeDir = dir;
  collider.slopeFlipY = !collider.slopeSolidBelow;
  collider.slopeIsFilled = slopeData.sq;
  collider.slopeType = _gdSlopeType(levelObj.flipX, levelObj.flipY, levelObj.rot);
  collider.gdSolidAbove = _gdSlopeSolidAbove(collider.slopeType);
  collider.gdWallOnLeft = _gdSlopeWallOnLeft(collider.slopeType);
  return collider;
}

const flyPortal = "fly";
const cubePortal = "cube";
const portalWaveType = "portal_wave";
const portalUfoType = "portal_ufo";
const allObjects = window.allobjects();
for (const [objId, objectDef] of Object.entries(allObjects || {})) {
  if (!objectDef || typeof objectDef !== "object") continue;
  const animFrames = objectDef.animFrames;
  if (Array.isArray(animFrames) && animFrames.length && objectDef.frame && !/_color_/.test(objectDef.frame)
    && animFrames.every(f => /_color_\d+\.png$/.test(f))) {
    const basePrefix = objectDef.frame.replace(/_\d+\.png$/, "");
    const colorPrefix = animFrames[0].replace(/_color_\d+\.png$/, "");
    if (basePrefix === colorPrefix) {
      const ownFrame = f => typeof f === "string" && f.startsWith(basePrefix + "_");
      objectDef.children = (objectDef.children || []).filter(c => !ownFrame(c && c.frame));
      objectDef.children.unshift({
        frame: animFrames[animFrames.length - 1],
        localDy: 0,
        tint: 65280,
        z: -1,
        animFrames: animFrames.slice(),
        animInterval: objectDef.animInterval
      });
      objectDef.animFrames = animFrames.map(f => f.replace(/_color_(\d+\.png)$/, "_$1"));
    }
  }
  if (objectDef.glow === true || (objectDef.glow_frame && objectDef.glow_frame !== "none")) {
    objectDef.glow = true;
  }
}
if (!allObjects[745]) {
  allObjects[745] = {
    "can_color": false,
    "default_base_color_channel": 0,
    "frame": "portal_16_front_001.png",
    "glow_frame": "portal_16_front_glow_001.png",
    "gridH": 2.866666555404663,
    "gridW": 1.1333333253860474,
    "spritesheet": "GJ_GameSheet02-uhd",
    "type": "portal",
    "z": 10,
    "portalParticle": true,
    "portalParticleColor": 0xffff00
  };
}
if (!allObjects[1331]) {
  allObjects[1331] = {
    "can_color": false,
    "default_base_color_channel": 0,
    "frame": "portal_17_front_001.png",
    "glow_frame": "portal_17_front_glow_001.png",
    "gridH": 2.866666555404663,
    "gridW": 1.1333333253860474,
    "spritesheet": "GJ_GameSheet02-uhd",
    "type": "portal",
    "z": 10,
    "portalParticle": true,
    "portalParticleColor": 0x00ffff
  };
}
const _speedPortalIds = [200, 201, 202, 203, 1334];
const _speedPortalParticleColors = {
  200: 0xffa500,
  201: 0x00bfff,
  202: 0x00ff00,
  203: 0xff00ff,
  1334: 0xff3333
};
for (const _spId of _speedPortalIds) {
  allObjects[_spId] = Object.assign({
    gridW: 1,
    gridH: 1,
  }, allObjects[_spId] || {}, {
    type: "speed",
    portalParticle: true,
    portalParticleColor: _speedPortalParticleColors[_spId]
  });
}

const GD_SPEED_PIXELS_PER_SECOND = {
  HALF: 502.38,
  ONE_TIMES: 623.16,
  TWO_TIMES: 774.84,
  THREE_TIMES: 936.0,
  FOUR_TIMES: 1152.0
};

function getSpeedPixelsPerSecondFromKey(speedKey) {
  const speedValues = [
    GD_SPEED_PIXELS_PER_SECOND.ONE_TIMES,
    GD_SPEED_PIXELS_PER_SECOND.HALF,
    GD_SPEED_PIXELS_PER_SECOND.TWO_TIMES,
    GD_SPEED_PIXELS_PER_SECOND.THREE_TIMES,
    GD_SPEED_PIXELS_PER_SECOND.FOUR_TIMES
  ];
  const parsed = parseInt(speedKey ?? 0, 10);
  return speedValues[parsed] ?? GD_SPEED_PIXELS_PER_SECOND.ONE_TIMES;
}

function getSpeedPixelsPerSecondForPortalId(id) {
  const speedMap = {
    200: GD_SPEED_PIXELS_PER_SECOND.HALF,
    201: GD_SPEED_PIXELS_PER_SECOND.ONE_TIMES,
    202: GD_SPEED_PIXELS_PER_SECOND.TWO_TIMES,
    203: GD_SPEED_PIXELS_PER_SECOND.THREE_TIMES,
    1334: GD_SPEED_PIXELS_PER_SECOND.FOUR_TIMES
  };
  return speedMap[parseInt(id ?? 0, 10)] ?? null;
}

function getSpeedPortalValueForId(id) {
  const speedMap = {
    200: SpeedPortal.HALF,
    201: SpeedPortal.ONE_TIMES,
    202: SpeedPortal.TWO_TIMES,
    203: SpeedPortal.THREE_TIMES,
    1334: SpeedPortal.FOUR_TIMES
  };
  return speedMap[parseInt(id ?? 0, 10)] ?? null;
}

function calculateSongOffsetForX(targetX, startSpeedKey = 0, sourceObjects = null) {
  const targetWorldX = Math.max(0, Number(targetX) || 0);
  const objects = Array.isArray(sourceObjects) ? sourceObjects : [];
  const speedEvents = [];

  for (const obj of objects) {
    if (!obj) continue;
    const speedPixelsPerSecond = getSpeedPixelsPerSecondForPortalId(obj.id);
    const raw = obj._raw || {};
    const isTimeWarp = Number(obj.id) === 1935 && String(raw[11]) !== "1" && String(raw[62]) !== "1";
    if (speedPixelsPerSecond === null && !isTimeWarp) continue;
    const rawX = Number(raw[2] ?? raw["2"] ?? obj.x ?? 0);
    if (!Number.isFinite(rawX)) continue;

    const worldX = rawX * 2;
    if (worldX < 0 || worldX > targetWorldX) continue;
    if (isTimeWarp) {
      const timeWarp = Number(raw[120] ?? 1);
      if (Number.isFinite(timeWarp)) speedEvents.push({ x: worldX, timeWarp: Math.max(0.1, Math.min(2, timeWarp)) });
    } else {
      speedEvents.push({ x: worldX, speedPixelsPerSecond });
    }
  }

  speedEvents.sort((a, b) => a.x - b.x);

  let currentX = 0;
  let currentPixelsPerSecond = getSpeedPixelsPerSecondFromKey(startSpeedKey);
  let offsetSeconds = 0;
  let timeWarp = 1;

  const addSegment = (nextX) => {
    const dx = Math.max(0, nextX - currentX);
    offsetSeconds += dx / Math.max(0.000001, currentPixelsPerSecond * timeWarp);
    currentX = nextX;
  };

  for (const event of speedEvents) {
    const nextX = Math.max(0, Math.min(targetWorldX, event.x));
    addSegment(nextX);
    if (event.timeWarp !== undefined) timeWarp = event.timeWarp;
    else currentPixelsPerSecond = event.speedPixelsPerSecond;
  }

  addSegment(targetWorldX);
  return Math.max(0, offsetSeconds);
}

window.calculateGeometryDashSongOffsetForX = calculateSongOffsetForX;

const objsWithGlow = [1, 2, 3, 4, 6, 7, 83, 84, 1332, 67, 8, 39, 103, 392, 35, 36, 40, 140, 141, 62, 65, 66, 68, 195, 196, 1022, 1594, 91, 122, 116, 118, 117, 119, 121, 162,];
for (let obj of objsWithGlow) {
  if (allObjects[obj]) {
    allObjects[obj].glow = true;
  }
}

window._animatedSprites = [];
window._animTimer = 0;
const SECRET_COIN_OBJECT_ID = 142;
const USER_COIN_OBJECT_ID = 1329;
const SECRET_COIN_MAX_PER_LEVEL = 3;
const SECRET_COIN_ANIM_FRAMES = [
  "secretCoin_b_01_001.png",
  "secretCoin_b_01_002.png",
  "secretCoin_b_01_003.png",
  "secretCoin_b_01_004.png"
];
const USER_COIN_ANIM_FRAMES = [
  "secretCoin_2_b_01_001.png",
  "secretCoin_2_b_01_002.png",
  "secretCoin_2_b_01_003.png",
  "secretCoin_2_b_01_004.png"
];
const GD_UNIT_TO_PIXELS = 2;
const SHAKE_MAX_STRENGTH = 100;
const SHAKE_MAX_OFFSET = SHAKE_MAX_STRENGTH * GD_UNIT_TO_PIXELS;
function getObjectFromId(id) {
  return allObjects[id] || null;
}

const EMPTY_TRIGGER_LIST = Object.freeze([]);
window.LevelObject = class LevelObject {
  constructor(scene, cameraXRef) {
    this._scene = scene;
    this._cameraXRef = cameraXRef;
    this.additiveContainer = scene.add.container(0, 0).setDepth(-1);
    this.container = scene.add.container(0, 0);
    this.topContainer = scene.add.container(0, 0).setDepth(13);
    this.objects = [];
    this.endXPos = 0;
    this._groundY = 0;
    this._ceilingY = null;
    this._portalFreeMode = false;
    this._flyGroundActive = false;
    this._groundAnimFrom = 0;
    this._groundAnimTo = 0;
    this._groundAnimTime = 0;
    this._groundAnimDuration = 0;
    this._groundAnimating = false;
    this._groundTargetValue = 0;
    this._flyFloorY = 0;
    this._flyCeilingY = null;
    this._flyVisualOnly = false;
    this._flyVisualFloorInset = 0;
    this._flyVisualCeilingInset = 0;
    this.flyCameraTarget = null;
    this._colorTriggers = [];
    this._timeWarpTriggers = [];
    this.resetTimeWarpTriggers();
    this._colorTriggerIdx = 0;
    this._touchColorTriggers = [];
    this._touchColorTriggerActivated = new Set();
    this._touchSpawnTriggerActivated = new Set();
    this._touchMoveTriggerActivated = new Set();
    this._touchAlphaTriggerActivated = new Set();
    this._audioScaleSprites = [];
    this._editorTriggerVisuals = [];
    this._orbSprites = [];
    this._audioPulseSprites = [];
    this._coinSprites = [];
    this._secretCoinRunCollected = new Set();
    this._secretCoinCompleted = new Set();
    this._secretCoinSlotCount = 0;
    this._userCoinRunCollected = new Set();
    this._userCoinCompleted = new Set();
    this._userCoinSlotCount = 0;
    this._sawSprites = [];
    this._glowSpriteKeys = new Set();
    this._enterEffectTriggers = [];
    this._enterEffectTriggerIdx = 0;
    this._activeEnterEffect = 0;
    this._activeExitEffect = 0;
    this._moveTriggers = [];
    this._moveTriggerIdx = 0;
    this._activeMoveTweens = [];
    this._alphaTriggers = [];
    this._alphaTriggerIdx = 0;
    this._activeAlphaTweens = [];
    this._rotateTriggers = [];
    this._rotateTriggerIdx = 0;
    this._activeRotateTweens = [];
    this._scaleTriggers = [];
    this._scaleTriggerIdx = 0;
    this._activeScaleTweens = [];
    this._groupScales = {};
    this._touchScaleTriggerActivated = new Set();
    this._stopTriggers = [];
    this._stopTriggerIdx = 0;
    this._touchStopTriggerActivated = new Set();
    this._followPlayerYTriggers = [];
    this._followPlayerYTriggerIdx = 0;
    this._activeFollowPlayerYTweens = [];
    this._touchFollowPlayerYTriggerActivated = new Set();
    this._followTriggers = [];
    this._followTriggerIdx = 0;
    this._activeFollowTweens = [];
    this._touchFollowTriggerActivated = new Set();
    this._toggleTriggers = [];
    this._toggleTriggerIdx = 0;
    this._touchToggleTriggerActivated = new Set();
    this._animationTriggers = [];
    this._animationTriggerIdx = 0;
    this._touchAnimationTriggerActivated = new Set();
    this._groupToggledOff = {};
    this._shakeTriggers = [];
    this._shakeTriggerIdx = 0;
    this._touchShakeTriggerActivated = new Set();
    this._playerVisTriggers = [];
    this._playerVisTriggerIdx = 0;
    this._touchPlayerVisActivated = new Set();
    this.playerHidden = false;
    this._shakeState = null;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this._beastSprites = [];
    this._onDeathTriggers = [];
    this._onDeathTriggerIdx = 0;
    this._armedOnDeathTriggers = [];
    this._touchOnDeathTriggerActivated = new Set();
    this._touchTriggers = [];
    this._touchTriggerIdx = 0;
    this._activeTouchTriggers = [];
    this._touchTouchTriggerActivated = new Set();
    this._pickupTriggers = [];
    this._pickupTriggerIdx = 0;
    this._touchPickupTriggerActivated = new Set();
    this._countTriggers = [];
    this._collisionBlocks = [];
    this._collisionTriggers = [];
    this._collisionTriggerIdx = 0;
    this._activeCollisionTriggers = [];
    this._countTriggerIdx = 0;
    this._activeCountTriggers = [];
    this._touchCountTriggerActivated = new Set();
    this._instantCountTriggers = [];
    this._instantCountTriggerIdx = 0;
    this._touchInstantCountTriggerActivated = new Set();
    this._itemCounts = {};
    this._counterLabels = [];
    this._areaTriggers = [];
    this._areaTriggerIdx = 0;
    this._activeAreaEffects = [];
    this._areaEditTriggers = [];
    this._areaEditTriggerIdx = 0;
    this._areaStopTriggers = [];
    this._areaStopTriggerIdx = 0;
    this._teleportTriggers = [];
    this._teleportTriggerIdx = 0;
    this._cameraEdgeTriggers = [];
    this._cameraEdgeTriggerIdx = 0;
    this._optionTriggers = [];
    this._optionTriggerIdx = 0;
    this._persistentItemTriggers = [];
    this._persistentItemTriggerIdx = 0;
    this._persistentItemFlags = {};
    this._noEnterEffectTriggers = [];
    this._noEnterEffectTriggerIdx = 0;
    this._lensTriggers = [];
    this._lensTriggerIdx = 0;
    this._lensState = { strength: 0, size: 0, fade: 0, offX: 0, offY: 0, target: 1 };
    this._lensTweens = [];
    this._groupAreaOpacity = {};
    this._optionsState = { hideAttempts: false, hideGround: false, hideMg: false, hideP1: false, hideP2: false, controlsOff: [false, false], audioOnDeath: true, noDeathSfx: false };
    this._camEdges = [0, 0, 0, 0];
    this._pulseTriggers = [];
    this._pulseTriggerIdx = 0;
    this._activePulses = [];
    this._spawnTriggers = [];
    this._spawnTriggerIdx = 0;
    this._activeSpawnDelays = [];
    // Audio triggers: 1934 Song (key 392 = song ID) and 3602 SFX (key 392 = SFX ID).
    this._songTriggers = [];
    this._songTriggerIdx = 0;
    this._touchSongTriggerActivated = new Set();
    this._sfxTriggers = [];
    this._sfxTriggerIdx = 0;
    this._touchSfxTriggerActivated = new Set();
    // Camera trigger family: 1913 Zoom / 1914 Static / 1916 Offset / 2015 Rotate.
    this._cameraTriggers = [];
    this._cameraTriggerIdx = 0;
    this._cameraTriggersSorted = false;
    this._touchCameraTriggerActivated = new Set();
    this._activeCameraTweens = [];
    this._camFx = { zoom: 1, rot: 0, offX: 0, offY: 0, locks: { X: null, Y: null } };
    // 2062 Camera Edge bounds: left/right/bottom/top target groups.
    this._camEdges = [0, 0, 0, 0];
    // 2016 Camera Guide markers: invisible group positions used by Static locks.
    this._cameraGuides = {};
    this._gravityTriggers = [];
    this._gravityTriggerIdx = 0;
    this._gravityTriggersSorted = false;
    this._touchGravityTriggerActivated = new Set();
    this._backgroundEffectTriggers = [];
    this._backgroundEffectTriggerIdx = 0;
    this._touchBackgroundEffectActivated = new Set();
    this._colorChannelSprites = {};
    this._ground2Tint = 0xffffff;
    this._groupSprites = {};
    this._resetobject = {};
    this._resetremovedobject = {};
    this._groupOffsets = {};
    this._groupRotations = {};
    this._groupOpacity = {};
    this._groupColliders = {};
    this._sections = [];
    this.objectSprites = [];
    this._sectionContainers = [];
    this._flatDepth = false;
    this._flatContainers = null;
    this._flatNeedsSort = false;
    this._spawnOrderCounter = 0;
    this._collisionSections = [];
    this._nearbyBuffer = [];
    this._visMinSec = -1;
    this._visMaxSec = -1;
    this._groundStartScreenY = b(0);
    this._ceilingStartScreenY = 0;
    this._activeStartPosIndex = -1; 
    this._startPositions = [];
    this._debugIdTextsList = [];
    this._debugIdEntries = [];
    this._debugIdEntriesByIndex = new Map();
    this._debugIdTextByIndex = new Map();
    this._debugIdLastCameraX = null;
    this._debugIdLastScreenWidth = null;
    this._invisibleBlockEntries = [];
    this._activeInvisibleBlocks = new Set();
    this._buildGround();
  }
  getStartPositions() {
      return this._startPositions.slice().sort((a, b) => a.x - b.x);
  }

  _breakblock(linkedObjectId) {
    if (!Number.isInteger(linkedObjectId)) return false;

        const brokenCollider = (this.objects || []).find(collider => collider?._eeObjectId === linkedObjectId);
    const spriteList = this.objectSprites?.[linkedObjectId];
    if (brokenCollider && !window.enableLDM && !window.isEditor && !this._scene?._editorPlaytestActive) {
      const sourceSprite = spriteList?.find(sprite => sprite && !sprite._eeIsGlowSprite);
      const debriscolor = sourceSprite?.tintTopLeft ?? 0xffffff;
      // Spawn debris at the centre of the sprite the renderer actually draws
      // (world position plus its visual offset), not at the raw collider point.
      const hasSpriteCentre = sourceSprite && Number.isFinite(sourceSprite._eeWorldX) && Number.isFinite(sourceSprite._eeBaseY);
      const debrisX = hasSpriteCentre ? sourceSprite._eeWorldX + (sourceSprite._eeVisOffX || 0) : brokenCollider.x;
      const debrisY = hasSpriteCentre ? sourceSprite._eeBaseY + (sourceSprite._eeVisOffY || 0) : b(brokenCollider.y);
      const debrisCount = 6 + Math.floor(Math.random() * 5);
      const debris = this._scene.add.particles(debrisX, debrisY, "GJ_WebSheet", {
        frame: "square.png",
        lifespan: { min: 300, max: 450 },
        speed: 0,
        scale: { start: 0.89, end: 0 },
        alpha: { start: 0.9, end: 0 },
        gravityY: 850,
        tint: debriscolor,
        blendMode: TTGEngine.BlendModes.ADD,
        frequency: -1,
        maxParticles: 10,
        emitting: false,
        emitZone: {
          type: "random",
          source: new TTGEngine.Geom.Rectangle(-8, -2, 16, 4)
        },
        emitCallback: particle => {
          const direction = Math.random() < 0.5 ? -1 : 1;
          const scale = 0.43 + Math.random() * 0.52;
          particle.y += (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random());
          particle.velocityX = direction * (55 + Math.random() * 90);
          particle.velocityY = -(70 + Math.random() * 90);
          particle.scaleX = scale;
          particle.scaleY = scale;
        }
      });
      debris.setDepth(14);
      debris._eeLayer = 2;
      debris._eeWorldX = debrisX;
      debris._eeBaseY = debrisY;
      this._addToSection(debris);
      debris.once("complete", () => debris.destroy());
      debris.explode(debrisCount);

      const innerDebrisCount = 10 + Math.floor(Math.random() * 5);
      this._spawnParticleBurst(
        debrisX,
        debrisY,
        debriscolor,
        brokenCollider.w,
        brokenCollider.h,
        innerDebrisCount
      );
    }

    if (Array.isArray(spriteList)) {
      for (const sprite of [...spriteList]) {
        if (!sprite) continue;
        if (sprite._eeDebugIdEntry) sprite._eeDebugIdEntry.removed = true;
        if (sprite._eeInvisibleBlockEntry) {
          sprite._eeInvisibleBlockEntry.removed = true;
          this._activeInvisibleBlocks.delete(sprite._eeInvisibleBlockEntry);
        }
        if (sprite._eeIsGlowSprite && Array.isArray(this._glowSprites)) {
          const glowIdx = this._glowSprites.indexOf(sprite);
          if (glowIdx !== -1) this._glowSprites.splice(glowIdx, 1);
        }
        if (typeof sprite.destroy === "function") {
          sprite.destroy();
        }
      }
      delete this.objectSprites[linkedObjectId];
    }
    const debugEntry = this._debugIdEntriesByIndex?.get(linkedObjectId);
    if (debugEntry) debugEntry.removed = true;
    this._debugIdTextByIndex?.delete(linkedObjectId);
    if (this._debugIdTextsList?.length) {
      this._debugIdTextsList = this._debugIdTextsList.filter(text => text?._eeObjectId !== linkedObjectId);
    }

    if (Array.isArray(this._glowSprites)) {
      for (const glow of [...this._glowSprites]) {
        if (glow && glow._eeObjectId === linkedObjectId) {
          if (typeof glow.destroy === "function") glow.destroy();
          const glowIdx = this._glowSprites.indexOf(glow);
          if (glowIdx !== -1) this._glowSprites.splice(glowIdx, 1);
        }
      }
    }

    if (this._glowSpriteKeys) {
      const remainingGlowKeys = new Set();
      for (const glow of this._glowSprites || []) {
        if (!glow || !glow.texture || !glow.frame) continue;
        const key = `${glow._eeWorldX ?? glow.x}:${glow._eeBaseY ?? glow.y}:${glow.texture.key}/${glow.frame.name || glow.frame.textureFrame || glow.frame.key || glow.frame}`;
        if (key) remainingGlowKeys.add(key);
      }
      this._glowSpriteKeys = remainingGlowKeys;
    }

    const collidersToRemove = [];
    for (const collider of this.objects || []) {
      if (collider && collider._eeObjectId === linkedObjectId) {
        collidersToRemove.push(collider);
      }
    }

    for (const collider of collidersToRemove) {
      if (!collider) continue;
      const sectionIndex = Number.isInteger(collider._eeCollisionSectionIndex) ? collider._eeCollisionSectionIndex : null;
      if (sectionIndex !== null && Array.isArray(this._collisionSections?.[sectionIndex])) {
        const section = this._collisionSections[sectionIndex];
        const idx = section.indexOf(collider);
        if (idx !== -1) section.splice(idx, 1);
      }

      const objectsIdx = this.objects.indexOf(collider);
      if (objectsIdx !== -1) this.objects.splice(objectsIdx, 1);

      const groupIds = Array.isArray(collider._eeGroups) ? collider._eeGroups : [];
      for (const groupId of groupIds) {
        const groupColliders = this._groupColliders?.[groupId];
        if (Array.isArray(groupColliders)) {
          const groupIdx = groupColliders.indexOf(collider);
          if (groupIdx !== -1) groupColliders.splice(groupIdx, 1);
          if (!groupColliders.length) delete this._groupColliders[groupId];
        }
      }
      this._groupLayoutVersion = (this._groupLayoutVersion || 0) + 1;
    }

    const restoreLevelObj = this._resetobject?.[linkedObjectId];
    if (restoreLevelObj) {
      this._resetremovedobject[linkedObjectId] = restoreLevelObj;
      delete this._resetobject[linkedObjectId];
    }

    return true;
  }

  _spawnParticleBurst(worldX, baseY, tint, width, height, count, options = {}) {
    if (window.enableLDM || window.isEditor || this._scene?._editorPlaytestActive) return null;

    const yJitter = options.yJitter ?? 2;
    const speedMin = options.speedMin ?? 65;
    const speedRange = options.speedRange ?? 65;
    const jumpBoost = options.jumpBoost ?? 25;
    const debris = this._scene.add.particles(worldX, baseY, "GJ_WebSheet", {
      frame: "square.png",
      lifespan: { min: 350, max: 500 },
      speed: 0,
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.8, end: 0 },
      gravityY: 650,
      tint,
      blendMode: TTGEngine.BlendModes.ADD,
      frequency: -1,
      maxParticles: count,
      emitting: false,
      emitZone: {
        type: "random",
        source: new TTGEngine.Geom.Rectangle(
          -Math.max(1, width) / 2,
          -Math.max(1, height) / 2,
          Math.max(1, width),
          Math.max(1, height)
        )
      },
      emitCallback: particle => {
        particle.y += (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * (yJitter - 1));
        const distance = Math.hypot(particle.x, particle.y) || 1;
        const speed = speedMin + Math.random() * speedRange;
        particle.velocityX = particle.x / distance * speed;
        particle.velocityY = particle.y / distance * speed - jumpBoost;
        const scale = 0.37 + Math.random() * 0.36;
        particle.scaleX = scale;
        particle.scaleY = scale;
      }
    });
    debris.setDepth(14);
    debris._eeLayer = 2;
    debris._eeWorldX = worldX;
    debris._eeBaseY = baseY;
    this._addToSection(debris);
    debris.once("complete", () => debris.destroy());
    debris.explode(count);
    return debris;
  }

  _resetremovedobjects() {
    if (!this._resetremovedobject || !Object.keys(this._resetremovedobject).length) {
      return;
    }

    const entries = Object.entries(this._resetremovedobject);
    this._resetremovedobject = {};
    for (const [, levelObj] of entries) {
      if (!levelObj) continue;
      if (parseInt(levelObj.id ?? 0, 10) !== 143) continue;
      this._spawnObject(levelObj);
    }
  }

  getSongOffsetForX(targetX, options = {}) {
      const sourceObjects = Array.isArray(options.sourceObjects)
        ? options.sourceObjects
        : (Array.isArray(window.levelObjects) ? window.levelObjects : (this._sourceLevelObjects || []));
      const startSpeedKey = options.startSpeedKey ?? window.settingsMap?.["kA4"] ?? 0;
      return calculateSongOffsetForX(targetX, startSpeedKey, sourceObjects);
  }

  _isTriggerSpawnTriggered(levelObj) {
    return String(levelObj?._raw?.[62] ?? levelObj?._raw?.["62"] ?? "0") === "1";
  }

  _getTeleportPortalYOffset(levelObj) {
    const raw = levelObj?._raw || {};
    const hasOffset = raw[54] !== undefined || raw["54"] !== undefined;
    const parsed = parseFloat(hasOffset ? (raw[54] ?? raw["54"]) : 90);
    return Number.isFinite(parsed) ? parsed : 90;
  }

  _normalizeTeleportPortals(levelObjects) {
    if (!Array.isArray(levelObjects)) return [];

    const normalized = [];
    const standaloneExitPortals = [];

    for (const obj of levelObjects) {
      if (!obj) continue;
      if (parseInt(obj.id ?? 0, 10) === 749) {
        standaloneExitPortals.push(obj);
      } else {
        normalized.push(obj);
      }
    }

    for (const exitObj of standaloneExitPortals) {
      const exitX = parseFloat(exitObj.x ?? exitObj._raw?.[2] ?? exitObj._raw?.["2"] ?? 0) || 0;
      let enterObj = null;
      let bestDistance = Infinity;

      for (const candidate of normalized) {
        if (!candidate || parseInt(candidate.id ?? 0, 10) !== 747) continue;
        const candidateX = parseFloat(candidate.x ?? candidate._raw?.[2] ?? candidate._raw?.["2"] ?? 0) || 0;
        const distance = Math.abs(candidateX - exitX);
        if (distance < bestDistance) {
          bestDistance = distance;
          enterObj = candidate;
        }
      }

      if (enterObj) {
        const enterY = parseFloat(enterObj.y ?? enterObj._raw?.[3] ?? enterObj._raw?.["3"] ?? 0) || 0;
        const exitY = parseFloat(exitObj.y ?? exitObj._raw?.[3] ?? exitObj._raw?.["3"] ?? enterY) || enterY;
        const yOffset = exitY - enterY;
        enterObj._raw = enterObj._raw || {};
        enterObj._raw[54] = String(yOffset);
        enterObj._raw["54"] = String(yOffset);
      }
    }

    return normalized.filter(Boolean);
  }

  _getLevelObjectGroupIds(levelObj) {
    const values = [];
    const addRawGroups = (rawGroups) => {
      String(rawGroups ?? "")
        .split(".")
        .map(value => parseInt(value, 10))
        .filter(value => Number.isFinite(value) && value > 0)
        .forEach(value => values.push(value));
    };

    addRawGroups(levelObj?._raw?.[33] ?? levelObj?._raw?.["33"]);
    addRawGroups(levelObj?._raw?.[57] ?? levelObj?._raw?.["57"]);
    addRawGroups(levelObj?.groups);

    return [...new Set(values)];
  }

  _getTeleportGroupTarget(levelObj) {
    const targetGroup = this._parseSingleTriggerGroupId(
      levelObj?._raw?.[51] ?? levelObj?._raw?.["51"] ?? 0
    );
    if (!targetGroup) return null;

    const levelObjects = Array.isArray(this._sourceLevelObjects)
      ? this._sourceLevelObjects
      : (Array.isArray(window.levelObjects) ? window.levelObjects : []);
    const groupedObjects = levelObjects.filter(candidate =>
      candidate &&
      candidate !== levelObj &&
      this._getLevelObjectGroupIds(candidate).includes(targetGroup)
    );

    // Geometry Dash 2.2 uses object 2064 as the visible orange destination.
    // Fall back to another grouped object so portals authored against a plain
    // target object still have usable coordinates.
    const targetObject = groupedObjects.find(candidate => parseInt(candidate.id ?? 0, 10) === 2064)
      || groupedObjects.find(candidate => parseInt(candidate.id ?? 0, 10) !== 2902)
      || groupedObjects[0];
    if (!targetObject) return null;

    const x = Number(targetObject.x ?? targetObject._raw?.[2] ?? targetObject._raw?.["2"]);
    const y = Number(targetObject.y ?? targetObject._raw?.[3] ?? targetObject._raw?.["3"]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

    return { targetGroup, x: x * 2, y: y * 2 };
  }

  _parseSingleTriggerGroupId(value, fallback = 0) {
    const parts = String(value ?? "")
      .split(/[,.]/)
      .map(part => parseInt(part.trim(), 10))
      .filter(groupId => Number.isFinite(groupId) && groupId > 0);
    return parts.length ? parts[0] : fallback;
  }

  _parseRotateTriggerGroups(raw) {
    const targetRaw = raw?.[51] ?? raw?.["51"] ?? 0;
    const centerRaw = raw?.[71] ?? raw?.["71"] ?? 0;
    const targetParts = String(targetRaw ?? "")
      .split(/[,.]/)
      .map(part => parseInt(part.trim(), 10))
      .filter(groupId => Number.isFinite(groupId) && groupId > 0);
    const centerParts = String(centerRaw ?? "")
      .split(/[,.]/)
      .map(part => parseInt(part.trim(), 10))
      .filter(groupId => Number.isFinite(groupId) && groupId > 0);
    const targetGroup = targetParts.length ? targetParts[0] : 0;
    const centerGroup = centerParts.length ? centerParts[0] : 0;
    return { targetGroup, centerGroup };
  }

  _makeTriggerBase(levelObj, linkedObjectId) {
    const raw = levelObj?._raw || {};
    return {
      uid: linkedObjectId,
      spawnTriggered: this._isTriggerSpawnTriggered(levelObj),
      multiActivate: String(raw[104] ?? raw["104"] ?? "0") === "1" || String(raw[87] ?? raw["87"] ?? "0") === "1",
      groups: this._getLevelObjectGroupIds(levelObj)
    };
  }

  _triggerHasGroup(trigger, groupId) {
    const target = parseInt(groupId ?? 0, 10);
    return target > 0 && Array.isArray(trigger?.groups) && trigger.groups.includes(target);
  }

  resetTimeWarpTriggers() {
    this._timeWarp = 1;
    this._timeWarpTriggerIdx = 0;
    this._timeWarpTouchActivated = new Set();
    this._dashTouchIndex = null;
    this._timeWarpTriggers.sort((a, b) => a.x - b.x);
  }

  _executeTimeWarpTrigger(trig) {
    if (!this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) return;
    const value = Number(trig.raw?.[120] ?? 1);
    if (Number.isFinite(value)) this._timeWarp = Math.max(0.1, Math.min(2, value));
  }

  checkTimeWarpTriggers(playerX, playerY = null, secondaryY = null) {
    while (this._timeWarpTriggerIdx < this._timeWarpTriggers.length) {
      const trig = this._timeWarpTriggers[this._timeWarpTriggerIdx];
      if (trig.x > playerX) break;
      this._timeWarpTriggerIdx++;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeTimeWarpTrigger(trig);
    }
    if (playerY === null) return;
    const half = 30 + (this._scene?._state?.isMini ? 18 : 30);
    const half2 = 30 + (this._scene?._state2?.isMini ? 18 : 30);
    for (const trig of this._nearTrigs(this._timeWarpTriggers, playerX, Math.max(half, half2))) {
      if (!trig.touchTriggered || trig.spawnTriggered || this._timeWarpTouchActivated.has(trig.uid) ||
          !this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
      if ((Math.abs(trig.x - playerX) <= half && Math.abs(trig.y - playerY) <= half) ||
          (secondaryY !== null && Math.abs(trig.x - playerX) <= half2 && Math.abs(trig.y - secondaryY) <= half2)) {
        this._timeWarpTouchActivated.add(trig.uid);
        this._executeTimeWarpTrigger(trig);
      }
    }
  }

  saveTimeWarpState() {
    return { value: this._timeWarp, index: this._timeWarpTriggerIdx, touched: [...this._timeWarpTouchActivated] };
  }

  restoreTimeWarpState(saved, playerX) {
    if (!saved) { this.checkTimeWarpTriggers(playerX); return; }
    this._timeWarp = saved.value;
    this._timeWarpTriggerIdx = saved.index;
    this._timeWarpTouchActivated = new Set(saved.touched);
  }

  fastForwardTriggers(targetX, colorManager) {
    const triggers = this._colorTriggers.sort((a, b) => a.x - b.x);

    for (let trigger of triggers) {
      if (trigger.touchTriggered || !this._isTriggerSaveObjectLive(trigger.uid)) continue;
      if (trigger.x <= targetX) {
        colorManager.triggerColor(trigger.index, trigger.color, 0, trigger.copy, trigger.opacity);
        this.setChannelBlending(trigger.index, !!trigger.blending);
        if (trigger.tintGround) colorManager.triggerColor(gs, trigger.color, 0, trigger.copy);
      } else {
        break;
      }
    }

    if (Array.isArray(this._toggleTriggers)) {
      for (let trigger of this._toggleTriggers) {
        if (trigger.touchTriggered || trigger.spawnTriggered || !this._isTriggerSaveObjectLive(trigger.uid)) continue;
        if (trigger.x <= targetX) {
          this._executeToggleTrigger(trigger);
        } else {
          break;
        }
      }
    }

    this._settleGroupTriggers(targetX);
    this.checkTimeWarpTriggers(targetX);
    this.checkAnimationTriggers(targetX);

    if (Array.isArray(this._pickupTriggers)) {
      this.checkPickupTriggers(targetX, colorManager);
    }
    if (Array.isArray(this._countTriggers)) {
      this.checkCountTriggers(targetX, colorManager);
    }
    if (Array.isArray(this._collisionTriggers)) {
      this.checkCollisionTriggers(targetX);
    }
    if (Array.isArray(this._instantCountTriggers)) {
      this.checkInstantCountTriggers(targetX, colorManager);
    }
    if (Array.isArray(this._onDeathTriggers)) {
      this.checkOnDeathTriggers(targetX);
    }
    if (Array.isArray(this._touchTriggers)) {
      this.checkTouchTriggers(targetX);
    }
  }
  _settleGroupTriggers(targetX) {
    this._groupOffsets ||= {};
    this._groupRotations ||= {};
    this._groupOpacity ||= {};
    this.beginGroupTransformBatch();
    const dirty = this._getDirtyGroupSet();

    while (this._moveTriggerIdx < this._moveTriggers.length) {
      const trig = this._moveTriggers[this._moveTriggerIdx];
      if (trig.x > targetX) break;
      this._moveTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      if (trig.lockX || trig.lockY || trig.lockCameraX || trig.lockCameraY) continue;
      if (!this._groupOffsets[trig.targetGroup]) {
        this._groupOffsets[trig.targetGroup] = { x: 0, y: 0 };
      }
      if (!triggerIsInfinite(trig.duration)) {
        const off = this._groupOffsets[trig.targetGroup];
        off.x += trig.offsetX;
        off.y -= trig.offsetY;
        dirty.add(trig.targetGroup);
      }
    }

    while (this._rotateTriggerIdx < this._rotateTriggers.length) {
      const trig = this._rotateTriggers[this._rotateTriggerIdx];
      if (trig.x > targetX) break;
      this._rotateTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      if (!triggerIsInfinite(trig.duration)) {
        const rotState = this._getGroupRotationState(trig.targetGroup);
        rotState.steps.push({
          rad: (trig.degrees + trig.times360 * 360) * Math.PI / 180,
          centerGroupId: trig.centerGroup || 0,
          lockRotation: !!trig.lockRotation
        });
        dirty.add(trig.targetGroup);
      }
    }

    while (this._alphaTriggerIdx < this._alphaTriggers.length) {
      const trig = this._alphaTriggers[this._alphaTriggerIdx];
      if (trig.x > targetX) break;
      this._alphaTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      if (!triggerIsInfinite(trig.duration)) {
        this._groupOpacity[trig.targetGroup] = Math.max(0, Math.min(1, trig.targetOpacity));
        this._alphaForceApply = true;
      }
    }

    this.flushGroupTransformBatch();
  }
  loadLevel(levelData, preParsed = null) {
    const sceneChildrenBefore = new Set(this._scene.children.list);
    const containerChildrenBefore = {
      additive: new Set(this.additiveContainer.list),
      normal: new Set(this.container.list),
      top: new Set(this.topContainer.list)
    };
    let {
      objects: levelObjects,
      settings: settingslist
    } = preParsed && Array.isArray(preParsed.objects) ? preParsed : parseLevel(levelData);
    levelObjects = this._normalizeTeleportPortals(levelObjects);
    let secretCoinCount = 0;
    let userCoinCount = 0;
    const isOfficialLevel = this._isOfficialLevel();
    levelObjects = levelObjects.filter(levelObj => {
      const objectId = parseInt(levelObj?.id ?? 0, 10);
      if (objectId === SECRET_COIN_OBJECT_ID && !isOfficialLevel) return false;
      if (objectId === USER_COIN_OBJECT_ID && isOfficialLevel) return false;
      if (objectId === USER_COIN_OBJECT_ID) {
        if (userCoinCount >= SECRET_COIN_MAX_PER_LEVEL) return false;
        userCoinCount++;
        return true;
      }
      if (objectId !== SECRET_COIN_OBJECT_ID) return true;
      if (secretCoinCount >= SECRET_COIN_MAX_PER_LEVEL) return false;
      secretCoinCount++;
      return true;
    });
    window._animatedSprites.length = 0;
    this._cullableEmitters = [];
    this._secretCoinRunCollected.clear();
    this._secretCoinCompleted = this._loadSecretCoinProgress();
    this._secretCoinSlotCount = 0;
    this._userCoinRunCollected.clear();
    this._userCoinCompleted = window.isEditor ? new Set() : this._loadUserCoinProgress();
    this._userCoinSlotCount = 0;
    this._sourceLevelObjects = levelObjects;
    this._setUpSettings(settingslist);
    this._flatDepth = !window.enableLDM && !window.isEditor;
    this._channelBlendingInitial = { ...(this._channelBlending || {}) };
    this._spawnLevelObjects(levelObjects);
    this.checkToggleTriggers?.(0);
    this.checkPickupTriggers?.(0);
    this.checkCountTriggers?.(0);
    this.checkCollisionTriggers?.(0);
    this.checkInstantCountTriggers?.(0);
    this.checkOnDeathTriggers?.(0);
    this.checkTouchTriggers?.(0);
    window.levelObjects = levelObjects;
    window.settingslist = settingslist;
    this._ownedSceneChildren = this._scene.children.list.filter(object => !sceneChildrenBefore.has(object));
    this._ownedContainerChildren = {
      additive: this.additiveContainer.list.filter(object => !containerChildrenBefore.additive.has(object)),
      normal: this.container.list.filter(object => !containerChildrenBefore.normal.has(object)),
      top: this.topContainer.list.filter(object => !containerChildrenBefore.top.has(object))
    };
  }
  resetForReload() {
    const scene = this._scene;
    if (!scene) return;
    let firstError = null;
    const noteError = (error) => { if (!firstError) firstError = error; };
    const preserved = [];
    const detachForeign = (container, kind) => {
      if (!container || !Array.isArray(container.list)) return;
      const owned = new Set((this._ownedContainerChildren && this._ownedContainerChildren[kind]) || []);
      for (const child of container.list.slice()) {
        if (owned.has(child)) continue;
        try {
          container.remove(child, false);
          preserved.push({ kind, child });
        } catch (error) {
          noteError(error);
        }
      }
    };
    try { if (this._endPortalContainer) this._endPortalContainer.destroy(true); } catch (error) { noteError(error); }
    try { if (this._endPortalShine) this._endPortalShine.destroy(); } catch (error) { noteError(error); }
    try { if (this._endPortalEmitter) this._endPortalEmitter.destroy(); } catch (error) { noteError(error); }
    this._endPortalContainer = null;
    this._endPortalShine = null;
    this._endPortalEmitter = null;
    detachForeign(this.additiveContainer, "additive");
    detachForeign(this.container, "normal");
    detachForeign(this.topContainer, "top");
    const killTweensDeep = (object) => {
      if (!object) return;
      try { scene.tweens.killTweensOf(object); } catch (error) { noteError(error); }
      if (Array.isArray(object.list)) {
        for (const child of object.list.slice()) killTweensDeep(child);
      }
    };
    const destroyOwned = (object) => {
      if (!object) return;
      killTweensDeep(object);
      try { object.destroy(true); } catch (error) { noteError(error); }
    };
    const owned = this._ownedContainerChildren || {};
    for (const kind of ["additive", "normal", "top"]) {
      for (const child of (owned[kind] || []).slice()) destroyOwned(child);
    }
    for (const child of (this._ownedSceneChildren || []).slice()) destroyOwned(child);
    const groundObjects = new Set([
      ...(this._groundTiles || []), ...(this._ceilingTiles || []),
      ...(this._ground2Tiles || []), ...(this._ceiling2Tiles || []),
      this._groundLine, this._ceilingLine,
      this._groundShadowL, this._groundShadowR,
      this._ceilingShadowL, this._ceilingShadowR
    ]);
    for (const object of groundObjects) destroyOwned(object);
    for (const container of [this.additiveContainer, this.container, this.topContainer]) {
      try { if (container) container.destroy(); } catch (error) { noteError(error); }
    }
    const cameraXRef = this._cameraXRef;
    const fresh = new window.LevelObject(scene, cameraXRef);
    for (const key of Object.keys(this)) delete this[key];
    Object.assign(this, fresh);
    for (const entry of preserved) {
      const target = entry.kind === "additive" ? this.additiveContainer : (entry.kind === "normal" ? this.container : this.topContainer);
      if (!target || !entry.child || entry.child.active === false) continue;
      try { target.add(entry.child); } catch (error) { noteError(error); }
    }
    if (firstError) throw firstError;
  }

  _isOfficialLevel() {
    const levelId = window.currentlevel?.[2];
    return !!levelId && Array.isArray(window.allLevels) && window.allLevels.some(level => level?.[2] === levelId);
  }

  _isStoredUserLevel() {
    return String(window.currentlevel?.[2] || "").startsWith("local_");
  }

  _secretCoinProgressKey() {
    return `gd_secretCoins_${window.currentlevel?.[2] || "level_1"}`;
  }

  _userCoinProgressKey() {
    return `gd_userCoins_${window.currentlevel?.[2] || "level_1"}`;
  }

  _loadSecretCoinProgress() {
    if (!this._isOfficialLevel()) return new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(this._secretCoinProgressKey()) || "[]");
      return new Set(Array.isArray(saved) ? saved.slice(0, SECRET_COIN_MAX_PER_LEVEL).map(String) : []);
    } catch (_error) {
      return new Set();
    }
  }

  _loadUserCoinProgress() {
    if (window.isEditor || this._isOfficialLevel()) return new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(this._userCoinProgressKey()) || "[]");
      return new Set(Array.isArray(saved) ? saved.slice(0, SECRET_COIN_MAX_PER_LEVEL).map(String) : []);
    } catch (_error) {
      return new Set();
    }
  }

  resetUserCoinsForEditor() {
    this._userCoinRunCollected.clear();
    this._userCoinCompleted.clear();
    for (const sprite of this._coinSprites) {
      if (sprite?._userCoinId === undefined) continue;
      this._setUserCoinAnimation(sprite, false);
      sprite.setVisible(true).setAlpha(1);
    }
    for (const collider of this.objects) {
      if (collider?.userCoinId !== undefined) {
        collider._userCoinCompleted = false;
        collider.activated = false;
      }
    }
  }

  resetCoinsForEditorCompletion() {
    this._editorEndSecretCoinSlots = new Set(
      this._coinSprites
        .filter(sprite => sprite?._secretCoinSlot !== undefined && this._secretCoinRunCollected.has(String(sprite._secretCoinId)))
        .map(sprite => sprite._secretCoinSlot)
        .filter(slot => Number.isInteger(slot))
    );
    this._editorEndUserCoinSlots = new Set(
      this._coinSprites
        .filter(sprite => sprite?._userCoinSlot !== undefined && this._userCoinRunCollected.has(String(sprite._userCoinId)))
        .map(sprite => sprite._userCoinSlot)
        .filter(slot => Number.isInteger(slot))
    );
    this._secretCoinRunCollected.clear();
    this._userCoinRunCollected.clear();
    this._secretCoinCompleted.clear();
    this._userCoinCompleted.clear();
    for (const sprite of this._coinSprites) {
      if (sprite?._secretCoinId !== undefined) this._setSecretCoinAnimation(sprite, false);
      if (sprite?._userCoinId !== undefined) this._setUserCoinAnimation(sprite, false);
      if (sprite) sprite.setVisible(true).setAlpha(1);
    }
    for (const collider of this.objects) {
      if (collider?.secretCoinId !== undefined || collider?.userCoinId !== undefined) {
        collider._secretCoinCompleted = false;
        collider._userCoinCompleted = false;
        collider.activated = false;
      }
    }
  }

  _setSecretCoinAnimation(sprite, collected) {
    if (!sprite) return;
    sprite._animFrames = collected ? SECRET_COIN_ANIM_FRAMES : [
      "secretCoin_01_001.png",
      "secretCoin_01_002.png",
      "secretCoin_01_003.png",
      "secretCoin_01_004.png"
    ];
    sprite._animIdx = 0;
    const frameInfo = getAtlasFrame(this._scene, sprite._animFrames[0]);
    if (frameInfo) sprite.setTexture(frameInfo.atlas, frameInfo.frame);
    sprite._secretCoinCompleted = !!collected;
  }

  _setUserCoinAnimation(sprite, collected) {
    if (!sprite) return;
    sprite._animFrames = collected ? USER_COIN_ANIM_FRAMES : [
      "secretCoin_2_01_001.png",
      "secretCoin_2_01_002.png",
      "secretCoin_2_01_003.png",
      "secretCoin_2_01_004.png"
    ];
    sprite._animIdx = 0;
    const frameInfo = getAtlasFrame(this._scene, sprite._animFrames[0]);
    if (frameInfo) sprite.setTexture(frameInfo.atlas, frameInfo.frame);
    sprite._userCoinCompleted = !!collected;
  }

  tryCollectSecretCoin(collider) {
    if (collider?.secretCoinId === undefined || this._secretCoinCompleted.has(String(collider.secretCoinId))) return false;
    if (this._secretCoinRunCollected.size >= SECRET_COIN_MAX_PER_LEVEL) return false;
    this._secretCoinRunCollected.add(String(collider.secretCoinId));
    return true;
  }

  tryCollectUserCoin(collider) {
    if (collider?.userCoinId === undefined || this._userCoinCompleted.has(String(collider.userCoinId))) return false;
    if (this._userCoinRunCollected.size >= SECRET_COIN_MAX_PER_LEVEL) return false;
    this._userCoinRunCollected.add(String(collider.userCoinId));
    return true;
  }

  commitSecretCoins() {
    if (!this._isOfficialLevel()) return;
    const saved = this._loadSecretCoinProgress();
    const newlyCollected = [...this._secretCoinRunCollected]
      .filter(id => !saved.has(id))
      .slice(0, SECRET_COIN_MAX_PER_LEVEL - saved.size);
    for (const id of newlyCollected) saved.add(id);
    if (!newlyCollected.length) return;

    localStorage.setItem(this._secretCoinProgressKey(), JSON.stringify([...saved].slice(0, SECRET_COIN_MAX_PER_LEVEL)));
    const collectedSlots = this._coinSprites
      .filter(sprite => sprite?._secretCoinId !== undefined && saved.has(String(sprite._secretCoinId)))
      .map(sprite => sprite._secretCoinSlot)
      .filter(slot => Number.isInteger(slot))
      .slice(0, SECRET_COIN_MAX_PER_LEVEL);
    localStorage.setItem(`${this._secretCoinProgressKey()}_slots`, JSON.stringify(collectedSlots));
    this._secretCoinCompleted = saved;
    this._scene._totalsecretcoins = (this._scene._totalsecretcoins || 0) + newlyCollected.length;
    window._totalsecretcoins = this._scene._totalsecretcoins;
    localStorage.setItem("gd_totalsecretcoins", String(this._scene._totalsecretcoins));
    for (const sprite of this._coinSprites) {
      if (sprite?._secretCoinId !== undefined && saved.has(String(sprite._secretCoinId))) {
        this._setSecretCoinAnimation(sprite, true);
        sprite.setVisible(true).setAlpha(1);
      }
    }
  }

  commitUserCoins() {
    if (window.isEditor || this._isOfficialLevel() || this._isStoredUserLevel()) return;
    const saved = this._loadUserCoinProgress();
    const newlyCollected = [...this._userCoinRunCollected]
      .filter(id => !saved.has(id))
      .slice(0, SECRET_COIN_MAX_PER_LEVEL - saved.size);
    for (const id of newlyCollected) saved.add(id);
    if (!newlyCollected.length) return;

    localStorage.setItem(this._userCoinProgressKey(), JSON.stringify([...saved].slice(0, SECRET_COIN_MAX_PER_LEVEL)));
    const collectedSlots = this._coinSprites
      .filter(sprite => sprite?._userCoinId !== undefined && saved.has(String(sprite._userCoinId)))
      .map(sprite => sprite._userCoinSlot)
      .filter(slot => Number.isInteger(slot))
      .slice(0, SECRET_COIN_MAX_PER_LEVEL);
    localStorage.setItem(`${this._userCoinProgressKey()}_slots`, JSON.stringify(collectedSlots));
    this._userCoinCompleted = saved;
    this._scene._totalusercoins = (this._scene._totalusercoins || 0) + newlyCollected.length;
    window._totalusercoins = this._scene._totalusercoins;
    localStorage.setItem("gd_totalusercoins", String(this._scene._totalusercoins));
    for (const sprite of this._coinSprites) {
      if (sprite?._userCoinId !== undefined && saved.has(String(sprite._userCoinId))) {
        this._setUserCoinAnimation(sprite, true);
        sprite.setVisible(true).setAlpha(1);
      }
    }
  }
  _setUpSettings(settingsStr) {
    this._initialColors = {};
    this._initialCopies = {};
    this._initialOpacity = {};
    this._channelBlending = { 1007: true };
    this._backgroundId = null;
    this._groundId = null;
    if (!settingsStr) return;
    let pairs = settingsStr.split(",");
    window.settingsMap = {};
    for (let i = 0; i + 1 < pairs.length; i += 2) {
      settingsMap[pairs[i]] = pairs[i + 1];
    }
    let colorStr = settingsMap["kS38"];
    window._backgroundId = getBackgroundDisplayId(settingsMap["kA6"]);
    window._groundId = getGroundTextureId(settingsMap["kA7"]);
    if (colorStr) {
      let channels = colorStr.split("|");
      for (let ch of channels) {
        if (!ch) continue;
        let props = ch.split("_");
        let colorProps = {};
        for (let j = 0; j + 1 < props.length; j += 2) {
          colorProps[parseInt(props[j], 10)] = props[j + 1];
        }
        let channelId = parseInt(colorProps[6], 10);
        if (channelId === 1005 || channelId === 1006) {
          this._channelBlending[channelId] = colorProps[5] === "1";
          continue;
        }
        if (channelId === 1007) continue;
        if (!isNaN(channelId)) {
          const playerColor = parseInt(colorProps[4] ?? "-1", 10);
          this._initialColors[channelId] = playerColor === 1
            ? channelHexToRgb(window.mainColor ?? 0xffffff)
            : playerColor === 2
              ? channelHexToRgb(window.secondaryColor ?? 0xffffff)
              : {
                r: parseInt(colorProps[1] || "255", 10),
                g: parseInt(colorProps[2] || "255", 10),
                b: parseInt(colorProps[3] || "255", 10)
              };
          this._channelBlending[channelId] = colorProps[5] === "1";
          const channelOpacity = parseFloat(colorProps[7]);
          if (Number.isFinite(channelOpacity) && channelOpacity !== 1) {
            this._initialOpacity[channelId] = Math.max(0, Math.min(1, channelOpacity));
          }
          const copySource = parseInt(colorProps[9] || "0", 10);
          if (copySource > 0 && copySource !== channelId) {
            this._initialCopies[channelId] = {
              source: copySource,
              hsv: parseChannelHsv(colorProps[10])
            };
          }
        }
      }
    }
    let parseColorEntry = (str) => {
      if (!str) return null;
      let props = str.split("_");
      let cp = {};
      for (let j = 0; j + 1 < props.length; j += 2) {
        cp[parseInt(props[j], 10)] = props[j + 1];
      }
      return {
        r: parseInt(cp[1] || "255", 10),
        g: parseInt(cp[2] || "255", 10),
        b: parseInt(cp[3] || "255", 10)
      };
    };
    const legacyHeaderChannels = {
      kS29: 1000,
      kS30: 1001,
      kS31: 1002,
      kS32: 1004,
      kS33: 1,
      kS34: 2,
      kS35: 3,
      kS36: 4,
      kS37: 1003
    };
    for (const headerKey in legacyHeaderChannels) {
      const channelId = legacyHeaderChannels[headerKey];
      if (this._initialColors[channelId] || !settingsMap[headerKey]) continue;
      const entryProps = {};
      const legacyParts = settingsMap[headerKey].split("_");
      for (let propIndex = 0; propIndex + 1 < legacyParts.length; propIndex += 2) {
        entryProps[parseInt(legacyParts[propIndex], 10)] = legacyParts[propIndex + 1];
      }
      const playerColor = parseInt(entryProps[4] ?? "-1", 10);
      const col = playerColor === 1
        ? channelHexToRgb(window.mainColor ?? 0xffffff)
        : playerColor === 2
          ? channelHexToRgb(window.secondaryColor ?? 0xffffff)
          : parseColorEntry(settingsMap[headerKey]);
      if (col) {
        this._initialColors[channelId] = col;
        this._channelBlending[channelId] = entryProps[5] === "1";
      }
    }
    this._legacyColorLevel = !settingsMap["kS38"] && !!settingsMap["kS29"];
    if (this._legacyColorLevel) this._channelBlending[1002] = true;
  }
  _buildGround() {
    if (window.isEditor) return; // not dealing with ts rn
    const scene = this._scene;
    window._groundId = window._groundId ? window._groundId : "00";
    
    const groundFrame = scene.textures.getFrame("groundSquare_" + window._groundId + "_001.png");
    this._tileW = groundFrame ? groundFrame.width : 1012;
    this._groundTiles = [];
    this._ceilingTiles = [];
    this._ground2Tiles = [];
    this._ceiling2Tiles = [];
    const ground2TexKey = "groundSquare_" + window._groundId + "_2_001.png";
    const hasGround2 = scene.textures.exists(ground2TexKey);
    let tileCount = Math.ceil(screenWidth / this._tileW) + 2;
    let groundY = b(0);
    const startX = -centerX;
    for (let i = 0; i < tileCount; i++) {
      let tileX = startX + i * this._tileW;
      let groundTile = scene.add.image(0, groundY, "groundSquare_" + window._groundId + "_001.png");
      groundTile.setOrigin(0, 0);
      groundTile.setTint(17578);
      groundTile.setDepth(20);
      groundTile._worldX = tileX;
      this._groundTiles.push(groundTile);
      if (hasGround2) {
        let ground2Tile = scene.add.image(0, groundY, ground2TexKey);
        ground2Tile.setOrigin(0, 0);
        ground2Tile.setTint(this._ground2Tint);
        ground2Tile.setDepth(20.5);
        ground2Tile._worldX = tileX;
        this._ground2Tiles.push(ground2Tile);
      }
      let ceilingTile = scene.add.image(0, groundY, "groundSquare_" + window._groundId + "_001.png");
      ceilingTile.setOrigin(0, 1);
      ceilingTile.setFlipY(true);
      ceilingTile.setTint(17578);
      ceilingTile.setDepth(20);
      ceilingTile.setVisible(false);
      ceilingTile._worldX = tileX;
      this._ceilingTiles.push(ceilingTile);
      if (hasGround2) {
        let ceiling2Tile = scene.add.image(0, groundY, ground2TexKey);
        ceiling2Tile.setOrigin(0, 1);
        ceiling2Tile.setFlipY(true);
        ceiling2Tile.setTint(this._ground2Tint);
        ceiling2Tile.setDepth(20.5);
        ceiling2Tile.setVisible(false);
        ceiling2Tile._worldX = tileX;
        this._ceiling2Tiles.push(ceiling2Tile);
      }
    }
    this._maxGroundWorldX = startX + (tileCount - 1) * this._tileW;
    this._groundShift = ((startX % this._tileW) + this._tileW) % this._tileW;
    const floorLineFrame = scene.textures.getFrame("GJ_WebSheet", "floorLine_01_001.png");
    const floorLineWidth = floorLineFrame ? floorLineFrame.width : 888;
    const floorLineScale = (screenWidth + SHAKE_MAX_OFFSET * 2) / floorLineWidth;
    this._groundLine = scene.add.image(screenWidth / 2, groundY - 1, "GJ_WebSheet", "floorLine_01_001.png").setOrigin(0.5, 0).setScale(floorLineScale, 1).setBlendMode(S).setDepth(21).setScrollFactor(0);
    this._ceilingLine = scene.add.image(screenWidth / 2, groundY + 1, "GJ_WebSheet", "floorLine_01_001.png").setOrigin(0.5, 1).setScale(floorLineScale, 1).setFlipY(true).setBlendMode(S).setDepth(21).setScrollFactor(0).setVisible(false);
    for (const lineSprite of [this._groundLine, this._ceilingLine]) {
      lineSprite._eeColorChannel = 1002;
      if (!this._colorChannelSprites[1002]) this._colorChannelSprites[1002] = [];
      this._colorChannelSprites[1002].push(lineSprite);
    }
    const shadowAlpha = 100 / 255;
    this._groundShadowL = scene.add.image(-1, groundY, "GJ_WebSheet", "groundSquareShadow_001.png").setOrigin(0, 0).setScrollFactor(0).setDepth(22).setAlpha(shadowAlpha).setScale(0.7, 1).setBlendMode(E);
    this._groundShadowR = scene.add.image(screenWidth + 1, groundY, "GJ_WebSheet", "groundSquareShadow_001.png").setOrigin(1, 0).setScrollFactor(0).setDepth(22).setAlpha(shadowAlpha).setScale(0.7, 1).setFlipX(true).setBlendMode(E);
    this._ceilingShadowL = scene.add.image(-1, groundY, "GJ_WebSheet", "groundSquareShadow_001.png").setOrigin(0, 1).setScrollFactor(0).setDepth(22).setAlpha(shadowAlpha).setScale(0.7, 1).setFlipY(true).setBlendMode(E).setVisible(false);
    this._ceilingShadowR = scene.add.image(screenWidth + 1, groundY, "GJ_WebSheet", "groundSquareShadow_001.png").setOrigin(1, 1).setScrollFactor(0).setDepth(22).setAlpha(shadowAlpha).setScale(0.7, 1).setFlipX(true).setFlipY(true).setBlendMode(E).setVisible(false);
  }
  applyGroundTexture() {
    if (window.isEditor) return; // not dealing with ts rn
    const gId = window._groundId || "00";
    const texKey = "groundSquare_" + gId + "_001.png";
    if (!this._scene.textures.exists(texKey)) return;
    const groundFrame = this._scene.textures.getFrame(texKey);
    this._tileW = groundFrame ? groundFrame.width : this._tileW;
    for (let tile of this._groundTiles) {
      tile.setTexture(texKey);
    }
    for (let tile of this._ceilingTiles) {
      tile.setTexture(texKey);
    }

    const ground2TexKey = "groundSquare_" + gId + "_2_001.png";
    const hasGround2 = this._scene.textures.exists(ground2TexKey);
    this._ground2Tiles = this._ground2Tiles || [];
    this._ceiling2Tiles = this._ceiling2Tiles || [];

    if (hasGround2) {
      for (let i = 0; i < this._groundTiles.length; i++) {
        const groundTile = this._groundTiles[i];
        const ceilingTile = this._ceilingTiles[i];
        if (!groundTile || !ceilingTile) continue;

        if (!this._ground2Tiles[i]) {
          const ground2Tile = this._scene.add.image(groundTile.x || 0, groundTile.y || b(0), ground2TexKey);
          ground2Tile.setOrigin(0, 0);
          ground2Tile.setTint(this._ground2Tint);
          ground2Tile.setDepth(20.5);
          ground2Tile._worldX = groundTile._worldX;
          this._ground2Tiles[i] = ground2Tile;
        } else {
          this._ground2Tiles[i].setTexture(ground2TexKey);
          this._ground2Tiles[i].setTint(this._ground2Tint);
        }
        this._ground2Tiles[i].setVisible(true);

        if (!this._ceiling2Tiles[i]) {
          const ceiling2Tile = this._scene.add.image(ceilingTile.x || 0, ceilingTile.y || b(0), ground2TexKey);
          ceiling2Tile.setOrigin(0, 1);
          ceiling2Tile.setFlipY(true);
          ceiling2Tile.setTint(this._ground2Tint);
          ceiling2Tile.setDepth(20.5);
          ceiling2Tile.setVisible(false);
          ceiling2Tile._worldX = ceilingTile._worldX;
          this._ceiling2Tiles[i] = ceiling2Tile;
        } else {
          this._ceiling2Tiles[i].setTexture(ground2TexKey);
          this._ceiling2Tiles[i].setFlipY(true);
          this._ceiling2Tiles[i].setTint(this._ground2Tint);
        }
        this._ceiling2Tiles[i].setVisible(false);
      }
    } else {
      for (let tile of this._ground2Tiles || []) {
        if (tile) tile.setVisible(false);
      }
      for (let tile of this._ceiling2Tiles || []) {
        if (tile) tile.setVisible(false);
      }
    }
  }
  resizeScreen() {
    var newTile;
    var newCeilingTile;
    const scene = this._scene;
    const tileWidth = this._tileW;
    const requiredTileCount = Math.ceil(screenWidth / tileWidth) + 2;
    const groundY = b(0);
    while (this._groundTiles.length < requiredTileCount) {
      const newTileX = this._maxGroundWorldX + tileWidth;
      let newGroundTile = scene.add.image(0, groundY, "groundSquare_" + window._groundId + "_001.png");
      newGroundTile.setOrigin(0, 0).setTint(((newTile = this._groundTiles[0]) == null ? undefined : newTile.tintTopLeft) || 17578).setDepth(20);
      newGroundTile._worldX = newTileX;
      this._groundTiles.push(newGroundTile);
      const ground2TexKey = "groundSquare_" + window._groundId + "_2_001.png";
      if (scene.textures.exists(ground2TexKey)) {
        let newGround2Tile = scene.add.image(0, groundY, ground2TexKey);
        newGround2Tile.setOrigin(0, 0).setTint(this._ground2Tint).setDepth(20.5);
        newGround2Tile._worldX = newTileX;
        this._ground2Tiles.push(newGround2Tile);
      }
      let newCeilingTile = scene.add.image(0, groundY, "groundSquare_" + window._groundId + "_001.png");
      newCeilingTile.setOrigin(0, 1).setFlipY(true).setTint(((newTile = this._groundTiles[0]) == null ? undefined : newTile.tintTopLeft) || 17578).setDepth(20).setVisible(false);
      newCeilingTile._worldX = newTileX;
      this._ceilingTiles.push(newCeilingTile);
      if (scene.textures.exists(ground2TexKey)) {
        let newCeiling2Tile = scene.add.image(0, groundY, ground2TexKey);
        newCeiling2Tile.setOrigin(0, 1).setFlipY(true).setTint(this._ground2Tint).setDepth(20.5).setVisible(false);
        newCeiling2Tile._worldX = newTileX;
        this._ceiling2Tiles.push(newCeiling2Tile);
      }
      this._maxGroundWorldX = newTileX;
    }
    const floorLineFrame = this._scene.textures.getFrame("GJ_WebSheet", "floorLine_01_001.png");
    const floorLineScale = (screenWidth + SHAKE_MAX_OFFSET * 2) / (floorLineFrame ? floorLineFrame.width : 888);
    this._groundLine.x = screenWidth / 2;
    this._groundLine.setScale(floorLineScale, 1);
    this._ceilingLine.x = screenWidth / 2;
    this._ceilingLine.setScale(floorLineScale, 1);
    this._groundShadowR.x = screenWidth + 1;
    this._ceilingShadowR.x = screenWidth + 1;
  }
  updateGroundTiles(cameraY = 0) {
    const cameraX = this._cameraXRef.value;
    const shakeX = this.shakeOffsetX || 0;
    const shakeY = this.shakeOffsetY || 0;
    const tileWidth = this._tileW;
    let leftTileIndex;
    let rightTileIndex;
    let maxWorldX = -Infinity;
    const ceilingActive = !this._flyGroundActive && this._flyCeilingY !== null;
    if (this._flyVisualOnly && this._flyCeilingY !== null) {
      leftTileIndex = b(0) + cameraY;
      rightTileIndex = b(this._flyCeilingY) + cameraY;
    } else if (this._flyGroundActive && this._groundTargetValue > 0.001) {
      let groundTarget = this._groundTargetValue;
      const visualFloorInset = Number.isFinite(Number(this._flyVisualFloorInset)) ? Number(this._flyVisualFloorInset) : 0;
      const visualCeilingInset = Number.isFinite(Number(this._flyVisualCeilingInset)) ? Number(this._flyVisualCeilingInset) : 0;
      let targetGroundY = 620 - visualFloorInset;
      let targetCeilingY = 20 + visualCeilingInset;
      let groundScreenY = b(0) + cameraY;
      let ceilingScreenY = 0;
      leftTileIndex = groundScreenY + (targetGroundY - groundScreenY) * groundTarget;
      rightTileIndex = ceilingScreenY + (targetCeilingY - ceilingScreenY) * groundTarget;
      if (leftTileIndex > groundScreenY) {
        leftTileIndex = groundScreenY;
      }
    } else {
      leftTileIndex = b(0) + cameraY;
      rightTileIndex = ceilingActive ? 20 : 0;
    }
    const ground2TexKey = "groundSquare_" + (window._groundId || "00") + "_2_001.png";
    const hasGround2 = this._scene.textures.exists(ground2TexKey);
    const tileCount = this._groundTiles.length;
    const groundShift = this._groundShift || 0;
    const _fx = this._camFx;
    let _leftEdgeMargin = 0;
    if (_fx) {
      const _z = _fx.zoom > 0 ? _fx.zoom : 1;
      if (_z < 1) _leftEdgeMargin = (screenWidth / 2) * (1 / _z - 1);
      _leftEdgeMargin += (screenHeight / 2) * Math.abs(Math.sin(_fx.rot || 0));
    }
    const firstColumn = Math.floor((cameraX - SHAKE_MAX_OFFSET - groundShift - _leftEdgeMargin) / tileWidth);
    for (let i = 0; i < tileCount; i++) {
      let groundTile = this._groundTiles[i];
      let ceilingTile = this._ceilingTiles[i];
      const column = firstColumn + ((((i - firstColumn) % tileCount) + tileCount) % tileCount);
      groundTile._worldX = column * tileWidth + groundShift;
      ceilingTile._worldX = groundTile._worldX;
      if (groundTile._worldX > maxWorldX) maxWorldX = groundTile._worldX;
      this._maxGroundWorldX = maxWorldX;
      let tileScreenX = groundTile._worldX - cameraX + shakeX;
      groundTile.x = tileScreenX;
      groundTile.y = leftTileIndex + shakeY;
      const ground2Tile = this._ground2Tiles?.[i];
      if (ground2Tile) {
        ground2Tile.x = tileScreenX;
        ground2Tile.y = leftTileIndex + shakeY;
        ground2Tile.setVisible(hasGround2);
      }
      ceilingTile.x = tileScreenX;
      ceilingTile.y = rightTileIndex + shakeY;
      const ceilingVisibleForTile = this._flyGroundActive && this._groundTargetValue > 0 || ceilingActive;
      ceilingTile.setVisible(ceilingVisibleForTile);
      const ceiling2Tile = this._ceiling2Tiles?.[i];
      if (ceiling2Tile) {
        ceiling2Tile.x = tileScreenX;
        ceiling2Tile.y = rightTileIndex + shakeY;
        ceiling2Tile.setVisible(hasGround2 && ceilingVisibleForTile);
      }
    }
    this._groundLine.x = screenWidth / 2 + shakeX;
    this._groundLine.y = leftTileIndex + shakeY;
    this._ceilingLine.x = screenWidth / 2 + shakeX;
    if (this._flyGroundActive && this._groundTargetValue > 0 || ceilingActive) {
      this._ceilingLine.y = rightTileIndex + shakeY;
      this._ceilingLine.setVisible(true);
    } else {
      this._ceilingLine.setVisible(false);
    }
    this._groundShadowL.y = leftTileIndex + shakeY;
    this._groundShadowR.y = leftTileIndex + shakeY;
    let ceilingVisible = this._flyGroundActive && this._groundTargetValue > 0 || ceilingActive;
    this._ceilingShadowL.y = rightTileIndex + shakeY;
    this._ceilingShadowR.y = rightTileIndex + shakeY;
    this._ceilingShadowL.setVisible(ceilingVisible);
    this._ceilingShadowR.setVisible(ceilingVisible);
  }
  shiftGroundTiles(shiftAmount) {
    for (let i = 0; i < this._groundTiles.length; i++) {
      this._groundTiles[i]._worldX += shiftAmount;
      this._ceilingTiles[i]._worldX += shiftAmount;
      if (this._ground2Tiles?.[i]) this._ground2Tiles[i]._worldX += shiftAmount;
      if (this._ceiling2Tiles?.[i]) this._ceiling2Tiles[i]._worldX += shiftAmount;
    }
    this._maxGroundWorldX += shiftAmount;
    this._groundShift = ((((this._groundShift || 0) + shiftAmount) % this._tileW) + this._tileW) % this._tileW;
  }
  resetGroundTiles(cameraX) {
    const tileWidth = this._tileW;
    for (let i = 0; i < this._groundTiles.length; i++) {
      this._groundTiles[i]._worldX = cameraX + i * tileWidth;
      this._ceilingTiles[i]._worldX = cameraX + i * tileWidth;
      if (this._ground2Tiles?.[i]) this._ground2Tiles[i]._worldX = cameraX + i * tileWidth;
      if (this._ceiling2Tiles?.[i]) this._ceiling2Tiles[i]._worldX = cameraX + i * tileWidth;
    }
    this._maxGroundWorldX = cameraX + (this._groundTiles.length - 1) * tileWidth;
    this._groundShift = ((cameraX % tileWidth) + tileWidth) % tileWidth;
    this.resetGroundState();
  }
  resetGroundState() {
    this._portalFreeMode = false;
    this._flyGroundActive = false;
    this._groundTargetValue = 0;
    this._groundAnimating = false;
    this._groundY = 0;
    this._ceilingY = null;
    this._flyCeilingY = null;
    this._flyVisualOnly = false;
    this._flyVisualFloorInset = 0;
    this._flyVisualCeilingInset = 0;
    this.flyCameraTarget = null;
  }
  _computeFlyBounds(centerY, height = f, isPortal = false) {
    let floorY;
    if (isPortal) {
      floorY = centerY - f / 2;
    } else {
      floorY = centerY - height / 2;
    }
    floorY = Math.floor(floorY / a) * a;
    floorY = Math.max(0, floorY);
    return {
      floorY: floorY,
      ceilingY: floorY + height
    };
  }
  setPortalFreeMode(enabled) {
    this._portalFreeMode = !!enabled;
    if (this._portalFreeMode && (this._flyGroundActive || this._flyCeilingY !== null || this.flyCameraTarget !== null)) {
      this.setFlyMode(false, 0);
    }
  }
  setFlyMode(enabled, centerY, height = f, visualOnly = false, cameraHeight = height) {
    if (enabled && this._portalFreeMode) return;
    if (enabled) {
      let bounds = this._computeFlyBounds(centerY, height, visualOnly);
      this._flyFloorY = bounds.floorY;
      this._flyCeilingY = bounds.ceilingY;
      this._flyVisualOnly = visualOnly;
      const cameraSpan = Number.isFinite(Number(cameraHeight)) ? Number(cameraHeight) : height;
      const defaultFlySpan = Number.isFinite(Number(typeof f !== "undefined" ? f : cameraSpan)) ? Number(typeof f !== "undefined" ? f : cameraSpan) : cameraSpan;
      const visualSpanShrink = Math.max(0, defaultFlySpan - cameraSpan);
      this._flyVisualFloorInset = visualOnly ? 0 : visualSpanShrink / 2;
      this._flyVisualCeilingInset = visualOnly ? 0 : visualSpanShrink / 2;
      if (visualOnly) {
        this._flyGroundActive = true;
      } else {
        this._flyGroundActive = true;
      }
      let flyCenter = this._flyFloorY + cameraSpan / 2;
      this.flyCameraTarget = flyCenter - 320 + o;
      if (this.flyCameraTarget < 0) {
        this.flyCameraTarget = 0;
      }
      let currentCameraY = this._scene && this._scene._cameraY || 0;
      this._groundStartScreenY = b(0) + currentCameraY;
      this._ceilingStartScreenY = 0;
      this._groundAnimFrom = this._groundTargetValue;
      this._groundAnimTo = 1;
      this._groundAnimTime = 0;
      this._groundAnimDuration = 0.5;
      this._groundAnimating = true;
    } else {
      this.flyCameraTarget = null;
      this._flyCeilingY = null;
      this._flyFloorY = null;
      this._flyVisualOnly = false;
      this._flyVisualFloorInset = 0;
      this._flyVisualCeilingInset = 0;
      if (this._flyGroundActive) {
        this._groundAnimFrom = this._groundTargetValue;
        this._groundAnimTo = 0;
        this._groundAnimTime = 0;
        this._groundAnimDuration = 0.5;
        this._groundAnimating = true;
        this._flyGroundActive = false;
      } else {
        this._groundAnimating = false;
        this._groundTargetValue = 0;
      }
    }
  }
  stepGroundAnimation(deltaTime) {
    if (!this._groundAnimating) {
      return;
    }
    this._groundAnimTime += deltaTime;
    let progress = this._groundAnimDuration > 0 ? Math.min(this._groundAnimTime / this._groundAnimDuration, 1) : 1;
    this._groundTargetValue = this._groundAnimFrom + (this._groundAnimTo - this._groundAnimFrom) * progress;
    if (progress >= 1) {
      this._groundAnimating = false;
      this._groundTargetValue = this._groundAnimTo;
      if (this._groundAnimTo === 0) {
        this._flyGroundActive = false;
      }
    }
  }
  getFloorY() {
    if (this._flyGroundActive) {
      if (this._flyVisualOnly) {
        return 0;
      }
      return this._flyFloorY;
    } else {
      return 0;
    }
  }
  getCeilingY() {
    if (this._flyCeilingY !== null) {
      return this._flyCeilingY;
    } else {
      return null;
    }
  }
  _applyVisualProps(scene, sprite, frameName, objectData, colorData = null) {
    if (!sprite) {
      return;
    }
    const textureInfo = getAtlasFrame(scene, frameName);
    const pixelSheetScale = textureInfo?.atlas === "PixelSheet_01-hd" ? 0.5 : 1;
    let offsetX = 0;
    let offsetY = 0;
    // Trimmed frames are already drawn at their spriteSourceSize offset inside
    // the source rect (the sprite origin uses realWidth/realHeight), so no trim
    // offset is added here. Only frames with an explicit gjSpriteOffset move.
    const customData = textureInfo
      ? (scene.textures.get(textureInfo.atlas).get(textureInfo.frame)?.customData || {})
      : {};
    if (customData.gjSpriteOffset) {
      offsetX = customData.gjSpriteOffset.x || 0;
      offsetY = -(customData.gjSpriteOffset.y || 0);
    }
    const lineFrameKey = frameName.replace(/(_glow)?_001\.png$/, "");
    if (PERSP_LINE_FRAME_OFFSET_Y[lineFrameKey] !== undefined) {
      offsetY = PERSP_LINE_FRAME_OFFSET_Y[lineFrameKey];
    }
    if (objectData.flipX) {
      sprite.setFlipX(true);
      offsetX = -offsetX;
    }
    if (objectData.flipY) {
      sprite.setFlipY(true);
      offsetY = -offsetY;
    }
    let totalRotation = (sprite.getData("gjBaseRotationDeg") || 0) + objectData.rot;
    const objectScale = gdObjectScale(objectData);
    objectScale.x *= pixelSheetScale;
    objectScale.y *= pixelSheetScale;
    const objectWarp = gdObjectWarp(objectData);
    if (totalRotation !== 0 || objectScale.x !== 1 || objectScale.y !== 1 || objectWarp !== 0) {
      const placed = gdTransformLocalPoint(
        offsetX, offsetY, totalRotation, objectScale.x, objectScale.y, objectWarp
      );
      offsetX = placed.x;
      offsetY = placed.y;
    }
    sprite._eeVisOffX = offsetX;
    sprite._eeVisOffY = offsetY;
    sprite.x += offsetX;
    sprite.y += offsetY;
    applyGDObjectTransform(sprite, totalRotation, objectScale.x, objectScale.y, objectWarp);
    sprite._eeObjScaleX = sprite._eeBaseScaleX;
    sprite._eeObjScaleY = sprite._eeBaseScaleY;
    if (colorData) {
      const blackDefault = colorData.black === true || colorData.tint === 0;
      if (colorData.tint !== undefined) {
        sprite.setTint(colorData.tint);
      }
      if (blackDefault) {
        sprite.setTint(0);
        sprite._isBlack = true;
        sprite._canColor = colorData.can_color === true;
        sprite._blackDefault = sprite._canColor && !(Number(objectData?.color1) > 0);
      }
    }
  }
  _addVisualSprite(sprite, objectData = null) {
    if (sprite) {
      if (objectData && objectData.blend === "additive") {
        sprite.setBlendMode(S);
        sprite._eeLayer = 0;
      } else if (objectData && objectData._portalFront) {
        sprite._eeLayer = 2;
      } else if (objectData && objectData.z !== undefined && objectData.z < 0) {
        sprite._eeLayer = 0;
      } else {
        sprite._eeLayer = 1;
      }
    }
  }
  _getPerspChildOffsets(scene, objectDef) {
    const cache = this._perspOffsetCache || (this._perspOffsetCache = new Map());
    if (cache.has(objectDef)) return cache.get(objectDef);
    let result = null;
    const children = objectDef.children || [];
    const perspIndexes = [];
    children.forEach((childDef, index) => {
      if (childDef && /^persp_/.test(childDef.frame || "") && childDef.localDx === undefined) perspIndexes.push(index);
    });
    const fillIndexes = perspIndexes.filter(i => !/^persp_outline_/.test(children[i].frame) && children[i].localDy !== undefined);
    if (perspIndexes.length !== 2 && (fillIndexes.length === 3 || fillIndexes.length === 4)) {
      const run = fillIndexes.length === 4 ? 2 : 1;
      result = {};
      for (const i of fillIndexes) result[i] = children[i].localDy * run;
    }
    if (perspIndexes.length === 2) {
      const widthOf = (frameName) => {
        const info = frameName && frameName !== "none" ? getAtlasFrame(scene, frameName) : null;
        const frame = info ? scene.textures.get(info.atlas).get(info.frame) : null;
        return frame ? frame.realWidth : 0;
      };
      const leftWidth = widthOf(children[perspIndexes[0]].frame);
      const rightWidth = widthOf(children[perspIndexes[1]].frame);
      const parentWidth = widthOf(objectDef.frame);
      if (leftWidth > 0 && rightWidth > 0 && (!parentWidth || Math.abs(leftWidth + rightWidth - parentWidth) <= 2)) {
        result = { [perspIndexes[0]]: -leftWidth / 2, [perspIndexes[1]]: rightWidth / 2 };
      }
    }
    cache.set(objectDef, result);
    return result;
  }
  _getGlowFrameName(frameName, objectData = null, objectDef = null) {
    const glowSource = objectDef || objectData || {};
    if (glowSource.glow_frame && glowSource.glow_frame !== "none") {
      return glowSource.glow_frame;
    } else if (objectData && objectData.glow_frame && objectData.glow_frame !== "none") {
      return objectData.glow_frame;
    } else if (frameName && frameName.endsWith("_001.png")) {
      return frameName.replace("_001.png", "_glow_001.png");
    } else {
      return null;
    }
  }
  _hasGlow(objectDef = null, objectData = null) {
    if (objectData && objectData._raw && String(objectData._raw[96] ?? objectData._raw["96"] ?? "0") === "1") return false;
    const source = objectDef || objectData || {};
    if (!source) return false;
    return !!(
      source.glow === true ||
      (source.glow_frame && source.glow_frame !== "none") ||
      (source._raw && source._raw.glow_frame && source._raw.glow_frame !== "none")
    );
  }
  _isGlowVisible = () => {
      return !window.enableLDM && window.showGlow !== false && (!window.isEditor || window.showEditorGlow);
  };
  _getGlowAlphaMultiplier = () => {
      const override = Number(window.glowOpacity);
      return Number.isFinite(override) ? Math.max(0, Math.min(1, override)) : 0.425;
  };
  _updateGlowVisibility = () => {
      if (!this._glowSprites) return;
      const glowVisible = this._isGlowVisible();
      for (const glow of this._glowSprites) {
          glow.setVisible(glowVisible);
      }
  };
  _addGlowSprite(scene, x, y, frameName, objectData, worldX, colorData = null, objectDef = null, forceUnique = false) {
    let glowFrameName = this._getGlowFrameName(frameName, objectData, objectDef);
    if (!glowFrameName || glowFrameName === frameName) {
      return;
    }
    const rotation = Number.isFinite(objectData?.rot) ? Number(objectData.rot) : 0;
    let glowKey = `${worldX ?? x}:${y}:${glowFrameName}:${Number(Math.round(rotation * 1000))}`;
    if (this._glowSpriteKeys.has(glowKey)) {
      if (!forceUnique) {
        return;
      }
      let suffix = 1;
      while (this._glowSpriteKeys.has(`${glowKey}|${suffix}`)) suffix++;
      glowKey = `${glowKey}|${suffix}`;
    }
    let glowSprite = addImageToScene(scene, x, y, glowFrameName);
    if (glowSprite) {
      this._glowSpriteKeys.add(glowKey);
      this._applyVisualProps(scene, glowSprite, glowFrameName, objectData);
      const colorSource = colorData || objectDef || null;
      const blackDefault = colorSource?.black === true || colorSource?.tint === 0;
      if (colorSource?.tint !== undefined) {
        glowSprite.setTint(colorSource.tint);
      }
      if (blackDefault) {
        glowSprite.setTint(0xffffff);
        glowSprite._isBlack = true;
        glowSprite._canColor = colorSource.can_color === true;
        glowSprite._blackDefault = glowSprite._canColor && !(Number(objectData?.color1) > 0);
        glowSprite._eeBlackGlow = true;
      }
      glowSprite.setBlendMode(TTGEngine.BlendModes.ADD);
      glowSprite.setAlpha(glowSprite._eeBlackGlow ? 1 : this._getGlowAlphaMultiplier());
      glowSprite._eeOrigAlpha = glowSprite.alpha;
      glowSprite._eeLayer = 0;
      if (!this._glowSprites) {
        this._glowSprites = [];
      }
      this._glowSprites.push(glowSprite);
      glowSprite._eeIsGlowSprite = true;
      glowSprite.setVisible(this._isGlowVisible());
      if (worldX !== undefined) {
        glowSprite._eeWorldX = worldX;
        glowSprite._eeBaseY = y;
        this._addToSection(glowSprite);
      }
      return glowSprite;
    }
    return null;
  }
  _syncGlowColor(glowSprite, objectSprite) {
    if (!glowSprite || !objectSprite) return;
    const blackOutline = objectSprite._isBlack === true && (objectSprite._blackDefault === true || objectSprite._canColor !== true);
    if (glowSprite._eeBlackGlow) {
      // Black objects draw their glow in the base colour channel (white in xStep, the level colour in Blast Processing).
      const cm = this._scene && this._scene._colorManager;
      let hex = glowSprite._eeColorChannel && cm ? cm.getHex(glowSprite._eeColorChannel) : 0xffffff;
      if (!(hex & 0xffffff)) hex = 0xffffff;
      glowSprite.setTint(hex);
    } else {
      glowSprite.setTint(blackOutline ? 0xffffff : objectSprite.tintTopLeft);
    }
    glowSprite._isBlack = objectSprite._isBlack === true;
    glowSprite._canColor = objectSprite._canColor === true;
    glowSprite._blackDefault = objectSprite._blackDefault === true;
    glowSprite._SawColor = objectSprite._SawColor;
    glowSprite._isSaw = objectSprite._isSaw === true;
  }
  _textureHasFrame(scene, frameName) {
    if (!frameName) return false;
    if (typeof getAtlasFrame === "function" && getAtlasFrame(scene, frameName)) return true;
    return !!(scene?.textures?.exists && scene.textures.exists(frameName));
  }
  _getTriggerFrameName(scene, objectDef, levelObj) {
    const candidates = [];
    if (objectDef?.frame) candidates.push(objectDef.frame);
    if (objectDef?.randomFrames && objectDef.randomFrames.length) candidates.push(objectDef.randomFrames[0]);
    if (objectDef?.editorFrame) candidates.push(objectDef.editorFrame);
    if (objectDef?.icon) candidates.push(objectDef.icon);

    const id = parseInt(levelObj?.id ?? 0, 10);
    if (Number.isFinite(id) && id > 0) {
      candidates.push(
        `trigger_${id}_001.png`,
        `edit_trigger_${id}_001.png`,
        `edit_e${id}_001.png`,
        `object_${id}_001.png`
      );
    }

    for (const frameName of candidates) {
      if (this._textureHasFrame(scene, frameName)) return frameName;
    }
    return candidates.find(Boolean) || null;
  }
  _getTriggerTargetLabel(levelObj) {
    const raw = levelObj?._raw || {};
    const id = parseInt(levelObj?.id ?? 0, 10);
    const colorChannelLabel = (channelId) => {
      const parsed = parseInt(channelId ?? 0, 10);
      const labels = {
        1000: "BG",
        1001: "G1",
        1002: "L",
        1003: "3DL",
        1004: "Obj",
        1009: "G2",
        1013: "MG"
      };
      return labels[parsed] || String(Math.max(0, Number.isFinite(parsed) ? parsed : 0));
    };
    const readInt = (key, fallback = 0) => {
      const parsed = parseInt(raw[key] ?? raw[String(key)] ?? fallback, 10);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    const targetLabel = () => String(Math.max(0, this._parseSingleTriggerGroupId(raw[51] ?? raw["51"], 0)));

    if (id === 29) return "BG";
    if (id === 30) return "G1";

    const colorTriggerIds = new Set([104, 105, 221, 717, 718, 743, 744, 899, 900, 915]);
    if (colorTriggerIds.has(id)) return colorChannelLabel(readInt(23, LEGACY_COLOR_TRIGGER_CHANNELS[id] ?? 1));
    if ([901, 1007, 1268].includes(id)) return targetLabel();

    if (id === 1346) return targetLabel();

    if (id === 1006) return targetLabel();

    return "";
  }
  _setTriggerEditorVisualVisible(visual, visible) {
    if (!visual) return;
    if (visual.container?.setVisible) visual.container.setVisible(visible);
  }
  _spawnTriggerEditorVisual(levelObj, objectDef, linkedObjectId) {
    const scene = this._scene;
    if (!scene || !this.topContainer || !levelObj) return;

    const worldX = levelObj.x * 2;
    const baseY = b(levelObj.y * 2);
    const isStartPositionTrigger = [31, 34].includes(parseInt(levelObj.id ?? 0, 10));
    const triggerContainer = scene.add.container(worldX, 0);
    triggerContainer.setDepth(995);
    triggerContainer._eeLayer = 2;
    triggerContainer._eeWorldX = worldX;
    triggerContainer._eeBaseY = baseY;
    triggerContainer._eeZDepth = 995;
    triggerContainer._eeEditorTrigger = true;
    triggerContainer._eeObjectId = linkedObjectId;
    triggerContainer._eeEditorLayer = parseInt(levelObj.editorLayer ?? levelObj._raw?.[20] ?? levelObj._raw?.["20"] ?? 0, 10) || 0;
    triggerContainer._eeEditorLayer2 = parseInt(levelObj.editorLayer2 ?? levelObj._raw?.[61] ?? levelObj._raw?.["61"] ?? 0, 10) || 0;

    const isTouchTrigger = objectDef?.type === triggerType && String(levelObj?._raw?.[11] ?? levelObj?._raw?.["11"] ?? "0") === "1";
    const isSpawnTriggeredTrigger = objectDef?.type === triggerType && this._isTriggerSpawnTriggered(levelObj);
    let lineGfx = null;
    let hitboxGfx = null;
    if (!isStartPositionTrigger) {
      lineGfx = scene.add.graphics();
      lineGfx.lineStyle(2, 0x1dffff, 1);
      lineGfx.lineBetween(0, -50000, 0, 50000);
      lineGfx._eeEditorTriggerLine = true;
      lineGfx.setVisible(!isTouchTrigger && !isSpawnTriggeredTrigger);

      hitboxGfx = scene.add.graphics();
      hitboxGfx.lineStyle(2, 0x1dffff, 1);
      hitboxGfx.strokeRect(-30, baseY - 30, 60, 60);
      hitboxGfx._eeEditorTriggerHitbox = true;
      hitboxGfx.setVisible(isTouchTrigger && !isSpawnTriggeredTrigger);
    }

    const frameName = this._getTriggerFrameName(scene, objectDef, levelObj);
    let triggerSprite = null;
    if (frameName && this._textureHasFrame(scene, frameName)) {
      triggerSprite = addImageToScene(scene, 0, baseY, frameName);
      if (triggerSprite) {
        this._applyVisualProps(scene, triggerSprite, frameName, levelObj, objectDef);
        triggerSprite.setAlpha(0.95);
        triggerSprite._eeEditorTriggerSprite = true;
      }
    }

    const labelText = this._getTriggerTargetLabel(levelObj);
    const labelY = baseY + 10;
    let label = null;
    if (labelText) {
      if (scene.cache?.bitmapFont?.has && scene.cache.bitmapFont.has("bigFont")) {
        label = scene.add.bitmapText(0, labelY, "bigFont", labelText, 56).setOrigin(0.5).setScale(0.55);
      } else {
        label = scene.add.text(0, labelY, labelText, {
          fontFamily: "Pusab, Arial, sans-serif",
          fontSize: "40px",
          color: "#ffffff",
          stroke: "#000000",
          strokeThickness: 6
        }).setOrigin(0.5);
      }
      if (label?.setTint) label.setTint(0xffffff);
      label._eeEditorTriggerLabel = true;
    }

    const parts = [];
    if (lineGfx) parts.push(lineGfx);
    if (hitboxGfx) parts.push(hitboxGfx);
    if (triggerSprite) parts.push(triggerSprite);
    if (label) parts.push(label);
    triggerContainer.add(parts);

    const tintTargets = [triggerSprite, label].filter(Boolean);
    triggerContainer.setTint = (tint) => {
      for (const target of tintTargets) {
        if (target?.setTint) target.setTint(tint);
      }
      return triggerContainer;
    };
    triggerContainer.clearTint = () => {
      for (const target of tintTargets) {
        if (target?.clearTint) target.clearTint();
      }
      if (label?.setTint) label.setTint(0xffffff);
      return triggerContainer;
    };
    triggerContainer.setFlipX = (value) => {
      if (triggerSprite?.setFlipX) triggerSprite.setFlipX(value);
      triggerContainer.flipX = !!value;
      return triggerContainer;
    };
    triggerContainer.setFlipY = (value) => {
      if (triggerSprite?.setFlipY) triggerSprite.setFlipY(value);
      triggerContainer.flipY = !!value;
      return triggerContainer;
    };
    triggerContainer._eeTriggerSprite = triggerSprite;
    triggerContainer._eeTriggerLabel = label;
    triggerContainer._eeTriggerLine = lineGfx;
    triggerContainer._eeTriggerHitbox = hitboxGfx;
    triggerContainer.getBounds = () => {
      const boundsTarget = triggerSprite || label;
      if (boundsTarget?.getBounds) return boundsTarget.getBounds();
      return new TTGEngine.Geom.Rectangle(triggerContainer.x - 20, baseY - 20, 40, 40);
    };

    this.topContainer.add(triggerContainer);
    const visual = { container: triggerContainer, line: lineGfx, hitbox: hitboxGfx, sprite: triggerSprite, label, saveObj: levelObj };
    this._editorTriggerVisuals.push(visual);
    this._setTriggerEditorVisualVisible(visual, !!window.isEditor);

    if (Number.isInteger(linkedObjectId)) {
      if (!this.objectSprites[linkedObjectId]) this.objectSprites[linkedObjectId] = [];
      this.objectSprites[linkedObjectId].push(triggerContainer);
    }
  }
  updateTriggerEditorVisuals() {
    const visible = !!window.isEditor;
    if (!this._editorTriggerVisuals) return;
    if (!visible && this._editorTriggerVisualsHidden === this._editorTriggerVisuals.length) return;
    this._editorTriggerVisualsHidden = visible ? -1 : this._editorTriggerVisuals.length;
    for (const visual of this._editorTriggerVisuals) {
      const saveObj = visual?.saveObj;
      const isTouchTrigger = saveObj && String(saveObj?._raw?.[11] ?? saveObj?._raw?.["11"] ?? "0") === "1";
      const isSpawnTriggeredTrigger = saveObj && this._isTriggerSpawnTriggered(saveObj);
      if (visual?.line?.setVisible) visual.line.setVisible(!isTouchTrigger && !isSpawnTriggeredTrigger);
      if (visual?.hitbox?.setVisible) visual.hitbox.setVisible(!!isTouchTrigger && !isSpawnTriggeredTrigger);
      this._setTriggerEditorVisualVisible(visual, visible);
    }
  }
  _getTextObjectText(levelObj, objectDef = null) {
    const raw = levelObj?._raw || {};
    const textValue = levelObj?.text ?? _decodeTextObjectString(raw[31] ?? raw["31"] ?? objectDef?.defaultText ?? "A");
    return String(textValue ?? "");
  }

  _spawnTextObject(levelObj, objectDef, linkedObjectId) {
    const scene = this._scene;
    if (!scene || !levelObj) return null;

    const worldX = levelObj.x * 2;
    const worldY = b(levelObj.y * 2);
    const rawText = this._getTextObjectText(levelObj, objectDef);
    const baseSize = Number.isFinite(Number(objectDef?.textSize)) ? Number(objectDef.textSize) : 36;
    const textSize = Math.max(1, Math.round(baseSize));
    let textSprite = null;

    if (scene.cache?.bitmapFont?.has && scene.cache.bitmapFont.has("bigFont")) {
      textSprite = scene.add.bitmapText(worldX, worldY, "bigFont", rawText, textSize).setOrigin(0.5);
    } else {
      textSprite = scene.add.text(worldX, worldY, rawText, {
        fontFamily: "Pusab, Arial, sans-serif",
        fontSize: `${textSize}px`,
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6
      }).setOrigin(0.5);
    }

    const textScale = gdObjectScale(levelObj);
    applyGDObjectTransform(
      textSprite,
      levelObj.rot || 0,
      textScale.x * (levelObj.flipX ? -1 : 1),
      textScale.y * (levelObj.flipY ? -1 : 1),
      gdObjectWarp(levelObj)
    );
    textSprite._eeObjScaleX = textSprite._eeBaseScaleX;
    textSprite._eeObjScaleY = textSprite._eeBaseScaleY;

    const depthBase = { "-5": -12, "-4": -10.5, "-3": -9, "-2": -7.5, "-1": -6, 0: 0, 1: 3, 2: 4.5, 3: 6, 4: 7.5, 5: 9, 6: 9.75, 7: 10.5, 8: 11.25, 9: 12, 10: 12.75, 11: 13.5 };
    const zLayer = parseInt(levelObj.zLayer ?? objectDef?.default_z_layer ?? 3, 10) || 0;
    const zOrder = parseInt(levelObj.zOrder ?? objectDef?.default_z_order ?? 0, 10) || 0;
    const zDepth = (depthBase[zLayer] ?? 0) + zOrder * 0.001;
    textSprite.setDepth(zDepth);
    textSprite._eeLayer = 1;
    textSprite._eeWorldX = worldX;
    textSprite._eeBaseY = worldY;
    textSprite._eeOrigWorldX = worldX;
    textSprite._eeOrigBaseY = worldY;
    textSprite._eeZDepth = zDepth;
    textSprite._eeOrigAlpha = 1;
    textSprite._eeTextObject = true;
    textSprite._eeObjectId = linkedObjectId;
    textSprite._eeEditorLayer = parseInt(levelObj.editorLayer ?? levelObj._raw?.[20] ?? levelObj._raw?.["20"] ?? 0, 10) || 0;
    textSprite._eeEditorLayer2 = parseInt(levelObj.editorLayer2 ?? levelObj._raw?.[61] ?? levelObj._raw?.["61"] ?? 0, 10) || 0;

    const colorChannel = parseInt(levelObj.color1 || objectDef?.default_base_color_channel || 0, 10) || 0;
    if (colorChannel > 0 && objectDef?.can_color !== false) {
      textSprite._eeColorChannel = colorChannel;
      if (!this._colorChannelSprites[colorChannel]) this._colorChannelSprites[colorChannel] = [];
      this._colorChannelSprites[colorChannel].push(textSprite);
    }

    if (levelObj.groups) {
      const groupIds = [...new Set(String(levelObj.groups).split(".").map(Number).filter(n => n > 0))];
      if (groupIds.length) {
        textSprite._eeGroups = groupIds;
        textSprite._origWorldX = worldX;
        textSprite._origBaseY = worldY;
        textSprite._eeMoveBaseWorldX = worldX;
        textSprite._eeMoveBaseBaseY = worldY;
        textSprite._eeInitialWorldX = worldX;
        textSprite._eeInitialBaseY = worldY;
        textSprite._eeInitialRotationRad = textSprite.rotation || 0;
        for (const groupId of groupIds) {
          if (!this._groupSprites[groupId]) this._groupSprites[groupId] = [];
          this._groupSprites[groupId].push(textSprite);
        }
        this._groupLayoutVersion = (this._groupLayoutVersion || 0) + 1;
      }
    }

    this._addToSection(textSprite);

    if (Number.isInteger(linkedObjectId)) {
      if (!this.objectSprites[linkedObjectId]) this.objectSprites[linkedObjectId] = [];
      this.objectSprites[linkedObjectId].push(textSprite);
    }

    return textSprite;
  }

  _spawnTeleportExitPortalVisual(scene, enterObj, enterDef, linkedObjectId, registerObjectSprite, registerToGroups, registerColor, objZDepth, col1) {
    if (parseInt(enterObj?.id ?? 0, 10) !== 747) return;

    const offsetY = this._getTeleportPortalYOffset(enterObj);
    const exitDefSource = getObjectFromId(749) || allObjects[749] || enterDef;
    if (!exitDefSource) return;

    const frameName = exitDefSource.frame || enterDef?.frame;
    if (!frameName) return;

    const enterX = parseFloat(enterObj.x ?? enterObj._raw?.[2] ?? enterObj._raw?.["2"] ?? 0) || 0;
    const enterY = parseFloat(enterObj.y ?? enterObj._raw?.[3] ?? enterObj._raw?.["3"] ?? 0) || 0;
    const exitY = enterY + offsetY;
    const exitRot = parseFloat(enterObj.rot ?? enterObj._raw?.[6] ?? enterObj._raw?.["6"] ?? 0) || 0;
    const worldX = enterX * 2;
    const worldY = exitY * 2;
    const baseY = b(worldY);

    const exitLevelObj = {
      ...enterObj,
      id: 749,
      y: exitY,
      rot: exitRot,
      flipX: true,
      _generatedTeleportExit: true,
      _raw: {
        ...(enterObj._raw || {}),
        1: "749",
        "1": "749",
        2: String(enterX),
        "2": String(enterX),
        3: String(exitY),
        "3": String(exitY),
        4: "1",
        "4": "1",
        6: String(exitRot),
        "6": String(exitRot)
      }
    };

    const exitDef = { ...exitDefSource, _portalFront: true, _generatedTeleportExit: true };
    let portalBackSprite = null;

    if (frameName.includes("_front_")) {
      const backFrame = frameName.replace("_front_", "_back_");
      portalBackSprite = addImageToScene(scene, worldX, baseY, backFrame);
      if (portalBackSprite) {
        this._applyVisualProps(scene, portalBackSprite, backFrame, exitLevelObj, exitDefSource);
        portalBackSprite._eeLayer = 1;
        portalBackSprite._eeWorldX = worldX;
        portalBackSprite._eeBaseY = baseY;
        portalBackSprite._eeZDepth = objZDepth - 0.004;
        portalBackSprite._eeOrigAlpha = 1;
        portalBackSprite._eeGeneratedTeleportExit = true;
        this._addToSection(portalBackSprite);
        registerToGroups(portalBackSprite, worldX, baseY);
        registerColor(portalBackSprite, col1);
        registerObjectSprite(portalBackSprite);
      }
    }

    const sprite = addImageToScene(scene, worldX, baseY, frameName);
    if (!sprite) return;

    this._applyVisualProps(scene, sprite, frameName, exitLevelObj, exitDefSource);
    if (portalBackSprite) {
      portalBackSprite.x = sprite.x;
      portalBackSprite.y = sprite.y;
    }
    this._addVisualSprite(sprite, exitDef);
    sprite._eeWorldX = worldX;
    sprite._eeBaseY = baseY;
    sprite._eeZDepth = objZDepth + 0.004;
    sprite._eeOrigAlpha = 1;
    sprite._eeGeneratedTeleportExit = true;
    registerColor(sprite, col1);
    this._addToSection(sprite);
    registerToGroups(sprite, worldX, baseY);
    registerObjectSprite(sprite);
  }

  _spawnObject(levelObj) {
    this._dashTouchIndex = null;
    this._dashLdmTargets = null;
    this._dashVisualIndex = null;
    this._dashEmitterRange = null;
  this.objectSprites = this.objectSprites || [];

  const scene = this._scene;
  const objectDef = getObjectFromId(levelObj.id);

  if (parseInt(levelObj?.id ?? 0, 10) === 749 && !levelObj?._generatedTeleportExit) {
    return objectDef || allObjects[749] || null;
  }
  if (window.enableLDM && ldm_object.has(parseInt(levelObj?.id ?? 0, 10))) {
    return null;
  }

  if (objectDef && objectDef.type === triggerType) {
    if (this._nextObjectId === undefined) {
      this._nextObjectId = 0;
    }
    const linkedObjectId = this._nextObjectId++;
    levelObj._eeObjectId = linkedObjectId;
    if (levelObj._raw) delete levelObj._raw._eeObjectId;
    const triggerBase = this._makeTriggerBase(levelObj, linkedObjectId);
    const rawT = levelObj._raw || {};
    const tNum = (k, dflt) => {
      const v = parseFloat(rawT[k] ?? rawT[String(k)]);
      return Number.isFinite(v) ? v : dflt;
    };
    const tInt = (k, dflt) => {
      const v = parseInt(rawT[k] ?? rawT[String(k)], 10);
      return Number.isFinite(v) ? v : dflt;
    };
    const tFlag = (k) => String(rawT[k] ?? rawT[String(k)] ?? "0") === "1";

    if (Number(levelObj.id) === 1935) {
      this._timeWarpTriggers.push({ ...triggerBase, x: levelObj.x * 2, y: levelObj.y * 2,
        touchTriggered: String(levelObj._raw?.[11]) === "1", raw: levelObj._raw || {} });
    }

    if (levelObj.id === 29 || levelObj.id === 30) {
      const _raw = levelObj._raw || {};
      const useP1 = String(_raw[15] ?? _raw["15"] ?? "0") === "1";
      const useP2 = String(_raw[16] ?? _raw["16"] ?? "0") === "1";
      this._colorTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        uid: linkedObjectId,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1",
        index: levelObj.id === 29 ? 1000 : 1001,
        color: useP1
          ? channelHexToRgb(window.mainColor ?? 0xffffff)
          : useP2
            ? channelHexToRgb(window.secondaryColor ?? 0xffffff)
            : {
              r: parseInt(_raw[7] ?? 255, 10),
              g: parseInt(_raw[8] ?? 255, 10),
              b: parseInt(_raw[9] ?? 255, 10)
            },
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        tintGround: _raw[14] === "1"
      });
    }

    if (objectDef.enterEffect) {
      this._enterEffectTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        effect: objectDef.enterEffect
      });
    }

    if (levelObj.id === 901) {
      const _raw = levelObj._raw;
      this._moveTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        easingType: parseInt(_raw[30] ?? 0, 10),
        easingRate: parseFloat(_raw[85] ?? 2),
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        offsetX: parseFloat(_raw[28] ?? 0) * 2,
        offsetY: parseFloat(_raw[29] ?? 0) * 2,
        lockX: String(_raw?.[58] ?? _raw?.["58"] ?? "0") === "1",
        lockY: String(_raw?.[59] ?? _raw?.["59"] ?? "0") === "1",
        lockCameraX: String(_raw?.[302] ?? _raw?.["302"] ?? "0") === "1",
        lockCameraY: String(_raw?.[303] ?? _raw?.["303"] ?? "0") === "1"
      });
    }

    if (levelObj.id === 1007) {
      const _raw = levelObj._raw;
      // Alpha trigger (1007): keys 10 duration, 35 opacity, 51 target group,
      // 11 touch triggered, 30/85 easing (common Trigger fields).
      this._alphaTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        easingType: parseInt(_raw[30] ?? 0, 10),
        easingRate: parseFloat(_raw[85] ?? 2),
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        targetOpacity: Math.max(0, Math.min(1, parseFloat(_raw[35] ?? 1)))
      });
    }

    if (LEGACY_COLOR_TRIGGER_CHANNELS[levelObj.id] !== undefined) {
      const _raw = levelObj._raw;
      const targetChannel = parseInt(_raw[23] ?? LEGACY_COLOR_TRIGGER_CHANNELS[levelObj.id], 10) || LEGACY_COLOR_TRIGGER_CHANNELS[levelObj.id];
      const copySource = parseInt(_raw[50] ?? 0, 10);
      const useP1 = String(_raw[15] ?? _raw["15"] ?? "0") === "1";
      const useP2 = String(_raw[16] ?? _raw["16"] ?? "0") === "1";
      if (targetChannel > 0) {
        this._colorTriggers.push({
          ...triggerBase,
          x: levelObj.x * 2,
          y: levelObj.y * 2,
          uid: linkedObjectId,
          touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
          index: targetChannel,
          color: useP1
            ? channelHexToRgb(window.mainColor ?? 0xffffff)
            : useP2
              ? channelHexToRgb(window.secondaryColor ?? 0xffffff)
              : {
                r: parseInt(_raw[7] ?? 255, 10),
                g: parseInt(_raw[8] ?? 255, 10),
                b: parseInt(_raw[9] ?? 255, 10)
              },
          duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
          tintGround: _raw[14] === "1",
          blending: String(_raw[17] ?? "0") === "1",
          opacity: parseFloat(_raw[35] ?? 1),
          copy: copySource > 0 ? { source: copySource, hsv: parseChannelHsv(_raw[49]) } : null
        });
      }
    }

    if (levelObj.id === 1346) {
      const _raw = levelObj._raw;
      const rotateGroups = this._parseRotateTriggerGroups(_raw);
      this._rotateTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1",
        targetGroup: rotateGroups.targetGroup,
        degrees: parseFloat(_raw[68] ?? 0),
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        easingType: parseInt(_raw[30] ?? 0, 10),
        easingRate: parseFloat(_raw[85] ?? 2),
        lockRotation: _raw[70] === "1",
        times360: parseInt(_raw[69] ?? 0, 10),
        centerGroup: rotateGroups.centerGroup
      });
    }

    if (levelObj.id === 2067) {
      const _raw = levelObj._raw || {};
      this._scaleTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1",
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        easingType: parseInt(_raw[30] ?? 0, 10),
        easingRate: parseFloat(_raw[85] ?? 2),
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        centerGroup: parseInt(_raw[71] ?? 0, 10),
        scaleX: parseFloat(_raw[150] ?? 1),
        scaleY: parseFloat(_raw[151] ?? 1),
        divX: String(_raw[153] ?? _raw["153"] ?? "0") === "1",
        divY: String(_raw[154] ?? _raw["154"] ?? "0") === "1",
        onlyMove: String(_raw[133] ?? _raw["133"] ?? "0") === "1",
        relativeScale: String(_raw[577] ?? _raw["577"] ?? "0") === "1"
      });
    }

    if (levelObj.id === 1006) {
      const _raw = levelObj._raw;
      const targetType = parseInt(_raw[52] ?? 0, 10);
      this._pulseTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        targetGroup: targetType === 1 ? parseInt(_raw[51] ?? 0, 10) : 0,
        targetChannel: targetType === 0 ? parseInt(_raw[51] ?? 0, 10) : 0,
        targetType: targetType,
        color: {
          r: parseInt(_raw[7] ?? 255, 10),
          g: parseInt(_raw[8] ?? 255, 10),
          b: parseInt(_raw[9] ?? 255, 10)
        },
        fadeIn: Math.max(0, parseFloat(_raw[45] ?? 0) || 0),
        hold: Math.max(0, parseFloat(_raw[46] ?? 0) || 0),
        fadeOut: Math.max(0, parseFloat(_raw[47] ?? 0) || 0),
        hsv: String(_raw[48] ?? "0") === "1" ? parseChannelHsv(_raw[49]) : null,
        copySource: parseInt(_raw[50] ?? 0, 10) || 0
      });
    }

    if (levelObj.id === 1268) {
      const _raw = levelObj._raw;
      this._spawnTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        delay: Math.max(0, parseFloat(_raw[63] ?? 0) || 0),
        randomDelay: Math.max(0, parseFloat(_raw[556] ?? _raw["556"] ?? 0) || 0)
      });
    }

    // Song trigger (1934). Boomlings level-string docs point 2.2 object props to
    // FlowVix gd-info-explorer: 392 song ID, 406 volume, 404 speed, 432 channel,
    // 408/410 start/end ms, 409/411 fade in/out ms, 413 loop, 595 don't reset.
    if (levelObj.id === 1934) {
      const _raw = levelObj._raw || {};
      this._songTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1",
        songId: parseInt(_raw[392] ?? _raw["392"] ?? 0, 10) || 0,
        volume: _raw[406] !== undefined || _raw["406"] !== undefined ? parseFloat(_raw[406] ?? _raw["406"]) : 1,
        speed: _raw[404] !== undefined || _raw["404"] !== undefined ? parseFloat(_raw[404] ?? _raw["404"]) : 1,
        channel: Math.max(1, parseInt(_raw[432] ?? _raw["432"] ?? 1, 10) || 1),
        loop: String(_raw[413] ?? _raw["413"] ?? "0") === "1",
        startTime: Math.max(0, parseFloat(_raw[408] ?? _raw["408"] ?? 0) || 0),
        endTime: Math.max(0, parseFloat(_raw[410] ?? _raw["410"] ?? 0) || 0),
        fadeIn: Math.max(0, parseFloat(_raw[409] ?? _raw["409"] ?? 0) || 0),
        fadeOut: Math.max(0, parseFloat(_raw[411] ?? _raw["411"] ?? 0) || 0),
        dontReset: String(_raw[595] ?? _raw["595"] ?? "0") === "1"
      });
    }

    // SFX trigger (3602): key 392 SFX ID, 404 speed, 405 pitch (semitones),
    // 406 volume, 408/410 start/end ms, 409/411 fade in/out ms, 413 loop.
    if (levelObj.id === 3602) {
      const _raw = levelObj._raw || {};
      this._sfxTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1",
        sfxId: parseInt(_raw[392] ?? _raw["392"] ?? 0, 10) || 0,
        volume: _raw[406] !== undefined || _raw["406"] !== undefined ? parseFloat(_raw[406] ?? _raw["406"]) : 1,
        speed: _raw[404] !== undefined || _raw["404"] !== undefined ? parseFloat(_raw[404] ?? _raw["404"]) : 1,
        pitch: _raw[405] !== undefined || _raw["405"] !== undefined ? parseFloat(_raw[405] ?? _raw["405"]) : 0,
        loop: String(_raw[413] ?? _raw["413"] ?? "0") === "1",
        startTime: Math.max(0, parseFloat(_raw[408] ?? _raw["408"] ?? 0) || 0),
        endTime: Math.max(0, parseFloat(_raw[410] ?? _raw["410"] ?? 0) || 0),
        fadeIn: Math.max(0, parseFloat(_raw[409] ?? _raw["409"] ?? 0) || 0),
        fadeOut: Math.max(0, parseFloat(_raw[411] ?? _raw["411"] ?? 0) || 0)
      });
    }

    // Camera Guide (2016): invisible marker group used as the Static/zoom target.
    if (levelObj.id === 2016) {
      const guideGids = this._getLevelObjectGroupIds(levelObj);
      const guideY = typeof b === "function" ? b(levelObj.y * 2) : levelObj.y * 2;
      for (const gid of guideGids) {
        if (!this._cameraGuides[gid]) this._cameraGuides[gid] = [];
        this._cameraGuides[gid].push({ x: levelObj.x * 2, y: guideY });
      }
    }

    // Camera trigger family: 1913 Zoom, 1914 Static, 1916 Camera Offset,
    // 2015 Camera Rotate. 2925 (camera mode) stays skipped.
    if ([1913, 1914, 1916, 2015].includes(levelObj.id)) {
      const _raw = levelObj._raw || {};
      const _num = (key, dflt) => {
        const v = parseFloat(_raw?.[key] ?? _raw?.[String(key)] ?? "");
        return Number.isFinite(v) ? v : dflt;
      };
      const _int = (key, dflt) => {
        const v = parseInt(_raw?.[key] ?? _raw?.[String(key)] ?? "", 10);
        return Number.isFinite(v) ? v : dflt;
      };
      const _flag = (key) => String(_raw?.[key] ?? _raw?.[String(key)] ?? "0") === "1";
      const cameraTrig = {
        ...triggerBase,
        kind: levelObj.id,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: _flag(11),
        duration: triggerDuration(_num(10, 0.5)),
        easingType: _int(30, 0),
        easingRate: _num(85, 2)
      };
      if (levelObj.id === 1913) {
        cameraTrig.zoom = _num(371, 1);
      } else if (levelObj.id === 1916) {
        cameraTrig.offsetX = _num(28, 0) * 2;
        cameraTrig.offsetY = _num(29, 0) * 2;
        cameraTrig.axis = _int(101, 0);
      } else if (levelObj.id === 1914) {
        cameraTrig.targetGroup = _int(71, 0);
        cameraTrig.exitStatic = _flag(110);
        cameraTrig.exitInstant = _flag(212);
        cameraTrig.follow = _flag(453);
        cameraTrig.axis = _int(101, 0);
      } else if (levelObj.id === 2015) {
        cameraTrig.degrees = _num(68, 0);
        cameraTrig.add = _flag(394);
      }
      this._cameraTriggers.push(cameraTrig);
    }

    // 2.2 Gravity trigger (2066): sets gravity force for the target player(s).
    if (levelObj.id === 2066) {
      const raw = levelObj._raw || {};
      const force = Number.parseFloat(raw[148] ?? raw["148"]);
      if (Number.isFinite(force)) {
        this._gravityTriggers.push({
          ...triggerBase,
          x: levelObj.x * 2,
          y: levelObj.y * 2,
          force,
          touchTriggered: String(raw[11] ?? raw["11"] ?? "0") === "1",
          targetPlayer1: String(raw[138] ?? raw["138"] ?? "0") === "1",
          targetPlayer2: String(raw[200] ?? raw["200"] ?? "0") === "1",
          targetTouch: String(raw[201] ?? raw["201"] ?? "0") === "1"
        });
      }
    }

    // 2.2 BG Effect trigger (1819): turns off background particle/trail effects.
    if (levelObj.id === 1819) {
      const _raw = levelObj._raw || {};
      this._backgroundEffectTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw[11] ?? _raw["11"] ?? "0") === "1"
      });
    }

    // 2.2 Area trigger family: 3006 Move, 3007 Rotate, 3008 Scale, 3009 Fade, 3010 Tint.
    if ([3006, 3007, 3008, 3009, 3010].includes(levelObj.id)) {
      const ownGroups = triggerBase.groups || [];
      const area = {
        ...triggerBase,
        kind: levelObj.id,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        effectId: ownGroups.length ? ownGroups[0] : tInt(51, 0),
        targetGroup: tInt(51, 0),
        centerGroup: tInt(71, 0),
        centerSpecial: tInt(538, 0),
        length: Math.max(1, tNum(222, 150)),
        offsetX: tNum(220, 0) * 2,
        offsetY: tNum(252, 0) * 2,
        deadzone: Math.max(0, Math.min(0.95, tNum(282, 0))),
        modFront: tNum(263, 1),
        modBack: tNum(264, 1),
        areaEasing: tInt(242, 0),
        areaEasingRate: tNum(243, 2),
        areaEasing2: tInt(248, 0),
        areaEasing2Rate: tNum(249, 2),
        inwards: tFlag(276),
        doubleArrow: tFlag(283),
        easeOut: tFlag(261),
        dirType: tInt(262, 0),
        priority: tInt(341, 0),
        duration: triggerDuration(tNum(10, 0)),
        easingType: tInt(30, 0),
        easingRate: tNum(85, 2),
        active: false,
        stopped: false,
        elapsed: 0
      };
      if (levelObj.id === 3006) {
        area.moveDist = tNum(218, 0);
        area.moveAngle = tNum(231, 0);
        area.relative = tFlag(287);
        area.rfade = tNum(288, 0);
        area.xyMode = tFlag(241);
        area.moveX = tNum(237, 0);
        area.moveY = tNum(239, 0);
      } else if (levelObj.id === 3007) {
        area.rotation = tNum(270, 0);
      } else if (levelObj.id === 3008) {
        area.scaleX = tNum(233, 1);
        area.scaleY = tNum(235, 1);
      } else if (levelObj.id === 3009) {
        area.fromOpacity = Math.max(0, Math.min(1, tNum(286, 1)));
        area.toOpacity = Math.max(0, Math.min(1, tNum(275, 1)));
      } else if (levelObj.id === 3010) {
        area.tintChannel = tInt(260, 0);
        area.tintAmount = tNum(265, 0);
        area.hsvOn = tFlag(278);
        area.mainOnly = tFlag(65);
        area.secondaryOnly = tFlag(66);
      }
      this._areaTriggers.push(area);
    }

    // Edit Area family: 3011 Move, 3012 Rotate, 3013 Scale, 3014 Fade, 3015 Tint.
    if ([3011, 3012, 3013, 3014, 3015].includes(levelObj.id)) {
      const edit = {
        ...triggerBase,
        kind: levelObj.id - 5,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        useEid: tFlag(255),
        groupEffectId: tInt(51, 0),
        effectId: tInt(225, 0),
        duration: triggerDuration(tNum(10, 0)),
        easingType: tInt(30, 0),
        easingRate: tNum(85, 2)
      };
      const setEdit = (key, field, isInt = false) => {
        const value = rawT[key] ?? rawT[String(key)];
        if (value === undefined || value === "") return;
        const num = isInt ? parseInt(value, 10) : parseFloat(value);
        if (Number.isFinite(num) && num !== -99) edit[field] = num;
      };
      setEdit(222, "length"); setEdit(220, "offsetX"); setEdit(252, "offsetY");
      if (edit.offsetX !== undefined) edit.offsetX *= 2;
      if (edit.offsetY !== undefined) edit.offsetY *= 2;
      setEdit(282, "deadzone"); setEdit(263, "modFront"); setEdit(264, "modBack");
      setEdit(242, "areaEasing", true); setEdit(243, "areaEasingRate");
      setEdit(248, "areaEasing2", true); setEdit(249, "areaEasing2Rate");
      setEdit(218, "moveDist"); setEdit(231, "moveAngle"); setEdit(288, "rfade");
      setEdit(241, "xyMode", true); setEdit(237, "moveX"); setEdit(239, "moveY");
      setEdit(270, "rotation"); setEdit(233, "scaleX"); setEdit(235, "scaleY");
      setEdit(286, "fromOpacity"); setEdit(275, "toOpacity");
      setEdit(260, "tintChannel", true); setEdit(265, "tintAmount");
      setEdit(262, "dirType", true); setEdit(341, "priority", true); setEdit(538, "centerSpecial", true);
      const setEditFlag = (key, field) => {
        const value = rawT[key] ?? rawT[String(key)];
        if (value === undefined || value === "") return;
        const num = parseInt(value, 10);
        if (num === 0 || num === 1) edit[field] = num === 1;
      };
      setEditFlag(276, "inwards"); setEditFlag(283, "doubleArrow"); setEditFlag(261, "easeOut");
      setEditFlag(287, "relative"); setEditFlag(241, "xyMode");
      this._areaEditTriggers.push(edit);
    }

    // Enter trigger variants (3017 Move, 3018 Rotate, 3019 Scale, 3020 Fade, 3021 Tint).
    if ([3017, 3018, 3019, 3020, 3021].includes(levelObj.id)) {
      const ownGroups = triggerBase.groups || [];
      this._areaTriggers.push({
        ...triggerBase,
        kind: levelObj.id - 11,
        enter: true,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        enterExitOnly: tInt(217, 0),
        enterChannel: tInt(344, 0),
        effectId: ownGroups.length ? ownGroups[0] : 0,
        targetGroup: tInt(51, 0),
        centerGroup: tInt(71, 0),
        centerSpecial: tInt(538, 0),
        length: Math.max(1, tNum(222, 150)),
        offsetX: tNum(220, 0) * 2,
        offsetY: tNum(252, 0) * 2,
        deadzone: Math.max(0, Math.min(0.95, tNum(282, 0))),
        modFront: tNum(263, 1),
        modBack: tNum(264, 1),
        areaEasing: tInt(242, 0),
        areaEasingRate: tNum(243, 2),
        areaEasing2: tInt(248, 0),
        areaEasing2Rate: tNum(249, 2),
        inwards: tFlag(276),
        doubleArrow: tFlag(283),
        easeOut: tFlag(261),
        dirType: tInt(262, 0),
        priority: tInt(341, 0),
        duration: triggerDuration(tNum(10, 0)),
        easingType: tInt(30, 0),
        easingRate: tNum(85, 2),
        moveDist: tNum(218, 0), moveAngle: tNum(231, 0), relative: tFlag(287), rfade: tNum(288, 0), xyMode: tFlag(241), moveX: tNum(237, 0), moveY: tNum(239, 0),
        rotation: tNum(270, 0), scaleX: tNum(233, 1), scaleY: tNum(235, 1),
        fromOpacity: Math.max(0, Math.min(1, tNum(286, 1))),
        toOpacity: levelObj.id === 3020 ? Math.max(0, Math.min(1, tNum(275, 0))) : Math.max(0, Math.min(1, tNum(275, 1))),
        tintChannel: tInt(260, 0), tintAmount: tNum(265, 0), active: false, stopped: false, elapsed: 0
      });
    }

    if (levelObj.id === 3023 || levelObj.id === 3024) {
      const ownGroups = triggerBase.groups || [];
      this._areaStopTriggers.push({
        ...triggerBase,
        kind: levelObj.id,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        targetGroup: tInt(51, 0),
        effectId: ownGroups.length ? ownGroups[0] : 0,
        dualMode: tFlag(89)
      });
    }

    // 2.2 Teleport trigger (3022).
    if (levelObj.id === 3022) {
      this._teleportTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        targetGroup: tInt(51, 0),
        smoothEase: tFlag(55),
        staticForce: tFlag(345),
        staticForceAdditive: tFlag(443),
        redirectForce: tFlag(347),
        redirectForceMin: tNum(348, 0),
        redirectForceMax: tNum(349, 0),
        redirectForceMod: tNum(350, 0),
        staticForceValue: tNum(346, 1),
        saveOffset: tFlag(351),
        ignoreX: tFlag(352),
        ignoreY: tFlag(353),
        exitGravity: tInt(354, 0),
        instantCamera: tFlag(464),
        snapGround: tFlag(510),
        redirectDash: tFlag(591),
        duration: triggerDuration(tNum(10, 0))
      });
    }

    // 2.2 Camera Edge trigger (2062).
    if (levelObj.id === 2062) {
      this._cameraEdgeTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        edge: tInt(164, 0),
        targetGroup: tInt(51, 0)
      });
    }

    // 2.2 Options trigger (2899).
    if (levelObj.id === 2899) {
      const optionVal = (k) => tInt(k, 0);
      this._optionTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        streakAdditive: optionVal(159),
        unlinkDualGravity: optionVal(160),
        hideGround: optionVal(161),
        hideP1: optionVal(162),
        hideP2: optionVal(163),
        disableP1Controls: optionVal(165),
        hideMg: optionVal(195),
        disableP2Controls: optionVal(199),
        hideAttempts: optionVal(532),
        audioOnDeath: optionVal(575),
        noDeathSfx: optionVal(576)
      });
    }

    // 2.2 Persistent Item Setup trigger (3641).
    if (levelObj.id === 3641) {
      this._persistentItemTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        itemId: tInt(80, 0),
        timer: tFlag(494),
        persistent: tFlag(491),
        targetAll: tFlag(492),
        reset: tFlag(493)
      });
    }

    // 2.2 Lens Circle Shader trigger (2913).
    if (levelObj.id === 2913) {
      this._lensTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        enterExitOnly: tInt(217, 0),
        targetPlayer1: tFlag(138),
        targetGroup: tInt(51, 0),
        colorChannel: tInt(71, 0),
        strength: tNum(176, 1),
        size: tNum(179, 1),
        fade: tNum(181, 0),
        offX: tNum(290, 0),
        offY: tNum(291, 0),
        duration: triggerDuration(tNum(10, 0)),
        easingType: tInt(30, 0),
        easingRate: tNum(85, 2)
      });
    }

    // 2.2 No Enter Effect trigger (1915).
    if (levelObj.id === 1915) {
      this._noEnterEffectTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: tFlag(11),
        enterExitOnly: tInt(217, 0),
        channel: tInt(344, 0)
      });
    }

    if (levelObj.id === 1616) {
      const _raw = levelObj._raw;
      this._stopTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10)
      });
    }

    if (levelObj.id === 1814) {
      const _raw = levelObj._raw;
      this._followPlayerYTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        speed: Math.max(0, parseFloat(_raw[90] ?? 1)),
        delay: Math.max(0, parseFloat(_raw[91] ?? 0)),
        offset: parseFloat(_raw[92] ?? 0) * 2,
        maxSpeed: Math.max(0, parseFloat(_raw[105] ?? 0)) * 2,
        duration: triggerDuration(parseFloat(_raw[10] ?? 0))
      });
    }

    if (levelObj.id === 1347) {
      const _raw = levelObj._raw;
      this._followTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        followGroup: parseInt(_raw[71] ?? 0, 10),
        xMod: parseFloat(_raw[72] ?? 1),
        yMod: parseFloat(_raw[73] ?? 1),
        duration: triggerDuration(parseFloat(_raw[10] ?? 0))
      });
    }

    if (levelObj.id === 1816) {
      const _raw = levelObj._raw;
      const blockScale = Number(levelObj.scale) || 1;
      this._collisionBlocks.push({
        blockId: parseInt(_raw[80] ?? 0, 10) || 0,
        dynamic: String(_raw[94] ?? "0") === "1",
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        half: 30 * blockScale,
        _eeGroups: triggerBase.groups
      });
    }

    if (levelObj.id === 1815) {
      const _raw = levelObj._raw;
      this._collisionTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        blockA: parseInt(_raw[80] ?? 0, 10) || 0,
        blockB: parseInt(_raw[95] ?? 0, 10) || 0,
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        activate: String(_raw[56] ?? "0") === "1",
        onExit: String(_raw[93] ?? "0") === "1"
      });
    }

    if (levelObj.id === 1049) {
      const _raw = levelObj._raw;
      this._toggleTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        activate: String(_raw[56] ?? "0") === "1"
      });
    }

    if (levelObj.id === 1520) {
      const _raw = levelObj._raw;
      const shakeStrength = Math.max(0, Math.min(SHAKE_MAX_STRENGTH, parseFloat(_raw[75] ?? 0)));
      this._shakeTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        duration: triggerDuration(parseFloat(_raw[10] ?? 0)),
        strength: shakeStrength * GD_UNIT_TO_PIXELS,
        interval: Math.max(0, parseFloat(_raw[84] ?? 0))
      });
    }

    if (levelObj.id === 1612 || levelObj.id === 1613) {
      const _raw = levelObj._raw;
      this._playerVisTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        hide: levelObj.id === 1612
      });
    }

    if (levelObj.id === 1585) {
      const _raw = levelObj._raw;
      this._animationTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        animateId: parseInt(_raw[76] ?? 0, 10)
      });
    }

    if (levelObj.id === 1812) {
      const _raw = levelObj._raw;
      this._onDeathTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        activate: String(_raw[56] ?? "1") === "1"
      });
    }

    if (levelObj.id === 1595) {
      const _raw = levelObj._raw;
      this._touchTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        toggleType: parseInt(_raw[56] ?? 0, 10),
        dualTouch: String(_raw[81] ?? "0") === "1",
        holdMode: String(_raw[82] ?? "0") === "1",
        dualAction: parseInt(_raw[198] ?? 0, 10),
        specialMode: parseInt(_raw[89] ?? 0, 10)
      });
    }

    if (levelObj.id === 1817 && (levelObj._raw?.[80] !== undefined || levelObj._raw?.["80"] !== undefined)) {
      const _raw = levelObj._raw;
      this._pickupTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        itemId: parseInt(_raw[80] ?? 0, 10),
        count: parseInt(_raw[77] ?? 1, 10),
        override: String(_raw?.[139] ?? _raw?.["139"] ?? "0") === "1",
        subtract: String(_raw?.[78] ?? _raw?.["78"] ?? "0") === "1",
        multiplyDivide: parseInt(_raw?.[88] ?? _raw?.["88"] ?? 0, 10) || 0,
        modifier: parseFloat(_raw?.[449] ?? _raw?.["449"] ?? 1) || 0
      });
    }

    if (levelObj.id === 1611) {
      const _raw = levelObj._raw;
      this._countTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        itemId: parseInt(_raw[80] ?? 0, 10),
        targetCount: parseInt(_raw[77] ?? 0, 10),
        activate: String(_raw[56] ?? "1") === "1",
        multiActivate: String(_raw?.[104] ?? _raw?.["104"] ?? "0") === "1" || String(_raw?.[87] ?? _raw?.["87"] ?? "0") === "1"
      });
    }

    if (levelObj.id === 1811) {
      const _raw = levelObj._raw;
      this._instantCountTriggers.push({
        ...triggerBase,
        x: levelObj.x * 2,
        y: levelObj.y * 2,
        touchTriggered: String(_raw?.[11] ?? _raw?.["11"] ?? "0") === "1",
        targetGroup: parseInt(_raw[51] ?? 0, 10),
        itemId: parseInt(_raw[80] ?? 0, 10),
        targetCount: parseInt(_raw[77] ?? 0, 10),
        activate: String(_raw[56] ?? "1") === "1",
        comparison: parseInt(_raw[88] ?? 0, 10)
      });
    }

    if ([31, 34].includes(levelObj.id)) {
      this._startPositions.push({
        x: 2 * levelObj.x,
        y: 2 * levelObj.y,
        gameMode: levelObj.gameMode,
        miniMode: levelObj.miniMode,
        speed: levelObj.speed,
        dualMode: levelObj.dualMode,
        mirrored: levelObj.mirrored,
        gravityFlipped: levelObj.flipGravity
      });
    }

    if (parseInt(levelObj.id, 10) === 1615) {
      this._spawnCounterLabel(levelObj, objectDef, linkedObjectId);
      if (!window.isEditor) return objectDef;
    }

    if (objectDef.textObject) {
      this._spawnTextObject(levelObj, objectDef, linkedObjectId);
      return objectDef;
    }

    this._spawnTriggerEditorVisual(levelObj, objectDef, linkedObjectId);
    return objectDef;
  }

  if (this._nextObjectId === undefined) {
    this._nextObjectId = 0;
  }
  const linkedObjectId = this._nextObjectId++;
  levelObj._eeObjectId = linkedObjectId;
  if (levelObj._raw) delete levelObj._raw._eeObjectId;
  this._resetobject[linkedObjectId] = levelObj;
  let hasCollisionEntry = false;

  const worldX = levelObj.x * 2;
  const worldY = levelObj.y * 2;

  if (worldX > this._lastObjectX) {
    this._lastObjectX = worldX;
  }

  let frameName = objectDef ? objectDef.frame : null;
  if (objectDef && objectDef.randomFrames) {
    frameName = objectDef.randomFrames[Math.floor(Math.random() * objectDef.randomFrames.length)];
  }

  const objectId = parseInt(levelObj.id ?? 0, 10);
  const invisibleBlockEntry = hasInvisibleObjectVisual(objectDef)
    ? { x: worldX, y: worldY, sprites: [], alpha: 0, removed: false }
    : null;
  if (invisibleBlockEntry) this._invisibleBlockEntries.push(invisibleBlockEntry);
  const secretCoinSlot = objectId === SECRET_COIN_OBJECT_ID ? this._secretCoinSlotCount++ : null;
  const userCoinSlot = objectId === USER_COIN_OBJECT_ID ? this._userCoinSlotCount++ : null;
  const sawObjectIds = new Set([183, 184, 185, 186, 187, 188, 397, 398, 399, 678, 679, 680, 740, 741, 742, 1619, 1620, 1708, 1709, 1710, 1734, 1735, 1736, 85, 86, 87, 97, 137, 138, 139, 154, 155, 156, 180, 181, 182, 1019, 1020, 1021, 1058, 1059, 1060, 1061, 1752, 396, 395, 222, 223, 224, 997, 998, 999, 1000, 1055, 1056, 1057, 394, 375, 376, 377, 378, 677, 676, 675]);
  const fastSawObjectIds = new Set([186, 187, 188, 89, 88, 98, 183, 185, 184, 397, 398, 399, 678, 679, 680, 740, 741, 742, 1619, 1620, 1705, 1706, 1707, 1708, 1709, 1710, 1734, 1735, 1736]);
  const isSawObjectId = sawObjectIds.has(objectId);
  const isFastSawObjectId = fastSawObjectIds.has(objectId);

  const registerObjectSprite = (spr) => {
    if (!spr) return;
    spr._eeObjectId = linkedObjectId;
    if (invisibleBlockEntry) {
      spr._eeInvisibleBlockEntry = invisibleBlockEntry;
      spr._eeApproachAlpha = 0;
      spr.setAlpha(0);
      invisibleBlockEntry.sprites.push(spr);
    }
    spr._eeDontFade = String(levelObj._raw?.[64] ?? levelObj._raw?.["64"] ?? "0") === "1";
    spr._eeDontEnter = String(levelObj._raw?.[67] ?? levelObj._raw?.["67"] ?? "0") === "1";
    spr._eeEditorLayer = parseInt(levelObj.editorLayer ?? levelObj._raw?.[20] ?? levelObj._raw?.["20"] ?? 0, 10) || 0;
    spr._eeEditorLayer2 = parseInt(levelObj.editorLayer2 ?? levelObj._raw?.[61] ?? levelObj._raw?.["61"] ?? 0, 10) || 0;
    if (!this.objectSprites[linkedObjectId]) this.objectSprites[linkedObjectId] = [];
    this.objectSprites[linkedObjectId].push(spr);
  };

  const registerAnimatedSprite = (spr, visualDef) => {
    if (!spr || !visualDef?.animFrames?.length) return;
    spr._animFrames = visualDef.animFrames;
    spr._animInterval = visualDef.animInterval || 100;
    spr._animIdx = 0;
    spr._animScene = scene;
    spr._lastAnimSwap = (window._animTimer || 0) - Math.random() * spr._animInterval;
    window._animatedSprites.push(spr);
  };

  const issawsprite = (spr) => {
    if (!spr) return;
    if (!spr._eeSawRegistered) {
      spr._eeSawRegistered = true;
      this._sawSprites.push(spr);
    }
    if (spr._SawRandom1 !== undefined || spr._SawRandom2 !== undefined) {
      if (!this._animatedsawsprite) this._animatedsawsprite = [];
      if (!spr._animatedsaw) {
        spr._animatedsaw = true;
        this._animatedsawsprite.push(spr);
      }
    }
  };

  if (frameName) {
    const spriteWorldX = worldX;
    const baseY = b(worldY);
    const isPortalFront =
      (objectDef.type === portalType || objectDef.type === speedType) &&
      frameName.includes("_front_");

    const zLayer =
      levelObj.zLayer || (objectDef.default_z_layer !== undefined ? objectDef.default_z_layer : 0);
    const zOrd =
      levelObj.zOrder || (objectDef.default_z_order !== undefined ? objectDef.default_z_order : 0);
    const depthBase = { "-5": -12, "-4": -10.5, "-3": -9, "-2": -7.5, "-1": -6, 0: 0, 1: 3, 2: 4.5, 3: 6, 4: 7.5, 5: 9, 6: 9.75, 7: 10.5, 8: 11.25, 9: 12, 10: 12.75, 11: 13.5 };
    const objZDepth = (depthBase[zLayer] !== undefined ? depthBase[zLayer] : 0) + zOrd * 0.01;

    let col1 = levelObj.color1 || (objectDef.default_base_color_channel !== undefined ? objectDef.default_base_color_channel : 0);
    if (!levelObj.color1 && !this._legacyColorLevel && objectDef.modern_base_color_channel !== undefined) col1 = objectDef.modern_base_color_channel;
    if (col1 === 0 && (objectDef.type === solidType || objectDef.type === hazardType)) col1 = 1004;

    const col2 = levelObj.color2 || (objectDef.default_detail_color_channel !== undefined ? objectDef.default_detail_color_channel : -1);
    const hasDetailChannel = Number(objectDef.default_detail_color_channel) > 0 && Number(col2) > 0;
    // 0xFF00-tinted children (grid cell pieces) keep the base colour; other
    // tinted children and untinted _color_ frames use the detail colour.
    const isDetailChild = (childDef) => hasDetailChannel && childDef && childDef.black !== true
      && ((childDef.tint !== undefined && childDef.tint !== 0 && childDef.tint !== 65280)
        || (childDef.tint === undefined && /_color_/.test(childDef.frame || "")));
    // Some objects (for example 645, block003_color_06) use a _color_ frame as
    // the main frame. That frame is the detail-coloured plus sign, and the
    // base-coloured parts are the 0xFF00-tinted children. The main sprite must
    // follow the detail channel, not the base channel.
    const mainFrameUsesDetail = hasDetailChannel && /_color_/.test(frameName || "")
      && (objectDef.children || []).some(c => c && c.frame === frameName && c.tint !== undefined && c.tint !== 0 && c.tint !== 65280);
    const mainColorChannel = mainFrameUsesDetail ? col2 : col1;
    const explicitCol1 = Number(levelObj.color1) > 0;
    const canColor = objectDef.can_color !== false || explicitCol1;
    const objRaw = levelObj._raw || {};
    const objHsv1 = String(objRaw[41] ?? "0") === "1" && objRaw[43] ? parseChannelHsv(objRaw[43]) : null;
    const objHsv2 = String(objRaw[42] ?? "0") === "1" && objRaw[44] ? parseChannelHsv(objRaw[44]) : null;
    const registerColor = (spr, ch, forceParentColor = false) => {
      if (!spr || spr._cantColor || (spr._isBlack && !spr._canColor && !spr._eeBlackGlow)) return;
      if (ch > 0 && (canColor || spr._canColor)) {
        const sprHsv = (hasDetailChannel && Number(ch) === Number(col2) && Number(col2) !== Number(col1)) ? objHsv2 : (Number(ch) === Number(col1) ? objHsv1 : null);
        if (Number(ch) === 1012 && Number(col1) > 0 && Number(col1) !== 1012) {
          spr._eeLighter = true;
          ch = col1;
        }
        spr._eeColorChannel = ch;
        if (sprHsv) spr._eeHsv = sprHsv;
        if (!this._colorChannelSprites[ch]) this._colorChannelSprites[ch] = [];
        this._colorChannelSprites[ch].push(spr);
        if (spr._eeBaseBlend === undefined) spr._eeBaseBlend = spr.blendMode;
        if (spr._eeLayerBase === undefined) spr._eeLayerBase = depthBase[zLayer] !== undefined ? depthBase[zLayer] : 0;
        if ((this._channelBlending && this._channelBlending[ch]) || (ch >= 1005 && ch <= 1007)) {
          spr.setBlendMode(window.S ?? S);
          spr._eeChannelAdditive = true;
          spr._eeKeepAdditiveDepth = objectDef.keep_additive_depth === true;
        }
        if (forceParentColor && spr._SawColor === undefined) {
          spr._SawColor = ch;
        }
      }
    };

    const objGids = levelObj.groups
      ? levelObj.groups.split(".").map(Number).filter(n => n > 0)
      : null;

    const registerToGroups = (spr, baseWorldX, baseBaseY) => {
      if (!objGids || !objGids.length || !spr) return;
      const uniqueObjGids = [...new Set(objGids.map(gid => parseInt(gid, 10)).filter(gid => Number.isFinite(gid) && gid > 0))];
      spr._eeGroups = uniqueObjGids;
      spr._origWorldX = baseWorldX;
      spr._origBaseY = baseBaseY;
      spr._eeMoveBaseWorldX = baseWorldX;
      spr._eeMoveBaseBaseY = baseBaseY;
      if (spr._eeInitialWorldX === undefined) spr._eeInitialWorldX = baseWorldX;
      if (spr._eeInitialBaseY === undefined) spr._eeInitialBaseY = baseBaseY;
      if (spr._eeInitialRotationRad === undefined) spr._eeInitialRotationRad = spr.rotation || 0;
      for (const gid of uniqueObjGids) {
        if (!this._groupSprites[gid]) this._groupSprites[gid] = [];
        this._groupSprites[gid].push(spr);
      }
      this._groupLayoutVersion = (this._groupLayoutVersion || 0) + 1;
    };

    let portalBackSprite = null;
    if (isPortalFront) {
      const backFrame = frameName.replace("_front_", "_back_");
      portalBackSprite = addImageToScene(scene, spriteWorldX, baseY, backFrame);
      if (portalBackSprite) {
        this._applyVisualProps(scene, portalBackSprite, backFrame, levelObj);
        portalBackSprite._eeLayer = 1;
        portalBackSprite._eeWorldX = worldX;
        portalBackSprite._eeBaseY = baseY;
        portalBackSprite._eeZDepth = objZDepth - 0.005;
        portalBackSprite._eeOrigAlpha = 1;
        this._addToSection(portalBackSprite);
        registerToGroups(portalBackSprite, worldX, baseY);
        registerColor(portalBackSprite, col1);
        registerObjectSprite(portalBackSprite);
      }
    }

    const editorOnlyObject = objectDef?.type === dBlockType || LETTER_BLOCK_IDS.has(parseInt(levelObj.id, 10)) || hasInvisibleOutlineVisual(objectDef);
    let orbGlow = null;
    if (this._hasGlow(objectDef, levelObj)) {
      orbGlow = this._addGlowSprite(scene, spriteWorldX, baseY, frameName, levelObj, worldX, null, objectDef);
      if (orbGlow) {
        if (editorOnlyObject) {
          orbGlow._eeEditorOnly = true;
          orbGlow.setVisible(!!window.isEditor);
        }
        orbGlow._eeZDepth = objZDepth - 0.003;
        orbGlow._eeOrigAlpha = orbGlow.alpha ?? 1;
        registerColor(orbGlow, mainColorChannel, !!isSawObjectId);
        registerToGroups(orbGlow, worldX, baseY);
        registerObjectSprite(orbGlow);
      }
    }

    const visualDef = isPortalFront ? { ...objectDef, _portalFront: true } : objectDef;
    const sprite = addImageToScene(scene, spriteWorldX, baseY, frameName);

    if (sprite) {
      this._applyVisualProps(scene, sprite, frameName, levelObj, objectDef);
      if (portalBackSprite) {
        portalBackSprite.x = sprite.x;
        portalBackSprite.y = sprite.y;
      }
      this._addVisualSprite(sprite, visualDef);
      sprite._eeWorldX = worldX;
      sprite._eeBaseY = baseY;
      sprite._eeZDepth = objZDepth;
      sprite._eeOrigAlpha = objectDef?.alpha ?? 1;
      if (sprite._eeOrigAlpha !== 1) sprite.setAlpha(sprite._eeOrigAlpha);
      if (editorOnlyObject) {
        sprite._eeEditorOnly = true;
        sprite.setVisible(!!window.isEditor);
      }
      if (isSawObjectId) {
        sprite._isSaw = true;
        const isDecorativeSaw = objectDef?.type === decoType && frameName?.includes("sawblade");
        if (sprite._Sawrotationspeed === undefined) {
          const base = isFastSawObjectId ? 0.0063 : 0.0032;
          const boostedBase = isDecorativeSaw ? base * 1.15 : base;
          sprite._Sawrotationspeed = (Math.random() < 0.5 ? -1 : 1) * (boostedBase + (Math.random() * boostedBase * 0.2 - boostedBase * 0.1));
        }
        sprite._SawRandom1 = Math.random() * Math.PI * 2;
        sprite._SawRandom2 = isDecorativeSaw ? (isFastSawObjectId ? 0.00075 : 0.00045) : (isFastSawObjectId ? 0.00065 : 0.0004);
        sprite._Sawoffset = 0;
        issawsprite(sprite);
      }
      registerColor(sprite, mainColorChannel, !!isSawObjectId);
      this._addToSection(sprite);
      registerObjectSprite(sprite);
      sprite._eeIsMainObjectSprite = true;

      if (objGids && objGids.length) {
        sprite._eeGroups = objGids;
        registerToGroups(sprite, sprite._eeWorldX, sprite._eeBaseY);
      }

      registerAnimatedSprite(sprite, objectDef);

      if (objectDef && objectDef.type === padType) {
        if (this.objects && this.objects.length) {
          const lastCollider = this.objects[this.objects.length - 1];
          if (lastCollider && lastCollider._padParticleEmitter) {
            sprite._padParticleEmitter = lastCollider._padParticleEmitter;
            lastCollider._padParticleEmitter._padSprite = sprite;
          }
        }
      }

      if (objectDef && objectDef.type === ringType) {
        sprite.setScale(0.75 * (Number(levelObj.scale) || 1));
        sprite._eeBaseScale = 0.75 * (Number(levelObj.scale) || 1);
        sprite._eeAudioScale = true;
        sprite._orbId = levelObj.id;
        this._orbSprites.push(sprite);
        if (frameName.indexOf("dropRing") >= 0 || frameName.indexOf("gravJumpRing") >= 0) {
          sprite._isSaw = true;
          if (isFastSawObjectId) sprite._Sawrotationspeed = 0.0065;
          issawsprite(sprite);
        }

        if (orbGlow) {
          orbGlow.setScale(0.75 * (Number(levelObj.scale) || 1));
          orbGlow._eeBaseScale = 0.75 * (Number(levelObj.scale) || 1);
          orbGlow._eeAudioScale = true;
          orbGlow._orbId = levelObj.id;
          this._orbSprites.push(orbGlow);
        }
      }

      if (objectDef && objectDef.audioPulse) {
        this._audioPulseSprites.push(sprite);
        if (orbGlow) this._audioPulseSprites.push(orbGlow);
      }

      if (objectDef && objectDef.type === coinType) {
        sprite._coinWorldX = worldX;
        sprite._coinWorldY = worldY;
        sprite._coinBaseScale = sprite.scaleX || 1;
        sprite._coinBaseAnimInterval = sprite._animInterval || 100;
        if (objectId === SECRET_COIN_OBJECT_ID) {
          sprite._secretCoinId = linkedObjectId;
          sprite._secretCoinSlot = secretCoinSlot;
          this._setSecretCoinAnimation(sprite, this._secretCoinCompleted.has(String(linkedObjectId)));
        }
        if (objectId === USER_COIN_OBJECT_ID) {
          sprite._userCoinId = linkedObjectId;
          sprite._userCoinSlot = userCoinSlot;
          this._setUserCoinAnimation(sprite, this._userCoinCompleted.has(String(linkedObjectId)));
        }
        this._coinSprites.push(sprite);
      }

      if (orbGlow && (isSawObjectId || frameName.indexOf("sawblade") >= 0)) {
        orbGlow._isSaw = true;
        if (sprite._Sawrotationspeed !== undefined) {
          orbGlow._Sawrotationspeed = sprite._Sawrotationspeed;
          orbGlow._SawRandom1 = sprite._SawRandom1;
          orbGlow._SawRandom2 = sprite._SawRandom2;
        } else {
          const isDecorativeSaw = objectDef?.type === decoType && frameName?.includes("sawblade");
          const base = isFastSawObjectId ? 0.0065 : 0.0034;
          const boostedBase = isDecorativeSaw ? base * 1.15 : base;
          orbGlow._Sawrotationspeed = (Math.random() < 0.5 ? -1 : 1) * (boostedBase + (Math.random() * boostedBase * 0.2 - boostedBase * 0.1));
          orbGlow._SawRandom1 = Math.random() * Math.PI * 2;
          orbGlow._SawRandom2 = isDecorativeSaw ? (isFastSawObjectId ? 0.00075 : 0.00045) : (isFastSawObjectId ? 0.00065 : 0.0004);
        }
        orbGlow._Sawoffset = orbGlow.rotation - sprite.rotation;
        issawsprite(orbGlow);
      }

      if (frameName.indexOf("sawblade") >= 0) {
        sprite.setTint(0x000000);
        sprite._isBlack = true;
        sprite._isSaw = true;
        const isDecorativeSaw = objectDef?.type === decoType && frameName?.includes("sawblade");
        if (isFastSawObjectId || isDecorativeSaw) {
          const targetSpeed = (isFastSawObjectId ? 0.0065 : 0.0034) * (isDecorativeSaw ? 1.15 : 1);
          sprite._Sawrotationspeed = targetSpeed;
        }
        issawsprite(sprite);

        const sawMirror = addImageToScene(scene, spriteWorldX, baseY, frameName);
          if (sawMirror) {
          this._applyVisualProps(scene, sawMirror, frameName, levelObj, objectDef);
          sawMirror.setTint(0x000000);
          sawMirror._isBlack = true;
          sawMirror.rotation = sprite.rotation + Math.PI;
          sawMirror._isSaw = true;
          sawMirror._eeZDepth = sprite._eeZDepth;
          sawMirror._eeLayer = sprite._eeLayer ?? 1;
          sawMirror._eeBehindParent = true;
          if (sprite._Sawrotationspeed !== undefined) {
            sawMirror._Sawrotationspeed = sprite._Sawrotationspeed;
            sawMirror._SawRandom1 = sprite._SawRandom1;
            sawMirror._SawRandom2 = sprite._SawRandom2;
            sawMirror._Sawoffset = sawMirror.rotation - sprite.rotation;
          } else {
            const base = isFastSawObjectId ? 0.0065 : 0.0034;
            const boostedBase = isDecorativeSaw ? base * 1.15 : base;
            sawMirror._Sawrotationspeed = (Math.random() < 0.5 ? -1 : 1) * (boostedBase + (Math.random() * boostedBase * 0.2 - boostedBase * 0.1));
            sawMirror._SawRandom1 = Math.random() * Math.PI * 2;
            sawMirror._SawRandom2 = isDecorativeSaw ? (isFastSawObjectId ? 0.00075 : 0.00045) : (isFastSawObjectId ? 0.0007 : 0.0004);
          }
          registerColor(sawMirror, col1, true);
          sawMirror._eeWorldX = worldX;
          sawMirror._eeBaseY = baseY;
          this._addToSection(sawMirror);
          this._addVisualSprite(sawMirror);
          issawsprite(sawMirror);
          registerToGroups(sawMirror, worldX, baseY);
          registerObjectSprite(sawMirror);
        }
      }

      if (orbGlow) this._syncGlowColor(orbGlow, sprite);
    }

    if (objectDef.children) {
      const perspChildDx = this._getPerspChildOffsets(scene, objectDef);
      let childIndex = -1;
      for (const childDef of objectDef.children) {
        childIndex++;
        const isEditorGuideChild = !!(window.isEditor && (childDef.portalGuide || childDef.orbGuide));
        if (isEditorGuideChild) {
          continue;
        }

        const parentScaleX = Number.isFinite(Number(levelObj.scaleX)) ? Number(levelObj.scaleX) : (Number(levelObj.scale) || 1);
        const parentScaleY = Number.isFinite(Number(levelObj.scaleY)) ? Number(levelObj.scaleY) : (Number(levelObj.scale) || 1);
        let childDx = (childDef.dx || 0) * parentScaleX;
        let childDy = (childDef.dy || 0) * parentScaleY;
        const autoDx = perspChildDx ? perspChildDx[childIndex] : undefined;

        if (childDef.localDx !== undefined || childDef.localDy !== undefined || autoDx !== undefined) {
          let localDx = (autoDx !== undefined ? autoDx : (childDef.localDx || 0));
          let localDy = (childDef.localDy || 0);

          if (levelObj.flipX) {
            localDx = -localDx;
          }
          if (levelObj.flipY) {
            localDy = -localDy;
          }

          const childScale = gdObjectScale(levelObj);
          const placed = gdTransformLocalPoint(
            localDx, localDy, levelObj.rot || 0,
            childScale.x, childScale.y, gdObjectWarp(levelObj)
          );
          childDx = placed.x;
          childDy = placed.y;
        }

        const childWorldX = worldX + childDx;
        const childBaseY = baseY + childDy;
        const childSprite = addImageToScene(scene, spriteWorldX + childDx, baseY + childDy, childDef.frame);

        if (childSprite) {
          const flipX = !!levelObj.flipX;
          const flipY = !!levelObj.flipY;
          let childrotated = (levelObj.rot || 0) + (childDef.rot || 0);

          if (flipX !== flipY) {
            childrotated = (levelObj.rot || 0) - (childDef.rot || 0);
          }

          if (childDef.frame === "portal_01_extra_2_001.png" || childDef.frame === "portal_02_extra_2_001.png") {
            childrotated = 0;
          } 
          else if (childDef.frame === "blockOutline_14new_001.png" || childDef.frame === "blockOutline_15new_001.png") {
            let childRotOffset = 0;
            if (childDef.frame === "blockOutline_14new_001.png") childRotOffset = -45;
            else if (childDef.frame === "blockOutline_15new_001.png") childRotOffset = -26.565;
            if (flipX) childRotOffset = -childRotOffset;
            if (flipY) childRotOffset = -childRotOffset;
            childrotated += childRotOffset;
          }

          const childObjectData = { ...levelObj, rot: childrotated };
          const childVisualDef = {
            ...childDef,
            can_color: (childDef.black === true || childDef.tint === 0)
              ? (childDef.can_color ?? objectDef.can_color)
              : childDef.can_color
          };
           this._applyVisualProps(scene, childSprite, childDef.frame, childObjectData, childVisualDef);
          if (childDef.originX !== undefined || childDef.originY !== undefined) {
            const childOriginX = childDef.originX !== undefined ? Number(childDef.originX) : 0.5;
            const childOriginY = childDef.originY !== undefined ? Number(childDef.originY) : 0.5;
            if (Number.isFinite(childOriginX) && Number.isFinite(childOriginY)) {
              childSprite.setOrigin(childOriginX, childOriginY);
            }
          }
          const childBaseScale = Number.isFinite(Number(childDef.scale)) && Number(childDef.scale) !== 0 ? Number(childDef.scale) : 1;
          const childScaleXRaw = childDef.scaleX !== undefined ? Number(childDef.scaleX) : childBaseScale;
          const childScaleYRaw = childDef.scaleY !== undefined ? Number(childDef.scaleY) : childBaseScale;
          const childScaleX = Number.isFinite(childScaleXRaw) && childScaleXRaw !== 0 ? childScaleXRaw : 1;
          const childScaleY = Number.isFinite(childScaleYRaw) && childScaleYRaw !== 0 ? childScaleYRaw : 1;
          if (childScaleX !== 1 || childScaleY !== 1) {
            childSprite.setScale((childSprite.scaleX || 1) * childScaleX, (childSprite.scaleY || 1) * childScaleY);
            for (const key of ["_eeBaseScaleX", "_eeBaseScaleY", "_eeObjScaleX", "_eeObjScaleY"]) {
              if (childSprite[key] === undefined) continue;
              childSprite[key] *= (key === "_eeBaseScaleX" || key === "_eeObjScaleX") ? childScaleX : childScaleY;
            }
          }
          if ((childDef.originX !== undefined || childDef.originY !== undefined) && (flipX || flipY)) {
            if (flipX) {
              childSprite.setFlipX(false);
              childSprite.scaleX = -Math.abs(childSprite.scaleX);
              for (const key of ["_eeBaseScaleX", "_eeObjScaleX"]) {
                if (childSprite[key] !== undefined) childSprite[key] = -Math.abs(childSprite[key]);
              }
            }
            if (flipY) {
              childSprite.setFlipY(false);
              childSprite.scaleY = -Math.abs(childSprite.scaleY);
              for (const key of ["_eeBaseScaleY", "_eeObjScaleY"]) {
                if (childSprite[key] !== undefined) childSprite[key] = -Math.abs(childSprite[key]);
              }
            }
          }
           childSprite._cantColor = childDef.Cant_Color === true;
          registerAnimatedSprite(childSprite, childDef);
          if (childDef.can_color === true) childSprite._canColor = true;
          
          const showguide = childDef.portalGuide ? (!window.isEditor && window.enablePortalGuide !== false) : true;
          const showguide2 = childDef.orbGuide ? (!window.isEditor && window.enableOrbGuide !== false) : true;
          childSprite.setVisible(showguide && showguide2 && !(hasInvisibleOutlineVisual(objectDef) && !window.isEditor));
          if (hasInvisibleOutlineVisual(objectDef)) childSprite._eeEditorOnly = true;
          if (childDef.portalGuide) childSprite._eePortalGuide = true;
          if (childDef.orbGuide) childSprite._eeOrbGuide = true;

          if (childDef.audioScale) {
            childSprite.setScale(0.1);
            childSprite.setAlpha(0.9);
            childSprite._eeAudioScale = true;
            if (childDef.can_color === true) childSprite._eeAudioTintable = true;
            this._audioScaleSprites.push(childSprite);
          }
          if (childDef.audioPulse) {
            this._audioPulseSprites.push(childSprite);
          }

          const childVisualSource = { ...childDef };
          if (childDef.portalGuide) {
            childVisualSource._portalFront = true;
          }
          if (childVisualSource.blend === undefined) {
            childVisualSource.blend = objectDef && objectDef.blend;
          }
          if (objectId === 15 || objectId === 16 || objectId === 17) {
            childSprite._rodballchild = true;
            childSprite._Rodobjectid = objectId;
          }
          const childZ = childDef.z !== undefined ? childDef.z : -1;
          const outlineOnTop = childDef.Cant_Color === true;
          if (childZ < 0 && !outlineOnTop) {
            childSprite._eeLayer = 1;
            childSprite._eeBehindParent = true;
            if (childVisualSource.blend === "additive") {
              childSprite.setBlendMode(S);
            }
          } else {
            this._addVisualSprite(childSprite, childVisualSource);
          }

          childSprite._eeWorldX = childWorldX;
          childSprite._eeBaseY = childBaseY;
          const guidelayer = childDef.portalGuide ? 0 : ((childDef.z !== undefined ? childDef.z : -1));
          childSprite._eeZDepth = outlineOnTop ? objZDepth + 0.005 : objZDepth + Math.max(-10, Math.min(10, guidelayer)) * 0.0008;
          childSprite._eeOrigAlpha = objectDef?.alpha ?? 1;
          if (childSprite._eeOrigAlpha !== 1) childSprite.setAlpha(childSprite._eeOrigAlpha);
          if (isSawObjectId) {
            childSprite._isSaw = true;
              if (sprite._Sawrotationspeed !== undefined) {
                childSprite._Sawrotationspeed = sprite._Sawrotationspeed;
                childSprite._SawRandom1 = sprite._SawRandom1;
                childSprite._SawRandom2 = sprite._SawRandom2;
              }
            childSprite._Sawoffset = childSprite.rotation - (sprite.rotation || 0);
            issawsprite(childSprite);
          }
          const rawChildChannel = childDef.color_channel;
          const childColorChannel = (typeof rawChildChannel === "number" && rawChildChannel > 0)
            ? rawChildChannel
            : (isDetailChild(childDef) ? Number(col2) : col1);
          registerColor(childSprite, childColorChannel, !!isSawObjectId);
          this._addToSection(childSprite);
          registerToGroups(childSprite, childWorldX, childBaseY);
          childSprite._eeIsChildSprite = true;
          registerObjectSprite(childSprite);
          const childGlowEnabled = this._hasGlow(childDef, childObjectData) || this._hasGlow(objectDef, levelObj);
          if (childGlowEnabled) {
            const childGlowSprite = this._addGlowSprite(scene, spriteWorldX + childDx, baseY + childDy, childDef.frame, childObjectData, childWorldX, null, childVisualDef);
            if (childGlowSprite) {
              childGlowSprite.rotation = childSprite.rotation;
              childGlowSprite.x = childSprite.x;
              childGlowSprite.y = childSprite.y;
              childGlowSprite._eeZDepth = childSprite._eeZDepth - 0.003;
              if (hasInvisibleOutlineVisual(objectDef)) {
                childGlowSprite._eeEditorOnly = true;
                childGlowSprite.setVisible(!!window.isEditor);
              }
              childGlowSprite._eeOrigAlpha = childGlowSprite.alpha ?? 1;
              childGlowSprite._eeWorldX = childWorldX;
              childGlowSprite._eeBaseY = childBaseY;
              childGlowSprite._eeLayer = childSprite._eeLayer ?? 1;
              childGlowSprite._eeBehindParent = true;
              childGlowSprite._cantColor = childDef.Cant_Color === true;
              if (isSawObjectId) {
                childGlowSprite._isSaw = true;
                if (sprite._Sawrotationspeed !== undefined) {
                  childGlowSprite._Sawrotationspeed = sprite._Sawrotationspeed;
                  childGlowSprite._SawRandom1 = sprite._SawRandom1;
                  childGlowSprite._SawRandom2 = sprite._SawRandom2;
                } else {
                  const base = isFastSawObjectId ? 0.0065 : 0.0034;
                  childGlowSprite._Sawrotationspeed = (Math.random() < 0.5 ? -1 : 1) * (base + (Math.random() * base * 0.2 - base * 0.1));
                  childGlowSprite._SawRandom1 = Math.random() * Math.PI * 2;
                  childGlowSprite._SawRandom2 = isFastSawObjectId ? 0.00065 : 0.0004;
                }
                childGlowSprite._Sawoffset = childGlowSprite.rotation - (sprite.rotation || 0);
                issawsprite(childGlowSprite);
              }
              this._syncGlowColor(childGlowSprite, childSprite);
              registerColor(childGlowSprite, childColorChannel, !!isSawObjectId);
              registerToGroups(childGlowSprite, childWorldX, childBaseY);
              registerObjectSprite(childGlowSprite);
              if (childDef.audioPulse) {
                this._audioPulseSprites.push(childGlowSprite);
              }
            }
          }

          if (objectDef && objectDef.type === ringType && childDef.orbGuide) {
            childSprite.setScale(0.75 * (Number(levelObj.scale) || 1));
            childSprite._eeBaseScale = 0.75 * (Number(levelObj.scale) || 1);
            childSprite._orbId = levelObj.id;
            childSprite._eeOrbGuide = true;
            childSprite._OrbGuideGrav = !!(childDef.frame && /grav(?:ring|JumpRing)/.test(childDef.frame));
            childSprite._OrbGuideRotation = childSprite.rotation || 0;
            this._orbSprites.push(childSprite);
          }

          if (frameName.indexOf("sawblade") >= 0) {
            childSprite.setTint(0x000000);
            childSprite._isBlack = true;
            childSprite._isSaw = true;
            if (sprite._Sawrotationspeed !== undefined) {
              childSprite._Sawrotationspeed = sprite._Sawrotationspeed;
              childSprite._SawRandom1 = sprite._SawRandom1;
              childSprite._SawRandom2 = sprite._SawRandom2;
            }
            issawsprite(childSprite);

            const childMirror = addImageToScene(scene, spriteWorldX + childDx, baseY + childDy, childDef.frame);
              if (childMirror) {
              this._applyVisualProps(scene, childMirror, childDef.frame, childObjectData, childVisualDef);
              childMirror.setTint(0x000000);
              childMirror._isBlack = true;
              childMirror.rotation = childSprite.rotation + Math.PI;
              childMirror._isSaw = true;
              childMirror._eeZDepth = childSprite._eeZDepth;
              childMirror._eeLayer = childSprite._eeLayer ?? 1;
              childMirror._eeBehindParent = true;
              if (childSprite._Sawrotationspeed !== undefined) {
                childMirror._Sawrotationspeed = childSprite._Sawrotationspeed;
                childMirror._SawRandom1 = childSprite._SawRandom1;
                childMirror._SawRandom2 = childSprite._SawRandom2;
              }
              childMirror._Sawoffset = childMirror.rotation - childSprite.rotation;
              
              registerColor(childMirror, col1, true);
              childMirror._eeWorldX = childWorldX;
              childMirror._eeBaseY = childBaseY;
              this._addToSection(childMirror);
              issawsprite(childMirror);
              registerToGroups(childMirror, childWorldX, childBaseY);
              registerObjectSprite(childMirror);
            }
          }
        }
      }
    }
    if (parseInt(levelObj.id ?? 0, 10) === 747) {
      this._spawnTeleportExitPortalVisual(scene, levelObj, objectDef, linkedObjectId, registerObjectSprite, registerToGroups, registerColor, objZDepth, col1);
    }

    if (window.BeastAnim && window.BeastAnim.IDS.includes(parseInt(levelObj.id ?? 0, 10))) {
      window.BeastAnim.spawn(this, scene, levelObj, objectDef, worldX, baseY, objZDepth, col1, linkedObjectId, registerObjectSprite, registerToGroups, registerColor);
    }
  }

  if (objectDef && objectDef.portalParticle && frameName && !window.enableLDM && !window.isEditor && !scene?._editorPlaytestActive) {
    const particleWorldX = worldX;
    const particleWorldY = b(worldY);
    const isSpeedPortalParticle = objectDef.type === speedType;
    const portalParticleW = (objectDef.gridW || 1) * a;
    const portalParticleH = (objectDef.gridH || 1) * a;
    const radiusFactor = 2;
    const particleX = (isSpeedPortalParticle ? particleWorldX : particleWorldX - radiusFactor * 5) - 2;
    const particleY = particleWorldY;
    const portalRot = (levelObj.rot || 0) * Math.PI / 180;

    const source = {
      getRandomPoint: p => {
        if (isSpeedPortalParticle) {
          const localX = (Math.random() - 0.5) * portalParticleW;
          const localY = (Math.random() - 0.5) * portalParticleH;
          p.x = localX * Math.cos(portalRot) - localY * Math.sin(portalRot);
          p.y = localX * Math.sin(portalRot) + localY * Math.cos(portalRot);
          return p;
        }
        const angle = (Math.random() * 190 + 85) * Math.PI / 180;
        const dist = radiusFactor * 20 + Math.random() * 40 * radiusFactor;
        const rx = Math.cos(angle) * dist;
        const ry = Math.sin(angle) * dist;
        p.x = rx * Math.cos(portalRot) - ry * Math.sin(portalRot);
        p.y = rx * Math.sin(portalRot) + ry * Math.cos(portalRot);
        return p;
      }
    };

    const maxDistance = 20;
    const particles = scene.add.particles(particleX, particleY, "GJ_WebSheet", {
      frame: "square.png",
      lifespan: isSpeedPortalParticle ? { min: 900, max: 1600 } : { min: 200, max: 1000 },
      speed: 0,
      scale: {
        start: 1.125,
        end: isSpeedPortalParticle ? 0 : 0.35,
        random: true
      },
      alpha: {
        start: 0.8,
        end: 0.6,
        random: true
      },
      tint: objectDef.portalParticleColor,
      blendMode: TTGEngine.BlendModes.ADD,
      frequency: isSpeedPortalParticle ? -1 : 35,
      maxParticles: 0,
      emitting: !isSpeedPortalParticle,
      emitZone: {
        type: "random",
        source: source
      },
      emitCallback: particle => {
        if (isSpeedPortalParticle) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 12 + Math.random() * 30;
          particle.velocityX = Math.cos(angle) * speed;
          particle.velocityY = Math.sin(angle) * speed;
          return;
        }
        const vx = -particle.x;
        const vy = -particle.y;
        const len = Math.sqrt(vx * vx + vy * vy) || 1;
        const lifeSeconds = particle.life / 1000;
        const speed = (len - maxDistance) / (lifeSeconds || 0.3);
        particle.velocityX = vx / len * speed;
        particle.velocityY = vy / len * speed;
      }
    });

    particles.setDepth(14);
    particles._eeLayer = 2;
    particles._eeWorldX = worldX;
    particles._eeBaseY = particleY;
    this._addToSection(particles);
    (this._cullableEmitters ||= []).push(particles);
    if (isSpeedPortalParticle) {
      let emissionTimer;
      emissionTimer = scene.time.addEvent({
        delay: 300,
        loop: true,
        callback: () => {
          if (!particles.scene) {
            emissionTimer.remove();
            return;
          }
          if (!particles.active || scene._paused) return;
          particles.explode(1 + Math.floor(Math.random() * 2));
        }
      });
    }
  }

  if (objectDef) {
    const registerCollider = col => {
      col._baseX = col.x;
      col._baseY = col.y;
      col._baseRotationDegrees = col.rotationDegrees || 0;
      col._origBaseX = col.x;
      col._origBaseY = col.y;
      col._origRotationDegrees = col.rotationDegrees || 0;
      col._eeMoveBaseX = col.x;
      col._eeMoveBaseY = col.y;
      col._eeInitialBaseX = col.x;
      col._eeInitialBaseY = col.y;
      col._eeInitialRotationDegrees = col.rotationDegrees || 0;
      col._eeObjectId = linkedObjectId;
      col._eeEditorLayer = parseInt(levelObj.editorLayer ?? levelObj._raw?.[20] ?? levelObj._raw?.["20"] ?? 0, 10) || 0;
      col._eeEditorLayer2 = parseInt(levelObj.editorLayer2 ?? levelObj._raw?.[61] ?? levelObj._raw?.["61"] ?? 0, 10) || 0;

      if (!this.objectSprites[linkedObjectId]) {
        this.objectSprites[linkedObjectId] = [];
      }

      if (levelObj.groups) {
        const cgids = [...new Set(levelObj.groups.split(".").map(Number).filter(n => n > 0))];
        col._eeGroups = cgids;
        for (const cgid of cgids) {
          if (!this._groupColliders[cgid]) this._groupColliders[cgid] = [];
          this._groupColliders[cgid].push(col);
        }
        this._groupLayoutVersion = (this._groupLayoutVersion || 0) + 1;
      }
    };

    const noTouch = String(levelObj._raw?.[121] ?? levelObj._raw?.["121"] ?? "0") === "1";
    const hitScale = gdObjectScale(levelObj);
    const hitScaleX = Math.abs(hitScale.x);
    const hitScaleY = Math.abs(hitScale.y);
    const hitScaleMean = (hitScaleX + hitScaleY) / 2;

    const slopeCollider = noTouch ? null : _createSlopeCollider(levelObj, objectDef, worldX, worldY);
    if (slopeCollider) {
      registerCollider(slopeCollider);
      this.objects.push(slopeCollider);
      hasCollisionEntry = true;
      this._addCollisionToSection(slopeCollider);
    } else if (!noTouch && objectDef.type === solidType && objectDef.gridW > 0 && objectDef.gridH > 0) {
      const w = objectDef.gridW * a * hitScaleX;
      const h = objectDef.gridH * a * hitScaleY;
      const collider = new Collider(solidType, worldX, worldY, w, h, levelObj.rot || 0);
      collider.objid = levelObj.id;
      registerCollider(collider);
      this.objects.push(collider);
      hasCollisionEntry = true;
      this._addCollisionToSection(collider);
    } else if (!noTouch && objectDef.type === dBlockType && objectDef.gridW > 0 && objectDef.gridH > 0) {
      const w = objectDef.gridW * a * hitScaleX;
      const h = objectDef.gridH * a * hitScaleY;
      const collider = new Collider(dBlockType, worldX, worldY, w, h, levelObj.rot || 0);
      collider.objid = levelObj.id;
      registerCollider(collider);
      this.objects.push(collider);
      hasCollisionEntry = true;
      this._addCollisionToSection(collider);
    } else if (!noTouch && [S_BLOCK_OBJECT_ID, H_BLOCK_OBJECT_ID].includes(parseInt(levelObj.id, 10)) && objectDef.gridW > 0 && objectDef.gridH > 0) {
      const w = objectDef.gridW * a * hitScaleX;
      const h = objectDef.gridH * a * hitScaleY;
      const collider = new Collider(Number(levelObj.id) === H_BLOCK_OBJECT_ID ? hBlockType : sBlockType, worldX, worldY, w, h, levelObj.rot || 0);
      collider.objid = levelObj.id;
      registerCollider(collider);
      this.objects.push(collider);
      hasCollisionEntry = true;
      this._addCollisionToSection(collider);
    } else if (!noTouch && objectDef.type === hazardType) {
      let hitW = 0;
      let hitH = 0;

      if (
        objectDef.spriteW > 0 &&
        objectDef.spriteH > 0 &&
        objectDef.hitboxScaleX !== undefined &&
        objectDef.hitboxScaleY !== undefined
      ) {
        hitW = objectDef.spriteW * objectDef.hitboxScaleX * 2 * hitScaleX;
        hitH = objectDef.spriteH * objectDef.hitboxScaleY * 2 * hitScaleY;
      } else if (objectDef.gridW > 0 && objectDef.gridH > 0) {
        hitW = objectDef.gridW * 12 * hitScaleX;
        hitH = objectDef.gridH * 24 * hitScaleY;
      }

      const hasHitboxRadius = objectDef.hitbox_radius !== undefined && objectDef.hitbox_radius !== null;
      const worldHitboxRadius = hasHitboxRadius ? objectDef.hitbox_radius * 2 * hitScaleMean : 0;

      if (hasHitboxRadius && hitW === 0) {
        hitW = worldHitboxRadius * 2;
        hitH = worldHitboxRadius * 2;
      }

      if (hitW > 0 && hitH > 0) {
        const collider = new Collider(hazardType, worldX, worldY, hitW, hitH, levelObj.rot || 0);
        if (hasHitboxRadius) collider.hitbox_radius = worldHitboxRadius;
        registerCollider(collider);
        this.objects.push(collider);
        hasCollisionEntry = true;
        this._addCollisionToSection(collider);
      }
    } else if (objectDef.type === portalType) {
      const portalW = objectDef.gridW * a * hitScaleX;
      const portalH = objectDef.gridH * a * hitScaleY;
      const portalSub = objectDef.sub || {
        10: "gravity_flip",
        11: "gravity_normal",
        12: "cube",
        13: "fly",
        45: "mirrora",
        46: "mirrorb",
        47: "ball",
        660: "wave",
        111: "ufo",
        745: "robot",
        1331: "spider",
        1933: "swing",
        747: "teleport",
        2902: "teleport_group",
        286: "dual_on",
        287: "dual_off"
      }[levelObj.id];

      const portalColliderType = {
        gravity_flip: "portal_gravity_down",
        gravity_normal: "portal_gravity_up",
        gravity_toggle: "portal_gravity_toggle",
        [flyPortal]: "portal_fly",
        fly: "portal_fly",
        [cubePortal]: "portal_cube",
        cube: "portal_cube",
        ball: "portal_ball",
        wave: portalWaveType,
        ufo: portalUfoType,
        robot: "portal_robot",
        spider: "portal_spider",
        swing: "portal_swing",
        teleport: "portal_teleport",
        teleport_group: "portal_teleport",
        mirrora: "portal_mirror_on",
        mirrorb: "portal_mirror_off",
        shrink: "portal_mini_on",
        grow: "portal_mini_off",
        dual_on: "portal_dual_on",
        dual_off: "portal_dual_off"
      }[portalSub] || null;

      if (portalColliderType) {
        const portalRot = parseFloat(levelObj.rot || 0) || 0;
        const portalRotRad = portalRot * Math.PI / 180;
        const isTeleportPortal = portalColliderType === "portal_teleport";
        const hitboxShift = isTeleportPortal ? -30 * hitScaleX : 0;
        const colliderX = worldX - Math.cos(portalRotRad) * hitboxShift;
        const colliderY = worldY + Math.sin(portalRotRad) * hitboxShift;
        const collider = new Collider(portalColliderType, colliderX, colliderY, portalW, portalH, portalRot);
        collider.particleColor = objectDef.portalParticleColor;
        collider.portalX = worldX;
        collider.portalY = worldY;
        collider.freeMode = String(levelObj._raw?.[111] ?? "0") === "1";
        if (isTeleportPortal) {
          const targetGroup = this._parseSingleTriggerGroupId(levelObj._raw?.[51] ?? levelObj._raw?.["51"] ?? 0);
          const useGroupTarget = portalSub === "teleport_group" || (portalSub === "teleport" && targetGroup > 0);
          const target = useGroupTarget ? this._getTeleportGroupTarget(levelObj) : null;
          if (target) {
            collider.teleportTargetGroup = target.targetGroup;
            collider.teleportTargetX = target.x;
            collider.teleportTargetY = target.y;
          } else if (portalSub === "teleport_group") {
            collider.teleportTargetGroup = 0;
          } else {
            const yOffset = this._getTeleportPortalYOffset(levelObj);
            collider.teleportTargetX = worldX;
            collider.teleportTargetY = worldY + yOffset * 2;
            collider.teleportYOffset = yOffset * 2;
          }
        }
        registerCollider(collider);
        this.objects.push(collider);
        hasCollisionEntry = true;
        this._addCollisionToSection(collider);
      }
    } else if (objectDef.type === padType) {
      const padW = objectDef.gridW * a * hitScaleX;
      const padH = objectDef.gridH * a * hitScaleY;
      const padObj = new Collider(jumpPadType, worldX, worldY, padW, padH, levelObj.rot || 0);
      padObj.padId = levelObj.id;
      padObj.flipY = !!levelObj.flipY;
      registerCollider(padObj);
      this.objects.push(padObj);
      hasCollisionEntry = true;
      this._addCollisionToSection(padObj);
      const _padId = parseInt(levelObj.id ?? 0, 10);
      if ([35, 67, 140, 1332, 3005].includes(_padId) && !window.enableLDM && !window.isEditor && !scene?._editorPlaytestActive) {
        const _padW = objectDef.gridW * a;
        let _padTint = 0xffffff;
        if (levelObj.color1 > 0 && scene._colorManager) {
          _padTint = scene._colorManager.getHex(levelObj.color1);
        } else if (_padId === 35) {
          _padTint = 0xffcc00;
        } else if (_padId === 67) {
          _padTint = 0x00ffff;
        } else if (_padId === 1332) {
          _padTint = 0xff3344;
        } else if (_padId === 140) {
          _padTint = 0xff33aa;
        } else if (_padId === 3005) {
          _padTint = 0xa833ff;
        }
        const rotDeg = ((levelObj.rot || 0) % 360 + 360) % 360;
        const isUpsideDown = normRot => normRot === 180 || (levelObj.flipY && normRot === 0);
        let minAngle = 255, maxAngle = 285;
        let gravY = -500, gravX = 0;
        let offsetY = -2, offsetX = 0;
        if (isUpsideDown(rotDeg)) {
          minAngle = 60;
          maxAngle = 120;
          gravY = 500;
          offsetY = 2;
        } else if (rotDeg === 90) {
          minAngle = -30;
          maxAngle = 30;
          gravY = 0;
          gravX = 500;
          offsetX = 2;
        } else if (rotDeg === 270) {
          minAngle = 150;
          maxAngle = 210;
          gravY = 0;
          gravX = -500;
          offsetX = -2;
        }
        const _padEmitter = scene.add.particles(worldX + offsetX, b(worldY) + offsetY, "GJ_WebSheet", {
          frame: "square.png",
          lifespan: { min: 250, max: 450 },
          speed: { min: 180, max: 220 },
          angle: { min: minAngle, max: maxAngle },
          x: rotDeg === 90 || rotDeg === 270 ? 0 : { min: -_padW / 2, max: _padW / 2 },
          y: rotDeg === 90 || rotDeg === 270 ? { min: -_padW / 2, max: _padW / 2 } : 0,
          scale: { start: 0.5, end: 0 },
          alpha: { start: 0.85, end: 0 },
          gravityX: gravX,
          gravityY: gravY,
          frequency: 24,
          tint: _padTint,
          blendMode: TTGEngine.BlendModes.ADD,
          emitting: true
        });
        _padEmitter.setDepth(12);
        _padEmitter._eeMirrorFollow = true;
        _padEmitter.setScrollFactor(0);
        padObj._padParticleEmitter = _padEmitter;
        padObj.emitters = [_padEmitter];
        (this._cullableEmitters ||= []).push(_padEmitter);
        if (levelObj.color1 > 0) {
          if (!this._colorChannelSprites[levelObj.color1]) this._colorChannelSprites[levelObj.color1] = [];
          this._colorChannelSprites[levelObj.color1].push(_padEmitter);
        }
        const objGids = levelObj.groups ? String(levelObj.groups).split(".").map(Number).filter(n => n > 0) : null;
        if (objGids && objGids.length) {
          _padEmitter._eeGroups = objGids;
          for (const gid of objGids) {
            if (!this._groupSprites[gid]) this._groupSprites[gid] = [];
            this._groupSprites[gid].push(_padEmitter);
          }
          this._groupLayoutVersion = (this._groupLayoutVersion || 0) + 1;
        }
        this.topContainer.add(_padEmitter);
      }
    } else if (objectDef.type === ringType) {
      const orbW = objectDef.gridW * a * hitScaleX;
      const orbH = objectDef.gridH * a * hitScaleY;
      const orbObj = new Collider(jumpRingType, worldX, worldY, orbW, orbH, levelObj.rot || 0);
      orbObj.orbId = levelObj.id;
      orbObj.flipY = !!levelObj.flipY;
      orbObj.multiActivate = String(levelObj._raw?.[99] ?? levelObj._raw?.["99"] ?? "") === "1";
      orbObj.orbRotation = levelObj.rot || 0;
      orbObj._dashHoldTicks = 0;
      if (levelObj.id === 3644) orbObj._raw = levelObj._raw || {};
      registerCollider(orbObj);
      this.objects.push(orbObj);
      hasCollisionEntry = true;
      this._addCollisionToSection(orbObj);
    } else if (objectDef.type === coinType) {
      const coinW = (objectDef.gridW || 1) * a * hitScaleX;
      const coinH = (objectDef.gridH || 1) * a * hitScaleY;
      const coinObj = new Collider(coinType, worldX, worldY, coinW, coinH, levelObj.rot || 0);
      coinObj.coinId = levelObj.id;
      if (objectId === SECRET_COIN_OBJECT_ID) {
        coinObj.secretCoinId = linkedObjectId;
        coinObj.secretCoinSlot = secretCoinSlot;
        coinObj._secretCoinCompleted = this._secretCoinCompleted.has(String(linkedObjectId));
      }
      if (objectId === USER_COIN_OBJECT_ID) {
        coinObj.userCoinId = linkedObjectId;
        coinObj.userCoinSlot = userCoinSlot;
        coinObj._userCoinCompleted = this._userCoinCompleted.has(String(linkedObjectId));
      }
      registerCollider(coinObj);
      this.objects.push(coinObj);
      hasCollisionEntry = true;
      this._addCollisionToSection(coinObj);
      const isCompletedCoin = coinObj._secretCoinCompleted || coinObj._userCoinCompleted;
      if (!window.isEditor && !scene?._editorPlaytestActive &&
          (objectId === SECRET_COIN_OBJECT_ID || objectId === USER_COIN_OBJECT_ID) && !isCompletedCoin) {
        const coinParticleOffsetY = coinH / 2 + 10;
        const coinTint = objectId === SECRET_COIN_OBJECT_ID ? 0xffff00 : 0xd0d0d0;
        const coinEmitter = scene.add.particles(worldX, b(worldY) + coinParticleOffsetY, "GJ_WebSheet", {
          frame: "square.png",
          lifespan: { min: 190, max: 350 },
          speed: { min: 95, max: 155 },
          angle: 90,
          x: { min: -coinW * 0.23, max: coinW * 0.23 },
          scale: { start: 0.74, end: 0.35 },
          alpha: { start: 0.8, end: 0 },
          gravityY: 320,
          frequency: 45,
          tint: coinTint,
          blendMode: TTGEngine.BlendModes.ADD,
          emitting: true
        });
        coinEmitter.setDepth(12);
        coinEmitter._coinObjectId = linkedObjectId;
        coinObj._coinParticleEmitter = coinEmitter;
        coinObj._coinParticleOffsetY = coinParticleOffsetY;
        (this._coinParticleEmitters ||= []).push(coinEmitter);
        const coinSprite = this.objectSprites[linkedObjectId]?.find(spr =>
          spr?._coinWorldX !== undefined && spr._eeObjectId === linkedObjectId
        );
        if (coinSprite) {
          coinSprite._coinParticleEmitter = coinEmitter;
          coinSprite._coinParticleOffsetY = coinParticleOffsetY;
          if (coinSprite.parentContainer) {
            coinEmitter.setDepth((coinSprite.depth ?? 0) - 0.01);
            const coinIndex = coinSprite.parentContainer.list.indexOf(coinSprite);
            coinSprite.parentContainer.addAt(coinEmitter, Math.max(0, coinIndex));
          } else {
            this.topContainer.add(coinEmitter);
          }
        } else {
          this.topContainer.add(coinEmitter);
        }
        coinEmitter.start();
        coinEmitter.setVisible(true);
      }
    } else if (objectDef.type === speedType) {
      const speedW = (objectDef.gridW || 1) * a * hitScaleX;
      const speedH = (objectDef.gridH || 1) * a * hitScaleY;
      const speedObj = new Collider(speedType, worldX, worldY, speedW, speedH, levelObj.rot || 0);
      speedObj.portalY = worldY;
      speedObj.particleColor = objectDef.portalParticleColor;

      const speedMap = {
        200: SpeedPortal.HALF,
        201: SpeedPortal.ONE_TIMES,
        202: SpeedPortal.TWO_TIMES,
        203: SpeedPortal.THREE_TIMES,
        1334: SpeedPortal.FOUR_TIMES
      };

      speedObj.speedValue = speedMap[levelObj.id] ?? SpeedPortal.ONE_TIMES;
      speedObj.speedId = levelObj.id;
      registerCollider(speedObj);
      this.objects.push(speedObj);
      hasCollisionEntry = true;
      this._addCollisionToSection(speedObj);
    }

    if (!hasCollisionEntry) {
      this.objects.push({
        type: objectDef.type || decoType,
        activated: false,
        x: 0,
        y: 0
      });
    }
  }

  return objectDef;
}

  _spawnLevelObjects(_0x35f1ae) {
    const unknownObjectIds = new Set();
    this._cameraTriggers.length = 0;
    this._cameraGuides = {};
    this._gravityTriggers.length = 0;
    this._backgroundEffectTriggers.length = 0;
    this._areaTriggers.length = 0;
    this._activeAreaEffects.length = 0;
    this._areaEditTriggers.length = 0;
    this._areaStopTriggers.length = 0;
    this._scaleTriggers.length = 0;
    this._teleportTriggers.length = 0;
    this._coinParticleEmitters = [];
    this._cameraEdgeTriggers.length = 0;
    this._optionTriggers.length = 0;
    this._persistentItemTriggers.length = 0;
    this._noEnterEffectTriggers.length = 0;
    this._lensTriggers.length = 0;
    this._counterLabels = [];
    this._camEdges = [0, 0, 0, 0];
    this._invisibleBlockEntries.length = 0;
    this._activeInvisibleBlocks.clear();
    this._lastObjectX = 0;
    this._nextObjectId = 0;

    for (const levelObj of _0x35f1ae) {
      const objectDef = this._spawnObject(levelObj);
      if (!objectDef) {
        unknownObjectIds.add(levelObj.id);
      }
    }
    this._invisibleBlockEntries.sort((a, b) => a.x - b.x);

    unknownObjectIds.size;
    if (unknownObjectIds.size > 0) {
    }

    const colTypeCounts = {};
    for (const obj of this.objects) {
      colTypeCounts[obj.type] = (colTypeCounts[obj.type] || 0) + 1;
    }

    this._timeWarpTriggers.sort((a, b) => a.x - b.x);
    this._colorTriggers.sort((a, b) => a.x - b.x);
    this._cameraTriggers.sort((a, b) => a.x - b.x);
    this._gravityTriggers.sort((a, b) => a.x - b.x);
    this._backgroundEffectTriggers.sort((a, b) => a.x - b.x);
    this._enterEffectTriggers.sort((a, b) => a.x - b.x);
    this._moveTriggers.sort((a, b) => a.x - b.x);
    this._alphaTriggers.sort((a, b) => a.x - b.x);
    this._rotateTriggers.sort((a, b) => a.x - b.x);
    this._scaleTriggers.sort((a, b) => a.x - b.x);
    this._songTriggers.sort((a, b) => a.x - b.x);
    this._sfxTriggers.sort((a, b) => a.x - b.x);
    this._stopTriggers.sort((a, b) => a.x - b.x);
    this._followPlayerYTriggers.sort((a, b) => a.x - b.x);
    this._followTriggers.sort((a, b) => a.x - b.x);
    this._toggleTriggers.sort((a, b) => a.x - b.x);
    this._shakeTriggers.sort((a, b) => a.x - b.x);
    this._playerVisTriggers.sort((a, b) => a.x - b.x);
    this._onDeathTriggers.sort((a, b) => a.x - b.x);
    this._touchTriggers.sort((a, b) => a.x - b.x);
    this._animationTriggers.sort((a, b) => a.x - b.x);
    this._pickupTriggers.sort((a, b) => a.x - b.x);
    this._countTriggers.sort((a, b) => a.x - b.x);
    this._instantCountTriggers.sort((a, b) => a.x - b.x);
    this._pulseTriggers.sort((a, b) => a.x - b.x);
    this._collisionTriggers.sort((a, b) => a.x - b.x);
    this._areaTriggers.sort((a, b) => a.x - b.x);
    this._areaEditTriggers.sort((a, b) => a.x - b.x);
    this._areaStopTriggers.sort((a, b) => a.x - b.x);
    this._teleportTriggers.sort((a, b) => a.x - b.x);
    this._cameraEdgeTriggers.sort((a, b) => a.x - b.x);
    this._optionTriggers.sort((a, b) => a.x - b.x);
    this._persistentItemTriggers.sort((a, b) => a.x - b.x);
    this._noEnterEffectTriggers.sort((a, b) => a.x - b.x);
    this._lensTriggers.sort((a, b) => a.x - b.x);
    this._spawnIndex = null;
    this._buildTouchColorTriggers();

    for (let si = 0; si < this._sectionContainers.length; si++) {
      const sc = this._sectionContainers[si];
      if (sc) {
        if (sc.normal && sc.normal.list && sc.normal.list.length > 1) sc.normal.sort("depth");
        if (sc.additive && sc.additive.list && sc.additive.list.length > 1) sc.additive.sort("depth");
      }
    }

    this.endXPos = Math.max(screenWidth + 1200, this._lastObjectX + 680);

    if (window.createObjectIds) {
      this._debugIdEntries = [];
      this._debugIdEntriesByIndex.clear();
      _0x35f1ae.forEach((levelObj, index) => {
        if (!levelObj || levelObj.id === undefined) return;
        if (window.enableLDM && ldm_object.has(parseInt(levelObj.id, 10))) return;
        const entry = {
          index,
          id: String(levelObj.id),
          x: levelObj.x * 2,
          y: typeof b === 'function' ? b(levelObj.y * 2) : levelObj.y * 2,
          removed: false
        };
        this._debugIdEntries.push(entry);
        this._debugIdEntriesByIndex.set(index, entry);
      });
      this._debugIdEntries.sort((a, b) => a.x - b.x || a.index - b.index);
    }
  }
  createEndPortal(_0x41fbdb) {
    if (window.isEditor) return; // not dealing with ts rn
    var _0x400605;
    if (this.endXPos <= 0) {
      return;
    }
    const _0x3b56d4 = this.endXPos;
    const _0x1c3aea = b(240);
    const _0x46064b = Math.round(16);
    this._endPortalContainer = _0x41fbdb.add.container(_0x3b56d4, _0x1c3aea);
    for (let _0x2a327c = 0; _0x2a327c < _0x46064b; _0x2a327c++) {
      const _0xacf7ef = _0x41fbdb.add.image(0, (_0x2a327c - Math.floor(_0x46064b / 2)) * a, "GJ_WebSheet", "square_02_001.png").setAngle(-90);
      this._endPortalContainer.add(_0xacf7ef);
    }
    this.container.add(this._endPortalContainer);
    this._endPortalShine = _0x41fbdb.add.image(_0x3b56d4 - 58, _0x1c3aea, "GJ_WebSheet", "gradientBar.png");
    const _0x3e25a9 = ((_0x400605 = _0x41fbdb.textures.getFrame("GJ_WebSheet", "gradientBar.png")) == null ? undefined : _0x400605.height) || 64;
    this._endPortalShine.setBlendMode(S);
    this._endPortalShine.setTint(window.mainColor);
    this._endPortalShine.setScale(1, 960 / _0x3e25a9);
    this.additiveContainer.add(this._endPortalShine);
    if (window.enableLDM) {
      this._endPortalGameY = 240;
      return;
    }
    const _0x58cedb = _0x3b56d4 - 30;
    const _0x4f52b7 = {
      getRandomPoint: _0x4f04dd => {
        const _0x53ec71 = (85 + Math.random() * 190) * Math.PI / 180;
        const _0x42e60c = 320 + (Math.random() * 2 - 1) * 80;
        _0x4f04dd.x = Math.cos(_0x53ec71) * _0x42e60c;
        _0x4f04dd.y = Math.sin(_0x53ec71) * _0x42e60c;
        return _0x4f04dd;
      }
    };
    this._endPortalEmitter = _0x41fbdb.add.particles(_0x58cedb, _0x1c3aea, "GJ_WebSheet", {
      frame: "square.png",
      lifespan: {
        min: 200,
        max: 1000
      },
      speed: 0,
      scale: {
        start: 0.75,
        end: 0.125
      },
      alpha: {
        start: 1,
        end: 1
      },
      tint: window.mainColor,
      blendMode: TTGEngine.BlendModes.ADD,
      frequency: 10,
      maxParticles: 100,
      emitting: true,
      emitZone: {
        type: "random",
        source: _0x4f52b7
      },
      emitCallback: _0x2daff4 => {
        const _0x5e30d8 = -_0x2daff4.x;
        const _0x17ba71 = -_0x2daff4.y;
        const _0x3c5c52 = Math.sqrt(_0x5e30d8 * _0x5e30d8 + _0x17ba71 * _0x17ba71) || 1;
        const _0x279521 = (_0x3c5c52 - 20) / (_0x2daff4.life / 1000 || 0.3);
        _0x2daff4.velocityX = _0x5e30d8 / _0x3c5c52 * _0x279521;
        _0x2daff4.velocityY = _0x17ba71 / _0x3c5c52 * _0x279521;
      }
    });
    this._endPortalEmitter.setDepth(14);
    this.topContainer.add(this._endPortalEmitter);
    this._endPortalGameY = 240;
  }
  updateEndPortalY(_0x26f0ab, _0x43c4d1) {
    if (!this._endPortalContainer) {
      return;
    }
    const _0x50aa7d = 140 + _0x26f0ab;
    let _0x1be4c3;
    _0x1be4c3 = _0x43c4d1 ? _0x50aa7d : Math.max(240, _0x50aa7d);
    const _0x32e645 = b(_0x1be4c3);
    this._endPortalContainer.y = _0x32e645;
    this._endPortalShine.y = _0x32e645;
    if (this._endPortalEmitter) {
      this._endPortalEmitter.y = _0x32e645;
    }
    this._endPortalGameY = _0x1be4c3;
  }
  _isTriggerSaveObjectLive(uid) {
    const objects = window.levelObjects;
    if (!Number.isInteger(uid) || !Array.isArray(objects)) return true;
    let cache = this._liveObjectIdCache;
    if (!cache || cache.src !== objects || cache.len !== objects.length) {
      const ids = new Set();
      for (const obj of objects) {
        if (obj && Number.isInteger(obj._eeObjectId)) ids.add(obj._eeObjectId);
      }
      cache = this._liveObjectIdCache = { src: objects, len: objects.length, ids };
    }
    if (cache.ids.has(uid)) return true;
    const live = objects.some(obj => obj && Number.isInteger(obj._eeObjectId) && obj._eeObjectId === uid);
    if (live) cache.ids.add(uid);
    return live;
  }

  _isTriggerToggledOff(trig) {
    const off = this._groupToggledOff;
    const groups = trig?.groups;
    if (!off || !Array.isArray(groups)) return false;
    for (let i = 0; i < groups.length; i++) {
      if (off[groups[i]]) return true;
    }
    return false;
  }

  checkColorTriggers(_0x2b00ce) {
    let _0x24b030 = null;
    while (this._colorTriggerIdx < this._colorTriggers.length) {
      let _0x39c924 = this._colorTriggers[this._colorTriggerIdx];
      if (!(_0x39c924.x <= _0x2b00ce)) {
        break;
      }
      if (this._isTriggerSaveObjectLive(_0x39c924.uid) && !_0x39c924.touchTriggered && !_0x39c924.spawnTriggered) {
        (_0x24b030 ||= []).push(_0x39c924);
      }
      this._colorTriggerIdx++;
    }
    return _0x24b030 || EMPTY_TRIGGER_LIST;
  }

  _nearTrigs(list, x, half) {
    if (!list.length || window.isEditor || !Number.isFinite(x) || !Number.isFinite(half) || half < 0) return list;
    const indexes = this._dashTouchIndex || (this._dashTouchIndex = new WeakMap());
    let index = indexes.get(list);
    if (!index || index.length !== list.length) {
      const entries = [];
      let sorted = true;
      let prev = -Infinity;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (!t || !t.touchTriggered || t.spawnTriggered || !Number.isFinite(Number(t.x))) continue;
        const tx = Number(t.x);
        if (tx < prev) sorted = false;
        prev = tx;
        entries.push({t, x:tx, order:i});
      }
      if (!sorted) entries.sort((a,b) => a.x-b.x || a.order-b.order);
      index = {length:list.length, entries, sorted, cell:NaN, half:NaN, candidates:[]};
      indexes.set(list,index);
    }
    if (!index.entries.length) return index.candidates;
    const cell = Math.floor(x / 128);
    if (index.cell === cell && index.half === half) return index.candidates;
    const left = cell * 128 - half, right = (cell + 1) * 128 + half;
    const entries = index.entries;
    let lo = 0, hi = entries.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (entries[mid].x < left) lo = mid + 1; else hi = mid;
    }
    let candidates = index.candidates;
    candidates.length = 0;
    if (index.sorted) {
      for (let i = lo; i < entries.length && entries[i].x <= right; i++) candidates.push(entries[i].t);
    } else {
      const selected = [];
      for (let i = lo; i < entries.length && entries[i].x <= right; i++) selected.push(entries[i]);
      selected.sort((a,b) => a.order-b.order);
      for (const e of selected) candidates.push(e.t);
    }
    index.cell = cell; index.half = half;
    return candidates;
  }

  checkTouchColorTriggers(playerX, playerY) {
    let triggered = null;
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchColorTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    if (this._touchColorTriggerSrcLen !== this._colorTriggers.length) this._buildTouchColorTriggers();
    for (const trig of this._nearTrigs(this._touchColorTriggers, px, halfHitbox)) {
      if (trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.index}`;
      if (this._touchColorTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchColorTriggerActivated.add(uid);
        (triggered ||= []).push(trig);
      }
    }

    return triggered || EMPTY_TRIGGER_LIST;
  }
  _buildTouchColorTriggers() {
    this._touchColorTriggers = this._colorTriggers.filter(t => t && t.touchTriggered && !t.spawnTriggered);
    this._touchColorTriggerSrcLen = this._colorTriggers.length;
  }
  resetColorTriggers() {
    this._colorDirty = true;
    this._colorTriggerIdx = 0;
    this._touchColorTriggerActivated = new Set();
  }

  _getCameraStaticTarget(groupId) {
    const sprites = this._getUniqueGroupSprites(groupId);
    const guides = this._cameraGuides?.[groupId];
    if ((!sprites || !sprites.length) && (!guides || !guides.length)) return null;
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (const spr of sprites || []) {
      sx += spr.x;
      sy += spr.y;
      n++;
    }
    for (const guide of guides || []) {
      sx += guide.x;
      sy += guide.y;
      n++;
    }
    return { x: sx / n, y: sy / n };
  }

  _startCameraTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const fx = this._camFx;
    const dur = triggerDuration(trig.duration);
    const anim = {
      trig,
      elapsed: 0,
      dur,
      easingType: trig.easingType | 0,
      easingRate: trig.easingRate || 2
    };
    if (trig.kind === 1913) {
      anim.prop = "zoom";
      anim.from = fx.zoom;
      anim.delta = trig.zoom - fx.zoom;
      this._activeCameraTweens = this._activeCameraTweens.filter(a => a.prop !== "zoom");
      this._activeCameraTweens.push(anim);
    } else if (trig.kind === 1916) {
      anim.prop = "off";
      anim.fromX = fx.offX;
      anim.fromY = fx.offY;
      anim.dx = (trig.axis === 2 ? fx.offX : trig.offsetX) - fx.offX;
      anim.dy = (trig.axis === 1 ? fx.offY : trig.offsetY) - fx.offY;
      this._activeCameraTweens = this._activeCameraTweens.filter(a => a.prop !== "off");
      this._activeCameraTweens.push(anim);
    } else if (trig.kind === 2015) {
      anim.prop = "rot";
      anim.from = fx.rot;
      const targetRot = ((trig.degrees || 0) * Math.PI) / 180;
      anim.delta = (trig.add ? fx.rot + targetRot : targetRot) - fx.rot;
      this._activeCameraTweens = this._activeCameraTweens.filter(a => a.prop !== "rot");
      this._activeCameraTweens.push(anim);
    } else if (trig.kind === 1914) {
      const locks = fx.locks;
      const slotOf = (axis) => (axis === 1 ? ["X"] : axis === 2 ? ["Y"] : ["X", "Y"]);
      const dropTweens = (slot, prop) => {
        this._activeCameraTweens = this._activeCameraTweens.filter(a => !(a.prop === prop && a.slot === slot));
      };
      if (trig.exitStatic) {
        const targets = ["X", "Y"].filter(
          s => locks[s] && (!trig.targetGroup || locks[s].targetGroup === trig.targetGroup)
        );
        if (!targets.length) return;
        for (const s of targets) {
          dropTweens(s, "staticBlend");
          if (trig.exitInstant || dur <= 0) {
            dropTweens(s, "staticExit");
            locks[s] = null;
          } else {
            dropTweens(s, "staticExit");
            this._activeCameraTweens.push({
              trig, slot: s, elapsed: 0, dur,
              easingType: anim.easingType, easingRate: anim.easingRate,
              prop: "staticExit", fromBlend: locks[s].blend
            });
          }
        }
      } else {
        const target = this._getCameraStaticTarget(trig.targetGroup);
        if (!target) return;
        for (const s of slotOf(trig.axis)) {
          let lock = locks[s];
          if (!lock) {
            lock = { blend: 0, x: target.x, y: target.y, follow: false, targetGroup: 0 };
            locks[s] = lock;
          }
          lock.x = target.x;
          lock.y = target.y;
          lock.follow = !!trig.follow;
          lock.targetGroup = trig.targetGroup || 0;
          dropTweens(s, "staticBlend");
          dropTweens(s, "staticExit");
          this._activeCameraTweens.push({
            trig, slot: s, elapsed: 0, dur,
            easingType: anim.easingType, easingRate: anim.easingRate,
            prop: "staticBlend", from: lock.blend, delta: 1 - lock.blend
          });
        }
      }
    }
  }

  checkCameraTriggers(playerX) {
    if (!this._cameraTriggersSorted) {
      this._cameraTriggers.sort((a, b) => a.x - b.x);
      this._cameraTriggersSorted = true;
    }
    while (this._cameraTriggerIdx < this._cameraTriggers.length) {
      const trig = this._cameraTriggers[this._cameraTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered && !this._isTriggerToggledOff(trig)) this._startCameraTrigger(trig);
      this._cameraTriggerIdx++;
    }
  }

  checkTouchCameraTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchCameraTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._cameraTriggers) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || this._isTriggerToggledOff(trig) || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.kind}`;
      if (this._touchCameraTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchCameraTriggerActivated.add(uid);
        this._startCameraTrigger(trig);
      }
    }
  }

  stepCameraTriggers(dt) {
    const fx = this._camFx;
    let i = 0;
    while (i < this._activeCameraTweens.length) {
      const anim = this._activeCameraTweens[i];
      const infinite = triggerIsInfinite(anim.dur);
      anim.elapsed += dt;
      const progress = triggerProgress(anim.dur, anim.elapsed);
      const sample = triggerSampleClamped(anim.easingType, anim.easingRate, anim.dur, progress);
      if (anim.prop === "zoom") {
        fx.zoom = anim.from + anim.delta * sample;
      } else if (anim.prop === "rot") {
        fx.rot = anim.from + anim.delta * sample;
      } else if (anim.prop === "off") {
        fx.offX = anim.fromX + anim.dx * sample;
        fx.offY = anim.fromY + anim.dy * sample;
      } else if (anim.prop === "staticBlend") {
        const lock = fx.locks[anim.slot];
        if (lock) lock.blend = Math.min(1, anim.from + anim.delta * sample);
      } else if (anim.prop === "staticExit") {
        const lock = fx.locks[anim.slot];
        if (lock) lock.blend = Math.max(0, anim.fromBlend * (1 - sample));
      }
      if (!infinite && progress >= 1) {
        if (anim.prop === "staticExit") {
          const lock = fx.locks[anim.slot];
          if (lock && lock.blend <= 0.0001) fx.locks[anim.slot] = null;
        }
        if (anim.prop === "staticBlend") {
          const lock = fx.locks[anim.slot];
          if (lock) lock.blend = 1;
        }
        this._activeCameraTweens.splice(i, 1);
      } else {
        i++;
      }
    }
    for (const slotName of ["X", "Y"]) {
      const lock = fx.locks[slotName];
      if (lock && lock.follow) {
        const target = this._getCameraStaticTarget(lock.targetGroup);
        if (target) {
          lock.x = target.x;
          lock.y = target.y;
        }
      }
    }
  }

  resetCameraTriggers() {
    this._cameraTriggerIdx = 0;
    this._cameraTriggersSorted = false;
    this._touchCameraTriggerActivated = new Set();
    this._activeCameraTweens = [];
    this._camFx = { zoom: 1, rot: 0, offX: 0, offY: 0, locks: { X: null, Y: null } };
  }

  _applyGravityTrigger(trig, touchedPlayer = null) {
    if (!trig || !Number.isFinite(Number(trig.force)) || !this._scene) return false;
    const targetPlayer1 = !!trig.targetPlayer1;
    const targetPlayer2 = !!trig.targetPlayer2;
    const targetTouch = !!trig.targetTouch;
    const hasTarget = targetPlayer1 || targetPlayer2 || targetTouch;
    const force = Math.max(0, Math.min(2, Number(trig.force)));
    const applyToPlayer1 = !hasTarget || targetPlayer1 || (targetTouch && (touchedPlayer === 1 || touchedPlayer == null));
    const applyToPlayer2 = !hasTarget || targetPlayer2 || (targetTouch && (touchedPlayer === 2 || touchedPlayer == null));
    if (applyToPlayer1 && this._scene._state) this._scene._state.gravity = force;
    if (applyToPlayer2 && this._scene._state2) this._scene._state2.gravity = force;
    return applyToPlayer1 || applyToPlayer2;
  }

  checkGravityTriggers(playerX) {
    const x = Number(playerX) || 0;
    if (!this._gravityTriggersSorted) {
      this._gravityTriggers.sort((a, b) => a.x - b.x);
      this._gravityTriggersSorted = true;
    }
    while (this._gravityTriggerIdx < this._gravityTriggers.length) {
      const trig = this._gravityTriggers[this._gravityTriggerIdx];
      if (trig.x > x) break;
      if (!trig.touchTriggered && !trig.spawnTriggered && !this._isTriggerToggledOff(trig) && this._isTriggerSaveObjectLive(trig.uid)) {
        this._applyGravityTrigger(trig);
      }
      this._gravityTriggerIdx++;
    }
  }

  checkTouchGravityTriggers(playerX, playerY, playerIndex = 1) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    const playerHalfSize = typeof playerSize === "number" ? playerSize : 20;
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._gravityTriggers) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || this._isTriggerToggledOff(trig) || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.force}`;
      if (this._touchGravityTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchGravityTriggerActivated.add(uid);
        this._applyGravityTrigger(trig, playerIndex);
      }
    }
  }

  resetGravityTriggers() {
    this._gravityTriggerIdx = 0;
    this._gravityTriggersSorted = false;
    this._touchGravityTriggerActivated = new Set();
  }

  _setBackgroundEffectsDisabled(disabled) {
    if (!this._scene) return;
    const isDisabled = !!disabled;
    this._scene._playerBackgroundEffectsDisabled = isDisabled;
    this._scene._player?.setBackgroundEffectsDisabled?.(isDisabled);
    this._scene._player2?.setBackgroundEffectsDisabled?.(isDisabled);
    if (isDisabled) this._scene.toggleGlitter?.(false);
  }

  checkBackgroundEffectTriggers(playerX) {
    while (this._backgroundEffectTriggerIdx < this._backgroundEffectTriggers.length) {
      const trig = this._backgroundEffectTriggers[this._backgroundEffectTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered && !this._isTriggerToggledOff(trig) && this._isTriggerSaveObjectLive(trig.uid)) {
        this._setBackgroundEffectsDisabled(true);
      }
      this._backgroundEffectTriggerIdx++;
    }
  }

  checkTouchBackgroundEffectTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._backgroundEffectTriggers) {
      if (!trig?.touchTriggered || trig.spawnTriggered || this._isTriggerToggledOff(trig) || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y}`;
      if (this._touchBackgroundEffectActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchBackgroundEffectActivated.add(uid);
        this._setBackgroundEffectsDisabled(true);
      }
    }
  }

  resetBackgroundEffectTriggers() {
    this._backgroundEffectTriggerIdx = 0;
    this._touchBackgroundEffectActivated = new Set();
    this._setBackgroundEffectsDisabled(false);
  }
  _getSectionIndexForWorldX(worldX) {
    return Math.max(0, Math.floor((Number(worldX) || 0) / 400));
  }
  _getFlatContainers() {
    if (!this._flatContainers) {
      this._flatContainers = {
        additive: this._scene.add.container(0, 0),
        normal: this._scene.add.container(0, 0)
      };
      this._flatContainers.additive._eeMirrorGroup = true;
      this._flatContainers.normal._eeMirrorGroup = true;
      this.additiveContainer.add(this._flatContainers.additive);
      this.container.add(this._flatContainers.normal);
    }
    return this._flatContainers;
  }
  _sortFlatContainers() {
    const fc = this._flatContainers;
    this._flatNeedsSort = false;
    if (!fc) return;
    const byDepth = (a, b) => (a.depth - b.depth) || ((a._eeSpawnOrder || 0) - (b._eeSpawnOrder || 0));
    if (fc.normal.list.length > 1) fc.normal.list.sort(byDepth);
    if (fc.additive.list.length > 1) fc.additive.list.sort(byDepth);
  }
  _isFlatSectionShown(sectionIndex) {
    return this._visMinSec >= 0 && sectionIndex >= this._visMinSec && sectionIndex <= this._visMaxSec;
  }
  _getFlatTarget(spr, shown) {
    const layer = spr._eeLayer !== undefined ? spr._eeLayer : 1;
    if (layer === 2) return null;
    if (shown) {
      const fc = this._getFlatContainers();
      return fc.normal;
    }
    const home = this._ensureSectionContainer(spr._eeSectionIndex);
    return layer === 0 ? home.additive : home.normal;
  }
  _placeFlatSprite(spr, shown) {
    if (!spr.scene) return;
    const target = this._getFlatTarget(spr, shown);
    if (!target || spr.parentContainer === target) return;
    target.add(spr);
    if (shown) this._flatNeedsSort = true;
  }
  _isSpriteHidden(spr) {
    return !!(spr && (spr._eeCulled || (spr.parentContainer && !spr.parentContainer.visible)));
  }
  _ensureSectionContainer(sectionIndex) {
    if (!this._sectionContainers[sectionIndex]) {
      const sectionContainer = {
        additive: this._scene.add.container(0, 0),
        normal: this._scene.add.container(0, 0)
      };
      const sectionVisible = !this._flatDepth && (this._visMinSec === undefined || this._visMinSec < 0 || (sectionIndex >= this._visMinSec && sectionIndex <= this._visMaxSec));
      sectionContainer.additive.visible = sectionVisible;
      sectionContainer.normal.visible = sectionVisible;
      sectionContainer.additive._eeMirrorGroup = true;
      sectionContainer.normal._eeMirrorGroup = true;
      this.additiveContainer.add(sectionContainer.additive);
      this.container.add(sectionContainer.normal);
      this._sectionContainers[sectionIndex] = sectionContainer;
    }
    return this._sectionContainers[sectionIndex];
  }
  _spriteDepth(spr) {
    const z = spr._eeZDepth;
    if (!spr._eeChannelAdditive || spr._eeLayerBase === undefined || spr._eeKeepAdditiveDepth) return z;
    const base = spr._eeLayerBase;
    return base - 0.5 + (z - base) * 0.24;
  }
  setChannelBlending(ch, on) {
    if (!(ch > 0) || ch >= 1000) return;
    this._channelBlending ||= {};
    if (!!this._channelBlending[ch] === on) return;
    this._channelBlending[ch] = on;
    const sprites = this._colorChannelSprites?.[ch];
    if (!sprites) return;
    const add = window.S ?? S;
    for (const spr of sprites) {
      if (!spr || !spr.scene) continue;
      spr._eeChannelAdditive = on;
      spr.setBlendMode(on ? add : (spr._eeBaseBlend ?? 0));
      if (spr._eeZDepth !== undefined) spr.depth = this._spriteDepth(spr);
    }
  }
  resetChannelBlending() {
    if (!this._channelBlendingInitial) return;
    const current = this._channelBlending || {};
    const keys = new Set([...Object.keys(current), ...Object.keys(this._channelBlendingInitial)]);
    for (const k of keys) this.setChannelBlending(Number(k), !!this._channelBlendingInitial[k]);
  }
  _addToSection(sliderWidth) {
    const _0x4ac40a = this._getSectionIndexForWorldX(sliderWidth._eeWorldX);
    this._sections[_0x4ac40a] ||= [];
    this._sections[_0x4ac40a].push(sliderWidth);
    sliderWidth._eeSectionIndex = _0x4ac40a;
    sliderWidth._eeSpawnOrder = this._spawnOrderCounter++;
    if (sliderWidth._eeZDepth !== undefined) {
      sliderWidth.depth = this._spriteDepth(sliderWidth);
    }
    const _0x14d5f7 = sliderWidth._eeLayer !== undefined ? sliderWidth._eeLayer : 1;
    if (_0x14d5f7 === 2) {
      this.topContainer.add(sliderWidth);
      return;
    }
    const _0x2157d3 = this._ensureSectionContainer(_0x4ac40a);
    if (_0x14d5f7 === 0) {
      _0x2157d3.additive.add(sliderWidth);
    } else if (sliderWidth._eeBehindParent) {
      _0x2157d3.normal.addAt(sliderWidth, 0);
    } else {
      _0x2157d3.normal.add(sliderWidth);
    }
    if (this._flatDepth && this._isFlatSectionShown(_0x4ac40a)) {
      this._placeFlatSprite(sliderWidth, true);
    }
  }
  _refreshSpriteSection(sprite) {
    if (!sprite || sprite._eeWorldX === undefined) return;
    const nextSection = this._getSectionIndexForWorldX(sprite._eeWorldX);
    let prevSection = Number.isInteger(sprite._eeSectionIndex) ? sprite._eeSectionIndex : -1;
    if (prevSection < 0 && Array.isArray(this._sections)) {
      for (let i = 0; i < this._sections.length; i++) {
        const section = this._sections[i];
        if (Array.isArray(section) && section.includes(sprite)) {
          prevSection = i;
          break;
        }
      }
    }
    if (prevSection === nextSection) {
      sprite._eeSectionIndex = nextSection;
      return;
    }
    if (!sprite._eeGroups?.length) { this._dashVisualIndex = null; this._dashEmitterRange = null; }
    if (prevSection >= 0 && Array.isArray(this._sections?.[prevSection])) {
      const section = this._sections[prevSection];
      const idx = section.indexOf(sprite);
      if (idx !== -1) section.splice(idx, 1);
    }
    this._sections[nextSection] ||= [];
    if (!this._sections[nextSection].includes(sprite)) this._sections[nextSection].push(sprite);
    sprite._eeSectionIndex = nextSection;
    this._queueColorForSpriteMove(prevSection, nextSection, sprite);
    if (this._flatDepth) {
      this._placeFlatSprite(sprite, this._isFlatSectionShown(nextSection));
      return;
    }

    const layer = sprite._eeLayer !== undefined ? sprite._eeLayer : 1;
    if (layer === 2) {
      if (sprite.parentContainer !== this.topContainer) this.topContainer.add(sprite);
      return;
    }

    const sectionContainer = this._ensureSectionContainer(nextSection);
    const targetContainer = layer === 0 ? sectionContainer.additive : sectionContainer.normal;
    if (sprite.parentContainer === targetContainer) return;
    if (layer !== 0 && sprite._eeBehindParent) targetContainer.addAt(sprite, 0);
    else targetContainer.add(sprite);
  }
  _addCollisionToSection(_0x3dce4b) {
    const _0x5cad3c = Math.max(0, Math.floor(_0x3dce4b.x / 400));
    this._collisionSections[_0x5cad3c] ||= [];
    this._collisionSections[_0x5cad3c].push(_0x3dce4b);
    _0x3dce4b._eeCollisionSectionIndex = _0x5cad3c;
  }
  _refreshCollisionSection(_0x3dce4b) {
    if (!_0x3dce4b) return;
    const _0x5cad3c = Math.max(0, Math.floor(_0x3dce4b.x / 400));
    let _0x2b0fa1 = Number.isInteger(_0x3dce4b._eeCollisionSectionIndex) ? _0x3dce4b._eeCollisionSectionIndex : -1;
    if (_0x2b0fa1 < 0 && Array.isArray(this._collisionSections)) {
      for (let i = 0; i < this._collisionSections.length; i++) {
        const section = this._collisionSections[i];
        if (Array.isArray(section) && section.includes(_0x3dce4b)) {
          _0x2b0fa1 = i;
          break;
        }
      }
    }
    if (_0x2b0fa1 === _0x5cad3c) {
      _0x3dce4b._eeCollisionSectionIndex = _0x5cad3c;
      return;
    }
    if (_0x2b0fa1 >= 0 && Array.isArray(this._collisionSections?.[_0x2b0fa1])) {
      const section = this._collisionSections[_0x2b0fa1];
      const idx = section.indexOf(_0x3dce4b);
      if (idx !== -1) section.splice(idx, 1);
    }
    this._collisionSections[_0x5cad3c] ||= [];
    if (!this._collisionSections[_0x5cad3c].includes(_0x3dce4b)) this._collisionSections[_0x5cad3c].push(_0x3dce4b);
    _0x3dce4b._eeCollisionSectionIndex = _0x5cad3c;
  }
  _setSectionVisible(_0x2b0fa1, _0x488507) {
    if (this._flatDepth) {
      const section = this._sections[_0x2b0fa1];
      if (!section) return;
      const moving = new Set();
      const sources = new Set();
      for (let i = 0; i < section.length; i++) {
        const spr = section[i];
        if (!spr || !spr.scene) continue;
        const target = this._getFlatTarget(spr, _0x488507);
        if (!target || spr.parentContainer === target) continue;
        moving.add(spr);
        if (spr.parentContainer) sources.add(spr.parentContainer);
      }
      if (!moving.size) return;
      for (const src of sources) {
        const list = src.list;
        let w = 0;
        for (let r = 0; r < list.length; r++) {
          if (!moving.has(list[r])) list[w++] = list[r];
        }
        list.length = w;
      }
      for (const spr of moving) {
        const target = this._getFlatTarget(spr, _0x488507);
        const src = spr.parentContainer;
        if (src) spr.off(TTGEngine.GameObjects.Events.DESTROY, src.onChildDestroyed, src);
        else spr.removeFromDisplayList();
        spr.once(TTGEngine.GameObjects.Events.DESTROY, target.onChildDestroyed, target);
        spr.parentContainer = target;
        target.list.push(spr);
      }
      if (_0x488507) this._flatNeedsSort = true;
      return;
    }
    const _0x141e9c = this._sectionContainers[_0x2b0fa1];
    if (_0x141e9c) {
      _0x141e9c.additive.visible = _0x488507;
      _0x141e9c.normal.visible = _0x488507;
    }
  }
  _superCoolOptimizer(list, minX, maxX) {
    if (!list || list.length < 64) return list;
    if (window.isEditor) { this._dashVisualIndex = null; return list; }
    if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX < minX) return list;
    const first = Math.floor(minX / 400), last = Math.floor(maxX / 400);
    if (last - first > 128) return list;
    const indexes = this._dashVisualIndex || (this._dashVisualIndex = new WeakMap());
    let index = indexes.get(list);
    if (!index || index.length !== list.length) {
      const thingos = new Map(), dynamic = [];
      for (let i = 0; i < list.length; i++) {
        const spr = list[i];
        if (!spr) continue;
        const x = spr._eeWorldX;
        if (!Number.isFinite(x) || (spr._eeGroups && spr._eeGroups.length)) {
          dynamic.push(i); continue;
        }
        const cell = Math.floor(x / 400);
        let thingo = thingos.get(cell);
        if (!thingo) thingos.set(cell, thingo = []);
        thingo.push(i);
      }
      index = {length:list.length, thingos, dynamic, first:NaN, last:NaN, order:[], result:[]};
      indexes.set(list,index);
    }
    if (index.first === first && index.last === last) return index.result;
    const order = index.order; order.length = 0;
    for (const i of index.dynamic) order.push(i);
    for (let cell = first; cell <= last; cell++) {
      const thingo = index.thingos.get(cell);
      if (thingo) for (const i of thingo) order.push(i);
    }
    order.sort((a,b)=>a-b);
    const result = index.result; result.length = 0;
    for (const i of order) result.push(list[i]);
    index.first = first; index.last = last;
    return result;
  }
  _cullEmitters(cameraX) {
    const emitters = this._cullableEmitters;
    if (!emitters || !emitters.length) return;
    const minX = cameraX - 400;
    const maxX = cameraX + screenWidth + 400;
    const prev = this._dashEmitterRange;
    const candidates = (!window.isEditor && prev && prev.list === emitters && prev.length === emitters.length) ? this._superCoolOptimizer(emitters, Math.min(minX, prev.minX), Math.max(maxX, prev.maxX)) : emitters;
    this._dashEmitterRange = {list:emitters, length:emitters.length, minX, maxX};
    for (let i = 0; i < candidates.length; i++) {
      const em = candidates[i];
      if (!em || !em.scene) continue;
      const x = em._eeWorldX ?? em.x;
      const toggledOff = em._eeToggledOffGroups && em._eeToggledOffGroups.size > 0;
      const wantActive = !toggledOff && x >= minX && x <= maxX;
      if (em.active !== wantActive) em.active = wantActive;
    }
  }
  _updateCoinParticleEmitters() {
    for (const sprite of this._coinSprites) {
      const emitter = sprite?._coinParticleEmitter;
      if (!emitter || emitter._coinObjectId !== sprite._eeObjectId || emitter._coinParticleStopped) continue;
      const targetContainer = sprite.parentContainer || this.topContainer;
      if (emitter.parentContainer !== targetContainer) {
        const coinIndex = targetContainer.list.indexOf(sprite);
        if (coinIndex >= 0) targetContainer.addAt(emitter, coinIndex);
        else targetContainer.add(emitter);
      }
      const emitterX = sprite.x;
      const emitterY = sprite.y + (sprite._coinParticleOffsetY || 0);
      const emitterAlpha = sprite.alpha ?? 1;
      const emitterVisible = !!sprite.visible && !sprite._coinPickupActive && emitterAlpha > 0.01;
      if (emitter.x !== emitterX || emitter.y !== emitterY) {
        emitter.setPosition(emitterX, emitterY);
      }
      if (emitter._coinLastAlpha !== emitterAlpha) {
        emitter.setAlpha(emitterAlpha);
        emitter._coinLastAlpha = emitterAlpha;
      }
      if (emitter._coinLastVisible !== emitterVisible) {
        emitter.setVisible(emitterVisible);
        emitter._coinLastVisible = emitterVisible;
      }
    }
  }
  updateVisibility(_0xa5f1e1) {
    if (window.isEditor) { this._dashVisualIndex = null; this._dashEmitterRange = null; }
    this.updateTriggerEditorVisuals();
    this._cullEmitters(_0xa5f1e1);
    this._updateCoinParticleEmitters();
    if (!window.enableLDM) this._dashLdmTargets = null;
    if (window.enableLDM) {
      try {
        if (this._endPortalEmitter && typeof this._endPortalEmitter.stop === 'function' && this._endPortalEmitter.emitting !== false) {
          this._endPortalEmitter.stop();
        }
      } catch (e) {}
      try {
        let targets = this._dashLdmTargets;
        if (!targets || window.isEditor) {
          targets = [];
          for (const sec of this._sections) {
            if (!Array.isArray(sec)) continue;
            for (const obj of sec) {
              if (obj && (typeof obj.stop === 'function' || Array.isArray(obj.emitters))) targets.push(obj);
            }
          }
          if (!window.isEditor) this._dashLdmTargets = targets;
        }
        for (const obj of targets) {
          if (!obj || obj.scene === null || obj.scene === undefined) continue;
          if (typeof obj.stop === 'function' && obj.emitting !== false) obj.stop();
          if (Array.isArray(obj.emitters)) for (const em of obj.emitters) {
            if (em && typeof em.stop === 'function' && em.emitting !== false) em.stop();
          }
        }
      } catch (e) {}
      try { if (this._glowSprites) for (const g of this._glowSprites) if (g.visible) g.setVisible(false); } catch(e) {}
    }
    if (this._flatNeedsSort) this._sortFlatContainers();
    const _0x1dce22 = this._sectionContainers.length - 1;
    if (_0x1dce22 < 0) {
      return;
    }
    let cd = Number(window.cullDistance);
    if (!Number.isFinite(cd)) cd = 3;
    cd = Math.max(0, Math.min(3, Math.floor(cd)));

    let _visL = _0xa5f1e1;
    let _visR = _0xa5f1e1 + screenWidth;
    const _camFx = this._camFx;
    if (_camFx && (_camFx.zoom < 0.999 || Math.abs(_camFx.rot || 0) > 0.001)) {
      const _z = _camFx.zoom > 0 ? _camFx.zoom : 1;
      const _sin = Math.abs(Math.sin(_camFx.rot || 0));
      const _cos = Math.abs(Math.cos(_camFx.rot || 0));
      let _grow = Math.max(0, (screenWidth / 2) * (1 / _z - 1));
      _grow += Math.max(0, (screenWidth * _cos + screenHeight * _sin - screenWidth) / 2);
      _grow += Math.max(0, (screenHeight * _cos + screenWidth * _sin - screenHeight) / 2);
      if (_grow > 0) {
        _visL -= _grow;
        _visR += _grow;
      }
    }

    let particleScale, sliderHeight;
    if (cd === 3) {
      particleScale = Math.max(0, Math.floor((_visL - 200) / 400));
      sliderHeight = Math.min(_0x1dce22, Math.floor((_visR + 200) / 400));
    } else if (cd === 0) {
      particleScale = _0x1dce22 + 1;
      sliderHeight = -1;
    } else {
      const margin = cd === 2 ? 100 : 0;
      particleScale = Math.max(0, Math.floor((_visL - margin) / 400));
      sliderHeight = Math.min(_0x1dce22, Math.floor((_visR + margin) / 400));
    }
    const _0x1800fc = this._visMinSec;
    const _0xc31046 = this._visMaxSec;
    if (_0x1800fc < 0) {
      for (let _0x47dbe1 = 0; _0x47dbe1 <= _0x1dce22; _0x47dbe1++) {
        this._setSectionVisible(_0x47dbe1, _0x47dbe1 >= particleScale && _0x47dbe1 <= sliderHeight);
      }
      this._visMinSec = particleScale;
      this._visMaxSec = sliderHeight;
      if (this._flatNeedsSort) this._sortFlatContainers();
      return;
    }
    if (particleScale !== _0x1800fc || sliderHeight !== _0xc31046) {
      if (particleScale > _0x1800fc) {
        for (let _0x7da5df = _0x1800fc; _0x7da5df <= Math.min(particleScale - 1, _0xc31046); _0x7da5df++) {
          this._setSectionVisible(_0x7da5df, false);
        }
      }
      if (sliderHeight < _0xc31046) {
        for (let _0x5b2d47 = Math.max(sliderHeight + 1, _0x1800fc); _0x5b2d47 <= _0xc31046; _0x5b2d47++) {
          this._setSectionVisible(_0x5b2d47, false);
        }
      }
      if (particleScale < _0x1800fc) {
        for (let _0x3caab6 = particleScale; _0x3caab6 <= Math.min(_0x1800fc - 1, sliderHeight); _0x3caab6++) {
          this._setSectionVisible(_0x3caab6, true);
        }
      }
      if (sliderHeight > _0xc31046) {
        for (let _0x347412 = Math.max(_0xc31046 + 1, particleScale); _0x347412 <= sliderHeight; _0x347412++) {
          this._setSectionVisible(_0x347412, true);
        }
      }
      this._visMinSec = particleScale;
      this._visMaxSec = sliderHeight;
      if (this._flatNeedsSort) this._sortFlatContainers();
    }
  }
  updateObjectDebugIds() {
    const activeTexts = this._debugIdTextByIndex;
    const destroyLabel = (index, text) => {
      const spriteList = this.objectSprites?.[index];
      if (Array.isArray(spriteList)) {
        const spriteIndex = spriteList.indexOf(text);
        if (spriteIndex !== -1) spriteList.splice(spriteIndex, 1);
        if (!spriteList.length) delete this.objectSprites[index];
      }
      text.destroy();
      activeTexts.delete(index);
    };
    if (!window.showObjectIds || window.enableLDM || !window.createObjectIds) {
      if (activeTexts.size) {
        for (const [index, text] of activeTexts) destroyLabel(index, text);
        this._debugIdTextsList = [];
      }
      this._debugIdLastCameraX = null;
      this._debugIdLastScreenWidth = null;
      return;
    }
    const cameraX = Number(this._cameraXRef?.value ?? this._cameraXRef?._v ?? this._scene?._cameraX ?? 0) || 0;
    if (this._debugIdLastCameraX !== null
      && Math.abs(cameraX - this._debugIdLastCameraX) < 100
      && this._debugIdLastScreenWidth === screenWidth) return;
    this._debugIdLastCameraX = cameraX;
    this._debugIdLastScreenWidth = screenWidth;
    const minX = cameraX - 200;
    const maxX = cameraX + screenWidth + 200;
    for (const [index, text] of activeTexts) {
      const entry = text._eeDebugIdEntry;
      if (!entry || entry.removed || entry.x < minX || entry.x > maxX) destroyLabel(index, text);
    }
    let low = 0, high = this._debugIdEntries.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (this._debugIdEntries[mid].x < minX) low = mid + 1;
      else high = mid;
    }
    const scene = this._scene;
    const worldContainer = this.container || this._container;
    if (!scene || !worldContainer) return;
    for (let i = low; i < this._debugIdEntries.length && this._debugIdEntries[i].x <= maxX; i++) {
      const entry = this._debugIdEntries[i];
      if (entry.removed || activeTexts.has(entry.index)) continue;
      const idText = scene.add.text(entry.x, entry.y, entry.id, {
        fontFamily: 'monospace',
        fontSize: '30px',
        fill: '#00ff00',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(999);
      idText._eeObjectId = entry.index;
      idText._eeDebugIdEntry = entry;
      worldContainer.add(idText);
      if (!this.objectSprites[entry.index]) this.objectSprites[entry.index] = [];
      this.objectSprites[entry.index].push(idText);
      activeTexts.set(entry.index, idText);
    }
    this._debugIdTextsList = [...activeTexts.values()];
  }
  getNearbySectionObjects(_0x2e85c7) {
    const _0x55d1b7 = Math.max(0, Math.floor(_0x2e85c7 / 400));
    const _0x31c345 = Math.max(0, _0x55d1b7 - 1);
    const _0x5f1907 = Math.min(this._collisionSections.length - 1, _0x55d1b7 + 1);
    const _0x28a7c0 = this._nearbyBuffer;
    _0x28a7c0.length = 0;
    for (let _0xe2cbfa = _0x31c345; _0xe2cbfa <= _0x5f1907; _0xe2cbfa++) {
      const _0x2171db = this._collisionSections[_0xe2cbfa];
      if (_0x2171db) {
        for (let _0x5cdca9 = 0; _0x5cdca9 < _0x2171db.length; _0x5cdca9++) {
          const col = _0x2171db[_0x5cdca9];
          if (col && !col.disabled && col.active !== false) {
            _0x28a7c0.push(col);
          }
        }
      }
    }
    return _0x28a7c0;
  }
  checkEnterEffectTriggers(_0x5d0838) {
    while (this._enterEffectTriggerIdx < this._enterEffectTriggers.length) {
      let _0x937c72 = this._enterEffectTriggers[this._enterEffectTriggerIdx];
      if (!(_0x937c72.x <= _0x5d0838)) {
        break;
      }
      if (!_0x937c72.spawnTriggered) {
        this._activeEnterEffect = _0x937c72.effect;
        this._activeExitEffect = _0x937c72.effect;
      }
      this._enterEffectTriggerIdx++;
    }
  }
  _getGroupRotationState(targetGroup) {
    this._groupRotations ||= {};
    let state = this._groupRotations[targetGroup];
    if (!state || !Array.isArray(state.steps)) {
      state = { steps: [] };
      this._groupRotations[targetGroup] = state;
    }
    return state;
  }

  _getMoveTriggerPlayerPosition() {
    const scene = this._scene || {};
    const playerX = Number(scene._playerWorldX ?? this._cameraXRef?._v ?? 0) || 0;
    const playerY = Number(scene._state?.y ?? 0) || 0;
    const cameraX = Number(this._cameraXRef?.value ?? this._cameraXRef?._v ?? scene._cameraX ?? 0) || 0;
    const cameraY = Number(scene._cameraY ?? 0) || 0;
    return { x: playerX, y: playerY, playerX, playerY, cameraX, cameraY };
  }


  _dedupeGroupList(cacheKey, list) {
    if (!list || !list.length) return null;
    const cache = this[cacheKey] || (this[cacheKey] = new WeakMap());
    let entry = cache.get(list);
    if (!entry || entry.len !== list.length) {
      entry = { len: list.length, items: [...new Set(list)].filter(Boolean) };
      cache.set(list, entry);
    }
    return entry.items;
  }

  _getUniqueGroupSprites(groupId) {
    const sprites = this._dedupeGroupList("_groupSpriteDedupe", this._groupSprites?.[groupId]);
    if (!sprites) return [];
    return sprites.filter(spr => spr.active);
  }

  _getAllGroupSprites(groupId) {
    const sprites = this._dedupeGroupList("_groupSpriteDedupe", this._groupSprites?.[groupId]);
    return sprites ? sprites.slice() : [];
  }

  _getUniqueGroupColliders(groupId) {
    const colliders = this._dedupeGroupList("_groupColliderDedupe", this._groupColliders?.[groupId]);
    return colliders ? colliders.slice() : [];
  }

  _getObjectGroupIds(obj) {
    const groups = obj?._eeGroups;
    if (!Array.isArray(groups) || !groups.length) return [];
    if (obj._eeGroupIdsSrc === groups && obj._eeGroupIdsLen === groups.length) return obj._eeGroupIds;
    const ids = [...new Set(groups.map(gid => parseInt(gid, 10)).filter(gid => Number.isFinite(gid) && gid > 0))];
    obj._eeGroupIdsSrc = groups;
    obj._eeGroupIdsLen = groups.length;
    obj._eeGroupIds = ids;
    return ids;
  }

  _getDirtyGroupSet() {
    if (this._deferGroupTransforms) return this._pendingTransformGroups || (this._pendingTransformGroups = new Set());
    const scratch = this._dirtyGroupScratch || (this._dirtyGroupScratch = new Set());
    scratch.clear();
    return scratch;
  }

  beginGroupTransformBatch() {
    this._deferGroupTransforms = true;
    if (this._pendingTransformGroups) this._pendingTransformGroups.clear();
  }

  flushGroupTransformBatch() {
    this._deferGroupTransforms = false;
    const pending = this._pendingTransformGroups;
    if (!pending || !pending.size) return;
    this._applyGroupTransforms(pending);
    pending.clear();
  }

  _applyGroupTransforms(groupIds) {
    if (this._deferGroupTransforms && groupIds === this._pendingTransformGroups) return;
    if (!groupIds.size) return;
    if (!this._comboTable || this._comboBuiltVersion !== this._groupLayoutVersion) this._rebuildGroupCombos();
    const byGroup = this._comboTable.byGroup;
    const touched = this._comboTouchScratch || (this._comboTouchScratch = new Set());
    touched.clear();
    for (const gid of groupIds) {
      const linked = byGroup.get(gid);
      if (!linked) continue;
      for (let i = 0; i < linked.length; i++) touched.add(linked[i]);
    }
    if (!touched.size) return;
    const centerCache = this._groupCenterScratch || (this._groupCenterScratch = new Map());
    centerCache.clear();
    this._groupCenterCache = centerCache;
    try {
      for (const combo of touched) {
        this._refreshComboState(combo);
        if (combo.sprites.length) this._moveComboSprites(combo);
        if (combo.colliders.length) this._moveComboColliders(combo);
      }
    } finally {
      this._groupCenterCache = null;
      touched.clear();
    }
  }

  _rebuildGroupCombos() {
    const combos = [];
    const byKey = new Map();
    const links = new Map();
    const spriteOwner = new Map();
    const colliderOwner = new Map();
    const comboFor = (obj) => {
      const ids = this._getObjectGroupIds(obj);
      const key = ids.join(",");
      let combo = byKey.get(key);
      if (!combo) {
        combo = { ids, sprites: [], colliders: [], steps: [], mx: 0, my: 0, spin: false, rotAdd: 0, rotAddDeg: 0 };
        byKey.set(key, combo);
        combos.push(combo);
      }
      return combo;
    };
    const link = (gid, combo) => {
      let set = links.get(gid);
      if (!set) {
        set = new Set();
        links.set(gid, set);
      }
      set.add(combo);
    };
    for (const key in this._groupSprites) {
      const gid = Number(key);
      const list = this._dedupeGroupList("_groupSpriteDedupe", this._groupSprites[key]);
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const spr = list[i];
        let combo = spriteOwner.get(spr);
        if (!combo) {
          combo = comboFor(spr);
          spriteOwner.set(spr, combo);
          combo.sprites.push(spr);
        }
        link(gid, combo);
      }
    }
    for (const key in this._groupColliders) {
      const gid = Number(key);
      const list = this._dedupeGroupList("_groupColliderDedupe", this._groupColliders[key]);
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const col = list[i];
        let combo = colliderOwner.get(col);
        if (!combo) {
          combo = comboFor(col);
          colliderOwner.set(col, combo);
          combo.colliders.push(col);
        }
        link(gid, combo);
      }
    }
    const byGroup = new Map();
    for (const [gid, set] of links) byGroup.set(gid, [...set]);
    this._comboTable = { combos, byGroup };
    this._comboBuiltVersion = this._groupLayoutVersion;
  }

  _refreshComboState(combo) {
    const ids = combo.ids;
    const offsets = this._groupOffsets;
    const rotations = this._groupRotations;
    const steps = combo.steps;
    steps.length = 0;
    let mx = 0;
    let my = 0;
    let rotAdd = 0;
    let rotAddDeg = 0;
    let spin = false;
    for (let i = 0; i < ids.length; i++) {
      const gid = ids[i];
      const off = offsets ? offsets[gid] : null;
      if (off) {
        mx += Number(off.x) || 0;
        my += Number(off.y) || 0;
      }
    }
    for (let i = 0; i < ids.length; i++) {
      const gid = ids[i];
      const rot = rotations ? rotations[gid] : null;
      if (!rot || !Array.isArray(rot.steps)) continue;
      for (let s = 0; s < rot.steps.length; s++) {
        const step = rot.steps[s];
        const rad = Number(step && step.rad) || 0;
        if (!rad) continue;
        const centerGroupId = step.centerGroupId || 0;
        const lockRotation = !!step.lockRotation;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        if (centerGroupId > 0) {
          const center = this._getGroupCenter(centerGroupId);
          if (center) {
            spin = true;
            if (!lockRotation) {
              rotAdd += rad;
              rotAddDeg += rad * 180 / Math.PI;
            }
            steps.push(center.cx, center.cy, rad, cos, sin, 1);
            continue;
          }
        }
        if (!lockRotation) {
          spin = true;
          rotAdd += rad;
          rotAddDeg += rad * 180 / Math.PI;
          steps.push(0, 0, rad, cos, sin, 0);
        }
      }
    }
    combo.mx = mx;
    combo.my = my;
    combo.spin = spin;
    combo.rotAdd = rotAdd;
    combo.rotAddDeg = rotAddDeg;
  }

  _moveComboSprites(combo) {
    const list = combo.sprites;
    const steps = combo.steps;
    const stepEnd = steps.length;
    const spin = combo.spin;
    const rotAdd = combo.rotAdd;
    const cosD = spin ? Math.cos(rotAdd) : 1;
    const sinD = spin ? Math.sin(rotAdd) : 0;
    const mx = combo.mx;
    const my = combo.my;
    const scales = this._groupScales;
    let hasScale = false, scaleX = 1, scaleY = 1, objScaleX = 1, objScaleY = 1, scaleCenterGroup = 0;
    if (scales) {
      const comboIds = combo.ids;
      for (let i = 0; i < comboIds.length; i++) {
        const sc = scales[comboIds[i]];
        if (!sc) continue;
        hasScale = true;
        const sx = Number(sc.x) || 1;
        const sy = Number(sc.y) || 1;
        scaleX *= sx;
        scaleY *= sy;
        if (!sc.onlyMove) {
          objScaleX *= sx;
          objScaleY *= sy;
        }
        if (!scaleCenterGroup && sc.centerGroup) scaleCenterGroup = sc.centerGroup;
      }
    }
    for (let i = 0; i < list.length; i++) {
      const spr = list[i];
      if (!spr || !spr.active) continue;
      const startX = spr._eeInitialWorldX !== undefined ? spr._eeInitialWorldX : (spr._origWorldX ?? spr.x);
      const startY = spr._eeInitialBaseY !== undefined ? spr._eeInitialBaseY : (spr._origBaseY ?? spr.y);
      let finalX = startX + mx + (spr._eeAreaMoveX || 0);
      let finalY = startY + my + (spr._eeAreaMoveY || 0);
      for (let k = 0; k < stepEnd; k += 6) {
        let px;
        let py;
        if (steps[k + 5] === 0) {
          const anchor = this._getObjectAnchorForSprite(spr);
          px = (anchor ? anchor.x : startX) + mx;
          py = (anchor ? anchor.y : startY) + my;
        } else {
          px = steps[k];
          py = steps[k + 1];
        }
        const dx = finalX - px;
        const dy = finalY - py;
        finalX = px + dx * steps[k + 3] - dy * steps[k + 4];
        finalY = py + dx * steps[k + 4] + dy * steps[k + 3];
      }
      if (hasScale) {
        if (spr._eeBaseScaleX === undefined) spr._eeBaseScaleX = spr.scaleX;
        if (spr._eeBaseScaleY === undefined) spr._eeBaseScaleY = spr.scaleY;
        if (scaleCenterGroup > 0 && (scaleX !== 1 || scaleY !== 1)) {
          const center = this._getGroupCenter(scaleCenterGroup);
          if (center) {
            finalX = center.cx + (finalX - center.cx) * scaleX;
            finalY = center.cy + (finalY - center.cy) * scaleY;
          }
        }
        if (objScaleX !== 1 || objScaleY !== 1) {
          spr.scaleX = spr._eeBaseScaleX * objScaleX;
          spr.scaleY = spr._eeBaseScaleY * objScaleY;
        }
      }
      if (!spr._beastManaged) {
        let visX = spr._eeVisOffX || 0;
        let visY = spr._eeVisOffY || 0;
        if (spin && (visX || visY)) {
          const rvx = visX * cosD - visY * sinD;
          visY = visX * sinD + visY * cosD;
          visX = rvx;
        }
        spr.x = finalX + visX;
        spr.y = finalY + visY;
        const areaRot = spr._eeAreaRot || 0;
        if (spin) spr.rotation = (spr._eeInitialRotationRad !== undefined ? spr._eeInitialRotationRad : 0) + rotAdd + areaRot;
        else if (areaRot || spr._eeAreaRotApplied) spr.rotation = (spr._eeInitialRotationRad !== undefined ? spr._eeInitialRotationRad : 0) + areaRot;
        spr._eeAreaRotApplied = !!areaRot;
      }
      spr._eeWorldX = finalX;
      spr._eeBaseY = finalY;
      if (spr._eeSectionIndex !== this._getSectionIndexForWorldX(finalX)) this._refreshSpriteSection(spr);
      if (spr._coinWorldX !== undefined) spr._coinWorldX = spr.x / 2;
      if (spr._coinWorldY !== undefined) spr._coinWorldY = (460 - spr.y) / 2;
    }
  }

  _moveComboColliders(combo) {
    const list = combo.colliders;
    const steps = combo.steps;
    const stepEnd = steps.length;
    const spin = combo.spin;
    const mx = combo.mx;
    const my = combo.my;
    const flipped = this._comboColliderSteps || (this._comboColliderSteps = []);
    flipped.length = 0;
    for (let k = 0; k < stepEnd; k += 6) {
      const external = steps[k + 5] !== 0;
      flipped.push(
        external ? steps[k] : 0,
        external ? this._screenYToCollisionY(steps[k + 1]) : 0,
        steps[k + 2],
        steps[k + 3],
        -steps[k + 4],
        external ? 1 : 0
      );
    }
    const flippedEnd = flipped.length;
    for (let i = 0; i < list.length; i++) {
      const col = list[i];
      if (!col) continue;
      const startX = col._eeInitialBaseX !== undefined ? col._eeInitialBaseX : (col._origBaseX ?? col.x);
      const startY = col._eeInitialBaseY !== undefined ? col._eeInitialBaseY : (col._origBaseY ?? col.y);
      let finalX = startX + mx + (col._eeAreaMoveX || 0);
      let finalY = startY - my - (col._eeAreaMoveY || 0);
      for (let k = 0; k < flippedEnd; k += 6) {
        let px;
        let py;
        if (flipped[k + 5]) {
          px = flipped[k];
          py = flipped[k + 1];
        } else {
          const anchor = this._getObjectAnchorForId(col._eeObjectId);
          px = anchor ? anchor.x + mx : startX;
          py = anchor ? this._screenYToCollisionY(anchor.y) - my : startY;
        }
        const dx = finalX - px;
        const dy = finalY - py;
        finalX = px + dx * flipped[k + 3] - dy * flipped[k + 4];
        finalY = py + dx * flipped[k + 4] + dy * flipped[k + 3];
      }
      col.x = finalX;
      col.y = finalY;
      col._baseX = finalX;
      col._baseY = finalY;
      const colAreaRot = col._eeAreaRot || 0;
      if (spin || colAreaRot || col._eeAreaRotApplied) {
        const rotDeg = (col._eeInitialRotationDegrees !== undefined ? col._eeInitialRotationDegrees : 0) + (spin ? combo.rotAddDeg : 0) + (colAreaRot * 180 / Math.PI);
        col.rotationDegrees = rotDeg;
        col._baseRotationDegrees = rotDeg;
        if (col._origRotationDegrees !== undefined) col._origRotationDegrees = rotDeg;
      }
      col._eeAreaRotApplied = !!colAreaRot;
      if (col._eeCollisionSectionIndex !== Math.max(0, Math.floor(finalX / 400))) this._refreshCollisionSection(col);
    }
  }

  _queueColorForSpriteMove(prevSection, nextSection, sprite) {
    const appliedLow = this._colorAppliedMin;
    const appliedHigh = this._colorAppliedMax;
    if (!(appliedLow >= 0) || !(this._visMinSec >= 0) || !this._visibleColorByChannel || !this._colorIndexStamp) {
      this._colorDirty = true;
      return;
    }
    const nowShown = nextSection >= this._visMinSec && nextSection <= this._visMaxSec;
    const wasListed = prevSection >= appliedLow && prevSection <= appliedHigh;
    if (!nowShown || wasListed) return;
    const queue = this._colorEnterQueue || (this._colorEnterQueue = []);
    if (queue.length > 4000) {
      queue.length = 0;
      this._colorDirty = true;
      return;
    }
    queue.push(sprite);
  }

  _getCombinedGroupOffset(obj, out = null) {
    const result = out || { x: 0, y: 0 };
    result.x = 0;
    result.y = 0;
    const ids = this._getObjectGroupIds(obj);
    const offsets = this._groupOffsets;
    if (!offsets) return result;
    for (let i = 0; i < ids.length; i++) {
      const off = offsets[ids[i]];
      if (!off) continue;
      result.x += Number(off.x) || 0;
      result.y += Number(off.y) || 0;
    }
    return result;
  }

  _getObjectAnchorForId(objectId) {
    if (objectId === undefined || objectId === null) return null;
    const list = this.objectSprites ? this.objectSprites[objectId] : null;
    if (!Array.isArray(list) || !list.length) return null;
    let main = null;
    for (let i = 0; i < list.length; i++) {
      const spr = list[i];
      if (spr && spr._eeIsMainObjectSprite && spr._eeInitialWorldX !== undefined) { main = spr; break; }
    }
    if (!main) {
      for (let i = 0; i < list.length; i++) {
        const spr = list[i];
        if (spr && !spr._eeIsGlowSprite && spr._eeIsChildSprite !== true && spr._eeInitialWorldX !== undefined) { main = spr; break; }
      }
    }
    if (!main) {
      for (let i = 0; i < list.length; i++) {
        const spr = list[i];
        if (spr && spr._eeInitialWorldX !== undefined) { main = spr; break; }
      }
    }
    if (!main) return null;
    return { x: main._eeInitialWorldX, y: main._eeInitialBaseY };
  }
  _getObjectAnchorForSprite(spr) {
    if (!spr) return null;
    if (spr._eeOwnAnchorX !== undefined) return { x: spr._eeOwnAnchorX, y: spr._eeOwnAnchorY };
    const anchor = this._getObjectAnchorForId(spr._eeObjectId)
      || (spr._eeInitialWorldX !== undefined ? { x: spr._eeInitialWorldX, y: spr._eeInitialBaseY } : null);
    if (anchor) {
      spr._eeOwnAnchorX = anchor.x;
      spr._eeOwnAnchorY = anchor.y;
    }
    return anchor;
  }
  _getGroupCenter(groupId) {
    const cache = this._groupCenterCache;
    if (cache && cache.has(groupId)) return cache.get(groupId);
    const sprites = this._dedupeGroupList("_groupSpriteDedupe", this._groupSprites?.[groupId]) || [];
    let singleSprite = null;
    let singleObjectId;
    let hasObject = false;
    for (let i = 0; i < sprites.length; i++) {
      const cs = sprites[i];
      if (!cs || !cs.active) continue;
      const oid = cs._eeObjectId !== undefined && cs._eeObjectId !== null ? cs._eeObjectId : cs;
      if (!hasObject) {
        hasObject = true;
        singleObjectId = oid;
        singleSprite = cs;
      } else if (oid !== singleObjectId) {
        if (cache) cache.set(groupId, null);
        return null;
      }
    }
    if (!hasObject) {
      if (cache) cache.set(groupId, null);
      return null;
    }
    const anchor = this._getObjectAnchorForSprite(singleSprite);
    if (!anchor) {
      if (cache) cache.set(groupId, null);
      return null;
    }
    const off = this._getCombinedGroupOffset(singleSprite, this._groupOffsetScratch || (this._groupOffsetScratch = { x: 0, y: 0 }));
    const center = { cx: anchor.x + off.x, cy: anchor.y + off.y };
    if (cache) cache.set(groupId, center);
    return center;
  }

  _applyGroupedSpriteTransform(spr) {
    if (!spr || !spr.active) return;
    const initialX = spr._eeInitialWorldX !== undefined ? spr._eeInitialWorldX : (spr._origWorldX ?? spr.x);
    const initialY = spr._eeInitialBaseY !== undefined ? spr._eeInitialBaseY : (spr._origBaseY ?? spr.y);
    const ids = this._getObjectGroupIds(spr);
    const offsets = this._groupOffsets;
    let moveX = 0, moveY = 0;
    if (offsets) {
      for (let i = 0; i < ids.length; i++) {
        const off = offsets[ids[i]];
        if (!off) continue;
        moveX += Number(off.x) || 0;
        moveY += Number(off.y) || 0;
      }
    }
    let finalX = initialX + moveX;
    let finalY = initialY + moveY;
    let hasRotation = false;
    let finalRot = spr._eeInitialRotationRad !== undefined ? spr._eeInitialRotationRad : 0;
    const rotations = this._groupRotations;
    for (let i = 0; rotations && i < ids.length; i++) {
      const gid = ids[i];
      const rotData = rotations[gid];
      if (!rotData || !Array.isArray(rotData.steps)) continue;
      for (let s = 0; s < rotData.steps.length; s++) {
        const step = rotData.steps[s];
        const rad = Number(step && step.rad) || 0;
        if (!rad) continue;
        const centerGroupId = step.centerGroupId || 0;
        const lockRotation = !!step.lockRotation;
        const cosR = Math.cos(rad);
        const sinR = Math.sin(rad);
        let cx = 0;
        let cy = 0;
        let external = false;
        if (centerGroupId > 0) {
          const center = this._getGroupCenter(centerGroupId);
          if (center) {
            cx = center.cx;
            cy = center.cy;
            external = true;
          }
        }
        if (external) {
          hasRotation = true;
          if (!lockRotation) finalRot += rad;
          const dx = finalX - cx;
          const dy = finalY - cy;
          finalX = cx + dx * cosR - dy * sinR;
          finalY = cy + dx * sinR + dy * cosR;
        } else if (!lockRotation) {
          hasRotation = true;
          finalRot += rad;
          const anchor = this._getObjectAnchorForSprite(spr);
          const px = (anchor ? anchor.x : initialX) + moveX;
          const py = (anchor ? anchor.y : initialY) + moveY;
          const dx = finalX - px;
          const dy = finalY - py;
          finalX = px + dx * cosR - dy * sinR;
          finalY = py + dx * sinR + dy * cosR;
        }
      }
    }
    const scales = this._groupScales;
    if (scales) {
      let hasScale = false;
      let scaleX = 1, scaleY = 1, objScaleX = 1, objScaleY = 1;
      let scaleCenterGroup = 0;
      for (let i = 0; i < ids.length; i++) {
        const sc = scales[ids[i]];
        if (!sc) continue;
        hasScale = true;
        const sx = Number(sc.x) || 1;
        const sy = Number(sc.y) || 1;
        scaleX *= sx;
        scaleY *= sy;
        if (!sc.onlyMove) {
          objScaleX *= sx;
          objScaleY *= sy;
        }
        if (!scaleCenterGroup && sc.centerGroup) scaleCenterGroup = sc.centerGroup;
      }
      if (hasScale) {
        if (spr._eeBaseScaleX === undefined) spr._eeBaseScaleX = spr.scaleX;
        if (spr._eeBaseScaleY === undefined) spr._eeBaseScaleY = spr.scaleY;
        if (scaleCenterGroup > 0 && (scaleX !== 1 || scaleY !== 1)) {
          const center = this._getGroupCenter(scaleCenterGroup);
          if (center) {
            finalX = center.cx + (finalX - center.cx) * scaleX;
            finalY = center.cy + (finalY - center.cy) * scaleY;
          }
        }
        if (objScaleX !== 1 || objScaleY !== 1) {
          spr.scaleX = spr._eeBaseScaleX * objScaleX;
          spr.scaleY = spr._eeBaseScaleY * objScaleY;
        }
      }
    }
    if (!spr._beastManaged) {
      let visX = spr._eeVisOffX || 0;
      let visY = spr._eeVisOffY || 0;
      if (hasRotation && (visX || visY)) {
        const dRot = finalRot - (spr._eeInitialRotationRad !== undefined ? spr._eeInitialRotationRad : 0);
        const cosD = Math.cos(dRot);
        const sinD = Math.sin(dRot);
        const rvx = visX * cosD - visY * sinD;
        visY = visX * sinD + visY * cosD;
        visX = rvx;
      }
      spr.x = finalX + visX;
      spr.y = finalY + visY;
      if (hasRotation) spr.rotation = finalRot;
    }
    spr._eeWorldX = finalX;
    spr._eeBaseY = finalY;
    if (spr._eeSectionIndex !== this._getSectionIndexForWorldX(finalX)) this._refreshSpriteSection(spr);
    if (spr._coinWorldX !== undefined) spr._coinWorldX = spr.x / 2;
    if (spr._coinWorldY !== undefined) spr._coinWorldY = (460 - spr.y) / 2;
  }

  _applyGroupedColliderTransform(col) {
    if (!col) return;
    const initialX = col._eeInitialBaseX !== undefined ? col._eeInitialBaseX : (col._origBaseX ?? col.x);
    const initialY = col._eeInitialBaseY !== undefined ? col._eeInitialBaseY : (col._origBaseY ?? col.y);
    const initialRotDeg = col._eeInitialRotationDegrees !== undefined ? col._eeInitialRotationDegrees : 0;
    const ids = this._getObjectGroupIds(col);
    const offsets = this._groupOffsets;
    let moveX = 0, moveY = 0;
    if (offsets) {
      for (let i = 0; i < ids.length; i++) {
        const off = offsets[ids[i]];
        if (!off) continue;
        moveX += Number(off.x) || 0;
        moveY += Number(off.y) || 0;
      }
    }
    let finalX = initialX + moveX;
    let finalY = initialY - moveY;
    let hasRotation = false;
    let finalRotDeg = initialRotDeg;
    const rotations = this._groupRotations;
    for (let i = 0; rotations && i < ids.length; i++) {
      const gid = ids[i];
      const rotData = rotations[gid];
      if (!rotData || !Array.isArray(rotData.steps)) continue;
      for (let s = 0; s < rotData.steps.length; s++) {
        const step = rotData.steps[s];
        const rad = Number(step && step.rad) || 0;
        if (!rad) continue;
        const centerGroupId = step.centerGroupId || 0;
        const lockRotation = !!step.lockRotation;
        let cx = 0;
        let cy = 0;
        let external = false;
        if (centerGroupId > 0) {
          const center = this._getGroupCenter(centerGroupId);
          if (center) {
            cx = center.cx;
            cy = this._screenYToCollisionY(center.cy);
            external = true;
          }
        }
        if (external) {
          hasRotation = true;
          if (!lockRotation) finalRotDeg += rad * 180 / Math.PI;
          const collisionDelta = -rad;
          const cosR = Math.cos(collisionDelta);
          const sinR = Math.sin(collisionDelta);
          const dx = finalX - cx;
          const dy = finalY - cy;
          finalX = cx + dx * cosR - dy * sinR;
          finalY = cy + dx * sinR + dy * cosR;
        } else if (!lockRotation) {
          hasRotation = true;
          finalRotDeg += rad * 180 / Math.PI;
          const anchor = this._getObjectAnchorForId(col._eeObjectId);
          const px = anchor ? anchor.x + moveX : initialX;
          const py = anchor ? this._screenYToCollisionY(anchor.y) - moveY : initialY;
          const collisionDelta = -rad;
          const cosR = Math.cos(collisionDelta);
          const sinR = Math.sin(collisionDelta);
          const dx = finalX - px;
          const dy = finalY - py;
          finalX = px + dx * cosR - dy * sinR;
          finalY = py + dx * sinR + dy * cosR;
        }
      }
    }
    col.x = finalX;
    col.y = finalY;
    col._baseX = finalX;
    col._baseY = finalY;
    if (hasRotation) {
      col.rotationDegrees = finalRotDeg;
      col._baseRotationDegrees = finalRotDeg;
      if (col._origRotationDegrees !== undefined) col._origRotationDegrees = finalRotDeg;
    }
    if (col._eeCollisionSectionIndex !== Math.max(0, Math.floor(finalX / 400))) this._refreshCollisionSection(col);
  }

  _ensureSpriteMoveBase(spr) {
    if (!spr) return;
    if (spr._eeMoveBaseWorldX === undefined) {
      spr._eeMoveBaseWorldX = Number.isFinite(Number(spr._origWorldX)) ? Number(spr._origWorldX) : (Number.isFinite(Number(spr._eeInitialWorldX)) ? Number(spr._eeInitialWorldX) : Number(spr.x) || 0);
    }
    if (spr._eeMoveBaseBaseY === undefined) {
      spr._eeMoveBaseBaseY = Number.isFinite(Number(spr._origBaseY)) ? Number(spr._origBaseY) : (Number.isFinite(Number(spr._eeInitialBaseY)) ? Number(spr._eeInitialBaseY) : Number(spr.y) || 0);
    }
    spr._origWorldX = spr._eeMoveBaseWorldX;
    spr._origBaseY = spr._eeMoveBaseBaseY;
  }

  _applyGroupedSpriteMoveOffset(spr) {
    this._applyGroupedSpriteTransform(spr);
  }

  _syncSpriteMoveBaseFromCurrent(spr) {}

  _ensureColliderMoveBase(col) {
    if (!col) return;
    if (col._eeMoveBaseX === undefined) {
      col._eeMoveBaseX = Number.isFinite(Number(col._origBaseX)) ? Number(col._origBaseX) : (Number.isFinite(Number(col._eeInitialBaseX)) ? Number(col._eeInitialBaseX) : Number(col.x) || 0);
    }
    if (col._eeMoveBaseY === undefined) {
      col._eeMoveBaseY = Number.isFinite(Number(col._origBaseY)) ? Number(col._origBaseY) : (Number.isFinite(Number(col._eeInitialBaseY)) ? Number(col._eeInitialBaseY) : Number(col.y) || 0);
    }
    col._origBaseX = col._eeMoveBaseX;
    col._origBaseY = col._eeMoveBaseY;
  }

  _applyGroupedColliderMoveOffset(col) {
    this._applyGroupedColliderTransform(col);
  }

  _syncColliderMoveBaseFromCurrent(col) {}

  _startMoveTriggerTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (triggerIsInfinite(trig.duration) && this._activeMoveTweens.some(anim => anim && anim.trig === trig)) return;
    const pos = this._getMoveTriggerPlayerPosition();
    this._activeMoveTweens.push({
      trig,
      elapsed: 0,
      prevProgress: 0,
      prevPlayerX: pos.playerX,
      prevPlayerY: pos.playerY,
      prevCameraX: pos.cameraX,
      prevCameraY: pos.cameraY,
    });
    if (!this._groupOffsets[trig.targetGroup]) {
      this._groupOffsets[trig.targetGroup] = { x: 0, y: 0 };
    }
  }

  checkMoveTriggers(playerX) {
    while (this._moveTriggerIdx < this._moveTriggers.length) {
      const trig = this._moveTriggers[this._moveTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startMoveTriggerTween(trig);
      this._moveTriggerIdx++;
    }
  }

  checkTouchMoveTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchMoveTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._moveTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchMoveTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchMoveTriggerActivated.add(uid);
        this._startMoveTriggerTween(trig);
      }
    }
  }

  stepMoveTriggers(dt) {
    const dirtyGroups = this._getDirtyGroupSet();
    let i = 0;
    while (i < this._activeMoveTweens.length) {
      const anim = this._activeMoveTweens[i];
      const { trig } = anim;
      const infinite = triggerIsInfinite(trig.duration);

      anim.elapsed += dt;
      const progress = triggerProgress(trig.duration, anim.elapsed);
      const prevProgress = anim.prevProgress;

      const curSample = triggerSample(trig.easingType, trig.easingRate, trig.duration, progress);
      const prevSample = triggerSample(trig.easingType, trig.easingRate, trig.duration, prevProgress);
      const amount = curSample - prevSample;

      anim.prevProgress = progress;

      const followPos = (trig.lockX || trig.lockY || trig.lockCameraX || trig.lockCameraY) ? this._getMoveTriggerPlayerPosition() : null;
      const deltaX = trig.lockX
        ? (followPos.playerX - anim.prevPlayerX)
        : (trig.lockCameraX ? (followPos.cameraX - anim.prevCameraX) : (trig.offsetX * amount));
      const deltaY = trig.lockY
        ? -(followPos.playerY - anim.prevPlayerY)
        : (trig.lockCameraY ? -(followPos.cameraY - anim.prevCameraY) : -(trig.offsetY * amount));
      if (followPos) {
        anim.prevPlayerX = followPos.playerX;
        anim.prevPlayerY = followPos.playerY;
        anim.prevCameraX = followPos.cameraX;
        anim.prevCameraY = followPos.cameraY;
      }

      if (!this._groupOffsets[trig.targetGroup]) {
        this._groupOffsets[trig.targetGroup] = { x: 0, y: 0 };
      }
      const off = this._groupOffsets[trig.targetGroup];
      off.x += deltaX;
      off.y += deltaY;
      dirtyGroups.add(trig.targetGroup);

      if (!infinite && progress >= 1) {
        this._activeMoveTweens.splice(i, 1);
      } else {
        i++;
      }
    }
    this._applyGroupTransforms(dirtyGroups);
  }

  resetMoveTriggers() {
    this._moveTriggerIdx = 0;
    this._activeMoveTweens = [];
    this._touchMoveTriggerActivated = new Set();
    this._groupOffsets = {};
    this._groupRotations = {};

    const seenSprites = new Set();
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid]) {
        if (!spr || seenSprites.has(spr)) continue;
        seenSprites.add(spr);
        const baseX = spr._eeInitialWorldX !== undefined ? spr._eeInitialWorldX : (spr._origWorldX ?? spr.x);
        const baseY = spr._eeInitialBaseY !== undefined ? spr._eeInitialBaseY : (spr._origBaseY ?? spr.y);
        spr._eeMoveBaseWorldX = baseX;
        spr._eeMoveBaseBaseY = baseY;
        spr._origWorldX = baseX;
        spr._origBaseY = baseY;
        spr.x = baseX + (spr._eeVisOffX || 0);
        spr.y = baseY + (spr._eeVisOffY || 0);
        spr._eeWorldX = baseX;
        spr._eeBaseY = baseY;
        this._refreshSpriteSection(spr);
      }
    }

    const seenColliders = new Set();
    for (const gid in this._groupColliders) {
      for (const col of this._groupColliders[gid]) {
        if (!col || seenColliders.has(col)) continue;
        seenColliders.add(col);
        const baseX = col._eeInitialBaseX !== undefined ? col._eeInitialBaseX : (col._origBaseX ?? col.x);
        const baseY = col._eeInitialBaseY !== undefined ? col._eeInitialBaseY : (col._origBaseY ?? col.y);
        col._eeMoveBaseX = baseX;
        col._eeMoveBaseY = baseY;
        col._origBaseX = baseX;
        col._origBaseY = baseY;
        col.x = baseX;
        col.y = baseY;
        col._baseX = baseX;
        col._baseY = baseY;
        this._refreshCollisionSection(col);
      }
    }
  }

  _spawnCounterLabel(levelObj, objectDef, linkedObjectId) {
    const scene = this._scene;
    if (!scene || !levelObj) return null;
    const worldX = levelObj.x * 2;
    const baseY = b(levelObj.y * 2);
    const raw = levelObj._raw || {};
    const itemId = parseInt(raw[80] ?? raw["80"] ?? 0, 10) || 0;
    const textScale = parseFloat(raw[32] ?? raw["32"] ?? 1) || 1;
    const size = Math.max(18, Math.round(40 * textScale));
    let label = null;
    if (scene.cache?.bitmapFont?.has && scene.cache.bitmapFont.has("bigFont")) {
      label = scene.add.bitmapText(worldX, baseY, "bigFont", "0", size).setOrigin(0.5);
    } else {
      label = scene.add.text(worldX, baseY, "0", {
        fontFamily: "Pusab, Arial, sans-serif",
        fontSize: `${size}px`,
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 4
      }).setOrigin(0.5);
    }
    label.setDepth(9.5);
    label._eeLayer = 1;
    label._eeWorldX = worldX;
    label._eeBaseY = baseY;
    label._eeZDepth = 9.5;
    label._eeOrigAlpha = 1;
    label._eeTextObject = true;
    label._eeCounterLabel = true;
    const colorChannel = parseInt(raw[21] ?? raw["21"] ?? 0, 10) || 0;
    this._counterLabels.push({ sprite: label, itemId, colorChannel, text: "0" });
    this._addToSection(label);
    if (Number.isInteger(linkedObjectId)) {
      if (!this.objectSprites[linkedObjectId]) this.objectSprites[linkedObjectId] = [];
      this.objectSprites[linkedObjectId].push(label);
    }
    this._updateCounterLabels();
    return label;
  }

  _updateCounterLabels() {
    if (!this._counterLabels || !this._counterLabels.length) return;
    const cm = this._scene && this._scene._colorManager;
    for (const entry of this._counterLabels) {
      const spr = entry.sprite;
      if (!spr || !spr.active) continue;
      const value = this._itemCounts[entry.itemId] || 0;
      const text = String(value);
      if (entry.text !== text) {
        entry.text = text;
        if (typeof spr.setText === "function") spr.setText(text);
      }
      if (entry.colorChannel && cm && typeof cm.getHex === "function" && typeof spr.setTint === "function") {
        const hex = cm.getHex(entry.colorChannel);
        if (spr.tintTopLeft !== hex) spr.setTint(hex);
      }
    }
  }

  _persistentItemKey(itemId) {
    return "ttg_persistItem_" + (window.currentlevel?.[2] || "level") + "_" + itemId;
  }
  _loadPersistentItem(itemId) {
    try {
      const raw = localStorage.getItem(this._persistentItemKey(itemId));
      if (raw === null) return null;
      const num = Number(raw);
      return Number.isFinite(num) ? num : null;
    } catch (_e) { return null; }
  }
  _savePersistentItem(itemId, value) {
    try { localStorage.setItem(this._persistentItemKey(itemId), String(value)); } catch (_e) {}
  }
  _setItemCount(itemId, value) {
    const id = parseInt(itemId, 10) || 0;
    if (!id) return;
    const next = Math.round(Number(value) || 0);
    this._itemCounts[id] = next;
    if (this._persistentItemFlags && this._persistentItemFlags[id]) this._savePersistentItem(id, next);
    this._updateCounterLabels();
    this._checkCountTriggers(id, this._scene?._colorManager);
  }

  _parseTriggerGroups(rawValue) {
    return String(rawValue ?? "").split(".").map(n => parseInt(n, 10)).filter(n => Number.isFinite(n) && n > 0);
  }

  _getAreaCenter(trig) {
    // GD area rules (OpenDash BaseGameLayer::areaContext / areaObjectValue): a centre special
    // (-1 player 1, -2 player 2, -3 camera centre) overrides the centre group. Without either,
    // the centre is the level origin (0,0 GD = canvas 0,460). Unknown specials disable the trigger.
    const scene = this._scene || {};
    const special = parseInt(trig.centerSpecial ?? 0, 10) || 0;
    let cx = 0;
    let cy = 460;
    if (special === -1 || special === -2) {
      const st = special === -2 ? (scene._state2 || scene._state) : scene._state;
      cx = Number(scene._playerWorldX ?? this._cameraXRef?._v ?? 0) || 0;
      cy = 460 - (Number(st?.y ?? 0) || 0);
    } else if (special === -3) {
      const camX = Number(scene._cameraX ?? 0) || 0;
      const camY = Number(scene._cameraY ?? 0) || 0;
      cx = camX + screenWidth / 2;
      cy = camY + screenHeight / 2;
    } else if (special < -2) {
      return null;
    } else if ((trig.centerGroup || 0) > 0) {
      const c = this._getGroupCenter(trig.centerGroup);
      if (c) { cx = c.cx; cy = c.cy; }
    }
    return { x: cx + (trig.offsetX || 0), y: cy - (trig.offsetY || 0) };
  }

  _getAreaProximity(trig, wx, wy, center) {
    // GD areaObjectValue in GD coordinates (y up, 2x world units): v = 0 at the centre and
    // 1 at Length (DirType 0 radial, 1 horizontal, 2 vertical, Two Direction 283 mirrors the
    // negative side, Deadzone 282 offsets the start). Inverted (276) flips v.
    const gx = wx;
    const gy = 460 - wy;
    const cx = center.x;
    const cy = 460 - center.y;
    const dx = gx - cx;
    const dy = gy - cy;
    const dirType = trig.dirType | 0;
    const modFrontRaw = Number(trig.modFront);
    const modBack = Number(trig.modBack) || 0;
    const modFront = trig.doubleArrow ? -Math.abs(Number.isFinite(modFrontRaw) ? modFrontRaw : 1) : (Number.isFinite(modFrontRaw) ? modFrontRaw : 1);
    let dist;
    let flag = true;
    if (dirType === 1 || dirType === 2) {
      const d = dirType === 1 ? dx : dy;
      const cc = dirType === 1 ? cx : cy;
      const pc = dirType === 1 ? gx : gy;
      dist = d * (d >= 0 ? modBack : modFront);
      flag = cc <= pc;
    } else {
      dist = Math.sqrt(dx * dx + dy * dy);
    }
    const len = Math.trunc(Number(trig.length) || 0) * 2;
    const ratio = len !== 0 ? dist / len : (dist > 0 ? 1e9 : 0);
    let v = ratio > 0 ? ratio : 0;
    const dz = Number(trig.deadzone) || 0;
    if (dz !== 0) {
      const r2 = (ratio - dz) / (1 - dz);
      v = r2 > 0 ? r2 : 0;
    }
    if (!(v < 1)) v = 1;
    if (trig.inwards) v = 1 - v;
    return { v, flag };
  }

  _getAreaFactor(trig, wx, wy, center) {
    return this._getAreaProximity(trig, wx, wy, center).v;
  }

  _getAreaEase(trig, v, flag) {
    // Ease In (242/243) on the front side, Ease Out (248/249) on the back side when Ease Out (261) is on.
    const useOut = !!trig.easeOut && !flag;
    const type = useOut ? (Number(trig.areaEasing2) || 0) : (Number(trig.areaEasing) || 0);
    const rate = useOut ? (Number(trig.areaEasing2Rate) || 2) : (Number(trig.areaEasingRate) || 2);
    const e = type ? Easing.sample(type, rate, v) : v;
    return Math.max(0, Math.min(1, e));
  }

  _areaMoveVector(trig, strength, wx, wy, center) {
    // strength = GD k = (1 - eased value) * ramp
    const k = strength;
    if (trig.xyMode) return { dx: (Number(trig.moveX) || 0) * 2 * k, dy: -(Number(trig.moveY) || 0) * 2 * k };
    let md = Number(trig.moveDist) || 0;
    if (md === 0) return { dx: 0, dy: 0 };
    let ux = 0;
    let uy = 0;
    if (trig.relative) {
      const vx = wx - center.x;
      const vy = (460 - wy) - (460 - center.y);
      const L = Math.sqrt(vx * vx + vy * vy);
      const fade = Math.max(0, Number(trig.rfade) || 0) * 2;
      if (fade > 0 && L < fade) md *= L / fade;
      if (L > 0) { ux = vx / L; uy = vy / L; }
    } else {
      const rad = ((Number(trig.moveAngle) || 0) - 90) * Math.PI / 180;
      ux = Math.cos(rad);
      uy = Math.sin(rad);
    }
    return { dx: md * 2 * k * ux, dy: -md * 2 * k * uy };
  }

  _applyAreaEdit(edit) {
    if (!edit || !this._areaTriggers || !this._areaTriggers.length) return;
    const wanted = edit.useEid ? edit.effectId : edit.groupEffectId;
    let target = this._activeAreaEffects.find(t => t && !t.stopped && t.effectId === wanted);
    if (!target) target = this._areaTriggers.find(t => t && t.effectId === wanted);
    if (!target && edit.useEid && edit.effectId > 0) target = this._areaTriggers.find(t => t && t.effectId === edit.effectId);
    if (!target) return;
    const fields = ["length", "offsetX", "offsetY", "deadzone", "modFront", "modBack", "areaEasing", "areaEasingRate", "areaEasing2", "areaEasing2Rate", "moveDist", "moveAngle", "rfade", "xyMode", "moveX", "moveY", "rotation", "scaleX", "scaleY", "fromOpacity", "toOpacity", "tintChannel", "tintAmount", "dirType", "priority", "centerSpecial", "inwards", "doubleArrow", "easeOut", "relative"];
    for (const field of fields) {
      if (edit[field] !== undefined) target[field] = edit[field];
    }
  }

  checkAreaTriggers(playerX) {
    while (this._areaTriggerIdx < this._areaTriggers.length) {
      const trig = this._areaTriggers[this._areaTriggerIdx];
      if (trig.x > playerX) break;
      this._areaTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || trig.stopped || trig.active) continue;
      if (!this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
      trig.active = true;
      trig.elapsed = 0;
      if (!this._activeAreaEffects.includes(trig)) this._activeAreaEffects.push(trig);
    }
  }

  checkTouchAreaTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchAreaTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._areaTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || trig.stopped || trig.active) continue;
      if (!this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.kind}`;
      if (this._touchAreaTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchAreaTriggerActivated.add(uid);
        trig.active = true;
        trig.elapsed = 0;
        if (!this._activeAreaEffects.includes(trig)) this._activeAreaEffects.push(trig);
      }
    }
  }

  checkAreaEditTriggers(playerX) {
    while (this._areaEditTriggerIdx < this._areaEditTriggers.length) {
      const trig = this._areaEditTriggers[this._areaEditTriggerIdx];
      if (trig.x > playerX) break;
      this._areaEditTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
      this._applyAreaEdit(trig);
    }
  }

  checkTouchAreaEditTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchAreaEditTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._areaEditTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.kind}`;
      if (this._touchAreaEditTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchAreaEditTriggerActivated.add(uid);
        this._applyAreaEdit(trig);
      }
    }
  }

  checkAreaStopTriggers(playerX) {
    while (this._areaStopTriggerIdx < this._areaStopTriggers.length) {
      const trig = this._areaStopTriggers[this._areaStopTriggerIdx];
      if (trig.x > playerX) break;
      this._areaStopTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      this._applyAreaStop(trig);
    }
  }

  checkTouchAreaStopTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchAreaStopTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._areaStopTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.kind}`;
      if (this._touchAreaStopTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchAreaStopTriggerActivated.add(uid);
        this._applyAreaStop(trig);
      }
    }
  }

  _applyAreaStop(trig) {
    if (!trig) return;
    const wantEnter = trig.kind === 3023;
    for (const active of this._activeAreaEffects) {
      if (!active || active.stopped) continue;
      if (!!active.enter !== wantEnter) continue;
      const targetMatch = !trig.targetGroup || active.targetGroup === trig.targetGroup;
      const effectMatch = trig.effectId && active.effectId === trig.effectId;
      const selfMatch = active === trig || active.uid === trig.uid;
      if (selfMatch || targetMatch || effectMatch) active.stopped = true;
    }
  }

  stepAreaTriggers(dt) {
    if (!this._activeAreaEffects || !this._activeAreaEffects.length) return;
    const usedGroups = new Set();
    for (const trig of this._activeAreaEffects) {
      if (trig.targetGroup > 0) usedGroups.add(trig.targetGroup);
    }
    if (!usedGroups.size) return;
    const dirty = this._getDirtyGroupSet();
    let changed = false;
    for (const gid of usedGroups) {
      const sprites = this._groupSprites[gid];
      if (sprites) {
        for (const spr of sprites) {
          if (!spr || !spr.active) continue;
          if (spr._eeAreaOpacity !== undefined && spr._eeAreaOpacity !== 1) { spr._eeAreaOpacity = 1; spr.setAlpha(this._getGroupOpacityForSprite(spr)); }
          if (spr._eeAreaMoveX || spr._eeAreaMoveY || spr._eeAreaRot) changed = true;
          const hadAreaScale = (spr._eeAreaScaleX !== undefined && spr._eeAreaScaleX !== 1) || (spr._eeAreaScaleY !== undefined && spr._eeAreaScaleY !== 1);
          spr._eeAreaBaseWx = (spr._eeWorldX ?? spr.x) - (spr._eeAreaMoveX || 0);
          spr._eeAreaBaseWy = (spr._eeBaseY ?? spr.y) - (spr._eeAreaMoveY || 0);
          spr._eeAreaOpacity = 1;
          spr._eeAreaFadeV = 2;
          spr._eeAreaMoveX = 0; spr._eeAreaMoveY = 0; spr._eeAreaRot = 0;
          spr._eeAreaScaleX = 1; spr._eeAreaScaleY = 1;
          spr._eeAreaTint = null;
          if (hadAreaScale) this._setEffectScale(spr, spr._eeEffectMult ?? 1);
        }
      }
      const cols = this._groupColliders?.[gid];
      if (cols) {
        for (const col of cols) {
          if (!col) continue;
          if (col._eeAreaMoveX || col._eeAreaMoveY || col._eeAreaRot) changed = true;
          col._eeAreaBaseX = col.x - (col._eeAreaMoveX || 0);
          col._eeAreaBaseYup = col.y + (col._eeAreaMoveY || 0);
          col._eeAreaMoveX = 0; col._eeAreaMoveY = 0; col._eeAreaRot = 0;
        }
      }
    }
    const cm = this._scene && this._scene._colorManager;
    for (let i = this._activeAreaEffects.length - 1; i >= 0; i--) {
      const trig = this._activeAreaEffects[i];
      if (!trig) { this._activeAreaEffects.splice(i, 1); continue; }
      trig.elapsed = (trig.elapsed || 0) + dt;
      if (trig.stopped) {
        this._activeAreaEffects.splice(i, 1);
        changed = true;
        continue;
      }
      if (!this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
    }
    // GD runs area effects from the highest priority (341) to the lowest. Each effect reads the
    // object position including the offsets from earlier effects in this tick.
    const ordered = this._activeAreaEffects.slice().sort((a, b) => (Number(b.priority) || 0) - (Number(a.priority) || 0));
    for (const trig of ordered) {
      const targetGroup = trig.targetGroup || 0;
      let sprites = targetGroup > 0 ? this._groupSprites[targetGroup] : null;
      let cols = targetGroup > 0 ? this._groupColliders?.[targetGroup] : null;
      if (trig.enter && trig.enterChannel) {
        const matched = [];
        for (const gid in this._groupSprites) {
          for (const spr of this._groupSprites[gid] || []) {
            if (spr && spr._eeEnterChannel === trig.enterChannel) matched.push(spr);
          }
        }
        if (matched.length) sprites = matched;
      }
      if (!sprites || !sprites.length) continue;
      const center = this._getAreaCenter(trig);
      if (!center) continue;
      let ramp;
      if (triggerIsInfinite(trig.duration)) {
        ramp = (trig.kind === 3006 || trig.kind === 3007)
          ? (trig.elapsed || 0)
          : Math.min(trig.elapsed || 0, 1);
      } else ramp = trig.duration > 0 ? Math.min(1, (trig.elapsed || 0) / trig.duration) : 1;
      let touchedGroup = false;
      for (const spr of sprites) {
        if (!spr || !spr.active || spr === trig) continue;
        const wx = (spr._eeAreaBaseWx ?? spr._eeWorldX ?? spr.x) + (spr._eeAreaMoveX || 0);
        const wy = (spr._eeAreaBaseWy ?? spr._eeBaseY ?? spr.y) + (spr._eeAreaMoveY || 0);
        if (trig.kind === 3009) {
          // Area Fade: opacity = From + (To - From) * v, no easing; the smallest v wins.
          const prox = this._getAreaProximity(trig, wx, wy, center);
          const strength = prox.v * ramp;
          if (strength < (spr._eeAreaFadeV ?? 2)) {
            spr._eeAreaFadeV = strength;
            const from = trig.fromOpacity ?? 1;
            const to = trig.toOpacity ?? 1;
            spr._eeAreaOpacity = Math.max(0, Math.min(1, from + (to - from) * strength));
            spr.setAlpha(this._getGroupOpacityForSprite(spr));
          }
          continue;
        }
        const prox = this._getAreaProximity(trig, wx, wy, center);
        if (prox.v >= 1) continue;
        const eased = this._getAreaEase(trig, prox.v, prox.flag);
        // GD strength: 1 - eased value (full at the centre, 0 at Length; Inverted flips it).
        const t = (1 - eased) * ramp;
        if (t <= 0) continue;
        if (trig.kind === 3006) {
          const v = this._areaMoveVector(trig, t, wx, wy, center);
          spr._eeAreaMoveX = (spr._eeAreaMoveX || 0) + v.dx;
          spr._eeAreaMoveY = (spr._eeAreaMoveY || 0) + v.dy;
          touchedGroup = true;
        } else if (trig.kind === 3007) {
          spr._eeAreaRot = (spr._eeAreaRot || 0) + (Number(trig.rotation) || 0) * Math.PI / 180 * t;
          touchedGroup = true;
        } else if (trig.kind === 3008) {
          const sx = Number.isFinite(Number(trig.scaleX)) ? Number(trig.scaleX) : 1;
          const sy = Number.isFinite(Number(trig.scaleY)) ? Number(trig.scaleY) : 1;
          if (sx === 0 && sy === 0) continue;
          const fx = 1 + (sx - 1) * t;
          const fy = 1 + (sy - 1) * t;
          spr._eeAreaScaleX = (spr._eeAreaScaleX ?? 1) * fx;
          spr._eeAreaScaleY = (spr._eeAreaScaleY ?? 1) * fy;
          this._setEffectScale(spr, spr._eeEffectMult ?? 1);
        } else if (trig.kind === 3010) {
          const hex = cm && trig.tintChannel ? cm.getHex(trig.tintChannel) : 0xffffff;
          const base = spr.tintTopLeft ?? 0xffffff;
          const br = (base >> 16) & 255, bg = (base >> 8) & 255, bb = base & 255;
          const tr = (hex >> 16) & 255, tg = (hex >> 8) & 255, tb = hex & 255;
          const amt = Math.max(0, Math.min(1, (trig.tintAmount ?? 0) * t));
          const mixed = (Math.round(br + (tr - br) * amt) << 16) | (Math.round(bg + (tg - bg) * amt) << 8) | Math.round(bb + (tb - bb) * amt);
          spr._eeAreaTint = true;
          if (typeof spr.setTint === "function") spr.setTint(mixed);
        }
      }
      if (trig.kind === 3006 && cols && cols.length) {
        for (const col of cols) {
          if (!col) continue;
          const baseX = (col._eeAreaBaseX ?? col.x) + (col._eeAreaMoveX || 0);
          const baseYup = (col._eeAreaBaseYup ?? col.y) - (col._eeAreaMoveY || 0);
          const wx = baseX;
          const wy = 460 - baseYup;
          const prox = this._getAreaProximity(trig, wx, wy, center);
          if (prox.v >= 1) continue;
          const t = (1 - this._getAreaEase(trig, prox.v, prox.flag)) * ramp;
          if (t <= 0) continue;
          const v = this._areaMoveVector(trig, t, wx, wy, center);
          col._eeAreaMoveX = (col._eeAreaMoveX || 0) + v.dx;
          col._eeAreaMoveY = (col._eeAreaMoveY || 0) + v.dy;
          touchedGroup = true;
        }
      } else if (trig.kind === 3007 && cols && cols.length) {
        for (const col of cols) {
          if (!col) continue;
          const baseX = (col._eeAreaBaseX ?? col.x) + (col._eeAreaMoveX || 0);
          const baseYup = (col._eeAreaBaseYup ?? col.y) - (col._eeAreaMoveY || 0);
          const prox = this._getAreaProximity(trig, baseX, 460 - baseYup, center);
          if (prox.v >= 1) continue;
          const t = (1 - this._getAreaEase(trig, prox.v, prox.flag)) * ramp;
          if (t <= 0) continue;
          col._eeAreaRot = (col._eeAreaRot || 0) + (Number(trig.rotation) || 0) * Math.PI / 180 * t;
          touchedGroup = true;
        }
      }
      if (touchedGroup && targetGroup > 0) dirty.add(targetGroup);
    }
    if (!changed && !dirty.size) return;
    this._applyGroupTransforms(dirty);
    this._updateCounterLabels();
  }

  resetAreaTriggers() {
    this._areaForceApply = true;
    this._areaTriggerIdx = 0;
    this._areaEditTriggerIdx = 0;
    this._areaStopTriggerIdx = 0;
    this._activeAreaEffects = [];
    this._touchAreaTriggerActivated = new Set();
    this._touchAreaEditTriggerActivated = new Set();
    this._touchAreaStopTriggerActivated = new Set();
    for (const trig of this._areaTriggers || []) {
      trig.active = false;
      trig.stopped = false;
      trig.elapsed = 0;
    }
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid] || []) {
        if (!spr || !spr.active) continue;
        if (spr._eeAreaOpacity !== undefined && spr._eeAreaOpacity !== 1) {
          spr._eeAreaOpacity = 1;
          spr.setAlpha(this._getGroupOpacityForSprite(spr));
        }
        const hadAreaScale = (spr._eeAreaScaleX !== undefined && spr._eeAreaScaleX !== 1) || (spr._eeAreaScaleY !== undefined && spr._eeAreaScaleY !== 1);
        spr._eeAreaOpacity = 1;
        spr._eeAreaMoveX = 0; spr._eeAreaMoveY = 0; spr._eeAreaRot = 0;
        spr._eeAreaScaleX = 1; spr._eeAreaScaleY = 1; spr._eeAreaTint = null;
        if (hadAreaScale) this._setEffectScale(spr, spr._eeEffectMult ?? 1);
      }
      for (const col of this._groupColliders?.[gid] || []) {
        if (!col) continue;
        col._eeAreaMoveX = 0; col._eeAreaMoveY = 0; col._eeAreaRot = 0;
      }
    }
  }

  checkTeleportTriggers(playerX) {
    while (this._teleportTriggerIdx < this._teleportTriggers.length) {
      const trig = this._teleportTriggers[this._teleportTriggerIdx];
      if (trig.x > playerX) break;
      this._teleportTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || trig._fired || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      trig._fired = true;
      this._executeTeleportTrigger(trig);
    }
  }

  checkTouchTeleportTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchTeleportTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._teleportTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || trig._fired || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchTeleportTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchTeleportTriggerActivated.add(uid);
        trig._fired = true;
        this._executeTeleportTrigger(trig);
      }
    }
  }

  _executeTeleportTrigger(trig) {
    const scene = this._scene;
    if (!scene || !trig || !(trig.targetGroup > 0)) return;
    const target = this._getGroupCenter(trig.targetGroup);
    if (!target) return;
    const px = Number(scene._playerWorldX ?? 0) || 0;
    const py = Number(scene._state?.y ?? 0) || 0;
    const nx = trig.ignoreX ? px : target.cx;
    const ny = trig.ignoreY ? py : (460 - target.cy);
    scene._playerWorldX = nx;
    if (scene._state) {
      scene._state.y = ny;
      scene._state.yVelocity = 0;
    }
    if (trig.instantCamera) {
      scene._cameraX = nx - (typeof centerX === "number" ? centerX : screenWidth / 2);
      scene._cameraXRef && (scene._cameraXRef._v = scene._cameraX);
    }
  }

  resetTeleportTriggers() {
    this._teleportTriggerIdx = 0;
    this._touchTeleportTriggerActivated = new Set();
    for (const trig of this._teleportTriggers || []) trig._fired = false;
  }

  checkCameraEdgeTriggers(playerX) {
    while (this._cameraEdgeTriggerIdx < this._cameraEdgeTriggers.length) {
      const trig = this._cameraEdgeTriggers[this._cameraEdgeTriggerIdx];
      if (trig.x > playerX) break;
      this._cameraEdgeTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      if (trig.edge >= 1 && trig.edge <= 4) this._camEdges[trig.edge - 1] = Math.max(0, parseInt(trig.targetGroup, 10) || 0);
    }
  }

  checkTouchCameraEdgeTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchCameraEdgeTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._cameraEdgeTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.edge}`;
      if (this._touchCameraEdgeTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchCameraEdgeTriggerActivated.add(uid);
        if (trig.edge >= 1 && trig.edge <= 4) this._camEdges[trig.edge - 1] = Math.max(0, parseInt(trig.targetGroup, 10) || 0);
      }
    }
  }

  resetCameraEdges() {
    this._cameraEdgeTriggerIdx = 0;
    this._touchCameraEdgeTriggerActivated = new Set();
    this._camEdges = [0, 0, 0, 0];
  }

  _getCameraEdgeBounds() {
    const edges = this._camEdges;
    if (!edges || (!edges[0] && !edges[1] && !edges[2] && !edges[3])) return null;
    const groupBounds = (gid) => {
      if (!gid) return null;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const scan = (list) => {
        if (!list) return;
        for (const spr of list) {
          if (!spr || !spr.active) continue;
          const wx = spr._eeWorldX ?? spr.x;
          const wy = spr._eeBaseY ?? spr.y;
          if (!Number.isFinite(wx) || !Number.isFinite(wy)) continue;
          if (wx < minX) minX = wx;
          if (wx > maxX) maxX = wx;
          if (wy < minY) minY = wy;
          if (wy > maxY) maxY = wy;
        }
      };
      scan(this._groupSprites?.[gid]);
      const cols = this._groupColliders?.[gid];
      if (cols) for (const col of cols) {
        if (!col) continue;
        const wx = col.x, wy = 460 - col.y;
        if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
      }
      if (!Number.isFinite(minX)) return null;
      return { minX, maxX, minY, maxY };
    };
    return {
      left: groupBounds(edges[0]), right: groupBounds(edges[1]),
      up: groupBounds(edges[2]), down: groupBounds(edges[3])
    };
  }

  clampCameraToEdges(camX, camY) {
    const bounds = this._getCameraEdgeBounds();
    if (!bounds) return { x: camX, y: camY };
    let x = camX, y = camY;
    if (bounds.left) x = Math.max(x, bounds.left.maxX);
    if (bounds.right) x = Math.min(x, bounds.right.minX - screenWidth);
    if (bounds.up) y = Math.max(y, bounds.up.maxY);
    if (bounds.down) y = Math.min(y, bounds.down.minY - screenHeight);
    return { x, y };
  }

  checkOptionTriggers(playerX) {
    while (this._optionTriggerIdx < this._optionTriggers.length) {
      const trig = this._optionTriggers[this._optionTriggerIdx];
      if (trig.x > playerX) break;
      this._optionTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      this._applyOptionTrigger(trig);
    }
  }

  checkTouchOptionTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchOptionTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._optionTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y}`;
      if (this._touchOptionTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchOptionTriggerActivated.add(uid);
        this._applyOptionTrigger(trig);
      }
    }
  }

  _applyOptionTrigger(trig) {
    if (!trig) return;
    const state = this._optionsState || (this._optionsState = { hideAttempts: false, hideGround: false, hideMg: false, hideP1: false, hideP2: false, controlsOff: [false, false] });
    const setOpt = (value, apply) => { if (value === 1) apply(true); else if (value === -1) apply(false); };
    setOpt(trig.hideAttempts, v => { state.hideAttempts = v; });
    setOpt(trig.hideGround, v => { state.hideGround = v; });
    setOpt(trig.hideMg, v => { state.hideMg = v; });
    setOpt(trig.hideP1, v => { state.hideP1 = v; });
    setOpt(trig.hideP2, v => { state.hideP2 = v; });
    setOpt(trig.unlinkDualGravity, v => { state.unlinkDualGravity = v; });
    if (trig.disableP1Controls !== 0) state.controlsOff[0] = trig.disableP1Controls === 1;
    if (trig.disableP2Controls !== 0) state.controlsOff[1] = trig.disableP2Controls === 1;
    setOpt(trig.audioOnDeath, v => { state.audioOnDeath = v; });
    setOpt(trig.noDeathSfx, v => { state.noDeathSfx = v; });
    this.applyOptionsState(this._scene);
  }

  applyOptionsState(scene) {
    const state = this._optionsState || {};
    const sc = scene || this._scene;
    if (!sc) return state;
    if (sc._attemptsLabel) {
      if (state.hideAttempts) {
        if (sc._attemptsLabel.visible) sc._attemptsLabel.setVisible(false);
      }
    }
    const hiddenByOptions = !!state.hideP1 && !this._isDual;
    if (sc._player && typeof sc._player.setHidden === "function") {
      sc._player.setHidden(!!this.playerHidden || (!!state.hideP1 && !this._isDual));
    }
    if (sc._player2 && typeof sc._player2.setHidden === "function") {
      sc._player2.setHidden(!!this.playerHidden || !!state.hideP2);
    }
    return state;
  }

  resetOptionTriggers() {
    this._optionTriggerIdx = 0;
    this._touchOptionTriggerActivated = new Set();
    this._optionsState = { hideAttempts: false, hideGround: false, hideMg: false, hideP1: false, hideP2: false, controlsOff: [false, false], audioOnDeath: true, noDeathSfx: false };
  }

  checkPersistentItemTriggers(playerX) {
    while (this._persistentItemTriggerIdx < this._persistentItemTriggers.length) {
      const trig = this._persistentItemTriggers[this._persistentItemTriggerIdx];
      if (trig.x > playerX) break;
      this._persistentItemTriggerIdx++;
      if (trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      this._applyPersistentItemTrigger(trig);
    }
  }

  _applyPersistentItemTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const itemId = parseInt(trig.itemId, 10) || 0;
    if (!itemId) return;
    if (trig.reset) {
      this._persistentItemFlags[itemId] = false;
      this._setItemCount(itemId, 0);
      this._savePersistentItem(itemId, 0);
    } else if (trig.persistent || trig.targetAll) {
      this._persistentItemFlags[itemId] = true;
      const saved = this._loadPersistentItem(itemId);
      if (saved !== null && this._itemCounts[itemId] === undefined) this._itemCounts[itemId] = saved;
      this._updateCounterLabels();
      this._checkCountTriggers(itemId, this._scene?._colorManager);
    }
  }

  resetPersistentItemTriggers() {
    this._persistentItemTriggerIdx = 0;
    this._persistentItemFlags = {};
  }

  checkNoEnterEffectTriggers(playerX) {
    while (this._noEnterEffectTriggerIdx < this._noEnterEffectTriggers.length) {
      const trig = this._noEnterEffectTriggers[this._noEnterEffectTriggerIdx];
      if (trig.x > playerX) break;
      this._noEnterEffectTriggerIdx++;
      if (trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      this._applyNoEnterEffectTrigger(trig);
    }
  }

  _applyNoEnterEffectTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    for (const enter of this._areaTriggers || []) {
      if (!enter || !enter.enter) continue;
      if (!trig.channel || enter.enterChannel === trig.channel) enter.stopped = true;
    }
    if (!trig.channel) { this._activeEnterEffect = 0; this._activeExitEffect = 0; }
  }

  resetNoEnterEffectTriggers() {
    this._noEnterEffectTriggerIdx = 0;
  }

  checkLensTriggers(playerX) {
    while (this._lensTriggerIdx < this._lensTriggers.length) {
      const trig = this._lensTriggers[this._lensTriggerIdx];
      if (trig.x > playerX) break;
      this._lensTriggerIdx++;
      if (trig.spawnTriggered || trig.touchTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      this._startLensTrigger(trig);
    }
  }

  checkTouchLensTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchLensTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._lensTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y}`;
      if (this._touchLensTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchLensTriggerActivated.add(uid);
        this._startLensTrigger(trig);
      }
    }
  }

  _startLensTrigger(trig) {
    if (!trig) return;
    this._lensState.target = trig.targetPlayer1 ? 1 : (trig.targetGroup > 0 ? trig.targetGroup : 1);
    this._lensTweens = [];
    const fields = [
      ["strength", trig.strength], ["size", trig.size], ["fade", trig.fade],
      ["offX", trig.offX], ["offY", trig.offY]
    ];
    for (const [field, to] of fields) {
      const from = Number(this._lensState[field]) || 0;
      const duration = triggerDuration(trig.duration);
      if (triggerIsInfinite(duration) || duration > 0) {
        this._lensTweens.push({ trig, field, from, to: Number(to) || 0, elapsed: 0, duration });
      } else {
        this._lensState[field] = Number(to) || 0;
      }
    }
    this._lensState.colorChannel = trig.colorChannel || 0;
  }

  stepLensTriggers(dt) {
    if (!this._lensTweens || !this._lensTweens.length) { this._updateLensVisual(); return; }
    let i = 0;
    while (i < this._lensTweens.length) {
      const tw = this._lensTweens[i];
      const infinite = triggerIsInfinite(tw.duration);
      tw.elapsed += dt;
      const p = triggerProgress(tw.duration, tw.elapsed);
      const sample = triggerSampleClamped(tw.trig.easingType ?? 0, tw.trig.easingRate ?? 2, tw.duration, p);
      this._lensState[tw.field] = tw.from + (tw.to - tw.from) * sample;
      if (!infinite && p >= 1) this._lensTweens.splice(i, 1); else i++;
    }
    this._updateLensVisual();
  }

  _updateLensVisual() {
    const scene = this._scene;
    if (!scene) return;
    const state = this._lensState || {};
    const strength = Math.max(0, Number(state.strength) || 0);
    if (!this._lensOverlay) {
      if (strength <= 0.001) return;
      const g = scene.add.graphics();
      g.setDepth(9500);
      g._eeLensOverlay = true;
      this._lensOverlay = g;
    }
    const g = this._lensOverlay;
    if (!g) return;
    if (strength <= 0.001) { g.clear(); g.setVisible(false); return; }
    g.setVisible(true);
    g.clear();
    const radius = Math.max(24, 180 * (Number(state.size) || 1));
    const cx = screenWidth / 2 + (Number(state.offX) || 0) * screenWidth * 0.5;
    const cy = screenHeight / 2 - (Number(state.offY) || 0) * screenHeight * 0.5;
    const alpha = Math.max(0, Math.min(0.85, strength * 0.55));
    g.fillStyle(0xffffff, alpha * 0.12);
    g.fillCircle(cx, cy, radius);
    g.lineStyle(Math.max(2, radius * 0.05), 0x7fe8ff, alpha);
    g.strokeCircle(cx, cy, radius);
    g.lineStyle(Math.max(1, radius * 0.025), 0xffffff, alpha * 0.6);
    g.strokeCircle(cx, cy, radius * 0.86);
  }

  resetLensTriggers() {
    this._lensTriggerIdx = 0;
    this._touchLensTriggerActivated = new Set();
    this._lensTweens = [];
    this._lensState = { strength: 0, size: 0, fade: 0, offX: 0, offY: 0, target: 1 };
    if (this._lensOverlay) { this._lensOverlay.clear(); this._lensOverlay.setVisible(false); }
  }

  _startAlphaTriggerTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const currentOpacity = this._groupOpacity[trig.targetGroup] ?? 1;
    // A new Alpha trigger on the same group replaces the running fade, like
    // the Geometry Web trigger controller does.
    this._activeAlphaTweens = this._activeAlphaTweens.filter(anim => anim?.trig?.targetGroup !== trig.targetGroup);
    this._activeAlphaTweens.push({
      trig,
      elapsed: 0,
      prevProgress: 0,
      startOpacity: currentOpacity,
    });
  }

  _startRotateTriggerTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (triggerIsInfinite(trig.duration) && this._activeRotateTweens.some(anim => anim && anim.trig === trig)) return;
    const totalDeg = trig.degrees + (trig.times360 * 360);
    const rotState = this._getGroupRotationState(trig.targetGroup);
    const op = {
      rad: 0,
      centerGroupId: trig.centerGroup || 0,
      lockRotation: !!trig.lockRotation
    };
    rotState.steps.push(op);
    this._activeRotateTweens.push({
      trig,
      op,
      elapsed: 0,
      prevProgress: 0,
      totalRad: totalDeg * Math.PI / 180,
    });
  }

  _screenYToCollisionY(screenY) {
    if (typeof b === "function") return b(screenY);
    return 460 - (Number(screenY) || 0);
  }


  _applyRotateTriggerColliderDelta(col, deltaRot, centerX = null, centerY = null, lockRotation = false) {
    if (!col) return;
    const hasCenter = Number.isFinite(centerX) && Number.isFinite(centerY);
    if (hasCenter) {
      const collisionCenterX = Number(centerX) || 0;
      const collisionCenterY = this._screenYToCollisionY(Number(centerY) || 0);
      const dx = col.x - collisionCenterX;
      const dy = col.y - collisionCenterY;
      const collisionDelta = -deltaRot;
      const cosD = Math.cos(collisionDelta);
      const sinD = Math.sin(collisionDelta);
      col.x = collisionCenterX + dx * cosD - dy * sinD;
      col.y = collisionCenterY + dx * sinD + dy * cosD;
      col._baseX = col.x;
      col._baseY = col.y;
      this._syncColliderMoveBaseFromCurrent(col);
    }
    if (!lockRotation) {
      const deltaDeg = deltaRot * 180 / Math.PI;
      col.rotationDegrees = (Number(col.rotationDegrees) || 0) + deltaDeg;
      col._baseRotationDegrees = col.rotationDegrees;
      if (col._origRotationDegrees !== undefined) col._origRotationDegrees = col.rotationDegrees;
    }
    this._refreshCollisionSection(col);
  }

  _startPulseTrigger(trig) {
    if (window.enableLDM) return;
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const pulseCm = this._scene && this._scene._colorManager;
    if (trig.targetType === 0 && trig.targetChannel > 0 && pulseCm && typeof pulseCm.startPulse === "function") {
      pulseCm.startPulse(trig.targetChannel, trig);
      return;
    }
    const totalDur = trig.fadeIn + trig.hold + trig.fadeOut;
    this._activePulses.push({ trig, elapsed: 0, totalDuration: totalDur > 0 ? totalDur : 0.01 });
  }

  _queueSpawnTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;
    const baseDelay = Math.max(0, Number(trig.delay) || 0);
    const randomDelay = Math.max(0, Number(trig.randomDelay) || 0);
    const randomizedDelay = randomDelay > 0
      ? Math.max(0, baseDelay + ((Math.random() * 2) - 1) * randomDelay)
      : baseDelay;
    this._activeSpawnDelays.push({
      targetGroup,
      delay: randomizedDelay,
      elapsed: 0
    });
  }

  checkSpawnTriggers(playerX) {
    while (this._spawnTriggerIdx < this._spawnTriggers.length) {
      const trig = this._spawnTriggers[this._spawnTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._queueSpawnTrigger(trig);
      this._spawnTriggerIdx++;
    }
  }

  _executeSongTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (this._isTriggerToggledOff?.(trig)) return;
    const audio = this._scene?._audio;
    if (audio && typeof audio.triggerSong === "function") audio.triggerSong(trig);
  }

  _executeSfxTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (this._isTriggerToggledOff?.(trig)) return;
    const audio = this._scene?._audio;
    if (audio && typeof audio.playTriggeredSfx === "function") audio.playTriggeredSfx(trig);
  }

  checkSongTriggers(playerX) {
    while (this._songTriggerIdx < this._songTriggers.length) {
      const trig = this._songTriggers[this._songTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeSongTrigger(trig);
      this._songTriggerIdx++;
    }
  }

  checkSfxTriggers(playerX) {
    while (this._sfxTriggerIdx < this._sfxTriggers.length) {
      const trig = this._sfxTriggers[this._sfxTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeSfxTrigger(trig);
      this._sfxTriggerIdx++;
    }
  }

  checkTouchSongTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchSongTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._songTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `song:${trig.x},${trig.y},${trig.songId}`;
      if (this._touchSongTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchSongTriggerActivated.add(uid);
        this._executeSongTrigger(trig);
      }
    }
  }

  checkTouchSfxTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchSfxTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._sfxTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `sfx:${trig.x},${trig.y},${trig.sfxId}`;
      if (this._touchSfxTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchSfxTriggerActivated.add(uid);
        this._executeSfxTrigger(trig);
      }
    }
  }

  resetSongTriggers() {
    this._songTriggerIdx = 0;
    this._touchSongTriggerActivated = new Set();
  }

  resetSfxTriggers() {
    this._sfxTriggerIdx = 0;
    this._touchSfxTriggerActivated = new Set();
  }

  _buildSpawnIndex() {
    const index = new Map();
    let order = 0;
    const add = (list, fire) => {
      for (const trig of Array.isArray(list) ? list : []) {
        if (!trig || !trig.spawnTriggered || !Array.isArray(trig.groups)) continue;
        for (const groupId of trig.groups) {
          const gid = parseInt(groupId ?? 0, 10);
          if (!Number.isFinite(gid) || gid <= 0) continue;
          let entries = index.get(gid);
          if (!entries) index.set(gid, entries = []);
          entries.push({ trig, fire, x: Number(trig.x) || 0, order: order++ });
        }
      }
    };
    add(this._colorTriggers, (trig, colorManager) => {
      if (colorManager && typeof colorManager.triggerColor === "function") {
        colorManager.triggerColor(trig.index, trig.color, trig.duration, trig.copy, trig.opacity);
        if (trig.tintGround) colorManager.triggerColor(gs, trig.color, trig.duration, trig.copy);
      }
      this.setChannelBlending(trig.index, !!trig.blending);
    });
    add(this._enterEffectTriggers, (trig) => {
      this._activeEnterEffect = trig.effect;
      this._activeExitEffect = trig.effect;
    });
    add(this._moveTriggers, (trig) => this._startMoveTriggerTween(trig));
    add(this._cameraTriggers, (trig) => this._startCameraTrigger(trig));
    add(this._gravityTriggers, (trig) => this._applyGravityTrigger(trig));
    add(this._backgroundEffectTriggers, () => this._setBackgroundEffectsDisabled(true));
    add(this._alphaTriggers, (trig) => this._startAlphaTriggerTween(trig));
    add(this._rotateTriggers, (trig) => this._startRotateTriggerTween(trig));
    add(this._scaleTriggers, (trig) => this._startScaleTriggerTween(trig));
    add(this._stopTriggers, (trig) => this._executeStopTrigger(trig));
    add(this._followPlayerYTriggers, (trig) => this._startFollowPlayerYTween(trig));
    add(this._followTriggers, (trig) => this._startFollowTriggerTween(trig));
    add(this._toggleTriggers, (trig) => this._executeToggleTrigger(trig));
    add(this._animationTriggers, (trig) => this._executeAnimationTrigger(trig));
    add(this._shakeTriggers, (trig) => this._executeShakeTrigger(trig));
    add(this._playerVisTriggers, (trig) => { this.playerHidden = trig.hide; });
    add(this._pulseTriggers, (trig) => this._startPulseTrigger(trig));
    add(this._timeWarpTriggers, (trig) => this._executeTimeWarpTrigger(trig));
    add(this._spawnTriggers, (trig) => this._queueSpawnTrigger(trig));
    add(this._songTriggers, (trig) => this._executeSongTrigger(trig));
    add(this._sfxTriggers, (trig) => this._executeSfxTrigger(trig));
    add(this._onDeathTriggers, (trig) => this._armOnDeathTrigger(trig));
    add(this._touchTriggers, (trig) => this._armTouchTrigger(trig));
    add(this._pickupTriggers, (trig, colorManager) => this._executePickupTrigger(trig, colorManager));
    add(this._countTriggers, (trig, colorManager) => this._armCountTrigger(trig, colorManager));
    add(this._instantCountTriggers, (trig, colorManager) => this._executeInstantCountTrigger(trig, colorManager));
    add(this._collisionTriggers, (trig) => this._armCollisionTrigger(trig));
    add(this._areaTriggers, (trig) => {
      if (trig.stopped) return;
      trig.active = true;
      trig.elapsed = 0;
      if (!this._activeAreaEffects.includes(trig)) this._activeAreaEffects.push(trig);
    });
    add(this._areaEditTriggers, (trig) => this._applyAreaEdit(trig));
    add(this._areaStopTriggers, (trig) => this._applyAreaStop(trig));
    add(this._teleportTriggers, (trig) => this._executeTeleportTrigger(trig));
    add(this._cameraEdgeTriggers, (trig) => {
      if (trig.edge >= 1 && trig.edge <= 4) this._camEdges[trig.edge - 1] = Math.max(0, parseInt(trig.targetGroup, 10) || 0);
    });
    add(this._optionTriggers, (trig) => this._applyOptionTrigger(trig));
    add(this._persistentItemTriggers, (trig) => this._applyPersistentItemTrigger(trig));
    add(this._noEnterEffectTriggers, (trig) => this._applyNoEnterEffectTrigger(trig));
    add(this._lensTriggers, (trig) => this._startLensTrigger(trig));
    for (const entries of index.values()) {
      entries.sort((a, b) => (a.x - b.x) || (a.order - b.order));
    }
    this._spawnIndex = index;
  }

  _activateSpawnedGroup(groupId, colorManager) {
    const targetGroup = parseInt(groupId ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;
    if (!this._spawnIndex) this._buildSpawnIndex();
    const entries = this._spawnIndex.get(targetGroup);
    if (!entries || !entries.length) return;

    // Real GD: a Spawn Triggered trigger with Multi Activate fires on every
    // spawn of its group; one without it fires only once per attempt.
    // Multi Activate is key 104 (Count trigger property) and also key 87 (the
    // Trigger Multi-Trigger property, still used in 2.2 levels such as
    // Skeletal Shenanigans, which has 872 objects with key 87 = 1).
    const spawnedOnce = this._spawnedOnce || (this._spawnedOnce = new Set());
    for (const entry of entries) {
      const trig = entry.trig;
      if (!this._isTriggerSaveObjectLive(trig.uid) || this._isTriggerToggledOff(trig)) continue;
      if (!trig.multiActivate) {
        if (spawnedOnce.has(trig)) continue;
        spawnedOnce.add(trig);
      }
      entry.fire(trig, colorManager);
    }
  }

  checkTouchSpawnTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchSpawnTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._spawnTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchSpawnTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchSpawnTriggerActivated.add(uid);
        this._queueSpawnTrigger(trig);
      }
    }
  }

  stepSpawnTriggers(dt, colorManager) {
    // Collect the spawns that are due first. Spawns queued by this batch wait
    // for the next step, like GD's one activation per trigger per tick, so a
    // spawn loop can never run away inside one call.
    const due = [];
    let i = 0;
    while (i < this._activeSpawnDelays.length && due.length < 256) {
      const item = this._activeSpawnDelays[i];
      item.elapsed += dt;
      if (item.elapsed >= item.delay) {
        due.push(item);
        this._activeSpawnDelays.splice(i, 1);
      } else {
        i++;
      }
    }
    for (const item of due) {
      this._activateSpawnedGroup(item.targetGroup, colorManager);
    }
  }

  resetSpawnTriggers() {
    this._spawnTriggerIdx = 0;
    this._activeSpawnDelays = [];
    this._touchSpawnTriggerActivated = new Set();
    this._spawnedOnce = new Set();
  }

  checkAlphaTriggers(playerX) {
    while (this._alphaTriggerIdx < this._alphaTriggers.length) {
      const trig = this._alphaTriggers[this._alphaTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startAlphaTriggerTween(trig);
      this._alphaTriggerIdx++;
    }
  }

  checkTouchAlphaTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchAlphaTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._alphaTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchAlphaTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchAlphaTriggerActivated.add(uid);
        this._startAlphaTriggerTween(trig);
      }
    }
  }

  stepAlphaTriggers(dt) {
    let changed = this._alphaForceApply === true || this._alphaAppliedSrc !== this._groupOpacity;
    let everything = changed;
    const touched = this._alphaTouchedGroups || (this._alphaTouchedGroups = new Set());
    touched.clear();
    let i = 0;
    while (i < this._activeAlphaTweens.length) {
      const anim = this._activeAlphaTweens[i];
      const { trig } = anim;
      const infinite = triggerIsInfinite(trig.duration);

      anim.elapsed += dt;
      const progress = triggerProgress(trig.duration, anim.elapsed);
      const prevProgress = anim.prevProgress ?? 0;
      const curSample = triggerSampleClamped(trig.easingType ?? 0, trig.easingRate ?? 2, trig.duration, progress);
      const prevSample = triggerSampleClamped(trig.easingType ?? 0, trig.easingRate ?? 2, trig.duration, prevProgress);
      anim.prevProgress = progress;

      const newOpacity = anim.startOpacity + (trig.targetOpacity - anim.startOpacity) * curSample;
      const clamped = Math.max(0, Math.min(1, newOpacity));
      if (this._groupOpacity[trig.targetGroup] !== clamped) {
        changed = true;
        touched.add(String(trig.targetGroup));
      }
      this._groupOpacity[trig.targetGroup] = clamped;

      if (!infinite && progress >= 1) {
        this._activeAlphaTweens.splice(i, 1);
      } else {
        i++;
      }
    }

    const glowMultiplier = this._getGlowAlphaMultiplier();
    if (glowMultiplier !== this._alphaAppliedGlowMultiplier) {
      changed = true;
      everything = true;
    }
    if (!changed) return;
    this._alphaForceApply = false;
    this._alphaAppliedSrc = this._groupOpacity;
    this._alphaAppliedGlowMultiplier = glowMultiplier;

    const opacities = this._groupOpacity;
    const pending = everything ? Object.keys(opacities) : Array.from(touched);
    for (let p = 0; p < pending.length; p++) {
      const gid = pending[p];
      const sprites = this._groupSprites[gid];
      if (!sprites) continue;
      for (const spr of sprites) {
        if (!spr || !spr.active) continue;
        if (spr._eeActive) continue;
        let op = opacities[gid];
        if (!everything) {
          const owned = spr._eeGroups;
          let top = -1;
          if (owned) {
            for (let k = 0; k < owned.length; k++) {
              if (owned[k] > top && opacities[owned[k]] !== undefined) top = owned[k];
            }
          }
          if (top >= 0) op = opacities[top];
        }
        const baseAlpha = spr._eeOrigAlpha ?? 1;
        const targetAlpha = baseAlpha * op * (spr._eeIsGlowSprite ? (spr._eeBlackGlow ? 1 : glowMultiplier) : 1) * (spr._eeApproachAlpha ?? 1) * (spr._eeAreaOpacity ?? 1);
        if (typeof spr.setAlpha === "function") spr.setAlpha(targetAlpha);
        if (spr._padParticleEmitter) {
          if (typeof spr._padParticleEmitter.setAlpha === "function") spr._padParticleEmitter.setAlpha(targetAlpha);
          if (typeof spr._padParticleEmitter.setVisible === "function") spr._padParticleEmitter.setVisible(targetAlpha > 0.01);
        }
      }
    }
  }

  resetAlphaTriggers() {
    this._alphaForceApply = true;
    this._alphaTriggerIdx = 0;
    this._activeAlphaTweens = [];
    this._touchAlphaTriggerActivated = new Set();
    this._groupOpacity = {};
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid]) {
        if (!spr || !spr.active) continue;
        if (spr._eeActive) continue;
        const baseAlpha = spr._eeOrigAlpha ?? 1;
        const targetAlpha = baseAlpha * (spr._eeIsGlowSprite ? (spr._eeBlackGlow ? 1 : this._getGlowAlphaMultiplier()) : 1) * (spr._eeApproachAlpha ?? 1) * (spr._eeAreaOpacity ?? 1);
        if (typeof spr.setAlpha === "function") spr.setAlpha(targetAlpha);
        if (spr._padParticleEmitter) {
          if (typeof spr._padParticleEmitter.setAlpha === "function") spr._padParticleEmitter.setAlpha(1);
          if (typeof spr._padParticleEmitter.setVisible === "function") spr._padParticleEmitter.setVisible(true);
        }
      }
    }
  }

  checkRotateTriggers(playerX) {
    while (this._rotateTriggerIdx < this._rotateTriggers.length) {
      const trig = this._rotateTriggers[this._rotateTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startRotateTriggerTween(trig);
      this._rotateTriggerIdx++;
    }
  }

  checkTouchRotateTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchRotateTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._rotateTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchRotateTriggerActivated.has(uid)) continue;
      if (this._isTriggerToggledOff && this._isTriggerToggledOff(trig)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchRotateTriggerActivated.add(uid);
        this._startRotateTriggerTween(trig);
      }
    }
  }

  stepRotateTriggers(dt) {
    const dirtyGroups = this._getDirtyGroupSet();
    let i = 0;
    while (i < this._activeRotateTweens.length) {
      const anim = this._activeRotateTweens[i];
      const { trig } = anim;
      const op = anim.op;
      if (!op) {
        i++;
        continue;
      }
      const infinite = triggerIsInfinite(trig.duration);
      anim.elapsed += dt;
      const progress = triggerProgress(trig.duration, anim.elapsed);
      const curSample = triggerSample(trig.easingType, trig.easingRate, trig.duration, progress);
      const prevSample = triggerSample(trig.easingType, trig.easingRate, trig.duration, anim.prevProgress);
      const deltaRot = (curSample - prevSample) * anim.totalRad;
      anim.prevProgress = progress;
      op.rad += deltaRot;
      dirtyGroups.add(trig.targetGroup);

      if (!infinite && progress >= 1) {
        this._activeRotateTweens.splice(i, 1);
      } else {
        i++;
      }
    }
    this._applyGroupTransforms(dirtyGroups);
  }

  _startScaleTriggerTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;
    const current = this._groupScales[targetGroup] || (this._groupScales[targetGroup] = { x: 1, y: 1 });
    const sx = Number(trig.scaleX);
    const sy = Number(trig.scaleY);
    const rawX = Number.isFinite(sx) ? sx : 1;
    const rawY = Number.isFinite(sy) ? sy : 1;
    const targetX = trig.divX ? current.x / (rawX || 1) : (trig.relativeScale ? current.x * rawX : rawX);
    const targetY = trig.divY ? current.y / (rawY || 1) : (trig.relativeScale ? current.y * rawY : rawY);
    current.centerGroup = trig.centerGroup || 0;
    current.onlyMove = !!trig.onlyMove;
    this._activeScaleTweens = (this._activeScaleTweens || []).filter(anim => anim?.trig?.targetGroup !== targetGroup);
    this._activeScaleTweens.push({
      trig,
      elapsed: 0,
      prevProgress: 0,
      startX: current.x,
      startY: current.y,
      targetX,
      targetY
    });
  }

  checkScaleTriggers(playerX) {
    while (this._scaleTriggerIdx < this._scaleTriggers.length) {
      const trig = this._scaleTriggers[this._scaleTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startScaleTriggerTween(trig);
      this._scaleTriggerIdx++;
    }
  }

  checkTouchScaleTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchScaleTriggerActivated ||= new Set();
    const halfHitbox = 30 + (typeof playerSize === "number" ? playerSize : 20);
    for (const trig of this._nearTrigs(this._scaleTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchScaleTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchScaleTriggerActivated.add(uid);
        this._startScaleTriggerTween(trig);
      }
    }
  }

  stepScaleTriggers(dt) {
    if (!this._activeScaleTweens || !this._activeScaleTweens.length) return;
    const dirtyGroups = this._getDirtyGroupSet();
    let i = 0;
    while (i < this._activeScaleTweens.length) {
      const anim = this._activeScaleTweens[i];
      const { trig } = anim;
      const infinite = triggerIsInfinite(trig.duration);
      anim.elapsed += dt;
      const progress = triggerProgress(trig.duration, anim.elapsed);
      const curSample = triggerSampleClamped(trig.easingType ?? 0, trig.easingRate ?? 2, trig.duration, progress);
      anim.prevProgress = progress;
      const state = this._groupScales[trig.targetGroup] || (this._groupScales[trig.targetGroup] = { x: 1, y: 1 });
      state.x = anim.startX + (anim.targetX - anim.startX) * curSample;
      state.y = anim.startY + (anim.targetY - anim.startY) * curSample;
      state.centerGroup = trig.centerGroup || 0;
      state.onlyMove = !!trig.onlyMove;
      dirtyGroups.add(trig.targetGroup);
      if (!infinite && progress >= 1) this._activeScaleTweens.splice(i, 1);
      else i++;
    }
    this._applyGroupTransforms(dirtyGroups);
  }

  resetScaleTriggers() {
    this._scaleTriggerIdx = 0;
    this._activeScaleTweens = [];
    this._touchScaleTriggerActivated = new Set();
    const dirty = new Set();
    for (const gid in this._groupScales || {}) {
      const sc = this._groupScales[gid];
      if (sc && sc.centerGroup) dirty.add(parseInt(gid, 10));
    }
    this._groupScales = {};
    const seen = new Set();
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid] || []) {
        if (!spr || seen.has(spr)) continue;
        seen.add(spr);
        if (spr._eeBaseScaleX !== undefined) spr.scaleX = spr._eeBaseScaleX;
        if (spr._eeBaseScaleY !== undefined) spr.scaleY = spr._eeBaseScaleY;
      }
    }
    if (dirty.size) this._applyGroupTransforms(dirty);
  }

  _executeStopTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;

    this._activeMoveTweens = this._activeMoveTweens.filter(anim => anim?.trig?.targetGroup !== targetGroup);
    this._activeRotateTweens = this._activeRotateTweens.filter(anim => anim?.trig?.targetGroup !== targetGroup);
    this._activeScaleTweens = (this._activeScaleTweens || []).filter(anim => anim?.trig?.targetGroup !== targetGroup);
    this._activeFollowPlayerYTweens = this._activeFollowPlayerYTweens.filter(anim => anim?.trig?.targetGroup !== targetGroup);
    this._activeFollowTweens = this._activeFollowTweens.filter(anim => anim?.trig?.targetGroup !== targetGroup);
  }

  checkStopTriggers(playerX) {
    while (this._stopTriggerIdx < this._stopTriggers.length) {
      const trig = this._stopTriggers[this._stopTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeStopTrigger(trig);
      this._stopTriggerIdx++;
    }
  }

  checkTouchStopTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchStopTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._stopTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchStopTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchStopTriggerActivated.add(uid);
        this._executeStopTrigger(trig);
      }
    }
  }

  resetStopTriggers() {
    this._stopTriggerIdx = 0;
    this._touchStopTriggerActivated = new Set();
  }

  _startFollowPlayerYTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (triggerIsInfinite(trig.duration) && this._activeFollowPlayerYTweens.some(anim => anim && anim.trig === trig)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;
    if (!this._groupOffsets[targetGroup]) {
      this._groupOffsets[targetGroup] = { x: 0, y: 0 };
    }
    const sprites = this._getUniqueGroupSprites(targetGroup);
    let groupInitialGDY = 0, n = 0;
    for (const spr of sprites) {
      if (!spr) continue;
      const initialScreenY = spr._eeInitialBaseY !== undefined ? spr._eeInitialBaseY : (spr._origBaseY ?? spr.y);
      groupInitialGDY += (typeof b === "function" ? b(initialScreenY) : (460 - initialScreenY));
      n++;
    }
    if (n === 0) {
      const colliders = this._getUniqueGroupColliders(targetGroup);
      for (const col of colliders) {
        if (!col) continue;
        const initialWorldY = col._eeInitialBaseY !== undefined ? col._eeInitialBaseY : (col._origBaseY ?? col.y);
        groupInitialGDY += Number(initialWorldY) || 0;
        n++;
      }
    }
    groupInitialGDY = n > 0 ? groupInitialGDY / n : 0;
    this._activeFollowPlayerYTweens.push({
      trig,
      elapsed: 0,
      history: [],
      groupInitialGDY
    });
  }

  checkFollowPlayerYTriggers(playerX) {
    while (this._followPlayerYTriggerIdx < this._followPlayerYTriggers.length) {
      const trig = this._followPlayerYTriggers[this._followPlayerYTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startFollowPlayerYTween(trig);
      this._followPlayerYTriggerIdx++;
    }
  }

  checkTouchFollowPlayerYTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchFollowPlayerYTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._followPlayerYTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchFollowPlayerYTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchFollowPlayerYTriggerActivated.add(uid);
        this._startFollowPlayerYTween(trig);
      }
    }
  }

  stepFollowPlayerYTriggers(dt) {
    if (!this._activeFollowPlayerYTweens || !this._activeFollowPlayerYTweens.length) return;
    const dirtyGroups = this._getDirtyGroupSet();
    const pos = this._getMoveTriggerPlayerPosition();
    const currentPy = pos.playerY;

    let i = 0;
    while (i < this._activeFollowPlayerYTweens.length) {
      const anim = this._activeFollowPlayerYTweens[i];
      const { trig } = anim;
      anim.elapsed += dt;

      anim.history.push({ time: anim.elapsed, y: currentPy });
      const targetTime = anim.elapsed - trig.delay;
      while (anim.history.length > 2 && anim.history[1].time <= targetTime) {
        anim.history.shift();
      }
      let targetPlayerY = anim.history[0]?.y ?? currentPy;
      if (anim.history.length >= 2 && anim.history[0].time <= targetTime && targetTime <= anim.history[1].time) {
        const t0 = anim.history[0].time;
        const t1 = anim.history[1].time;
        const span = t1 - t0;
        const alpha = span > 0 ? (targetTime - t0) / span : 0;
        targetPlayerY = anim.history[0].y + (anim.history[1].y - anim.history[0].y) * alpha;
      }

      if (!this._groupOffsets[trig.targetGroup]) {
        this._groupOffsets[trig.targetGroup] = { x: 0, y: 0 };
      }
      const off = this._groupOffsets[trig.targetGroup];

      const currentGDY = anim.groupInitialGDY - off.y;
      const targetGDY = targetPlayerY + trig.offset;
      const diffGD = targetGDY - currentGDY;

      const rate = Math.min(1.0, Math.max(0.0, dt * 60.0 * trig.speed));
      let stepGD = diffGD * rate;
      if (trig.maxSpeed > 0) {
        const maxStep = trig.maxSpeed * dt * 60.0;
        if (Math.abs(stepGD) > maxStep) {
          stepGD = Math.sign(stepGD) * maxStep;
        }
      }

      off.y -= stepGD;

      dirtyGroups.add(trig.targetGroup);

      if (!triggerIsInfinite(trig.duration) && anim.elapsed >= trig.duration) {
        this._activeFollowPlayerYTweens.splice(i, 1);
      } else {
        i++;
      }
    }
    this._applyGroupTransforms(dirtyGroups);
  }

  resetFollowPlayerYTriggers() {
    this._followPlayerYTriggerIdx = 0;
    this._activeFollowPlayerYTweens = [];
    this._touchFollowPlayerYTriggerActivated = new Set();
  }

  _startFollowTriggerTween(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (triggerIsInfinite(trig.duration) && this._activeFollowTweens.some(anim => anim && anim.trig === trig)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    const followGroup = parseInt(trig.followGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0 || !Number.isFinite(followGroup) || followGroup <= 0) return;

    const baseFollowOff = this._groupOffsets[followGroup] ? { ...this._groupOffsets[followGroup] } : { x: 0, y: 0 };
    this._activeFollowTweens.push({
      trig,
      elapsed: 0,
      lastFollowX: baseFollowOff.x,
      lastFollowY: baseFollowOff.y
    });
    if (!this._groupOffsets[targetGroup]) {
      this._groupOffsets[targetGroup] = { x: 0, y: 0 };
    }
  }

  checkFollowTriggers(playerX) {
    while (this._followTriggerIdx < this._followTriggers.length) {
      const trig = this._followTriggers[this._followTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._startFollowTriggerTween(trig);
      this._followTriggerIdx++;
    }
  }

  checkTouchFollowTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchFollowTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._followTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup},${trig.followGroup}`;
      if (this._touchFollowTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchFollowTriggerActivated.add(uid);
        this._startFollowTriggerTween(trig);
      }
    }
  }

  stepFollowTriggers(dt) {
    if (!this._activeFollowTweens || !this._activeFollowTweens.length) return;
    const dirtyGroups = this._getDirtyGroupSet();

    let i = 0;
    while (i < this._activeFollowTweens.length) {
      const anim = this._activeFollowTweens[i];
      const { trig } = anim;
      anim.elapsed += dt;

      const curFollowOff = this._groupOffsets[trig.followGroup] || { x: 0, y: 0 };
      const deltaX = (curFollowOff.x - anim.lastFollowX) * trig.xMod;
      const deltaY = (curFollowOff.y - anim.lastFollowY) * trig.yMod;

      anim.lastFollowX = curFollowOff.x;
      anim.lastFollowY = curFollowOff.y;

      if (!this._groupOffsets[trig.targetGroup]) {
        this._groupOffsets[trig.targetGroup] = { x: 0, y: 0 };
      }
      const off = this._groupOffsets[trig.targetGroup];
      off.x += deltaX;
      off.y += deltaY;

      dirtyGroups.add(trig.targetGroup);

      if (!triggerIsInfinite(trig.duration) && anim.elapsed >= trig.duration) {
        this._activeFollowTweens.splice(i, 1);
      } else {
        i++;
      }
    }
    this._applyGroupTransforms(dirtyGroups);
  }

  resetFollowTriggers() {
    this._followTriggerIdx = 0;
    this._activeFollowTweens = [];
    this._touchFollowTriggerActivated = new Set();
  }

  _activateToggleOrb(orb) {
    const raw = orb?._raw || {};
    this._executeToggleTrigger({
      uid: orb._eeObjectId,
      targetGroup: parseInt(raw[51] ?? raw["51"] ?? 0, 10),
      activate: String(raw[56] ?? raw["56"] ?? "0") === "1"
    });
  }

  _executeToggleTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const targetGroup = parseInt(trig.targetGroup ?? 0, 10);
    if (!Number.isFinite(targetGroup) || targetGroup <= 0) return;
    const activate = !!trig.activate;
    this._alphaForceApply = true;
    this._colorDirty = true;
    this._groupToggledOff ||= {};
    if (activate) {
      delete this._groupToggledOff[targetGroup];
    } else {
      this._groupToggledOff[targetGroup] = true;
    }

    const sprites = this._getAllGroupSprites(targetGroup);
    const colliders = this._getUniqueGroupColliders(targetGroup);

    for (const spr of sprites) {
      if (!spr) continue;
      spr._eeToggledOffGroups ||= new Set();
      if (activate) {
        spr._eeToggledOffGroups.delete(targetGroup);
      } else {
        spr._eeToggledOffGroups.add(targetGroup);
      }
      const guideHidden = (spr._eePortalGuide && window.enablePortalGuide === false) || (spr._eeOrbGuide && window.enableOrbGuide === false) || spr._beastStaticHidden === true;
      const isVisible = !guideHidden && spr._eeToggledOffGroups.size === 0;
      if (typeof spr.setVisible === "function") spr.setVisible(isVisible);
      spr.active = isVisible;
    }

    for (const col of colliders) {
      if (!col) continue;
      col._eeToggledOffGroups ||= new Set();
      if (activate) {
        col._eeToggledOffGroups.delete(targetGroup);
      } else {
        col._eeToggledOffGroups.add(targetGroup);
      }
      const isEnabled = col._eeToggledOffGroups.size === 0;
      col.disabled = !isEnabled;
      col.active = isEnabled;
    }
  }

  checkToggleTriggers(playerX) {
    while (this._toggleTriggerIdx < this._toggleTriggers.length) {
      const trig = this._toggleTriggers[this._toggleTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeToggleTrigger(trig);
      this._toggleTriggerIdx++;
    }
  }

  checkAnimationTriggers(playerX) {
    while (this._animationTriggerIdx < this._animationTriggers.length) {
      const trig = this._animationTriggers[this._animationTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeAnimationTrigger(trig);
      this._animationTriggerIdx++;
    }
  }

  checkTouchAnimationTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchAnimationTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._animationTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.animateId}`;
      if (this._touchAnimationTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchAnimationTriggerActivated.add(uid);
        this._executeAnimationTrigger(trig);
      }
    }
  }

  _executeAnimationTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (!Number.isFinite(trig.targetGroup) || trig.targetGroup <= 0) return;
    const sprites = this._groupSprites[trig.targetGroup];
    if (!Array.isArray(sprites)) return;
    const records = new Set();
    for (const spr of sprites) {
      if (spr && spr._beastRecord) records.add(spr._beastRecord);
    }
    const states = [];
    for (const record of records) {
      if (record && record.state) states.push(record.state);
    }
    if (typeof window.BeastAnim.commandMany === "function") {
      window.BeastAnim.commandMany(states, trig.animateId);
    } else {
      for (const state of states) window.BeastAnim.command(state, trig.animateId);
    }
  }

  resetAnimationTriggers() {
    this._animationTriggerIdx = 0;
    this._touchAnimationTriggerActivated = new Set();
    for (const beast of this._beastSprites) {
      if (beast.state) window.BeastAnim.defaultBase(beast.state);
    }
  }

  checkTouchToggleTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchToggleTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._toggleTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchToggleTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchToggleTriggerActivated.add(uid);
        this._executeToggleTrigger(trig);
      }
    }
  }

  resetToggleTriggers() {
    this._toggleTriggerIdx = 0;
    this._touchToggleTriggerActivated = new Set();
    this._groupToggledOff = {};

    const seenSprites = new Set();
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid]) {
        if (!spr || seenSprites.has(spr)) continue;
        seenSprites.add(spr);
        if (spr._eeToggledOffGroups) spr._eeToggledOffGroups.clear();
        const guideHidden = (spr._eePortalGuide && window.enablePortalGuide === false) || (spr._eeOrbGuide && window.enableOrbGuide === false) || spr._beastStaticHidden === true;
        if (typeof spr.setVisible === "function") spr.setVisible(!guideHidden);
        spr.active = !guideHidden;
      }
    }

    const seenColliders = new Set();
    for (const gid in this._groupColliders) {
      for (const col of this._groupColliders[gid]) {
        if (!col || seenColliders.has(col)) continue;
        seenColliders.add(col);
        if (col._eeToggledOffGroups) col._eeToggledOffGroups.clear();
        col.disabled = false;
        col.active = true;
      }
    }
  }

  _executeShakeTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const rawDur = Number(trig.duration);
    const infinite = triggerIsInfinite(rawDur);
    const dur = infinite ? Infinity : triggerDuration(rawDur);
    const str = Math.max(0, Number(trig.strength) || 0);
    if ((!infinite && dur <= 0) || str <= 0) return;
    const iv = Math.max(0, Number(trig.interval) || 0);
    this._shakeState = {
      strength: str,
      endTime: infinite ? Infinity : (this._scene?._physicsTick || 0) * u * 1000 + dur * 1000,
      tickBased: true,
      interval: iv,
      lastStepTime: -Infinity
    };
  }

  applyShakeToOffsets(nowMs) {
    const s = this._shakeState;
    if (!s) return;
    if (s.tickBased) nowMs = (this._scene?._physicsTick || 0) * u * 1000;
    if (nowMs > s.endTime) {
      this._shakeState = null;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      return;
    }
    if (nowMs - s.lastStepTime >= s.interval * 1000) {
      this.shakeOffsetX = (Math.random() * 2 - 1) * s.strength;
      this.shakeOffsetY = (Math.random() * 2 - 1) * s.strength;
      s.lastStepTime = nowMs;
    }
  }

  checkShakeTriggers(playerX) {
    while (this._shakeTriggerIdx < this._shakeTriggers.length) {
      const trig = this._shakeTriggers[this._shakeTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._executeShakeTrigger(trig);
      this._shakeTriggerIdx++;
    }
  }

  checkTouchShakeTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchShakeTriggerActivated ||= new Set();

    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;

    for (const trig of this._nearTrigs(this._shakeTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.duration}`;
      if (this._touchShakeTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchShakeTriggerActivated.add(uid);
        this._executeShakeTrigger(trig);
      }
    }
  }

  checkPlayerVisibilityTriggers(playerX) {
    while (this._playerVisTriggerIdx < this._playerVisTriggers.length) {
      const trig = this._playerVisTriggers[this._playerVisTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this.playerHidden = trig.hide;
      this._playerVisTriggerIdx++;
    }
  }

  checkTouchPlayerVisibilityTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._playerVisTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.hide}`;
      if (this._touchPlayerVisActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchPlayerVisActivated.add(uid);
        this.playerHidden = trig.hide;
      }
    }
  }

  resetPlayerVisibilityTriggers() {
    this._playerVisTriggerIdx = 0;
    this._touchPlayerVisActivated = new Set();
    this.playerHidden = false;
  }

  resetShakeTriggers() {
    this._shakeTriggerIdx = 0;
    this._touchShakeTriggerActivated = new Set();
    this._shakeState = null;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  isGroupToggledOff(groupId) {
    const targetGroup = parseInt(groupId ?? 0, 10);
    return targetGroup > 0 && Boolean(this._groupToggledOff?.[targetGroup]);
  }

  _armOnDeathTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (!this._armedOnDeathTriggers.includes(trig)) {
      this._armedOnDeathTriggers.push(trig);
    }
  }

  _executeOnDeathTrigger(trig, colorManager) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (trig.activate) {
      this._activateSpawnedGroup(trig.targetGroup, colorManager);
      this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
    } else {
      this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
    }
  }

  triggerOnDeath(colorManager) {
    for (const trig of this._armedOnDeathTriggers) {
      this._executeOnDeathTrigger(trig, colorManager);
    }
  }

  checkOnDeathTriggers(playerX) {
    while (this._onDeathTriggerIdx < this._onDeathTriggers.length) {
      const trig = this._onDeathTriggers[this._onDeathTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) {
        this._armOnDeathTrigger(trig);
      }
      this._onDeathTriggerIdx++;
    }
  }

  checkTouchOnDeathTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchOnDeathTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._onDeathTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchOnDeathTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchOnDeathTriggerActivated.add(uid);
        this._armOnDeathTrigger(trig);
      }
    }
  }

  resetOnDeathTriggers() {
    this._onDeathTriggerIdx = 0;
    this._armedOnDeathTriggers = [];
    this._touchOnDeathTriggerActivated = new Set();
  }

  _armTouchTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (!this._activeTouchTriggers.includes(trig)) {
      this._activeTouchTriggers.push(trig);
    }
  }

  checkTouchTriggers(playerX) {
    while (this._touchTriggerIdx < this._touchTriggers.length) {
      const trig = this._touchTriggers[this._touchTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) {
        this._armTouchTrigger(trig);
      }
      this._touchTriggerIdx++;
    }
  }

  checkTouchTouchTriggers(playerX, playerY) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchTouchTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._touchTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchTouchTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchTouchTriggerActivated.add(uid);
        this._armTouchTrigger(trig);
      }
    }
  }

  stepTouchTriggers(p1Holding, p1Pressed, p2Holding, p2Pressed, colorManager) {
    const isHolding = Boolean(p1Holding || p2Holding);
    const isPressed = Boolean((p1Pressed && !this._touchTriggerPressed1) || (p2Pressed && !this._touchTriggerPressed2));
    this._touchTriggerPressed1 = Boolean(p1Pressed || (p1Holding && this._touchTriggerPressed1));
    this._touchTriggerPressed2 = Boolean(p2Pressed || (p2Holding && this._touchTriggerPressed2));
    for (const trig of this._activeTouchTriggers) {
      if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      if (trig.holdMode) {
        if (isHolding && !trig._holding) {
          trig._holding = true;
          if (trig.toggleType === 2) {
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
          } else {
            this._activateSpawnedGroup(trig.targetGroup, colorManager);
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
          }
        } else if (!isHolding && trig._holding) {
          trig._holding = false;
          if (trig.toggleType === 2) {
            this._activateSpawnedGroup(trig.targetGroup, colorManager);
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
          } else {
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
          }
        }
      } else {
        if (isPressed) {
          if (trig.toggleType === 1) {
            this._activateSpawnedGroup(trig.targetGroup, colorManager);
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
          } else if (trig.toggleType === 2) {
            this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
          } else {
            const isCurrentlyOff = Boolean(this._groupToggledOff?.[trig.targetGroup]);
            if (isCurrentlyOff) {
              this._activateSpawnedGroup(trig.targetGroup, colorManager);
              this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
            } else {
              this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
            }
          }
        }
      }
    }
  }

  isTouchTriggerDualMode() {
    for (const trig of this._touchTriggers) {
      if (trig && trig.dualTouch) return true;
    }
    return false;
  }

  resetTouchTriggers() {
    this._touchTriggerIdx = 0;
    this._touchTriggerPressed1 = false;
    this._touchTriggerPressed2 = false;
    for (const trig of this._activeTouchTriggers) {
      if (trig) trig._holding = false;
    }
    this._activeTouchTriggers = [];
    this._touchTouchTriggerActivated = new Set();
  }

  _executePickupTrigger(trig, colorManager) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const itemId = parseInt(trig.itemId ?? 0, 10);
    if (!itemId) return;
    const count = parseInt(trig.count ?? 1, 10) || 0;
    const current = this._itemCounts[itemId] || 0;
    let next;
    if (trig.multiplyDivide === 1) next = Math.round(current * (Number(trig.modifier) || 1));
    else if (trig.multiplyDivide === 2) next = Number(trig.modifier) ? Math.round(current / Number(trig.modifier)) : current;
    else if (trig.override) next = count;
    else next = current + (trig.subtract ? -count : count);
    this._setItemCount(itemId, next);
  }

  checkPickupTriggers(playerX, colorManager) {
    while (this._pickupTriggerIdx < this._pickupTriggers.length) {
      const trig = this._pickupTriggers[this._pickupTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) {
        this._executePickupTrigger(trig, colorManager);
      }
      this._pickupTriggerIdx++;
    }
  }

  checkTouchPickupTriggers(playerX, playerY, colorManager) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchPickupTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._pickupTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.itemId}`;
      if (this._touchPickupTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchPickupTriggerActivated.add(uid);
        this._executePickupTrigger(trig, colorManager);
      }
    }
  }

  resetPickupTriggers() {
    this._pickupTriggerIdx = 0;
    this._touchPickupTriggerActivated = new Set();
    this._itemCounts = {};
    this._persistentItemFlags = this._persistentItemFlags || {};
    this._updateCounterLabels();
  }

  _armCountTrigger(trig, colorManager) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (!this._activeCountTriggers.includes(trig)) {
      this._activeCountTriggers.push(trig);
    }
    this._evaluateCountTrigger(trig, colorManager);
  }

  _evaluateCountTrigger(trig, colorManager) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const current = this._itemCounts[trig.itemId] || 0;
    if (current >= trig.targetCount) {
      if (trig.activate) {
        this._activateSpawnedGroup(trig.targetGroup, colorManager);
        this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
      } else {
        this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
      }
      if (!trig.multiActivate) {
        const idx = this._activeCountTriggers.indexOf(trig);
        if (idx !== -1) this._activeCountTriggers.splice(idx, 1);
      }
    }
  }

  _checkCountTriggers(itemId, colorManager) {
    for (let i = this._activeCountTriggers.length - 1; i >= 0; i--) {
      const trig = this._activeCountTriggers[i];
      if (!trig || (itemId !== undefined && trig.itemId !== itemId)) continue;
      this._evaluateCountTrigger(trig, colorManager);
    }
  }

  checkCountTriggers(playerX, colorManager) {
    while (this._countTriggerIdx < this._countTriggers.length) {
      const trig = this._countTriggers[this._countTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) {
        this._armCountTrigger(trig, colorManager);
      }
      this._countTriggerIdx++;
    }
  }

  checkTouchCountTriggers(playerX, playerY, colorManager) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchCountTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._countTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchCountTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchCountTriggerActivated.add(uid);
        this._armCountTrigger(trig, colorManager);
      }
    }
  }

  resetCountTriggers() {
    this._countTriggerIdx = 0;
    this._activeCountTriggers = [];
    this._touchCountTriggerActivated = new Set();
  }

  _armCollisionTrigger(trig) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    if (!trig.blockA || !trig.blockB || !(trig.targetGroup > 0)) return;
    if (this._activeCollisionTriggers.some(entry => entry.trig === trig)) return;
    this._activeCollisionTriggers.push({ trig, colliding: false });
  }

  checkCollisionTriggers(playerX) {
    while (this._collisionTriggerIdx < this._collisionTriggers.length) {
      const trig = this._collisionTriggers[this._collisionTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) this._armCollisionTrigger(trig);
      this._collisionTriggerIdx++;
    }
  }

  _isCollisionBlockEnabled(block) {
    const off = this._groupToggledOff;
    if (!off) return true;
    const ids = this._getObjectGroupIds(block);
    for (let i = 0; i < ids.length; i++) if (off[ids[i]]) return false;
    return true;
  }

  _collisionBlocksTouch(idA, idB) {
    const scratch = this._collisionScratch || (this._collisionScratch = { x: 0, y: 0 });
    const blocks = this._collisionBlocks;
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i];
      if (a.blockId !== idA || !this._isCollisionBlockEnabled(a)) continue;
      this._getCombinedGroupOffset(a, scratch);
      const ax = a.x + scratch.x;
      const ay = a.y + scratch.y;
      for (let j = 0; j < blocks.length; j++) {
        const b = blocks[j];
        if (b === a || b.blockId !== idB || (!a.dynamic && !b.dynamic) || !this._isCollisionBlockEnabled(b)) continue;
        this._getCombinedGroupOffset(b, scratch);
        const reach = a.half + b.half;
        if (Math.abs(ax - (b.x + scratch.x)) < reach && Math.abs(ay - (b.y + scratch.y)) < reach) return true;
      }
    }
    return false;
  }

  updateCollisionTriggers() {
    const active = this._activeCollisionTriggers;
    if (!active || !active.length) return;
    for (let i = 0; i < active.length; i++) {
      const entry = active[i];
      const trig = entry.trig;
      if (this._isTriggerToggledOff(trig)) continue;
      const touching = this._collisionBlocksTouch(trig.blockA, trig.blockB);
      if (touching === entry.colliding) continue;
      entry.colliding = touching;
      if (touching !== trig.onExit) {
        this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: trig.activate });
      }
    }
  }

  resetCollisionTriggers() {
    this._collisionTriggerIdx = 0;
    this._activeCollisionTriggers = [];
  }

  _executeInstantCountTrigger(trig, colorManager) {
    if (!trig || !this._isTriggerSaveObjectLive(trig.uid)) return;
    const current = this._itemCounts[trig.itemId] || 0;
    let matched = false;
    if (trig.comparison === 1) {
      matched = current > trig.targetCount;
    } else if (trig.comparison === 2) {
      matched = current < trig.targetCount;
    } else {
      matched = current === trig.targetCount;
    }
    if (matched) {
      if (trig.activate) {
        this._activateSpawnedGroup(trig.targetGroup, colorManager);
        this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: true });
      } else {
        this._executeToggleTrigger({ targetGroup: trig.targetGroup, activate: false });
      }
    }
  }

  checkInstantCountTriggers(playerX, colorManager) {
    while (this._instantCountTriggerIdx < this._instantCountTriggers.length) {
      const trig = this._instantCountTriggers[this._instantCountTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered && !trig.touchTriggered) {
        this._executeInstantCountTrigger(trig, colorManager);
      }
      this._instantCountTriggerIdx++;
    }
  }

  checkTouchInstantCountTriggers(playerX, playerY, colorManager) {
    const px = Number(playerX) || 0;
    const py = Number(playerY) || 0;
    this._touchInstantCountTriggerActivated ||= new Set();
    const playerHalfSize = (typeof playerSize === "number" ? playerSize : 20);
    const halfHitbox = 30 + playerHalfSize;
    for (const trig of this._nearTrigs(this._instantCountTriggers, px, halfHitbox)) {
      if (!trig || !trig.touchTriggered || trig.spawnTriggered || !this._isTriggerSaveObjectLive(trig.uid)) continue;
      const uid = trig.uid ?? `${trig.x},${trig.y},${trig.targetGroup}`;
      if (this._touchInstantCountTriggerActivated.has(uid)) continue;
      if (Math.abs(px - trig.x) <= halfHitbox && Math.abs(py - (trig.y ?? 0)) <= halfHitbox) {
        this._touchInstantCountTriggerActivated.add(uid);
        this._executeInstantCountTrigger(trig, colorManager);
      }
    }
  }

  resetInstantCountTriggers() {
    this._instantCountTriggerIdx = 0;
    this._touchInstantCountTriggerActivated = new Set();
  }

  resetRotateTriggers() {
    this._rotateTriggerIdx = 0;
    this._activeRotateTweens = [];
    this._touchRotateTriggerActivated = new Set();
    this._groupRotations = {};
    const seenSprites = new Set();
    for (const gid in this._groupSprites) {
      for (const spr of this._groupSprites[gid]) {
        if (!spr || !spr.active || seenSprites.has(spr)) continue;
        seenSprites.add(spr);
        if (spr._eeInitialWorldX !== undefined) {
          spr.x = spr._eeInitialWorldX + (spr._eeVisOffX || 0);
          spr._eeWorldX = spr._eeInitialWorldX;
          spr._origWorldX = spr._eeInitialWorldX;
          spr._eeMoveBaseWorldX = spr._eeInitialWorldX;
        }
        if (spr._eeInitialBaseY !== undefined) {
          spr.y = spr._eeInitialBaseY + (spr._eeVisOffY || 0);
          spr._eeBaseY = spr._eeInitialBaseY;
          spr._origBaseY = spr._eeInitialBaseY;
          spr._eeMoveBaseBaseY = spr._eeInitialBaseY;
        }
        if (spr._eeInitialRotationRad !== undefined) spr.rotation = spr._eeInitialRotationRad;
        this._refreshSpriteSection(spr);
      }
    }

    const seenColliders = new Set();
    for (const gid in this._groupColliders) {
      for (const col of this._groupColliders[gid]) {
        if (!col || seenColliders.has(col)) continue;
        seenColliders.add(col);
        if (col._eeInitialBaseX !== undefined) {
          col.x = col._eeInitialBaseX;
          col._baseX = col._eeInitialBaseX;
          col._origBaseX = col._eeInitialBaseX;
          col._eeMoveBaseX = col._eeInitialBaseX;
        }
        if (col._eeInitialBaseY !== undefined) {
          col.y = col._eeInitialBaseY;
          col._baseY = col._eeInitialBaseY;
          col._origBaseY = col._eeInitialBaseY;
          col._eeMoveBaseY = col._eeInitialBaseY;
        }
        if (col._eeInitialRotationDegrees !== undefined) {
          col.rotationDegrees = col._eeInitialRotationDegrees;
          col._baseRotationDegrees = col._eeInitialRotationDegrees;
          col._origRotationDegrees = col._eeInitialRotationDegrees;
        }
        this._refreshCollisionSection(col);
      }
    }
  }

  checkPulseTriggers(playerX) {
    if (window.enableLDM) return;
    while (this._pulseTriggerIdx < this._pulseTriggers.length) {
      const trig = this._pulseTriggers[this._pulseTriggerIdx];
      if (trig.x > playerX) break;
      if (!trig.spawnTriggered) this._startPulseTrigger(trig);
      this._pulseTriggerIdx++;
    }
  }
  stepPulseTriggers(dt, colorManager) {
    if (window.enableLDM) return;
    if (!this._activePulses.length) return;
    const groupOps = this._pulseGroupOps || (this._pulseGroupOps = new Map());
    const channelOps = this._pulseChannelOps || (this._pulseChannelOps = new Map());
    groupOps.clear();
    channelOps.clear();
    let i = 0;
    while (i < this._activePulses.length) {
      const pulse = this._activePulses[i];
      const { trig } = pulse;
      pulse.elapsed += dt;
      const { fadeIn, hold, fadeOut } = trig;
      let intensity = 0;
      const t = pulse.elapsed;
      if (t < fadeIn) { intensity = fadeIn > 0 ? t / fadeIn : 1; }
      else if (t < fadeIn + hold) { intensity = 1; }
      else if (t < fadeIn + hold + fadeOut) { intensity = fadeOut > 0 ? 1 - (t - fadeIn - hold) / fadeOut : 0; }
      const finished = pulse.elapsed >= pulse.totalDuration;
      if (trig.targetType === 1 && trig.targetGroup > 0) {
        if (this._groupSprites[trig.targetGroup]) {
          groupOps.delete(trig.targetGroup);
          groupOps.set(trig.targetGroup, finished || intensity <= 0.01 ? null : { trig, intensity: Math.min(1, intensity) });
        }
      } else if (trig.targetType === 0 && trig.targetChannel > 0 && colorManager) {
        let op = channelOps.get(trig.targetChannel);
        if (!op) {
          op = this._takePulseOp(trig.targetChannel);
          channelOps.set(trig.targetChannel, op);
        }
        if (intensity > 0.01) {
          const baseColor = colorManager.getColor(trig.targetChannel);
          const r = Math.min(255, Math.round(baseColor.r + (trig.color.r - baseColor.r) * intensity));
          const g = Math.min(255, Math.round(baseColor.g + (trig.color.g - baseColor.g) * intensity));
          const b = Math.min(255, Math.round(baseColor.b + (trig.color.b - baseColor.b) * intensity));
          op.hex = (r << 16) | (g << 8) | b;
          op.pulsed = true;
        }
        if (finished) op.pulsed = false;
      } else if (finished && trig.targetType === 0 && trig.targetChannel > 0) {
        let op = channelOps.get(trig.targetChannel);
        if (!op) {
          op = this._takePulseOp(trig.targetChannel);
          channelOps.set(trig.targetChannel, op);
        }
        op.pulsed = false;
      }
      if (finished) {
        this._activePulses.splice(i, 1);
      } else { i++; }
    }
    if (groupOps.size) this._colorDirty = true;
    const pulseBaseByChannel = new Map();
    for (const [groupId, op] of groupOps) {
      const sprites = this._groupSprites[groupId];
      if (!sprites) continue;
      for (const spr of sprites) {
        if (!spr || !spr.active || spr._cantColor || typeof spr.setTint !== "function") continue;
        const ch = spr._eeColorChannel;
        if (!op) {
          if (!spr._eePulsed) continue;
          spr._eePulsed = false;
          if (ch && colorManager) this._applyChannelTint(spr, ch, colorManager.getHex(ch), colorManager);
          else if (spr._isBlack) spr.setTint(0);
          else spr.clearTint();
          continue;
        }
        let base;
        if (ch && colorManager) {
          base = pulseBaseByChannel.get(ch);
          if (!base) {
            base = colorManager.getColor(ch);
            pulseBaseByChannel.set(ch, base);
          }
        } else {
          base = spr._isBlack ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
        }
        const { trig, intensity } = op;
        const target = trig.hsv
          ? applyChannelHsv(trig.copySource > 0 && colorManager ? colorManager.getColor(trig.copySource) : base, trig.hsv)
          : trig.color;
        const r = Math.round(base.r + (target.r - base.r) * intensity);
        const g = Math.round(base.g + (target.g - base.g) * intensity);
        const b = Math.round(base.b + (target.b - base.b) * intensity);
        spr.setTint((r << 16) | (g << 8) | b);
        spr._eePulsed = true;
      }
    }
    const canLimitToVisible = this._visMinSec >= 0 && this._visMaxSec >= this._visMinSec;
    let visibleOps = null;
    if (canLimitToVisible) {
      for (const [channel, op] of channelOps) {
        if (op.hex === null || !op.pulsed) continue;
        if (!visibleOps) {
          visibleOps = this._pulseVisibleOps || (this._pulseVisibleOps = new Map());
          visibleOps.clear();
        }
        visibleOps.set(String(channel), op);
        channelOps.delete(channel);
      }
    }
    if (visibleOps) {
      this._ensureColorChannelIndex();
      const stamp = this._colorIndexStamp;
      this._forEachVisibleColorSprite((spr) => {
        if (!spr || spr._eeTintStamp !== stamp || !spr.active) return;
        if (this._isSpriteHidden(spr)) return;
        const chans = spr._eeTintChannels;
        for (let i = 0; i < chans.length; i++) {
          const op = visibleOps.get(chans[i]);
          if (!op) continue;
          if (typeof spr.setTint === "function") spr.setTint(op.hex);
          spr._eePulsed = true;
        }
      });
    }
    for (const [channel, op] of channelOps) {
      if (!op.pulsed) this._colorDirty = true;
      const chSprites = this._colorChannelSprites[channel];
      if (!chSprites) continue;
      for (const spr of chSprites) {
        if (!spr || !spr.active) continue;
        if (op.hex !== null && typeof spr.setTint === "function") {
          if (!op.pulsed || !this._isSpriteHidden(spr)) spr.setTint(op.hex);
        }
        if (op.hex !== null || !op.pulsed) spr._eePulsed = op.pulsed;
      }
    }
  }
  _takePulseOp(channel) {
    const pool = this._pulseOpPool || (this._pulseOpPool = new Map());
    let op = pool.get(channel);
    if (!op) {
      op = { hex: null, pulsed: false };
      pool.set(channel, op);
    }
    op.hex = null;
    op.pulsed = false;
    return op;
  }

  resetPulseTriggers() {
    this._colorDirty = true;
    this._scene?._colorManager?.clearPulses?.();
    this._pulseTriggerIdx = 0;
    this._activePulses = [];
    for (const gid in this._groupSprites || {}) {
      for (const spr of this._groupSprites[gid] || []) {
        if (!spr || !spr._eePulsed) continue;
        if (typeof spr.clearTint === "function") spr.clearTint();
        spr._eePulsed = false;
      }
    }
  }

  applyColorChannels(colorManager, onlyVisible = false) {
    if (onlyVisible && this._visMinSec >= 0 && this._visMaxSec >= this._visMinSec) {
      this._applyVisibleColorChannels(colorManager);
      return;
    }
    for (const chId in this._colorChannelSprites) {
      const sprites = this._colorChannelSprites[chId];
      if (!sprites || !sprites.length) continue;
      const hex = colorManager.getHex(parseInt(chId, 10));
      for (const spr of sprites) {
        if (!spr || !spr.active) continue;
        if (onlyVisible && this._isSpriteHidden(spr)) continue;
        this._applyChannelTint(spr, chId, hex, colorManager);
        this._applyChannelAlpha(spr, colorManager);
      }
    }
  }

  _applyChannelAlpha(spr, colorManager) {
    if (!spr || spr._eeActive || spr._eeAudioScale || spr._beastManaged) return;
    const ch = spr._eeColorChannel;
    if (!ch || !colorManager || typeof colorManager.getOpacity !== "function") return;
    const chOp = colorManager.getOpacity(ch);
    if (chOp === 1 && !spr._eeChannelAlphaApplied) return;
    spr._eeChannelAlphaApplied = true;
    const alpha = this._getGroupOpacityForSprite(spr);
    if (spr.alpha !== alpha) spr.alpha = alpha;
  }

  _applyChannelTint(spr, chId, hex, colorManager) {
    if (spr._cantColor) return;
    if (spr._eePulsed) return;
    if (spr._eeAudioScale && !spr._eeAudioTintable) return;
    if (spr._isBlack && !spr._canColor && !spr._eeBlackGlow) return;
    if (spr._blackDefault && !spr._eeBlackGlow) return;
    if (spr._isSaw && spr._SawColor !== undefined) {
      const sawHex = colorManager.getHex(spr._SawColor);
      if (typeof spr.setTint === "function" && spr.tintTopLeft !== sawHex) spr.setTint(sawHex);
      return;
    }
    if (spr._isSaw && !spr._eeBlackGlow) return;
    if (spr._eeLighter) hex = this._lighterHex(hex);
    if (spr._eeHsv) hex = this._applyObjectHsv(spr, hex);
    if (spr._eeBlackGlow && (hex & 0xffffff) === 0) hex = 0xffffff;
    if (typeof spr.setTint === "function" && spr.tintTopLeft !== hex) spr.setTint(hex);
  }

  _lighterHex(hex) {
    this._lighterCache ||= new Map();
    const cached = this._lighterCache.get(hex);
    if (cached !== undefined) return cached;
    const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const h = rgbToHsv(r, g, b).h;
    const sat = Math.max(0.0001, Math.min(1, (max === 0 ? 0 : (max - min) / max) * 0.65));
    const val = Math.max(0.0001, Math.min(1, max + 0.15));
    const c = val * sat;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = val - c;
    let rr = 0, gg = 0, bb = 0;
    if (h < 60) { rr = c; gg = x; }
    else if (h < 120) { rr = x; gg = c; }
    else if (h < 180) { gg = c; bb = x; }
    else if (h < 240) { gg = x; bb = c; }
    else if (h < 300) { rr = x; bb = c; }
    else { rr = c; bb = x; }
    const out = (Math.trunc((rr + m) * 255) << 16) | (Math.trunc((gg + m) * 255) << 8) | Math.trunc((bb + m) * 255);
    if (this._lighterCache.size > 4096) this._lighterCache.clear();
    this._lighterCache.set(hex, out);
    return out;
  }

  _applyObjectHsv(spr, hex) {
    if (spr._eeHsvIn === hex) return spr._eeHsvOut;
    const shifted = applyChannelHsv({ r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255 }, spr._eeHsv);
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    const out = (clamp(shifted.r) << 16) | (clamp(shifted.g) << 8) | clamp(shifted.b);
    spr._eeHsvIn = hex;
    spr._eeHsvOut = out;
    return out;
  }

  _ensureColorChannelIndex() {
    const channels = this._colorChannelSprites;
    let total = 0;
    for (const chId in channels) total += channels[chId] ? channels[chId].length : 0;
    if (this._colorIndexSrc === channels && this._colorIndexTotal === total) return;
    const stamp = (this._colorIndexStamp || 0) + 1;
    const unsectioned = [];
    const watch = new Set();
    for (const chId in channels) {
      const sprites = channels[chId];
      if (!sprites) continue;
      watch.add(chId);
      for (const spr of sprites) {
        if (!spr) continue;
        if (spr._eeTintStamp !== stamp) {
          spr._eeTintStamp = stamp;
          spr._eeTintChannels = [];
          if (!Number.isInteger(spr._eeSectionIndex)) unsectioned.push(spr);
        }
        spr._eeTintChannels.push(chId);
        if (spr._SawColor !== undefined) watch.add(String(spr._SawColor));
      }
    }
    this._colorIndexStamp = stamp;
    this._colorIndexSrc = channels;
    this._colorIndexTotal = total;
    this._unsectionedColorSprites = unsectioned;
    this._colorWatchChannels = [...watch];
    this._colorDirty = true;
  }

  _advanceColorRefresh(tintSprite) {
    let budget = 1500;
    while (budget > 0) {
      if (this._colorRefreshSec > this._visMaxSec) {
        const loose = this._unsectionedColorSprites;
        for (let i = 0; i < loose.length; i++) tintSprite(loose[i]);
        this._colorRefreshActive = false;
        return;
      }
      const section = this._sections[this._colorRefreshSec];
      if (!section) {
        this._colorRefreshSec++;
        this._colorRefreshIdx = 0;
        continue;
      }
      const end = Math.min(section.length, this._colorRefreshIdx + budget);
      for (let j = this._colorRefreshIdx; j < end; j++) tintSprite(section[j]);
      budget -= end - this._colorRefreshIdx;
      this._colorRefreshIdx = end;
      if (end >= section.length) {
        this._colorRefreshSec++;
        this._colorRefreshIdx = 0;
      }
    }
  }

  _forEachVisibleColorSprite(callback) {
    for (let i = this._visMinSec; i <= this._visMaxSec; i++) {
      const section = this._sections[i];
      if (!section) continue;
      for (let j = 0; j < section.length; j++) callback(section[j]);
    }
    const unsectioned = this._unsectionedColorSprites;
    for (let i = 0; i < unsectioned.length; i++) callback(unsectioned[i]);
  }

  _colorsNeedApply(colorManager) {
    let dirty = this._colorDirty === true;
    let full = dirty;
    const shiftSections = this._colorShiftSections || (this._colorShiftSections = []);
    shiftSections.length = 0;
    if (this._colorAppliedMin !== this._visMinSec || this._colorAppliedMax !== this._visMaxSec) {
      dirty = true;
      const oldMin = this._colorAppliedMin;
      const oldMax = this._colorAppliedMax;
      const newMin = this._visMinSec;
      const newMax = this._visMaxSec;
      const canSlide = !full
        && this._visibleColorByChannel
        && this._visibleColorStamp === this._colorIndexStamp
        && oldMin >= 0 && newMin >= 0
        && (this._colorSlideCount || 0) < 8;
      if (canSlide) {
        for (let i = newMin; i <= newMax; i++) {
          if (i < oldMin || i > oldMax) shiftSections.push(i);
        }
      } else {
        full = true;
      }
    }
    if (this._colorEnterQueue && this._colorEnterQueue.length) dirty = true;
    const changed = this._colorChangedChannels || (this._colorChangedChannels = []);
    changed.length = 0;
    const lastHex = this._colorLastHex || (this._colorLastHex = {});
    const lastHas = this._colorLastHas || (this._colorLastHas = {});
    const lastOp = this._colorLastOp || (this._colorLastOp = {});
    const canCheckHas = typeof colorManager.hasColor === "function";
    const watch = this._colorWatchChannels;
    const colorVersion = colorManager && (typeof colorManager.getVersion === "function" ? colorManager.getVersion() : colorManager._version);
    const watchStable = colorVersion !== undefined
      && this._colorStableVersion === colorVersion
      && this._colorStableWatchStamp === this._colorIndexStamp
      && this._colorStableWatchCount === watch.length;
    if (!watchStable) {
      for (let i = 0; i < watch.length; i++) {
        const chId = watch[i];
        const hex = colorManager.getHex(parseInt(chId, 10));
        const has = canCheckHas ? colorManager.hasColor(chId) : false;
        const op = colorManager.getOpacity ? colorManager.getOpacity(chId) : 1;
        if (lastHex[chId] !== hex || lastHas[chId] !== has || lastOp[chId] !== op) {
          lastHex[chId] = hex;
          lastHas[chId] = has;
          lastOp[chId] = op;
          dirty = true;
          changed.push(chId);
        }
      }
      this._colorStableVersion = colorVersion;
      this._colorStableWatchStamp = this._colorIndexStamp;
      this._colorStableWatchCount = watch.length;
    }
    this._colorFramesSinceApply = (this._colorFramesSinceApply || 0) + 1;
    if (this._colorFramesSinceApply >= 30 && !full && !this._colorRefreshActive) {
      this._colorRefreshActive = true;
      this._colorRefreshSec = this._visMinSec;
      this._colorRefreshIdx = 0;
    }
    if (this._colorRefreshActive) dirty = true;
    if (!this._visibleColorByChannel || this._visibleColorStamp !== this._colorIndexStamp) full = true;
    this._colorFullApply = full;
    return dirty;
  }

  _applyVisibleColorChannels(colorManager) {
    this._ensureColorChannelIndex();
    if (!this._colorsNeedApply(colorManager)) return;
    this._colorDirty = false;
    this._colorFramesSinceApply = 0;
    this._colorAppliedMin = this._visMinSec;
    this._colorAppliedMax = this._visMaxSec;
    const stamp = this._colorIndexStamp;
    const hexByChannel = {};
    const tintSprite = (spr) => {
      if (!spr || spr._eeTintStamp !== stamp || !spr.active) return;
      if (this._isSpriteHidden(spr)) return;
      const chans = spr._eeTintChannels;
      for (let i = 0; i < chans.length; i++) {
        const chId = chans[i];
        let hex = hexByChannel[chId];
        if (hex === undefined) hex = hexByChannel[chId] = colorManager.getHex(parseInt(chId, 10));
        this._applyChannelTint(spr, chId, hex, colorManager);
      }
      this._applyChannelAlpha(spr, colorManager);
    };
    if (!this._colorFullApply) {
      const byChannel = this._visibleColorByChannel;
      const changed = this._colorChangedChannels;
      const done = this._colorPartialSeen || (this._colorPartialSeen = new Set());
      done.clear();
      for (let i = 0; i < changed.length; i++) {
        const list = byChannel[changed[i]];
        if (!list) continue;
        for (let j = 0; j < list.length; j++) {
          const spr = list[j];
          if (done.has(spr)) continue;
          done.add(spr);
          tintSprite(spr);
        }
      }
      const adopt = (spr) => {
        if (!spr || spr._eeTintStamp !== stamp || !spr.active) return;
        const chans = spr._eeTintChannels;
        for (let j = 0; j < chans.length; j++) {
          const key = String(chans[j]);
          (byChannel[key] || (byChannel[key] = [])).push(spr);
        }
        if (spr._SawColor !== undefined) {
          const sawKey = String(spr._SawColor);
          (byChannel[sawKey] || (byChannel[sawKey] = [])).push(spr);
        }
        tintSprite(spr);
      };
      const slid = this._colorShiftSections;
      if (slid && slid.length) {
        for (let i = 0; i < slid.length; i++) {
          const section = this._sections[slid[i]];
          if (!section) continue;
          for (let j = 0; j < section.length; j++) adopt(section[j]);
        }
        this._colorSlideCount = (this._colorSlideCount || 0) + 1;
        slid.length = 0;
      }
      const entering = this._colorEnterQueue;
      if (entering && entering.length) {
        for (let i = 0; i < entering.length; i++) adopt(entering[i]);
        entering.length = 0;
      }
      if (this._colorRefreshActive) this._advanceColorRefresh(tintSprite);
      return;
    }
    if (this._colorEnterQueue) this._colorEnterQueue.length = 0;
    this._colorRefreshActive = false;
    this._colorSlideCount = 0;
    const byChannel = {};
    const addTo = (chId, spr) => {
      const key = String(chId);
      (byChannel[key] || (byChannel[key] = [])).push(spr);
    };
    this._forEachVisibleColorSprite((spr) => {
      if (!spr || spr._eeTintStamp !== stamp || !spr.active) return;
      const chans = spr._eeTintChannels;
      for (let i = 0; i < chans.length; i++) addTo(chans[i], spr);
      if (spr._SawColor !== undefined) addTo(spr._SawColor, spr);
      tintSprite(spr);
    });
    this._visibleColorByChannel = byChannel;
    this._visibleColorStamp = stamp;
  }
  resetEnterEffectTriggers() {
    this._enterEffectTriggerIdx = 0;
    this._activeEnterEffect = 0;
    this._activeExitEffect = 0;
    for (let _0x17a21d = 0; _0x17a21d < this._sections.length; _0x17a21d++) {
      if (!this._flatDepth) this._setSectionVisible(_0x17a21d, true);
      const _0x14a035 = this._sections[_0x17a21d];
      if (_0x14a035) {
        for (let _0x13e116 = 0; _0x13e116 < _0x14a035.length; _0x13e116++) {
          const visMinSection = _0x14a035[_0x13e116];
          visMinSection._eeActive = false;
          const showtheportalthing = !visMinSection._eePortalGuide || (!window.isEditor && window.enablePortalGuide !== false);
          const showtheorbthing = !visMinSection._eeOrbGuide || (!window.isEditor && window.enableOrbGuide !== false);
          const showthebeastthing = visMinSection._beastStaticHidden !== true;
          const showeditoronly = !visMinSection._eeEditorOnly || !!window.isEditor;
          visMinSection.visible = showtheportalthing && showtheorbthing && showthebeastthing && showeditoronly;
          if (visMinSection._beastManaged) {
            visMinSection._eeEffectOffsetX = 0;
            visMinSection._eeEffectOffsetY = 0;
            visMinSection._eeEffectScale = 1;
            visMinSection.setAlpha(this._getGroupOpacityForSprite(visMinSection));
            continue;
          }
          visMinSection.x = visMinSection._eeWorldX + (visMinSection._eeVisOffX || 0);
          visMinSection.y = visMinSection._eeBaseY + (visMinSection._eeVisOffY || 0);
          if (!visMinSection._eeAudioScale) {
            this._setEffectScale(visMinSection, 1);
          }
          visMinSection.setAlpha(this._getGroupOpacityForSprite(visMinSection));
        }
      }
    }
  }
  _setEffectScale(spr, multiplier) {
    const baseUniform = Number(spr._eeBaseScale);
    const baseX = baseUniform > 0 ? baseUniform : (spr._eeObjScaleX ?? 1);
    const baseY = baseUniform > 0 ? baseUniform : (spr._eeObjScaleY ?? 1);
    const pulse = spr._eePulseMult || 1;
    const areaX = spr._eeAreaScaleX ?? 1;
    const areaY = spr._eeAreaScaleY ?? 1;
    spr._eeEffectMult = multiplier;
    const targetX = baseX * multiplier * pulse * areaX;
    const targetY = baseY * multiplier * pulse * areaY;
    if (spr.scaleX !== targetX || spr.scaleY !== targetY) spr.setScale(targetX, targetY);
  }
  _getGroupOpacityForSprite(spr) {
    const groups = spr && spr._eeGroups;
    const opacities = this._groupOpacity;
    let op = 1;
    if (groups && groups.length && opacities) {
      for (let i = 0; i < groups.length; i++) {
        const g = opacities[groups[i]];
        if (g !== undefined && g < op) op = g;
      }
    }
    const chCm = spr && spr._eeColorChannel && this._scene && this._scene._colorManager;
    if (chCm && typeof chCm.getOpacity === "function") {
      op *= chCm.getOpacity(spr._eeColorChannel);
    }
    if (spr && spr._eeIsGlowSprite) {
      if (!spr._eeBlackGlow) op *= this._getGlowAlphaMultiplier();
    } else if (spr && spr._eeOrigAlpha !== undefined && spr._eeOrigAlpha !== 1) {
      op *= spr._eeOrigAlpha;
    }
    if (spr && spr._eeApproachAlpha !== undefined) op *= spr._eeApproachAlpha;
    if (spr && spr._eeAreaOpacity !== undefined) op *= spr._eeAreaOpacity;
    return op;
  }

  _updateInvisibleBlockOpacity() {
    const entries = this._invisibleBlockEntries;
    if (!entries.length) return;
    const scene = this._scene;
    const playerX = Number(scene?._playerWorldX);
    if (!Number.isFinite(playerX)) return;
    const fadeDistance = Math.max(1, screenWidth / 2.5);
    const activeDistance = fadeDistance + 100;
    const minX = playerX - activeDistance;
    const maxX = playerX + activeDistance;
    const setOpacity = (entry, alpha) => {
      if (Math.abs(entry.alpha - alpha) < 0.001) return;
      entry.alpha = alpha;
      for (const sprite of entry.sprites) {
        if (!sprite?.active) continue;
        sprite._eeApproachAlpha = alpha;
        sprite.setAlpha(this._getGroupOpacityForSprite(sprite));
      }
    };
    for (const entry of this._activeInvisibleBlocks) {
      if (entry.removed || entry.x < minX || entry.x > maxX) {
        setOpacity(entry, 0);
        this._activeInvisibleBlocks.delete(entry);
      }
    }
    let low = 0;
    let high = entries.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (entries[mid].x < minX) low = mid + 1;
      else high = mid;
    }
    for (let i = low; i < entries.length && entries[i].x <= maxX; i++) {
      const entry = entries[i];
      if (entry.removed) continue;
      const distanceX = Math.abs(entry.x - playerX);
      const opacity = Math.max(0, Math.min(1, distanceX / fadeDistance));
      this._activeInvisibleBlocks.add(entry);
      setOpacity(entry, opacity);
    }
  }

  applyEnterEffects(_0x2f36ed) {
    this._updateInvisibleBlockOpacity();
    const _0x221c93 = 400;
    const _0xa24372 = 140;
    const _0x5e9f2a = 200;
    const _0x29a51b = _0x2f36ed;
    const _0x548004 = _0x2f36ed + screenWidth;
    const _0x49c6d8 = _0x2f36ed + screenWidth / 2;
    const calmMin = _0x29a51b + _0xa24372;
    const calmMax = _0x548004 - _0xa24372;
    const _0x2d8f53 = Math.max(0, Math.floor((_0x29a51b - _0xa24372) / _0x221c93));
    const _0x2b19db = Math.min(this._sections.length - 1, Math.floor((_0x548004 + _0xa24372) / _0x221c93));
    for (let _0x1bd44f = _0x2d8f53; _0x1bd44f <= _0x2b19db; _0x1bd44f++) {
      const _0x2cff29 = this._sections[_0x1bd44f];
      if (!_0x2cff29) {
        continue;
      }
      const _0x20a3bb = _0x1bd44f * _0x221c93;
      const _0x8f9d56 = _0x20a3bb >= _0x29a51b + _0xa24372 && _0x20a3bb + _0x221c93 <= _0x548004 - _0xa24372;
      for (let _0x54aba7 = 0; _0x54aba7 < _0x2cff29.length; _0x54aba7++) {
        const effectSprite = _0x2cff29[_0x54aba7];
        if (effectSprite._coinPickupAnimating) continue;
        if (!effectSprite._eeActive && effectSprite._eeWorldX >= calmMin && effectSprite._eeWorldX <= calmMax) continue;
        if (_0x8f9d56) {
          if (effectSprite._eeActive) {
            effectSprite._eeActive = false;
            if (effectSprite._beastManaged) {
              effectSprite._eeEffectOffsetX = 0;
              effectSprite._eeEffectOffsetY = 0;
              effectSprite._eeEffectScale = 1;
            } else {
              effectSprite.y = effectSprite._eeBaseY + (effectSprite._eeVisOffY || 0);
              effectSprite.x = effectSprite._eeWorldX + (effectSprite._eeVisOffX || 0);
              if (!effectSprite._eeAudioScale && effectSprite._eeEffectMult !== 1) {
                this._setEffectScale(effectSprite, 1);
              }
            }
            effectSprite.setAlpha(this._getGroupOpacityForSprite(effectSprite));
          }
          continue;
        }
        const _0xeded99 = effectSprite._eeWorldX;
        const _0x1b2883 = _0xeded99 > _0x49c6d8;
        const _eeSideEffect = _0x1b2883 ? this._activeEnterEffect : this._activeExitEffect;
        let _0x289aa2;
        // No enter/exit effect set (0) means objects do not fade or move at the screen edges.
        _0x289aa2 = _eeSideEffect ? (_0x1b2883 ? Math.max(0, Math.min(1, (_0x548004 - _0xeded99) / _0xa24372)) : Math.max(0, Math.min(1, (_0xeded99 - _0x29a51b) / _0xa24372))) : 1;
        const _eeFadeK = effectSprite._eeDontFade ? 1 : _0x289aa2;
        const _eeEnterK = effectSprite._eeDontEnter ? 1 : _0x289aa2;
        if (_eeFadeK >= 1 && _eeEnterK >= 1) {
          if (effectSprite._eeActive) {
            effectSprite._eeActive = false;
            if (effectSprite._beastManaged) {
              effectSprite._eeEffectOffsetX = 0;
              effectSprite._eeEffectOffsetY = 0;
              effectSprite._eeEffectScale = 1;
            } else {
              effectSprite.y = effectSprite._eeBaseY + (effectSprite._eeVisOffY || 0);
              effectSprite.x = effectSprite._eeWorldX + (effectSprite._eeVisOffX || 0);
              if (!effectSprite._eeAudioScale) {
                this._setEffectScale(effectSprite, 1);
              }
            }
            effectSprite.setAlpha(this._getGroupOpacityForSprite(effectSprite));
          }
          continue;
        }
        effectSprite._eeActive = true;
        const _0x453353 = _eeSideEffect;
        const _0x20804e = 1 - _eeEnterK;
        const visOffX = effectSprite._eeVisOffX || 0;
        const visOffY = effectSprite._eeVisOffY || 0;
        let _0x50e6d9 = effectSprite._eeBaseY + visOffY;
        let _0x17437c = effectSprite._eeWorldX + visOffX;
        let _0x2128bf = _eeFadeK;
        let _0x127ace = 1;
        switch (_0x453353) {
          case 0:
            break;
          case 1:
            _0x50e6d9 = effectSprite._eeBaseY + visOffY + _0x5e9f2a * _0x20804e;
            break;
          case 2:
            _0x50e6d9 = effectSprite._eeBaseY + visOffY - _0x5e9f2a * _0x20804e;
            break;
          case 3:
            _0x17437c = effectSprite._eeWorldX + visOffX - _0x5e9f2a * _0x20804e;
            break;
          case 4:
            _0x17437c = effectSprite._eeWorldX + visOffX + _0x5e9f2a * _0x20804e;
            break;
          case 5:
            if (!effectSprite._eeAudioScale) {
              _0x127ace = _eeEnterK;
            }
            break;
          case 6:
            if (!effectSprite._eeAudioScale) {
              _0x127ace = 1 + _0x20804e * 0.75;
            }
        }
        if (effectSprite._beastManaged) {
          effectSprite._eeEffectOffsetX = _0x17437c - effectSprite._eeWorldX;
          effectSprite._eeEffectOffsetY = _0x50e6d9 - effectSprite._eeBaseY;
          effectSprite._eeEffectScale = _0x127ace;
        } else {
          if (effectSprite.x !== _0x17437c) {
            effectSprite.x = _0x17437c;
          }
          if (effectSprite.y !== _0x50e6d9) {
            effectSprite.y = _0x50e6d9;
          }
          if (!effectSprite._eeAudioScale) {
            this._setEffectScale(effectSprite, _0x127ace);
          }
        }
        const _eeFinalAlpha = _0x2128bf === 0 ? 0 : _0x2128bf * this._getGroupOpacityForSprite(effectSprite);
        if (effectSprite.alpha !== _eeFinalAlpha) {
          effectSprite.alpha = _eeFinalAlpha;
        }
      }
    }
  }
  setGroundColor(_0x3958eb) {
    if (window.isEditor) return; // not dealing with ts rn
    if (this._groundTint === _0x3958eb) return;
    this._groundTint = _0x3958eb;
    for (let _0x46c21a of this._groundTiles) {
      _0x46c21a.setTint(_0x3958eb);
    }
    for (let _0x251562 of this._ceilingTiles) {
      _0x251562.setTint(_0x3958eb);
    }
  }
  setGround2Color(_0x3958eb) {
    if (window.isEditor) return; // not dealing with ts rn
    if (this._ground2Tint === _0x3958eb) return;
    this._ground2Tint = _0x3958eb;
    for (let _0x46c21a of this._ground2Tiles || []) {
      _0x46c21a.setTint(_0x3958eb);
    }
    for (let _0x251562 of this._ceiling2Tiles || []) {
      _0x251562.setTint(_0x3958eb);
    }
  }
  updateAudioScale(_0x337bf7, cameraX = -Infinity, viewportWidth = Infinity) {
    const _meterValue = Number.isFinite(Number(_0x337bf7)) ? Number(_0x337bf7) : 0;
    const _maxaudioScale = 1.5; //added this cuz god DAMN whe the game lags they get big.
    const _pulseTarget = Math.min(1.2, Math.max(0, _meterValue));
    this._pulseMeter = this._pulseMeter === undefined ? _pulseTarget : this._pulseMeter + (_pulseTarget - this._pulseMeter) * (_pulseTarget > this._pulseMeter ? 0.5 : 0.3);
    const _smoothMeter = this._pulseMeter;
    const _targetAudioScale = Math.round(Math.min(_maxaudioScale, Math.max(0, _smoothMeter * 0.8)) * 1000) / 1000;
    const _minVisibleX = cameraX - 200;
    const _maxVisibleX = cameraX + viewportWidth + 200;
    for (let _0x24afdb of this._superCoolOptimizer(this._audioScaleSprites, _minVisibleX, _maxVisibleX)) {
      if (!_0x24afdb || !_0x24afdb.active) continue;
      const _worldX = _0x24afdb._eeWorldX;
      if (Number.isFinite(_worldX) && (_worldX < _minVisibleX || _worldX > _maxVisibleX)) continue;
      if (_0x24afdb._eeLastAudioScale !== _targetAudioScale) {
        gdApplyEffectScale(_0x24afdb, _targetAudioScale);
        _0x24afdb._eeLastAudioScale = _targetAudioScale;
      }
    }
    const _pulse = Math.round((0.82 + _smoothMeter * 0.25) * 1000) / 1000;
    for (const spr of this._superCoolOptimizer(this._audioPulseSprites, _minVisibleX, _maxVisibleX)) {
      if (!spr || !spr.active) continue;
      const _worldX = spr._eeWorldX;
      if (Number.isFinite(_worldX) && (_worldX < _minVisibleX || _worldX > _maxVisibleX)) continue;
      if (spr._eePulseMult === _pulse) continue;
      spr._eePulseMult = _pulse;
      const effect = spr._eeEffectMult ?? 1;
      spr.setScale((spr._eeObjScaleX ?? 1) * effect * _pulse, (spr._eeObjScaleY ?? 1) * effect * _pulse);
    }
    const _now = Date.now();
    const _clickMult = window.orbClickScale || 2.0;
    const _shrinkMs = window.orbClickShrinkTime || 250;
    const _pulseMult = Math.min(2.0, 1 + _smoothMeter * 0.2);
    for (let _0xOrbSpr of this._superCoolOptimizer(this._orbSprites, _minVisibleX, _maxVisibleX)) {
      if (!_0xOrbSpr || !_0xOrbSpr.active) continue;
      const _worldX = _0xOrbSpr._eeWorldX;
      if (Number.isFinite(_worldX) && (_worldX < _minVisibleX || _worldX > _maxVisibleX)) continue;
      const _orbBase = Number(_0xOrbSpr._eeBaseScale) > 0 ? Number(_0xOrbSpr._eeBaseScale) : 0.75;
      const _baseScale = Math.min(_maxaudioScale, _orbBase * _pulseMult);
      let _targetScale = _baseScale;
      if (_0xOrbSpr._hitTime) {
        const _elapsed = _now - _0xOrbSpr._hitTime;
        if (_elapsed < 80) {
          const _t = _elapsed / 80;
          _targetScale = _baseScale + (_baseScale * (_clickMult - 1)) * _t;
        } else if (_elapsed < 80 + _shrinkMs) {
          const _t = (_elapsed - 80) / _shrinkMs;
          const _peak = _baseScale * _clickMult;
          _targetScale = _peak + (_baseScale - _peak) * _t;
        } else {
          _0xOrbSpr._hitTime = null;
        }
      }
      if (_0xOrbSpr._eeLastOrbScale !== _targetScale) {
        _0xOrbSpr.setScale(_targetScale);
        _0xOrbSpr._eeLastOrbScale = _targetScale;
      }
    }
  }
  resetVisibility() {
    this._dashVisualIndex = null;
    this._dashEmitterRange = null;
    this._visMinSec = -1;
    this._visMaxSec = -1;
  }
  _setRodframe(attemptNumber = 1) {
    const frames = ["rod_ball_01_001.png", "rod_ball_02_001.png", "rod_ball_03_001.png"];
    const frameName = frames[Math.floor(Math.random() * frames.length)];

    for (const spriteList of this.objectSprites || []) {
      if (!Array.isArray(spriteList)) continue;
      for (const sprite of spriteList) {
        if (!sprite || !sprite._rodballchild || sprite._Rodobjectid === undefined) continue;
        const frameInfo = typeof getAtlasFrame === "function" ? getAtlasFrame(this._scene, frameName) : null;
        if (frameInfo) {
          sprite.setTexture(frameInfo.atlas, frameInfo.frame);
        } else if (this._scene?.textures?.exists?.(frameName)) {
          sprite.setTexture(frameName);
        } else {
          continue;
        }
        sprite._rodcurrentframe = frameName;
      }
    }
  }
  resetObjects() {
    this._resetremovedobjects();
    for (let _0x3d473e of this.objects) {
      if (!_0x3d473e) {
        continue;
      }
      _0x3d473e.activated = false;
      if (_0x3d473e._activatedByPlayer) {
        delete _0x3d473e._activatedByPlayer;
      }
      if (_0x3d473e._dashHoldTicks !== undefined) {
        _0x3d473e._dashHoldTicks = 0;
      }
      if (_0x3d473e._dashHoldTicksByPlayer) {
        delete _0x3d473e._dashHoldTicksByPlayer;
      }
      if (_0x3d473e.secretCoinId !== undefined) {
        _0x3d473e.activated = false;
      }
      if (_0x3d473e.userCoinId !== undefined) {
        _0x3d473e.activated = false;
      }
      if (_0x3d473e._padParticleEmitter) {
        if (typeof _0x3d473e._padParticleEmitter.start === "function") {
          _0x3d473e._padParticleEmitter.start();
        }
      }
    }
    this._secretCoinRunCollected.clear();
    this._userCoinRunCollected.clear();
    for (const staticSpr of (this.objectSprites || []).flat()) {
      if (staticSpr && staticSpr._beastStaticHidden) {
        staticSpr.setVisible(false);
      }
    }
    for (let _0x5c5d9a of this._audioScaleSprites) {
      gdApplyEffectScale(_0x5c5d9a, 0.1);
    }
        for (const objectSpriteList of this.objectSprites || []) {
      if (!objectSpriteList) continue;
      for (const sprite of objectSpriteList) {
        if (sprite && sprite._isPortalGuide && sprite._portalOriginalFrame) {
          const originalFrameInfo = getAtlasFrame(this._scene, sprite._portalOriginalFrame);
          if (originalFrameInfo) {
            sprite.setTexture(originalFrameInfo.atlas, originalFrameInfo.frame);
          }
          sprite._portalGuideActive = false;
        }
      }
    }
    for (let _cs of this._coinSprites) {
      if (_cs) {
        this._scene?.tweens?.killTweensOf(_cs);
        _cs._coinPickupAnimating = false;
        const emitter = _cs._coinParticleEmitter;
        if (emitter) {
          const isCompletedCoin = _cs._secretCoinCompleted || _cs._userCoinCompleted;
          if (isCompletedCoin) {
            emitter._coinParticleStopped = true;
            emitter.stop();
            emitter.setVisible(false).setAlpha(0);
          } else if (emitter._coinParticleStopped) {
            emitter._coinParticleStopped = false;
            emitter.start();
            emitter.setVisible(true).setAlpha(1);
          }
          emitter._coinLastVisible = undefined;
          emitter._coinLastAlpha = undefined;
        }
        _cs.setVisible(true);
        _cs.setAlpha(1);
        _cs.setScale(_cs._coinBaseScale || 1);
        _cs._animInterval = _cs._coinBaseAnimInterval || 100;
        if (_cs._coinWorldY !== undefined) {
          _cs.y = b(_cs._coinWorldY);
        }
      }
    }
  }
}
