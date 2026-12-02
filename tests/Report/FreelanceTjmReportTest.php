<?php

declare(strict_types=1);

namespace App\Tests\Report;

use App\Report\AbstractFreelanceTjmReport;
use PHPUnit\Framework\TestCase;

class FreelanceTjmReportTest extends TestCase
{
    public function testPercentileOnOddList(): void
    {
        $values = [400, 450, 500, 550, 600];

        $this->assertSame(450.0, AbstractFreelanceTjmReport::percentile($values, 25));
        $this->assertSame(500.0, AbstractFreelanceTjmReport::percentile($values, 50));
        $this->assertSame(550.0, AbstractFreelanceTjmReport::percentile($values, 75));
    }

    public function testPercentileInterpolatesOnEvenList(): void
    {
        $values = [400, 500, 600, 700];

        $this->assertSame(550.0, AbstractFreelanceTjmReport::percentile($values, 50));
        $this->assertSame(475.0, AbstractFreelanceTjmReport::percentile($values, 25));
    }

    public function testPercentileOnSingleValue(): void
    {
        $this->assertSame(500.0, AbstractFreelanceTjmReport::percentile([500], 50));
    }

    public function testPercentileRefusesEmptyList(): void
    {
        $this->expectException(\InvalidArgumentException::class);

        AbstractFreelanceTjmReport::percentile([], 50);
    }

    public function testStatisticsUseSameIndicatorsAsSalaries(): void
    {
        $report = new class(5) extends AbstractFreelanceTjmReport {
            public function execute(): void
            {
            }

            public function getName(): string
            {
                return 'test';
            }

            public function compute(array $values): ?array
            {
                return $this->computeStatistics($values);
            }
        };

        $this->assertSame(
            ['count' => 5, 'avg' => 520, 'per_10' => 440, 'median' => 500, 'per_90' => 600],
            $report->compute([600, 400, 500, 500, 600]),
        );
        $this->assertNull($report->compute([500, 600]));
    }
}
