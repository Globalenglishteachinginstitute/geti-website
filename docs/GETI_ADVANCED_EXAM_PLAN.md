# GETI — Proficiency and Expert examination development plan

Status: specification only; not implemented or deployed.

## Scope
Only English Proficiency Exam and Expert Exam. Preserve other exams, existing UI, robot chat behavior, historical results, certificates, student data and unrelated administration, email and Google Sheets functionality. Version new attempts; do not migrate historical scores. Implement on an isolated branch and test before merging.

## Structure
Each exam: 5 parts, 10 subjects per part, 20 questions per subject, 200 per part, 1,000 total. Independent validated question banks, target 10,000 each; Expert significantly harder. Randomize questions and answer positions, prevent duplicates, avoid ambiguous items. Question mix: 200 advanced MCQ, 150 multiple-answer, 150 error correction, 150 critical text analysis, 100 reconstruction, 100 listening/speaking, 150 written responses.

### Day 1 — Advanced Language Competency
Coefficient 1; maximum weighted points 200.
1. Advanced Grammar
2. Complex Syntax
3. Advanced Vocabulary
4. Semantic Precision
5. Idiomatic Expressions
6. Phrasal Verb Mastery
7. Advanced Morphology
8. Lexical Ambiguity
9. Contextual Interpretation
10. Advanced Error Detection

### Day 2 — Advanced Communication
Coefficient 2; maximum weighted points 400.
11. Critical Reading
12. Advanced Listening
13. Phonetics
14. Phonology
15. Pronunciation Analysis
16. Discourse Analysis
17. Pragmatics
18. Figurative Language
19. Rhetorical Devices
20. Implicit Meaning

### Day 3 — Academic English
Coefficient 3; maximum weighted points 600.
21. Academic Writing
22. Research Methodology
23. Argumentative Analysis
24. Literary Interpretation
25. Academic Vocabulary
26. Critical Reasoning
27. Textual Cohesion
28. Advanced Paraphrasing
29. Logical Fallacies
30. Scientific English

### Day 4 — Expert Linguistics
Coefficient 4; maximum weighted points 800.
31. Theoretical Linguistics
32. Applied Linguistics
33. Sociolinguistics
34. Psycholinguistics
35. Historical Linguistics
36. Corpus Linguistics
37. Comparative Syntax
38. Advanced Semantics
39. Language Acquisition
40. Register and Stylistics

### Day 5 — Professional English Mastery
Coefficient 5; maximum weighted points 1000.
41. Legal English
42. Diplomatic English
43. Technical English
44. Professional Communication
45. Advanced Translation
46. Editorial Analysis
47. Complex Negotiation Language
48. Advanced Language Pedagogy
49. Cross-Cultural Communication
50. Integrated English Mastery

## Five-day schedule
Part I available on start. Each subsequent part unlocks exactly 24 hours after prior submission, using server time. One part per 24 hours; no skipping or reopening submitted parts. Autosave and resume across devices; preserve progress if a day is missed. Show countdown, next availability and progress. Require all questions answered or explicitly skipped. Hide answers and scores until final assessment. Notify after submission, at next availability and after final validation; avoid duplicate notifications. No final result before all five parts and assessed responses are validated.

## Scoring
Correct +1; incorrect -0.50; unanswered 0. Multiple-answer requires exact correct selection. Writing/speaking use validated rubrics normalized to -0.50 through +1; unanswered zero. Subject raw score = sum of 20 question scores. Part raw = max(0, sum of ten subject scores). Weighted part = raw times coefficient (1,2,3,4,5). Total maximum 3,000. Final percentage = weighted total / 3000 * 100; grade /20 = percentage /5. Part percentage = raw /200 *100. No intermediate rounding; display two decimals.
Proficiency pass >=75% (2250 points); Expert >=85% (2550 points); every part >=60%. Any failed requirement means FAILED. Grade bands by exact lower threshold: A+ 98, A 95, A- 90, B+ 85, B 80, B- 75, C 60, F below 60. Grade separate from pass decision.

## Integration
Server-authoritative scoring, timestamps and answer keys; prevent bypass, tampering and duplicate submissions. Preserve failed retakes and passed locks. Show detailed results and multipage transcript with 50 subjects, counts, rubric scores, coefficients and weighted totals. Preserve Take My Certificate, Malagasy Approval, existing certificate ID rules, mandatory three-hour verification after application submission and all required approvals, four official documents, PDF email and Google Sheets synchronization. Hide robot during active exam as existing behavior. Admin shows new exam details without changing unrelated controls.

## Acceptance tests
Verify exact subject/question counts, independent banks and answer validity, penalty boundaries, weighted totals, exact thresholds, failed part, skipped questions, rubric assessment, server time and 24-hour locks, resume, duplicate submission, authorization, historical record preservation, other exam regression, certificate approvals and timing, PDF/email/sheet integration, mobile/tablet/desktop. Report actual tests and remaining blockers before deployment. Academic review required before claiming CEFR alignment.
