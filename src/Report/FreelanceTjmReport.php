<?php

declare(strict_types=1);

namespace App\Report;

/**
 * TJM des freelances sur la sélection courante (par défaut la dernière campagne).
 */
class FreelanceTjmReport extends AbstractFreelanceTjmReport
{
    public function execute()
    {
        $this->addFreelanceTjmConditions($this->queryBuilder)
            ->select('response.freelanceTjm as tjm')
            ->addSelect('response.freelanceAverageWorkDayPerYear as workDays');

        $rows = $this->queryBuilder->fetchAllAssociative();

        $statistics = $this->computeStatistics(array_map(static fn (array $row) => (int) $row['tjm'], $rows));

        if (null === $statistics) {
            $this->data = [];

            return;
        }

        $statistics['work_days'] = self::median(array_map(static fn (array $row) => null === $row['workDays'] ? null : (int) $row['workDays'], $rows));

        $this->data = $statistics;
    }

    public function getName()
    {
        return 'freelance_tjm';
    }

    public function getWeight(): int
    {
        return 99;
    }
}
