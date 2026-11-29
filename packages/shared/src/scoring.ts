/**
 * 计分与判定（T2.2，需求 §4.1.6：作答 → 维度原始分 → 转化分 → 阈值判定 → 主体质 + 兼夹倾向）。
 *
 * 纯函数、无副作用、不依赖时间与随机 —— 同一份作答任意次运行结果一致（验收 A1）。
 *
 * ⚠️ 阈值与转化分口径：当前按国标判定口径实现（转化分 =（原始分 − 条目数）/（条目数 × 4）× 100）。
 * 需求 §4.1.1 明确要求按 **GB/T 46939—2025 正文**复核，不得沿用旧版公式而不核对。
 * 复核时只改 `DEFAULT_SCORING_CONFIG`（或调用方传入自定义 config），判定逻辑与接口不变。
 */

/** 九种体质维度码（与 Prisma 枚举 ConstitutionDimension 逐值一致） */
export const CONSTITUTION_DIMENSIONS = [
  'pinghe',
  'qixu',
  'yangxu',
  'yinxu',
  'tanshi',
  'shire',
  'xueyu',
  'qiyu',
  'tebing',
] as const;

export type ConstitutionDimension = (typeof CONSTITUTION_DIMENSIONS)[number];

/** 维度中文名（报告/结论文案用） */
export const CONSTITUTION_LABELS: Record<ConstitutionDimension, string> = {
  pinghe: '平和质',
  qixu: '气虚质',
  yangxu: '阳虚质',
  yinxu: '阴虚质',
  tanshi: '痰湿质',
  shire: '湿热质',
  xueyu: '血瘀质',
  qiyu: '气郁质',
  tebing: '特禀质',
};

/** 平和质维度：单独判定，不作为兼夹 */
export const BALANCED_DIMENSION: ConstitutionDimension = 'pinghe';

/** 量表题目元信息（来自 T2.1 配置：题序、维度、是否反向） */
export interface ScaleQuestionMeta {
  seq: number;
  dimension: ConstitutionDimension;
  reverse: boolean;
}

/** 作答：题序 → 选项分值（1–5），缺项为 undefined */
export type AnswerSheet = Readonly<Record<number, number | undefined>>;

export interface DimensionScore {
  dimension: ConstitutionDimension;
  label: string;
  questionCount: number;
  answeredCount: number;
  rawScore: number;
  convertedScore: number;
}

/** 偏颇体质判定档位：是 / 倾向是 / 否 */
export type BiasedLevel = 'yes' | 'tendency' | 'no';

/** 平和质判定档位（“基本是平和质”单列，标准里的第三种结论） */
export type BalancedLevel = 'yes' | 'basically' | 'no';

export interface DimensionJudgement {
  dimension: ConstitutionDimension;
  label: string;
  convertedScore: number;
  level: BiasedLevel;
}

export interface PrimaryJudgement extends DimensionJudgement {
  /** 主体质是否来自平和质判定 */
  fromBalanced: boolean;
  /** 平和质判「基本是」（结论文案追加「（基本是）」，仅 fromBalanced 时有意义） */
  basic?: boolean;
}

export interface BalancedJudgement {
  dimension: ConstitutionDimension;
  label: string;
  convertedScore: number;
  level: BalancedLevel;
}

/** 判定阈值配置（待 GB/T 46939—2025 正文复核） */
export interface ScoringConfig {
  /** 平和质判「是」的转化分下限 */
  balancedYesMin: number;
  /** 平和质判「是」时，其他体质须全部低于此值 */
  balancedConcurrentMax: number;
  /** 平和质判「基本是」时，其他体质须全部低于此值 */
  balancedBasicMax: number;
  /** 偏颇体质判「是」的转化分下限 */
  biasedYesMin: number;
  /** 偏颇体质判「倾向是」的转化分下限 */
  biasedTendencyMin: number;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  balancedYesMin: 60,
  balancedConcurrentMax: 30,
  balancedBasicMax: 40,
  biasedYesMin: 40,
  biasedTendencyMin: 30,
};

export interface ScoringResult {
  /** 是否全部作答（缺项一律不出判定） */
  complete: boolean;
  missingSeqs: number[];
  dimensions: DimensionScore[];
  balanced: BalancedJudgement;
  primary: PrimaryJudgement | null;
  /** 兼夹：其余「是」的偏颇体质在前，「倾向是」的在后 */
  concurrent: DimensionJudgement[];
  /** 结构化结论文案，例：主体质：气虚质；兼夹倾向：痰湿质（倾向） */
  conclusion: string;
}

/** 反向计分：6 − 值（1↔5、2↔4、3 不变） */
export function effectiveScore(value: number, reverse: boolean): number {
  return reverse ? 6 - value : value;
}

/** 转化分：((原始分 − 条目数) / (条目数 × 4)) × 100，保留 2 位小数 */
export function convertRawScore(rawScore: number, questionCount: number): number {
  if (questionCount <= 0) {
    return 0;
  }
  return Math.round(((rawScore - questionCount) / (questionCount * 4)) * 10000) / 100;
}

export function isValidAnswer(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function biasedLevel(convertedScore: number, config: ScoringConfig): BiasedLevel {
  if (convertedScore >= config.biasedYesMin) {
    return 'yes';
  }
  return convertedScore >= config.biasedTendencyMin ? 'tendency' : 'no';
}

/** 判定排序：分数降序；同分按维度声明顺序，保证并列时结果确定 */
function sortJudgements(judgements: DimensionJudgement[]): DimensionJudgement[] {
  return [...judgements].sort((a, b) => {
    if (b.convertedScore !== a.convertedScore) {
      return b.convertedScore - a.convertedScore;
    }
    return (
      CONSTITUTION_DIMENSIONS.indexOf(a.dimension) - CONSTITUTION_DIMENSIONS.indexOf(b.dimension)
    );
  });
}

function buildConclusion(
  primary: PrimaryJudgement | null,
  concurrent: DimensionJudgement[],
): string {
  const concurrentText = concurrent
    .map((item) => `${item.label}${item.level === 'tendency' ? '（倾向）' : ''}`)
    .join('、');

  if (!primary) {
    return concurrent.length === 0 ? '未达判定阈值' : `未达主体质判定线；倾向：${concurrentText}`;
  }
  const head = `主体质：${primary.label}${primary.basic ? '（基本是）' : ''}`;
  return concurrent.length === 0 ? head : `${head}；兼夹倾向：${concurrentText}`;
}

/**
 * 计分与判定主入口。
 *
 * 规则要点：
 * - 缺项：`complete=false`，返回缺失题序，不做任何判定（接口层据此返回 400）；
 * - 平和质单独判定（“是”/“基本是”），且不作为兼夹；
 * - 偏颇体质按阈值分「是 / 倾向是 / 否」；存在「是」时取最高分为主体质，其余“是”+“倾向是”为兼夹；
 * - 无「是」时：平和质「是」→ 主体质为平和质；「基本是」或全部未达线 → 主体质为空，倾向列表给出提示。
 */
export function scoreScale(
  questions: readonly ScaleQuestionMeta[],
  answers: AnswerSheet,
  config: ScoringConfig = DEFAULT_SCORING_CONFIG,
): ScoringResult {
  const missingSeqs = questions
    .filter((question) => !isValidAnswer(answers[question.seq]))
    .map((question) => question.seq)
    .sort((a, b) => a - b);

  const dimensions: DimensionScore[] = CONSTITUTION_DIMENSIONS.map((dimension) => {
    const own = questions.filter((question) => question.dimension === dimension);
    let rawScore = 0;
    let answeredCount = 0;
    for (const question of own) {
      const answer = answers[question.seq];
      if (!isValidAnswer(answer)) {
        continue;
      }
      rawScore += effectiveScore(answer, question.reverse);
      answeredCount += 1;
    }
    return {
      dimension,
      label: CONSTITUTION_LABELS[dimension],
      questionCount: own.length,
      answeredCount,
      rawScore,
      convertedScore: convertRawScore(rawScore, own.length),
    };
  });

  const balancedScore = dimensions.find((item) => item.dimension === BALANCED_DIMENSION);
  if (!balancedScore) {
    throw new Error('量表缺少平和质维度，无法判定');
  }
  const biasedScores = dimensions.filter((item) => item.dimension !== BALANCED_DIMENSION);
  const complete = missingSeqs.length === 0;

  const balanced: BalancedJudgement = {
    dimension: BALANCED_DIMENSION,
    label: CONSTITUTION_LABELS[BALANCED_DIMENSION],
    convertedScore: balancedScore.convertedScore,
    level: 'no',
  };

  if (!complete) {
    return {
      complete: false,
      missingSeqs,
      dimensions,
      balanced,
      primary: null,
      concurrent: [],
      conclusion: '作答未完成，不生成判定',
    };
  }

  const allBelow = (limit: number) => biasedScores.every((item) => item.convertedScore < limit);
  if (
    balancedScore.convertedScore >= config.balancedYesMin &&
    allBelow(config.balancedConcurrentMax)
  ) {
    balanced.level = 'yes';
  } else if (
    balancedScore.convertedScore >= config.balancedYesMin &&
    allBelow(config.balancedBasicMax)
  ) {
    balanced.level = 'basically';
  }

  const biasedJudgements: DimensionJudgement[] = biasedScores.map((item) => ({
    dimension: item.dimension,
    label: item.label,
    convertedScore: item.convertedScore,
    level: biasedLevel(item.convertedScore, config),
  }));
  const yesList = sortJudgements(biasedJudgements.filter((item) => item.level === 'yes'));
  const tendencyList = sortJudgements(biasedJudgements.filter((item) => item.level === 'tendency'));

  let primary: PrimaryJudgement | null = null;
  let concurrent: DimensionJudgement[] = [];

  if (yesList.length > 0) {
    primary = { ...yesList[0], fromBalanced: false };
    concurrent = [...yesList.slice(1), ...tendencyList];
  } else if (balanced.level === 'yes') {
    primary = {
      dimension: BALANCED_DIMENSION,
      label: CONSTITUTION_LABELS[BALANCED_DIMENSION],
      convertedScore: balancedScore.convertedScore,
      level: 'yes',
      fromBalanced: true,
    };
  } else if (balanced.level === 'basically') {
    primary = {
      dimension: BALANCED_DIMENSION,
      label: CONSTITUTION_LABELS[BALANCED_DIMENSION],
      convertedScore: balancedScore.convertedScore,
      level: 'yes',
      fromBalanced: true,
      basic: true,
    };
    concurrent = [...tendencyList];
  } else {
    concurrent = [...tendencyList];
  }

  return {
    complete: true,
    missingSeqs: [],
    dimensions,
    balanced,
    primary,
    concurrent,
    conclusion: buildConclusion(primary, concurrent),
  };
}
