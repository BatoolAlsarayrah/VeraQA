<?php

function project_environments($pdo, $projectId)
{
    $stmt = $pdo->prepare("
        SELECT environments
        FROM projects
        WHERE id = ?
    ");

    $stmt->execute([$projectId]);

    $environments = json_decode(
        $stmt->fetchColumn() ?? "null",
        true
    );

    // Use configured environments when available.
if (is_array($environments) && !empty($environments)) {
            return array_values($environments);
    }

    // Fallback for projects created before settings.
    $stmt = $pdo->prepare("
        SELECT DISTINCT environment
        FROM test_runs
        WHERE project_id = ?
        ORDER BY environment ASC
    ");

    $stmt->execute([$projectId]);

    $environments = $stmt->fetchAll(PDO::FETCH_COLUMN);

    if (!empty($environments)) {
        return $environments;
    }

    // Default environment for new projects.
    return ["Testing, Chrome"];
}

function project_boolean_settings($stored, $defaults)
{
    $decoded = json_decode(
        $stored ?? "null",
        true
    );

    if (!is_array($decoded)) {
        return $defaults;
    }

    foreach ($defaults as $key => $value) {
        if (
            array_key_exists($key, $decoded) &&
            is_bool($decoded[$key])
        ) {
            $defaults[$key] = $decoded[$key];
        }
    }

    return $defaults;
}

function project_settings($pdo, $projectId)
{
    $stmt = $pdo->prepare("
        SELECT
            name,
            description,
            target_date,
            rules,
            ai_settings,
            language
        FROM projects
        WHERE id = ?
    ");

    $stmt->execute([$projectId]);

    $project = $stmt->fetch();

    if (!$project) {
        return null;
    }

    $prefixStmt = $pdo->prepare("SELECT project_prefix FROM project_id_prefixes WHERE project_id = ?");
    $prefixStmt->execute([$projectId]);
    $projectPrefix = $prefixStmt->fetchColumn();

    // Find the current project manager by role.
    $stmt = $pdo->prepare("
        SELECT
            u.id,
            u.first_name,
            u.last_name
        FROM project_members pm
        JOIN users u
            ON u.id = pm.user_id
        JOIN roles r
            ON r.id = pm.role_id
        WHERE pm.project_id = ?
          AND LOWER(
                REPLACE(
                    REPLACE(r.name, ' ', '-'),
                    '_',
                    '-'
                )
              ) = 'project-manager'
        ORDER BY u.id
        LIMIT 1
    ");

    $stmt->execute([$projectId]);

    $manager = $stmt->fetch();

    if (!$manager) {
        throw new RuntimeException(
            "Project manager is missing."
        );
    }

    $rules = project_boolean_settings(
        $project["rules"],
        [
            "bulkApproval" => true,
            "rejectReason" => true,
            "engineersReportDefects" => true
        ]
    );
    $rules["rejectReason"] = true;
    $ai = project_boolean_settings(
        $project["ai_settings"],
        [
            "flagVague" => true,
            "flagMissing" => true,
            "flagContradictions" => true,
            "suggestRewrites" => true
        ]
    );
$counts = [];

$tables = [
    "requirements" => "specifications",
    "testCases" => "test_cases",
    "runs" => "test_runs",
    "defects" => "defects"
];

foreach ($tables as $key => $table) {
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM $table WHERE project_id = ?"
    );

    $stmt->execute([$projectId]);

    $counts[$key] = (int) $stmt->fetchColumn();
}
    return [
        "name" => $project["name"],
        "description" => $project["description"] ?? "",
        "projectPrefix" => is_string($projectPrefix) ? $projectPrefix : "",
        "targetDate" => $project["target_date"],
        "prefixes" => [
            "requirement" => "REQ",
            "scenario" => "SC",
            "testCase" => "TC",
            "defect" => "BUG"
        ],
        "environments" => project_environments(
            $pdo,
            $projectId
        ),
        "rules" => $rules,
        "ai" => $ai,
        "language" => $project["language"],
        "counts" => $counts,
        "projectManager" => [
            "id" => (string) $manager["id"],
            "name" => trim(
                $manager["first_name"] . " " .
                $manager["last_name"]
            )
        ]
    ];
}

function project_prefixes_ensure_table($pdo)
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS project_id_prefixes (
        project_id INT NOT NULL,
        project_prefix VARCHAR(12) NOT NULL,
        PRIMARY KEY (project_id),
        CONSTRAINT project_id_prefixes_project_fk FOREIGN KEY (project_id)
            REFERENCES projects(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci");
}
