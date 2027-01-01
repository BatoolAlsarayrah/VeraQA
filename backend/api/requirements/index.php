<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "workspace");

    $status = $_GET["status"] ?? null;
    $search = $_GET["search"] ?? null;
    $assignee = $_GET["assignee"] ?? null;
    $unassigned = $_GET["unassigned"] ?? null;

    $sql = requirement_summary_sql();

    $sql .= " WHERE s.project_id = ?";

    $params = [$projectId];

    if ($unassigned !== null) {
        if ($unassigned !== "true") {
            api_error("validation", "Invalid unassigned filter.", 422);
        }

        $sql .= " AND s.assignee_id IS NULL";
    }

    // Filter by review status.
    if ($status !== null) {

        if ($status === "pending-review") {

            $sql .= " AND s.status IN ('pending', 'pending-review')";

        } elseif ($status === "rejected") {

            $sql .= " AND s.status IN ('rejected', 'declined')";

        } elseif ($status === "approved") {

            $sql .= " AND s.status = 'approved'";

        } else {

            api_error("validation", "Invalid requirement status.", 422);
        }
    }

    // Search by requirement ID, title or description.
    if ($search !== null) {

        if (!is_string($search)) {
            api_error("validation", "Invalid search value.", 422);
        }

        $search = "%" . mb_strtolower(trim($search)) . "%";

        $sql .= " AND (
                    LOWER(s.public_id) LIKE ?
                    OR LOWER(s.title) LIKE ?
                    OR LOWER(s.description) LIKE ?
                  )";

        $params[] = $search;
        $params[] = $search;
        $params[] = $search;
    }

    // Filter by assigned user.
    if ($assignee !== null) {

        if ($assignee === "me") {
            $assignee = $_SESSION["user_id"];
        }

        if (!is_scalar($assignee) ||
            !preg_match('/^[1-9][0-9]*$/', (string) $assignee)) {

            api_error("validation", "Invalid assignee.", 422);
        }

        $sql .= " AND s.assignee_id = ?";
        $params[] = $assignee;
    }

    $sql .= " ORDER BY s.public_id ASC, s.id ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $requirements = [];

    foreach ($stmt->fetchAll() as $row) {
        $requirements[] = requirement_summary($row);
    }

    json_response(["items" => $requirements]);

} catch (Throwable $e) {

    error_log("Requirements error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
