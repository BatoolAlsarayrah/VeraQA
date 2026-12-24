<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/reports-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

// Prevent spreadsheet formula injection.
function reports_csv_safe($value)
{
    $value = (string) $value;

    if (preg_match('/^[\s]*[=+\-@]|^[\t\r\n]/u', $value)) {
        return "'" . $value;
    }

    return $value;
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");

    $coverage = reports_coverage(
        $pdo,
        $projectId
    );

    // Prepare the CSV before sending the response.
    $output = fopen("php://temp", "w+");

    if ($output === false) {
        throw new RuntimeException(
            "Unable to create CSV."
        );
    }

    fputcsv(
        $output,
        [
            "Requirement",
            "Title",
            "Scenarios",
            "Test cases",
            "Passed",
            "Open defects"
        ],
        ",",
        '"',
        ""
    );

    foreach ($coverage as $row) {

        fputcsv(
            $output,
            [
                reports_csv_safe(
                    $row["requirement"]["id"]
                ),
                reports_csv_safe(
                    $row["requirement"]["title"]
                ),
                $row["scenarios"],
                $row["testCases"],
                $row["passed"],
                $row["openDefects"]
            ],
            ",",
            '"',
            ""
        );
    }

    rewind($output);

    $csv = stream_get_contents($output);

    fclose($output);

    if ($csv === false) {
        throw new RuntimeException(
            "Unable to read CSV."
        );
    }

    $safeProjectId = preg_replace(
        '/[^a-zA-Z0-9_-]/',
        '',
        (string) $projectId
    );

    http_response_code(200);

    header("Content-Type: text/csv; charset=UTF-8");

    header(
        'Content-Disposition: attachment; filename="' .
        $safeProjectId .
        '-coverage.csv"'
    );

    header(
        "Access-Control-Expose-Headers: Content-Disposition"
    );

    header("Cache-Control: no-store");

    echo "\xEF\xBB\xBF" . $csv;

    exit;

} catch (Throwable $e) {

    error_log(
        "Reports CSV export error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "Unable to export project reports.",
        500
    );
}
