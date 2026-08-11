    // --- Gaming Logic ---
let currentGame = 'memory';
let gameTimer = null;
let gameSeconds = 0;
let isPaused = false;
let soundEnabled = true;
let highScore = localStorage.getItem('gameHighScore') || 0;
let currentStreak = localStorage.getItem('gameStreak') || 0;

// Initialize game stats on load
function initializeGameStats() {
    document.getElementById('highScore').textContent = highScore;
    document.getElementById('currentStreak').textContent = currentStreak;
    document.getElementById('gameTime').textContent = '00:00';
    document.getElementById('gameLevel').textContent = '1';
}

// Update high score and streak
function updateGameStats(score = 0, streakChange = 0) {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('gameHighScore', highScore);
    }
    if (streakChange > 0) {
        currentStreak += streakChange;
        localStorage.setItem('gameStreak', currentStreak);
    } else if (streakChange < 0) {
        currentStreak = 0;
        localStorage.setItem('gameStreak', currentStreak);
    }
    document.getElementById('highScore').textContent = highScore;
    document.getElementById('currentStreak').textContent = currentStreak;
}

// Sound effects (using Web Audio API for simple beeps)
let audioContext = null;

function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume if suspended
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playSound(frequency, duration, type = 'sine') {
    if (!soundEnabled) return;
    
    try {
        initAudioContext();
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Game sound effects
const sounds = {
    flip: () => playSound(600, 0.1),
    match: () => playSound(800, 0.2),
    complete: () => playSound(1000, 0.3),
    click: () => playSound(400, 0.05),
    win: () => {
        playSound(523, 0.1); // C
        setTimeout(() => playSound(659, 0.1), 100); // E
        setTimeout(() => playSound(784, 0.2), 200); // G
    },
    error: () => playSound(200, 0.2, 'sawtooth')
};

window.showGame = (game) => {
    // Hide all game content
    document.querySelectorAll('.game-content').forEach(content => {
        content.style.display = 'none';
        content.classList.remove('active');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.game-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected game and activate tab
    const gameContent = document.getElementById(`game${game.charAt(0).toUpperCase() + game.slice(1)}`);
    const gameTab = document.querySelector(`[data-game="${game}"]`);
    
    if (gameContent) {
        gameContent.style.display = 'block';
        gameContent.classList.add('active');
        // Add entrance animation
        gameContent.style.animation = 'slideUp 0.4s ease-out';
    }
    
    if (gameTab) {
        gameTab.classList.add('active');
    }
    
    currentGame = game;
    stopGameTimer();
    sounds.click();
    
    // Initialize game if needed
    if (game === 'puzzle') {
        initPuzzleGame();
    }
};

// Timer functions
function startGameTimer() {
    gameSeconds = 0;
    updateGameTimer();
    gameTimer = setInterval(() => {
        if (!isPaused) {
            gameSeconds++;
            updateGameTimer();
        }
    }, 1000);
}

function stopGameTimer() {
    if (gameTimer) {
        clearInterval(gameTimer);
        gameTimer = null;
    }
}

function updateGameTimer() {
    const minutes = Math.floor(gameSeconds / 60);
    const seconds = gameSeconds % 60;
    const timerElement = document.getElementById('gameTimer');
    if (timerElement) {
        timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

// Memory Game
const memSymbols = ['🍎','🍌','🍒','🍇','🍉','🍋','🍓','🍑','🍍','🥝','🍊','🥭'];
let memCards = [];
let flippedCards = [];
let matchedCards = 0;
let moveCount = 0;
let gameLevel = 1;
let isProcessing = false;

window.initMemoryGame = () => {
    const difficulty = document.querySelector('.difficulty-btn.active')?.dataset.level || 'easy';
    const grid = document.getElementById('memoryGrid');
    grid.innerHTML = '';
    
    // Add loading state
    grid.classList.add('game-loading');
    
    // Set grid size based on difficulty
    let rows, cols, symbolCount;
    switch(difficulty) {
        case 'easy': rows = 3; cols = 4; symbolCount = 6; break;
        case 'medium': rows = 4; cols = 4; symbolCount = 8; break;
        case 'hard': rows = 4; cols = 6; symbolCount = 12; break;
        case 'expert': rows = 6; cols = 6; symbolCount = 18; break;
        default: rows = 3; cols = 4; symbolCount = 6;
    }
    
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    
    // Create card pairs
    memCards = [];
    for (let i = 0; i < symbolCount; i++) {
        memCards.push(memSymbols[i % memSymbols.length]);
        memCards.push(memSymbols[i % memSymbols.length]);
    }
    
    // Shuffle cards
    memCards.sort(() => Math.random() - 0.5);
    
    // Reset game state
    flippedCards = [];
    matchedCards = 0;
    moveCount = 0;
    isPaused = false;
    isProcessing = false;
    updateGameStats();
    
    // Remove loading state after a short delay
    setTimeout(() => {
        grid.classList.remove('game-loading');
        startGameTimer();
    }, 300);
    
    // Create card elements
    memCards.forEach((sym, i) => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.innerHTML = `<span>${sym}</span>`;
        card.dataset.symbol = sym;
        card.dataset.index = i;
        
        card.onclick = () => {
            if (isPaused || isProcessing) return;
            if(flippedCards.length < 2 && !card.classList.contains('flipped') && !card.classList.contains('matched')) {
                card.classList.add('flipped');
                sounds.flip();
                flippedCards.push({card, sym});
                
                if(flippedCards.length === 2) {
                    isProcessing = true;
                    moveCount++;
                    updateGameStats();
                    
                    setTimeout(() => {
                        if(flippedCards.length === 2 && flippedCards[0] && flippedCards[1]) {
                            if(flippedCards[0].sym === flippedCards[1].sym) {
                                flippedCards[0].card.classList.add('matched');
                                flippedCards[1].card.classList.add('matched');
                                sounds.match();
                                matchedCards += 2;
                                
                                if(matchedCards === memCards.length) {
                                    stopGameTimer();
                                    setTimeout(() => {
                                        sounds.win();
                                        showGameComplete('Memory Match', moveCount, gameSeconds);
                                    }, 500);
                                }
                            } else {
                                sounds.error();
                                flippedCards[0].card.classList.remove('flipped');
                                flippedCards[1].card.classList.remove('flipped');
                            }
                        }
                        flippedCards = [];
                        isProcessing = false;
                    }, 800);
                }
            }
        };
        
        grid.appendChild(card);
    });
};

window.showHint = () => {
    const unmatchedCards = document.querySelectorAll('.memory-card:not(.matched):not(.flipped)');
    if (unmatchedCards.length >= 2) {
        const card1 = unmatchedCards[0];
        const symbol = card1.dataset.symbol;
        const matchingCard = Array.from(unmatchedCards).find(card => 
            card !== card1 && card.dataset.symbol === symbol
        );
        
        if (matchingCard) {
            card1.classList.add('flipped');
            matchingCard.classList.add('flipped');
            sounds.flip();
            
            setTimeout(() => {
                card1.classList.remove('flipped');
                matchingCard.classList.remove('flipped');
                sounds.flip();
            }, 1000);
        }
    }
};

// Add auto-save functionality
window.saveGameState = () => {
    const gameState = {
        currentGame,
        gameSeconds,
        moveCount,
        matchedCards,
        puzzleMoves,
        highScore,
        currentStreak
    };
    localStorage.setItem('gameState', JSON.stringify(gameState));
};

// Load saved game state
window.loadGameState = () => {
    const savedState = localStorage.getItem('gameState');
    if (savedState) {
        const gameState = JSON.parse(savedState);
        highScore = gameState.highScore || 0;
        currentStreak = gameState.currentStreak || 0;
        initializeGameStats();
    }
};

// Reset all game progress
window.resetAllProgress = () => {
    if (confirm('Are you sure you want to reset all game progress? This cannot be undone.')) {
        localStorage.clear();
        highScore = 0;
        currentStreak = 0;
        puzzleBest = '---';
        initializeGameStats();
        updatePuzzleStats();
        sounds.complete();
    }
};

window.pauseGame = () => {
    isPaused = !isPaused;
    const pauseBtn = event.target.closest('button');
    pauseBtn.innerHTML = isPaused ? '<span>▶️</span> Resume' : '<span>⏸️</span> Pause';
    sounds.click();
};

function updateGameStats() {
    document.getElementById('moveCount').textContent = moveCount;
    document.getElementById('pairCount').textContent = matchedCards / 2;
    
    const progress = (matchedCards / memCards.length) * 100;
    document.getElementById('memoryProgress').style.width = `${progress}%`;
    
    document.getElementById('gameLevel').textContent = gameLevel;
}

// Reaction Game
let reactionTimes = [];
let reactionHits = 0;
let reactionMode = 'easy';
let reactStartTime = 0;
let reactTimeout = null;

document.getElementById('reactionStartBtn').onclick = () => {
    const target = document.getElementById('reactionTarget');
    const area = document.getElementById('reactionArea');
    const hint = document.getElementById('reactionHint');
    
    target.style.display = 'none';
    hint.style.display = 'block';
    sounds.click();
    
    let delay = reactionMode === 'easy' ? 
        Math.random() * 2000 + 1000 : 
        Math.random() * 1000 + 500;
    
    clearTimeout(reactTimeout);
    reactTimeout = setTimeout(() => {
        hint.style.display = 'none';
        const maxX = area.clientWidth - 60;
        const maxY = area.clientHeight - 60;
        target.style.left = Math.random() * maxX + 'px';
        target.style.top = Math.random() * maxY + 'px';
        target.style.display = 'block';
        target.classList.add('show');
        sounds.click();
        reactStartTime = Date.now();
    }, delay);
};

document.getElementById('reactionTarget').onclick = () => {
    const t = Date.now() - reactStartTime;
    const target = document.getElementById('reactionTarget');
    target.style.display = 'none';
    target.classList.remove('show');
    
    reactionTimes.push(t);
    reactionHits++;
    
    // Update combo
    updateReactionCombo(t);
    
    // Play different sound based on reaction time
    if (t < 300) {
        sounds.complete();
    } else if (t < 500) {
        sounds.match();
    } else {
        sounds.click();
    }
    
    updateReactionStats();
    document.getElementById('reactionResult').innerHTML = `
        <div class="reaction-time game-complete">
            <span style="font-size: 1.5rem; font-weight: bold; color: ${t < 300 ? 'var(--brand-secondary)' : 'var(--brand-primary)'}">
                ${t} ms
            </span>
            <span style="color: var(--text-muted); margin-left: 0.5rem;">
                ${t < 300 ? '⚡ Excellent!' : t < 500 ? '👍 Good!' : '🎯 Keep practicing!'}
            </span>
            ${reactionCombo > 1 ? `<span style="color: var(--brand-tertiary); margin-left: 0.5rem;">🔥 ${reactionCombo}x Combo!</span>` : ''}
        </div>
    `;
};

window.changeReactionMode = () => {
    reactionMode = reactionMode === 'easy' ? 'hard' : 'easy';
    const btn = event.target.closest('button');
    btn.innerHTML = `<span>⚙️</span> Mode: ${reactionMode.charAt(0).toUpperCase() + reactionMode.slice(1)}`;
    sounds.click();
};

// Add reaction game difficulty levels
window.changeReactionDifficulty = (difficulty) => {
    reactionMode = difficulty;
    const btn = event.target.closest('button');
    btn.innerHTML = `<span>⚙️</span> ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}`;
    sounds.click();
};

// Add combo system for reaction game
let reactionCombo = 0;
let reactionBestCombo = localStorage.getItem('reactionBestCombo') || 0;

function updateReactionCombo(hitTime) {
    if (hitTime < 400) {
        reactionCombo++;
        if (reactionCombo > reactionBestCombo) {
            reactionBestCombo = reactionCombo;
            localStorage.setItem('reactionBestCombo', reactionBestCombo);
        }
    } else {
        reactionCombo = 0;
    }
    
    // Show combo indicator
    if (reactionCombo > 1) {
        const comboDiv = document.createElement('div');
        comboDiv.className = 'combo-indicator';
        comboDiv.innerHTML = `${reactionCombo}x Combo!`;
        comboDiv.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            background: var(--gradient-secondary);
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 20px;
            font-weight: bold;
            animation: comboPopup 1s ease-out;
            z-index: 1000;
        `;
        document.getElementById('reactionArea').appendChild(comboDiv);
        setTimeout(() => comboDiv.remove(), 1000);
    }
}

window.resetReactionStats = () => {
    reactionTimes = [];
    reactionHits = 0;
    updateReactionStats();
    document.getElementById('reactionResult').innerHTML = '';
    sounds.click();
};

function updateReactionStats() {
    if (reactionTimes.length > 0) {
        const best = Math.min(...reactionTimes);
        const avg = Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length);
        
        document.getElementById('bestReactionTime').textContent = `${best} ms`;
        document.getElementById('avgReactionTime').textContent = `${avg} ms`;
        document.getElementById('reactionHits').textContent = reactionHits;
    } else {
        document.getElementById('bestReactionTime').textContent = '---';
        document.getElementById('avgReactionTime').textContent = '---';
        document.getElementById('reactionHits').textContent = '0';
    }
}

// Puzzle Game
let puzzleSize = 3;
let puzzleTiles = [];
let puzzleMoves = 0;
let puzzleBest = localStorage.getItem('puzzleBest') || '---';

window.initPuzzleGame = () => {
    const grid = document.getElementById('puzzleGrid');
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = `repeat(${puzzleSize}, 1fr)`;
    
    // Add loading state
    grid.classList.add('game-loading');
    
    // Create tiles
    puzzleTiles = [];
    for (let i = 1; i < puzzleSize * puzzleSize; i++) {
        puzzleTiles.push(i);
    }
    puzzleTiles.push(null); // Empty tile
    
    // Shuffle tiles
    for (let i = puzzleTiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [puzzleTiles[i], puzzleTiles[j]] = [puzzleTiles[j], puzzleTiles[i]];
    }
    
    // Reset game state
    puzzleMoves = 0;
    updatePuzzleStats();
    
    // Remove loading state after a short delay
    setTimeout(() => {
        grid.classList.remove('game-loading');
    }, 300);
    
    // Create tile elements
    puzzleTiles.forEach((tile, index) => {
        const tileElement = document.createElement('button');
        tileElement.className = 'puzzle-tile';
        tileElement.dataset.index = index;
        
        if (tile === null) {
            tileElement.classList.add('empty');
            tileElement.disabled = true;
        } else {
            tileElement.textContent = tile;
            tileElement.onclick = () => moveTile(index);
        }
        
        grid.appendChild(tileElement);
    });
};

window.moveTile = (index) => {
    const emptyIndex = puzzleTiles.indexOf(null);
    const row = Math.floor(index / puzzleSize);
    const col = index % puzzleSize;
    const emptyRow = Math.floor(emptyIndex / puzzleSize);
    const emptyCol = emptyIndex % puzzleSize;
    
    // Check if tile is adjacent to empty space
    if ((Math.abs(row - emptyRow) === 1 && col === emptyCol) ||
        (Math.abs(col - emptyCol) === 1 && row === emptyRow)) {
        
        // Swap tiles
        [puzzleTiles[index], puzzleTiles[emptyIndex]] = [puzzleTiles[emptyIndex], puzzleTiles[index]];
        puzzleMoves++;
        sounds.click();
        updatePuzzleStats();
        
        // Update display
        const grid = document.getElementById('puzzleGrid');
        const tiles = grid.children;
        
        tiles[index].textContent = puzzleTiles[index] || '';
        tiles[index].className = puzzleTiles[index] ? 'puzzle-tile' : 'puzzle-tile empty';
        tiles[index].disabled = puzzleTiles[index] === null;
        
        tiles[emptyIndex].textContent = puzzleTiles[emptyIndex] || '';
        tiles[emptyIndex].className = puzzleTiles[emptyIndex] ? 'puzzle-tile' : 'puzzle-tile empty';
        tiles[emptyIndex].disabled = puzzleTiles[emptyIndex] === null;
        
        // Check if puzzle is solved
        if (checkPuzzleSolved()) {
            setTimeout(() => {
                sounds.win();
                showGameComplete('Number Puzzle', puzzleMoves, 0);
                if (puzzleBest === '---' || puzzleMoves < parseInt(puzzleBest)) {
                    puzzleBest = puzzleMoves;
                    localStorage.setItem('puzzleBest', puzzleBest);
                }
            }, 500);
        }
    } else {
        sounds.error();
    }
};

window.checkPuzzleSolved = () => {
    for (let i = 0; i < puzzleTiles.length - 1; i++) {
        if (puzzleTiles[i] !== i + 1) return false;
    }
    return puzzleTiles[puzzleTiles.length - 1] === null;
};

window.changePuzzleSize = (size) => {
    puzzleSize = parseInt(size);
    sounds.click();
    initPuzzleGame();
};

window.solvePuzzle = () => {
    puzzleTiles = [];
    for (let i = 1; i < puzzleSize * puzzleSize; i++) {
        puzzleTiles.push(i);
    }
    puzzleTiles.push(null);
    
    const grid = document.getElementById('puzzleGrid');
    const tiles = grid.children;
    
    puzzleTiles.forEach((tile, index) => {
        tiles[index].textContent = tile || '';
        tiles[index].className = tile ? 'puzzle-tile correct' : 'puzzle-tile empty';
        tiles[index].disabled = tile === null;
    });
    
    sounds.complete();
};

function updatePuzzleStats() {
    document.getElementById('puzzleMoves').textContent = puzzleMoves;
    document.getElementById('puzzleBest').textContent = puzzleBest;
}

function showGameComplete(gameName, moves, time) {
    // Update stats
    const score = Math.max(1000 - (moves * 10) - (time * 2), 100);
    updateGameStats(score, 1);
    
    const message = `
        <div class="game-complete">
            <h3 style="color: var(--brand-secondary); margin-bottom: 1rem;">🎉 Congratulations!</h3>
            <p style="margin-bottom: 0.5rem;">You completed <strong>${gameName}</strong></p>
            <p style="color: var(--text-muted);">
                ${moves !== undefined ? `Moves: ${moves}` : ''}
                ${moves !== undefined && time > 0 ? ' | ' : ''}
                ${time > 0 ? `Time: ${Math.floor(time / 60)}:${(time % 60).toString().padStart(2, '0')}` : ''}
                ${time > 0 || moves !== undefined ? ' | ' : ''}
                Score: ${score}
            </p>
            <button class="btn btn-primary" onclick="init${gameName.replace(' ', '')}Game()" style="margin-top: 1rem;">
                Play Again
            </button>
        </div>
    `;
    
    // Show in result div or create modal
    let resultDiv = document.getElementById('reactionResult');
    if (!resultDiv) {
        resultDiv = document.getElementById('memoryGrid').parentElement.querySelector('.game-progress');
    }
    
    if (resultDiv) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = message;
        const completeDiv = tempDiv.firstElementChild;
        resultDiv.appendChild(completeDiv);
        setTimeout(() => {
            completeDiv.remove();
        }, 8000);
    }
}


// Difficulty selector
document.addEventListener('DOMContentLoaded', () => {
    const difficultyBtns = document.querySelectorAll('.difficulty-btn');
    difficultyBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            difficultyBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            sounds.click();
            initMemoryGame();
        });
    });
    
    // Initialize game stats
    initializeGameStats();
    
    // Initialize first game
    initMemoryGame();
    updatePuzzleStats();
    
    // Add one-time audio initialization on user interaction
    const initAudioOnInteraction = () => {
        initAudioContext();
        document.removeEventListener('click', initAudioOnInteraction);
        document.removeEventListener('keydown', initAudioOnInteraction);
        document.removeEventListener('touchstart', initAudioOnInteraction);
    };
    
    document.addEventListener('click', initAudioOnInteraction, { once: true });
    document.addEventListener('keydown', initAudioOnInteraction, { once: true });
    document.addEventListener('touchstart', initAudioOnInteraction, { once: true });
    
    // Add keyboard support
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isPaused) {
            pauseGame();
        }
        if (e.key === ' ' && currentGame === 'reaction') {
            e.preventDefault();
            document.getElementById('reactionStartBtn').click();
        }
        if (e.key === 'r' && e.ctrlKey) {
            e.preventDefault();
            if (currentGame === 'memory') initMemoryGame();
            if (currentGame === 'puzzle') initPuzzleGame();
        }
    });
    
});   
