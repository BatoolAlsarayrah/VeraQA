<?php

function notification_settings_defaults()
{
    return [
        "analysis-ready" => true,
        "test-failed" => true,
        "defect-reopened" => true,
        "member-joined" => true,
        "defect-assigned" => true,
        "fix-failed-retest" => true,
        "fix-closed" => true,
        "tests-assigned" => true,
        "retest-ready" => true,
        "review-decision" => true,
        "run-started" => false
    ];
}

function notification_settings_get($pdo, $userId)
{
    $settings = notification_settings_defaults();

    $stmt = $pdo->prepare("
        SELECT email_settings
        FROM user_notification_settings
        WHERE user_id = ?
    ");

    $stmt->execute([$userId]);

    $row = $stmt->fetch();

    if (!$row) {
        return $settings;
    }

    $stored = json_decode(
        $row["email_settings"],
        true
    );

    if (is_array($stored)) {
        foreach ($settings as $key => $default) {
            if (
                array_key_exists($key, $stored) &&
                is_bool($stored[$key])
            ) {
                $settings[$key] = $stored[$key];
            }
        }
    }

    return $settings;
}

function notification_settings_save(
    $pdo,
    $userId,
    $settings
) {
    $stmt = $pdo->prepare("
        INSERT INTO user_notification_settings
            (user_id, email_settings, updated_at)
        VALUES (?, ?, NOW())
        ON DUPLICATE KEY UPDATE
            email_settings = VALUES(email_settings),
            updated_at = NOW()
    ");

    $stmt->execute([
        $userId,
        json_encode(
            $settings,
            JSON_THROW_ON_ERROR
        )
    ]);
}

function notification_email_enabled(
    $pdo,
    $userId,
    $event
) {
    $settings = notification_settings_get(
        $pdo,
        $userId
    );

    return $settings[$event] ?? false;
}