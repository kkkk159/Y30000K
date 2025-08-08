const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;

// --- Game State ---
let gameOver = false;
let lives = 3;
let gameTime = 0;
let lastLifeUpdate = 0;
let lastDeadline = 0;

// --- Base Settings ---
const textSettings = {
    font: '30px Arial',
    speed: 2,
    width: 60,
    height: 30
};

// --- Player ---
const player = {
    x: canvas.width / 2,
    y: canvas.height - 30,
    radius: 20,
    color: 'white',
    angle: -Math.PI / 2,
    rotationSpeed: 0.05
};

// --- Projectiles ---
const projectiles = [];
const projectile = {
    radius: 5,
    color: 'white',
    speed: 7
};

// --- Blocks ---
const blocks = [];
const block = {
    width: textSettings.width, // Unify size with text
    height: textSettings.height, // Unify size with text
    color: 'white',
    speed: 1
};

// --- Dropped Text ---
const droppedText = [];

// --- Drawing Functions ---
function drawPlayer() {
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = player.color;
    ctx.fill();
    ctx.closePath();

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.beginPath();
    ctx.rect(0, -5, 40, 10);
    ctx.fillStyle = player.color;
    ctx.fill();
    ctx.closePath();
    ctx.restore();
}

function drawProjectiles() {
    for (const p of projectiles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, projectile.radius, 0, Math.PI * 2);
        ctx.fillStyle = projectile.color;
        ctx.fill();
        ctx.closePath();
    }
}

function drawBlocks() {
    for (const b of blocks) {
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.closePath();
    }
}

function drawDroppedText() {
    for (const dt of droppedText) {
        ctx.fillStyle = dt.color;
        ctx.font = dt.font;
        ctx.fillText(dt.value, dt.x, dt.y);
    }
}

function drawUI() {
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.textAlign = 'right';
    const minutes = Math.floor(gameTime / 60);
    const seconds = (gameTime % 60).toString().padStart(2, '0');
    ctx.fillText(`Time: ${minutes}:${seconds}`, canvas.width - 10, 30);

    ctx.textAlign = 'left';
    ctx.fillText('Lives:', 10, 30);
    for (let i = 0; i < lives; i++) {
        ctx.beginPath();
        ctx.arc(80 + (i * 30), 25, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.closePath();
    }
}

// --- Input Handling ---
let rightPressed = false;
let leftPressed = false;

document.addEventListener('keydown', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = true;
    if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = true;
    if (e.code === 'Space' && !gameOver) {
        projectiles.push({
            x: player.x + Math.cos(player.angle) * 40,
            y: player.y + Math.sin(player.angle) * 40,
            dx: Math.cos(player.angle) * projectile.speed,
            dy: Math.sin(player.angle) * projectile.speed
        });
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = false;
    if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = false;
});

// --- Game Logic ---
function update(timestamp) {
    gameTime = Math.floor(timestamp / 1000);

    if (gameOver) {
        ctx.fillStyle = 'white';
        ctx.font = '50px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
        return;
    }

    // --- Timers ---
    if (gameTime > 0 && gameTime % 60 === 0 && gameTime !== lastLifeUpdate) {
        lives--;
        lastLifeUpdate = gameTime;
    }

    if (gameTime > 0 && gameTime % 10 === 0 && gameTime !== lastDeadline) {
        lastDeadline = gameTime;
        droppedText.push({
            ...textSettings,
            x: Math.random() * (canvas.width - textSettings.width),
            y: 0,
            value: '(╯°□°）╯︵ ┻━┻',
            color: 'green',
            font: '40px Arial' // Only override visuals
        });
    }

    // --- Difficulty Increase ---
    if (gameTime > 90) {
        block.speed = 1 + (gameTime - 90) * 0.01;
    }

    // --- Updates ---
    // Player
    if (rightPressed) player.angle += player.rotationSpeed;
    if (leftPressed) player.angle -= player.rotationSpeed;

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
            projectiles.splice(i, 1);
        }
    }

    // Blocks
    for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        b.y += block.speed;

        if (b.y + b.height > canvas.height) {
            droppedText.push({ ...textSettings, x: b.x, y: b.y, value: 'error', color: 'red' });
            blocks.splice(i, 1);
            continue;
        }

        for (let j = projectiles.length - 1; j >= 0; j--) {
            const p = projectiles[j];
            if (p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height) {
                droppedText.push({ ...textSettings, x: b.x, y: b.y, value: 'text', color: 'blue' });
                blocks.splice(i, 1);
                projectiles.splice(j, 1);
                break;
            }
        }
    }

    // Dropped Text Physics
    for (let i = 0; i < droppedText.length; i++) {
        const dt = droppedText[i];
        let isFalling = true;

        // Check collision with canvas bottom
        if (dt.y + dt.height >= canvas.height) {
            isFalling = false;
            dt.y = canvas.height - dt.height; // Snap to bottom
        }

        // Check collision with other dropped text
        for (let j = 0; j < droppedText.length; j++) {
            if (i === j) continue;
            const otherDt = droppedText[j];

            // Simple AABB collision detection
            if (dt.x < otherDt.x + otherDt.width &&
                dt.x + dt.width > otherDt.x &&
                dt.y + dt.height > otherDt.y &&
                dt.y < otherDt.y + otherDt.height) {

                // If current text is falling onto another text
                if (dt.y < otherDt.y) {
                    isFalling = false;
                    dt.y = otherDt.y - dt.height; // Land on top
                }
            }
        }

        if (isFalling) {
            dt.y += dt.speed;
        }

        if (!isFalling && dt.y < 20) {
            gameOver = true;
        }
    }

    if (lives <= 0) {
        gameOver = true;
    }

    // --- Drawing ---
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPlayer();
    drawProjectiles();
    drawBlocks();
    drawDroppedText();
    drawUI();

    requestAnimationFrame(update);
}

// --- Game Start ---
const blockSpawner = setInterval(() => {
    if (!gameOver) {
        blocks.push({ ...block, x: Math.random() * (canvas.width - block.width), y: 0 });
    }
}, 2000);

update(0);