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
}
