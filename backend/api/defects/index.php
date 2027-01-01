<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

try {
    $member = require_project_member($pdo, $projectId);

    $capabilities = $member["capabilities"];
    $userId = $_SESSION["user_id"];

    $sql = defect_summary_sql() . "
        WHERE d.project_id = ?
    ";

    $params = [$projectId];

    $unassigned = $_GET["unassigned"] ?? null;
    if ($unassigned !== null) {
        if ($unassigned !== "true") {
            api_error("validation", "Invalid unassigned filter.", 422);
        }

        // Defects have a reporter as their initial assignee. Hide defects
        // that have already been explicitly assigned through Assign work.
        $sql .= " AND d.assigned_by IS NULL";
    }

    // Developers only see their assigned defects.
    if (
        in_array("fix", $capabilities, true) &&
        !in_array("workspace", $capabilities, true)
    ) {
        $sql .= " AND d.assignee_id = ?";
        $params[] = $userId;
    }

    // Status filter.
    $status = $_GET["status"] ?? null;

    if ($status !== null && $status !== "") {
        $sql .= " AND d.status = ?";
        $params[] = $status;
    }

    // Severity filter.
    $severity = $_GET["severity"] ?? null;

    if ($severity !== null && $severity !== "") {
        $sql .= " AND d.severity = ?";
        $params[] = $severity;
    }

    // Assignee filter.
    $assignee = $_GET["assignee"] ?? null;

    if ($assignee !== null && $assignee !== "") {
        if ($assignee === "me") {
            $assignee = $userId;
        }

        $sql .= " AND d.assignee_id = ?";
        $params[] = $assignee;
    }

    // Search by defect ID or title.
    $search = trim($_GET["search"] ?? "");

    if ($search !== "") {
        $sql .= "
            AND (
                LOWER(d.public_id) LIKE LOWER(?)
                OR LOWER(d.title) LIKE LOWER(?)
            )
        ";

        $params[] = "%" . $search . "%";
        $params[] = "%" . $search . "%";
    }

    $sql .= " ORDER BY d.public_id ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {
        $items[] = defect_summary($row);
    }

    json_response(["items" => $items]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to load defects.",
        500
    );
}
