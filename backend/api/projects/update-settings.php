<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/settings-helpers.php";

/** @var string $projectId */

project_prefixes_ensure_table($pdo);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "SELECT id FROM projects WHERE id = ? FOR UPDATE"
    );

    $stmt->execute([$projectId]);

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "manage");

    $data = json_decode(file_get_contents("php://input"));

    if (!is_object($data)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Enter valid project settings.",
            422
        );
    }

    $current = project_settings($pdo, $projectId);

    $fields = [];
    $updates = [];

    $allowedFields = [
        "name",
        "description",
        "projectPrefix",
        "targetDate",
        "environments",
        "rules",
        "ai",
        "language"
    ];

    // Reject unsupported or read-only fields.
    foreach ($data as $key => $value) {
        if (!in_array($key, $allowedFields, true)) {
            $fields[$key] = "This field cannot be changed.";
        }
    }

    // Project name.
if (property_exists($data, "name")) {
    if (!is_string($data->name) || trim($data->name) === "") {
        $fields["name"] = "Give the project a name.";
    } elseif (mb_strlen(trim($data->name)) > 80) {
        $fields["name"] = "Keep it under 80 characters.";
    } else {
        $updates["name"] = trim($data->name);
    }
}

    $projectPrefix = null;
    if (property_exists($data, "projectPrefix")) {
        if (!is_string($data->projectPrefix)) {
            $fields["projectPrefix"] = "Use 2–12 letters and numbers, starting with a letter.";
        } else {
            $projectPrefix = strtoupper(trim($data->projectPrefix));
            if ($projectPrefix !== "" && !preg_match('/^[A-Z][A-Z0-9]{1,11}$/D', $projectPrefix)) {
                $fields["projectPrefix"] = "Use 2–12 letters and numbers, starting with a letter.";
            }
        }
    }

// Description.
if (property_exists($data, "description")) {
    if (
        !is_string($data->description) ||
        mb_strlen($data->description) > 240
    ) {
        $fields["description"] = "Keep it under 240 characters.";
    } else {
        $updates["description"] = trim($data->description);
    }
}

    // Target date.
    if (property_exists($data, "targetDate")) {
        $date = $data->targetDate;

        if ($date === null) {
            $updates["target_date"] = null;
        } elseif (
            is_string($date) &&
            preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date) &&
            checkdate(
                (int) substr($date, 5, 2),
                (int) substr($date, 8, 2),
                (int) substr($date, 0, 4)
            ) &&
            (int) substr($date, 0, 4) >= 1000
        ) {
            $updates["target_date"] = $date;
        } else {
            $fields["targetDate"] = "Enter a valid date.";
        }
    }

    // Test environments.
if (property_exists($data, "environments")) {
    if (
        !is_array($data->environments) ||
        empty($data->environments)
    ) {
        $fields["environments"] = "Keep at least one environment.";
    } else {
        $environments = [];
        $seen = [];

        foreach ($data->environments as $index => $environment) {
            $field = "environments.$index";

            if (
                !is_string($environment) ||
                trim($environment) === ""
            ) {
                $fields[$field] = "Name the environment.";
                continue;
            }

            $environment = trim($environment);

            if (mb_strlen($environment) > 80) {
                $fields[$field] = "Keep it under 80 characters.";
                continue;
            }

            $normalized = mb_strtolower($environment);

            if (in_array($normalized, $seen, true)) {
                $fields[$field] =
                    "That environment is already in the list.";
                continue;
            }

            $seen[] = $normalized;
            $environments[] = $environment;
        }

        $updates["environments"] = json_encode(
            $environments,
            JSON_THROW_ON_ERROR
        );
    }
}

    // Project rules and AI settings.
    $groups = [
        "rules" => "rules",
        "ai" => "ai_settings"
    ];

    foreach ($groups as $requestKey => $column) {

        if (!property_exists($data, $requestKey)) {
            continue;
        }

        if (!is_object($data->$requestKey)) {
            $fields[$requestKey] = "Enter valid settings.";
            continue;
        }

        $values = $current[$requestKey];

        foreach ($data->$requestKey as $key => $value) {
            if (
                !array_key_exists($key, $values) ||
                !is_bool($value)
            ) {
                $fields["$requestKey.$key"] =
                    "Choose a valid setting.";
            } else {
                $values[$key] = $value;
            }
        }

        $updates[$column] = json_encode(
            $values,
            JSON_THROW_ON_ERROR
        );
    }

    // Language.
    if (property_exists($data, "language")) {
        if (!in_array($data->language, ["en", "ar"], true)) {
            $fields["language"] = "Choose a valid language.";
        } else {
            $updates["language"] = $data->language;
        }
    }

    // Return validation errors before updating anything.
    if (!empty($fields)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            $fields
        );
    }

    // Update only the supplied fields.
    if (!empty($updates)) {
        $assignments = [];

        foreach ($updates as $column => $value) {
            $assignments[] = "$column = ?";
        }

        $sql = "UPDATE projects SET " .
            implode(", ", $assignments) .
            " WHERE id = ?";

        $parameters = array_values($updates);
        $parameters[] = $projectId;

        $stmt = $pdo->prepare($sql);
        $stmt->execute($parameters);
    }

    if ($projectPrefix !== null) {
        if ($projectPrefix === "") {
            $stmt = $pdo->prepare("DELETE FROM project_id_prefixes WHERE project_id = ?");
            $stmt->execute([$projectId]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO project_id_prefixes (project_id, project_prefix)
                VALUES (?, ?) ON DUPLICATE KEY UPDATE project_prefix = VALUES(project_prefix)");
            $stmt->execute([$projectId, $projectPrefix]);
        }
    }

    $settings = project_settings($pdo, $projectId);

    $pdo->commit();

    json_response($settings);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to update project settings.",
        500
    );
}
