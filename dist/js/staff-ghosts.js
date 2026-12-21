const GHOST_JSON_FILES = [
  { file: 'ghosts/Doge_notedetectedStaffGhost.json', name: 'Doge_notdetected', tier: 'staff' },
  { file: 'ghosts/Rip_n00bStaffGhost.json', name: 'Rip_n00b', tier: 'staff' },
  { file: 'ghosts/ExpertGhost.json', name: 'APP_here', tier: 'expert' }
];

let selectedTtGhostType = 'pb';

const STAFF_GHOSTS = {
  canyon:  { A: null, B: null, C: null, D: null },
  islands: { A: null, B: null, C: null },
  coastal: { A: null, B: null, C: null },
  volcano: { A: null, B: null, C: null },
  glacial: { A: null, B: null, C: null },
  moon:    { A: null, B: null, C: null, D: null }
};

const EXPERT_GHOSTS = {
  canyon:  null,
  islands: null,
  coastal: null,
  volcano: null,
  glacial: null,
  moon:    null
};

function formatTimeMs(s) {
  if (s === null || s === undefined || isNaN(s)) return '--:--.---';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 1000);
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}

function normalizeGhostFrames(raw) {
  if (!Array.isArray(raw)) return null;
  return raw.map(f => {
    if (Array.isArray(f)) {
      return { t: f[0], x: f[1], y: f[2], z: f[3], pitch: f[4] || 0, yaw: f[5] || 0, roll: f[6] || 0 };
    }
    return {
      t: f.t !== undefined ? f.t : (f.time !== undefined ? f.time : 0),
      x: f.x !== undefined ? f.x : 0,
      y: f.y !== undefined ? f.y : 0,
      z: f.z !== undefined ? f.z : 0,
      pitch: f.pitch || 0,
      yaw: f.yaw || 0,
      roll: f.roll || 0
    };
  });
}

function normalizeMatchStr(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveDroneSkinId(rawDrone) {
  if (!rawDrone) return 'ghost_default';
  const str = String(rawDrone).trim();
  const norm = normalizeMatchStr(str);
  if (typeof GHOST_SKINS !== 'undefined') {
    const exactId = GHOST_SKINS.find(s => s.id === str || normalizeMatchStr(s.id) === norm);
    if (exactId) return exactId.id;
    const byName = GHOST_SKINS.find(s => normalizeMatchStr(s.name) === norm);
    if (byName) return byName.id;
    const partial = GHOST_SKINS.find(s => norm.includes(normalizeMatchStr(s.id)) || norm.includes(normalizeMatchStr(s.name)));
    if (partial) return partial.id;
  }
  return str;
}

function resolveTrackFromString(text) {
  if (!text || typeof COURSES === 'undefined') return null;
  const raw = String(text);
  const nt = normalizeMatchStr(raw);
  if (!nt) return null;

  const subMatches = [];
  for (const cid in COURSES) {
    const c = COURSES[cid];
    if (!c || !c.subtracks) continue;
    for (const sub in c.subtracks) {
      const sName = c.subtracks[sub].name || '';
      const ns = normalizeMatchStr(sName);
      if (ns === nt) return { courseId: cid, subtrack: sub };
      if (ns) subMatches.push({ courseId: cid, subtrack: sub, ns });
    }
  }

  subMatches.sort((a, b) => b.ns.length - a.ns.length);
  for (let i = 0; i < subMatches.length; i++) {
    if (nt.includes(subMatches[i].ns)) {
      return { courseId: subMatches[i].courseId, subtrack: subMatches[i].subtrack };
    }
  }

  const lower = raw.toLowerCase();
  for (const cid in COURSES) {
    const c = COURSES[cid];
    if (!c || !c.subtracks) continue;
    for (const sub in c.subtracks) {
      const sLower = sub.toLowerCase();
      if (nt === `${cid}${sLower}`) return { courseId: cid, subtrack: sub };
      const re = new RegExp(`(?:^|[^a-z0-9])${cid}[\\s_\\-]*${sLower}(?:$|[^a-z0-9])`);
      if (re.test(lower)) return { courseId: cid, subtrack: sub };
    }
  }
  return null;
}

function extractNameFromFilename(filePath) {
  const base = String(filePath || '').split('/').pop().replace(/\.json$/i, '');
  return base.replace(/[_-]+/g, ' ').replace(/\b(staff|expert|ghost|ghosts)\b/gi, '').trim().toUpperCase() || 'STAFF';
}

function isFrameArray(arr) {
  if (!Array.isArray(arr) || arr.length < 3) return false;
  const f = arr[0];
  if (Array.isArray(f)) return f.length >= 4 && typeof f[0] === 'number' && typeof f[1] === 'number';
  return !!(f && typeof f === 'object' && f.x !== undefined && f.y !== undefined && f.z !== undefined);
}

function registerGhostData(tier, courseId, subtrack, payload) {
  if (!COURSES[courseId] || !COURSES[courseId].subtracks[subtrack]) return;
  const isExpert = tier === 'expert';
  let frames = null;
  let name = isExpert ? 'EXPERT' : 'STAFF';
  let drone = isExpert ? 'ghost_gold' : 'ghost_default';
  let time = 0;

  if (Array.isArray(payload)) {
    frames = normalizeGhostFrames(payload);
  } else if (payload && typeof payload === 'object') {
    name = payload.name || payload.staffName || payload.staffname || payload.player || payload.author || name;
    drone = resolveDroneSkinId(payload.drone || payload.droneskin || payload.droneSkin || payload.droneId || payload.ghostSkin || payload.ghostskin || payload.skin || drone);
    time = parseFloat(payload.time || payload.pb || payload.finalTime || 0) || 0;
    const rawFrames = payload.frames || payload.data || payload.run || payload.ghost || payload.points;
    if (isFrameArray(rawFrames)) {
      frames = normalizeGhostFrames(rawFrames);
    }
  }

  if (frames && frames.length > 0 && (!time || time <= 0)) {
    time = frames[frames.length - 1].t;
  }

  const entry = { subtrack, name: String(name).toUpperCase(), drone, time, frames };
  if (isExpert) {
    EXPERT_GHOSTS[courseId] = entry;
  } else {
    if (!STAFF_GHOSTS[courseId]) STAFF_GHOSTS[courseId] = {};
    STAFF_GHOSTS[courseId][subtrack] = entry;
  }
}

function parseLooseGhostJson(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch (e) {
    try {
      const cleaned = trimmed.replace(/^,+|,+$/g, '');
      return JSON.parse(`[${cleaned}]`);
    } catch (e2) {
      return null;
    }
  }
}

function ingestGhostJson(jsonData, sourcePath, metaOverride) {
  const meta = metaOverride || {};
  const defaultTier = meta.tier || (/expert/i.test(sourcePath || '') ? 'expert' : 'staff');
  const defaultName = meta.name || extractNameFromFilename(sourcePath);

  if (jsonData && typeof jsonData === 'object' && !Array.isArray(jsonData)) {
    const ghostDict = jsonData.g || jsonData.ghosts;
    const pbDict = jsonData.p || jsonData.pbs || {};
    if (ghostDict && typeof ghostDict === 'object' && !Array.isArray(ghostDict)) {
      const rootDrone = jsonData.drone || jsonData.droneskin || jsonData.droneSkin || jsonData.ghostSkin || jsonData.skin || (jsonData.stats && jsonData.stats.glider_equipped_ghost_skin);
      const rootName = jsonData.name || jsonData.staffName || jsonData.staffname || (jsonData.profile && jsonData.profile.name) || defaultName;
      for (const k in ghostDict) {
        const track = resolveTrackFromString(k);
        if (track && isFrameArray(ghostDict[k])) {
          registerGhostData(defaultTier, track.courseId, track.subtrack, {
            name: rootName,
            drone: rootDrone,
            time: pbDict[k],
            frames: ghostDict[k]
          });
        }
      }
      return;
    }
  }

  function walk(node, keyHint, tierHint, droneHint, nameHint) {
    if (!node || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      if (isFrameArray(node)) {
        const track = resolveTrackFromString(keyHint) || resolveTrackFromString(sourcePath);
        if (track) {
          registerGhostData(tierHint, track.courseId, track.subtrack, {
            name: nameHint || defaultName,
            drone: droneHint,
            frames: node
          });
        }
        return;
      }
      let rollingDrone = droneHint;
      let rollingName = nameHint;
      let rollingTier = tierHint;
      for (let i = 0; i < node.length; i++) {
        const item = node[i];
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const itemDrone = item.drone || item.droneskin || item.droneSkin || item.droneId || item.ghostSkin || item.ghostskin || item.skin;
          if (itemDrone) rollingDrone = itemDrone;
          const itemName = item.name || item.staffName || item.staffname || item.player || item.author;
          if (itemName) rollingName = itemName;
          if (item.tier === 'expert' || item.isExpert === true) rollingTier = 'expert';
          else if (item.tier === 'staff') rollingTier = 'staff';
        }
        walk(item, keyHint, rollingTier, rollingDrone, rollingName);
      }
      return;
    }

    const nextTier = node.tier === 'expert' || node.isExpert === true || /expert/i.test(String(node.type || node.category || keyHint || ''))
      ? 'expert'
      : (node.tier === 'staff' ? 'staff' : tierHint);
    const nextDrone = node.drone || node.droneskin || node.droneSkin || node.droneId || node.ghostSkin || node.ghostskin || node.skin || droneHint;
    const nextName = node.name || node.staffName || node.staffname || node.player || node.author || nameHint;

    const rawFrames = node.frames || node.data || node.run || node.ghost || node.points;
    if (isFrameArray(rawFrames)) {
      let track = null;
      if (node.courseId && node.subtrack) {
        track = { courseId: String(node.courseId).toLowerCase(), subtrack: String(node.subtrack).toUpperCase() };
      } else {
        track = resolveTrackFromString(node.track || node.trackName || node.trackname || node.course || node.subtrackName || keyHint || sourcePath);
      }
      if (track) {
        registerGhostData(nextTier, track.courseId, track.subtrack, {
          name: nextName || defaultName,
          drone: nextDrone,
          time: node.time || node.pb || node.finalTime,
          frames: rawFrames
        });
      }
      return;
    }

    for (const k in node) {
      if (typeof node[k] === 'object' && node[k] !== null) {
        const combinedHint = keyHint && COURSES[keyHint] ? `${keyHint}_${k}` : k;
        walk(node[k], combinedHint, nextTier, nextDrone, nextName);
      }
    }
  }

  walk(jsonData, '', defaultTier, null, defaultName);
}

const staffGhostsReadyPromise = Promise.all(
  GHOST_JSON_FILES.map(entry => {
    const filePath = typeof entry === 'string' ? entry : entry.file;
    const meta = typeof entry === 'string' ? {} : entry;
    if (!filePath) return Promise.resolve();
    return fetch(filePath)
      .then(res => (res.ok ? res.text() : null))
      .then(rawText => {
        const data = parseLooseGhostJson(rawText);
        if (data) ingestGhostJson(data, filePath, meta);
      })
      .catch(() => {});
  })
).then(() => {
  if (typeof updatePBTags === 'function') updatePBTags();
  if (typeof refreshCourseCards === 'function') refreshCourseCards();
  if (typeof refreshDashboardSingle === 'function') refreshDashboardSingle();
  if (typeof refreshTtGhostOptions === 'function') refreshTtGhostOptions();
});

function getStaffGhostForTrack(courseId, subtrack) {
  return (STAFF_GHOSTS[courseId] && STAFF_GHOSTS[courseId][subtrack]) || null;
}

function getExpertGhostForTrack(courseId, subtrack) {
  const ex = EXPERT_GHOSTS[courseId];
  if (!ex || ex.subtrack !== subtrack) return null;
  return ex;
}

function hasBeatStaffGhost(courseId, subtrack) {
  if (localStorage.getItem(`staff_beat_${courseId}_${subtrack}`) === 'true') return true;
  const st = getStaffGhostForTrack(courseId, subtrack);
  const pb = parseFloat(localStorage.getItem(`pb_${courseId}_${subtrack}`));
  return !!(st && !isNaN(pb) && pb <= st.time);
}

function hasBeatExpertGhost(courseId, subtrack) {
  const ex = getExpertGhostForTrack(courseId, subtrack);
  if (!ex) return false;
  return localStorage.getItem(`expert_beat_${courseId}_${subtrack}`) === 'true';
}

function getSubtrackStarTier(courseId, subtrack) {
  const course = COURSES[courseId];
  const st = course && course.subtracks && course.subtracks[subtrack];
  if (!st) return 'none';
  const pb = parseFloat(localStorage.getItem(`pb_${courseId}_${subtrack}`));
  const hasAce = !isNaN(pb) && pb <= st.medals.ace;
  if (hasBeatExpertGhost(courseId, subtrack)) return 'cyan';
  if (hasBeatStaffGhost(courseId, subtrack)) return 'violet';
  if (hasAce) return 'gold';
  return 'none';
}

function getCourseStarTier(courseId) {
  const course = COURSES[courseId];
  if (!course) return 'none';
  const subKeys = Object.keys(course.subtracks);
  const hasAllAces = subKeys.every(sub => {
    const pb = parseFloat(localStorage.getItem(`pb_${courseId}_${sub}`));
    const st = course.subtracks[sub];
    return st && !isNaN(pb) && pb <= st.medals.ace;
  });
  if (!hasAllAces) return 'none';
  const hasAllStaff = subKeys.every(sub => hasBeatStaffGhost(courseId, sub));
  if (!hasAllStaff) return 'gold';
  const ex = EXPERT_GHOSTS[courseId];
  if (ex && hasBeatExpertGhost(courseId, ex.subtrack)) return 'cyan';
  return 'violet';
}

function applyStarTierToElement(el, tier, isMap) {
  let star = el.querySelector('.ace-star');
  if (tier === 'none') {
    if (star) star.remove();
    return;
  }
  if (!star) {
    star = document.createElement('span');
    star.className = 'ace-star';
    star.textContent = '★';
    el.style.position = 'relative';
    el.appendChild(star);
  }
  star.classList.remove('violet-star', 'cyan-star');
  if (tier === 'cyan') {
    star.classList.add('cyan-star');
    star.title = isMap ? 'All Staff & Expert Ghosts Beaten!' : 'Expert Ghost Beaten!';
  } else if (tier === 'violet') {
    star.classList.add('violet-star');
    star.title = isMap ? 'All Staff Ghosts Beaten!' : 'Staff Ghost Beaten!';
  } else {
    star.title = isMap ? 'All Aces Earned!' : 'Ace medal earned';
  }
}

function refreshTtGhostOptions() {
  const st = getStaffGhostForTrack(selectedCourseId, selectedSubtrack);
  const ex = getExpertGhostForTrack(selectedCourseId, selectedSubtrack);
  const exUnlocked = !!(ex && hasBeatStaffGhost(selectedCourseId, selectedSubtrack));

  if (selectedTtGhostType === 'expert' && !exUnlocked) {
    selectedTtGhostType = 'pb';
  }
  if (selectedTtGhostType === 'staff' && !st) {
    selectedTtGhostType = 'pb';
  }

  const containers = [
    document.getElementById('dash-tt-ghost-box'),
    document.getElementById('tt-ghost-box')
  ].filter(Boolean);

  containers.forEach(box => {
    box.style.display = (gameMode === 'timetrial') ? 'flex' : 'none';
    const row = box.querySelector('.tt-ghost-row');
    if (!row) return;
    row.innerHTML = '';

    if (st) {
      const btnStaff = document.createElement('button');
      btnStaff.className = `mono-btn tt-ghost-btn ${selectedTtGhostType === 'staff' ? 'active' : ''}`;
      btnStaff.style.borderColor = selectedTtGhostType === 'staff' ? '#ca8aff' : '';
      btnStaff.style.color = selectedTtGhostType === 'staff' ? '#ca8aff' : '';
      btnStaff.innerText = `STAFF GHOST: ${st.name.toUpperCase()} | ${formatTimeMs(st.time)}`;
      btnStaff.addEventListener('click', () => {
        audio.init();
        selectedTtGhostType = (selectedTtGhostType === 'staff') ? 'pb' : 'staff';
        refreshTtGhostOptions();
      });
      row.appendChild(btnStaff);
    }

    if (exUnlocked) {
      const btnExp = document.createElement('button');
      btnExp.className = `mono-btn tt-ghost-btn ${selectedTtGhostType === 'expert' ? 'active' : ''}`;
      btnExp.style.borderColor = selectedTtGhostType === 'expert' ? 'var(--cyan)' : 'rgba(0, 240, 255, 0.45)';
      btnExp.style.color = 'var(--cyan)';
      btnExp.innerText = `EXPERT GHOST: ${ex.name.toUpperCase()} • ${formatTimeMs(ex.time)}`;
      btnExp.addEventListener('click', () => {
        audio.init();
        selectedTtGhostType = (selectedTtGhostType === 'expert') ? 'pb' : 'expert';
        refreshTtGhostOptions();
      });
      row.appendChild(btnExp);
    }
  });
}