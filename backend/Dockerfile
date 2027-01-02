FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libonig-dev poppler-utils unzip \
    && docker-php-ext-install pdo_mysql mbstring \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN printf '%s\n' 'upload_max_filesize=50M' 'post_max_size=60M' > /usr/local/etc/php/conf.d/uploads.ini

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --prefer-dist \
    --no-interaction \
    --no-progress \
    --classmap-authoritative

COPY . /var/www/html

# Remove leading blank lines before PHP tags so session and CORS headers can be sent.
RUN find /var/www/html -name '*.php' -exec sed -i '1{/^[[:space:]]*$/d;}' {} +

# Create database.php inside the image and read credentials from environment variables.
RUN printf '%s\n' \
    '<?php' \
    '$host = getenv("VERAQA_DB_HOST") ?: "db";' \
    '$dbname = getenv("VERAQA_DB_NAME") ?: "graduationproject";' \
    '$username = getenv("VERAQA_DB_USER") ?: "root";' \
    '$password = getenv("VERAQA_DB_PASSWORD") ?: "";' \
    'try {' \
    '    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password, [' \
    '        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,' \
    '        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,' \
    '        PDO::MYSQL_ATTR_SSL_CA => "/etc/ssl/certs/ca-certificates.crt",' \
    '        PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT => true' \
    '    ]);' \
    '} catch (PDOException $e) {' \
    '    error_log($e->getMessage());' \
    '    http_response_code(500);' \
    '    header("Content-Type: application/json");' \
    '    echo json_encode(["error" => ["code" => "server_error", "message" => "Database connection failed."]]);' \
    '    exit;' \
    '}' > /var/www/html/config/database.php \
    && mkdir -p /var/veraqa-storage \
    && chown -R www-data:www-data /var/www/html /var/veraqa-storage \
    && find /var/www/html -type d -exec chmod 755 {} + \
    && find /var/www/html -type f -exec chmod 644 {} +

EXPOSE 80