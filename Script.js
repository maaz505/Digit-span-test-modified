// DOM Elements
const startBtn = document.getElementById('start-btn');
const submitBtn = document.getElementById('submit-btn');
const repeatBtn = document.getElementById('repeat-btn');
const answerInput = document.getElementById('answer-input');
const digitDisplay = document.getElementById('digit-display');
const statusMsg = document.getElementById('status-message');
const currentLevelSpan = document.getElementById('current-level');
const reactionTimeSpan = document.getElementById('reaction-time');
const bestTimeSpan = document.getElementById('best-time');
const correctCountSpan = document.getElementById('correct-count');
const startDigitInput = document.getElementById('start-digit');
const speedControl = document.getElementById('speed-control');
const progressFill = document.getElementById('progress-fill');

// Game State Variables
let currentDigits = [];
let currentLevel = 2;
let lastAchievedLevel = 2;        // NEW: Stores the last level user achieved correctly
let correctAttempts = 0;
let bestReactionTime = Infinity;
let currentReactionStart = 0;
let isShowingDigits = false;
let timeoutQueue = [];
let currentSequence = '';
let isWaitingForAnswer = false;

// Helper: Show status message
function setStatusMessage(text, type = 'info') {
    statusMsg.textContent = text;
    statusMsg.className = 'status-message';
    if (type === 'success') statusMsg.classList.add('success');
    if (type === 'error') statusMsg.classList.add('error');
}

// Helper: Update UI stats
function updateStatsUI() {
    currentLevelSpan.textContent = currentLevel;
    correctCountSpan.textContent = correctAttempts;
    reactionTimeSpan.textContent = bestReactionTime === Infinity ? '-' : `${bestReactionTime} ms`;
    if (bestReactionTime !== Infinity) {
        bestTimeSpan.textContent = `${bestReactionTime} ms`;
    }
}

// Helper: Clear all pending timeouts
function clearTimeouts() {
    for (let id of timeoutQueue) {
        clearTimeout(id);
    }
    timeoutQueue = [];
}

// Stop the current test
function stopTest(resetUI = true) {
    isShowingDigits = false;
    isWaitingForAnswer = false;
    clearTimeouts();
    if (resetUI) {
        digitDisplay.textContent = '❌ Test Stopped';
        digitDisplay.style.color = '#f56565';
        answerInput.disabled = true;
        submitBtn.disabled = true;
        repeatBtn.disabled = false;     // Enable repeat button
        repeatBtn.style.display = 'block';  // Show repeat button
        progressFill.style.width = '0%';
    }
}

// Show digits sequence
async function showDigitsSequence(digits) {
    return new Promise((resolve) => {
        isShowingDigits = true;
        answerInput.disabled = true;
        submitBtn.disabled = true;
        repeatBtn.disabled = true;
        repeatBtn.style.display = 'none';
        digitDisplay.style.color = '#fbbf24';
        
        let i = 0;
        const speed = parseInt(speedControl.value);
        
        function showNext() {
            if (i >= digits.length) {
                isShowingDigits = false;
                isWaitingForAnswer = true;
                digitDisplay.textContent = '? ? ?';
                digitDisplay.style.color = '#a0aec0';
                answerInput.disabled = false;
                submitBtn.disabled = false;
                repeatBtn.disabled = true;
                repeatBtn.style.display = 'none';
                answerInput.value = '';
                answerInput.focus();
                currentReactionStart = performance.now();
                setStatusMessage(`🎯 Remember the ${digits.length} digits! Type them in order.`, 'success');
                progressFill.style.width = '0%';
                resolve();
                return;
            }
            
            digitDisplay.textContent = digits[i];
            digitDisplay.classList.add('digit-flash');
            setTimeout(() => digitDisplay.classList.remove('digit-flash'), 150);
            
            const percent = ((i + 1) / digits.length) * 100;
            progressFill.style.width = `${percent}%`;
            
            i++;
            const id = setTimeout(showNext, speed);
            timeoutQueue.push(id);
        }
        
        showNext();
    });
}

// Start a new round with current level
async function startRound() {
    stopTest(false);
    
    currentDigits = [];
    for (let i = 0; i < currentLevel; i++) {
        currentDigits.push(Math.floor(Math.random() * 10));
    }
    currentSequence = currentDigits.join('');
    
    setStatusMessage(`🔮 Get ready! ${currentLevel} digits will appear...`, 'info');
    digitDisplay.textContent = '🎯';
    digitDisplay.style.color = '#fbbf24';
    
    await new Promise(r => setTimeout(r, 500));
    await showDigitsSequence(currentDigits);
}

// Check user's answer
function checkAnswer() {
    if (!isWaitingForAnswer || isShowingDigits) {
        setStatusMessage("Please wait, digits are still showing!", "error");
        return;
    }
    
    const userAnswer = answerInput.value.trim();
    if (userAnswer === "") {
        setStatusMessage("📝 Please enter the digits you remember!", "error");
        return;
    }
    
    const reactionTime = Math.floor(performance.now() - currentReactionStart);
    
    if (userAnswer === currentSequence) {
        // --- CORRECT ANSWER ---
        correctAttempts++;
        
        // Update last achieved level
        if (currentLevel > lastAchievedLevel) {
            lastAchievedLevel = currentLevel;
        }
        
        if (reactionTime < bestReactionTime) {
            bestReactionTime = reactionTime;
            bestTimeSpan.textContent = `${bestReactionTime} ms`;
            setStatusMessage(`🌟 New RECORD reaction time! ${reactionTime} ms!`, 'success');
        } else {
            setStatusMessage(`✅ Correct! Reaction: ${reactionTime} ms`, 'success');
        }
        
        reactionTimeSpan.textContent = `${reactionTime} ms`;
        
        // Increase level by 1, max 15
        if (currentLevel < 15) {
            currentLevel++;
        } else {
            setStatusMessage(`🏆 MASTER! You reached the maximum level of 15! 🏆`, 'success');
        }
        
        updateStatsUI();
        
        isWaitingForAnswer = false;
        startRound();
        
    } else {
        // --- WRONG ANSWER ---
        // FIX #2: Show last achieved level, not starting level
        setStatusMessage(`❌ Wrong! You typed "${userAnswer}" but the sequence was "${currentSequence}". You reached Level ${lastAchievedLevel}! Click "Repeat Same Level" to try Level ${currentLevel} again.`, 'error');
        digitDisplay.textContent = '💔';
        digitDisplay.style.color = '#f56565';
        
        // Reset current level to last achieved level (not starting level)
        currentLevel = lastAchievedLevel;
        correctAttempts = 0;
        updateStatsUI();
        isWaitingForAnswer = false;
        answerInput.disabled = true;
        submitBtn.disabled = true;
        
        // Show repeat button
        repeatBtn.disabled = false;
        repeatBtn.style.display = 'block';
        
        setStatusMessage(`💪 You reached Level ${lastAchievedLevel}! Click "Repeat" to try Level ${currentLevel} again. Best reaction: ${bestReactionTime === Infinity ? 'N/A' : bestReactionTime + ' ms'}`, 'info');
    }
    answerInput.value = '';
}

// FIX #1: Repeat same level function
function repeatSameLevel() {
    if (isShowingDigits) {
        setStatusMessage("Please wait, test is in progress!", "error");
        return;
    }
    
    setStatusMessage(`🔄 Repeating Level ${currentLevel}... Good luck!`, 'success');
    repeatBtn.disabled = true;
    repeatBtn.style.display = 'none';
    correctAttempts = 0;
    updateStatsUI();
    
    setTimeout(() => {
        startRound();
    }, 300);
}

// Initialize or reset the entire game
function initGame() {
    stopTest(true);
    let startVal = parseInt(startDigitInput.value);
    if (isNaN(startVal)) startVal = 2;
    startVal = Math.min(15, Math.max(1, startVal));
    
    currentLevel = startVal;
    lastAchievedLevel = startVal;    // NEW: Initialize last achieved level
    correctAttempts = 0;
    
    updateStatsUI();
    setStatusMessage(`🚀 Ready! Starting with ${currentLevel} digits. Click Start.`, 'success');
    digitDisplay.textContent = '✨';
    digitDisplay.style.color = '#a0aec0';
    answerInput.disabled = true;
    submitBtn.disabled = true;
    repeatBtn.disabled = true;
    repeatBtn.style.display = 'none';
}

// Event Listeners
startBtn.addEventListener('click', () => {
    initGame();
    setTimeout(() => {
        if (!isShowingDigits && !isWaitingForAnswer) {
            startRound();
        }
    }, 300);
});

submitBtn.addEventListener('click', checkAnswer);
repeatBtn.addEventListener('click', repeatSameLevel);  // NEW: Repeat button listener

answerInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !isShowingDigits && isWaitingForAnswer) {
        checkAnswer();
    }
});

// Initial setup
initGame();