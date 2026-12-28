import * as THREE from 'three';
import Sizes from './Utils/Sizes.js';
import Time from './Utils/Time.js';
import Camera from './Camera.js';
import Renderer from './Renderer.js';
import World from './World/World.js';

export default class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.sizes = new Sizes();
    this.time = new Time();
    this.scene = new THREE.Scene();

    this.camera = new Camera(this);
    this.renderer = new Renderer(this);
    this.world = new World(this);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-10, -10);
    this.hoveredObject = null;
    this.pointerDownPos = { x: 0, y: 0 };

    this._onResize = () => this.resize();
    this._onTick = () => this.update();
    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._onPointerUp = (e) => this.handlePointerUp(e);

    this.sizes.on('resize', this._onResize);
    this.time.on('tick', this._onTick);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
  }

  handlePointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera.instance);
    const hits = this.raycaster.intersectObjects(this.world.room.interactiveObjects, false);

    if (hits.length > 0) {
      const hit = hits[0].object;
      this.hoveredObject = hit;
      this.canvas.style.cursor = 'pointer';
      this.world.room.setHoveredBook(
        hit.userData.type === 'book' ? hit.userData.bookId : null
      );
      if (this.callbacks.onHover) {
        this.callbacks.onHover({
          ...hit.userData,
          x: event.clientX,
          y: event.clientY,
        });
      }
    } else if (this.hoveredObject) {
      this.hoveredObject = null;
      this.canvas.style.cursor = 'grab';
      this.world.room.setHoveredBook(null);
      if (this.callbacks.onHover) this.callbacks.onHover(null);
    }
  }

  handlePointerUp(event) {
    // Ignore drag gestures used for OrbitControls
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera.instance);
    const hits = this.raycaster.intersectObjects(this.world.room.interactiveObjects, false);
    if (hits.length === 0) return;

    const data = hits[0].object.userData;
    if (data.type === 'book' && this.callbacks.onSelectBook) {
      this.callbacks.onSelectBook(data.bookId);
    } else if (data.type === 'bay' && this.callbacks.onSelectCategory) {
      this.callbacks.onSelectCategory(data.category);
    } else if (data.type === 'deskStack' && this.callbacks.onOpenBorrowed) {
      this.callbacks.onOpenBorrowed();
    } else if (data.type === 'savedBasket' && this.callbacks.onOpenShelf) {
      this.callbacks.onOpenShelf();
    } else if (data.type === 'mug') {
      this.world.room.triggerSteamBurst();
      if (this.callbacks.onCoffeeClick) this.callbacks.onCoffeeClick();
    } else if (data.type === 'lamp') {
      const isOn = this.world.room.toggleLamp();
      if (this.callbacks.onLampToggle) this.callbacks.onLampToggle(isOn);
    }
  }

  setView(viewName, instant = false) {
    this.camera.setPreset(viewName, instant);
  }

  setFreeExplore(enabled) {
    this.camera.setFreeExplore(enabled);
  }

  selectBook(book) {
    this.world.room.setSelectedBook(book);
  }

  setBorrowedCount(count) {
    this.world.room.rebuildDeskStack(count);
  }

  setMood(mood) {
    this.world.environment.setMood(mood);
  }

  setDayHour(hour) {
    this.world.environment.setDayHour(hour);
  }

  syncBookStatuses(statusMap, borrowedIds) {
    this.world.room.syncBookStatuses(statusMap, borrowedIds);
  }

  setHighlightedBooks(idSet, activeCategory) {
    this.world.room.setHighlightedBooks(idSet, activeCategory);
  }

  getProjectedZones() {
    const anchors = this.world.room.getZoneAnchors();
    return anchors.map((a) => {
      const v = a.pos.clone().project(this.camera.instance);
      const visible = v.z > -1 && v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
      return {
        id: a.id,
        label: a.label,
        sub: a.sub,
        view: a.view,
        x: (v.x * 0.5 + 0.5) * this.sizes.width,
        y: (-v.y * 0.5 + 0.5) * this.sizes.height,
        visible,
      };
    });
  }

  setSnowLevel(level) {
    this.world.setSnowMode(level);
  }

  setWindEnabled(enabled) {
    this.world.setWindEnabled(enabled);
  }

  resize() {
    this.camera.resize();
    this.renderer.resize();
    this.world.resize();
  }

  update() {
    this.camera.update();
    this.world.update();
    this.renderer.update();
    if (this.callbacks.onZonesFrame) {
      this.callbacks.onZonesFrame(this.getProjectedZones());
    }
  }

  destroy() {
    this.sizes.off('resize');
    this.time.off('tick');
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);

    this.world.destroy();
    this.camera.destroy();
    this.renderer.destroy();
    this.sizes.destroy();
    this.time.destroy();
  }
}
