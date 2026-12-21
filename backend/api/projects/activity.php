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

    require_capability($member, "manage");

    $person = $_GET["person"] ?? null;
    $type = $_GET["type"] ?? null;
    $limit = $_GET["limit"] ?? "50";
    $cursor = $_GET["cursor"] ?? null;

    $allowedTypes = [
        "srs",
        "requirements",
        "scenarios",
        "test-cases",
        "runs",
        "defects",
        "invalid",
        "blocked"
    ];

    // Validate person filter.
    if ($person !== null && (
        !is_string($person) ||
        ($person !== "ai" && !ctype_digit($person))
    )) {
        api_error(
            "validation",
            "Invalid person filter.",
            422,
            ["person" => "Invalid person ID."]
        );
    }

    // Validate activity type.
    if ($type !== null && !in_array($type, $allowedTypes, true)) {
        api_error(
            "validation",
            "Invalid activity type.",
            422,
            ["type" => "Invalid activity type."]
        );
    }

    // Validate page size.
    if (
        !is_string($limit) ||
        !ctype_digit($limit) ||
        (int) $limit < 1 ||
        (int) $limit > 100
    ) {
        api_error(
            "validation",
            "Invalid activity limit.",
            422,
            ["limit" => "Choose a limit between 1 and 100."]
        );
    }

    $limit = (int) $limit;
    $cursorRow = null;

    // Validate and resolve the cursor.
    if ($cursor !== null) {

        if (
            !is_string($cursor) ||
            !preg_match('/^act-([1-9][0-9]*)$/D', $cursor, $matches)
        ) {
            api_error(
                "validation",
                "Invalid activity cursor.",
                422,
                ["cursor" => "Invalid activity cursor."]
            );
        }

        $stmt = $pdo->prepare("
            SELECT id, created_at
            FROM activity_logs
            WHERE project_id = ?
            AND id = ?
        ");

        $stmt->execute([$projectId, $matches[1]]);

        $cursorRow = $stmt->fetch();

        if (!$cursorRow) {
            api_error(
                "validation",
                "Invalid activity cursor.",
                422,
                ["cursor" => "Invalid activity cursor."]
            );
        }
    }

    // Retrieve one extra entry to detect another page.
    $items = workspace_activity(
        $pdo,
        $projectId,
        $person,
        $type,
        $limit + 1,
        $cursorRow
    );

    $nextCursor = null;

    if (count($items) > $limit) {
        array_pop($items);

        $nextCursor = $items[count($items) - 1]["id"];
    }

    json_response([
        "items" => $items,
        "nextCursor" => $nextCursor
    ], 200);

} catch (Throwable $e) {

    error_log("Activity error: " . $e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve activity.",
        500
    );
}