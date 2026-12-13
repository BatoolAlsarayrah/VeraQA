<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $defectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

try {
    $member = require_project_member($pdo, $projectId);

    $defect = defect_full(
        $pdo,
        $projectId,
        $defectId,
        $member["capabilities"],
        $_SESSION["user_id"]
    );

    if ($defect === null) {
        api_error(
            "not_found",
            "Defect not found.",
            404
        );
    }

    json_response($defect);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to load the defect.",
        500
    );
}