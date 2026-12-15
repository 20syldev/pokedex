# Database image with the Pokémon already inside: for a host that has no ./database folder to mount.
FROM mariadb:11.4

COPY pokedex.sql /docker-entrypoint-initdb.d/
