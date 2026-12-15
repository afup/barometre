<?php

declare(strict_types=1);

namespace App\Tests;

use App\Filter\FilterCollection;
use App\Report\ReportCollection;
use App\ReportManager;
use Doctrine\DBAL\Connection;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ReportManagerTest extends TestCase
{
    public function testUnknownReportIsNotFound(): void
    {
        $manager = new ReportManager(
            $this->createStub(Connection::class),
            $this->createStub(FormInterface::class),
            new ReportCollection(),
            new FilterCollection(),
        );

        $this->expectException(NotFoundHttpException::class);

        $manager->getReport('n_existe_pas');
    }
}
