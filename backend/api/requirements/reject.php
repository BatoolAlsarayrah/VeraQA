<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
require_once __DIR__ . "/review.php";

/** @var string $projectId */
/** @var string $requirementId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {

    api_error(
        "method_not_allowed",
        "This request method is not allowed.",
        405
    );
}

try {

    $member = require_project_member(
        $pdo,
        $projectId
    );

    require_capability($member, "approve");

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $reason = $data["reason"] ?? null;

    if (!is_string($reason) || trim($reason) === "") {

        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            [
                "reason" => "Write a reason before you reject it."
            ]
        );
    }

    $reason = trim($reason);

    if (strlen($reason) > 65535) {

        api_error(
            "validation",
            "The rejection reason is too long.",
            422,
            [
                "reason" => "Maximum reason size is 65,535 bytes."
            ]
        );
    }

    review_requirement(
        $pdo,
        $projectId,
        $requirementId,
        "rejected",
        $reason
    );

    // Return the full updated requirement.
    $returnRequirementDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Requirement rejection error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}