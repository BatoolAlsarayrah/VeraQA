<?php

function password_reset_generate_token()
{
    return bin2hex(random_bytes(32));
}

function password_reset_hash($token)
{
    return hash("sha256", $token);
}

function password_reset_find(
    $pdo,
    $token,
    $lock = false
) {
    if (
        !is_string($token) ||
        !preg_match('/^[a-f0-9]{64}$/D', $token)
    ) {
        return null;
    }

    $sql = "
        SELECT id, user_id, expires_at
        FROM password_reset_tokens
        WHERE token_hash = ?
          AND used_at IS NULL
          AND expires_at > NOW()
        LIMIT 1
    ";

    if ($lock) {
        $sql .= " FOR UPDATE";
    }

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        password_reset_hash($token)
    ]);

    return $stmt->fetch() ?: null;
}

function password_reset_expired()
{
    api_error(
        "link_expired",
        "This link has expired.",
        410
    );
}

function password_reset_create($pdo, $userId)
{
    $token = password_reset_generate_token();

    $stmt = $pdo->prepare("
        INSERT INTO password_reset_tokens (
            user_id,
            token_hash,
            expires_at,
            used_at
        )
        VALUES (
            ?,
            ?,
            DATE_ADD(NOW(), INTERVAL 1 HOUR),
            NULL
        )
        ON DUPLICATE KEY UPDATE
            token_hash = VALUES(token_hash),
            expires_at = VALUES(expires_at),
            used_at = NULL,
            created_at = NOW()
    ");

    $stmt->execute([
        $userId,
        password_reset_hash($token)
    ]);

    return $token;
}