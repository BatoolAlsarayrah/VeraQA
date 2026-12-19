<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $scenarioId */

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

    $title = $data["title"] ?? null;
    $description = $data["description"] ?? null;
    $precondition = $data["precondition"] ?? null;
    $type = $data["type"] ?? null;
    $testData = $data["testData"] ?? null;

    $fields = [];

    // Validate title.

    if (
        !is_string($title) ||
        trim($title) === "" ||
        mb_strlen(trim($title)) > 255
    ) {
        $fields["title"] = "Enter a valid title.";
    }

    // Validate description.

    if (
        !is_string($description) ||
        trim($description) === "" ||
        strlen(trim($description)) > 65535
    ) {
        $fields["description"] = "Enter a valid description.";
    }

    // Validate precondition.

    if (
        $precondition !== null &&
        (
            !is_string($precondition) ||
            strlen(trim($precondition)) > 65535
        )
    ) {
        $fields["precondition"] = "Enter a valid precondition.";
    }

    // Validate scenario type.

    if (!in_array($type, ["positive", "negative"], true)) {
        $fields["type"] = "Select a valid scenario type.";
    }

    // Validate test data.

    if (!is_array($testData) || !array_is_list($testData)) {

        $fields["testData"] = "Enter valid test data.";

    } else {

        foreach ($testData as $i => $item) {

            if (!is_array($item)) {
                $fields["testData.$i"] = "Invalid test data entry.";
                continue;
            }

            if (
                !isset($item["label"]) ||
                !is_string($item["label"]) ||
                trim($item["label"]) === ""
            ) {
                $fields["testData.$i.label"] = "Enter a label.";
            }

            if (
                !array_key_exists("value", $item) ||
                !is_string($item["value"])
            ) {
                $fields["testData.$i.value"] = "Enter a valid value.";
            }
        }
    }

    if (!empty($fields)) {
        api_error(
            "validation",
            "Invalid scenario data.",
            422,
            $fields
        );
    }

    $title = trim($title);
    $description = trim($description);

    if ($precondition !== null) {
        $precondition = trim($precondition);

        if ($precondition === "") {
            $precondition = null;
        }
    }

    $cleanTestData = [];

    foreach ($testData as $item) {
        $cleanTestData[] = [
            "label" => trim($item["label"]),
            "value" => $item["value"]
        ];
    }

    $pdo->beginTransaction();

    // Find and lock the scenario.

    $stmt = $pdo->prepare("
        SELECT id, status, rejection_reason
        FROM scenarios
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId, $scenarioId]);

    $scenario = $stmt->fetch();

    if (!$scenario) {
        $pdo->rollBack();

        api_error("not_found", "Scenario not found.", 404);
    }

    $internalId = $scenario["id"];
    $currentStatus = $scenario["status"];

    // Only approvers can edit approved scenarios.

    if (
        $currentStatus === "approved" &&
        !in_array("approve", $member["capabilities"], true)
    ) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "Only an approver can edit an approved scenario.",
            409
        );
    }

    $newStatus = $currentStatus;
    $rejectionReason = $scenario["rejection_reason"];

    // Editing a rejected scenario returns it to review.

    if ($currentStatus === "rejected") {
        $newStatus = "pending-review";
        $rejectionReason = null;
    }

    // Update the scenario.

    $stmt = $pdo->prepare("
        UPDATE scenarios
        SET title = ?,
            description = ?,
            precondition = ?,
            type = ?,
            test_data = ?,
            status = ?,
            rejection_reason = ?,
            updated_at = NOW()
        WHERE id = ?
    ");

    $stmt->execute([
        $title,
        $description,
        $precondition,
        $type,
        json_encode($cleanTestData, JSON_THROW_ON_ERROR),
        $newStatus,
        $rejectionReason,
        $internalId
    ]);

    // Record editing history.

    $stmt = $pdo->prepare("
        INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            note,
            created_at
        )
        VALUES (
            ?, 'scenario', ?, 'person',
            ?, 'edited', NULL, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $internalId,
        $userId
    ]);

    // Record automatic return to review.

    if ($currentStatus === "rejected") {

        $stmt = $pdo->prepare("
            INSERT INTO item_history (
                project_id,
                item_type,
                item_id,
                actor_type,
                actor_id,
                action,
                note,
                created_at
            )
            VALUES (
                ?, 'scenario', ?, 'person',
                ?, 'returned-to-review',
                'Returned to review after editing.',
                NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $internalId,
            $userId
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
            item_title,
            created_at
        )
        VALUES (
            ?, 'person', ?, 'scenario',
            'edited', 'scenario', ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $scenarioId,
        $title
    ]);

    $pdo->commit();

    $returnScenarioDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Scenario edit error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}