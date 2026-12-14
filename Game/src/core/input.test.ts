import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InputManager } from './input.js';

type Handler = (event: never) => void;

class FakeTarget {
  handlers = new Map<string, Handler>();
  removed: string[] = [];
  addEventListener(type: string, fn: Handler): void {
    this.handlers.set(type, fn);
  }
  removeEventListener(type: string): void {
    this.removed.push(type);
    this.handlers.delete(type);
  }
  fire(type: string, event: unknown): void {
    this.handlers.get(type)?.(event as never);
  }
}

class FakeCanvas extends FakeTarget {
  requestPointerLock = vi.fn((): Promise<void> | undefined => undefined);
  getBoundingClientRect(): DOMRect {
    return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  }
}

const BINDINGS: Record<string, string> = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  run: 'ShiftLeft',
  crouch: 'KeyC',
  interact: 'KeyE',
  flashlight: 'KeyF',
  phone: 'KeyQ',
  journal: 'KeyTab',
  pause: 'Escape'
};

function setup(runToggle = false) {
  const canvas = new FakeCanvas();
  const win = new FakeTarget();
  const doc = new FakeTarget() as FakeTarget & {
    pointerLockElement: unknown;
    exitPointerLock: ReturnType<typeof vi.fn>;
    hidden: boolean;
    fullscreenElement: unknown;
  };
  doc.pointerLockElement = null;
  doc.exitPointerLock = vi.fn(() => { doc.pointerLockElement = null; });
  doc.hidden = false;
  doc.fullscreenElement = null;
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', {
    getGamepads: () => [],
    userActivation: { isActive: true }
  });
  const manager = new InputManager();
  manager.initialize(canvas as unknown as HTMLCanvasElement, BINDINGS, runToggle);
  return { manager, canvas, win, doc };
}

function keyEvent(code: string, repeat = false): Record<string, unknown> {
  return { code, repeat, preventDefault: vi.fn() };
}

describe('InputManager', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('keydown/keyup memetakan aksi dan tepi tekan/lepas tercatat di update', () => {
    const { manager, win } = setup();
    win.fire('keydown', keyEvent('KeyW'));
    expect(manager.isPressed('forward')).toBe(true);
    manager.update();
    expect(manager.isJustPressed('forward')).toBe(true);
    manager.update();
    expect(manager.isJustPressed('forward')).toBe(false);
    win.fire('keyup', keyEvent('KeyW'));
    expect(manager.isPressed('forward')).toBe(false);
    manager.update();
    expect(manager.isJustReleased('forward')).toBe(true);
    // Repeat diabaikan.
    win.fire('keydown', keyEvent('KeyW', true));
    expect(manager.isPressed('forward')).toBe(false);
  });

  it('mode lari sekali tekan men-toggle dan setRunToggle melepas latch', () => {
    const { manager, win } = setup(true);
    win.fire('keydown', keyEvent('ShiftLeft'));
    expect(manager.isPressed('run')).toBe(true);
    manager.update();
    win.fire('keyup', keyEvent('ShiftLeft'));
    expect(manager.isPressed('run')).toBe(true);
    manager.setRunToggle(false);
    expect(manager.isPressed('run')).toBe(false);
    manager.update();
    expect(manager.isJustReleased('run')).toBe(true);
    manager.setRunToggle(false);
  });

  it('rebind melepas aksi yang sedang dipegang dan memetakan ulang', () => {
    const { manager, win } = setup();
    win.fire('keydown', keyEvent('KeyW'));
    expect(manager.isPressed('forward')).toBe(true);
    manager.rebind({ ...BINDINGS, forward: 'KeyT' });
    expect(manager.isPressed('forward')).toBe(false);
    win.fire('keyup', keyEvent('KeyW'));
    win.fire('keydown', keyEvent('KeyT'));
    expect(manager.isPressed('forward')).toBe(true);
  });

  it('klik kiri meminta pointer lock, klik kedua saat pending diabaikan, lockchange menyelaraskan', () => {
    const { manager, canvas, doc } = setup();
    canvas.fire('mousedown', { button: 0 });
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);
    canvas.fire('mousedown', { button: 0 });
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);

    const seen: boolean[] = [];
    const off = manager.onPointerLockChange(locked => seen.push(locked));
    doc.pointerLockElement = canvas;
    doc.fire('pointerlockchange', {});
    expect(manager.isPointerLocked()).toBe(true);
    expect(seen).toEqual([true]);

    // Mouse move saat terkunci menumpuk delta; getMouseDelta mengurasnya.
    const win = (globalThis as unknown as { window: FakeTarget }).window;
    win.fire('mousemove', { movementX: 5, movementY: -3 });
    expect(manager.getMouseDelta()).toEqual([5, -3]);
    expect(manager.getMouseDelta()).toEqual([0, 0]);
    off();
  });

  it('klik kanan menyalakan senter, wheel dan contextmenu dicegah', () => {
    const { manager, canvas, win } = setup();
    canvas.fire('mousedown', { button: 2 });
    expect(manager.isPressed('flashlight')).toBe(true);
    win.fire('mouseup', { button: 2 });
    expect(manager.isPressed('flashlight')).toBe(false);
    const wheel = { preventDefault: vi.fn() };
    canvas.fire('wheel', wheel);
    expect(wheel.preventDefault).toHaveBeenCalled();
    const ctx = { preventDefault: vi.fn() };
    canvas.fire('contextmenu', ctx);
    expect(ctx.preventDefault).toHaveBeenCalled();
  });

  it('penolakan pointer lock dari klik menunda percobaan ulang', async () => {
    const { manager, canvas, doc } = setup();
    canvas.requestPointerLock.mockImplementation(() => Promise.reject(new Error('ditolak')));
    canvas.fire('mousedown', { button: 0 });
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalled());
    expect(manager.isPointerLocked()).toBe(false);
    (console.warn as ReturnType<typeof vi.fn>).mockClear();
    doc.fire('pointerlockerror', {});
    // Penolakan kedua bukan dari klik lagi (flag klik sudah dikonsumsi):
    // cabang generiknya memperingatkan ajakan mengklik kanvas.
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('otomatis ditolak'));
  });

  it('requestPointerLockIfActivated hanya jalan saat aktivasi pengguna ada', () => {
    const { manager, canvas } = setup();
    vi.stubGlobal('navigator', { getGamepads: () => [], userActivation: { isActive: false } });
    manager.requestPointerLockIfActivated();
    expect(canvas.requestPointerLock).not.toHaveBeenCalled();
    vi.stubGlobal('navigator', { getGamepads: () => [], userActivation: { isActive: true } });
    manager.requestPointerLockIfActivated();
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);
  });

  it('exitPointerLock hanya saat canvas yang terkunci; fullscreen keluar melepaskannya', () => {
    const { manager, canvas, doc } = setup();
    manager.exitPointerLock();
    expect(doc.exitPointerLock).not.toHaveBeenCalled();
    doc.pointerLockElement = canvas;
    doc.fire('pointerlockchange', {});
    doc.fullscreenElement = null;
    doc.fire('fullscreenchange', {});
    expect(doc.exitPointerLock).toHaveBeenCalled();
  });

  it('blur jendela dan visibilitychange melepas semua tombol tertahan', () => {
    const { manager, win, doc } = setup();
    win.fire('keydown', keyEvent('KeyW'));
    win.fire('blur', {});
    expect(manager.isPressed('forward')).toBe(false);

    win.fire('keydown', keyEvent('KeyW'));
    doc.hidden = true;
    doc.fire('visibilitychange', {});
    expect(manager.isPressed('forward')).toBe(false);
  });

  it('gamepad: stik dan tombol, lalu cabut melepas gamepad saja', () => {
    const { manager, win } = setup();
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    buttons[0]!.pressed = true; // interact
    buttons[7]!.pressed = true; // run
    buttons[2]!.pressed = true; // minta pointer lock
    const pad = { connected: true, axes: [-1, 0], buttons };
    vi.stubGlobal('navigator', { getGamepads: () => [pad], userActivation: { isActive: true } });

    // Keyboard menahan maju; gamepad menahan kiri & interact & lari.
    win.fire('keydown', keyEvent('KeyW'));
    manager.update();
    expect(manager.isPressed('left')).toBe(true);
    expect(manager.isPressed('interact')).toBe(true);
    expect(manager.isRunning()).toBe(true);
    expect(manager.isPressed('forward')).toBe(true);

    vi.stubGlobal('navigator', { getGamepads: () => [null], userActivation: { isActive: true } });
    manager.update();
    expect(manager.isPressed('left')).toBe(false);
    expect(manager.isPressed('forward')).toBe(true);
  });

  it('binding gamepad dari pengaturan dipakai dan nilai asing ditolak', () => {
    const { manager } = setup();
    manager.setGamepadBindings({ interact: 99, run: -1, crouch: 1.5 });
    manager.setGamepadBindings({ interact: 5 });
    manager.setGamepadBindings(undefined);
    const internals = manager as unknown as { gamepadBindings: Record<string, number> };
    expect(internals.gamepadBindings.interact).toBe(5);
    expect(internals.gamepadBindings.run).toBe(7);
    expect(internals.gamepadBindings.crouch).toBe(6);
  });

  it('sentuh: joystick kiri bergerak dan lari di tepi, sentuh kanan menoleh dan tap menjadi interact', () => {
    const { manager, canvas } = setup();
    manager.setJoystickSize(120);
    manager.setJoystickSide('left');

    canvas.fire('touchstart', { preventDefault: vi.fn(), changedTouches: [{ identifier: 7, clientX: 100, clientY: 100 }] });
    canvas.fire('touchmove', { preventDefault: vi.fn(), changedTouches: [{ identifier: 7, clientX: 220, clientY: 100 }] });
    expect(manager.getMovementVector()).toEqual([1, 0]);
    expect(manager.isRunning()).toBe(true);
    canvas.fire('touchend', { changedTouches: [{ identifier: 7, clientX: 220, clientY: 100 }] });
    expect(manager.isRunning()).toBe(false);
    expect(manager.getMovementVector()).toEqual([0, 0]);

    canvas.fire('touchstart', { preventDefault: vi.fn(), changedTouches: [{ identifier: 8, clientX: 600, clientY: 100 }] });
    canvas.fire('touchmove', { preventDefault: vi.fn(), changedTouches: [{ identifier: 8, clientX: 630, clientY: 110 }] });
    expect(manager.getTouchDelta()).toEqual([30, 10]);
    canvas.fire('touchend', { changedTouches: [{ identifier: 8, clientX: 630, clientY: 110 }] });
    // Gerakan 31px bukan tap cepat: interact tidak antre.
    manager.update();
    expect(manager.isPressed('interact')).toBe(false);

    // Tap cepat tanpa geser di sisi kanan: update berikutnya menekan interact sesaat.
    canvas.fire('touchstart', { preventDefault: vi.fn(), changedTouches: [{ identifier: 9, clientX: 600, clientY: 100 }] });
    canvas.fire('touchend', { changedTouches: [{ identifier: 9, clientX: 601, clientY: 100 }] });
    manager.update();
    expect(manager.isPressed('interact')).toBe(true);
    manager.update();
    expect(manager.isPressed('interact')).toBe(false);
  });

  it('touchcancel melepas joystick; sisi joystick kanan menukar peran; queueInteract dan toggleTouchRun', () => {
    const { manager, canvas } = setup();
    manager.setJoystickSide('right');
    canvas.fire('touchstart', { preventDefault: vi.fn(), changedTouches: [{ identifier: 3, clientX: 100, clientY: 100 }] });
    // Di sisi kanan-joystick, sentuhan kiri adalah jari menoleh: delta terkumpul.
    canvas.fire('touchmove', { preventDefault: vi.fn(), changedTouches: [{ identifier: 3, clientX: 120, clientY: 100 }] });
    expect(manager.getTouchDelta()).toEqual([20, 0]);
    canvas.fire('touchcancel', { changedTouches: [{ identifier: 3, clientX: 120, clientY: 100 }] });
    expect(manager.getTouchDelta()).toEqual([0, 0]);

    manager.queueInteract();
    manager.update();
    expect(manager.isPressed('interact')).toBe(true);
    manager.update();
    expect(manager.isPressed('interact')).toBe(false);

    expect(manager.toggleTouchRun()).toBe(true);
    expect(manager.isRunning()).toBe(true);
    expect(manager.toggleTouchRun()).toBe(false);
  });

  it('setLookEnabled mematikan akumulasi delta dan membuang yang lama', () => {
    const { manager, canvas, doc } = setup();
    doc.pointerLockElement = canvas;
    doc.fire('pointerlockchange', {});
    const win = (globalThis as unknown as { window: FakeTarget }).window;
    win.fire('mousemove', { movementX: 9, movementY: 9 });
    expect(manager.isLookEnabled()).toBe(true);
    manager.setLookEnabled(false);
    expect(manager.getMouseDelta()).toEqual([0, 0]);
    win.fire('mousemove', { movementX: 5, movementY: 5 });
    expect(manager.getMouseDelta()).toEqual([0, 0]);
    manager.setLookEnabled(true);
    win.fire('mousemove', { movementX: 2, movementY: 1 });
    expect(manager.getMouseDelta()).toEqual([2, 1]);
    manager.setLookEnabled(true);
  });

  it('vektor gerak keyboard diagonal ternormalisasi dan joystick kecil terabaikan', () => {
    const { manager, canvas, win } = setup();
    win.fire('keydown', keyEvent('KeyW'));
    win.fire('keydown', keyEvent('KeyD'));
    const [x, z] = manager.getMovementVector();
    expect(Math.hypot(x, z)).toBeCloseTo(1);
    expect(x).toBeGreaterThan(0);
    expect(z).toBeLessThan(0);

    const fresh = setup();
    fresh.canvas.fire('touchstart', { preventDefault: vi.fn(), changedTouches: [{ identifier: 5, clientX: 100, clientY: 100 }] });
    fresh.canvas.fire('touchmove', { preventDefault: vi.fn(), changedTouches: [{ identifier: 5, clientX: 104, clientY: 100 }] });
    expect(fresh.manager.getMovementVector()).toEqual([0, 0]);
    void canvas;
  });

  it('subscribe menerima state tiap update dan unsubscribe berhenti', () => {
    const { manager } = setup();
    let calls = 0;
    const off = manager.subscribe(() => { calls++; });
    manager.update();
    off();
    manager.update();
    expect(calls).toBe(1);
    expect(manager.getState().pointerLocked).toBe(false);
  });

  it('gamepadconnected/disconnected hanya mencatat log', () => {
    const { win } = setup();
    const log = vi.mocked(console.log);
    win.fire('gamepadconnected', { gamepad: { id: 'Pad X' } });
    win.fire('gamepaddisconnected', { gamepad: { id: 'Pad X' } });
    expect(log).toHaveBeenCalledWith('Gamepad connected:', 'Pad X');
    expect(log).toHaveBeenCalledWith('Gamepad disconnected:', 'Pad X');
  });

  it('getGamepads yang melempar diperlakukan sebagai tanpa gamepad', () => {
    const { manager } = setup();
    vi.stubGlobal('navigator', { getGamepads: () => { throw new Error('gamepad boom'); }, userActivation: { isActive: true } });
    expect(() => manager.update()).not.toThrow();
  });

  it('requestPointerLock yang melempar sinkron ditangkap handler error', () => {
    const { canvas } = setup();
    canvas.requestPointerLock.mockImplementation(() => { throw new Error('ditolak sinkron'); });
    expect(() => canvas.fire('mousedown', { button: 0 })).not.toThrow();
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('pointer lock ditolak'));
  });

  it('blur menyelaraskan flag pointer lock yang terlewat', () => {
    const { manager, canvas, win, doc } = setup();
    doc.pointerLockElement = canvas;
    doc.fire('pointerlockchange', {});
    expect(manager.isPointerLocked()).toBe(true);
    doc.pointerLockElement = null;
    win.fire('blur', {});
    expect(manager.isPointerLocked()).toBe(false);
  });

  it('dispose melepas semua listener yang terpasang', () => {
    const { manager, canvas, win, doc } = setup();
    win.fire('keydown', keyEvent('KeyW'));
    manager.dispose();
    expect(canvas.removed.length).toBeGreaterThan(0);
    expect(win.removed).toContain('keydown');
    expect(doc.removed).toContain('pointerlockchange');
    expect(manager.isPressed('forward')).toBe(false);
  });
});
