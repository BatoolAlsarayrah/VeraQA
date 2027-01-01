<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../projects/work-history.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $runNumber */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {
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
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {

        api_error(
            "validation",
            "Please provide a valid request.",
            422
        );
    }

    $environment = $data["environment"] ?? null;
    $steps = $data["steps"] ?? null;
    $blocked = $data["blocked"] ?? null;

    $fields = [];

    // Validate the environment.

    if (
        !is_string($environment)
        || trim($environment) === ""
        || mb_strlen(trim($environment)) > 255
    ) {

        $fields["environment"] =
            "Please select a valid environment.";

    } else {

        $environment = trim($environment);
    }

    // Validate the steps array.

    if (
        !is_array($steps)
        || !array_is_list($steps)
        || count($steps) === 0
    ) {

        $fields["steps"] =
            "Please provide a result for every step.";
    }

    if (!empty($fields)) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    $pdo->beginTransaction();

    // Find and lock the run.

    $stmt = $pdo->prepare("
        SELECT id, status
        FROM test_runs
        WHERE project_id = ?
        AND run_number = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $runNumber
    ]);

    $run = $stmt->fetch();

    if (!$run) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test run not found.",
            404
        );
    }

    if ($run["status"] === "closed") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Results cannot be recorded in a closed run.",
            409
        );
    }

    // Find and lock the test case and entry.

    $stmt = $pdo->prepare("
        SELECT
            e.id,
            tc.id AS test_case_id,
            tc.title,
            tc.status AS test_case_status,
            tc.steps AS defined_steps

        FROM test_run_entries e

        JOIN test_cases tc
            ON tc.id = e.test_case_id

        WHERE e.run_id = ?
        AND tc.project_id = ?
        AND tc.public_id = ?

        FOR UPDATE
    ");

    $stmt->execute([
        $run["id"],
        $projectId,
        $testCaseId
    ]);

    $entry = $stmt->fetch();

    if (!$entry) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test case not found in this run.",
            404
        );
    }

    if ($entry["test_case_status"] !== "approved") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Only approved test cases can be executed.",
            409
        );
    }

    // Retrieve the original step definitions.

    $definedSteps = json_decode(
        $entry["defined_steps"],
        true
    ) ?? [];

    $expectedNumbers = array_map(
        function ($step) {
            return (int) $step["n"];
        },
        $definedSteps
    );

    if (
        count($expectedNumbers) === 0
        || count($steps) !== count($expectedNumbers)
    ) {

        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "steps" =>
                    "Please provide a result for every step."
            ]
        );
    }

    $allowedResults = [
        "passed",
        "failed",
        "blocked",
        "not-run"
    ];

    $normalizedSteps = [];
    $seenNumbers = [];

    // Validate each submitted step.

    foreach ($steps as $step) {

        if (!is_array($step)) {

            $fields["steps"] =
                "Invalid step result.";

            break;
        }

        $n = $step["n"] ?? null;
        $result = $step["result"] ?? null;
        $actual = $step["actual"] ?? null;

        if (
            !is_int($n)
            || !in_array($n, $expectedNumbers, true)
            || isset($seenNumbers[$n])
        ) {

            $fields["steps"] =
                "Each step must appear exactly once.";

            break;
        }

        $seenNumbers[$n] = true;

        if (!in_array($result, $allowedResults, true)) {

            $fields["steps"] =
                "Please select a valid result for each step.";

            break;
        }

        if (
            $actual !== null
            && !is_string($actual)
        ) {

            $fields["steps"] =
                "The actual result must be text.";

            break;
        }

        if (is_string($actual)) {

            $actual = trim($actual);

            if ($actual === "") {
                $actual = null;
            }
        }

        if ($result === "failed" && $actual === null) {

            $fields["steps"] =
                "Every failed step needs an actual result.";

            break;
        }

        $normalizedSteps[] = [
            "n" => $n,
            "result" => $result,
            "actual" => $actual
        ];
    }

    if (!empty($fields)) {

        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    // Sort steps into their original order.

    usort(
        $normalizedSteps,
        function ($a, $b) {
            return $a["n"] <=> $b["n"];
        }
    );

    $hasFailed = false;
    $hasNotRun = false;
    $blockedStep = null;
// Validate sequential step execution.
$previousStep = null;
foreach ($normalizedSteps as $index => $step) {
    if ($previousStep !== null && $previousStep["result"] !== "passed" && $step["result"] !== "not-run") {
        $currentNumber = $step["n"];
        $previousNumber = $previousStep["n"];
        $previousResult = $previousStep["result"];
        $message = $previousResult === "not-run"
            ? "Mark step $previousNumber before step $currentNumber."
            : "Step $currentNumber stays not run after step $previousNumber $previousResult.";
        $pdo->rollBack();
        api_error("validation", "Please correct the highlighted fields.", 422, ["steps.$index.result" => $message]);
    }
    $previousStep = $step;
}
    // Determine the overall result.

    foreach ($normalizedSteps as $step) {

        $result = $step["result"];

        if (
            $blockedStep !== null
            && $result !== "not-run"
        ) {

            $fields["steps"] =
                "Steps after a blocked step must be not-run.";

            break;
        }

        if ($result === "failed") {
            $hasFailed = true;
        }

        if ($result === "not-run") {
            $hasNotRun = true;
        }

        if ($result === "blocked") {
            $blockedStep = $step["n"];
        }
    }

    if ($hasFailed) {

        $overallResult = "failed";

    } elseif ($blockedStep !== null) {

        $overallResult = "blocked";

    } elseif (!$hasNotRun) {

        $overallResult = "passed";

    } else {

        $overallResult = null;

        $fields["steps"] =
            "The test is not finished.";
    }

    // Validate blocked information.

    $blockedReason = null;
    $blockedDetails = null;
    $blockedDefectId = null;

    if ($blockedStep !== null) {

        $allowedReasons = [
            "environment-down",
            "test-data-missing",
            "blocked-by-defect",
            "depends-on-test",
            "other"
        ];

        if (
            !is_array($blocked)
            || !in_array(
                $blocked["reason"] ?? null,
                $allowedReasons,
                true
            )
        ) {

            $fields["blocked"] =
                "Please select a reason for the blocked test.";

        } else {

            $blockedReason = $blocked["reason"];

            $details = $blocked["details"] ?? null;

            if (
                $details !== null
                && !is_string($details)
            ) {

                $fields["blocked.details"] =
                    "Details must be text.";

            } elseif (is_string($details)) {

                $blockedDetails = trim($details);

                if ($blockedDetails === "") {
                    $blockedDetails = null;
                }

                if (
                    $blockedDetails !== null
                    && strlen($blockedDetails) > 65535
                ) {

                    $fields["blocked.details"] =
                        "The details are too long.";
                }
            }

            if (
                $blockedReason === "other"
                && $blockedDetails === null
            ) {

                $fields["blocked.details"] =
                    "Please explain why the test is blocked.";
            }

            // A defect-related block requires a valid defect.

            if ($blockedReason === "blocked-by-defect") {

                $defectId = $blocked["defectId"] ?? null;

                if (
                    !is_string($defectId)
                    || trim($defectId) === ""
                ) {

                    $fields["blocked.defectId"] =
                        "Please select a defect.";

                } else {

                    $stmt = $pdo->prepare("
                        SELECT id, status
                        FROM defects
                        WHERE project_id = ?
                        AND public_id = ?
                        FOR UPDATE
                    ");

                    $stmt->execute([
                        $projectId,
                        $defectId
                    ]);

                    $defect = $stmt->fetch();

                    if (
                        !$defect
                        || $defect["status"] === "closed"
                    ) {

                        $fields["blocked.defectId"] =
                            "Select an existing defect that is not closed.";

                    } else {

                        $blockedDefectId = $defect["id"];
                    }
                }
            }
        }
    }

    if (!empty($fields)) {

        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    // Failed takes precedence over blocked.
    // Keep the individual step results, but clear
    // overall blocked metadata for non-blocked results.

    if ($overallResult !== "blocked") {

        $blockedStep = null;
        $blockedReason = null;
        $blockedDetails = null;
        $blockedDefectId = null;
    }

    // Save the execution result.

    $stmt = $pdo->prepare("
        UPDATE test_run_entries
        SET
            result = ?,
            environment = ?,
            step_results = ?,
            blocked_step = ?,
            blocked_reason = ?,
            blocked_details = ?,
            blocked_defect_id = ?,
            recorded_by = ?,
            recorded_at = NOW(),
            updated_at = NOW()
        WHERE id = ?
        AND run_id = ?
    ");

    $stmt->execute([
        $overallResult,
        $environment,

        json_encode(
            $normalizedSteps,
            JSON_THROW_ON_ERROR
        ),

        $blockedStep,
        $blockedReason,
        $blockedDetails,
        $blockedDefectId,
        $userId,
        $entry["id"],
        $run["id"]
    ]);

    // Record the execution in the test case history.

    $stmt = $pdo->prepare("
        INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            note
        )
        VALUES (?, 'test-case', ?, 'person', ?, ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $entry["test_case_id"],
        $userId,
        $overallResult,
        "Result recorded in Run $runNumber."
    ]);

    // Record project activity.

    $stmt = $pdo->prepare("
        INSERT INTO activity_logs (
            project_id,
            actor_type,
            actor_id,
            type,
            action,
            item_type,
            item_id,
            item_title
        )
        VALUES (?, 'person', ?, 'test-case', ?,
                'test-case', ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $overallResult,
        $testCaseId,
        $entry["title"]
    ]);

    if (in_array($overallResult, ["passed", "failed"], true)) {
        project_work_history_complete($pdo, $projectId, "run-test", $entry["id"]);
    } elseif ($overallResult === "blocked") {
        project_work_history_reopen($pdo, $projectId, "run-test", $entry["id"]);
    }

    // Return the complete execution view.

    $updatedTest = run_test_detail(
        $pdo,
        $projectId,
        $runNumber,
        $testCaseId
    );

    $pdo->commit();

    json_response($updatedTest);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Save test result error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}
