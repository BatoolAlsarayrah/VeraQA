<?php

require_once __DIR__ . "/storage.php";

define("MAIL_DIRECTORY", STORAGE_DIRECTORY . "/mail");

function mail_setting($name, $default = "")
{
    $value = getenv($name);

    return $value === false ? $default : trim($value);
}

function password_reset_link($token)
{
    $baseUrl = rtrim(
        mail_setting("VERAQA_APP_URL", "http://localhost:5173"),
        "/"
    );

    if (
        filter_var($baseUrl, FILTER_VALIDATE_URL) === false ||
        !in_array(
            strtolower((string) parse_url($baseUrl, PHP_URL_SCHEME)),
            ["http", "https"],
            true
        )
    ) {
        throw new RuntimeException("VERAQA_APP_URL must be a valid HTTP(S) URL.");
    }

    return $baseUrl . "/reset-password/" . rawurlencode($token);
}

function password_reset_email_content($link)
{
    $safeLink = htmlspecialchars($link, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");

    return [
        "subject" => "Reset your VeraQA password",
        "text" =>
            "A password reset was requested for your VeraQA account.\n\n"
            . "Reset your password using this link:\n"
            . $link . "\n\n"
            . "This link expires in one hour and can only be used once.\n\n"
            . "If you did not request a password reset, you can ignore this message.",
        "html" =>
            "<!doctype html><html><body style=\"margin:0;background:#f6f5fa;"
            . "font-family:Arial,sans-serif;color:#29263d;padding:32px\">"
            . "<main style=\"max-width:520px;margin:auto;background:#fff;"
            . "border:1px solid #e5e1ef;border-radius:12px;padding:32px\">"
            . "<h1 style=\"font-size:22px;margin:0 0 16px\">Reset your VeraQA password</h1>"
            . "<p>A password reset was requested for your VeraQA account.</p>"
            . "<p><a href=\"" . $safeLink . "\" style=\"display:inline-block;"
            . "background:#5040a5;color:#fff;text-decoration:none;padding:12px 18px;"
            . "border-radius:8px;font-weight:600\">Choose a new password</a></p>"
            . "<p style=\"font-size:14px;color:#625d78\">This link expires in one hour "
            . "and can only be used once.</p>"
            . "<p style=\"font-size:14px;color:#625d78\">If you did not request a "
            . "password reset, you can ignore this message.</p>"
            . "</main></body></html>",
    ];
}

function send_password_reset_email($email, $token)
{
    $link = password_reset_link($token);
    $content = password_reset_email_content($link);
    $mode = strtolower(mail_setting("MAIL_MODE", "local"));

    if ($mode === "local") {
        if (!is_dir(MAIL_DIRECTORY)) {
            if (
                !mkdir(MAIL_DIRECTORY, 0700, true) &&
                !is_dir(MAIL_DIRECTORY)
            ) {
                throw new RuntimeException("Unable to create mail directory.");
            }
        }

        $file = MAIL_DIRECTORY
            . "/password-reset-"
            . bin2hex(random_bytes(16))
            . ".txt";

        $message =
            "To: " . $email . "\n"
            . "Subject: " . $content["subject"] . "\n\n"
            . $content["text"];

        if (file_put_contents($file, $message, LOCK_EX) === false) {
            throw new RuntimeException("Unable to save reset email.");
        }

        chmod($file, 0600);
        return;
    }

    if ($mode !== "smtp") {
        throw new RuntimeException("MAIL_MODE must be either local or smtp.");
    }

    $host = mail_setting("MAIL_HOST");
    $username = mail_setting("MAIL_USERNAME");
    $password = getenv("MAIL_PASSWORD");
    $fromAddress = mail_setting("MAIL_FROM_ADDRESS", $username);
    $fromName = mail_setting("MAIL_FROM_NAME", "VeraQA");
    $port = filter_var(
        mail_setting("MAIL_PORT", "587"),
        FILTER_VALIDATE_INT,
        ["options" => ["min_range" => 1, "max_range" => 65535]]
    );
    $encryption = strtolower(mail_setting("MAIL_ENCRYPTION", "tls"));

    if (
        $host === "" ||
        $username === "" ||
        $password === false ||
        $password === "" ||
        $fromAddress === "" ||
        $port === false
    ) {
        throw new RuntimeException("SMTP mail settings are incomplete.");
    }

    if (!in_array($encryption, ["tls", "ssl"], true)) {
        throw new RuntimeException("MAIL_ENCRYPTION must be tls or ssl.");
    }

    $autoload = __DIR__ . "/../vendor/autoload.php";
    if (!is_file($autoload)) {
        throw new RuntimeException("PHPMailer is not installed in the backend image.");
    }
    require_once $autoload;

    $mailer = new \PHPMailer\PHPMailer\PHPMailer(true);
    $mailer->isSMTP();
    $mailer->Host = $host;
    $mailer->Port = $port;
    $mailer->SMTPAuth = true;
    $mailer->Username = $username;
    $mailer->Password = $password;
    $mailer->SMTPSecure = $encryption === "ssl"
        ? \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS
        : \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mailer->Timeout = 20;
    $mailer->SMTPDebug = \PHPMailer\PHPMailer\SMTP::DEBUG_OFF;
    $mailer->CharSet = "UTF-8";
    $mailer->setFrom($fromAddress, $fromName);
    $mailer->addAddress($email);
    $mailer->isHTML(true);
    $mailer->Subject = $content["subject"];
    $mailer->Body = $content["html"];
    $mailer->AltBody = $content["text"];
    $mailer->send();
}
