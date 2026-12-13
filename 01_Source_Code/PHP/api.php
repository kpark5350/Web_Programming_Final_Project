<?php

ini_set('display_errors', '0');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax'
]);

session_start();

require_once __DIR__ . '/db.php';

function respond(array $data, int $status = 200): void
{
    http_response_code($status);

    echo json_encode(
        $data,
        JSON_INVALID_UTF8_SUBSTITUTE
    );

    exit;
}

function fail(string $message, int $status = 400): void
{
    respond([
        'ok' => false,
        'message' => $message
    ], $status);
}

function token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrf'];
}

function currentPlayer(): ?array
{
    if (empty($_SESSION['player'])) {
        return null;
    }

    return $_SESSION['player'];
}

function requirePlayer(): array
{
    $player = currentPlayer();

    if ($player === null) {
        fail('Please sign in first.', 401);
    }

    return $player;
}

function requirePost(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('POST request required.', 405);
    }

    $received = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (!hash_equals(token(), $received)) {
        fail('Invalid security token.', 403);
    }

    $raw = file_get_contents('php://input', false, null, 0, 262145);

    if ($raw === false || strlen($raw) > 262144) {
        fail('Request is too large.', 413);
    }

    $data = json_decode($raw, true);

    if (!is_array($data)) {
        fail('Invalid JSON request.');
    }

    return $data;
}

function integerValue($value, int $min, int $max): int
{
    if (!is_int($value) || $value < $min || $value > $max) {
        fail('Invalid numeric value.');
    }

    return $value;
}

function validVariant($value): string
{
    if (!in_array($value, ['snowfall', 'aurora', 'gift-glow'], true)) {
        fail('Invalid puzzle theme.');
    }

    return $value;
}

function validDifficulty($value): string
{
    if (!in_array($value, ['easy', 'normal', 'hard'], true)) {
        fail('Invalid difficulty.');
    }

    return $value;
}

function solved(array $board): bool
{
    $count = count($board);

    foreach ($board as $index => $value) {
        if ($value !== ($index + 1) % $count) {
            return false;
        }
    }

    return true;
}

function validBoard($board, int $size): array
{
    $count = $size * $size;

    if (!is_array($board) || count($board) !== $count) {
        fail('Invalid puzzle board.');
    }

    $board = array_values($board);

    foreach ($board as $value) {
        integerValue($value, 0, $count - 1);
    }

    $sorted = $board;

    sort($sorted);

    if ($sorted !== range(0, $count - 1)) {
        fail('Puzzle contains duplicate or missing tiles.');
    }

    if (solved($board)) {
        fail('Starting board cannot already be solved.');
    }

    $inversions = 0;

    for ($i = 0; $i < $count; $i++) {
        for ($j = $i + 1; $j < $count; $j++) {
            if (
                $board[$i] !== 0 &&
                $board[$j] !== 0 &&
                $board[$i] > $board[$j]
            ) {
                $inversions++;
            }
        }
    }

    if ($size % 2 === 1) {
        $solvable = $inversions % 2 === 0;
    } else {
        $blank = array_search(0, $board, true);
        $rowFromBottom = $size - intdiv($blank, $size);

        $solvable = ($inversions + $rowFromBottom) % 2 === 1;
    }

    if (!$solvable) {
        fail('Puzzle board is not solvable.');
    }

    return $board;
}

function validateMoves(array $board, array $moves, int $size): bool
{
    $blank = array_search(0, $board, true);

    foreach ($moves as $index) {
        if (
            !is_int($index) ||
            $index < 0 ||
            $index >= count($board)
        ) {
            return false;
        }

        $rowDistance = abs(
            intdiv($index, $size) -
            intdiv($blank, $size)
        );

        $columnDistance = abs(
            $index % $size -
            $blank % $size
        );

        if ($rowDistance + $columnDistance !== 1) {
            return false;
        }

        $board[$blank] = $board[$index];
        $board[$index] = 0;

        $blank = $index;
    }

    return solved($board);
}

function normalizeGame(array $game): array
{
    foreach ([
        'id',
        'board_size',
        'moves',
        'seconds',
        'hints_used',
        'previews_used'
    ] as $field) {
        if (isset($game[$field])) {
            $game[$field] = (int) $game[$field];
        }
    }

    if (!empty($game['completed_at'])) {
        $date = new DateTimeImmutable(
            $game['completed_at'],
            new DateTimeZone('UTC')
        );

        $game['completed_at'] = $date->format(DATE_ATOM);
    }

    $game['storage'] = 'Server';

    return $game;
}

$action = $_GET['action'] ?? 'session';

try {
    if ($action === 'session') {
        respond([
            'ok' => true,
            'player' => currentPlayer(),
            'csrf' => token()
        ]);
    }

    $pdo = database();

    if ($action === 'register' || $action === 'login') {
        $data = requirePost();

        $name = $data['name'] ?? '';
        $password = $data['password'] ?? '';

        if (
            !is_string($name) ||
            !preg_match('/^[A-Za-z0-9_ -]{3,30}$/', $name)
        ) {
            fail('Player name must contain 3 to 30 valid characters.');
        }

        $name = trim($name);

        if (
            strlen($name) < 3 ||
            !is_string($password) ||
            strlen($password) < 8 ||
            strlen($password) > 72 ||
            strpos($password, "\0") !== false
        ) {
            fail('Invalid player name or password.');
        }

        if ($action === 'register') {
            $hash = password_hash(
                $password,
                PASSWORD_DEFAULT
            );

            $statement = $pdo->prepare(
                'INSERT INTO sw_users (name, password_hash)
                 VALUES (?, ?)'
            );

            try {
                $statement->execute([$name, $hash]);
            } catch (PDOException $error) {
                if ($error->getCode() === '23000') {
                    fail('That player name is already registered.', 409);
                }

                throw $error;
            }

            $id = (int) $pdo->lastInsertId();
        } else {
            $statement = $pdo->prepare(
                'SELECT id, name, password_hash
                 FROM sw_users
                 WHERE name = ?'
            );

            $statement->execute([$name]);

            $user = $statement->fetch();

            if (
                !$user ||
                !password_verify($password, $user['password_hash'])
            ) {
                fail('Incorrect player name or password.', 401);
            }

            $id = (int) $user['id'];
            $name = $user['name'];
        }

        session_regenerate_id(true);

        $_SESSION['player'] = [
            'id' => $id,
            'name' => $name
        ];

        $_SESSION['csrf'] = bin2hex(random_bytes(32));

        respond([
            'ok' => true,
            'player' => currentPlayer(),
            'csrf' => token()
        ]);
    }

    if ($action === 'logout') {
        requirePost();

        unset($_SESSION['player']);

        session_regenerate_id(true);

        $_SESSION['csrf'] = bin2hex(random_bytes(32));

        respond([
            'ok' => true,
            'csrf' => token()
        ]);
    }

    if ($action === 'start') {
        $player = requirePlayer();
        $data = requirePost();

        $variant = validVariant($data['variant'] ?? null);

        $size = integerValue(
            $data['board_size'] ?? null,
            3,
            5
        );

        $difficulty = validDifficulty(
            $data['difficulty'] ?? null
        );

        $board = validBoard(
            $data['board'] ?? null,
            $size
        );

        $statement = $pdo->prepare(
            'INSERT INTO sw_games
             (user_id, variant, board_size, difficulty, initial_board, status, started_at)
             VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())'
        );

        $statement->execute([
            $player['id'],
            $variant,
            $size,
            $difficulty,
            json_encode($board),
            'active'
        ]);

        respond([
            'ok' => true,
            'game_id' => (int) $pdo->lastInsertId()
        ], 201);
    }

    if ($action === 'abandon') {
        $player = requirePlayer();
        $data = requirePost();

        $id = integerValue(
            $data['game_id'] ?? null,
            1,
            PHP_INT_MAX
        );

        $statement = $pdo->prepare(
            'UPDATE sw_games
             SET status = ?
             WHERE id = ?
             AND user_id = ?
             AND status = ?'
        );

        $statement->execute([
            'abandoned',
            $id,
            $player['id'],
            'active'
        ]);

        respond([
            'ok' => true
        ]);
    }

    if ($action === 'save') {
        $player = requirePlayer();
        $data = requirePost();

        $id = integerValue(
            $data['game_id'] ?? null,
            1,
            PHP_INT_MAX
        );

        $seconds = integerValue(
            $data['seconds'] ?? null,
            1,
            86400
        );

        $hints = integerValue(
            $data['hints_used'] ?? null,
            0,
            3
        );

        $previews = integerValue(
            $data['previews_used'] ?? null,
            0,
            2
        );

        $moves = $data['moves'] ?? null;

        if (
            !is_array($moves) ||
            count($moves) < 1 ||
            count($moves) > 20000
        ) {
            fail('Invalid move history.');
        }

        $pdo->beginTransaction();

        $statement = $pdo->prepare(
            'SELECT *,
             TIMESTAMPDIFF(SECOND, started_at, UTC_TIMESTAMP()) AS server_elapsed
             FROM sw_games
             WHERE id = ?
             AND user_id = ?
             FOR UPDATE'
        );

        $statement->execute([
            $id,
            $player['id']
        ]);

        $game = $statement->fetch();

        if (!$game) {
            $pdo->rollBack();
            fail('Game not found.', 404);
        }

        if ($game['status'] === 'completed') {
            $pdo->commit();

            respond([
                'ok' => true,
                'game' => normalizeGame($game)
            ]);
        }

        if ($game['status'] !== 'active') {
            $pdo->rollBack();
            fail('This game is no longer active.', 409);
        }

        $board = json_decode(
            $game['initial_board'],
            true
        );

        if (
            !is_array($board) ||
            !validateMoves($board, $moves, (int) $game['board_size'])
        ) {
            $pdo->rollBack();
            fail('The submitted moves do not solve the puzzle.');
        }

        $elapsed = max(1, (int) $game['server_elapsed']);

        if ($seconds > $elapsed + 5 || $seconds < $elapsed - 30) {
            $pdo->rollBack();
            fail('Submitted time could not be verified.');
        }

        $statement = $pdo->prepare(
            'UPDATE sw_games
             SET moves = ?,
                 seconds = ?,
                 hints_used = ?,
                 previews_used = ?,
                 status = ?,
                 completed_at = UTC_TIMESTAMP()
             WHERE id = ?
             AND user_id = ?
             AND status = ?'
        );

        $statement->execute([
            count($moves),
            $elapsed,
            $hints,
            $previews,
            'completed',
            $id,
            $player['id'],
            'active'
        ]);

        $statement = $pdo->prepare(
            'SELECT id, variant, board_size, difficulty,
                    moves, seconds, hints_used, previews_used, completed_at
             FROM sw_games
             WHERE id = ?
             AND user_id = ?'
        );

        $statement->execute([
            $id,
            $player['id']
        ]);

        $saved = $statement->fetch();

        $pdo->commit();

        respond([
            'ok' => true,
            'game' => normalizeGame($saved)
        ]);
    }

    if ($action === 'history') {
        $player = requirePlayer();

        $statement = $pdo->prepare(
            'SELECT id, variant, board_size, difficulty,
                    moves, seconds, hints_used, previews_used, completed_at
             FROM sw_games
             WHERE user_id = ?
             AND status = ?
             ORDER BY completed_at DESC, id DESC'
        );

        $statement->execute([
            $player['id'],
            'completed'
        ]);

        $games = array_map(
            'normalizeGame',
            $statement->fetchAll()
        );

        respond([
            'ok' => true,
            'games' => $games
        ]);
    }

    if ($action === 'leaderboard') {
        $data = requirePost();

        $size = integerValue(
            $data['board_size'] ?? null,
            3,
            5
        );

        $difficulty = validDifficulty(
            $data['difficulty'] ?? null
        );

        $statement = $pdo->prepare(
            'SELECT u.name AS player_name,
                    g.variant,
                    g.moves,
                    g.seconds
             FROM sw_games g
             INNER JOIN sw_users u
             ON g.user_id = u.id
             WHERE g.status = ?
             AND g.board_size = ?
             AND g.difficulty = ?
             ORDER BY g.seconds ASC, g.moves ASC, g.id ASC
             LIMIT 20'
        );

        $statement->execute([
            'completed',
            $size,
            $difficulty
        ]);

        respond([
            'ok' => true,
            'games' => $statement->fetchAll()
        ]);
    }

    fail('Unknown API action.', 404);

} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Santa Workshop API: ' . $error->getMessage());

    fail('The server is temporarily unavailable.', 503);
}