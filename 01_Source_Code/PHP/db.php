<?php

function database(): PDO
{
    $host = getenv('PUZZLE_DB_HOST');
    $port = getenv('PUZZLE_DB_PORT') ?: '3306';
    $name = getenv('PUZZLE_DB_NAME');
    $user = getenv('PUZZLE_DB_USER');
    $pass = getenv('PUZZLE_DB_PASS');

    if (!$host || !$name || !$user || $pass === false) {
        throw new RuntimeException('Database configuration unavailable.');
    }

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";

    return new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false
    ]);
}