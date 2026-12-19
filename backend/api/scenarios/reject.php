<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/review.php";

/** @var string $projectId */
/** @var string $scenarioId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $reason = $data["reason"] ?? null;

    if (
        !is_string($reason) ||
        trim($reason) === "" ||
        strlen(trim($reason)) > 65535
    ) {
        api_error(
            "validation",
            "A rejection reason is required.",
            422,
            ["reason" => "Enter a valid rejection reason."]
        );
    }

    $reason = trim($reason);

    review_scenario(
        $pdo,
        $projectId,
        $scenarioId,
        "rejected",
        $reason
    );

    $returnScenarioDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Scenario rejection error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}