const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

const modelSource = fs.readFileSync(require.resolve('../js/model/GameModel.js'), 'utf8');
const viewSource = fs.readFileSync(require.resolve('../js/view/GameView.js'), 'utf8');

test('movement instructions appear on the start screen while phases keep their objectives', () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  const panel = { innerHTML: '', querySelectorAll: () => [] };
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': panel,
    'hud-phase': {},
    'hud-energy': {}
  };
  const page = vm.createContext({
    document: { getElementById: id => elements[id] || (elements[id] = {}) }
  });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();

  view.render(model, {});
  assert.match(panel.innerHTML, /A\/D.*andar/);
  assert.match(panel.innerHTML, /espaço.*pular/);
  assert.match(panel.innerHTML, /aproxime-se de uma fase e pressione Enter/);

  model.started = true;
  for (const [phase, objective] of [
    [1, /bater nos blocos/],
    [2, /ponte está abaixada/],
    [4, /saída do circuito valer 1/]
  ]) {
    model.currentPhase = phase;
    view.render(model, {});
    assert.match(panel.innerHTML, objective);
    assert.doesNotMatch(panel.innerHTML, /A\/D|seta para cima|espaço/i);
    assert.match(panel.innerHTML, /ANDAR/);
    assert.match(panel.innerHTML, /PULAR/);
  }
});

test('logic phase explains the goal and operators for each circuit', () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  const panel = { innerHTML: '', querySelectorAll: () => [] };
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': panel,
    'hud-phase': {},
    'hud-energy': {}
  };
  const page = vm.createContext({
    document: { getElementById: id => elements[id] || (elements[id] = {}) }
  });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();
  model.currentPhase = 4;

  for (let circuit = 0; circuit < page.GameModel.LOGIC_CHALLENGES.length; circuit++) {
    model.logicChallenge = circuit;
    view.render(model, {});
    assert.ok(panel.innerHTML.includes(page.GameModel.LOGIC_CHALLENGES[circuit].label));
    assert.match(panel.innerHTML, /baixar a ponte e atravessá-la/);
    assert.match(panel.innerHTML, /0 = desligado; 1 = ligado/);
    assert.match(panel.innerHTML, /as duas condições devem ser 1/);
    assert.match(panel.innerHTML, /pelo menos uma deve ser 1/);
    assert.match(panel.innerHTML, /Resolva os parênteses primeiro/);
  }
});

test('map displays locked phases and updates the nearby selection and controls', () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  const panel = { innerHTML: '', querySelectorAll: () => [] };
  let canvasFocused = false;
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx, focus: () => { canvasFocused = true; } },
    'ui-panel': panel, 'hud-phase': {}, 'hud-energy': {}
  };
  const page = vm.createContext({
    document: { getElementById: id => elements[id] || (elements[id] = {}) }
  });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();
  let direction;
  let confirmed = false;
  model.started = true;
  model.robotX = 46;
  view.render(model, {
    onMoveRobot: value => { direction = value; },
    onSelectNearestPhase: () => { confirmed = true; }
  });
  assert.match(panel.innerHTML, /data-map-phase="2" disabled/);
  assert.match(panel.innerHTML, /data-map-phase="7" disabled/);
  assert.match(elements['map-selection'].textContent, /Fase próxima: 1 - Binário/);
  assert.match(elements['btn-map-open'].textContent, /ENTRAR NA FASE 1/);
  elements['btn-map-right'].onclick({ detail: 1 });
  assert.equal(direction, 1);
  assert.equal(canvasFocused, true);

  model.robotX = 127;
  view.updateMapSelection(model);
  assert.match(elements['map-selection'].textContent, /2 - Fluxograma \(bloqueada\)/);
  assert.match(elements['btn-map-open'].textContent, /FASE 2 BLOQUEADA/);
  elements['btn-map-open'].onclick();
  assert.equal(confirmed, true);
  model.markPhaseComplete(1);
  view.updateMapSelection(model);
  assert.match(elements['btn-map-open'].textContent, /ENTRAR NA FASE 2/);
  model.robotX = 79;
  view.updateMapSelection(model);
  assert.equal(elements['btn-map-open'].disabled, true);
  assert.match(elements['map-selection'].textContent, /Aproxime/);
});

test('lowered bridge surface is level with the grounded robot feet', () => {
  const drawing = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => drawing.push([key, ...args]);
    }
  });
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': {},
    'hud-phase': {},
    'hud-energy': {}
  };
  const page = vm.createContext({ document: { getElementById: id => elements[id] } });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();
  let robot;
  view.drawRobot = (...args) => { robot = args; };
  model.currentPhase = 2;
  model.bridgeLowered = true;
  model.robotX = 220;
  view.drawCanvas(model);

  const bridge = drawing.find(call => call[0] === 'fillRect' && call[1] === 200 && call[3] === 100 && call[4] === 12);
  assert.ok(bridge);
  assert.equal(bridge[2], robot[1] + 64);
});

test('phases 5 to 7 draw their scenes and render their corresponding controls', () => {
  const drawing = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => drawing.push([key, ...args]);
    }
  });

  const panel = { innerHTML: '', querySelectorAll: () => [] };
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': panel,
    'hud-phase': {},
    'hud-energy': {}
  };
  const document = {
    getElementById(id) {
      if (!elements[id]) elements[id] = {};
      return elements[id];
    }
  };
  const page = vm.createContext({ document });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();

  for (const [phase, control, title, scene] of [
    [5, 'btn-check-loop', 'REPETIÇÃO NA TRILHA', ['fillRect', 240, 220, 26, 20]],
    [6, 'btn-loop-confirm', 'PAINEL DE VARIÁVEIS', ['fillRect', 455, 178, 55, 62]],
    [7, 'btn-boss-run', 'BOSS CODIFICADO', ['fillRect', 475, 185, 35, 55]]
  ]) {
    model.currentPhase = phase;
    if (phase === 6) model.startVariableChallenge();
    if (phase === 7) model.startBossChallenge();
    drawing.length = 0;
    view.render(model, {});
    assert.match(panel.innerHTML, new RegExp(title));
    assert.match(panel.innerHTML, new RegExp(control));
    assert.equal(typeof elements[control].onclick, 'function');
    assert.ok(drawing.some(call => JSON.stringify(call) === JSON.stringify(scene)));
    if (phase >= 6) {
      assert.match(panel.innerHTML, /ANDAR/);
      assert.match(panel.innerHTML, /PULAR/);
    }
    if (phase === 6) {
      assert.match(panel.innerHTML, /aumenta 1 a cada módulo/);
      assert.match(panel.innerHTML, /data-variable-answer/);
    }
    if (phase === 7) {
      assert.match(panel.innerHTML, /5 comandos/);
      assert.match(panel.innerHTML, /PULAR na barreira/);
      assert.match(panel.innerHTML, /posição da chave/);
    }
  }
});

test('exit bridge shows raised and lowered states at ground level', () => {
  const drawing = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => drawing.push([key, ...args]);
    }
  });
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': {}, 'hud-phase': {}, 'hud-energy': {}
  };
  const page = vm.createContext({ document: { getElementById: id => elements[id] } });
  vm.runInContext(`${viewSource}\nthis.GameView = GameView;`, page);
  const view = new page.GameView();
  view.drawExitBridge(false);
  assert.ok(drawing.some(call => JSON.stringify(call) === JSON.stringify(['fillRect', 520, 160, 12, 80])));
  assert.ok(drawing.some(call => call[0] === 'fillText' && call[1] === 'LEVANTADA'));
  drawing.length = 0;
  view.drawExitBridge(true);
  assert.ok(drawing.some(call => JSON.stringify(call) === JSON.stringify(['fillRect', 520, 240, 120, 12])));
  assert.ok(drawing.some(call => call[0] === 'fillText' && call[1] === 'ATRAVESSE'));
});

test('the robot boards before the ship takes off and no bridge appears in phase 7', () => {
  const drawing = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => drawing.push([key, ...args]);
    }
  });
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': {}, 'hud-phase': {}, 'hud-energy': {}
  };
  const page = vm.createContext({ document: { getElementById: id => elements[id] } });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();
  let ship;
  let robotCalls = 0;
  view.drawSpaceship = (...args) => { ship = args; };
  view.drawRobot = () => { robotCalls++; };
  view.drawExitBridge = () => { throw new Error('Final phase should not draw a bridge'); };
  model.currentPhase = 7;
  model.bossStatus = 'running';
  model.bossSequence = ['DECOLAR'];
  model.bossKeyCollected = true;
  model.bossStepFromX = 400;
  model.bossLaunchProgress = 0.2;
  view.drawCanvas(model);
  assert.deepEqual(ship, [380, 150, false, false]);
  assert.equal(robotCalls, 1);
  assert.ok(drawing.some(call => call[0] === 'scale' && call[1] === 0.5 && call[2] === 0.5));

  model.bossLaunchProgress = 0.7;
  robotCalls = 0;
  view.drawCanvas(model);
  assert.ok(ship[1] < 150);
  assert.equal(ship[2], true);
  assert.equal(ship[3], true);
  assert.equal(robotCalls, 0);
});

test('Earth shows a locked certificate until all phases are complete', () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  const panel = { innerHTML: '', querySelectorAll: () => [] };
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': panel, 'hud-phase': {}, 'hud-energy': {}
  };
  const page = vm.createContext({
    document: { getElementById: id => elements[id] || (elements[id] = {}) }
  });
  vm.runInContext(`${modelSource}\n${viewSource}\nthis.GameModel = GameModel; this.GameView = GameView;`, page);
  const model = new page.GameModel();
  const view = new page.GameView();
  let opened = false;
  let returned = false;
  const handlers = { onOpenCertificate: () => { opened = true; }, onReturnFromEarth: () => { returned = true; } };
  model.currentPhase = page.GameModel.EARTH_PHASE;
  model.markPhaseComplete(7);
  view.render(model, handlers);
  assert.equal(elements['hud-phase'].textContent, 'TERRA');
  assert.match(panel.innerHTML, /conclua 6 fases restantes/);
  assert.match(panel.innerHTML, /CERTIFICADO BLOQUEADO/);
  assert.match(panel.innerHTML, /id="btn-earth-certificate"[^>]*disabled/);
  elements['btn-earth-map'].onclick();
  assert.equal(returned, true);

  for (let phase = 1; phase <= 6; phase++) model.markPhaseComplete(phase);
  view.render(model, handlers);
  assert.match(panel.innerHTML, /Seu certificado está pronto/);
  assert.match(panel.innerHTML, /ABRIR CERTIFICADO/);
  assert.doesNotMatch(panel.innerHTML, /id="btn-earth-certificate"[^>]*disabled/);
  elements['btn-earth-certificate'].onclick();
  assert.equal(opened, true);
});

test('certificate keeps the robot clear of bounded text and fits long names', () => {
  const textCalls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === 'measureText') return text => ({ width: text.length * 14 });
      if (key === 'fillText') return (...args) => textCalls.push(args);
      if (key in target) return target[key];
      return () => {};
    }
  });
  const elements = {
    'game-canvas': { width: 640, height: 320, getContext: () => ctx },
    'ui-panel': {},
    'hud-phase': {},
    'hud-energy': {}
  };
  const page = vm.createContext({ document: { getElementById: id => elements[id] } });
  vm.runInContext(`${viewSource}\nthis.GameView = GameView;`, page);
  const view = new page.GameView();
  let robot;
  view.drawRobot = (...args) => { robot = args; };
  const name = 'Ana Beatriz de Oliveira Almeida dos Santos';
  view.drawCertificateCanvas({ studentName: name, cohort: 'Turma B' });

  assert.deepEqual(robot, [65, 210, 'celebrate']);
  assert.ok(textCalls.every(([, x, , maxWidth]) => x >= 165 && x + maxWidth <= 595));
  const nameLines = textCalls.filter(([, , y]) => y === 164 || y === 190);
  assert.equal(nameLines.length, 2);
  assert.equal(nameLines.map(([text]) => text).join(' '), name.toUpperCase());
  assert.ok(textCalls.some(([text, , y]) => text.startsWith('Habilidades:') && y > 190));
});
