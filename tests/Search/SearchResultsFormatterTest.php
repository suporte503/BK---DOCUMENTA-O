<?php

namespace Tests\Search;

use BookStack\Search\SearchOptions;
use BookStack\Search\SearchResultsFormatter;
use Tests\TestCase;

class SearchResultsFormatterTest extends TestCase
{
    protected SearchResultsFormatter $formatter;

    protected function setUp(): void
    {
        parent::setUp();
        $this->formatter = app(SearchResultsFormatter::class);
    }

    public function test_preview_url_appends_search_term_as_query_param()
    {
        $page = $this->entities->newPage([
            'name' => 'Preview URL Test',
            'html' => '<p>The quick brown fox jumps over the lazy dog.</p>',
        ]);

        $this->formatter->format([$page], SearchOptions::fromString('fox'));

        $url = $page->getAttribute('preview_url');
        $this->assertStringStartsWith($page->getUrl() . '?search_terms=', $url);
        $this->assertStringContainsString('search_terms=fox', $url);
    }

    public function test_preview_url_falls_back_to_entity_url_when_no_match()
    {
        $page = $this->entities->newPage([
            'name' => 'No Match Test',
            'html' => '<p>Nothing relevant in this body whatsoever.</p>',
        ]);

        $this->formatter->format([$page], SearchOptions::fromString('zzznotfoundzzz'));

        $this->assertSame($page->getUrl(), $page->getAttribute('preview_url'));
    }

    public function test_preview_url_includes_all_terms()
    {
        $page = $this->entities->newPage([
            'name' => 'Multi Term Test',
            'html' => '<p>First needle appears here, and then later another needle shows up.</p>',
        ]);

        $this->formatter->format([$page], SearchOptions::fromString('needle second'));

        $url = $page->getAttribute('preview_url');
        $this->assertStringContainsString('search_terms=needle,second', $url);
    }

}