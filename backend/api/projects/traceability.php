<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/traceability-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "trace");

    // Retrieve approved requirements.
    $requirementRows = workspace_rows(
        $pdo,
        "SELECT
            id,
            public_id,
            title,
            description
         FROM specifications
         WHERE project_id = ?
           AND status = 'approved'
         ORDER BY public_id ASC",
        [$projectId]
    );

    // Retrieve project scenarios.
    $scenarioRows = workspace_rows(
        $pdo,
        "SELECT
            id,
            requirement_id,
            public_id,
            title,
            status
         FROM scenarios
         WHERE project_id = ?
         ORDER BY public_id ASC",
        [$projectId]
    );

    // Retrieve project test cases.
    $testCaseRows = workspace_rows(
        $pdo,
        "SELECT
            id,
            scenario_id,
            public_id,
            title,
            status
         FROM test_cases
         WHERE project_id = ?
         ORDER BY public_id ASC",
        [$projectId]
    );

    $gaps = [
        "failedOrBlocked" => [],
        "scenariosWithoutTests" => [],
        "notRun" => [],
        "pendingRequirements" => workspace_count(
            $pdo,
            "SELECT COUNT(*)
             FROM specifications
             WHERE project_id = ?
               AND status = 'pending-review'",
            [$projectId]
        )
    ];

    // Group test cases by their parent scenario.
    $testsByScenario = [];

    foreach ($testCaseRows as $testCase) {
        $execution = traceability_last_execution(
            $pdo,
            $projectId,
            $testCase["id"]
        );

        $defects = traceability_test_defects(
            $pdo,
            $projectId,
            $testCase["id"]
        );

        $test = [
            "id" => $testCase["public_id"],
            "title" => $testCase["title"],
            "status" => $testCase["status"],
            "lastResult" => $execution["lastResult"],
            "lastRun" => $execution["lastRun"],
            "defects" => $defects
        ];

        $testsByScenario[
            $testCase["scenario_id"]
        ][] = $test;

        // Coverage gaps only count approved tests.
        if ($testCase["status"] !== "approved") {
            continue;
        }

        if (in_array(
            $execution["lastResult"],
            ["failed", "blocked"],
            true
        )) {
            $gaps["failedOrBlocked"][] = [
                "id" => $testCase["public_id"],
                "title" => $testCase["title"],
                "result" => $execution["lastResult"],
                "blockedBy" => $execution["blockedBy"]
            ];
        }

        if ($execution["lastResult"] === "not-run") {
            $gaps["notRun"][] = [
                "id" => $testCase["public_id"],
                "title" => $testCase["title"]
            ];
        }
    }

    // Group scenarios by their parent requirement.
    $scenariosByRequirement = [];

    foreach ($scenarioRows as $scenario) {
        $tests = $testsByScenario[
            $scenario["id"]
        ] ?? [];

        $scenariosByRequirement[
            $scenario["requirement_id"]
        ][] = [
            "id" => $scenario["public_id"],
            "title" => $scenario["title"],
            "status" => $scenario["status"],
            "testCases" => $tests
        ];

        // Approved scenarios with no test cases.
        if (
            $scenario["status"] === "approved" &&
            empty($tests)
        ) {
            $gaps["scenariosWithoutTests"][] = [
                "id" => $scenario["public_id"],
                "title" => $scenario["title"]
            ];
        }
    }

    // Build the final requirement hierarchy.
    $requirements = [];

    foreach ($requirementRows as $requirement) {
        $requirements[] = [
            "id" => $requirement["public_id"],
            "title" => $requirement["title"],
            "text" => $requirement["description"],
            "scenarios" => $scenariosByRequirement[
                $requirement["id"]
            ] ?? []
        ];
    }

    json_response([
        "requirements" => $requirements,
        "gaps" => $gaps
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve project traceability.",
        500
    );
}