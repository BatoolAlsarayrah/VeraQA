<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "edit");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $title = $data["title"] ?? null;
    $type = $data["type"] ?? null;
    $precondition = $data["precondition"] ?? null;
    $testData = $data["testData"] ?? null;
    $steps = $data["steps"] ?? null;

    $fields = [];

    // Validate title.

    if (
        !is_string($title) ||
        trim($title) === "" ||
        mb_strlen(trim($title)) > 255
    ) {
        $fields["title"] =
            "Enter a title between 1 and 255 characters.";
    }

    // Validate test case type.

    if (!in_array(
        $type,
        ["normal", "wrong-input", "limit"],
        true
    )) {
        $fields["type"] = "Select a valid test case type.";
    }

    // Validate precondition.

    if (
        $precondition !== null &&
        (
            !is_string($precondition) ||
            strlen($precondition) > 65535
        )
    ) {
        $fields["precondition"] = "Invalid precondition.";
    }

    // Validate test data.

    $cleanTestData = [];

    if (
        !is_array($testData) ||
        !array_is_list($testData)
    ) {

        $fields["testData"] = "Test data must be an array.";

    } else {

        foreach ($testData as $item) {

            if (
                !is_array($item) ||
                !isset($item["label"], $item["value"]) ||
                !is_string($item["label"]) ||
                trim($item["label"]) === "" ||
                !is_string($item["value"])
            ) {
                $fields["testData"] =
                    "Each test data item requires a label and value.";

                break;
            }

            $cleanTestData[] = [
                "label" => trim($item["label"]),
                "value" => $item["value"]
            ];
        }
    }

    // Validate and number test steps.

    $cleanSteps = [];

    if (
        !is_array($steps) ||
        !array_is_list($steps) ||
        count($steps) === 0
    ) {

        $fields["steps"] = "At least one test step is required.";

    } else {

        foreach ($steps as $index => $step) {

            if (
                !is_array($step) ||
                !isset($step["action"], $step["expected"]) ||
                !is_string($step["action"]) ||
                !is_string($step["expected"]) ||
                trim($step["action"]) === "" ||
                trim($step["expected"]) === ""
            ) {
                $fields["steps"] =
                    "Each step requires an action and an expected result.";

                break;
            }

            $cleanSteps[] = [
                "n" => $index + 1,
                "action" => trim($step["action"]),
                "expected" => trim($step["expected"])
            ];
        }
    }

    if (!empty($fields)) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    $title = trim($title);

    if ($precondition !== null) {

        $precondition = trim($precondition);

        if ($precondition === "") {
            $precondition = null;
        }
    }

    $pdo->beginTransaction();

    // Lock the test case.

    $stmt = $pdo->prepare("
        SELECT id, status, rejection_reason
        FROM test_cases
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $testCase = $stmt->fetch();

    if (!$testCase) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test case not found.",
            404
        );
    }

    // Only approvers may edit approved test cases.

    if (
        $testCase["status"] === "approved" &&
        !in_array("approve", $member["capabilities"], true)
    ) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Only an approver can edit an approved test case.",
            409
        );
    }

    $newStatus = $testCase["status"];

    $rejectionReason = $testCase["rejection_reason"];

    $returnedToReview = false;

    // Editing a rejected test case returns it to review.

    if ($newStatus === "rejected") {

        $newStatus = "pending-review";

        $rejectionReason = null;

        $returnedToReview = true;
    }

    // Update the test case.

    $stmt = $pdo->prepare("
        UPDATE test_cases
        SET title = ?,
            type = ?,
            precondition = ?,
            test_data = ?,
            steps = ?,
            status = ?,
            rejection_reason = ?,
            updated_at = NOW()
        WHERE id = ?
        AND project_id = ?
    ");

    $stmt->execute([
        $title,
        $type,
        $precondition,
        json_encode($cleanTestData, JSON_THROW_ON_ERROR),
        json_encode($cleanSteps, JSON_THROW_ON_ERROR),
        $newStatus,
        $rejectionReason,
        $testCase["id"],
        $projectId
    ]);

    // Record the editing history.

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
        $testCase["id"],
        $userId,
        "edited",
        null
    ]);

    // Record the return to review when applicable.

    if ($returnedToReview) {

        $stmt->execute([
            $projectId,
            $testCase["id"],
            $userId,
            "returned-to-review",
            "Returned to review after editing."
        ]);
    }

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
        VALUES (
            ?, 'person', ?,
            'test-case', 'edited',
            'test-case', ?, ?
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $testCaseId,
        $title
    ]);

    $pdo->commit();

    // Return the full updated test case.

    $returnTestCaseDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Test case edit error: " . $e->getMessage());

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}