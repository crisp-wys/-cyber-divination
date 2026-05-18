// ===== 基础历法类型 =====

export interface City {
  name: string;
  longitude: number;
  latitude: number;
}

export interface SolarTimeResult {
  trueSolarHour: number;
  timeOffset: number;
  shichen: string;
}

export interface PillarResult {
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  hourPillar: string;
}

export interface XunKongResult {
  xunKongDizhi: string[];
}

// ===== 六爻类型 =====

export type LineType = 'oldYang' | 'youngYang' | 'oldYin' | 'youngYin';

export interface HexagramLine {
  position: number;           // 1-6 (初爻到上爻)
  type: LineType;
  symbol: string;             // ⚊ ⚋ ⚊○ ⚋×
  isChanging: boolean;
  ganZhi: string;             // 纳甲干支 e.g. "甲子"
  liuQin: string;             // 六亲: 父母/兄弟/妻财/官鬼/子孙
  liuShou: string;            // 六兽: 青龙/朱雀/勾陈/螣蛇/白虎/玄武
  wuXing: string;             // 爻支五行: 金/木/水/火/土
}

export interface HexagramResult {
  originalIndex: number;      // 1-64
  originalName: string;
  transformedIndex: number;
  transformedName: string;
  lines: HexagramLine[];
  changingLines: number[];    // 动爻位置
  shiPosition: number;        // 世爻位置
  yingPosition: number;       // 应爻位置
  palaceName: string;         // 所属八宫
  palaceElement: string;      // 本宫五行
}

export interface HexagramTransformations {
  huGua: { index: number; name: string; lines: HexagramLine[] };
  cuoGua: { index: number; name: string; lines: HexagramLine[] };
  zongGua: { index: number; name: string; lines: HexagramLine[] };
}

// ===== 紫微斗数类型 =====

export interface ZiweiPalace {
  name: string;               // 命宫/兄弟/夫妻/子女/财帛/疾厄/迁移/交友/官禄/田宅/福德/父母
  zhiBranch: string;          // 宫位地支
  ganStem: string;            // 宫位天干
  majorStars: string[];       // 十四主星
  minorStars: string[];       // 辅星
}

export interface ZiweiChart {
  mingGong: ZiweiPalace;
  palaces: ZiweiPalace[];
  wuXingBureau: number;       // 五行局数 2/3/4/5/6
  siHua: { star: string; huaType: '化禄' | '化权' | '化科' | '化忌' }[];
}

// ===== 黄历类型 =====

export interface DayAlmanacEntry {
  date: string;               // "2026-05-18"
  lunarDate: string;          // "四月廿二"
  ganZhi: {
    year: string;
    month: string;
    day: string;
  };
  jianChu: string;            // 建除十二神
  yi: string[];               // 宜
  ji: string[];               // 忌
  solarTerm: string;          // 节气
  weekDay: string;
}

// ===== 用户上下文 =====

export interface UserContext {
  gender: 'male' | 'female';
  birthDate?: string;         // YYYY-MM-DD
  birthHour?: number;         // 0-23
  cityName?: string;          // 城市名
  industry?: string;
  background?: string;
  question?: string;          // 用户所问之事
  questionCategory?: '求财' | '求官' | '疾病' | '出行' | '情感' | '综合';
}

// ===== 占卜结果 =====

export type DivinationMethod = 'iching' | 'ziwei' | 'almanac' | 'combined';

export interface DivinationSummary {
  dateInfo: string;
  hexagramInfo: string;
  keyStars: string;
  almanacSummary: string;
}

export interface DivinationResult {
  method: DivinationMethod;
  timestamp: string;
  solarTime: SolarTimeResult;
  pillars: PillarResult;
  xunKong: XunKongResult;
  hexagram?: HexagramResult;
  hexagramTransformations?: HexagramTransformations;
  ziweiChart?: ZiweiChart;
  almanac: DayAlmanacEntry[];
  summary: DivinationSummary;
  userContext: UserContext;
}

// ===== RAG类型 =====

export interface RAGMatchResult {
  generalJudgment: string;
  careerJudgment: string;
  wealthJudgment: string;
  emotionJudgment: string;
  socialJudgment: string;
  actionGuide: {
    dos: string[];
    donts: string[];
    luckyColors: string[];
    luckyDirections: string[];
  };
  matchedPatterns: string[];
  energyLevels?: {
    career: number;
    wealth: number;
    emotion: number;
    social: number;
  };
}

export interface RAGSearchParams {
  category: string;
  hexagramIndex?: number;
  changingLines?: number[];
  liuQinShi?: string;
  ziweiStars?: string[];
  siHuaStars?: { star: string; huaType: string }[];
}

// ===== 聊天类型 =====

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

// ===== UI状态 =====

export type DivinationStage = 'asking' | 'casting' | 'result';

export interface LineRevealState {
  position: number;
  type: LineType;
  symbol: string;
  isChanging: boolean;
  revealed: boolean;
}
