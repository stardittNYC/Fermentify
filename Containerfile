FROM docker.io/library/php:8.3-apache

RUN docker-php-ext-install mysqli opcache \
    && a2enmod deflate expires headers

RUN printf '%s\n' \
    '<IfModule mod_deflate.c>' \
    '    AddOutputFilterByType DEFLATE text/html text/plain text/css application/javascript image/svg+xml application/json' \
    '</IfModule>' \
    '' \
    '<Directory "/var/www/html/assets">' \
    '    <IfModule mod_expires.c>' \
    '        ExpiresActive On' \
    '        ExpiresDefault "access plus 7 days"' \
    '    </IfModule>' \
    '    <IfModule mod_headers.c>' \
    '        Header set Cache-Control "public, max-age=604800"' \
    '    </IfModule>' \
    '</Directory>' \
    > /etc/apache2/conf-available/performance.conf \
    && a2enconf performance

WORKDIR /var/www/html
COPY . /var/www/html

EXPOSE 80
