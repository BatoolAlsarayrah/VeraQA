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

    require_capability($member, "report");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $fields = [];

    // Validate text fields.
    $textFields = [
        "title" => 255,
        "description" => 65535,
        "expected" => 65535,
        "actual" => 65535,
        "environment" => 255
    ];

    foreach ($textFields as $key => $limit) {
        $value = $data[$key] ?? null;

        if (!is_string($value) || trim($value) === "") {
            $fields[$key] = "This field is required.";
        } elseif (
            ($limit === 255 && mb_strlen($value) > $limit) ||
            ($limit === 65535 && strlen($value) > $limit)
        ) {
            $fields[$key] = "This field is too long.";
        } else {
            $data[$key] = trim($value);
        }
    }

    // Validate severity.
    $severity = $data["severity"] ?? null;

    if (!in_array(
        $severity,
        ["critical", "high", "medium", "low"],
        true
    )) {
        $fields["severity"] = "Choose a valid severity.";
    }

    $priority = $data["priority"] ?? null;
    if (!in_array($priority, ["critical", "high", "medium", "low"], true)) {
        $fields["priority"] = "Choose a valid priority.";
    }

    // Validate steps.
    $steps = $data["steps"] ?? null;

    if (!is_array($steps) || !array_is_list($steps)) {
        $fields["steps"] = "Provide a valid list of steps.";
    } else {
        foreach ($steps as $step) {
            if (!is_string($step) || trim($step) === "") {
                $fields["steps"] = "Each step must contain an action.";
                break;
            }
        }
    }

    // Validate test data.
    $testData = $data["testData"] ?? [];

    if (!is_array($testData) || !array_is_list($testData)) {
        $fields["testData"] = "Provide valid test data.";
    } else {
        foreach ($testData as $row) {
            if (
                !is_array($row) ||
                !is_string($row["label"] ?? null) ||
                !is_string($row["value"] ?? null)
            ) {
                $fields["testData"] = "Invalid test data row.";
                break;
            }
        }
    }

    // Validate attachment IDs.
    $attachmentIds = $data["attachmentIds"] ?? [];

    if (
        !is_array($attachmentIds) ||
        !array_is_list($attachmentIds)
    ) {
        $fields["attachmentIds"] = "Invalid attachment list.";
    } else {
        $seen = [];

        foreach ($attachmentIds as $id) {
            if (
                !is_string($id) ||
                !ctype_digit($id) ||
                isset($seen[(int)$id])
            ) {
                $fields["attachmentIds"] = "Invalid attachment ID.";
                break;
            }

            $seen[(int)$id] = true;
        }
    }

    if ($fields) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    $pdo->beginTransaction();

    // Lock project to prevent duplicate BUG numbers.
    $stmt = $pdo->prepare("
        SELECT rules
        FROM projects
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    $project = $stmt->fetch();

    if (!$project) {
        $pdo->rollBack();
        api_error("not_found", "Project not found.", 404);
    }

    $rules = json_decode($project["rules"] ?? "{}", true) ?? [];

    // Project-specific reporting permission.
    if (
        $member["role"] === "qa-engineer" &&
        ($rules["engineersReportDefects"] ?? true) === false
    ) {
        $pdo->rollBack();

        api_error(
            "forbidden",
            "QA engineers cannot report defects in this project.",
            403
        );
    }

    // Validate assignee.
    $assigneeId = $data["assigneeId"] ?? null;

    if (!defect_valid_assignee($pdo, $projectId, $assigneeId)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "assigneeId" => "This person cannot fix defects."
            ]
        );
    }

    // Validate source.
    $source = $data["source"] ?? null;

    $sourceRunId = null;
    $sourceTestCaseId = null;
    $sourceStep = null;

    if ($source !== null) {
        $validSource = (
            is_array($source) &&
            is_int($source["run"] ?? null) &&
            is_string($source["testCaseId"] ?? null) &&
            is_int($source["step"] ?? null) &&
            $source["step"] > 0
        );

        if ($validSource) {
            $stmt = $pdo->prepare("
                SELECT
                    r.id AS run_id,
                    tc.id AS test_case_id,
                    tc.steps
                FROM test_run_entries e
                JOIN test_runs r
                    ON r.id = e.run_id
                JOIN test_cases tc
                    ON tc.id = e.test_case_id
                    AND tc.project_id = r.project_id
                WHERE r.project_id = ?
                AND r.run_number = ?
                AND tc.public_id = ?
                LIMIT 1
            ");

            $stmt->execute([
                $projectId,
                $source["run"],
                $source["testCaseId"]
            ]);

            $sourceRow = $stmt->fetch();

            $validSource = (bool)$sourceRow;

            if ($sourceRow) {
                $definedSteps = json_decode(
                    $sourceRow["steps"],
                    true
                ) ?? [];

                $validSource = false;

                foreach ($definedSteps as $step) {
                    if ((int)$step["n"] === $source["step"]) {
                        $validSource = true;
                        break;
                    }
                }
            }
        }

        if (!$validSource) {
            $pdo->rollBack();

            api_error(
                "validation",
                "Please correct the highlighted fields.",
                422,
                [
                    "source" => "Invalid run, test case or step."
                ]
            );
        }

        $sourceRunId = $sourceRow["run_id"];
        $sourceTestCaseId = $sourceRow["test_case_id"];
        $sourceStep = $source["step"];
    }

    // Validate attachment ownership and availability.
    $stmt = $pdo->prepare("
        SELECT id
        FROM defect_attachments
        WHERE id = ?
        AND project_id = ?
        AND uploaded_by = ?
        AND defect_id IS NULL
        FOR UPDATE
    ");

    foreach ($attachmentIds as $attachmentId) {
        $stmt->execute([
            $attachmentId,
            $projectId,
            $userId
        ]);

        if (!$stmt->fetch()) {
            $pdo->rollBack();

            api_error(
                "validation",
                "Please correct the highlighted fields.",
                422,
                [
                    "attachmentIds" =>
                        "An attachment is unavailable or does not belong to you."
                ]
            );
        }
    }

    // Generate next BUG number.
    $stmt = $pdo->prepare("
        SELECT COALESCE(
            MAX(CAST(SUBSTRING(public_id, 5) AS UNSIGNED)),
            0
        ) + 1
        FROM defects
        WHERE project_id = ?
        AND public_id REGEXP '^BUG-[0-9]+$'
    ");

    $stmt->execute([$projectId]);

    $nextNumber = (int)$stmt->fetchColumn();

    $publicId = sprintf("BUG-%03d", $nextNumber);

    // Create defect.
    $stmt = $pdo->prepare("
        INSERT INTO defects (
            project_id,
            public_id,
            title,
            description,
            severity,
            priority,
            status,
            assignee_id,
            reporter_id,
            steps,
            expected,
            actual,
            environment,
            test_data,
            source_run_id,
            source_test_case_id,
            source_step
        )
        VALUES (
            ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    ");

    $stmt->execute([
        $projectId,
        $publicId,
        $data["title"],
        $data["description"],
        $severity,
        $priority,
        $assigneeId,
        $userId,
        json_encode($steps, JSON_THROW_ON_ERROR),
        $data["expected"],
        $data["actual"],
        $data["environment"],
        json_encode($testData, JSON_THROW_ON_ERROR),
        $sourceRunId,
        $sourceTestCaseId,
        $sourceStep
    ]);

    $defectId = $pdo->lastInsertId();

    // Link attachments.
    $stmt = $pdo->prepare("
        UPDATE defect_attachments
        SET defect_id = ?
        WHERE id = ?
        AND project_id = ?
        AND uploaded_by = ?
        AND defect_id IS NULL
    ");

    foreach ($attachmentIds as $attachmentId) {
        $stmt->execute([
            $defectId,
            $attachmentId,
            $projectId,
            $userId
        ]);
    }

    // Record history.
    defect_add_history(
        $pdo,
        $projectId,
        $defectId,
        $userId,
        "reported",
        "open"
    );

    // Notify assignee.
    defect_notify(
        $pdo,
        $projectId,
        $assigneeId,
        $userId,
        $publicId,
        "A new defect has been assigned to you",
        $publicId . ": " . $data["title"]
    );

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        "reported",
        $publicId,
        $data["title"]
    );

    $defect = defect_full(
        $pdo,
        $projectId,
        $publicId,
        $member["capabilities"],
        $userId
    );

    $pdo->commit();

    json_response($defect, 201);

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to report the defect.",
        500
    );
}
