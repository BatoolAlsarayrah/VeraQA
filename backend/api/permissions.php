<?php

require_once __DIR__ . "/response.php";

function role_capabilities($role, $rules = [])
{
    $capabilities = match ($role) {
        "project-manager" => [
            "workspace", "upload", "approve", "edit",
            "test", "trace", "manage", "owner", "fix",
            "report", "approve-all", "ai", "draft-defect"
        ],

        "qa-lead" => [
            "workspace", "upload", "approve", "edit",
            "test", "trace", "manage",
            "report", "approve-all", "ai", "draft-defect"
        ],

        "qa-engineer" => [
            "workspace", "approve", "edit", "test", "trace",
            "report", "reanalyze", "draft-defect"
        ],

        "developer" => ["fix"],

        default => []
    };

    if (($rules["bulkApproval"] ?? true) === false) {
        $capabilities = array_diff(
            $capabilities,
            ["approve-all"]
        );
    }

    if (
        $role === "qa-engineer" &&
        ($rules["engineersReportDefects"] ?? true) === false
    ) {
        $capabilities = array_diff(
            $capabilities,
            ["report"]
        );
    }

    return array_values($capabilities);
}

function require_project_member($pdo, $projectId)
{
    if (!isset($_SESSION["user_id"])) {
        api_error("unauthorized", "You must be signed in.", 401);
    }

    $stmt = $pdo->prepare(
        "SELECT r.name AS role_name, p.rules
         FROM project_members pm
         JOIN roles r ON r.id = pm.role_id
         JOIN projects p ON p.id = pm.project_id
         WHERE pm.project_id = :project_id
         AND pm.user_id = :user_id"
    );

    $stmt->execute([
        "project_id" => $projectId,
        "user_id" => $_SESSION["user_id"]
    ]);

    $member = $stmt->fetch();

    if (!$member) {
        api_error("not_found", "Project not found.", 404);
    }

    $role = str_replace(" ", "-", strtolower($member["role_name"]));

    $rules = json_decode(
    $member["rules"] ?? "{}",
    true
) ?? [];

return [
    "role" => $role,
    "capabilities" => role_capabilities($role, $rules)
];
}

function require_capability($member, $capability)
{
    if (!in_array($capability, $member["capabilities"], true)) {
        api_error("forbidden", "You do not have permission to perform this action.", 403);
    }
}

function require_assigned_to_current_user($pdo, $assigneeId, $kind, $member = null)
{
    if (
        is_array($member) &&
        in_array("manage", $member["capabilities"] ?? [], true)
    ) {
        return;
    }

    if (
        $assigneeId === null ||
        (string) $assigneeId !== (string) $_SESSION["user_id"]
    ) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        api_error(
            "forbidden",
            "You can only review $kind assigned to you.",
            403
        );
    }
}
