.PHONY: init vendors asset_install docker-up data_dirs phpstan cs-check cs-fix deploy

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

docker-up: data_dirs docker-compose.override.yml
	docker compose up -d --wait db

data_dirs: docker/data docker/data/composer

docker/data:
	mkdir -p docker/data

docker/data/composer: docker/data
	mkdir -p docker/data/composer

docker-compose.override.yml:
	cp docker-compose.override.yml-dist docker-compose.override.yml

tools/phpstan/vendor:
	composer install -d tools/phpstan

tools/php-cs-fixer/vendor:
	composer install -d tools/php-cs-fixer

phpstan: vendor tools/phpstan/vendor
	php bin/console cache:warmup --env=dev
	tools/phpstan/vendor/bin/phpstan analyse --memory-limit=1G

cs-check: tools/php-cs-fixer/vendor
	tools/php-cs-fixer/vendor/bin/php-cs-fixer fix --diff --dry-run

cs-fix: tools/php-cs-fixer/vendor
	tools/php-cs-fixer/vendor/bin/php-cs-fixer fix

deploy:
	php bin/console doctrine:migrations:migrate --env=prod --no-interaction
	php bin/console tailwind:build --minify --env=prod
	php bin/console asset-map:compile --env=prod
