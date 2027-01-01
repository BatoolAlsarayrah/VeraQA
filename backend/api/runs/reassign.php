<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
require_once __DIR__ . "/../projects/work-history.php";

/** @var string $projectId */
/** @var string $runNumber */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    // The assigneeId field is required,
    // but its value may be null.

    if (
        !is_array($data)
        || !array_key_exists("assigneeId", $data)
    ) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "assigneeId" => "Select an assignee or null."
            ]
        );
    }

    $assigneeId = $data["assigneeId"];

    if (
        $assigneeId !== null
        && (
            !is_string($assigneeId)
            || !ctype_digit($assigneeId)
        )
    ) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "assigneeId" => "Select a valid assignee."
            ]
        );
    }

    $pdo->beginTransaction();

    // Find and lock the run.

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
            "Test cases in a closed run cannot be reassigned.",
            409
        );
    }

    // Find the test case entry in this run.

    $stmt = $pdo->prepare("
        SELECT
            e.id,
            e.assignee_id,
            e.due_date,
            tc.title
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

    // Validate the new assignee.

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

            $pdo->rollBack();

            api_error(
                "validation",
                "Please correct the highlighted fields.",
                422,
                [
                    "assigneeId" =>
                        "The assignee must belong to this project."
                ]
            );
        }

        $role = str_replace(
            [" ", "_"],
            "-",
            strtolower($assignee["role_name"])
        );

        $capabilities = role_capabilities($role);

        if (!in_array("test", $capabilities, true)) {

            $pdo->rollBack();

            api_error(
                "validation",
                "Please correct the highlighted fields.",
                422,
                [
                    "assigneeId" =>
                        "This person cannot run tests."
                ]
            );
        }

        $assigneeId = (string) $assignee["user_id"];
    }

    $oldAssigneeId = $entry["assignee_id"] === null
        ? null
        : (string) $entry["assignee_id"];

    // Update only if the assignee changed.

    if ($oldAssigneeId !== $assigneeId) {

        $stmt = $pdo->prepare("
            UPDATE test_run_entries
            SET assignee_id = ?,
                updated_at = NOW()
            WHERE id = ?
            AND run_id = ?
        ");

        $stmt->execute([
            $assigneeId,
            $entry["id"],
            $run["id"]
        ]);

        // Notify the new assignee.

        if ($assigneeId !== null) {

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
                "You have been assigned 1 test case",
                "Run $runNumber: " . $entry["title"],
                $userId,
                (string) $runNumber
            ]);
        }
    }

    project_work_history_assign(
        $pdo,
        $projectId,
        "run-test",
        $entry["id"],
        $assigneeId,
        $entry["due_date"]
    );

    // Return the updated run.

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
        "Reassign test case error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}
