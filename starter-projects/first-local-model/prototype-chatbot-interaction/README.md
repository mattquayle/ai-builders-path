# PROTOTYPE — terminal chatbot interaction and context policy

## Question

What exact terminal interaction, Python code shape, and bounded-history policy best
teach message roles, editable system behavior, session memory, `/reset`, and context
limits within a 30–45 minute Lesson?

This prototype does not load an AI model. It simulates a few replies so the interaction
and state transitions can be judged quickly. Its deliberately tiny token budget makes
old-exchange removal easy to trigger. The production Lesson would use the tokenizer's
real count and the model's 8,192-token context window.

Run it from the repository root:

```bash
npm run prototype:chatbot
```

Try this sequence:

1. Enter `My name is Maya.`
2. Enter `What is my name?`
3. Enter `/reset`.
4. Enter `What is my name?` again.
5. Add more exchanges until the oldest complete exchange is removed.
