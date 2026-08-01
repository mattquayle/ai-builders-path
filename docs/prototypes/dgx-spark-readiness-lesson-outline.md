# PROTOTYPE — DGX Spark readiness lesson outlines

**Question:** Which learner-facing shape feels calm, human, and confidence-building
for a first DGX Spark readiness lesson?

**How to review:** These are throwaway outlines, not production copy. Each describes
the same agreed technical checks, but with a different teaching rhythm.

## A — A calm guided conversation

**Shape:** gentle reassurance → one small action → a little context → repeat.

### Check that your DGX Spark is ready

Before we start using AI tools, let’s spend a few minutes making sure your Spark is
responding normally. Nothing here is a test of you. If something looks different,
we’ll know where to look next.

First, open **Terminal** on your Spark. You’ll use it to ask the computer a few simple
questions.

### Let’s make sure the terminal is listening

Run `whoami`.

You should see the name of the account you are using. That is enough for now: the
terminal is open and ready to work with you.

### See the basic software your Spark is running

Run `head -n 2 /etc/os-release`.

You will see the name of the installed operating system. We are only checking that
the Spark can tell us about itself, so there is no version number to compare.

### Make sure you are on the Spark

Run `uname -m`.

On a Spark, you will normally see `aarch64`. That simply means you are talking to the
Spark’s ARM-based system. If you see `x86_64`, you may be connected to another
computer instead.

### Ask the NVIDIA driver about the GPU

Run `nvidia-smi -L`, then run `nvidia-smi`.

The first command should list a GPU. The second shows a larger status table. If it
says `Memory-Usage: Not Supported`, that is normal on a DGX Spark.

### You are ready for the next step

- I opened a terminal on my Spark.
- I saw the Spark’s ARM-based system.
- I saw an NVIDIA GPU status table.

That gives us confidence in the base system. Next, you’ll run your first local AI
model.

## B — A short readiness mission

**Shape:** a clear promise up front → three named milestones → summary.

### Your 10-minute Spark readiness mission

By the end of this lesson, you will know that your terminal works, you are connected
to your Spark, and its NVIDIA GPU is responding. You do not need to understand every
line of output.

1. **Find your footing.** Open Terminal and run `whoami`. A name means the session is
   ready.
2. **Confirm the Spark.** Run `head -n 2 /etc/os-release`, then `uname -m`. Look for
   the system’s name and `aarch64`.
3. **Meet the GPU.** Run `nvidia-smi -L`, then `nvidia-smi`. A listed GPU and status
   table mean the driver can see it.

Between milestones, short “Why this matters” notes explain the result. The final
checklist is the same as variant A, followed by the promise of the first local-model
lesson.

## C — A troubleshooting-first safety net

**Shape:** expected result and recovery route appear together; confidence comes from
knowing what happens if output differs.

### A quick check before we build

We will make five small checks. Most people will see the expected result and move on.
If yours differs, the note immediately below each command tells you the next safe
thing to try.

For every step, the learner sees:

- **Run this:** one command.
- **What you’ll usually see:** a short expected-result description.
- **If not:** one bounded next action, such as reconnecting to the Spark or checking
  DGX Dashboard for updates.

The GPU checks explicitly explain that `Memory-Usage: Not Supported` is expected on
the Spark. The end repeats the success checklist and marks anything unresolved as a
reasonable pause point before the next lesson.

## Prototype verdict

**A — A calm guided conversation** was selected, with the small, well-placed recovery
notes from C. It feels like a patient instructor beside the learner while keeping the
technical path clear.
