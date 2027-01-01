<?php

function defect_utc_date($value)
{
    if ($value === null) {
        return null;
    }

    $date = new DateTime(
        $value,
        new DateTimeZone("UTC")
    );

    $date->setTimezone(new DateTimeZone("UTC"));

    return $date->format("Y-m-d\TH:i:s.v\Z");
}

function defect_person($id, $firstName, $lastName)
{
    if ($id === null) {
        return null;
    }

    return [
        "id" => (string)$id,
        "name" => trim($firstName . " " . $lastName)
    ];
}

function defect_item($id, $title)
{
    if ($id === null) {
        return null;
    }

    return [
        "id" => $id,
        "title" => $title
    ];
}

function defect_summary_sql()
{
    return "
        SELECT
            d.*,

            a.id AS assignee_user_id,
            a.first_name AS assignee_first_name,
            a.last_name AS assignee_last_name,

            u.id AS reporter_user_id,
            u.first_name AS reporter_first_name,
            u.last_name AS reporter_last_name,

            tc.public_id AS test_case_public_id,
            tc.title AS test_case_title,

            r.run_number,
            r.name AS run_name,

            s.public_id AS scenario_public_id,
            s.title AS scenario_title,

            req.public_id AS requirement_public_id,
            req.title AS requirement_title

        FROM defects d

        JOIN users a
            ON a.id = d.assignee_id

        JOIN users u
            ON u.id = d.reporter_id

        LEFT JOIN test_cases tc
            ON tc.id = d.source_test_case_id
            AND tc.project_id = d.project_id

        LEFT JOIN test_runs r
            ON r.id = d.source_run_id
            AND r.project_id = d.project_id

        LEFT JOIN scenarios s
            ON s.id = tc.scenario_id
            AND s.project_id = d.project_id

        LEFT JOIN specifications req
            ON req.id = s.requirement_id
            AND req.project_id = d.project_id
    ";
}

function defect_summary($row)
{
    return [
        "id" => $row["public_id"],
        "title" => $row["title"],
        "description" => $row["description"],
        "severity" => $row["severity"],
        "priority" => $row["priority"],
        "status" => $row["status"],

        "assignee" => defect_person(
            $row["assignee_user_id"],
            $row["assignee_first_name"],
            $row["assignee_last_name"]
        ),

        "reporter" => defect_person(
            $row["reporter_user_id"],
            $row["reporter_first_name"],
            $row["reporter_last_name"]
        ),

        "testCase" => defect_item(
            $row["test_case_public_id"],
            $row["test_case_title"]
        ),

        "reportedAt" => defect_utc_date(
            $row["reported_at"]
        ),

        "updatedAt" => defect_utc_date(
            $row["updated_at"]
        )
    ];
}

function defect_evidence($pdo, $projectId, $defectId)
{
    $stmt = $pdo->prepare("
        SELECT id, file_name, file_size, mime_type
        FROM defect_attachments
        WHERE project_id = ?
        AND defect_id = ?
        ORDER BY id ASC
    ");

    $stmt->execute([$projectId, $defectId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "id" => (string)$row["id"],
            "name" => $row["file_name"],
            "size" => (int)$row["file_size"],
            "type" => $row["mime_type"],
            "url" => "/api/projects/"
                . rawurlencode((string)$projectId)
                . "/attachments/"
                . rawurlencode((string)$row["id"])
        ];
    }

    return $items;
}

function defect_notes($pdo, $defectId)
{
    $stmt = $pdo->prepare("
        SELECT
            n.*,
            u.id AS user_id,
            u.first_name,
            u.last_name

        FROM defect_notes n

        LEFT JOIN users u
            ON u.id = n.author_id

        WHERE n.defect_id = ?
        ORDER BY n.created_at ASC, n.id ASC
    ");

    $stmt->execute([$defectId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "kind" => $row["kind"],

            "author" => defect_person(
                $row["user_id"],
                $row["first_name"],
                $row["last_name"]
            ),

            "text" => $row["note"],
            "at" => defect_utc_date($row["created_at"])
        ];
    }

    return $items;
}

function defect_retests($pdo, $defectId)
{
    $stmt = $pdo->prepare("
        SELECT
            t.*,
            u.id AS user_id,
            u.first_name,
            u.last_name

        FROM defect_retests t

        LEFT JOIN users u
            ON u.id = t.tested_by

        WHERE t.defect_id = ?
        ORDER BY t.retest_number ASC, t.id ASC
    ");

    $stmt->execute([$defectId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "n" => (int)$row["retest_number"],
            "outcome" => $row["outcome"],

            "by" => defect_person(
                $row["user_id"],
                $row["first_name"],
                $row["last_name"]
            ),

            "note" => $row["note"],
            "at" => defect_utc_date($row["tested_at"])
        ];
    }

    return $items;
}

function defect_history($pdo, $projectId, $defectId)
{
    $stmt = $pdo->prepare("
        SELECT
            h.*,
            u.id AS user_id,
            u.first_name,
            u.last_name

        FROM item_history h

        LEFT JOIN users u
            ON u.id = h.actor_id
            AND h.actor_type = 'person'

        WHERE h.project_id = ?
        AND h.item_type = 'defect'
        AND h.item_id = ?

        ORDER BY h.created_at ASC, h.id ASC
    ");

    $stmt->execute([$projectId, $defectId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "at" => defect_utc_date($row["created_at"]),

            "actor" => defect_person(
                $row["user_id"],
                $row["first_name"],
                $row["last_name"]
            ),

            "action" => $row["action"],
            "status" => $row["resulting_status"],
            "note" => $row["note"]
        ];
    }

    return $items;
}

function defect_waiting_on($summary, $history)
{
    switch ($summary["status"]) {
        case "open":
        case "in-progress":
        case "reopened":
            return $summary["assignee"];

        case "fixed":
        case "invalid":
            return $summary["reporter"];

        case "retest":
            foreach (array_reverse($history) as $event) {
                if ($event["action"] === "started-retest") {
                    return $event["actor"];
                }
            }

            return null;

        case "closed":
        default:
            return null;
    }
}

function defect_full(
    $pdo,
    $projectId,
    $publicId,
    $capabilities,
    $userId
) {
    $sql = defect_summary_sql() . "
        WHERE d.project_id = ?
        AND d.public_id = ?
    ";

    $params = [$projectId, $publicId];

    if (
        in_array("fix", $capabilities, true) &&
        !in_array("workspace", $capabilities, true)
    ) {
        $sql .= " AND d.assignee_id = ?";
        $params[] = $userId;
    }

    $sql .= " LIMIT 1";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $row = $stmt->fetch();

    if (!$row) {
        return null;
    }

    $summary = defect_summary($row);
    $internalId = $row["id"];

    $source = null;

    if (
        $row["run_number"] !== null &&
        $row["test_case_public_id"] !== null &&
        $row["source_step"] !== null
    ) {
        $source = [
            "run" => [
                "number" => (int)$row["run_number"],
                "name" => $row["run_name"]
            ],

            "testCase" => $summary["testCase"],
            "step" => (int)$row["source_step"]
        ];
    }

    $trace = null;

    if (
        in_array("trace", $capabilities, true) &&
        $row["scenario_public_id"] !== null &&
        $row["requirement_public_id"] !== null
    ) {
        $trace = [
            "scenario" => defect_item(
                $row["scenario_public_id"],
                $row["scenario_title"]
            ),

            "requirement" => defect_item(
                $row["requirement_public_id"],
                $row["requirement_title"]
            )
        ];
    }

    $history = defect_history(
        $pdo,
        $projectId,
        $internalId
    );

    return array_merge($summary, [
        "description" => $row["description"],
        "steps" => json_decode($row["steps"], true) ?? [],
        "expected" => $row["expected"],
        "actual" => $row["actual"],
        "environment" => $row["environment"],

        "testData" => json_decode(
            $row["test_data"] ?? "[]",
            true
        ) ?? [],

        "evidence" => defect_evidence(
            $pdo,
            $projectId,
            $internalId
        ),

        "source" => $source,
        "trace" => $trace,
        "notes" => defect_notes($pdo, $internalId),
        "retests" => defect_retests($pdo, $internalId),
        "history" => $history,

        "waitingOn" => defect_waiting_on(
            $summary,
            $history
        )
    ]);
}
function defect_valid_assignee($pdo, $projectId, $assigneeId)
{
    if (!is_string($assigneeId) || !ctype_digit($assigneeId)) {
        return false;
    }

    $stmt = $pdo->prepare("
        SELECT r.name AS role_name
        FROM project_members pm
        JOIN roles r ON r.id = pm.role_id
        WHERE pm.project_id = ?
        AND pm.user_id = ?
        LIMIT 1
    ");

    $stmt->execute([$projectId, $assigneeId]);

    $member = $stmt->fetch();

    if (!$member) {
        return false;
    }

    $role = str_replace(
        [" ", "_"],
        "-",
        strtolower($member["role_name"])
    );

    return $role === "developer" &&
        in_array("fix", role_capabilities($role), true);
}

function defect_add_history(
    $pdo,
    $projectId,
    $defectId,
    $userId,
    $action,
    $status,
    $note = null
) {
    $stmt = $pdo->prepare("
        INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            resulting_status,
            note
        )
        VALUES (?, 'defect', ?, 'person', ?, ?, ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $defectId,
        $userId,
        $action,
        $status,
        $note
    ]);
}

function defect_notify(
    $pdo,
    $projectId,
    $recipientId,
    $actorId,
    $publicId,
    $title,
    $detail
) {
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
        VALUES (?, ?, ?, ?, 'person', ?, 'defect', ?, 0)
    ");

    $stmt->execute([
        $recipientId,
        $projectId,
        $title,
        $detail,
        $actorId,
        $publicId
    ]);
}

function defect_log_activity(
    $pdo,
    $projectId,
    $userId,
    $action,
    $publicId,
    $title
) {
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
        VALUES (?, 'person', ?, 'defect', ?, 'defect', ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $action,
        $publicId,
        $title
    ]);
}
function defect_lock($pdo, $projectId, $publicId)
{
    $stmt = $pdo->prepare("
        SELECT
            d.*,
            u.first_name AS assignee_first_name,
            u.last_name AS assignee_last_name
        FROM defects d
        JOIN users u ON u.id = d.assignee_id
        WHERE d.project_id = ?
        AND d.public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId, $publicId]);

    $row = $stmt->fetch();

    if (!$row) {
        $pdo->rollBack();

        api_error(
            "not_found",
            "Defect not found.",
            404
        );
    }

    return $row;
}

function defect_require_assignee($pdo, $row, $userId)
{
    if ((int)$row["assignee_id"] !== (int)$userId) {
        $name = trim(
            $row["assignee_first_name"] . " " .
            $row["assignee_last_name"]
        );

        $pdo->rollBack();

        api_error(
            "forbidden",
            $row["public_id"] . " is assigned to " .
            $name . ", so only " . $name . " can do that.",
            403
        );
    }
}

function defect_require_status(
    $pdo,
    $row,
    $allowedStatuses,
    $action
) {
    if (!in_array($row["status"], $allowedStatuses, true)) {
        $pdo->rollBack();

        api_error(
            "conflict",
            $row["public_id"] . " is currently " .
            $row["status"] . ", so it cannot be " .
            $action . " now.",
            409
        );
    }
}

function defect_update_status($pdo, $defectId, $status)
{
    $stmt = $pdo->prepare("
        UPDATE defects
        SET status = ?,
            updated_at = NOW()
        WHERE id = ?
    ");

    $stmt->execute([$status, $defectId]);
}

function defect_add_note(
    $pdo,
    $defectId,
    $userId,
    $kind,
    $note
) {
    $stmt = $pdo->prepare("
        INSERT INTO defect_notes (
            defect_id,
            author_id,
            kind,
            note
        )
        VALUES (?, ?, ?, ?)
    ");

    $stmt->execute([
        $defectId,
        $userId,
        $kind,
        $note
    ]);
}
function defect_add_retest(
    $pdo,
    $defectId,
    $userId,
    $outcome,
    $note
) {
    // Determine the next retest attempt number.
    $stmt = $pdo->prepare("
        SELECT COALESCE(MAX(retest_number), 0) + 1
        FROM defect_retests
        WHERE defect_id = ?
    ");

    $stmt->execute([$defectId]);

    $retestNumber = (int) $stmt->fetchColumn();

    // Save the completed retest attempt.
    $stmt = $pdo->prepare("
        INSERT INTO defect_retests (
            defect_id,
            tested_by,
            retest_number,
            outcome,
            note
        )
        VALUES (?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $defectId,
        $userId,
        $retestNumber,
        $outcome,
        $note
    ]);
}


function defect_notify_blocked_testers(
    $pdo,
    $projectId,
    $defectId,
    $publicId,
    $actorId
) {
    // Find blocked tests in active runs.
    $stmt = $pdo->prepare("
        SELECT
            e.assignee_id,
            e.recorded_by,
            tc.public_id AS test_case_id,
            tc.title AS test_case_title,
            r.run_number
        FROM test_run_entries e
        JOIN test_runs r
            ON r.id = e.run_id
        JOIN test_cases tc
            ON tc.id = e.test_case_id
            AND tc.project_id = r.project_id
        WHERE r.project_id = ?
          AND r.status = 'active'
          AND e.result = 'blocked'
          AND e.blocked_reason = 'blocked-by-defect'
          AND e.blocked_defect_id = ?
    ");

    $stmt->execute([
        $projectId,
        $defectId
    ]);

    $entries = $stmt->fetchAll();

    foreach ($entries as $entry) {
        // Prefer the assigned tester.
        // Otherwise notify whoever recorded the result.
        $recipientId = $entry["assignee_id"]
            ?? $entry["recorded_by"];

        if ($recipientId === null) {
            continue;
        }

        defect_notify(
            $pdo,
            $projectId,
            $recipientId,
            $actorId,
            $publicId,
            $publicId . " is closed. "
                . $entry["test_case_id"]
                . " can be run again.",
            $entry["test_case_title"]
                . " — Run "
                . $entry["run_number"]
        );
    }
}
