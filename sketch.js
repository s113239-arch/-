let playerImg;
let enemyImg;
let bulletImg;
let enemyBulletImg;
let bgImg;

// Player
const player = {
    x: 0, // Will be set in setup()
    y: 0, // Will be set in setup()
    width: 50,
    height: 50,
    color: 'blue',
    speed: 5,
    dx: 0,
    dy: 0, // Added for vertical movement
    health: 3,
    maxHealth: 3,
    isHit: false,
    hitTimer: 0
};

// Weapons
const weapons = [
    { name: 'Pistol', fireRate: 500, bulletSpeed: 7, bulletCount: 1, spread: 0 },
    { name: 'Machine Gun', fireRate: 100, bulletSpeed: 10, bulletCount: 1, spread: 5 },
    { name: 'Shotgun', fireRate: 800, bulletSpeed: 5, bulletCount: 5, spread: 20 }
];
let currentWeapon = 1; // Fixed to Machine Gun (index 1)
let canShoot = true;

// Bullets
const bullets = [];
const enemyBullets = [];
const enemyBulletSpeed = 4;


// Enemies
const enemies = [];
const enemyWidth = 50;
const enemyHeight = 50;
let enemySpeed = 2; // Changed to let for difficulty scaling
let enemySpawnInterval = 2000; // milliseconds
let enemySpawnTimer; // To hold the setInterval ID

// Score and Level
let score = 0;
let level = 1; // Current level
let scoreToNextLevel = 10; // Score needed to level up
const levelUpScoreMultiplier = 1.5; // Multiplier for score needed for next level

// Game state
let gameOver = false;
let muzzleFlashTimer = 0;

function preload() {
    // Load placeholder images. User should replace these with actual assets.
    // For now, we'll draw shapes, but the structure for images is here.
    // playerImg = loadImage('assets/player.png');
    // enemyImg = loadImage('assets/enemy.png');
    // bulletImg = loadImage('assets/bullet.png');
    // enemyBulletImg = loadImage('assets/enemy_bullet.png');
    // bgImg = loadImage('assets/battlefield_bg.png');
}

// Stars for background
const stars = [];

function setup() {
    createCanvas(1000, 800); // Expanded from 800x600
    player.x = width / 2 - player.width / 2;
    player.y = height - 50 - player.height / 2;
    rectMode(CORNER);
    textAlign(LEFT, TOP);
    textSize(20);

    // Initialize stars (increased count for larger screen)
    for (let i = 0; i < 150; i++) {
        stars.push({
            x: random(width),
            y: random(height),
            size: random(1, 3),
            speed: random(1, 5)
        });
    }

    // Initialize level and score for new game
    level = 1;
    score = 0;
    scoreToNextLevel = 10;

    enemySpawnTimer = setInterval(spawnEnemy, enemySpawnInterval);
}

function draw() {
    if (gameOver) {
        background(0, 0, 0, 200); // Semi-transparent black for game over
        fill(255);
        textAlign(CENTER, CENTER);
        textSize(40);
        text('Game Over', width / 2, height / 2);
        textSize(20);
        text(`Final Score: ${score}`, width / 2, height / 2 + 40);
        textSize(16); // Smaller text for instruction
        text('Press R to Restart', width / 2, height / 2 + 80); // New line for restart instruction
        noLoop();
        return;
    }

    // Clear the canvas to show the HTML background
    clear();

    drawPlayer();
    drawBullets();
    drawEnemyBullets();
    drawEnemies();
    drawScore();
    drawWeapon();
    drawHealth();
    drawLevel();

    newPos();
    updateBullets();
    updateEnemyBullets();
    updateEnemies();

    // Continuous shooting when Space is held
    if (keyIsDown(32)) {
        shoot();
    }

    if (player.isHit) {
        player.hitTimer--;
        if (player.hitTimer <= 0) {
            player.isHit = false;
        }
    }

    if (score >= scoreToNextLevel) {
        levelUp();
    }
}

function drawStars() {
    push();
    fill(255, 255, 255, 150);
    noStroke();
    stars.forEach(star => {
        ellipse(star.x, star.y, star.size);
        star.y += star.speed;
        if (star.y > height) {
            star.y = 0;
            star.x = random(width);
        }
    });
    pop();
}

function levelUp() {
    level++;
    scoreToNextLevel = floor(scoreToNextLevel * levelUpScoreMultiplier); // Increase score needed for next level

    // Increase difficulty
    enemySpeed += 0.2; // Slightly increase enemy speed
    enemySpawnInterval = max(500, enemySpawnInterval - 100); // Decrease spawn interval, min 500ms

    // Reset enemy spawn timer with new interval
    clearInterval(enemySpawnTimer);
    enemySpawnTimer = setInterval(spawnEnemy, enemySpawnInterval);

    // Optional: Heal player slightly or give a temporary boost
    // player.health = min(player.health + 1, 5); // Example: heal 1 health, max 5
    console.log(`Level Up! Current Level: ${level}, Next Level Score: ${scoreToNextLevel}`);
}

function drawPlayer() {
    push();
    translate(player.x + player.width / 2, player.y + player.height / 2);

    // Muzzle Flash
    if (muzzleFlashTimer > 0) {
        noStroke();
        fill(255, 255, 100, 200);
        ellipse(0, -player.height / 2 - 5, 15, 20);
        fill(255, 255, 255);
        ellipse(0, -player.height / 2 - 5, 8, 12);
        muzzleFlashTimer--;
    }

    // Engine Exhaust (Flickering effect)
    if (!gameOver) {
        noStroke();
        fill(255, 100, 0, random(150, 255));
        ellipse(0, player.height / 2, 15, 20 + random(0, 15));
        fill(255, 200, 0, random(150, 255));
        ellipse(0, player.height / 2, 8, 10 + random(0, 10));
    }

    // Hit effect (Flickering flash during invincibility)
    if (player.isHit) {
        if (frameCount % 4 < 2) {
            fill(255, 255, 255);
        } else {
            fill(50, 100, 255);
        }
    } else {
        fill(50, 100, 255); // Normal body color
    }

    // --- Persistent Damage Fire Effect ---
    // The less health the player has, the more fire appears
    let damageLevel = 3 - player.health; // 0 = healthy, 1 = hit once, 2 = hit twice
    if (damageLevel > 0) {
        push();
        // Number of flames increases with damage: Level 1 -> 3 flames, Level 2 -> 7 flames
        let flameCount = damageLevel === 1 ? 3 : 7;
        
        for (let i = 0; i < flameCount; i++) {
            let fireX = random(-20, 20);
            let fireY = random(-25, 15);
            noStroke();
            // Outer flame
            fill(255, random(0, 100), 0, 200);
            ellipse(fireX, fireY, random(10, 25), random(15, 35));
            // Inner flame
            fill(255, 255, 0, 200);
            ellipse(fireX, fireY + 5, random(5, 12), random(8, 20));
            // Smoke
            fill(30, 30, 30, 180);
            ellipse(fireX + random(-8, 8), fireY - 20, random(12, 20));
        }
        pop();
    }
    
    stroke(0);
    strokeWeight(1);

    // Main Wings
    fill(70, 120, 255);
    triangle(-player.width / 2, 10, player.width / 2, 10, 0, -player.height / 2);
    
    // Fuselage (Body)
    fill(50, 100, 255);
    rect(-10, -player.height / 2, 20, player.height, 5);
    
    // Cockpit
    fill(100, 200, 255);
    ellipse(0, -5, 12, 18);
    
    // Tail Wings
    fill(70, 120, 255);
    triangle(-15, player.height / 2 - 10, 15, player.height / 2 - 10, 0, player.height / 2 - 20);
    rect(-18, player.height / 2 - 10, 36, 5, 2);

    pop();
}

function drawBullets() {
    bullets.forEach(bullet => {
        if (bulletImg) {
            image(bulletImg, bullet.x, bullet.y, bullet.width, bullet.height);
        } else {
            push();
            noStroke();
            // Bullet glow
            fill(255, 50, 0, 100);
            ellipse(bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.width * 2, bullet.height * 1.5);
            // Bullet body
            fill(255, 255, 0);
            rect(bullet.x, bullet.y, bullet.width, bullet.height, 2);
            pop();
        }
    });
}

function drawEnemyBullets() {
    enemyBullets.forEach(bullet => {
        if (enemyBulletImg) {
            image(enemyBulletImg, bullet.x, bullet.y, bullet.width, bullet.height);
        } else {
            push();
            noStroke();
            // Enemy bullet glow
            fill(255, 0, 255, 100);
            ellipse(bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.width * 2, bullet.height * 1.5);
            fill(200, 0, 255);
            rect(bullet.x, bullet.y, bullet.width, bullet.height, 2);
            pop();
        }
    });
}

function drawEnemies() {
    enemies.forEach(enemy => {
        if (enemy.isExploding) {
            // Enhanced Explosion effect
            for (let i = 0; i < 5; i++) {
                let r = random(200, 255);
                let g = random(100, 200);
                let b = 0;
                fill(r, g, b, map(enemy.explosionTimer, 0, 10, 0, 255));
                noStroke();
                ellipse(enemy.x + enemy.width/2 + random(-20, 20),
                        enemy.y + enemy.height/2 + random(-20, 20),
                        random(20, 40));
            }
        } else {
            push();
            translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            
            // --- Enemy Health Bar ---
            push();
            resetMatrix(); // Go back to screen coordinates for the health bar
            fill(50);
            noStroke();
            rect(enemy.x + 5, enemy.y - 10, enemy.width - 10, 5, 2); // Background
            let enemyHealthColor = map(enemy.health, 0, enemy.maxHealth, 0, 255);
            fill(255 - enemyHealthColor, enemyHealthColor, 0); // Color transition from red to green
            rect(enemy.x + 5, enemy.y - 10, map(enemy.health, 0, enemy.maxHealth, 0, enemy.width - 10), 5, 2);
            pop();

            rotate(PI); // Face downwards
            // Engine Exhaust (Flickering effect)
            noStroke();
            fill(255, 50, 0, random(100, 200));
            ellipse(0, enemy.height / 2, 10, 15 + random(0, 10));

            stroke(0);
            strokeWeight(1);
            
            // Enemy Wings
            fill(150, 50, 50);
            beginShape();
            vertex(-enemy.width/2, -10);
            vertex(enemy.width/2, -10);
            vertex(10, 10);
            vertex(-10, 10);
            endShape(CLOSE);

            // Enemy Fuselage
            fill(100, 20, 20);
            rect(-8, -enemy.height / 2, 16, enemy.height, 3);

            // Enemy Cockpit
            fill(255, 50, 50, 200);
            ellipse(0, -5, 10, 15);

            pop();
        }
    });
}

function drawScore() {
    push();
    textAlign(LEFT, TOP); // Ensure text alignment is reset for score display
    fill(0, 0, 0, 150);
    noStroke();
    rect(10, 10, 200, 110, 10);
    stroke(100, 200, 255, 100);
    strokeWeight(1);
    noFill();
    rect(10, 10, 200, 110, 10);
    
    fill(255);
    noStroke();
    textSize(16);
    text(`SCORE: ${score}`, 20, 20);
    text(`WEAPON: ${weapons[currentWeapon].name}`, 20, 45);
    text(`HEALTH:`, 20, 70);
    
    // Health bar
    fill(50);
    rect(95, 73, 100, 12, 5);
    let healthColor = player.health > 1 ? color(0, 255, 0) : color(255, 0, 0);
    fill(healthColor);
    rect(95, 73, map(player.health, 0, player.maxHealth, 0, 100), 12, 5);
    
    fill(255);
    text(`LEVEL: ${level}`, 20, 95);
    pop();
}

function drawWeapon() {
    // Integrated into drawScore
}

function drawHealth() {
    // Integrated into drawScore
}

function drawLevel() {
    // Integrated into drawScore
}

function newPos() {
    player.x += player.dx;
    player.y += player.dy; // Apply vertical movement

    // Wall detection for horizontal movement
    if (player.x < 0) {
        player.x = 0;
    }
    if (player.x + player.width > width) {
        player.x = width - player.width;
    }

    // Wall detection for vertical movement
    if (player.y < 0) {
        player.y = 0;
    }
    if (player.y + player.height > height) {
        player.y = height - player.height;
    }
}

function updateBullets() {
    const bulletsToKeep = [];
    bullets.forEach(bullet => {
        bullet.x += bullet.dx;
        bullet.y += bullet.dy;

        let hitEnemyBullet = false;
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const enemyBullet = enemyBullets[i];
            if (
                bullet.x < enemyBullet.x + enemyBullet.width &&
                bullet.x + bullet.width > enemyBullet.x &&
                bullet.y < enemyBullet.y + enemyBullet.height &&
                bullet.y + bullet.height > enemyBullet.y
            ) {
                enemyBullets.splice(i, 1); // Remove enemy bullet
                hitEnemyBullet = true;
                break; // Player bullet can only hit one enemy bullet
            }
        }

        if (!hitEnemyBullet && (bullet.y + bullet.height >= 0 && bullet.x + bullet.width >= 0 && bullet.x <= width)) {
            bulletsToKeep.push(bullet);
        }
    });
    bullets.length = 0;
    bullets.push(...bulletsToKeep);
}

function updateEnemyBullets() {
    enemyBullets.forEach((bullet, index) => {
        bullet.y += bullet.speed;
        if (bullet.y > height) {
            enemyBullets.splice(index, 1);
        }

        // Check for collision with player
        if (
            player.x < bullet.x + bullet.width &&
            player.x + player.width > bullet.x &&
            player.y < bullet.y + bullet.height &&
            player.y + player.height > bullet.y &&
            !player.isHit
        ) {
            player.health--;
            player.isHit = true;
            player.hitTimer = 60;
            enemyBullets.splice(index, 1);
            if (player.health <= 0) {
                gameOver = true;
                clearInterval(enemySpawnTimer); // Stop spawning enemies
            }
        }
    });
}

function updateEnemies() {
    const enemiesToKeep = [];
    enemies.forEach((enemy, enemyIndex) => {
        if (enemy.isExploding) {
            enemy.explosionTimer--;
            if (enemy.explosionTimer > 0) {
                enemiesToKeep.push(enemy);
            }
            return;
        }

        enemy.y += enemySpeed;
        enemy.x += enemy.dx;

        // Dodge logic
        if (enemy.x < 0 || enemy.x + enemy.width > width) {
            enemy.dx *= -1;
        }
        if (random() < 0.01) {
            enemy.dx *= -1;
        }

        // Shoot
        const now = millis();
        if (now - enemy.lastShot > enemy.fireRate) {
            enemyShoot(enemy);
            enemy.lastShot = now;
        }

        // Collision with player
        if (
            player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y &&
            !player.isHit
        ) {
            player.health--;
            player.isHit = true;
            player.hitTimer = 60;
            if (player.health <= 0) {
                gameOver = true;
                clearInterval(enemySpawnTimer);
            }
        }

        // Check for collision with bullets
        bullets.forEach((bullet, bulletIndex) => {
            if (
                bullet.x < enemy.x + enemy.width &&
                bullet.x + bullet.width > enemy.x &&
                bullet.y < enemy.y + enemy.height &&
                bullet.y + bullet.height > enemy.y &&
                !enemy.isExploding
            ) {
                // Bullet hit enemy
                enemy.health--; // Reduce enemy health
                bullets.splice(bulletIndex, 1);

                if (enemy.health <= 0) {
                    // Trigger explosion only when health is 0
                    enemy.isExploding = true;
                    enemy.explosionTimer = 10;
                    score++;

                    // Recover health when enemy is destroyed
                    player.health = min(player.health + 1, player.maxHealth);
                    console.log(`Enemy destroyed! Health recovered: ${player.health}`);
                }
            }
        });

        if (enemy.y <= height) {
            enemiesToKeep.push(enemy);
        }
    });
    enemies.length = 0;
    enemies.push(...enemiesToKeep);
}

function spawnEnemy() {
    const x = random(width - enemyWidth);
    const y = -enemyHeight;
    const initialDx = (random() < 0.5 ? -1 : 1) * (random(1, 3));
    const baseHealth = 3; // Initial health for enemies
    enemies.push({ 
        x, y, 
        width: enemyWidth, 
        height: enemyHeight, 
        fireRate: random(200, 800), 
        bulletSpeed: random(3, 6), 
        lastShot: millis(), 
        dx: initialDx, 
        dodgeTimer: 0, 
        isExploding: false, 
        explosionTimer: 0,
        health: baseHealth,
        maxHealth: baseHealth
    });
}

function enemyShoot(enemy) {
    const bullet = {
        x: enemy.x + enemy.width / 2 - 2.5,
        y: enemy.y + enemy.height,
        width: 5,
        height: 10,
        speed: enemy.bulletSpeed
    };
    enemyBullets.push(bullet);
}

function shoot() {
    if (!canShoot) return;

    muzzleFlashTimer = 3; // Trigger muzzle flash

    const weapon = weapons[currentWeapon];
    for (let i = 0; i < weapon.bulletCount; i++) {
        const angle = (random() - 0.5) * weapon.spread;
        const bullet = {
            x: player.x + player.width / 2 - 2.5,
            y: player.y,
            width: 5,
            height: 10,
            dx: sin(angle * PI / 180) * weapon.bulletSpeed,
            dy: -cos(angle * PI / 180) * weapon.bulletSpeed
        };
        bullets.push(bullet);
    }

    canShoot = false;
    setTimeout(() => {
        canShoot = true;
    }, weapon.fireRate);
}

function keyPressed() {
    if (keyCode === RIGHT_ARROW) {
        player.dx = player.speed;
    } else if (keyCode === LEFT_ARROW) {
        player.dx = -player.speed;
    } else if (keyCode === UP_ARROW) { // Added for vertical movement
        player.dy = -player.speed;
    } else if (keyCode === DOWN_ARROW) { // Added for vertical movement
        player.dy = player.speed;
    } else if (key === 'r' || key === 'R') { // Check for 'R' key
        if (gameOver) {
            restartGame();
        }
    }
}

function restartGame() {
    gameOver = false;
    
    // Reset player state
    player.health = player.maxHealth;
    player.x = width / 2 - player.width / 2;
    player.y = height - 50 - player.height / 2;
    player.dx = 0;
    player.isHit = false;
    player.hitTimer = 0;

    // Clear bullets and enemies
    bullets.length = 0;
    enemyBullets.length = 0;
    enemies.length = 0;

    // Reset score and level
    score = 0;
    level = 1;
    scoreToNextLevel = 10;

    // Reset enemy difficulty
    enemySpeed = 2;
    enemySpawnInterval = 2000;
    clearInterval(enemySpawnTimer); // Clear old interval
    enemySpawnTimer = setInterval(spawnEnemy, enemySpawnInterval); // Start new interval

    loop(); // Resume the game loop
}

function keyReleased() {
    if (keyCode === RIGHT_ARROW || keyCode === LEFT_ARROW) {
        player.dx = 0;
    } else if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) { // Added for vertical movement
        player.dy = 0;
    }
}