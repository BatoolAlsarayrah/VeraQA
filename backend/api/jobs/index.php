<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "This request method is not allowed.",
        405
    );
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    $sql = "SELECT *
            FROM jobs
            WHERE project_id = ?";

    if (($_GET["active"] ?? "") === "true") {

        $sql .= " AND status IN ('queued', 'running')";
    }

    $sql .= " ORDER BY started_at DESC, id DESC";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([$projectId]);

    $jobs = $stmt->fetchAll();

    $items = [];

    foreach ($jobs as $job) {
        $items[] = format_job($job);
    }

    json_response(["items" => $items]);

} catch (Throwable $e) {

    error_log("Jobs list error: " . $e->getMessage());

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}