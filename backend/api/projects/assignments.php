<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../defects/helpers.php";
require_once __DIR__ . "/work-history.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

function assignment_error($pdo, $field, $message)
{
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    api_error(
        "validation",
        "Please correct the highlighted fields.",
        422,
        [$field => $message]
    );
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

    if (!is_array($data)) {
        assignment_error(
            $pdo,
            "items",
            "Invalid request body."
        );
    }

    $items = $data["items"] ?? null;
    $assigneeId = $data["assigneeId"] ?? null;
    $due = $data["due"] ?? null;

    // Validate the selected items.
    if (
        !is_array($items) ||
        !array_is_list($items) ||
        count($items) === 0
    ) {
        assignment_error(
            $pdo,
            "items",
            "Select at least one item."
        );
    }

    // Validate the assignee ID.
    if (
        !is_string($assigneeId) ||
        !ctype_digit($assigneeId)
    ) {
        assignment_error(
            $pdo,
            "assigneeId",
            "Select a valid assignee."
        );
    }

    // Validate the optional due date.
    if ($due !== null) {

        if (
            !is_string($due) ||
            !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $due)
        ) {
            assignment_error(
                $pdo,
                "due",
                "Enter a valid due date."
            );
        }

        [$year, $month, $day] = array_map(
            "intval",
            explode("-", $due)
        );

        if (
            $year < 1000 ||
            !checkdate($month, $day, $year)
        ) {
            assignment_error(
                $pdo,
                "due",
                "Enter a valid due date."
            );
        }
    }

    // Map API item types to database tables.
    $tables = [
        "requirement" => "specifications",
        "scenario" => "scenarios",
        "test-case" => "test_cases",
        "defect" => "defects"
    ];

    $pdo->beginTransaction();

    // Lock the project.
    $stmt = $pdo->prepare("
        SELECT id
        FROM projects
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    if (!$stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "not_found",
            "Project not found.",
            404
        );
    }

    // Find the selected project member.
    $stmt = $pdo->prepare("
        SELECT pm.user_id, r.name AS role_name
        FROM project_members pm
        JOIN roles r ON r.id = pm.role_id
        WHERE pm.project_id = ?
        AND pm.user_id = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $assigneeId
    ]);

    $assignee = $stmt->fetch();

    if (!$assignee) {
        assignment_error(
            $pdo,
            "assigneeId",
            "The assignee must belong to this project."
        );
    }

    $role = str_replace(
        [" ", "_"],
        "-",
        strtolower($assignee["role_name"])
    );

    $capabilities = role_capabilities($role);

    $validatedItems = [];
    $seen = [];

    // Validate every item before updating anything.
    foreach ($items as $item) {

        if (!is_array($item)) {
            assignment_error(
                $pdo,
                "items",
                "Invalid assignment item."
            );
        }

        $type = $item["type"] ?? null;
        $publicId = $item["id"] ?? null;

        if (
            !is_string($type) ||
            !isset($tables[$type]) ||
            !is_string($publicId) ||
            trim($publicId) === ""
        ) {
            assignment_error(
                $pdo,
                "items",
                "Invalid assignment item."
            );
        }

        $table = $tables[$type];

        $stmt = $pdo->prepare("
            SELECT id, public_id, title, status,
                   assignee_id, assigned_by, due_date
            FROM $table
            WHERE project_id = ?
            AND public_id = ?
            FOR UPDATE
        ");

        $stmt->execute([
            $projectId,
            $publicId
        ]);

        $row = $stmt->fetch();

        if (!$row) {
            assignment_error(
                $pdo,
                "items",
                "Item $publicId was not found."
            );
        }

        $key = $type . ":" . $row["id"];

        if (isset($seen[$key])) {
            assignment_error(
                $pdo,
                "items",
                "An item was selected more than once."
            );
        }

        $seen[$key] = true;

        if (
            $row["assigned_by"] !== null &&
            (string) $row["assignee_id"] !== (string) $assigneeId
        ) {
            assignment_error(
                $pdo,
                "items",
                "$publicId is already assigned. Reassign it from its current owner first."
            );
        }

        if ($type === "defect") {

            if (!in_array("fix", $capabilities, true)) {
                assignment_error(
                    $pdo,
                    "assigneeId",
                    "This person cannot fix defects."
                );
            }

            if (!in_array(
                $row["status"],
                ["open", "in-progress", "reopened"],
                true
            )) {
                assignment_error(
                    $pdo,
                    "items",
                    "$publicId is already past fixing."
                );
            }

        } else {

            if (!in_array(
                "workspace",
                $capabilities,
                true
            )) {
                assignment_error(
                    $pdo,
                    "assigneeId",
                    "This person cannot access these items."
                );
            }
        }

        $validatedItems[] = [
            "table" => $table,
            "type" => $type,
            "row" => $row
        ];
    }

    // Apply all assignments.
    foreach ($validatedItems as $item) {

        $table = $item["table"];
        $type = $item["type"];
        $row = $item["row"];

        $oldAssignee = $row["assignee_id"] === null
            ? null
            : (string)$row["assignee_id"];

        $stmt = $pdo->prepare("
            UPDATE $table
            SET assignee_id = ?,
                due_date = ?,
                assigned_by = ?
            WHERE id = ?
            AND project_id = ?
        ");

        $stmt->execute([
            $assigneeId,
            $due,
            $userId,
            $row["id"],
            $projectId
        ]);

        $alreadyDone = $type === "defect"
            ? in_array($row["status"], ["fixed", "closed"], true)
            : in_array($row["status"], ["approved", "rejected", "declined"], true);

        if (!$alreadyDone) {
            project_work_history_assign(
                $pdo,
                $projectId,
                $type,
                $row["public_id"],
                $assigneeId,
                $due
            );
        }

        // Preserve defect assignment history.
        if (
            $type === "defect" &&
            $oldAssignee !== (string)$assignee["user_id"]
        ) {
            defect_add_history(
                $pdo,
                $projectId,
                $row["id"],
                $userId,
                "assigned",
                $row["status"]
            );

            defect_log_activity(
                $pdo,
                $projectId,
                $userId,
                "assigned",
                $row["public_id"],
                $row["title"]
            );
        }
    }

    // Send one notification for the entire assignment.
    $count = count($validatedItems);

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
        VALUES (?, ?, ?, ?, 'person', ?, 'my-work', NULL, 0)
    ");

    $stmt->execute([
        $assigneeId,
        $projectId,
        "New work assigned to you",
        "You have been assigned $count item(s).",
        $userId
    ]);

    $pdo->commit();

    // Diagnose premature output.
    if (headers_sent($file, $line)) {
        error_log(
            "Assignment headers already sent in $file on line $line"
        );
    }

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Work assignment error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "Unable to assign work.",
        500
    );
}
