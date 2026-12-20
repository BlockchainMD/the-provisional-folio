## A change you can hear twice

Imagine a pianist leaning on the second bar of a phrase. When the phrase comes round again, she plays that bar a shade more softly. Now the music wanders elsewhere. Minutes or seconds later, Chopin brings back the passage, complete with its repeat. Will she soften that bar a second time?

A particularly revealing case lies in the B-flat major Mazurka, Op. 17 No. 1. In one recording the bar might gain ground against its neighbors, in another it might recede. Either direction counts. What matters is whether the same recording goes the same way twice.

## Listen to the difference

The first six bars of the passage are played here on a fixed pulse. Start with the common version. In A and B, listen especially to bar two. Each example turns a measured *change* into a new pattern of accents.

:::audio example-0.mp3 Common synthesized passage
:::audio example-1.mp3 A · First change
:::audio example-2.mp3 A · Change on return
:::audio example-3.mp3 B · First change
:::audio example-4.mp3 B · Change on return

These are illustrations at 138 beats per minute. The source study picked two contrasting cases (pid9067-10 and pid9072-10) and multiplied their log contrasts by 1.6 for clarity. No original recordings appear here. This exercise cannot tell us whether anyone could hear the original difference.

## What the recordings show

Seventeen recordings gained emphasis twice, thirteen lost it twice, and seven reversed direction. In the full set, even the slightest shift counts. Try requiring both changes to exceed five percent. The fraction that agrees stays high, but the pool of evidence shrinks.

:::demo chopin

The median absolute changes were 7.4% and 7.6%. Given the observed numbers of increases on each occasion, the one-sided exact probability of at least 17 joint increases under random pairing is about 0.000163. Multiplying by 107 for the bars examined gives 0.0174. That adjustment covers the bar screen alone. The choice to look for this effect came earlier, and the strongest bar will tend to look better than it would in fresh data.

## How the comparison works

The MazurkaBL collection supplies loudness estimates at each beat and digital scores. Of 42 available scores, one failed a bar-count check. Eighteen of the remaining 41 contained four non-overlapping runs of at least three matching bars with equal spacing within the two pairs. The algorithm chose the longest run, breaking ties by score order. Pitches, octaves, positions, durations and ties had to match. Dynamics and articulation were outside that rule.

In Op. 17 No. 1 the twelve-bar segments begin at unfolded source bars 14, 30, 74 and 90, counting the pickup. For each statement, subtract the mean log loudness of that statement from each beat’s log loudness. This removes a uniform gain change. Then subtract the first statement from the second to get an early change vector $A$, and the third from the fourth to get $B$.

Here is a different test from the one-bar count. Give someone the early changes from two recordings, then hand them the two later changes with the labels covered. Can they match them? For recordings $i$ and $j$, the true pairing is closer in squared distance when

$$
(A_i-A_j)\cdot(B_i-B_j)>0.
$$

Give a tie half credit. A shared shift cancels out. The result in Op. 17 No. 1 was 484 of 666 pairs, or 72.7%. Those pairs share the same 37 recordings. The study permuted entire late labels within a work 9,999 times, giving a one-sided estimate of 0.0002 under exchangeability, before any correction across works.

## Where the pattern weakens

After timing and loudness checks, removing the alignment reference and keeping one eligible ID per catalogued pianist per work, 678 entries remained under 92 names. The 15 pieces used to develop the method averaged 65.1% pairing accuracy. In three further pieces selected under a written internal plan, the mean was just 51.6%, close to the 50% chance benchmark.

| Additional work | Accuracy | One-sided p |
|:---|---:|---:|
| Op. 6 No. 3 | 60.7% | 0.0455 |
| Op. 7 No. 1 | 44.4% | 0.8172 |
| Op. 7 No. 2 | 49.8% | 0.5177 |

None cleared the planned correction for three comparisons. The same collection and some of the same pianists recur. The plan was internal, and this check supplies little support for generalizing across mazurkas.

## What is new here?

Spiro, Gold and Rink studied patterns in performances of another mazurka. Sapp compared recorded performances, and Kosta, Bandtlow and Chew developed the loudness resource that makes this question possible. The contribution here is a particular way of pairing *changes within performances* across two returns. No priority claim is made.

Even with identical written notes, a repeat may play a different musical role. A shared forte cannot by itself explain the matched differences, but a piano’s response, room acoustics, production edits or alignment errors specific to a recording might. Centering also couples neighboring bars. The counts alone say nothing decisive about memory or intention.

## What would change the conclusion?

Recounting the source entries and failing to recover the 30 agreements would challenge the measurement. A prespecified test in new recordings with independent beat alignment could overturn the broader interpretation even if this count survives. Fix the bar and threshold before listening.

## Reproduce the result

Use the pinned code in reference 2 in a fresh folder with Python 3.10 or later and NumPy. The first command retrieves the public inputs and checks their Git blob IDs. The remaining commands replace the working CSVs. Compare the M17-1 row in results.csv and position 2 in bars.csv with the downloads below.

```sh
python3 fetch.py
python3 study.py
python3 bars.py
python3 audit.py
```
