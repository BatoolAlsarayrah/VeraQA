<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/workspace-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    $userId = $_SESSION["user_id"];
    $capabilities = $member["capabilities"];

    $hasWorkspace = in_array(
        "workspace",
        $capabilities,
        true
    );

    // Use the same calculation as My Work.
    $groups = workspace_my_work(
        $pdo,
        $projectId,
        $userId,
        $capabilities
    );

    $myWork = 0;

    foreach ($groups as $group) {
        $myWork += count($group["items"]);
    }

    // Requirements pending review.
    $pendingReview = 0;

    if ($hasWorkspace) {
        $reviewSql = "SELECT COUNT(*)
             FROM specifications
             WHERE project_id = ?
               AND status = 'pending-review'";
        $reviewParams = [$projectId];
        if (!in_array("manage", $capabilities, true)) {
            $reviewSql .= " AND assignee_id = ?";
            $reviewParams[] = $userId;
        }
        $pendingReview = workspace_count(
            $pdo,
            $reviewSql,
            $reviewParams
        );
    }

    // Open defects.
    $sql = "
        SELECT COUNT(*)
        FROM defects
        WHERE project_id = ?
          AND status NOT IN ('closed', 'invalid')
    ";

    $params = [$projectId];

    // Developers only count their assigned defects.
    if (!$hasWorkspace) {
        $sql .= " AND assignee_id = ?";
        $params[] = $userId;
    }

    $openDefects = workspace_count(
        $pdo,
        $sql,
        $params
    );

    json_response([
        "myWork" => $myWork,
        "pendingReview" => $pendingReview,
        "openDefects" => $openDefects
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve project counts.",
        500
    );
}
