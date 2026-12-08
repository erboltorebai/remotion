# The Same Order Every Friday: ElevenLabs мәтіні

**Модель:** Eleven v3, тегтерді тек осы модель түсінеді.
**Stability:** Natural немесе Creative. Robust режимінде эмоция тегтері әлсіз шығады.

Әр блокты бөлек генерациялап, көрсетілген атпен сақтаңыз. Видеода әр сахнаға бір файл қойылады.

---

## Дауыстар

| Кейіпкер | Voice Library-ден қандай дауыс іздеу керек |
|---|---|
| NARRATOR | Warm, calm, middle-aged American male, storyteller |
| HAROLD | Old American male, 75+, soft, slightly raspy, gentle |
| NEIGHBOR | Female, 40s, American, kind, soft |

---

## 01_narrator.mp3 · Хук (0:00–0:04)
**Дауыс:** NARRATOR

```
[softly] Every Friday. [short pause] 7 PM. [short pause] Same house. [short pause] Same pizza.
```

## 02_harold.mp3 · Есік (0:04–0:11)
**Дауыс:** HAROLD

```
[warmly] Right on time, kid. [chuckles] Come in... have a slice.
```

## 03_narrator.mp3 · Монтаж (0:11–0:22)
**Дауыс:** NARRATOR

```
[thoughtful] At first, Jake said no. [short pause] Then he stayed for one slice. [short pause] Then two. [warmly] Harold told him about the war... about his wife, Margaret... [softly] about the little diner where they met.
```

## 04_narrator.mp3 · Үнсіздік (0:22–0:30)
**Дауыс:** NARRATOR

```
[long pause] [sad] Then one Friday... [short pause] [whispers] the order never came.
```

## 05_neighbor.mp3 · Үй (0:30–0:38)
**Дауыс:** NEIGHBOR

```
[gently] You must be Jake. [short pause] [sad] He left this for you.
```

## 06_harold.mp3 · Хат (0:38–0:50)
**Дауыс:** HAROLD

```
[softly] Jake... [short pause] I have a confession. [chuckles softly] I never liked pepperoni.
[sighs] After Margaret passed... nobody knocked on my door anymore.
[emotional] So every Friday... I ordered a reason for someone to knock.
[short pause] [voice breaking] Thank you for 156 Fridays. [whispers] They were the best years I had left.
```

---

## Барлығын бір файлмен шығару (Text to Dialogue)

ElevenLabs-тегі **Text to Dialogue** құралында әр жолға дауысты таңдаңыз. Бірақ видеоға бөлек файлдар (01–06) ыңғайлырақ, себебі уақытын сахнаға қарай жылжыту оңай.

```
NARRATOR: [softly] Every Friday. [short pause] 7 PM. [short pause] Same house. [short pause] Same pizza.
HAROLD: [warmly] Right on time, kid. [chuckles] Come in... have a slice.
NARRATOR: [thoughtful] At first, Jake said no. [short pause] Then he stayed for one slice. [short pause] Then two. [warmly] Harold told him about the war... about his wife, Margaret... [softly] about the little diner where they met.
NARRATOR: [long pause] [sad] Then one Friday... [short pause] [whispers] the order never came.
NEIGHBOR: [gently] You must be Jake. [short pause] [sad] He left this for you.
HAROLD: [softly] Jake... [short pause] I have a confession. [chuckles softly] I never liked pepperoni. [sighs] After Margaret passed... nobody knocked on my door anymore. [emotional] So every Friday... I ordered a reason for someone to knock. [short pause] [voice breaking] Thank you for 156 Fridays. [whispers] They were the best years I had left.
```

---

## Кеңестер
- **Тег нәтиже бермесе:** v3 тегтерді әрдайым дәл орындамайды. 2–3 рет генерациялап, ең жақсысын таңдаңыз.
- **`[voice breaking]` асыра шықса:** `[emotional]` тегімен ауыстырыңыз.
- **Үзіліс жеткіліксіз болса:** көп нүкте (`...`) немесе сызықша (`—`) қосыңыз.
- **Multilingual v2 моделін қолдансаңыз:** жақшадағы тегтерді алып тастап, `[short pause]` орнына `<break time="0.6s" />`, `[long pause]` орнына `<break time="1.5s" />` жазыңыз.
- **Дыбыс эффектілері** (жаңбыр, есік қағу, сағат) дауыспен бірге жасалмайды, оларды видеоға бөлек қосамыз.
