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

    $requirementRows = workspace_rows(
        $pdo,
        "SELECT
            s.id,
            s.public_id,
            s.title,
            s.description,
            s.status,
            s.priority,
            s.category,
            s.source_section,
            s.source_page,
            sd.name AS source_file
         FROM specifications s
         LEFT JOIN srs_documents sd
            ON sd.id = s.srs_document_id
            AND sd.project_id = s.project_id
         WHERE s.project_id = ?
           AND s.status = 'approved'
         ORDER BY s.public_id ASC",
        [$projectId]
    );

    $scenarioRows = workspace_rows(
        $pdo,
        "SELECT
            id,
            requirement_id,
            public_id,
            title,
            status,
            type,
            priority
         FROM scenarios
         WHERE project_id = ?
         ORDER BY public_id ASC",
        [$projectId]
    );

    $testCaseRows = workspace_rows(
        $pdo,
        "SELECT
            id,
            scenario_id,
            public_id,
            title,
            status,
            type,
            priority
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
        $blockedBy = $execution["blockedBy"];
        if ($blockedBy !== null) {
            foreach ($defects as $defect) {
                if ($defect["id"] === $blockedBy["id"]) {
                    $blockedBy = $defect;
                    break;
                }
            }
            if (!array_key_exists("severity", $blockedBy)) {
                $blockedBy["severity"] = null;
                $blockedBy["priority"] = null;
                $blockedBy["assignee"] = null;
            }
        }

        $test = [
            "id" => $testCase["public_id"],
            "title" => $testCase["title"],
            "status" => $testCase["status"],
            "type" => $testCase["type"],
            "priority" => $testCase["priority"],
            "lastResult" => $execution["lastResult"],
            "lastRun" => $execution["lastRun"],
            "blockedBy" => $blockedBy,
            "defects" => $defects
        ];
        $testsByScenario[$testCase["scenario_id"]][] = $test;

        if ($testCase["status"] !== "approved") {
            continue;
        }
        if (in_array($execution["lastResult"], ["failed", "blocked"], true)) {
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

    $scenariosByRequirement = [];
    foreach ($scenarioRows as $scenario) {
        $tests = $testsByScenario[$scenario["id"]] ?? [];
        $scenariosByRequirement[$scenario["requirement_id"]][] = [
            "id" => $scenario["public_id"],
            "title" => $scenario["title"],
            "status" => $scenario["status"],
            "type" => $scenario["type"],
            "priority" => $scenario["priority"],
            "testCases" => $tests
        ];
        if ($scenario["status"] === "approved" && empty($tests)) {
            $gaps["scenariosWithoutTests"][] = [
                "id" => $scenario["public_id"],
                "title" => $scenario["title"]
            ];
        }
    }

    $requirements = [];
    foreach ($requirementRows as $requirement) {
        $requirements[] = [
            "id" => $requirement["public_id"],
            "title" => $requirement["title"],
            "text" => $requirement["description"],
            "status" => $requirement["status"],
            "priority" => $requirement["priority"],
            "category" => $requirement["category"],
            "source" => [
                "file" => $requirement["source_file"],
                "section" => $requirement["source_section"],
                "page" => $requirement["source_page"] === null
                    ? null
                    : (int) $requirement["source_page"]
            ],
            "scenarios" => $scenariosByRequirement[$requirement["id"]] ?? []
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
