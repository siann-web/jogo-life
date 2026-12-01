const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(
  require.resolve('../js/model/GameModel.js'),
  'utf8'
);
const context = {};
vm.createContext(context);
vm.runInContext(`${source}\nthis.GameModel = GameModel;`, context);
const GameModel = context.GameModel;

function unlockBefore(model, phase) {
  for (let previous = 1; previous < phase; previous++) model.markPhaseComplete(previous);
}

test('toggles a bit and calculates decimal value', () => {
  const model = new GameModel();
  model.toggleBit(0);
  model.toggleBit(2);
  model.toggleBit(3);

  assert.deepEqual(Array.from(model.bits), [1, 0, 1, 1]);
  assert.equal(model.getBinaryDecimalValue(), 11);
});

test('does not allow battery below zero', () => {
  const model = new GameModel();
  model.loseBattery(150);

  assert.equal(model.battery, 0);
});

test('toggles logic switches independently', () => {
  const model = new GameModel();
  model.toggleSwitch('a');
  model.toggleSwitch('c');

  assert.equal(model.logicSwitches.a, true);
  assert.equal(model.logicSwitches.b, false);
  assert.equal(model.logicSwitches.c, true);
});

test('movement is clamped to the playable area', () => {
  const model = new GameModel();
  model.moveRobot(-1000);
  assert.equal(model.robotX, 20);

  model.moveRobot(1000);
  assert.equal(model.robotX, 560);
});

test('jump returns robot to the ground', () => {
  const model = new GameModel();
  model.jumpRobot();
  assert.equal(model.robotState, 'jump');

  for (let i = 0; i < 100; i++) model.updateRobot();
  assert.equal(model.robotY, 176);
  assert.equal(model.robotVelocityY, 0);
  assert.equal(model.robotState, 'idle');
});

test('binary blocks only toggle when the robot hits their underside while rising', () => {
  const model = new GameModel();
  model.currentPhase = 1;
  model.robotX = 180;
  model.jumpRobot();
  for (let i = 0; i < 30 && model.bits[0] === 0; i++) {
    const previousY = model.robotY;
    model.updateRobot();
    model.hitBinaryBlock(previousY);
  }
  assert.equal(model.bits[0], 1);
  assert.equal(model.robotY, 136);
  assert.equal(model.robotVelocityY, 0);

  for (let i = 0; i < 30; i++) {
    const previousY = model.robotY;
    model.updateRobot();
    assert.equal(model.hitBinaryBlock(previousY), false);
  }
  assert.equal(model.bits[0], 1);
  model.jumpRobot();
  for (let i = 0; i < 30 && model.bits[0] === 1; i++) {
    const previousY = model.robotY;
    model.updateRobot();
    model.hitBinaryBlock(previousY);
  }
  assert.equal(model.bits[0], 0);
});

test('binary blocks ignore misses and collisions in other phases', () => {
  const model = new GameModel();
  model.currentPhase = 1;
  model.robotX = 80;
  model.jumpRobot();
  for (let i = 0; i < 50; i++) {
    const previousY = model.robotY;
    model.updateRobot();
    assert.equal(model.hitBinaryBlock(previousY), false);
  }
  model.currentPhase = 2;
  model.robotX = 180;
  model.jumpRobot();
  for (let i = 0; i < 50; i++) {
    const previousY = model.robotY;
    model.updateRobot();
    assert.equal(model.hitBinaryBlock(previousY), false);
  }
  assert.deepEqual(Array.from(model.bits), [0, 0, 0, 0]);
});

test('hitting the correct binary blocks lowers the bridge; crossing completes the phase', () => {
  let frame;
  let finish;
  const page = vm.createContext({
    requestAnimationFrame: callback => { frame = callback; },
    setTimeout: callback => { finish = callback; }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  controller.openMapPhase(1);
  model.targetDecimal = 11;
  controller.startMovementLoop();

  for (const x of [180, 320, 390]) {
    model.robotX = x;
    model.jumpRobot();
    for (let i = 0; i < 50; i++) frame();
  }
  assert.deepEqual(Array.from(model.bits), [1, 0, 1, 1]);
  assert.equal(model.isTransitioning, false);
  assert.equal(model.isExitUnlocked(), true);
  assert.match(model.feedbackMessage, /Atravesse a ponte/);
  assert.equal(model.currentPhase, 1);
  assert.equal(model.isPhaseComplete(1), false);
  for (let i = 0; i < 15; i++) controller.getHandlers().onMoveRobot(1);
  assert.equal(model.isTransitioning, true);
  finish();
  assert.equal(model.currentPhase, 0);
  assert.equal(model.isPhaseComplete(1), true);

  controller.openMapPhase(1);
  assert.deepEqual(Array.from(model.bits), [0, 0, 0, 0]);
  assert.equal(model.isTransitioning, false);
  assert.equal(model.isExitUnlocked(), false);
});

test('flowchart decisions change the scene but movement is required to complete the path', () => {
  let finish;
  const page = vm.createContext({ setTimeout: callback => { finish = callback; } });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  vm.runInContext('Math.random = () => 0.75;', page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  unlockBefore(model, 2);
  controller.openMapPhase(2);
  const handlers = controller.getHandlers();

  for (let i = 0; i < 20; i++) handlers.onMoveRobot(1);
  assert.equal(model.robotX, 162);
  handlers.onFlowchartChoice(true);
  assert.equal(model.bridgeLowered, false);
  assert.match(model.feedbackMessage, /levantada/);
  handlers.onFlowchartChoice(false);
  assert.equal(model.bridgeLowered, true);
  assert.equal(model.flowchartStep, 1);
  assert.equal(model.robotX, 162);
  assert.equal(model.isPhaseComplete(2), false);

  for (let i = 0; i < 20; i++) handlers.onMoveRobot(1);
  assert.equal(model.flowchartStep, 2);
  assert.equal(model.robotX, 382);
  handlers.onFlowchartChoice(false);
  assert.equal(model.guardLooking, true);
  assert.match(model.feedbackMessage, /olhando/);
  handlers.onFlowchartChoice(true);
  assert.equal(model.guardLooking, false);
  assert.equal(model.flowchartStep, 3);
  assert.equal(model.isPhaseComplete(2), false);

  for (let i = 0; i < 11; i++) handlers.onMoveRobot(1);
  assert.equal(model.isTransitioning, true);
  assert.equal(model.isPhaseComplete(2), false);
  finish();
  assert.equal(model.currentPhase, 0);
  assert.equal(model.isPhaseComplete(2), true);

  controller.openMapPhase(2);
  assert.equal(model.robotX, 60);
  assert.equal(model.flowchartStep, 0);
  assert.equal(model.bridgeLowered, true);
  assert.equal(model.guardLooking, true);
  handlers.onFlowchartChoice(false);
  assert.equal(model.flowchartStep, 0);
  assert.match(model.feedbackMessage, /abaixada/);
  handlers.onFlowchartChoice(true);
  assert.equal(model.flowchartStep, 1);
  assert.match(model.feedbackMessage, /já está abaixada/);
});

test('keyboard movement advances the flowchart path without bypassing the guard', () => {
  let frame;
  const page = vm.createContext({ requestAnimationFrame: callback => { frame = callback; } });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  vm.runInContext('Math.random = () => 0.75;', page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  unlockBefore(model, 2);
  controller.openMapPhase(2);
  controller.getHandlers().onFlowchartChoice(false);
  controller.pressedKeys.add('d');
  controller.startMovementLoop();
  for (let i = 0; i < 100; i++) frame();
  assert.equal(model.flowchartStep, 2);
  assert.equal(model.robotX, 382);
  assert.equal(model.isPhaseComplete(2), false);
});

test('new attempts vary the target and bridge state without consecutive repeats', () => {
  const page = vm.createContext({});
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  vm.runInContext('Math.random = () => 0;', page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {} });

  controller.openMapPhase(1);
  const firstTarget = model.targetDecimal;
  assert.ok(firstTarget >= 1 && firstTarget <= 15);
  controller.openMapPhase(1);
  assert.notEqual(model.targetDecimal, firstTarget);
  assert.ok(model.targetDecimal >= 1 && model.targetDecimal <= 15);

  unlockBefore(model, 2);
  controller.openMapPhase(2);
  const firstBridge = model.bridgeLowered;
  controller.openMapPhase(2);
  assert.notEqual(model.bridgeLowered, firstBridge);
  controller.openMapPhase(2);
  assert.equal(model.bridgeLowered, firstBridge);
});

test('every binary target can be completed by hitting its blocks', () => {
  let frame;
  const page = vm.createContext({
    requestAnimationFrame: callback => { frame = callback; },
    setTimeout() {}
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  controller.startMovementLoop();

  for (let target = 1; target <= 15; target++) {
    model.isTransitioning = false;
    controller.openMapPhase(1);
    model.targetDecimal = target;
    for (const [index, x] of [180, 250, 320, 390].entries()) {
      if (!(target & (8 >> index))) continue;
      model.robotX = x;
      model.jumpRobot();
      for (let i = 0; i < 50; i++) frame();
    }
    assert.equal(model.isExitUnlocked(), true, `target ${target}`);
    assert.equal(model.isTransitioning, false);
    assert.equal(model.getBinaryDecimalValue(), target);
    assert.match(model.feedbackMessage, new RegExp(`é ${target}\\.`));
  }
});

test('tower challenge enforces the throwing area and three-second deadline', () => {
  let now = 100;
  let frame;
  const timerValues = [];
  const page = vm.createContext({
    performance: { now: () => now },
    requestAnimationFrame: callback => { frame = callback; }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, {
    render() {}, drawCanvas() {}, updateTowerTimer: seconds => timerValues.push(seconds)
  });
  model.started = true;
  unlockBefore(model, 3);
  controller.openMapPhase(3);
  model.towerX = 390;
  controller.startMovementLoop();
  const handlers = controller.getHandlers();

  handlers.onTowerThrow();
  assert.match(model.feedbackMessage, /Aproxime-se/);
  assert.equal(model.isTransitioning, false);
  for (let i = 0; i < 6; i++) handlers.onMoveRobot(1);
  assert.equal(model.towerStartedAt, 100);
  now = 1101;
  frame();
  assert.equal(model.towerSeconds, 2);
  assert.deepEqual(timerValues, [2]);
  now = 3100;
  handlers.onTowerThrow();
  assert.match(model.feedbackMessage, /tempo acabou/i);
  assert.equal(model.battery, 85);
  assert.equal(model.robotX, 60);
  assert.equal(model.towerStartedAt, null);
  assert.equal(model.isPhaseComplete(3), false);
});

test('entering the forbidden zone, including while jumping, resets the tower attempt', () => {
  const page = vm.createContext({ performance: { now: () => 10 } });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  unlockBefore(model, 3);
  controller.openMapPhase(3);
  model.towerX = 390;
  model.robotX = 280;
  model.jumpRobot();
  model.updateRobot();
  controller.getHandlers().onMoveRobot(1);

  assert.equal(model.robotX, 60);
  assert.equal(model.robotY, 176);
  assert.equal(model.battery, 85);
  assert.match(model.feedbackMessage, /zona vermelha/);
  assert.equal(model.isPhaseComplete(3), false);
});

test('a valid throw opens the bridge and removes the forbidden zone until crossing', () => {
  let now = 100;
  let frame;
  let finish;
  const page = vm.createContext({
    performance: { now: () => now },
    requestAnimationFrame: callback => { frame = callback; },
    setTimeout: callback => { finish = callback; }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {}, updateTowerTimer() {} });
  model.started = true;
  unlockBefore(model, 3);
  controller.openMapPhase(3);
  const firstTower = model.towerX;
  controller.startMovementLoop();
  const handlers = controller.getHandlers();
  while (model.towerStartedAt === null) handlers.onMoveRobot(1);
  now += 2999;
  handlers.onTowerThrow();
  assert.equal(model.isTransitioning, true);
  assert.equal(model.towerDestroyed, false);
  assert.equal(model.isPhaseComplete(3), false);
  now += 200;
  frame();
  assert.equal(model.towerProjectile.progress, 0.5);
  now += 200;
  frame();
  assert.equal(model.towerDestroyed, true);
  assert.equal(model.isPhaseComplete(3), false);
  assert.equal(model.isTransitioning, false);
  assert.equal(model.isExitUnlocked(), true);
  now += 10000;
  for (let i = 0; i < 30; i++) handlers.onMoveRobot(1);
  assert.equal(model.battery, 100);
  assert.equal(model.isTransitioning, true);
  finish();
  assert.equal(model.currentPhase, 0);
  assert.equal(model.isPhaseComplete(3), true);

  controller.openMapPhase(3);
  assert.notEqual(model.towerX, firstTower);
  assert.equal(model.towerDestroyed, false);
  assert.equal(model.towerStartedAt, null);
  assert.equal(model.towerProjectile, null);
});

test('logic circuits evaluate every combination of switches correctly', () => {
  const model = new GameModel();
  const expected = [
    (a, b, c) => (a && b) || c,
    (a, b, c) => (a || b) && c,
    (a, b, c) => (a && c) || b
  ];
  for (let circuit = 0; circuit < expected.length; circuit++) {
    model.logicChallenge = circuit;
    for (let value = 0; value < 8; value++) {
      const a = Boolean(value & 4);
      const b = Boolean(value & 2);
      const c = Boolean(value & 1);
      model.logicSwitches = { a, b, c };
      assert.equal(model.isLogicGateOpen(), expected[circuit](a, b, c), `circuit ${circuit}, switches ${value}`);
    }
  }
});

test('logic blocks require jumps and the lowered bridge must be crossed', () => {
  let frame;
  let finish;
  const page = vm.createContext({
    requestAnimationFrame: callback => { frame = callback; },
    setTimeout: callback => { finish = callback; }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  vm.runInContext('Math.random = () => 0;', page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  unlockBefore(model, 4);
  controller.openMapPhase(4);
  controller.startMovementLoop();
  const handlers = controller.getHandlers();

  for (let i = 0; i < 30; i++) handlers.onMoveRobot(1);
  assert.equal(model.robotX, 472);
  assert.equal(model.isPhaseComplete(4), false);
  for (let i = 0; i < 16; i++) handlers.onMoveRobot(-1);
  handlers.onJumpRobot();
  for (let i = 0; i < 50; i++) frame();
  assert.equal(model.logicSwitches.a, true);
  assert.equal(model.isLogicGateOpen(), false);
  for (let i = 0; i < 5; i++) handlers.onMoveRobot(1);
  handlers.onJumpRobot();
  for (let i = 0; i < 50; i++) frame();
  assert.equal(model.logicSwitches.b, true);
  assert.equal(model.isLogicGateOpen(), true);
  assert.equal(model.isPhaseComplete(4), false);
  handlers.onJumpRobot();
  for (let i = 0; i < 50; i++) frame();
  assert.equal(model.logicSwitches.b, false);
  assert.equal(model.isLogicGateOpen(), false);
  handlers.onJumpRobot();
  for (let i = 0; i < 50; i++) frame();
  assert.equal(model.isLogicGateOpen(), true);

  handlers.onJumpRobot();
  frame();
  for (let i = 0; i < 18; i++) handlers.onMoveRobot(1);
  assert.equal(model.robotX, 600);
  assert.equal(model.isTransitioning, false);
  for (let i = 0; i < 50; i++) frame();
  assert.equal(model.isTransitioning, true);
  assert.equal(model.isPhaseComplete(4), false);
  finish();
  assert.equal(model.isPhaseComplete(4), true);
  assert.equal(model.currentPhase, 0);

  const previous = model.logicChallenge;
  controller.openMapPhase(4);
  assert.notEqual(model.logicChallenge, previous);
  assert.deepEqual({ ...model.logicSwitches }, { a: false, b: false, c: false });
  assert.equal(model.robotX, 60);
});

function makeLoopGame() {
  let now = 0;
  let frame;
  let finish;
  const page = vm.createContext({
    performance: { now: () => now },
    requestAnimationFrame: callback => { frame = callback; },
    setTimeout: callback => { finish = callback; }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {}, updateLoopProgress() {} });
  model.started = true;
  unlockBefore(model, 5);
  controller.openMapPhase(5);
  controller.startMovementLoop();
  return {
    model, controller,
    advance(ms) { now += ms; frame(); },
    finish() { finish(); }
  };
}

test('loop must start at the terminal and handles too few or too many repetitions', () => {
  const game = makeLoopGame();
  const { model, controller } = game;
  const handlers = controller.getHandlers();
  model.loopSensorCount = 3;
  handlers.onCheckLoop();
  assert.equal(model.loopStatus, 'setup');
  assert.match(model.feedbackMessage, /terminal/);
  assert.equal(model.battery, 100);

  for (let i = 0; i < 2; i++) handlers.onMoveRobot(1);
  handlers.onSetLoopCount(2);
  handlers.onCheckLoop();
  assert.equal(model.loopStatus, 'running');
  handlers.onSetLoopCount(3);
  assert.equal(model.loopCount, 2);
  game.advance(700);
  assert.equal(model.loopCollected, 1);
  assert.equal(model.loopCompleted, 1);
  game.advance(700);
  assert.equal(model.loopStatus, 'failed');
  assert.equal(model.loopCollected, 2);
  assert.match(model.feedbackMessage, /Faltaram sensores/);
  assert.equal(model.battery, 90);
  assert.equal(model.isPhaseComplete(5), false);

  handlers.onRetryLoop();
  assert.equal(model.loopStatus, 'setup');
  assert.equal(model.loopCollected, 0);
  assert.equal(model.loopSensorCount, 3);
  handlers.onSetLoopCount(4);
  handlers.onCheckLoop();
  game.advance(2800);
  assert.equal(model.loopStatus, 'failed');
  assert.equal(model.loopCollected, 3);
  assert.match(model.feedbackMessage, /Sobraram repetições/);
  assert.equal(model.battery, 80);
  assert.equal(model.isPhaseComplete(5), false);
});

test('each sensor count can be collected by a loop before the robot reaches the exit', () => {
  for (let count = 2; count <= 5; count++) {
    const game = makeLoopGame();
    const { model, controller } = game;
    const handlers = controller.getHandlers();
    model.loopSensorCount = count;
    for (let i = 0; i < 2; i++) handlers.onMoveRobot(1);
    handlers.onSetLoopCount(count);
    handlers.onCheckLoop();
    game.advance(count * 700);
    assert.equal(model.loopStatus, 'solved');
    assert.equal(model.loopCollected, count);
    assert.equal(model.isPhaseComplete(5), false);
    for (let i = 0; i < 20; i++) handlers.onMoveRobot(1);
    assert.equal(model.isTransitioning, true);
    assert.equal(model.isPhaseComplete(5), false);
    game.finish();
    assert.equal(model.currentPhase, 0);
    assert.equal(model.isPhaseComplete(5), true);

    const previousCount = model.previousLoopSensorCount;
    controller.openMapPhase(5);
    assert.notEqual(model.loopSensorCount, previousCount);
    assert.equal(model.loopStatus, 'setup');
    assert.equal(model.loopCollected, 0);
    assert.equal(model.robotX, 60);
  }
});

function makeFinalGame() {
  let finish;
  let frame;
  let now = 0;
  const listeners = {};
  const page = vm.createContext({
    setTimeout: callback => { finish = callback; },
    requestAnimationFrame: callback => { frame = callback; },
    performance: { now: () => now },
    window: { addEventListener: (name, callback) => { listeners[name] = callback; } }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  vm.runInContext('Math.random = () => 0;', page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  model.started = true;
  controller.startMovementLoop();
  return {
    model, controller, handlers: controller.getHandlers(), listeners,
    advance(ms) { now += ms; frame(); },
    finish() { finish(); }
  };
}

test('variable phase counts physical collection and validates the answer at the terminal', () => {
  const game = makeFinalGame();
  const { model, controller, handlers, listeners } = game;
  unlockBefore(model, 6);
  controller.openMapPhase(6);
  assert.equal(model.variableModules.length, 3);
  handlers.onCheckVariables();
  assert.match(model.feedbackMessage, /Colete todos/);
  model.robotX = 140;
  model.robotY = 130;
  assert.equal(model.collectVariableModules(), false);
  model.robotX = 60;
  model.robotY = 176;
  for (let i = 0; i < 19; i++) handlers.onMoveRobot(1);
  assert.equal(model.variableValue, 3);
  assert.ok(model.variableModules.every(module => module.collected));
  handlers.onSetVariableAnswer(2);
  handlers.onCheckVariables();
  assert.match(model.feedbackMessage, /não é igual a i/);
  assert.equal(model.isExitUnlocked(), false);
  handlers.onSetVariableAnswer(3);
  for (let i = 0; i < 17; i++) handlers.onMoveRobot(-1);
  assert.equal(model.variableValue, 3);
  handlers.onCheckVariables();
  assert.match(model.feedbackMessage, /terminal/);
  for (let i = 0; i < 17; i++) handlers.onMoveRobot(1);
  handlers.onCheckVariables();
  assert.equal(model.isExitUnlocked(), true);
  assert.equal(model.isPhaseComplete(6), false);
  assert.equal(model.isTransitioning, false);
  assert.equal(model.score, 0);
  controller.attachKeyboard();
  listeners.keydown({ key: 'd', preventDefault() {} });
  for (let i = 0; i < 50; i++) game.advance(16);
  listeners.keyup({ key: 'd' });
  assert.equal(model.isTransitioning, true);
  game.finish();
  assert.equal(model.isPhaseComplete(6), true);
  assert.equal(model.score, 100);
  controller.openMapPhase(6);
  assert.equal(model.robotX, 60);
  assert.equal(model.variableModules.length, 4);
  assert.equal(model.variableValue, 0);
  assert.equal(model.isExitUnlocked(), false);
});

test('all final layouts board and launch the robot to Earth', () => {
  for (let obstacle = 0; obstacle < 3; obstacle++) {
    for (let keyStation = 1; keyStation <= 2; keyStation++) {
      const game = makeFinalGame();
      const { model, controller, handlers } = game;
      unlockBefore(model, 7);
      controller.openMapPhase(7);
      model.bossObstacleSegment = obstacle;
      model.bossKeyStation = keyStation;
      const sequence = [];
      for (let segment = 0; segment < 3; segment++) {
        sequence.push(segment === obstacle ? 'PULAR' : 'AVANCAR');
        if (segment + 1 === keyStation) sequence.push('COLETAR');
      }
      sequence.push('DECOLAR');
      for (const command of sequence) handlers.onAddBossCommand(command);
      handlers.onRunBossSequence();
      assert.match(model.feedbackMessage, /terminal/);
      assert.equal(model.bossStatus, 'setup');
      for (let i = 0; i < 10; i++) handlers.onMoveRobot(1);
      assert.equal(model.robotX, 100);
      handlers.onRunBossSequence();
      assert.equal(model.bossStatus, 'running');
      assert.equal(model.isExitUnlocked(), false);
      game.advance(350);
      assert.equal(model.robotX, 150);
      assert.equal(model.robotY < 176, obstacle === 0);
      game.advance(350);
      for (let i = 0; i < 3; i++) game.advance(700);
      assert.equal(model.bossKeyCollected, true);
      assert.equal(model.robotX, 400);
      assert.equal(model.isExitUnlocked(), false);
      game.advance(250);
      assert.equal(model.bossLaunchProgress, 0.1);
      assert.match(model.feedbackMessage, /entrando na nave/);
      assert.equal(model.currentPhase, 7);
      assert.equal(model.isPhaseComplete(7), false);
      game.advance(1000);
      assert.equal(model.bossLaunchProgress, 0.5);
      assert.match(model.feedbackMessage, /Decolando para a Terra/);
      assert.equal(model.currentPhase, 7);
      controller.pressedKeys.add('d');
      game.advance(1250);
      assert.equal(model.bossStatus, 'solved');
      assert.equal(model.currentPhase, model.constructor.EARTH_PHASE);
      assert.equal(model.isPhaseComplete(7), true);
      assert.equal(model.score, 200);
      assert.equal(controller.pressedKeys.size, 0);
      assert.equal(model.areAllChallengesComplete(), true);
      handlers.onReturnFromEarth();
      assert.equal(model.currentPhase, 0);
      handlers.onVisitEarth();
      assert.equal(model.currentPhase, model.constructor.EARTH_PHASE);
      handlers.onOpenCertificate();
      assert.equal(model.currentPhase, 8);
      const previousLayout = model.previousBossLayout;
      controller.openMapPhase(7);
      assert.notEqual(model.previousBossLayout, previousLayout);
      assert.equal(model.robotX, 60);
      assert.equal(model.isExitUnlocked(), false);
      assert.equal(model.bossSequence.length, 0);
    }
  }
});

test('boss execution reports collisions and misplaced collection and permits retry', () => {
  const game = makeFinalGame();
  const { model, controller, handlers } = game;
  unlockBefore(model, 7);
  controller.openMapPhase(7);
  model.bossObstacleSegment = 0;
  model.bossKeyStation = 1;
  handlers.onMoveRobot(1);
  handlers.onMoveRobot(1);
  for (const command of ['AVANCAR', 'COLETAR', 'AVANCAR', 'AVANCAR', 'DECOLAR']) {
    handlers.onAddBossCommand(command);
  }
  handlers.onRunBossSequence();
  game.advance(350);
  assert.equal(model.bossStatus, 'failed');
  assert.match(model.feedbackMessage, /barreira/);
  assert.equal(model.battery, 85);
  assert.equal(model.isExitUnlocked(), false);
  handlers.onRetryBoss();
  assert.equal(model.robotX, 100);
  assert.equal(model.bossStatus, 'setup');
  assert.equal(model.bossSequence.length, 0);
  for (const command of ['COLETAR', 'PULAR', 'AVANCAR', 'AVANCAR', 'DECOLAR']) {
    handlers.onAddBossCommand(command);
  }
  handlers.onRunBossSequence();
  game.advance(700);
  assert.equal(model.bossStatus, 'failed');
  assert.match(model.feedbackMessage, /Não há chave/);
  assert.equal(model.battery, 70);
  handlers.onRetryBoss();
  for (const command of ['DECOLAR', 'PULAR', 'COLETAR', 'AVANCAR', 'AVANCAR']) {
    handlers.onAddBossCommand(command);
  }
  handlers.onRunBossSequence();
  game.advance(700);
  assert.equal(model.bossStatus, 'failed');
  assert.match(model.feedbackMessage, /antes de decolar/);
  assert.equal(model.isExitUnlocked(), false);
});

test('certificate remains locked until all seven phases are complete', () => {
  const model = new GameModel();
  for (let phase = 1; phase <= 6; phase++) model.markPhaseComplete(phase);

  assert.equal(model.areAllChallengesComplete(), false);
  model.markPhaseComplete(7);
  assert.equal(model.areAllChallengesComplete(), true);
});

test('completed phases cannot be duplicated', () => {
  const model = new GameModel();
  model.markPhaseComplete(3);
  model.markPhaseComplete(3);

  assert.deepEqual(Array.from(model.completedPhases), [3]);
});

test('phases unlock in order and completed phases remain available for replay', () => {
  const page = vm.createContext({});
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {} });
  model.started = true;
  assert.equal(model.isPhaseUnlocked(1), true);
  assert.equal(model.isPhaseUnlocked(0), false);
  assert.equal(model.isPhaseUnlocked(8), false);
  controller.getHandlers().onSelectPhase(7);
  assert.equal(model.currentPhase, 0);
  assert.match(model.feedbackMessage, /Fase 7 bloqueada.*fase 1/);

  for (let phase = 2; phase <= 7; phase++) {
    assert.equal(model.isPhaseUnlocked(phase), false);
    model.markPhaseComplete(phase - 1);
    assert.equal(model.isPhaseUnlocked(phase), true);
    assert.equal(model.isPhaseUnlocked(1), true);
    controller.getHandlers().onSelectPhase(phase);
    assert.equal(model.currentPhase, phase);
    controller.returnToMap(phase);
    assert.equal(model.isPhaseComplete(phase), true);
    if (phase < 7) model.completedPhases.pop();
  }
  controller.getHandlers().onSelectPhase(1);
  assert.equal(model.currentPhase, 1);
});

test('map selects the nearby phase using the robot center and requires confirmation', () => {
  let frame;
  let focused = false;
  const listeners = {};
  const page = vm.createContext({
    requestAnimationFrame: callback => { frame = callback; },
    window: { addEventListener: (event, handler) => { listeners[event] = handler; } }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const view = { render() {}, drawCanvas() {}, updateMapSelection() {}, canvas: { focus() { focused = true; } } };
  const controller = new page.GameController(model, view);
  controller.getHandlers().onStart('Ana', 'Turma B');
  assert.equal(model.getNearestMapPhase(), 1);
  model.robotX = 74 + 32 - 28;
  assert.equal(model.getNearestMapPhase(), 1);
  model.robotX++;
  assert.equal(model.getNearestMapPhase(), null);
  controller.getHandlers().onSelectNearestPhase();
  assert.equal(model.currentPhase, 0);
  assert.match(model.feedbackMessage, /Aproxime o robô/);

  model.robotX = 74 - 28;
  controller.attachKeyboard();
  controller.startMovementLoop();
  const button = { closest: selector => selector.startsWith('button') ? button : null };
  listeners.keydown({ key: 'd', target: button, preventDefault() {} });
  assert.equal(focused, true);
  for (let i = 0; i < 21; i++) frame();
  listeners.keyup({ key: 'd' });
  assert.equal(model.getNearestMapPhase(), 2);
  assert.equal(model.currentPhase, 0);
  const canvas = { closest: () => null };
  listeners.keydown({ key: 'Enter', target: canvas, preventDefault() {} });
  assert.equal(model.currentPhase, 0);
  assert.match(model.feedbackMessage, /Fase 2 bloqueada/);
  model.markPhaseComplete(1);
  listeners.keydown({ key: 'Enter', target: canvas, preventDefault() {} });
  assert.equal(model.currentPhase, 2);
  controller.returnToMap(2);
  assert.equal(model.getNearestMapPhase(), 2);
  controller.getHandlers().onMoveRobot(1);
  assert.equal(model.currentPhase, 0);
  controller.getHandlers().onSelectNearestPhase();
  assert.equal(model.currentPhase, 2);
});

test('a new page load starts a fresh game and preserves the local ranking', () => {
  const ranking = JSON.stringify([{ name: 'Ana', cohort: 'Turma B', battery: 90 }]);
  const storage = new Map([
    ['jogo-life-progress', JSON.stringify({
      studentName: 'Ana',
      started: true,
      currentPhase: 8,
      battery: 10,
      completedPhases: [1, 2, 3, 4, 5, 6, 7]
    })],
    ['jogo-life-leaderboard', ranking]
  ]);
  const localStorage = {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  const page = vm.createContext({ localStorage });
  vm.runInContext(`${source}\nthis.GameModel = GameModel;`, page);
  const model = new page.GameModel();

  assert.equal(model.started, false);
  assert.equal(model.studentName, '');
  assert.equal(model.currentPhase, 0);
  assert.equal(model.battery, 100);
  assert.equal(model.areAllChallengesComplete(), false);
  assert.equal(storage.has('jogo-life-progress'), false);
  assert.equal(model.getLeaderboard()[0].name, 'Ana');

  model.started = true;
  model.currentPhase = 4;
  model.markPhaseComplete(1);
  const reloaded = new page.GameModel();
  assert.equal(reloaded.started, false);
  assert.equal(reloaded.currentPhase, 0);
  assert.deepEqual(Array.from(reloaded.completedPhases), []);
  assert.equal(storage.get('jogo-life-leaderboard'), ranking);
});

test('game actions and keyboard releases do not save progress', () => {
  const storage = new Map();
  const listeners = {};
  const page = vm.createContext({
    localStorage: {
      getItem: key => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)
    },
    window: { addEventListener: (event, handler) => { listeners[event] = handler; } }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {} });
  controller.attachKeyboard();
  controller.getHandlers().onStart('Ana', 'Turma B');
  controller.getHandlers().onSelectPhase(1);
  listeners.keyup({ key: 'a' });

  assert.equal(model.currentPhase, 1);
  assert.equal(storage.has('jogo-life-progress'), false);
  controller.getHandlers().onRestart();
  assert.equal(model.started, false);
  assert.equal(storage.has('jogo-life-progress'), false);
});

test('keyboard shortcuts do not interfere with text inputs or button activation', () => {
  const listeners = {};
  const page = vm.createContext({
    window: { addEventListener: (event, handler) => { listeners[event] = handler; } }
  });
  const controllerSource = fs.readFileSync(require.resolve('../js/controller/GameController.js'), 'utf8');
  vm.runInContext(`${source}\n${controllerSource}\nthis.GameModel = GameModel; this.GameController = GameController;`, page);
  const model = new page.GameModel();
  const controller = new page.GameController(model, { render() {}, drawCanvas() {} });
  controller.attachKeyboard();

  const target = kind => ({
    closest(selector) {
      if (kind === 'input' && selector.startsWith('input')) return this;
      if (kind === 'button' && selector.startsWith('button')) return this;
      return null;
    }
  });
  const press = (key, kind) => {
    let prevented = false;
    listeners.keydown({ key, target: target(kind), preventDefault() { prevented = true; } });
    return prevented;
  };

  assert.equal(press(' ', 'input'), false);
  assert.equal(model.robotVelocityY, 0);
  model.started = true;
  assert.equal(press('a', 'input'), false);
  assert.equal(controller.pressedKeys.size, 0);
  assert.equal(press(' ', 'button'), false);
  assert.equal(press('Enter', 'button'), false);
  assert.equal(model.currentPhase, 0);
  assert.equal(press('d', 'button'), true);
  assert.equal(controller.pressedKeys.has('d'), true);
  listeners.blur();
  assert.equal(controller.pressedKeys.size, 0);
  assert.equal(press(' ', 'body'), true);
  assert.equal(model.robotState, 'jump');
  assert.equal(press('Enter', 'body'), true);
  assert.equal(model.currentPhase, 1);
});
