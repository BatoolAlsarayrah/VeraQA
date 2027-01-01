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

    // Read optional filters.

    $status = $_GET["status"] ?? null;
    $result = $_GET["result"] ?? null;
    $scenario = $_GET["scenario"] ?? null;
    $search = $_GET["search"] ?? null;
    $unassigned = $_GET["unassigned"] ?? null;

    // Validate review status.

    if (
        $status !== null &&
        !in_array(
            $status,
            ["pending-review", "approved", "rejected"],
            true
        )
    ) {
        api_error(
            "validation",
            "Invalid test case status.",
            422,
            ["status" => "Select a valid status."]
        );
    }

    // Validate execution result.

    if (
        $result !== null &&
        !in_array(
            $result,
            ["not-run", "passed", "failed", "blocked"],
            true
        )
    ) {
        api_error(
            "validation",
            "Invalid test case result.",
            422,
            ["result" => "Select a valid result."]
        );
    }

    if ($scenario !== null && !is_string($scenario)) {
        api_error("validation", "Invalid scenario filter.", 422);
    }

    if ($search !== null && !is_string($search)) {
        api_error("validation", "Invalid search filter.", 422);
    }

    // Find the current active run.

    $currentRunId = test_case_current_run($pdo, $projectId);

    // Build the query.

    $sql = test_case_summary_sql();

    $sql .= " WHERE tc.project_id = ?";

    $params = [
        $currentRunId,
        $projectId
    ];

    if ($unassigned !== null) {
        if ($unassigned !== "true") {
            api_error("validation", "Invalid unassigned filter.", 422);
        }

        $sql .= " AND tc.assignee_id IS NULL";
    }

    // Filter by review status.

    if ($status !== null) {

        $sql .= " AND tc.status = ?";

        $params[] = $status;
    }

    // Filter by parent scenario.

    if ($scenario !== null && $scenario !== "") {

        $sql .= " AND s.public_id = ?";

        $params[] = $scenario;
    }

    // Search by public ID or title.

    if ($search !== null && trim($search) !== "") {

        $search = "%" . mb_strtolower(trim($search)) . "%";

        $sql .= "
            AND (
                LOWER(tc.public_id) LIKE ?
                OR LOWER(tc.title) LIKE ?
            )
        ";

        $params[] = $search;
        $params[] = $search;
    }

    $sql .= " ORDER BY tc.public_id ASC, tc.id ASC";

    $stmt = $pdo->prepare($sql);

    $stmt->execute($params);

    $rows = $stmt->fetchAll();

    $items = [];

    foreach ($rows as $row) {

        // Filter using the most recently recorded result.

        if (
            $result !== null &&
            $row["last_result"] !== $result
        ) {
            continue;
        }

        $items[] = test_case_summary($row);
    }

    json_response([
        "items" => $items
    ]);

} catch (Throwable $e) {

    error_log("Test case listing error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}
