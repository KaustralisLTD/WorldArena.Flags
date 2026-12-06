import {capitalName,capitalQuestion} from '../src/lib/capitals';
import {getSiteCopy} from '../src/lib/siteLocales';
import { useState, useEffect, useRef, CSSProperties } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/router';
import { useGameStore } from '../src/lib/gameStore';
import { useTranslation } from '../src/lib/translations';
import { apiService } from '../src/lib/apiService';
import Layout from '../src/components/Layout';
import GameResultModal from '../src/components/GameResultModal';
import toast from 'react-hot-toast';
import type { GameAnswer } from '../src/lib/gameStore';

export default function GamePage() {
  const router = useRouter();
  const {
    currentSession,
    countries,
    isLoading,
    nextQuestion,
    answerQuestion,
    endGame,
    settings,
    resetGame,
    language,
    setCountries,
    setLoading
  } = useGameStore();

  const { t } = useTranslation(language);

  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [showResult, setShowResult] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [showGameResultModal, setShowGameResultModal] = useState(false);
  const [isClient, setIsClient] = useState(false);

  const [textScale,setTextScale]=useState(100);
  const advanceTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const leaving=useRef(false);
  const [pendingExit,setPendingExit]=useState<string|null>(null);
  const pausedAt=useRef(0);
  const pendingRef=useRef<string|null>(null);
  const exitCopy=getSiteCopy(language).exit;
  const stayInGame=()=>{setQuestionStartTime(time=>time+Date.now()-pausedAt.current);pendingRef.current=null;setPendingExit(null)};
  const leaveGame=()=>{if(!pendingExit)return;leaving.current=true;const url=pendingExit;if(advanceTimer.current)clearTimeout(advanceTimer.current);pendingRef.current=null;setPendingExit(null);resetGame();router.push(url)};
  useEffect(()=>{const stored=Number(localStorage.getItem('quiz-text-scale'));if(stored>=100&&stored<=160)setTextScale(stored);return()=>{if(advanceTimer.current)clearTimeout(advanceTimer.current)}},[]);
  useEffect(()=>{
    if(!currentSession||currentSession.isCompleted||showGameResultModal)return;
    const requestExit=(url:string)=>{if(!pendingRef.current){pausedAt.current=Date.now();pendingRef.current=url;setPendingExit(url)}};
    const click=(event:MouseEvent)=>{
      const anchor=(event.target as Element).closest?.('a');
      if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download')||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||leaving.current)return;
      const target=new URL(anchor.href,location.href);
      if(target.pathname===location.pathname&&target.search===location.search)return;
      event.preventDefault();event.stopImmediatePropagation();requestExit(anchor.href);
    };
    const unload=(event:BeforeUnloadEvent)=>{if(!leaving.current){event.preventDefault();event.returnValue=''}};
    document.addEventListener('click',click,true);window.addEventListener('beforeunload',unload);
    router.beforePopState(({as})=>{if(leaving.current)return true;requestExit(as);history.go(1);return false});
    return()=>{document.removeEventListener('click',click,true);window.removeEventListener('beforeunload',unload);router.beforePopState(()=>true)};
  },[currentSession?.isCompleted,!!currentSession,showGameResultModal,resetGame,router]);
  useEffect(()=>{
    if(!pendingExit)return;
    const dialog=document.getElementById('quiz-exit-dialog') as HTMLDialogElement|null;
    dialog?.showModal();return()=>dialog?.close();
  },[pendingExit]);

  // Проверка клиентской гидратации
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Load countries if not loaded
  useEffect(() => {
    const loadCountriesIfNeeded = async () => {
      if (countries.length === 0 && !isLoading) {
        console.log('🌍 Loading countries for game page...');
        try {
          setLoading(true);
          const loadedCountries = await apiService.forceRefreshCountries(language);
          setCountries(loadedCountries);
          console.log('✅ Countries loaded on game page:', loadedCountries.length);
        } catch (error) {
          console.error('❌ Failed to load countries on game page:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    loadCountriesIfNeeded();
  }, [countries.length, isLoading, language, setCountries, setLoading]);

  useEffect(() => {
    // Ждем гидратации клиента перед проверкой сессии
    if (!isClient || leaving.current) return;

    console.log('🔄 useEffect triggered - checking session');
    console.log('📊 Current session in effect:', !!currentSession);

    // Если нет активной игры, перенаправляем на главную
    if (!currentSession) {
      console.log('❌ No session found, redirecting to home');
      router.push('/');
      return;
    }

    console.log('✅ Session found, setting up question');
    // Устанавливаем таймер для текущего вопроса
    setTimeLeft(settings.timeLimit || 30);
    setSelectedAnswer(null);
    setShowResult(false);
    setQuestionStartTime(Date.now());
  }, [isClient, currentSession?.currentQuestionIndex]);

  useEffect(() => {
    if (!currentSession || currentSession.isCompleted || showResult || showGameResultModal || pendingExit || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Время вышло, автоматически отвечаем неправильно
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, currentSession, showResult, showGameResultModal, pendingExit]);

  const handleTimeUp = () => {
    if (!currentSession) return;

    const currentQuestion = currentSession.questions[currentSession.currentQuestionIndex];
    const answer: GameAnswer = {
      questionId: currentQuestion.id,
      selectedAnswer: '',
      correctAnswer: currentQuestion.country.name,
      isCorrect: false,
      timeSpent: (settings.timeLimit || 30) * 1000,
      timestamp: Date.now()
    };

    answerQuestion(answer);
    setShowResult(true);

    advanceTimer.current = setTimeout(function advance() {
      if(pendingRef.current){advanceTimer.current=setTimeout(advance,250);return}
      if(leaving.current)return;
      if (currentSession.settings.gameMode === 'survival') { handleGameEnd(); } else if (currentSession.currentQuestionIndex < currentSession.questions.length - 1) {
        nextQuestion();
      } else {
        handleGameEnd();
      }
    }, 2000);
  };

  const handleAnswerSelect = (selectedCountry: string) => {
    if (selectedAnswer || showResult || !currentSession) return;

    const currentQuestion = currentSession.questions[currentSession.currentQuestionIndex];
    const isCorrect = selectedCountry === currentQuestion.country.name;
    const timeSpent = Date.now() - questionStartTime;

    const answer: GameAnswer = {
      questionId: currentQuestion.id,
      selectedAnswer: selectedCountry,
      correctAnswer: currentQuestion.country.name,
      isCorrect,
      timeSpent,
      timestamp: Date.now()
    };

    setSelectedAnswer(selectedCountry);
    answerQuestion(answer);
    setShowResult(true);

    if (isCorrect) {
      toast.success(t.correct);
    } else {
      toast.error(`${t.incorrect} ${capitalName(currentQuestion.country, language)}`);
    }

    // Переход к следующему вопросу или завершение игры
    advanceTimer.current = setTimeout(function advance() {
      if(pendingRef.current){advanceTimer.current=setTimeout(advance,250);return}
      if(leaving.current)return;
      if (!isCorrect && currentSession.settings.gameMode === 'survival') { handleGameEnd(); } else if (currentSession && currentSession.currentQuestionIndex < currentSession.questions.length - 1) {
        nextQuestion();
      } else {
        handleGameEnd();
      }
    }, 2000);
  };

  const handleGameEnd = () => {
    if (!currentSession) return;

    endGame();
    setShowGameResultModal(true);
  };

  const handleCloseResultModal = () => {
    setShowGameResultModal(false);
    resetGame();
    router.push('/');
  };

  if (isLoading) {
    return (
      <Layout title={t.loading} showBackButton>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-lg text-gray-600 dark:text-gray-300">{t.loading}</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!currentSession) {
    return (
      <Layout title={t.gameNotFound} showBackButton>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <h1 className="quiz-question text-2xl font-bold text-gray-900 dark:text-white mb-4">
              {t.gameNotFound}
            </h1>
            <button
              onClick={() => router.push('/')}
              className="bg-primary-500 hover:bg-primary-600 text-white font-semibold py-2 px-4 rounded-lg"
            >
              {t.returnHome}
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  const currentQuestion = currentSession.questions[currentSession.currentQuestionIndex];
  const progress = ((currentSession.currentQuestionIndex + 1) / currentSession.questions.length) * 100;
  const currentScore = currentSession.answers.filter(a => a.isCorrect).length;

  return (
    <Layout title={`${t.question} ${currentSession.currentQuestionIndex + 1}`} showBackButton>
      <div className="quiz-stage container mx-auto px-4 py-8" style={{'--quiz-scale':textScale/100} as CSSProperties}>
        <div className="quiz-tools"><label htmlFor="quiz-text-size">{exitCopy.size}</label><span aria-hidden="true">A</span><input id="quiz-text-size" type="range" min="100" max="160" step="10" value={textScale} onChange={e=>{const value=Number(e.target.value);setTextScale(value);localStorage.setItem('quiz-text-scale',String(value))}}/><span aria-hidden="true" className="quiz-large-a">A</span><output htmlFor="quiz-text-size">{textScale}%</output></div>
        {/* Game Stats */}
        <div className="quiz-stats flex justify-between items-center mb-8">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {t.question} {currentSession.currentQuestionIndex + 1} {t.of} {currentSession.questions.length}
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t.score}: {currentScore}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t.time}: {new Intl.NumberFormat(language,{style:'unit',unit:'second',unitDisplay:'short'}).format(timeLeft)}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-8">
          <motion.div
            className="bg-primary-500 h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>

        {/* Question */}
        <div className="text-center mb-8">
          <h2 className="quiz-question text-2xl font-bold text-gray-900 dark:text-white mb-6">
            {capitalQuestion(language)}
          </h2>

          {currentQuestion.type === 'flag-to-name' ? (
            <div className="mb-8">
              <img
                src={currentQuestion.country.flag}
                alt={t.whichCountryFlag}
                className="quiz-flag mx-auto"
              />
            </div>
          ) : (
            <div className="quiz-country-name text-xl font-semibold text-gray-800 dark:text-gray-200 mb-8">
              {new Intl.DisplayNames([language],{type:'region'}).of(currentQuestion.country.code)||currentQuestion.country.name}
            </div>
          )}
        </div>

        {/* Answer Options */}
        <div className="quiz-answers grid grid-cols-1 md:grid-cols-2 gap-4 mx-auto">
          {currentQuestion.options.map((option: any, index: number) => {
            const isSelected = selectedAnswer === option.name;
            const isCorrect = option.name === currentQuestion.country.name;
            const showCorrect = showResult && isCorrect;
            const showIncorrect = showResult && isSelected && !isCorrect;

            return (
              <motion.button
                key={option.code}
                onClick={() => handleAnswerSelect(option.name)}
                disabled={showResult}
                className={`quiz-answer p-4 rounded-lg border-2 transition-all duration-200 ${
                  showCorrect
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : showIncorrect
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                    : isSelected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                } ${showResult ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                whileHover={!showResult ? { scale: 1.02 } : {}}
                whileTap={!showResult ? { scale: 0.98 } : {}}
              >
                {currentQuestion.type === 'name-to-flag' ? (
                  <div className="flex items-center justify-center">
                    <img
                      src={option.flag}
                      alt={`Flag ${index + 1}`}
                      className="quiz-answer-flag"
                    />
                  </div>
                ) : (
                  <span className="font-medium text-gray-900 dark:text-white">
                    {capitalName(option, language)}
                  </span>
                )}

                {showCorrect && (
                  <span className="ml-2 text-green-600">✓</span>
                )}
                {showIncorrect && (
                  <span className="ml-2 text-red-600">✗</span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      <dialog id="quiz-exit-dialog" className="quiz-exit-dialog" aria-labelledby="quiz-exit-title" onCancel={e=>{e.preventDefault();stayInGame()}}>
        <h2 id="quiz-exit-title">{exitCopy.title}</h2><p>{exitCopy.prompt}</p>
        <div><button autoFocus className="arena-primary" onClick={stayInGame}>{exitCopy.stay}</button><button className="quiz-exit-secondary" onClick={leaveGame}>{exitCopy.leave}</button></div>
      </dialog>
      {/* Game Result Modal */}
      {currentSession && (
        <GameResultModal
          isOpen={showGameResultModal}
          onClose={handleCloseResultModal}
          score={currentSession.answers.filter(a => a.isCorrect).length * 100}
          totalQuestions={currentSession.answers.length}
          correctAnswers={currentSession.answers.filter(a => a.isCorrect).length}
          totalTime={currentSession.answers.reduce((total, answer) => total + answer.timeSpent, 0)}
          accuracy={Math.round((currentSession.answers.filter(a => a.isCorrect).length / Math.max(1, currentSession.answers.length)) * 100)}
          language={language}
          difficulty={settings.difficulty}
          region={settings.region}
        />
      )}
    </Layout>
  );
}
