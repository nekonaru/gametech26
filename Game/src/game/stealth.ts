import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { assetUrl } from '../core/paths.js';
import { eventBus } from '../core/events.js';
import { gameState } from './state.js';
import { isWithinHours } from './schedule.js';
import { audioManager } from '../core/audio.js';
import { settingsManager } from '../core/settings.js';

export interface PatrolRoute {
  id: string;
  scene: string;
  points: Array<[number, number]>;
  waitMs?: number;
  speed?: number;
  viewDistance?: number;
  /** Rentang jam "HH:MM" patrol ini aktif. Di luar itu startPatrol dilewati. */
  activeHours?: [string, string];
}

export interface HideZone {
  id: string;
  scene: string;
  position: [number, number, number];
  radius?: number;
  enabled: boolean;
}

interface ActivePatrol {
  id: string;
  mesh: THREE.Object3D;
  route: PatrolRoute;
  index: number;
  waitUntil: number;
  /** Posisi mesh kapsul cadangan sebelum karakter glTF selesai dimuat. */
  isFallback: boolean;
  mixer: THREE.AnimationMixer | null;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  moving: boolean;
  yaw: number;
  cone: THREE.Mesh | null;
  strideAccum: number;
}

export interface StealthContext {
  playerPosition: THREE.Vector3;
  sceneId: string;
  crouching: boolean;
  running: boolean;
  inDialog: boolean;
  paused: boolean;
}

/**
 * Deteksi patrol dan zona sembunyi. Sengaja tidak mengunci kontrol dan tidak
 * mengakhiri permainan: ini tekanan naratif, seperti mekanik kejaran.
 */
export class StealthDirector {
  private routes = new Map<string, PatrolRoute>();
  private hideZones: HideZone[] = [];
  private active = new Map<string, ActivePatrol>();
  private detection = 0;
  private hidden = false;
  private alerted = false;
  private characterTemplate: THREE.Object3D | null = null;
  private characterClips: THREE.AnimationClip[] = [];
  private characterLoading: Promise<void> | null = null;
  private noise: { x: number; z: number; radius: number; until: number } | null = null;
  private rings = new Map<string, THREE.Mesh>();
  private warned = false;
  private readonly coneAmber = new THREE.Color(0xffb35c);
  private readonly coneRed = new THREE.Color(0xd63a2a);

  private readonly geometry = new THREE.CapsuleGeometry(0.3, 1, 4, 6);
  private readonly material = new THREE.MeshBasicMaterial({
    color: 0x111016, transparent: true, opacity: 0.75, depthWrite: false
  });

  async load(): Promise<void> {
    try {
      const response = await fetch(assetUrl('data/patrols.json'));
      if (!response.ok) return;
      const data = await response.json() as { routes?: PatrolRoute[]; hideZones?: HideZone[] };
      this.routes.clear();
      for (const route of data.routes ?? []) this.routes.set(route.id, route);
      this.hideZones = data.hideZones ?? [];
    } catch (error) {
      console.warn('[stealth] gagal memuat data patrol:', error);
    }
  }

  startPatrol(id: string, parent: THREE.Object3D): void {
    const route = this.routes.get(id);
    if (!route || this.active.has(id)) return;
    if (route.activeHours && !isWithinHours(gameState.get('jam'), route.activeHours[0], route.activeHours[1])) return;
    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.position.set(0, 0.7, 0);
    // LOD: kapsul murah tampil di kejauhan, karakter penuh di jarak dekat.
    // Akar LOD yang bergerak dan berputar; kedua level anak tanpa offset hadap.
    const lod = new THREE.LOD();
    const first = route.points[0] ?? [0, 0];
    lod.position.set(first[0], 0, first[1]);
    lod.addLevel(mesh, 15);
    parent.add(lod);
    // Kerucut pandang di tanah: sektor lingkaran diputar datar lalu diputar
    // agar pusat sektor menunjuk -Z lokal (arah hadap model).
    const coneGeo = new THREE.CircleGeometry(route.viewDistance ?? 6, 20, -0.62, 1.24);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.rotateY(Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({
      color: 0xffb35c, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide
    }));
    cone.position.y = 0.08;
    lod.add(cone);
    const patrol: ActivePatrol = {
      id, mesh: lod, route, index: 0, waitUntil: 0,
      isFallback: true, mixer: null, idleAction: null, walkAction: null,
      moving: false, yaw: 0, cone, strideAccum: 0
    };
    this.active.set(id, patrol);
    // Muat karakter sekali dan tukar mesh kapsul begitu siap. Tanpa ini
    // patrol tetap berfungsi penuh memakai kapsul cadangan.
    void this.loadCharacter().then(() => {
      if (this.active.get(id) === patrol && patrol.isFallback) this.swapToCharacter(patrol);
    });
  }

  /** Muat model KayKit CC0 sekali per sesi. Kegagalan jatuh ke kapsul. */
  private loadCharacter(): Promise<void> {
    if (this.characterTemplate) return Promise.resolve();
    if (!this.characterLoading) {
      this.characterLoading = new GLTFLoader()
        .loadAsync(assetUrl('assets/external/models/kaykit_rogue_hooded.glb'))
        .then(gltf => {
          this.characterTemplate = gltf.scene;
          this.characterClips = gltf.animations;
        })
        .catch(error => {
          console.warn('[stealth] gagal memuat karakter patrol, memakai kapsul:', error);
        });
    }
    return this.characterLoading;
  }

  private swapToCharacter(patrol: ActivePatrol): void {
    if (!this.characterTemplate) return;
    const lod = patrol.mesh as THREE.LOD;
    if (!lod.isLOD) return;
    const clone = cloneSkeleton(this.characterTemplate);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });
    lod.addLevel(clone, 0);
    patrol.isFallback = false;
    patrol.mixer = new THREE.AnimationMixer(clone);
    const idle = this.characterClips.find(c => /idle/i.test(c.name) && !/2h|jump|sit|lie/i.test(c.name));
    const walk = this.characterClips.find(c => /walking_a/i.test(c.name));
    patrol.idleAction = idle ? patrol.mixer.clipAction(idle) : null;
    patrol.walkAction = walk ? patrol.mixer.clipAction(walk) : null;
    patrol.idleAction?.play();
    patrol.idleAction?.setEffectiveWeight(1);
    patrol.walkAction?.setEffectiveWeight(0);
  }

  private setPatrolMoving(patrol: ActivePatrol, moving: boolean): void {
    if (patrol.moving === moving) return;
    patrol.moving = moving;
    if (moving && patrol.walkAction) {
      // Sinkronkan tempo langkah dengan kecepatan rute: klip Walking_A
      // diasumsikan wajar pada sekitar 1,4 m/s.
      const speed = Math.max(0.2, patrol.route.speed ?? 1.5);
      patrol.walkAction.timeScale = Math.max(0.6, Math.min(1.8, speed / 1.4));
    }
    if (moving) {
      if (patrol.idleAction && patrol.walkAction) patrol.idleAction.crossFadeTo(patrol.walkAction, 0.22, false);
      else patrol.walkAction?.play();
    } else {
      if (patrol.idleAction && patrol.walkAction) patrol.walkAction.crossFadeTo(patrol.idleAction, 0.22, false);
      else patrol.idleAction?.play();
    }
  }

  /** Kebisingan menarik patrol terdekat untuk menyelidiki titik sumbernya. */
  makeNoise(x: number, z: number, radius: number): void {
    this.noise = { x, z, radius: Math.max(1, radius), until: performance.now() + 3500 };
  }

  stopPatrol(id: string): void {
    const patrol = this.active.get(id);
    if (!patrol) return;
    patrol.mixer?.stopAllAction();
    if (patrol.cone) {
      patrol.cone.geometry.dispose();
      (patrol.cone.material as THREE.Material).dispose();
      patrol.cone = null;
    }
    patrol.mesh.removeFromParent();
    this.active.delete(id);
  }

  stopAll(): void {
    for (const id of Array.from(this.active.keys())) this.stopPatrol(id);
    this.rings.clear();
    this.warned = false;
    this.detection = 0;
    this.alerted = false;
    gameState.setVariable('deteksi', 0);
  }

  setHideZone(id: string, enabled: boolean): void {
    const zone = this.hideZones.find(z => z.id === id);
    if (zone) zone.enabled = enabled;
    const ring = this.rings.get(id);
    if (ring) ring.visible = enabled;
  }

  /** Pasang cincin penanda zona sembunyi scene ini ke grup scene yang baru. */
  attach(parent: THREE.Object3D, sceneId: string): void {
    this.rings.clear();
    for (const zone of this.hideZones) {
      if (zone.scene !== sceneId) continue;
      const radius = zone.radius ?? 1.2;
      const geo = new THREE.RingGeometry(radius * 0.82, radius, 40);
      geo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: 0xffb35c, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide
      }));
      ring.position.set(zone.position[0], zone.position[1] + 0.04, zone.position[2]);
      ring.visible = zone.enabled;
      parent.add(ring);
      this.rings.set(zone.id, ring);
    }
  }

  update(deltaTime: number, ctx: StealthContext): void {
    const now = performance.now();
    let seen = false;

    this.active.forEach(patrol => {
      let moved = false;
      if (!ctx.paused && !ctx.inDialog && patrol.route.scene === ctx.sceneId) {
        const nextIndex = (patrol.index + 1) % Math.max(1, patrol.route.points.length);
        // Kebisingan aktif mengalihkan patrol terdekat untuk menyelidiki.
        const noiseActive = this.noise !== null && now < this.noise.until;
        const noiseNear = noiseActive && this.noise
          ? Math.hypot(this.noise.x - patrol.mesh.position.x, this.noise.z - patrol.mesh.position.z) <= this.noise.radius + 8
          : false;
        const target = noiseNear && this.noise ? [this.noise.x, this.noise.z] as [number, number] : patrol.route.points[nextIndex];
        if (target && now >= patrol.waitUntil) {
          const dx = target[0] - patrol.mesh.position.x;
          const dz = target[1] - patrol.mesh.position.z;
          const distance = Math.hypot(dx, dz);
          const speed = Math.max(0.2, patrol.route.speed ?? 1.5);
          if (distance > 0.1) {
            const step = Math.min(distance, speed * deltaTime);
            patrol.mesh.position.x += (dx / distance) * step;
            patrol.mesh.position.z += (dz / distance) * step;
            moved = true;
            patrol.strideAccum += step;
            if (patrol.strideAccum >= 1.8) {
              patrol.strideAccum -= 1.8;
              const toPlayer = Math.hypot(
                ctx.playerPosition.x - patrol.mesh.position.x,
                ctx.playerPosition.z - patrol.mesh.position.z
              );
              const volume = Math.max(0, 1 - toPlayer / 14) * 0.32;
              if (volume > 0.02) {
                audioManager.playProcedural('footstep', {
                  category: 'sfx', volume, spatial: true,
                  position: [patrol.mesh.position.x, 1, patrol.mesh.position.z]
                });
              }
            }
            // Hadap mengikuti arah gerak dengan peredaman bebas framerate.
            // Model KayKit menghadap -Z lokal, jadi yaw perlu offset PI dari
            // atan2 sebelum peredaman sudut terpendek diterapkan.
            const targetYaw = Math.atan2(dx, dz) + Math.PI;
            let diff = targetYaw - patrol.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            patrol.yaw += diff * (1 - Math.exp(-8 * deltaTime));
            patrol.mesh.rotation.y = patrol.yaw;
          } else if (!noiseNear) {
            patrol.index = nextIndex;
            patrol.waitUntil = now + (patrol.route.waitMs ?? 800);
          }
        }
      }
      this.setPatrolMoving(patrol, moved);
      patrol.mixer?.update(deltaTime);
      if (patrol.cone) {
        const mat = patrol.cone.material as THREE.MeshBasicMaterial;
        mat.color.copy(this.coneAmber).lerp(this.coneRed, this.detection);
        mat.opacity = 0.08 + this.detection * 0.14;
      }

      const distance = Math.hypot(
        ctx.playerPosition.x - patrol.mesh.position.x,
        ctx.playerPosition.z - patrol.mesh.position.z
      );
      if (distance <= (patrol.route.viewDistance ?? 6)) seen = true;
      if (this.noise && now < this.noise.until) {
        const playerNoiseDist = Math.hypot(
          ctx.playerPosition.x - this.noise.x,
          ctx.playerPosition.z - this.noise.z
        );
        if (playerNoiseDist <= this.noise.radius) seen = true;
      }
    });

    this.hidden = this.hideZones.some(zone => {
      if (!zone.enabled || zone.scene !== ctx.sceneId) return false;
      return Math.hypot(
        ctx.playerPosition.x - zone.position[0],
        ctx.playerPosition.z - zone.position[2]
      ) <= (zone.radius ?? 1.2);
    });

    const canDetect = seen && !this.hidden && !ctx.inDialog && !ctx.paused;
    // Tingkat stealth hanya mengalikan laju naik meter, bukan cabang cerita.
    const level = settingsManager.get('accessibility').stealthLevel;
    const levelMultiplier = level === 'cerita' ? 0.5 : level === 'tegang' ? 1.5 : 1;
    const rate = canDetect ? (ctx.running ? 0.36 : ctx.crouching ? 0.08 : 0.2) * levelMultiplier : -0.3;
    this.detection = Math.max(0, Math.min(1, this.detection + rate * deltaTime));

    gameState.setVariable('deteksi', this.detection);
    gameState.setVariable('tersembunyi', this.hidden);

    this.rings.forEach(ring => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = this.hidden ? 0.55 : 0.28 + Math.sin(now * 0.005) * 0.08;
    });

    if (this.detection >= 0.5 && !this.warned) {
      this.warned = true;
      eventBus.emit('stealth:warned', {});
    }

    if (this.detection >= 0.8 && !this.alerted) {
      this.alerted = true;
      eventBus.emit('stealth:spotted', {});
    } else if (this.detection <= 0.3 && this.alerted) {
      this.alerted = false;
      this.warned = false;
      eventBus.emit('stealth:lost', {});
    }
  }

  getDetection(): number {
    return this.detection;
  }

  isHidden(): boolean {
    return this.hidden;
  }

  dispose(): void {
    this.stopAll();
    this.geometry.dispose();
    this.material.dispose();
    if (this.characterTemplate) {
      this.characterTemplate.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            const mat = m as THREE.MeshStandardMaterial;
            mat.map?.dispose();
            mat.dispose();
          }
        }
      });
      this.characterTemplate = null;
      this.characterClips = [];
    }
  }
}
