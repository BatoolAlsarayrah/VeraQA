<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/review.php";

/** @var string $projectId */
/** @var string $testCaseId */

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

    // Validate the rejection reason.

    if (
        !is_string($reason) ||
        trim($reason) === "" ||
        strlen(trim($reason)) > 65535
    ) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "reason" => "A valid rejection reason is required."
            ]
        );
    }

    $reason = trim($reason);

    review_test_case(
        $pdo,
        $projectId,
        $testCaseId,
        "rejected",
        $reason
    );

    // Return the full updated test case.

    $returnTestCaseDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Test case rejection error: " . $e->getMessage());

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}