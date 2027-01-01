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

    $member = require_project_member(
        $pdo,
        $projectId
    );

    require_capability($member, "workspace");

    $sql = scenario_summary_sql();

    $sql .= " WHERE s.project_id = ?";

    $params = [$projectId];

    if (isset($_GET["unassigned"])) {
        if ($_GET["unassigned"] !== "true") {
            api_error(
                "validation",
                "Invalid unassigned filter.",
                422,
                ["unassigned" => "Use true to list unassigned scenarios."]
            );
        }

        $sql .= " AND s.assignee_id IS NULL";
    }

    // Filter by review status.

    if (isset($_GET["status"])) {

        $status = $_GET["status"];

        if (!in_array(
            $status,
            ["pending-review", "approved", "rejected"],
            true
        )) {

            api_error(
                "validation",
                "Invalid scenario status.",
                422,
                ["status" => "Select a valid status."]
            );
        }

        $sql .= " AND s.status = ?";

        $params[] = $status;
    }

    // Filter by parent requirement.

    if (isset($_GET["requirement"])) {

        $requirement = $_GET["requirement"];

        if (
            !is_string($requirement) ||
            trim($requirement) === ""
        ) {

            api_error(
                "validation",
                "Invalid requirement ID.",
                422,
                ["requirement" => "Enter a valid requirement ID."]
            );
        }

        $sql .= " AND r.public_id = ?";

        $params[] = trim($requirement);
    }

    // Search by scenario ID or title.

    if (isset($_GET["search"])) {

        if (!is_string($_GET["search"])) {

            api_error(
                "validation",
                "Invalid search value.",
                422,
                ["search" => "Enter valid search text."]
            );
        }

        $search = mb_strtolower(
            trim($_GET["search"])
        );

        if ($search !== "") {

            $sql .= " AND (
                LOWER(s.public_id) LIKE ?
                OR LOWER(s.title) LIKE ?
            )";

            $params[] = "%" . $search . "%";
            $params[] = "%" . $search . "%";
        }
    }

    $sql .= " ORDER BY s.public_id ASC, s.id ASC";

    $stmt = $pdo->prepare($sql);

    $stmt->execute($params);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {

        $items[] = scenario_summary(
            $pdo,
            $row
        );
    }

    json_response([
        "items" => $items
    ]);

} catch (Throwable $e) {

    error_log(
        "Scenarios error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}
