<?php

declare(strict_types=1);

namespace App\Query;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Query\QueryBuilder as BaseQueryBuilder;

class QueryBuilder extends BaseQueryBuilder
{
    public function __construct(protected readonly Connection $connection)
    {
        parent::__construct($connection);
    }

    public function createTemporaryTable(string $tablename): void
    {
        $sql = \sprintf('CREATE TEMPORARY TABLE `%s` %s', $tablename, $this->getSQL());

        $this->connection->executeStatement($sql, $this->getParameters(), $this->getParameterTypes());
    }

    public function dropTemporaryTable(string $tablename): void
    {
        $sql = \sprintf('DROP TEMPORARY TABLE IF EXISTS `%s`', $tablename);

        $this->connection->executeStatement($sql);
    }
}
