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

    review_requirement(
        $pdo,
        $projectId,
        $requirementId,
        "approved"
    );

    // Return the full updated requirement.
    $returnRequirementDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Requirement approval error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}