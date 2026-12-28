import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

export interface Country {
  code: string;
  name: string;
  flag: string;
  region: string;
  subregion?: string;
  capital?: string[];
  population?: number;
  area?: number;
  languages?: Record<string, string>;
  currencies?: Record<string, { name: string; symbol?: string }>;
}

export interface GameQuestion {
  id: string;
  country: Country;
  options: Country[];
  type: 'flag-to-name' | 'name-to-flag' | 'capital' | 'mixed';
}

export interface GameAnswer {
  questionId: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeSpent: number;
  timestamp: number;
}

export interface GameSession {
  id: string;
  questions: GameQuestion[];
  answers: GameAnswer[];
  currentQuestionIndex: number;
  startTime: number;
  endTime?: number;
  settings: GameSettings;
  score: number;
  totalTime: number;
  isCompleted: boolean;
}

export interface GameSettings {
  region: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert' | 'erudite';
  questionCount: number;
  timeLimit?: number;
  gameMode: 'classic' | 'time-attack' | 'survival' | 'mistakes';
  questionTypes: ('flag-to-name' | 'name-to-flag' | 'capital' | 'mixed')[];
}

export interface UserStatistics {
  totalGames: number;
  totalQuestions: number;
  correctAnswers: number;
  averageScore: number;
  bestScore: number;
  totalTime: number;
  averageTime: number;
  streakCurrent: number;
  streakBest: number;
  regionStats: Record<string, {
    games: number;
    correct: number;
    total: number;
    accuracy: number;
  }>;
  difficultyStats: Record<string, {
    games: number;
    correct: number;
    total: number;
    accuracy: number;
  }>;
  mistakeCountries: Record<string, {
    country: Country;
    mistakes: number;
    lastMistake: number;
  }>;
}

export interface GameState {
  // Game data
  countries: Country[];
  currentSession: GameSession | null;
  gameHistory: GameSession[];
  statistics: UserStatistics;
  
  // UI state
  isLoading: boolean;
  error: string | null;
  isOnline: boolean;
  
  // Settings
  settings: GameSettings;
  language: string;
  theme: 'light' | 'dark' | 'system';
  
  // Actions
  setCountries: (countries: Country[]) => void;
  startGame: (settings: GameSettings) => void;
  answerQuestion: (answer: GameAnswer) => void;
  nextQuestion: () => void;
  endGame: () => void;
  resetGame: () => void;
  
  // Statistics actions
  addMistake: (country: Country) => void;
  getMistakeCountries: () => Country[];
  
  // Settings actions
  updateSettings: (settings: Partial<GameSettings>) => void;
  setLanguage: (language: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  
  // Utility actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setOnlineStatus: (online: boolean) => void;
  clearData: () => void;
}

const defaultSettings: GameSettings = {
  region: 'all',
  difficulty: 'medium',
  questionCount: 10,
  timeLimit: 30,
  gameMode: 'classic',
  questionTypes: ['flag-to-name', 'name-to-flag'],
};

const defaultStatistics: UserStatistics = {
  totalGames: 0,
  totalQuestions: 0,
  correctAnswers: 0,
  averageScore: 0,
  bestScore: 0,
  totalTime: 0,
  averageTime: 0,
  streakCurrent: 0,
  streakBest: 0,
  regionStats: {},
  difficultyStats: {},
  mistakeCountries: {},
};

function recordResult(stats: UserStatistics, session: GameSession) {
  const total = session.answers.length;
  const correct = session.answers.filter(answer => answer.isCorrect).length;
  const score = Math.round(correct / total * 100);
  stats.totalGames += 1;
  stats.totalQuestions += total;
  stats.correctAnswers += correct;
  stats.totalTime += session.totalTime;
  stats.averageScore = Math.round(stats.correctAnswers / stats.totalQuestions * 100);
  // Session times are milliseconds, while the statistics page formats seconds.
  stats.averageTime = Math.round(stats.totalTime / stats.totalQuestions / 1000);
  stats.bestScore = Math.max(stats.bestScore, score);
  stats.streakCurrent = score >= 80 ? stats.streakCurrent + 1 : 0;
  stats.streakBest = Math.max(stats.streakBest, stats.streakCurrent);

  for (const [group, key] of [
    [stats.regionStats, session.settings.region],
    [stats.difficultyStats, session.settings.difficulty],
  ] as const) {
    const row = group[key] ??= { games: 0, correct: 0, total: 0, accuracy: 0 };
    row.games += 1;
    row.correct += correct;
    row.total += total;
    row.accuracy = Math.round(row.correct / row.total * 100);
  }
}

// Commit the result and counters in the same Immer update. The results modal opens later.
function finishSession(state: GameState) {
  const session = state.currentSession;
  if (!session || session.isCompleted || !session.questions.length ||
      session.answers.length !== session.questions.length ||
      state.gameHistory.some(game => game.id === session.id)) return;

  session.isCompleted = true;
  session.endTime = Date.now();
  session.totalTime = session.endTime - session.startTime;
  recordResult(state.statistics, session);
  state.gameHistory.unshift(session);
  if (state.gameHistory.length > 50) state.gameHistory.length = 50;
}

// Earlier versions could persist the finished session while overwriting the counters.
function restoreStatistics(state: GameState) {
  if (state.statistics.totalGames !== 0 || !state.gameHistory.length) return;
  const stats: UserStatistics = {
    ...defaultStatistics, regionStats: {}, difficultyStats: {},
    mistakeCountries: state.statistics.mistakeCountries,
  };
  const seen = new Set<string>();
  for (const game of [...state.gameHistory].reverse()) {
    if (!game.isCompleted || !game.answers?.length || !game.settings || seen.has(game.id)) continue;
    seen.add(game.id);
    recordResult(stats, game);
  }
  state.statistics = stats;
}

export const useGameStore = create<GameState>()(
  persist(
    immer((set, get) => ({
      // Initial state
      countries: [],
      currentSession: null,
      gameHistory: [],
      statistics: defaultStatistics,
      isLoading: false,
      error: null,
      isOnline: true,
      settings: defaultSettings,
      language: 'ru',
      theme: 'system',

      // Game actions
      setCountries: (countries) => set((state) => {
        state.countries = countries;
      }),

      startGame: (settings) => set((state) => {
        console.log('🎮 Starting game with settings:', settings);
        console.log('📊 Current countries in store:', state.countries.length);
        
        // Check if we have countries
        if (state.countries.length === 0) {
          console.error('❌ No countries loaded! Cannot start game.');
          state.error = 'No countries loaded';
          return;
        }
        
        // Filter countries by region
        let filteredCountries = state.countries;
        
        if (settings.region !== 'all') {
          const normalizeRegion = (region: string) => region.toLowerCase().trim();
          
          console.log('🔍 Filtering by region:', settings.region);
          console.log('📈 Available countries before filtering:', filteredCountries.length);
          
          filteredCountries = state.countries.filter(country => {
            const countryRegion = normalizeRegion(country.region);
            const targetRegion = normalizeRegion(settings.region);
            
            const matches = countryRegion === targetRegion || 
                           countryRegion.includes(targetRegion) ||
                           targetRegion.includes(countryRegion);
            
            if (matches) {
              console.log(`✓ ${country.name} (${country.region}) matches ${settings.region}`);
            }
            
            return matches;
          });
          
          console.log('📊 Countries after filtering:', filteredCountries.length);
          console.log('🏁 Filtered countries:', filteredCountries.map(c => `${c.name} (${c.region})`).join(', '));
        }

        // Check if we have enough countries
        if (filteredCountries.length < 4) {
          console.error('❌ Not enough countries for selected region! Need at least 4, found:', filteredCountries.length);
          state.error = `Not enough countries for ${settings.region}. Found: ${filteredCountries.length}`;
          return;
        }

        // Generate questions
        const questions = generateQuestions(filteredCountries, settings);
        
        console.log('❓ Generated questions:', questions.length);
        
        if (questions.length === 0) {
          console.error('❌ Failed to generate questions!');
          state.error = 'Failed to generate questions';
          return;
        }
        
        const session: GameSession = {
          id: Date.now().toString(),
          questions,
          answers: [],
          currentQuestionIndex: 0,
          startTime: Date.now(),
          settings,
          score: 0,
          totalTime: 0,
          isCompleted: false,
        };

        state.currentSession = session;
        state.error = null;
        
        console.log('✅ Game session created successfully!');
        console.log('🎯 Session ID:', session.id);
        console.log('❓ Total questions:', session.questions.length);
        console.log('===================');
      }),

      answerQuestion: (answer) => set((state) => {
        const session = state.currentSession;
        if (!session || session.isCompleted || session.answers.length !== session.currentQuestionIndex ||
            session.questions[session.currentQuestionIndex]?.id !== answer.questionId) return;

        session.answers.push(answer);
        
        if (answer.isCorrect) {
          session.score += 1;
        } else {
          // Add to mistakes
          const question = session.questions.find(q => q.id === answer.questionId);
          if (question) {
            const country = question.country;
            if (!state.statistics.mistakeCountries[country.code]) {
              state.statistics.mistakeCountries[country.code] = {
                country,
                mistakes: 0,
                lastMistake: 0,
              };
            }
            state.statistics.mistakeCountries[country.code].mistakes += 1;
            state.statistics.mistakeCountries[country.code].lastMistake = Date.now();
          }
        }
        if (session.answers.length === session.questions.length) finishSession(state);
      }),

      nextQuestion: () => set((state) => {
        const session = state.currentSession;
        if (session && !session.isCompleted && session.currentQuestionIndex + 1 < session.questions.length) {
          session.currentQuestionIndex += 1;
        }
      }),

      endGame: () => set(finishSession),

      resetGame: () => set((state) => {
        state.currentSession = null;
        state.error = null;
      }),

      // Statistics actions
      addMistake: (country) => set((state) => {
        if (!state.statistics.mistakeCountries[country.code]) {
          state.statistics.mistakeCountries[country.code] = {
            country,
            mistakes: 0,
            lastMistake: 0,
          };
        }
        state.statistics.mistakeCountries[country.code].mistakes += 1;
        state.statistics.mistakeCountries[country.code].lastMistake = Date.now();
      }),

      getMistakeCountries: () => {
        const mistakes = get().statistics.mistakeCountries;
        return Object.values(mistakes)
          .sort((a, b) => b.mistakes - a.mistakes)
          .map(m => m.country);
      },

      // Settings actions
      updateSettings: (newSettings) => set((state) => {
        state.settings = { ...state.settings, ...newSettings };
      }),

      setLanguage: (language) => set((state) => {
        state.language = language;
      }),

      setTheme: (theme) => set((state) => {
        state.theme = theme;
      }),

      // Utility actions
      setLoading: (loading) => set((state) => {
        state.isLoading = loading;
      }),

      setError: (error) => set((state) => {
        state.error = error;
      }),

      setOnlineStatus: (online) => set((state) => {
        state.isOnline = online;
      }),

      clearData: () => set((state) => {
        state.gameHistory = [];
        state.statistics = defaultStatistics;
        state.currentSession = null;
      }),
    })),
    {
      name: 'flags-world-game-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        gameHistory: state.gameHistory,
        statistics: state.statistics,
        settings: state.settings,
        language: state.language,
        theme: state.theme,
        currentSession: state.currentSession?.isCompleted ? null : state.currentSession,
      }),
      version: 0,
      merge: (saved, current) => {
        const state = { ...current, ...(saved as Partial<GameState>) };
        restoreStatistics(state);
        return state;
      },
      onRehydrateStorage: () => (state) => {
        console.log('🔄 Rehydrating store from localStorage');
        if (state) {
          console.log('✅ Store rehydrated with statistics:', {
            totalGames: state.statistics.totalGames,
            totalQuestions: state.statistics.totalQuestions,
            correctAnswers: state.statistics.correctAnswers
          });
        }
      },
    }
  )
);

// Helper function to generate questions
function generateQuestions(countries: Country[], settings: GameSettings): GameQuestion[] {
  const questions: GameQuestion[] = [];
  
  // Проверяем, что у нас есть минимум 4 страны для генерации вариантов ответов
  if (countries.length < 4) {
    console.warn('Not enough countries to generate questions. Need at least 4 countries.');
    return [];
  }
  
  // Создаем копию массива стран и перемешиваем
  const shuffledCountries = [...countries].sort(() => Math.random() - 0.5);
  
  // Создаем список стран для вопросов без дублей
  const questionsCountries: Country[] = [];
  
  // Если стран достаточно, берем уникальные страны
  if (shuffledCountries.length >= settings.questionCount) {
    questionsCountries.push(...shuffledCountries.slice(0, settings.questionCount));
  } else {
    // Если стран меньше чем вопросов, сначала добавляем все уникальные
    questionsCountries.push(...shuffledCountries);
    
    // Затем добавляем недостающие, избегая повторов подряд
    const remaining = settings.questionCount - shuffledCountries.length;
    for (let i = 0; i < remaining; i++) {
      // Берем страну, которая не была последней добавленной
      const availableCountries = shuffledCountries.filter(country => 
        questionsCountries[questionsCountries.length - 1]?.code !== country.code
      );
      const randomCountry = availableCountries[Math.floor(Math.random() * availableCountries.length)];
      questionsCountries.push(randomCountry);
    }
  }
  
  // Генерируем вопросы для каждой выбранной страны
  questionsCountries.forEach((country, i) => {
    const questionType = settings.questionTypes[Math.floor(Math.random() * settings.questionTypes.length)];
    
    // Generate wrong options (исключаем текущую страну)
    const availableWrongOptions = shuffledCountries.filter(c => c.code !== country.code);
    const wrongOptions = availableWrongOptions
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(3, availableWrongOptions.length));
    
    // Если недостаточно неправильных вариантов, дополняем случайными
    while (wrongOptions.length < 3 && availableWrongOptions.length > 0) {
      const randomOption = availableWrongOptions[Math.floor(Math.random() * availableWrongOptions.length)];
      if (!wrongOptions.find(opt => opt.code === randomOption.code)) {
        wrongOptions.push(randomOption);
      }
    }
    
    const options = [country, ...wrongOptions].sort(() => Math.random() - 0.5);
    
    questions.push({
      id: `${i}-${country.code}-${questionType}-${Date.now()}-${Math.random()}`,
      country,
      options,
      type: questionType,
    });
  });
  
  console.log(`Generated ${questions.length} questions with countries:`, 
    questions.map(q => q.country.name).join(', '));
  
  return questions;
} 