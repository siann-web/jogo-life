class GameController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.pressedKeys = new Set();
    this.keyboardAttached = false;
    this.animationFrame = null;
  }

  init() {
    this.attachKeyboard();
    this.startMovementLoop();
    this.updateView();
  }

  openMapPhase(phase) {
    if (!Number.isInteger(phase) || phase < 1 || phase > 7) return;
    if (!this.model.isPhaseUnlocked(phase)) {
      const missing = Array.from({ length: phase - 1 }, (_, index) => index + 1)
        .find(previous => !this.model.isPhaseComplete(previous));
      this.model.feedbackMessage = `Fase ${phase} bloqueada. Conclua a fase ${missing} primeiro.`;
      if (typeof SoundFX !== 'undefined') SoundFX.error();
      this.updateView();
      return;
    }
    this.pressedKeys.clear();
    this.model.currentPhase = phase;
    const position = this.model.getMapPosition(phase);
    this.model.robotX = position.x;
    this.model.robotY = 176;
    this.model.robotVelocityY = 0;
    this.model.robotState = 'idle';
    this.model.feedbackMessage = '';
    this.model.exitUnlocked = false;
    if (phase === 1) this.model.startBinaryChallenge();
    if (phase === 2) {
      this.model.robotX = 60;
      this.model.startFlowchartChallenge();
    }
    if (phase === 3) {
      this.model.robotX = 60;
      this.model.startTowerChallenge();
    }
    if (phase === 4) {
      this.model.robotX = 60;
      this.model.startLogicChallenge();
    }
    if (phase === 5) {
      this.model.robotX = 60;
      this.model.startLoopChallenge();
    }
    if (phase === 6) {
      this.model.robotX = 60;
      this.model.startVariableChallenge();
    }
    if (phase === 7) {
      this.model.robotX = 60;
      this.model.startBossChallenge();
    }
    this.updateView();
  }

  returnToMap(completedPhase) {
    this.model.markPhaseComplete(completedPhase);
    this.model.currentPhase = 0;
    this.model.isTransitioning = false;
    const position = this.model.getMapPosition(completedPhase);
    this.model.robotX = position.x - 28;
    this.model.robotY = 176;
    this.model.robotVelocityY = 0;
    this.model.robotState = 'idle';
    this.updateView();
  }

  attachKeyboard() {
    if (this.keyboardAttached) return;
    this.keyboardAttached = true;

    window.addEventListener('keydown', event => {
      const key = event.key.toLowerCase();
      if (!['arrowleft', 'arrowright', 'arrowup', 'a', 'd', 'w', 'e', ' ', 'enter'].includes(key)) return;
      const target = event.target;
      if (target && typeof target.closest === 'function') {
        if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
        if ((key === ' ' || key === 'enter') && target.closest('button, a[href]')) return;
      }
      if (!this.model.started || this.model.currentPhase >= 8) return;
      if (key === 'enter' && this.model.currentPhase !== 0) return;
      if (key === 'e' && this.model.currentPhase !== 3) return;

      event.preventDefault();
      if (key === 'arrowup' || key === 'w' || key === ' ') {
        if (!event.repeat && !this.model.isTransitioning && this.model.robotY === 176 &&
            this.model.robotVelocityY === 0) {
          this.model.jumpRobot();
          if (typeof SoundFX !== 'undefined') SoundFX.jump();
          this.view.drawCanvas(this.model);
        }
      } else if (key === 'enter') {
        if (!event.repeat) this.openNearestMapPhase();
      } else if (key === 'e') {
        if (!event.repeat) this.throwAtTower();
      } else {
        if (this.model.currentPhase === 0 && target && typeof target.closest === 'function' &&
            target.closest('button, a[href]') && this.view.canvas &&
            typeof this.view.canvas.focus === 'function') this.view.canvas.focus();
        this.pressedKeys.add(key);
      }
    });

    window.addEventListener('keyup', event => {
      this.pressedKeys.delete(event.key.toLowerCase());
    });

    window.addEventListener('blur', () => {
      this.pressedKeys.clear();
    });
  }

  startMovementLoop() {
    const movementLoop = () => {
      if ((this.model.currentPhase === 0 && this.model.started) ||
          (this.model.currentPhase > 0 && this.model.currentPhase < 8)) {
        let moved = false;
        const previousMapPhase = this.model.currentPhase === 0 ? this.model.getNearestMapPhase() : null;
        if (this.pressedKeys.has('arrowleft') || this.pressedKeys.has('a')) {
          this.model.moveRobot(-4);
          moved = true;
        }
        if (this.pressedKeys.has('arrowright') || this.pressedKeys.has('d')) {
          this.model.moveRobot(4);
          moved = true;
        }
        if (moved && this.model.currentPhase === 0 &&
            this.model.getNearestMapPhase() !== previousMapPhase) {
          this.updateMapSelection();
        }

        if (moved && this.updateFlowchartMovement()) {
          this.updateView();
        }
        if (this.model.currentPhase === 3) this.updateTower(performance.now());
        if (this.model.currentPhase === 5 && this.model.loopStatus === 'running') {
          this.updateLoop(performance.now());
        }
        const previousY = this.model.robotY;
        this.model.updateRobot();
        if (this.model.currentPhase === 7 && this.model.bossStatus === 'running') {
          this.updateBoss(performance.now());
        }
        if (this.model.collectVariableModules()) {
          this.model.feedbackMessage = 'Módulo coletado: i aumentou em 1.';
          this.updateView();
        }
        if (this.model.hitBinaryBlock(previousY)) {
          if (typeof SoundFX !== 'undefined') SoundFX.click();
          this.model.feedbackMessage = this.model.isExitUnlocked()
            ? `Energia correta! ${this.model.bits.join('')} é ${this.model.targetDecimal}. Atravesse a ponte!`
            : 'Ajuste os blocos para baixar a ponte.';
          this.updateView();
        } else if (this.model.hitLogicBlock(previousY)) {
          if (typeof SoundFX !== 'undefined') SoundFX.click();
          this.model.feedbackMessage = this.model.isLogicGateOpen()
            ? 'Ponte abaixada! Leve o robô até o outro lado.'
            : 'Ponte levantada. Ajuste as chaves conforme o circuito.';
          this.updateView();
        } else if (moved || previousY !== this.model.robotY || this.model.towerProjectile ||
                   this.model.loopStatus === 'running' && this.model.currentPhase === 5 ||
                   this.model.bossStatus === 'running' && this.model.currentPhase === 7) {
          this.view.drawCanvas(this.model);
        }
        if (this.updateExitMovement()) this.updateView();
      }
      this.animationFrame = requestAnimationFrame(movementLoop);
    };
    this.animationFrame = requestAnimationFrame(movementLoop);
  }

  openNearestMapPhase() {
    if (!this.model.started || this.model.currentPhase !== 0) return;
    const phase = this.model.getNearestMapPhase();
    if (phase === null) {
      this.model.feedbackMessage = 'Aproxime o robô de uma fase antes de entrar.';
      this.updateView();
      return;
    }
    this.openMapPhase(phase);
  }

  updateMapSelection() {
    if (this.model.feedbackMessage) {
      this.model.feedbackMessage = '';
      this.updateView();
    } else {
      this.view.updateMapSelection(this.model);
    }
  }

  updateFlowchartMovement() {
    if (this.model.currentPhase !== 2 || this.model.isTransitioning) return false;
    const robotCenter = this.model.robotX + 28;
    if (this.model.flowchartStep === 1 && robotCenter >= 315) {
      this.model.flowchartStep = 2;
      this.model.feedbackMessage = '';
      return true;
    }
    return false;
  }

  updateExitMovement() {
    const phase = this.model.currentPhase;
    if (phase < 1 || phase > 6 || this.model.isTransitioning ||
        !this.model.isExitUnlocked() || this.model.robotY !== 176 ||
        this.model.robotX + 28 < 620) return false;
    if (typeof SoundFX !== 'undefined') SoundFX.win();
    this.model.isTransitioning = true;
    this.model.robotState = 'celebrate';
    if (phase >= 4) this.model.score += 100;
    this.model.feedbackMessage = 'Ponte atravessada! Voltando ao mapa.';
    setTimeout(() => {
      this.model.feedbackMessage = '';
      this.returnToMap(phase);
    }, 1800);
    return true;
  }

  updateLoop(now) {
    const elapsed = Math.max(0, now - this.model.loopStartedAt);
    const completed = Math.min(this.model.loopCount, Math.floor(elapsed / 700));
    const previousCompleted = this.model.loopCompleted;
    this.model.loopCompleted = completed;
    this.model.loopCollected = Math.min(completed, this.model.loopSensorCount);

    const sensorRobotX = index => this.model.getLoopSensorX(index) + 13 - 28;
    if (completed === this.model.loopCount) {
      this.model.robotX = sensorRobotX(Math.min(completed, this.model.loopSensorCount) - 1);
      if (this.model.loopCount === this.model.loopSensorCount) {
        this.model.loopStatus = 'solved';
        this.model.isTransitioning = false;
        this.model.feedbackMessage = 'Todos os sensores foram coletados! Atravesse a ponte.';
      } else {
        this.model.loopStatus = 'failed';
        this.model.loseBattery(10);
        this.model.feedbackMessage = this.model.loopCount < this.model.loopSensorCount
          ? 'Faltaram sensores! Tente novamente com mais repetições.'
          : 'Sobraram repetições sem sensor! Tente novamente com menos.';
        if (typeof SoundFX !== 'undefined') SoundFX.error();
      }
      this.updateView();
      return;
    }

    const startX = completed === 0
      ? this.model.loopStartX
      : sensorRobotX(Math.min(completed, this.model.loopSensorCount) - 1);
    const endX = sensorRobotX(Math.min(completed, this.model.loopSensorCount - 1));
    const progress = (elapsed % 700) / 700;
    this.model.robotX = startX + (endX - startX) * progress;
    if (completed !== previousCompleted) {
      this.view.updateLoopProgress(this.model.loopCompleted, this.model.loopCollected);
    }
  }

  updateBoss(now) {
    const model = this.model;
    const command = model.bossSequence[model.bossCommandIndex];
    const canLaunch = command === 'DECOLAR' && model.bossStepFromX === 400 && model.bossKeyCollected;
    const duration = canLaunch ? 2500 : 700;
    const progress = Math.min(1, Math.max(0, (now - model.bossStepStartedAt) / duration));
    const moving = command === 'AVANCAR' || command === 'PULAR';
    const segment = (model.bossStepFromX - 100) / 100;

    if (moving) {
      if (segment >= 3) {
        this.failBossAttempt('O robô já chegou à nave. Falta outro comando.');
        return;
      }
      if (command === 'AVANCAR' && segment === model.bossObstacleSegment && progress >= 0.5) {
        model.robotX = model.bossStepFromX + 40;
        this.failBossAttempt('O robô encontrou uma barreira! Use PULAR nesse trecho.');
        return;
      }
      model.robotX = model.bossStepFromX + progress * 100;
      model.robotY = command === 'PULAR' ? 176 - Math.sin(Math.PI * progress) * 70 : 176;
    } else if (canLaunch) {
      model.bossLaunchProgress = progress;
      const message = progress < 0.4 ? 'O robô está entrando na nave...' : 'Decolando para a Terra!';
      if (model.feedbackMessage !== message) {
        model.feedbackMessage = message;
        this.updateView();
      }
    }

    if (progress < 1) return;
    model.robotY = 176;
    model.robotVelocityY = 0;
    if (command === 'COLETAR') {
      if (model.bossKeyCollected || model.bossStepFromX !== 100 + model.bossKeyStation * 100) {
        this.failBossAttempt('Não há chave para coletar aqui. Observe onde ela está na trilha.');
        return;
      }
      model.bossKeyCollected = true;
    } else if (command === 'DECOLAR') {
      if (model.bossStepFromX !== 400 || !model.bossKeyCollected) {
        this.failBossAttempt('Chegue à nave com a chave antes de decolar.');
        return;
      }
      model.bossStatus = 'solved';
      model.isTransitioning = false;
      model.markPhaseComplete(7);
      model.score += 200;
      model.currentPhase = GameModel.EARTH_PHASE;
      model.feedbackMessage = '';
      this.pressedKeys.clear();
      if (typeof SoundFX !== 'undefined') SoundFX.win();
      this.updateView();
      return;
    }
    model.bossCommandIndex++;
    if (model.bossCommandIndex === model.bossSequence.length) {
      this.failBossAttempt('O programa terminou antes da decolagem. Revise os comandos.');
      return;
    }
    model.bossStepFromX = model.robotX;
    model.bossStepStartedAt = now;
    this.updateView();
  }

  failBossAttempt(message) {
    this.model.bossStatus = 'failed';
    this.model.robotY = 176;
    this.model.robotVelocityY = 0;
    this.model.loseBattery(15);
    this.model.feedbackMessage = message;
    if (typeof SoundFX !== 'undefined') SoundFX.error();
    this.updateView();
  }

  updateTower(now) {
    if (this.model.currentPhase !== 3 || this.model.towerDestroyed) return false;
    const projectile = this.model.towerProjectile;
    if (projectile) {
      projectile.progress = Math.min(1, (now - projectile.startedAt) / 400);
      if (projectile.progress === 1) {
        this.model.towerProjectile = null;
        this.model.towerDestroyed = true;
        this.model.isTransitioning = false;
        this.model.feedbackMessage = 'ALVO ATINGIDO! A ponte baixou. Atravesse para voltar ao mapa!';
        if (typeof SoundFX !== 'undefined') SoundFX.win();
        this.updateView();
      }
      return false;
    }
    if (this.model.isTransitioning) return false;

    const front = this.model.robotX + 48;
    const forbiddenStart = this.model.towerX - 50;
    if (front > forbiddenStart) {
      this.resetTowerAttempt('FALTA! Não invada a zona vermelha, nem pulando.');
      return true;
    }
    if (front >= forbiddenStart - 120) {
      if (this.model.towerStartedAt === null) {
        this.model.towerStartedAt = now;
        this.model.towerSeconds = 3;
        this.model.feedbackMessage = 'Área de arremesso! Lance a bola antes do tempo acabar.';
        this.updateView();
      }
      const remaining = 3000 - (now - this.model.towerStartedAt);
      if (remaining <= 0) {
        this.resetTowerAttempt('O tempo acabou! Volte à área e tente novamente.');
        return true;
      }
      const seconds = Math.ceil(remaining / 1000);
      if (seconds !== this.model.towerSeconds) {
        this.model.towerSeconds = seconds;
        this.view.updateTowerTimer(seconds);
      }
    } else if (this.model.towerStartedAt !== null) {
      this.model.towerStartedAt = null;
      this.model.towerSeconds = 3;
      this.model.feedbackMessage = '';
      this.updateView();
    }
    return false;
  }

  resetTowerAttempt(message) {
    if (typeof SoundFX !== 'undefined') SoundFX.error();
    this.model.loseBattery(15);
    this.model.robotX = 60;
    this.model.robotY = 176;
    this.model.robotVelocityY = 0;
    this.model.robotState = 'idle';
    this.model.towerStartedAt = null;
    this.model.towerSeconds = 3;
    this.model.feedbackMessage = message;
    this.updateView();
  }

  throwAtTower() {
    if (this.model.currentPhase !== 3 || this.model.isTransitioning || this.model.towerDestroyed) return;
    const now = performance.now();
    if (this.updateTower(now)) return;
    if (this.model.towerStartedAt === null) {
      this.model.feedbackMessage = 'Aproxime-se da área de arremesso antes de lançar a bola.';
      this.updateView();
      return;
    }
    this.model.towerProjectile = {
      startX: this.model.robotX + 48,
      startY: this.model.robotY + 35,
      startedAt: now,
      progress: 0
    };
    this.model.isTransitioning = true;
    this.model.feedbackMessage = 'Bola lançada!';
    if (typeof SoundFX !== 'undefined') SoundFX.click();
    this.updateView();
  }

  getHandlers() {
    return {
      onStart: (name, cohort) => {
        if (typeof SoundFX !== 'undefined') SoundFX.win();
        this.model.studentName = name;
        this.model.cohort = cohort;
        this.model.started = true;
        this.model.currentPhase = 0;
        this.model.robotX = this.model.getMapPosition(1).x - 28;
        this.updateView();
      },
      onSelectPhase: (phase) => {
        this.openMapPhase(Number(phase));
      },
      onSelectNearestPhase: () => this.openNearestMapPhase(),
      onOpenCertificate: () => {
        if (!this.model.areAllChallengesComplete()) {
          this.model.feedbackMessage = 'Conclua as 7 fases antes de liberar o certificado.';
          if (typeof SoundFX !== 'undefined') SoundFX.error();
          this.updateView();
          return;
        }
        this.model.currentPhase = 8;
        this.model.robotState = 'celebrate';
        this.updateView();
      },
      onVisitEarth: () => {
        if (!this.model.areAllChallengesComplete()) {
          this.model.feedbackMessage = 'Conclua as 7 fases antes de liberar o certificado.';
          if (typeof SoundFX !== 'undefined') SoundFX.error();
        } else {
          this.model.currentPhase = GameModel.EARTH_PHASE;
          this.model.feedbackMessage = '';
          this.pressedKeys.clear();
        }
        this.updateView();
      },
      onReturnFromEarth: () => {
        if (this.model.currentPhase !== GameModel.EARTH_PHASE) return;
        this.model.feedbackMessage = '';
        this.returnToMap(7);
      },
      onMoveRobot: (direction) => {
        if (this.model.currentPhase === 0 && this.model.started) {
          const previousPhase = this.model.getNearestMapPhase();
          this.model.moveRobot(direction * 20);
          if (previousPhase !== this.model.getNearestMapPhase()) this.updateMapSelection();
          this.view.drawCanvas(this.model);
          return;
        }
        if (this.model.currentPhase < 1 || this.model.currentPhase > 7 || this.model.isTransitioning) return;
        this.model.moveRobot(direction * 20);
        if (this.model.currentPhase === 3) this.updateTower(performance.now());
        const collected = this.model.collectVariableModules();
        if (collected) this.model.feedbackMessage = 'Módulo coletado: i aumentou em 1.';
        const flowChanged = this.updateFlowchartMovement();
        const exitReached = this.updateExitMovement();
        if (collected || flowChanged || exitReached) this.updateView();
        else this.view.drawCanvas(this.model);
      },
      onJumpRobot: () => {
        if (this.model.currentPhase < 1 || this.model.currentPhase > 7 || this.model.isTransitioning ||
            this.model.robotY !== 176 || this.model.robotVelocityY !== 0) return;
        this.model.jumpRobot();
        if (typeof SoundFX !== 'undefined') SoundFX.jump();
      },
      onFlowchartChoice: (isYes) => {
        if (this.model.currentPhase !== 2 || this.model.isTransitioning) return;
        if (this.model.flowchartStep === 0) {
          if (isYes === this.model.bridgeLowered) {
            this.model.feedbackMessage = this.model.bridgeLowered
              ? 'A ponte já está abaixada! Atravesse o lago.'
              : 'A ponte desceu! Agora atravesse o lago.';
            this.model.bridgeLowered = true;
            this.model.flowchartStep = 1;
          } else {
            this.model.feedbackMessage = this.model.bridgeLowered
              ? 'Observe a ponte: ela está abaixada. Escolha SIM para atravessar.'
              : 'Observe a ponte: ela está levantada. Escolha NÃO para abaixá-la.';
          }
        } else if (this.model.flowchartStep === 2) {
          if (isYes === this.model.guardLooking) {
            this.model.guardLooking = false;
            this.model.flowchartStep = 3;
            this.model.feedbackMessage = 'O guardião virou! Atravesse a ponte de saída.';
          } else {
            this.model.feedbackMessage = 'Observe o guardião: ele está olhando. Escolha SIM para esperar.';
          }
        } else {
          return;
        }
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        this.updateView();
      },
      onTowerThrow: () => this.throwAtTower(),
      onSetLoopCount: (count) => {
        if (this.model.currentPhase !== 5 || this.model.loopStatus !== 'setup' ||
            this.model.isTransitioning || !Number.isInteger(count) || count < 1 || count > 5) return;
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        this.model.loopCount = count;
        this.model.feedbackMessage = '';
        this.updateView();
      },
      onCheckLoop: () => {
        if (this.model.currentPhase !== 5 || this.model.loopStatus !== 'setup' || this.model.isTransitioning) return;
        if (this.model.robotX + 28 < 128 || this.model.robotY !== 176) {
          this.model.feedbackMessage = 'Aproxime o robô do terminal e fique no chão para executar o loop.';
          this.updateView();
          return;
        }
        this.model.loopStatus = 'running';
        this.model.loopStartedAt = performance.now();
        this.model.loopStartX = this.model.robotX;
        this.model.isTransitioning = true;
        this.model.feedbackMessage = 'Executando: uma coleta por repetição.';
        this.updateView();
      },
      onRetryLoop: () => {
        if (this.model.currentPhase !== 5 || this.model.loopStatus !== 'failed') return;
        this.model.resetLoopAttempt();
        this.model.robotX = 100;
        this.model.isTransitioning = false;
        this.model.feedbackMessage = '';
        this.updateView();
      },
      onSetVariableAnswer: (value) => {
        if (this.model.currentPhase !== 6 || this.model.isTransitioning || this.model.exitUnlocked) return;
        if (!Number.isInteger(value) || value < 0 || value > 5) return;
        this.model.variableAnswer = value;
        this.model.feedbackMessage = '';
        this.updateView();
      },
      onCheckVariables: () => {
        if (this.model.currentPhase !== 6 || this.model.isTransitioning || this.model.exitUnlocked) return;
        if (this.model.variableValue !== this.model.variableModules.length) {
          this.model.feedbackMessage = 'Colete todos os módulos antes de ativar o terminal.';
        } else if (this.model.robotX + 28 < 455 || this.model.robotY !== 176) {
          this.model.feedbackMessage = 'Aproxime o robô do terminal e fique no chão para ativá-lo.';
        } else if (this.model.variableAnswer !== this.model.variableValue) {
          this.model.feedbackMessage = 'Esse valor não é igual a i. Confira o contador e tente novamente.';
        } else {
          if (typeof SoundFX !== 'undefined') SoundFX.win();
          this.model.exitUnlocked = true;
          this.model.feedbackMessage = 'Valor correto! A ponte baixou. Atravesse para voltar ao mapa.';
        }
        this.updateView();
      },
      onAddBossCommand: (command) => {
        if (this.model.currentPhase !== 7 || this.model.bossStatus !== 'setup' ||
            this.model.isTransitioning || !['AVANCAR', 'PULAR', 'COLETAR', 'DECOLAR'].includes(command)) return;
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        if (this.model.bossSequence.length < 5) {
          this.model.bossSequence.push(command);
          this.model.feedbackMessage = '';
        }
        this.updateView();
      },
      onResetBossSequence: () => {
        if (this.model.currentPhase !== 7 || this.model.bossStatus !== 'setup' || this.model.isTransitioning) return;
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        this.model.bossSequence = [];
        this.model.feedbackMessage = '';
        this.updateView();
      },
      onRunBossSequence: () => {
        if (this.model.currentPhase !== 7 || this.model.bossStatus !== 'setup' || this.model.isTransitioning) return;
        if (this.model.bossSequence.length !== 5) {
          this.model.feedbackMessage = 'Monte os 5 blocos antes de executar o código.';
          if (typeof SoundFX !== 'undefined') SoundFX.error();
        } else if (this.model.robotX < 100 || this.model.robotY !== 176) {
          this.model.feedbackMessage = 'Leve o robô até o terminal e fique no chão para executar.';
        } else {
          this.model.bossStatus = 'running';
          this.model.bossCommandIndex = 0;
          this.model.bossStepFromX = 100;
          this.model.bossStepStartedAt = performance.now();
          this.model.isTransitioning = true;
          this.model.feedbackMessage = 'Executando os comandos...';
        }
        this.updateView();
      },
      onRetryBoss: () => {
        if (this.model.currentPhase !== 7 || this.model.bossStatus !== 'failed') return;
        this.model.resetBossAttempt();
        this.model.robotX = 100;
        this.model.isTransitioning = false;
        this.model.feedbackMessage = '';
        this.updateView();
      },
      onDownloadCertificate: () => {
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        const link = document.createElement('a');
        const safeName = this.model.studentName
          .replace(/[^a-zA-Z0-9À-ÿ_-]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'Explorador_Maker';
        link.download = `Certificado_Robotica_2026_${safeName}.png`;
        link.href = this.view.canvas.toDataURL('image/png');
        link.click();
      },
      onRestart: () => {
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        this.model.reset();
        this.updateView();
      }
    };
  }

  updateView() {
    this.view.render(this.model, this.getHandlers());
  }
}