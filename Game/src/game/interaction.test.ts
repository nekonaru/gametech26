import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InteractionManager } from './interaction.js';
import { gameState } from './state.js';
import { eventBus } from '../core/events.js';
import { scriptRunner } from './scriptRunner.js';

function setup() {
  const manager = new InteractionManager();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
  camera.position.set(0, 0, 0);
  manager.setCamera(camera);
  manager.setWorldObjects([]);
  return { manager, scene, camera };
}

function meshAt(scene: THREE.Object3D, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
  mesh.position.set(x, y, z);
  scene.add(mesh);
  mesh.updateWorldMatrix(true, false);
  return mesh;
}

interface PromptEvent { text: string; show: boolean; goal?: boolean }

function capturePrompts(): { seen: PromptEvent[]; off: () => void } {
  const seen: PromptEvent[] = [];
  const off = eventBus.on('hud:interactionPrompt', (data: PromptEvent) => seen.push(data));
  return { seen, off };
}

describe('InteractionManager', () => {
  beforeEach(() => {
    gameState.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('target lurus di depan kamera memancarkan prompt', () => {
    const { manager, scene } = setup();
    const mesh = meshAt(scene, 0, 0, -2);
    manager.registerInteractable({ id: 'meja', mesh, prompt: 'Buka laci', onInteract: () => {} });
    const { seen, off } = capturePrompts();
    manager.update();
    off();
    expect(manager.getCurrentTarget()?.id).toBe('meja');
    expect(mesh.userData.interactableId).toBe('meja');
    expect(seen).toEqual([expect.objectContaining({ text: 'Buka laci', show: true, goal: false })]);
  });

  it('melewatkan kondisi mati, tanpa parent, jarak, dan di luar kerucut pandang', () => {
    const { manager, scene } = setup();
    const noParent = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
    noParent.position.set(0, 0, -2);
    manager.registerInteractable({ id: 'tanpa_parent', mesh: noParent, prompt: 'X', onInteract: () => {}, condition: () => true });
    manager.registerInteractable({ id: 'kondisi_mati', mesh: meshAt(scene, 0, 0, -2), prompt: 'X', onInteract: () => {}, condition: () => false });
    manager.registerInteractable({ id: 'terlalu_jauh', mesh: meshAt(scene, 0, 0, -10), prompt: 'X', onInteract: () => {}, distance: 3 });
    manager.registerInteractable({ id: 'di_belakang', mesh: meshAt(scene, 0, 0, 2), prompt: 'X', onInteract: () => {} });
    manager.registerInteractable({ id: 'terlalu_dekat', mesh: meshAt(scene, 0, 0, -0.03), prompt: 'X', onInteract: () => {} });
    const { seen, off } = capturePrompts();
    manager.update();
    off();
    expect(manager.getCurrentTarget()).toBeNull();
    // Target tidak pernah berubah dari null, jadi tidak ada emisi prompt.
    expect(seen).toEqual([]);
  });

  it('goal boolean dan fungsi dinamis ikut di prompt; prompt berubah saat target sama', () => {
    const { manager, scene } = setup();
    let goalActive = false;
    manager.registerInteractable({
      id: 'pintu', mesh: meshAt(scene, 0, 0, -2), prompt: 'Buka pintu',
      onInteract: () => {}, goal: () => goalActive
    });
    const { seen, off } = capturePrompts();
    manager.update();
    expect(seen.at(-1)).toMatchObject({ goal: false });
    goalActive = true;
    const stored = manager.getInteractable('pintu')!;
    stored.prompt = 'Tutup pintu';
    manager.update();
    expect(seen.at(-1)).toEqual({ text: 'Tutup pintu', show: true, goal: true });
    // Tanpa perubahan: tidak ada emisi tambahan.
    const count = seen.length;
    manager.update();
    expect(seen).toHaveLength(count);
    off();
  });

  it('target terhalang dinding dunia terlewat; collider nonaktif tidak menghalangi', () => {
    const { manager, scene } = setup();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.2));
    wall.position.set(0, 0, -1);
    scene.add(wall);
    wall.updateWorldMatrix(true, false);
    const targetMesh = meshAt(scene, 0, 0, -2);
    manager.registerInteractable({ id: 'di_balik', mesh: targetMesh, prompt: 'Lihat', onInteract: () => {} });
    manager.setWorldObjects([wall]);
    manager.update();
    expect(manager.getCurrentTarget()).toBeNull();

    wall.userData.colliderEnabled = false;
    manager.update();
    expect(manager.getCurrentTarget()?.id).toBe('di_balik');

    // Target lepas dari scene: update berikutnya mengosongkan target.
    targetMesh.removeFromParent();
    manager.update();
    expect(manager.getCurrentTarget()).toBeNull();
  });

  it('update tanpa kamera atau saat nonaktif tidak menargetkan apa pun', () => {
    const manager = new InteractionManager();
    const scene = new THREE.Scene();
    manager.registerInteractable({ id: 'a', mesh: meshAt(scene, 0, 0, -2), prompt: 'A', onInteract: () => {} });
    manager.update();
    expect(manager.getCurrentTarget()).toBeNull();

    const { manager: m2, scene: s2 } = setup();
    m2.registerInteractable({ id: 'b', mesh: meshAt(s2, 0, 0, -2), prompt: 'B', onInteract: () => {} });
    m2.setEnabled(false);
    m2.update();
    expect(m2.getCurrentTarget()).toBeNull();
  });

  it('setEnabled(false) membersihkan target aktif dan prompt', () => {
    const { manager, scene } = setup();
    manager.registerInteractable({ id: 'a', mesh: meshAt(scene, 0, 0, -2), prompt: 'A', onInteract: () => {} });
    const { seen, off } = capturePrompts();
    manager.update();
    expect(manager.getCurrentTarget()?.id).toBe('a');
    manager.setEnabled(false);
    expect(manager.getCurrentTarget()).toBeNull();
    expect(seen.at(-1)).toEqual({ text: '', show: false });
    off();
  });

  it('interact menjalankan onInteract dan once menghapusnya dari registri', async () => {
    const { manager, scene } = setup();
    const onInteract = vi.fn(async () => {});
    const mesh = meshAt(scene, 0, 0, -2);
    manager.registerInteractable({ id: 'sekali', mesh, prompt: 'Ambil', onInteract, once: true });
    manager.update();
    await manager.interact();
    expect(onInteract).toHaveBeenCalledTimes(1);
    expect(manager.getInteractable('sekali')).toBeUndefined();
    expect(mesh.parent).toBeNull();
  });

  it('interact ditahan saat dialog berjalan atau rantai operasi sibuk', async () => {
    const { manager, scene } = setup();
    const onInteract = vi.fn(async () => {});
    manager.registerInteractable({ id: 'a', mesh: meshAt(scene, 0, 0, -2), prompt: 'A', onInteract });
    manager.update();
    gameState.update({ inDialog: true });
    await manager.interact();
    expect(onInteract).not.toHaveBeenCalled();

    gameState.update({ inDialog: false });
    const busy = vi.spyOn(scriptRunner, 'isOpsBusy').mockReturnValue(true);
    await manager.interact();
    expect(onInteract).not.toHaveBeenCalled();
    busy.mockRestore();

    await manager.interact();
    expect(onInteract).toHaveBeenCalledTimes(1);
  });

  it('event register, check, use, dan unregister bekerja', async () => {
    const { manager, scene } = setup();
    const onInteract = vi.fn(async () => {});
    const mesh = meshAt(scene, 0, 0, -2);
    eventBus.emit('interactable:register', { id: 'lewat_event', mesh, prompt: 'Lewat Event', onInteract });
    expect(manager.getInteractable('lewat_event')).toBeDefined();

    eventBus.emit('interaction:check', {});
    expect(manager.getCurrentTarget()?.id).toBe('lewat_event');

    eventBus.emit('interaction:use', 'lewat_event');
    // Semua manajer dari tes sebelumnya ikut berlangganan event yang sama.
    await vi.waitFor(() => expect(onInteract).toHaveBeenCalled());
    eventBus.emit('interaction:use', 'tidak_ada');

    const { seen, off } = capturePrompts();
    eventBus.emit('interactable:unregister', 'lewat_event');
    off();
    expect(manager.getInteractable('lewat_event')).toBeUndefined();
    expect(manager.getCurrentTarget()).toBeNull();
    expect(seen.at(-1)).toEqual({ text: '', show: false });
  });

  it('createInteractableFromMesh dan clear bekerja', () => {
    const { manager, scene } = setup();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
    mesh.position.set(0, 0, -2);
    scene.add(mesh);
    manager.createInteractableFromMesh(mesh, 'dari_mesh', 'Dari Mesh', () => {});
    expect(manager.getInteractable('dari_mesh')?.prompt).toBe('Dari Mesh');
    manager.update();
    expect(manager.getCurrentTarget()?.id).toBe('dari_mesh');
    manager.clear();
    expect(manager.getInteractable('dari_mesh')).toBeUndefined();
    expect(manager.getCurrentTarget()).toBeNull();
  });
});
