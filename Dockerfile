# Step 9: the recipe of the image of your application.
# Level: ★ easy. Instructions: step 9 page, section given in each TODO.

FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql

# Only public/ is served: the code and the settings next to it have no address. No .htaccess file is read: the root
# one is for XAMPP, and docker/apache.conf includes the short addresses of public/.htaccess.
RUN sed -i 's!/var/www/html!/var/www/html/public!' /etc/apache2/sites-available/000-default.conf \
    && sed -i 's!AllowOverride All!AllowOverride None!' /etc/apache2/conf-available/docker-php.conf \
    && a2enmod rewrite headers

COPY . /var/www/html/

COPY docker/config.docker.php /var/www/html/config.php
COPY docker/apache.conf /etc/apache2/conf-enabled/pokedex.conf
