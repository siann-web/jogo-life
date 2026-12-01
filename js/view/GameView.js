class GameView {
  static MAP_PHASE_NAMES = ['Binário', 'Fluxograma', 'Guerra das Torres', 'Portas Lógicas', 'Loops', 'Variáveis', 'Boss'];

  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.uiPanel = document.getElementById('ui-panel');
    this.hudPhase = document.getElementById('hud-phase');
    this.hudEnergy = document.getElementById('hud-energy');
  }

  render(model, handlers) {
    this.hudPhase.textContent = model.currentPhase === GameModel.EARTH_PHASE
      ? 'TERRA'
      : `FASE ${model.currentPhase}/8`;
    this.hudEnergy.textContent = `ENERGIA: ${model.battery}%`;
    this.drawCanvas(model);
    this.renderPanel(model, handlers);
  }

  updateTowerTimer(seconds) {
    const timer = document.getElementById('tower-timer');
    if (timer) timer.textContent = `${seconds} s`;
  }

  updateLoopProgress(completed, collected) {
    const progress = document.getElementById('loop-progress');
    const sensors = document.getElementById('loop-collected');
    if (progress) progress.textContent = String(completed);
    if (sensors) sensors.textContent = String(collected);
  }

  updateMapSelection(model) {
    const phase = model.getNearestMapPhase();
    const selection = document.getElementById('map-selection');
    const button = document.getElementById('btn-map-open');
    if (phase === null) {
      selection.textContent = 'Aproxime o robô de uma fase para selecioná-la.';
      button.textContent = 'ENTRAR NA FASE';
      button.disabled = true;
      return;
    }
    const unlocked = model.isPhaseUnlocked(phase);
    selection.textContent = `Fase próxima: ${phase} - ${GameView.MAP_PHASE_NAMES[phase - 1]}${unlocked ? '' : ' (bloqueada)'}.`;
    button.textContent = unlocked ? `ENTRAR NA FASE ${phase} ▶` : `FASE ${phase} BLOQUEADA 🔒`;
    button.disabled = false;
  }

  escapeHTML(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  drawCanvas(model) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Fase 8: Certificado Oficial Pixel Art
    if (model.currentPhase === 8) {
      this.drawCertificateCanvas(model);
      return;
    }

    if (model.currentPhase === GameModel.EARTH_PHASE) {
      this.drawEarth(model);
      return;
    }

    if (model.currentPhase === 0) {
      this.drawWorldMap(model);
      this.drawRobot(model.robotX, model.robotY, model.robotState);
      return;
    }

    // Céu estrelado
    ctx.fillStyle = '#0b0d17';
    ctx.fillRect(0, 0, 640, 320);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 32; i++) {
      ctx.fillRect((i * 97) % 620 + 10, (i * 53) % 175 + 10, 3, 3);
    }

    // Solo alienígena padrão
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(0, 240, 640, 80);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(0, 240, 640, 6);

    if (model.currentPhase === 1) {
      GameModel.BINARY_BLOCKS.forEach((block, index) => {
        ctx.fillStyle = model.bits[index] ? '#fee440' : '#4361ee';
        ctx.fillRect(block.x, block.y, block.width, block.height);
        ctx.fillStyle = model.bits[index] ? '#121420' : '#ffffff';
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.fillText(`${block.value}: ${model.bits[index]}`, block.x + 5, block.y + 17);
      });
    }

    // FASE 2: Lago de Gosma (X=200 até X=300) e Guardião (X=425)
    if (model.currentPhase === 2) {
      ctx.fillStyle = '#057d71';
      ctx.fillRect(200, 240, 100, 80);
      ctx.fillStyle = '#06d6a0';
      ctx.fillRect(200, 240, 100, 24);
      ctx.fillRect(205, 264, 90, 8);
      ctx.fillRect(212, 280, 78, 8);
      ctx.fillStyle = '#5cf2bb';
      ctx.fillRect(207, 245, 20, 4);
      ctx.fillRect(244, 251, 15, 4);
      ctx.fillRect(274, 244, 18, 4);
      ctx.fillRect(221, 276, 8, 4);
      ctx.fillRect(265, 291, 12, 4);
      ctx.fillStyle = '#a0ffd4';
      ctx.fillRect(232, 262, 5, 5);
      ctx.fillRect(283, 270, 6, 6);

      if (model.bridgeLowered) {
        ctx.fillStyle = '#9b5b28';
        ctx.fillRect(200, 240, 100, 12);
        ctx.fillStyle = '#ffbd59';
        ctx.fillRect(200, 240, 100, 4);
        ctx.fillStyle = '#63381e';
        [220, 240, 260, 280].forEach(x => ctx.fillRect(x, 244, 3, 8));
      } else {
        ctx.fillStyle = '#9b5b28';
        ctx.fillRect(200, 170, 12, 70);
        ctx.fillStyle = '#ffbd59';
        ctx.fillRect(200, 170, 4, 70);
        ctx.fillStyle = '#63381e';
        [184, 199, 214, 229].forEach(y => ctx.fillRect(204, y, 8, 3));
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.fillText(model.bridgeLowered ? 'PONTE ABAIXADA' : 'PONTE LEVANTADA', 180, 160);

      ctx.fillStyle = '#363a55';
      ctx.fillRect(425, 190, 30, 48);
      ctx.fillRect(419, 211, 6, 18);
      ctx.fillRect(455, 211, 6, 18);
      ctx.fillRect(429, 236, 9, 4);
      ctx.fillRect(443, 236, 9, 4);
      ctx.fillStyle = model.guardLooking ? '#ef476f' : '#06d6a0';
      ctx.fillRect(428, 193, 24, 17);
      ctx.fillRect(428, 213, 24, 20);
      ctx.fillStyle = '#121420';
      ctx.fillRect(430, 197, 20, 8);
      ctx.fillStyle = '#fee440';
      ctx.fillRect(model.guardLooking ? 431 : 444, 198, 5, 5);
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(436, 217, 8, 8);
      ctx.fillRect(438, 184, 4, 6);
      ctx.fillStyle = model.guardLooking ? '#ef476f' : '#06d6a0';
      ctx.fillRect(437, 181, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(model.guardLooking ? 'OLHANDO' : 'VIROU', 410, 180);
    }

    if (model.currentPhase === 3) {
      const forbiddenStart = model.towerX - 50;
      if (!model.towerDestroyed) {
        ctx.fillStyle = 'rgba(76, 201, 240, 0.45)';
        ctx.fillRect(forbiddenStart - 120, 240, 120, 12);
        ctx.fillStyle = '#4cc9f0';
        ctx.fillRect(forbiddenStart - 120, 240, 120, 3);
        ctx.fillStyle = 'rgba(239, 71, 111, 0.45)';
        ctx.fillRect(forbiddenStart, 240, 100, 12);
        ctx.fillStyle = '#ef476f';
        ctx.fillRect(forbiddenStart, 234, 4, 18);
        ctx.fillRect(forbiddenStart + 96, 234, 4, 18);
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.fillStyle = '#4cc9f0';
        ctx.fillText('ARREMESSO', forbiddenStart - 110, 269);
        ctx.fillStyle = '#ef476f';
        ctx.fillText('PROIBIDO', forbiddenStart + 18, 269);
      }

      if (!model.towerDestroyed) {
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.moveTo(model.towerX, 175);
        ctx.lineTo(model.towerX + 24, 240);
        ctx.lineTo(model.towerX - 24, 240);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(model.towerX - 12, 205, 24, 8);
      } else {
        ctx.fillStyle = '#ff9f1c';
        ctx.fillRect(model.towerX - 20, 224, 45, 16);
      }
    }

    if (model.currentPhase === 4) {
      GameModel.LOGIC_BLOCKS.forEach(block => {
        const active = model.logicSwitches[block.key];
        ctx.fillStyle = active ? '#06d6a0' : '#4361ee';
        ctx.fillRect(block.x, block.y, block.width, block.height);
        ctx.fillStyle = active ? '#121420' : '#ffffff';
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.fillText(`${block.key.toUpperCase()}: ${active ? 1 : 0}`, block.x + 5, block.y + 17);
      });
      ctx.fillStyle = '#3a4063';
      ctx.fillRect(445, 178, 70, 50);
      ctx.fillStyle = model.isLogicGateOpen() ? '#06d6a0' : '#ef476f';
      ctx.fillRect(451, 184, 58, 18);
      ctx.fillStyle = '#121420';
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.fillText(model.isLogicGateOpen() ? 'SAÍDA: 1' : 'SAÍDA: 0', 453, 197);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('CIRCUITO', 452, 218);
    }

    if (model.currentPhase === 5) {
      ctx.fillStyle = '#3a4063';
      ctx.fillRect(130, 195, 32, 45);
      ctx.fillStyle = '#4cc9f0';
      ctx.fillRect(135, 200, 22, 15);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillText('LOOP', 133, 188);
      ctx.fillStyle = model.loopStatus === 'solved' ? '#06d6a0' : '#ef476f';
      ctx.fillRect(205, 215, 4, 25);

      for (let index = 0; index < model.loopSensorCount; index++) {
        const x = model.getLoopSensorX(index);
        const collected = index < model.loopCollected;
        ctx.fillStyle = collected ? '#4b4f63' : '#06d6a0';
        ctx.fillRect(x, 220, 26, 20);
        ctx.fillStyle = collected ? '#adb5bd' : '#fee440';
        ctx.fillRect(x + 6, 208, 14, 12);
      }
    }

    if (model.currentPhase === 6) {
      ctx.fillStyle = '#3a4063';
      ctx.fillRect(455, 178, 55, 62);
      ctx.fillStyle = '#fee440';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText(`i = ${model.variableValue}`, 463, 202);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillText('TERMINAL', 460, 220);
      model.variableModules.forEach(module => {
        if (module.collected) return;
        ctx.fillStyle = '#06d6a0';
        ctx.fillRect(module.x - 10, 220, 20, 20);
        ctx.fillStyle = '#fee440';
        ctx.fillRect(module.x - 5, 212, 10, 8);
      });
    }

    if (model.currentPhase === 7) {
      const flight = Math.max(0, (model.bossLaunchProgress - 0.4) / 0.6);
      this.drawSpaceship(380, 150 - flight * 270, flight > 0, model.bossLaunchProgress >= 0.4);
      ctx.fillStyle = '#3a4063';
      ctx.fillRect(116, 198, 24, 42);
      ctx.fillStyle = '#4cc9f0';
      ctx.fillRect(120, 203, 16, 12);
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('TERMINAL', 105, 190);
      const obstacleX = 165 + model.bossObstacleSegment * 100;
      ctx.fillStyle = '#ef476f';
      ctx.fillRect(obstacleX, 210, 22, 30);
      ctx.fillStyle = '#fee440';
      ctx.fillRect(obstacleX + 4, 215, 14, 4);
      if (!model.bossKeyCollected) {
        const keyX = 128 + model.bossKeyStation * 100;
        ctx.fillStyle = '#fee440';
        ctx.fillRect(keyX - 8, 205, 12, 12);
        ctx.fillRect(keyX + 3, 209, 12, 4);
        ctx.fillRect(keyX + 10, 209, 4, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('CHAVE', keyX - 14, 198);
      }
      ctx.fillStyle = model.bossKeyCollected ? '#06d6a0' : '#f72585';
      ctx.fillRect(475, 185, 35, 55);
      ctx.fillStyle = '#fee440';
      ctx.fillRect(482, 195, 21, 10);
      ctx.fillStyle = '#ffffff';
      ['INÍCIO', '1', '2', 'NAVE'].forEach((label, index) => {
        ctx.fillText(label, 113 + index * 100, 265);
      });
    }

    if (model.currentPhase !== 7) this.drawExitBridge(model.isExitUnlocked());

    const boarding = model.currentPhase === 7 && model.bossStatus === 'running' &&
      model.bossSequence[model.bossCommandIndex] === 'DECOLAR' &&
      model.bossStepFromX === 400 && model.bossKeyCollected;
    if (boarding) {
      const scale = Math.max(0, 1 - model.bossLaunchProgress / 0.4);
      if (scale > 0) {
        ctx.save();
        ctx.translate(model.robotX + 28, 240);
        ctx.scale(scale, scale);
        this.drawRobot(-28, -64, model.robotState);
        ctx.restore();
      }
    } else {
      this.drawRobot(model.robotX, model.robotY, model.robotState);
    }
    if (model.currentPhase === 3 && !model.towerDestroyed) {
      const projectile = model.towerProjectile;
      const progress = projectile ? projectile.progress : 0;
      const startX = projectile ? projectile.startX : model.robotX + 48;
      const startY = projectile ? projectile.startY : model.robotY + 35;
      const x = startX + (model.towerX - startX) * progress;
      const y = startY + (210 - startY) * progress - Math.sin(Math.PI * progress) * 35;
      ctx.fillStyle = '#fee440';
      ctx.fillRect(x, y, 10, 10);
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(x + 3, y + 3, 4, 4);
    }
  }

  drawEarth(model) {
    const ctx = this.ctx;
    ctx.fillStyle = '#7bdff2';
    ctx.fillRect(0, 0, 640, 320);
    ctx.fillStyle = '#fee440';
    ctx.fillRect(45, 35, 38, 38);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(150, 50, 90, 18);
    ctx.fillRect(170, 38, 42, 12);
    ctx.fillRect(420, 42, 105, 18);
    ctx.fillRect(440, 30, 55, 12);
    ctx.fillStyle = '#63b56c';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(100, 145);
    ctx.lineTo(220, 240);
    ctx.lineTo(365, 155);
    ctx.lineTo(500, 240);
    ctx.lineTo(640, 160);
    ctx.lineTo(640, 240);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c3823';
    ctx.fillRect(0, 240, 640, 80);
    ctx.fillStyle = '#2c9b57';
    ctx.fillRect(0, 240, 640, 12);

    this.drawSpaceship(165, 150, false);
    this.drawRobot(270, 176, 'celebrate');
    const unlocked = model.areAllChallengesComplete();
    ctx.fillStyle = unlocked ? '#fee440' : '#adb5bd';
    ctx.fillRect(445, 142, 60, 75);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(450, 147, 50, 65);
    ctx.fillStyle = unlocked ? '#4361ee' : '#6c757d';
    ctx.fillRect(459, 165, 32, 4);
    ctx.fillRect(459, 175, 32, 4);
    ctx.fillRect(459, 185, 24, 4);
    ctx.fillStyle = '#f72585';
    ctx.fillRect(474, 195, 10, 10);
    ctx.fillStyle = '#121420';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillText('TERRA', 285, 45);
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillText('CERTIFICADO', 439, 133);
    if (!unlocked) ctx.fillText('BLOQUEADO', 445, 230);
  }

  drawWorldMap(model) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0b0d17';
    ctx.fillRect(0, 0, 640, 320);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect((i * 71) % 620 + 10, (i * 43) % 150 + 10, 3, 3);
    }

    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(0, 240, 640, 80);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(0, 240, 640, 6);

    ctx.strokeStyle = '#adb5bd';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(74, 150);
    ctx.lineTo(155, 104);
    ctx.lineTo(236, 150);
    ctx.lineTo(317, 104);
    ctx.lineTo(398, 150);
    ctx.lineTo(479, 104);
    ctx.lineTo(560, 150);
    ctx.stroke();

    const names = ['BINARIO', 'FLUXO', 'TORRE', 'LOGICA', 'LOOPS', 'VARIAVEL', 'BOSS'];
    const selected = model.getNearestMapPhase();
    names.forEach((name, index) => {
      const phase = index + 1;
      const position = model.getMapPosition(phase);
      const complete = model.isPhaseComplete(phase);
      const unlocked = model.isPhaseUnlocked(phase);
      if (phase === selected) {
        ctx.strokeStyle = unlocked ? '#fee440' : '#ef476f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(position.x, position.y, 23, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(position.x, position.y + 24);
        ctx.lineTo(position.x, 233);
        ctx.stroke();
      }
      ctx.fillStyle = complete ? '#06d6a0' : unlocked ? '#4361ee' : '#4b4f63';
      ctx.beginPath();
      ctx.arc(position.x, position.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = unlocked ? '#121420' : '#ffffff';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText(String(phase), position.x - 4, position.y + 5);
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px "Courier New", monospace';
      ctx.fillText(name, position.x - name.length * 3, position.y - 24);
    });

    const unlocked = model.areAllChallengesComplete();
    ctx.fillStyle = unlocked ? '#fee440' : '#4b4f63';
    ctx.fillRect(604, 88, 26, 70);
    ctx.fillStyle = unlocked ? '#06d6a0' : '#ef476f';
    ctx.fillRect(610, 100, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText(unlocked ? 'CERT.' : 'BLOQUEADO', 568, 78);
  }

  drawRobot(x, y, state) {
    const ctx = this.ctx;
    const p = 4;
    ctx.fillStyle = '#fee440';
    ctx.fillRect(x + 6 * p, y, 2 * p, 2 * p);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(x + 3 * p, y + 2 * p, 8 * p, 6 * p);
    ctx.fillStyle = state === 'celebrate' ? '#06d6a0' : '#4cc9f0';
    ctx.fillRect(x + 4 * p, y + 4 * p, 2 * p, 2 * p);
    ctx.fillRect(x + 8 * p, y + 4 * p, 2 * p, 2 * p);
    ctx.fillStyle = '#4361ee';
    ctx.fillRect(x + 2 * p, y + 8 * p, 10 * p, 6 * p);
    ctx.fillStyle = '#f72585';
    ctx.fillRect(x + 3 * p, y + 14 * p, 3 * p, 2 * p);
    ctx.fillRect(x + 8 * p, y + 14 * p, 3 * p, 2 * p);
  }

  drawExitBridge(lowered) {
    const ctx = this.ctx;
    ctx.fillStyle = '#090b14';
    ctx.fillRect(520, 240, 120, 80);
    ctx.fillStyle = '#9b5b28';
    if (lowered) {
      ctx.fillRect(520, 240, 120, 12);
      ctx.fillStyle = '#ffbd59';
      ctx.fillRect(520, 240, 120, 4);
      ctx.fillStyle = '#63381e';
      [540, 560, 580, 600, 620].forEach(x => ctx.fillRect(x, 244, 3, 8));
    } else {
      ctx.fillRect(520, 160, 12, 80);
      ctx.fillStyle = '#ffbd59';
      ctx.fillRect(520, 160, 4, 80);
      ctx.fillStyle = '#63381e';
      [175, 195, 215].forEach(y => ctx.fillRect(524, y, 8, 3));
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillText(lowered ? 'MAPA →' : 'PONTE', 555, 185);
    ctx.fillText(lowered ? 'ATRAVESSE' : 'LEVANTADA', 550, 200);
  }

  drawSpaceship(x, y, launched, passenger = false) {
    const ctx = this.ctx;
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath();
    ctx.moveTo(x + 40, y);
    ctx.lineTo(x + 56, y + 30);
    ctx.lineTo(x + 56, y + 90);
    ctx.lineTo(x + 24, y + 90);
    ctx.lineTo(x + 24, y + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(x + 14, y + 65, 10, 25);
    ctx.fillRect(x + 56, y + 65, 10, 25);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(x + 33, y + 35, 14, 14);
    ctx.fillStyle = '#363a55';
    ctx.fillRect(x + 34, y + 70, 12, 20);
    if (passenger) {
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(x + 35, y + 37, 10, 10);
      ctx.fillStyle = '#4361ee';
      ctx.fillRect(x + 36, y + 40, 2, 2);
      ctx.fillRect(x + 42, y + 40, 2, 2);
    }
    if (launched) {
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(x + 32, y + 90, 16, 16);
    }
  }

  drawCertificateCanvas(model) {
    const ctx = this.ctx;
    const textX = 165;
    const textWidth = 430;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#121420';
    ctx.fillRect(0, 0, 640, 320);

    ctx.strokeStyle = '#fee440';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 612, 292);
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 592, 272);

    // Troféu Pixel Art
    const tx = 55, ty = 95, p = 6;
    ctx.fillStyle = '#fee440';
    ctx.fillRect(tx + 2 * p, ty, 8 * p, 6 * p);
    ctx.fillRect(tx, ty + p, 2 * p, 3 * p);
    ctx.fillRect(tx + 10 * p, ty + p, 2 * p, 3 * p);
    ctx.fillRect(tx + 4 * p, ty + 6 * p, 4 * p, 4 * p);
    ctx.fillRect(tx + 2 * p, ty + 10 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(tx + 5 * p, ty + 2 * p, 2 * p, 2 * p);

    ctx.fillStyle = '#4cc9f0';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillText('OFICINA DE ROBÓTICA & COMPUTAÇÃO 2026', textX, 65, textWidth);

    ctx.fillStyle = '#fee440';
    ctx.font = 'bold 21px "Courier New", monospace';
    ctx.fillText('CERTIFICADO MAKER DE CONCLUSÃO', textX, 100, textWidth);

    ctx.fillStyle = '#ffffff';
    ctx.font = '15px "Courier New", monospace';
    ctx.fillText('Certificamos que o(a) explorador(a):', textX, 138, textWidth);

    ctx.fillStyle = '#06d6a0';
    ctx.font = 'bold 23px "Courier New", monospace';
    const words = model.studentName.toUpperCase().trim().split(/\s+/);
    let firstLine = '';
    let secondLine = '';
    words.forEach(word => {
      const candidate = firstLine ? `${firstLine} ${word}` : word;
      if (secondLine || (firstLine && ctx.measureText(candidate).width > textWidth)) {
        secondLine = secondLine ? `${secondLine} ${word}` : word;
      } else {
        firstLine = candidate;
      }
    });
    ctx.fillText(firstLine, textX, 164, textWidth);
    if (secondLine) ctx.fillText(secondLine, textX, 190, textWidth);

    ctx.fillStyle = '#adb5bd';
    ctx.font = '14px "Courier New", monospace';
    ctx.fillText(`Integrante da ${model.cohort} • Missão Resgate Concluída!`, textX, 220, textWidth);
    ctx.fillText('Habilidades: Binário • Fluxogramas • Scratch • Equipe', textX, 244, textWidth);

    this.drawRobot(65, 210, 'celebrate');
  }

  renderPanel(model, handlers) {
    this.uiPanel.innerHTML = '';
    const disabledAttr = model.isTransitioning ? 'disabled' : '';

    if (model.currentPhase === 0) {
      if (!model.started) {
      const safeName = this.escapeHTML(model.studentName);
      this.uiPanel.innerHTML = `
        <div class="dialog-title">MISSÃO: O RESGATE DO ROBÔ (ENCERRAMENTO 2026)</div>
        <p class="dialog-text">Digite seu nome, escolha sua turma e use tudo o que aprendemos no ano para resgatar o robô!</p>
        <p class="dialog-text"><strong>COMO JOGAR:</strong> A/D ou setas para andar; W, espaço ou seta para cima para pular. Na fase 3, E arremessa. No mapa, aproxime-se de uma fase e pressione Enter para entrar. Em todas as fases, você também pode usar os botões na tela.</p>
        <div class="btn-group">
          <input id="student-name-input" class="pixel-input" type="text" placeholder="Seu nome completo..." value="${safeName}">
          <select id="cohort-select" class="pixel-input" style="max-width:140px">
            <option value="Turma B">Turma B</option>
            <option value="Turma C">Turma C</option>
          </select>
          <button id="btn-start" class="pixel-btn btn-sim">INICIAR MISSÃO ▶</button>
        </div>
      `;
      document.getElementById('btn-start').onclick = () => {
        const name = document.getElementById('student-name-input').value.trim();
        const cohort = document.getElementById('cohort-select').value;
        handlers.onStart(name || 'Explorador(a) Maker', cohort);
      };
      } else {
        const completedCount = model.completedPhases.length;
        const canOpenCertificate = model.areAllChallengesComplete();
        const phaseButtons = [1, 2, 3, 4, 5, 6, 7].map(phase => {
          const complete = model.isPhaseComplete(phase);
          const unlocked = model.isPhaseUnlocked(phase);
          return `
            <button class="pixel-btn ${complete ? 'btn-sim' : ''}" data-map-phase="${phase}" ${unlocked ? '' : 'disabled'}>
              ${complete ? '✓ ' : ''}${phase} - ${GameView.MAP_PHASE_NAMES[phase - 1]}${unlocked ? '' : ' 🔒'}
            </button>
          `;
        }).join('');

        this.uiPanel.innerHTML = `
          <div class="dialog-title">MAPA DA MISSÃO - ${completedCount}/7 FASES CONCLUÍDAS</div>
          <p class="dialog-text">Aproxime o robô de uma fase e pressione Enter ou ENTRAR. Você também pode escolher uma fase liberada pelos botões.</p>
          <p id="map-selection" class="dialog-text" aria-live="polite"></p>
          ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
          <div class="btn-group">
            <button id="btn-map-left" class="pixel-btn">← ANDAR</button>
            <button id="btn-map-open" class="pixel-btn btn-sim">ENTRAR NA FASE</button>
            <button id="btn-map-right" class="pixel-btn">ANDAR →</button>
          </div>
          <div class="btn-group">
            ${phaseButtons}
            <button id="btn-certificate" class="pixel-btn ${canOpenCertificate ? 'btn-sim' : ''}">
              ${canOpenCertificate ? 'IR À TERRA' : 'CERTIFICADO BLOQUEADO 🔒'}
            </button>
          </div>
        `;
        this.uiPanel.querySelectorAll('[data-map-phase]').forEach(button => {
          button.onclick = () => handlers.onSelectPhase(Number(button.dataset.mapPhase));
        });
        const moveMap = (direction, event) => {
          handlers.onMoveRobot(direction);
          if (event.detail > 0) this.canvas.focus();
        };
        document.getElementById('btn-map-left').onclick = event => moveMap(-1, event);
        document.getElementById('btn-map-right').onclick = event => moveMap(1, event);
        document.getElementById('btn-map-open').onclick = () => handlers.onSelectNearestPhase();
        this.updateMapSelection(model);
        document.getElementById('btn-certificate').onclick = () => handlers.onVisitEarth();
      }
      return;
    }

    if (model.currentPhase === 1) {
      const currentVal = model.getBinaryDecimalValue();
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 1: ENERGIZE A PONTE</div>
        <p class="dialog-text">Pule para bater nos blocos por baixo e mudar entre 0 e 1. Some os blocos ligados até formar <strong>${model.targetDecimal}</strong>, baixar a ponte e atravessá-la para voltar ao mapa!</p>
        <p class="dialog-text">Bits: <strong>${model.bits.join(' ')}</strong> · Energia atual: <strong>${currentVal}</strong></p>
        <div class="btn-group">
          <button id="btn-binary-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-binary-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-binary-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
      `;
      document.getElementById('btn-binary-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-binary-right').onclick = () => handlers.onMoveRobot(1);
      document.getElementById('btn-binary-jump').onclick = () => handlers.onJumpRobot();
      return;
    }

    if (model.currentPhase === 2) {
      const instructions = [
        'A ponte está abaixada? SE SIM, atravesse. SE NÃO, acione a ponte.',
        'Ponte abaixada! Mova o robô para atravessar o lago.',
        'O guardião está olhando? SE SIM, espere. SE NÃO, avance.',
        'Guardião virou! Atravesse a ponte de saída para voltar ao mapa.'
      ];
      const choosing = model.flowchartStep === 0 || model.flowchartStep === 2;
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 2: DECISÕES NO CAMINHO</div>
        <p class="dialog-text">${instructions[model.flowchartStep]}</p>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#06d6a0">${model.feedbackMessage}</p>` : ''}
        <div class="btn-group">
          ${choosing ? `
            <button id="btn-flow-yes" class="pixel-btn btn-sim" ${disabledAttr}>SIM</button>
            <button id="btn-flow-no" class="pixel-btn btn-nao" ${disabledAttr}>NÃO</button>
          ` : ''}
          <button id="btn-flow-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-flow-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-flow-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
      `;
      if (choosing) {
        document.getElementById('btn-flow-yes').onclick = () => handlers.onFlowchartChoice(true);
        document.getElementById('btn-flow-no').onclick = () => handlers.onFlowchartChoice(false);
      }
      document.getElementById('btn-flow-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-flow-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-flow-right').onclick = () => handlers.onMoveRobot(1);
      return;
    }

    if (model.currentPhase === 3) {
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 3: DESAFIO GUERRA DAS TORRES!</div>
        <p class="dialog-text">${model.towerDestroyed ? 'Torre derrubada! Atravesse a ponte para voltar ao mapa.' : 'Entre na área azul e arremesse em até 3 segundos para derrubar a torre. Não invada a zona vermelha, nem pulando! Depois, atravesse a ponte de saída.'}</p>
        ${model.towerDestroyed ? '' : `<p class="dialog-text">Tempo: <strong id="tower-timer" role="timer">${model.towerSeconds} s</strong></p>`}
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
        <div class="btn-group">
          <button id="btn-tower-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-tower-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-tower-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
          ${model.towerDestroyed ? '' : `<button id="btn-tower-throw" class="pixel-btn btn-sim" ${disabledAttr}>ARREMESSAR 🎯</button>`}
        </div>
      `;
      document.getElementById('btn-tower-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-tower-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-tower-right').onclick = () => handlers.onMoveRobot(1);
      if (!model.towerDestroyed) document.getElementById('btn-tower-throw').onclick = () => handlers.onTowerThrow();
      return;
    }

    if (model.currentPhase === 4) {
      const sw = model.logicSwitches;
      const circuit = GameModel.LOGIC_CHALLENGES[model.logicChallenge];
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 4: CIRCUITO DA PONTE [ ${circuit.label} ]</div>
        <p class="dialog-text"><strong>Objetivo:</strong> faça a saída do circuito valer 1 para baixar a ponte e atravessá-la até o mapa.</p>
        <p class="dialog-text">Pule e bata nos blocos para alternar A, B e C: 0 = desligado; 1 = ligado. <strong>E:</strong> as duas condições devem ser 1. <strong>OU:</strong> pelo menos uma deve ser 1. Resolva os parênteses primeiro.</p>
        <p class="dialog-text">A: ${sw.a ? 1 : 0} · B: ${sw.b ? 1 : 0} · C: ${sw.c ? 1 : 0} · SAÍDA: <strong>${model.isLogicGateOpen() ? '1 — ABERTA' : '0 — FECHADA'}</strong></p>
        <div class="btn-group">
          <button id="btn-logic-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-logic-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-logic-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
      `;
      document.getElementById('btn-logic-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-logic-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-logic-right').onclick = () => handlers.onMoveRobot(1);
      return;
    }

    if (model.currentPhase === 5) {
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 5: REPETIÇÃO NA TRILHA</div>
        <p class="dialog-text">A nave perdeu sensores na trilha! Recolha-os para ajudar no resgate. Leve o robô até o terminal, conte os sensores e escolha quantas vezes repetir a coleta. Cada repetição coleta um sensor. Depois, atravesse a ponte até o mapa!</p>
        <p class="dialog-text">LOOP: repetir <strong>${model.loopCount}x</strong> · Executadas: <strong id="loop-progress">${model.loopCompleted}</strong> · Sensores coletados: <strong id="loop-collected">${model.loopCollected}</strong></p>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
        ${model.loopStatus === 'setup' ? `
          <div class="btn-group">
            ${[1, 2, 3, 4, 5].map(count => `
              <button class="pixel-btn ${model.loopCount === count ? 'btn-sim' : ''}" data-loop-count="${count}">
                ${count}x
              </button>
            `).join('')}
            <button id="btn-check-loop" class="pixel-btn btn-sim">EXECUTAR LOOP ✓</button>
          </div>
        ` : ''}
        ${model.loopStatus === 'failed' ? '<button id="btn-retry-loop" class="pixel-btn btn-nao">TENTAR NOVAMENTE</button>' : ''}
        <div class="btn-group">
          <button id="btn-loop-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-loop-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-loop-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
      `;
      if (model.loopStatus === 'setup') {
        this.uiPanel.querySelectorAll('[data-loop-count]').forEach(button => {
          button.onclick = () => handlers.onSetLoopCount(Number(button.dataset.loopCount));
        });
        document.getElementById('btn-check-loop').onclick = () => handlers.onCheckLoop();
      }
      if (model.loopStatus === 'failed') {
        document.getElementById('btn-retry-loop').onclick = () => handlers.onRetryLoop();
      }
      document.getElementById('btn-loop-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-loop-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-loop-right').onclick = () => handlers.onMoveRobot(1);
      return;
    }

    if (model.currentPhase === 6) {
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 6: PAINEL DE VARIÁVEIS</div>
        <p class="dialog-text">A nave precisa dos módulos de energia! Ande e toque em todos eles. A variável <strong>i</strong> começa em 0 e aumenta 1 a cada módulo. No terminal, escolha o valor final de i e confirme para baixar a ponte.</p>
        <p class="dialog-text">Módulos coletados: <strong>${model.variableValue}/${model.variableModules.length}</strong> · i = <strong>${model.variableValue}</strong> · Valor escolhido: <strong>${model.variableAnswer}</strong></p>
        ${model.exitUnlocked ? '' : `
          <div class="btn-group">
            ${[0, 1, 2, 3, 4, 5].map(value => `
              <button class="pixel-btn ${model.variableAnswer === value ? 'btn-sim' : ''}" data-variable-answer="${value}" ${disabledAttr}>${value}</button>
            `).join('')}
            <button id="btn-loop-confirm" class="pixel-btn btn-sim" ${disabledAttr}>CONFIRMAR VALOR ✓</button>
          </div>
        `}
        <div class="btn-group">
          <button id="btn-variable-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-variable-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-variable-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
      `;
      if (!model.exitUnlocked) {
        this.uiPanel.querySelectorAll('[data-variable-answer]').forEach(button => {
          button.onclick = () => handlers.onSetVariableAnswer(Number(button.dataset.variableAnswer));
        });
        document.getElementById('btn-loop-confirm').onclick = () => handlers.onCheckVariables();
      }
      document.getElementById('btn-variable-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-variable-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-variable-right').onclick = () => handlers.onMoveRobot(1);
      return;
    }

    if (model.currentPhase === 7) {
      const bossCommands = model.bossSequence
        .map((command, index) => `<span class="boss-command" ${model.bossStatus === 'running' && index === model.bossCommandIndex ? 'style="background:#fee440;color:#121420"' : ''}>${command}</span>`)
        .join('');
      this.uiPanel.innerHTML = `
        <div class="dialog-title">FASE 7: MISSÃO FINAL - BOSS CODIFICADO</div>
        <p class="dialog-text">Leve o robô até o terminal azul. Programe <strong>5 comandos</strong> para chegar à nave com a chave e voltar à Terra. Cada AVANCAR ou PULAR percorre um trecho; use PULAR na barreira e COLETAR quando estiver na posição da chave. DECOLAR faz o robô embarcar e partir quando ele chega à nave com a chave.</p>
        <p class="dialog-text">SEQUÊNCIA: ${bossCommands || 'Nenhum bloco escolhido'}</p>
        <div class="btn-group">
          ${model.bossStatus !== 'setup' ? '' : ['AVANCAR', 'PULAR', 'COLETAR', 'DECOLAR'].map(command => `
            <button class="pixel-btn" data-boss-command="${command}">${command}</button>
          `).join('')}
          ${model.bossStatus === 'setup' ? '<button id="btn-boss-run" class="pixel-btn btn-sim">EXECUTAR ✓</button><button id="btn-boss-reset" class="pixel-btn btn-nao">LIMPAR</button>' : ''}
          ${model.bossStatus === 'failed' ? '<button id="btn-boss-retry" class="pixel-btn btn-nao">TENTAR NOVAMENTE</button>' : ''}
          <button id="btn-boss-left" class="pixel-btn" ${disabledAttr}>← ANDAR</button>
          <button id="btn-boss-jump" class="pixel-btn" ${disabledAttr}>↑ PULAR</button>
          <button id="btn-boss-right" class="pixel-btn" ${disabledAttr}>ANDAR →</button>
        </div>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
      `;
      this.uiPanel.querySelectorAll('[data-boss-command]').forEach(button => {
        button.onclick = () => handlers.onAddBossCommand(button.dataset.bossCommand);
      });
      if (model.bossStatus === 'setup') {
        document.getElementById('btn-boss-run').onclick = () => handlers.onRunBossSequence();
        document.getElementById('btn-boss-reset').onclick = () => handlers.onResetBossSequence();
      }
      if (model.bossStatus === 'failed') document.getElementById('btn-boss-retry').onclick = () => handlers.onRetryBoss();
      document.getElementById('btn-boss-left').onclick = () => handlers.onMoveRobot(-1);
      document.getElementById('btn-boss-jump').onclick = () => handlers.onJumpRobot();
      document.getElementById('btn-boss-right').onclick = () => handlers.onMoveRobot(1);
      return;
    }

    if (model.currentPhase === GameModel.EARTH_PHASE) {
      const unlocked = model.areAllChallengesComplete();
      const remaining = 7 - model.completedPhases.length;
      this.uiPanel.innerHTML = `
        <div class="dialog-title">🌍 BEM-VINDO À TERRA!</div>
        <p class="dialog-text">${unlocked
          ? 'O robô chegou em casa! Seu certificado está pronto.'
          : `O robô chegou em casa! Volte ao mapa e conclua ${remaining} ${remaining === 1 ? 'fase restante' : 'fases restantes'} para liberar o certificado.`}</p>
        ${model.feedbackMessage ? `<p class="dialog-text" style="color:#fee440">${model.feedbackMessage}</p>` : ''}
        <div class="btn-group">
          <button id="btn-earth-certificate" class="pixel-btn btn-sim" ${unlocked ? '' : 'disabled'}>${unlocked ? 'ABRIR CERTIFICADO 🏆' : 'CERTIFICADO BLOQUEADO 🔒'}</button>
          <button id="btn-earth-map" class="pixel-btn">VOLTAR AO MAPA</button>
        </div>
      `;
      document.getElementById('btn-earth-certificate').onclick = () => handlers.onOpenCertificate();
      document.getElementById('btn-earth-map').onclick = () => handlers.onReturnFromEarth();
      return;
    }

    if (model.currentPhase === 8) {
      if (!model.completionRecorded) {
        model.recordCompletion();
        model.completionRecorded = true;
      }
      const safeName = this.escapeHTML(model.studentName);
      const leaderboard = model.getLeaderboard();
      const rankingHtml = leaderboard.length
        ? `<p class="dialog-text"><strong>Ranking local:</strong> ${leaderboard
            .map((entry, index) => `${index + 1}. ${this.escapeHTML(entry.name)} - ${entry.battery}%`)
            .join(' | ')}</p>`
        : '';
      this.uiPanel.innerHTML = `
        <div class="dialog-title">🏆 PARABÉNS, ${safeName.toUpperCase()}!</div>
        <p class="dialog-text">Seu certificado oficial em Pixel Art está pronto na tela acima! Clique abaixo para salvar sua lembrança de 2026.</p>
        ${rankingHtml}
        <div class="btn-group">
          <button id="btn-download-cert" class="pixel-btn btn-sim">BAIXAR CERTIFICADO (.PNG) ⬇</button>
          <button id="btn-restart" class="pixel-btn">JOGAR NOVAMENTE ↻</button>
        </div>
      `;
      document.getElementById('btn-download-cert').onclick = () => handlers.onDownloadCertificate();
      document.getElementById('btn-restart').onclick = () => handlers.onRestart();
    }
  }
}