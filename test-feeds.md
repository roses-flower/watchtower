# Test RSS feeds for Watchtower (pre-kickoff preparation)

Reliable public feeds to test fetching, dedupe, and summarization against. All are free, no login required. Verify each one still works at kickoff (feeds change; a dead feed is a good test case too — the agent must handle it gracefully).

## AI / research
- arXiv cs.AI — https://arxiv.org/rss/cs.AI
- MIT Technology Review — https://www.technologyreview.com/feed/

## Technology news
- Hacker News — https://news.ycombinator.com/rss
- The Verge — https://www.theverge.com/rss/index.xml

## Climate
- The Guardian climate crisis — https://www.theguardian.com/environment/climate-crisis/rss
- Inside Climate News — https://insideclimatenews.org/feed/

## General (backup / variety)
- BBC News — https://feeds.bbci.co.uk/news/rss.xml
- NASA breaking news — https://www.nasa.gov/rss/dyn/breaking_news.rss

## Notes
- Keep the test set small (3 topics, 2 sources each) so a full run finishes in seconds.
- At kickoff, pick the 6 feeds above (2 per topic) for the first end-to-end run.
- A feed that returns an error or malformed XML is a valid test: the agent must log it and continue, not crash.
