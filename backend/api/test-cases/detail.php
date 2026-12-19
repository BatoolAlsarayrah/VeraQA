<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $testCaseId */

if (
    $_SERVER["REQUEST_METHOD"] !== "GET" &&
    empty($returnTestCaseDetail)
) {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    // Find the current active run.

    $currentRunId = test_case_current_run(
        $pdo,
        $projectId
    );

    // Retrieve the test case.

    $sql = test_case_summary_sql();

    $sql .= "
        WHERE tc.project_id = ?
        AND tc.public_id = ?
        LIMIT 1
    ";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        $currentRunId,
        $projectId,
        $testCaseId
    ]);

    $row = $stmt->fetch();

    if (!$row) {
        api_error(
            "not_found",
            "Test case not found.",
            404
        );
    }

    // Start with the existing summary fields.

    $testCase = test_case_summary($row);

    // Add the parent requirement.

    $testCase["requirement"] = [
        "id" => $row["requirement_public_id"],
        "title" => $row["requirement_title"]
    ];

    // Add test case details.

    $testCase["precondition"] = $row["precondition"];

    $testCase["testData"] = json_decode(
        $row["test_data"] ?? "[]",
        true
    ) ?? [];

    $testCase["steps"] = json_decode(
        $row["steps"] ?? "[]",
        true
    ) ?? [];

    // Add run history.

    $testCase["runs"] = test_case_runs(
        $pdo,
        $projectId,
        $row["id"]
    );

    // Add linked defects.

    $testCase["defects"] = test_case_defects(
        $pdo,
        $projectId,
        $row["id"]
    );

    // Add review information.

    $testCase["rejectionReason"] = $row["rejection_reason"];

    $testCase["history"] = test_case_history(
        $pdo,
        $projectId,
        $row["id"]
    );

    json_response($testCase);

} catch (Throwable $e) {

    error_log("Test case detail error: " . $e->getMessage());

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}