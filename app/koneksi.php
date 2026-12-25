<?php
$host = getenv('DB_HOST') ?: '127.0.0.1';
$user = getenv('DB_USERNAME') ?: 'fermentify';
$password = getenv('DB_PASSWORD') ?: 'fermentify_pass';
$database = getenv('DB_DATABASE') ?: 'fermentify';
$port = (int) (getenv('DB_PORT') ?: 3306);

$koneksi = mysqli_connect($host, $user, $password, $database, $port);

if (!$koneksi) {
    die('Database connection failed: ' . htmlspecialchars(mysqli_connect_error(), ENT_QUOTES, 'UTF-8'));
}

mysqli_set_charset($koneksi, 'utf8mb4');
