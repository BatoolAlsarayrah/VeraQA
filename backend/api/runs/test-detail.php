<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $runNumber */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

try {

    $member = require_project_member(
        $pdo,
        $projectId
    );

    require_capability($member, "test");

    $test = run_test_detail(
        $pdo,
        $projectId,
        $runNumber,
        $testCaseId
    );

    if ($test === null) {

        api_error(
            "not_found",
            "Test case not found in this run.",
            404
        );
    }

    json_response($test);

} catch (Throwable $e) {

    error_log(
        "Run test detail error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}