## Two notes apart

After five movements of Beethoven’s B-flat major quartet, the first violin has begun 3,275 notes. The second has begun 3,277. Hundreds of measures of argument, accompaniment and agreement have left the players two starts apart.

Now choose an ending.

The vast *Große Fuge*, later published separately as Op. 133, gives the second violin 319 more starts than the first. Beethoven’s replacement *Allegro* gives the first violin 434 more. With the same opening five movements, a listener can attend two performances of Op. 130 in which a different player does more of this particular work.

:::demo beethoven

## A clue in the viola part

Rachel Stroud identified Op. 130 as an exception in her comparison of Beethoven’s late quartets, treating the fugue separately. Her observation invites a question about the boundaries of the work. How much does the answer depend on which music we count as its ending?

Start at any instant in a finale when exactly one violin begins a note. Then look one line lower in the score. Does the viola also start a note? The cello is free to do either.

| Viola at that instant | Fugue, violin I | Allegro, violin I |
|:---|---:|---:|
| Holds or rests | 516 / 1,254 | 571 / 662 |
| Starts | 400 / 897 | 183 / 412 |

When the viola holds or rests, the first violin takes 41.1% of these separate starts in the fugue and 86.3% in the *Allegro*. When the viola also begins a note, the corresponding shares are 44.6% and 44.4%. A large difference and a near tie sit in adjoining rows of the same table.

That near tie is fragile. Keep only the bars in 2/4 and the second row becomes 57.7% against 44.4%. The first row still shows a wide separation, 30.4% against 86.3%. A coincidence at the scale of a movement can disappear when we compare like meters.

## Hear the handoff

In bars 493–500 of the fugue the second violin plays all 64 sixteenths. In bar 501 the first violin takes the running line. Follow the moving figures through the join in this OpenScore excerpt.

![Score of fugue bars 499–504 showing the exchange of the running figure in bar 501.](media/example1.png)

:::audio music0.mp3 Fugue · Bars 493–500
:::audio music1.mp3 Fugue · Bars 501–508
:::audio music2.mp3 Allegro · Bars 329–336

All three clips are synthesized at 80 quarter notes per minute. In the last example the first violin moves below the second violin’s highest pitch. A tally of starts tells us little by itself about the line a listener would sing back.

## Counting a player’s starts

The main analysis uses OpenScore digital scores. At each written position a player receives one start for a new attack, even for a chord. Continuing a tie adds none. A simultaneous start by both violins contributes equally to the total and disappears from their difference. The primary count takes each written passage once. Following the supplied repeat scenarios changes the magnitude of the gap but preserves its sign for each ending.

The contribution is a comparison of two complete constructions and a way of locating the gap by the viola’s activity. The split emerged while exploring the Annotated Beethoven Corpus. Megan Ross’s work on allusion between the finales helps locate passages for closer inspection. No claim of priority follows from these comparisons.

## A count that failed

Repeated-note shorthand is a trap for a computer reading a score. Expand seventeen signs in seven bars and a narrower result in two fugatos changes from 16 of 28 first-violin starts against three continuing parts to **zero of twelve**. A local interpretation based on the unexpanded figure would fail.

The larger difference survives that check. A related question also needs care. Among successive separate violin starts within a bar, the player changes in 28.4% of pairs in the fugue against 5.1% in the *Allegro*. Restrict the fugue to 2/4 and its rate falls to 4.6%. Who plays the most and how often the players switch are different questions.

## What would change the conclusion?

These are descriptive counts of interdependent events in specified encodings. Repeated figures do not supply independent trials. No significance test or inference about Beethoven’s intention is warranted. An independent transcription with agreed rules that removed the reversal would challenge its robustness. A listening experiment could overturn a perceptual interpretation without changing a single count.

## Reproduce the result

Download Beethoven_Op130_Replication.zip from reference 1. Extract it and work inside Op130 with Python 3.10 or later. These commands regenerate results from the reduced data offline. The archive’s README describes the separate rebuild from 99 source files.

```sh
python3 analyze.py
python3 checks.py
python3 review.py
python3 notation.py
python3 allocation.py
python3 benchmark.py
python3 verify.py
```

Compare OS_original and OS_revised in two_endings.csv, then OS_Fugue and OS_Allegro for the viola split. The original paper and package include additional controls and credits for OpenScore, the Annotated Beethoven Corpus and music21.
