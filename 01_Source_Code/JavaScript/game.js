const $ = id => document.getElementById(id);

const modes = {
    snowfall: "Snowfall",
    aurora: "Aurora",
    "gift-glow": "Gift Glow"
};

const difficultySteps = {
    easy: 2,
    normal: 5,
    hard: 10
};

let board = [];
let initialBoard = [];
let solutionPath = [];
let initialPath = [];
let moveLog = [];

let size = 4;
let mode = "snowfall";
let difficulty = "normal";
let moves = 0;
let seconds = 0;
let hints = 3;
let previews = 2;
let highlightedTile = -1;

let running = false;
let busy = false;
let previewing = false;
let soundEnabled = false;
let startedAt = 0;
let timerInterval = null;
let previewTimeout = null;
let hintTimeout = null;
let audioContext = null;

let player = null;
let csrfToken = "";
let serverGameId = null;
let savedHistory = [];
let visitHistory = [];
let recommendation = "normal";

let pointerStart = null;
let suppressClickUntil = 0;

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function createSolvedBoard(n) {
    return Array.from(
        { length: n * n },
        (_, i) => (i + 1) % (n * n)
    );
}

function isSolved(tiles) {
    return tiles.every(
        (value, i) => value === (i + 1) % tiles.length
    );
}

function getNeighbors(index, n) {
    const row = Math.floor(index / n);
    const column = index % n;
    const neighbors = [];

    if (row > 0) neighbors.push(index - n);
    if (row < n - 1) neighbors.push(index + n);
    if (column > 0) neighbors.push(index - 1);
    if (column < n - 1) neighbors.push(index + 1);

    return neighbors;
}

function swap(tiles, first, second) {
    [tiles[first], tiles[second]] = [
        tiles[second],
        tiles[first]
    ];
}

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function createShuffle(n, level, style) {
    const tiles = createSolvedBoard(n);
    const path = [];

    const steps = n * n * difficultySteps[level];

    let blank = tiles.indexOf(0);
    let previous = -1;

    for (let i = 0; i < steps; i++) {
        let choices = getNeighbors(blank, n)
            .filter(index => index !== previous);

        if (style !== "balanced" && Math.random() < 0.75) {
            const preferred = choices.filter(index => {
                const sameRow =
                    Math.floor(index / n) ===
                    Math.floor(blank / n);

                return style === "row" ? sameRow : !sameRow;
            });

            if (preferred.length) {
                choices = preferred;
            }
        }

        const next = randomItem(choices);

        path.push(blank);
        swap(tiles, blank, next);

        previous = blank;
        blank = next;
    }

    if (isSolved(tiles)) {
        const next = randomItem(getNeighbors(blank, n));
        path.push(blank);
        swap(tiles, blank, next);
    }

    return {
        tiles,
        path
    };
}

function formatTime(value) {
    const minutes = Math.floor(value / 60);
    const remainder = value % 60;

    return String(minutes).padStart(2, "0") +
        ":" +
        String(remainder).padStart(2, "0");
}

function setStatus(message, error = false) {
    $("gameStatus").textContent = message;
    $("gameStatus").classList.toggle("error", error);
}

function setServerStatus(message, error = false) {
    $("serverStatus").textContent = message;
    $("serverStatus").classList.toggle("error", error);
}

function imagePath(value) {
    return `assets/${value}.svg`;
}

function updateControls() {
    $("shuffleButton").disabled = busy;
    $("resetButton").disabled = busy || !running;
    $("hintButton").disabled =
        busy || !running || hints === 0 || previewing;
    $("previewButton").disabled =
        busy || !running || previews === 0 || previewing;

    $("loginButton").disabled = busy;
    $("registerButton").disabled = busy;
    $("logoutButton").disabled = busy;
}

function updateStats() {
    $("timer").textContent = formatTime(seconds);
    $("moves").textContent = moves;
    $("hints").textContent = hints;
    $("previews").textContent = previews;

    $("activeMode").textContent = modes[mode];
    $("activeDifficulty").textContent =
        `${size} × ${size} · ${capitalize(difficulty)}`;

    $("referenceImage").src = imagePath(mode);
    $("previewImage").src = imagePath(mode);

    updateControls();
}

function renderBoard(focusIndex = null) {
    const element = $("board");

    element.replaceChildren();
    element.style.setProperty("--size", size);

    const blank = board.indexOf(0);
    const neighbors = getNeighbors(blank, size);

    board.forEach((value, index) => {
        const tile = document.createElement("button");

        tile.type = "button";
        tile.className = "tile";
        tile.dataset.index = index;

        if (value === 0) {
            tile.classList.add("empty");
            tile.setAttribute("aria-label", "Empty space");
            tile.disabled = true;
        } else {
            const row = Math.floor((value - 1) / size);
            const column = (value - 1) % size;

            tile.style.backgroundImage =
                `url("${imagePath(mode)}")`;

            tile.style.backgroundSize =
                `${size * 100}% ${size * 100}%`;

            tile.style.backgroundPosition =
                `${column * 100 / (size - 1)}% ${row * 100 / (size - 1)}%`;

            const number = document.createElement("span");

            number.className = "tile-number";
            number.textContent = value;

            tile.appendChild(number);

            tile.setAttribute(
                "aria-label",
                `Tile ${value}, row ${Math.floor(index / size) + 1}, column ${index % size + 1}`
            );

            if (running && neighbors.includes(index)) {
                tile.classList.add("movable");
                tile.setAttribute(
                    "aria-label",
                    tile.getAttribute("aria-label") + ", movable"
                );
            }

            if (index === highlightedTile) {
                tile.classList.add("hinted");
            }

            tile.disabled = !running || busy || previewing;

            tile.addEventListener("click", () => {
                if (performance.now() >= suppressClickUntil) {
                    moveTile(index, true);
                }
            });
        }

        element.appendChild(tile);
    });

    if (focusIndex !== null) {
        const target = element.querySelector(
            `[data-index="${focusIndex}"]`
        );

        if (target && !target.disabled) {
            target.focus({ preventScroll: true });
        }
    }
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function updateTimer() {
    seconds = Math.floor(
        (performance.now() - startedAt) / 1000
    );

    $("timer").textContent = formatTime(seconds);
}

function startTimer() {
    stopTimer();

    startedAt = performance.now();
    seconds = 0;

    timerInterval = setInterval(updateTimer, 250);
}

function clearAssistance() {
    clearTimeout(previewTimeout);
    clearTimeout(hintTimeout);

    previewing = false;
    highlightedTile = -1;

    $("previewOverlay").hidden = true;
}

function setBusy(value) {
    busy = value;
    updateControls();
    renderBoard();
}

async function request(action, data = null) {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        5000
    );

    const options = {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal
    };

    if (data !== null) {
        options.method = "POST";
        options.headers = {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken
        };

        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(
            `PHP/api.php?action=${encodeURIComponent(action)}`,
            options
        );

        const result = await response.json();

        if (!response.ok || !result.ok) {
            throw new Error(result.message || "Server request failed.");
        }

        return result;
    } finally {
        clearTimeout(timeout);
    }
}

async function abandonCurrentGame() {
    const oldId = serverGameId;

    serverGameId = null;
    running = false;

    stopTimer();
    clearAssistance();

    if (oldId !== null) {
        try {
            await request("abandon", {
                game_id: oldId
            });
        } catch {
            setServerStatus(
                "Server unavailable. Incomplete games do not count.",
                true
            );
        }
    }
}

async function beginGame(reset = false) {
    if (busy || (reset && !running)) {
        return;
    }

    setBusy(true);

    await abandonCurrentGame();

    if (!reset) {
        size = Number($("size").value);
        mode = $("mode").value;

        difficulty = $("difficulty").value === "adaptive"
            ? recommendation
            : $("difficulty").value;

        const shuffled = createShuffle(
            size,
            difficulty,
            $("shuffleType").value
        );

        initialBoard = shuffled.tiles.slice();
        initialPath = shuffled.path.slice();

        hints = 3;
        previews = 2;
    }

    board = initialBoard.slice();
    solutionPath = initialPath.slice();
    moveLog = [];

    moves = 0;
    seconds = 0;

    $("celebration").hidden = true;

    serverGameId = null;

    if (player) {
        try {
            const result = await request("start", {
                variant: mode,
                board_size: size,
                difficulty,
                board: initialBoard
            });

            serverGameId = Number(result.game_id);

            setServerStatus("Connected to the score server.");
        } catch {
            setServerStatus(
                "Server unavailable. This game will be kept for this visit only.",
                true
            );
        }
    }

    running = true;

    setBusy(false);
    startTimer();
    updateStats();
    renderBoard();

    setStatus(
        reset
            ? "Game reset. Remaining assistance has been preserved."
            : "Move a tile next to the empty space."
    );
}

function moveTile(index, restoreFocus = false) {
    if (!running || busy || previewing) {
        return;
    }

    const blank = board.indexOf(0);

    if (!getNeighbors(blank, size).includes(index)) {
        setStatus("Only tiles next to the empty space can move.", true);
        return;
    }

    if (
        solutionPath.length &&
        solutionPath[solutionPath.length - 1] === index
    ) {
        solutionPath.pop();
    } else {
        solutionPath.push(blank);
    }

    moveLog.push(index);

    swap(board, blank, index);

    moves++;
    highlightedTile = -1;

    clearTimeout(hintTimeout);

    playTone(523.25, 0.07);

    updateStats();
    renderBoard(restoreFocus ? blank : null);

    setStatus("Keep going! Complete the Christmas picture.");

    if (isSolved(board)) {
        finishGame();
    }
}

function useHint() {
    if (
        !running ||
        busy ||
        previewing ||
        hints === 0 ||
        !solutionPath.length
    ) {
        return;
    }

    hints--;

    highlightedTile =
        solutionPath[solutionPath.length - 1];

    updateStats();
    renderBoard();

    playTone(659.25, 0.15);

    setStatus(
        `Magic hint: move tile ${board[highlightedTile]} into the empty space.`
    );

    clearTimeout(hintTimeout);

    hintTimeout = setTimeout(() => {
        highlightedTile = -1;
        renderBoard();
    }, 2500);
}

function showPreview() {
    if (!running || busy || previewing || previews === 0) {
        return;
    }

    previews--;
    previewing = true;

    $("previewOverlay").hidden = false;

    updateStats();
    renderBoard();

    setStatus("Magic preview is available for three seconds.");

    previewTimeout = setTimeout(() => {
        previewing = false;

        $("previewOverlay").hidden = true;

        updateStats();
        renderBoard();

        setStatus("Preview finished. Continue your puzzle.");
    }, 3000);
}

function playTone(frequency, duration, delay = 0) {
    if (!soundEnabled) {
        return;
    }

    const AudioClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioClass) {
        return;
    }

    if (!audioContext) {
        audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const time = audioContext.currentTime + delay;

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.09, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
}

function playCelebration() {
    [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
        playTone(note, 0.22, i * 0.16);
    });
}

function getHistory() {
    return [...savedHistory, ...visitHistory].sort(
        (a, b) =>
            new Date(b.completed_at) - new Date(a.completed_at)
    );
}

function calculateDifficulty() {
    const recent = getHistory().slice(0, 3);

    if (recent.length < 3) {
        recommendation = "normal";

        $("recommended").textContent = "Normal";

        $("adaptiveReason").textContent =
            `Complete ${3 - recent.length} more game(s) to personalize difficulty.`;

        return;
    }

    const scores = recent.map(game => {
        const cells = game.board_size * game.board_size;

        const moveTarget =
            cells * difficultySteps[game.difficulty] * 2;

        const timeTarget = moveTarget * 3;

        const moveRatio = game.moves / moveTarget;
        const timeRatio = game.seconds / timeTarget;
        const assistance = game.hints_used * 0.08;

        return (moveRatio + timeRatio) / 2 + assistance;
    });

    const average =
        scores.reduce((sum, value) => sum + value, 0) / 3;

    if (average <= 0.65) {
        recommendation = "hard";
    } else if (average > 1.2) {
        recommendation = "easy";
    } else {
        recommendation = "normal";
    }

    $("recommended").textContent =
        capitalize(recommendation);

    $("adaptiveReason").textContent =
        `Last 3 completed games: performance ratio ${average.toFixed(2)}. Next difficulty: ${capitalize(recommendation)}.`;
}

function addTableRow(body, values) {
    const row = document.createElement("tr");

    values.forEach(value => {
        const cell = document.createElement("td");

        cell.textContent = value;

        row.appendChild(cell);
    });

    body.appendChild(row);
}

function showEmptyTable(body, message, columns) {
    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.textContent = message;

    row.appendChild(cell);
    body.appendChild(row);
}

function renderHistory() {
    const history = getHistory();
    const count = history.length;

    const totalMoves = history.reduce(
        (sum, game) => sum + Number(game.moves),
        0
    );

    const totalTime = history.reduce(
        (sum, game) => sum + Number(game.seconds),
        0
    );

    $("totalGames").textContent = count;

    $("averageMoves").textContent =
        count ? Math.round(totalMoves / count) : 0;

    $("averageTime").textContent =
        count ? `${Math.round(totalTime / count)}s` : "0s";

    $("bestTime").textContent = count
        ? `${Math.min(...history.map(game => Number(game.seconds)))}s`
        : "--";

    const xp = history.reduce((sum, game) => {
        const bonus = {
            easy: 0,
            normal: 25,
            hard: 50
        };

        return sum + 100 + bonus[game.difficulty];
    }, 0);

    $("xp").textContent = `${xp} XP`;

    $("rank").textContent =
        xp >= 1000 ? "Master Elf" :
        xp >= 500 ? "Workshop Expert" :
        xp >= 200 ? "Gift Builder" :
        "Starter Elf";

    const progress = xp % 500 / 500 * 100;

    $("xpBar").style.width = `${progress}%`;

    $("xpProgress").setAttribute(
        "aria-valuenow",
        Math.round(progress)
    );

    const achievements = [];

    if (count >= 1) {
        achievements.push("First Puzzle");
    }

    if (count >= 3) {
        achievements.push("Winter Finisher");
    }

    if (new Set(history.map(game => game.variant)).size === 3) {
        achievements.push("Three-Theme Explorer");
    }

    if (history.some(game => game.difficulty === "hard")) {
        achievements.push("Hard Mode Hero");
    }

    $("achievements").textContent = achievements.length
        ? achievements.join(" · ")
        : "Complete your first puzzle to earn an achievement.";

    const body = $("historyBody");

    body.replaceChildren();

    if (!count) {
        showEmptyTable(body, "No completed games yet.", 7);
    }

    history.forEach(game => {
        addTableRow(body, [
            modes[game.variant],
            `${game.board_size} × ${game.board_size}`,
            capitalize(game.difficulty),
            game.moves,
            formatTime(Number(game.seconds)),
            new Date(game.completed_at).toLocaleString(),
            game.storage || "Server"
        ]);
    });

    const recentContainer = $("recentGames");

    recentContainer.replaceChildren();

    for (let i = 0; i < 3; i++) {
        const game = history[i];

        const card = document.createElement("div");
        const title = document.createElement("strong");
        const detail = document.createElement("span");
        const result = document.createElement("span");

        card.className = "recent-card";

        title.textContent = `Game ${i + 1}`;

        detail.textContent = game
            ? `${modes[game.variant]} · ${capitalize(game.difficulty)}`
            : "Not completed";

        result.textContent = game
            ? `${game.moves} moves · ${game.seconds}s`
            : "Play another puzzle";

        card.append(title, detail, result);
        recentContainer.appendChild(card);
    }

    calculateDifficulty();
}

async function finishGame() {
    if (!running) {
        return;
    }

    updateTimer();
    stopTimer();
    clearAssistance();

    running = false;
    seconds = Math.max(1, seconds);

    setBusy(true);

    const game = {
        variant: mode,
        board_size: size,
        difficulty,
        moves,
        seconds,
        hints_used: 3 - hints,
        previews_used: 2 - previews,
        completed_at: new Date().toISOString(),
        storage: "Visit Only"
    };

    $("celebration").hidden = false;

    $("finalResult").textContent =
        `${moves} moves · ${formatTime(seconds)}`;

    playCelebration();

    let stored = false;

    if (serverGameId !== null) {
        try {
            const result = await request("save", {
                game_id: serverGameId,
                seconds,
                moves: moveLog,
                hints_used: 3 - hints,
                previews_used: 2 - previews
            });

            stored = true;

            savedHistory.unshift(result.game);

            setStatus("Puzzle complete! Your score was saved.");

            setServerStatus("Your result is saved to MySQL.");
        } catch {
            setStatus(
                "Puzzle complete! Server save could not be confirmed.",
                true
            );
        }
    }

    if (!stored) {
        visitHistory.unshift(game);

        setStatus(
            "Puzzle complete! Result kept for this visit only."
        );
    }

    serverGameId = null;

    renderHistory();
    updateStats();

    setBusy(false);

    await loadLeaderboard();
}

function updateAccountUI() {
    $("accountForm").hidden = Boolean(player);
    $("signedIn").hidden = !player;

    $("currentPlayer").textContent = player
        ? player.name
        : "";

    $("accountStatus").textContent = player
        ? "Completed games will be saved when the server is available."
        : "Guest mode: results are kept in memory for this visit only.";
}

async function loadHistory() {
    if (!player) {
        savedHistory = [];
        renderHistory();
        return;
    }

    try {
        const result = await request("history");

        savedHistory = result.games;

        const savedIds = new Set(
            savedHistory.map(game => game.id)
        );

        visitHistory = visitHistory.filter(
            game => !game.id || !savedIds.has(game.id)
        );

        renderHistory();
    } catch {
        setServerStatus(
            "Saved history could not be loaded.",
            true
        );
    }
}

async function loadLeaderboard() {
    const boardSize = Number($("rankingSize").value);
    const level = $("rankingDifficulty").value;
    const body = $("leaderboardBody");

    try {
        const result = await request("leaderboard", {
            board_size: boardSize,
            difficulty: level
        });

        body.replaceChildren();

        if (!result.games.length) {
            showEmptyTable(body, "No scores for this category.", 5);
        }

        result.games.forEach((game, index) => {
            addTableRow(body, [
                index + 1,
                game.player_name,
                modes[game.variant],
                game.moves,
                formatTime(Number(game.seconds))
            ]);
        });

        setServerStatus("Leaderboard loaded from MySQL.");
    } catch {
        showEmptyTable(body, "Server leaderboard unavailable.", 5);

        setServerStatus(
            "Server unavailable. Visit-only results are not synchronized later.",
            true
        );
    }
}

async function authenticate(action) {
    if (busy) {
        return;
    }

    if (!$("accountForm").reportValidity()) {
        return;
    }

    if (
        running &&
        !window.confirm("Signing in will abandon the current game. Continue?")
    ) {
        return;
    }

    setBusy(true);

    try {
        if (!csrfToken) {
            const session = await request("session");
            csrfToken = session.csrf;
        }

        await abandonCurrentGame();

        const result = await request(action, {
            name: $("playerName").value.trim(),
            password: $("password").value
        });

        player = result.player;
        csrfToken = result.csrf;

        savedHistory = [];
        visitHistory = [];

        $("password").value = "";

        updateAccountUI();

        await loadHistory();
        await loadLeaderboard();

        setStatus("Choose your settings and start a new puzzle.");
    } catch (error) {
        $("accountStatus").textContent =
            error.name === "AbortError"
                ? "Server connection timed out."
                : error.message;
    } finally {
        setBusy(false);
    }
}

async function logout() {
    if (busy) {
        return;
    }

    if (
        running &&
        !window.confirm("Signing out will abandon the current game. Continue?")
    ) {
        return;
    }

    setBusy(true);

    try {
        await abandonCurrentGame();

        const result = await request("logout", {});

        player = null;
        csrfToken = result.csrf;

        savedHistory = [];
        visitHistory = [];

        updateAccountUI();
        renderHistory();

        setStatus("Signed out. Guest mode is available.");
    } catch {
        $("accountStatus").textContent =
            "Unable to sign out. Please try again.";
    } finally {
        setBusy(false);
    }
}

async function initialize() {
    board = createSolvedBoard(size);

    renderBoard();
    updateStats();
    renderHistory();

    setBusy(true);

    try {
        const result = await request("session");

        csrfToken = result.csrf;
        player = result.player;

        updateAccountUI();

        await loadHistory();
        await loadLeaderboard();
    } catch {
        setServerStatus(
            "Server unavailable. You can still play in visit-only mode.",
            true
        );
    } finally {
        setBusy(false);
    }
}

$("shuffleButton").addEventListener("click", () => {
    beginGame(false);
});

$("resetButton").addEventListener("click", () => {
    beginGame(true);
});

$("hintButton").addEventListener("click", useHint);

$("previewButton").addEventListener("click", showPreview);

$("soundButton").addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    $("soundButton").textContent = soundEnabled
        ? "🔊 Sound On"
        : "🔇 Sound Off";

    $("soundButton").setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );

    if (soundEnabled) {
        playTone(523.25, 0.2);
    }
});

$("themeButton").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    $("themeButton").textContent =
        document.body.classList.contains("dark")
            ? "Day Mode"
            : "Night Mode";
});

$("accountForm").addEventListener("submit", event => {
    event.preventDefault();
    authenticate("login");
});

$("registerButton").addEventListener("click", () => {
    authenticate("register");
});

$("logoutButton").addEventListener("click", logout);

$("refreshButton").addEventListener("click", async () => {
    if (!csrfToken) {
        try {
            const result = await request("session");
            csrfToken = result.csrf;
        } catch {
            setServerStatus("Server unavailable.", true);
            return;
        }
    }

    await loadHistory();
    await loadLeaderboard();
});

$("rankingSize").addEventListener("change", loadLeaderboard);
$("rankingDifficulty").addEventListener("change", loadLeaderboard);

$("board").addEventListener("keydown", event => {
    if (!running || busy || previewing) {
        return;
    }

    const directions = {
        ArrowUp: size,
        ArrowDown: -size,
        ArrowLeft: 1,
        ArrowRight: -1
    };

    if (!(event.key in directions)) {
        return;
    }

    event.preventDefault();

    const blank = board.indexOf(0);
    const next = blank + directions[event.key];

    if (getNeighbors(blank, size).includes(next)) {
        moveTile(next, true);
    }
});

$("board").addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") {
        return;
    }

    const tile = event.target.closest(".tile");

    if (!tile || tile.disabled) {
        return;
    }

    pointerStart = {
        index: Number(tile.dataset.index),
        x: event.clientX,
        y: event.clientY
    };
});

$("board").addEventListener("pointerup", event => {
    if (!pointerStart) {
        return;
    }

    const start = pointerStart;

    pointerStart = null;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
        return;
    }

    suppressClickUntil = performance.now() + 400;

    const blank = board.indexOf(0);

    if (!getNeighbors(blank, size).includes(start.index)) {
        return;
    }

    const delta = blank - start.index;

    const correctDirection =
        Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 && delta === 1) ||
              (dx < 0 && delta === -1)
            : (dy > 0 && delta === size) ||
              (dy < 0 && delta === -size);

    if (correctDirection) {
        moveTile(start.index);
    }
});

$("board").addEventListener("pointercancel", () => {
    pointerStart = null;
});

initialize();