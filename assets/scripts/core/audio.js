window.SongDB = {
  db: null,
  init: function() {
    return new Promise((resolve, reject) => {
      if (this.db) return resolve();
      const req = indexedDB.open("GDSongDB", 1);
      req.onupgradeneeded = e => {
        e.target.result.createObjectStore("songs");
      };
      req.onsuccess = e => {
        this.db = e.target.result;
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  },
  save: async function(id, arrayBuffer) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("songs", "readwrite");
      const store = tx.objectStore("songs");
      store.put(arrayBuffer, String(id));
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  },
  load: async function(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("songs", "readonly");
      const store = tx.objectStore("songs");
      const req = store.get(String(id));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },
  delete: async function(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("songs", "readwrite");
      const store = tx.objectStore("songs");
      const req = store.delete(String(id));
      req.onsuccess = resolve;
      req.onerror = () => reject(req.error);
    });
  },
  deleteImportedAudio: async function() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("songs", "readwrite");
      const store = tx.objectStore("songs");
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const key = String(cursor.key);
        if (key.startsWith("imported_audio_") || key.startsWith("imported_audio_meta_")) cursor.delete();
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },
  isDownloaded: async function(id) {
    await this.init();
    return new Promise((resolve) => {
      const tx = this.db.transaction("songs", "readonly");
      const store = tx.objectStore("songs");
      const req = store.count(String(id));
      req.onsuccess = () => resolve(req.result > 0);
      req.onerror = () => resolve(false);
    });
  }
};
window.SongDB.init().catch(console.warn);

class AudioManager {
  constructor(scene) {
    this._scene = scene;
    this._music = null;
    this._userMusicVol = localStorage.getItem("userMusicVol") ?? 1;
    this._meteringEnabled = false;
    this._analyser = null;
    this._meterBuffer = null;
    this._meterValue = 0.1;
    this._lastAudio = 0.1;
    this._lastPeak = 0;
    this._silenceCounter = 0;
    this._pendingMusicLoadKey = null;
    this._pendingMusicLoadOffset = 0;
    this._pendingMusicFadeDuration = null;
    this._missingMusicWarned = new Set();
    this._pendingOnlineSongLoadKey = null;
    this._pendingOnlineSongLoadOffset = 0;
    this._pendingOnlineSongFadeDuration = null;
    this._importedPlaybackToken = null;
    this._triggeredSongChannels = new Map();
    this._songTriggerTokens = new Map();
    this._activeSfx = new Set();
    this._lastSongTrigger = null;
    this._lastSfx = null;
  }
  _effectiveVolume() {
    return this._userMusicVol * 0.8;
  }
  get musicPlaying() {
    return !!this._pendingMusicLoadKey || !!this._pendingOnlineSongLoadKey || this.isplaying();
  }
  _isImportedLevel() {
    const levelId = window.currentlevel?.[2];
    return !!(window.ImportedLevels && window.ImportedLevels.isImportedId(levelId));
  }
  _getImportedSongUrl() {
    if (!this._isImportedLevel()) return "";
    const levelId = window.currentlevel?.[2];
    const localUrl = window.ImportedLevels.getPlaybackUrl ? window.ImportedLevels.getPlaybackUrl(levelId) : "";
    if (localUrl) return localUrl;
    const record = window.ImportedLevels.get(levelId);
    return record && record.songUrl ? String(record.songUrl) : "";
  }
  _playImportedSongUrl(songUrl, startPosOffset = 0, fadeDuration = null, allowRecovery = true) {
    if (this._music) {
      try { this._music.stop(); } catch (e) {}
      try { this._music.destroy(); } catch (e) {}
      this._music = null;
    }
    if (!songUrl) {
      this._setupAnalyser();
      return;
    }
    try {
      const audio = new Audio();
      audio.preload = "auto";
      audio.loop = true;
      audio.referrerPolicy = "no-referrer";
      const baseVolume = this._effectiveVolume();
      const hasFade = fadeDuration !== null && fadeDuration !== undefined && fadeDuration > 0;
      audio.volume = hasFade ? 0 : Math.max(0, Math.min(1, baseVolume));
      const startOffset = Math.max(0, Number(startPosOffset) || 0);
      const applyOffset = () => {
        if (startOffset > 0 && Number.isFinite(audio.duration)) {
          try { audio.currentTime = Math.min(startOffset, Math.max(0, audio.duration - 0.05)); } catch (e) {}
        }
      };
      audio.addEventListener("loadedmetadata", applyOffset, { once: true });
      const musicObj = {
        get isPlaying() { return !audio.paused && !audio.ended; },
        get isPaused() { return audio.paused && !audio.ended; },
        key: window.currentlevel?.[0] || "imported",
        stop: () => {
          try { audio.pause(); } catch (e) {}
          try { audio.removeAttribute("src"); audio.load(); } catch (e) {}
        },
        destroy: () => { musicObj.stop(); },
        pause: () => { try { audio.pause(); } catch (e) {} },
        resume: () => { audio.play().catch(() => {}); },
        setLoop: (value) => { audio.loop = !!value; },
        get volume() { return audio.volume; },
        set volume(value) {
          const next = Number(value);
          audio.volume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0));
        }
      };
      const playbackToken = { key: musicObj.key, levelId: window.currentlevel?.[2] || "" };
      musicObj._playbackToken = playbackToken;
      this._importedPlaybackToken = playbackToken;
      this._music = musicObj;
      this._musicPlaying = true;
      let recoveryStarted = false;
      const handleAudioFailure = () => {
        if (recoveryStarted) return;
        recoveryStarted = true;
        if (this._music === musicObj) this._musicPlaying = false;
        try { musicObj.stop(); } catch (e) {}
        if (this._music === musicObj) this._music = null;
        if (allowRecovery) {
          this._recoverImportedSong(musicObj, startOffset, fadeDuration);
        } else {
          console.warn("Imported song audio could not be played; the level stays silent", songUrl);
          this._showImportedSongFailureNotice();
        }
      };
      audio.addEventListener("error", handleAudioFailure);
      audio.src = songUrl;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(error => {
          if (audio.error) {
            handleAudioFailure();
          } else {
            console.warn("Could not play the imported song URL", error);
            if (this._music === musicObj) this._musicPlaying = false;
          }
        });
      }
      if (hasFade) {
        this._scene.tweens.add({
          targets: musicObj,
          volume: Math.max(0, Math.min(1, baseVolume)),
          duration: fadeDuration
        });
      }
      this._setupAnalyser();
    } catch (error) {
      console.warn("Could not use the imported song URL", error);
      if (!allowRecovery) this._showImportedSongFailureNotice();
      this._setupAnalyser();
    }
  }
  _showImportedSongFailureNotice() {
    try { window.alert("The imported song could not be played as audio. The level will stay silent."); } catch (_error) {}
  }
  async _recoverImportedSong(musicObj, startOffset = 0, fadeDuration = null) {
    if (!this._isImportedLevel() || !window.ImportedLevels) return;
    const levelId = window.currentlevel?.[2];
    const playbackToken = musicObj._playbackToken;
    const practiceAtStart = !!this._shouldUsePracticeSong();
    const sameLevel = () => window.currentlevel?.[0] === musicObj.key && window.currentlevel?.[2] === levelId;
    const canContinue = () => sameLevel()
      && this._importedPlaybackToken === playbackToken
      && this._music === null
      && !(this._scene && this._scene._levelSelectOverlay)
      && !!this._shouldUsePracticeSong() === practiceAtStart;
    if (!canContinue()) return;
    const record = window.ImportedLevels.get(levelId);
    if (!record) return;
    const retryWithRecord = async (updated) => {
      if (!canContinue() || !updated || !updated.songUrl) return false;
      try {
        await window.ImportedLevels.add(updated);
      } catch (error) {
        console.warn("Could not save the updated imported song record", error);
      }
      if (!canContinue()) return true;
      this._playImportedSongUrl(updated.songUrl, startOffset, fadeDuration, false);
      return true;
    };
    const customId = Number(record.customSongId) || 0;
    if (customId > 0 && typeof window.ImportedLevels.resolveCustomSong === "function") {
      const resolved = await window.ImportedLevels.resolveCustomSong(customId);
      if (!canContinue()) return;
      if (resolved && resolved.url) {
        const ok = await retryWithRecord({
          ...record,
          songUrl: resolved.url,
          songName: resolved.name || record.songName || "",
          songArtist: resolved.artist || record.songArtist || "",
          songSource: resolved.source || "resolved"
        });
        if (ok) return;
      }
    }
    if (!canContinue()) return;
    const promptText = customId > 0
      ? "No playable audio source worked for custom song ID " + customId + ".\nEnter a song URL, or leave empty to play silent."
      : "This song URL could not be played as audio.\nEnter another song URL, or leave empty to play silent.";
    let entered = null;
    try { entered = window.prompt(promptText, ""); } catch (_error) { entered = ""; }
    if (!canContinue()) return;
    const trimmed = entered === null ? "" : String(entered).trim();
    const normalized = trimmed ? window.ImportedLevels.normalizeSongUrl(trimmed) : "";
    if (normalized) {
      await retryWithRecord({
        ...record,
        songUrl: normalized,
        songSource: "manual"
      });
      return;
    }
    if (trimmed) {
      try { window.alert("The song URL you gave is not valid. The level will be silent."); } catch (_error) {}
    }
    console.warn("No playable imported song source; the level stays silent", record.name || levelId);
  }
  _getLevelSongStartOffset() {
    const rawOffset = window.settingsMap?.["kA13"] ?? 0;
    const parsedOffset = Number(rawOffset);
    return Number.isFinite(parsedOffset) ? parsedOffset : 0;
  }
  _shouldUsePracticeSong() {
    return !!(this._scene?._practicedMode?.practiceMode && !window.practiceMusicSync);
  }
  _getOfficialSongAudioPath(songKey = window.currentlevel?.[0]) {
    if (!songKey || !Array.isArray(window.allLevels)) return null;

    const currentLevel = Array.isArray(window.currentlevel) ? window.currentlevel : null;
    if (currentLevel && currentLevel[0] === songKey && currentLevel[4]) {
      return "assets/sound/music/" + currentLevel[4] + ".mp3";
    }

    const levelEntry = window.allLevels.find(level => level && level[0] === songKey);
    if (!levelEntry) return null;

    const fileName = levelEntry[4] || String(levelEntry[1] || songKey).replaceAll(" ", "");
    return "assets/sound/music/" + fileName + ".mp3";
  }
  _loadMissingOfficialSong(songKey, startPosOffset = 0, fadeDuration = null) {
    const audioPath = this._getOfficialSongAudioPath(songKey);
    const loader = this._scene?.load;

    if (!audioPath || !loader || !this._scene?.cache?.audio) {
      if (songKey && !this._missingMusicWarned.has(songKey)) {
        console.warn("Missing audio cache and no official song path found for", songKey);
        this._missingMusicWarned.add(songKey);
      }
      return false;
    }

    if (this._pendingMusicLoadKey === songKey) {
      this._pendingMusicLoadOffset = startPosOffset;
      this._pendingMusicFadeDuration = fadeDuration;
      return true;
    }

    this._pendingMusicLoadKey = songKey;
    this._pendingMusicLoadOffset = startPosOffset;
    this._pendingMusicFadeDuration = fadeDuration;

    const playAfterLoad = () => {
      const shouldPlay = this._pendingMusicLoadKey === songKey && window.currentlevel?.[0] === songKey;
      const nextOffset = this._pendingMusicLoadOffset;
      const nextFadeDuration = this._pendingMusicFadeDuration;

      this._pendingMusicLoadKey = null;
      this._pendingMusicLoadOffset = 0;
      this._pendingMusicFadeDuration = null;

      if (!shouldPlay || !this._scene.cache.audio.exists(songKey)) return;

      if (nextFadeDuration !== null && nextFadeDuration !== undefined) {
        this.fadeInMusic(nextFadeDuration);
      } else {
        this.startMusic(nextOffset);
      }
    };

    const clearFailedLoad = (file) => {
      if (file && file.key !== songKey) return;
      if (this._pendingMusicLoadKey === songKey) {
        this._pendingMusicLoadKey = null;
        this._pendingMusicLoadOffset = 0;
        this._pendingMusicFadeDuration = null;
      }
      console.warn("Failed to load official song audio", songKey, audioPath);
    };

    try {
      loader.audio(songKey, audioPath);
      loader.once("complete", playAfterLoad);
      loader.once("loaderror", clearFailedLoad);
      if (!loader.isLoading()) {
        loader.start();
      }
      return true;
    } catch (err) {
      clearFailedLoad({ key: songKey });
      console.warn("Failed to queue official song audio", songKey, audioPath, err);
      return false;
    }
  }
  async _loadMissingOnlineSong(songKey, startPosOffset = 0, fadeDuration = null) {
    const match = String(songKey || "").match(/^ng_song_(\d+)$/);
    const songId = match ? match[1] : null;
    const soundMgr = this._scene?.game?.sound;
    const ctx = soundMgr?.context;
    const songInfoUrl = (typeof window.getGdApiUrl === "function" ? window.getGdApiUrl("/getGJSongInfo.php") : null);

    if (!songId || !ctx || !songInfoUrl) {
      return false;
    }

    if (this._pendingOnlineSongLoadKey === songKey) {
      this._pendingOnlineSongLoadOffset = startPosOffset;
      this._pendingOnlineSongFadeDuration = fadeDuration;
      return true;
    }

    this._pendingOnlineSongLoadKey = songKey;
    this._pendingOnlineSongLoadOffset = startPosOffset;
    this._pendingOnlineSongFadeDuration = fadeDuration;

    (async () => {
      try {
        if (ctx.state === "suspended") await ctx.resume();

        const ngRes = await window.fetchGdApi("/getGJSongInfo.php", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `songID=${encodeURIComponent(songId)}&secret=Wmfd2893gb7`
        });

        const ngText = ngRes.ok ? await ngRes.text() : "-1";
        if (!ngText || ngText === "-1") throw new Error("Song info unavailable");

        const ngParts = ngText.split("~|~");
        const ngMap = {};
        for (let i = 0; i + 1 < ngParts.length; i += 2) ngMap[ngParts[i]] = ngParts[i + 1];

        const songTitle = (ngMap["2"] || `Song #${songId}`).replace(/:$/, "").trim();
        const songArtist = "TTG";
        
        const arrayBuf = await window.SongDB.load(songId);
        if (!arrayBuf) throw new Error("Song not downloaded manually");
        
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));

        if (this._pendingOnlineSongLoadKey !== songKey) return;

        const nextOffset = this._pendingOnlineSongLoadOffset;
        const nextFadeDuration = this._pendingOnlineSongFadeDuration;

        this._pendingOnlineSongLoadKey = null;
        this._pendingOnlineSongLoadOffset = 0;
        this._pendingOnlineSongFadeDuration = null;

        window._onlineSongBuffer = decoded;
        window._onlineSongKey = songKey;
        window._onlineSongTitle = songTitle;
        window._onlineSongArtist = songArtist;

        if (Array.isArray(window.currentlevel) && window.currentlevel[0] === songKey) {
          window.currentlevel[3] = ["Local", songArtist];
          if (nextFadeDuration !== null && nextFadeDuration !== undefined) {
            this.fadeInMusic(nextFadeDuration);
          } else {
            this.startMusic(nextOffset);
          }
        }
      } catch (err) {
        if (this._pendingOnlineSongLoadKey === songKey) {
          this._pendingOnlineSongLoadKey = null;
          this._pendingOnlineSongLoadOffset = 0;
          this._pendingOnlineSongFadeDuration = null;
        }
        console.warn("Failed to load online song audio", songKey, err);
      }
    })();

    return true;
  }
  startMusic(StartPosOffset = 0) {
    if (this._music && this._music._triggeredSong && this._music._dontReset && this._music.isPlaying) return;
    let savedPosition = 0;
    let savedKey = null;
    if (this._music && this._music.isPlaying) {
      savedPosition = this._music.seek || 0;
      savedKey = this._music.key;
    }  
    if (this._music) {
      this._music.stop();
      this._music.destroy();
    }
    this._importedPlaybackToken = null;
    if (this._shouldUsePracticeSong()) {
      const practiceSongKey = "StayInsideMe";
      if (this._scene.cache.audio.exists(practiceSongKey)) {
        this._music = this._scene.sound.add(practiceSongKey, {
          loop: true,
          volume: this._effectiveVolume()
        });
        this._music.play();
        if (savedKey === practiceSongKey && savedPosition > 0) {
          this._music.seek = savedPosition;
        }
        this._setupAnalyser();
        this._musicPlaying = true;
        return;
      }
    }
    if (this._isImportedLevel()) {
      this._playImportedSongUrl(this._getImportedSongUrl(), this._getLevelSongStartOffset() + StartPosOffset);
      return;
    }
    if (window._onlineSongBuffer && window._onlineSongKey === window.currentlevel?.[0]) {
      const startOffset = this._getLevelSongStartOffset();
      this._playOnlineBuffer(window._onlineSongBuffer, startOffset + StartPosOffset);
      this._setupAnalyser();
      this._musicPlaying = true;
      return;
    }
    const _songKey = window.currentlevel?.[0];
    if (!_songKey) {
      this._setupAnalyser();
      return;
    }
    if (!this._scene.cache.audio.exists(_songKey)) {
      if (/^ng_song_\d+$/.test(String(_songKey)) ? this._loadMissingOnlineSong(_songKey, StartPosOffset) : this._loadMissingOfficialSong(_songKey, StartPosOffset)) {
        this._setupAnalyser();
        return;
      }
      this._setupAnalyser();
      return;
    }
    this._music = this._scene.sound.add(_songKey, {
      loop: false,
      volume: this._effectiveVolume()
    });
    this._music.play();
    const startOffset = this._getLevelSongStartOffset();
    this._music.seek = startOffset + StartPosOffset;
    this._setupAnalyser();
    this._musicPlaying = true;
  }
  _playOnlineBuffer(audioBuffer, startOffset = 0) {
    const soundMgr = this._scene.game.sound;
    const ctx = soundMgr.context;
    if (!ctx) return;
    if (this._onlineSource) {
      try { this._onlineSource.stop(); } catch(e) {}
      try { this._onlineSource.disconnect(); } catch(e) {}
      this._onlineSource = null;
    }
    if (ctx.state === 'suspended') { ctx.resume(); }
    const gainNode = ctx.createGain();
    gainNode.gain.value = this._effectiveVolume();
    const dest = soundMgr.masterVolumeNode || soundMgr.destination || ctx.destination;
    gainNode.connect(dest);
    const safeOffset = Math.max(0, Math.min(startOffset, audioBuffer.duration - 0.01));
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.loop = true;
    const currentSpeed = window.speedHack ? Math.sqrt(window.speedHack) : 1;
    if (source && source.playbackRate) {
    source.playbackRate.setValueAtTime(currentSpeed, ctx.currentTime);
    }
    source.connect(gainNode);
    source.start(0, safeOffset);
    this._onlineSource = source;
    this._onlineGain   = gainNode;
    let _isPlaying = true;
    let _isPaused  = false;
    let _pauseOffset = safeOffset;
    let _startedAt   = ctx.currentTime;
    const self = this;
    const _stopSource = (src) => {
      try { src.stop();       } catch(e) {}
      try { src.disconnect(); } catch(e) {}
    };
    const musicObj = {
      get isPlaying() { return _isPlaying; },
      get isPaused()  { return _isPaused;  },
      key: window.currentlevel?.[0] || window._onlineSongKey || "online",
      stop: () => {
        _isPlaying = false;
        _isPaused  = false;
        _stopSource(self._onlineSource || source);
        try { gainNode.disconnect(); } catch(e) {}
        self._onlineSource = null;
        self._onlineGain = null;
      },
      destroy: () => { musicObj.stop(); },
      pause: () => {
        if (!_isPlaying || _isPaused) return;
        _pauseOffset = (ctx.currentTime - _startedAt + _pauseOffset) % audioBuffer.duration;
        _stopSource(self._onlineSource);
        self._onlineSource = null;
        _isPlaying = false;
        _isPaused  = true;
      },
      resume: () => {
        if (!_isPaused) return;
        const newSrc = ctx.createBufferSource();
        newSrc.buffer = audioBuffer;
        newSrc.loop = true;
        newSrc.connect(gainNode);
        newSrc.start(0, _pauseOffset);
        self._onlineSource = newSrc;
        _startedAt  = ctx.currentTime;
        _isPlaying  = true;
        _isPaused   = false;
      },
      setLoop: () => {},
      get volume() { return gainNode.gain.value; },
      set volume(v) { gainNode.gain.value = v; }
    };

    this._music = musicObj;
  }
  startMenuMusic() {
    if (this._music) {
      this._music.stop();
      this._music.destroy();
    }
    this._music = this._scene.sound.add("menu_music", {
      loop: true,
      volume: this._effectiveVolume()
    });
    this._music.play();
    this._setupAnalyser();
    this._musicPlaying = true;
  }
  stopMusic(force = true) {
    // force=true is the leave-level / menu path: stop everything, including
    // Song triggers with "Don't Reset". Pass false only for in-level death /
    // restart, where Don't Reset songs must keep playing.
    if (this._music && (force || !this._music._dontReset)) {
      try { this._music.stop(); } catch (_error) {}
      if (this._music._triggeredSong) {
        try { this._music.destroy(); } catch (_error) {}
        this._music = null;
      }
    }
    if (force) {
      for (const channel of Array.from(this._songTriggerTokens.keys())) {
        this._songTriggerTokens.set(channel, (this._songTriggerTokens.get(channel) || 0) + 1);
      }
    }
    for (const [channel, entry] of Array.from(this._triggeredSongChannels.entries())) {
      if (entry && (force || !entry._dontReset)) {
        try { entry.stop(); } catch (_error) {}
        try { entry.destroy(); } catch (_error) {}
        if (entry._songInfo) {
          entry._songInfo.playing = false;
          if (entry._songInfo.status !== "ended" && entry._songInfo.status !== "failed") entry._songInfo.status = "stopped";
          if (window.__lastSongTrigger === entry._songInfo) window.__lastSongTrigger = entry._songInfo;
        }
        this._triggeredSongChannels.delete(channel);
      }
    }
    this._musicPlaying = !!(this._music && this._music._dontReset && this._music.isPlaying !== false && !force);
  }
  _normalizeAudioSpeed(rawSpeed) {
    let value = Number(rawSpeed);
    if (!Number.isFinite(value) || value <= 0) return 1;
    if (value > 10) value = value / 100;
    return Math.max(0.25, Math.min(4, value));
  }
  _clampVolume(value) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  }
  _getSfxUserVolume() {
    const raw = Number(this._scene?._sfxVolume ?? localStorage.getItem("userSfxVol") ?? 1);
    return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 1;
  }
  async _resolveTriggeredSongUrl(songId) {
    const id = parseInt(songId, 10) || 0;
    if (id <= 0) return "";
    const levelId = window.currentlevel?.[2];
    const record = this._isImportedLevel() && window.ImportedLevels ? window.ImportedLevels.get(levelId) : null;
    if (record && Number(record.customSongId) === id) {
      const localUrl = window.ImportedLevels.getPlaybackUrl ? window.ImportedLevels.getPlaybackUrl(levelId) : "";
      if (localUrl) return localUrl;
      if (record.songUrl) return String(record.songUrl);
    }
    if (id >= 10000000) return "https://geometrydashfiles.b-cdn.net/music/" + id + ".ogg";
    if (window.ImportedLevels && typeof window.ImportedLevels.resolveCustomSong === "function") {
      try {
        const resolved = await window.ImportedLevels.resolveCustomSong(id);
        if (resolved && resolved.url) return String(resolved.url);
      } catch (_error) {}
    }
    return "";
  }
  _stopTriggeredSongChannel(channel) {
    const existing = this._triggeredSongChannels.get(channel);
    if (existing) {
      try { existing.stop(); } catch (_error) {}
      try { existing.destroy(); } catch (_error) {}
      this._triggeredSongChannels.delete(channel);
    }
    if (channel === 1 && this._music) {
      try { this._music.stop(); } catch (_error) {}
      if (this._music._triggeredSong) {
        try { this._music.destroy(); } catch (_error) {}
      }
      this._music = null;
      this._musicPlaying = false;
    }
  }
  triggerSong(trig) {
    if (!trig) return;
    const channel = Math.max(1, parseInt(trig.channel ?? 1, 10) || 1);
    const token = (this._songTriggerTokens.get(channel) || 0) + 1;
    this._songTriggerTokens.set(channel, token);
    const info = {
      songId: parseInt(trig.songId ?? 0, 10) || 0,
      channel,
      volume: Number.isFinite(Number(trig.volume)) ? Number(trig.volume) : 1,
      speed: Number.isFinite(Number(trig.speed)) ? Number(trig.speed) : 1,
      loop: !!trig.loop,
      startTime: Number(trig.startTime) || 0,
      endTime: Number(trig.endTime) || 0,
      fadeIn: Number(trig.fadeIn) || 0,
      fadeOut: Number(trig.fadeOut) || 0,
      dontReset: !!trig.dontReset,
      url: "",
      status: "resolving",
      playing: false,
      plays: 0,
      at: Date.now()
    };
    this._lastSongTrigger = info;
    window.__lastSongTrigger = info;
    this._stopTriggeredSongChannel(channel);
    if (info.songId <= 0) {
      info.status = "stopped";
      return;
    }
    (async () => {
      try {
        const url = await this._resolveTriggeredSongUrl(info.songId);
        if (this._songTriggerTokens.get(channel) !== token) return;
        if (!url) throw new Error("No playable song source for song ID " + info.songId);
        info.url = url;
        const entry = this._startTriggeredSongAudio(trig, channel, url, info);
        this._triggeredSongChannels.set(channel, entry);
        if (channel === 1) {
          this._music = entry;
          this._musicPlaying = true;
        }
        window.__lastSongTrigger = info;
      } catch (error) {
        if (this._songTriggerTokens.get(channel) !== token) return;
        info.status = "failed";
        info.error = String(error && error.message || error || "song trigger failed");
        console.warn("Song trigger 1934 could not play song", info.songId, error);
      }
    })();
  }
  _startTriggeredSongAudio(trig, channel, url, info) {
    const audio = new Audio();
    audio.preload = "auto";
    audio.referrerPolicy = "no-referrer";
    const startSec = Math.max(0, (Number(trig.startTime) || 0) / 1000);
    const endSec = Math.max(0, (Number(trig.endTime) || 0) / 1000);
    const targetVolume = this._clampVolume(this._effectiveVolume() * Math.max(0, Math.min(2, Number(trig.volume) || 0)));
    audio.loop = !!trig.loop && endSec <= 0;
    audio.playbackRate = this._normalizeAudioSpeed(trig.speed);
    audio.volume = (Number(trig.fadeIn) || 0) > 0 ? 0 : targetVolume;
    const applyStart = () => {
      if (startSec > 0 && Number.isFinite(audio.duration)) {
        try { audio.currentTime = Math.min(startSec, Math.max(0, audio.duration - 0.02)); } catch (_error) {}
      }
    };
    audio.addEventListener("loadedmetadata", applyStart, { once: true });
    audio.addEventListener("playing", () => {
      info.playing = true;
      info.status = "playing";
      info.plays = (info.plays || 0) + 1;
      window.__lastSongTrigger = info;
    });
    audio.addEventListener("pause", () => {
      info.playing = false;
      if (info.status === "playing") info.status = "paused";
    });
    audio.addEventListener("ended", () => {
      info.playing = false;
      info.status = "ended";
    });
    audio.addEventListener("error", () => {
      info.playing = false;
      info.status = "failed";
      info.error = "audio element failed for " + url;
      console.warn("Song trigger 1934 audio failed", url);
    });
    const handleTime = () => {
      info.time = audio.currentTime;
      if (endSec > 0 && audio.currentTime >= endSec) {
        if (trig.loop && endSec > startSec) {
          try { audio.currentTime = startSec; } catch (_error) {}
        } else {
          audio.pause();
          info.playing = false;
          info.status = "ended";
        }
      }
    };
    audio.addEventListener("timeupdate", handleTime);
    const entry = {
      key: "song_trigger_" + info.songId,
      _triggeredSong: true,
      _dontReset: !!trig.dontReset,
      _songInfo: info,
      audio,
      get isPlaying() { return !audio.paused && !audio.ended; },
      get isPaused() { return audio.paused && !audio.ended; },
      get seek() { return audio.currentTime || 0; },
      stop: () => {
        try { audio.pause(); } catch (_error) {}
      },
      destroy: () => {
        try { audio.pause(); } catch (_error) {}
        if (audio._triggerFadeTimer) { clearInterval(audio._triggerFadeTimer); audio._triggerFadeTimer = null; }
        try { audio.removeAttribute("src"); audio.load(); } catch (_error) {}
        info.playing = false;
      },
      pause: () => { try { audio.pause(); } catch (_error) {} },
      resume: () => { audio.play().catch(() => {}); },
      setLoop: (value) => { audio.loop = !!value; },
      get volume() { return audio.volume; },
      set volume(value) { audio.volume = Math.max(0, Math.min(1, Number(value) || 0)); }
    };
    audio.addEventListener("error", () => { try { entry.destroy(); } catch (_error) {} });
    if (startSec > 0) {
      if (audio.readyState >= 1) applyStart();
    }
    audio.src = url;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(error => {
        info.playing = false;
        info.status = "failed";
        info.error = String(error && error.message || error || "play was blocked");
        console.warn("Song trigger 1934 play failed", url, error);
      });
    }
    const startFadeOut = () => this._attachTriggerFadeOut(audio, targetVolume, endSec, trig.fadeOut, !!trig.loop, startSec);
    if ((Number(trig.fadeIn) || 0) > 0) {
      const fadeState = { volume: 0 };
      this._scene.tweens.add({
        targets: fadeState,
        volume: targetVolume,
        duration: Math.max(1, Number(trig.fadeIn) || 0),
        onUpdate: () => { audio.volume = this._clampVolume(fadeState.volume); },
        onComplete: startFadeOut
      });
    } else {
      startFadeOut();
    }
    info.status = "loading";
    return entry;
  }
  playTriggeredSfx(trig) {
    if (!trig) return;
    const sfxId = parseInt(trig.sfxId ?? 0, 10) || 0;
    if (sfxId <= 0) return;
    const url = "https://geometrydashfiles.b-cdn.net/sfx/s" + sfxId + ".ogg";
    const audio = new Audio();
    audio.preload = "auto";
    audio.referrerPolicy = "no-referrer";
    const baseVolume = Number.isFinite(Number(trig.volume)) ? Number(trig.volume) : 1;
    const targetVolume = this._clampVolume(baseVolume * this._getSfxUserVolume());
    const rate = this._normalizeAudioSpeed(trig.speed) * Math.pow(2, (Number(trig.pitch) || 0) / 12);
    audio.playbackRate = Math.max(0.25, Math.min(4, rate));
    audio.volume = (Number(trig.fadeIn) || 0) > 0 ? 0 : targetVolume;
    audio.loop = !!trig.loop;
    const startSec = Math.max(0, (Number(trig.startTime) || 0) / 1000);
    const endSec = Math.max(0, (Number(trig.endTime) || 0) / 1000);
    const info = {
      sfxId,
      url,
      status: "loading",
      playing: false,
      plays: 0,
      volume: targetVolume,
      playbackRate: audio.playbackRate,
      startTime: Number(trig.startTime) || 0,
      endTime: Number(trig.endTime) || 0,
      fadeOut: Number(trig.fadeOut) || 0,
      loop: !!trig.loop,
      currentTime: 0,
      duration: 0,
      at: Date.now()
    };
    this._lastSfx = info;
    window.__lastSfx = info;
    audio.addEventListener("loadedmetadata", () => {
      info.duration = audio.duration || 0;
      if (startSec > 0 && Number.isFinite(audio.duration)) {
        try { audio.currentTime = Math.min(startSec, Math.max(0, audio.duration - 0.02)); } catch (_error) {}
      }
    });
    audio.addEventListener("playing", () => {
      info.playing = true;
      info.status = "playing";
      info.plays = (info.plays || 0) + 1;
      window.__lastSfx = info;
    });
    audio.addEventListener("timeupdate", () => {
      info.currentTime = audio.currentTime || 0;
      if (endSec > 0 && audio.currentTime >= endSec) {
        if (trig.loop && endSec > startSec) {
          try { audio.currentTime = startSec; } catch (_error) {}
        } else {
          audio.pause();
          info.playing = false;
          info.status = "ended";
        }
      }
    });
    audio.addEventListener("ended", () => {
      info.playing = false;
      info.status = "ended";
    });
    audio.addEventListener("error", () => {
      info.playing = false;
      info.status = "failed";
      info.error = "audio element failed for " + url;
      console.warn("SFX trigger 3602 audio failed", url);
    });
    const cleanup = () => {
      if (audio._triggerFadeTimer) { clearInterval(audio._triggerFadeTimer); audio._triggerFadeTimer = null; }
      this._activeSfx.delete(audio);
    };
    audio.addEventListener("ended", cleanup);
    audio.addEventListener("error", cleanup);
    this._activeSfx.add(audio);
    audio.src = url;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(error => {
        info.playing = false;
        info.status = "failed";
        info.error = String(error && error.message || error || "play was blocked");
        console.warn("SFX trigger 3602 play failed", url, error);
      });
    }
    const startSfxFadeOut = () => this._attachTriggerFadeOut(audio, targetVolume, endSec, trig.fadeOut, !!trig.loop, startSec);
    if ((Number(trig.fadeIn) || 0) > 0) {
      const fadeState = { volume: 0 };
      this._scene.tweens.add({
        targets: fadeState,
        volume: targetVolume,
        duration: Math.max(1, Number(trig.fadeIn) || 0),
        onUpdate: () => { audio.volume = this._clampVolume(fadeState.volume); },
        onComplete: startSfxFadeOut
      });
    } else {
      startSfxFadeOut();
    }
  }
  _attachTriggerFadeOut(audio, targetVolume, endSec, fadeOutMs, loop, startSec) {
    const fadeMs = Number(fadeOutMs) || 0;
    if (!(fadeMs > 0) || !audio) return;
    if (audio._triggerFadeTimer) { clearInterval(audio._triggerFadeTimer); audio._triggerFadeTimer = null; }
    const applyFade = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      const endAt = endSec > 0 ? endSec : duration;
      if (!(endAt > 0)) return;
      const current = Number(audio.currentTime) || 0;
      const remaining = (endAt - current) * 1000;
      if (remaining <= 0) {
        if (loop) audio.volume = this._clampVolume(targetVolume);
        return;
      }
      if (remaining < fadeMs) {
        audio.volume = this._clampVolume(targetVolume * (remaining / fadeMs));
      } else if (audio.volume !== targetVolume) {
        audio.volume = this._clampVolume(targetVolume);
      }
    };
    const timer = setInterval(() => {
      if (audio.ended) {
        clearInterval(timer);
        if (audio._triggerFadeTimer === timer) audio._triggerFadeTimer = null;
        return;
      }
      if (audio.paused) return;
      applyFade();
    }, 50);
    audio._triggerFadeTimer = timer;
    const clear = () => {
      clearInterval(timer);
      if (audio._triggerFadeTimer === timer) audio._triggerFadeTimer = null;
    };
    audio.addEventListener("ended", clear);
    audio.addEventListener("error", clear);
  }
  stopTriggeredSfx() {
    for (const audio of Array.from(this._activeSfx)) {
      try { audio.pause(); } catch (_error) {}
      if (audio._triggerFadeTimer) { clearInterval(audio._triggerFadeTimer); audio._triggerFadeTimer = null; }
      try { audio.removeAttribute("src"); audio.load(); } catch (_error) {}
    }
    this._activeSfx.clear();
  }
  isplaying() {
    return this._music != null && this._music.isPlaying != false;
  }
  pauseMusic() {
    if (this._music && this._music.isPlaying) {
      this._music.pause();
    }
  }
  resumeMusic() {
    if (this._music && this._music.isPaused) {
      this._music.resume();
    }
  }
  getUserMusicVolume() {
    return this._userMusicVol;
  }
  setUserMusicVolume(newVolume) {
    this._userMusicVol = newVolume;
    localStorage.setItem("userMusicVol", newVolume);
    if (this._music) {
      this._music.volume = this._effectiveVolume();
    }
  }
  getMusicVolume() {
    return this._effectiveVolume();
  }
  setMusicVolume(newVolume) {
    this.setUserMusicVolume(newVolume / 0.8);
  }
  fadeInMusic(durationMillis = 1000) {
    if (this._music) {
      this._music.stop();
      this._music.destroy();
    }
    if (this._shouldUsePracticeSong()) {
      const practiceSongKey = "StayInsideMe";
      if (this._scene.cache.audio.exists(practiceSongKey)) {
        this._music = this._scene.sound.add(practiceSongKey, {
          loop: true,
          volume: 0
        });
        this._music.play();
        this._setupAnalyser();
        this._musicPlaying = true;
        return;
      }
    }
    
    if (this._isImportedLevel()) {
      this._playImportedSongUrl(this._getImportedSongUrl(), Number(window._onlineSongOffset) || 0, durationMillis);
      return;
    }
    if (window._onlineSongBuffer && window._onlineSongKey === window.currentlevel?.[0]) {
      const startOffset = window._onlineSongOffset || 0;
      this._playOnlineBuffer(window._onlineSongBuffer, startOffset);
      if (this._onlineGain) {
        this._onlineGain.gain.value = this._effectiveVolume();
      }
      this._setupAnalyser();
      this._musicPlaying = true;
      return;
    }

    const songKey = window.currentlevel?.[0];
    if (!songKey) {
      this._setupAnalyser();
      return;
    }

    if (!this._scene.cache.audio.exists(songKey)) {
      if (/^ng_song_\d+$/.test(String(songKey)) ? this._loadMissingOnlineSong(songKey, 0, durationMillis) : this._loadMissingOfficialSong(songKey, 0, durationMillis)) {
        this._setupAnalyser();
        return;
      }
      this._setupAnalyser();
      return;
    }

    this._music = this._scene.sound.add(songKey, {
      loop: true,
      volume: 0
    });
    this._music.play();
    this._setupAnalyser();
    this._scene.tweens.add({
      targets: this._music,
      volume: this._effectiveVolume(),
      duration: durationMillis
    });
    this._musicPlaying = true;
  }
  fadeOutMusic(durationMillis = 1500) {
    if (this._music && this._music.isPlaying) {
      this._music.setLoop(false);
      this._scene.tweens.add({
        targets: this._music,
        volume: 0,
        duration: durationMillis,
        onComplete: () => {
          if (this._music) {
            this._music.stop();
          }
        }
      });
    }
  }
  playEffect(soundEffect, volumeObj = {}) {
    if (this._scene.sound.context && this._scene.cache.audio.exists(soundEffect)) {
      const soundObject = this._scene.sound.add(soundEffect);
      const rawBaseVolume = volumeObj && Object.prototype.hasOwnProperty.call(volumeObj, "volume")
        ? Number(volumeObj.volume)
        : 1;
      const rawSfxVolume = Number(this._scene?._sfxVolume ?? localStorage.getItem("userSfxVol") ?? 1);
      const baseVolume = Number.isFinite(rawBaseVolume) ? rawBaseVolume : 1;
      const sfxVolume = Number.isFinite(rawSfxVolume) ? rawSfxVolume : 1;
      soundObject.play({
        volume: Math.max(0, baseVolume * sfxVolume)
      });
    }
  }
  _setupAnalyser() {
    const audioContext = this._scene.sound.context;
    if (audioContext) {
      this._analyser = audioContext.createAnalyser();
      this._analyser.fftSize = 2048;
      this._meterBuffer = new Float32Array(this._analyser.fftSize);
      this._scene.sound.masterVolumeNode.connect(this._analyser);
      this._meteringEnabled = true;
    }
  }
  _ensureCorrectMusicMode() {
    if (this._scene?._practiceMusicSyncChangePendingUntilRestart) return;
    if (this._pendingMusicLoadKey || this._pendingOnlineSongLoadKey) return;
    if (!this._music) return;
    const expectedSongKey = this._shouldUsePracticeSong() ? "StayInsideMe" : window.currentlevel?.[0];
    const currentSongKey = this._music?.key || (this._onlineSource ? window._onlineSongKey : null);
    if (currentSongKey !== expectedSongKey) {
      const offset = typeof this._scene._getCurrentMusicSyncOffset === "function"
        ? this._scene._getCurrentMusicSyncOffset()
        : this._scene._getStartPosMusicOffset();
      this.startMusic(offset);
    }
  }
  update(timeSeconds) {
    if (!this._meteringEnabled || !this._analyser) {
      return;
    }
    this._analyser.getFloatTimeDomainData(this._meterBuffer);
    let biggestBuf = 0;
    for (let index = 0; index < this._meterBuffer.length; index++) {
      let buf = Math.abs(this._meterBuffer[index]);
      if (buf > biggestBuf) {
        biggestBuf = buf;
      }
    }
    const volume = this._effectiveVolume();
    if (volume > 0) {
      biggestBuf /= volume;
    }
    this._meterValue = 0.1 + biggestBuf;
    const timeMinutes = timeSeconds * 60;
    if (this._silenceCounter < 3 || this._meterValue < this._lastAudio * 1.1 || this._meterValue < this._lastPeak * 0.95 && this._lastAudio > this._lastPeak * 0.2) {
      this._meterValue = this._lastAudio * Math.pow(0.92, timeMinutes);
    } else {
      this._silenceCounter = 0;
      this._lastPeak = this._meterValue;
      this._meterValue *= Math.pow(1.46, timeMinutes);
    }
    if (this._meterValue <= 0.1) {
      this._lastPeak = 0;
    }
    this._lastAudio = this._meterValue;
    this._silenceCounter++;
  }
  getMeteringValue() {
    return this._meterValue;
  }
  reset(preserveDontReset = false) {
    this._meterValue = 0.1;
    this._lastAudio = 0.1;
    this._lastPeak = 0;
    this._silenceCounter = 0;
    this._pendingMusicLoadKey = null;
    this._pendingMusicLoadOffset = 0;
    this._pendingMusicFadeDuration = null;
    this._pendingOnlineSongLoadKey = null;
    this._pendingOnlineSongLoadOffset = 0;
    this._pendingOnlineSongFadeDuration = null;
    this._songTriggerTokens = new Map();
    this.stopTriggeredSfx();
    this.stopMusic(!preserveDontReset);
  }
}
