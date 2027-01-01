<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/workload-helpers.php";
/** @var string $projectId */
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    $canManage = in_array(
        "manage",
        $member["capabilities"],
        true
    );

    // Retrieve active project members.
    $stmt = $pdo->prepare(
        "SELECT u.id, u.first_name, u.last_name,
            u.email, r.name AS role_name, p.rules,
            EXISTS (
                SELECT 1 FROM invitations i
                WHERE i.project_id = pm.project_id
                  AND i.invited_email = u.email
                  AND i.status = 'accepted'
            ) AS accepted_invitation
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         JOIN roles r ON r.id = pm.role_id
         JOIN projects p ON p.id = pm.project_id
         WHERE pm.project_id = ?"
    );

    $stmt->execute([$projectId]);

    $rows = $stmt->fetchAll();
    $members = [];

    foreach ($rows as $row) {

        $role = str_replace(
            " ",
            "-",
            strtolower($row["role_name"])
        );

        $item = [
            "id" => (string) $row["id"],
            "name" => $row["first_name"] . " " . $row["last_name"],
            "role" => $role,
            "capabilities" => role_capabilities(
                $role,
                json_decode($row["rules"] ?? "{}", true) ?? []
            ),
            "workload" => project_member_workload(
                $pdo,
                $projectId,
                $row["id"],
                $role
            )
        ];

                // Additional information for managers.
        if ($canManage) {

            $item["email"] = $row["email"];
            $item["status"] = (bool) $row["accepted_invitation"]
                ? "accepted"
                : "active";

        }

        $members[] = $item;
    }

    // Managers can also see pending invitations.
    if ($canManage) {

        $stmt = $pdo->prepare(
            "SELECT public_id, invited_email, role
             FROM invitations
             WHERE project_id = ?
             AND status = 'pending'"
        );

        $stmt->execute([$projectId]);

        foreach ($stmt->fetchAll() as $invitation) {

            $members[] = [
    "id" => $invitation["public_id"],
    "name" => $invitation["invited_email"],
    "email" => $invitation["invited_email"],
    "role" => $invitation["role"],
    "capabilities" => [],
    "status" => "invited"
];
        }
    }

    json_response(["items" => $members]);

} catch (Throwable $e) {

    error_log("Project members error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
