// The Boss's Diamonds - Game Logic

// Game State
const gameState = {
    players: [],           // [{name, isBoss, seatIndex, choice, stolenCount, accused, eliminated}]
    bossIndex: 0,
    currentPlayerIndex: 1,
    totalDiamonds: 0,
    totalBadges: 0,
    totalFbiBadges: 0,
    totalDriverBadges: 0,
    remainingDiamonds: 0,
    remainingBadges: 0,
    remainingFbiBadges: 0,
    remainingDriverBadges: 0,
    mistakesAllowed: 0,
    currentMistakes: 0,
    diamondsRecovered: 0,
    diamondsStolen: 0,
    currentScreen: 'setup',
    pendingChoice: null,
    gameEnded: false,
    endReason: null,       // 'boss-wins', 'boss-loses', 'fbi-wins', 'cleaner-wins'
    removedBadge: null,    // 'loyalty', 'fbi', 'driver', 'cleaner', or null (first player secret removal)
    // Cleaner role state
    cleanerEnabled: false,
    cleanerTaken: false,
    pendingAccusation: null,  // {playerIndex, player} - holds accusation before reveal for POW opportunity
    cleanerUsedPow: false
};

// DOM Elements
const screens = {
    setup: document.getElementById('setup-screen'),
    bossIntro: document.getElementById('boss-intro-screen'),
    passing: document.getElementById('passing-screen'),
    playerTurn: document.getElementById('player-turn-screen'),
    bossReturn: document.getElementById('boss-return-screen'),
    bossSummary: document.getElementById('boss-summary-screen'),
    accusation: document.getElementById('accusation-screen'),
    powOpportunity: document.getElementById('pow-opportunity-screen'),
    powReveal: document.getElementById('pow-reveal-screen'),
    reveal: document.getElementById('reveal-screen'),
    finalResults: document.getElementById('final-results-screen')
};

// Initialize the game
function init() {
    setupEventListeners();
    updatePlayerNameInputs();
    updateDefaults();
}

// Event Listeners
function setupEventListeners() {
    // Number input buttons
    document.querySelectorAll('.number-btn').forEach(btn => {
        btn.addEventListener('click', handleNumberButton);
    });

    // Player count change
    document.getElementById('player-count').addEventListener('change', () => {
        updatePlayerNameInputs();
        updateDefaults();
    });

    // Start game
    document.getElementById('start-game-btn').addEventListener('click', startGame);

    // Boss ready
    document.getElementById('boss-ready-btn').addEventListener('click', () => {
        showPassing(1);
    });

    // Player ready from passing screen
    document.getElementById('player-ready-btn').addEventListener('click', () => {
        showPlayerTurn(gameState.currentPlayerIndex);
    });

    // Choice buttons
    document.getElementById('take-badge-btn').addEventListener('click', () => selectChoice('loyalty'));
    document.getElementById('steal-diamonds-btn').addEventListener('click', showStealPanel);
    document.getElementById('take-fbi-btn').addEventListener('click', () => selectChoice('fbi'));
    document.getElementById('take-driver-btn').addEventListener('click', () => selectChoice('driver'));
    document.getElementById('take-cleaner-btn').addEventListener('click', () => selectChoice('cleaner'));
    document.getElementById('take-nothing-btn').addEventListener('click', () => selectChoice('urchin'));

    // Badge removal panel (first player)
    document.getElementById('remove-loyalty-btn').addEventListener('click', () => removeBadge('loyalty'));
    document.getElementById('remove-fbi-btn').addEventListener('click', () => removeBadge('fbi'));
    document.getElementById('remove-driver-btn').addEventListener('click', () => removeBadge('driver'));
    document.getElementById('remove-cleaner-btn').addEventListener('click', () => removeBadge('cleaner'));
    document.getElementById('skip-removal-btn').addEventListener('click', skipRemoval);

    // POW opportunity buttons
    document.getElementById('declare-pow-btn').addEventListener('click', cleanerDeclaresPow);
    document.getElementById('skip-pow-btn').addEventListener('click', skipPow);
    document.getElementById('continue-after-pow-btn').addEventListener('click', continueAfterPow);

    // Steal panel
    document.getElementById('steal-slider').addEventListener('input', updateStealDisplay);
    document.getElementById('cancel-steal-btn').addEventListener('click', hideStealPanel);
    document.getElementById('confirm-steal-btn').addEventListener('click', confirmSteal);

    // Confirmation panel
    document.getElementById('cancel-choice-btn').addEventListener('click', cancelChoice);
    document.getElementById('confirm-choice-btn').addEventListener('click', confirmChoice);

    // Boss return
    document.getElementById('boss-return-ready-btn').addEventListener('click', showBossSummary);

    // Start accusations
    document.getElementById('start-accusations-btn').addEventListener('click', showAccusation);

    // Stop accusations
    document.getElementById('stop-accusations-btn').addEventListener('click', endAccusationPhase);

    // Continue after reveal
    document.getElementById('continue-accusations-btn').addEventListener('click', continueAfterReveal);

    // Play again
    document.getElementById('play-again-btn').addEventListener('click', playAgain);
}

function handleNumberButton(e) {
    const targetId = e.target.dataset.target;
    const input = document.getElementById(targetId);
    const isPlus = e.target.classList.contains('plus');
    const min = parseInt(input.min);
    const max = parseInt(input.max);
    let value = parseInt(input.value) || min;

    if (isPlus && value < max) {
        input.value = value + 1;
    } else if (!isPlus && value > min) {
        input.value = value - 1;
    }

    if (targetId === 'player-count') {
        updatePlayerNameInputs();
        updateDefaults();
    }
}

function updatePlayerNameInputs() {
    const count = parseInt(document.getElementById('player-count').value) || 6;
    const container = document.getElementById('player-names-list');
    const existingInputs = container.querySelectorAll('input');
    const existingNames = Array.from(existingInputs).map(i => i.value);

    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const wrapper = document.createElement('div');
        wrapper.className = 'player-name-input';

        const numberSpan = document.createElement('span');
        numberSpan.className = 'player-number';
        numberSpan.textContent = (i + 1);

        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = i === 0 ? 'Godfather name' : `Player ${i + 1} name`;
        input.value = existingNames[i] || '';
        input.maxLength = 20;

        wrapper.appendChild(numberSpan);
        wrapper.appendChild(input);
        container.appendChild(wrapper);
    }
}

function updateDefaults() {
    const playerCount = parseInt(document.getElementById('player-count').value) || 6;

    // Diamond default: ~3.5x players with slight randomness
    const diamondDefault = Math.floor(playerCount * 3.5) + Math.floor(Math.random() * 3) - 1;
    document.getElementById('diamond-count').value = Math.max(1, diamondDefault);

    // Badge default: players - 5
    const badgeDefault = Math.max(0, playerCount - 5);
    document.getElementById('badge-count').value = badgeDefault;

    // FBI default: 1 if <10, 2 if >=10
    const fbiDefault = playerCount >= 10 ? 2 : 1;
    document.getElementById('fbi-count').value = fbiDefault;

    // Driver default: 1 if <11, 2 if >=11
    const driverDefault = playerCount >= 11 ? 2 : 1;
    document.getElementById('driver-count').value = driverDefault;

    // Mistakes default: 0 for 6-7, 1 for 8-10, 2 for 11-12
    let mistakesDefault = 0;
    if (playerCount >= 8 && playerCount <= 10) mistakesDefault = 1;
    else if (playerCount >= 11) mistakesDefault = 2;
    document.getElementById('mistakes-allowed').value = mistakesDefault;
}

function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    screens[screenName].classList.add('active');
    gameState.currentScreen = screenName;
    window.scrollTo(0, 0);
}

function startGame() {
    const errorEl = document.getElementById('setup-error');
    errorEl.textContent = '';

    // Get values
    const playerCount = parseInt(document.getElementById('player-count').value);
    const diamonds = parseInt(document.getElementById('diamond-count').value);
    const badges = parseInt(document.getElementById('badge-count').value);
    const fbi = parseInt(document.getElementById('fbi-count').value);
    const driver = parseInt(document.getElementById('driver-count').value);
    const mistakes = parseInt(document.getElementById('mistakes-allowed').value);

    // Validate player count
    if (playerCount < 6 || playerCount > 12) {
        errorEl.textContent = 'Player count must be between 6 and 12.';
        return;
    }

    // Validate names
    const nameInputs = document.querySelectorAll('#player-names-list input');
    const names = [];
    for (let i = 0; i < nameInputs.length; i++) {
        const name = nameInputs[i].value.trim();
        if (!name) {
            errorEl.textContent = `Please enter a name for Player ${i + 1}.`;
            return;
        }
        names.push(name);
    }

    // Validate diamonds
    if (diamonds < 1) {
        errorEl.textContent = 'Must have at least 1 diamond.';
        return;
    }

    // Get cleaner checkbox value
    const cleanerEnabled = document.getElementById('cleaner-enabled').checked;

    // Initialize game state
    gameState.players = names.map((name, index) => ({
        name,
        isBoss: index === 0,
        seatIndex: index,
        choice: null,
        stolenCount: 0,
        accused: false,
        eliminated: false
    }));

    gameState.bossIndex = 0;
    gameState.currentPlayerIndex = 1;
    gameState.totalDiamonds = diamonds;
    gameState.totalBadges = badges;
    gameState.totalFbiBadges = fbi;
    gameState.totalDriverBadges = driver;
    gameState.remainingDiamonds = diamonds;
    gameState.remainingBadges = badges;
    gameState.remainingFbiBadges = fbi;
    gameState.remainingDriverBadges = driver;
    gameState.mistakesAllowed = mistakes;
    gameState.currentMistakes = 0;
    gameState.diamondsRecovered = 0;
    gameState.diamondsStolen = 0;
    gameState.gameEnded = false;
    gameState.endReason = null;
    gameState.removedBadge = null;
    gameState.cleanerEnabled = cleanerEnabled;
    gameState.cleanerTaken = false;
    gameState.pendingAccusation = null;
    gameState.cleanerUsedPow = false;

    showBossIntro();
}

function showBossIntro() {
    const boss = gameState.players[gameState.bossIndex];
    document.getElementById('boss-name-display').textContent = boss.name;
    document.getElementById('boss-diamonds').textContent = gameState.totalDiamonds;
    document.getElementById('boss-badges').textContent = gameState.totalBadges;
    document.getElementById('boss-fbi').textContent = gameState.totalFbiBadges;
    document.getElementById('boss-driver').textContent = gameState.totalDriverBadges;

    // Show/hide cleaner badge display
    const cleanerItem = document.getElementById('boss-cleaner-item');
    if (gameState.cleanerEnabled) {
        cleanerItem.style.display = 'flex';
        document.getElementById('boss-cleaner').textContent = '1';
    } else {
        cleanerItem.style.display = 'none';
    }

    showScreen('bossIntro');
}

function showPassing(playerIndex) {
    gameState.currentPlayerIndex = playerIndex;
    const player = gameState.players[playerIndex];
    document.getElementById('passing-to-name').textContent = player.name;
    showScreen('passing');
}

function showPlayerTurn(playerIndex) {
    const player = gameState.players[playerIndex];
    document.getElementById('current-player-name').textContent = player.name;
    document.getElementById('turn-diamonds').textContent = gameState.remainingDiamonds;
    document.getElementById('turn-badges').textContent = gameState.remainingBadges;
    document.getElementById('turn-fbi').textContent = gameState.remainingFbiBadges;
    document.getElementById('turn-driver').textContent = gameState.remainingDriverBadges;

    // Update cleaner display in turn screen
    const turnCleanerItem = document.getElementById('turn-cleaner-item');
    if (gameState.cleanerEnabled) {
        turnCleanerItem.style.display = 'flex';
        document.getElementById('turn-cleaner').textContent = gameState.cleanerTaken ? '0' : '1';
    } else {
        turnCleanerItem.style.display = 'none';
    }

    // Update button states
    const badgeBtn = document.getElementById('take-badge-btn');
    const stealBtn = document.getElementById('steal-diamonds-btn');
    const fbiBtn = document.getElementById('take-fbi-btn');
    const driverBtn = document.getElementById('take-driver-btn');
    const cleanerBtn = document.getElementById('take-cleaner-btn');
    const urchinBtn = document.getElementById('take-nothing-btn');
    const choiceButtons = document.querySelector('.choice-buttons');

    // Show urchin option if box is empty OR this is the last player
    const cleanerAvailable = gameState.cleanerEnabled && !gameState.cleanerTaken;
    const boxEmpty = gameState.remainingDiamonds === 0 &&
                     gameState.remainingBadges === 0 &&
                     gameState.remainingFbiBadges === 0 &&
                     gameState.remainingDriverBadges === 0 &&
                     !cleanerAvailable;
    const isLastPlayer = playerIndex === gameState.players.length - 1;
    const showUrchin = boxEmpty || isLastPlayer;

    badgeBtn.disabled = gameState.remainingBadges <= 0;
    stealBtn.disabled = gameState.remainingDiamonds <= 0;
    fbiBtn.disabled = gameState.remainingFbiBadges <= 0;
    driverBtn.disabled = gameState.remainingDriverBadges <= 0;
    cleanerBtn.disabled = !cleanerAvailable;
    cleanerBtn.style.display = gameState.cleanerEnabled ? 'flex' : 'none';
    urchinBtn.disabled = !showUrchin;
    urchinBtn.style.display = showUrchin ? 'flex' : 'none';

    // Reset panels
    hideStealPanel();
    hideConfirmPanel();

    // First player (seat 1) gets badge removal option before their turn
    if (playerIndex === 1 && gameState.removedBadge === null) {
        showBadgeRemovalPanel();
        choiceButtons.classList.add('hidden');
    } else {
        hideBadgeRemovalPanel();
        choiceButtons.classList.remove('hidden');
    }

    showScreen('playerTurn');
}

function showBadgeRemovalPanel() {
    const panel = document.getElementById('badge-removal-panel');
    const loyaltyBtn = document.getElementById('remove-loyalty-btn');
    const fbiBtn = document.getElementById('remove-fbi-btn');
    const driverBtn = document.getElementById('remove-driver-btn');
    const cleanerBtn = document.getElementById('remove-cleaner-btn');

    // Disable buttons if that badge type has 0 remaining
    loyaltyBtn.disabled = gameState.remainingBadges <= 0;
    fbiBtn.disabled = gameState.remainingFbiBadges <= 0;
    driverBtn.disabled = gameState.remainingDriverBadges <= 0;

    // Show/hide cleaner removal button
    const cleanerAvailable = gameState.cleanerEnabled && !gameState.cleanerTaken;
    cleanerBtn.disabled = !cleanerAvailable;
    cleanerBtn.style.display = gameState.cleanerEnabled ? 'flex' : 'none';

    panel.classList.remove('hidden');
}

function hideBadgeRemovalPanel() {
    document.getElementById('badge-removal-panel').classList.add('hidden');
}

function removeBadge(type) {
    // Decrement the appropriate badge counter
    switch (type) {
        case 'loyalty':
            if (gameState.remainingBadges > 0) {
                gameState.remainingBadges--;
                gameState.removedBadge = 'loyalty';
            }
            break;
        case 'fbi':
            if (gameState.remainingFbiBadges > 0) {
                gameState.remainingFbiBadges--;
                gameState.removedBadge = 'fbi';
            }
            break;
        case 'driver':
            if (gameState.remainingDriverBadges > 0) {
                gameState.remainingDriverBadges--;
                gameState.removedBadge = 'driver';
            }
            break;
        case 'cleaner':
            if (gameState.cleanerEnabled && !gameState.cleanerTaken) {
                gameState.cleanerEnabled = false;
                gameState.removedBadge = 'cleaner';
            }
            break;
    }

    // Update displayed counts
    document.getElementById('turn-badges').textContent = gameState.remainingBadges;
    document.getElementById('turn-fbi').textContent = gameState.remainingFbiBadges;
    document.getElementById('turn-driver').textContent = gameState.remainingDriverBadges;
    if (gameState.cleanerEnabled) {
        document.getElementById('turn-cleaner').textContent = gameState.cleanerTaken ? '0' : '1';
    }

    // Hide removal panel and show choice buttons
    hideBadgeRemovalPanel();
    document.querySelector('.choice-buttons').classList.remove('hidden');

    // Update choice button states based on new counts
    updateChoiceButtonStates();
}

function skipRemoval() {
    // Mark that the choice was made (player chose not to remove)
    gameState.removedBadge = 'none';

    // Hide removal panel and show choice buttons
    hideBadgeRemovalPanel();
    document.querySelector('.choice-buttons').classList.remove('hidden');
}

function selectChoice(choice) {
    gameState.pendingChoice = { type: choice, count: 0 };

    let confirmText = '';
    switch (choice) {
        case 'loyalty':
            confirmText = 'Take a Loyalty Badge and stay loyal to the Godfather?';
            break;
        case 'fbi':
            confirmText = 'Become an FBI Agent? You win if the Godfather accuses you!';
            break;
        case 'driver':
            confirmText = 'Become The Driver? You win if the player to your right wins!';
            break;
        case 'cleaner':
            confirmText = 'Become The Cleaner? Shout "POW!" during accusations to intercept!';
            break;
        case 'urchin':
            confirmText = 'Take nothing and become an Urchin? You win if any thief wins!';
            break;
    }

    document.getElementById('confirm-text').textContent = confirmText;
    showConfirmPanel();
}

function showStealPanel() {
    const slider = document.getElementById('steal-slider');
    slider.max = gameState.remainingDiamonds;
    slider.value = 1;
    updateStealDisplay();

    document.getElementById('steal-amount-panel').classList.remove('hidden');
    document.querySelectorAll('.btn-choice').forEach(btn => btn.disabled = true);
}

function hideStealPanel() {
    document.getElementById('steal-amount-panel').classList.add('hidden');
    updateChoiceButtonStates();
}

function updateStealDisplay() {
    const value = document.getElementById('steal-slider').value;
    const label = value === '1' ? 'Diamond' : 'Diamonds';
    document.getElementById('steal-amount-value').textContent = `${value} ${label}`;
}

function confirmSteal() {
    const amount = parseInt(document.getElementById('steal-slider').value);
    gameState.pendingChoice = { type: 'steal', count: amount };

    const label = amount === 1 ? 'diamond' : 'diamonds';
    document.getElementById('confirm-text').textContent = `Steal ${amount} ${label} from the Godfather?`;

    hideStealPanel();
    showConfirmPanel();
}

function showConfirmPanel() {
    document.getElementById('confirm-panel').classList.remove('hidden');
    document.querySelectorAll('.btn-choice').forEach(btn => btn.disabled = true);
}

function hideConfirmPanel() {
    document.getElementById('confirm-panel').classList.add('hidden');
    updateChoiceButtonStates();
}

function updateChoiceButtonStates() {
    const badgeBtn = document.getElementById('take-badge-btn');
    const stealBtn = document.getElementById('steal-diamonds-btn');
    const fbiBtn = document.getElementById('take-fbi-btn');
    const driverBtn = document.getElementById('take-driver-btn');
    const cleanerBtn = document.getElementById('take-cleaner-btn');
    const urchinBtn = document.getElementById('take-nothing-btn');

    const cleanerAvailable = gameState.cleanerEnabled && !gameState.cleanerTaken;
    const boxEmpty = gameState.remainingDiamonds === 0 &&
                     gameState.remainingBadges === 0 &&
                     gameState.remainingFbiBadges === 0 &&
                     gameState.remainingDriverBadges === 0 &&
                     !cleanerAvailable;
    const isLastPlayer = gameState.currentPlayerIndex === gameState.players.length - 1;
    const showUrchin = boxEmpty || isLastPlayer;

    badgeBtn.disabled = gameState.remainingBadges <= 0;
    stealBtn.disabled = gameState.remainingDiamonds <= 0;
    fbiBtn.disabled = gameState.remainingFbiBadges <= 0;
    driverBtn.disabled = gameState.remainingDriverBadges <= 0;
    cleanerBtn.disabled = !cleanerAvailable;
    urchinBtn.disabled = !showUrchin;
}

function cancelChoice() {
    gameState.pendingChoice = null;
    hideConfirmPanel();
}

function confirmChoice() {
    const player = gameState.players[gameState.currentPlayerIndex];
    const choice = gameState.pendingChoice;

    player.choice = choice.type;
    player.stolenCount = 0;

    switch (choice.type) {
        case 'loyalty':
            gameState.remainingBadges--;
            break;
        case 'steal':
            player.stolenCount = choice.count;
            gameState.remainingDiamonds -= choice.count;
            gameState.diamondsStolen += choice.count;
            break;
        case 'fbi':
            gameState.remainingFbiBadges--;
            break;
        case 'driver':
            gameState.remainingDriverBadges--;
            break;
        case 'cleaner':
            gameState.cleanerTaken = true;
            break;
        case 'urchin':
            // Takes nothing
            break;
    }

    gameState.pendingChoice = null;
    hideConfirmPanel();

    // Move to next player or back to boss
    const nextIndex = gameState.currentPlayerIndex + 1;
    if (nextIndex < gameState.players.length) {
        showPassing(nextIndex);
    } else {
        showBossReturn();
    }
}

function showBossReturn() {
    showScreen('bossReturn');
}

function showBossSummary() {
    document.getElementById('summary-diamonds').textContent = gameState.remainingDiamonds;
    document.getElementById('summary-badges').textContent = gameState.remainingBadges;
    document.getElementById('summary-fbi').textContent = gameState.remainingFbiBadges;
    document.getElementById('summary-driver').textContent = gameState.remainingDriverBadges;

    // Show/hide cleaner in summary
    const summaryCleanerItem = document.getElementById('summary-cleaner-item');
    if (gameState.cleanerEnabled || gameState.cleanerTaken) {
        summaryCleanerItem.style.display = 'flex';
        document.getElementById('summary-cleaner').textContent = gameState.cleanerTaken ? '0' : '1';
    } else {
        summaryCleanerItem.style.display = 'none';
    }

    const missingDiamonds = gameState.totalDiamonds - gameState.remainingDiamonds;
    const missingBadges = gameState.totalBadges - gameState.remainingBadges;
    const missingFbi = gameState.totalFbiBadges - gameState.remainingFbiBadges;
    const missingDriver = gameState.totalDriverBadges - gameState.remainingDriverBadges;

    const diamondText = document.getElementById('missing-diamonds-text');
    const badgeText = document.getElementById('missing-badges-text');
    const fbiText = document.getElementById('missing-fbi-text');
    const driverText = document.getElementById('missing-driver-text');
    const cleanerText = document.getElementById('missing-cleaner-text');

    if (missingDiamonds > 0) {
        diamondText.textContent = `${missingDiamonds} diamond${missingDiamonds > 1 ? 's' : ''} stolen!`;
        diamondText.classList.remove('none');
    } else {
        diamondText.textContent = 'All diamonds accounted for!';
        diamondText.classList.add('none');
    }

    if (missingBadges > 0) {
        badgeText.textContent = `${missingBadges} loyalty badge${missingBadges > 1 ? 's' : ''} taken.`;
        badgeText.classList.remove('none');
    } else if (gameState.totalBadges > 0) {
        badgeText.textContent = 'No loyalty badges taken.';
        badgeText.classList.add('none');
    } else {
        badgeText.textContent = '';
    }

    if (missingFbi > 0) {
        fbiText.textContent = `${missingFbi} FBI badge${missingFbi > 1 ? 's' : ''} taken!`;
        fbiText.classList.remove('none');
    } else if (gameState.totalFbiBadges > 0) {
        fbiText.textContent = 'No FBI badges taken.';
        fbiText.classList.add('none');
    } else {
        fbiText.textContent = '';
    }

    if (missingDriver > 0) {
        driverText.textContent = `${missingDriver} driver badge${missingDriver > 1 ? 's' : ''} taken.`;
        driverText.classList.remove('none');
    } else if (gameState.totalDriverBadges > 0) {
        driverText.textContent = 'No driver badges taken.';
        driverText.classList.add('none');
    } else {
        driverText.textContent = '';
    }

    // Cleaner missing text
    if (gameState.cleanerTaken) {
        cleanerText.textContent = 'Cleaner badge taken!';
        cleanerText.classList.remove('none');
        cleanerText.style.display = 'block';
    } else if (gameState.cleanerEnabled) {
        cleanerText.textContent = 'Cleaner badge not taken.';
        cleanerText.classList.add('none');
        cleanerText.style.display = 'block';
    } else {
        cleanerText.style.display = 'none';
    }

    document.getElementById('summary-mistakes-allowed').textContent = gameState.mistakesAllowed;

    showScreen('bossSummary');
}

function showAccusation() {
    // Check if boss already wins (no diamonds stolen)
    if (gameState.diamondsStolen === 0) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-wins';
        showFinalResults();
        return;
    }

    updateAccusationScreen();
    showScreen('accusation');
}

function updateAccusationScreen() {
    const diamondsToRecover = gameState.diamondsStolen - gameState.diamondsRecovered;
    document.getElementById('diamonds-to-recover').textContent = diamondsToRecover;
    document.getElementById('current-mistakes').textContent = gameState.currentMistakes;
    document.getElementById('max-mistakes').textContent = gameState.mistakesAllowed;

    // Build player list
    const playerList = document.getElementById('player-list');
    playerList.innerHTML = '';

    gameState.players.forEach((player, index) => {
        if (player.isBoss) return;

        const btn = document.createElement('button');
        let btnClass = 'player-btn';
        if (player.eliminated) {
            btnClass += ' eliminated';
        } else if (player.accused) {
            btnClass += ' accused';
        }
        btn.className = btnClass;
        btn.innerHTML = `
            <span>${player.name}${player.eliminated ? ' (Eliminated)' : ''}</span>
            <span class="seat-info">Seat ${player.seatIndex + 1}</span>
        `;

        if (!player.accused && !player.eliminated) {
            btn.addEventListener('click', () => makeAccusation(index));
        }

        playerList.appendChild(btn);
    });
}

function makeAccusation(playerIndex) {
    const player = gameState.players[playerIndex];
    player.accused = true;

    // Check if there's an active Cleaner who can use POW
    const activeCleaner = gameState.players.find(p =>
        p.choice === 'cleaner' && !p.eliminated && !gameState.cleanerUsedPow
    );

    // Don't show POW opportunity if the cleaner themselves is being accused
    if (activeCleaner && activeCleaner.seatIndex !== player.seatIndex) {
        gameState.pendingAccusation = { playerIndex, player };
        showPowOpportunity(player.name);
    } else {
        showReveal(player);
    }
}

function showPowOpportunity(accusedName) {
    document.getElementById('accused-name-display').textContent = accusedName;
    showScreen('powOpportunity');
}

function cleanerDeclaresPow() {
    const accused = gameState.pendingAccusation.player;
    const cleaner = gameState.players.find(p => p.choice === 'cleaner');
    gameState.cleanerUsedPow = true;

    if (accused.choice === 'fbi') {
        // CLEANER WINS - took out the FBI!
        gameState.gameEnded = true;
        gameState.endReason = 'cleaner-wins';
        showPowReveal('fbi-hit', accused, cleaner);
    } else {
        // Both eliminated
        cleaner.eliminated = true;
        accused.eliminated = true;

        if (accused.choice === 'steal') {
            // Recover the thief's diamonds
            gameState.diamondsRecovered += accused.stolenCount;
        }
        // No penalty for other badges (loyalty, driver, urchin, cleaner)

        showPowReveal('miss', accused, cleaner);
    }
}

function skipPow() {
    const player = gameState.pendingAccusation.player;
    gameState.pendingAccusation = null;
    showReveal(player);
}

function showPowReveal(outcome, accused, cleaner) {
    const revealContent = document.getElementById('pow-reveal-content');

    if (outcome === 'fbi-hit') {
        revealContent.className = 'reveal-content cleaner-wins';
        revealContent.innerHTML = `
            <div class="reveal-icon">🔫</div>
            <div class="reveal-title">POW! FBI DOWN!</div>
            <div class="reveal-name">${cleaner.name} takes out ${accused.name}!</div>
            <div class="reveal-detail">The Cleaner eliminated the FBI Agent!</div>
        `;
    } else {
        // miss - both eliminated
        let detail = '';
        if (accused.choice === 'steal') {
            detail = `${accused.stolenCount} diamond${accused.stolenCount > 1 ? 's' : ''} recovered from ${accused.name}.`;
        } else {
            detail = `${accused.name} was not FBI. Both are out!`;
        }

        revealContent.className = 'reveal-content cleaner-miss';
        revealContent.innerHTML = `
            <div class="reveal-icon">💀</div>
            <div class="reveal-title">POW! MISS!</div>
            <div class="reveal-name">${cleaner.name} & ${accused.name} eliminated</div>
            <div class="reveal-detail">${detail}</div>
        `;
    }

    showScreen('powReveal');
}

function continueAfterPow() {
    gameState.pendingAccusation = null;

    // Check end conditions
    if (gameState.gameEnded) {
        showFinalResults();
        return;
    }

    // Check if all diamonds recovered
    if (gameState.diamondsRecovered >= gameState.diamondsStolen) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-wins';
        showFinalResults();
        return;
    }

    // Check if mistakes exceeded (shouldn't happen from POW, but check anyway)
    if (gameState.currentMistakes > gameState.mistakesAllowed) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-loses';
        showFinalResults();
        return;
    }

    updateAccusationScreen();
    showScreen('accusation');
}

function showReveal(player) {
    const revealContent = document.getElementById('reveal-content');
    let icon, title, detail, className;

    if (player.choice === 'steal') {
        // Thief caught
        icon = '💎';
        title = 'GUILTY!';
        detail = `Stole ${player.stolenCount} diamond${player.stolenCount > 1 ? 's' : ''}`;
        className = 'thief';
        gameState.diamondsRecovered += player.stolenCount;
    } else if (player.choice === 'loyalty') {
        // Innocent
        icon = '🛡️';
        title = 'INNOCENT!';
        detail = 'False accusation...';
        className = 'innocent';
        gameState.currentMistakes++;
    } else if (player.choice === 'fbi') {
        // FBI Agent - game ends
        icon = '🎭';
        title = 'FBI AGENT!';
        detail = "You've been set up!";
        className = 'fbi';
        gameState.currentMistakes++;
        gameState.gameEnded = true;
        gameState.endReason = 'fbi-wins';
    } else if (player.choice === 'urchin') {
        // Urchin
        icon = '🐀';
        title = 'URCHIN!';
        detail = 'Nothing to find here...';
        className = 'urchin';
        gameState.currentMistakes++;
    } else if (player.choice === 'driver') {
        // Driver
        icon = '🚗';
        title = 'THE DRIVER!';
        detail = 'Just along for the ride...';
        className = 'driver';
        gameState.currentMistakes++;
    } else if (player.choice === 'cleaner') {
        // Cleaner (when accused directly, not via POW)
        icon = '🔫';
        title = 'THE CLEANER!';
        detail = 'The hitman for hire...';
        className = 'cleaner';
        gameState.currentMistakes++;
    }

    revealContent.className = 'reveal-content ' + className;
    revealContent.innerHTML = `
        <div class="reveal-icon">${icon}</div>
        <div class="reveal-title">${title}</div>
        <div class="reveal-name">${player.name}</div>
        <div class="reveal-detail">${detail}</div>
    `;

    showScreen('reveal');
}

function continueAfterReveal() {
    // Check end conditions
    if (gameState.gameEnded) {
        showFinalResults();
        return;
    }

    // Check if all diamonds recovered
    if (gameState.diamondsRecovered >= gameState.diamondsStolen) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-wins';
        showFinalResults();
        return;
    }

    // Check if mistakes exceeded
    if (gameState.currentMistakes > gameState.mistakesAllowed) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-loses';
        showFinalResults();
        return;
    }

    updateAccusationScreen();
    showScreen('accusation');
}

function endAccusationPhase() {
    // If there are still unrecovered diamonds and mistakes not exceeded, boss loses
    if (gameState.diamondsRecovered < gameState.diamondsStolen) {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-loses';
    } else {
        gameState.gameEnded = true;
        gameState.endReason = 'boss-wins';
    }
    showFinalResults();
}

function showFinalResults() {
    const banner = document.getElementById('results-banner');
    const stats = document.getElementById('results-stats');
    const playersList = document.getElementById('players-results-list');

    // Determine winners
    let winners = [];
    let bannerClass = '';
    let bannerTitle = '';
    let winnerDisplay = '';

    if (gameState.endReason === 'cleaner-wins') {
        // Cleaner wins (possibly with Driver)
        bannerClass = 'cleaner-wins';
        bannerTitle = 'THE CLEANER WINS!';
        const cleanerWinner = gameState.players.find(p => p.choice === 'cleaner');
        if (cleanerWinner) {
            winners = [cleanerWinner];

            // Check if Driver is to the LEFT of Cleaner (Cleaner is to Driver's right)
            const driver = gameState.players.find(p => p.choice === 'driver');
            if (driver) {
                const playerCount = gameState.players.length;
                const rightOfDriver = (driver.seatIndex + 1) % playerCount;
                if (cleanerWinner.seatIndex === rightOfDriver) {
                    winners.push(driver);
                    winnerDisplay = `${cleanerWinner.name} & ${driver.name} take out the FBI!`;
                } else {
                    winnerDisplay = `${cleanerWinner.name} takes out the FBI!`;
                }
            } else {
                winnerDisplay = `${cleanerWinner.name} takes out the FBI!`;
            }
        }
    } else if (gameState.endReason === 'fbi-wins') {
        // FBI Agent is sole winner
        bannerClass = 'fbi-wins';
        bannerTitle = 'FBI AGENT WINS!';
        const fbiWinner = gameState.players.find(p => p.choice === 'fbi' && p.accused);
        if (fbiWinner) {
            winnerDisplay = fbiWinner.name;
            winners = [fbiWinner];
        }
    } else if (gameState.endReason === 'boss-wins') {
        // Boss and loyal players win
        bannerClass = 'boss-wins';
        bannerTitle = 'THE GODFATHER WINS!';
        winners = gameState.players.filter(p => p.isBoss || p.choice === 'loyalty');
        winnerDisplay = 'Godfather + Loyal Players';
    } else {
        // Boss loses - thief with most unrevealed diamonds wins
        bannerClass = 'boss-wins'; // Green banner for winners
        bannerTitle = 'THIEVES & URCHINS WIN!';

        // Find urchins
        const urchins = gameState.players.filter(p => p.choice === 'urchin');

        // Find thieves with unrevealed diamonds
        const unrevealedThieves = gameState.players.filter(p =>
            p.choice === 'steal' && !p.accused && p.stolenCount > 0
        );

        if (unrevealedThieves.length > 0) {
            const maxStolen = Math.max(...unrevealedThieves.map(p => p.stolenCount));
            const topThieves = unrevealedThieves.filter(p => p.stolenCount === maxStolen);
            winners = [...topThieves, ...urchins];

            // Build winner display with thieves and urchins
            const thiefNames = topThieves.map(p => p.name);
            const urchinNames = urchins.map(p => p.name);
            const allWinnerNames = [...thiefNames, ...urchinNames];

            if (allWinnerNames.length === 1) {
                winnerDisplay = `${allWinnerNames[0]} wins with ${maxStolen} diamonds!`;
            } else {
                winnerDisplay = allWinnerNames.join(', ') + ` win!`;
            }
        } else {
            // Edge case: no unrevealed thieves but boss still lost (exceeded mistakes)
            // Check for any thieves (revealed or not)
            const anyThieves = gameState.players.filter(p => p.choice === 'steal');
            if (anyThieves.length > 0) {
                const maxStolen = Math.max(...anyThieves.map(p => p.stolenCount));
                const topThieves = anyThieves.filter(p => p.stolenCount === maxStolen);
                winners = [...topThieves, ...urchins];

                const thiefNames = topThieves.map(p => p.name);
                const urchinNames = urchins.map(p => p.name);
                const allWinnerNames = [...thiefNames, ...urchinNames];

                if (allWinnerNames.length === 1) {
                    winnerDisplay = `${allWinnerNames[0]} wins!`;
                } else {
                    winnerDisplay = allWinnerNames.join(', ') + ' win!';
                }
            }
        }
    }

    // Add Drivers to winners if player to their right won
    // "Right" = previous player (lower seat index, physically to their right in a circle)
    const winnerIndices = new Set(winners.map(w => w.seatIndex));
    const drivers = gameState.players.filter(p => p.choice === 'driver');
    drivers.forEach(driver => {
        const playerCount = gameState.players.length;
        // Player to the right = previous seat index (wraps around)
        const rightPlayerIndex = (driver.seatIndex - 1 + playerCount) % playerCount;
        if (winnerIndices.has(rightPlayerIndex)) {
            winners.push(driver);
        }
    });

    banner.className = 'results-banner ' + bannerClass;
    banner.innerHTML = `
        <h1>${bannerTitle}</h1>
        ${winnerDisplay ? `<div class="winner-name">${winnerDisplay}</div>` : ''}
    `;

    // Stats
    let removedBadgeText = '';
    if (gameState.removedBadge && gameState.removedBadge !== 'none') {
        const badgeNames = {
            'loyalty': 'Loyalty',
            'fbi': 'FBI',
            'driver': 'Driver',
            'cleaner': 'Cleaner'
        };
        removedBadgeText = `<p class="removed-badge-info">A <strong>${badgeNames[gameState.removedBadge]}</strong> badge was secretly removed from the game</p>`;
    }

    stats.innerHTML = `
        <p>Diamonds recovered: <strong>${gameState.diamondsRecovered}</strong> / <strong>${gameState.diamondsStolen}</strong></p>
        <p>Mistakes made: <strong>${gameState.currentMistakes}</strong> / <strong>${gameState.mistakesAllowed}</strong> allowed</p>
        ${removedBadgeText}
    `;

    // All players reveal
    playersList.innerHTML = '';
    const winnerNames = new Set(winners.map(w => w.name));

    gameState.players.forEach(player => {
        const isWinner = winnerNames.has(player.name);
        const div = document.createElement('div');
        div.className = 'player-result ' + (isWinner ? 'winner' : 'loser');

        let roleText = '';
        let icon = '';

        if (player.isBoss) {
            roleText = 'The Godfather';
            icon = isWinner ? '👑' : '💀';
        } else {
            switch (player.choice) {
                case 'loyalty':
                    roleText = 'Loyal (Badge)';
                    icon = player.eliminated ? '💀' : '🛡️';
                    break;
                case 'steal':
                    roleText = `Thief (${player.stolenCount} 💎)`;
                    icon = player.eliminated ? '💀' : (player.accused ? '🚔' : '💰');
                    break;
                case 'fbi':
                    roleText = 'FBI Agent';
                    icon = player.eliminated ? '💀' : '🎭';
                    break;
                case 'urchin':
                    roleText = 'Urchin';
                    icon = player.eliminated ? '💀' : '🐀';
                    break;
                case 'driver':
                    roleText = 'The Driver';
                    icon = player.eliminated ? '💀' : '🚗';
                    break;
                case 'cleaner':
                    roleText = player.eliminated ? 'Cleaner (Eliminated)' : 'The Cleaner';
                    icon = player.eliminated ? '💀' : '🔫';
                    break;
            }
        }

        div.innerHTML = `
            <div class="player-info">
                <span class="name">${player.name}</span>
                <span class="role">${roleText}</span>
            </div>
            <span class="result-icon">${icon}</span>
        `;

        playersList.appendChild(div);
    });

    // New boss selector
    const bossSelect = document.getElementById('new-boss-select');
    bossSelect.innerHTML = '';
    gameState.players.forEach((player, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = player.name + (player.isBoss ? ' (Current Godfather)' : '');
        bossSelect.appendChild(option);
    });

    showScreen('finalResults');
}

function playAgain() {
    const newBossIndex = parseInt(document.getElementById('new-boss-select').value);

    // Reorder players so new boss is first
    if (newBossIndex !== 0) {
        const players = gameState.players;
        const reordered = [
            ...players.slice(newBossIndex),
            ...players.slice(0, newBossIndex)
        ];

        // Update name inputs in setup
        const nameInputs = document.querySelectorAll('#player-names-list input');
        reordered.forEach((player, i) => {
            if (nameInputs[i]) {
                nameInputs[i].value = player.name;
            }
        });
    }

    // Reset to setup screen
    showScreen('setup');
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
