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
    map: [],
    path: [],
    waveActive: false,
    enemiesSpawned: 0,
    enemiesPerWave: 0,
    spawnTimer: 0,
    spawnInterval: 1.5,
    lastTime: 0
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
    }

    update(dt) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      
      // Find target
      if (!this.target || this.target.dead || !this.isInRange(this.target)) {
        this.target = this.findTarget();
      }
      
      // Shoot at target
      if (this.target && this.cooldown === 0) {
        this.shoot();
        this.cooldown = this.stats.fireRate;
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
      
      if (game.placingTower && game.selectedTowerType) {
        if (placeTower(gridX, gridY, game.selectedTowerType)) {
          game.placingTower = false;
          game.selectedTowerType = null;
          updateTowerButtons();
        }
      } else {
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
      if (!game.placingTower) return;
      
      const rect = game.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      game.canvas.style.cursor = canPlaceTower(
        Math.floor(x / CONFIG.tileSize),
        Math.floor(y / CONFIG.tileSize)
      ) ? 'crosshair' : 'not-allowed';
    });
  }

  // ============================================
  // UI FUNCTIONS
  // ============================================
  function updateHUD() {
    document.getElementById('lives').textContent = game.lives;
    document.getElementById('money').textContent = game.money;
    document.getElementById('wave').textContent = `${game.wave}/${game.maxWave}`;
    
    updateTowerButtons();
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
          deselectTower();
          updateTowerButtons();
        }
      });
    });
    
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

  function gameOver() {
    game.gameOver = true;
    document.getElementById('finalWave').textContent = game.wave;
    document.getElementById('finalKills').textContent = game.kills;
    document.getElementById('gameOverMenu').style.display = 'flex';
  }

  function victory() {
    game.victory = true;
    document.getElementById('victoryKills').textContent = game.kills;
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
    
    // Draw towers
    for (const tower of game.towers) {
      tower.draw(ctx);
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
    
    for (const tower of game.towers) {
      tower.update(dt);
    }
    
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      game.enemies[i].update(dt);
      if (game.enemies[i].dead) {
        game.enemies.splice(i, 1);
      }
    }
    
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      game.projectiles[i].update(dt);
      if (game.projectiles[i].dead) {
        game.projectiles.splice(i, 1);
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