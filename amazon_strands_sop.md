# Strands SOP: Podcast-Style Liked Tweets Analyzer

## Overview

This SOP analyzes liked tweets data (from `liked_tweets.json` or similar) and generates a comprehensive podcast-style summary system. It extracts topics/trends using Grok API via LiteLLM, creates narrative documentation/scripts for weekly summaries, researches missed content from last 7 days via Twitter API, and optionally produces audio via AWS Polly. The system can generate targeted outputs like podcast scripts, topic reports, or full audio episodes. Documentation is organized to facilitate AI-assisted development and customization of the Strands pipeline.

## Parameters

- **json_path** (optional, default: "liked_tweets.json"): Path to the liked tweets JSON file or directory containing tweet data
- **output_dir** (optional, default: ".strands/output"): Directory where summaries, scripts, and audio will be stored
- **consolidate** (optional, default: false): Whether to create a consolidated podcast script file
- **consolidate_target** (optional, default: "podcast_summary.md"): Target file for consolidation (e.g., "weekly_podcast.md" or custom). Only used if consolidate is true
- **consolidate_prompt** (optional): Custom prompt for structuring consolidated script (e.g., "Focus on AI trends for tech audience"). Only used if consolidate is true
- **days_back** (optional, default: 7): Days to look back for missed topics research
- **check_consistency** (optional, default: true): Check for inconsistencies in extracted topics vs. tweet data
- **check_completeness** (optional, default: true): Identify gaps in coverage (e.g., low-recent tweets)
- **update_mode** (optional, default: false): Update based on new JSON data or recent changes
- **aws_mode** (optional, default: false): Enable AWS integration (S3/Lambda/Polly) for production
- **grok_model** (optional, default: "xai/grok-beta"): Grok model variant via LiteLLM
- **codebase_path** (optional, default: current directory): Path to Strands code (e.g., for self-doc if expanding)

**Constraints for parameter acquisition:**
- You MUST ask for all parameters upfront in a single prompt rather than one at a time
- You MUST support multiple input methods including:
  - Direct input: JSON text or tweet list provided in conversation
  - File path: Local JSON file with liked tweets
  - Directory path: Folder with multiple JSON/tweet files
  - Other methods: S3 URL or API fetch for dynamic data
- You MUST use appropriate tools to access content based on input method (e.g., read_file for local, bash for AWS CLI)
- You MUST confirm successful acquisition of all parameters before proceeding
- You MUST validate json_path exists and contains valid tweet data (e.g., "tweets" array)
- If consolidate is false, inform user that consolidate_target and consolidate_prompt ignored
- For aws_mode=true, validate AWS creds/setup

## Steps

### 1. Setup and Directory Structure

Initialize environment, validate inputs, create output structure.

**Constraints:**
- You MUST validate json_path exists and parseable (use read_file or json.load)
- You MUST create output_dir if missing (mkdir via bash)
- You MUST inform user of structure (e.g., /scripts, /audio, /reports)
- If update_mode true, check for existing outputs (e.g., last summary timestamp) and diff new JSON
- If aws_mode true, setup boto3 clients for S3/Polly/Secrets; upload JSON to bucket
- Create subdirs: output_dir/topics, /scripts, /audio, /logs
- Log setup in output_dir/setup_log.md with params summary

### 2. Analyze Tweets Data

Comprehensive analysis of liked tweets for structure, topics, relationships.

**Constraints:**
- You MUST use tools to gather tweet info (grep_search for keywords, bash jq for counts)
- You MUST identify top authors (e.g., Elon ID 44196397), engagement patterns, date range
- You MUST analyze text for topics (AI:208 matches, etc.) using Grok/LiteLLM
- You MUST document tech stack (Twitter API v2, LiteLLM, AWS)
- You MUST create hierarchical map of interests (Mermaid graph of topics → tweets)
- You MUST identify key entities (mentions, URLs, annotations)
- You MUST use LiteLLM/Grok for semantic analysis (patterns, sentiment)
- You MUST create output_dir/tweets_analysis.md with basics
- If update_mode true:
  - Compare new vs old JSON (new likes since last run)
  - Prioritize analysis of recent/added tweets
  - Log changes in output_dir/changes_summary.md
- Use Mermaid for visuals (e.g., topic clusters)

### 3. Generate Summary Files

Create docs/scripts for podcast summary, topics, missed research.

**Constraints:**
- You MUST create index.md in output_dir as primary file:
  - Instructions for AI: "Use this for context on Strands; query topics for summaries"
  - Metadata/table of contents for each output file
  - Summaries/relationships (e.g., topics.md → podcast_script.md)
  - Guides for customization (e.g., prompts for Grok)
- You MUST generate files:
  - output_dir/topics.md (extracted topics/trends via Grok)
  - output_dir/podcast_script.md (narrative summary)
  - output_dir/missed_research.md (last 7d searches via Tweepy/Grok filter)
  - output_dir/workflows.md (pipeline steps, API calls)
  - output_dir/interfaces.md (Grok prompts, Twitter queries)
- You MUST include Mermaid diagrams (e.g., pipeline flow, topic graph)
- If aws_mode true, generate Lambda handler code snippet
- If update_mode true, update only changed sections (e.g., new topics)

### 4. Review Outputs

Check consistency/completeness of generated content.

**Constraints:**
- If check_consistency true, cross-check topics vs raw texts (e.g., grep matches)
- If check_completeness true, flag gaps (e.g., "Low recent data; fetch more likes?")
- Document in output_dir/review_notes.md with recs (e.g., "Add Tweepy for better research")
- Identify lang/support limits (e.g., English tweets only)
- Use Grok to validate summary accuracy if needed

### 5. Consolidate Outputs

Create consolidated file if requested (e.g., single podcast MD).

**Constraints:**
- If consolidate true, create in root (not output_dir)
- Use consolidate_target filename
- Tailor via consolidate_prompt (default: "Engaging podcast script for user's likes, include missed topics")
- For "podcast_summary.md": Focus on narrative, AI/tech audience
- Include TOC, metadata tags, cross-refs
- Pull from all files (topics + script + missed)
- If false, skip and note ignored params

### 6. Summary and Next Steps

Summarize process, guide usage/maintenance.

**Constraints:**
- Summarize accomplishments (e.g., "Generated script for 997 tweets")
- Next steps: Run `python strands_pipeline.py`, deploy Lambda
- Maintenance: Update Grok model, refresh API keys
- AI guidance: Use index.md in context; examples: "Summarize AI topics" → consult topics.md
- If consolidate true, highlight target file usage
- If update_mode, summarize updates (e.g., "Added 50 new likes")
- Output to console/output_dir/final_summary.md

## Examples

### Example Input (Default Podcast MD)
```
json_path: "liked_tweets.json"
output_dir: ".strands/output"
consolidate: true
consolidate_target: "podcast_summary.md"
consolidate_prompt: "Create engaging script optimized for tech users. Focus on AI trends, Elon mentions, missed research section."
aws_mode: false
```

### Example Output (Run Mode)
```
Setup complete: Created .strands/output/
Analyzed 997 tweets: Top topics AI (208), xAI/Grok
Generated files: topics.md, podcast_script.md, etc.
Review: Consistent; completeness high for recent data
Consolidated podcast_summary.md in root
Summary: Ready for Polly audio gen!
```

### Example Input (AWS Prod)
```
aws_mode: true
days_back: 14
update_mode: true
```

### Example Output Structure
```
podcast_summary.md (root)
.strands/output/
├── index.md
├── tweets_analysis.md
├── topics.md
├── podcast_script.md
├── missed_research.md
├── workflows.md
├── review_notes.md
└── changes_summary.md (update_mode)
```

### Example Mermaid Diagrams
**Pipeline Workflow:**
```mermaid
graph TD
    A[Load JSON] --> B[Grok Topic Extract]
    B --> C[Twitter Search Missed]
    C --> D[Grok Script Gen]
    D --> E[Polly Audio]
    E --> F[S3 Output]
```

**Topics Graph:**
```mermaid
graph LR
    AI[AI Advancements] --> Grok[Grok/xAI]
    AI --> Elon[Elon Musk]
    Tech[Tech UX] --> Google[Google]
```

## Troubleshooting

### API Errors
- Grok/LiteLLM: Check key/model name; fallback prompts.
- Twitter Rate Limits: Add sleeps/retries in Tweepy.

### Data Issues
- Invalid JSON: Validate with jq; fix parses.
- No Recent Tweets: Extend days_back or fetch live likes.

### AWS Problems
- Perms: Check IAM for S3/Polly.
- Costs: Monitor; limit tokens in prompts.

### Consolidation Poor
- Refine consolidate_prompt for structure.
- Run without consolidate for separate files first.

### Performance
- Large JSON: Sample tweets; use offset in read_file.
- Update mode for incremental runs.