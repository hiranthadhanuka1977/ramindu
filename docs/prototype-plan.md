# Ramindu AI — prototype plan

Locked after the concept, story, and technical choices. The persona lives in [ramindu-randeni-persona.md](./ramindu-randeni-persona.md). This plan is the build brief for the scripted proof of concept.

## Decisions

| | |
|---|---|
| Name | Ramindu AI |
| First audience | Ramindu, reviewing his standard, and a follower, finishing a session |
| Engine | Scripted only. No live model. |
| Stack | Next.js App Router, TypeScript, plain CSS, JSON as the only data source |
| Shape | Phone frame on a laptop. Full screen on a phone. |
| Memory | Browser storage until the demo is reset |
| Language | English |
| Scope | Four tabs: Home, Coach, Practice, You |
| Entry | One commitment line, then the story |
| Path | Suggested replies only. Nothing off-script. |
| Protagonist | Kasun, 38, Colombo services founder |
| Arc | One evening session, then a next morning that remembers |
| Ending | The win is a saved action. Quiet links to the book and Leadership Academy sit on You |
| Portrait | None until Ramindu approves one. Typographic mark only. |

Skipped technical options use the recommended defaults: phone frame, progress kept in the browser, App Router, plain CSS, JSON files.

## What this build proves

A person can enter as Kasun, commit, get coached in Ramindu’s voice, leave with one tracked action, and open the next morning to a home screen that still holds that promise.

The script must satisfy two viewers at once.

- Ramindu should recognize the sequence: burning matter, the pattern underneath it, one standard, one action, no invented doctrine.
- A follower should feel the session is specific enough to finish, and short enough for a phone.

## Story

Kasun runs a client-services firm in Colombo. Revenue has been flat for 18 months. He still delivers the important client work himself. The team waits. He calls it high standards. The session treats it as a ceiling.

Nimasha is fictional, the person on his team closest to holding one client without him. No real client of Ramindu’s is used.

The Himalaya appears once, inside the practice, as a short paraphrase of the published story: at about nineteen, at Namche, the situation was larger than his experience, and the way through was the next piece. Kasun’s mountain is eighteen months. His next piece is five written lines.

### Frame the demo honestly

First screen, under the mark:

> A guided session. You will walk it as Kasun, a Colombo founder.

Ramindu sees a crafted case. A follower sees the session they would have, with the answers already in Kasun’s situation. Chips are his words. There is no free typing in Coach.

### Beat 1 — Commitment

Before any coaching:

> I will do the one action I set with Ramindu.

One button: **I commit.** Refusing it does not open a second path. The button is the gate.

### Beat 2 — Evening session

Each step is one message from Ramindu and one chip, except the last morning branch.

1. **Ramindu:** Kasun. Before I give you anything, tell me the result you are not getting.
   **Chip:** Revenue has been flat for 18 months.

2. **Ramindu:** Eighteen months is a long time to call it a phase. What are you still doing that someone on your team should own?
   **Chip:** I still deliver the important client work myself.

3. **Ramindu:** Then the market is not your ceiling. You are. A founder who will not release the work trains the team to wait. What have you been tolerating?
   **Chip:** That I am the only one who can hold a serious client.

4. **Ramindu:** That belief feels like a standard. It is a ceiling. If you stepped back and the work dropped, what are you afraid would happen?
   **Chip:** The client would feel the drop, and they would leave.

5. **Ramindu:** So the invisible barrier is not a skill gap on the team. It is this: if I am not in the room, the standard dies. Who is closest to holding one client without you?
   **Chip:** Nimasha. She can hold our second-largest client.

6. **Ramindu:** We do not fix eighteen months this week. We take the next piece. Write the standard for that client meeting in five lines. Give the meeting to Nimasha. Stay out unless she asks you in. How will you know you did it?
   **Chip:** The meeting is on her calendar, and the five lines are written before I speak to her.

7. **Ramindu:** That is the action. I will ask you about those five lines in the morning. Not the revenue. The lines.
   **Chip:** Set this as my action.

Saving the action ends the evening. Home updates. Coach shows the transcript and no further chips until morning.

**Action, stored**

- Write five lines: what good looks like in Nimasha’s meeting, and what Kasun will not tolerate.
- Put the meeting on her calendar.
- Stay out unless she asks him in.
- Done when the lines exist before he speaks to her.

**Standard, stored:** I am not the only one who can hold a serious client.

**Burning matter, stored:** Revenue has been flat for 18 months because I am still the ceiling.

### Beat 3 — Next morning

Home, before he continues:

> Kasun. The five lines are the promise. Revenue can wait until you keep it.

Primary button: **Continue with Ramindu.** A control on Home and on You, **See tomorrow morning** / **Back to this evening**, lets a reviewer move the clock without pretending a night passed.

Morning coach, two chips, both on the path:

**Ramindu:** Morning. Did you write the five lines, or are they still in your head?

- **Chip A — Still in my head.**
  **Ramindu:** Then we do not add a new plan. A standard you have not written will be rewritten in the meeting, by your nerves. Before noon: five lines. What good looks like. What you will not tolerate. Then send them to Nimasha. Same action. Smaller first step.
  **Chip:** Keep this as today’s action.

- **Chip B — I wrote them last night.**
  **Ramindu:** Then the next piece is the sentence, not the strategy. Today you tell Nimasha the meeting is hers, and you say the standard out loud. Which sentence will you actually say?
  **Chip:** The meeting is yours. Here is the standard. Call me only if you need a decision.
  **Ramindu:** Say that, and leave the room. We will track whether you stayed out. You are bigger than this plateau. Act like it in one meeting, not in the whole company.
  **Chip:** Set this as my action.

Chip B replaces today’s action with: say that sentence to Nimasha, then leave the room. Chip A keeps the five lines, with “before noon” as the measure.

## Screens

The app is one phone column. Four tabs stay visible after commitment: **Home, Coach, Practice, You.**

### Splash

Wordmark **RANDENI**. Title **Ramindu AI**. One line: results coaching, in your pocket. The guided-session note. Button: **Enter as Kasun.**

### Commitment

The one sentence and **I commit.**

### Home

- Evening, before the action is set: the commitment is done, the burning matter is not. One button into Coach. Practice is visible but secondary.
- Evening, after the action is saved: burning matter, the standard, the open action, **Continue with Ramindu** (read-only transcript until morning), **See tomorrow morning.**
- Morning: the line about the five lines, the same cards, **Continue with Ramindu** live again.

No quote carousel. No second user’s data.

### Coach

Transcript. Ramindu’s turns and Kasun’s chips are visually distinct. The composer does not accept typing. Chips sit where the keyboard would be. A saved action can be tapped open from the last chip.

Call is not in this build. Voice waits until Ramindu approves it.

### Practice

Four open cards and one locked card. All copy is original, written from the published ideas, not from his book text.

| Card | What Kasun does | Handoff |
|---|---|---|
| Bigger than this | Day 1 of 7. Short lesson, then he writes the first of the five lines. | **Work this with Ramindu** opens Coach with that line in context. |
| The invisible barrier | Three chips that name the belief: if I leave the room, the standard dies. | Saves the belief on You. |
| Declare the standard | Confirms or edits the one sentence he will no longer tolerate. | Updates the standard on Home. |
| Three breaths | A timed minute. On-screen purpose only: clarity, energy through the day, a cleaner decision under pressure. No phase names. | Ends on the sentence he will say before the meeting. |
| Five forces | Locked. Label: Coming from Ramindu. | Nothing. |

Coach stays chips-only. Practice may use one text field, on **Bigger than this** and **Declare the standard**, because the exercise is a sentence in his own words. If that field is empty, a chip can insert Kasun’s sample line so the demo still completes.

Days 2–7 of the practice are listed and locked. Day 1 is the proof.

### You

- Kasun, founder, Colombo. English.
- Burning matter, belief, standard, actions open and done.
- Clock controls: see tomorrow morning, back to this evening.
- **Reset demo.**
- Quiet links, not a pitch: *You Are Bigger*, Leadership Academy 2.0, ramindurandeni.com. No prices. No application form.

## Coaching rules inside the script

- Ask before concluding. The evening does this in order: result, behaviour, standard, fear, person, action.
- Name the pattern in plain language. Do not lecture.
- Use only published ideas: burning matter, invisible barrier, you get what you tolerate, top performer at maxed capacity, CANI as the next piece, you are bigger than this circumstance.
- Do not name five forces, six influence forces, breathing phases, or the communications value chain.
- Do not use Tony Robbins tool names.
- One action on screen at a time.
- Short turns. A phone, not an essay.

## Data

JSON files are the source of truth. Components render them. They do not contain the story in code.

```text
data/profile.json        Kasun, role, city, commitment line
data/coach.json          node graph: id, speaker, text, chips[{ label, goto }]
data/home.json           lines for evening and morning
data/practices.json      cards, day 1 steps, locked items
data/links.json          book, academy, site
```

`coach.json` is a graph, not a flat list, so the morning can branch and still stay on rails. Practice progress, the current node, the clock (evening or morning), and the action status live in the browser, not in JSON.

## App structure

```text
app/layout.tsx           phone frame, global css
app/page.tsx             splash
app/commit/page.tsx
app/home/page.tsx
app/coach/page.tsx
app/practice/page.tsx
app/practice/[id]/page.tsx
app/you/page.tsx
components/              frame, tabs, transcript, chips, cards
lib/session.ts           read and write browser state
```

Interactive screens are client components. JSON is imported. No database, no API route, no model key.

CSS is plain and mobile-first. One global stylesheet plus small component styles if a file gets noisy. No Tailwind. Below about 480px the phone frame goes away and the app is the viewport. Tabs sit in the thumb zone. The transcript scrolls above the chips.

Visual direction: near-black ground, warm off-white type, one ember colour used for the action and the commit button. Wordmark RANDENI. Quiet, like a training room, not a feed.

## How to judge the demo

Three minutes, in this order:

1. Enter as Kasun and commit.
2. Tap the evening chips through to the saved action.
3. Open Practice, complete day 1, return to Coach with that line.
4. Jump to tomorrow morning and take one branch.
5. Show You: the standard, the action, the three quiet links, and the locked five forces.

It is good if Ramindu would keep the questions, and a follower knows what Kasun has to do before noon.

## Not in this build

Live model, voice, Sinhala, accounts, payments, native wrappers, real client stories, the candle light test, and any unpublished framework filled in by us.
