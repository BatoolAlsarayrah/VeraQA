<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/workspace-helpers.php";
require_once __DIR__ . "/traceability-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    $userId = (string) $_SESSION["user_id"];

    $filters = [];

    foreach (["q", "type", "priority", "status", "assignee"] as $key) {
        $value = $_GET[$key] ?? null;

        if ($value !== null && !is_string($value)) {
            api_error(
                "validation_error",
                "Invalid search filter.",
                422,
                [$key => "Expected a string."]
            );
        }

        $filters[$key] = $value === null
            ? null
            : trim($value);

        if ($filters[$key] === "") {
            $filters[$key] = null;
        }
    }

    $q = $filters["q"];
    $type = $filters["type"];
    $priority = $filters["priority"];
    $status = $filters["status"];
    $assignee = $filters["assignee"];

    $tables = [
        "requirement" => "specifications",
        "scenario" => "scenarios",
        "test-case" => "test_cases",
        "defect" => "defects"
    ];

    if ($type !== null && !isset($tables[$type])) {
        api_error(
            "validation_error",
            "Invalid item type.",
            422,
            ["type" => "Invalid item type."]
        );
    }

    if ($priority !== null && !in_array(
        $priority,
        ["critical", "high", "medium", "low"],
        true
    )) {
        api_error(
            "validation_error",
            "Invalid priority.",
            422,
            ["priority" => "Invalid priority."]
        );
    }

    $allowedStatuses = [
        "pending-review",
        "approved",
        "rejected",
        "not-run",
        "passed",
        "failed",
        "blocked",
        "open",
        "in-progress",
        "fixed",
        "retest",
        "closed",
        "reopened",
        "invalid"
    ];

    if ($status !== null && !in_array(
        $status,
        $allowedStatuses,
        true
    )) {
        api_error(
            "validation_error",
            "Invalid status.",
            422,
            ["status" => "Invalid status."]
        );
    }

    if ($assignee === "me") {
        $assignee = $userId;
    }

    if ($assignee !== null && !ctype_digit($assignee)) {
        api_error(
            "validation_error",
            "Invalid assignee.",
            422,
            ["assignee" => "Invalid person ID."]
        );
    }

    $developerOnly =
        in_array("fix", $member["capabilities"], true) &&
        !in_array("workspace", $member["capabilities"], true);

    $items = [];

    foreach ($tables as $itemType => $table) {

        if ($type !== null && $type !== $itemType) {
            continue;
        }

        if ($developerOnly && $itemType !== "defect") {
            continue;
        }

        $priorityColumn = $itemType === "defect"
            ? "severity"
            : "priority";

        $sql = "SELECT
                    i.id,
                    i.public_id,
                    i.title,
                    i.status,
                    i.$priorityColumn AS priority,
                    i.assignee_id,
                    u.first_name,
                    u.last_name
                FROM $table i
                LEFT JOIN users u
                    ON u.id = i.assignee_id
                WHERE i.project_id = ?";

        $params = [$projectId];

        // Developers cannot access other people's defects.
        if ($developerOnly) {
            $sql .= " AND i.assignee_id = ?";
            $params[] = $userId;
        }

        if ($assignee !== null) {
            $sql .= " AND i.assignee_id = ?";
            $params[] = $assignee;
        }

        if ($priority !== null) {
            $sql .= " AND i.$priorityColumn = ?";
            $params[] = $priority;
        }

        if ($q !== null) {
            // Treat wildcard characters as literal text.
            $escaped = str_replace(
                ["!", "%", "_"],
                ["!!", "!%", "!_"],
                $q
            );

            $pattern = "%" . $escaped . "%";

            $sql .= " AND (
                i.public_id LIKE ? ESCAPE '!'
                OR i.title LIKE ? ESCAPE '!'";

            $params[] = $pattern;
            $params[] = $pattern;

            if ($itemType === "requirement") {
                $sql .= " OR i.description LIKE ? ESCAPE '!'";
                $params[] = $pattern;
            }

            $sql .= ")";
        }

        $sql .= " ORDER BY i.public_id ASC";

        $rows = workspace_rows($pdo, $sql, $params);

        foreach ($rows as $row) {

            // Normalize legacy requirement statuses.
            $itemStatus = match ($row["status"]) {
                "pending" => "pending-review",
                "declined" => "rejected",
                default => $row["status"]
            };

            // Approved test cases display their last execution result.
            if (
                $itemType === "test-case" &&
                $itemStatus === "approved"
            ) {
                $execution = traceability_last_execution(
                    $pdo,
                    $projectId,
                    $row["id"]
                );

                $itemStatus = $execution["lastResult"];
            }

            if ($status !== null && $status !== $itemStatus) {
                continue;
            }

            $person = null;

            if ($row["assignee_id"] !== null) {
                $person = [
                    "id" => (string) $row["assignee_id"],
                    "name" => trim(
                        $row["first_name"] . " " .
                        $row["last_name"]
                    )
                ];
            }

            $items[] = [
                "item" => workspace_item(
                    $itemType,
                    $row["public_id"],
                    $row["title"]
                ),
                "status" => $itemStatus,
                "priority" => $row["priority"],
                "assignee" => $person
            ];
        }
    }

    json_response(["items" => $items], 200);

} catch (Throwable $e) {
    error_log("Search error: " . $e->getMessage());

    api_error(
        "server_error",
        "Unable to search project.",
        500
    );
}