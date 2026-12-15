.PHONY: vendors data_dirs cs-fix

CURRENT_UID ?= $(shell id -u)

init:
	make vendors
	php bin/console tailwind:build
	php bin/console doctrine:schema:update --force
	php -d "memory_limit=-1" bin/console doctrine:fixtures:load --no-interaction

vendors: vendor

vendor:
	composer install

asset_install:
	php bin/console importmap:install
	php bin/console tailwind:build

docker-up: data_dirs
	docker compose up -d db

data_dirs: docker/data docker/data/composer

docker/data:
	mkdir -p docker/data

docker/data/composer: docker/data
	mkdir -p docker/data/composer

docker-compose.override.yml:
	cp docker-compose.override.yml-dist docker-compose.override.yml

cs-fix:
	docker run --rm -it -w=/app -v ${PWD}:/app oskarstark/php-cs-fixer-ga:latest

deploy:
	php bin/console doctrine:migrations:migrate --env=prod --no-interaction
	php bin/console tailwind:build --minify --env=prod
	php bin/console asset-map:compile --env=prod
