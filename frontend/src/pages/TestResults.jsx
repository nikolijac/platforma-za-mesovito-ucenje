import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";
import LatexText from "../components/LatexText";
import {
  Trophy,
  CheckCircle,
  XCircle,
  Clock,
  BarChart3,
  Home,
  RefreshCw,
  Download,
  Share2,
} from "lucide-react";

const TestResults = () => {
  const { testId } = useParams();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/tests/${testId}/results`);
        const items = data.items ?? [];

        const mcqItems = items.filter((item) => item.type === "mc");
        const progItems = items.filter((item) => item.type === "p");

        const mcqDetails = await Promise.all(
          mcqItems.map(async (item) => {
            const res = await api.get(`/questions/mcq/${item.question_id}`);
            return [item.question_id, res.data];
          })
        );
        const mcqMap = new Map(mcqDetails);

        const progDetails = await Promise.all(
          progItems.map(async (item) => {
            const res = await api.get(`/questions/progq/${item.question_id}`);
            return [item.question_id, res.data];
          })
        );
        const progMap = new Map(progDetails);

        const questions = items.map((item) => {
          if (item.type === "mc") {
            const detail = mcqMap.get(item.question_id) ?? {};
            const originalAnswers = [];
            if (detail.answers_shuffled && detail.answer_order) {
              detail.answer_order.forEach((origIdx, displayIdx) => {
                originalAnswers[origIdx] = detail.answers_shuffled[displayIdx];
              });
            }
            const hasAnswer =
              Number.isInteger(item.selected_original_index) && item.selected_original_index >= 0;
            return {
              id: item.question_id,
              type: "mcq",
              question: detail.question_text ?? "",
              userAnswer: hasAnswer
                ? originalAnswers[item.selected_original_index] ?? ""
                : "Nije izabran odgovor",
              correctAnswer: originalAnswers[item.correct_index] ?? "",
              hasAnswer,
              isCorrect: hasAnswer ? Boolean(item.correct) : false,
              points: item.points,
              maxPoints: detail.points ?? 0,
            };
          }

          const detail = progMap.get(item.question_id) ?? {};
          const maxPts = detail.points ?? 0;
          const passed = maxPts ? item.score >= Math.ceil(maxPts * 0.6) : item.score > 0;
          return {
            id: item.question_id,
            type: "progq",
            question: detail.question_text ?? "",
            userAnswer: item.text ?? "",
            isCorrect: passed,
            points: item.score,
            maxPoints: maxPts,
            gptScore: item.score,
            gptFeedback: item.feedback ?? "",
          };
        });

        const correctAnswers = questions.filter((q) => q.type === "mcq" && q.isCorrect).length;

        let timeSpent = "00:00";
        if (data.started_at && data.finished_at) {
          const started = new Date(data.started_at);
          const finished = new Date(data.finished_at);
          const diffSeconds = Math.max(0, Math.round((finished - started) / 1000));
          const mm = String(Math.floor(diffSeconds / 60)).padStart(2, "0");
          const ss = String(diffSeconds % 60).padStart(2, "0");
          timeSpent = `${mm}:${ss}`;
        }

        if (isMounted) {
          setResults({
            testId,
            score: data.summary?.points_scored ?? 0,
            maxScore: data.summary?.max_points ?? 0,
            percentage: data.summary?.percent ?? 0,
            passed: Boolean(data.summary?.passed),
            totalQuestions: questions.length,
            correctAnswers,
            timeSpent,
            completedAt: data.finished_at ?? null,
            questions,
          });
        }
      } catch (error) {
        console.error("Greška pri učitavanju rezultata:", error);
        if (isMounted) {
          setResults(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [testId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">Učitavanje rezultata...</h2>
          <p className="text-neutral-600">Molimo sačekajte dok se rezultati pripremaju</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">Rezultati nisu pronađeni</h2>
          <p className="text-neutral-600 mb-4">Nije moguće učitati rezultate testa</p>
          <Link to="/" className="btn-primary">
            Nazad na početnu
          </Link>
        </div>
      </div>
    );
  }

  const percentage = Math.round(results.percentage ?? 0);
  const isPassed = results.passed;
  const maxScore = results.maxScore || results.totalQuestions * 5;

  const getScoreColor = (score) => {
    if (score >= 80) return "text-green-600 bg-green-100";
    if (score >= 60) return "text-blue-600 bg-blue-100";
    return "text-red-600 bg-red-100";
  };

  const getScoreIcon = (score) => {
    if (score >= 80) return "🌟";
    if (score >= 60) return "💪";
    return "📘";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-primary-100 rounded-full flex items-center justify-center">
            <Trophy className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">Rezultati testa</h1>
          <p className="text-xl text-neutral-600">
            Test #{testId} - Završen {results.completedAt ? new Date(results.completedAt).toLocaleDateString("sr-RS") : ""}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-xl">
              <div className="text-4xl mb-2">{getScoreIcon(percentage)}</div>
              <p className="text-sm text-neutral-600 mb-1">Ukupan rezultat</p>
              <p className={`text-3xl font-bold ${getScoreColor(percentage)}`}>
                {percentage}%
              </p>
              <p className="text-sm text-neutral-500">
                {results.score}/{maxScore} poena
              </p>
            </div>

            <div className="text-center p-6 bg-green-50 rounded-xl">
              <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-600" />
              <p className="text-sm text-green-600 mb-1">Tačni odgovori</p>
              <p className="text-3xl font-bold text-green-700">{results.correctAnswers}</p>
              <p className="text-sm text-green-600">od {results.totalQuestions}</p>
            </div>

            <div className="text-center p-6 bg-blue-50 rounded-xl">
              <Clock className="w-12 h-12 mx-auto mb-2 text-blue-600" />
              <p className="text-sm text-blue-600 mb-1">Vreme rada</p>
              <p className="text-3xl font-bold text-blue-700">{results.timeSpent}</p>
              <p className="text-sm text-blue-600">od 45:00</p>
            </div>

            <div className="text-center p-6 bg-purple-50 rounded-xl">
              <div className="w-12 h-12 mx-auto mb-2 bg-purple-100 rounded-full flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <p className="text-sm text-purple-600 mb-1">Status</p>
              <p className={`text-2xl font-bold ${isPassed ? "text-green-700" : "text-red-700"}`}>
                {isPassed ? "Prolaz" : "Ne prolaz"}
              </p>
              <p className="text-sm text-purple-600">Potrebno: 60%</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <h2 className="text-2xl font-bold text-neutral-900 mb-6">Detaljni pregled pitanja</h2>

          <div className="space-y-6">
            {results.questions.map((question, index) => (
              <motion.div
                key={question.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.3 + index * 0.1 }}
                className={`p-6 rounded-xl border-2 ${
                  question.isCorrect ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-neutral-500">Pitanje {index + 1}</span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        question.type === "mcq" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {question.type === "mcq" ? "MCQ" : "Programersko"}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold ${
                        question.isCorrect ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}
                    >
                      {question.points}/{question.maxPoints || 5}
                    </span>
                  </div>
                </div>

                <h3 className="font-semibold text-neutral-900 mb-3"><LatexText text={question.question} /></h3>

                {question.type === "mcq" ? (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-neutral-600">Vaš odgovor:</span>
                      <span
                        className={`font-medium ${
                          !question.hasAnswer
                            ? "text-neutral-500 italic"
                            : question.isCorrect
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        <LatexText text={question.userAnswer} />
                      </span>
                    </div>
                    {!question.isCorrect && (
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-neutral-600">Tačan odgovor:</span>
                        <span className="font-medium text-green-700"><LatexText text={question.correctAnswer} /></span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm text-neutral-600">Vaš kod:</span>
                      <pre className="mt-2 p-3 bg-neutral-100 rounded-lg text-sm font-mono overflow-x-auto">
                        {question.userAnswer}
                      </pre>
                    </div>

                    {question.gptScore !== undefined && (
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <span className="text-sm text-neutral-600">AI ocena:</span>
                          <div className="mt-1 flex items-center space-x-2">
                            <span className="text-2xl font-bold text-primary">
                              {question.gptScore}/{question.maxPoints || 5}
                            </span>
                            <span className="text-sm text-neutral-500">
                              ({Math.round(((question.gptScore ?? 0) / (question.maxPoints || 5)) * 100)}%)
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className="text-sm text-neutral-600">AI povratne informacije:</span>
                          <p className="mt-1 text-sm text-neutral-700">{question.gptFeedback}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Link to="/" className="btn-secondary px-8 py-3 flex items-center justify-center">
            <Home className="w-5 h-5 mr-2" />
            Nazad na početnu
          </Link>

          <Link to="/test/start" className="btn-primary px-8 py-3 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 mr-2" />
            Novi test
          </Link>

          <button className="btn-accent px-8 py-3 flex items-center justify-center">
            <Download className="w-5 h-5 mr-2" />
            Preuzmi PDF
          </button>

          <button className="btn-secondary px-8 py-3 flex items-center justify-center">
            <Share2 className="w-5 h-5 mr-2" />
            Podeli
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default TestResults;

