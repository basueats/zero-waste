import { surplusRecipes } from './recipes500Data';
import { surplusByproducts } from './byproducts500Data';

export interface StudyControlParameter {
  parameter: string;
  targetRange: string;
  measurementTool: string;
  correctiveAction: string;
}

export interface StudyTheoryModule {
  heading: string;
  content: string;
  formulaTitle?: string;
  formulaEquation?: string;
  safetyNote?: string;
}

export interface ChapterFormulationCase {
  title: string;
  mainByproduct: string;
  scientificMechanism: string;
  yieldAmount: string;
  keySteps: string[];
  chefTip: string;
  image: string;
}

export interface ChapterStudyMaterial {
  issueCoverage: string;
  executiveOverview: string;
  learningObjectives: string[];
  theoryModules: StudyTheoryModule[];
  controlMatrix: StudyControlParameter[];
  sopChecklist: string[];
  featuredFormulations: ChapterFormulationCase[];
}

export interface BuiltSlideSpec {
  id: string;
  slideNumber: number;
  title: string;
  subtitle?: string;
  conceptTag: string;
  bullets: string[];
  visualImage: string;
  visualCaption: string;
  keyMetricOrFormula?: {
    label: string;
    value: string;
    subtext: string;
  };
}

export interface BuiltNarrationLine {
  timestamp: string;
  seconds: number;
  speaker: string;
  text: string;
  slideIndex: number;
}

export interface BuiltResourceItem {
  id: string;
  title: string;
  filename: string;
  size: string;
}

export interface ChefInteractiveChallenge {
  id: string;
  triggerPercent: number;
  badgeLabel: 'Bin or Bank?' | 'Pass Check' | 'Kitchen Call' | 'Shift Rescue';
  prompt: string;
  scenarioContext: string;
  options: string[];
  correctIndex: number;
  chefFeedbackRight: string;
  chefFeedbackWrong: string;
  xpReward: number;
}

export interface ChefFlashcard {
  id: string;
  frontTag: string;
  frontPrompt: string;
  backAnswer: string;
  proTip: string;
}

export interface SaveOrScrapCard {
  id: string;
  itemName: string;
  kitchenSituation: string;
  correctCall: 'bank' | 'scrap';
  chefVerdict: string;
}

export interface MicroLessonBundle {
  id: string;
  parentChapterNumber: number;
  parentChapterTitle: string;
  partIndex: number; // 1..4
  partLabel: string;
  episodeTitle: string;
  chefHook: string;
  durationSeconds: number; // Strictly 120–175 seconds (2m 00s – 2m 55s)
  slides: BuiltSlideSpec[];
  resources: BuiltResourceItem[];
  transcript: BuiltNarrationLine[];
  studyMaterial: ChapterStudyMaterial;
  challenges: ChefInteractiveChallenge[];
  flashcards: ChefFlashcard[];
  saveOrScrapDeck: SaveOrScrapCard[];
  tonightShiftMoves: string[];
}

export interface BuiltLectureBundle {
  durationSeconds: number;
  slides: BuiltSlideSpec[];
  resources: BuiltResourceItem[];
  transcript: BuiltNarrationLine[];
  studyMaterial: ChapterStudyMaterial;
}

export interface ChapterSeedConfig {
  id: string;
  sectionNumber: number;
  chapterNumber: number; // 1..24
  title: string;
  issueRange: string;
  targetSeconds: number;
  focusKeywords: string[];
  heroImages: [string, string, string, string, string];
  executiveOverview: string;
  learningObjectives: string[];
  coreSlides: Array<{
    title: string;
    conceptTag: string;
    bullets: string[];
    visualCaption: string;
    metricLabel: string;
    metricValue: string;
    metricSubtext: string;
  }>;
  theoryModules: StudyTheoryModule[];
  controlMatrix: StudyControlParameter[];
  sopChecklist: string[];
  coreNarrationBlocks: Array<{
    slideIndex: number;
    paragraphs: string[];
  }>;
}

function formatTs(totalSecs: number): string {
  const safe = Math.max(0, Math.round(totalSecs));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function estimateLineSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3.5, words / 2.25);
}

function cleanText(raw: string): string {
  return raw
    .replace(/\[hl\]|\[\/hl\]/g, '')
    .replace(/💛\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function shortTopicFromTitle(title: string): string {
  const stripped = title.replace(/^\d+\.\s*/, '').trim();
  const colonSplit = stripped.split(':')[0].trim();
  return colonSplit.length > 42 ? `${colonSplit.slice(0, 40).trim()}…` : colonSplit;
}

function trimSentence(text: string, maxChars: number): string {
  const cleaned = cleanText(text);
  if (cleaned.length <= maxChars) return cleaned;
  const cut = cleaned.slice(0, maxChars);
  const lastPeriod = cut.lastIndexOf('.');
  if (lastPeriod > maxChars * 0.55) {
    return cut.slice(0, lastPeriod + 1);
  }
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxChars).trim()}…`;
}

// Deterministic shuffle of 3 options so correct answer isn't always Option A
function arrangeThreeOptions(
  correct: string,
  wrongA: string,
  wrongB: string,
  seedNum: number
): { options: string[]; correctIndex: number } {
  const slot = Math.abs(seedNum) % 3;
  if (slot === 0) return { options: [correct, wrongA, wrongB], correctIndex: 0 };
  if (slot === 1) return { options: [wrongA, correct, wrongB], correctIndex: 1 };
  return { options: [wrongA, wrongB, correct], correctIndex: 2 };
}

// Track used indices across chapters so every chapter explores unique dishes & byproducts first
const usedRecipeIndices = new Set<number>();
const usedByproductIndices = new Set<number>();

function pickChapterRecipes(keywords: string[], count: number) {
  const matches: Array<{ idx: number; item: (typeof surplusRecipes)[number] }> = [];
  const lowerKws = keywords.map((k) => k.toLowerCase());

  for (let i = 0; i < surplusRecipes.length && matches.length < count; i++) {
    if (usedRecipeIndices.has(i)) continue;
    const r = surplusRecipes[i];
    const hay = `${r.title} ${r.category} ${r.mainByproduct} ${r.scientificNote}`.toLowerCase();
    if (lowerKws.some((k) => hay.includes(k))) {
      matches.push({ idx: i, item: r });
      usedRecipeIndices.add(i);
    }
  }

  for (let i = 0; i < surplusRecipes.length && matches.length < count; i++) {
    if (usedRecipeIndices.has(i)) continue;
    matches.push({ idx: i, item: surplusRecipes[i] });
    usedRecipeIndices.add(i);
  }

  let cursor = (keywords.join('').length * 17) % surplusRecipes.length;
  while (matches.length < count && surplusRecipes.length > 0) {
    matches.push({ idx: cursor, item: surplusRecipes[cursor] });
    cursor = (cursor + 7) % surplusRecipes.length;
  }

  return matches.map((m) => m.item);
}

function pickChapterByproducts(keywords: string[], count: number) {
  const matches: Array<{ idx: number; item: (typeof surplusByproducts)[number] }> = [];
  const lowerKws = keywords.map((k) => k.toLowerCase());

  for (let i = 0; i < surplusByproducts.length && matches.length < count; i++) {
    if (usedByproductIndices.has(i)) continue;
    const b = surplusByproducts[i];
    const hay = `${b.name} ${b.category} ${b.headline} ${b.scientificMechanism} ${b.potentialByproducts.join(' ')}`.toLowerCase();
    if (lowerKws.some((k) => hay.includes(k))) {
      matches.push({ idx: i, item: b });
      usedByproductIndices.add(i);
    }
  }

  for (let i = 0; i < surplusByproducts.length && matches.length < count; i++) {
    if (usedByproductIndices.has(i)) continue;
    matches.push({ idx: i, item: surplusByproducts[i] });
    usedByproductIndices.add(i);
  }

  let cursor = (keywords.join('').length * 13) % surplusByproducts.length;
  while (matches.length < count && surplusByproducts.length > 0) {
    matches.push({ idx: cursor, item: surplusByproducts[cursor] });
    cursor = (cursor + 11) % surplusByproducts.length;
  }

  return matches.map((m) => m.item);
}

function buildTimedTranscript(
  rawLines: Array<{ slideIndex: number; text: string }>,
  targetSeconds: number,
  maxSlideIdx: number
): BuiltNarrationLine[] {
  const cleanedLines = rawLines
    .map((l) => ({
      slideIndex: Math.min(maxSlideIdx, Math.max(0, l.slideIndex)),
      text: l.text.replace(/\s+/g, ' ').trim(),
    }))
    .filter((l) => l.text.length > 0);

  const rawTotal = Math.max(
    1,
    cleanedLines.reduce((sum, l) => sum + estimateLineSeconds(l.text), 0)
  );
  const scaleFactor = targetSeconds / rawTotal;
  const transcript: BuiltNarrationLine[] = [];
  let cursor = 0;

  for (const line of cleanedLines) {
    const dur = estimateLineSeconds(line.text) * scaleFactor;
    transcript.push({
      timestamp: formatTs(cursor),
      seconds: Math.round(cursor),
      speaker: 'Dr. Chef Supritam Basu',
      text: line.text,
      slideIndex: line.slideIndex,
    });
    cursor += dur;
  }

  return transcript;
}

/**
 * Splits every chapter into 4 punchy, zero-fluff 2–3 minute interactive chef micro-lessons
 * (averaging ~2m 25s each) complete with mid-video "Chef's Call" challenges,
 * flip flashcards, and rapid-fire Save-or-Scrap kitchen drills.
 */
export function buildMicroLessonsForChapter(config: ChapterSeedConfig): MicroLessonBundle[] {
  const chapterRecipes = pickChapterRecipes(config.focusKeywords, 8);
  const chapterByproducts = pickChapterByproducts(config.focusKeywords, 6);

  const slug = config.id.replace(/[^a-z0-9]+/gi, '_');
  const shortTopic = shortTopicFromTitle(config.title);
  const sharedResources: BuiltResourceItem[] = [
    {
      id: `${config.id}-res-1`,
      title: `Ch ${config.chapterNumber} Chef Pocket SOP & Line Sheet (${config.issueRange}).pdf`,
      filename: `Ch${config.chapterNumber}_${slug}_Chef_Pocket_SOP.pdf`,
      size: '1.45 MB',
    },
    {
      id: `${config.id}-res-2`,
      title: `Ch ${config.chapterNumber} Station Control Log & Yield Worksheet.xlsx`,
      filename: `Ch${config.chapterNumber}_Station_Control_Log.xlsx`,
      size: '840 KB',
    },
    {
      id: `${config.id}-res-3`,
      title: `Ch ${config.chapterNumber} Scrap-to-Menu Formulation Cards.pdf`,
      filename: `Ch${config.chapterNumber}_ZeroWaste_Cards.pdf`,
      size: '1.22 MB',
    },
  ];

  const sharedStudyMaterial: ChapterStudyMaterial = {
    issueCoverage: config.issueRange,
    executiveOverview: config.executiveOverview,
    learningObjectives: config.learningObjectives,
    theoryModules: config.theoryModules,
    controlMatrix: config.controlMatrix,
    sopChecklist: config.sopChecklist,
    featuredFormulations: chapterRecipes.slice(0, 6).map((r) => ({
      title: r.title,
      mainByproduct: r.mainByproduct,
      scientificMechanism: r.scientificNote,
      yieldAmount: r.yieldAmount,
      keySteps: r.method,
      chefTip: r.chefTips,
      image: r.image,
    })),
  };

  const cs0 = config.coreSlides[0];
  const cs1 = config.coreSlides[1] || cs0;
  const cs2 = config.coreSlides[2] || cs1;
  const cs3 = config.coreSlides[3] || cs2;

  const tm0 = config.theoryModules[0];
  const tm1 = config.theoryModules[1] || tm0;
  const tm2 = config.theoryModules[2] || tm1;
  const tm3 = config.theoryModules[3] || tm2;

  const cm0 = config.controlMatrix[0];
  const cm1 = config.controlMatrix[1] || cm0;
  const cm2 = config.controlMatrix[2] || cm1;
  const cm3 = config.controlMatrix[3] || cm2;

  const bp0 = chapterByproducts[0];
  const bp1 = chapterByproducts[1] || bp0;
  const bp2 = chapterByproducts[2] || bp1;

  const r0 = chapterRecipes[0];
  const r1 = chapterRecipes[1] || r0;
  const r2 = chapterRecipes[2] || r1;
  const r3 = chapterRecipes[3] || r2;

  const bp0Short = bp0.name.split('(')[0].trim();
  const bp1Short = bp1.name.split('(')[0].trim();
  const bp2Short = bp2.name.split('(')[0].trim();
  const r0Short = r0.title.replace(/^Dr\.\s*Chef\s*Basu’s\s*/i, '').trim();
  const r1Short = r1.title.replace(/^Dr\.\s*Chef\s*Basu’s\s*/i, '').trim();

  // Helper to build a fun 3-card Save-or-Scrap deck unique per part
  const makeSaveOrScrap = (partNum: number): SaveOrScrapCard[] => {
    const firstBp = partNum % 2 === 1 ? bp0 : bp1;
    const secondBp = partNum % 2 === 1 ? bp2 : bp0;
    const firstRec = partNum % 2 === 1 ? r0 : r1;
    const secondRec = partNum % 2 === 1 ? r2 : r3;
    const rejectScenarios = [
      {
        itemName: 'Floor-Dropped Prep Trim & Soiled Towel Mix',
        kitchenSituation: 'Prep trim accidentally fell beside the dish pit and touched wet sanitizer rag.',
        chefVerdict: 'Scrap to compost immediately! Zero-waste never compromises HACCP food safety.',
      },
      {
        itemName: 'Unlabeled 6-Hour Room-Temp Trim Bin',
        kitchenSituation: 'No day-dot, sitting above 18°C near the range since morning prep.',
        chefVerdict: 'Scrap it, Chef! Unknown time-temperature exposure in the danger zone never goes back into service.',
      },
      {
        itemName: 'Plastic-Film Contaminated Scrap Bucket',
        kitchenSituation: 'Cling wrap shreds and parchment grease got tossed into the green veggie trim insert.',
        chefVerdict: 'Scrap or discard contaminated layer — physical hazards ruin entire stock and dehydrator batches.',
      },
      {
        itemName: 'Mold-Spotted Walk-In Cut Produce',
        kitchenSituation: 'Soft produce at the back of the walk-in showing visible white surface fuzz.',
        chefVerdict: 'Straight to compost! Catch it 48 hours earlier with strict FIFO day-dots next shift.',
      },
    ];
    const reject = rejectScenarios[(config.chapterNumber + partNum) % rejectScenarios.length];

    const cards: SaveOrScrapCard[] = [
      {
        id: `${config.id}-p${partNum}-sos-1`,
        itemName: `${firstBp.name.split('(')[0].trim()} — ${firstBp.potentialByproducts[0] || 'Clean Prep Trim'}`,
        kitchenSituation: `Clean, chilled trim isolated at prep (${firstBp.weightWasteStatistic}).`,
        correctCall: 'bank',
        chefVerdict: `Bank it! Turn it directly into ${firstRec.title.replace(/^Dr\.\s*Chef\s*Basu’s\s*/i, '')} (${firstRec.yieldAmount}). ${trimSentence(firstBp.easyTip, 110)}`,
      },
      {
        id: `${config.id}-p${partNum}-sos-2`,
        itemName: reject.itemName,
        kitchenSituation: reject.kitchenSituation,
        correctCall: 'scrap',
        chefVerdict: reject.chefVerdict,
      },
      {
        id: `${config.id}-p${partNum}-sos-3`,
        itemName: `${secondBp.name.split('(')[0].trim()} — ${secondBp.potentialByproducts[1] || secondBp.potentialByproducts[0] || 'Secondary Trim'}`,
        kitchenSituation: `Fresh shift trimmings held cleanly at 2°C in a labeled insert.`,
        correctCall: 'bank',
        chefVerdict: `Bank it! Great sink for ${secondRec.title.replace(/^Dr\.\s*Chef\s*Basu’s\s*/i, '')} — ${trimSentence(secondBp.scientificMechanism, 105)}`,
      },
    ];
    return cards;
  };

  // =========================================================================
  // EPISODE 1: QUICK HOOK & THE KITCHEN FIX (~2m 15s = 135s)
  // =========================================================================
  const p1Narration1 = config.coreNarrationBlocks[0]?.paragraphs[0]
    || `Chef, let us cut straight to the chase on ${shortTopic}.`;
  const p1Narration2 = config.coreNarrationBlocks[0]?.paragraphs[1]
    || trimSentence(config.executiveOverview, 240);
  const p1ChallengeOpts = arrangeThreeOptions(
    `${cs0.metricValue} — ${trimSentence(cs0.metricSubtext, 70)}`,
    `Wait until monthly inventory count and estimate trim weight by eye`,
    `Toss all prep trimmings into one general black liner to save 30 seconds`,
    config.chapterNumber * 3 + 1
  );

  const part1Duration = 135; // 2:15
  const part1Slides: BuiltSlideSpec[] = [
    {
      id: `${config.id}-p1-s1`,
      slideNumber: 1,
      title: cs0.title,
      conceptTag: `2-Min Quick Hit · Ch ${config.chapterNumber}.1`,
      bullets: cs0.bullets.slice(0, 4),
      visualImage: config.heroImages[0],
      visualCaption: cs0.visualCaption,
      keyMetricOrFormula: {
        label: cs0.metricLabel,
        value: cs0.metricValue,
        subtext: cs0.metricSubtext,
      },
    },
    {
      id: `${config.id}-p1-s2`,
      slideNumber: 2,
      title: cs1.title,
      conceptTag: `Line Execution · Ch ${config.chapterNumber}.1`,
      bullets: cs1.bullets.slice(0, 4),
      visualImage: config.heroImages[1],
      visualCaption: cs1.visualCaption,
      keyMetricOrFormula: {
        label: cs1.metricLabel,
        value: cs1.metricValue,
        subtext: cs1.metricSubtext,
      },
    },
  ];

  const part1: MicroLessonBundle = {
    id: `${config.id}-p1`,
    parentChapterNumber: config.chapterNumber,
    parentChapterTitle: config.title,
    partIndex: 1,
    partLabel: 'Quick Hit',
    episodeTitle: `${config.chapterNumber}.1 ${cs0.title} — 2-Min Line Brief`,
    chefHook: `No fluff: why ${shortTopic.toLowerCase()} leaks profit every shift and the fast fix on the pass.`,
    durationSeconds: part1Duration,
    slides: part1Slides,
    resources: sharedResources,
    transcript: buildTimedTranscript(
      [
        {
          slideIndex: 0,
          text: `Chef, two minutes on the clock — no boring theory, straight to what works on a live kitchen line. Today we are tackling ${shortTopic}.`,
        },
        {
          slideIndex: 0,
          text: trimSentence(p1Narration1, 250),
        },
        {
          slideIndex: 0,
          text: `Lock this benchmark onto your station clipboard: ${cs0.metricLabel} is ${cs0.metricValue}. ${cs0.metricSubtext}.`,
        },
        {
          slideIndex: 0,
          text: trimSentence(p1Narration2, 230),
        },
        {
          slideIndex: 1,
          text: `Now look at slide two: ${cs1.title}. Here is how fast-moving brigades actually execute this without slowing down prep.`,
        },
        {
          slideIndex: 1,
          text: `${cleanText(cs1.bullets[0] || '')} ${cleanText(cs1.bullets[1] || '')}`,
        },
        {
          slideIndex: 1,
          text: `${cleanText(cs1.bullets[2] || '')} Keep your target locked at ${cs1.metricValue} — ${cs1.metricSubtext}.`,
        },
        {
          slideIndex: 1,
          text: `That is your 2-minute brief done, Chef. Knock out the quick Chef's Call challenge, and let us jump straight into the station math in Part 2.`,
        },
      ],
      part1Duration,
      part1Slides.length - 1
    ),
    studyMaterial: sharedStudyMaterial,
    challenges: [
      {
        id: `${config.id}-p1-ch1`,
        triggerPercent: 0.52,
        badgeLabel: 'Kitchen Call',
        prompt: `You are running pre-shift briefing on "${shortTopic}". What is the exact kitchen standard you lock in for ${cs0.metricLabel}?`,
        scenarioContext: `Dinner prep starts in 10 minutes — your commis wants the fast rule, not a textbook.`,
        options: p1ChallengeOpts.options,
        correctIndex: p1ChallengeOpts.correctIndex,
        chefFeedbackRight: `Heard, Chef! Spot on — locking ${cs0.metricLabel} at ${cs0.metricValue} stops margin leaks on shift one.`,
        chefFeedbackWrong: `Hold the pass, Chef! The real benchmark here is ${cs0.metricValue} (${cs0.metricSubtext}). Never eyeball it!`,
        xpReward: 25,
      },
    ],
    flashcards: [
      {
        id: `${config.id}-p1-fc1`,
        frontTag: 'Key Benchmark',
        frontPrompt: `What is the station target for ${cs0.metricLabel}?`,
        backAnswer: `${cs0.metricValue}`,
        proTip: cs0.metricSubtext,
      },
      {
        id: `${config.id}-p1-fc2`,
        frontTag: 'Line Rule',
        frontPrompt: `What is the #1 kitchen execution focus in ${cs1.title}?`,
        backAnswer: trimSentence(cs1.bullets[0] || config.learningObjectives[0], 140),
        proTip: `Target speed/spec: ${cs1.metricValue}.`,
      },
      {
        id: `${config.id}-p1-fc3`,
        frontTag: 'Why It Pays',
        frontPrompt: tm0 ? `Why does ${tm0.heading.replace(/^\d+\.\d+\s*/, '')} matter to food cost?` : 'Why track clean trims separately?',
        backAnswer: trimSentence(tm0?.formulaEquation || tm0?.content || config.executiveOverview, 150),
        proTip: tm0?.safetyNote || 'Keep clean trims strictly separate from general bin liners.',
      },
    ],
    saveOrScrapDeck: makeSaveOrScrap(1),
    tonightShiftMoves: [
      cleanText(config.sopChecklist[0] || `Verify ${cs0.metricLabel} (${cs0.metricValue}) at start of shift.`),
      cleanText(cs1.bullets[0] || `Brief your line cooks in 60 seconds on ${cs1.title}.`),
      `Set up one clean dedicated stainless insert for ${bp0Short} trims before first ticket prints.`,
    ],
  };

  // =========================================================================
  // EPISODE 2: STATION MATH, SCIENCE & CONTROL NUMBERS (~2m 25s = 145s)
  // =========================================================================
  const part2Duration = 145; // 2:25
  const p2ChallengeOpts = arrangeThreeOptions(
    `${cm0.targetRange} (checked with ${cm0.measurementTool})`,
    `Run by feel and only adjust if a guest sends the plate back`,
    `Double the holding time and skip logging during busy Friday service`,
    config.chapterNumber * 5 + 2
  );

  const part2Slides: BuiltSlideSpec[] = [
    {
      id: `${config.id}-p2-s1`,
      slideNumber: 1,
      title: cs2.title,
      conceptTag: `Station Numbers · Ch ${config.chapterNumber}.2`,
      bullets: cs2.bullets.slice(0, 4),
      visualImage: config.heroImages[2],
      visualCaption: cs2.visualCaption,
      keyMetricOrFormula: {
        label: cs2.metricLabel,
        value: cs2.metricValue,
        subtext: cs2.metricSubtext,
      },
    },
    {
      id: `${config.id}-p2-s2`,
      slideNumber: 2,
      title: cs3.title,
      conceptTag: `Kitchen Controls · Ch ${config.chapterNumber}.2`,
      bullets: [
        ...cs3.bullets.slice(0, 2),
        `💛 [hl]${cm0.parameter}:[/hl] ${cm0.targetRange} (${cm0.measurementTool}).`,
        `💛 [hl]${cm1.parameter}:[/hl] ${cm1.targetRange} (${cm1.measurementTool}).`,
      ],
      visualImage: config.heroImages[3],
      visualCaption: cs3.visualCaption,
      keyMetricOrFormula: {
        label: tm0?.formulaTitle || cs3.metricLabel,
        value: cs3.metricValue,
        subtext: tm0?.formulaEquation ? trimSentence(tm0.formulaEquation, 75) : cs3.metricSubtext,
      },
    },
  ];

  const part2: MicroLessonBundle = {
    id: `${config.id}-p2`,
    parentChapterNumber: config.chapterNumber,
    parentChapterTitle: config.title,
    partIndex: 2,
    partLabel: 'Line Math',
    episodeTitle: `${config.chapterNumber}.2 ${cs2.title} — Numbers That Matter`,
    chefHook: `Skip the lecture: the exact formula, temp, and yield benchmark to keep on your station.`,
    durationSeconds: part2Duration,
    slides: part2Slides,
    resources: sharedResources,
    transcript: buildTimedTranscript(
      [
        {
          slideIndex: 0,
          text: `Welcome back, Chef. Two and a half minutes to nail the exact numbers behind ${cs2.title} — zero academic jargon, just usable line math.`,
        },
        {
          slideIndex: 0,
          text: `${cleanText(cs2.bullets[0] || '')} ${cleanText(cs2.bullets[1] || '')}`,
        },
        {
          slideIndex: 0,
          text: tm0?.formulaEquation
            ? `Write this one formula on a piece of tape above your prep table: ${tm0.formulaTitle} equals ${tm0.formulaEquation}.`
            : `Keep your eye on ${cs2.metricLabel}: ${cs2.metricValue}. ${cs2.metricSubtext}.`,
        },
        {
          slideIndex: 0,
          text: trimSentence(tm1?.content || cs2.bullets[2] || '', 220),
        },
        {
          slideIndex: 1,
          text: `Flip to slide two for your station control lock on ${cs3.title}.`,
        },
        {
          slideIndex: 1,
          text: `Control number one: ${cm0.parameter} stays locked at ${cm0.targetRange}, checked with ${cm0.measurementTool}.`,
        },
        {
          slideIndex: 1,
          text: `Control number two: ${cm1.parameter} holds at ${cm1.targetRange}. If it drifts, your instant fix is simple: ${cm1.correctiveAction}`,
        },
        {
          slideIndex: 1,
          text: `You now own the numbers, Chef. Up next in Part 3, we jump onto the cutting board and turn real scraps into menu-ready plates in under three minutes.`,
        },
      ],
      part2Duration,
      part2Slides.length - 1
    ),
    studyMaterial: sharedStudyMaterial,
    challenges: [
      {
        id: `${config.id}-p2-ch1`,
        triggerPercent: 0.54,
        badgeLabel: 'Pass Check',
        prompt: `Sous chef walks up to inspect "${cm0.parameter}". What target spec keeps your batch pass-ready?`,
        scenarioContext: `Quick pass inspection mid-prep — hit the right spec before heat goes on.`,
        options: p2ChallengeOpts.options,
        correctIndex: p2ChallengeOpts.correctIndex,
        chefFeedbackRight: `Yes, Chef! ${cm0.targetRange} verified via ${cm0.measurementTool} keeps yield and quality dead-consistent.`,
        chefFeedbackWrong: `Watch the spec, Chef! Always hold ${cm0.parameter} at ${cm0.targetRange} using ${cm0.measurementTool}.`,
        xpReward: 30,
      },
    ],
    flashcards: [
      {
        id: `${config.id}-p2-fc1`,
        frontTag: 'Station Control #1',
        frontPrompt: `Target range & tool for ${cm0.parameter}?`,
        backAnswer: `${cm0.targetRange} — Tool: ${cm0.measurementTool}`,
        proTip: `If it drifts: ${cm0.correctiveAction}`,
      },
      {
        id: `${config.id}-p2-fc2`,
        frontTag: 'Station Control #2',
        frontPrompt: `Target range & tool for ${cm1.parameter}?`,
        backAnswer: `${cm1.targetRange} — Tool: ${cm1.measurementTool}`,
        proTip: `If it drifts: ${cm1.correctiveAction}`,
      },
      {
        id: `${config.id}-p2-fc3`,
        frontTag: 'Quick Formula',
        frontPrompt: tm0?.formulaTitle || `Key Metric: ${cs2.metricLabel}`,
        backAnswer: tm0?.formulaEquation || `${cs2.metricValue} — ${cs2.metricSubtext}`,
        proTip: `Also track ${cs3.metricLabel}: ${cs3.metricValue}.`,
      },
    ],
    saveOrScrapDeck: makeSaveOrScrap(2),
    tonightShiftMoves: [
      `Check ${cm0.parameter} (${cm0.targetRange}) with ${cm0.measurementTool} before service.`,
      `Verify ${cm1.parameter} (${cm1.targetRange}) on your prep checklist.`,
      `Post the ${cs2.metricLabel} (${cs2.metricValue}) benchmark on the prep whiteboard.`,
    ],
  };

  // =========================================================================
  // EPISODE 3: LIVE SCRAP-TO-MENU KITCHEN LAB (~2m 45s = 165s)
  // =========================================================================
  const part3Duration = 165; // 2:45
  const p3ChallengeOpts = arrangeThreeOptions(
    `Bank it into ${r0Short} (${r0.yieldAmount}) — ${trimSentence(bp0.easyTip, 65)}`,
    `Dump it straight into general waste — peels and trims have zero flavor`,
    `Leave it uncovered at room temp until tomorrow's morning crew arrives`,
    config.chapterNumber * 7 + 3
  );

  const part3Slides: BuiltSlideSpec[] = [
    {
      id: `${config.id}-p3-s1`,
      slideNumber: 1,
      title: `Line Build 1: ${bp0Short} → ${r0Short.slice(0, 42)}`,
      conceptTag: `Scrap-to-Menu Lab · Ch ${config.chapterNumber}.3`,
      bullets: [
        `💛 [hl]What Usually Hits the Bin:[/hl] ${bp0.potentialByproducts.slice(0, 3).join(', ')} (${bp0.weightWasteStatistic}).`,
        `💛 [hl]Why It Works:[/hl] ${trimSentence(bp0.scientificMechanism, 125)}`,
        `💛 [hl]Fast Dish Output:[/hl] ${r0Short} · Yield ${r0.yieldAmount} (${r0.prepTime} prep).`,
        `💛 [hl]Chef Shortcut:[/hl] ${trimSentence(bp0.easyTip, 115)}`,
      ],
      visualImage: r0.image || bp0.image || config.heroImages[4],
      visualCaption: `Live transformation: ${bp0Short} trims converted into ${r0.category}.`,
      keyMetricOrFormula: {
        label: 'Recovered Batch Yield',
        value: r0.yieldAmount,
        subtext: `${r0.prepTime} active prep · ${r0.cookTime} finish`,
      },
    },
    {
      id: `${config.id}-p3-s2`,
      slideNumber: 2,
      title: `Line Build 2: ${bp1Short} → ${r1Short.slice(0, 42)}`,
      conceptTag: `Secondary Profit Sink · Ch ${config.chapterNumber}.3`,
      bullets: [
        `💛 [hl]Reclaimed Stream:[/hl] ${bp1.potentialByproducts.slice(0, 3).join(', ')} (${bp1.weightWasteStatistic}).`,
        `💛 [hl]Kitchen Science:[/hl] ${trimSentence(r1.scientificNote, 125)}`,
        `💛 [hl]Execution Steps:[/hl] ${trimSentence(r1.method.slice(0, 2).join(' '), 130)}`,
        `💛 [hl]Line Pro Tip:[/hl] ${trimSentence(r1.chefTips, 115)}`,
      ],
      visualImage: r1.image || bp1.image || config.heroImages[0],
      visualCaption: `Secondary sink: ${bp1Short} transformed into ${r1.category}.`,
      keyMetricOrFormula: {
        label: 'Lab 2 Batch Yield',
        value: r1.yieldAmount,
        subtext: trimSentence(bp1.easyTip, 75),
      },
    },
  ];

  const r0Ings = r0.ingredients
    .slice(0, 3)
    .map((ing) => `${ing.amount} ${ing.item}`)
    .join(', ');
  const r1Ings = r1.ingredients
    .slice(0, 3)
    .map((ing) => `${ing.amount} ${ing.item}`)
    .join(', ');

  const part3: MicroLessonBundle = {
    id: `${config.id}-p3`,
    parentChapterNumber: config.chapterNumber,
    parentChapterTitle: config.title,
    partIndex: 3,
    partLabel: 'Kitchen Lab',
    episodeTitle: `${config.chapterNumber}.3 Kitchen Lab: ${bp0Short} & ${bp1Short} Money-Makers`,
    chefHook: `Two real scrap-to-menu builds in under 3 minutes — pure flavor, zero bin waste.`,
    durationSeconds: part3Duration,
    slides: part3Slides,
    resources: sharedResources,
    transcript: buildTimedTranscript(
      [
        {
          slideIndex: 0,
          text: `Alright Chef, knives out — this is the fun part. Under three minutes to turn two everyday prep scraps into high-margin flavor bombs.`,
        },
        {
          slideIndex: 0,
          text: `First up: ${bp0Short}. Most kitchens throw away ${bp0.potentialByproducts.slice(0, 3).join(', ')} — ${bp0.weightWasteStatistic}. That is cash going straight into the trash.`,
        },
        {
          slideIndex: 0,
          text: `Instead, build ${r0Short}. Pull ${r0Ings} on your station. Here is the chef trick: ${trimSentence(bp0.easyTip, 150)}`,
        },
        {
          slideIndex: 0,
          text: `${trimSentence(r0.method[0] || '', 160)} ${trimSentence(r0.chefTips, 140)}`,
        },
        {
          slideIndex: 1,
          text: `Now swing to slide two for Line Build number two: ${bp1Short}.`,
        },
        {
          slideIndex: 1,
          text: `Take those clean ${bp1.potentialByproducts.slice(0, 2).join(' and ')} trims with ${r1Ings} and fire ${r1Short} — full batch yield ${r1.yieldAmount}.`,
        },
        {
          slideIndex: 1,
          text: `Why does this punch so hard on the palate? ${trimSentence(r1.scientificNote, 175)}`,
        },
        {
          slideIndex: 1,
          text: `Final chef note: ${trimSentence(r1.chefTips, 150)} Try the Bin-or-Bank call now, then let us wrap with a 2-minute shift drill in Part 4.`,
        },
      ],
      part3Duration,
      part3Slides.length - 1
    ),
    studyMaterial: sharedStudyMaterial,
    challenges: [
      {
        id: `${config.id}-p3-ch1`,
        triggerPercent: 0.50,
        badgeLabel: 'Bin or Bank?',
        prompt: `Prep crew just handed you a full 6th-pan of clean ${bp0Short} trims (${bp0.potentialByproducts[0] || 'trimmings'}). What is the Chef's Call?`,
        scenarioContext: `Mid-shift prep rush — 30 seconds to decide whether this hits the bin or boosts food cost.`,
        options: p3ChallengeOpts.options,
        correctIndex: p3ChallengeOpts.correctIndex,
        chefFeedbackRight: `Boom, Chef! Banking ${bp0Short} into ${r0Short} recovers ${r0.yieldAmount} of pure menu value.`,
        chefFeedbackWrong: `Never bin flavor you already paid for, Chef! Convert clean ${bp0Short} into ${r0Short} (${r0.yieldAmount}).`,
        xpReward: 35,
      },
    ],
    flashcards: [
      {
        id: `${config.id}-p3-fc1`,
        frontTag: 'Scrap → Dish #1',
        frontPrompt: `Best menu sink for ${bp0Short} (${bp0.potentialByproducts[0] || 'trims'})?`,
        backAnswer: `${r0Short} (Yield: ${r0.yieldAmount})`,
        proTip: bp0.easyTip,
      },
      {
        id: `${config.id}-p3-fc2`,
        frontTag: 'Scrap → Dish #2',
        frontPrompt: `Best menu sink for ${bp1Short} (${bp1.potentialByproducts[0] || 'trims'})?`,
        backAnswer: `${r1Short} (Yield: ${r1.yieldAmount})`,
        proTip: r1.chefTips,
      },
      {
        id: `${config.id}-p3-fc3`,
        frontTag: 'Flavor Science',
        frontPrompt: `Why do ${bp0Short} trims pack so much culinary value?`,
        backAnswer: trimSentence(bp0.scientificMechanism, 145),
        proTip: `Extra sinks: ${bp0.culinaryApplications.slice(0, 2).join(' · ')}.`,
      },
    ],
    saveOrScrapDeck: makeSaveOrScrap(3),
    tonightShiftMoves: [
      `Save clean ${bp0Short} (${bp0.potentialByproducts[0] || 'trims'}) in a labeled 1/6 pan during prep.`,
      `Test a small batch of ${r0Short} for family meal or tasting special.`,
      `Show one commis the ${bp1Short} recovery hack during afternoon prep.`,
    ],
  };

  // =========================================================================
  // EPISODE 4: SHIFT SOP, CRISIS RESCUE & EXAM READY (~2m 10s = 130s)
  // =========================================================================
  const part4Duration = 130; // 2:10
  const p4ChallengeOpts = arrangeThreeOptions(
    cm2.correctiveAction,
    `Ignore the drift tonight and hope tomorrow's morning shift fixes it`,
    `Serve it anyway without logging a corrective action on the station sheet`,
    config.chapterNumber * 11 + 4
  );

  const part4Slides: BuiltSlideSpec[] = [
    {
      id: `${config.id}-p4-s1`,
      slideNumber: 1,
      title: `Shift Rescue: Fixing Drift on the Pass`,
      conceptTag: `HACCP & Crisis Drill · Ch ${config.chapterNumber}.4`,
      bullets: [
        `💛 [hl]Watch ${cm2.parameter}:[/hl] Hold at ${cm2.targetRange} (${cm2.measurementTool}).`,
        `💛 [hl]Instant Fix:[/hl] ${cm2.correctiveAction}`,
        `💛 [hl]Watch ${cm3.parameter}:[/hl] Hold at ${cm3.targetRange} (${cm3.measurementTool}).`,
        `💛 [hl]Instant Fix:[/hl] ${cm3.correctiveAction}`,
      ],
      visualImage: config.heroImages[4],
      visualCaption: `Rapid corrective actions to protect safety, flavor, and yield.`,
      keyMetricOrFormula: {
        label: 'Critical Lock',
        value: cm2.targetRange.slice(0, 22),
        subtext: cm2.parameter,
      },
    },
    {
      id: `${config.id}-p4-s2`,
      slideNumber: 2,
      title: `60-Second Shift Closeout & Section Exam Prep`,
      conceptTag: `Brigade Standard · Ch ${config.chapterNumber}.4`,
      bullets: [
        `💛 [hl]Closeout 1:[/hl] ${cleanText(config.sopChecklist[0] || 'Tare-weigh and log recovered trim weight.')}`,
        `💛 [hl]Closeout 2:[/hl] ${cleanText(config.sopChecklist[1] || 'Day-dot, seal, and chill secondary vessels to 1–4°C.')}`,
        `💛 [hl]Closeout 3:[/hl] ${cleanText(config.sopChecklist[2] || 'Hand off clean trim ledger to the next shift.')}`,
        `💛 [hl]Next Milestone:[/hl] Finish Section ${config.sectionNumber} & pass the 10-question exam (≥ 37%).`,
      ],
      visualImage: config.heroImages[0],
      visualCaption: `Chapter ${config.chapterNumber} end-of-shift checklist and exam readiness.`,
      keyMetricOrFormula: {
        label: 'Section Exam Pass',
        value: '≥ 37% Score',
        subtext: `Unlocks Section ${Math.min(12, config.sectionNumber + 1)} & counts toward Zero Wastz Certificate`,
      },
    },
  ];

  const part4: MicroLessonBundle = {
    id: `${config.id}-p4`,
    parentChapterNumber: config.chapterNumber,
    parentChapterTitle: config.title,
    partIndex: 4,
    partLabel: 'Shift Drill',
    episodeTitle: `${config.chapterNumber}.4 Shift Rescue, SOP & Speed Wrap (${shortTopic})`,
    chefHook: `Two minutes to lock in your shift-close SOPs and crush the Section ${config.sectionNumber} quiz.`,
    durationSeconds: part4Duration,
    slides: part4Slides,
    resources: sharedResources,
    transcript: buildTimedTranscript(
      [
        {
          slideIndex: 0,
          text: `Final two minutes on Chapter ${config.chapterNumber}, Chef! Let us make sure this sticks during Friday night chaos, not just on paper.`,
        },
        {
          slideIndex: 0,
          text: `First crisis check: ${cm2.parameter} must hold at ${cm2.targetRange}. The second you spot drift on your ${cm2.measurementTool}, do not hesitate — ${cm2.correctiveAction}`,
        },
        {
          slideIndex: 0,
          text: `Second crisis check: ${cm3.parameter} stays at ${cm3.targetRange}. If it slips, execute immediately: ${cm3.correctiveAction}`,
        },
        {
          slideIndex: 1,
          text: `Now slide two — your sixty-second shift closeout ritual before you hang up your apron.`,
        },
        {
          slideIndex: 1,
          text: `Step one: ${cleanText(config.sopChecklist[0] || 'Tare-weigh clean station trims.')} Step two: ${cleanText(config.sopChecklist[1] || 'Day-dot and chill every reclaimed container.')}`,
        },
        {
          slideIndex: 1,
          text: `Step three: ${cleanText(config.sopChecklist[2] || 'Verify zero plastic or grease entered clean trim bins.')} ${trimSentence(tm3?.content || '', 155)}`,
        },
        {
          slideIndex: 1,
          text: `That is Chapter ${config.chapterNumber} wrapped — fast, sharp, and built for real chefs. Knock out the Shift Rescue drill below, then roll right into the next micro-lesson or Section ${config.sectionNumber} exam!`,
        },
      ],
      part4Duration,
      part4Slides.length - 1
    ),
    studyMaterial: sharedStudyMaterial,
    challenges: [
      {
        id: `${config.id}-p4-ch1`,
        triggerPercent: 0.48,
        badgeLabel: 'Shift Rescue',
        prompt: `Alert on the pass! Your ${cm2.measurementTool} shows "${cm2.parameter}" has drifted outside ${cm2.targetRange}. What is your instant rescue move?`,
        scenarioContext: `Peak service check — save the batch safely without stalling the kitchen.`,
        options: p4ChallengeOpts.options,
        correctIndex: p4ChallengeOpts.correctIndex,
        chefFeedbackRight: `Sharp call, Chef! Immediate corrective action (${cm2.correctiveAction}) keeps standards airtight.`,
        chefFeedbackWrong: `Careful, Chef — never let a spec slide! Always run the exact fix: ${cm2.correctiveAction}`,
        xpReward: 30,
      },
    ],
    flashcards: [
      {
        id: `${config.id}-p4-fc1`,
        frontTag: 'Crisis Rescue #1',
        frontPrompt: `Corrective action if ${cm2.parameter} drifts off ${cm2.targetRange}?`,
        backAnswer: cm2.correctiveAction,
        proTip: `Verify with ${cm2.measurementTool}.`,
      },
      {
        id: `${config.id}-p4-fc2`,
        frontTag: 'Crisis Rescue #2',
        frontPrompt: `Corrective action if ${cm3.parameter} drifts off ${cm3.targetRange}?`,
        backAnswer: cm3.correctiveAction,
        proTip: `Verify with ${cm3.measurementTool}.`,
      },
      {
        id: `${config.id}-p4-fc3`,
        frontTag: 'Shift Closeout',
        frontPrompt: `Top SOP habit before clocking out on ${shortTopic}?`,
        backAnswer: cleanText(config.sopChecklist[0] || 'Tare-weigh, day-dot, and log shift trims.'),
        proTip: cleanText(config.sopChecklist[1] || 'Chill reclaimed trims cleanly to 1–4°C.'),
      },
    ],
    saveOrScrapDeck: makeSaveOrScrap(4),
    tonightShiftMoves: [
      cleanText(config.sopChecklist[2] || `Audit ${cm2.parameter} before dinner service starts.`),
      cleanText(config.sopChecklist[3] || `Verify every trim container has a clear date & chef initials.`),
      `Complete the Section ${config.sectionNumber} 10-question exam (≥ 37%) to unlock the next section.`,
    ],
  };

  return [part1, part2, part3, part4];
}

// Legacy wrapper retained for compatibility
export function buildExtensiveChapter(config: ChapterSeedConfig): BuiltLectureBundle {
  const parts = buildMicroLessonsForChapter(config);
  const first = parts[0];
  return {
    durationSeconds: first.durationSeconds,
    slides: first.slides,
    resources: first.resources,
    transcript: first.transcript,
    studyMaterial: first.studyMaterial,
  };
}
