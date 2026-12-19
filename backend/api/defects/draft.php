
<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "test");

    // Check project-specific reporting permissions.
    $stmt = $pdo->prepare("
        SELECT rules
        FROM projects
        WHERE id = ?
    ");

    $stmt->execute([$projectId]);

    $project = $stmt->fetch();

    if (!$project) {
        api_error("not_found", "Project not found.", 404);
    }

    $rules = json_decode($project["rules"] ?? "{}", true) ?? [];

    if (
        $member["role"] === "qa-engineer" &&
        ($rules["engineersReportDefects"] ?? true) === false
    ) {
        api_error(
            "forbidden",
            "QA engineers cannot report defects in this project.",
            403
        );
    }

    // Read the request.
    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $source = $data["source"] ?? null;
    $actual = $data["actual"] ?? null;
    $fields = [];

    // Validate the source.
    if (
        !is_array($source) ||
        !is_int($source["run"] ?? null) ||
        $source["run"] < 1 ||
        !is_string($source["testCaseId"] ?? null) ||
        trim($source["testCaseId"]) === "" ||
        !is_int($source["step"] ?? null) ||
        $source["step"] < 1
    ) {
        $fields["source"] = "Invalid run, test case or step.";
    }

    // Validate the observed failure.
    if (
        !is_string($actual) ||
        trim($actual) === "" ||
        strlen($actual) > 65535
    ) {
        $fields["actual"] = "Provide a valid actual result.";
    }

    if ($fields) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    $actual = trim($actual);

    // Retrieve the test case and its execution.
    $stmt = $pdo->prepare("
        SELECT
            tc.title,
            tc.steps,
            tc.test_data,
            e.environment AS execution_environment,
            r.environment AS run_environment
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

    $row = $stmt->fetch();

    if (!$row) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            ["source" => "Invalid run or test case."]
        );
    }

    // Retrieve the defined test steps.
    $definedSteps = json_decode(
        $row["steps"],
        true,
        512,
        JSON_THROW_ON_ERROR
    );

    usort($definedSteps, function ($a, $b) {
        return $a["n"] <=> $b["n"];
    });

    $steps = [];
    $selectedStep = null;

    // Include actions up to the selected step.
    foreach ($definedSteps as $step) {
        if ((int)$step["n"] > $source["step"]) {
            break;
        }

        $steps[] = $step["action"];

        if ((int)$step["n"] === $source["step"]) {
            $selectedStep = $step;
            break;
        }
    }

    if ($selectedStep === null) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            ["source" => "The selected step does not exist."]
        );
    }

    // Retrieve test data.
    $testData = json_decode(
        $row["test_data"] ?? "[]",
        true,
        512,
        JSON_THROW_ON_ERROR
    ) ?? [];

    // Generate a preliminary title from the observed failure.
    $title = preg_replace('/\s+/u', ' ', $actual);

    $title = mb_substr($title, 0, 255);

    // Use the recorded environment or the run default.
    $environment = $row["execution_environment"]
        ?? $row["run_environment"];

    // Return the draft without creating a defect.
    json_response([
        "title" => $title,
        "severity" => "medium",
        "assigneeId" => null,
        "steps" => $steps,
        "expected" => $selectedStep["expected"],
        "actual" => $actual,
        "environment" => $environment,
        "testData" => $testData,
        "attachmentIds" => [],
        "source" => [
            "run" => $source["run"],
            "testCaseId" => $source["testCaseId"],
            "step" => $source["step"]
        ]
    ], 200);

} catch (Throwable $e) {
    error_log("Defect draft error: " . $e->getMessage());

    api_error(
        "server_error",
        "Unable to generate the defect draft.",
        500
    );
}
