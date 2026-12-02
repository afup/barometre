<?php

declare(strict_types=1);

namespace App\Report;

use App\Enums\StatusEnums;
use Doctrine\DBAL\Query\QueryBuilder;

/**
 * Base commune aux rapports sur le TJM des freelances.
 *
 * Le TJM et le nombre de jours travaillés par an sont demandés aux freelances depuis 2019.
 * On publie les mêmes indicateurs que pour les salaires (moyenne, 10e percentile, médiane,
 * 90e percentile), et seulement à partir de minResult réponses vu la taille de l'échantillon.
 */
abstract class AbstractFreelanceTjmReport extends AbstractReport
{
    /**
     * Bornes de plausibilité : quelques réponses contiennent des saisies manifestement erronées
     * (ex. 50 € ou un montant annuel saisi à la place du TJM).
     */
    public const MIN_TJM = 100;
    public const MAX_TJM = 3000;

    protected function addFreelanceTjmConditions(QueryBuilder $queryBuilder): QueryBuilder
    {
        return $queryBuilder
            ->andWhere('response.status = :freelanceStatus')
            ->andWhere('response.freelanceTjm BETWEEN :minTjm AND :maxTjm')
            ->setParameter('freelanceStatus', StatusEnums::FREELANCE)
            ->setParameter('minTjm', self::MIN_TJM)
            ->setParameter('maxTjm', self::MAX_TJM);
    }

    /**
     * @param list<int|float> $values
     *
     * @return array{count: int, avg: int, per_10: int, median: int, per_90: int}|null
     */
    protected function computeStatistics(array $values): ?array
    {
        if ([] === $values || \count($values) < $this->minResult) {
            return null;
        }

        sort($values);

        return [
            'count' => \count($values),
            'avg' => (int) round(array_sum($values) / \count($values)),
            'per_10' => (int) round(self::percentile($values, 10)),
            'median' => (int) round(self::percentile($values, 50)),
            'per_90' => (int) round(self::percentile($values, 90)),
        ];
    }

    /**
     * Percentile par interpolation linéaire (même méthode que PERCENTILE.INCLUS des tableurs).
     *
     * @param list<int|float> $sortedValues valeurs triées par ordre croissant
     */
    public static function percentile(array $sortedValues, float $percentile): float
    {
        $count = \count($sortedValues);

        if (0 === $count) {
            throw new \InvalidArgumentException('Cannot compute a percentile on an empty list');
        }

        $rank = ($percentile / 100) * ($count - 1);
        $lower = (int) floor($rank);
        $upper = (int) ceil($rank);

        if ($lower === $upper) {
            return (float) $sortedValues[$lower];
        }

        return $sortedValues[$lower] + ($rank - $lower) * ($sortedValues[$upper] - $sortedValues[$lower]);
    }

    /**
     * @param list<int|float|null> $values
     */
    protected static function median(array $values): ?int
    {
        $values = array_values(array_filter($values, static fn ($value) => null !== $value && $value > 0));

        if ([] === $values) {
            return null;
        }

        sort($values);

        return (int) round(self::percentile($values, 50));
    }
}
