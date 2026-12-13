<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $fields = [];

    $name = $data["name"] ?? null;
    $environment = $data["environment"] ?? null;
    $entries = $data["entries"] ?? null;

    if (
        !is_string($name)
        || trim($name) === ""
        || mb_strlen(trim($name)) > 255
    ) {
        $fields["name"] = "Give the test run a valid name.";
    }

    if (
        !is_string($environment)
        || trim($environment) === ""
        || mb_strlen(trim($environment)) > 255
    ) {
        $fields["environment"] = "Select a valid environment.";
    }

    if (
        !is_array($entries)
        || !array_is_list($entries)
        || count($entries) === 0
    ) {
        $fields["entries"] = "Select at least one test case.";
    }

    if (!empty($fields)) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    $name = trim($name);
    $environment = trim($environment);

    $pdo->beginTransaction();

    // Lock the project before allocating a run number.

    $stmt = $pdo->prepare("
        SELECT id
        FROM projects
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    // Prepare the test case lookup.

    $findCase = $pdo->prepare("
        SELECT id, status
        FROM test_cases
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    // Prepare the assignee lookup.

    $findAssignee = $pdo->prepare("
        SELECT
            pm.user_id,
            r.name AS role_name
        FROM project_members pm
        JOIN roles r ON r.id = pm.role_id
        WHERE pm.project_id = ?
        AND pm.user_id = ?
        LIMIT 1
    ");

    $cleanEntries = [];
    $seenCases = [];

    foreach ($entries as $i => $entry) {

        $testCaseId = is_array($entry)
            ? ($entry["testCaseId"] ?? null)
            : null;

        $assigneeId = is_array($entry)
            ? ($entry["assigneeId"] ?? null)
            : null;

        if (
            !is_string($testCaseId)
            || trim($testCaseId) === ""
        ) {
            $fields["entries.$i.testCaseId"] =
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
            $fields["entries.$i.testCaseId"] =
                "Only approved test cases can be added.";

            continue;
        }

        if (isset($seenCases[$testCase["id"]])) {

            $fields["entries.$i.testCaseId"] =
                "This test case is already selected.";

            continue;
        }

        $seenCases[$testCase["id"]] = true;

        if ($assigneeId !== null) {

            if (
                !is_string($assigneeId)
                || !ctype_digit($assigneeId)
            ) {
                $fields["entries.$i.assigneeId"] =
                    "Select a valid assignee.";

                continue;
            }

            $findAssignee->execute([
                $projectId,
                $assigneeId
            ]);

            $assignee = $findAssignee->fetch();

            if (!$assignee) {

                $fields["entries.$i.assigneeId"] =
                    "The assignee must belong to this project.";

                continue;
            }

            $role = str_replace(
                [" ", "_"],
                "-",
                strtolower($assignee["role_name"])
            );

            $capabilities = role_capabilities($role);

            if (!in_array("test", $capabilities, true)) {

                $fields["entries.$i.assigneeId"] =
                    "This person cannot run tests.";

                continue;
            }
        }

        $cleanEntries[] = [
            "testCaseId" => $testCase["id"],
            "assigneeId" => $assigneeId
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

    // Allocate the next run number.

    $stmt = $pdo->prepare("
        SELECT COALESCE(MAX(run_number), 0) + 1
        FROM test_runs
        WHERE project_id = ?
    ");

    $stmt->execute([$projectId]);

    $runNumber = (int) $stmt->fetchColumn();

    // Create the run.

    $stmt = $pdo->prepare("
        INSERT INTO test_runs (
            project_id,
            run_number,
            name,
            environment,
            status,
            started_at
        )
        VALUES (?, ?, ?, ?, 'active', NOW())
    ");

    $stmt->execute([
        $projectId,
        $runNumber,
        $name,
        $environment
    ]);

    $runId = $pdo->lastInsertId();

    // Insert the selected test cases.

    $insertEntry = $pdo->prepare("
        INSERT INTO test_run_entries (
            run_id,
            test_case_id,
            assignee_id,
            result
        )
        VALUES (?, ?, ?, 'not-run')
    ");

    $assigneeCounts = [];

    foreach ($cleanEntries as $entry) {

        $insertEntry->execute([
            $runId,
            $entry["testCaseId"],
            $entry["assigneeId"]
        ]);

        if ($entry["assigneeId"] !== null) {

            $id = $entry["assigneeId"];

            $assigneeCounts[$id] =
                ($assigneeCounts[$id] ?? 0) + 1;
        }
    }

// Notify each assigned tester.

$insertNotification = $pdo->prepare("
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

foreach ($assigneeCounts as $assigneeId => $count) {

    $title = $count === 1
        ? "You have been assigned 1 test case"
        : "You have been assigned $count test cases";

    $detail = "Run $runNumber: $name";

    $insertNotification->execute([
        $assigneeId,
        $projectId,
        $title,
        $detail,
        $userId,
        (string) $runNumber
    ]);
}
    $run = run_full(
        $pdo,
        $projectId,
        $runNumber
    );

    $pdo->commit();

    json_response($run, 201);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Create test run error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}