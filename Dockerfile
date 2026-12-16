# Step 9: the recipe of the image of your application.
# Level: ★ easy. Instructions: step 9 page, section given in each TODO.

FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql

# Only public/ is served: the code and the settings next to it have no address. No .htaccess is read: the one of the
# repository is for XAMPP, and compose.yaml mounts it here with the rest of the folder.
RUN sed -i 's!/var/www/html!/var/www/html/public!' /etc/apache2/sites-available/000-default.conf \
    && sed -i 's!AllowOverride All!AllowOverride None!' /etc/apache2/conf-available/docker-php.conf

COPY . /var/www/html/

COPY docker/config.docker.php /var/www/html/config.php
