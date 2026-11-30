<?php

declare(strict_types=1);

namespace App\Twig\Extension;

use Symfony\Component\Finder\Finder;
use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;

/**
 * Resolves the hashed file name produced by Grunt (e.g. css/main.1a2b3c.css)
 * for a given asset path. Replaces agallou/grunt-hash-assets-bundle, which is
 * not compatible with Symfony 8.
 */
class GruntAssetExtension extends AbstractExtension
{
    public function __construct(
        private readonly string $assetsDir,
        private readonly string $basePath,
    ) {
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction('grunt_asset', $this->gruntAsset(...)),
        ];
    }

    public function gruntAsset(string $filename): string
    {
        $pattern = \sprintf(
            '%s*.%s',
            pathinfo($filename, \PATHINFO_FILENAME),
            pathinfo($filename, \PATHINFO_EXTENSION),
        );
        $subDir = pathinfo($filename, \PATHINFO_DIRNAME);

        $files = iterator_to_array(
            (new Finder())->files()->name($pattern)->in($this->assetsDir.'/'.$subDir),
            false,
        );

        if ([] === $files) {
            throw new \RuntimeException(\sprintf('Asset file "%s" not found.', $filename));
        }

        if (\count($files) > 1) {
            throw new \RuntimeException(\sprintf('There should not be more than one file matching "%s" in the assets dir.', $filename));
        }

        return \sprintf('%s/%s/%s', $this->basePath, $subDir, $files[0]->getBasename());
    }
}
