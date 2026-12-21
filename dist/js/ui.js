function drawHudCanvas() {
  hudCtx.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
  if (gameState !== 'RACING' && gameState !== 'RUNUP') return;
  if (devTimeFrozen) return;

  const isInMpRace = (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress);
  const isSpectatingMp = isInMpRace && (typeof mpIsSpectating !== 'undefined' && mpIsSpectating);

  const w = hudCanvas.width;
  const h = hudCanvas.height;

  if (devWarpTimer > 0) {
    const warpProgress = Math.min(1.0, devWarpTimer / 0.7);
    hudCtx.fillStyle = `rgba(0, 0, 0, ${warpProgress})`;
    hudCtx.fillRect(0, 0, w, h);
  }

  if (weather.lightningFlash > 0) {
    const flashAlpha = Math.min(weather.lightningFlash * 3.5, 0.32);
    hudCtx.fillStyle = `rgba(225, 238, 255, ${flashAlpha})`;
    hudCtx.fillRect(0, 0, w, h);
  }

  if (!isSpectatingMp && player.speed > 75) {
    const intensity = (player.speed - 75) / 105;
    hudCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(intensity * 0.5, 0.45)})`;
    hudCtx.lineWidth = 1.5;
    hudCtx.beginPath();
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const r1 = Math.min(w, h) * 0.30;
      const r2 = r1 + intensity * 85;
      hudCtx.moveTo(w / 2 + Math.cos(angle) * r1, h / 2 + Math.sin(angle) * r1);
      hudCtx.lineTo(w / 2 + Math.cos(angle) * r2, h / 2 + Math.sin(angle) * r2);
    }
    hudCtx.stroke();
  }

  if (!isSpectatingMp && playerDraftTimer > 0 && (gameMode === 'race' || devWarpTimer > 0)) {
    const intensity = Math.min(playerDraftTimer / 3.0, 1.0);
    const isBoosted = playerDraftTimer >= 3.0;
    hudCtx.save();
    hudCtx.strokeStyle = isBoosted ? 'rgba(0, 240, 255, 0.9)' : `rgba(0, 240, 255, ${0.15 + intensity * 0.55})`;
    hudCtx.lineWidth = isBoosted ? 2.5 : 1.5;

    const t = performance.now() * 0.003;
    hudCtx.beginPath();
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + Math.sin(t + i) * 0.2;
      const progress = ((t * 4.0 + i / 14) % 1.0);
      const r1 = Math.min(w, h) * (0.45 - progress * 0.25);
      const r2 = r1 + (60 + intensity * 120);
      const cx = w / 2;
      const cy = h / 2;
      hudCtx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      hudCtx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    }
    hudCtx.stroke();
    hudCtx.restore();
  }

  if (weather.rainIntensity > 0.05) {
    hudCtx.strokeStyle = `rgba(180, 225, 255, ${weather.rainIntensity * 0.55})`;
    hudCtx.lineWidth = weather.isStormy2X ? 2.0 : 1.5;

    const slant = (weather.windVector.x * 0.6) - (player.roll * 15);
    hudCtx.beginPath();
    rainParticles.forEach(p => {
      p.y += p.speed * (1.0 + (player.speed / 60));
      p.x += slant * 0.5;
      if (p.y > h) {
        p.y = -20;
        p.x = Math.random() * w;
      }
      if (p.x < 0) p.x += w;
      if (p.x > w) p.x -= w;

      hudCtx.moveTo(p.x, p.y);
      hudCtx.lineTo(p.x + slant, p.y + p.len);
    });
    hudCtx.stroke();
  }

  const course = COURSES[selectedCourseId];
  const activeSubtrack = course.subtracks[selectedSubtrack];
  const activeMods = (isInMpRace && typeof mpModifiers !== 'undefined' && mpModifiers && Object.values(mpModifiers).some(Boolean)) ? mpModifiers : challengeMod;
  if (!isSpectatingMp && course && gateMeshes[player.nextGateIdx] && (!activeMods || !activeMods.hideHUD)) {
    const targetWp = activeSubtrack.waypoints[player.nextGateIdx];
    const dx = targetWp.x - player.pos.x;
    const dz = targetWp.z - player.pos.z;
    const bearing = Math.atan2(-dx, -dz);
    let relAngle = bearing - player.yaw;

    while (relAngle > Math.PI) relAngle -= Math.PI * 2;
    while (relAngle < -Math.PI) relAngle += Math.PI * 2;

    const isLighterMap = (selectedCourseId === 'canyon' || selectedCourseId === 'islands' || selectedCourseId === 'glacial') && !isHalloweenBossDuel;
    const compassColor = isLighterMap ? '#000000' : '#ffffff';
    const compassCircleColor = isLighterMap ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.35)';
    const compassTextColor = isLighterMap ? 'rgba(0, 0, 0, 0.95)' : 'rgba(255, 255, 255, 0.85)';

    const arrowX = w / 2;
    const arrowY = 115;
    const distMeters = Math.round(Math.hypot(dx, dz) * 0.3048);

    hudCtx.save();
    hudCtx.translate(arrowX, arrowY);

    hudCtx.strokeStyle = compassCircleColor;
    hudCtx.lineWidth = 1.5;
    hudCtx.beginPath();
    hudCtx.arc(0, 0, 20, 0, Math.PI * 2);
    hudCtx.stroke();

    if (isMobileDevice() && rudderBoost && (rudderBoost.charging || (rudderBoost.chargeTimer && rudderBoost.chargeTimer > 0))) {
      const chargeProgress = Math.min((rudderBoost.chargeTimer || 0) / 1.2, 1.0);
      if (chargeProgress > 0) {
        hudCtx.save();
        hudCtx.beginPath();
        hudCtx.arc(0, 0, 23.5, -Math.PI / 2, -Math.PI / 2 + chargeProgress * Math.PI * 2);
        hudCtx.strokeStyle = '#39ff14';
        hudCtx.lineWidth = chargeProgress >= 1.0 ? 3.5 : 2.5;
        if (chargeProgress >= 1.0) {
          hudCtx.shadowColor = '#39ff14';
          hudCtx.shadowBlur = 10;
        }
        hudCtx.stroke();
        hudCtx.restore();
      }
    }

    hudCtx.rotate(-relAngle);

    hudCtx.fillStyle = compassColor;
    hudCtx.beginPath();
    hudCtx.moveTo(0, -14);
    hudCtx.lineTo(7, 7);
    hudCtx.lineTo(0, 3);
    hudCtx.lineTo(-7, 7);
    hudCtx.closePath();
    hudCtx.fill();

    hudCtx.restore();

    hudCtx.fillStyle = compassTextColor;
    hudCtx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    hudCtx.textAlign = 'center';
    hudCtx.letterSpacing = '1.5px';
    hudCtx.fillText(`${distMeters} M`, arrowX, arrowY + 36);
  }

    if (!isSpectatingMp && !isMobileDevice()) {
      drawCustomSpeedometer(hudCtx, w - 370, h - 175, player.speed, rudderBoost);
    }

  if (!isSpectatingMp && restartPromptOpacity > 0.005 && !isInMpRace) {
    const rx = w / 2;
    const isHw = (HALLOWEEN_EVENT_ACTIVE || isHalloweenBossDuel);
    const ry = isHw ? (h - 138) : (h - 122);
    const circleRadius = 22;
    const ringRadius = 25.5;
    const progress = Math.min(restartHoldTimer / 2.0, 1.0);

    hudCtx.save();
    hudCtx.globalAlpha = restartPromptOpacity;

    hudCtx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    hudCtx.beginPath();
    hudCtx.arc(rx, ry, circleRadius, 0, Math.PI * 2);
    hudCtx.fill();

    hudCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    hudCtx.lineWidth = 2.0;
    hudCtx.beginPath();
    hudCtx.arc(rx, ry, ringRadius, 0, Math.PI * 2);
    hudCtx.stroke();

    if (progress > 0) {
      hudCtx.beginPath();
      hudCtx.arc(rx, ry, ringRadius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      hudCtx.strokeStyle = '#ffffff';
      hudCtx.lineWidth = progress >= 1.0 ? 3.5 : 2.5;
      if (progress >= 1.0) {
        hudCtx.shadowColor = '#ffffff';
        hudCtx.shadowBlur = 12;
      }
      hudCtx.stroke();
      hudCtx.shadowBlur = 0;
    }

    hudCtx.fillStyle = '#ffffff';
    hudCtx.font = '900 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    hudCtx.textAlign = 'center';
    hudCtx.textBaseline = 'middle';
    hudCtx.fillText('R', rx, ry + 1);

    hudCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    hudCtx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    hudCtx.textAlign = 'center';
    hudCtx.textBaseline = 'top';
    hudCtx.letterSpacing = '1.5px';
    hudCtx.fillText('HOLD FOR 2 SECONDS', rx, ry + circleRadius + 9);

    hudCtx.restore();
  }

  if (devFadeInTimer > 0) {
    const alpha = Math.min(1.0, Math.max(0, devFadeInTimer / 0.75));
    hudCtx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    hudCtx.fillRect(0, 0, w, h);
  }

  if (isInMpRace && typeof drawMultiplayerNametags === 'function') {
    drawMultiplayerNametags(hudCtx, w, h);
  }
}

function drawCustomSpeedometer(ctx, x, y, speed, rBoost) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(Math.round(x), Math.round(y));

  const scale = 0.50;
  ctx.scale(scale, scale);

  const chargeProgress = Math.min((rBoost.chargeTimer || 0) / 1.2, 1.0);
  const isPrimed = (rBoost.chargeTimer || 0) >= 0.4;

  if (chargeProgress > 0) {
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(220, 308);
    ctx.lineTo(238, 272);
    ctx.lineTo(522, 271); 
    ctx.lineTo(558, 246); 
    ctx.lineTo(583, 199); 
    ctx.lineTo(638, 199); 
    ctx.lineTo(646, 314); 
    ctx.closePath();
    ctx.clip(); 

    const minX = 220;
    const maxX = 615;
    const fillX = minX + (maxX - minX) * chargeProgress;

    if (isPrimed) {
      ctx.fillStyle = '#39ff14';
      ctx.shadowColor = '#39ff14';
      ctx.shadowBlur = 10;
    } else {
      const fillGrad = ctx.createLinearGradient(minX, 0, fillX, 0);
      fillGrad.addColorStop(0, '#55cc00');
      fillGrad.addColorStop(1, '#a3e635');
      ctx.fillStyle = fillGrad;
    }

    ctx.fillRect(minX, 195, fillX - minX, 125);

    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 2.5;
    for (let rx = minX + 16; rx <= fillX; rx += 16) {
      ctx.beginPath();
      ctx.moveTo(rx, 195);
      ctx.lineTo(rx, 320);
      ctx.stroke();
    }

    ctx.restore();
  }

  if (speedometerImg && speedometerImg.complete && speedometerImg.naturalWidth > 0) {
    ctx.drawImage(speedometerImg, 0, 0);
  }

  const speedInt = Math.min(999, Math.max(0, Math.round(speed || 0)));
  const speedStr = String(speedInt).padStart(3, '0');

  ctx.fillStyle = '#08080c';
  ctx.font = '900 42px "Courier New", Courier, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '3px';
  ctx.fillText(speedStr, 540, 156);

  if (typeof currentGhostSpeedDelta !== 'undefined' && currentGhostSpeedDelta && ghostDeltaTimeout) {
    ctx.save();
    ctx.fillStyle = currentGhostSpeedDelta.colHex;
    ctx.font = '900 36px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '2px';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 8;
    ctx.fillText(currentGhostSpeedDelta.text, 540, -35);
    ctx.restore();
  }

  const pivotX = 380;
  const pivotY = 197;

  const startAngle = 160 * (Math.PI / 180);
  const totalSweep = 160 * (Math.PI / 180);
  const clampedSpeed = Math.min(180, Math.max(0, speed || 0));
  const speedRatio = clampedSpeed / 180;
  const needleAngle = startAngle + speedRatio * totalSweep;

  const currentHudTheme = localStorage.getItem('glider_hud_theme') || 'default';

  if (currentHudTheme === 'theme2' && speedometerPointer2Img && speedometerPointer2Img.complete && speedometerPointer2Img.naturalWidth > 0) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(needleAngle - 0.344);
    const s = 1.13;
    ctx.scale(s, s);
    ctx.drawImage(speedometerPointer2Img, -15, -25);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(needleAngle);

    const needleLen = 148;
    const tailLen = 46;
    const halfWidth = 14;

    ctx.beginPath();
    ctx.moveTo(needleLen, 0);
    ctx.lineTo(22, halfWidth);
    ctx.lineTo(-tailLen, 0);
    ctx.closePath();
    ctx.fillStyle = '#b347f7';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(needleLen, 0);
    ctx.lineTo(-tailLen, 0);
    ctx.lineTo(22, -halfWidth);
    ctx.closePath();
    ctx.fillStyle = '#5f189e';
    ctx.fill();

    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-tailLen, 0);
    ctx.lineTo(needleLen, 0);
    ctx.stroke();

    // Original Purple Center Cap
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#2c0c4d';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#a855f7';
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}
let lastMinimapDrawTime = 0;
function drawMinimap() {
  if (!minimapCtx) return;
  const mmEl = document.getElementById('minimap-container');
  const isInMpRace = (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress);
  const activeMods = (isInMpRace && typeof mpModifiers !== 'undefined' && mpModifiers && Object.values(mpModifiers).some(Boolean)) ? mpModifiers : challengeMod;
  if (activeMods && activeMods.hideHUD) {
    if (mmEl) mmEl.style.display = 'none';
    return;
  }
  if (mmEl && isFlightState()) mmEl.style.display = '';
  const now = performance.now();
  if (now - lastMinimapDrawTime < 55) return;
  lastMinimapDrawTime = now;

  const mw = minimapCanvas.width;
  const mh = minimapCanvas.height;
  const course = COURSES[selectedCourseId];
  const activeSubtrack = course.subtracks[selectedSubtrack];
const b = (selectedCourseId === 'canyon' && selectedSubtrack === 'D')
    ? { minX: -13500, maxX: 13500, minZ: -15000, maxZ: 3500 }
    : (selectedCourseId === 'moon' && selectedSubtrack === 'D')
    ? { minX: -7000, maxX: 7000, minZ: -26000, maxZ: 1000 }
    : course.bounds;

  minimapCtx.clearRect(0, 0, mw, mh);

  if (selectedCourseId === 'canyon') {
    minimapCtx.fillStyle = '#261c16';
  } else if (selectedCourseId === 'islands') {
    minimapCtx.fillStyle = '#0d131a';
  } else if (selectedCourseId === 'volcano') {
    minimapCtx.fillStyle = '#100a0d';
  } else {
    minimapCtx.fillStyle = '#0a1a24';
  }
  minimapCtx.fillRect(0, 0, mw, mh);

  function toMapX(wx) {
    return THREE.MathUtils.mapLinear(wx, b.minX, b.maxX, 12, mw - 12);
  }
  function toMapY(wz) {
    return THREE.MathUtils.mapLinear(wz, b.minZ, b.maxZ, 12, mh - 12);
  }

  if (selectedCourseId === 'islands') {
    minimapCtx.fillStyle = 'rgba(65, 105, 60, 0.45)';
    islandPlates.forEach(isl => {
      const ix = toMapX(isl.x);
      const iy = toMapY(isl.z);
      const ir = (isl.radius / (b.maxX - b.minX)) * mw * 1.5;
      minimapCtx.beginPath();
      minimapCtx.arc(ix, iy, Math.max(3, ir), 0, Math.PI * 2);
      minimapCtx.fill();
    });
  } else if (selectedCourseId === 'coastal') {
    minimapCtx.fillStyle = 'rgba(120, 120, 120, 0.8)';
    seaStacks.forEach(stk => {
      const sx = toMapX(stk.x);
      const sy = toMapY(stk.z);
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      minimapCtx.fill();
    });
  } else if (selectedCourseId === 'volcano') {
    const drawIsland = (wx, wz, wr, fill = 'rgba(38, 26, 28, 0.85)') => {
      const mx = toMapX(wx);
      const my = toMapY(wz);
      const mr = (wr / (b.maxX - b.minX)) * mw;
      minimapCtx.fillStyle = fill;
      minimapCtx.beginPath();
      minimapCtx.arc(mx, my, Math.max(5, mr), 0, Math.PI * 2);
      minimapCtx.fill();
    };

    drawIsland(0, 80, 1500);          
    drawIsland(-3600, -4200, 1900);   
    drawIsland(3500, -7200, 2000);    
    drawIsland(600, -10800, 1700);    

    const vX = toMapX(0);
    const vY = toMapY(-5500);
    const vR = (3600 / (b.maxX - b.minX)) * mw;

    minimapCtx.fillStyle = 'rgba(20, 12, 14, 0.95)';
    minimapCtx.beginPath();
    minimapCtx.arc(vX, vY, vR, 0, Math.PI * 2);
    minimapCtx.fill();

    minimapCtx.strokeStyle = 'rgba(255, 65, 0, 0.25)';
    minimapCtx.lineWidth = 1.5;
    minimapCtx.beginPath();
    minimapCtx.arc(vX, vY, vR * 0.55, 0, Math.PI * 2);
    minimapCtx.stroke();

    minimapCtx.fillStyle = 'rgba(255, 55, 0, 0.9)';
    minimapCtx.beginPath();
    minimapCtx.arc(vX, vY, 7, 0, Math.PI * 2);
    minimapCtx.fill();

    minimapCtx.fillStyle = '#ffaa00';
    minimapCtx.beginPath();
    minimapCtx.arc(vX, vY, 3.5, 0, Math.PI * 2);
    minimapCtx.fill();
  }

else if (selectedCourseId === 'glacial') {
    minimapCtx.fillStyle = '#0e1f2b'; 
  }
else if (selectedCourseId === 'moon') {
    minimapCtx.fillStyle = '#050608'; 
  }

  minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  minimapCtx.lineWidth = 1;
  minimapCtx.setLineDash([3, 3]);
  minimapCtx.beginPath();
  activeSubtrack.waypoints.forEach((wp, i) => {
    const mx = toMapX(wp.x);
    const my = toMapY(wp.z);
    if (i === 0) minimapCtx.moveTo(mx, my);
    else minimapCtx.lineTo(mx, my);
  });

const isPointToPoint = (selectedSubtrack === 'C' && (selectedCourseId === 'volcano' || selectedCourseId === 'glacial' || selectedCourseId === 'moon'));  if (!isPointToPoint) {
    minimapCtx.closePath();
  }
  minimapCtx.stroke();
  minimapCtx.setLineDash([]);

  const pulse = Math.sin(performance.now() * 0.006) * 2;
  activeSubtrack.thermals.forEach(th => {
    const tx = toMapX(th.pos.x);
    const ty = toMapY(th.pos.z);
    minimapCtx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
    minimapCtx.lineWidth = 1.5;
    minimapCtx.beginPath();
    minimapCtx.arc(tx, ty, 6 + pulse, 0, Math.PI * 2);
    minimapCtx.stroke();
  });

  activeBirdFlocks.forEach(flock => {
    flock.subClusters.forEach(cluster => {
      const bx = toMapX(cluster.worldPos.x);
      const by = toMapY(cluster.worldPos.z);
      minimapCtx.fillStyle = 'rgba(215, 225, 235, 0.85)';
      minimapCtx.beginPath();
      minimapCtx.arc(bx, by, 2.0, 0, Math.PI * 2);
      minimapCtx.fill();
    });
  });

  activeSubtrack.waypoints.forEach((wp, idx) => {
    const gx = toMapX(wp.x);
    const gy = toMapY(wp.z);
    if (idx === player.nextGateIdx) {
      minimapCtx.fillStyle = '#00f0ff';
      minimapCtx.beginPath();
      minimapCtx.arc(gx, gy, 4, 0, Math.PI * 2);
      minimapCtx.fill();
    } else {
      minimapCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      minimapCtx.beginPath();
      minimapCtx.arc(gx, gy, 2, 0, Math.PI * 2);
      minimapCtx.fill();
    }
  });

  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress && typeof drawMultiplayerMinimap === 'function') {
    drawMultiplayerMinimap(minimapCtx, toMapX, toMapY);
  } else if (gameMode === 'race') {
    aiGliders.forEach(ai => {
      const ax = toMapX(ai.pos.x);
      const ay = toMapY(ai.pos.z);
      if (ai.isPhantomBoss) {
        minimapCtx.fillStyle = '#050505';
        minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        minimapCtx.lineWidth = 1.2;
        minimapCtx.beginPath();
        minimapCtx.arc(ax, ay, 3.5, 0, Math.PI * 2);
        minimapCtx.fill();
        minimapCtx.stroke();
      } else if (ai.isKrampusBoss) {
        minimapCtx.fillStyle = '#0a0a0a';
        minimapCtx.strokeStyle = '#ff1111';
        minimapCtx.lineWidth = 1.4;
        minimapCtx.beginPath();
        minimapCtx.arc(ax, ay, 3.5, 0, Math.PI * 2);
        minimapCtx.fill();
        minimapCtx.stroke();
      } else {
        minimapCtx.fillStyle = `#${ai.color.toString(16).padStart(6, '0')}`;
        minimapCtx.beginPath();
        minimapCtx.arc(ax, ay, 3, 0, Math.PI * 2);
        minimapCtx.fill();
      }
    });
  }

  if (gameMode === 'timetrial' && ghostDroneGroup) {
    const gx = toMapX(ghostDroneGroup.position.x);
    const gy = toMapY(ghostDroneGroup.position.z);
    const curGhostSkin = GHOST_SKINS.find(s => s.id === getEquippedGhostSkinId()) || GHOST_SKINS[0];
    minimapCtx.fillStyle = curGhostSkin.previewColor || '#ee2233';
    minimapCtx.beginPath();
    minimapCtx.arc(gx, gy, 3.5, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  const px = toMapX(player.pos.x);
  const py = toMapY(player.pos.z);

  minimapCtx.save();
  minimapCtx.translate(px, py);
  minimapCtx.rotate(-player.yaw);

  minimapCtx.fillStyle = 'rgba(0, 240, 255, 0.25)';
  minimapCtx.beginPath();
  minimapCtx.moveTo(0, 0);
  minimapCtx.arc(0, 0, 16, -Math.PI * 0.7, -Math.PI * 0.3);
  minimapCtx.closePath();
  minimapCtx.fill();

  minimapCtx.fillStyle = '#ffffff';
  minimapCtx.beginPath();
  minimapCtx.moveTo(0, -6);
  minimapCtx.lineTo(4, 4);
  minimapCtx.lineTo(0, 2);
  minimapCtx.lineTo(-4, 4);
  minimapCtx.closePath();
  minimapCtx.fill();

  minimapCtx.restore();

  const wx0 = 16;
  const wy0 = mh - 16;
  const wAngle = weather.windAngle;
  minimapCtx.strokeStyle = 'rgba(0, 240, 255, 0.8)';
  minimapCtx.lineWidth = 1.5;
  minimapCtx.beginPath();
  minimapCtx.moveTo(wx0, wy0);
  minimapCtx.lineTo(wx0 + Math.sin(wAngle) * 9, wy0 + Math.cos(wAngle) * 9);
  minimapCtx.stroke();
}

function startCountdown() {
  if (typeof checkTutorialTrigger === 'function' && checkTutorialTrigger()) return;
  tutorialActive = false;
  if (typeof cleanupTutorialUI === 'function') cleanupTutorialUI();
  audio.init();
  const ov = document.getElementById('gp-finale-overlay');
  if (ov) ov.style.display = 'none';
  resetChallengeTracker();
  window.mpGhostCache = {};
  if (typeof lastGpGhostRecordTime !== 'undefined') lastGpGhostRecordTime = 0;
 const isInMpRace = (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress);
  if (isInMpRace) {
    if (typeof cancelActiveDailyChallenge === 'function') cancelActiveDailyChallenge();
    challengeActive = null;
    challengeActiveDateKey = null;
    challengeActiveDayOffset = 0;
    if (typeof mpModifiers !== 'undefined' && mpModifiers && Object.values(mpModifiers).some(Boolean)) {
      challengeMod = Object.assign({}, mpModifiers);
    }
  }
  mpIsRecoveringCrash = false;
  mpCrashRecoveryTimer = 0;
  if (isInMpRace && typeof mpIsDedicatedServer !== 'undefined' && mpIsDedicatedServer) {
    mpIsSpectating = true;
    devFreeCam = true;
    gameState = 'RACING';
    const course = COURSES[selectedCourseId];
    if (course) {
      const sub = course.subtracks[selectedSubtrack] || course.subtracks['A'];
      const cp = sub.cliffPos || course.cliffPos;
      const cf = sub.cliffForward || course.cliffForward;
      devFreeCamPos.set(cp.x, cp.y + 60, cp.z);
      devFreeCamYaw = Math.atan2(-cf.x, -cf.z);
      devFreeCamPitch = 0;
    }
    if (paragliderWingGroup) paragliderWingGroup.visible = false;
    const countBox = document.getElementById('countdown-box');
    if (countBox) countBox.style.display = 'none';
    const hudOverlay = document.getElementById('hud-overlay');
    if (hudOverlay) hudOverlay.style.display = 'block';
    showScreen(null);
    return;
  }
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
  gameState = 'RUNUP';
  const hwDecor = document.getElementById('halloween-decor-wrap');
  if (hwDecor) hwDecor.style.display = 'none';
  const hwBanner = document.getElementById('happy-halloween-banner');
  if (hwBanner) {
    hwBanner.style.display = 'none';
    hwBanner.classList.remove('visible');
  }
  showScreen(null);
  stopMenuTheme(true);
  const course = COURSES[selectedCourseId] || COURSES['canyon'];
  if (!course.subtracks[selectedSubtrack]) {
    selectedSubtrack = 'A';
  }

if (!isInMpRace || !environmentGroup.children.some(c => c.name === 'terrain')) {
    buildCourse(selectedCourseId);
  }

  const activeSubtrack = course.subtracks[selectedSubtrack] || course.subtracks['A'];
  cliffLaunchPos.copy(activeSubtrack.cliffPos || course.cliffPos);
  cliffForwardDir.copy(activeSubtrack.cliffForward || course.cliffForward);

  const runwayBasePos = _tempVec1.copy(cliffLaunchPos).sub(_tempVec2.copy(cliffForwardDir).multiplyScalar(220));

  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && mpRaceInProgress && typeof getMultiplayerSlotOffset === 'function') {
    const slotOff = getMultiplayerSlotOffset();
    const cRight = new THREE.Vector3(-cliffForwardDir.z, 0, cliffForwardDir.x).normalize();
    runwayBasePos.addScaledVector(cRight, slotOff);
  }

  player.pos.copy(runwayBasePos);
  player.pitch = 0;
  player.roll = 0;
  player.flightPathPitch = 0;
  player.targetPitch = 0;
  player.targetRoll = 0;
  player.rudderDeflection = 0;
  player.speed = 0;
  player.nextGateIdx = 1;
  player.rank = 1;
  player.airbrake = false;
  player.verticalVelocity = 0;
  player.yaw = Math.atan2(-cliffForwardDir.x, -cliffForwardDir.z);
  mouseX = 0;
  mouseY = 0;

  const banner = document.getElementById('race-finish-banner');
  if (banner) banner.style.display = 'none';
  if (paragliderWingGroup) paragliderWingGroup.visible = true;
  barrelRoll.active = false;
  barrelRoll.timer = 0;
  barrelRoll.direction = 0;
  barrelRoll.cooldownTimer = 0;
  barrelRoll.immunityTimer = 0;
  lastRollLeftTapTime = 0;
  lastRollRightTapTime = 0;
  camera.rotation.set(0, 0, 0);
  camSmoothRoll = 0;
  updateCameraView(0, 0);

currentGhostRun = [];
ghostFrameIdx = 0;
playerDraftTimer = 0;
screenShake = 0;
if (ghostDeltaTimeout) {
  clearTimeout(ghostDeltaTimeout);
  ghostDeltaTimeout = null;
}
const deltaFlashEl = document.getElementById('ghost-delta-flash');
if (deltaFlashEl) deltaFlashEl.style.display = 'none';
player._usedRudderBoostThisRun = false;
player._hit165Clean = false;
player.runDistance = 0;
player.runTopSpeed = 0;
devFreeCam = false;
devTimeFrozen = false;
devWarpTimer = 0;
raceElapsedTime = 0;
pauseStartTime = 0;
pausedState = 'RACING';
restartHoldTimer = 0;
restartPromptOpacity = 0;
mouseLeftPressed = false;
mouseRightPressed = false;
for (const k in keys) keys[k] = false;

stallMechanic.active = false;
  stallMechanic.recoveryWindowTimer = 0;
  stallMechanic.bonusBannerTimer = 0;
  stallMechanic.canBonus = true;
  rudderBoost.charging = false;
  rudderBoost.chargeTimer = 0;
  rudderBoost.cooldownTimer = 0;
  rudderBoost.rearmed = true;
  rudderBoost.releasePitch = 0;
  rudderBoost.activeDir = 0;
  barrelRoll.active = false;
  barrelRoll.timer = 0;
  barrelRoll.direction = 0;
  barrelRoll.cooldownTimer = 0;
  barrelRoll.immunityTimer = 0;
  lastRollLeftTapTime = 0;
  lastRollRightTapTime = 0;
  lunarMeteorEvent.triggered = false;
  lunarMeteorEvent.active = false;
  lunarMeteorEvent.timer = 0;
  lunarMeteorEvent.impactMeshes = [];
  if (lunarMeteorEvent.group) {
    environmentGroup.remove(lunarMeteorEvent.group);
    lunarMeteorEvent.group = null;
  }

  volcanoEvent.warningActive = false;
  volcanoEvent.exploded = false;
  if (volcanoEvent.explosionGroup) {
    environmentGroup.remove(volcanoEvent.explosionGroup);
    volcanoEvent.explosionGroup = null;
    volcanoEvent.rocks = [];
    volcanoEvent.smokeSystem = null;
    volcanoEvent.denseSmokeMeshes = [];
  }
  const warnEl = document.getElementById('volcano-event-warning');
  if (warnEl) warnEl.style.display = 'none';

  if (gameMode === 'timetrial' && ghostDroneGroup) {
    const forward = cliffForwardDir.clone();
    forward.y = 0;
    forward.normalize();
    
    const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
    const offset = left.clone().multiplyScalar(35).add(forward.clone().multiplyScalar(15));
    const ghostStartPos = runwayBasePos.clone().add(offset);
    
    ghostDroneGroup.position.copy(ghostStartPos);
    ghostDroneGroup.rotation.set(0, 0, 0);
    ghostDroneGroup.rotation.order = 'YXZ';
    ghostDroneGroup.rotation.y = player.yaw;
    update2DDroneMesh(ghostDroneGroup, camera);
  }

  const hudStatsBar = document.querySelector('.hud-stats');
  const mmContainer = document.getElementById('minimap-container');
  const isHwTheme = (isHalloweenBossDuel || HALLOWEEN_EVENT_ACTIVE);
  if (hudStatsBar) hudStatsBar.classList.toggle('halloween-theme', isHwTheme);
  if (mmContainer) mmContainer.classList.toggle('halloween-theme', isHwTheme);

  gameState = 'RUNUP';
  runupProgress = 0;
  countdownElapsed = 0;
  countdownStage = 3;

  if (typeof updateHalloweenThemeVisibility === 'function') {
    updateHalloweenThemeVisibility();
  }

  if (mobileJoystickMode === 'gyro') {
    calibrateGyro();
  }

  const countBox = document.getElementById('countdown-box');
  countBox.style.display = 'block';
  countBox.innerText = '3';
  audio.playBeep(440, 'sine', 0.15);

   updateJoystickVisibility();
}

function updateRunup(dt) {
  if (gameState !== 'RUNUP') return;

  countdownElapsed += dt;

  if (countdownElapsed >= 0.9 && countdownStage === 3) {
    countdownStage = 2;
    document.getElementById('countdown-box').innerText = '2';
    audio.playBeep(440, 'sine', 0.15);
  } else if (countdownElapsed >= 1.8 && countdownStage === 2) {
    countdownStage = 1;
    document.getElementById('countdown-box').innerText = '1';
    audio.playBeep(440, 'sine', 0.15);
  } else if (countdownElapsed >= 2.7 && countdownStage === 1) {
    countdownStage = 0;
    if (mobileJoystickMode === 'gyro') {
      calibrateGyro();
    }
    document.getElementById('countdown-box').innerText = 'GO!';
    audio.playBeep(880, 'triangle', 0.3);
    camera.fov = 88;
    camera.updateProjectionMatrix();
    screenShake = 0.8;
  } else if (countdownElapsed >= 3.6 && countdownStage === 0) {
    countdownStage = -1;
    document.getElementById('countdown-box').style.display = 'none';
  }

  runupProgress += dt * 0.37;
  const runupSpeed = THREE.MathUtils.lerp(10, 68, Math.min(runupProgress, 1.0));
  player.speed = runupSpeed;

  player.pos.addScaledVector(cliffForwardDir, runupSpeed * dt * 2.2);

  if (gameMode === 'timetrial' && ghostDroneGroup) {
    ghostDroneGroup.position.addScaledVector(cliffForwardDir, runupSpeed * dt * 2.2);
    ghostDroneGroup.rotation.set(0, 0, 0);
    ghostDroneGroup.rotation.order = 'YXZ';
    ghostDroneGroup.rotation.y = player.yaw;
    update2DDroneMesh(ghostDroneGroup, camera);
  }

if (runupProgress >= 1.0) {
    player.flightPathPitch = 0;
    raceStartTime = performance.now();
    gameState = 'RACING';
   if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress && typeof mpIsDedicatedServer !== 'undefined' && mpIsDedicatedServer) {
      devFreeCam = true;
      devFreeCamPos.set(cliffLaunchPos.x, cliffLaunchPos.y + 60, cliffLaunchPos.z);
      devFreeCamYaw = Math.atan2(-cliffForwardDir.x, -cliffForwardDir.z);
      devFreeCamPitch = 0;
      if (paragliderWingGroup) paragliderWingGroup.visible = false;
    }
    document.getElementById('countdown-box').style.display = 'none';
    updateJoystickVisibility();
    const hwDecor = document.getElementById('halloween-decor-wrap');
    if (hwDecor) hwDecor.style.display = 'none';
    const hwBanner = document.getElementById('happy-halloween-banner');
    if (hwBanner) {
      hwBanner.style.display = 'none';
      hwBanner.classList.remove('visible');
    }
    if (typeof updateHalloweenThemeVisibility === 'function') {
      updateHalloweenThemeVisibility();
    }
  }

  updateCameraView(0, 0);
  updateShadowMesh(playerShadowMesh, player.pos.x, player.pos.y, player.pos.z, player.yaw, selectedCourseId);
  audio.updateWind(player.speed, false);
  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress && typeof updateMultiplayerFlight === 'function') {
    updateMultiplayerFlight(dt);
  } else {
    updateAI(dt);
  }
}


function getPlayerGliderColor(skinId) {
  const id = skinId || (typeof getEquippedSkinId === 'function' ? getEquippedSkinId() : 'default');
  const skin = (typeof GLIDER_SKINS !== 'undefined') ? GLIDER_SKINS.find(s => s.id === id) : null;
  if (skin && skin.previewColor) return skin.previewColor;
  switch (id) {
    case 'glider_santa':
      return '#c41220';
    case 'glider_halloween':
      return '#ff6600'; 
    case 'glider_16bit':
      return '#8e44ad';
    case 'default':
      return '#ee2233'; 
    case 'lava_core':
      return '#ff6600'; 
    case 'glider_tv_static':
      return '#ffffff'; 
    case 'glider_tryhard':
      return '#ff007f';
    case 'lunar_voyager':
      return '#e5a93b'; 
    case 'first_silver':
      return '#d0d7de'; 
    case 'all_bronze':
      return '#c87533'; 
    case 'first_gold':
      return '#dfb12c'; 
    case 'all_silver':
      return '#eef2f6'; 
    case 'all_gold':
      return '#ffcc00'; 
    case 'aphelion_apex':
      return '#00f0ff'; 
    case 'all_ace':
      return '#ca8aff'; 
    case 'glider_money_bag':
      return '#52b788';
    default:
      return '#00f0ff';
  }
}

let gpTrophyScene = null, gpTrophyCamera = null, gpTrophyRenderer = null;
let gpTrophyGroup = null, gpConfettiSystem = null;
let gpConfettiVels = [];

function initGrandPrixTrophy3D() {
  const canvas = document.getElementById('gp-trophy-canvas');
  if (!canvas) return;

  gpTrophyScene = new THREE.Scene();
  gpTrophyCamera = new THREE.PerspectiveCamera(40, canvas.width / canvas.height, 0.1, 100);
  gpTrophyCamera.position.set(0, 0.9, 10.8);
  gpTrophyCamera.lookAt(0, 0.2, 0);

  gpTrophyRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gpTrophyRenderer.setSize(canvas.width, canvas.height);
  gpTrophyRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const amb = new THREE.AmbientLight(0xffffff, 0.95);
  gpTrophyScene.add(amb);

  const sun = new THREE.DirectionalLight(0xfffae0, 1.4);
  sun.position.set(8, 14, 10);
  gpTrophyScene.add(sun);

  const rim = new THREE.DirectionalLight(0x00f0ff, 0.6);
  rim.position.set(-8, -4, -6);
  gpTrophyScene.add(rim);

  const count = 52;
  const cGeom = new THREE.BufferGeometry();
  const cPos = new Float32Array(count * 3);
  const cCols = new Float32Array(count * 3);
  gpConfettiVels = [];
  const palette = [
    [1.0, 0.85, 0.1], // gold
    [0.0, 0.95, 1.0], // cyan
    [1.0, 0.25, 0.6], // magenta
    [0.2, 0.95, 0.4], // green
    [1.0, 0.35, 0.15] // red/orange
  ];

  for (let i = 0; i < count; i++) {
    cPos[i * 3] = (Math.random() - 0.5) * 8.5;
    cPos[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
    cPos[i * 3 + 2] = (Math.random() - 0.5) * 5.0;
    const col = palette[Math.floor(Math.random() * palette.length)];
    cCols[i * 3] = col[0];
    cCols[i * 3 + 1] = col[1];
    cCols[i * 3 + 2] = col[2];
    gpConfettiVels.push({
      speedY: 1.5 + Math.random() * 2.2,
      driftX: (Math.random() - 0.5) * 0.8,
      wobbleSpeed: 2.2 + Math.random() * 3.5,
      wobblePhase: Math.random() * Math.PI * 2
    });
  }

  cGeom.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cGeom.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
  const cMat = new THREE.PointsMaterial({
    size: 2.2,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  gpConfettiSystem = new THREE.Points(cGeom, cMat);
  gpTrophyScene.add(gpConfettiSystem);
}

function getGrandPrixEarnedStars() {
  if (!grandPrixState.active || !grandPrixState.racers[0]) return 0;
  const playerRacer = grandPrixState.racers[0];
  const isAce = playerRacer.finishes.length > 0 && playerRacer.finishes.every(f => f === 1);
  if (isAce) {
    if (grandPrixState.difficulty === 'hard' || grandPrixState.difficulty === 'impossible') return 3;
    if (grandPrixState.difficulty === 'medium') return 2;
    if (grandPrixState.difficulty === 'easy') return 1;
  }
  return 0;
}

function updateGrandPrixTrophyModel(rank) {
  if (!gpTrophyScene) initGrandPrixTrophy3D();
  const earnedStars = getGrandPrixEarnedStars();
  const trophyImg = document.getElementById('gp-summary-trophy-img');
  const starsDisp = document.getElementById('gp-summary-stars-display');

  if (trophyImg) {
    trophyImg.style.display = (earnedStars === 3) ? 'block' : 'none';
  }
  if (starsDisp) {
    let html = '';
    for (let s = 1; s <= 3; s++) {
      const isFilled = s <= earnedStars;
      const char = isFilled ? '★' : '☆';
      const col = isFilled ? 'var(--gold)' : 'var(--mono-20)';
      html += `<span style="color: ${col}; text-shadow: ${isFilled ? '0 0 10px var(--gold)' : 'none'};">${char}</span>`;
    }
    starsDisp.innerHTML = html;
  }
}


const GRAND_PRIX_CUPS = [
  {
    id: 'sunrise',
    name: 'Sunrise Cup',
    image: 'assets/img/sunrisecup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Rookie / Cruising',
    races: [
      { courseId: 'canyon', subtrack: 'A', name: 'Red Rock Slalom' },
      { courseId: 'islands', subtrack: 'A', name: 'Broken Gates' },
      { courseId: 'coastal', subtrack: 'A', name: 'Storm Beacon' }
    ]
  },
  {
    id: 'ember',
    name: 'Ember Cup',
    image: 'assets/img/embercup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Rookie / Alien',
    races: [
      { courseId: 'volcano', subtrack: 'A', name: 'Obsidian Shore' },
      { courseId: 'glacial', subtrack: 'A', name: 'Subzero Summit' },
      { courseId: 'moon', subtrack: 'A', name: 'Apollo Landing' }
    ]
  },
  {
    id: 'gale',
    name: 'Gale Cup',
    image: 'assets/img/galecup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Pro / Sinks',
    races: [
      { courseId: 'canyon', subtrack: 'B', name: 'Needle Peak Ascent' },
      { courseId: 'islands', subtrack: 'B', name: 'Abyssal' },
      { courseId: 'coastal', subtrack: 'B', name: 'Ghost Fleet' }
    ]
  },
  {
    id: 'aether',
    name: 'Aether Cup',
    image: 'assets/img/aethercup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Pro / Endurance',
    races: [
      { courseId: 'volcano', subtrack: 'B', name: 'Ashfall Ridge' },
      { courseId: 'glacial', subtrack: 'B', name: 'Razor Pass' },
      { courseId: 'moon', subtrack: 'B', name: 'Rover Rally' }
    ]
  },
  {
    id: 'odyssey',
    name: 'Odyssey Cup',
    image: 'assets/img/odysseycup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Master / Marathon',
    races: [
      { courseId: 'canyon', subtrack: 'C', name: 'Grand Canyon' },
      { courseId: 'islands', subtrack: 'C', name: 'Sky Citadel' },
      { courseId: 'coastal', subtrack: 'C', name: 'Jagged Horizon' }
    ]
  },
  {
    id: 'aphelion',
    name: 'Aphelion Cup',
    image: 'assets/img/aphelioncup.png',
    tier: 'Select Start Championship to begin!',
    vibe: 'Aphelion / Finale',
    races: [
      { courseId: 'volcano', subtrack: 'C', name: 'Caldera Breach' },
      { courseId: 'glacial', subtrack: 'C', name: 'Polar Expedition' },
      { courseId: 'moon', subtrack: 'C', name: 'The Final Step' }
    ]
  }
];

const ALL_STANDARD_TRACKS = [
  { courseId: 'canyon', subtrack: 'A', name: 'Red Rock Slalom' },
  { courseId: 'canyon', subtrack: 'B', name: 'Needle Peak Ascent' },
  { courseId: 'canyon', subtrack: 'C', name: 'Grand Canyon' },
  { courseId: 'islands', subtrack: 'A', name: 'Broken Gates' },
  { courseId: 'islands', subtrack: 'B', name: 'Abyssal' },
  { courseId: 'islands', subtrack: 'C', name: 'Sky Citadel' },
  { courseId: 'coastal', subtrack: 'A', name: 'Storm Beacon' },
  { courseId: 'coastal', subtrack: 'B', name: 'Ghost Fleet' },
  { courseId: 'coastal', subtrack: 'C', name: 'Jagged Horizon' },
  { courseId: 'volcano', subtrack: 'A', name: 'Obsidian Shore' },
  { courseId: 'volcano', subtrack: 'B', name: 'Ashfall Ridge' },
  { courseId: 'volcano', subtrack: 'C', name: 'Caldera Breach' },
  { courseId: 'glacial', subtrack: 'A', name: 'Subzero Summit' },
  { courseId: 'glacial', subtrack: 'B', name: 'Razor Pass' },
  { courseId: 'glacial', subtrack: 'C', name: 'Polar Expedition' },
  { courseId: 'moon', subtrack: 'A', name: 'Apollo Landing' },
  { courseId: 'moon', subtrack: 'B', name: 'Rover Rally' },
  { courseId: 'moon', subtrack: 'C', name: 'The Final Step' }
];

let selectedSelectTab = 'single'; // 'single' | 'gp'
let selectedGpCupId = 'sunrise';
let selectedGpDifficulty = localStorage.getItem('glider_gp_difficulty') || 'medium';
if (selectedGpDifficulty === 'impossible' && !impossibleDifficultyUnlocked) {
  selectedGpDifficulty = 'medium';
}
let shuffleTracksCache = null;

const grandPrixState = {
  active: false,
  cupId: 'sunrise',
  cupData: null,
  currentRaceIndex: 0,
  difficulty: 'medium',
  races: [],
  racers: []
};

const GP_POINTS_TABLE = { 1: 10, 2: 6, 3: 4, 4: 3, 5: 2 };

function generateRandomShuffleTracks() {
  const pool = [...ALL_STANDARD_TRACKS];
  const chosen = [];
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }
  return chosen;
}

function sortGrandPrixStandings(racers) {
  return [...racers].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const aWins = a.finishes.filter(f => f === 1).length;
    const bWins = b.finishes.filter(f => f === 1).length;
    if (bWins !== aWins) return bWins - aWins;
    const aTotalTime = a.times.reduce((sum, t) => sum + t, 0);
    const bTotalTime = b.times.reduce((sum, t) => sum + t, 0);
    if (Math.abs(aTotalTime - bTotalTime) > 0.05) return aTotalTime - bTotalTime;
    const aMinTime = Math.min(...a.times);
    const bMinTime = Math.min(...b.times);
    return aMinTime - bMinTime;
  });
}

function renderGrandPrixCupList() {
  const listEl = document.getElementById('gp-cup-list');
  const listElDt = document.getElementById('gp-cup-list-dt');
  
  if (listEl) listEl.innerHTML = '';
  if (listElDt) listElDt.innerHTML = '';

  GRAND_PRIX_CUPS.forEach(cup => {
    const isActive = (selectedGpCupId === cup.id);
    const savedStars = parseInt(localStorage.getItem(`gp_stars_${cup.id}`) || '0', 10);
    const bestPos = parseInt(localStorage.getItem(`gp_best_pos_${cup.id}`) || '99', 10);
    const bestPts = localStorage.getItem(`gp_best_pts_${cup.id}`);

    let bestBadge = '';
    if (bestPos <= 5 && bestPts !== null) {
      const posNames = { 1: '1ST', 2: '2ND', 3: '3RD', 4: '4TH', 5: '5TH' };
      const col = bestPos === 1 ? 'var(--gold)' : (bestPos === 2 ? '#d0d7de' : (bestPos === 3 ? '#cd7f32' : 'var(--mono-60)'));
      bestBadge = `<div class="pb-tag" style="color: ${col}; font-size: 8.5px; margin-top: 3px;">BEST: ${posNames[bestPos]} (${bestPts} PTS)</div>`;
    }

    let starSlotsHtml = '';
    for (let s = 0; s < 3; s++) {
      const earned = s < savedStars;
      const starChar = earned ? '★' : '☆';
      const col = earned ? 'var(--gold)' : 'var(--mono-20)';
      starSlotsHtml += `<span style="color: ${col}; font-size: 13px; line-height: 1;">${starChar}</span>`;
    }

    if (listEl) {
      const card = document.createElement('div');
      card.className = `course-grid-card cup-opt ${isActive ? 'active' : ''}`;
      card.setAttribute('data-cup', cup.id);
      card.innerHTML = `
        <img src="${cup.image}" alt="${cup.name}">
        <div class="course-grid-name">${cup.name}</div>
        <div style="display: flex; gap: 4px; margin-top: 4px; align-items: center;">${starSlotsHtml}</div>
        ${bestBadge}
      `;
      card.addEventListener('click', () => {
        audio.init();
        document.querySelectorAll('.cup-opt').forEach(c => c.classList.remove('active'));
        document.querySelectorAll(`.cup-opt[data-cup="${cup.id}"]`).forEach(c => c.classList.add('active'));
        selectedGpCupId = cup.id;
        openGrandPrixPreview();
      });
      listEl.appendChild(card);
    }
    
    if (listElDt) {
      const cardDt = document.createElement('div');
      cardDt.className = `track-opt cup-opt ${isActive ? 'active' : ''}`;
      cardDt.setAttribute('data-cup', cup.id);
      cardDt.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 4px; pointer-events: none;">
          <img src="${cup.image}" alt="${cup.name}" style="max-height: 42px; width: auto; object-fit: contain;">
          <div class="track-desc">${cup.tier}</div>
          ${bestBadge}
        </div>
        <div style="display: flex; gap: 4px; align-items: center; pointer-events: none;">${starSlotsHtml}</div>
      `;
      cardDt.addEventListener('click', () => {
        audio.init();
        selectedGpCupId = cup.id;
        document.querySelectorAll('.cup-opt').forEach(c => {
          c.classList.toggle('active', c.getAttribute('data-cup') === cup.id);
        });
        refreshDashboardGp();
        openDashboardRight('gp');
      });
      listElDt.appendChild(cardDt);
    }
  });

  const btnShuffle = document.getElementById('btn-gp-shuffle') || document.getElementById('gp-cup-shuffle');
  if (btnShuffle) {
    btnShuffle.onclick = () => {
      audio.init();
      selectedGpCupId = 'shuffle';
      openGrandPrixPreview();
    };
  }
}

function openGrandPrixPreview() {
  audio.init();
  let cupData, races;

  if (selectedGpCupId === 'shuffle') {
    shuffleTracksCache = generateRandomShuffleTracks();
    cupData = {
      id: 'shuffle',
      name: 'Random Shuffle',
      tier: 'ARCADE / 4 RANDOM TRACKS'
    };
    races = shuffleTracksCache;
  } else {
    cupData = GRAND_PRIX_CUPS.find(c => c.id === selectedGpCupId) || GRAND_PRIX_CUPS[0];
    races = cupData.races;
  }

  grandPrixState.cupId = selectedGpCupId;
  grandPrixState.cupData = cupData;
  grandPrixState.races = races;
  grandPrixState.difficulty = selectedGpDifficulty;

  document.getElementById('gp-preview-title').innerText = cupData.name.toUpperCase();
  document.getElementById('gp-preview-subtitle').innerText = cupData.tier;

  const diffNameMap = { easy: 'EASY', medium: 'MEDIUM', hard: 'INSANE', impossible: 'IMPOSSIBLE' };
  document.getElementById('gp-preview-diff-label').innerText = diffNameMap[selectedGpDifficulty] || 'MEDIUM';

  const previewList = document.getElementById('gp-preview-tracks');
  previewList.innerHTML = '';
  races.forEach((r, idx) => {
    const item = document.createElement('div');
    item.className = 'track-opt';
    item.style.pointerEvents = 'none';
    item.style.cursor = 'default';
    item.innerHTML = `
      <div>
        <div class="track-name" style="color: var(--white);">RACE ${idx + 1}: ${r.name.toUpperCase()}</div>
        <div class="track-desc">${r.courseId.toUpperCase()} ${r.subtrack}</div>
      </div>
    `;
    previewList.appendChild(item);
  });

  showScreen('screen-gp-preview');
}

function startGrandPrixCup() {
  audio.init();
  const ov = document.getElementById('gp-finale-overlay');
  if (ov) ov.style.display = 'none';
   window.mpGpRecapRaces = [];
  grandPrixState.active = true;
  grandPrixState.currentRaceIndex = 0;

grandPrixState.racers = [
    { id: 'player', name: 'YOU', color: getPlayerGliderColor(), isPlayer: true, points: 0, finishes: [], times: [] },
    { id: 'ai0', name: 'VORTEX', color: '#e74c3c', isPlayer: false, points: 0, finishes: [], times: [] },
    { id: 'ai1', name: 'ZEPHYR', color: '#f39c12', isPlayer: false, points: 0, finishes: [], times: [] },
    { id: 'ai2', name: 'PHANTOM', color: '#9b59b6', isPlayer: false, points: 0, finishes: [], times: [] },
    { id: 'ai3', name: 'ECHO', color: '#2ecc71', isPlayer: false, points: 0, finishes: [], times: [] }
  ];

  const firstRace = grandPrixState.races[0];
  selectedCourseId = firstRace.courseId;
  selectedSubtrack = firstRace.subtrack;
  selectedDifficulty = grandPrixState.difficulty;
  gameMode = 'race';

  startCountdown();
}

let gpHighlightActive = false;
let gpHighlightPlaylist = [];
let gpHighlightIndex = 0;
let gpHighlightTimer = 0;
let gpHighlightDronesGroup = null;
let gpHighlightDroneMeshes = {};
let gpHighlightOnComplete = null;
let gpHighlightBlackoutTimeout = null;
let gpHighlightCurrentCourseId = null;
let gpHighlightCurrentSubtrack = null;
let gpHighlightSavedCourseId = null;
let gpHighlightSavedSubtrack = null;
let gpHighlightActiveGhostCache = {};
let gpHighlightFlybyPos = null;

function hideNonHighlightRacers() {
  if (paragliderWingGroup) paragliderWingGroup.visible = false;
  if (playerShadowMesh) playerShadowMesh.visible = false;
  if (ghostDroneGroup) ghostDroneGroup.visible = false;
  if (typeof aiGliders !== 'undefined' && Array.isArray(aiGliders)) {
    aiGliders.forEach(ai => {
      if (ai.mesh) ai.mesh.visible = false;
      if (ai.shadowMesh) ai.shadowMesh.visible = false;
    });
  }
  if (typeof mpRemoteDrones !== 'undefined' && mpRemoteDrones) {
    for (const id in mpRemoteDrones) {
      if (mpRemoteDrones[id]) mpRemoteDrones[id].visible = false;
    }
  }
}

function sampleRacerFrame(frames, t) {
  if (!frames || frames.length === 0) return null;
  if (t < frames[0].t - 0.25 || t > frames[frames.length - 1].t + 0.5) return null;
  if (t <= frames[0].t) return frames[0];
  if (t >= frames[frames.length - 1].t) return frames[frames.length - 1];
  let low = 0, high = frames.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (frames[mid].t < t) low = mid + 1;
    else high = mid - 1;
  }
  const i0 = Math.max(0, low - 1);
  const i1 = Math.min(frames.length - 1, low);
  const f0 = frames[i0];
  const f1 = frames[i1];
  if (i0 === i1) return f0;
  const factor = (t - f0.t) / (f1.t - f0.t);

  let dYaw = f1.yaw - f0.yaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;

  let dRoll = f1.roll - f0.roll;
  while (dRoll > Math.PI) dRoll -= Math.PI * 2;
  while (dRoll < -Math.PI) dRoll += Math.PI * 2;

  return {
    x: f0.x + (f1.x - f0.x) * factor,
    y: f0.y + (f1.y - f0.y) * factor,
    z: f0.z + (f1.z - f0.z) * factor,
    pitch: f0.pitch + (f1.pitch - f0.pitch) * factor,
    yaw: f0.yaw + dYaw * factor,
    roll: f0.roll + dRoll * factor,
    speed: f0.speed + ((f1.speed || 0) - (f0.speed || 0)) * factor,
    name: f0.name || 'PILOT',
    color: f0.color || '#00f0ff'
  };
}

function scanGrandPrixHighlights(recapSource) {
  let raceList = [];
  if (Array.isArray(recapSource)) {
    raceList = recapSource;
  } else if (recapSource && typeof recapSource === 'object') {
    raceList = [{
      courseId: selectedCourseId,
      subtrack: selectedSubtrack,
      raceIndex: 0,
      ghostCache: recapSource
    }];
  }
  if (raceList.length === 0) return [];

  const cameraAngles = ['chase', 'flyby', 'orbit', 'hero', 'topdown', 'wingtip'];
  let lastCamType = null;
  const maxPerRace = raceList.length === 1 ? 4 : 2;
  const playlist = [];

  for (let rIdx = 0; rIdx < raceList.length; rIdx++) {
    const race = raceList[rIdx];
    const ghostCache = race.ghostCache || {};
    const filtered = {};
    for (const rId in ghostCache) {
      const arr = (ghostCache[rId] || []).filter(f => f.t >= 3.0);
      if (arr.length >= 4) filtered[rId] = arr;
    }
    const racerIds = Object.keys(filtered);
    if (racerIds.length === 0) continue;

    const events = [];

    for (let r = 0; r < racerIds.length; r++) {
      const rId = racerIds[r];
      const frames = filtered[rId];
      for (let i = 1; i < frames.length; i++) {
        let dRoll = Math.abs(frames[i].roll - frames[i - 1].roll);
        while (dRoll > Math.PI) dRoll -= Math.PI * 2;
        dRoll = Math.abs(dRoll);
        if (dRoll > 1.4) {
          events.push({
            type: 'BARREL_ROLL',
            racerId: rId,
            time: frames[i].t,
            duration: 4.2,
            priority: 10
          });
          break;
        }
      }
    }

    let bumpCooldown = 0;
    for (let i = 0; i < racerIds.length; i++) {
      const id1 = racerIds[i];
      const f1List = filtered[id1];
      for (let j = i + 1; j < racerIds.length; j++) {
        const id2 = racerIds[j];
        const f2List = filtered[id2];
        let idx2 = 0;
        for (let k = 0; k < f1List.length; k++) {
          const f1 = f1List[k];
          while (idx2 < f2List.length - 1 && f2List[idx2].t < f1.t - 0.08) {
            idx2++;
          }
          const f2 = f2List[idx2];
          if (Math.abs(f1.t - f2.t) < 0.25) {
            const dist = Math.hypot(f1.x - f2.x, f1.z - f2.z);
            if (dist < 35 && f1.t > bumpCooldown) {
              events.push({
                type: 'NEAR_MISS',
                racerId: id1,
                time: f1.t,
                duration: 4.2,
                priority: 8
              });
              bumpCooldown = f1.t + 5.0;
            }
          }
        }
      }
    }

    for (let i = 0; i < racerIds.length; i++) {
      const id1 = racerIds[i];
      const f1List = filtered[id1];
      for (let j = 0; j < racerIds.length; j++) {
        if (i === j) continue;
        const id2 = racerIds[j];
        const f2List = filtered[id2];
        let draftStart = null;
        let idx2 = 0;
        for (let k = 0; k < f1List.length; k++) {
          const f1 = f1List[k];
          while (idx2 < f2List.length - 1 && f2List[idx2].t < f1.t - 0.08) {
            idx2++;
          }
          const f2 = f2List[idx2];
          if (Math.abs(f1.t - f2.t) < 0.25) {
            const dx = f2.x - f1.x;
            const dz = f2.z - f1.z;
            const dist = Math.hypot(dx, dz);
            const fwdX = -Math.sin(f1.yaw || 0);
            const fwdZ = -Math.cos(f1.yaw || 0);
            const fwdDot = dx * fwdX + dz * fwdZ;
            const sideDot = Math.abs(dx * (-fwdZ) + dz * fwdX);
            if (dist <= 200 && fwdDot < -15 && sideDot < 45) {
              if (draftStart === null) {
                draftStart = f1.t;
              } else if (f1.t - draftStart >= 1.8) {
                events.push({
                  type: 'DRAFTING',
                  racerId: id2,
                  time: draftStart + 0.9,
                  duration: 4.2,
                  priority: 7
                });
                draftStart = null;
                break;
              }
            } else {
              draftStart = null;
            }
          }
        }
      }
    }

    const primaryId = filtered['player'] ? 'player' : racerIds[0];
    const pFrames = filtered[primaryId] || [];
    if (pFrames.length >= 4) {
      let fastest = pFrames[0];
      for (let i = 1; i < pFrames.length; i++) {
        if ((pFrames[i].speed || 0) > (fastest.speed || 0)) fastest = pFrames[i];
      }
      events.push({
        type: 'TOP_SPEED',
        racerId: primaryId,
        time: fastest.t,
        duration: 4.2,
        priority: 5
      });

      const earlyFrame = pFrames[Math.min(pFrames.length - 1, Math.floor(pFrames.length * 0.28))];
      const lateFrame = pFrames[Math.min(pFrames.length - 1, Math.floor(pFrames.length * 0.72))];
      events.push({
        type: 'ACTION_EARLY',
        racerId: primaryId,
        time: earlyFrame.t,
        duration: 4.2,
        priority: 4
      });
      events.push({
        type: 'ACTION_LATE',
        racerId: racerIds.length > 1 ? racerIds[1 % racerIds.length] : primaryId,
        time: lateFrame.t,
        duration: 4.2,
        priority: 3
      });
    }

    events.sort((a, b) => b.priority - a.priority);
    const raceSelected = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const clashes = raceSelected.some(s => Math.abs(ev.time - s.time) < 4.5);
      if (!clashes) raceSelected.push(ev);
      if (raceSelected.length >= maxPerRace) break;
    }

    raceSelected.sort((a, b) => a.time - b.time);
    for (let i = 0; i < raceSelected.length; i++) {
      const ev = raceSelected[i];
      const availableAngles = cameraAngles.filter(a => a !== lastCamType);
      const camType = availableAngles[Math.floor(Math.random() * availableAngles.length)] || 'chase';
      lastCamType = camType;

      const rFrames = filtered[ev.racerId] || pFrames;
      const minT = rFrames[0] ? rFrames[0].t : 3.0;
      const maxT = rFrames[rFrames.length - 1] ? rFrames[rFrames.length - 1].t : ev.time + 2.0;
      let startT = Math.max(minT, ev.time - 1.4);
      if (startT + ev.duration > maxT && maxT - ev.duration >= minT) {
        startT = maxT - ev.duration;
      }

      playlist.push({
        type: ev.type,
        racerId: ev.racerId,
        courseId: race.courseId,
        subtrack: race.subtrack,
        ghostCache: ghostCache,
        time: ev.time,
        startTime: startT,
        duration: ev.duration,
        cameraType: camType,
        baseAngle: Math.random() * Math.PI * 2
      });
    }
  }

  return playlist;
}

function createHighlightDroneMesh(skinId, colorHex, useTint) {
  if (typeof createRemoteDroneMesh === 'function') {
    const m = createRemoteDroneMesh(skinId || 'ghost_default');
    if (useTint && colorHex) {
      m.traverse(child => {
        if (child.isMesh && child.material) {
          child.material = child.material.clone();
          if (child.material.color) child.material.color.set(colorHex);
        }
      });
    }
    return m;
  }
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex || 0x00f0ff });
  const body = new THREE.Mesh(new THREE.ConeGeometry(5, 24, 4).rotateX(-Math.PI / 2), mat);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(42, 0.4, 6), mat);
  wing.position.set(0, 0, 3);
  grp.add(body, wing);
  return grp;
}

function buildHighlightDronesForCache(ghostCache) {
  if (gpHighlightDronesGroup && environmentGroup) {
    environmentGroup.remove(gpHighlightDronesGroup);
  }
  gpHighlightDronesGroup = new THREE.Group();
  gpHighlightDroneMeshes = {};
  gpHighlightActiveGhostCache = ghostCache || {};

  for (const rId in gpHighlightActiveGhostCache) {
    const frames = gpHighlightActiveGhostCache[rId];
    if (frames && frames.length > 0) {
      const firstF = frames[0];
      const useTint = firstF.useTint !== undefined ? firstF.useTint : (!firstF.skinId || firstF.skinId === 'ghost_default');
      const m = createHighlightDroneMesh(firstF.skinId || 'ghost_default', firstF.color, useTint);
      m.visible = false;
      gpHighlightDronesGroup.add(m);
      gpHighlightDroneMeshes[rId] = m;
    }
  }
  if (environmentGroup) {
    environmentGroup.add(gpHighlightDronesGroup);
  }
}

function startGrandPrixHighlightReel(onComplete) {
  gpHighlightOnComplete = onComplete;
  const recapSource = (window.mpGpRecapRaces && window.mpGpRecapRaces.length > 0)
    ? window.mpGpRecapRaces
    : (window.mpGhostCache && Object.keys(window.mpGhostCache).length > 0 ? window.mpGhostCache : null);

  if (!recapSource) {
    if (gpHighlightOnComplete) gpHighlightOnComplete();
    return;
  }

  gpHighlightPlaylist = scanGrandPrixHighlights(recapSource);
  if (!gpHighlightPlaylist || gpHighlightPlaylist.length === 0) {
    if (gpHighlightOnComplete) gpHighlightOnComplete();
    return;
  }

  gpHighlightActive = true;
  gpHighlightIndex = 0;
  gpHighlightTimer = 0;
  gpHighlightSavedCourseId = selectedCourseId;
  gpHighlightSavedSubtrack = selectedSubtrack;
  gpHighlightCurrentCourseId = selectedCourseId;
  gpHighlightCurrentSubtrack = selectedSubtrack;
  gpHighlightFlybyPos = null;

  let cupSubtitle = '';
  if (grandPrixState && grandPrixState.active && grandPrixState.cupData) {
    cupSubtitle = grandPrixState.cupData.name.toUpperCase();
  } else if (typeof mpGpMode !== 'undefined' && mpGpMode && typeof GRAND_PRIX_CUPS !== 'undefined') {
    const cup = GRAND_PRIX_CUPS.find(c => c.id === mpGpCupId);
    cupSubtitle = cup ? cup.name.toUpperCase() : (mpGpCupId === 'shuffle' ? 'RANDOM SHUFFLE' : '');
  }

  let fadeEl = document.getElementById('gp-highlight-fade');
  if (!fadeEl) {
    fadeEl = document.createElement('div');
    fadeEl.id = 'gp-highlight-fade';
    fadeEl.style.cssText = 'position:fixed;inset:0;background:#000000;z-index:680;pointer-events:auto;transition:opacity 0.6s ease;opacity:0;display:none;align-items:center;justify-content:center;';
    fadeEl.onclick = (e) => {
      e.stopPropagation();
      skipGrandPrixHighlightReel();
    };
    document.body.appendChild(fadeEl);
  }
  fadeEl.innerHTML = `
    <div style="text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;pointer-events:none;">
      <div style="font-size:24px;font-weight:900;letter-spacing:5px;color:var(--gold);text-shadow:0 0 18px rgba(241,196,15,0.65);text-transform:uppercase;">GRAND PRIX RECAP</div>
      ${cupSubtitle ? `<div style="font-size:11px;font-weight:700;letter-spacing:3px;color:var(--mono-60);text-transform:uppercase;">${cupSubtitle}</div>` : ''}
    </div>
  `;

  let broadcastUI = document.getElementById('gp-highlight-broadcast-ui');
  if (!broadcastUI) {
    broadcastUI = document.createElement('div');
    broadcastUI.id = 'gp-highlight-broadcast-ui';
    broadcastUI.style.cssText = 'position:fixed;inset:0;z-index:675;display:none;flex-direction:column;justify-content:space-between;padding:22px 28px;pointer-events:auto;user-select:none;cursor:pointer;background:linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 18%, transparent 84%, rgba(0,0,0,0.5) 100%);box-sizing:border-box;';
    broadcastUI.innerHTML = `
      <div style="display:flex;justify-content:flex-start;align-items:center;width:100%;pointer-events:none;">
        <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(0,0,0,0.55);padding:5px 12px;border:1px solid rgba(255,255,255,0.18);border-radius:3px;">
          <span style="display:inline-block;width:8px;height:8px;background:#ff2222;border-radius:50%;box-shadow:0 0 8px #ff2222;"></span>
          <span style="font-family:monospace;font-size:11px;font-weight:900;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">RECAP</span>
          <span id="gp-highlight-clip-title" style="font-size:10.5px;font-weight:700;letter-spacing:1.5px;color:var(--cyan);text-transform:uppercase;"></span>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;align-items:flex-end;width:100%;pointer-events:none;">
        <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:rgba(255,255,255,0.65);text-shadow:0 1px 4px #000;text-transform:uppercase;">ESC / TAP TO SKIP</div>
      </div>
    `;
    broadcastUI.onclick = (e) => {
      e.stopPropagation();
      skipGrandPrixHighlightReel();
    };
    document.body.appendChild(broadcastUI);
  }

  fadeEl.style.display = 'flex';
  fadeEl.style.opacity = '1';

  const hudOverlay = document.getElementById('hud-overlay');
  if (hudOverlay) hudOverlay.style.display = 'none';
  const finishBanner = document.getElementById('race-finish-banner');
  if (finishBanner) finishBanner.style.display = 'none';
  const countBox = document.getElementById('countdown-box');
  if (countBox) countBox.style.display = 'none';
  if (typeof hideMpSpectateButton === 'function') hideMpSpectateButton();
  hideNonHighlightRacers();

  if (typeof audio !== 'undefined' && audio.stopAllAudio) audio.stopAllAudio();

  gpHighlightBlackoutTimeout = setTimeout(() => {
    if (!gpHighlightActive) return;
    broadcastUI.style.display = 'flex';
    if (typeof playMenuTheme === 'function') playMenuTheme('pause');
    gameState = 'GP_HIGHLIGHTS';
    startHighlightClip(0);
    fadeEl.style.opacity = '0';
    setTimeout(() => {
      if (fadeEl) {
        fadeEl.style.display = 'none';
        fadeEl.innerHTML = '';
      }
    }, 600);
  }, 1800);
}

function startHighlightClip(idx) {
  if (!gpHighlightPlaylist || idx >= gpHighlightPlaylist.length) {
    finishGrandPrixHighlightReel();
    return;
  }
  gpHighlightIndex = idx;
  gpHighlightTimer = 0;
  const clip = gpHighlightPlaylist[idx];

  if (clip.courseId && (clip.courseId !== gpHighlightCurrentCourseId || clip.subtrack !== gpHighlightCurrentSubtrack)) {
    gpHighlightCurrentCourseId = clip.courseId;
    gpHighlightCurrentSubtrack = clip.subtrack;
    selectedCourseId = clip.courseId;
    selectedSubtrack = clip.subtrack;
    if (typeof buildCourse === 'function') {
      buildCourse(clip.courseId);
    }
    buildHighlightDronesForCache(clip.ghostCache);
  } else if (!gpHighlightDronesGroup || gpHighlightActiveGhostCache !== clip.ghostCache) {
    buildHighlightDronesForCache(clip.ghostCache);
  }

  hideNonHighlightRacers();

  gpHighlightFlybyPos = null;
  if (clip.cameraType === 'flyby') {
    const midFrame = sampleRacerFrame(gpHighlightActiveGhostCache[clip.racerId], clip.startTime + clip.duration * 0.55);
    if (midFrame) {
      const rightX = Math.cos(midFrame.yaw);
      const rightZ = -Math.sin(midFrame.yaw);
      const side = (clip.baseAngle > Math.PI) ? 1 : -1;
      gpHighlightFlybyPos = new THREE.Vector3(
        midFrame.x + rightX * side * 28,
        midFrame.y + 8,
        midFrame.z + rightZ * side * 28
      );
    }
  }

  const courseObj = COURSES[clip.courseId];
  const trackName = courseObj?.subtracks?.[clip.subtrack]?.name || (courseObj ? courseObj.name : clip.courseId);
  const titleEl = document.getElementById('gp-highlight-clip-title');
  if (titleEl) titleEl.innerText = trackName ? trackName.toUpperCase() : '';
}

function updateGrandPrixHighlights(dt) {
  if (!gpHighlightActive || !gpHighlightPlaylist || gpHighlightIndex >= gpHighlightPlaylist.length) return;
  const clip = gpHighlightPlaylist[gpHighlightIndex];
  gpHighlightTimer += dt;

  if (volcanoEruptionSystem) updateVolcanoEruption(dt);

  const curRaceTime = clip.startTime + gpHighlightTimer;

  for (const rId in gpHighlightDroneMeshes) {
    const mesh = gpHighlightDroneMeshes[rId];
    const frame = sampleRacerFrame(gpHighlightActiveGhostCache[rId], curRaceTime);
    if (frame) {
      mesh.visible = true;
      mesh.position.set(frame.x, frame.y, frame.z);
      mesh.rotation.set(0, 0, 0);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = frame.yaw;
      mesh.rotation.x = frame.pitch;
      mesh.rotation.z = frame.roll;
      if (mesh.is2DDrone && typeof update2DDroneMesh === 'function' && camera) {
        update2DDroneMesh(mesh, camera);
      }
    } else {
      mesh.visible = false;
    }
  }

  const primary = sampleRacerFrame(gpHighlightActiveGhostCache[clip.racerId], curRaceTime);
  if (primary && camera) {
    const fwdX = -Math.sin(primary.yaw);
    const fwdZ = -Math.cos(primary.yaw);
    const rightX = Math.cos(primary.yaw);
    const rightZ = -Math.sin(primary.yaw);
    const progress = Math.min(1.0, gpHighlightTimer / clip.duration);

    if (clip.cameraType === 'flyby' && gpHighlightFlybyPos) {
      camera.position.copy(gpHighlightFlybyPos);
      camera.lookAt(primary.x, primary.y + 1, primary.z);
    } else if (clip.cameraType === 'chase') {
      const sway = Math.sin(progress * Math.PI) * 14;
      camera.position.set(
        primary.x - fwdX * 38 + rightX * (10 + sway),
        primary.y + 10,
        primary.z - fwdZ * 38 + rightZ * (10 + sway)
      );
      camera.lookAt(primary.x + fwdX * 18, primary.y + 1, primary.z + fwdZ * 18);
    } else if (clip.cameraType === 'topdown') {
      camera.position.set(
        primary.x - fwdX * 32 + rightX * 16,
        primary.y + 92,
        primary.z - fwdZ * 32 + rightZ * 16
      );
      camera.lookAt(primary.x + fwdX * 10, primary.y, primary.z + fwdZ * 10);
    } else if (clip.cameraType === 'wingtip') {
      const side = (clip.baseAngle > Math.PI) ? 1 : -1;
      camera.position.set(
        primary.x + rightX * side * 26 - fwdX * (8 - progress * 12),
        primary.y + 4.5,
        primary.z + rightZ * side * 26 - fwdZ * (8 - progress * 12)
      );
      camera.lookAt(primary.x + fwdX * 8, primary.y + 1, primary.z + fwdZ * 8);
    } else if (clip.cameraType === 'orbit') {
      const angle = progress * 2.1 + (clip.baseAngle || 0);
      const elev = 28 * (Math.PI / 180);
      const dist = 58;
      camera.position.set(
        primary.x + Math.cos(angle) * Math.cos(elev) * dist,
        primary.y + Math.sin(elev) * dist,
        primary.z + Math.sin(angle) * Math.cos(elev) * dist
      );
      camera.lookAt(primary.x, primary.y + 2, primary.z);
    } else {
      const panX = (progress - 0.5) * 16;
      camera.position.set(
        primary.x + fwdX * 40 + rightX * (12 + panX),
        primary.y + 8 + progress * 4,
        primary.z + fwdZ * 40 + rightZ * (12 + panX)
      );
      camera.lookAt(primary.x, primary.y + 2, primary.z);
    }
    camera.rotation.z = 0;
  }

  if (gpHighlightTimer >= clip.duration) {
    startHighlightClip(gpHighlightIndex + 1);
  }
}

function skipGrandPrixHighlightReel() {
  finishGrandPrixHighlightReel();
}

function finishGrandPrixHighlightReel() {
  if (!gpHighlightActive) return;
  gpHighlightActive = false;

  if (gpHighlightBlackoutTimeout) {
    clearTimeout(gpHighlightBlackoutTimeout);
    gpHighlightBlackoutTimeout = null;
  }

  if (typeof stopMenuTheme === 'function') {
    stopMenuTheme(true);
  }

  const fadeEl = document.getElementById('gp-highlight-fade');
  if (fadeEl) {
    fadeEl.style.opacity = '0';
    fadeEl.style.display = 'none';
    fadeEl.innerHTML = '';
  }
  const broadcastUI = document.getElementById('gp-highlight-broadcast-ui');
  if (broadcastUI) broadcastUI.style.display = 'none';

  if (gpHighlightDronesGroup && environmentGroup) {
    environmentGroup.remove(gpHighlightDronesGroup);
    gpHighlightDronesGroup = null;
  }
  gpHighlightDroneMeshes = {};
  gpHighlightActiveGhostCache = {};
  gpHighlightFlybyPos = null;

  if (gpHighlightSavedCourseId && gpHighlightSavedSubtrack) {
    if (selectedCourseId !== gpHighlightSavedCourseId || selectedSubtrack !== gpHighlightSavedSubtrack) {
      selectedCourseId = gpHighlightSavedCourseId;
      selectedSubtrack = gpHighlightSavedSubtrack;
      if (typeof buildCourse === 'function') {
        buildCourse(selectedCourseId);
      }
    }
  }
  gpHighlightCurrentCourseId = null;
  gpHighlightCurrentSubtrack = null;
  gpHighlightSavedCourseId = null;
  gpHighlightSavedSubtrack = null;

  if (paragliderWingGroup) paragliderWingGroup.visible = true;

  const cb = gpHighlightOnComplete;
  gpHighlightOnComplete = null;
  if (cb) cb();
}

function handleGrandPrixRaceFinish(playerPos, playerTime, isDnf) {
  const activeSubtrack = COURSES[selectedCourseId].subtracks[selectedSubtrack];
  const playerProgress = getTrackProgress(player.pos, player.nextGateIdx, 0);

  const sortedAi = aiGliders.map((ai, idx) => ({
    index: idx,
    progress: ai.progress,
    speed: Math.max(ai.currentSpeed, 40)
  })).sort((a, b) => b.progress - a.progress);

  const results = [];

  if (isDnf) {
    results.push({ racerIdx: 0, position: 5, time: 9999, isDnf: true, points: 0 });
    sortedAi.forEach((ai, rankIdx) => {
      const pos = rankIdx + 1;
      const estTime = Math.max(25, 95 - (4 - pos) * 6 + (Math.random() - 0.5) * 4);
      results.push({ racerIdx: ai.index + 1, position: pos, time: estTime, isDnf: false, points: GP_POINTS_TABLE[pos] || 0 });
    });
  } else {
    results.push({ racerIdx: 0, position: playerPos, time: playerTime, isDnf: false, points: GP_POINTS_TABLE[playerPos] || 0 });
    let aiRank = 1;
    sortedAi.forEach(ai => {
      if (aiRank === playerPos) aiRank++;
      const pos = aiRank++;
      let botTime;
      if (pos < playerPos) {
        botTime = Math.max(10, playerTime - Math.abs(ai.progress - playerProgress) / ai.speed);
      } else {
        botTime = playerTime + Math.abs(playerProgress - ai.progress) / ai.speed;
      }
      results.push({ racerIdx: ai.index + 1, position: pos, time: botTime, isDnf: false, points: GP_POINTS_TABLE[pos] || 0 });
    });
  }

  results.forEach(res => {
    const racer = grandPrixState.racers[res.racerIdx];
    racer.finishes.push(res.position);
    racer.times.push(res.time);
    racer.points += res.points;
  });

  if (window.mpGhostCache && Object.keys(window.mpGhostCache).length > 0) {
    if (!window.mpGpRecapRaces) window.mpGpRecapRaces = [];
    const existingIdx = window.mpGpRecapRaces.findIndex(r => r.raceIndex === grandPrixState.currentRaceIndex);
    const raceEntry = {
      courseId: selectedCourseId,
      subtrack: selectedSubtrack,
      raceIndex: grandPrixState.currentRaceIndex,
      ghostCache: window.mpGhostCache
    };
    if (existingIdx >= 0) window.mpGpRecapRaces[existingIdx] = raceEntry;
    else window.mpGpRecapRaces.push(raceEntry);
  }

  const isLastRace = (grandPrixState.currentRaceIndex >= grandPrixState.races.length - 1);
  const proceedToStandings = () => {
    if (isLastRace) {
      startGrandPrixFinaleAnimation();
    } else {
      showGrandPrixInterstitial(results.find(r => r.racerIdx === 0));
    }
  };

  if (isLastRace && typeof startGrandPrixHighlightReel === 'function') {
    startGrandPrixHighlightReel(proceedToStandings);
  } else {
    proceedToStandings();
  }
}

function showGrandPrixInterstitial(playerResult) {
  const currentNum = grandPrixState.currentRaceIndex + 1;
  const totalNum = grandPrixState.races.length;

  document.getElementById('gp-inter-title').innerText = `RACE ${currentNum} OF ${totalNum} COMPLETE`;

  const posEl = document.getElementById('gp-inter-player-pos');
  const ptsEl = document.getElementById('gp-inter-player-pts');
  const timeEl = document.getElementById('gp-inter-player-time');
  const totalEl = document.getElementById('gp-inter-player-total');

  if (playerResult.isDnf) {
    posEl.innerText = 'CRASH / DNF';
    posEl.style.color = 'var(--red)';
    ptsEl.innerText = '+0 PTS';
    ptsEl.style.color = 'var(--red)';
    timeEl.innerText = 'STATUS: DID NOT FINISH';
  } else {
    const ord = ['ST', 'ND', 'RD', 'TH', 'TH'][playerResult.position - 1] || 'TH';
    posEl.innerText = `${playerResult.position}${ord} PLACE`;
    posEl.style.color = getPlayerGliderColor();
    ptsEl.innerText = `+${playerResult.points} PTS`;
    ptsEl.style.color = 'var(--gold)';
    timeEl.innerText = `TIME: ${formatTime(playerResult.time)}`;
  }

  totalEl.innerText = `TOTAL: ${grandPrixState.racers[0].points} PTS`;

  const tbody = document.getElementById('gp-inter-table-body');
  tbody.innerHTML = '';

  const standings = sortGrandPrixStandings(grandPrixState.racers);
  standings.forEach((r, idx) => {
    const tr = document.createElement('tr');
    if (r.isPlayer) tr.className = 'highlight-player';
    const lastFinish = r.finishes[r.finishes.length - 1];
    const lastPts = (lastFinish === 5 && r.times[r.times.length - 1] === 9999) ? 0 : (GP_POINTS_TABLE[lastFinish] || 0);

    tr.innerHTML = `
      <td style="text-align: center; font-weight: 700; ${r.isPlayer ? `color: ${r.color};` : ''}">${idx + 1}</td>
      <td style="color: ${r.color};">${r.name}</td>
      <td style="text-align: center;">+${lastPts}</td>
      <td style="text-align: center; font-weight: 700;">${r.points} PTS</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById('btn-gp-inter-next').onclick = () => {
    audio.init();
    grandPrixState.currentRaceIndex++;
    const nextRace = grandPrixState.races[grandPrixState.currentRaceIndex];
    selectedCourseId = nextRace.courseId;
    selectedSubtrack = nextRace.subtrack;
    selectedDifficulty = grandPrixState.difficulty;
    startCountdown();
  };

  window._lastGpInterIs5th = !!(playerResult.isDnf || playerResult.position >= 5);
  showScreen('screen-gp-interstitial');
}
let gpFinaleActive = false;
let gpFinaleTimer = 0;
let gpFinalePhase = 0;

function startGrandPrixFinaleAnimation() {
  gpFinaleActive = true;
  gpFinaleTimer = 0;
  gpFinalePhase = 0;
  gameState = 'GP_FINALE';

  const overlay = document.getElementById('gp-finale-overlay');
  const s1 = document.getElementById('gp-star-1');
  const s2 = document.getElementById('gp-star-2');
  const s3 = document.getElementById('gp-star-3');
  const trophy = document.getElementById('gp-finale-trophy');

  const earnedStars = getGrandPrixEarnedStars();

  if (s1) {
    s1.innerText = (earnedStars >= 1) ? '★' : '☆';
    s1.style.color = (earnedStars >= 1) ? 'var(--gold)' : 'rgba(255, 255, 255, 0.25)';
    s1.style.textShadow = (earnedStars >= 1) ? '0 0 20px rgba(241, 196, 15, 0.9), 0 2px 6px rgba(0,0,0,0.9)' : '0 2px 4px rgba(0,0,0,0.9)';
    s1.style.transform = 'translateY(-100vh)';
    s1.style.opacity = '0';
  }
  if (s2) {
    s2.innerText = (earnedStars >= 2) ? '★' : '☆';
    s2.style.color = (earnedStars >= 2) ? 'var(--gold)' : 'rgba(255, 255, 255, 0.25)';
    s2.style.textShadow = (earnedStars >= 2) ? '0 0 22px rgba(241, 196, 15, 0.9), 0 2px 6px rgba(0,0,0,0.9)' : '0 2px 4px rgba(0,0,0,0.9)';
    s2.style.transform = 'translateY(100vh)';
    s2.style.opacity = '0';
  }
  if (s3) {
    s3.innerText = (earnedStars >= 3) ? '★' : '☆';
    s3.style.color = (earnedStars >= 3) ? 'var(--gold)' : 'rgba(255, 255, 255, 0.25)';
    s3.style.textShadow = (earnedStars >= 3) ? '0 0 20px rgba(241, 196, 15, 0.9), 0 2px 6px rgba(0,0,0,0.9)' : '0 2px 4px rgba(0,0,0,0.9)';
    s3.style.transform = 'translateY(-100vh)';
    s3.style.opacity = '0';
  }
  if (trophy) {
    trophy.style.display = 'none';
    trophy.style.opacity = '0';
    trophy.style.transform = 'scale(0.85)';
  }
  if (overlay) {
    overlay.style.display = 'flex';
  }
}

function updateGrandPrixFinale(dt) {
  if (!gpFinaleActive) return;
  gpFinaleTimer += dt;

  const s1 = document.getElementById('gp-star-1');
  const s2 = document.getElementById('gp-star-2');
  const s3 = document.getElementById('gp-star-3');
  const trophy = document.getElementById('gp-finale-trophy');
  const earnedStars = getGrandPrixEarnedStars();

  if (gpFinaleTimer >= 0.2 && gpFinalePhase === 0) {
    gpFinalePhase = 1;
    if (s1) {
      s1.style.transform = 'translateY(0)';
      s1.style.opacity = '1';
    }
    audio.playBeep(440, 'triangle', 0.15, 0.25);
  }
  if (gpFinaleTimer >= 0.7 && gpFinalePhase === 1) {
    gpFinalePhase = 2;
    if (s2) {
      s2.style.transform = 'translateY(0)';
      s2.style.opacity = '1';
    }
    audio.playBeep(554.37, 'triangle', 0.15, 0.25);
  }
  if (gpFinaleTimer >= 1.2 && gpFinalePhase === 2) {
    gpFinalePhase = 3;
    if (s3) {
      s3.style.transform = 'translateY(0)';
      s3.style.opacity = '1';
    }
    audio.playBeep(659.25, 'triangle', 0.18, 0.28);
  }

  if (earnedStars === 3) {
    if (gpFinaleTimer >= 1.7 && gpFinalePhase === 3) {
      gpFinalePhase = 4;
      if (trophy) {
        trophy.style.display = 'block';
        void trophy.offsetWidth;
        trophy.style.opacity = '1';
        trophy.style.transform = 'scale(1)';
      }
      audio.playFinishFanfare();
    }
    if (gpFinaleTimer >= 3.2) {
      finishGrandPrixFinaleAnimation();
    }
  } else {
    if (gpFinaleTimer >= 2.2) {
      finishGrandPrixFinaleAnimation();
    }
  }
}

function finishGrandPrixFinaleAnimation() {
  if (!gpFinaleActive) return;
  gpFinaleActive = false;
  gameState = 'FINISHED';

  const s1 = document.getElementById('gp-star-1');
  const s2 = document.getElementById('gp-star-2');
  const s3 = document.getElementById('gp-star-3');
  const trophy = document.getElementById('gp-finale-trophy');
  const earnedStars = getGrandPrixEarnedStars();

  if (s1) { s1.style.transform = 'translateY(0)'; s1.style.opacity = '1'; }
  if (s2) { s2.style.transform = 'translateY(0)'; s2.style.opacity = '1'; }
  if (s3) { s3.style.transform = 'translateY(0)'; s3.style.opacity = '1'; }

  if (trophy && earnedStars === 3) {
    trophy.style.display = 'block';
    trophy.style.opacity = '1';
    trophy.style.transform = 'scale(1)';
  }

  showGrandPrixSummary();
}

function showGrandPrixSummary() {
  const standings = sortGrandPrixStandings(grandPrixState.racers);
  const playerRank = standings.findIndex(r => r.isPlayer) + 1;
  const playerRacer = grandPrixState.racers[0];
  const isAce = playerRacer.finishes.every(f => f === 1);

  updateGrandPrixTrophyModel(playerRank);

  const titleEl = document.getElementById('gp-summary-title');
  const subtitleEl = document.getElementById('gp-summary-subtitle');

  if (playerRank === 1) {
    titleEl.innerText = `${grandPrixState.cupData.name.toUpperCase()} CHAMPION!`;
    titleEl.style.color = 'var(--gold)';
    subtitleEl.innerText = `1ST PLACE OVERALL • ${playerRacer.points} TOTAL POINTS`;
  } else if (playerRank === 2) {
    titleEl.innerText = '2ND PLACE OVERALL';
    titleEl.style.color = '#d0d7de';
    subtitleEl.innerText = `${grandPrixState.cupData.name.toUpperCase()} • SILVER TROPHY`;
  } else if (playerRank === 3) {
    titleEl.innerText = '3RD PLACE OVERALL';
    titleEl.style.color = '#cd7f32';
    subtitleEl.innerText = `${grandPrixState.cupData.name.toUpperCase()} • BRONZE TROPHY`;
  } else {
    titleEl.innerText = 'CHAMPIONSHIP FINISHED';
    titleEl.style.color = 'var(--mono-60)';
    subtitleEl.innerText = `FINAL POSITION: ${playerRank}TH • PARTICIPANT MEDALLION`;
  }

  const aceBanner = document.getElementById('gp-ace-banner');
  if (isAce) {
    aceBanner.style.display = 'block';
  } else {
    aceBanner.style.display = 'none';
  }

  const starsEl = document.getElementById('gp-summary-stars-earned');
  starsEl.innerText = '';
  let justUnlockedApex = false;

  if (grandPrixState.cupId !== 'shuffle') {
    const cid = grandPrixState.cupId;
    if (impossibleDifficultyUnlocked) {
      starsEl.innerHTML = '<span style="color: #ff4444; font-weight: 700;">DEV TOOLS ACTIVE </span>';
    } else {
      let earnedStars = 0;
      if (isAce) {
        if (grandPrixState.difficulty === 'hard' || grandPrixState.difficulty === 'impossible') earnedStars = 3;
        else if (grandPrixState.difficulty === 'medium') earnedStars = 2;
        else if (grandPrixState.difficulty === 'easy') earnedStars = 1;
      }

      const currentSavedStars = parseInt(localStorage.getItem(`gp_stars_${cid}`) || '0', 10);
      const newStarTotal = Math.max(currentSavedStars, earnedStars);
      localStorage.setItem(`gp_stars_${cid}`, newStarTotal);

      const prevBestPos = parseInt(localStorage.getItem(`gp_best_pos_${cid}`) || '99', 10);
      if (playerRank < prevBestPos) localStorage.setItem(`gp_best_pos_${cid}`, playerRank);

      const prevBestPts = parseInt(localStorage.getItem(`gp_best_pts_${cid}`) || '0', 10);
      if (playerRacer.points > prevBestPts) localStorage.setItem(`gp_best_pts_${cid}`, playerRacer.points);

      starsEl.innerHTML = `CUP PROGRESSION: <span style="color: var(--gold); text-shadow: 0 0 8px var(--gold);">${'★'.repeat(newStarTotal)}</span><span style="color: var(--mono-20);">${'☆'.repeat(3 - newStarTotal)}</span> (${newStarTotal}/3 STARS)`;
    }

    const allCups = ['sunrise', 'ember', 'gale', 'aether', 'odyssey', 'aphelion'];
    const hasAll18 = allCups.every(c => parseInt(localStorage.getItem(`gp_stars_${c}`) || '0', 10) >= 3);
    const hadApexAchieve = localStorage.getItem('glider_achieve_apex') === 'true';
    if (hasAll18 && !hadApexAchieve) {
      localStorage.setItem('glider_achieve_apex', 'true');
      justUnlockedApex = true;
    }
  } else {
    const prevBestPos = parseInt(localStorage.getItem('gp_best_pos_shuffle') || '99', 10);
    if (playerRank < prevBestPos) localStorage.setItem('gp_best_pos_shuffle', playerRank);
    const prevBestPts = parseInt(localStorage.getItem('gp_best_pts_shuffle') || '0', 10);
    if (playerRacer.points > prevBestPts) localStorage.setItem('gp_best_pts_shuffle', playerRacer.points);
  }

  const thead = document.getElementById('gp-summary-table-head');
  const tbody = document.getElementById('gp-summary-table-body');
  const rCount = grandPrixState.races.length;

  let headCols = '<th>POS</th><th style="text-align: left;">PILOT</th>';
  for (let r = 1; r <= rCount; r++) headCols += `<th>R${r}</th>`;
  headCols += '<th>TOTAL</th>';
  thead.innerHTML = `<tr>${headCols}</tr>`;

  tbody.innerHTML = '';
  standings.forEach((r, idx) => {
    const tr = document.createElement('tr');
    if (r.isPlayer) tr.className = 'highlight-player';
    let rowHtml = `<td style="text-align: center; font-weight: 700;">${idx + 1}</td><td style="color: ${r.color};">${r.name}</td>`;
    r.finishes.forEach((fin, fIdx) => {
      const isCrash = (fin === 5 && r.times[fIdx] === 9999);
      const pts = isCrash ? 0 : (GP_POINTS_TABLE[fin] || 0);
      rowHtml += `<td style="text-align: center;">${pts}</td>`;
    });
    rowHtml += `<td style="text-align: center; font-weight: 800; color: var(--gold);">${r.points}</td>`;
    tr.innerHTML = rowHtml;
    tbody.appendChild(tr);
  });

  document.getElementById('btn-gp-retry').onclick = () => {
    audio.init();
    const ov = document.getElementById('gp-finale-overlay');
    if (ov) ov.style.display = 'none';
    openGrandPrixPreview();
  };

  document.getElementById('btn-gp-next-cup').onclick = () => {
    audio.init();
    const ov = document.getElementById('gp-finale-overlay');
    if (ov) ov.style.display = 'none';
    const curIdx = GRAND_PRIX_CUPS.findIndex(c => c.id === grandPrixState.cupId);
    if (curIdx >= 0) {
      const nextCup = GRAND_PRIX_CUPS[(curIdx + 1) % GRAND_PRIX_CUPS.length];
      selectedGpCupId = nextCup.id;
    } else {
      selectedGpCupId = 'sunrise';
    }
    openGrandPrixPreview();
  };

  document.getElementById('btn-gp-select').onclick = () => {
    audio.init();
    const ov = document.getElementById('gp-finale-overlay');
    if (ov) ov.style.display = 'none';
    grandPrixState.active = false;
    renderGrandPrixCupList();
    showScreen('screen-select');
  };

  window._lastGpSummaryIs5th = (playerRank >= 5);
  if (justUnlockedApex) {
    startCredits({
      unlockType: 'aphelion_apex',
      onFinish: () => {
        gameState = 'START';
        showScreen('screen-gp-summary');
        showAchievementNotifications([{ name: 'Aphelion Apex Glider' }]);
      }
    });
  } else {
    showScreen('screen-gp-summary');
  }
}

function finishRace() {
  gameState = 'FINISHED';
  audio.stopAllAudio();
  if (ghostDeltaTimeout) {
    clearTimeout(ghostDeltaTimeout);
    ghostDeltaTimeout = null;
  }
  const deltaFlashEl = document.getElementById('ghost-delta-flash');
  if (deltaFlashEl) deltaFlashEl.style.display = 'none';

  if (challengeActive) {
    const activeCh = DAILY_CHALLENGES.find(c => c.id === challengeActive);
    if (activeCh && checkDailyChallengeCompletion(activeCh)) {
      const isPastDay = (typeof challengeActiveDayOffset !== 'undefined' && challengeActiveDayOffset > 0);
      const wasAlreadyCompleted = isDailyChallengeCompleted(activeCh.id, challengeActiveDateKey);
      markDailyChallengeCompleted(activeCh.id, challengeActiveDateKey, isPastDay);
      challengeJustCompletedDateKey = challengeActiveDateKey;
      try { sessionStorage.setItem('glider_challenge_just_completed', challengeActiveDateKey); } catch (e) {}

      if (!wasAlreadyCompleted) {
        if (activeCh.difficulty === 'HARD') {
          let hardCount = parseInt(localStorage.getItem('glider_hard_dailies_count') || '0', 10);
          hardCount++;
          try { localStorage.setItem('glider_hard_dailies_count', String(hardCount)); } catch (e) {}
        }
        if (isPastDay) {
          let catchUpCount = parseInt(localStorage.getItem('glider_catchup_count') || '0', 10);
          catchUpCount++;
          try { localStorage.setItem('glider_catchup_count', String(catchUpCount)); } catch (e) {}
        }
      }

      if (typeof updateDailyChallengeStreak === 'function') {
        updateDailyChallengeStreak();
      }

      showAchievementNotifications([{
        name: "Challenge Complete: " + activeCh.name,
        sub: isPastDay ? "Catch up challenge cleared!" : "Great flying, pilot! You beat today's daily challenge."
      }]);
      challengeActive = null;
      challengeMod = null;
      challengeActiveDateKey = null;
      challengeActiveDayOffset = 0;
    }
  }

  const gId = getEquippedSkinId();
  const currentDist = parseFloat(localStorage.getItem(`glider_dist_${gId}`) || 0);
  const currentSpd = parseFloat(localStorage.getItem(`glider_speed_${gId}`) || 0);
  localStorage.setItem(`glider_dist_${gId}`, (currentDist + player.runDistance).toFixed(0));
  localStorage.setItem(`glider_speed_${gId}`, Math.max(currentSpd, player.runTopSpeed).toFixed(0));

  const warnEl = document.getElementById('volcano-event-warning');
  if (warnEl) warnEl.style.display = 'none';

  if (isHalloweenBossDuel) {
    const wonDuel = (player.rank === 1);
    isHalloweenBossDuel = false;
    if (wonDuel) {
      localStorage.setItem('glider_unlocked_halloween', 'true');
      showAchievementNotifications([{ name: "Jack-o'-Lantern Glider Unlocked!" }]);
    } else {
      localStorage.setItem('glider_equipped_skin', halloweenPreviousSkin || 'default');
      halloweenPreviousSkin = null;
      buildParagliderMesh();
      applySkySetting();
    }
    updateHalloweenThemeVisibility();
  }

if (isKrampusBossDuel) {
  const wonDuel = (player.rank === 1);
  isKrampusBossDuel = false;
  krampusRetryPending = !wonDuel; 
  if (wonDuel) {
    localStorage.setItem('glider_unlocked_santa', 'true');
    localStorage.setItem('glider_unlocked_krampus_ghost', 'true');
    showAchievementNotifications([
      { name: "Santa Glider Unlocked!" },
      { name: "Krampus Drone Unlocked!" }
    ]);
  }
  }

  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && mpRaceInProgress && typeof onMultiplayerFinished === 'function') {
    onMultiplayerFinished();
  }

  if (grandPrixState.active) {
    handleGrandPrixRaceFinish(player.rank, raceElapsedTime, false);
    return;
  }

  const timeStr = formatTime(raceElapsedTime);
  const activeSubtrack = COURSES[selectedCourseId].subtracks[selectedSubtrack];
  const trackMedals = activeSubtrack.medals;

  const prevStats = getTrackStats();
  const prevUnlockedGliders = {};
  GLIDER_SKINS.forEach(s => { prevUnlockedGliders[s.id] = s.checkUnlocked(prevStats); });
  const prevUnlockedGhosts = {};
  GHOST_SKINS.forEach(s => { prevUnlockedGhosts[s.id] = s.checkUnlocked(prevStats); });

  let medalEarned = 'NO MEDAL';
  if (raceElapsedTime <= trackMedals.ace) medalEarned = '🏆 ACE MEDAL';
  else if (raceElapsedTime <= trackMedals.gold) medalEarned = '🥇 GOLD MEDAL';
  else if (raceElapsedTime <= trackMedals.silver) medalEarned = '🥈 SILVER MEDAL';
  else if (raceElapsedTime <= trackMedals.bronze) medalEarned = '🥉 BRONZE MEDAL';

  const pbKey = `pb_${selectedCourseId}_${selectedSubtrack}`;
  const currentPB = parseFloat(localStorage.getItem(pbKey)) || 9999;
  const isNewPB = raceElapsedTime < currentPB;

  if (!impossibleDifficultyUnlocked) {
    if (gameMode === 'timetrial' || !!challengeActive) {
      let ttRuns = parseInt(localStorage.getItem('glider_timetrial_runs_count') || '0', 10);
      try { localStorage.setItem('glider_timetrial_runs_count', String(ttRuns + 1)); } catch (e) {}
    }
    if ((gameMode === 'timetrial' || !!challengeActive) && isNewPB) {
      try {
        localStorage.setItem(pbKey, raceElapsedTime.toFixed(2));
      } catch (e) {}
      updatePBTags();
    }

    if (gameMode === 'timetrial' && currentGhostRun.length > 10) {
      const ghostKey = `ghost_${selectedCourseId}_${selectedSubtrack}`;
      const hasGhost = ghostCache[ghostKey] || localStorage.getItem(ghostKey);
      if (isNewPB || !hasGhost) {
        try {
          localStorage.setItem(ghostKey, JSON.stringify(currentGhostRun));
        } catch (e) {}
      ghostCache[ghostKey] = currentGhostRun.slice();
      savedGhostData = ghostCache[ghostKey];
      if (typeof precomputeGhostWaypointTimes === 'function') {
        precomputeGhostWaypointTimes();
      }
    }

    const ghId = getEquippedGhostSkinId();
    const ghRuns = parseInt(localStorage.getItem(`ghost_runs_${ghId}`) || 0, 10);
    localStorage.setItem(`ghost_runs_${ghId}`, ghRuns + 1);
    
    const ghDist = parseFloat(localStorage.getItem(`ghost_dist_${ghId}`) || 0);
    localStorage.setItem(`ghost_dist_${ghId}`, (ghDist + player.runDistance).toFixed(0));
  }

    if (gameMode === 'timetrial' && typeof getStaffGhostForTrack === 'function') {
      const stGhost = getStaffGhostForTrack(selectedCourseId, selectedSubtrack);
      if (stGhost && raceElapsedTime <= stGhost.time) {
        const stKey = `staff_beat_${selectedCourseId}_${selectedSubtrack}`;
        const hadStaffBeat = localStorage.getItem(stKey) === 'true';
        localStorage.setItem(stKey, 'true');
        if (!hadStaffBeat && typeof getExpertGhostForTrack === 'function' && getExpertGhostForTrack(selectedCourseId, selectedSubtrack)) {
          showAchievementNotifications([{ name: 'Expert Ghost Unlocked!', sub: 'Check Time Trial options on this track!' }]);
        }
      }
    }

    if (gameMode === 'timetrial' && typeof selectedTtGhostType !== 'undefined' && selectedTtGhostType === 'expert' && typeof getExpertGhostForTrack === 'function') {
      const exGhost = getExpertGhostForTrack(selectedCourseId, selectedSubtrack);
      if (exGhost && raceElapsedTime <= exGhost.time) {
        localStorage.setItem(`expert_beat_${selectedCourseId}_${selectedSubtrack}`, 'true');
      }
    }

    updatePBTags();
    refreshCourseCards();

    if (gameMode === 'timetrial' && player._hit165Clean) {
      const hadIt = localStorage.getItem('glider_unlock_speedofsound_drone') === 'true';
      localStorage.setItem('glider_unlock_speedofsound_drone', 'true');
      if (!hadIt) {
        showAchievementNotifications([{ name: 'Speed of Sound Drone Unlocked!' }]);
      }
    }

    const postStats = getTrackStats();
    const newlyUnlocked = [];
    GLIDER_SKINS.forEach(s => {
      if (s.checkUnlocked(postStats) && !prevUnlockedGliders[s.id]) {
        newlyUnlocked.push(s);
      }
    });
    GHOST_SKINS.forEach(s => {
      if (s.checkUnlocked(postStats) && !prevUnlockedGhosts[s.id]) {
        newlyUnlocked.push(s);
      }
    });

    if (newlyUnlocked.length > 0) {
      try { localStorage.removeItem('glider_shop_badge_dismissed'); } catch (e) {}
      showAchievementNotifications(newlyUnlocked);
      if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    }

    const didUnlockGreatestGlider = newlyUnlocked.some(s => s.id === 'all_ace') ||
      (postStats.totalAceOrBetter >= 20 && postStats.hasGhost && localStorage.getItem('glider_credits_seen') !== 'true');

    if (didUnlockGreatestGlider) {
      setTimeout(() => {
        startCredits({ unlockType: 'greatest_glider' });
      }, 1200);
      return;
    }

    if (newlyUnlocked.some(s => s.id === 'aphelion_apex')) {
      localStorage.setItem('glider_achieve_apex', 'true');
      setTimeout(() => {
        startCredits({
          unlockType: 'aphelion_apex',
          onFinish: () => {
            gameState = 'START';
            showScreen('screen-win');
            showAchievementNotifications([{ name: 'Aphelion Apex Glider' }]);
          }
        });
      }, 1200);
      return;
    }
  }

  const winTitleEl = document.getElementById('win-title');
  const winStatsEl = document.getElementById('win-stats');
  const winMedalEl = document.getElementById('win-medal');

  const isTtOrCh = (gameMode === 'timetrial' || !!challengeActive);
  if (impossibleDifficultyUnlocked) {
    winTitleEl.innerText = isTtOrCh ? 'Cheating Is ILLEGAL' : `POSITION ${player.rank} / 5`;
    winStatsEl.innerText = `FINAL TIME: ${timeStr}`;
    winMedalEl.innerText = 'Dev Tools = Invalid Run';
    winMedalEl.style.color = '#ff4444';
  } else if (challengeActive && isDailyChallengeCompleted(challengeActive, challengeActiveDateKey)) {
    const activeCh = DAILY_CHALLENGES.find(c => c.id === challengeActive);
    const pbSuffix = isNewPB ? ' (NEW PB!)' : '';
    winTitleEl.innerText = isNewPB ? 'NEW PERSONAL BEST!' : 'CHALLENGE COMPLETED';
    winStatsEl.innerText = `FINAL TIME: ${timeStr}${pbSuffix}`;
    winMedalEl.innerHTML = `★ ${activeCh ? activeCh.name.toUpperCase() : 'DAILY CHALLENGE'} CLEARED<br><span style="font-size: 13px; color: var(--gold);">${medalEarned}</span>`;
    winMedalEl.style.color = 'var(--gold)';
  } else {
    const pbSuffix = isNewPB ? ' (NEW PB!)' : '';
    winTitleEl.innerText = isNewPB ? 'NEW PERSONAL BEST!' : (isTtOrCh ? 'TIME TRIAL COMPLETED' : `POSITION ${player.rank} / 5`);
    winStatsEl.innerText = `FINAL TIME: ${timeStr}${pbSuffix}`;
    winMedalEl.innerText = medalEarned;
    winMedalEl.style.color = 'var(--gold)';
  }

  showScreen('screen-win');
}

function endRace(reason) {
  challengeTracker.crashed = true;
  gameState = 'FINISHED';
  barrelRoll.active = false;
  barrelRoll.timer = 0;
  barrelRoll.direction = 0;
  barrelRoll.cooldownTimer = 0;
  barrelRoll.immunityTimer = 0;
  player.roll = 0;
  player.targetRoll = 0;
  camera.rotation.z = 0;
  camSmoothRoll = 0;
  audio.stopAllAudio();
  if (ghostDeltaTimeout) {
    clearTimeout(ghostDeltaTimeout);
    ghostDeltaTimeout = null;
  }
  const deltaFlashEl = document.getElementById('ghost-delta-flash');
  if (deltaFlashEl) deltaFlashEl.style.display = 'none';
  const gId = getEquippedSkinId();
  const currentDist = parseFloat(localStorage.getItem(`glider_dist_${gId}`) || 0);
  const currentSpd = parseFloat(localStorage.getItem(`glider_speed_${gId}`) || 0);
  localStorage.setItem(`glider_dist_${gId}`, (currentDist + player.runDistance).toFixed(0));
  localStorage.setItem(`glider_speed_${gId}`, Math.max(currentSpd, player.runTopSpeed).toFixed(0));

  const ghId = getEquippedGhostSkinId(); 
  const ghDist = parseFloat(localStorage.getItem(`ghost_dist_${ghId}`) || 0);
  localStorage.setItem(`ghost_dist_${ghId}`, (ghDist + player.runDistance).toFixed(0));

  const warnEl = document.getElementById('volcano-event-warning');
  if (warnEl) warnEl.style.display = 'none';

  if (isHalloweenBossDuel) {
  isHalloweenBossDuel = false;
  localStorage.setItem('glider_equipped_skin', halloweenPreviousSkin || 'default');
  halloweenPreviousSkin = null;
  buildParagliderMesh();
  applySkySetting();
  updateHalloweenThemeVisibility();
}

  if (isKrampusBossDuel) {
    isKrampusBossDuel = false;
    krampusRetryPending = true; 
  }

if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress && typeof onMultiplayerCrashed === 'function') {
    onMultiplayerCrashed();
  }

  if (grandPrixState.active) {
    handleGrandPrixRaceFinish(5, 9999, true);
    return;
  }

  document.getElementById('lose-stats').innerText = reason === 'lose-crash' ? 'TERRAIN IMPACT DETECTED' : 'DRIFTED OUT OF COURSE BOUNDS';
  showScreen('screen-lose');
}

let flappyCanvas = null;
let flappyCtx = null;
let flappyAnimId = null;
let flappyState = 'READY';
let flappyScore = 0;
let flappyGlider = { x: 80, y: 300, vy: 0, rot: 0 };
let flappyPipes = [];
let flappySpawnTimer = 0;
let flappyPipesSpawned = 0;
let flappyPresentsDelivered = 0;
let flappyDropStage = 'NONE';
let flappyDropTimer = 0;
let flappyChimneyY = 720;
let flappyPresent = { x: 228, y: 280, vy: 0, visible: false };

const flappyAssets = {
  bg: new Image(),
  glider: new Image(),
  chimneyClosed: new Image(),
  brick: new Image(),
  chimneyTop: new Image(),
  present: new Image()
};
flappyAssets.bg.src = 'assets/img/gliderbirdbackground.png';
flappyAssets.glider.src = 'assets/img/FlappyGlider.png';
flappyAssets.chimneyClosed.src = 'assets/img/chimneytopclosed.png';
flappyAssets.brick.src = 'assets/img/brickwallforflappyglider.png';
flappyAssets.chimneyTop.src = 'assets/img/chimneytop.png';
flappyAssets.present.src = 'assets/img/present.png';

function startKrampusBossRace(skipCinematic = false) {
  audio.init();
  isKrampusBossDuel = true;
  grandPrixState.active = false;
  selectedCourseId = 'glacial';
  selectedSubtrack = 'B';
  selectedDifficulty = 'hard';
  gameMode = 'race';
  showScreen(null);
  stopMenuTheme(true);

  if (skipCinematic) {
    startCountdown();
  } else {
    buildCourse(selectedCourseId);
    startKrampusCinematic();
  }
}

function handleRetryClick() {
  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress) return;
  if (tutorialActive) {
    if (typeof restartTutorialFromSpotlight === 'function') {
      restartTutorialFromSpotlight();
      return;
    }
  }
  if (krampusRetryPending) {
    krampusRetryPending = false;
    startKrampusBossRace(true);
    return;
  }
  if (grandPrixState.active) {
    startGrandPrixCup(); 
    return;
  }
  startCountdown();
}

function closeFlappyMinigame() {
  if (flappyAnimId) {
    cancelAnimationFrame(flappyAnimId);
    flappyAnimId = null;
  }
  const overlay = document.getElementById('flappy-minigame-overlay');
  if (overlay) overlay.style.display = 'none';
}

function openFlappyMinigame() {
  const overlay = document.getElementById('flappy-minigame-overlay');
  if (!overlay) return;
  overlay.style.display = 'flex';

  flappyCanvas = document.getElementById('flappy-canvas');
  flappyCtx = flappyCanvas.getContext('2d');
  flappyCtx.imageSmoothingEnabled = false;

  resetFlappyGame();

  const closeBtn = document.getElementById('btn-flappy-close');
  if (closeBtn) {
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      closeFlappyMinigame();
    };
  }


  if (!flappyAnimId) {
    let lastT = performance.now();
    function loop(now) {
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      updateFlappyGame(dt);
      drawFlappyGame();
      if (document.getElementById('flappy-minigame-overlay').style.display !== 'none') {
        flappyAnimId = requestAnimationFrame(loop);
      } else {
        flappyAnimId = null;
      }
    }
    flappyAnimId = requestAnimationFrame(loop);
  }
}

function resetFlappyGame() {
  flappyState = 'READY';
  flappyScore = 0;
  flappyGlider = { x: 80, y: 300, vy: 0, rot: 0 };
  flappyPipes = [];
  flappySpawnTimer = 0;
  flappyPipesSpawned = 0;
  flappyPresentsDelivered = 0;
  flappyDropStage = 'NONE';
  flappyDropTimer = 0;
  flappyChimneyY = 720;
  flappyPresent = { x: 228, y: 280, vy: 0, visible: false };
}

function flappyTriggerFlap() {
  if (flappyState === 'READY') {
    flappyState = 'PLAYING';
    flappyGlider.vy = -310;
    audio.playBeep(520, 'sine', 0.08);
  } else if (flappyState === 'PLAYING') {
    flappyGlider.vy = -310;
    audio.playBeep(520, 'sine', 0.08);
  } else if (flappyState === 'GAME_OVER') {
    resetFlappyGame();
  }
}

function updateFlappyGame(dt) {
  if (flappyState === 'PLAYING') {
    flappyGlider.vy += 920 * dt;
    flappyGlider.y += flappyGlider.vy * dt;
    flappyGlider.rot = Math.max(-0.55, Math.min(1.2, flappyGlider.vy * 0.003));

    if (flappyGlider.y < 0) {
      flappyGlider.y = 0;
      flappyGlider.vy = 0;
    }
    if (flappyGlider.y + 30 > 690) {
      flappyState = 'GAME_OVER';
      audio.playCrash();
      return;
    }

    const currentWaveTarget = (flappyPresentsDelivered + 1) * 10;
    if (flappyPipesSpawned < currentWaveTarget) {
      flappySpawnTimer += dt;
      if (flappySpawnTimer >= 1.65) {
        flappySpawnTimer = 0;
        const topH = 80 + Math.random() * 260;
        const gap = 200;
        flappyPipes.push({
          x: 480,
          topH: topH,
          bottomY: topH + gap,
          passed: false
        });
        flappyPipesSpawned++;
      }
    }

    const gx = flappyGlider.x + 4;
    const gy = flappyGlider.y + 4;
    const gw = 24;
    const gh = 24;

    for (let i = flappyPipes.length - 1; i >= 0; i--) {
      const p = flappyPipes[i];
      p.x -= 140 * dt;

      if (!p.passed && p.x + 48 < flappyGlider.x) {
        p.passed = true;
        flappyScore++;
        audio.playGateWhoosh();
      }

      const rx = p.x + 2;
      const rw = 44;
      const topRect = { x: rx, y: 0, w: rw, h: p.topH };
      const botRect = { x: rx, y: p.bottomY, w: rw, h: 720 - p.bottomY };

      const hitTop = (gx + gw > topRect.x && gx < topRect.x + topRect.w && gy + gh > topRect.y && gy < topRect.y + topRect.h);
      const hitBot = (gx + gw > botRect.x && gx < botRect.x + botRect.w && gy + gh > botRect.y && gy < botRect.y + botRect.h);

      if (hitTop || hitBot) {
        flappyState = 'GAME_OVER';
        audio.playCrash();
        return;
      }

      if (p.x + 48 < -20) {
        flappyPipes.splice(i, 1);
      }
    }

    if (flappyPipesSpawned >= currentWaveTarget && flappyPipes.length === 0) {
      flappyState = 'DROP';
      flappyDropStage = 'RISING';
      flappyDropTimer = 0;
      flappyChimneyY = 720;
      flappyPresent.visible = false;
    }
  } else if (flappyState === 'DROP') {
    flappyDropTimer += dt;
    flappyGlider.x = THREE.MathUtils.lerp(flappyGlider.x, 224, 3.0 * dt);
    flappyGlider.y = THREE.MathUtils.lerp(flappyGlider.y, 240, 3.0 * dt);
    flappyGlider.vy = 0;
    flappyGlider.rot = THREE.MathUtils.lerp(flappyGlider.rot, 0, 4.0 * dt);

    if (flappyDropStage === 'RISING') {
      flappyChimneyY = THREE.MathUtils.lerp(flappyChimneyY, 480, 4.0 * dt);
      if (Math.abs(flappyChimneyY - 480) < 3.0 && Math.abs(flappyGlider.x - 224) < 6.0) {
        flappyChimneyY = 480;
        flappyDropStage = 'DROPPING';
        flappyPresent.x = 228;
        flappyPresent.y = 264;
        flappyPresent.vy = 40;
        flappyPresent.visible = true;
      }
    } else if (flappyDropStage === 'DROPPING') {
      flappyPresent.vy += 700 * dt;
      flappyPresent.y += flappyPresent.vy * dt;

      if (flappyPresent.y >= 505) {
        flappyPresent.visible = false;
        flappyPresentsDelivered++;
        flappyDropStage = 'CELEBRATE';
        flappyDropTimer = 0;
        audio.playRecoveryBoost();
      }
    } else if (flappyDropStage === 'CELEBRATE') {
      if (flappyDropTimer >= 1.5) {
        if (flappyPresentsDelivered >= 3) {
          flappyState = 'WON';
          flappyDropTimer = 0;
          audio.playFinishFanfare();
          localStorage.setItem('glider_xmas_minigame_won', 'true');
        } else {
          flappyDropStage = 'LOWERING';
        }
      }
    } else if (flappyDropStage === 'LOWERING') {
      flappyChimneyY = THREE.MathUtils.lerp(flappyChimneyY, 720, 4.5 * dt);
      if (flappyChimneyY >= 715) {
        flappyChimneyY = 720;
        flappyState = 'PLAYING';
        flappySpawnTimer = 0;
      }
    }
  } else if (flappyState === 'WON') {
    flappyDropTimer += dt;
    if (flappyDropTimer >= 2.2) {
      closeFlappyMinigame();
      startKrampusBossRace();
    }
  }
}

function drawFlappyGame() {
  if (!flappyCtx) return;

  if (flappyAssets.bg.complete) {
    flappyCtx.drawImage(flappyAssets.bg, 0, 0, 480, 720);
  } else {
    flappyCtx.fillStyle = '#6ba4d8';
    flappyCtx.fillRect(0, 0, 480, 720);
  }

  for (let i = 0; i < flappyPipes.length; i++) {
    const p = flappyPipes[i];

    if (flappyAssets.chimneyClosed.complete) {
      flappyCtx.save();
      flappyCtx.translate(p.x, p.topH);
      flappyCtx.scale(1, -1);
      flappyCtx.drawImage(flappyAssets.chimneyClosed, 0, 0, 48, 48);
      flappyCtx.restore();
    }
    if (flappyAssets.brick.complete) {
      for (let by = 0; by < p.topH - 48; by += 32) {
        const bh = Math.min(32, (p.topH - 48) - by);
        flappyCtx.drawImage(flappyAssets.brick, 0, 0, 48, bh, p.x, by, 48, bh);
      }
    }

    if (flappyAssets.chimneyClosed.complete) {
      flappyCtx.drawImage(flappyAssets.chimneyClosed, p.x, p.bottomY, 48, 48);
    }
    if (flappyAssets.brick.complete) {
      for (let by = p.bottomY + 48; by < 720; by += 32) {
        const bh = Math.min(32, 720 - by);
        flappyCtx.drawImage(flappyAssets.brick, 0, 0, 48, bh, p.x, by, 48, bh);
      }
    }
  }

  if (flappyChimneyY < 720) {
    if (flappyAssets.chimneyTop.complete) {
      flappyCtx.drawImage(flappyAssets.chimneyTop, 192, flappyChimneyY, 96, 128);
    }
    if (flappyAssets.brick.complete) {
      for (let by = flappyChimneyY + 128; by < 720; by += 32) {
        const bh = Math.min(32, 720 - by);
        flappyCtx.drawImage(flappyAssets.brick, 0, 0, 48, bh, 192, by, 48, bh);
        flappyCtx.drawImage(flappyAssets.brick, 0, 0, 48, bh, 240, by, 48, bh);
      }
    }
  }

  if (flappyPresent.visible && flappyAssets.present.complete) {
    flappyCtx.drawImage(flappyAssets.present, flappyPresent.x, flappyPresent.y, 24, 24);
  }

  flappyCtx.save();
  flappyCtx.translate(flappyGlider.x + 16, flappyGlider.y + 16);
  flappyCtx.rotate(flappyGlider.rot);
  if (flappyAssets.glider.complete) {
    flappyCtx.drawImage(flappyAssets.glider, -16, -16, 32, 32);
  } else {
    flappyCtx.fillStyle = '#ff2222';
    flappyCtx.fillRect(-16, -16, 32, 32);
  }
  flappyCtx.restore();

  flappyCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  flappyCtx.fillRect(16, 14, 220, 68);
  flappyCtx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  flappyCtx.lineWidth = 1.5;
  flappyCtx.strokeRect(16, 14, 220, 68);

  flappyCtx.fillStyle = '#ffffff';
  flappyCtx.font = '900 18px "Courier New", Courier, monospace';
  flappyCtx.textAlign = 'left';
  flappyCtx.fillText('PIPES: ' + flappyScore + ' / 30', 28, 42);
  flappyCtx.fillStyle = '#f1c40f';
  flappyCtx.fillText('GIFTS: ' + flappyPresentsDelivered + ' / 3', 28, 68);

  if (flappyState === 'READY') {
    flappyCtx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    flappyCtx.fillRect(40, 260, 400, 160);
    flappyCtx.strokeStyle = '#00f0ff';
    flappyCtx.strokeRect(40, 260, 400, 160);

    flappyCtx.fillStyle = '#ffffff';
    flappyCtx.font = '900 24px "Courier New", Courier, monospace';
    flappyCtx.textAlign = 'center';
    flappyCtx.fillText('GIFT DROP', 240, 315);
    flappyCtx.fillStyle = '#00f0ff';
    flappyCtx.font = '700 14px "Courier New", Courier, monospace';
    flappyCtx.fillText('PRESS SPACE OR TAP TO GLIDE', 240, 360);
    flappyCtx.fillStyle = '#f1c40f';
    flappyCtx.font = '700 12px "Courier New", Courier, monospace';
    flappyCtx.fillText('SURVIVE 30 CHIMNEYS & DELIVER 3 GIFTS', 240, 390);
  } else if (flappyState === 'GAME_OVER') {
    flappyCtx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    flappyCtx.fillRect(40, 260, 400, 150);
    flappyCtx.strokeStyle = '#ff3333';
    flappyCtx.strokeRect(40, 260, 400, 150);

    flappyCtx.fillStyle = '#ff3333';
    flappyCtx.font = '900 26px "Courier New", Courier, monospace';
    flappyCtx.textAlign = 'center';
    flappyCtx.fillText('CRASHED!', 240, 320);
    flappyCtx.fillStyle = '#ffffff';
    flappyCtx.font = '700 14px "Courier New", Courier, monospace';
    flappyCtx.fillText('PRESS SPACE OR TAP TO RETRY', 240, 370);
  } else if (flappyState === 'DROP' && flappyDropStage === 'CELEBRATE') {
    flappyCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    flappyCtx.fillRect(40, 120, 400, 70);
    flappyCtx.strokeStyle = '#2ecc71';
    flappyCtx.strokeRect(40, 120, 400, 70);

    flappyCtx.fillStyle = '#2ecc71';
    flappyCtx.font = '900 20px "Courier New", Courier, monospace';
    flappyCtx.textAlign = 'center';
    flappyCtx.fillText('PRESENT ' + flappyPresentsDelivered + ' / 3 DELIVERED!', 240, 162);
  } else if (flappyState === 'WON') {
    flappyCtx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    flappyCtx.fillRect(30, 230, 420, 190);
    flappyCtx.strokeStyle = '#f1c40f';
    flappyCtx.strokeRect(30, 230, 420, 190);

    flappyCtx.fillStyle = '#f1c40f';
    flappyCtx.font = '900 24px "Courier New", Courier, monospace';
    flappyCtx.textAlign = 'center';
    flappyCtx.fillText('ALL PRESENTS DELIVERED!', 240, 290);
    flappyCtx.fillStyle = '#ffffff';
    flappyCtx.font = '700 15px "Courier New", Courier, monospace';
    flappyCtx.fillText('PREPARE FOR BATTLE...', 240, 340);
    flappyCtx.fillStyle = '#ff4444';
    flappyCtx.font = '900 16px "Courier New", Courier, monospace';
    flappyCtx.fillText('KRAMPUS AWAITS ON RAZOR PASS', 240, 380);
  }
}

function setupUI() {
  const btnSettingsTut = document.getElementById('btn-settings-tutorial');
  if (btnSettingsTut) {
    btnSettingsTut.addEventListener('click', () => {
      audio.init();
      const sOverlay = document.getElementById('settings-overlay');
      if (sOverlay) sOverlay.style.display = 'none';
      if (typeof startTutorial === 'function') startTutorial(true);
    });
  }

  const btnDashTut = document.getElementById('btn-dash-tutorial');
  if (btnDashTut) {
    btnDashTut.addEventListener('click', () => {
      audio.init();
      if (typeof startTutorial === 'function') startTutorial(true);
    });
  }

  const btnCredits = document.getElementById('btn-settings-credits');
  if (btnCredits) {
    btnCredits.addEventListener('click', () => {
      audio.init();
      const sOverlay = document.getElementById('settings-overlay');
      if (sOverlay) sOverlay.style.display = 'none';
      startCredits();
    });
  }

  const btnDashCredits = document.getElementById('btn-dash-credits');
  if (btnDashCredits) {
    btnDashCredits.addEventListener('click', () => {
      audio.init();
      startCredits();
    });
  }

  function handleResetSavedScores() {
    audio.init();
    if (!confirm('Are you sure you want to reset all saved course times and ghost records?')) return;
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('pb_') || (k.startsWith('ghost_') && !k.startsWith('ghost_runs_') && !k.startsWith('ghost_dist_')))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => {
      localStorage.removeItem(k);
      delete ghostCache[k];
    });
    savedGhostData = null;
    ghostWaypointTimes = {};
    updatePBTags();
    updateMedalDisplay();
    audio.playCrash();
    refreshCourseCards();
    showAchievementNotifications([{ name: 'Saved Times Reset' }]);
  }
  const btnResetMobile = document.getElementById('btn-reset-scores');
  if (btnResetMobile) btnResetMobile.addEventListener('click', handleResetSavedScores);
  const btnResetDt = document.getElementById('btn-reset-scores-dt');
  if (btnResetDt) btnResetDt.addEventListener('click', handleResetSavedScores);

  function openSaveModal(mode) {
    audio.init();
    const overlay = document.getElementById('save-transfer-overlay');
    const title = document.getElementById('save-modal-title');
    const sub = document.getElementById('save-modal-subtitle');
    const textarea = document.getElementById('save-key-textarea');
    const status = document.getElementById('save-modal-status');
    const actionBtn = document.getElementById('btn-save-modal-action');
    let fileBtn = document.getElementById('btn-save-modal-file');
    let fileInput = document.getElementById('save-file-input');
    if (!overlay || !textarea || !actionBtn) return;

    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.id = 'save-file-input';
      fileInput.accept = '.aphelion,.txt';
      fileInput.style.display = 'none';
      document.body.appendChild(fileInput);
    }

    if (!fileBtn) {
      fileBtn = document.createElement('button');
      fileBtn.className = 'mono-btn';
      fileBtn.id = 'btn-save-modal-file';
      fileBtn.style.cssText = 'border-color: var(--gold); color: var(--gold); padding: 9px 24px;';
      const closeBtn = document.getElementById('btn-save-modal-close');
      if (closeBtn && closeBtn.parentNode) {
        closeBtn.parentNode.insertBefore(fileBtn, closeBtn);
      }
    }

    overlay.style.display = 'flex';
    if (mode === 'export') {
      title.innerText = 'EXPORT SAVE CODE';
      sub.innerText = 'COPY THIS CODE TO TRANSFER YOUR PROGRESS';
      const pbs = {};
      const ghosts = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('pb_')) {
          pbs[k.substring(3)] = parseFloat(localStorage.getItem(k));
        } else if (k && k.startsWith('ghost_') && !k.startsWith('ghost_runs_') && !k.startsWith('ghost_dist_')) {
          try {
            ghosts[k.substring(6)] = JSON.parse(localStorage.getItem(k));
          } catch (e) {}
        }
      }
      for (const k in ghostCache) {
        if (k.startsWith('ghost_') && !ghosts[k.substring(6)]) {
          ghosts[k.substring(6)] = ghostCache[k];
        }
      }
      if (typeof updateDailyChallengeStreak === 'function') updateDailyChallengeStreak();
      const hw = !!localStorage.getItem('glider_unlocked_halloween');
      const sn = !!localStorage.getItem('glider_unlocked_santa');
      const kr = !!localStorage.getItem('glider_unlocked_krampus_ghost');
      const xm = hasAllChristmasPresents() ? 1 : 0;
      const stats = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && STAT_KEY_PREFIXES.some(p => k.startsWith(p))) stats[k] = localStorage.getItem(k);
      }
      const profile = getLocalProfile();
      try {
        const code = AphelionEncoder.encode({ pbs, ghosts, halloweenUnlocked: hw, santaUnlocked: sn, krampusUnlocked: kr, xm, stats,profile });
        textarea.value = code;
        status.innerText = 'SAVE CODE GENERATED';
        status.style.color = 'var(--cyan)';
        actionBtn.innerText = 'COPY TO CLIPBOARD';
        actionBtn.onclick = () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(() => {
              status.innerText = 'COPIED TO CLIPBOARD!';
              status.style.color = 'var(--gold)';
              audio.playRecoveryBoost();
            }).catch(() => {
              textarea.select();
              document.execCommand('copy');
              status.innerText = 'COPIED TO CLIPBOARD!';
              status.style.color = 'var(--gold)';
            });
          } else {
            textarea.select();
            document.execCommand('copy');
            status.innerText = 'COPIED TO CLIPBOARD!';
            status.style.color = 'var(--gold)';
          }
        };

        if (fileBtn) {
          fileBtn.innerText = 'DOWNLOAD';
          fileBtn.style.display = '';
          fileBtn.onclick = () => {
            const blob = new Blob([code], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'GliderSaveKey.aphelion';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            status.innerText = 'FILE DOWNLOADED!';
            status.style.color = 'var(--gold)';
            audio.playRecoveryBoost();
          };
        }
      } catch (err) {
        textarea.value = '';
        status.innerText = 'ERROR ENCODING SAVE DATA';
        status.style.color = 'var(--red)';
        if (fileBtn) fileBtn.style.display = 'none';
      }
    } else {
      title.innerText = 'IMPORT SAVE CODE';
      sub.innerText = 'PASTE AN ENCRYPTED SAVE CODE BELOW';
      textarea.value = '';
      status.innerText = 'PASTE YOUR CODE AND CLICK RESTORE';
      status.style.color = 'var(--mono-60)';
      actionBtn.innerText = 'RESTORE SAVE';
      actionBtn.onclick = () => {
        const raw = textarea.value.trim();
        if (!raw) {
          status.innerText = 'PLEASE PASTE A SAVE CODE';
          status.style.color = 'var(--red)';
          return;
        }
        try {
          const data = AphelionEncoder.decode(raw);
          if (!data || typeof data !== 'object') throw new Error('Invalid');
          if (data.pbs) {
            for (const trk in data.pbs) {
              localStorage.setItem('pb_' + trk, data.pbs[trk]);
            }
          }
          if (data.ghosts) {
            for (const trk in data.ghosts) {
              localStorage.setItem('ghost_' + trk, JSON.stringify(data.ghosts[trk]));
              ghostCache['ghost_' + trk] = data.ghosts[trk];
            }
          }
          if (data.halloweenUnlocked) {
            localStorage.setItem('glider_unlocked_halloween', 'true');
          }
          if (data.santaUnlocked) {
            localStorage.setItem('glider_unlocked_santa', 'true');
          }
          if (data.krampusUnlocked) {
            localStorage.setItem('glider_unlocked_krampus_ghost', 'true');
          }
          if (data.xm) {
            ['A', 'B', 'C'].forEach(s => localStorage.setItem(`glider_xmas_present_${s}`, 'true'));
          }
          if (data.stats) {
            for (const k in data.stats) {
              if (STAT_KEY_PREFIXES.some(p => k.startsWith(p))) {
                localStorage.setItem(k, String(data.stats[k]));
              }
            }
          }

          if (data.profile) {
            saveLocalProfile(
              data.profile.name, 
              data.profile.pfp, 
              data.profile.banner, 
              data.profile.pfpColor
            );
          }

          updatePBTags();
          updateMedalDisplay();
          if (typeof updateDailyChallengeStreak === 'function') updateDailyChallengeStreak();
          if (typeof renderDailyChallenge === 'function') renderDailyChallenge();
          if (typeof renderGrandPrixCupList === 'function') renderGrandPrixCupList();
          if (typeof renderShop === 'function') renderShop();
          if (typeof refreshCourseCards === 'function') refreshCourseCards();
          status.innerText = 'SAVE RESTORED SUCCESSFULLY!';
          status.style.color = 'var(--gold)';
          audio.playFinishFanfare();
          setTimeout(() => { overlay.style.display = 'none'; }, 1200);
        } catch (err) {
          status.innerText = 'INVALID OR CORRUPTED CODE';
          status.style.color = 'var(--red)';
          audio.playCrash();
        }
      };

      if (fileBtn) {
        fileBtn.innerText = 'IMPORT FILE';
        fileBtn.style.display = '';
        fileBtn.onclick = () => {
          if (fileInput) {
            fileInput.value = '';
            fileInput.click();
          }
        };
      }

      if (fileInput) {
        fileInput.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (event) => {
            textarea.value = (event.target.result || '').trim();
            actionBtn.click();
          };
          reader.readAsText(file);
        };
      }
    }
  }

  ['btn-save-export', 'btn-save-export-dt'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => openSaveModal('export'));
  });
  ['btn-save-import', 'btn-save-import-dt'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => openSaveModal('import'));
  });
  const btnSaveClose = document.getElementById('btn-save-modal-close');
  if (btnSaveClose) {
    btnSaveClose.addEventListener('click', () => {
      document.getElementById('save-transfer-overlay').style.display = 'none';
    });
  }

  setupDashboard();

  document.querySelectorAll('#screen-select .track-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('#screen-select .track-opt').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      selectedCourseId = opt.getAttribute('data-course');
      try { localStorage.setItem('glider_last_course', selectedCourseId); } catch (e) {}
      buildCourse(selectedCourseId);
    });
  });

  const btnTabSingleDt = document.getElementById('btn-tab-single-dt');
  const btnTabGpDt = document.getElementById('btn-tab-gp-dt');
  const singleListDt = document.getElementById('single-track-list-dt');
  const gpContainerDt = document.getElementById('gp-select-container-dt');

  if (btnTabSingleDt && btnTabGpDt) {
    btnTabSingleDt.addEventListener('click', () => {
      btnTabSingleDt.classList.add('active');
      btnTabGpDt.classList.remove('active');
      singleListDt.style.display = 'flex';
      gpContainerDt.style.display = 'none';
    });
    btnTabGpDt.addEventListener('click', () => {
      btnTabSingleDt.classList.remove('active');
      btnTabGpDt.classList.add('active');
      singleListDt.style.display = 'none';
      gpContainerDt.style.display = 'flex';
      renderGrandPrixCupList();
    });
  }

  const btnOpenKeybinds = document.getElementById('btn-open-keybinds');
  const keybindModal = document.getElementById('keybind-modal-overlay');
  const btnKeybindReset = document.getElementById('btn-keybind-reset');
  const btnKeybindClose = document.getElementById('btn-keybind-close');

  if (btnOpenKeybinds) {
    btnOpenKeybinds.addEventListener('click', () => {
      audio.init();
      if (isMobileDevice()) {
        const sOverlay = document.getElementById('settings-overlay');
        if (sOverlay) sOverlay.style.display = 'none';
        openMobileRepositionEditor();
        return;
      }
      activeRebindAction = null;
      activeRebindIndex = -1;
      renderKeybindList();
      if (keybindModal) keybindModal.style.display = 'flex';
    });
  }

  if (btnKeybindReset) {
    btnKeybindReset.addEventListener('click', () => {
      audio.init();
      keybinds = JSON.parse(JSON.stringify(defaultKeybinds));
      try {
        localStorage.setItem('glider_keybinds', JSON.stringify(keybinds));
      } catch (err) {}
      audio.playRecoveryBoost();
      renderKeybindList();
    });
  }

  if (btnKeybindClose) {
    btnKeybindClose.addEventListener('click', () => {
      audio.init();
      activeRebindAction = null;
      activeRebindIndex = -1;
      if (keybindModal) keybindModal.style.display = 'none';
    });
  }

  const btnTabSingle = document.getElementById('btn-tab-single');
  const btnTabGp = document.getElementById('btn-tab-gp');
  const singleList = document.getElementById('single-track-list');
  const gpContainer = document.getElementById('gp-select-container');

  const btnTabChallenge = document.getElementById('btn-tab-challenge');
  const challengeContainer = document.getElementById('challenge-select-container');

  function setSelectTab(tab) {
    audio.init();
    selectedSelectTab = tab;
    if (btnTabSingle) btnTabSingle.classList.toggle('active', tab === 'single');
    if (btnTabGp) btnTabGp.classList.toggle('active', tab === 'gp');
    if (btnTabChallenge) btnTabChallenge.classList.toggle('active', tab === 'challenge');

    if (singleList) {
      singleList.classList.toggle('hidden', tab !== 'single');
      singleList.style.display = tab === 'single' ? 'grid' : 'none';
    }
    if (gpContainer) {
      gpContainer.classList.toggle('hidden', tab !== 'gp');
      gpContainer.style.display = tab === 'gp' ? 'flex' : 'none';
    }
    if (challengeContainer) {
      challengeContainer.classList.toggle('hidden', tab !== 'challenge');
      challengeContainer.style.display = tab === 'challenge' ? 'flex' : 'none';
    }

    if (tab === 'gp') {
      renderGrandPrixCupList();
    } else if (tab === 'challenge') {
      const todayKey = (typeof getDailyChallengeDateKey === 'function') ? getDailyChallengeDateKey(0) : '';
      if (todayKey) localStorage.setItem('glider_challenge_seen_date', todayKey);
      if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
      renderDailyChallenge();
    }
  }

  if (btnTabSingle && btnTabGp) {
    btnTabSingle.addEventListener('click', () => setSelectTab('single'));
    btnTabGp.addEventListener('click', () => setSelectTab('gp'));
    if (btnTabChallenge) btnTabChallenge.addEventListener('click', () => setSelectTab('challenge'));
  }

  const btnStartPlay = document.getElementById('btn-start-play');
  if (btnStartPlay) {
    btnStartPlay.addEventListener('click', () => {
      audio.init();
      if (mobileJoystickMode === 'gyro') {
        requestGyroPermission();
      }
      setSelectTab('single');
      showScreen('screen-select');
    });
  }

 const btnStartMulti = document.getElementById('btn-start-multiplayer');
  if (btnStartMulti) {
    btnStartMulti.addEventListener('click', () => {
      audio.init();
      if (typeof cancelActiveDailyChallenge === 'function') cancelActiveDailyChallenge();
      challengeActive = null;
      challengeMod = null;
      challengeActiveDateKey = null;
      challengeActiveDayOffset = 0;
      if (typeof renderMultiplayerLobby === 'function') renderMultiplayerLobby();
      showScreen('screen-multiplayer');
    });
  }

  const btnStartSingle = document.getElementById('btn-start-single');
  if (btnStartSingle) {
    btnStartSingle.addEventListener('click', () => {
      audio.init();
      setSelectTab('single');
      showScreen('screen-select');
    });
  }

  const btnStartGp = document.getElementById('btn-start-gp');
  if (btnStartGp) {
    btnStartGp.addEventListener('click', () => {
      audio.init();
      setSelectTab('gp');
      showScreen('screen-select');
    });
  }

  document.getElementById('btn-start-shop').addEventListener('click', () => {
    audio.init();
    localStorage.setItem('glider_shop_badge_dismissed', 'true');
    if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    openShopMenu();
    updateCellarDoorVisibility();
  });

  document.getElementById('btn-select-back').addEventListener('click', () => {
    audio.init();
    showScreen('screen-start');
  });

  document.getElementById('btn-shop-back').addEventListener('click', () => {
    showScreen(isMobileDevice() ? 'screen-start-mobile' : 'screen-start');
  });

  const btnCloseShopPreview = document.getElementById('btn-close-shop-preview');
  if (btnCloseShopPreview) {
    btnCloseShopPreview.addEventListener('click', () => {
      audio.init();
      const prevModal = document.getElementById('shop-preview-modal');
      if (prevModal) prevModal.style.display = 'none';
    });
  }

  document.querySelectorAll('#screen-select-mobile .track-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      selectedCourseId = opt.getAttribute('data-course');
      const course = COURSES[selectedCourseId];
      if (course && !course.subtracks[selectedSubtrack]) {
        selectedSubtrack = 'A';
      }
      document.querySelectorAll('#screen-select-mobile .track-opt').forEach(o => {
        o.classList.toggle('active', o.getAttribute('data-course') === selectedCourseId);
      });
      try { localStorage.setItem('glider_last_course', selectedCourseId); } catch (e) {}
      buildCourse(selectedCourseId);
      grandPrixState.active = false;
      refreshDispatchModal();
      showScreen('screen-dispatch');
    });
  });

  refreshHalloweenBubble = setupBannerBubble(
  'happy-halloween-banner',
  'hw-banner-bubble',
  (clicks) => {
    if (halloween_door_unlocked) return 'what? you did your job! go to shop to collect it.';
    if (clicks === 1) return "2 pumpkins. one secret. Tap tap";
    return 'STILL cant find it? fine change your controls.';
  },
  () => halloween_door_unlocked
);

refreshChristmasBubble = setupBannerBubble(
  'merry-christmas-banner',
  'xmas-banner-bubble',
  (clicks) => {
    if (hasAllChristmasPresents()) return 'Nice job collecting the chirstmas pressents! check shop for your rewards!';
    return 'Oh no! Santa dropped 3 presents in the North Pole! Will you help him find them?';
  },
  () => hasAllChristmasPresents()
);

  if (HALLOWEEN_EVENT_ACTIVE) {
    updateHalloweenThemeVisibility();
    updateCellarDoorVisibility();

    const pumpkinProp = document.getElementById('settings-pumpkin-prop');
    if (pumpkinProp) {
      pumpkinProp.style.display = 'block';
      pumpkinProp.addEventListener('click', () => {
        audio.init();
        audio.playChainRattle();
        pumpkinProp.style.transform = 'scale(1.25) rotate(-10deg)';
        setTimeout(() => { pumpkinProp.style.transform = ''; }, 200);

        if (!halloween_door_unlocked) {
          halloween_door_unlocked = true;
          updateCellarDoorVisibility();
          showAchievementNotifications([{ name: 'Wait What was that?!' }]);
        }
      });
    }

    const pumpkinDecoy = document.getElementById('settings-pumpkin-decoy');
    if (pumpkinDecoy) {
      pumpkinDecoy.style.display = 'block';
      pumpkinDecoy.addEventListener('click', () => {
        audio.init();
        audio.playBeep(140, 'sawtooth', 0.12, 0.2);
        pumpkinDecoy.style.transform = 'scale(1.2) rotate(10deg)';
        setTimeout(() => { pumpkinDecoy.style.transform = ''; }, 200);
      });
    }

    }

  const cellarWrap = document.getElementById('shop-cellar-door-wrap');
  if (cellarWrap) {
    cellarWrap.addEventListener('click', () => {
      audio.init();
      audio.playCreakAndDeadbolt();

      if (CHRISTMAS_EVENT_ACTIVE && hasAllChristmasPresents()) {
  if (localStorage.getItem('glider_xmas_minigame_won') === 'true') {
    startKrampusBossRace();
  } else {
    openFlappyMinigame();
  }
  return;
}

      if (HALLOWEEN_EVENT_ACTIVE && halloween_door_unlocked) {
        isHalloweenBossDuel = true;
        grandPrixState.active = false;
        selectedCourseId = 'coastal';
        selectedSubtrack = 'B';
        selectedDifficulty = 'hard';
        gameMode = 'race';

        halloweenPreviousSkin = localStorage.getItem('glider_equipped_skin') || 'default';
        localStorage.setItem('glider_equipped_skin', 'glider_halloween');
        buildParagliderMesh();
        buildCourse('coastal');
        applySkySetting();
        updateHalloweenThemeVisibility();

        showScreen(null);
        stopMenuTheme(true);

        startGhostFleetCinematic();
      }
    });
  }

document.getElementById('btn-dispatch-back').addEventListener('click', () => {
    showScreen('screen-select');
  });

  document.getElementById('btn-launch-flight').addEventListener('click', () => {
    if (mobileJoystickMode === 'gyro') {
      requestGyroPermission();
    }
    startCountdown();
  });

  document.getElementById('btn-gp-preview-back').addEventListener('click', () => {
    showScreen('screen-select');
  });

  document.getElementById('btn-gp-start').addEventListener('click', () => {
    if (mobileJoystickMode === 'gyro') {
      requestGyroPermission();
    }
    startGrandPrixCup();
  });

  document.querySelectorAll('.cam-btn-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      showMobileCamBtn = btn.getAttribute('data-cam-btn') === 'on';
      try {
        localStorage.setItem('glider_show_mobile_cam_btn', showMobileCamBtn ? 'true' : 'false');
      } catch (e) {}
      updateCamBtnToggleUI();
      if (typeof updateJoystickVisibility === 'function') updateJoystickVisibility();
    });
  });
  updateCamBtnToggleUI();

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gameMode = btn.getAttribute('data-gmode');
      try {
        localStorage.setItem('glider_game_mode', gameMode);
      } catch (e) {}
      const diffBox = document.getElementById('ai-diff-box');
      if (diffBox) diffBox.style.display = gameMode === 'timetrial' ? 'none' : 'flex';
      if (typeof refreshTtGhostOptions === 'function') refreshTtGhostOptions();
      document.getElementById('mode-desc').innerText = gameMode === 'timetrial'
        ? 'Time Trials'
        : 'Race Against AI';
    });
  });

  document.querySelectorAll('#subtrack-list .subtrack-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      selectedSubtrack = opt.getAttribute('data-sub');
      document.querySelectorAll('#subtrack-list .subtrack-opt').forEach(o => {
        o.classList.toggle('active', o.getAttribute('data-sub') === selectedSubtrack);
      });
      updateMedalDisplay();
      if (typeof refreshTtGhostOptions === 'function') refreshTtGhostOptions();
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const diff = btn.getAttribute('data-diff');
      if (btn.classList.contains('gp-diff-btn') || btn.classList.contains('gp-diff-btn-dt')) {
        selectedGpDifficulty = diff;
        try {
          localStorage.setItem('glider_gp_difficulty', selectedGpDifficulty);
        } catch (e) {}
        document.querySelectorAll('.gp-diff-btn, .gp-diff-btn-dt').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-diff') === diff);
        });
      } else {
        selectedDifficulty = diff;
        try {
          localStorage.setItem('glider_difficulty', selectedDifficulty);
        } catch (e) {}
        document.querySelectorAll('#ai-diff-box .diff-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-diff') === diff);
        });
      }
    });
  });

  document.querySelectorAll('.ctrl-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
      const mode = btn.getAttribute('data-mode');
      controlScheme = mode;
      try {
        localStorage.setItem('glider_control_scheme', controlScheme);
      } catch (e) {}
      document.querySelectorAll(`.ctrl-btn[data-mode="${mode}"]`).forEach(b => b.classList.add('active'));
      if (typeof updateSensitivityVisibility === 'function') updateSensitivityVisibility();
    });
  });

  document.querySelectorAll('.invert-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      const axis = btn.getAttribute('data-axis');
      const val = (btn.getAttribute('data-invert') === 'inverse');
      if (axis === 'pitch') {
        invertPitch = val;
        try {
          localStorage.setItem('glider_invert_pitch', invertPitch ? 'true' : 'false');
        } catch (e) {}
      } else if (axis === 'roll') {
        invertRoll = val;
        try {
          localStorage.setItem('glider_invert_roll', invertRoll ? 'true' : 'false');
        } catch (e) {}
      } else if (axis === 'rudder') {
        invertRudder = val;
        try {
          localStorage.setItem('glider_invert_rudder', invertRudder ? 'true' : 'false');
        } catch (e) {}
      }
      updateInvertButtons();
    });
  });

  document.querySelectorAll('.gfx-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      setGraphicsQuality(btn.getAttribute('data-gfx'));
    });
  });

  document.querySelectorAll('.sfx-volume-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      updateSfxVolume(e.target.value / 100);
    });
  });
  document.querySelectorAll('.music-volume-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      updateMusicVolume(e.target.value / 100);
    });
  });

  document.querySelectorAll('.mouse-sens-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      updateMouseSensitivity(e.target.value / 100);
    });
  });

  document.querySelectorAll('.gyro-sens-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      updateGyroSensitivity(e.target.value / 100);
    });
  });

  updateMouseSensitivity(mouseSensitivity);
  updateGyroSensitivity(gyroSensitivity);
  updateSensitivityVisibility();
  updateInvertButtons();

  document.querySelectorAll('.joystick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      mobileJoystickMode = btn.getAttribute('data-joystick');
      if (mobileJoystickMode === 'gyro') {
        requestGyroPermission();
      } else {
        mobilePitchInput = 0;
        mobileRollInput = 0;
      }
      try {
        localStorage.setItem('glider_mobile_joystick', mobileJoystickMode);
      } catch (e) {}
      updateJoystickVisibility();
      if (typeof updateSensitivityVisibility === 'function') updateSensitivityVisibility();
    });
  });

  updateJoystickVisibility();

  updateHudTheme();

  document.getElementById('btn-settings-toggle').addEventListener('click', () => {
    audio.init();
    localStorage.removeItem('glider_settings_notif');
    if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    document.getElementById('settings-overlay').style.display = 'flex';
    updateHalloweenThemeVisibility();
  });
  document.getElementById('btn-settings-close').addEventListener('click', () => {
    audio.init();
    document.getElementById('settings-overlay').style.display = 'none';
    updateHalloweenThemeVisibility();
  });
  document.getElementById('btn-resume').addEventListener('click', togglePauseMenu);  document.querySelectorAll('.btn-retry').forEach(btn => btn.addEventListener('click', handleRetryClick));
  document.querySelectorAll('.btn-menu').forEach(btn => btn.addEventListener('click', () => {
    if (tutorialActive && typeof skipTutorial === 'function') {
      const fromLose = document.getElementById('screen-lose') && !document.getElementById('screen-lose').classList.contains('hidden');
      skipTutorial(fromLose);
      return;
    }
    krampusRetryPending = false;
    document.getElementById('countdown-box').style.display = 'none';
    gameState = 'START';
    pausedState = 'START';
    pauseStartTime = 0;
    raceElapsedTime = 0;
    audio.stopAllAudio();
    const cData = COURSES[selectedCourseId];
    if (cData && cData.cliffPos) {
      player.pos.copy(cData.cliffPos);
      menuCamCenter.copy(cData.cliffPos);
    }
    player.speed = 0;
    player.verticalVelocity = 0;
    player.flightPathPitch = 0;
    player.pitch = 0;
    player.roll = 0;
    if (isHalloweenBossDuel) {
      isHalloweenBossDuel = false;
      localStorage.setItem('glider_equipped_skin', halloweenPreviousSkin || 'default');
      halloweenPreviousSkin = null;
      buildParagliderMesh();
      applySkySetting();
      updateHalloweenThemeVisibility();
    }
    if (isKrampusBossDuel) {
      isKrampusBossDuel = false;
    }
  if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress) {
      if (typeof leaveMultiplayerRoom === 'function') {
        leaveMultiplayerRoom();
      }
      showScreen(isMobileDevice() ? 'screen-start-mobile' : 'screen-start');
      return;
    }
    if (grandPrixState.active) {
      grandPrixState.active = false;
      setSelectTab('gp');
      showScreen('screen-select');
    } else {
      const inPause = btn.closest('#screen-pause');
      if (inPause) {
        showScreen(isMobileDevice() ? 'screen-start-mobile' : 'screen-start');
      } else {
        showScreen('screen-select');
      }
    }
  }));

  const jbWidget = document.getElementById('jukebox-widget');
  if (jbWidget) {
    jbWidget.addEventListener('click', triggerJukeboxEject);
  }
  updateDiscVisuals(currentDiscKey);

  document.querySelectorAll('.ctrl-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-mode') === controlScheme);
  });
  document.querySelectorAll('.gp-diff-btn, .gp-diff-btn-dt').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-diff') === selectedGpDifficulty);
  });

  updateMusicVolume(musicVolume);
  updateSfxVolume(sfxVolume);

  updateMedalDisplay();
  if (typeof updateMenuNotifications === 'function') {
    updateMenuNotifications();
  }
}

function refreshDispatchModal() {
  const course = COURSES[selectedCourseId];
  document.getElementById('dispatch-course-title').innerText = course.name.toUpperCase();

  ['A', 'B', 'C', 'D'].forEach(sub => {
    const st = course.subtracks[sub];
    if (st) {
      const nameEl = document.getElementById(`st-name-${sub}`);
      const descEl = document.getElementById(`st-desc-${sub}`);
      if (nameEl) nameEl.innerText = st.name;
      if (descEl) descEl.innerText = st.desc;
    }
  });

  const optD = document.getElementById('subtrack-opt-D');
  if (optD) {
    if (selectedCourseId === 'canyon' || selectedCourseId === 'moon') {
      optD.classList.remove('hidden');
    } else {
      optD.classList.add('hidden');
      if (selectedSubtrack === 'D') {
        selectedSubtrack = 'A';
      }
    }
  }

  document.querySelectorAll('#subtrack-list .subtrack-opt').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-sub') === selectedSubtrack);
  });

  const impDiffBtn = document.getElementById('btn-diff-impossible');
  if (impDiffBtn) {
    if (impossibleDifficultyUnlocked) {
      impDiffBtn.classList.remove('hidden');
    } else {
      impDiffBtn.classList.add('hidden');
      if (selectedDifficulty === 'impossible') {
        selectedDifficulty = 'medium';
        document.querySelectorAll('.diff-btn').forEach(b => {
          if (b.getAttribute('data-diff') === 'medium') b.classList.add('active');
          else b.classList.remove('active');
        });
      }
    }
  }

  document.querySelectorAll('#dispatch-flight-mode-box .mode-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-gmode') === gameMode);
  });

  const diffBox = document.getElementById('ai-diff-box');
  if (diffBox) {
    diffBox.style.display = (gameMode === 'timetrial') ? 'none' : 'flex';
  }
  if (typeof refreshTtGhostOptions === 'function') {
    refreshTtGhostOptions();
  }

  document.querySelectorAll('#ai-diff-box .diff-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-diff') === selectedDifficulty);
  });

  const modeDesc = document.getElementById('mode-desc');
  if (modeDesc) {
    modeDesc.innerText = (gameMode === 'timetrial') ? 'TIME TRIAL' : 'RACE AI';
  }

  updatePBTags();
  updateMedalDisplay();
}

function updatePBTags() {
  ['A', 'B', 'C', 'D'].forEach(sub => {
    const pb = localStorage.getItem(`pb_${selectedCourseId}_${sub}`);
    const el = document.getElementById(`pb-${sub}`);
    if (el) el.innerText = pb ? `BEST: ${formatTime(parseFloat(pb))}` : 'BEST: --:--.-';

    const subtrackEl = document.querySelector(`#subtrack-list .subtrack-opt[data-sub="${sub}"]`);
    if (subtrackEl && typeof getSubtrackStarTier === 'function') {
      const tier = getSubtrackStarTier(selectedCourseId, sub);
      applyStarTierToElement(subtrackEl, tier, false);
    }
  });
}

function updateMedalDisplay() {
  const m = COURSES[selectedCourseId].subtracks[selectedSubtrack].medals;
  document.getElementById('m-bronze').innerText = formatTime(m.bronze);
  document.getElementById('m-silver').innerText = formatTime(m.silver);
  document.getElementById('m-gold').innerText = formatTime(m.gold);
  document.getElementById('m-ace').innerText = formatTime(m.ace);
}

function renderDailyChallenge() {
  if (!document.getElementById('challenge-box-jump-anim')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'challenge-box-jump-anim';
    styleEl.textContent = `@keyframes challengeBoxJump { 0%, 100% { transform: translateY(0); } 18% { transform: translateY(-7px); } 36% { transform: translateY(3px); } 54% { transform: translateY(-4px); } 72% { transform: translateY(1.5px); } 90% { transform: translateY(-1px); } }`;
    document.head.appendChild(styleEl);
  }
  const justDoneKey = challengeJustCompletedDateKey || (() => {
    try { return sessionStorage.getItem('glider_challenge_just_completed'); } catch (e) { return null; }
  })();
  const isMob = isMobileDevice();
  const rolling = (typeof getRollingDailyChallenges === 'function')
    ? getRollingDailyChallenges()
    : [{ challenge: getDailyChallenge(), dateKey: getDailyChallengeDateKey(), dayOffset: 0, label: "TODAY", badge: "NEW" }];

  const streakData = (typeof getDailyChallengeStreak === 'function') ? getDailyChallengeStreak() : { currentStreak: 0, maxStreak: 0, freezesAvailable: 0, frozenDates: new Set() };
  const currentStreak = streakData.currentStreak || 0;
  const freezesAvailable = streakData.freezesAvailable || 0;
  const frozenDates = streakData.frozenDates || new Set();

  const offsets = [2, 1, 0];
  let boxesHtml = '';
  offsets.forEach(off => {
    const ch = getDailyChallenge(off);
    const dateKey = getDailyChallengeDateKey(off);
    const isDone = isDailyChallengeCompleted(ch.id, dateKey);
    const isFrozen = (frozenDates && frozenDates.has(dateKey));
    let boxStyle = 'background: transparent; border: 1.5px solid rgba(255, 255, 255, 0.4);';
    let boxTitle = (off === 0 ? 'Today' : (off === 1 ? 'Yesterday' : '2 Days Ago')) + ': ' + (off === 0 ? 'Not completed yet' : 'Missed');
    if (isDone) {
      boxStyle = 'background: #000000; border: 1.5px solid #ffffff; box-shadow: 0 0 2px rgba(255, 255, 255, 0.6);';
      if (justDoneKey && dateKey === justDoneKey) {
        boxStyle += ' animation: challengeBoxJump 1.1s ease-in-out;';
      }
      boxTitle = (off === 0 ? 'Today' : (off === 1 ? 'Yesterday' : '2 Days Ago')) + ': Completed';
    } else if (isFrozen) {
      boxStyle = 'background: var(--cyan); border: 1.5px solid var(--cyan); box-shadow: 0 0 6px var(--cyan);';
      boxTitle = (off === 0 ? 'Today' : (off === 1 ? 'Yesterday' : '2 Days Ago')) + ': Streak Freeze Used';
    }
    boxesHtml += `<span title="${boxTitle}" style="display: inline-block; width: ${isMob ? '16px' : '13px'}; height: ${isMob ? '16px' : '13px'}; border-radius: 2px; box-sizing: border-box; ${boxStyle}"></span>`;
  });

  let streakBannerHtml = `
    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; padding: ${isMob ? '16px 18px' : '12px 16px'}; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--mono-20); border-radius: 4px; margin: 4px 0 10px 0;">
      <div style="font-size: ${isMob ? '13px' : '11px'}; font-weight: 800; letter-spacing: 2px; color: var(--mono); text-transform: uppercase;">
        DAILY STREAK
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: ${isMob ? '13px' : '11px'}; font-weight: 800; letter-spacing: 1.5px; color: var(--white); text-transform: uppercase;">${currentStreak} DAY${currentStreak === 1 ? '' : 'S'}</span>
        <div style="display: flex; gap: 5px; align-items: center;">
          ${boxesHtml}
        </div>
      </div>
    </div>
  `;

  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const expireHours = Math.floor(diffMs / 3600000);
  const expireMins = Math.floor((diffMs % 3600000) / 60000);
  const expireTimerHtml = `
    <div style="font-family: monospace; font-size: ${isMob ? '10px' : '9.5px'}; color: rgba(255, 255, 255, 0.6); letter-spacing: 1px; text-transform: lowercase; text-align: center; margin: 2px 0 6px 0; width: 100%;">
      expires in ${expireHours}h ${expireMins}m
    </div>
  `;

  const infoSubtitleHtml = `
    <div style="font-size: ${isMob ? '10px' : '9px'}; color: #ffffff; opacity: 0.75; letter-spacing: 0.8px; text-transform: uppercase; text-align: center; line-height: 1.6; margin: 6px 4px 4px 4px; width: 100%;">
      UNFILLED = MISSED • BLACK = COMPLETED • BLUE = FREEZE USED<br>
      STREAK FREEZES: ${freezesAvailable} / 4 AVAILABLE (+1 EVERY 2 STREAK DAYS)
    </div>
  `;

  const buildCardHtml = (item, isMobileView) => {
    const ch = item.challenge;
    if (!ch) return '';

    const isDone = isDailyChallengeCompleted(ch.id, item.dateKey);
    const isActive = (challengeActive === ch.id && challengeActiveDateKey === item.dateKey);

    let statusText = 'AVAILABLE';
    let statusColor = '#ffffff';

    if (isActive) {
      statusText = isDone ? '★ ACTIVE' : 'ACTIVE';
      statusColor = '#ffffff';
    } else if (isDone) {
      statusText = '★ COMPLETED';
      statusColor = '#ffffff';
    } else if (item.dayOffset === 1) {
      statusText = 'GONE SOON';
      statusColor = '#ffffff';
    } else if (item.dayOffset === 2) {
      statusText = 'LAST CHANCE';
      statusColor = '#ffffff';
    }

    let diffBorder = 'var(--cyan)';
    let diffColor = 'var(--cyan)';
    if (ch.difficulty === 'MEDIUM') {
      diffBorder = 'var(--gold)';
      diffColor = 'var(--gold)';
    } else if (ch.difficulty === 'HARD') {
      diffBorder = 'var(--red)';
      diffColor = 'var(--red)';
    }

    let trackInfo = '';
    if (ch.courseId) {
      const cName = COURSES[ch.courseId] ? COURSES[ch.courseId].name : ch.courseId.toUpperCase();
      trackInfo = `<div style="font-size: ${isMobileView ? '10px' : '9.5px'}; letter-spacing: 1.2px; color: var(--gold); text-transform: uppercase;">FORCED TRACK: ${cName} (${ch.subtrack || 'A'})</div>`;
    }
    let modInfo = '';
    if (ch.mod) {
      const modParts = [];
      if (ch.mod.disableYaw) modParts.push('NO YAW');
      if (ch.mod.disableAirbrake) modParts.push('NO BRAKE');
      if (ch.mod.disablePitchUp) modParts.push('NO PITCH UP');
      if (ch.mod.hideHUD) modParts.push('HUD HIDDEN');
      if (ch.mod.hideThermalVisuals) modParts.push('THERMAL PARTICLES HIDDEN');
      if (ch.mod.disableRudderBoost) modParts.push('NO RUDDER BOOST');
      modInfo = `<div style="font-size: ${isMobileView ? '10px' : '9.5px'}; letter-spacing: 1.2px; color: var(--red); text-transform: uppercase;">MODS: ${modParts.join(' • ')}</div>`;
    }

    const badgeColor = '#ffffff';
    const cardPadding = isMobileView ? '12px 14px' : '15px 16px';
    const gapSize = isMobileView ? '8px' : '8px';
    const titleSize = isMobileView ? '13px' : '13px';
    const descSize = isMobileView ? '10.5px' : '10.5px';
    const btnPadding = isMobileView ? '6px 14px' : '6px 16px';
    const btnFontSize = isMobileView ? '10px' : '10px';

    return `
      <div class="control-toggle-box" style="flex-direction: column; align-items: stretch; gap: ${gapSize}; padding: ${cardPadding}; background: rgba(0, 0, 0, 0.75); border: 1.5px solid var(--mono-20); width: 100%;">
        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 9px; font-weight: 900; letter-spacing: 1.5px; color: ${badgeColor}; border: 1px solid ${badgeColor}; padding: 3px 8px; border-radius: 2px; text-transform: uppercase;">${item.label}</span>
            <span style="font-size: ${titleSize}; font-weight: 800; letter-spacing: 1.5px; color: var(--mono); text-transform: uppercase;">${ch.name}</span>
          </div>
          <div style="display: flex; gap: 6px; align-items: center;">
            <span style="font-size: 9px; font-weight: 800; padding: 3px 8px; border-radius: 2px; letter-spacing: 1.2px; text-transform: uppercase; border: 1px solid ${diffBorder}; color: ${diffColor};">${ch.difficulty}</span>
          </div>
        </div>

        <div style="font-size: ${descSize}; color: var(--mono-90); line-height: 1.5; text-align: left; letter-spacing: 0.8px;" title="${ch.desc}">
          ${ch.shortDesc || ch.desc}
        </div>

        ${trackInfo}
        ${modInfo}

        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-top: 1px solid var(--mono-20); padding-top: 10px; margin-top: 4px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 6px; white-space: nowrap;">
            <span style="font-size: ${isMobileView ? '10px' : '9.5px'}; color: var(--mono-60); letter-spacing: 1.2px; font-weight: 700;">STATUS:</span>
            <span style="font-size: ${isMobileView ? '11px' : '10px'}; font-weight: 800; letter-spacing: 1.2px; color: ${statusColor};">${statusText}</span>
          </div>
          <div style="display: flex; gap: 6px; align-items: center; margin-left: auto;">
            ${isActive ? `<button class="mono-btn challenge-action-trigger" data-chid="${ch.id}" data-date="${item.dateKey}" data-offset="${item.dayOffset}" data-action="cancel" style="flex: none !important; width: auto !important; border-color: var(--red); color: var(--red); font-weight: 800; padding: ${btnPadding}; font-size: ${btnFontSize};">CANCEL</button>` : `<button class="mono-btn challenge-action-trigger" data-chid="${ch.id}" data-date="${item.dateKey}" data-offset="${item.dayOffset}" data-action="${isDone ? 'replay' : 'accept'}" style="flex: none !important; width: auto !important; border-color: var(--cyan); color: var(--cyan); font-weight: 800; padding: ${btnPadding}; font-size: ${btnFontSize};">${isDone ? 'REPLAY' : ((ch.config === 'TRACK' || ch.config === 'TRACK+MOD') ? 'LAUNCH' : 'ACCEPT')}</button>`}
          </div>
        </div>
      </div>
    `;
  };

  const desktopWrap = document.getElementById('dash-challenge-card-wrap');
  if (desktopWrap) {
    let desktopHtml = '';
    rolling.forEach((item, index) => {
      desktopHtml += buildCardHtml(item, false);
      if (index === 0) desktopHtml += streakBannerHtml;
      else if (index === 1) desktopHtml += expireTimerHtml;
    });
    desktopHtml += infoSubtitleHtml;
    desktopWrap.style.maxHeight = '68vh';
    desktopWrap.style.overflowY = 'auto';
    desktopWrap.innerHTML = desktopHtml;
    desktopWrap.querySelectorAll('.challenge-action-trigger').forEach(btn => {
      const chId = parseInt(btn.getAttribute('data-chid'), 10);
      const dateKey = btn.getAttribute('data-date');
      const dayOffset = parseInt(btn.getAttribute('data-offset'), 10);
      const action = btn.getAttribute('data-action');
      const ch = DAILY_CHALLENGES.find(c => c.id === chId);
      if (ch) {
        btn.onclick = () => handleChallengeAction(ch, false, dateKey, dayOffset, action);
      }
    });
  }

  const mobileWrap = document.getElementById('mobile-challenge-card-wrap');
  if (mobileWrap) {
    const todayCard = rolling[0] ? buildCardHtml(rolling[0], true) : '';
    const yesterdayCard = rolling[1] ? buildCardHtml(rolling[1], true) : '';
    const twoDaysAgoCard = rolling[2] ? buildCardHtml(rolling[2], true) : '';

    const mobileHtml = `
      <div style="display: flex; gap: 12px; width: 100%; align-items: stretch; justify-content: space-between;">
        <div style="flex: 1 1 50%; min-width: 0; display: flex; flex-direction: column; gap: 8px;">
          ${todayCard}
          ${streakBannerHtml}
        </div>
        <div style="flex: 1 1 50%; min-width: 0; display: flex; flex-direction: column; gap: 8px; max-height: 60vh; overflow-y: auto; padding-right: 2px;">
          ${expireTimerHtml}
          ${yesterdayCard}
          ${twoDaysAgoCard}
          ${infoSubtitleHtml}
        </div>
      </div>
    `;
    mobileWrap.style.maxHeight = '72vh';
    mobileWrap.style.overflowY = 'visible';
    mobileWrap.innerHTML = mobileHtml;
    mobileWrap.querySelectorAll('.challenge-action-trigger').forEach(btn => {
      const chId = parseInt(btn.getAttribute('data-chid'), 10);
      const dateKey = btn.getAttribute('data-date');
      const dayOffset = parseInt(btn.getAttribute('data-offset'), 10);
      const action = btn.getAttribute('data-action');
      const ch = DAILY_CHALLENGES.find(c => c.id === chId);
      if (ch) {
        btn.onclick = () => handleChallengeAction(ch, true, dateKey, dayOffset, action);
      }
    });
  }
  if (justDoneKey) {
    challengeJustCompletedDateKey = null;
    try { sessionStorage.removeItem('glider_challenge_just_completed'); } catch (e) {}
  }
}

function handleChallengeAction(ch, isMobile, dateKey, dayOffset = 0, action = '') {
  audio.init();

  if (action === 'cancel' || (action !== 'replay' && challengeActive === ch.id && challengeActiveDateKey === dateKey)) {
    challengeActive = null;
    challengeMod = null;
    challengeActiveDateKey = null;
    challengeActiveDayOffset = 0;
    audio.playBeep(300, 'sine', 0.12);
    renderDailyChallenge();
    return;
  }

  challengeActive = ch.id;
  challengeMod = ch.mod || null;
  challengeActiveDateKey = dateKey || getDailyChallengeDateKey(dayOffset);
  challengeActiveDayOffset = dayOffset;

  if (ch.config === 'TRACK' || ch.config === 'TRACK+MOD') {
    selectedCourseId = ch.courseId || 'canyon';
    selectedSubtrack = ch.subtrack || 'A';
    gameMode = 'timetrial';
    if (mobileJoystickMode === 'gyro') {
      requestGyroPermission();
    }
    startCountdown();
  } else {
    showAchievementNotifications([{
      name: "Challenge Accepted: " + ch.name,
      sub: ch.config === 'MOD' ? "Modifiers active! Pick any track to fly." : "Pick any track to complete this challenge."
    }]);
    audio.playBeep(660, 'sine', 0.1);

    renderDailyChallenge();

    if (isMobile) {
      setSelectTab('single');
    } else {
      setDashboardCategory('single');
    }
  }
}

let currentDashboardCat = null;

function updateProfileCardVisibility() {
  const card = document.getElementById('profile-card-desktop');
  if (!card) return;
  
  if (!splashDismissed) {
    card.style.display = 'none';
    return;
  }

  if (typeof tutorialActive !== 'undefined' && tutorialActive) {
    card.style.display = 'none';
    return;
  }

  if (typeof isFlightState === 'function' && isFlightState()) {
    card.style.display = 'none';
    return;
  }

  const isMobile = (typeof isMobileDevice === 'function' && isMobileDevice()) || getViewportWidth() <= 950;
  if (isMobile) {
    card.style.display = 'none';
    return;
  }


  const shopScreen = document.getElementById('screen-shop');
  if (shopScreen && shopScreen.style.display !== 'none' && !shopScreen.classList.contains('hidden')) {
    card.style.display = 'none';
    return;
  }

  // Show it everywhere else!
  card.style.display = 'flex';
}

function openDashboardRight(panelId) {
  const colRight = document.getElementById('dash-col-right');
  if (!colRight) return;

  const categories = ['single', 'gp', 'multiplayer', 'challenge', 'shop', 'settings'];
  categories.forEach(c => {
    const rightP = document.getElementById(`dash-right-${c}`);
    if (rightP) rightP.classList.toggle('hidden', c !== panelId);
  });

  colRight.style.display = 'block';
  colRight.classList.remove('hidden');
  colRight.classList.remove('dash-sliding');
  void colRight.offsetWidth;
  colRight.classList.add('dash-sliding');
  updateProfileCardVisibility();
  if (typeof updateMpTrapezoid === 'function') updateMpTrapezoid();
}

function closeDashboardRight() {
  const colRight = document.getElementById('dash-col-right');
  if (!colRight) return;
  colRight.style.display = 'none';
  colRight.classList.add('hidden');
  const categories = ['single', 'gp', 'multiplayer', 'challenge', 'shop', 'settings'];
  categories.forEach(c => {
    const rightP = document.getElementById(`dash-right-${c}`);
    if (rightP) rightP.classList.add('hidden');
  });
  updateProfileCardVisibility();
  if (typeof updateMpTrapezoid === 'function') updateMpTrapezoid();
}

function setDashboardCategory(cat) {
  currentDashboardCat = cat;

  document.querySelectorAll('.dash-nav-btn').forEach(btn => {
    btn.classList.toggle('active', !!cat && btn.getAttribute('data-cat') === cat);
  });

  const colMid = document.getElementById('dash-col-middle');
  closeDashboardRight();

  if (cat !== 'shop') {
    if (typeof isShopTvBroken !== 'undefined') isShopTvBroken = false;
  }

  if (!cat) {
    if (colMid) {
      colMid.style.display = 'none';
      colMid.classList.add('hidden');
    }
    const categories = ['single', 'gp', 'multiplayer', 'challenge', 'shop', 'settings'];
    categories.forEach(c => {
      const midP = document.getElementById(`dash-mid-${c}`);
      if (midP) midP.classList.add('hidden');
    });
    if (typeof updateHalloweenThemeVisibility === 'function') updateHalloweenThemeVisibility();
    return;
  }

  if (colMid) {
    colMid.style.display = 'block';
    colMid.classList.remove('hidden');
    colMid.classList.remove('dash-sliding');
    void colMid.offsetWidth;
    colMid.classList.add('dash-sliding');
  }

  const categories = ['single', 'gp', 'multiplayer', 'challenge', 'shop', 'settings'];
  categories.forEach(c => {
    const midP = document.getElementById(`dash-mid-${c}`);
    if (midP) midP.classList.toggle('hidden', c !== cat);
  });

  if (!cat) return;

  if (cat === 'single') {
    refreshDashboardSingle();
    playMenuTheme('menu');
  } else if (cat === 'gp') {
    renderGrandPrixCupList();
    refreshDashboardGp();
    playMenuTheme('menu');
  } else if (cat === 'multiplayer') {
    if (typeof renderMultiplayerLobby === 'function') renderMultiplayerLobby();
    if (multiplayerActive && mpRoomCode) {
      openDashboardRight('multiplayer');
    }
    playMenuTheme('menu');
  } else if (cat === 'challenge') {
    const todayKey = (typeof getDailyChallengeDateKey === 'function') ? getDailyChallengeDateKey(0) : '';
    if (todayKey) localStorage.setItem('glider_challenge_seen_date', todayKey);
    if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    renderDailyChallenge();
    playMenuTheme('menu');
  } else if (cat === 'shop') {
    localStorage.setItem('glider_shop_badge_dismissed', 'true');
    if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    if (typeof checkShopTvOnOpen === 'function') checkShopTvOnOpen();
    renderShop();
    updateCellarDoorVisibility();
    if (typeof isShopTvBroken === 'undefined' || !isShopTvBroken) {
      playMenuTheme('shop');
    }
  } else if (cat === 'settings') {
    localStorage.removeItem('glider_settings_notif');
    if (typeof updateMenuNotifications === 'function') updateMenuNotifications();
    renderKeybindList();
    playMenuTheme('menu');
  }
  if (typeof updateHalloweenThemeVisibility === 'function') updateHalloweenThemeVisibility();
  if (typeof updateMpTrapezoid === 'function') updateMpTrapezoid();
}

function refreshDashboardSingle() {
  const course = COURSES[selectedCourseId];
  if (!course) return;

  const titleEl = document.getElementById('dash-course-title');
  if (titleEl) titleEl.innerText = course.name.toUpperCase();

  const titleModal = document.getElementById('dash-dispatch-title');
  if (titleModal) titleModal.innerText = course.name.toUpperCase();

  ['A', 'B', 'C', 'D'].forEach(sub => {
    const st = course.subtracks[sub];
    if (st) {
      const nameEl = document.getElementById(`dash-st-name-${sub}`);
      const descEl = document.getElementById(`dash-st-desc-${sub}`);
      if (nameEl) nameEl.innerText = st.name;
      if (descEl) descEl.innerText = st.desc;
    }
  });

  const optD = document.getElementById('dash-subtrack-opt-D');
  if (optD) {
    if (selectedCourseId === 'canyon' || selectedCourseId === 'moon') {
      optD.classList.remove('hidden');
    } else {
      optD.classList.add('hidden');
      if (selectedSubtrack === 'D') {
        selectedSubtrack = 'A';
      }
    }
  }

  document.querySelectorAll('#dash-subtrack-list .subtrack-opt').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-sub') === selectedSubtrack);
  });

  const impDiffBtn = document.getElementById('btn-dash-diff-impossible');
  if (impDiffBtn) {
    impDiffBtn.classList.toggle('hidden', !impossibleDifficultyUnlocked);
    if (!impossibleDifficultyUnlocked && selectedDifficulty === 'impossible') {
      selectedDifficulty = 'medium';
    }
  }

  document.querySelectorAll('#dash-col-right .mode-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-gmode') === gameMode);
  });

  const diffBox = document.getElementById('dash-ai-diff-box');
  if (diffBox) {
    diffBox.style.display = (gameMode === 'timetrial') ? 'none' : 'flex';
  }
  if (typeof refreshTtGhostOptions === 'function') {
    refreshTtGhostOptions();
  }

  document.querySelectorAll('#dash-ai-diff-box .diff-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-diff') === selectedDifficulty);
  });

  document.querySelectorAll('#single-track-list-dt .track-opt').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-course') === selectedCourseId);
  });

  const m = course.subtracks[selectedSubtrack].medals;
  const mBronze = document.getElementById('dash-m-bronze');
  const mSilver = document.getElementById('dash-m-silver');
  const mGold = document.getElementById('dash-m-gold');
  const mAce = document.getElementById('dash-m-ace');
  if (mBronze) mBronze.innerText = formatTime(m.bronze);
  if (mSilver) mSilver.innerText = formatTime(m.silver);
  if (mGold) mGold.innerText = formatTime(m.gold);
  if (mAce) mAce.innerText = formatTime(m.ace);

  ['A', 'B', 'C', 'D'].forEach(sub => {
    const pb = localStorage.getItem(`pb_${selectedCourseId}_${sub}`);
    const el = document.getElementById(`dash-pb-${sub}`);
    if (el) el.innerText = pb ? `BEST: ${formatTime(parseFloat(pb))}` : 'BEST: --:--.-';

    const subtrackEl = document.querySelector(`#dash-subtrack-list .subtrack-opt[data-sub="${sub}"]`);
    if (subtrackEl && typeof getSubtrackStarTier === 'function') {
      const tier = getSubtrackStarTier(selectedCourseId, sub);
      applyStarTierToElement(subtrackEl, tier, false);
    }
  });
}

function refreshDashboardGp() {
  let cupData, races;
  if (selectedGpCupId === 'shuffle') {
    if (!shuffleTracksCache) shuffleTracksCache = generateRandomShuffleTracks();
    cupData = { id: 'shuffle', name: 'Random Shuffle', tier: 'ARCADE / 4 RANDOM TRACKS' };
    races = shuffleTracksCache;
  } else {
    cupData = GRAND_PRIX_CUPS.find(c => c.id === selectedGpCupId) || GRAND_PRIX_CUPS[0];
    races = cupData.races;
  }
  grandPrixState.cupId = selectedGpCupId;
  grandPrixState.cupData = cupData;
  grandPrixState.races = races;
  grandPrixState.difficulty = selectedGpDifficulty;

  const titleEl = document.getElementById('dash-gp-title');
  const subEl = document.getElementById('dash-gp-subtitle');
  const diffLabel = document.getElementById('dash-gp-diff-label');
  const tracksEl = document.getElementById('dash-gp-tracks');

  if (titleEl) titleEl.innerText = cupData.name.toUpperCase();
  if (subEl) subEl.innerText = cupData.tier;

  const diffNameMap = { easy: 'EASY', medium: 'MEDIUM', hard: 'INSANE', impossible: 'IMPOSSIBLE' };
  if (diffLabel) diffLabel.innerText = diffNameMap[selectedGpDifficulty] || 'MEDIUM';

  if (tracksEl) {
    tracksEl.innerHTML = '';
    races.forEach((r, idx) => {
      const item = document.createElement('div');
      item.className = 'track-opt';
      item.style.pointerEvents = 'none';
      item.innerHTML = `
        <div>
          <div class="track-name" style="color: var(--white);">RACE ${idx + 1}: ${r.name.toUpperCase()}</div>
          <div class="track-desc">${r.courseId.toUpperCase()} ${r.subtrack}</div>
        </div>
      `;
      tracksEl.appendChild(item);
    });
  }
}

let dashboardSetupDone = false;
function setupDashboard() {
if (dashboardSetupDone) return;
dashboardSetupDone = true;
document.querySelectorAll('.dash-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    audio.init();
    const cat = btn.getAttribute('data-cat');
    setDashboardCategory(currentDashboardCat === cat ? null : cat);
  });
});
  document.querySelectorAll('#single-track-list-dt .track-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      audio.init();
      selectedCourseId = opt.getAttribute('data-course');
      const course = COURSES[selectedCourseId];
      if (course && !course.subtracks[selectedSubtrack]) {
        selectedSubtrack = 'A';
      }
      try { localStorage.setItem('glider_last_course', selectedCourseId); } catch (e) {}
      buildCourse(selectedCourseId);
      refreshDashboardSingle();
      openDashboardRight('single');
    });
  });

  document.querySelectorAll('#dash-subtrack-list .subtrack-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      audio.init();
      selectedSubtrack = opt.getAttribute('data-sub');
      refreshDashboardSingle();
      updateMedalDisplay();
    });
  });

  document.querySelectorAll('#dash-col-right .mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      gameMode = btn.getAttribute('data-gmode');
      try { localStorage.setItem('glider_game_mode', gameMode); } catch (e) {}
      refreshDashboardSingle();
    });
  });

  document.querySelectorAll('#dash-ai-diff-box .diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      selectedDifficulty = btn.getAttribute('data-diff');
      try { localStorage.setItem('glider_difficulty', selectedDifficulty); } catch (e) {}
      refreshDashboardSingle();
    });
  });

  const btnDashLaunch = document.getElementById('btn-dash-launch');
  if (btnDashLaunch) {
    btnDashLaunch.addEventListener('click', () => {
      audio.init();
      startCountdown();
    });
  }

  const btnDashGpStart = document.getElementById('btn-dash-gp-start');
  if (btnDashGpStart) {
    btnDashGpStart.addEventListener('click', () => {
      audio.init();
      startGrandPrixCup();
    });
  }

  const btnGpShuffleDt = document.getElementById('btn-gp-shuffle-dt');
  if (btnGpShuffleDt) {
    btnGpShuffleDt.addEventListener('click', () => {
      audio.init();
      selectedGpCupId = 'shuffle';
      refreshDashboardGp();
      openDashboardRight('gp');
    });
  }

  const btnDashControls = document.getElementById('btn-dash-controls');
  if (btnDashControls) {
    btnDashControls.addEventListener('click', () => {
      audio.init();
      const colRight = document.getElementById('dash-col-right');
      const rightSettings = document.getElementById('dash-right-settings');
      const isAlreadyOpen = colRight && colRight.style.display !== 'none' && rightSettings && !rightSettings.classList.contains('hidden');
      if (isAlreadyOpen) {
        closeDashboardRight();
      } else {
        renderKeybindList();
        openDashboardRight('settings');
      }
    });
  }

  const btnDashKeybindReset = document.getElementById('btn-dash-keybind-reset');
  if (btnDashKeybindReset) {
    btnDashKeybindReset.addEventListener('click', () => {
      audio.init();
      keybinds = JSON.parse(JSON.stringify(defaultKeybinds));
      try { localStorage.setItem('glider_keybinds', JSON.stringify(keybinds)); } catch (err) {}
      audio.playRecoveryBoost();
      renderKeybindList();
    });
  }
}

const startMessages = [
  'PITCH / BANK / YAW FLIGHT SYSTEM<br>PRESS W + ctrl /cmd for free golden time trial ghost!',
  'Aphelion is sad to announce we broke our code of conduct <br>  We included a tutorial :(',
  'Did you know Aphelion has their own AI? <br>And now this 3D game?',
  'Dev Count: 1... <br>and that artist "Konekofire"',
  'Thermals go up. Sinks go down.<br>And either way you will find a way to get stuck in the sinks!',
  'Warning: Stalling may result in a boost.<br>Or a crater. Good luck!',
  'Wait what theres mouse controls? since when?!',
  'Waitttt if aphelion is coding this then who turned off the stove?!',
  'Did you know: Every thermal in this game was placed by hand?<br> yeah i came down and placed it was kinda fun',
  'What you crashed? <br> must have been the wind!',
  '8 ball isnt this game the best? <br>"[8 Ball] hmmm i was going to say no, but I am a kind ai and so i say no"',
  'Who ever made this game should get paid more <br> what? stop looking at me i dont money either!',
  'Did you know? sink wells exist in real life <br> if this game was named real life',
  'You think sink wells are bad? <br> We almost added bird stikes.. oh wait we did',
  'How much does the red glider cost? <br> uh $2 i mean 100k yeah we went a little high end',
  'The Greatest Glider To Ever Live <br> sheesh thats so long anyways i was going to say its not actually 24k gold its actually 26k gold',
  'This game runs better than a print command! <br> Share it with everyone! no one is gonna say it doesnt work',
  'Aim DOWN to build momentum <br> aim too far down and you might get turbulence',
  'Now with Controller support!',
  'belive it or not this game has playtesters!',
  'Z fighting? where? <br> no no no you dont see z fighting nuh uh',
  'V2.5.1: Added 1 Thermal',
  '©2026 Aphelion Team',
  'Bondo Reems <br> is happy to announce hes trying to get addicted to alchohol',
  'Very funny joke: I told my glider to aim down in the storm for speed. <br>It aimed down too hard and found a sink well instead of a thermal.',
  "Super Funny joke: I told my glider to ride the volcano's thermals <br> Now it's a 'lava' glider… and not in the cool way.",
  'Dont go pressing random keybinds like: <br> cmd/ctrl + W or cmd/ctrl + T or alt + shift+ D especially not that one',
  'i rate those 2 funny jokes a solid 6.25/10!',
  'Did you know: this game is just about 29k lines <br> at the moment, but it will hit 30k soon stay tuned!',
  'Hey you better NOT get that greatest glider to ever live! <br> it costs TREE(3) EACH to make and that can get expensive yk',
  'Our state of the art anti theft and anti robbery Aphelion Encoder™ <br> will not allow cheators from editing their save files!',
  'Watch out! playing this game might cause you to get <br> BUTTERFINGERS',
  'Check out Butterfingers by team Aphelion! <br> available right in your kitchen! (and on your computer)',
  "NASA said we're good to use the Moon.<br>They did NOT say we couldn't keep it.",
  'Warning: If lost on the moon <br> FLY BACK',
  'Ice spikes in glacial are inspired by: <br> Hyper Karts Blizzard Circuit!',
  'Holy cow, this project is a lot of lines.<br>At least 3 of them work. I think.',
  'I heard the craters on the Moon<br>were caused by meteors.',
  'Bet you cant get 17/16 stars in grand prix <br> guess what? i just did.',
  "Tip: The ground is not a valid flight path.",
  'Sheesh that TV always seems to be on.',
  "Due to recent events, this game will be renamed to America.",
  "Glider? An APP? (no not me) <br> yes, this game is an app, and it is free!",
  "Now FULLY supports mobile!",
  "Mu-mu-multiplayer?!?!? oh no.",
  "Did you know? The moon is actually a glider! <br> It just doesn't have a thermal to fly in.",
  "Me: writes code. <br> Copilot: 'have you tried-' <br> Me: no.",
  'buy piggy bank now and save BIG on your next purchases!',
  'I heard the hardest daily challenge <br> looks at you in the eyes with disapointment.',
  'Dont have friends? <br> play multiplayer and make some!',
  'The best glider is the one YOU have equiped! <br> except aphelion apex and greatest glider to ever live are better',
  'Shoutout to rip_n00b/ fox_but_better/ Doge_notDetected for being the only playtesters who actually did their job.<br>The rest of them just crashed into the canyon.',
  'I forgot what i was gonna say',
  'Welcome to patch 5!',
];

function getRandomStartMessage() {
  if (typeof startMessages !== 'undefined' && startMessages.length > 0) {
    return startMessages[Math.floor(Math.random() * startMessages.length)];
  }
  return 'PITCH / BANK / YAW FLIGHT SYSTEM';
}

function showScreen(screenId) {
  const isMobile = isMobileDevice() || getViewportWidth() <= 950;
  if (screenId === 'screen-start' || screenId === 'screen-start-mobile') {
    screenId = isMobile ? 'screen-start-mobile' : 'screen-start';
  }
  if (screenId === 'screen-select' || screenId === 'screen-select-mobile') {
    screenId = isMobile ? 'screen-select-mobile' : 'screen-select';
  }
  if (screenId !== 'screen-shop') {
    clearShopTvTimer();
    if (typeof isShopTvBroken !== 'undefined') isShopTvBroken = false;
  }

  const screens = ['screen-start', 'screen-select', 'screen-start-mobile', 'screen-select-mobile', 'screen-shop', 'screen-dispatch', 'screen-pause', 'screen-win', 'screen-lose', 'screen-gp-preview', 'screen-gp-interstitial', 'screen-gp-summary', 'screen-multiplayer'];
  screens.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('hidden');
      el.style.display = 'none';
    }
  });

  const dashEl = document.getElementById('desktop-dashboard');
  if (dashEl) {
    if (splashDismissed && !isMobile && screenId && ['screen-start', 'screen-select', 'screen-dispatch', 'screen-shop', 'screen-gp-preview', 'screen-multiplayer'].includes(screenId)) {
      dashEl.style.display = 'flex';
      if (screenId === 'screen-shop') {
        if (currentDashboardCat !== 'shop') setDashboardCategory('shop');
        openDashboardRight('shop');
      } else if (screenId === 'screen-gp-preview') {
        if (currentDashboardCat !== 'gp') setDashboardCategory('gp');
        openDashboardRight('gp');
      } else if (screenId === 'screen-multiplayer') {
        if (currentDashboardCat !== 'multiplayer') setDashboardCategory('multiplayer');
        openDashboardRight('multiplayer');
      } else if (screenId === 'screen-start') {
        setDashboardCategory(null);
      } else if (currentDashboardCat !== null) {
        setDashboardCategory(currentDashboardCat);
      } else {
        setDashboardCategory(null);
      }
    } else {
      dashEl.style.display = 'none';
    }
  }

  if (!splashDismissed) {
    const sToggleBtn = document.getElementById('btn-settings-toggle');
    if (sToggleBtn) sToggleBtn.style.display = 'none';
    const jbW = document.getElementById('jukebox-widget');
    if (jbW) jbW.style.display = 'none';
    if (isMobile && (screenId === 'screen-start' || screenId === 'screen-start-mobile')) {
      const mobileStartEl = document.getElementById('screen-start-mobile');
      if (mobileStartEl) {
        mobileStartEl.classList.remove('hidden');
        mobileStartEl.style.display = 'flex';
      }
    }
    return;
  }

  lastActiveScreenId = null;
  document.querySelectorAll('.mono-btn, .track-opt, .subtrack-opt, .shop-item-card, .ctrl-btn, .mode-btn, .diff-btn, .invert-btn').forEach(el => {
    el.style.borderColor = '';
    el.style.boxShadow = '';
  });

  const settingsBtn = document.getElementById('btn-settings-toggle');
  const jbWidget = document.getElementById('jukebox-widget');
  if (settingsBtn) {
    settingsBtn.style.display = screenId ? 'flex' : 'none';
    settingsBtn.style.top = isMobile ? '14px' : '18px';
    settingsBtn.style.right = isMobile ? '14px' : '18px';
    settingsBtn.style.bottom = 'auto';
    if (!isMobile) {
      const hasBigSettingsBtn = dashEl && dashEl.style.display === 'flex';
      if (hasBigSettingsBtn) {
        settingsBtn.style.display = 'none';
      }
    }
  }
  if (jbWidget) {
    jbWidget.style.display = screenId ? 'flex' : 'none';
  }

  if (screenId) {
    const targetEl = document.getElementById(screenId);
    if (targetEl) {
      targetEl.classList.remove('hidden');
      targetEl.style.display = (screenId === 'screen-start-mobile') ? 'flex' : '';
    }
    document.getElementById('hud-overlay').style.display = 'none';
    const mobileWrap = document.getElementById('mobile-controls-wrap');
    if (mobileWrap && !isRepositionMode) mobileWrap.style.display = 'none';
    const mobileSpd = document.getElementById('mobile-speedometer');
    if (mobileSpd) mobileSpd.style.display = 'none';

    if (screenId === 'screen-shop') {
      if (typeof isShopTvBroken === 'undefined' || !isShopTvBroken) {
        playMenuTheme('shop');
      } else {
        stopMenuTheme(true);
      }
    } else if (screenId === 'screen-pause') {
      playMenuTheme('pause');
    } else if (screenId === 'screen-win') {
      const isFifth = (gameMode === 'race' && player.rank >= 5);
      if (typeof playResultsTheme === 'function') playResultsTheme(isFifth);
    } else if (screenId === 'screen-lose') {
      if (typeof playResultsTheme === 'function') playResultsTheme(true);
    } else if (screenId === 'screen-gp-interstitial') {
      if (typeof playResultsTheme === 'function') playResultsTheme(!!window._lastGpInterIs5th);
    } else if (screenId === 'screen-gp-summary') {
      if (typeof playResultsTheme === 'function') playResultsTheme(!!window._lastGpSummaryIs5th);
    } else {
      playMenuTheme('menu');
    }

    if (screenId === 'screen-start' || screenId === 'screen-start-mobile') {
      const randomIndex = Math.floor(Math.random() * startMessages.length);
      const instrEl = document.querySelector('#screen-start .instructions');
      const instrElMobile = document.querySelector('#screen-start-mobile .instructions');
      const instrElDash = document.querySelector('.dash-instructions');

      if (instrEl) instrEl.innerHTML = startMessages[randomIndex];
      if (instrElMobile) instrElMobile.innerHTML = startMessages[randomIndex];
      if (instrElDash) instrElDash.innerHTML = startMessages[randomIndex];
    }
} else {
    document.getElementById('hud-overlay').style.display = 'block';
    stopMenuTheme();
    const hwDecor = document.getElementById('halloween-decor-wrap');
    if (hwDecor) hwDecor.style.display = 'none';
    const hwBanner = document.getElementById('happy-halloween-banner');
    if (hwBanner) {
      hwBanner.style.display = 'none';
      hwBanner.classList.remove('visible');
    }
    const mobileWrap = document.getElementById('mobile-controls-wrap');
    if (mobileWrap) {
      const showMobileWrap = isMobile || window.matchMedia('(pointer: coarse)').matches;
      mobileWrap.style.display = showMobileWrap ? 'block' : 'none';
    }
    const mobileSpd = document.getElementById('mobile-speedometer');
    if (mobileSpd) mobileSpd.style.display = isMobileDevice() ? 'flex' : 'none';
    if (isMobileDevice()) {
      applyMobileButtonPositions();
      updateJoystickVisibility();
    }
  }

  try {
    updateHalloweenThemeVisibility();
  } catch (e) {
    console.warn('[showScreen] theme update failed (non-fatal):', e);
  }

  try {
    refreshCourseCards();
  } catch (e) {}

  if (typeof renderShop === 'function') {
    renderShop();
  }

  if (screenId !== 'screen-gp-summary') {
    const ov = document.getElementById('gp-finale-overlay');
    if (ov) ov.style.display = 'none';
  }
  if (typeof updateHudTheme === 'function') {
    updateHudTheme();
  }

  updateProfileCardVisibility();
  if (typeof updateMenuNotifications === 'function') {
    updateMenuNotifications();
  }
  if (typeof updateMpTrapezoid === 'function') {
    updateMpTrapezoid();
  }
}

function updateHudTheme() {
  const curTheme = localStorage.getItem('glider_hud_theme') || 'default';
  const isTheme2 = (curTheme === 'theme2');
  const hudStatsBar = document.querySelector('.hud-stats');
  const mmContainer = document.getElementById('minimap-container');
  const wBadge = document.getElementById('weather-badge');

  if (hudStatsBar) {
    hudStatsBar.classList.toggle('theme-2', isTheme2 && !(HALLOWEEN_EVENT_ACTIVE || isHalloweenBossDuel));
  }
  if (mmContainer) {
    mmContainer.classList.toggle('theme-2', isTheme2 && !(HALLOWEEN_EVENT_ACTIVE || isHalloweenBossDuel));
  }
  if (wBadge) {
    wBadge.classList.toggle('theme-2', isTheme2);
  }
}

function refreshCourseCards() {
  document.querySelectorAll('#single-track-list .track-opt[data-course], #single-track-list-dt .track-opt[data-course], #screen-select-mobile .track-opt[data-course]').forEach(card => {
    const courseId = card.getAttribute('data-course');
    card.classList.toggle('active', courseId === selectedCourseId);
    if (typeof getCourseStarTier === 'function') {
      const tier = getCourseStarTier(courseId);
      applyStarTierToElement(card, tier, true);
    }
  });
}

function updateHUD() {
  if (gameState !== 'RACING') return;
  const course = COURSES[selectedCourseId];
  const activeSubtrack = course.subtracks[selectedSubtrack];

  const oldSpdEl = document.getElementById('hud-spd');
  if (oldSpdEl) oldSpdEl.innerText = Math.round(player.speed);
  document.getElementById('hud-alt').innerText = Math.round(player.pos.y * 3.2);
  document.getElementById('hud-gate').innerText = `${player.nextGateIdx}/${activeSubtrack.waypoints.length - 1}`;
  document.getElementById('hud-time').innerText = formatTime(raceElapsedTime);

  const mobileSpdVal = document.getElementById('mobile-speed-val');
  if (mobileSpdVal) {
    const spd = Math.round(player.speed || 0);
    mobileSpdVal.innerText = String(spd).padStart(3, '0');
    if (spd < 24) {
      mobileSpdVal.style.color = 'var(--red)';
    } else if (spd > 130) {
      mobileSpdVal.style.color = 'var(--gold)';
    } else {
      mobileSpdVal.style.color = '#ffffff';
    }
  }

  const mobileDeltaEl = document.getElementById('mobile-speed-delta');
  if (mobileDeltaEl && !ghostDeltaTimeout) {
    mobileDeltaEl.style.display = 'none';
  }

  const posLabel = document.getElementById('hud-pos-label');
  const posVal = document.getElementById('hud-pos');
  const deltaElem = document.getElementById('hud-delta');

if (typeof multiplayerActive !== 'undefined' && multiplayerActive && mpRaceInProgress) {
    if (typeof updateServerPlayersButton === 'function') updateServerPlayersButton();
    if ((typeof mpIsSpectating !== 'undefined' && mpIsSpectating) || (typeof mpIsDedicatedServer !== 'undefined' && mpIsDedicatedServer)) {
      posLabel.innerText = 'MODE';
      posVal.innerText = 'SPECTATING';
      if (deltaElem) deltaElem.innerText = '';
      return;
    }
    const totalRacers = Object.values(mpPlayers).filter(p => !p.isDedicatedServer && p.slot >= 0 && !p.isSpectator).length || 5;
    posLabel.innerText = 'POS';
    posVal.innerText = `${player.rank}/${totalRacers}`;
    if (deltaElem) deltaElem.innerText = '';
    return;
  }

  if (gameMode === 'race') {
    posLabel.innerText = 'POS';
    posVal.innerText = `${player.rank}/${(isKrampusBossDuel || isHalloweenBossDuel) ? 2 : 5}`;

    const liveBoard = document.getElementById('live-race-leaderboard');
    if (liveBoard) liveBoard.style.display = 'none';

    if (aiGliders.length > 0) {
      const playerProgress = getTrackProgress(player.pos, player.nextGateIdx, 0);
      let targetAI = null;
      if (player.rank === 1) {
        let maxAiProg = -Infinity;
        aiGliders.forEach(ai => {
          if (ai.progress > maxAiProg) {
            maxAiProg = ai.progress;
            targetAI = ai;
          }
        });
      } else {
        let minAheadDist = Infinity;
        aiGliders.forEach(ai => {
          if (ai.progress > playerProgress) {
            const diff = ai.progress - playerProgress;
            if (diff < minAheadDist) {
              minAheadDist = diff;
              targetAI = ai;
            }
          }
        });
        if (!targetAI) targetAI = aiGliders[0];
      }

      if (!targetAI) targetAI = aiGliders[0];

      const progressDiff = playerProgress - targetAI.progress;
      const deltaSeconds = progressDiff / Math.max(player.speed * 2.2, 45);

      if (deltaElem) {
        if (deltaSeconds >= 0) {
          deltaElem.style.color = 'var(--cyan)';
          deltaElem.innerText = `(+${deltaSeconds.toFixed(1)}s)`;
        } else {
          deltaElem.style.color = 'var(--red)';
          deltaElem.innerText = `(${deltaSeconds.toFixed(1)}s)`;
        }
      }
    }
    } else {
    posLabel.innerText = 'MODE';
    posVal.innerText = 'TT';
    if (deltaElem) deltaElem.innerText = '';
  }
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 10);
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${ms}`;
}

const creditsAudio = new Audio('assets/audio/creditsgliderscreen.mp3');
creditsAudio.preload = 'none';

const CREDITS_TRACK_SEQUENCE = [
  {
    courseId: 'canyon',
    name: 'MOUNTAIN CANYONS',
    align: 'center',
    camStart: [0, 480, 150],
    camEnd: [250, 410, -2200],
    lookAt: [600, 360, -3200]
  },
  {
    courseId: 'islands',
    name: 'SKY ISLANDS & RUINS',
    align: 'center',
    camStart: [800, 720, -1200],
    camEnd: [300, 580, -3800],
    lookAt: [300, 450, -5200]
  },
  {
    courseId: 'coastal',
    name: 'STORMY COASTAL CLIFFS',
    align: 'center',
    camStart: [-1400, 540, -1600],
    camEnd: [-800, 440, -4200],
    lookAt: [0, 200, -6500]
  },
  {
    courseId: 'volcano',
    name: 'VOLCANIC ISLAND',
    align: 'right', // To the right side, highlighting the central caldera & eruption
    camStart: [0, 1180, -2800],
    camEnd: [150, 960, -4800],
    lookAt: [0, 882, -5500]
  },
  {
    courseId: 'glacial',
    name: 'GLACIAL PEAKS',
    align: 'left', // To the left side, keeping diamond ice arches clearly visible
    camStart: [350, 560, -1200],
    camEnd: [120, 400, -3800],
    lookAt: [0, 180, -5200]
  },
  {
    courseId: 'moon',
    name: 'THE MOON & DEEP SPACE',
    align: 'left', // Left side, leaving Earthrise and the Tesla Roadster open on the right
    camStart: [400, 620, -1100],
    camEnd: [800, 760, -3200],
    lookAt: [1000, 3400, -19500]
  }
];

let creditsActive = false;
let canSkipCredits = false;
let creditsUnlockMode = null; // null | 'greatest_glider' | 'aphelion_apex'
let creditsOnFinishCallback = null;
let creditsTimer = 0;
let creditsTotalDuration = 62; // 62 second default
let creditsCurrentStageIdx = -1;
let greatestGliderSplashActive = false;
let aphelionApexCinematicActive = false;

const _camStartVec = new THREE.Vector3();
const _camEndVec = new THREE.Vector3();
const _camLookAtVec = new THREE.Vector3();

function startCredits(options = {}) {
  const unlockType = options.unlockType || (options.isGreatestGliderUnlock ? 'greatest_glider' : null);
  const hasSeenCredits = (localStorage.getItem('glider_credits_seen') === 'true');

  creditsActive = true;
  creditsUnlockMode = unlockType;
  creditsOnFinishCallback = options.onFinish || null;
  canSkipCredits = !(unlockType && !hasSeenCredits);

  gameState = 'CREDITS';
  creditsTimer = 0;
  creditsCurrentStageIdx = -1;

  audio.init();
  stopMenuTheme(true);
  audio.stopAllAudio();

  if (paragliderWingGroup) paragliderWingGroup.visible = false;
  document.getElementById('hud-overlay').style.display = 'none';

  // Hide any open menus
  const screens = ['screen-start', 'screen-select', 'screen-shop', 'screen-dispatch', 'screen-pause', 'screen-win', 'screen-lose', 'screen-gp-preview', 'screen-gp-interstitial', 'screen-gp-summary'];
  screens.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  const settingsBtn = document.getElementById('btn-settings-toggle');
  const jbWidget = document.getElementById('jukebox-widget');
  if (settingsBtn) settingsBtn.style.display = 'none';
  if (jbWidget) jbWidget.style.display = 'none';

  const creditsScreen = document.getElementById('screen-credits');
  const dimOverlay = document.getElementById('credits-dim-overlay');
  const scrollContent = document.getElementById('credits-scroll-content');
  const scrollWrap = document.getElementById('credits-scroll-wrap');

  if (creditsScreen) creditsScreen.style.display = 'block';
  if (dimOverlay) dimOverlay.style.opacity = '1.0';

  if (scrollWrap) {
    scrollWrap.className = 'align-center';
  }

  if (scrollContent) {
    scrollContent.style.transform = `translateY(${getViewportHeight() * 0.40}px)`;
  }

  creditsAudio.currentTime = 0;
  creditsAudio.volume = 1.0;
  creditsAudio.play().catch(() => {});

  creditsAudio.onloadedmetadata = () => {
    if (creditsAudio.duration && !isNaN(creditsAudio.duration) && creditsAudio.duration > 10) {
      creditsTotalDuration = creditsAudio.duration;
    }
  };

  const creditsHw = document.getElementById('credits-halloween-final');
  if (creditsHw) {
    creditsHw.style.display = HALLOWEEN_EVENT_ACTIVE ? 'block' : 'none';
  }

  loadCreditsStage(0);
}

function loadCreditsStage(stageIdx) {
  if (stageIdx === creditsCurrentStageIdx) return;
  creditsCurrentStageIdx = stageIdx;

  const stage = CREDITS_TRACK_SEQUENCE[stageIdx];
  if (!stage) return;

  selectedSubtrack = 'A';
  selectedCourseId = stage.courseId;
  buildCourse(selectedCourseId);

  if (paragliderWingGroup) paragliderWingGroup.visible = false;
  if (gateMeshes) gateMeshes.forEach(g => { g.group.visible = false; });

  _camStartVec.set(...stage.camStart);
  _camEndVec.set(...stage.camEnd);
  _camLookAtVec.set(...stage.lookAt);

  camera.position.copy(_camStartVec);
  camera.lookAt(_camLookAtVec);

  const stepEl = document.getElementById('credits-track-step');
  const titleEl = document.getElementById('credits-track-title');
  if (stepEl) stepEl.innerText = `0${stageIdx + 1} / 06`;
  if (titleEl) titleEl.innerText = stage.name;

  // Shift text position smoothly (center, left, or right)
  const scrollWrap = document.getElementById('credits-scroll-wrap');
  if (scrollWrap) {
    scrollWrap.classList.remove('align-center', 'align-left', 'align-right');
    scrollWrap.classList.add('align-' + (stage.align || 'center'));
  }
}

function updateCredits(dt) {
  if (!creditsActive) return;

  if (creditsAudio.duration && !isNaN(creditsAudio.duration) && creditsAudio.duration > 10) {
    creditsTotalDuration = creditsAudio.duration;
  }

  if (!creditsAudio.paused && creditsAudio.currentTime > 0) {
    creditsTimer = creditsAudio.currentTime;
  } else {
    creditsTimer += dt;
  }

  const progress = Math.min(1.0, creditsTimer / creditsTotalDuration);

  const dimOverlay = document.getElementById('credits-dim-overlay');
  if (dimOverlay) {
    if (creditsTimer < 3.2) {
      dimOverlay.style.opacity = '1.0';
    } else if (creditsTimer < 5.8) {
      const t = (creditsTimer - 3.2) / 2.6;
      dimOverlay.style.opacity = String(THREE.MathUtils.lerp(1.0, 0.25, t));
    } else if (progress > 0.90) {
      const t = (progress - 0.90) / 0.10;
      dimOverlay.style.opacity = String(THREE.MathUtils.lerp(0.25, 1.0, t));
    } else {
      dimOverlay.style.opacity = '0.25';
    }
  }

  const stageDuration = creditsTotalDuration / CREDITS_TRACK_SEQUENCE.length;
  const stageIdx = Math.min(CREDITS_TRACK_SEQUENCE.length - 1, Math.floor(creditsTimer / stageDuration));
  if (stageIdx !== creditsCurrentStageIdx) {
    loadCreditsStage(stageIdx);
  }

  const stage = CREDITS_TRACK_SEQUENCE[stageIdx];
  if (stage) {
    const stageProgress = (creditsTimer % stageDuration) / stageDuration;
    camera.position.lerpVectors(_camStartVec, _camEndVec, stageProgress);
    camera.lookAt(_camLookAtVec);
  }

  if (volcanoEruptionSystem) updateVolcanoEruption(dt);
  if (lighthouseBeams && lighthouseBeams.length > 0) {
    lighthouseBeams.forEach(b => { b.rotation.y += 0.8 * dt; });
  }

  const scrollContent = document.getElementById('credits-scroll-content');
  if (scrollContent) {
    const vh = getViewportHeight();
    const startY = vh * 0.40;
    const totalScrollHeight = scrollContent.scrollHeight + vh + 120;
    const currentY = startY - (progress * totalScrollHeight);
    scrollContent.style.transform = `translateY(${currentY}px)`;
  }

  if (progress >= 1.0 || creditsAudio.ended) {
    finishCreditsSequence();
  }
}

function finishCreditsSequence() {
  if (!creditsActive) return;
  creditsActive = false;

  creditsAudio.pause();
  creditsAudio.currentTime = 0;

  const dimOverlay = document.getElementById('credits-dim-overlay');
  if (dimOverlay) dimOverlay.style.opacity = '1.0';

  try {
    localStorage.setItem('glider_credits_seen', 'true');
  } catch (e) {}

  const unlockMode = creditsUnlockMode;
  const finishCb = creditsOnFinishCallback;
  creditsUnlockMode = null;
  creditsOnFinishCallback = null;

  if (unlockMode === 'greatest_glider') {
    setTimeout(() => {
      const creditsScreen = document.getElementById('screen-credits');
      if (creditsScreen) creditsScreen.style.display = 'none';
      triggerGreatestGliderCinematic(() => {
        if (finishCb) finishCb();
        else exitCreditsToMenu();
      });
    }, 700);
  } else if (unlockMode === 'aphelion_apex') {
    setTimeout(() => {
      const creditsScreen = document.getElementById('screen-credits');
      if (creditsScreen) creditsScreen.style.display = 'none';
      triggerAphelionApexCinematic(() => {
        if (finishCb) finishCb();
        else exitCreditsToMenu();
      });
    }, 700);
  } else {
    setTimeout(() => {
      const creditsScreen = document.getElementById('screen-credits');
      if (creditsScreen) creditsScreen.style.display = 'none';
      if (finishCb) finishCb();
      else exitCreditsToMenu();
    }, 900);
  }
}

const aphelionApexPreload = new Image();
aphelionApexPreload.src = 'assets/img/aphelionapex.png';

function triggerAphelionApexCinematic(onFinish) {
  const overlay = document.getElementById('aphelion-apex-cinematic');
  const img = document.getElementById('aphelion-apex-cinematic-img');
  if (!overlay || !img) {
    if (onFinish) onFinish();
    return;
  }

  aphelionApexCinematicActive = true;
  let finished = false;

  overlay.style.transition = 'opacity 1.2s ease-in-out';
  overlay.style.opacity = '0';
  overlay.style.display = 'flex';
  overlay.style.pointerEvents = 'none';
  img.classList.remove('show');

  void overlay.offsetWidth;

  overlay.style.opacity = '1';

  function startFadeOut() {
    if (finished) return;
    finished = true;
    overlay.style.transition = 'opacity 1.4s ease-in-out';
    overlay.style.opacity = '0';

    setTimeout(() => {
      overlay.style.display = 'none';
      img.classList.remove('show');
      aphelionApexCinematicActive = false;
      if (onFinish) onFinish();
    }, 1450);
  }

  setTimeout(() => {
    if (finished) return;
    img.classList.add('show');
    audio.playFinishFanfare();

    setTimeout(() => {
      startFadeOut();
    }, 2800);
  }, 1200);
}

function triggerGreatestGliderCinematic(onFinish) {
  const overlay = document.getElementById('greatest-glider-splash');
  const img = document.getElementById('greatest-glider-img');
  if (!overlay || !img) {
    if (onFinish) onFinish();
    return;
  }

  greatestGliderSplashActive = true;
  let finished = false;

  overlay.style.transition = 'opacity 1.2s ease-in-out';
  overlay.style.opacity = '0';
  overlay.style.display = 'flex';
  overlay.style.pointerEvents = 'none';
  img.classList.remove('show');

  void overlay.offsetWidth;

  overlay.style.opacity = '1';

  function startFadeOut() {
    if (finished) return;
    finished = true;
    overlay.style.transition = 'opacity 1.4s ease-in-out';
    overlay.style.opacity = '0';

    setTimeout(() => {
      overlay.style.display = 'none';
      img.classList.remove('show');
      greatestGliderSplashActive = false;
      if (onFinish) onFinish();
    }, 1450);
  }

  setTimeout(() => {
    if (finished) return;
    img.classList.add('show');
    audio.playFinishFanfare();

    setTimeout(() => {
      startFadeOut();
    }, 2800);
  }, 1200);
}

function exitCreditsToMenu() {
  creditsActive = false;
  greatestGliderSplashActive = false;
  aphelionApexCinematicActive = false;
  gameState = 'START';

  creditsAudio.pause();
  creditsAudio.currentTime = 0;

  const creditsScreen = document.getElementById('screen-credits');
  if (creditsScreen) creditsScreen.style.display = 'none';

  const splash = document.getElementById('greatest-glider-splash');
  if (splash) splash.style.display = 'none';

  const apexOverlay = document.getElementById('aphelion-apex-cinematic');
  if (apexOverlay) apexOverlay.style.display = 'none';

  if (paragliderWingGroup) paragliderWingGroup.visible = true;

  selectedCourseId = localStorage.getItem('glider_last_course') || 'canyon';
  selectedSubtrack = 'A';
  buildCourse(selectedCourseId);
  showScreen('screen-start');
  playMenuTheme('menu');
}

let lastTime = performance.now();

function updateRestartHold(dt) {
  if (!keys['KeyR']) restartNeedsRelease = false;

  if ((gameState === 'RACING' || gameState === 'RUNUP') && !devFreeCam) {
    if (keys['KeyR'] && !restartNeedsRelease) {
      if (typeof multiplayerActive !== 'undefined' && multiplayerActive && typeof mpRaceInProgress !== 'undefined' && mpRaceInProgress) {
        restartHoldTimer = 0;
        restartPromptOpacity = 0;
        return;
      }
      restartHoldTimer += dt;
      restartPromptOpacity = Math.min(1.0, restartPromptOpacity + dt * 6.0);
      if (restartHoldTimer >= 2.0) {
        restartHoldTimer = 0;
        restartPromptOpacity = 0;
        restartNeedsRelease = true; 
        audio.playBeep(880, 'sine', 0.2);
        if (tutorialActive && typeof graduateTutorial === 'function') {
  if (tutorialBeat >= 5) {
    graduateTutorial();
  }
  restartHoldTimer = 0;
  restartPromptOpacity = 0;
  restartNeedsRelease = true;
  return;
}
        if (grandPrixState.active) startGrandPrixCup(); 
        else startCountdown();
        return;
      }
    } else {
      restartHoldTimer = 0;
      restartPromptOpacity = Math.max(0, restartPromptOpacity - dt * 4.0);
    }
  } else {
    restartHoldTimer = 0;
    restartPromptOpacity = Math.max(0, restartPromptOpacity - dt * 6.0);
  }
}

function animate() {
  requestAnimationFrame(animate);

  if (document.hidden) return;

  if (typeof updateMpTrapezoid === 'function' && typeof multiplayerActive !== 'undefined' && multiplayerActive) {
    if (!window._lastTrapUpdate || performance.now() - window._lastTrapUpdate > 300) {
      updateMpTrapezoid();
      window._lastTrapUpdate = performance.now();
    }
  }

  document.body.classList.toggle('in-flight',
    gameState === 'RUNUP' || gameState === 'RACING' ||
    gameState === 'FINISHING' || gameState === 'CREDITS' ||
    gameState === 'GHOST_FLEET_CINEMATIC' || gameState === 'KRAMPUS_CINEMATIC' ||
    gameState === 'MP_CINEMATIC' || gameState === 'MP_LOADING' || gameState === 'GP_FINALE' ||
    gameState === 'GP_HIGHLIGHTS');

  const now = performance.now();
  let dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (devBulletTime && !devTimeFrozen && gameState === 'RACING') {
    dt *= 0.15;
  }

  if (gameState !== lastMobileCtrlGameState) {
    lastMobileCtrlGameState = gameState;
    if (isMobileDevice()) updateJoystickVisibility();
  }

  handleGamepadUI(dt);
  updateBackGifFrame();
  updateTvStaticTexture();
  updateTryHardTexture();
  updateMatrixTexture();
  updateT9Glow();
  if (typeof updateWaterRippleDroneTexture === 'function') {
    updateWaterRippleDroneTexture(dt);
  }
  updateRestartHold(dt);

  if (devFadeInTimer > 0) {
    devFadeInTimer = Math.max(0, devFadeInTimer - dt);
  }

  if (getEquippedSkinId() === 'aphelion_apex' && paragliderWingGroup && paragliderWingGroup.children[0]) {
    const mesh = paragliderWingGroup.children[0];
    if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
      mesh.material.emissiveIntensity = 0.50 + Math.sin(now * 0.0035) * 0.22;
    }
  }

  if (gameState === 'GHOST_FLEET_CINEMATIC') {
    updateGhostFleetCinematic(dt);
  } else if (gameState === 'KRAMPUS_CINEMATIC') {
    updateKrampusCinematic(dt);
  } else if (gameState === 'MP_CINEMATIC') {
    if (typeof updateMultiplayerCinematic === 'function') updateMultiplayerCinematic(dt);
  } else if (gameState === 'MP_LOADING') {
    if (volcanoEruptionSystem) updateVolcanoEruption(dt);
  } else if (gameState === 'GP_FINALE') {
    updateGrandPrixFinale(dt);
    updateFlight(dt);
  } else if (gameState === 'GP_HIGHLIGHTS') {
    updateGrandPrixHighlights(dt);
  } else if (gameState === 'CREDITS') {
    updateCredits(dt);
  } else if (gameState === 'RUNUP') {
    updateRunup(dt);
  } else if (gameState === 'RACING' || gameState === 'FINISHING') {
    updateFlight(dt);
  } else if (gameState === 'START' || gameState === 'SELECT' || gameState === 'DISPATCH') {
    const course = COURSES[selectedCourseId];
    const cPos = course ? course.cliffPos : { x: 0, y: 420, z: 0 };
    menuCamCenter.lerp(cPos, Math.min(1.0, 5.0 * dt));
    const t = now * 0.00015;
    camera.position.set(menuCamCenter.x + Math.sin(t) * 800, menuCamCenter.y + 80, menuCamCenter.z + Math.cos(t) * 800);
    camera.lookAt(menuCamCenter.x, menuCamCenter.y - 170, menuCamCenter.z);
    if (volcanoEruptionSystem) {
      updateVolcanoEruption(dt);
    }
  }

  const gpSummaryScreen = document.getElementById('screen-gp-summary');
  if (gpSummaryScreen && !gpSummaryScreen.classList.contains('hidden') && gpTrophyScene) {
    if (gpConfettiSystem && gpConfettiVels.length > 0) {
      const pos = gpConfettiSystem.geometry.attributes.position.array;
      const tSec = now * 0.001;
      for (let i = 0; i < gpConfettiVels.length; i++) {
        const vel = gpConfettiVels[i];
        pos[i * 3 + 1] -= vel.speedY * dt;
        pos[i * 3] += Math.sin(tSec * vel.wobbleSpeed + vel.wobblePhase) * 0.02 + vel.driftX * dt;
        if (pos[i * 3 + 1] < -4.0) {
          pos[i * 3 + 1] = 4.8;
          pos[i * 3] = (Math.random() - 0.5) * 8.5;
        }
      }
      gpConfettiSystem.geometry.attributes.position.needsUpdate = true;
    }
    if (gpTrophyRenderer && gpTrophyCamera) {
      gpTrophyRenderer.render(gpTrophyScene, gpTrophyCamera);
    }
  }

  const shopScreen = document.getElementById('screen-shop');
  const isDashShop = (!isMobileDevice() && currentDashboardCat === 'shop' && (document.getElementById('desktop-dashboard')?.style.display !== 'none'));
  if ((shopScreen && !shopScreen.classList.contains('hidden')) || isDashShop) {
    if (shopGliderGroup && shopGliderGroup.visible) {
      shopGliderGroup.rotation.y += 0.016;
      if (shopGliderGroup.is2DGlider) {
        update2DDroneMesh(shopGliderGroup, shopCamera);
      }
    }
    if (shopDroneGroup && shopDroneGroup.visible) {
      shopDroneGroup.rotation.y += 0.016;
      if (shopDroneGroup.is2DDrone) {
        update2DDroneMesh(shopDroneGroup, shopCamera);
      }
    }
    if (shopRenderer) {
      shopRenderer.render(shopScene, shopCamera);
    }
  }

if (lighthouseBeams.length > 0) {
    lighthouseBeams.forEach(b => { b.rotation.y += 0.8 * dt; });
  }

  if (graphicsQuality === 'high' && waterRippleTexture) {
    const tw = now * 0.001;
    waterFoamTime.value = tw;
    waterRippleTexture.offset.x += (0.028 + Math.sin(tw * 0.35) * 0.012) * dt;
    waterRippleTexture.offset.y += (0.019 + Math.cos(tw * 0.27) * 0.010) * dt;
  }

  if (getEquippedSkinId() === 'glider_16bit') {
    for (let i = 0; i < gateMeshes.length; i++) {
      const g = gateMeshes[i];
      if (g.sprite && g.sprite.visible) {
        g.sprite.quaternion.copy(g.group.quaternion).invert().multiply(camera.quaternion);
      }
    }
  }

renderer.render(scene, camera);
  
  if (!window.lastHudDrawTime) window.lastHudDrawTime = 0;
  if (now - window.lastHudDrawTime > 33.3) { // ~30 FPS
    drawHudCanvas();
    window.lastHudDrawTime = now;
  }
}
let splashGhostGroup = null;

function buildSplashGhostMesh() {
  if (splashGhostGroup && camera) {
    camera.remove(splashGhostGroup);
    splashGhostGroup = null;
  }
  if (!camera || isMobileDevice() || getViewportWidth() <= 950) return;

  splashGhostGroup = new THREE.Group();
  const ghostSkinId = getEquippedGhostSkinId();

  if (ghostSkinId === 'ghost_16bit') {
    const quadGeom = new THREE.PlaneGeometry(38, 20.27);
    const quadMat = new THREE.MeshBasicMaterial({
      map: spriteTextures.back,
      transparent: true,
      alphaTest: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const quadMesh = new THREE.Mesh(quadGeom, quadMat);
    quadMesh.name = 'spriteDroneQuad';
    splashGhostGroup.add(quadMesh);
  } else if (ghostSkinId === 'ghost_gold') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildGoldDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_krampus') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildKrampusDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_clockwork') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildClockworkDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_apex_warden') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildApexWardenDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_404') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildMatrixDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_scrapheap') {
    buildScrapheapDrone(splashGhostGroup);
  } else if (ghostSkinId === 'ghost_t9') {
    buildT9Drone(splashGhostGroup);
  } else if (ghostSkinId === 'ghost_paper_airplane') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildPaperAirplane(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_ace_circuit') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildAceCircuitDrone(splashGhostGroup, mat);
  } else if (ghostSkinId === 'ghost_piggy_bank') {
    const mat = createGhostSkinMaterial(ghostSkinId);
    buildPiggyBankDrone(splashGhostGroup, mat);
  } else {
    const mat = createGhostSkinMaterial(ghostSkinId);
    const bodyGeom = new THREE.ConeGeometry(5, 24, 4);
    bodyGeom.rotateX(-Math.PI / 2);
    const body = new THREE.Mesh(bodyGeom, mat);
    splashGhostGroup.add(body);

    const wingGeom = new THREE.BoxGeometry(42, 0.4, 6);
    const wing = new THREE.Mesh(wingGeom, mat);
    wing.position.set(0, 0, 3);
    splashGhostGroup.add(wing);
  }

splashGhostGroup.position.set(-6.2, 0.45, -10.5);
splashGhostGroup.rotation.set(-1.08, Math.PI + 0.35, -0.25);
splashGhostGroup.scale.set(0.45, 0.45, 0.45);

  camera.add(splashGhostGroup);
}

function initSplashIntro() {
  const splash = document.getElementById('splash-intro');
  const logo = document.getElementById('splash-logo');
  const titleLogo = document.getElementById('splash-main-title');
  const prompt = document.getElementById('splash-prompt');
  if (!splash || !logo) return;

  const sToggleBtn = document.getElementById('btn-settings-toggle');
  if (sToggleBtn) sToggleBtn.style.display = 'none';

  buildSplashGhostMesh();

  const savedDisc = localStorage.getItem('glider_soundtrack_disc') || 'default';
  if (savedDisc === 'g64') {
    bgStartup.src = 'assets/audio/intro64.mp3';
  } else {
    bgStartup.src = 'assets/audio/startup.mp3';
  }

  bgStartup.play().catch(() => {

    const onFirstTouch = () => {
      if (!dismissed) bgStartup.play().catch(() => {});
      window.removeEventListener('pointerdown', onFirstTouch);
    };
    window.addEventListener('pointerdown', onFirstTouch);
  });

  let dismissed = false;

  function dismissSplash() {
    if (dismissed) return;
    dismissed = true;

    // Primes the audio
    audio.init();


    bgStartup.pause();
    bgStartup.currentTime = 0;

const is64 = (localStorage.getItem('glider_soundtrack_disc') === 'g64');
    const sfxList = (is64 && typeof INTERACT_SFX_64 !== 'undefined') ? INTERACT_SFX_64 : INTERACT_SFX;
    const randomSound = sfxList[Math.floor(Math.random() * sfxList.length)];
    const sfx = new Audio(randomSound);
    sfx.volume = sfxVolume;
    sfx.play().catch(() => {});

    prompt.style.opacity = '0';
    logo.classList.add('fly-out');
    if (titleLogo) titleLogo.classList.add('fly-out');
    splash.style.pointerEvents = 'none';

    if (splashGhostGroup) {
      let exitT = 0;
      const glideOut = () => {
        exitT += 0.06;
        if (splashGhostGroup) {
          splashGhostGroup.position.x -= exitT * 12.0;
          splashGhostGroup.position.y += exitT * 4.0;
        }
        if (exitT < 1.0) {
          requestAnimationFrame(glideOut);
        } else if (splashGhostGroup) {
          camera.remove(splashGhostGroup);
          splashGhostGroup = null;
        }
      };
      glideOut();
    }

    setTimeout(() => {
      splash.style.opacity = '0';
    }, 280);

setTimeout(() => {
  splash.style.display = 'none';
  splashDismissed = true;

  if (typeof setupDashboard === 'function') setupDashboard();

  const jbWidget = document.getElementById('jukebox-widget');

  if (typeof checkTutorialTrigger === 'function' && checkTutorialTrigger()) {
    if (jbWidget) jbWidget.style.display = 'none';
  } else {
    if (jbWidget) jbWidget.style.display = 'flex';
    playMenuTheme();
    showScreen('screen-start');
  }
}, 600);

    window.removeEventListener('keydown', dismissSplash);
    splash.removeEventListener('click', dismissSplash);
  }

  window.addEventListener('keydown', dismissSplash);
  splash.addEventListener('click', dismissSplash);
}
window.onload = () => {
  init();
  buildCourse(selectedCourseId);
  initSplashIntro();
};