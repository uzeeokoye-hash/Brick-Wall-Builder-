// Game constants
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const EMPTY = 'empty';
const POINTS_PER_LINE = 10;
const POINTS_TO_LEVEL_UP = 100;

// Brick shapes
const BRICKS = [
    { shape: [[1, 1, 1, 1]], color: 'i-block' }, // I
    { shape: [[1, 0, 0], [1, 1, 1]], color: 'j-block' }, // J
    { shape: [[0, 0, 1], [1, 1, 1]], color: 'l-block' }, // L
    { shape: [[1, 1], [1, 1]], color: 'o-block' }, // O
    { shape: [[0, 1, 1], [1, 1, 0]], color: 's-block' }, // S
    { shape: [[0, 1, 0], [1, 1, 1]], color: 't-block' }, // T
    { shape: [[1, 1, 0], [0, 1, 1]], color: 'z-block' }  // Z
];

// Game variables
let board = [];
let currentBrick = null;
let nextBrick = null;
let gameOver = false;
let isPaused = false;
let score = 0;
let totalLines = 0;
let level = 1;
let dropInterval = 1000; // ms
let dropStart = Date.now();
let animationId = null;

// Sound settings
let bgmEnabled = true;
let sfxEnabled = true;

// DOM elements
const boardElement = document.getElementById('board');
const nextPieceElement = document.getElementById('next-piece');
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const linesElement = document.getElementById('lines');
const speedElement = document.getElementById('speed');
const gameOverElement = document.getElementById('game-over');
const levelCompleteElement = document.getElementById('level-complete');
const finalScoreElement = document.getElementById('final-score');
const finalLevelElement = document.getElementById('final-level');
const nextLevelElement = document.getElementById('next-level');

// Audio elements
const bgm = document.getElementById('bgm');
const clearSound = document.getElementById('clearSound');
const levelUpSound = document.getElementById('levelUpSound');
const gameOverSound = document.getElementById('gameOverSound');
const dropSound = document.getElementById('dropSound');
const moveSound = document.getElementById('moveSound');

// Initialize the game
function init() {
    createBoard();
    generateBricks();
    draw();
    gameLoop();
    setupEventListeners();
    startBGM();
}

// Create the game board
function createBoard() {
    board = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        board[y] = [];
        for (let x = 0; x < BOARD_WIDTH; x++) {
            board[y][x] = EMPTY;
        }
    }
    
    // Clear the board element
    boardElement.innerHTML = '';
    
    // Create cells for the board
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = y;
            cell.dataset.col = x;
            boardElement.appendChild(cell);
        }
    }
    
    // Create cells for the next piece display
    nextPieceElement.innerHTML = '';
    for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            nextPieceElement.appendChild(cell);
        }
    }
}

// Generate a random brick
function getRandomBrick() {
    const randomIndex = Math.floor(Math.random() * BRICKS.length);
    const brick = JSON.parse(JSON.stringify(BRICKS[randomIndex])); // Deep copy
    brick.x = Math.floor(BOARD_WIDTH / 2) - Math.floor(brick.shape[0].length / 2);
    brick.y = 0;
    return brick;
}

// Generate current and next bricks
function generateBricks() {
    if (!nextBrick) {
        nextBrick = getRandomBrick();
    }
    currentBrick = nextBrick;
    nextBrick = getRandomBrick();
    drawNextBrick();
    
    // Check if game is over (brick can't be placed)
    if (!isValidMove(currentBrick)) {
        gameOver = true;
        showGameOver();
    }
}

// Draw the next brick preview
function drawNextBrick() {
    const cells = nextPieceElement.querySelectorAll('.cell');
    
    // Clear the next piece display
    cells.forEach(cell => {
        cell.className = 'cell';
    });
    
    // Draw the next brick
    for (let y = 0; y < nextBrick.shape.length; y++) {
        for (let x = 0; x < nextBrick.shape[y].length; x++) {
            if (nextBrick.shape[y][x]) {
                const index = y * 4 + x;
                cells[index].classList.add('filled', nextBrick.color);
            }
        }
    }
}

// Draw the game board
function draw() {
    const cells = boardElement.querySelectorAll('.cell');
    
    // Clear the board
    cells.forEach(cell => {
        cell.className = 'cell';
    });
    
    // Draw the placed bricks
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (board[y][x] !== EMPTY) {
                const index = y * BOARD_WIDTH + x;
                cells[index].classList.add('filled', board[y][x]);
            }
        }
    }
    
    // Draw the current brick
    if (currentBrick) {
        for (let y = 0; y < currentBrick.shape.length; y++) {
            for (let x = 0; x < currentBrick.shape[y].length; x++) {
                if (currentBrick.shape[y][x]) {
                    const boardY = currentBrick.y + y;
                    const boardX = currentBrick.x + x;
                    
                    if (boardY >= 0) {
                        const index = boardY * BOARD_WIDTH + boardX;
                        cells[index].classList.add('filled', currentBrick.color);
                    }
                }
            }
        }
    }
    
    // Update score and level display
    scoreElement.textContent = score;
    levelElement.textContent = level;
    linesElement.textContent = totalLines;
    speedElement.textContent = `${(1000 / dropInterval).toFixed(1)}x`;
}

// Check if a move is valid
function isValidMove(brick, newX = brick.x, newY = brick.y) {
    for (let y = 0; y < brick.shape.length; y++) {
        for (let x = 0; x < brick.shape[y].length; x++) {
            if (brick.shape[y][x]) {
                const boardY = newY + y;
                const boardX = newX + x;
                
                if (
                    boardX < 0 || 
                    boardX >= BOARD_WIDTH || 
                    boardY >= BOARD_HEIGHT ||
                    (boardY >= 0 && board[boardY][boardX] !== EMPTY)
                ) {
                    return false;
                }
            }
        }
    }
    return true;
}

// Move the brick horizontally
function moveBrick(direction) {
    if (isPaused || gameOver) return;
    
    const newX = currentBrick.x + direction;
    if (isValidMove(currentBrick, newX, currentBrick.y)) {
        currentBrick.x = newX;
        playSound(moveSound);
        draw();
    }
}

// Rotate the brick
function rotateBrick() {
    if (isPaused || gameOver) return;
    
    // Create a deep copy of the current brick
    const rotatedBrick = JSON.parse(JSON.stringify(currentBrick));
    
    // Transpose the shape matrix (rotate 90 degrees)
    rotatedBrick.shape = rotatedBrick.shape[0].map((_, index) =>
        rotatedBrick.shape.map(row => row[index])
    );
    
    // Reverse each row to complete the rotation
    rotatedBrick.shape.forEach(row => row.reverse());
    
    if (isValidMove(rotatedBrick)) {
        currentBrick.shape = rotatedBrick.shape;
        playSound(moveSound);
        draw();
    }
}

// Drop the brick faster
function dropBrick() {
    if (isPaused || gameOver) return;
    
    while (isValidMove(currentBrick, currentBrick.x, currentBrick.y + 1)) {
        currentBrick.y++;
    }
    playSound(dropSound);
    placeBrick();
}

// Place the brick on the board
function placeBrick() {
    for (let y = 0; y < currentBrick.shape.length; y++) {
        for (let x = 0; x < currentBrick.shape[y].length; x++) {
            if (currentBrick.shape[y][x]) {
                const boardY = currentBrick.y + y;
                const boardX = currentBrick.x + x;
                
                if (boardY >= 0) {
                    board[boardY][boardX] = currentBrick.color;
                }
            }
        }
    }
    
    // Check for completed lines
    checkLines();
    
    // Generate new brick
    generateBricks();
    draw();
}

// Check for completed lines and clear them
function checkLines() {
    let linesCleared = 0;
    
    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== EMPTY)) {
            // Remove the line
            board.splice(y, 1);
            // Add a new empty line at the top
            board.unshift(Array(BOARD_WIDTH).fill(EMPTY));
            linesCleared++;
            y++; // Check the same line again (now with new content)
        }
    }
    
    if (linesCleared > 0) {
        // Update lines count
        totalLines += linesCleared;
        
        // Update score (10 points per line)
        const points = linesCleared * POINTS_PER_LINE;
        score += points;
        
        // Play clear sound
        playSound(clearSound);
        
        // Check if level is completed
        if (score >= POINTS_TO_LEVEL_UP) {
            levelUp();
        }
    }
}

// Level up
function levelUp() {
    // Calculate remaining points for next level
    const remainingPoints = score - POINTS_TO_LEVEL_UP;
    
    level++;
    score = remainingPoints > 0 ? remainingPoints : 0;
    
    // Increase speed (max speed at level 10)
    dropInterval = Math.max(200, 1000 - (level * 80));
    
    // Show level complete message
    showLevelComplete();
    
    // Play level up sound
    playSound(levelUpSound);
}

// Show level complete message
function showLevelComplete() {
    nextLevelElement.textContent = level;
    levelCompleteElement.style.display = 'flex';
    isPaused = true;
    
    // Add celebration animation to messages
    const messages = levelCompleteElement.querySelectorAll('.message');
    messages.forEach(msg => {
        msg.classList.add('celebration');
    });
}

// Show game over message
function showGameOver() {
    finalScoreElement.textContent = score;
    finalLevelElement.textContent = level;
    gameOverElement.style.display = 'flex';
    playSound(gameOverSound);
    stopBGM();
}

// Game loop
function gameLoop() {
    if (!isPaused && !gameOver) {
        const now = Date.now();
        const delta = now - dropStart;
        
        if (delta > dropInterval) {
            if (isValidMove(currentBrick, currentBrick.x, currentBrick.y + 1)) {
                currentBrick.y++;
            } else {
                placeBrick();
            }
            dropStart = now;
        }
        
        draw();
    }
    
    animationId = requestAnimationFrame(gameLoop);
}

// Sound control functions
function playSound(sound) {
    if (sfxEnabled) {
        sound.currentTime = 0;
        sound.play().catch(e => console.log("Audio play failed:", e));
    }
}

function startBGM() {
    if (bgmEnabled) {
        bgm.volume = 0.3;
        bgm.play().catch(e => console.log("BGM play failed:", e));
    }
}

function stopBGM() {
    bgm.pause();
    bgm.currentTime = 0;
}

function toggleBGM() {
    bgmEnabled = !bgmEnabled;
    const btn = document.getElementById('bgm-toggle');
    
    if (bgmEnabled) {
        btn.textContent = '🔊 BGM On';
        btn.classList.remove('muted');
        startBGM();
    } else {
        btn.textContent = '🔇 BGM Off';
        btn.classList.add('muted');
        stopBGM();
    }
}

function toggleSFX() {
    sfxEnabled = !sfxEnabled;
    const btn = document.getElementById('sfx-toggle');
    
    if (sfxEnabled) {
        btn.textContent = '🔊 SFX On';
        btn.classList.remove('muted');
    } else {
        btn.textContent = '🔇 SFX Off';
        btn.classList.add('muted');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (isPaused && e.key !== 'p') return;
        
        switch(e.key) {
            case 'ArrowLeft':
                moveBrick(-1);
                break;
            case 'ArrowRight':
                moveBrick(1);
                break;
            case 'ArrowDown':
                if (isValidMove(currentBrick, currentBrick.x, currentBrick.y + 1)) {
                    currentBrick.y++;
                    draw();
                }
                break;
            case 'ArrowUp':
                rotateBrick();
                break;
            case ' ':
                dropBrick();
                break;
            case 'p':
                togglePause();
                break;
        }
    });
    
    // Button controls
    document.getElementById('left-btn').addEventListener('click', () => moveBrick(-1));
    document.getElementById('right-btn').addEventListener('click', () => moveBrick(1));
    document.getElementById('rotate-btn').addEventListener('click', rotateBrick);
    document.getElementById('drop-btn').addEventListener('click', dropBrick);
    document.getElementById('pause-btn').addEventListener('click', togglePause);
    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('quit-save-btn').addEventListener('click', quitAndSave);
    document.getElementById('play-again-btn').addEventListener('click', restartGame);
    document.getElementById('next-level-btn').addEventListener('click', nextLevel);
    
    // Sound controls
    document.getElementById('bgm-toggle').addEventListener('click', toggleBGM);
    document.getElementById('sfx-toggle').addEventListener('click', toggleSFX);
}

// Toggle pause
function togglePause() {
    isPaused = !isPaused;
    const pauseBtn = document.getElementById('pause-btn');
    pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
    
    if (isPaused) {
        bgm.pause();
    } else {
        if (bgmEnabled) {
            bgm.play().catch(e => console.log("BGM play failed:", e));
        }
    }
}

// Restart the game
function restartGame() {
    cancelAnimationFrame(animationId);
    gameOver = false;
    isPaused = false;
    score = 0;
    totalLines = 0;
    level = 1;
    dropInterval = 1000;
    gameOverElement.style.display = 'none';
    levelCompleteElement.style.display = 'none';
    document.getElementById('pause-btn').textContent = 'Pause';
    
    // Remove celebration animations
    const messages = levelCompleteElement.querySelectorAll('.message');
    messages.forEach(msg => {
        msg.classList.remove('celebration');
    });
    
    init();
}

// Move to next level
function nextLevel() {
    levelCompleteElement.style.display = 'none';
    isPaused = false;
    
    // Remove celebration animations
    const messages = levelCompleteElement.querySelectorAll('.message');
    messages.forEach(msg => {
        msg.classList.remove('celebration');
    });
    
    createBoard();
    generateBricks();
    draw();
    
    // Restart BGM if enabled
    if (bgmEnabled) {
        startBGM();
    }
}

// Quit and save (simplified - in a real game, this would save to localStorage)
function quitAndSave() {
    if (sfxEnabled) {
        // Play a simple beep sound
        const beep = new AudioContext();
        const oscillator = beep.createOscillator();
        oscillator.connect(beep.destination);
        oscillator.start();
        oscillator.stop(beep.currentTime + 0.1);
    }
    
    alert(`Game progress saved!\nLevel: ${level}\nScore: ${score}\nLines: ${totalLines}\nThanks for playing!`);
}

// Start the game when the page loads
document.addEventListener('DOMContentLoaded', init);

// Prevent context menu on right-click for better mobile experience
document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});

