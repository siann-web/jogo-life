class GameModel {
  static LEADERBOARD_KEY = 'jogo-life-leaderboard';
  static EARTH_PHASE = 9;
  static BINARY_BLOCKS = [
    { x: 180, y: 112, width: 44, height: 24, value: 8 },
    { x: 250, y: 112, width: 44, height: 24, value: 4 },
    { x: 320, y: 112, width: 44, height: 24, value: 2 },
    { x: 390, y: 112, width: 44, height: 24, value: 1 }
  ];
  static LOGIC_BLOCKS = [
    { x: 160, y: 112, width: 48, height: 24, key: 'a' },
    { x: 260, y: 112, width: 48, height: 24, key: 'b' },
    { x: 360, y: 112, width: 48, height: 24, key: 'c' }
  ];
  static LOGIC_CHALLENGES = [
    { label: '(A E B) OU C', evaluate: ({ a, b, c }) => (a && b) || c },
    { label: '(A OU B) E C', evaluate: ({ a, b, c }) => (a || b) && c },
    { label: '(A E C) OU B', evaluate: ({ a, b, c }) => (a && c) || b }
  ];

  constructor() {
    this.reset();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('jogo-life-progress');
      }
    } catch (error) {
      console.warn('Não foi possível remover o progresso antigo do armazenamento local.', error);
    }
  }

  reset() {
    this.studentName = '';
    this.cohort = 'Turma B';
    this.started = false;
    this.currentPhase = 0; // 0: mapa, 1-7: desafios, 8: certificado, 9: Terra
    this.battery = 100;
    this.robotX = 60;
    this.robotY = 176;
    this.robotVelocityY = 0;
    this.robotState = 'idle'; // idle, jump, tiptoe, celebrate
    this.bits = [0, 0, 0, 0];
    this.targetDecimal = 11;
    this.previousBinaryTarget = null;
    this.flowchartStep = 0;
    this.bridgeLowered = false;
    this.previousBridgeLowered = null;
    this.guardLooking = true;
    this.towerDestroyed = false;
    this.towerX = 390;
    this.previousTowerX = null;
    this.towerStartedAt = null;
    this.towerSeconds = 3;
    this.towerProjectile = null;
    this.logicSwitches = { a: false, b: false, c: false };
    this.logicChallenge = 0;
    this.previousLogicChallenge = null;
    this.loopCount = 1;
    this.loopSensorCount = 3;
    this.previousLoopSensorCount = null;
    this.loopStatus = 'setup';
    this.loopCollected = 0;
    this.loopCompleted = 0;
    this.loopStartedAt = null;
    this.loopStartX = 0;
    this.variableModules = [];
    this.variableValue = 0;
    this.variableAnswer = 0;
    this.previousVariableCount = null;
    this.bossSequence = [];
    this.bossStatus = 'setup';
    this.bossObstacleSegment = 0;
    this.bossKeyStation = 1;
    this.previousBossLayout = null;
    this.bossKeyCollected = false;
    this.bossCommandIndex = 0;
    this.bossStepStartedAt = 0;
    this.bossStepFromX = 100;
    this.bossLaunchProgress = 0;
    this.exitUnlocked = false;
    this.score = 0;
    this.completedPhases = [];
    this.feedbackMessage = '';
    this.isTransitioning = false;
    this.completionRecorded = false;
  }

  loseBattery(amount) {
    this.battery = Math.max(0, this.battery - amount);
  }

  startBinaryChallenge() {
    const choices = Array.from({ length: 15 }, (_, index) => index + 1)
      .filter(value => value !== this.previousBinaryTarget);
    this.targetDecimal = choices[Math.floor(Math.random() * choices.length)];
    this.previousBinaryTarget = this.targetDecimal;
    this.bits = [0, 0, 0, 0];
  }

  startFlowchartChallenge() {
    this.flowchartStep = 0;
    this.bridgeLowered = this.previousBridgeLowered === null
      ? Math.random() < 0.5
      : !this.previousBridgeLowered;
    this.previousBridgeLowered = this.bridgeLowered;
    this.guardLooking = true;
  }

  startTowerChallenge() {
    const positions = [350, 390, 430].filter(x => x !== this.previousTowerX);
    this.towerX = positions[Math.floor(Math.random() * positions.length)];
    this.previousTowerX = this.towerX;
    this.towerDestroyed = false;
    this.towerStartedAt = null;
    this.towerSeconds = 3;
    this.towerProjectile = null;
  }

  startLogicChallenge() {
    const choices = GameModel.LOGIC_CHALLENGES.map((_, index) => index)
      .filter(index => index !== this.previousLogicChallenge);
    this.logicChallenge = choices[Math.floor(Math.random() * choices.length)];
    this.previousLogicChallenge = this.logicChallenge;
    this.logicSwitches = { a: false, b: false, c: false };
  }

  isLogicGateOpen() {
    return GameModel.LOGIC_CHALLENGES[this.logicChallenge].evaluate(this.logicSwitches);
  }

  startLoopChallenge() {
    const choices = [2, 3, 4, 5].filter(count => count !== this.previousLoopSensorCount);
    this.loopSensorCount = choices[Math.floor(Math.random() * choices.length)];
    this.previousLoopSensorCount = this.loopSensorCount;
    this.resetLoopAttempt();
  }

  resetLoopAttempt() {
    this.loopCount = 1;
    this.loopStatus = 'setup';
    this.loopCollected = 0;
    this.loopCompleted = 0;
    this.loopStartedAt = null;
    this.loopStartX = 0;
  }

  getLoopSensorX(index) {
    return 240 + index * 50;
  }

  startVariableChallenge() {
    const choices = [3, 4, 5].filter(count => count !== this.previousVariableCount);
    const count = choices[Math.floor(Math.random() * choices.length)];
    this.previousVariableCount = count;
    this.variableModules = Array.from({ length: count }, (_, index) => ({
      x: 160 + index * 260 / (count - 1),
      collected: false
    }));
    this.variableValue = 0;
    this.variableAnswer = 0;
  }

  collectVariableModules() {
    if (this.currentPhase !== 6 || this.exitUnlocked || this.robotY + 64 < 220) return false;
    let collected = false;
    for (const module of this.variableModules) {
      if (!module.collected && Math.abs(this.robotX + 28 - module.x) <= 22) {
        module.collected = true;
        this.variableValue++;
        collected = true;
      }
    }
    return collected;
  }

  startBossChallenge() {
    const layouts = [];
    for (let obstacle = 0; obstacle < 3; obstacle++) {
      for (let key = 1; key <= 2; key++) {
        if (`${obstacle}-${key}` !== this.previousBossLayout) layouts.push({ obstacle, key });
      }
    }
    const layout = layouts[Math.floor(Math.random() * layouts.length)];
    this.bossObstacleSegment = layout.obstacle;
    this.bossKeyStation = layout.key;
    this.previousBossLayout = `${layout.obstacle}-${layout.key}`;
    this.resetBossAttempt();
  }

  resetBossAttempt() {
    this.bossSequence = [];
    this.bossStatus = 'setup';
    this.bossKeyCollected = false;
    this.bossCommandIndex = 0;
    this.bossStepStartedAt = 0;
    this.bossStepFromX = 100;
    this.bossLaunchProgress = 0;
  }

  isExitUnlocked() {
    switch (this.currentPhase) {
      case 1: return this.getBinaryDecimalValue() === this.targetDecimal;
      case 2: return this.flowchartStep === 3;
      case 3: return this.towerDestroyed;
      case 4: return this.isLogicGateOpen();
      case 5: return this.loopStatus === 'solved';
      case 6: return this.exitUnlocked;
      default: return false;
    }
  }

  markPhaseComplete(phase) {
    if (!Number.isInteger(phase) || phase < 1 || phase > 7) return;
    if (!this.completedPhases.includes(phase)) {
      this.completedPhases.push(phase);
    }
  }

  isPhaseComplete(phase) {
    return this.completedPhases.includes(phase);
  }

  isPhaseUnlocked(phase) {
    if (!Number.isInteger(phase) || phase < 1 || phase > 7) return false;
    for (let previous = 1; previous < phase; previous++) {
      if (!this.isPhaseComplete(previous)) return false;
    }
    return true;
  }

  areAllChallengesComplete() {
    return [1, 2, 3, 4, 5, 6, 7].every(phase => this.isPhaseComplete(phase));
  }

  getMapPosition(phase) {
    const positions = {
      1: { x: 74, y: 150 },
      2: { x: 155, y: 104 },
      3: { x: 236, y: 150 },
      4: { x: 317, y: 104 },
      5: { x: 398, y: 150 },
      6: { x: 479, y: 104 },
      7: { x: 560, y: 150 }
    };
    return positions[phase];
  }

  getNearestMapPhase() {
    if (this.currentPhase !== 0) return null;
    let nearest = 1;
    let shortestDistance = Infinity;

    for (let phase = 1; phase <= 7; phase++) {
      const position = this.getMapPosition(phase);
      const distance = Math.abs(this.robotX + 28 - position.x);
      if (distance < shortestDistance) {
        shortestDistance = distance;
        nearest = phase;
      }
    }
    return shortestDistance <= 32 ? nearest : null;
  }

  moveRobot(deltaX) {
    if (this.isTransitioning) return;
    const inChallenge = this.currentPhase >= 1 && this.currentPhase <= 7;
    this.robotX = Math.max(20, Math.min(inChallenge ? 600 : 560, this.robotX + deltaX));
    if (this.currentPhase === 2) {
      if (this.flowchartStep === 0) this.robotX = Math.min(this.robotX, 162);
      if (this.flowchartStep === 2) this.robotX = Math.min(this.robotX, 382);
    }
    if (this.currentPhase === 5 && this.loopStatus === 'setup') {
      this.robotX = Math.min(this.robotX, 160);
    }
    if (this.currentPhase === 7 && !this.exitUnlocked) {
      this.robotX = Math.min(this.robotX, 100);
    }
    if (inChallenge && !this.isExitUnlocked()) this.robotX = Math.min(this.robotX, 472);
  }

  jumpRobot() {
    if (this.isTransitioning || this.robotY < 176) return;
    this.robotVelocityY = -11;
    this.robotState = 'jump';
  }

  updateRobot() {
    if (this.robotY < 176 || this.robotVelocityY !== 0) {
      this.robotVelocityY += 0.65;
      this.robotY += this.robotVelocityY;

      if (this.robotY >= 176) {
        this.robotY = 176;
        this.robotVelocityY = 0;
        this.robotState = 'idle';
      }
    }
  }

  getLeaderboard() {
    if (typeof localStorage === 'undefined') return [];

    try {
      const entries = JSON.parse(localStorage.getItem(GameModel.LEADERBOARD_KEY));
      if (!Array.isArray(entries)) return [];

      return entries
        .filter(entry => entry && typeof entry === 'object')
        .map(entry => ({
          name: typeof entry.name === 'string' ? entry.name.slice(0, 80) : 'Explorador(a)',
          cohort: ['Turma B', 'Turma C'].includes(entry.cohort) ? entry.cohort : 'Turma B',
          battery: Number.isInteger(entry.battery)
            ? Math.max(0, Math.min(100, entry.battery))
            : 0,
          completedAt: typeof entry.completedAt === 'string'
            ? entry.completedAt
            : ''
        }))
        .slice(0, 5);
    } catch (error) {
      return [];
    }
  }

  recordCompletion() {
    if (typeof localStorage === 'undefined') return;

    const entries = this.getLeaderboard();
    entries.push({
      name: this.studentName.slice(0, 80),
      cohort: this.cohort,
      battery: this.battery,
      completedAt: new Date().toISOString()
    });
    entries.sort((a, b) => b.battery - a.battery || String(a.completedAt).localeCompare(String(b.completedAt)));

    try {
      localStorage.setItem(GameModel.LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 5)));
    } catch (error) {
      // O progresso continua funcionando mesmo sem armazenamento do ranking.
    }
  }

  toggleBit(index) {
    this.bits[index] = this.bits[index] === 0 ? 1 : 0;
  }

  hitBlock(previousY, blocks) {
    if (this.isTransitioning || this.robotVelocityY >= 0) return -1;
    const headX = this.robotX + 28;
    const index = blocks.findIndex(block =>
      headX >= block.x && headX <= block.x + block.width &&
      previousY >= block.y + block.height && this.robotY <= block.y + block.height
    );
    if (index === -1) return -1;

    this.robotY = blocks[index].y + blocks[index].height;
    this.robotVelocityY = 0;
    return index;
  }

  hitBinaryBlock(previousY) {
    if (this.currentPhase !== 1) return false;
    const index = this.hitBlock(previousY, GameModel.BINARY_BLOCKS);
    if (index === -1) return false;
    this.toggleBit(index);
    return true;
  }

  hitLogicBlock(previousY) {
    if (this.currentPhase !== 4) return false;
    const index = this.hitBlock(previousY, GameModel.LOGIC_BLOCKS);
    if (index === -1) return false;
    this.toggleSwitch(GameModel.LOGIC_BLOCKS[index].key);
    return true;
  }

  getBinaryDecimalValue() {
    return this.bits[0] * 8 + this.bits[1] * 4 + this.bits[2] * 2 + this.bits[3] * 1;
  }

  toggleSwitch(key) {
    this.logicSwitches[key] = !this.logicSwitches[key];
  }

}