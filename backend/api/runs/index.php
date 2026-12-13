<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    $stmt = $pdo->prepare(
        run_summary_sql() . "
            WHERE r.project_id = ?
            ORDER BY r.started_at DESC, r.id DESC
        "
    );

    $stmt->execute([$projectId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {

        $items[] = run_summary($row);
    }

    json_response([
        "items" => $items
    ]);

} catch (Throwable $e) {

    error_log(
        "List test runs error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}