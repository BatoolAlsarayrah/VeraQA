<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $scenarioId */

if (
    $_SERVER["REQUEST_METHOD"] !== "GET" &&
    !($returnScenarioDetail ?? false)
) {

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

    // Retrieve the scenario.

    $sql = scenario_summary_sql();

    $sql .= " WHERE s.project_id = ?
              AND s.public_id = ?";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        $projectId,
        $scenarioId
    ]);

    $row = $stmt->fetch();

    if (!$row) {

        api_error(
            "not_found",
            "Scenario not found.",
            404
        );
    }

    $internalId = $row["id"];

    $scenario = scenario_summary($pdo, $row, true);

    // Retrieve scenario history.

    $stmt = $pdo->prepare(
        "SELECT
            h.actor_type,
            h.actor_id,
            h.action,
            h.note,
            h.created_at,
            u.first_name,
            u.last_name
         FROM item_history h
         LEFT JOIN users u
            ON u.id = h.actor_id
            AND h.actor_type = 'person'
         WHERE h.project_id = ?
         AND h.item_type = 'scenario'
         AND h.item_id = ?
         ORDER BY h.created_at ASC, h.id ASC"
    );

    $stmt->execute([
        $projectId,
        $internalId
    ]);

    $history = [];

    foreach ($stmt->fetchAll() as $entry) {

        if ($entry["actor_type"] === "ai") {

            $actor = [
                "type" => "ai"
            ];

        } else {

            $actor = [
                "type" => "person",
                "id" => (string) $entry["actor_id"],
                "name" => trim(
                    $entry["first_name"] . " " .
                    $entry["last_name"]
                )
            ];
        }

        $history[] = [
            "at" => scenario_utc_date(
                $entry["created_at"]
            ),
            "actor" => $actor,
            "action" => $entry["action"],
            "note" => $entry["note"]
        ];
    }

    // Add the scenario detail fields.

    $scenario["description"] =
        $row["description"];

    $scenario["precondition"] =
        $row["precondition"];

    $scenario["testData"] =
        json_decode(
            $row["test_data"] ?? "[]",
            true
        ) ?? [];

    $scenario["rejectionReason"] =
        $row["rejection_reason"];

    $scenario["history"] = $history;

    json_response($scenario);

} catch (Throwable $e) {

    error_log(
        "Scenario detail error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}