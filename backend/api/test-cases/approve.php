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

    review_test_case(
        $pdo,
        $projectId,
        $testCaseId,
        "approved"
    );

    // Return the full updated test case.

    $returnTestCaseDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Test case approval error: " . $e->getMessage());

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}