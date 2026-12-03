<?php

declare(strict_types=1);

namespace App\Report;

use Doctrine\DBAL\Query\QueryBuilder;

/**
 * A report.
 */
interface ReportInterface
{
    /**
     * Inject the Query updated with filter.
     */
    public function setQueryBuilder(QueryBuilder $queryBuilder);

    /**
     * Process the query.
     *
     * @return array
     */
    public function getData();

    /**
     * The report name (used for url).
     *
     * @return string
     */
    public function getName();

    /**
     * The report label (used for title & menu).
     *
     * @return string
     */
    public function getLabel();

    /**
     * The report has results.
     *
     * @return bool
     */
    public function hasResults();

    /**
     * Execute the report.
     */
    public function execute();

    public function getWeight(): ?int;

    /**
     * Whether groups with too few responses (see minResult) are hidden from this report.
     */
    public function hidesSmallGroups(): bool;

    /**
     * @return ReportInterface[]
     */
    public function getChildReports();

    /**
     * @return ReportInterface[]
     */
    public function setChildReports(array $childReports);
}
