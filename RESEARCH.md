# Research behind the apps

What is known, what is only an idea, and what we found while building. Last updated 1 January 2027.

This page is background for a relaxation tool. It is not medical advice, and neither app is a medical device.

## In short

| Claim | Where it stands |
|---|---|
| Slow, even breathing makes the pulse rise and fall more with each breath | **Well supported** by reviews and many studies |
| Each adult has a pace that works best, usually between 4.5 and 6.5 breaths a minute | **Supported**, and the basis of a standard protocol |
| A phone on the chest can time heartbeats and breaths | **Shown in small laboratory studies** with healthy people at rest |
| A phone camera can read the pulse from a face | **Works in good light and stillness**, and is much weaker with movement |
| Slow breathing makes people feel better than a convincing placebo | **Not shown** in the largest controlled trial we found |
| Slow breathing raises theta brain waves (about 4–8 Hz) | **Mixed.** Some studies find a rise, and a systematic review found a fall |
| Binaural beats at 7 Hz bring the brain to 7 Hz | **Mixed.** Five of 14 studies in a systematic review fitted the idea, eight did not, one was mixed |
| Heart–breath resonance brings the brain to 7 Hz | **Not shown.** No study we know of tests the whole chain |
| Bentov's 7 Hz body wave leads to a special state of consciousness | **Hypothesis.** We found no independent confirmation |
| Heartbeats keep closer step with the breath in deep sleep than when awake (phase synchronization, CRPS) | **Supported** by overnight recordings of 112 and 189 healthy people |
| Bringing heart and breath into step helps a person fall asleep | **Not tested.** The step may be a result of sleep, not its cause |
| Slow breathing before bed shortens the time to fall asleep | **Promising but thin.** People report better sleep; measured sleep is inconclusive |
| A plain beat works better than a binaural one | **Open.** At 7 Hz the brain followed a plain beat more strongly in one small study. Nobody we know of has compared the two for a beat that slides down. See [the sound test](#11-the-sound-test) |
| These apps help a person enter the hypnagogic state | **Not tested yet.** The [research version](#10-the-research-version) is built to test it |

## Four rhythms that are easy to confuse

| Rhythm | Rate | What it is |
|---|---|---|
| Breathing at resonance | about 0.1 Hz | six breaths a minute |
| Heartbeat | about 1 Hz | 60 beats a minute |
| Body vibration (Bentov) | about 7 Hz | small mechanical movement after each heartbeat |
| Theta brain waves | about 4–8 Hz | electrical activity, measured with EEG |

The last two share a number, not a proven cause. A phone can feel movement. It cannot measure brain waves.

## How to read the tables

- **Text**: we opened the paper itself, though not always to the last page.
- **Summary**: we read only an abstract, a library record or a news release.
- **Not read**: it comes from the project's earlier notes, and we could not open it. Check it before relying on it.

## 1. Breath and heart

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Lehrer & Gevirtz 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4104929/) | Reviews how heart rate variability biofeedback may work. The best supported route is exercise of the baroreflex, which steadies blood pressure. Effects usually peak near six breaths a minute | A review of mechanisms, by leading proponents | Text |
| [Shaffer & Meehan 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7578229/) | Protocol for finding a personal pace: 6.5, 6, 5.5, 5 and 4.5 breaths a minute, about two minutes each, with rests | Our app uses the same five paces for a shorter time and without rests | Text |
| [Laborde et al. 2022](https://pubmed.ncbi.nlm.nih.gov/35623448/) | 223 studies. Slow breathing raised vagally mediated heart rate variability during a session, right after it, and after a course of sessions | Higher variability is not the same as better health | Summary |
| [You et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8656666) | 59 students. RMSSD rose from about 56–61 ms to 83–86 ms during breathing at six a minute, and was back near the start (60–63 ms) right after | So HRV during slow breathing is not resting HRV. The apps should not mix the two | Summary |
| [Shaffer et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7710683) | Reviews how short a resting recording can be. For RMSSD the studies disagree: 10 seconds in one, 60 seconds in two others | The chest app uses about 30 seconds | Summary |
| [Krejčí et al. 2018](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6175275/) | 60 young men. Lying still for 30 seconds before measuring was not enough for RMSSD. Athletes needed 60 seconds, students 90 | The chest app waits about 20 seconds, so its reading may come out a little high | Summary |
| [Shao et al. 2024](https://doi.org/10.1007/s12671-023-02294-2) | 31 studies, 1,133 people. Lower systolic blood pressure (SMD −0.45), slightly lower heart rate (−0.10), higher RMSSD (0.37) and SDNN (0.77) | The effect on negative emotion was not significant (p = 0.06) | Summary |
| [Fincham et al. 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10719279/) | 400 people, about 10 minutes a day for four weeks, 5.5 against 12 breaths a minute. **Both groups improved equally** in stress, anxiety, depression and wellbeing | Online trial. It tested feelings, not the heart rhythm | Summary |
| [Ren & Zhang 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6528364/) | 30 young men breathed to sounds timed by their own heartbeats. Synchronized time rose from 20 s to 84 s (two beats in, two out) and 61 s (four in, four out) | The pulse swing **fell** with 2/2 and **rose** with 4/4. Synchronization and pulse swing are different things | Text |

**For the apps:** resonance is the right thing to train and to show. The honest promise is "your pulse follows your breath", not "you will be less stressed".

## 2. Breath, heart and brain

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Takahashi et al. 2005](https://pubmed.ncbi.nlm.nih.gov/15649551/) | 20 adults in Zen meditation. Fast theta and slow alpha rose, mainly at the front of the head. Heart measures moved towards rest | No proof that breathing was the cause | Summary |
| [Prinsloo et al. 2013](https://pubmed.ncbi.nlm.nih.gov/23129056/) | 18 men under work stress. Relative theta was higher during heart rate variability biofeedback than in the comparison group | Small pilot. The whole theta band, not 7 Hz | Summary |
| [Hinterberger et al. 2019](https://doi.org/10.1088/1752-7163/ab20b2) | 37 people, breaths of 6 to 14 seconds. Slow brain potentials followed the breath most strongly at 10 seconds a breath | These potentials move at the pace of the breath, far below 7 Hz | Summary |
| [Sargent et al. 2024](https://doi.org/10.1177/09567976241235932) | 37 adults at rest. Heart rate variability and brain waves were coupled in all bands. The influence ran more from heart to brain, except in gamma | Rest only, with no breathing exercise | Summary |
| [Duda et al. 2026](https://doi.org/10.1007/s12671-026-02883-x) | 80 students, five minutes of mindfulness. Theta rose more when they slowed their breath on purpose | Skin conductance **rose** too, a sign of arousal rather than rest. The heart was not measured, according to our notes | Text |
| [Kluger & Gross 2021](https://doi.org/10.1371/journal.pbio.3001457) | 28 people. Breathing modulated brain rhythms from 2 to 150 Hz across a wide network | Normal breathing at rest. Not specific to 7 Hz | Text |
| [Zelano et al. 2016](https://doi.org/10.1523/JNEUROSCI.2586-16.2016) | Direct recordings in seven patients: brain activity followed breathing through the nose. In about 60 others, memory and fear recognition were better on the in-breath | Patients with epilepsy; short tasks | Summary |
| [Wrobel & Hinterberger 2026](https://link.springer.com/article/10.1007/s10484-026-09795-5) | According to our notes: 25 people, with more theta, delta and low alpha at 10-second than at 6-second breaths | We confirmed only that the paper exists | Not read |

**Evidence that points the other way**

| Study | What it found | Checked |
|---|---|---|
| [Zaccaro et al. 2018](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2018.00353/full) | Systematic review of 15 studies. Slow breathing raised alpha and **lowered** theta | Text |
| [Sugimoto et al. 2026](https://doi.org/10.1162/JOCN.a.2392) | 54 studies, 2,569 people. Relaxation went with **alpha** (8–13 Hz), not with other bands | Summary of the preprint |

**For the apps:** we do not claim any effect on brain waves. Testing the 7 Hz idea needs EEG during sessions, compared with ordinary breathing.

## 3. Bentov's hypothesis

Itzhak Bentov (*Stalking the Wild Pendulum*, 1977) sat people on a device that felt tiny body movements. He described a regular movement of about seven a second in deep meditation. He thought it came from a standing pressure wave in the aorta, and he linked it to the brain, to consciousness and to the Earth's field.

- **Plausible:** each heartbeat does move the body a little, and this can be measured.
- **Unproven:** the standing wave as the cause, and every link to the brain or consciousness.
- **A warning about the number:** a phone lying on a chest may have its own wobble at a similar rate. A peak near 7 Hz proves nothing by itself.

The 1983 US Army "Gateway" report repeats Bentov's model. It is not independent evidence. We know the book through summaries and project notes, not from a full reading.

**What sensors on the chest show**

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Gupta et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7015926/) | A small sensor on the chest picks up the movement of each heartbeat (below 20 Hz) and of the breath (below 1 Hz) | Three patients and six healthy people. A special sensor, not a phone | Text |
| [Chest vibration in breathing and breath hold, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11297340/) | According to our notes: breathing changes the size and shape of the heartbeat's vibration | We could not open it | Not read |

A heartbeat is a short knock, not a smooth wave. A knock that repeats once a second holds energy at every whole multiple of its rate, also near 7 Hz. So finding 7 Hz is expected and shows no special resonance. Two questions tell more. When the pulse changes, does the peak **move with it** (a multiple of the heartbeat) or **stay** (a rate that belongs to the chest or the phone)? And is it stronger in sessions with a hypnagogic "Yes"? Staying near 7 Hz would still not prove Bentov right, because an ordinary knock on a soft chest can ring at a fixed rate too.

**For the apps:** the chest app shows Bentov's wave as an experimental side reading. It does not affect the score. The research version asks the first question in every session.

## 4. The hypnagogic state

This is the drifting state between waking and sleep, often with images, sounds or odd body sensations. It is not hypnosis.

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Ghibellini & Meier 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10078162/) | Review. Mostly tied to the first sleep stage (N1). Reported rates run from 6% to 85% | The rates differ because the definitions do | Text |
| [Biabani et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10482638/) | 139 studies of falling asleep. Theta and delta rise, alpha drops, and heart rate and blood pressure fall | Averages across many methods | Text |
| [Tanaka et al. 1996](https://pubmed.ncbi.nlm.nih.gov/9122561/) | Alpha, theta and sleep spindles are the main features of falling asleep, scored in nine EEG stages | Small shifts that need EEG to see | Summary |
| [Hayashi et al. 1998](https://hiroshima.repo.nii.ac.jp/records/2030176) | Images came mostly during theta or vertex sharp waves, and 88% were visual | In Japanese | Summary |
| [Germain & Nielsen 2001](https://www.dreamscience.ca/en/documents/publications/_2001_Nielsen_Germain_Reprint_SRO_4_83-90_EEG_power_at_Sleep_Onset.pdf) | 24 people. During sleep-onset images delta rose, while theta was **lower** than when awake | So high theta is not a sure sign of this state | Text |
| [Burgess et al. 1999](https://pubmed.ncbi.nlm.nih.gov/10352553/) | Heart rate dropped at each passage into sleep and rose at each arousal. The breath-linked pulse swing did not change | Six people | Summary |
| [Lacaux et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8654287/) | 83% (20 of 24) found a hidden rule after some N1 sleep, against 31% (15 of 49) who stayed awake and 14% (2 of 14) who slept deeper | One task. No theta finding | Text |
| [Dormio, Haar Horowitz et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7590944) | 49 people. A hand sensor and spoken cues shaped dream reports: 67% mentioned the theme, against 3% without cues | Sleep stage was not verified | Text |
| [Haar Horowitz et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10185495) | 49 people. Creativity scores were higher after a nap, and highest with a cued theme | 12 or 13 people in each group | Text |

Listed in our notes but not read: [Hori 1985](https://pubmed.ncbi.nlm.nih.gov/4019057/), [Tanaka et al. 1998](https://pubmed.ncbi.nlm.nih.gov/9628119/), [Hayashi et al. 1999](https://pubmed.ncbi.nlm.nih.gov/10483662/), and a [dream EEG database, 2025](https://www.nature.com/articles/s41467-025-61945-1).

### Heart and breath in step, and falling asleep

Two different things are easy to mix up:

- **RSA** (respiratory sinus arrhythmia): the pulse speeds up and slows down with the breath. Our resonance score measures this.
- **CRPS** (cardiorespiratory phase synchronization): the heartbeats keep falling on the **same places** of the breath, breath after breath. For example, always four beats a breath at the same four moments.

One can be there without the other.

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Bartsch et al. 2007](https://arxiv.org/pdf/physics/0701326) | 112 healthy people, whole nights. In step 3.8% of the time in non-REM sleep, 1.6% awake and 0.6% in REM | Even at its highest it is a small part of the time. Pairing the heart of one person with the breath of another still gave about 1% | Text |
| [Bartsch et al. 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3387128/) | 189 healthy people. In step 3.1% of the time in REM, 4.8% awake, 8.5% in light sleep, 12.8% in deep sleep. About ten times more sensitive to sleep stage than RSA | Says nothing about the moment of falling asleep, or about cause | Text |
| [Bartsch et al. 2014](https://pubmed.ncbi.nlm.nih.gov/25664348/) | RSA, CRPS and a third form of coupling come and go separately and can exist side by side | Same research group and kind of recordings | Summary |
| [Rzeczinski et al. 2002](https://eprints.lancs.ac.uk/id/eprint/31815/1/PRE2002PacedResp.pdf) | Six people breathed at set paces of 3 to 30 a minute. Heart and breath fell into step mostly at 9 to 30 breaths a minute | Only partly repeated on another day. **Six breaths a minute, our pace, lies outside that range** | Text |
| [Tsai et al. 2015](https://pubmed.ncbi.nlm.nih.gov/25234581/) | 14 people with insomnia and 14 good sleepers. Twenty minutes of breathing at six a minute before bed shortened the time to fall asleep in those with insomnia | Small, and insomnia was self-reported | Summary |
| [Sakakibara et al. 2013](https://pubmed.ncbi.nlm.nih.gov/23959190/) | 45 healthy young adults in three groups. Vagal heart activity in sleep rose only after heart rate variability biofeedback, not after autogenic training or nothing | It did not test falling asleep | Summary |
| [Eide et al. 2026](https://doi.org/10.1016/j.smrv.2026.102284) | Review of nine studies, 457 people. Reported sleep improved; measured sleep was inconclusive | We know it only through another site's account of the abstract | Not read |
| [The difficulty of staying awake during alpha/theta training, 2015](https://pubmed.ncbi.nlm.nih.gov/25835580/) | 40 people. 95% of them slept at some point during training. Only about two thirds of judgements about having slept were right | Another kind of training | Summary |

**What follows, and what does not.** Heart and breath come into step more in sleep. Whether bringing them into step helps sleep along is an open question, and nobody has tied it to hypnagogic experience. It can be tested.

**For the apps:** the chest app asks one yes/no question after each session. That records an experience. It cannot confirm a sleep stage or say when it happened. A falling pulse is a possible clue, not a detector.

## 5. Sound and guidance (version 2)

Some users said that hearing their heartbeat made them tense, and that the waves did not make clear when to breathe in or out.

| Study | What it found | Limits | Checked |
|---|---|---|---|
| Ehlers et al. 1988, *Behaviour Research and Therapy* 26(1), 1–11 | 25 people with panic disorder and 25 without heard a tone with every heartbeat. When the tones falsely sped up, the patients who believed them grew more anxious. While the tones were true, the groups did not differ | Old and small. It shows that a heartbeat that seems to speed up can frighten some people, not that hearing one's true heartbeat does | Summary |
| [Elliott et al. 2004](https://pmc.ncbi.nlm.nih.gov/articles/PMC8109322) | A trial of slow breathing with a device that plays two different tones, one for the in-breath and one for the out-breath | It tested blood pressure, not which sound is easiest to follow | Summary |
| [Oneda et al. 2010](https://www.nature.com/articles/hr201074) | 27 people with mild high blood pressure. Slow breathing led by a device's sounds lowered sympathetic nerve activity, and calm music did not | Small, and one session | Summary |

**For the apps:** the heartbeat is silent unless the person turns it on. In-breath and out-breath are two different sounds: a high bell and a low bell, each followed by quiet air that lasts as long as the breath. The first sound of version 2 was a tone that climbed and sank. Users of the chest app found it stressful, like a siren, so it was replaced on 1 January 2027. Nothing in the new sound slides in pitch. The voice names each breath at first and then steps back. That this is calmer is **our expectation, from users' comments. It has not been tested.** A fair test is to let the same people try both versions in random order and ask how tense they feel before and after.

**Still to check on a real phone:** a phone's speaker shakes the phone a little. The breathing sound has very little below about 190 Hz to keep this small, but its effect on the heartbeat reading has not been measured.

### The 7 Hz binaural background

An optional background in version 2: 146.5 Hz in the left ear, 153.5 Hz in the right.

The studies are in [section 11](#11-the-sound-test).

**For the apps:** the background is a sound some people may like. We do not claim that it creates theta waves or a hypnagogic state. It is off by default, and saved chest sessions note whether it was on, so that sessions with and without it can be compared. The tones are not hidden in noise. We chose low tones because they seem gentler and stay clear of the breathing sound. No study tells us that they work as well as higher ones.

## 6. Measuring with a phone

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Cinotti et al. 2025](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11859794/) | Phone on the chest. The rotation sensor found 97.3% of beats, the accelerometer 89.3%. Beat intervals agreed with ECG within about ±5 and ±7 ms | Ten healthy people at rest | Summary |
| [Nayak & Bolic 2024](https://doi.org/10.1109/OJIM.2024.3477572) | Lowest average errors: 2.33% for heart rate and 2.52% for breathing rate | These are the best cases, not typical ones | Summary |
| [Scarpetta et al. 2022](https://doi.org/10.1088/1748-0221/17/07/P07020) | Measured heartbeat and breath intervals together, checked against ECG and spirometry | We saw no figures in the summary | Summary |
| [Wang et al. 2018](https://www.frontiersin.org/articles/10.3389/fbioe.2018.00033) | Compared ways to read the pulse from face video. The best complete method was still off by about 10 beats a minute (RMSE) on a public set of recordings | Movement hurt more than changes of light | Text |

The camera app uses the plane-orthogonal-to-skin method (Wang et al. 2017) to cancel changes of light. We did not reopen that paper for this page.

## 7. What we found while building

These are engineering findings. Nearly all come from **simulated signals**. No one has compared the apps with an ECG.

**Chest app**
- In a web browser, the one phone we tried gave about 60 motion readings a second, rounded. That was enough for a pulse swing. For HRV it was too coarse at first: a few beats timed by the wrong bump, about 200 ms off, could multiply the figure by five. Timing every beat by both sensors, and leaving out the gaps on which they disagree or which jump more than 15% from their neighbours, brought it within about 10% of the truth in most simulated sessions (RMSSD 8 to 88 ms). With a very faint heartbeat a figure was off by 16% once. When fewer than 70% of the gaps are left, or a few large jumps make up most of the figure, the app says "Not clear". The 15% limit can read too low when HRV is very high. None of this was checked against an ECG.
- In simulation the rotation sensor was more dependable than the accelerometer. This matches Cinotti et al.
- One heartbeat can show two bumps close together. In a first real recording, timing by the wrong bump moved about a third of the beats by some 45 ms and made the score too low. Lining each beat up with the average beat fixed it.
- Slow drift in the pulse must be removed first, or it is mistaken for unsteady breathing.

**Camera app**
- The phone must stand still. In simulation the pulse was held 80–87% of the time on a steady phone, and only 9–18% in a moving hand.
- Searching for the strongest rhythm turned noise into scores of up to 24. Measuring only at the pace of the ring brought that down to 1, and real resonance read the same as before.
- The cost is that a person who breathes at another pace gets a low score, even if their own rhythm is good. In a five-minute simulation of six breaths a minute, the score was about 69 while the ring also showed six, and 1 when the ring moved to 4.5.
- Readings from a face sometimes jump to a rate no heart could reach in a second, and a few jumps were enough to hide real resonance. The score now leaves the far ones out and gives the others less weight. In simulated faces with little camera noise, the middle score rose from 5 to 25 for a pulse swing of 5 beats, and from 46 to 70 for a swing of 10. With no swing it stayed at 1, and nine in ten readings were 3 or less. With more camera noise the score is still mostly 1, even when the swing is real, so good light and a still head matter more than the method. Scores from before 28 December 2026 can't be compared with later ones.

**The score is our own.** It joins the size of the pulse swing at the pace of the breath with how steady that swing is:

`score = 100 × (1 − e^(−swing / 8)) × steadiness`, with the swing in beats a minute and steadiness from 0 to 1.

It is not a recognised medical measure. Use it to compare a person with themselves, not with others: the natural swing differs between people and usually shrinks with age.

## 8. Safety

- Do not put a phone on the chest with a pacemaker or another implanted heart device. The [FDA](https://www.fda.gov/radiation-emitting-products/cell-phones/magnets-cell-phones-and-smart-watches-may-affect-pacemakers-and-other-implanted-medical-devices) advises keeping phones at least 15 cm (six inches) away.
- Breathe softly. Do not hold or force the breath. If you feel dizzy, breathe normally.
- Never use the apps while driving or wherever falling asleep would be dangerous.

## 9. Open questions, and how to test them

1. **Are the readings right?** Record a session together with an ECG chest strap, and compare beat times and pulse swing. This comes first, because everything else rests on it.
2. **Does feedback add anything?** Compare three kinds of session in random order: normal breathing, a fixed slow pace, and the adaptive guide. Fincham et al. show why a good comparison matters.
3. **Does it lead to the hypnagogic state?** Compare how often people answer "Yes" after each kind of session. Decide the number of sessions and the measure of success beforehand.
4. **Is Bentov's wave real, or the phone's own wobble?** Repeat with different phones and positions, and with the phone on something that has no heartbeat.
5. **Does the brain follow?** Only EEG can answer this. Choose the band around 7 Hz in advance and compare it with its neighbours.

**What would prove the main idea wrong:** if "Yes" is no more common after adaptive sessions than after a fixed slow pace, the adaptation adds nothing.

## 10. The research version

A separate version of the chest app for the questions above. It is in `site/research/`. Versions 1 and 2 are unchanged.

### Four kinds of session

| Kind | What times the breath | What it is for |
|---|---|---|
| Natural | nothing | The baseline |
| Fixed | a clock, six breaths a minute | Slow breathing alone |
| Personal | a clock, at the pace this person's pulse follows best | Does a personal pace add anything? |
| Heart-timed | the person's own heartbeats, with the same aim of six a minute | Does live heart feedback add anything? |

Before the study, one session tries five paces (6.5 to 4.5 a minute, two minutes each) to find the personal one. Then come 12 sessions of 15 minutes: three rounds, each with all four kinds in random order. Length, voice, body scan, background sound and screen are the same in every kind. The 7 Hz background, the audible heartbeat and all live feedback are off. The app does not name the kind, and holds the numbers back until the end, although a person can of course tell a guide from no guide. A stopped session is noted and comes again as the same kind.

Each session has three parts: two minutes of the person's own breathing, about nine minutes in the middle, and three quiet minutes of their own breathing. Then comes one question: *Were you in a hypnagogic state at any point during this session?* Yes or no.

### A trap in the measurement

In the heart-timed kind the guide counts each breath in heartbeats. Whoever follows it well is in step **because of the guide**. In a simulated session with a perfect follower and no natural coupling, CRPS read 97% in the middle, and 0% in the same session's quiet end. So:

- CRPS in the **middle** only shows how well the guide was followed.
- CRPS in the **quiet end**, where nothing sounds a pace, is the fair measure in all four kinds. It is the one to compare.

### What is measured

All of it uses the breath as it was really taken, read from the slow tilt of the phone, and never the breath that was asked for.

- **Breaths a minute** and **pulse**.
- **RSA score**: `100 × (1 − e^(−swing / 8)) × steadiness`, as in the resonance score, but against the measured breath. The two are not the same number.
- **CRPS**: the share of time in which the beats keep their places in the breath, for any number from 2 to 16 beats a breath, over at least 30 seconds and five breaths. Beats the phone did not feel are left out, because the app fills them in from the rhythm.
- **Chance**: the same sum, with the heartbeats shifted in time against the breath, 60 times. Some step always comes about by chance, so CRPS means nothing without this number next to it. "More than chance" means closer in step than 95% of the shifted copies.
- **Vibration from 1 to 20 Hz**, the share of its energy near 7 Hz, and whether its peak moves with the pulse.
- **Signal quality**: how many heartbeats and breaths were clearly read.

**How heartbeats are found after a session.** The beats found while the session ran are averaged into a pattern. The pattern is compared with every moment of the session, and the row of beats is taken that fits best as a whole without sudden jumps of the rhythm. Until 1 January 2027 the app used only the beats found live. On a real recording of slow, deep breathing these missed almost half of beats that were in fact clear in both motion sensors, and that changed which pace came out best. In simulated sessions with known beats the new way found them to within about 5 thousandths of a second, and in recordings without any heart it reported no felt beats. The live guide still uses the old way, because it can't look ahead.

**The personal pace is a rough figure.** Each pace is tried once, always from fast to slow, so a difference between paces can also come from relaxing or tiring over time. The app says so when another pace scored more than 70% of the best one.

### What simulation says

- With no coupling, the app wrongly said "more than chance" in 6 of 150 simulated sessions, close to the 5% it is meant to allow. A strong natural lock was found every time (60 of 60).
- A strong pulse swing with the breath (RSA) did not by itself raise CRPS.
- At six breaths a minute there are about ten beats in a breath, so being in step means keeping each beat's place to about a fifth of a second. A simulated person who followed the heart-timed guide with a wobble of only 0.15 seconds from breath to breath was in step 13% of the time instead of nearly always. So CRPS says little during slow breathing. In the published recordings of sleep, people breathed naturally, with mostly three to six beats a breath.
- The test whether the vibration moves with the pulse gave the right answer for both simulated cases. It needs a pulse that changes by roughly 10% within the session. Otherwise the app says that it can't tell.

Nothing here has been checked against an ECG or a breathing belt.

### The plan, set before the first session

- **Main comparisons:** heart-timed against fixed (does the feedback add anything?), and fixed against natural (does slow breathing?). The measure is the share of "Yes".
- **Second:** is CRPS in the quiet end, above its own chance level, higher in sessions with a "Yes"?
- **Left out** of the second question, but not of the first: sessions in which fewer than 60% of the heartbeats or of the breathing were clear at the quiet end.
- **What 12 sessions can show:** that the method works, how often "Yes" comes, and how good the readings are. Not which kind is better. To tell 30% "Yes" from 60% reliably takes about 42 sessions of each kind.
- **What counts against the idea:** if a larger study finds "Yes" no more common after heart-timed than after fixed sessions, the feedback adds nothing to this experience.

A "Yes" is what a person reports. It is not a measured sleep stage.

## 11. The sound test

Can a sound move brain waves towards 7 Hz, and which sound does it best? Three things are often mixed up:

- **The brain follows the beat.** A small response at exactly the rate of the beat shows up in the EEG.
- **Theta rises.** There is more activity between 4 and 8 Hz, the brain's own.
- **The experience changes.** People feel calmer, or drift off.

One can happen without the others. No study we found shows that a sound brings the whole brain to a steady 7 Hz.

**The kinds of beat.** *Binaural*: one tone in each ear, a few hertz apart. The beat arises in the listener, and headphones are needed. *Plain* (monaural): the two tones are mixed first, so both ears hear the beat itself. *Pulsed* (isochronic): one tone switched on and off.

### Studies that found something

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Orozco Perez et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7082494) | 16 people, 8 minutes each of a binaural and a plain beat at 7 Hz (396.5 and 403.5 Hz). The brain followed both, and **the plain beat more strongly** | Theta as a whole did not rise, and fell in one region with the binaural beat. Relaxation and absorption did not change | Text |
| [Seifi Ala et al. 2018](https://www.sciencedirect.com/science/article/abs/pii/S1746809418300296) | 15 people, binaural 7 Hz (200 and 207 Hz). Nothing after 3 minutes; changes at the sides and top of the head after 6, and in brain networks after 9 | Small, and the changes were regional | Summary |
| [Jirakittayakorn & Wongsawat 2017](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2017.00365/full) | 28 people, binaural 6 Hz (250 and 256 Hz) for 30 minutes. Theta rose nearly everywhere within 10 minutes, and the rise then shrank | The comparison was silence, not another sound. Some low moods (annoyed, depressed, confused) went **up** | Text |
| [Scala et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12098959/) | 20 people at 6 Hz, 10 minutes each. Only the binaural beat raised 6 Hz activity above silence; the plain beat did not | Everyone heard them in the same order, binaural first after silence. The two were not compared directly | Text |
| [Kahathuduwa et al. 2025](https://www.mdpi.com/2673-9488/5/4/44) | 25 people. A binaural beat that **slid down** from each person's own main rhythm, steered by their EEG. All went below 8 Hz, against 12% with a tone without a beat | One sensor on the forehead, where eye movements show up. Authors founded the company behind it. Registered after the data were collected | Text |
| [Slide from 10 to 4 Hz](https://www.academia.edu/64409364/Psychophysiological_reactivity_to_auditory_Binaural_Beats_stimulation_in_the_alpha_and_theta_EEG_brain_wave_frequency_bands_A_randomized_double_blind_and_placebo_controlled_study_in_human_healthy_young_adult_subjects) | According to our notes: 12 people. Brain waves slowed over 25 minutes with a binaural beat sliding down, and not with the same noise without beats | We could not open it | Not read |
| [Beats from 0 to 3 Hz and sleep, 2024](https://academic.oup.com/sleep/article/47/10/zsae097/7647043) | 10 people. They fell asleep in about 6 minutes instead of 12 with a changing binaural beat | The comparison was **no sound**. The EEG did not follow the beat. Paid for mainly by an electronics maker | Text |
| [Costa et al. 2024](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1369485/full) | 31 people, 10 minutes of a very slow plain beat (0.2 Hz). Theta rose late in the sound | Silence was rated more relaxing than the beat, and a soft melody more pleasant | Text |
| [Roberts et al. 2018](https://www.repository.cam.ac.uk/bitstream/1810/285440/1/Roberts_Clarke_CogNeuro_AAM.pdf) | 40 people in the EEG part, 36 minutes of pulsed tones **with flashing light** at 5.5 Hz. Theta rose, also afterwards | Light and sound together, so the sound's share is unknown. Flashing light can trigger seizures, so we don't use it | Text |
| [Gordon et al. 2026](https://doi.org/10.1038/s41598-026-37700-x) | 40 people, ten minutes of drumming at each of three speeds. Those whose brains followed **four** beats a second more closely reported stronger altered states | They reported them at every speed, so it may mark who is open to such states, not what the drum does | Summary |
| [Hsiao et al. 2026](https://link.springer.com/article/10.1007/s00221-026-07387-7) | According to our notes: 52 people after cycling, 20 minutes of binaural beats at 5.5 to 8.5 Hz. Theta and alpha rose at the front of the head | We could not open it | Not read |
| [Meditative states, 2026](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0335580) | 219 students in two experiments, five minutes at home. They felt calmer and more focused after 6 Hz binaural beats | No EEG, and the study was advertised as being about well-being | Text |
| [Garcia-Argibay et al. 2019](https://pubmed.ncbi.nlm.nih.gov/30073406/) | Meta-analysis of 22 studies on memory, attention, anxiety and pain: a medium effect (g = 0.45), including less anxiety. Longer listening, and listening before the task, worked better | Many kinds of beat, not 7 Hz in particular | Summary |

### Studies that found nothing, or disagree

| Study | What it found | Limits | Checked |
|---|---|---|---|
| [Ingendoh et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10198548) | Systematic review of 14 EEG studies of binaural beats, ten of them with theta. Five fitted the idea that the brain follows the beat, eight did not, one was mixed. All studies that hid the beat in pink noise found nothing | Methods differed so much that the authors see no clear trend | Text |
| [Goodin et al. 2012](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0034789) | 31 people, binaural 7 and 16 Hz. No change in brain waves or alertness compared with white noise | Only two minutes of each, during a task | Text |

### What we take from them

- A plain beat is the better supported way to make the brain **follow** 7 Hz. Whether a binaural beat or a plain one brings more theta, or more drifting, is open.
- Very short listening mostly fails. The clearest theta effects came after 6 to 10 minutes, and longer was not always better.
- Sliding down from a waking rhythm is a plausible idea with little evidence behind it. Both slide studies we know of used binaural beats.
- A beat buried in noise did poorly, so we play it without noise.

### The test

It is part of the research version, and separate from the twelve breathing sessions.

| Version | What plays |
|---|---|
| Binaural | 245 Hz left and 255 Hz right at first, 246.5 and 253.5 Hz at the end |
| Plain beat | the same two tones, mixed, in both ears |
| No beat | 250 Hz in both ears |

The beat slides from 10 to 7 a second over 13 minutes, about as fast as in the 10 to 4 Hz study, and stays at 7 for seven more. So the sound lasts 20 minutes, and the whole session 25, with two quiet minutes before and after. 250 Hz is the pitch of the 2017 study. All three versions have the same loudness in each ear, and all need headphones, so that nothing else differs. The app first checks that left and right are separate. Nothing guides the breath. The phone lies on the chest and reads pulse and breathing as in the breathing study.

Nine sessions, three rounds with each version once in random order. The app does not say which one played until the end. Then the same question: *Were you in a hypnagogic state at any point during this session?*

**Set before the first session.** Main comparison: the share of "Yes" with the plain beat against the binaural one. Second: both against no beat. Without a difference there, any effect may come simply from lying still for 25 minutes with a soft sound.

**What it can't show**

- **Brain waves.** The phone can't measure them. Only an EEG can tell whether 7 Hz was reached.
- **That one sound is better**, from nine sessions. Three "Yes" against one can easily be chance. More rounds can be added.
- **A fully hidden comparison.** A plain beat is a clear pulse, a binaural one is fainter, and no beat is smooth. A listener may guess, and expecting it to work can change the answer.

**Checked so far:** the sound itself, by calculation. The beat starts at 10 and ends at 7 a second in the plain version, neither ear alone has any beat in the binaural one, and the loudness is equal within 2%. No person had used the test when this was written.

---

Found a mistake or a study we missed? Open an issue in this repository.
