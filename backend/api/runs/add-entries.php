<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $runNumber */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "test");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $testCaseIds = $data["testCaseIds"] ?? null;
    $assigneeId = $data["assigneeId"] ?? null;

    $fields = [];

    if (
        !is_array($testCaseIds)
        || !array_is_list($testCaseIds)
        || count($testCaseIds) === 0
    ) {

        $fields["testCaseIds"] =
            "Select at least one test case.";
    }

    if (
        $assigneeId !== null
        && (
            !is_string($assigneeId)
            || !ctype_digit($assigneeId)
        )
    ) {

        $fields["assigneeId"] =
            "Select a valid assignee.";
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

    // Find and lock the existing run.

    $stmt = $pdo->prepare("
        SELECT id, name, status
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
            "Test cases cannot be added to a closed run.",
            409
        );
    }

    $runId = $run["id"];

    // Validate the assignee, if provided.

    if ($assigneeId !== null) {

        $stmt = $pdo->prepare("
            SELECT
                pm.user_id,
                r.name AS role_name
            FROM project_members pm
            JOIN roles r ON r.id = pm.role_id
            WHERE pm.project_id = ?
            AND pm.user_id = ?
            LIMIT 1
        ");

        $stmt->execute([
            $projectId,
            $assigneeId
        ]);

        $assignee = $stmt->fetch();

        if (!$assignee) {

            $fields["assigneeId"] =
                "The assignee must belong to this project.";

        } else {

            $role = str_replace(
                [" ", "_"],
                "-",
                strtolower($assignee["role_name"])
            );

            $capabilities = role_capabilities($role);

            if (!in_array("test", $capabilities, true)) {

                $fields["assigneeId"] =
                    "This person cannot run tests.";
            }
        }
    }

    // Prepare test case validation queries.

    $findCase = $pdo->prepare("
        SELECT id, status
        FROM test_cases
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $findEntry = $pdo->prepare("
        SELECT id
        FROM test_run_entries
        WHERE run_id = ?
        AND test_case_id = ?
        LIMIT 1
        FOR UPDATE
    ");

    $cleanCases = [];
    $seenCases = [];

    foreach ($testCaseIds as $i => $testCaseId) {

        if (
            !is_string($testCaseId)
            || trim($testCaseId) === ""
        ) {

            $fields["testCaseIds.$i"] =
                "Select a valid test case.";

            continue;
        }

        $findCase->execute([
            $projectId,
            $testCaseId
        ]);

        $testCase = $findCase->fetch();

        if (
            !$testCase
            || $testCase["status"] !== "approved"
        ) {

            $fields["testCaseIds.$i"] =
                "Only approved test cases can be added.";

            continue;
        }

        $internalId = $testCase["id"];

        if (isset($seenCases[$internalId])) {

            $fields["testCaseIds.$i"] =
                "This test case is already selected.";

            continue;
        }

        $seenCases[$internalId] = true;

        $findEntry->execute([
            $runId,
            $internalId
        ]);

        if ($findEntry->fetch()) {

            $fields["testCaseIds.$i"] =
                "This test case is already in the run.";

            continue;
        }

        $cleanCases[] = $internalId;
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

    // Add the approved test cases.

    $insertEntry = $pdo->prepare("
        INSERT INTO test_run_entries (
            run_id,
            test_case_id,
            assignee_id,
            result
        )
        VALUES (?, ?, ?, 'not-run')
    ");

    foreach ($cleanCases as $internalId) {

        $insertEntry->execute([
            $runId,
            $internalId,
            $assigneeId
        ]);
    }

    // Notify the assigned tester.

    if ($assigneeId !== null) {

        $count = count($cleanCases);

        $title = $count === 1
            ? "You have been assigned 1 test case"
            : "You have been assigned $count test cases";

        $detail = "Run $runNumber: " . $run["name"];

        $stmt = $pdo->prepare("
            INSERT INTO notifications (
                user_id,
                project_id,
                title,
                detail,
                actor_type,
                actor_id,
                target_type,
                target_id,
                is_read
            )
            VALUES (?, ?, ?, ?, 'person', ?, 'run', ?, 0)
        ");

        $stmt->execute([
            $assigneeId,
            $projectId,
            $title,
            $detail,
            $userId,
            (string) $runNumber
        ]);
    }

    // Return the updated full run.

    $updatedRun = run_full(
        $pdo,
        $projectId,
        $runNumber
    );

    $pdo->commit();

    json_response($updatedRun);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Add test run entries error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}