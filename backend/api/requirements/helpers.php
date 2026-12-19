<?php

function requirement_summary_sql()
{
    return "SELECT
                s.*,
                u.first_name AS assignee_first_name,
                u.last_name AS assignee_last_name,
                (
                    SELECT COUNT(*)
                    FROM requirement_findings f
                    WHERE f.requirement_id = s.id
                    AND f.is_resolved = 0
                ) AS open_findings
            FROM specifications s
            LEFT JOIN users u ON u.id = s.assignee_id";
}

function requirement_status($status)
{
    return match ($status) {
        "pending" => "pending-review",
        "declined" => "rejected",
        default => $status
    };
}

function requirement_summary($row)
{
    $assignee = null;

    if ($row["assignee_id"] !== null) {
        $assignee = [
            "id" => (string) $row["assignee_id"],
            "name" => trim(
                $row["assignee_first_name"] . " " .
                $row["assignee_last_name"]
            )
        ];
    }

    return [
        "id" => $row["public_id"],
        "title" => $row["title"],
        "text" => $row["description"],
        "section" => $row["source_section"] ?? $row["category"] ?? "",
        "status" => requirement_status($row["status"]),
        "priority" => $row["priority"],
        "openFindings" => (int) $row["open_findings"],
        "assignee" => $assignee
    ];
}

function requirement_utc_date($value)
{
    if ($value === null) {
        return null;
    }

    $date = new DateTime(
        $value,
        new DateTimeZone("Asia/Amman")
    );

    $date->setTimezone(new DateTimeZone("UTC"));

    return $date->format("Y-m-d\TH:i:s.v\Z");
}