<?php

declare(strict_types=1);

namespace App\Report;

/**
 * Range les rapports par thème, pour le menu mobile, l'accueil et la
 * navigation entre rapports. L'ordre des thèmes et des rapports est celui
 * de l'affichage.
 */
final class ReportCategories
{
    public const CATEGORIES = [
        'remuneration' => [
            'label' => 'Rémunération',
            'description' => 'Salaires, variable, TJM et satisfaction',
            'icon' => 'euro',
            'reports' => ['salary', 'experience_salary', 'gender', 'company_size_salary', 'speciality_salary', 'variable_salary', 'salary_satisfaction', 'freelance_tjm'],
        ],
        'profil' => [
            'label' => 'Profil des répondants',
            'description' => 'Âge, statut, poste, spécialités',
            'icon' => 'user',
            'reports' => ['age', 'status', 'job_title', 'speciality', 'experience_in_current_job', 'retraining', 'leave_job'],
        ],
        'entreprise' => [
            'label' => 'Entreprise et travail',
            'description' => 'Région, taille, type, télétravail',
            'icon' => 'building',
            'reports' => ['company_department', 'company_size', 'company_type', 'contract_work_duration_report', 'remote_usage'],
        ],
        'pratiques' => [
            'label' => 'Pratiques PHP',
            'description' => 'Versions de PHP, OS, veille, meetups',
            'icon' => 'code',
            'reports' => ['php_version', 'os_developpment', 'technological_watch', 'training_participation', 'meetup_participation'],
        ],
        'ia' => [
            'label' => 'IA générative',
            'description' => 'Usages, perception et impact de l’IA',
            'icon' => 'sparkles',
            'reports' => ['use_generative_ai', 'ai_usage_frequency', 'ai_usage_purpose', 'include_ai_in_project', 'ai_perception', 'ai_job_impact', 'ai_job_market_impact'],
        ],
    ];

    public const OTHER = 'autres';

    public static function categoryOf(string $reportName): string
    {
        foreach (self::CATEGORIES as $key => $category) {
            if (\in_array($reportName, $category['reports'], true)) {
                return $key;
            }
        }

        return self::OTHER;
    }
}
