(function () {
  "use strict";

  const DB_NAME = "ttgdash_imported_levels";
  const DB_VERSION = 2;
  const STORE_NAME = "levels";
  const PREPARED_STORE_NAME = "prepared";
  const PREPARED_VERSION = 1;
  const AUDIO_KEY_PREFIX = "imported_audio_";
  const AUDIO_META_PREFIX = "imported_audio_meta_";
  const FALLBACK_KEY = "ttgdash_imported_levels";
  const ID_PREFIX = "imp_";
  const AUDIO_CHUNK_SIZE = 4 * 1024 * 1024;
  const AUDIO_PROXY_BASE = "https://proxy.cors.dev/";
  const AUDIO_FAILURE_COOLDOWN_MS = 30000;

  const MUSIC_LIBRARY_API = "https://gd-libraries-api.m336.workers.dev/api/music";
  const NEWGROUNDS_READER_BASE = "https://r.jina.ai/";
  const NEWGROUNDS_TRANSLATE_BASE = "https://www-newgrounds-com.translate.goog/audio/listen/";
  const NEWGROUNDS_CORS_DEV_BASE = "https://proxy.cors.dev/";
  const NEWGROUNDS_CORS_PAGE_BASE = "https://cors.page/";
  const NEWGROUNDS_CORS_TOOLS_BASE = "https://cors.tools/proxy?url=";
  const NEWGROUNDS_ALLORIGINS_BASE = "https://api.allorigins.win/get?url=";
  const CUSTOM_SONG_CACHE_KEY = "ttg_customSongCache_v1";
  const CUSTOM_SONG_MISS_TTL_MS = 60000;
  const _customSongPending = new Map();
  const _customSongMisses = new Map();
  let _customSongEpoch = 0;
  let _musicLibraryPromise = null;

  let _objectDefs = null;
  let _openDbPromise = null;
  let _readyPromise = null;
  const _memoryAudio = new Map();
  const _audioPromises = new Map();
  const _audioProgress = new Map();
  const _audioFailures = new Map();
  const _latestAudioToken = new Map();
  let _audioTokenSeq = 0;

  function getObjectDefs() {
    if (!_objectDefs) {
      try {
        _objectDefs = typeof window.allobjects === "function" ? (window.allobjects() || {}) : {};
      } catch (_error) {
        _objectDefs = {};
      }
    }
    return _objectDefs;
  }

  function sortRecords(records) {
    return records.slice().sort((a, b) => {
      const timeA = Number(a && a.importedAt) || 0;
      const timeB = Number(b && b.importedAt) || 0;
      if (timeA !== timeB) return timeA - timeB;
      return String(a && a.id || "").localeCompare(String(b && b.id || ""));
    });
  }

  function openDatabase() {
    if (_openDbPromise) return _openDbPromise;
    _openDbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window) || !window.indexedDB) {
        reject(new Error("IndexedDB is not available"));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(PREPARED_STORE_NAME)) {
          db.createObjectStore(PREPARED_STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          try { db.close(); } catch (_error) {}
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error || new Error("Could not open imported level storage"));
      req.onblocked = () => reject(new Error("Imported level storage is blocked"));
    });
    return _openDbPromise;
  }

  function readAllFromDb(db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error("Could not read imported levels"));
    });
  }

  function putInDb(db, record) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error || new Error("Could not save the imported level"));
      tx.onabort = () => reject(tx.error || new Error("Could not save the imported level"));
    });
  }

  function deleteFromDb(db, id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Could not delete the imported level"));
      tx.onabort = () => reject(tx.error || new Error("Could not delete the imported level"));
    });
  }

  function readPreparedFromDb(db, id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PREPARED_STORE_NAME, "readonly");
      const store = tx.objectStore(PREPARED_STORE_NAME);
      const req = store.get(String(id));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Could not read the prepared level"));
    });
  }

  function putPreparedInDb(db, prepared) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PREPARED_STORE_NAME, "readwrite");
      tx.objectStore(PREPARED_STORE_NAME).put(prepared);
      tx.oncomplete = () => resolve(prepared);
      tx.onerror = () => reject(tx.error || new Error("Could not save the prepared level"));
      tx.onabort = () => reject(tx.error || new Error("Could not save the prepared level"));
    });
  }

  function deletePreparedFromDb(db, id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PREPARED_STORE_NAME, "readwrite");
      tx.objectStore(PREPARED_STORE_NAME).delete(String(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Could not delete the prepared level"));
    });
  }

  function readRawField(objectString, wantedKey) {
    const parts = String(objectString || "").split(",");
    for (let i = 0; i + 1 < parts.length; i += 2) {
      if (parts[i] === wantedKey) return parts[i + 1];
    }
    return "";
  }

  function buildPreparedIndex(record) {
    const levelString = String(record && record.levelString || "");
    const parts = levelString.split(";");
    const settings = parts.length > 0 ? parts[0] : "";
    const objects = [];
    let maxX = 0;
    let sectionCount = 0;
    const sectionCounts = [];
    for (let i = 1; i < parts.length; i++) {
      const raw = parts[i];
      if (!raw) continue;
      objects.push(raw);
      const x = Number(readRawField(raw, "2")) || 0;
      if (x > maxX) maxX = x;
      const section = Math.max(0, Math.floor(x / 400));
      if (section + 1 > sectionCount) sectionCount = section + 1;
      sectionCounts[section] = (sectionCounts[section] || 0) + 1;
    }
    for (let s = 0; s < sectionCount; s++) sectionCounts[s] = sectionCounts[s] || 0;
    return {
      version: PREPARED_VERSION,
      id: String(record.id),
      sourceLength: levelString.length,
      objectCount: objects.length,
      settings,
      objects,
      maxX,
      sectionCount,
      sectionCounts,
      builtAt: Date.now()
    };
  }

  function preparedMatchesRecord(prepared, record) {
    return !!(prepared
      && prepared.version === PREPARED_VERSION
      && String(prepared.id) === String(record.id)
      && prepared.sourceLength === String(record.levelString || "").length
      && Array.isArray(prepared.objects)
      && prepared.objects.length === prepared.objectCount);
  }

  function parsePreparedIndex(prepared) {
    const objects = [];
    const parser = typeof window.parseObject === "function" ? window.parseObject : null;
    if (!parser) throw new Error("Level parser is not ready");
    for (let i = 0; i < prepared.objects.length; i++) {
      const obj = parser(prepared.objects[i]);
      if (obj) objects.push(obj);
    }
    return { settings: prepared.settings, objects };
  }

  function audioDataKey(id) {
    return AUDIO_KEY_PREFIX + String(id || "");
  }

  function audioMetaKey(id) {
    return AUDIO_META_PREFIX + String(id || "");
  }

  function looksLikeAudio(bytes, contentType) {
    if (!bytes || !bytes.byteLength) return false;
    const ct = String(contentType || "").toLowerCase();
    if (ct.includes("text/html") || ct.includes("json") || ct.includes("text/plain")) return false;
    if (ct.startsWith("audio/") || ct.includes("octet-stream")) return true;
    const head = Array.from(bytes.slice(0, 4));
    if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) return true; // ID3
    if (head[0] === 0x4f && head[1] === 0x67 && head[2] === 0x67 && head[3] === 0x53) return true; // OggS
    if (head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46) return true; // RIFF
    if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return true; // MP3 frame
    return false;
  }

  async function readCachedAudio(record) {
    if (!record || !record.songUrl || !window.SongDB) return null;
    try {
      const [meta, bytes] = await Promise.all([
        window.SongDB.load(audioMetaKey(record.id)),
        window.SongDB.load(audioDataKey(record.id))
      ]);
      if (!meta || !bytes || !bytes.byteLength) return null;
      if (String(meta.songUrl || "") !== String(record.songUrl || "")) return null;
      if (!looksLikeAudio(bytes, meta.contentType)) return null;
      return { buffer: bytes, contentType: meta.contentType || "audio/mpeg" };
    } catch (_error) {
      return null;
    }
  }

  async function fetchDirectAudio(songUrl) {
    const response = await fetchWithTimeout(songUrl, { method: "GET", referrerPolicy: "no-referrer" }, 30000);
    if (!response || !response.ok) throw new Error("HTTP " + (response ? response.status : "error"));
    const contentType = response.headers.get("content-type") || "";
    const buffer = await response.arrayBuffer();
    if (!looksLikeAudio(buffer, contentType)) throw new Error("Response is not audio");
    return { buffer, contentType: contentType || "audio/mpeg" };
  }

  async function fetchProxyChunkedAudio(songUrl) {
    if (!/^https?:\/\//i.test(songUrl)) throw new Error("Song URL is not remote");
    const proxyUrl = AUDIO_PROXY_BASE + songUrl;
    const chunks = [];
    let start = 0;
    let total = null;
    let contentType = "audio/mpeg";
    for (let guard = 0; guard < 32; guard++) {
      const headers = { Range: "bytes=" + start + "-" + (start + AUDIO_CHUNK_SIZE - 1) };
      const response = await fetchWithTimeout(proxyUrl, { method: "GET", headers, referrerPolicy: "no-referrer" }, 30000);
      if (!response || (response.status !== 200 && response.status !== 206)) {
        throw new Error("Audio proxy HTTP " + (response ? response.status : "error"));
      }
      const responseType = response.headers.get("content-type") || "";
      if (responseType) contentType = responseType;
      const range = response.headers.get("content-range") || "";
      const totalMatch = range.match(/\/(\d+)\s*$/);
      if (totalMatch) total = parseInt(totalMatch[1], 10) || null;
      const buffer = await response.arrayBuffer();
      if (!buffer.byteLength) break;
      chunks.push(new Uint8Array(buffer));
      start += buffer.byteLength;
      if (response.status === 200) { total = start; break; }
      if (total !== null && start >= total) break;
      if (total === null && buffer.byteLength < AUDIO_CHUNK_SIZE) break;
    }
    if (!chunks.length) throw new Error("Audio proxy returned no data");
    if (total !== null && start < total) throw new Error("Audio download was incomplete");
    const merged = new Uint8Array(start);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const buffer = merged.buffer;
    if (!looksLikeAudio(buffer, contentType)) throw new Error("Audio proxy did not return audio");
    return { buffer, contentType: contentType || "audio/mpeg" };
  }

  async function downloadAudioBytes(songUrl) {
    const attempts = [
      () => fetchDirectAudio(songUrl),
      () => fetchProxyChunkedAudio(songUrl)
    ];
    let lastError = null;
    for (const attempt of attempts) {
      try {
        return await attempt();
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("Could not download the song audio");
  }

  function decodeXmlEntities(text) {
    return String(text || "")
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_m, num) => String.fromCodePoint(parseInt(num, 10)))
      .replace(/&quot;/g, "\"")
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  }

  function readPlistValue(el) {
    if (!el) return "";
    const tag = String(el.tagName || "").toLowerCase();
    if (tag === "dict" || tag === "d") {
      const out = {};
      const kids = Array.from(el.children || []);
      for (let i = 0; i + 1 < kids.length; i += 2) {
        const keyTag = String(kids[i].tagName || "").toLowerCase();
        if (keyTag !== "k" && keyTag !== "key") {
          i -= 1;
          continue;
        }
        out[kids[i].textContent] = readPlistValue(kids[i + 1]);
      }
      return out;
    }
    if (tag === "array") {
      return Array.from(el.children || []).map(readPlistValue);
    }
    if (tag === "true" || tag === "t") return true;
    if (tag === "false" || tag === "f") return false;
    if (tag === "integer" || tag === "i") {
      const n = parseInt(el.textContent, 10);
      return Number.isFinite(n) ? n : 0;
    }
    if (tag === "real" || tag === "r") {
      const n = parseFloat(el.textContent);
      return Number.isFinite(n) ? n : 0;
    }
    return el.textContent;
  }

  function parsePlist(xmlText) {
    const text = String(xmlText || "").replace(/^\uFEFF/, "").replace(/\0+$/g, "").trim();
    if (!text) throw new Error("The file is empty.");
    if (typeof DOMParser !== "undefined") {
      try {
        const doc = new DOMParser().parseFromString(text, "application/xml");
        const errorNode = doc.getElementsByTagName("parsererror")[0];
        const root = doc.documentElement;
        if (!errorNode && root && String(root.tagName || "").toLowerCase() === "plist") {
          const first = Array.from(root.children || []).find(el => {
            const tag = String(el.tagName || "").toLowerCase();
            return tag === "dict" || tag === "d";
          });
          if (first) return readPlistValue(first);
        }
      } catch (_error) {}
    }
    const props = {};
    const re = /<(k|key)>\s*([^<]+?)\s*<\/\1>\s*<(string|s|integer|i|real|r|true|t|false|f|dict|d|array)\b[^>]*?(?:\/>|>([\s\S]*?)<\/\3>)/gi;
    let match;
    while ((match = re.exec(text))) {
      const key = decodeXmlEntities(match[2]).trim();
      const tag = match[3].toLowerCase();
      const rawValue = match[4] || "";
      if (tag === "integer" || tag === "i") props[key] = parseInt(rawValue, 10) || 0;
      else if (tag === "real" || tag === "r") props[key] = parseFloat(rawValue) || 0;
      else if (tag === "true" || tag === "t") props[key] = true;
      else if (tag === "false" || tag === "f") props[key] = false;
      else props[key] = decodeXmlEntities(rawValue);
    }
    if (!Object.keys(props).length) throw new Error("This is not a valid Geometry Dash plist file.");
    return props;
  }

  function decodeBase64Text(raw) {
    try {
      let value = String(raw || "").trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
      if (!value) return "";
      while (value.length % 4 !== 0) value += "=";
      const binary = atob(value);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    } catch (_error) {
      return "";
    }
  }

  function decodeRawLevelString(raw) {
    const text = String(raw || "").replace(/^\uFEFF/, "").replace(/\0+$/g, "").trim();
    if (!text) throw new Error("The level data is empty.");
    if (text.includes(";")) return text;
    try {
      let value = text.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
      while (value.length % 4 !== 0) value += "=";
      const binary = atob(value);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const inflated = window.pako.inflate(bytes);
      const decoded = new TextDecoder("utf-8", { fatal: false }).decode(inflated);
      if (decoded && decoded.includes(";")) return decoded;
    } catch (_error) {}
    if (text.includes(",") || text.startsWith("kS")) {
      throw new Error("The level string has no objects or settings.");
    }
    throw new Error("The level data is not gzip-compressed base64 or a plain level string.");
  }

  function readDescription(value) {
    if (value === undefined || value === null) return "";
    const raw = String(value).trim();
    if (!raw) return "";
    if (/^[A-Za-z0-9+/_=-]+$/.test(raw)) {
      const decoded = decodeBase64Text(raw);
      if (decoded && /^[\x20-\x7E\u00A0-\uFFFF\r\n\t]*$/.test(decoded)) return decoded;
    }
    return raw;
  }

  function findSongUrl(props) {
    const entries = Object.entries(props || {});
    for (const [key, value] of entries) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!/^https?:\/\//i.test(trimmed)) continue;
      if (/url/i.test(key) || /song|music|audio/i.test(key)) {
        const normalized = normalizeSongUrl(trimmed);
        if (normalized) return normalized;
      }
    }
    for (const [, value] of entries) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!/^https?:\/\//i.test(trimmed)) continue;
      if (/\.(mp3|ogg|wav|m4a|aac|opus)(\?|#|$)/i.test(trimmed)) {
        const normalized = normalizeSongUrl(trimmed);
        if (normalized) return normalized;
      }
    }
    return "";
  }

  function normalizeSongUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.href);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return raw;
    } catch (_error) {
      return "";
    }
  }

  function decodeUriSafe(value) {
    try {
      return decodeURIComponent(String(value || ""));
    } catch (_error) {
      return String(value || "");
    }
  }

  function cleanSongText(value, maxLength = 80) {
    return decodeXmlEntities(decodeUriSafe(value))
      .replace(/\s+/g, " ")
      .replace(/:$/, "")
      .trim()
      .slice(0, maxLength);
  }

  function parseSongInfoText(text) {
    const raw = String(text || "").trim();
    if (!raw || /^-?[12]$/.test(raw) || raw.startsWith("<") || raw.startsWith("{")) return null;
    const parts = raw.split("~|~");
    const map = {};
    for (let i = 0; i + 1 < parts.length; i += 2) {
      map[String(parts[i]).trim()] = parts[i + 1];
    }
    return map;
  }

  function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch is not available"));
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const finalOptions = controller ? { ...options, signal: controller.signal } : options;
    return Promise.resolve(fetch(url, finalOptions)).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }

  function getOfficialSongInfo(songIndex) {
    const index = Number(songIndex);
    if (!Number.isInteger(index) || index < 0) return null;
    if (!Array.isArray(window.allLevels) || !window.allLevels[index]) return null;
    const level = window.allLevels[index];
    const fileName = level[4] || String(level[1] || level[0] || "").replaceAll(" ", "");
    if (!fileName) return null;
    return {
      id: index,
      name: String(level[1] || level[0] || "Official Song"),
      artist: "",
      url: "assets/sound/music/" + fileName + ".mp3",
      source: "official"
    };
  }

  async function fetchSongInfoLookup(songId) {
    if (typeof window.fetchGdApi !== "function") return null;
    let timer = null;
    try {
      const request = window.fetchGdApi("/getGJSongInfo.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `songID=${encodeURIComponent(songId)}&secret=Wmfd2893gb7`
      });
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Song lookup timed out")), 5000);
      });
      const response = await Promise.race([request, timeout]);
      if (!response || !response.ok) return null;
      const map = parseSongInfoText(await response.text());
      if (!map) return null;
      const url = normalizeSongUrl(decodeUriSafe(map["10"] || "").trim());
      if (!url) return null;
      return {
        id: Number(songId),
        name: cleanSongText(map["2"] || "") || "Song #" + songId,
        artist: cleanSongText(map["4"] || "", 60),
        url,
        source: "Newgrounds"
      };
    } catch (_error) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function parseNewgroundsReaderHtml(text, songId) {
    const raw = String(text || "");
    if (!raw) return null;
    const unescapeHtml = value => decodeXmlEntities(String(value || "").replace(/\\\//g, "/").replace(/\\"/g, '"'));
    const audioMatch = raw.match(/<meta[^>]+property=["']og:audio["'][^>]+content=["']([^"']+)["']/i)
      || raw.match(/content=["'](https?:\/\/audio\.ngfiles\.com[^"']+)["']/i)
      || raw.match(/https?:\/\/audio\.ngfiles\.com[^"'<>\s\\]+/i);
    const audioRaw = audioMatch ? (audioMatch[1] || audioMatch[0]) : "";
    const url = normalizeSongUrl(unescapeHtml(audioRaw).trim());
    if (!url || !/audio\.ngfiles\.com/i.test(url)) return null;
    const titleMatch = raw.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      || raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const name = cleanSongText(titleMatch ? unescapeHtml(titleMatch[1]) : "") || "Song #" + songId;
    const authorMatch = raw.match(/'author'\s*:\s*"([^"]+)"/i)
      || raw.match(/"author"\s*:\s*"([^"]+)"/i)
      || raw.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i);
    const artist = cleanSongText(authorMatch ? unescapeHtml(authorMatch[1]) : "", 60);
    return { id: Number(songId), name, artist, url, source: "Newgrounds" };
  }

  function newgroundsTranslateUrl(songId) {
    return NEWGROUNDS_TRANSLATE_BASE + encodeURIComponent(String(songId)) + "?_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en";
  }

  async function fetchNewgroundsReaderLookup(songId) {
    const target = newgroundsTranslateUrl(songId);
    try {
      const response = await fetchWithTimeout(NEWGROUNDS_READER_BASE + target, {
        method: "GET",
        headers: { "X-Respond-With": "html" }
      }, 10000);
      if (!response || !response.ok) return null;
      return parseNewgroundsReaderHtml(await response.text(), songId);
    } catch (_error) {
      return null;
    }
  }

  // Independent Newgrounds page lookups. The reader proxy above is rate
  // limited and the GD song info relay can be blocked, so also fetch the
  // Google Translate copy of the Newgrounds page through several CORS proxies.
  async function fetchNewgroundsProxyLookup(songId, buildUrl, timeoutMs = 8000) {
    const target = newgroundsTranslateUrl(songId);
    try {
      const response = await fetchWithTimeout(buildUrl(target), { method: "GET" }, timeoutMs);
      if (!response || !response.ok) return null;
      return parseNewgroundsReaderHtml(await response.text(), songId);
    } catch (_error) {
      return null;
    }
  }

  async function fetchNewgroundsAllOriginsLookup(songId) {
    const target = newgroundsTranslateUrl(songId);
    try {
      const response = await fetchWithTimeout(NEWGROUNDS_ALLORIGINS_BASE + encodeURIComponent(target), {
        method: "GET"
      }, 8000);
      if (!response || !response.ok) return null;
      const text = await response.text();
      let html = text;
      try {
        const json = JSON.parse(text);
        if (json && typeof json.contents === "string") html = json.contents;
      } catch (_error) {}
      return parseNewgroundsReaderHtml(html, songId);
    } catch (_error) {
      return null;
    }
  }

  // Resolve with the first source that finds the song, so a slow or
  // rate-limited source cannot hold up an import that another source answered.
  function firstValidLookup(promises) {
    return new Promise(resolve => {
      let pending = promises.length;
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        resolve(value || null);
      };
      if (!pending) return finish(null);
      promises.forEach(promise => {
        Promise.resolve(promise).then(value => {
          if (value) return finish(value);
          pending -= 1;
          if (pending <= 0) finish(null);
        }, () => {
          pending -= 1;
          if (pending <= 0) finish(null);
        });
      });
    });
  }

  function loadMusicLibrary() {
    if (!_musicLibraryPromise) {
      _musicLibraryPromise = (async () => {
        try {
          const response = await fetchWithTimeout(MUSIC_LIBRARY_API, { method: "GET" }, 8000);
          if (!response.ok) return null;
          const json = await response.json();
          const data = json && Array.isArray(json.data) ? json.data : null;
          if (!data) _musicLibraryPromise = null;
          return data;
        } catch (_error) {
          _musicLibraryPromise = null;
          return null;
        }
      })();
    }
    return _musicLibraryPromise;
  }

  function probeAudioUrl(url, timeoutMs = 6000) {
    const normalized = normalizeSongUrl(url);
    if (typeof Audio === "undefined") return Promise.resolve(!!normalized);
    if (!normalized) return Promise.resolve(false);
    return new Promise(resolve => {
      const audio = new Audio();
      let settled = false;
      const finish = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { audio.pause(); } catch (_error) {}
        try { audio.removeAttribute("src"); audio.load(); } catch (_error) {}
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      const checkDuration = () => Number.isFinite(audio.duration) && audio.duration > 0;
      audio.preload = "metadata";
      audio.referrerPolicy = "no-referrer";
      audio.addEventListener("loadedmetadata", () => finish(checkDuration()), { once: true });
      audio.addEventListener("canplay", () => finish(checkDuration()), { once: true });
      audio.addEventListener("error", () => finish(false), { once: true });
      audio.src = normalized;
      try { audio.load(); } catch (_error) { finish(false); }
    });
  }

  async function pickPlayableCandidate(candidates, timeoutMs = 6500, triedUrls = null) {
    const seen = triedUrls || new Set();
    for (const candidate of candidates) {
      if (!candidate || !candidate.url) continue;
      const normalized = normalizeSongUrl(candidate.url);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      if (await probeAudioUrl(normalized, timeoutMs)) {
        return { ...candidate, url: normalized };
      }
    }
    return null;
  }

  function readCustomSongCache(songId) {
    try {
      const raw = localStorage.getItem(CUSTOM_SONG_CACHE_KEY);
      const cache = raw ? JSON.parse(raw) : null;
      const entry = cache && cache[String(songId)];
      if (!entry || !entry.url) return null;
      const url = normalizeSongUrl(entry.url);
      if (!url) return null;
      return {
        id: Number(songId),
        name: String(entry.name || ""),
        artist: String(entry.artist || ""),
        url,
        source: String(entry.source || "Newgrounds")
      };
    } catch (_error) {
      return null;
    }
  }

  function writeCustomSongCache(songId, resolved) {
    if (!resolved || !resolved.url) return;
    try {
      const raw = localStorage.getItem(CUSTOM_SONG_CACHE_KEY);
      const cache = raw ? (JSON.parse(raw) || {}) : {};
      cache[String(songId)] = {
        url: resolved.url,
        name: resolved.name || "",
        artist: resolved.artist || "",
        source: resolved.source || "Newgrounds",
        savedAt: Date.now()
      };
      const keys = Object.keys(cache);
      if (keys.length > 250) {
        keys.sort((a, b) => (Number(cache[a] && cache[a].savedAt) || 0) - (Number(cache[b] && cache[b].savedAt) || 0));
        for (const key of keys.slice(0, keys.length - 250)) delete cache[key];
      }
      localStorage.setItem(CUSTOM_SONG_CACHE_KEY, JSON.stringify(cache));
    } catch (_error) {}
  }

  async function lookupCustomSong(id) {
    const epoch = _customSongEpoch;
    try {
      if (id < 10000000) {
        // Only accept a lookup result whose audio URL really plays, so a dead
        // link from one source is never reported or cached as resolved.
        const triedUrls = new Set();
        const playable = lookup => Promise.resolve(lookup).then(candidate =>
          candidate ? pickPlayableCandidate([candidate], 6500, triedUrls) : null
        );
        const resolved = await firstValidLookup([
          playable(fetchSongInfoLookup(id)),
          playable(fetchNewgroundsReaderLookup(id)),
          playable(fetchNewgroundsProxyLookup(id, target => NEWGROUNDS_CORS_DEV_BASE + target)),
          playable(fetchNewgroundsProxyLookup(id, target => NEWGROUNDS_CORS_PAGE_BASE + target)),
          playable(fetchNewgroundsProxyLookup(id, target => NEWGROUNDS_CORS_TOOLS_BASE + encodeURIComponent(target))),
          playable(fetchNewgroundsAllOriginsLookup(id))
        ]);
        if (resolved && epoch === _customSongEpoch) writeCustomSongCache(id, resolved);
        return resolved || null;
      }
      let libraryEntry = null;
      const library = await loadMusicLibrary();
      if (library) {
        libraryEntry = library.find(entry => entry && Number(entry.id) === id) || null;
      }
      const directCdnUrl = "https://geometrydashfiles.b-cdn.net/music/" + id + ".ogg";
      const artists = libraryEntry && Array.isArray(libraryEntry.artists) ? libraryEntry.artists : [];
      const songInfo = {
        id,
        name: libraryEntry && libraryEntry.name ? String(libraryEntry.name) : "Song #" + id,
        artist: artists.length && artists[0] && artists[0].name ? String(artists[0].name) : "",
        source: "GD Music Library"
      };
      const candidates = [{ ...songInfo, url: directCdnUrl }];
      if (libraryEntry && libraryEntry.url) candidates.push({ ...songInfo, url: libraryEntry.url });
      return await pickPlayableCandidate(candidates, 6500);
    } catch (_error) {
      return null;
    }
  }

  // Song triggers (1934) can call this many times in one run for the same ID.
  // Share one in-flight lookup and remember a failed lookup for a short time,
  // so an unknown or blocked song cannot flood the network and stall the page.
  async function resolveCustomSong(songId, options = {}) {
    const id = Number(songId);
    if (!Number.isInteger(id) || id <= 0) return null;
    if (id < 10000000 && !options.force) {
      const cached = readCustomSongCache(id);
      if (cached) return cached;
    }
    const pending = _customSongPending.get(id);
    if (pending) return pending;
    if (!options.force) {
      const missedAt = _customSongMisses.get(id);
      if (missedAt && Date.now() - missedAt < CUSTOM_SONG_MISS_TTL_MS) return null;
    }
    const epoch = _customSongEpoch;
    const task = lookupCustomSong(id).then(resolved => {
      if (resolved) _customSongMisses.delete(id);
      else if (epoch === _customSongEpoch) _customSongMisses.set(id, Date.now());
      return resolved || null;
    }).finally(() => {
      if (_customSongPending.get(id) === task) _customSongPending.delete(id);
    });
    _customSongPending.set(id, task);
    return task;
  }

  function makeSongResolution(songUrl, songName, songArtist, songSource, unresolvedSongId = "", unresolvedSongType = "") {
    return {
      songUrl: songUrl || "",
      songName: songName || "",
      songArtist: songArtist || "",
      songSource: songSource || "none",
      unresolvedSongId: unresolvedSongId ? String(unresolvedSongId) : "",
      unresolvedSongType: unresolvedSongType || ""
    };
  }

  function formatSongCredit(songName, songArtist) {
    const name = String(songName || "").trim();
    const artist = String(songArtist || "").trim();
    if (!name) return "";
    if (!artist) return name;
    if (name.toLowerCase().includes(artist.toLowerCase())) return name;
    return name + " - " + artist;
  }

  async function resolveSongForImport(parsed) {
    const info = parsed || {};
    const fileUrl = normalizeSongUrl(info.songUrl || "");
    if (fileUrl) return makeSongResolution(fileUrl, "", "", "file-url");
    if (Number(info.customSongId) > 0) {
      const id = Number(info.customSongId);
      const resolved = await resolveCustomSong(id, { force: true });
      if (resolved) return makeSongResolution(resolved.url, resolved.name, resolved.artist, resolved.source);
      return makeSongResolution("", "", "", "unresolved", id, "custom");
    }
    const officialIndex = info.officialSongId;
    const looksLikeGmd = info.isGmd === true
      || (info.isGmd === undefined && (/\.gmd$/i.test(String(info.sourceFileName || "")) || Number(officialIndex) > 0));
    if (looksLikeGmd && officialIndex !== null && officialIndex !== undefined) {
      const official = getOfficialSongInfo(officialIndex);
      if (official) return makeSongResolution(official.url, official.name, official.artist, "official");
      return makeSongResolution("", "", "", "unresolved", officialIndex, "official");
    }
    return makeSongResolution("", "", "", "none");
  }

  function readObjectId(objectString) {
    const parts = String(objectString || "").split(",");
    for (let i = 0; i + 1 < parts.length; i += 2) {
      if (parts[i] === "1") return parseInt(parts[i + 1], 10) || 0;
    }
    return 0;
  }

  function sanitizeLevelString(levelString) {
    const defs = getObjectDefs();
    const parts = String(levelString || "").split(";");
    const firstPart = String(parts[0] || "").trim();
    const hasSettingsHeader = firstPart === "" || /^k[A-Za-z0-9]+,/.test(firstPart);
    const settings = hasSettingsHeader ? firstPart : "";
    const firstObjectIndex = hasSettingsHeader ? 1 : 0;
    const kept = [];
    const skippedObjectIds = new Set();
    let totalObjects = 0;
    let mappedObjects = 0;
    let skippedUnknown = 0;
    let skippedSecretCoins = 0;
    let skippedExtraUserCoins = 0;
    let userCoinCount = 0;

    for (let i = firstObjectIndex; i < parts.length; i++) {
      const objectString = parts[i];
      if (!objectString) continue;
      totalObjects++;
      const id = readObjectId(objectString);
      const def = id > 0 ? defs[String(id)] : null;
      if (!def) {
        skippedUnknown++;
        if (id) skippedObjectIds.add(id);
        continue;
      }
      // Local imported levels are not in the official level list, so the game loader
      // drops secret coins (142) and keeps only the first 3 user coins (1329).
      if (id === 142) {
        skippedSecretCoins++;
        skippedObjectIds.add(id);
        continue;
      }
      if (id === 1329) {
        if (userCoinCount >= 3) {
          skippedExtraUserCoins++;
          skippedObjectIds.add(id);
          continue;
        }
        userCoinCount++;
      }
      // Keep every object that exists in the object table, including valid GD
      // triggers that the game does not simulate yet (text objects, keyframes,
      // particles, shaders and so on). GD ignores unknown triggers during play,
      // while dropping them removes objects and breaks imported levels.
      kept.push(objectString);
      mappedObjects++;
    }

    const skippedObjects = skippedUnknown + skippedSecretCoins + skippedExtraUserCoins;
    return {
      levelString: [settings, ...kept].join(";"),
      totalObjects,
      mappedObjects,
      skippedObjects,
      skippedUnknown,
      skippedTriggers: 0,
      skippedSecretCoins,
      skippedExtraUserCoins,
      skippedObjectIds: Array.from(skippedObjectIds),
      skippedTriggerIds: []
    };
  }

  function parseFileContent(fileName, content) {
    const name = String(fileName || "Imported Level");
    const text = String(content || "").replace(/^\uFEFF/, "").replace(/\0+$/g, "").trim();
    if (!text) throw new Error("The file is empty.");

    const looksLikePlist = /^<\?xml|^<plist\b/i.test(text) || /\.gmd$/i.test(name);
    let props = null;
    let rawLevelData = "";
    let metadata = {};

    if (looksLikePlist) {
      props = parsePlist(text);
      rawLevelData = props.k4 !== undefined ? props.k4 : (props.levelString !== undefined ? props.levelString : "");
      if (typeof rawLevelData !== "string" || !rawLevelData.trim()) {
        throw new Error("No level data (k4) was found in this .gmd file.");
      }
      metadata = {
        name: String(props.k2 || props.kName || props.title || name.replace(/\.[^.]+$/, "") || "Imported Level").trim().slice(0, 80),
        author: String(props.k5 || props.kCreator || props.author || "Unknown").trim().slice(0, 60),
        description: readDescription(props.k3).slice(0, 300),
        isGmd: true,
        officialSongId: parseInt(props.k8 ?? props.officialSong ?? 0, 10) || 0,
        customSongId: parseInt(props.k45 ?? props.customSongId ?? 0, 10) || 0,
        songUrl: findSongUrl(props)
      };
    } else if (/^<plist\b/i.test(text) || /<k>k4<\/k>/i.test(text) || /<key>k4<\/key>/i.test(text)) {
      props = parsePlist(text);
      rawLevelData = props.k4 !== undefined ? props.k4 : "";
      if (typeof rawLevelData !== "string" || !rawLevelData.trim()) {
        throw new Error("No level data (k4) was found in this file.");
      }
      metadata = {
        name: String(props.k2 || name.replace(/\.[^.]+$/, "") || "Imported Level").trim().slice(0, 80),
        author: String(props.k5 || "Unknown").trim().slice(0, 60),
        description: readDescription(props.k3).slice(0, 300),
        officialSongId: parseInt(props.k8 ?? 0, 10) || 0,
        customSongId: parseInt(props.k45 ?? 0, 10) || 0,
        isGmd: true,
        songUrl: findSongUrl(props)
      };
    } else {
      rawLevelData = text;
      metadata = {
        name: name.replace(/\.[^.]+$/, "").trim().slice(0, 80) || "Imported Level",
        author: "Unknown",
        description: "",
        isGmd: false,
        officialSongId: null,
        customSongId: 0,
        songUrl: ""
      };
    }

    const decodedLevelString = decodeRawLevelString(rawLevelData);
    const sanitized = sanitizeLevelString(decodedLevelString);
    if (!metadata.name) metadata.name = "Imported Level";
    if (!metadata.author) metadata.author = "Unknown";
    return {
      ...metadata,
      ...sanitized
    };
  }

  function generateId() {
    return ID_PREFIX + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function toLevelEntry(record) {
    if (!record) return null;
    return [
      "imported_song_" + record.id,
      record.name || "Imported Level",
      record.id,
      ["Imported", record.author || "Unknown"]
    ];
  }

  const ImportedLevels = {
    DB_NAME,
    STORE_NAME,
    _levels: [],
    _db: null,
    _fallback: false,
    _readyPromise: null,

    init() {
      if (!this._readyPromise) {
        this._readyPromise = (async () => {
          try {
            const db = await openDatabase();
            this._db = db;
            const records = await readAllFromDb(db);
            this._levels = sortRecords(records.filter(record => record && record.id && record.levelString));
          } catch (error) {
            let legacyRead = false;
            try {
              const legacyDb = await new Promise((resolve, reject) => {
                const legacyReq = window.indexedDB.open(DB_NAME);
                legacyReq.onsuccess = () => resolve(legacyReq.result);
                legacyReq.onerror = () => reject(legacyReq.error);
              });
              if (legacyDb && legacyDb.objectStoreNames.contains(STORE_NAME)) {
                const records = await readAllFromDb(legacyDb);
                this._db = legacyDb;
                this._fallback = false;
                this._levels = sortRecords(records.filter(record => record && record.id && record.levelString));
                legacyRead = true;
              }
            } catch (_legacyError) {}
            if (!legacyRead) {
              console.warn("Imported level database unavailable, using localStorage", error);
              this._fallback = true;
              this._db = null;
              try {
                const saved = JSON.parse(localStorage.getItem(FALLBACK_KEY) || "[]");
                this._levels = sortRecords(Array.isArray(saved) ? saved.filter(record => record && record.id && record.levelString) : []);
              } catch (_readError) {
                this._levels = [];
              }
            }
          }
          return this._levels.slice();
        })();
      }
      return this._readyPromise;
    },

    getAll() {
      return this._levels.slice();
    },

    get(id) {
      const key = String(id || "");
      return this._levels.find(record => String(record.id) === key) || null;
    },

    isImportedId(id) {
      return String(id || "").startsWith(ID_PREFIX);
    },

    _fallbackSave() {
      try {
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(this._levels));
      } catch (error) {
        throw new Error("The browser storage is full or unavailable.");
      }
    },

    async add(record) {
      await this.init();
      if (!record || !record.id || !record.levelString) throw new Error("The imported level record is not valid.");
      const stored = { ...record };
      this._levels = sortRecords(this._levels.filter(item => String(item.id) !== String(stored.id)).concat([stored]));
      try {
        if (this._db) await putInDb(this._db, stored);
        else this._fallbackSave();
      } catch (error) {
        this._levels = this._levels.filter(item => String(item.id) !== String(stored.id));
        throw error;
      }
      return stored;
    },

    async remove(id) {
      await this.init();
      const key = String(id || "");
      const existing = this._levels.find(item => String(item.id) === key);
      this._levels = this._levels.filter(item => String(item.id) !== key);
      try {
        if (this._db) await deleteFromDb(this._db, key);
        else this._fallbackSave();
      } catch (error) {
        if (existing) this._levels = sortRecords(this._levels.concat([existing]));
        throw error;
      }
      this._discardMemoryAudio(key);
      _audioPromises.delete(key);
      if (this._db) {
        try { await deletePreparedFromDb(this._db, key); } catch (_error) {}
      }
      if (window.SongDB) {
        try { await window.SongDB.delete(audioDataKey(key)); } catch (_error) {}
        try { await window.SongDB.delete(audioMetaKey(key)); } catch (_error) {}
      }
      return true;
    },

    async removeAll() {
      await this.init();
      const previous = this._levels.slice();
      const previousIds = previous.map(record => String(record.id || ""));
      if (window.SongDB && typeof window.SongDB.deleteImportedAudio === "function") {
        await window.SongDB.deleteImportedAudio();
      }
      this._levels = [];
      try {
        if (this._db) {
          await new Promise((resolve, reject) => {
            const tx = this._db.transaction([STORE_NAME, PREPARED_STORE_NAME], "readwrite");
            tx.objectStore(STORE_NAME).clear();
            tx.objectStore(PREPARED_STORE_NAME).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error("Could not delete the imported levels"));
            tx.onabort = () => reject(tx.error || new Error("Could not delete the imported levels"));
          });
        }
        try { localStorage.removeItem(FALLBACK_KEY); } catch (_error) {}
      } catch (error) {
        this._levels = previous;
        throw error;
      }
      this.releaseMemory();
      _audioPromises.clear();
      _audioProgress.clear();
      _audioFailures.clear();
      _latestAudioToken.clear();
      _customSongEpoch++;
      _customSongPending.clear();
      _customSongMisses.clear();
      try { localStorage.removeItem(CUSTOM_SONG_CACHE_KEY); } catch (_error) {}
      try {
        const prefixes = ["bestPercent_", "practiceBestPercent_", "gd_secretCoins_", "gd_userCoins_", "levelAttempts_", "levelJumps_", "levelDeaths_", "viewedLevel_", "ttg_persistItem_"];
        for (const prefix of prefixes) {
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith(prefix)) continue;
            const rest = key.slice(prefix.length);
            if (rest.startsWith(ID_PREFIX) || previousIds.some(id => rest === id || rest.startsWith(id + "_"))) {
              localStorage.removeItem(key);
            }
          }
        }
        const completedKey = "gd_completedSet";
        const completedRaw = localStorage.getItem(completedKey);
        if (completedRaw) {
          const completed = JSON.parse(completedRaw);
          if (Array.isArray(completed)) {
            const remaining = completed.filter(levelId => {
              const id = String(levelId || "");
              return !(id.startsWith(ID_PREFIX) || previousIds.includes(id));
            });
            if (remaining.length !== completed.length) {
              if (remaining.length) localStorage.setItem(completedKey, JSON.stringify(remaining));
              else localStorage.removeItem(completedKey);
              localStorage.setItem("gd_completedLevels", String(remaining.length));
              window._completedLevels = remaining.length;
            }
          }
        }
      } catch (_error) {}
      return true;
    },

    async ensurePreparedIndex(record, options = {}) {
      await this.init();
      if (!record || !record.id || !record.levelString) throw new Error("The imported level record is not valid.");
      const id = String(record.id);
      if (!options.force && this._db) {
        try {
          const stored = await readPreparedFromDb(this._db, id);
          if (preparedMatchesRecord(stored, record)) return stored;
        } catch (_error) {}
      }
      const built = buildPreparedIndex(record);
      if (this._db) {
        try { await putPreparedInDb(this._db, built); } catch (_error) {}
      }
      return built;
    },

    ensureAudioCached(record) {
      if (!record || !record.id) return Promise.resolve({ cached: false, reason: "invalid-record" });
      if (!record.songUrl) return Promise.resolve({ cached: false, reason: "no-song" });
      if (!window.SongDB) return Promise.resolve({ cached: false, reason: "no-song-db" });
      const key = String(record.id);
      if (_audioPromises.has(key)) return _audioPromises.get(key);
      _audioProgress.set(key, "reading-cache");
      const promise = (async () => {
        try {
          await this.init();
          const cached = await readCachedAudio(record);
          if (cached) {
            _audioProgress.set(key, "ready");
            _audioFailures.delete(key);
            return { cached: true, fromCache: true, buffer: cached.buffer, contentType: cached.contentType, bytes: cached.buffer.byteLength };
          }
          const lastFailure = _audioFailures.get(key) || 0;
          if (lastFailure && Date.now() - lastFailure < AUDIO_FAILURE_COOLDOWN_MS) {
            _audioProgress.set(key, "failed");
            return { cached: false, error: "Audio download recently failed; retry later" };
          }
          _audioProgress.set(key, "downloading");
          try {
            const downloaded = await downloadAudioBytes(record.songUrl);
            try {
              await window.SongDB.save(audioDataKey(key), downloaded.buffer);
              await window.SongDB.save(audioMetaKey(key), {
                songUrl: String(record.songUrl || ""),
                contentType: downloaded.contentType || "audio/mpeg",
                bytes: downloaded.buffer.byteLength,
                savedAt: Date.now()
              });
            } catch (error) {
              console.warn("Could not save imported song audio for offline use", error);
            }
            _audioProgress.set(key, "ready");
            _audioFailures.delete(key);
            return { cached: true, fromCache: false, buffer: downloaded.buffer, contentType: downloaded.contentType || "audio/mpeg", bytes: downloaded.buffer.byteLength };
          } catch (error) {
            _audioProgress.set(key, "failed");
            _audioFailures.set(key, Date.now());
            console.warn("Could not preload imported song audio", error);
            return { cached: false, error: String(error && error.message || error || "download failed") };
          }
        } catch (error) {
          _audioProgress.set(key, "failed");
          _audioFailures.set(key, Date.now());
          return { cached: false, error: String(error && error.message || error || "audio cache failed") };
        }
      })();
      _audioPromises.set(key, promise);
      promise.finally(() => { if (_audioPromises.get(key) === promise) _audioPromises.delete(key); });
      return promise;
    },

    attachAudioToMemory(recordId, audio, token) {
      const key = String(recordId || "");
      if (token !== undefined && token !== null && _latestAudioToken.get(key) !== token) {
        return { cached: false, fromCache: false, contentType: "", bytes: 0, url: "", error: "stale audio result" };
      }
      if (!audio || !audio.cached || !audio.buffer) {
        this._discardMemoryAudio(key);
        return { cached: false, fromCache: false, contentType: "", bytes: 0, url: "", error: audio && audio.error || "audio unavailable" };
      }
      let audioUrl = "";
      try {
        const blob = new Blob([audio.buffer], { type: audio.contentType || "audio/mpeg" });
        audioUrl = URL.createObjectURL(blob);
        this._discardMemoryAudio(key);
        _memoryAudio.set(key, { url: audioUrl, bytes: blob.size, fromCache: !!audio.fromCache, contentType: audio.contentType || "audio/mpeg", token });
      } catch (_error) {
        audioUrl = "";
      }
      return {
        cached: !!audioUrl,
        fromCache: !!audio.fromCache,
        contentType: audio.contentType || "",
        bytes: audio.bytes || (audio.buffer ? audio.buffer.byteLength : 0),
        url: audioUrl,
        error: audio.error || ""
      };
    },

    getAudioInfo(id) {
      const entry = _memoryAudio.get(String(id || ""));
      if (!entry) return { cached: false, fromCache: false, contentType: "", bytes: 0, url: "", error: "" };
      return { cached: true, fromCache: !!entry.fromCache, contentType: entry.contentType || "", bytes: entry.bytes || 0, url: entry.url, error: "" };
    },

    getAudioStage(id) {
      return _audioProgress.get(String(id || "")) || "idle";
    },

    async prepareLevelForPlay(recordOrId) {
      await this.init();
      const record = typeof recordOrId === "object" ? recordOrId : this.get(recordOrId);
      if (!record || !record.id || !record.levelString) throw new Error("Imported level not found");
      const key = String(record.id);
      const t0 = performance.now();
      const index = await this.ensurePreparedIndex(record);
      const t1 = performance.now();
      const parsed = parsePreparedIndex(index);
      const t2 = performance.now();
      const token = ++_audioTokenSeq;
      _latestAudioToken.set(key, token);
      const existingInfo = this.getAudioInfo(key);
      let audioReady = null;
      if (record.songUrl && window.SongDB) {
        audioReady = this.ensureAudioCached(record).then(result => this.attachAudioToMemory(key, result, token)).catch(error => ({
          cached: false, fromCache: false, contentType: "", bytes: 0, url: "", error: String(error && error.message || error || "audio unavailable")
        }));
      }
      const audioStage = _audioProgress.get(key) || (existingInfo.cached ? "ready" : (record.songUrl ? "idle" : "none"));
      const t3 = performance.now();
      return {
        recordId: key,
        parsed,
        objectCount: parsed.objects.length,
        sectionCount: index.sectionCount || 0,
        maxX: index.maxX || 0,
        audio: existingInfo,
        audioStage,
        audioReady,
        audioToken: token,
        timings: {
          indexMs: Math.round((t1 - t0) * 10) / 10,
          parseMs: Math.round((t2 - t1) * 10) / 10,
          audioMs: 0,
          blobMs: 0,
          totalMs: Math.round((t3 - t0) * 10) / 10
        }
      };
    },

    getPlaybackUrl(id) {
      const entry = _memoryAudio.get(String(id || ""));
      return entry ? entry.url : "";
    },

    discardMemoryAudio(id, token) {
      const key = String(id || "");
      if (token !== undefined && token !== null) {
        const entry = _memoryAudio.get(key);
        if (!entry || entry.token !== token) return;
      }
      this._discardMemoryAudio(key);
    },

    _discardMemoryAudio(id) {
      const key = String(id || "");
      const entry = _memoryAudio.get(key);
      if (!entry) return;
      _memoryAudio.delete(key);
      try { if (entry.url) URL.revokeObjectURL(entry.url); } catch (_error) {}
    },

    releaseMemory() {
      for (const key of Array.from(_memoryAudio.keys())) this._discardMemoryAudio(key);
    },

    makeLevelEntry: toLevelEntry,
    toLevelEntry,
    generateId,
    parseFileContent,
    parsePlist,
    decodeRawLevelString,
    sanitizeLevelString,
    normalizeSongUrl,
    getOfficialSongInfo,
    resolveCustomSong,
    resolveSongForImport,
    formatSongCredit
  };

  window.ImportedLevels = ImportedLevels;
  ImportedLevels.init().catch(() => {});
})();
