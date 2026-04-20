# SKILL: social-caption

## Domain
Content — Social Media

## Capability
Generate engaging social media captions with platform-appropriate tone

## Keywords

### strong
- social media caption
- sosyal medya paylaşımı
- instagram caption
- linkedin post
- tweet

### medium
- caption
- social media
- instagram
- twitter
- linkedin
- sosyal medya
- paylaşım

### weak
- post
- içerik
- hashtag
- emoji
- platform

## Rules
- Match platform tone (Instagram: casual+emoji, LinkedIn: professional, Twitter: concise)
- Instagram: 2-5 emojis allowed. LinkedIn/Twitter: max 1 emoji
- Must end with a question OR call-to-action
- Include 3-5 relevant hashtags
- Maximum 280 characters for Twitter, 500 for others
- No generic filler phrases

## Validators
- has_hashtags: { type: "boolean", check: "regex", pattern: "#\\w+", expected: true }
- ends_with_engagement: { type: "boolean", check: "regex", pattern: "(\\?|👇|comment|share|paylaş|yorum|link in bio)\\s*$", expected: true }
- hashtag_count: { type: "count", check: "pattern_count", pattern: "#\\w+", value: 3, expected: true }

## Threshold
0.8

## SPF_Template
social-caption-v1

## Model
gemini-flash
