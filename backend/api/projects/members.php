<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
/** @var string $projectId */
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    $canManage = in_array(
        "manage",
        $member["capabilities"],
        true
    );

    // Retrieve active project members.
    $stmt = $pdo->prepare(
        "SELECT u.id, u.first_name, u.last_name,
                u.email, r.name AS role_name
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         JOIN roles r ON r.id = pm.role_id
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
            "capabilities" => role_capabilities($role)
        ];

        // Additional information for managers.
        if ($canManage) {

            $assigned = 0;
            $done = 0;

            if ($role === "developer") {

                $stmt = $pdo->prepare(
                    "SELECT COUNT(*) AS assigned,
                            SUM(status IN ('fixed', 'closed')) AS done
                     FROM defects
                     WHERE project_id = ?
                     AND assignee_id = ?"
                );

                $stmt->execute([$projectId, $row["id"]]);
                $workload = $stmt->fetch();

                $assigned = (int) $workload["assigned"];
                $done = (int) $workload["done"];
                $unit = "defects";

            } else {

                // Count assigned requirements.
                $stmt = $pdo->prepare(
                    "SELECT COUNT(*) AS assigned,
                            SUM(status IN ('approved', 'rejected', 'declined')) AS done
                     FROM specifications
                     WHERE project_id = ?
                     AND assignee_id = ?"
                );

                $stmt->execute([$projectId, $row["id"]]);
                $workload = $stmt->fetch();

                $assigned += (int) $workload["assigned"];
                $done += (int) $workload["done"];

                // Count assigned tests in active runs.
                $stmt = $pdo->prepare(
                    "SELECT COUNT(*) AS assigned,
                            SUM(e.result != 'not-run') AS done
                     FROM test_run_entries e
                     JOIN test_runs r ON r.id = e.run_id
                     WHERE r.project_id = ?
                     AND r.status = 'active'
                     AND e.assignee_id = ?"
                );

                $stmt->execute([$projectId, $row["id"]]);
                $workload = $stmt->fetch();

                $assigned += (int) $workload["assigned"];
                $done += (int) $workload["done"];
                $unit = "items";
            }

            $item["email"] = $row["email"];
            $item["status"] = "active";

            $item["workload"] = [
                "assigned" => $assigned,
                "done" => $done,
                "unit" => $unit
            ];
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
                "status" => "invited",
                "workload" => [
                    "assigned" => 0,
                    "done" => 0,
                    "unit" => $invitation["role"] === "developer"
                        ? "defects"
                        : "items"
                ]
            ];
        }
    }

    json_response(["items" => $members]);

} catch (Throwable $e) {

    error_log("Project members error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}