<?php

function job_utc_date($value)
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

function format_job($row)
{
    $job = [
        "id" => $row["public_id"],
        "projectId" => (string) $row["project_id"],
        "kind" => $row["kind"],
        "status" => $row["status"],
        "step" => (int) $row["current_step"],
        "steps" => json_decode($row["steps"] ?? "[]", true),
        "progress" => (float) $row["progress"],
        "startedAt" => job_utc_date($row["started_at"]),
        "finishedAt" => job_utc_date($row["finished_at"]),
        "error" => json_decode($row["error"] ?? "null", true),
        "result" => json_decode($row["result"] ?? "null", true)
    ];

    if ($row["kind"] === "analysis") {

        $storedFiles = json_decode(
            $row["files"] ?? "[]",
            true
        );

        $fileNames = [];

        foreach ($storedFiles as $file) {

            if (($file["source"] ?? null) === "upload") {
                $fileNames[] = $file["name"];
            }

            if (($file["source"] ?? null) === "reanalyze") {
                $fileNames[] = $file["requirementId"];
                $job["items"][] = $file["requirementId"];
            }
        }

        $job["files"] = $fileNames;

    } else {

        $job["items"] = json_decode($row["files"] ?? "[]", true) ?? [];
    }

    return $job;
}