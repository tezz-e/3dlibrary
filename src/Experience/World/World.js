import Environment from './Environment.js';
import TerrainWorld from './TerrainWorld.js';
import WindLines from './WindLines.js';
import LibraryRoom from './LibraryRoom.js';
import Snowfall from './Snowfall.js';

export default class World {
  constructor(experience) {
    this.experience = experience;
    this.environment = new Environment(experience);
    this.terrain = new TerrainWorld(experience);
    this.windLines = new WindLines(experience);
    this.room = new LibraryRoom(experience);
    this.snowfall = new Snowfall(experience);
    this.snowMode = 'gentle';
  }

  setSnowMode(mode) {
    this.snowMode = mode;
    this.snowfall.setMode(mode);
    this.windLines.setWindMultiplier(mode === 'storm' ? 1.85 : 1.0);
  }

  setWindEnabled(enabled) {
    this.windLines.setEnabled(enabled);
  }

  update() {
    this.environment.update();
    const windFactor = this.snowMode === 'storm' ? 1.85 : 1.0;
    this.terrain.update(windFactor, this.environment.getNightRatio());
    this.windLines.update();
    this.room.update(this.environment.getMoodConfig());
    this.snowfall.update();
  }

  resize() {
    this.snowfall.resize();
  }

  destroy() {
    this.environment.destroy();
    this.windLines.destroy();
    this.room.destroy();
    this.snowfall.destroy();
  }
}
