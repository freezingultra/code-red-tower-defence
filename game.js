// CODE RED: TOWER DEFENCE - Main Game Logic
(function() {
  'use strict';

  // ============================================
  // CONFIGURATION
  // ============================================
  const CONFIG = {
    tileSize: 48,
    mapWidth: 20,
    mapHeight: 14,
    maxWaves: 2000,
    startingMoney: 500,
    startingLives: 20
  };

  // ============================================
  // DIFFICULTY SETTINGS
  // ============================================
  const DIFFICULTIES = {
    easy: {
      name: 'Easy',
      startingMoney: 750,
      startingLives: 30,
      enemyHealthMultiplier: 0.7,
      enemySpeedMultiplier: 0.8,
      enemyRewardMultiplier: 1.2,
      towerCostMultiplier: 0.9
    },
    normal: {
      name: 'Normal',
      startingMoney: 500,
      startingLives: 20,
      enemyHealthMultiplier: 1.0,
      enemySpeedMultiplier: 1.0,
      enemyRewardMultiplier: 1.0,
      towerCostMultiplier: 1.0
    },
    hard: {
      name: 'Hard',
      startingMoney: 350,
      startingLives: 15,
      enemyHealthMultiplier: 1.3,
      enemySpeedMultiplier: 1.2,
      enemyRewardMultiplier: 0.8,
      towerCostMultiplier: 1.1
    },
    nightmare: {
      name: 'Nightmare',
      startingMoney: 200,
      startingLives: 10,
      enemyHealthMultiplier: 1.6,
      enemySpeedMultiplier: 1.4,
      enemyRewardMultiplier: 0.6,
      towerCostMultiplier: 1.2
    }
  };

  // ============================================
  // GAME STATE
  // ============================================
  const game = {
    canvas: null,
    ctx: null,
    paused: false,
    gameOver: false,
    victory: false,
    money: CONFIG.startingMoney,
    lives: CONFIG.startingLives,
    selectedDifficulty: 'normal',
    wave: 0,
    maxWave: CONFIG.maxWaves,
    kills: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    particles: [],
    selectedTower: null,
    selectedTowerType: null,
    placingTower: false,
    selectedBuildingType: null,
    placingBuilding: false,
    map: [],
    path: [],
    waveActive: false,
    enemiesSpawned: 0,
    enemiesPerWave: 0,
    spawnTimer: 0,
    spawnInterval: 1.5,
    lastTime: 0,
    buildings: [], // AI, GPU, Power buildings
    wires: [], // Wire connections
    pulses: [], // Electrical pulses on wires
    connectingWire: null, // Currently placing wire
    wireMode: false, // Whether in wire placement mode
    devMode: false // Whether dev commands are enabled
  };

  // ============================================
  // TOWER DEFINITIONS
  // ============================================
  const TOWER_TYPES = {
    basic: {
      name: 'Basic Tower',
      cost: 100,
      damage: 15,
      range: 120,
      fireRate: 0.8,
      color: '#4a9eff',
      projectileSpeed: 400,
      projectileColor: '#ffff00',
      upgradeCost: 80,
      sellValue: 70
    },
    sniper: {
      name: 'Sniper Tower',
      cost: 200,
      damage: 50,
      range: 250,
      fireRate: 2.0,
      color: '#ff6b6b',
      projectileSpeed: 800,
      projectileColor: '#ff0000',
      upgradeCost: 150,
      sellValue: 140
    },
    splash: {
      name: 'Splash Tower',
      cost: 250,
      damage: 25,
      range: 100,
      fireRate: 1.5,
      color: '#ff922b',
      projectileSpeed: 300,
      projectileColor: '#ff6600',
      splashRadius: 60,
      upgradeCost: 200,
      sellValue: 175
    },
    ice: {
      name: 'Ice Tower',
      cost: 175,
      damage: 8,
      range: 130,
      fireRate: 0.6,
      color: '#4dabf7',
      projectileSpeed: 350,
      projectileColor: '#00ccff',
      slowAmount: 0.5,
      slowDuration: 2.0,
      upgradeCost: 120,
      sellValue: 125
    },
    laser: {
      name: 'Laser Tower',
      cost: 350,
      damage: 100,
      range: 200,
      fireRate: 3.0,
      color: '#b197fc',
      projectileSpeed: 1200,
      projectileColor: '#ff00ff',
      upgradeCost: 300,
      sellValue: 250
    },
    tesla: {
      name: 'Tesla Tower',
      cost: 300,
      damage: 30,
      range: 150,
      fireRate: 0.5,
      color: '#a78bfa',
      projectileSpeed: 600,
      projectileColor: '#ffff00',
      chainTargets: 3,
      upgradeCost: 250,
      sellValue: 200
    },
    poison: {
      name: 'Poison Tower',
      cost: 225,
      damage: 12,
      range: 110,
      fireRate: 1.2,
      color: '#84cc16',
      projectileSpeed: 320,
      projectileColor: '#00ff00',
      poisonDamage: 5,
      poisonDuration: 3.0,
      upgradeCost: 180,
      sellValue: 160
    },
    flame: {
      name: 'Flame Tower',
      cost: 280,
      damage: 40,
      range: 90,
      fireRate: 0.3,
      color: '#f97316',
      projectileSpeed: 200,
      projectileColor: '#ff6600',
      burnDamage: 8,
      burnDuration: 2.0,
      upgradeCost: 220,
      sellValue: 190
    },
    golden: {
      name: 'Golden Tower',
      cost: 500,
      damage: 200,
      range: 180,
      fireRate: 1.0,
      color: '#fbbf24',
      projectileSpeed: 1000,
      projectileColor: '#ffd700',
      bonusMoney: 0.2,
      upgradeCost: 400,
      sellValue: 350
    }
  };

  // ============================================
  // ENEMY DEFINITIONS
  // ============================================
  const ENEMY_TYPES = {
    basic: { hp: 50, speed: 60, reward: 10, color: '#ff3366', size: 8 },
    fast: { hp: 30, speed: 100, reward: 15, color: '#ff6633', size: 7 },
    tank: { hp: 150, speed: 40, reward: 25, color: '#aa0000', size: 12 },
    flying: { hp: 40, speed: 80, reward: 20, color: '#4dabf7', size: 8 },
    boss: { hp: 500, speed: 30, reward: 100, color: '#8b0000', size: 18 }
  };

  // ============================================
  // MAP GENERATION
  // ============================================
  function generateMap() {
    // Create empty map
    game.map = Array(CONFIG.mapHeight).fill().map(() => 
      Array(CONFIG.mapWidth).fill(0)
    );

    // Define path waypoints
    const waypoints = [
      { x: 0, y: 7 },
      { x: 5, y: 7 },
      { x: 5, y: 3 },
      { x: 10, y: 3 },
      { x: 10, y: 10 },
      { x: 15, y: 10 },
      { x: 15, y: 5 },
      { x: 19, y: 5 }
    ];

    // Create smooth path
    game.path = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const start = waypoints[i];
      const end = waypoints[i + 1];
      
      const steps = Math.max(
        Math.abs(end.x - start.x),
        Math.abs(end.y - start.y)
      );
      
      for (let step = 0; step <= steps; step++) {
        const t = step / steps;
        const x = Math.round(start.x + (end.x - start.x) * t);
        const y = Math.round(start.y + (end.y - start.y) * t);
        
        game.path.push({ x, y });
        game.map[y][x] = 1; // Mark as path
      }
    }
  }

  // ============================================
  // BUILDING DEFINITIONS
  // ============================================
  const BUILDING_TYPES = {
    ai: {
      name: 'AI Building',
      cost: 1000,
      color: '#00ff88',
      sellValue: 700
    },
    gpu1: {
      name: 'AURA 360 10GB GPU',
      cost: 500,
      fireRateModifier: 0.2, // +20%
      color: '#4a9eff',
      sellValue: 350
    },
    gpu2: {
      name: 'AURA 6700 67GB GPU',
      cost: 800,
      fireRateModifier: 0.01, // +1%
      color: '#9d4edd',
      sellValue: 560
    },
    gpu3: {
      name: 'AURA 70,000 20000GB GPU',
      cost: 1200,
      fireRateModifier: -0.2, // -20%
      color: '#ff006e',
      sellValue: 840
    },
    power: {
      name: 'Power Building',
      cost: 600,
      color: '#ffd60a',
      sellValue: 420
    }
  };

  // ============================================
  // TOWER CLASS
  // ============================================
  class Tower {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type;
      this.stats = { ...TOWER_TYPES[type] };
      this.cooldown = 0;
      this.target = null;
      this.level = 1;
      this.totalCost = this.stats.cost;
      this.baseFireRate = this.stats.fireRate; // Store base fire rate
    }

    update(dt) {
      // Calculate fire rate modifier from powered GPU buildings
      let fireRateMultiplier = 1.0;
      for (const building of game.buildings) {
        if (building.type && building.type.startsWith('gpu') && building.powered) {
          fireRateMultiplier += building.fireRateModifier;
        }
      }
      
      // Apply modified fire rate (ensure minimum of 0.1)
      const modifiedFireRate = Math.max(0.1, this.baseFireRate / Math.max(0.1, fireRateMultiplier));
      // #region agent log
      if (fireRateMultiplier <= 0 || isNaN(fireRateMultiplier) || !isFinite(fireRateMultiplier)) {
        fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:340',message:'Fire rate calculation error',data:{fireRateMultiplier:fireRateMultiplier,baseFireRate:this.baseFireRate,modifiedFireRate:modifiedFireRate,poweredGPUs:game.buildings.filter(b=>b.type&&b.type.startsWith('gpu')&&b.powered).length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
      }
      // #endregion
      
      this.cooldown = Math.max(0, this.cooldown - dt);
      
      // Find target
      if (!this.target || this.target.dead || !this.isInRange(this.target)) {
        this.target = this.findTarget();
      }
      
      // Shoot at target
      if (this.target && this.cooldown === 0) {
        this.shoot();
        this.cooldown = modifiedFireRate;
      }
    }

    findTarget() {
      let closestToEnd = null;
      let maxProgress = -1;
      
      for (const enemy of game.enemies) {
        if (enemy.dead) continue;
        
        const dist = Math.hypot(this.x - enemy.x, this.y - enemy.y);
        if (dist <= this.stats.range && enemy.pathProgress > maxProgress) {
          maxProgress = enemy.pathProgress;
          closestToEnd = enemy;
        }
      }
      
      return closestToEnd;
    }

    isInRange(enemy) {
      const dist = Math.hypot(this.x - enemy.x, this.y - enemy.y);
      return dist <= this.stats.range;
    }

    shoot() {
      if (!this.target) return;
      
      game.projectiles.push(new Projectile(
        this.x,
        this.y,
        this.target,
        this.stats,
        this.type
      ));
    }

    upgrade() {
      // #region agent log
      const statsBefore = {damage:this.stats.damage,range:this.stats.range,fireRate:this.stats.fireRate,upgradeCost:this.stats.upgradeCost};
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:390',message:'Tower.upgrade entry',data:{towerType:this.type,level:this.level,statsBefore:statsBefore,statsObjectId:Object.keys(this.stats).length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      if (game.money < this.stats.upgradeCost) return false;
      
      game.money -= this.stats.upgradeCost;
      this.totalCost += this.stats.upgradeCost;
      this.level++;
      
      // Improve stats
      this.stats.damage *= 1.5;
      this.stats.range *= 1.1;
      this.stats.fireRate *= 0.9;
      this.stats.upgradeCost = Math.floor(this.stats.upgradeCost * 1.5);
      this.stats.sellValue = Math.floor(this.totalCost * 0.7);
      // #region agent log
      const statsAfter = {damage:this.stats.damage,range:this.stats.range,fireRate:this.stats.fireRate,upgradeCost:this.stats.upgradeCost};
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:402',message:'Tower.upgrade after mutation',data:{statsAfter:statsAfter,allTowersOfType:game.towers.filter(t=>t.type===this.type).length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      
      return true;
    }

    sell() {
      game.money += this.stats.sellValue;
      return true;
    }

    draw(ctx) {
      // Tower base
      ctx.fillStyle = this.stats.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 16, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Level indicator
      if (this.level > 1) {
        ctx.fillStyle = '#ffdd00';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`L${this.level}`, this.x, this.y - 20);
      }
      
      // Range indicator (when selected)
      if (game.selectedTower === this) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.stats.range, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // ============================================
  // BUILDING CLASSES
  // ============================================
  class Building {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type;
      this.stats = { ...BUILDING_TYPES[type] };
      this.totalCost = this.stats.cost;
      this.connections = []; // Connected buildings via wires
      this.powered = false; // Whether powered (for GPU)
      this.lightIntensity = 0; // For lighting effect
    }

    sell() {
      // Remove all wires connected to this building
      game.wires = game.wires.filter(wire => 
        wire.from !== this && wire.to !== this
      );
      game.money += this.stats.sellValue;
      return true;
    }

    draw(ctx) {
      const size = 20;
      ctx.fillStyle = this.stats.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Name label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      const nameParts = this.stats.name.split(' ');
      ctx.fillText(nameParts[0], this.x, this.y - 25);
      if (nameParts.length > 1) {
        ctx.fillText(nameParts.slice(1).join(' '), this.x, this.y - 35);
      }
    }
  }

  class AIBuilding extends Building {
    constructor(x, y) {
      super(x, y, 'ai');
      this.upgradeTarget = null;
      this.upgradeCheckTimer = 0;
      this.autoStartWave = true;
      this.connectedToGPU = false; // Whether connected to a powered GPU
    }

    update(dt) {
      // Check if connected to a powered GPU building via wire
      this.connectedToGPU = false;
      for (const wire of game.wires) {
        const fromGPU = wire.from.type && wire.from.type.startsWith('gpu') && wire.from.powered;
        const toGPU = wire.to.type && wire.to.type.startsWith('gpu') && wire.to.powered;
        const fromAI = wire.from.type === 'ai';
        const toAI = wire.to.type === 'ai';
        
        if ((fromGPU && toAI) || (fromAI && toGPU)) {
          this.connectedToGPU = true;
          break;
        }
      }

      // Only function if connected to a powered GPU
      if (!this.connectedToGPU) {
        return;
      }

      // Auto-start next wave
      if (!game.waveActive && this.autoStartWave && game.wave < game.maxWave) {
        startWave();
      }

      // Auto-upgrade towers
      this.upgradeCheckTimer += dt;
      if (this.upgradeCheckTimer >= 2.0) { // Check every 2 seconds
        this.upgradeCheckTimer = 0;
        this.autoUpgrade();
      }
    }

    autoUpgrade() {
      // Find a tower that can be upgraded
      for (const tower of game.towers) {
        if (game.money >= tower.stats.upgradeCost) {
          tower.upgrade();
          updateHUD();
          return;
        }
      }
    }

    draw(ctx) {
      super.draw(ctx);
      
      // AI indicator (green if connected to GPU, gray if not)
      ctx.fillStyle = this.connectedToGPU ? '#00ff88' : '#666';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('AI', this.x, this.y + 5);
      
      // Pulsing effect (only when connected to GPU)
      if (this.connectedToGPU) {
        const pulse = Math.sin(Date.now() / 500) * 0.3 + 0.7;
        ctx.globalAlpha = pulse;
        ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        // Dimmed effect when not connected
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = 'rgba(102, 102, 102, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  class GPUBuilding extends Building {
    constructor(x, y, type) {
      super(x, y, type);
      this.fireRateModifier = this.stats.fireRateModifier;
      this.lightIntensity = 0;
      this.powered = false; // Start unpowered
    }

    update(dt) {
      // Check if connected to power building via wire
      this.powered = false;
      for (const wire of game.wires) {
        if ((wire.from === this && wire.to.type === 'power') ||
            (wire.to === this && wire.from.type === 'power')) {
          this.powered = true;
          break;
        }
      }
      
      // Update light intensity when powered
      if (this.powered) {
        this.lightIntensity = Math.min(1, this.lightIntensity + dt * 2);
      } else {
        this.lightIntensity = Math.max(0, this.lightIntensity - dt * 2);
      }
    }

    draw(ctx) {
      super.draw(ctx);
      
      // Power indicator
      if (this.powered) {
        const glow = this.lightIntensity;
        ctx.globalAlpha = glow * 0.5;
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 25, 0, Math.PI * 2);
        ctx.fill();
        
        // Bright center
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      
      // GPU label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('GPU', this.x, this.y + 5);
    }
  }

  class PowerBuilding extends Building {
    constructor(x, y) {
      super(x, y, 'power');
    }

    update(dt) {
      // Power building just exists - GPUBuilding checks for connections
    }

    draw(ctx) {
      super.draw(ctx);
      
      // Power label
      ctx.fillStyle = '#000';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', this.x, this.y + 5);
    }
  }

  // ============================================
  // WIRE CLASS
  // ============================================
  class Wire {
    constructor(from, to) {
      this.from = from;
      this.to = to;
      this.length = Math.hypot(to.x - from.x, to.y - from.y);
    }

    draw(ctx) {
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.from.x, this.from.y);
      ctx.lineTo(this.to.x, this.to.y);
      ctx.stroke();
    }

    getPointAtProgress(progress) {
      const x = this.from.x + (this.to.x - this.from.x) * progress;
      const y = this.from.y + (this.to.y - this.from.y) * progress;
      return { x, y };
    }
  }

  // ============================================
  // ELECTRICAL PULSE CLASS
  // ============================================
  class Pulse {
    constructor(wire) {
      this.wire = wire;
      this.progress = 0;
      this.speed = 0.3; // Progress per second
      this.size = 6;
      this.color = '#00ffff';
    }

    update(dt) {
      this.progress += this.speed * dt;
      return this.progress >= 1.0; // Returns true when pulse reaches end
    }

    draw(ctx) {
      const pos = this.wire.getPointAtProgress(this.progress);
      
      // Glow effect
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, this.size * 1.5, 0, Math.PI * 2);
      ctx.fill();
      
      // Core
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ============================================
  // ENEMY CLASS
  // ============================================
  class Enemy {
    constructor(type, wave) {
      this.type = type;
      const stats = ENEMY_TYPES[type];
      const difficulty = DIFFICULTIES[game.selectedDifficulty];
      
      this.maxHp = stats.hp * (1 + wave * 0.2) * difficulty.enemyHealthMultiplier;
      this.hp = this.maxHp;
      this.speed = stats.speed * difficulty.enemySpeedMultiplier;
      this.reward = Math.floor(stats.reward * difficulty.enemyRewardMultiplier);
      this.color = stats.color;
      this.size = stats.size;
      this.pathProgress = 0;
      this.x = 0;
      this.y = 0;
      this.dead = false;
      this.slowFactor = 1;
      this.slowTimer = 0;
      
      this.updatePosition();
    }

    update(dt) {
      if (this.dead) return;
      
      // Update slow effect
      if (this.slowTimer > 0) {
        this.slowTimer -= dt;
        if (this.slowTimer <= 0) {
          this.slowFactor = 1;
        }
      }
      
      // Move along path
      const effectiveSpeed = this.speed * this.slowFactor;
      this.pathProgress += (effectiveSpeed / CONFIG.tileSize) * dt;
      
      if (this.pathProgress >= game.path.length - 1) {
        this.reachedEnd();
        return;
      }
      
      this.updatePosition();
    }

    updatePosition() {
      const idx = Math.floor(this.pathProgress);
      const nextIdx = Math.min(idx + 1, game.path.length - 1);
      const t = this.pathProgress - idx;
      
      const current = game.path[idx];
      const next = game.path[nextIdx];
      
      this.x = (current.x + (next.x - current.x) * t) * CONFIG.tileSize + CONFIG.tileSize / 2;
      this.y = (current.y + (next.y - current.y) * t) * CONFIG.tileSize + CONFIG.tileSize / 2;
    }

    takeDamage(damage) {
      this.hp -= damage;
      if (this.hp <= 0) {
        this.die();
      }
    }

    applySlow(factor, duration) {
      this.slowFactor = factor;
      this.slowTimer = duration;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      game.money += this.reward;
      game.kills++;
      spawnParticles(this.x, this.y, this.color);
    }

    reachedEnd() {
      if (this.dead) return;
      this.dead = true;
      game.lives--;
      updateHUD();
      
      if (game.lives <= 0) {
        gameOver();
      }
    }

    draw(ctx) {
      if (this.dead) return;
      
      // Enemy body
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // HP bar
      if (this.hp < this.maxHp) {
        const barWidth = this.size * 2;
        const barHeight = 4;
        const hpPercent = this.hp / this.maxHp;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - barWidth/2, this.y - this.size - 8, barWidth, barHeight);
        
        ctx.fillStyle = hpPercent > 0.5 ? '#00ff00' : hpPercent > 0.25 ? '#ffaa00' : '#ff0000';
        ctx.fillRect(this.x - barWidth/2, this.y - this.size - 8, barWidth * hpPercent, barHeight);
      }
      
      // Slow indicator
      if (this.slowTimer > 0) {
        ctx.fillStyle = 'rgba(0, 200, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size + 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Continue in Part 2...
  // ============================================
  // PROJECTILE CLASS
  // ============================================
  class Projectile {
    constructor(x, y, target, stats, towerType) {
      this.x = x;
      this.y = y;
      this.target = target;
      this.speed = stats.projectileSpeed;
      this.damage = stats.damage;
      this.color = stats.projectileColor;
      this.towerType = towerType;
      this.stats = stats;
      this.dead = false;
    }

    update(dt) {
      if (this.dead || !this.target || this.target.dead) {
        this.dead = true;
        return;
      }
      
      // Move towards target
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      
      if (dist < 5) {
        this.hit();
        return;
      }
      
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    }

    hit() {
      this.dead = true;
      
      if (this.towerType === 'splash' && this.stats.splashRadius) {
        // Splash damage
        for (const enemy of game.enemies) {
          if (enemy.dead) continue;
          const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
          if (dist <= this.stats.splashRadius) {
            enemy.takeDamage(this.damage);
          }
        }
        spawnParticles(this.x, this.y, '#ff6600', 15);
      } else if (this.towerType === 'ice' && this.stats.slowAmount) {
        // Ice slow effect
        this.target.applySlow(this.stats.slowAmount, this.stats.slowDuration);
        this.target.takeDamage(this.damage);
      } else {
        // Normal damage
        this.target.takeDamage(this.damage);
      }
    }

    draw(ctx) {
      if (this.dead) return;
      
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Trail effect
      ctx.strokeStyle = this.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // ============================================
  // PARTICLE SYSTEM
  // ============================================
  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 100;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        color,
        size: 2 + Math.random() * 3
      });
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      
      if (p.life <= 0) {
        game.particles.splice(i, 1);
        continue;
      }
      
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt; // Gravity
    }
  }

  function drawParticles(ctx) {
    for (const p of game.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ============================================
  // WAVE SYSTEM
  // ============================================
  function startWave() {
    if (game.waveActive) return;
    
    game.wave++;
    game.waveActive = true;
    game.enemiesSpawned = 0;
    game.enemiesPerWave = 5 + game.wave * 3;
    game.spawnTimer = 0;
    
    updateHUD();
  }

  function updateWave(dt) {
    if (!game.waveActive) return;
    
    game.spawnTimer += dt;
    
    if (game.spawnTimer >= game.spawnInterval && game.enemiesSpawned < game.enemiesPerWave) {
      spawnEnemy();
      game.spawnTimer = 0;
    }
    
    // Check if wave is complete
    if (game.enemiesSpawned >= game.enemiesPerWave && game.enemies.length === 0) {
      endWave();
    }
  }

  function spawnEnemy() {
    let type = 'basic';
    
    // Boss every 10 levels
    if (game.wave % 10 === 0) {
      type = 'boss';
    } else if (game.wave >= 8) {
      const rand = Math.random();
      if (rand < 0.1) type = 'boss';
      else if (rand < 0.3) type = 'tank';
      else if (rand < 0.6) type = 'fast';
      else type = 'basic';
    } else if (game.wave >= 5) {
      const rand = Math.random();
      if (rand < 0.3) type = 'tank';
      else if (rand < 0.6) type = 'fast';
      else type = 'basic';
    } else if (game.wave >= 3) {
      type = Math.random() < 0.5 ? 'fast' : 'basic';
    }
    
    game.enemies.push(new Enemy(type, game.wave));
    game.enemiesSpawned++;
  }

  function endWave() {
    game.waveActive = false;
    game.money += 50 + game.wave * 10;
    updateHUD();
    
    if (game.wave >= game.maxWave) {
      victory();
    }
  }

  // ============================================
  // TOWER PLACEMENT
  // ============================================
  function canPlaceTower(gridX, gridY) {
    if (gridX < 0 || gridX >= CONFIG.mapWidth || gridY < 0 || gridY >= CONFIG.mapHeight) {
      return false;
    }
    
    // Check if on path
    if (game.map[gridY][gridX] === 1) {
      return false;
    }
    
    // Check if tower already exists
    for (const tower of game.towers) {
      const towerGridX = Math.floor(tower.x / CONFIG.tileSize);
      const towerGridY = Math.floor(tower.y / CONFIG.tileSize);
      if (towerGridX === gridX && towerGridY === gridY) {
        return false;
      }
    }
    
    return true;
  }

  function placeTower(gridX, gridY, type) {
    const difficulty = DIFFICULTIES[game.selectedDifficulty];
    const stats = { ...TOWER_TYPES[type] };
    const cost = Math.floor(stats.cost * difficulty.towerCostMultiplier);
    
    if (game.money < cost) return false;
    if (!canPlaceTower(gridX, gridY)) return false;
    
    const x = gridX * CONFIG.tileSize + CONFIG.tileSize / 2;
    const y = gridY * CONFIG.tileSize + CONFIG.tileSize / 2;
    
    game.towers.push(new Tower(x, y, type));
    game.money -= cost;
    updateHUD();
    
    return true;
  }

  // ============================================
  // BUILDING PLACEMENT
  // ============================================
  function canPlaceBuilding(gridX, gridY) {
    if (gridX < 0 || gridX >= CONFIG.mapWidth || gridY < 0 || gridY >= CONFIG.mapHeight) {
      return false;
    }
    
    // Check if on path
    if (game.map[gridY][gridX] === 1) {
      return false;
    }
    
    // Check if building or tower already exists
    const x = gridX * CONFIG.tileSize + CONFIG.tileSize / 2;
    const y = gridY * CONFIG.tileSize + CONFIG.tileSize / 2;
    
    for (const building of game.buildings) {
      const dist = Math.hypot(building.x - x, building.y - y);
      if (dist < 30) return false;
    }
    
    for (const tower of game.towers) {
      const dist = Math.hypot(tower.x - x, tower.y - y);
      if (dist < 30) return false;
    }
    
    return true;
  }

  function placeBuilding(gridX, gridY, type) {
    const difficulty = DIFFICULTIES[game.selectedDifficulty];
    const stats = { ...BUILDING_TYPES[type] };
    const cost = Math.floor(stats.cost * difficulty.towerCostMultiplier);
    
    if (game.money < cost) return false;
    if (!canPlaceBuilding(gridX, gridY)) return false;
    
    const x = gridX * CONFIG.tileSize + CONFIG.tileSize / 2;
    const y = gridY * CONFIG.tileSize + CONFIG.tileSize / 2;
    
    let building;
    if (type === 'ai') {
      building = new AIBuilding(x, y);
    } else if (type.startsWith('gpu')) {
      building = new GPUBuilding(x, y, type);
    } else if (type === 'power') {
      building = new PowerBuilding(x, y);
    } else {
      building = new Building(x, y, type);
    }
    
    game.buildings.push(building);
    game.money -= cost;
    updateHUD();
    
    return true;
  }

  function getBuildingAt(x, y) {
    for (const building of game.buildings) {
      const dist = Math.hypot(building.x - x, building.y - y);
      if (dist <= 25) return building;
    }
    return null;
  }

  function connectWire(from, to) {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1110',message:'connectWire entry',data:{fromType:from.type,toType:to.type,fromExists:!!from,toExists:!!to},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    // #endregion
    // Check if wire already exists
    for (const wire of game.wires) {
      if ((wire.from === from && wire.to === to) || 
          (wire.from === to && wire.to === from)) {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1115',message:'Wire already exists',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
        // #endregion
        return false;
      }
    }
    
    // Validate connection types
    // GPU can connect to AI
    // Power can connect to GPU
    if (from.type && from.type.startsWith('gpu') && to.type === 'ai') {
      game.wires.push(new Wire(from, to));
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1123',message:'Wire connected GPU->AI',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      return true;
    }
    if (from.type === 'power' && to.type && to.type.startsWith('gpu')) {
      game.wires.push(new Wire(from, to));
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1127',message:'Wire connected Power->GPU',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      return true;
    }
    if (to.type && to.type.startsWith('gpu') && from.type === 'ai') {
      game.wires.push(new Wire(to, from));
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1131',message:'Wire connected AI->GPU',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      return true;
    }
    if (to.type === 'power' && from.type && from.type.startsWith('gpu')) {
      game.wires.push(new Wire(to, from));
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1135',message:'Wire connected GPU->Power',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      return true;
    }
    
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1139',message:'Wire connection failed validation',data:{fromType:from.type,toType:to.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    // #endregion
    return false;
  }

  // ============================================
  // INPUT HANDLING
  // ============================================
  function setupInput() {
    game.canvas.addEventListener('click', (e) => {
      if (game.paused || game.gameOver) return;
      
      const rect = game.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const gridX = Math.floor(x / CONFIG.tileSize);
      const gridY = Math.floor(y / CONFIG.tileSize);
      
      // Wire connection mode
      if (game.wireMode) {
        const building = getBuildingAt(x, y);
        if (building) {
          if (game.connectingWire) {
            // Complete wire connection
            if (connectWire(game.connectingWire.from, building)) {
              game.connectingWire = null;
              game.wireMode = false;
              updateBuildingButtons();
            }
          } else {
            // Start wire connection
            if (building.type === 'ai' || building.type.startsWith('gpu') || building.type === 'power') {
              game.connectingWire = { from: building, x, y };
            }
          }
        } else {
          // Cancel wire mode if clicking empty space
          game.connectingWire = null;
          game.wireMode = false;
          updateBuildingButtons();
        }
        return;
      }
      
      // Building placement mode
      if (game.placingBuilding && game.selectedBuildingType) {
        if (placeBuilding(gridX, gridY, game.selectedBuildingType)) {
          game.placingBuilding = false;
          game.selectedBuildingType = null;
          updateBuildingButtons();
        }
      }
      // Tower placement mode
      else if (game.placingTower && game.selectedTowerType) {
        if (placeTower(gridX, gridY, game.selectedTowerType)) {
          game.placingTower = false;
          game.selectedTowerType = null;
          updateTowerButtons();
        }
      } else {
        // Check if clicking on existing building
        const clickedBuilding = getBuildingAt(x, y);
        if (clickedBuilding) {
          // Could show building info here
          return;
        }
        
        // Check if clicking on existing tower
        const clickedTower = game.towers.find(t => {
          const dist = Math.hypot(t.x - x, t.y - y);
          return dist <= 16;
        });
        
        if (clickedTower) {
          selectTower(clickedTower);
        } else {
          deselectTower();
        }
      }
    });
    
    game.canvas.addEventListener('mousemove', (e) => {
      const rect = game.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      if (game.wireMode && game.connectingWire) {
        game.connectingWire.x = x;
        game.connectingWire.y = y;
        game.canvas.style.cursor = 'crosshair';
      } else if (game.placingBuilding) {
        const gridX = Math.floor(x / CONFIG.tileSize);
        const gridY = Math.floor(y / CONFIG.tileSize);
        game.canvas.style.cursor = canPlaceBuilding(gridX, gridY) ? 'crosshair' : 'not-allowed';
      } else if (game.placingTower) {
        const gridX = Math.floor(x / CONFIG.tileSize);
        const gridY = Math.floor(y / CONFIG.tileSize);
        game.canvas.style.cursor = canPlaceTower(gridX, gridY) ? 'crosshair' : 'not-allowed';
      } else {
        game.canvas.style.cursor = 'default';
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // CTRL+O to open passcode panel
      if (e.ctrlKey && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        openPasscodePanel();
      }
    });
  }

  // ============================================
  // UI FUNCTIONS
  // ============================================
  function updateHUD() {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1245',message:'updateHUD entry',data:{kills:game.kills,lives:game.lives,money:game.money,wave:game.wave},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    document.getElementById('lives').textContent = game.lives;
    document.getElementById('money').textContent = game.money;
    document.getElementById('wave').textContent = `${game.wave}/${game.maxWave}`;
    document.getElementById('kills').textContent = game.kills;
    // #region agent log
    const killsEl = document.getElementById('kills');
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1249',message:'kills element check',data:{killsElementExists:!!killsEl,currentKills:game.kills},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    
    updateTowerButtons();
    updateBuildingButtons();
  }

  function updateBuildingButtons() {
    const difficulty = DIFFICULTIES[game.selectedDifficulty];
    
    document.querySelectorAll('.building-btn').forEach(btn => {
      const type = btn.dataset.type;
      const baseCost = parseInt(btn.dataset.cost);
      const cost = Math.floor(baseCost * difficulty.towerCostMultiplier);
      
      if (game.money < cost) {
        btn.classList.add('disabled');
      } else {
        btn.classList.remove('disabled');
      }
      
      if (game.selectedBuildingType === type) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
    });
    
    // Update wire mode button
    const wireBtn = document.getElementById('wireModeBtn');
    if (wireBtn) {
      if (game.wireMode) {
        wireBtn.classList.add('selected');
      } else {
        wireBtn.classList.remove('selected');
      }
    }
  }

  function updateTowerButtons() {
    const difficulty = DIFFICULTIES[game.selectedDifficulty];
    
    document.querySelectorAll('.tower-btn').forEach(btn => {
      const type = btn.dataset.type;
      const baseCost = parseInt(btn.dataset.cost);
      const cost = Math.floor(baseCost * difficulty.towerCostMultiplier);
      
      if (game.money < cost) {
        btn.classList.add('disabled');
      } else {
        btn.classList.remove('disabled');
      }
      
      if (game.selectedTowerType === type) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
    });
    
    const startBtn = document.getElementById('startWaveBtn');
    startBtn.disabled = game.waveActive;
    startBtn.textContent = game.waveActive ? '⏳ WAVE IN PROGRESS' : '▶️ START WAVE';
  }

  function selectTower(tower) {
    game.selectedTower = tower;
    const info = document.getElementById('towerInfo');
    info.style.display = 'block';
    
    document.getElementById('towerInfoName').textContent = 
      `${tower.stats.name} (Level ${tower.level})`;
    
    document.getElementById('towerInfoStats').innerHTML = `
      Damage: ${Math.round(tower.stats.damage)}<br>
      Range: ${Math.round(tower.stats.range)}<br>
      Fire Rate: ${tower.stats.fireRate.toFixed(2)}s
    `;
    
    document.getElementById('upgradeCost').textContent = tower.stats.upgradeCost;
    document.getElementById('sellValue').textContent = tower.stats.sellValue;
  }

  function deselectTower() {
    game.selectedTower = null;
    document.getElementById('towerInfo').style.display = 'none';
  }

  function setupUI() {
    // Main menu buttons
    document.getElementById('playBtn').addEventListener('click', () => {
      document.getElementById('mainMenu').style.display = 'none';
      document.getElementById('gameCanvas').style.display = 'block';
      document.getElementById('hud').style.display = 'block';
      resetGame();
    });
    
    document.getElementById('howToPlayBtn').addEventListener('click', () => {
      document.getElementById('mainMenu').style.display = 'none';
      document.getElementById('howToPlayMenu').style.display = 'flex';
    });
    
    document.getElementById('backToMenuBtn').addEventListener('click', () => {
      document.getElementById('howToPlayMenu').style.display = 'none';
      document.getElementById('mainMenu').style.display = 'flex';
    });
    
    // Tower selection
    document.querySelectorAll('.tower-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        const difficulty = DIFFICULTIES[game.selectedDifficulty];
        const baseCost = parseInt(btn.dataset.cost);
        const cost = Math.floor(baseCost * difficulty.towerCostMultiplier);
        
        if (game.money >= cost) {
          game.selectedTowerType = type;
          game.placingTower = true;
          game.placingBuilding = false;
          game.wireMode = false;
          game.selectedBuildingType = null;
          deselectTower();
          updateTowerButtons();
          updateBuildingButtons();
        }
      });
    });
    
    // Building selection
    document.querySelectorAll('.building-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        const difficulty = DIFFICULTIES[game.selectedDifficulty];
        const baseCost = parseInt(btn.dataset.cost);
        const cost = Math.floor(baseCost * difficulty.towerCostMultiplier);
        
        if (game.money >= cost) {
          game.selectedBuildingType = type;
          game.placingBuilding = true;
          game.placingTower = false;
          game.wireMode = false;
          game.selectedTowerType = null;
          deselectTower();
          updateTowerButtons();
          updateBuildingButtons();
        }
      });
    });
    
    // Wire mode button
    const wireBtn = document.getElementById('wireModeBtn');
    if (wireBtn) {
      wireBtn.addEventListener('click', () => {
        game.wireMode = !game.wireMode;
        game.placingBuilding = false;
        game.placingTower = false;
        game.selectedBuildingType = null;
        game.selectedTowerType = null;
        game.connectingWire = null;
        deselectTower();
        updateTowerButtons();
        updateBuildingButtons();
      });
    }
    
    // Start wave
    document.getElementById('startWaveBtn').addEventListener('click', startWave);
    
    // Pause
    document.getElementById('pauseBtn').addEventListener('click', () => {
      game.paused = true;
      document.getElementById('pauseMenu').style.display = 'flex';
    });
    
    document.getElementById('resumeBtn').addEventListener('click', () => {
      game.paused = false;
      document.getElementById('pauseMenu').style.display = 'none';
    });
    
    // Tower actions
    document.getElementById('upgradeTowerBtn').addEventListener('click', () => {
      if (game.selectedTower && game.selectedTower.upgrade()) {
        selectTower(game.selectedTower);
        updateHUD();
      }
    });
    
    document.getElementById('sellTowerBtn').addEventListener('click', () => {
      if (game.selectedTower) {
        game.selectedTower.sell();
        const index = game.towers.indexOf(game.selectedTower);
        game.towers.splice(index, 1);
        deselectTower();
        updateHUD();
      }
    });
    
    // Restart buttons
    [
      'restartBtn',
      'restartBtn2',
      'restartBtn3'
    ].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => location.reload());
    });
    
    // Main menu buttons
    [
      'mainMenuBtn',
      'mainMenuBtn2',
      'mainMenuBtn3'
    ].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => location.reload());
    });
  }

  // ============================================
  // GAME STATES
  // ============================================
  function resetGame() {
    const difficulty = DIFFICULTIES[game.selectedDifficulty];
    
    game.money = difficulty.startingMoney;
    game.lives = difficulty.startingLives;
    game.wave = 0;
    game.kills = 0;
    game.towers = [];
    game.enemies = [];
    game.projectiles = [];
    game.particles = [];
    game.selectedTower = null;
    game.selectedTowerType = null;
    game.placingTower = false;
    game.selectedBuildingType = null;
    game.placingBuilding = false;
    game.buildings = [];
    game.wires = [];
    game.pulses = [];
    game.connectingWire = null;
    game.wireMode = false;
    game.waveActive = false;
    game.enemiesSpawned = 0;
    game.enemiesPerWave = 0;
    game.spawnTimer = 0;
    game.paused = false;
    game.gameOver = false;
    game.victory = false;
    
    updateHUD();
  }

  function setupDifficultySelection() {
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Remove active class from all buttons
        document.querySelectorAll('.difficulty-btn').forEach(b => {
          b.classList.remove('active');
          b.style.border = '2px solid transparent';
        });
        
        // Add active class to clicked button
        btn.classList.add('active');
        btn.style.border = '2px solid #00ff88';
        
        // Update selected difficulty
        game.selectedDifficulty = btn.dataset.difficulty;
      });
    });
  }

  // ============================================
  // DEV COMMANDS SYSTEM
  // ============================================
  function openPasscodePanel() {
    const panel = document.getElementById('passcodePanel');
    panel.style.display = 'flex';
    const input = document.getElementById('passcodeInput');
    input.value = '';
    input.focus();
  }

  function closePasscodePanel() {
    document.getElementById('passcodePanel').style.display = 'none';
    document.getElementById('passcodeInput').value = '';
  }

  function openDevPanel() {
    if (!game.devMode) return;
    document.getElementById('devPanel').style.display = 'flex';
  }

  function closeDevPanel() {
    document.getElementById('devPanel').style.display = 'none';
  }

  function setupDevCommands() {
    // Passcode panel
    document.getElementById('passcodeSubmitBtn').addEventListener('click', () => {
      const input = document.getElementById('passcodeInput');
      if (input.value === '7994') {
        game.devMode = true;
        closePasscodePanel();
        openDevPanel();
      } else {
        input.value = '';
        input.placeholder = 'Wrong passcode!';
        setTimeout(() => {
          input.placeholder = 'Enter passcode...';
        }, 2000);
      }
    });

    document.getElementById('passcodeCancelBtn').addEventListener('click', closePasscodePanel);

    // Allow Enter key to submit passcode
    document.getElementById('passcodeInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('passcodeSubmitBtn').click();
      }
      if (e.key === 'Escape') {
        closePasscodePanel();
      }
    });

    // Close dev panel
    document.getElementById('devCloseBtn').addEventListener('click', closeDevPanel);

    // Add Money
    document.getElementById('devAddMoneyBtn').addEventListener('click', () => {
      const amount = parseInt(document.getElementById('devMoneyInput').value) || 0;
      game.money += amount;
      updateHUD();
    });

    // Set Lives
    document.getElementById('devSetLivesBtn').addEventListener('click', () => {
      const lives = parseInt(document.getElementById('devLivesInput').value) || 0;
      game.lives = Math.max(0, lives);
      updateHUD();
    });

    // Set Wave
    document.getElementById('devSetWaveBtn').addEventListener('click', () => {
      const wave = parseInt(document.getElementById('devWaveInput').value) || 1;
      game.wave = Math.max(0, Math.min(wave, game.maxWave));
      updateHUD();
    });

    // Set Kills
    document.getElementById('devSetKillsBtn').addEventListener('click', () => {
      const kills = parseInt(document.getElementById('devKillsInput').value) || 0;
      game.kills = Math.max(0, kills);
      updateHUD();
    });

    // Kill All Enemies
    document.getElementById('devKillAllEnemiesBtn').addEventListener('click', () => {
      for (const enemy of game.enemies) {
        if (!enemy.dead) {
          enemy.die();
        }
      }
      updateHUD();
    });

    // Complete Current Wave
    document.getElementById('devCompleteWaveBtn').addEventListener('click', () => {
      // Kill all enemies
      for (const enemy of game.enemies) {
        if (!enemy.dead) {
          enemy.die();
        }
      }
      // End wave
      endWave();
    });

    // Max Upgrade All Towers
    document.getElementById('devMaxUpgradeAllBtn').addEventListener('click', () => {
      for (const tower of game.towers) {
        // Upgrade up to level 10
        while (tower.level < 10 && game.money >= tower.stats.upgradeCost) {
          tower.upgrade();
        }
      }
      updateHUD();
    });

    // Clear All Towers & Buildings
    document.getElementById('devClearAllBtn').addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all towers and buildings?')) {
        game.towers = [];
        game.buildings = [];
        game.wires = [];
        game.pulses = [];
        game.selectedTower = null;
        deselectTower();
        updateHUD();
      }
    });

    // Win Game
    document.getElementById('devWinGameBtn').addEventListener('click', () => {
      if (confirm('Are you sure you want to win the game?')) {
        game.wave = game.maxWave;
        // Kill all enemies
        for (const enemy of game.enemies) {
          if (!enemy.dead) {
            enemy.die();
          }
        }
        victory();
      }
    });
  }

  function gameOver() {
    game.gameOver = true;
    document.getElementById('finalWave').textContent = game.wave;
    document.getElementById('finalKills').textContent = game.kills;
    document.getElementById('gameOverMenu').style.display = 'flex';
  }

  function victory() {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1524',message:'victory entry',data:{kills:game.kills,money:game.money,towersCount:game.towers.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion
    game.victory = true;
    document.getElementById('victoryKills').textContent = game.kills;
    const victoryMoneyEl = document.getElementById('victoryMoney');
    const victoryAccuracyEl = document.getElementById('victoryAccuracy');
    const victoryTowersEl = document.getElementById('victoryTowers');
    if (victoryMoneyEl) {
      // Calculate total money earned (current money + all spent)
      const totalEarned = game.money + game.towers.reduce((sum, t) => sum + t.totalCost, 0) + 
                         game.buildings.reduce((sum, b) => sum + b.totalCost, 0);
      victoryMoneyEl.textContent = totalEarned;
    }
    if (victoryAccuracyEl) {
      // Simple accuracy calculation (could be improved)
      const accuracy = game.kills > 0 ? Math.min(100, Math.round((game.kills / (game.kills + (game.maxWave * 20))) * 100)) : 0;
      victoryAccuracyEl.textContent = accuracy;
    }
    if (victoryTowersEl) {
      victoryTowersEl.textContent = game.towers.length;
    }
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/bcdb17a9-1cfa-402a-bab1-4f8e3838648e',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'game.js:1528',message:'victory elements check',data:{victoryMoneyExists:!!victoryMoneyEl,victoryAccuracyExists:!!victoryAccuracyEl,victoryTowersExists:!!victoryTowersEl},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion
    document.getElementById('victoryMenu').style.display = 'flex';
  }

  // ============================================
  // RENDERING
  // ============================================
  function draw() {
    const ctx = game.ctx;
    
    // Clear
    ctx.fillStyle = '#2d5016';
    ctx.fillRect(0, 0, game.canvas.width, game.canvas.height);
    
    // Draw grid
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CONFIG.mapWidth; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CONFIG.tileSize, 0);
      ctx.lineTo(x * CONFIG.tileSize, game.canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= CONFIG.mapHeight; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CONFIG.tileSize);
      ctx.lineTo(game.canvas.width, y * CONFIG.tileSize);
      ctx.stroke();
    }
    
    // Draw path
    ctx.fillStyle = '#d4a574';
    for (const tile of game.path) {
      ctx.fillRect(
        tile.x * CONFIG.tileSize,
        tile.y * CONFIG.tileSize,
        CONFIG.tileSize,
        CONFIG.tileSize
      );
    }
    
    // Draw wires
    for (const wire of game.wires) {
      wire.draw(ctx);
    }
    
    // Draw buildings
    for (const building of game.buildings) {
      building.draw(ctx);
    }
    
    // Draw towers
    for (const tower of game.towers) {
      tower.draw(ctx);
    }
    
    // Draw pulses
    for (const pulse of game.pulses) {
      pulse.draw(ctx);
    }
    
    // Draw enemies
    for (const enemy of game.enemies) {
      enemy.draw(ctx);
    }
    
    // Draw projectiles
    for (const proj of game.projectiles) {
      proj.draw(ctx);
    }
    
    // Draw particles
    drawParticles(ctx);
    
    // Draw wire placement preview
    if (game.wireMode && game.connectingWire) {
      const rect = game.canvas.getBoundingClientRect();
      const mouseX = game.connectingWire.x;
      const mouseY = game.connectingWire.y;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(game.connectingWire.from.x, game.connectingWire.from.y);
      ctx.lineTo(mouseX, mouseY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    // Draw placement preview
    if (game.placingTower && game.selectedTowerType) {
      const rect = game.canvas.getBoundingClientRect();
      // This would show tower placement preview
    }
  }

  // ============================================
  // GAME LOOP
  // ============================================
  function update(dt) {
    if (game.paused || game.gameOver || game.victory) return;
    
    updateWave(dt);
    
    // Update buildings
    for (const building of game.buildings) {
      if (building.update) building.update(dt);
    }
    
    // Update towers
    for (const tower of game.towers) {
      tower.update(dt);
    }
    
    // Update enemies
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      game.enemies[i].update(dt);
      if (game.enemies[i].dead) {
        game.enemies.splice(i, 1);
      }
    }
    
    // Update projectiles
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      game.projectiles[i].update(dt);
      if (game.projectiles[i].dead) {
        game.projectiles.splice(i, 1);
      }
    }
    
    // Update pulses
    for (let i = game.pulses.length - 1; i >= 0; i--) {
      if (game.pulses[i].update(dt)) {
        game.pulses.splice(i, 1);
      }
    }
    
    // Spawn new pulses on active wires (GPU to AI)
    for (const wire of game.wires) {
      const fromGPU = wire.from.type && wire.from.type.startsWith('gpu');
      const toAI = wire.to.type === 'ai';
      const fromAI = wire.from.type === 'ai';
      const toGPU = wire.to.type && wire.to.type.startsWith('gpu');
      
      if ((fromGPU && toAI && wire.from.powered) || (fromAI && toGPU && wire.to.powered)) {
        const gpuBuilding = fromGPU ? wire.from : wire.to;
        // Spawn pulse every 2 seconds if GPU is powered
        if (gpuBuilding.powered && Math.random() < dt * 0.5) {
          game.pulses.push(new Pulse(wire));
        }
      }
    }
    
    updateParticles(dt);
  }

  function gameLoop(timestamp) {
    const dt = Math.min((timestamp - game.lastTime) / 1000, 0.1);
    game.lastTime = timestamp;
    
    update(dt);
    draw();
    
    requestAnimationFrame(gameLoop);
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    game.canvas = document.getElementById('gameCanvas');
    game.ctx = game.canvas.getContext('2d');
    
    game.canvas.width = CONFIG.mapWidth * CONFIG.tileSize;
    game.canvas.height = CONFIG.mapHeight * CONFIG.tileSize;
    
    generateMap();
    setupUI();
    setupInput();
    setupDifficultySelection();
    setupDevCommands();
    resetGame();
    updateHUD();
    
    game.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  }

  // Start game when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
