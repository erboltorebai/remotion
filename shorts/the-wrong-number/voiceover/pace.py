import subprocess, json, os
SRC = "/root/.claude/uploads/fd652cdd-e705-52b8-a668-281075f3e1f3/13899b4d-ElevenLabs_2026-12-09T13_44_37_Jesse_-_Animation_Character__Friendly_eleven_v3.mp3"
END = 60.186
TEMPO = 1.2
P = [
 (0.00, 3.10, "For four years, she texted her dead son.", 0.35),
 (4.52, 5.05, "This year...", 0.2),
 (5.54, 6.70, "someone texted back.", 0.5),
 (7.88, 9.84, "Danny was nineteen when the accident happened.", 0.25),
 (10.57, 14.24, "Every year on his birthday, Martha sent the same message to his old number.", 0.3),
 (15.06, 16.35, "Happy birthday, sweetheart.", 0.2),
 (16.82, 17.51, "I miss you.", 0.45),
 (18.43, 19.05, "Year one.", 0.15),
 (19.46, 20.12, "No reply.", 0.25),
 (21.02, 21.71, "Year two.", 0.15),
 (22.18, 22.59, "Nothing.", 0.25),
 (23.69, 27.64, "Year three. She knew no one would answer. She just needed to say it.", 0.5),
 (28.87, 29.70, "Year four...", 0.35),
 (30.60, 31.53, "her phone buzzed.", 0.45),
 (32.54, 33.29, "Thank you, Mom.", 0.6),
 (34.08, 35.07, "Her hands were shaking.", 0.15),
 (35.40, 36.28, "She called the number.", 0.4),
 (37.14, 39.96, "I'm so sorry. I got this number two years ago.", 0.2),
 (40.62, 41.96, "I read every message.", 0.3),
 (42.69, 44.01, "I grew up in foster care.", 0.2),
 (44.59, 46.43, "Nobody ever said happy birthday to me.", 0.3),
 (47.32, 47.81, "I just...", 0.35),
 (49.05, 50.39, "wanted to know how it felt.", 0.7),
 (52.23, 54.35, "That Sunday, Martha made dinner for two.", 0.4),
 (55.07, 57.27, "Now every year, she bakes two cakes.", 0.2),
 (57.82, 58.60, "One for Danny,", 0.25),
 (59.35, END, "and one for Leo.", 0.0),
]
os.makedirs("seg", exist_ok=True)
SR = 44100
def dur(f):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]).decode())
lst=[]; t=0.0; timeline=[]
for i,(s,e,txt,pause) in enumerate(P):
    s0=max(0,s-0.05); e0=min(END,e+0.12)
    out=f"seg/{i:02d}.wav"
    subprocess.run(["ffmpeg","-loglevel","error","-y","-ss",f"{s0}","-to",f"{e0}","-i",SRC,
        "-af",f"afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse,rubberband=tempo={TEMPO}:pitch=1:formant=preserved:transients=smooth",
        "-ar",str(SR),"-ac","1",out],check=True)
    d=dur(out)
    timeline.append({"start":round(t,2),"end":round(t+d,2),"text":txt})
    lst.append(out); t+=d
    if pause>0:
        sil=f"seg/{i:02d}_sil.wav"
        subprocess.run(["ffmpeg","-loglevel","error","-y","-f","lavfi","-i",f"anullsrc=r={SR}:cl=mono","-t",f"{pause}",sil],check=True)
        lst.append(sil); t+=pause
open("list.txt","w").write("".join(f"file '{f}'\n" for f in lst))
subprocess.run(["ffmpeg","-loglevel","error","-y","-f","concat","-safe","0","-i","list.txt",
    "-af","loudnorm=I=-16:TP=-1.5:LRA=11","-ar","44100","-c:a","libmp3lame","-b:a","192k","voiceover-fast.mp3"],check=True)
json.dump(timeline,open("timeline-fast.json","w"),indent=1)
print("total", round(dur("voiceover-fast.mp3"),2))
for x in timeline: print(f'{x["start"]:6.2f}-{x["end"]:6.2f}', x["text"])
