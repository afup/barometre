<?php

declare(strict_types=1);

namespace App\Twig\Extension;

use App\Filtering\Context;
use App\Report\ReportCategories;
use App\Report\ReportCollection;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;

/**
 * Rapports rangés par thème (menu mobile, accueil) et rapports précédent et
 * suivant. Les liens gardent les filtres en cours, comme le menu principal.
 */
class ReportNavigationExtension extends AbstractExtension
{
    private ?array $groups = null;

    public function __construct(
        private readonly ReportCollection $reports,
        private readonly Context $context,
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction('report_groups', $this->groups(...)),
            new TwigFunction('report_category', $this->category(...)),
            new TwigFunction('report_neighbours', $this->neighbours(...)),
        ];
    }

    /**
     * @return list<array{key: string, label: string, description: string, icon: string, reports: list<array{name: string, label: string, url: string}>}>
     */
    public function groups(): array
    {
        if (null !== $this->groups) {
            return $this->groups;
        }

        $byCategory = [];
        foreach ($this->reports as $report) {
            // Les rapports sans poids (évolutions, sous-rapports) ne sont pas dans le menu
            if (null === $report->getWeight()) {
                continue;
            }
            $byCategory[ReportCategories::categoryOf($report->getName())][$report->getName()] = $report;
        }

        $categories = ReportCategories::CATEGORIES + [
            ReportCategories::OTHER => ['label' => 'Autres résultats', 'description' => '', 'icon' => 'chart', 'reports' => []],
        ];

        $filters = $this->context->getParameters();
        $groups = [];
        foreach ($categories as $key => $category) {
            $reports = $byCategory[$key] ?? [];
            if ([] === $reports) {
                continue;
            }

            // L'ordre du thème d'abord, puis les rapports qu'il ne cite pas
            $ordered = array_merge(array_flip(array_intersect($category['reports'], array_keys($reports))), $reports);

            $items = [];
            foreach ($ordered as $name => $report) {
                $parameters = ['reportName' => $name];
                if (\count($filters) > 0) {
                    $parameters['filter'] = $filters;
                }
                $items[] = [
                    'name' => $name,
                    'label' => $report->getLabel(),
                    'url' => $this->urlGenerator->generate('afup_barometre_report', $parameters),
                ];
            }

            $groups[] = [
                'key' => $key,
                'label' => $category['label'],
                'description' => $category['description'],
                'icon' => $category['icon'],
                'reports' => $items,
            ];
        }

        return $this->groups = $groups;
    }

    /**
     * @return array{key: string, label: string}|null
     */
    public function category(string $reportName): ?array
    {
        foreach ($this->groups() as $group) {
            foreach ($group['reports'] as $report) {
                if ($report['name'] === $reportName) {
                    return ['key' => $group['key'], 'label' => $group['label']];
                }
            }
        }

        return null;
    }

    /**
     * @return array{previous: array{name: string, label: string, url: string}|null, next: array{name: string, label: string, url: string}|null}
     */
    public function neighbours(string $reportName): array
    {
        $flat = array_merge(...array_map(static fn (array $group): array => $group['reports'], $this->groups()));
        $names = array_column($flat, 'name');
        $index = array_search($reportName, $names, true);

        if (false === $index) {
            return ['previous' => null, 'next' => null];
        }

        return [
            'previous' => $flat[$index - 1] ?? null,
            'next' => $flat[$index + 1] ?? null,
        ];
    }
}
