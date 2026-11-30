<?php

declare(strict_types=1);

namespace App\Report;

use App\RequestModifier\RequestModifierCollection;
use Symfony\Component\HttpFoundation\Request;

/**
 * Évolution du TJM des freelances, campagne par campagne.
 */
class FreelanceTjmEvolutionReport extends AbstractFreelanceTjmReport implements AlterableReportInterface
{
    public function __construct(
        private readonly RequestModifierCollection $requestModifierCollection,
        int $minResult = 10,
    ) {
        parent::__construct($minResult);
    }

    public function execute()
    {
        $this->addFreelanceTjmConditions($this->queryBuilder)
            ->select('campaign.name as campaign_name')
            ->addSelect('response.freelanceTjm as tjm')
            ->join('response', 'campaign', 'campaign', 'response.campaign_id = campaign.id')
            ->orderBy('campaign.name', 'asc');

        $valuesByCampaign = [];
        foreach ($this->queryBuilder->fetchAllAssociative() as $row) {
            $valuesByCampaign[$row['campaign_name']][] = (int) $row['tjm'];
        }

        $data = [];
        foreach ($valuesByCampaign as $campaignName => $values) {
            $statistics = $this->computeStatistics($values);

            if (null !== $statistics) {
                $data[$campaignName] = $statistics;
            }
        }

        $this->data = $data;
    }

    public function getName()
    {
        return 'freelance_tjm_evolution';
    }

    /**
     * Rapport enfant uniquement : n'apparaît pas dans le menu.
     */
    public function getWeight(): ?int
    {
        return null;
    }

    public function alterRequest(Request $request)
    {
        $this->requestModifierCollection->getModifier('filter_on_all_campaigns')->alterRequest($request);
    }
}
