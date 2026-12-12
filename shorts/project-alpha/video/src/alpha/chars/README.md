# Characters (The Fake Psychics)

API unchanged (`Character` incl. `opacity`, `sheen`) plus `sweat` (0..1 forehead drops), `glow` (0..1 HDR purple/cyan hand aura, additive quads), `bend` (0..1 spoon bend).

Chars: steve, mike, millionaire, professor, scientist, randi, reporter, reporter2, reporter3, banachek (old casts still work).

Poses, with one-shots in brackets: presentCheck (lift 0-8), stepOut (0-15, wave 18-44), coolWalk (32 f cycle, COOL_SPEED 0.975 m/s), mystic, stareSpoon*, handsOver (flex seat), wink (2-10), strain*, leanMic* (0-20), deadpan*, stunned (0-8), leanIn, proudArms, readLetter, tossLetter (release 9), lowerDome (0-25), sternArms, thinkSpoon, sitSmirk*, cardFlick (card 10-14), typing* (8 f), podiumAsk (0-12, podium 1.05 m), flashPhoto (flash 12-16), takeNotes, showSpoon (sparkle at bend>0.97), bow (down 10, up 24-34). * = seated, table 0.42 m ahead in side view.

Exprs: mysterious, smirk, stunned, strain, wink, deadpan, stern, showman.

Carries: spoon, bentSpoon, giantCheck, checkLeft/checkRight, clipboard, letter, photos, playingCard, pressCamera, notepad, microphone.

Caveats: a check pair = checkLeft + checkRight holders 1.08 m apart (CHECK_PAIR_SPACING), same z, facing 0, same start frame. Table, mic, podium and dome are world props. Constants are exported from index.ts.
