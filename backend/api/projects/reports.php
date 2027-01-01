<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/reports-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");

    $period = $_GET["period"] ?? "30d";

    if (!in_array(
        $period,
        ["active", "30d", "all"],
        true
    )) {
        api_error(
            "validation",
            "Select a valid reporting period.",
            422,
            [
                "period" => "Use active, 30d or all."
            ]
        );
    }

    $requirements = workspace_review_counts(
        $pdo,
        $projectId,
        "specifications"
    );

    $coverage = reports_coverage(
        $pdo,
        $projectId
    );

    $scenarioCovered = 0;
    $testCaseCovered = 0;

    foreach ($coverage as $row) {

        if ($row["scenarios"] > 0) {
            $scenarioCovered++;
        }

        if ($row["testCases"] > 0) {
            $testCaseCovered++;
        }
    }

    json_response([
        "period" => $period,

        "requirements" => $requirements,

        "scenarioCoverage" => [
            "covered" => $scenarioCovered,
            "total" => $requirements["approved"]
        ],

        "testCaseCoverage" => [
            "covered" => $testCaseCovered,
            "total" => $requirements["approved"]
        ],

        "passRate" => reports_pass_rate(
            $pdo,
            $projectId
        ),

        "openDefects" => reports_open_defects(
            $pdo,
            $projectId
        ),

        "defectBreakdown" => reports_defect_breakdown(
            $pdo,
            $projectId
        ),

        "defectStatuses" => reports_defect_statuses(
            $pdo,
            $projectId
        ),

        "topOpenDefects" => reports_top_open_defects(
            $pdo,
            $projectId
        ),

        "runs" => reports_runs(
            $pdo,
            $projectId,
            $period
        ),

        "coverage" => $coverage,

        "ai" => reports_ai(
            $pdo,
            $projectId
        ),

        "workload" => reports_workload(
            $pdo,
            $projectId
        )
    ]);

} catch (Throwable $e) {

    error_log(
        "Project reports error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "Unable to retrieve project reports.",
        500
    );
}
