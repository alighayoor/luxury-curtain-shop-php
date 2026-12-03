<?php
declare(strict_types=1);
$config = require dirname(__DIR__) . '/config/config.php';
try {
    $pdo = new PDO(sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_name']), $config['db_user'], $config['db_password']);
    $pdo->query('SELECT 1');
    echo "database: ok\n";
} catch (Throwable $error) {
    fwrite(STDERR, 'database: failed — ' . $error->getMessage() . PHP_EOL);
    exit(1);
}
