import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import LatexText from "../components/LatexText";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Circle,
  Code,
  Flag,
  AlertTriangle,
} from "lucide-react";

function MCQQuestion({ question, answers, onSelect }) {
  const selectedIndex = answers[question.question_id]?.selectedIndex;

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold text-neutral-900">
        <LatexText text={question.question_text} />
      </h3>

      <div className="space-y-3">
        {question.answers_shuffled?.map((answer, index) => {
          const isSelected = selectedIndex === index;
          return (
            <label
              key={index}
              className={`flex items-center space-x-3 p-4 border rounded-xl transition-all cursor-pointer ${
                isSelected
                  ? "border-primary bg-primary-50 shadow-sm"
                  : "border-neutral-200 hover:border-primary/60"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  isSelected ? "border-primary bg-primary text-white" : "border-neutral-300"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isSelected ? "bg-white" : "bg-transparent"
                  }`}
                />
              </span>
              <input
                type="radio"
                name={`mcq-${question.question_id}`}
                className="sr-only"
                checked={isSelected}
                onChange={() => onSelect(question.question_id, index)}
              />
              <span className="text-neutral-800"><LatexText text={answer} /></span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function ProgQuestion({ question, answers, onChange }) {
  const textareaRef = useRef(null);

  const handleChange = useCallback(
    (event) => {
      const { value, selectionStart, selectionEnd } = event.target;
      const wasFocused = document.activeElement === event.target;

      onChange(question.question_id, value);

      if (!wasFocused || typeof window === "undefined") {
        return;
      }

      window.requestAnimationFrame(() => {
        const node = textareaRef.current;
        if (!node) {
          return;
        }

        if (document.activeElement !== node) {
          node.focus({ preventScroll: true });
        }

        try {
          node.setSelectionRange(selectionStart, selectionEnd);
        } catch (error) {
          // ignore selection errors
        }
      });
    },
    [onChange, question.question_id]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2 mb-4">
        <Code className="w-5 h-5 text-primary" />
        <span className="text-sm font-medium text-primary bg-primary-100 px-3 py-1 rounded-full">
          P
        </span>
      </div>

      <h3 className="text-xl font-semibold text-neutral-900">
        <LatexText text={question.question_text} />
      </h3>

      <div className="space-y-4">
        <div>
          <label className="form-label">Vaš odgovor:</label>
          <textarea
            ref={textareaRef}
            value={answers[question.question_id]?.answerText || ""}
            onChange={handleChange}
            placeholder="Napišite vaš kod ovde..."
            className="input-field min-h-[200px] font-mono"
            rows={10}
          />
        </div>

        {question.testCases?.length ? (
          <div className="bg-neutral-50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-neutral-900">Test slučajevi:</h4>
            {question.testCases.map((testCase, index) => (
              <div key={index} className="text-sm text-neutral-600">
                <span className="font-medium">Input: {testCase.input}</span>
                <span className="mx-2">→</span>
                <span className="font-medium">Output: {testCase.output}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const TestTaking = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [timeLeft, setTimeLeft] = useState(45 * 60);
  const [answers, setAnswers] = useState({});
  const [answeredBySerial, setAnsweredBySerial] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentSerial, setCurrentSerial] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [loadingQuestion, setLoadingQuestion] = useState(true);
  const [error, setError] = useState(null);

  const answerOrdersRef = useRef({});
  const answersRef = useRef({});
  const hasFinishedRef = useRef(false);
  const finalizingPromiseRef = useRef(null);
  const mcqAnswersRef = useRef({});
  const initRanRef = useRef(null);
  const skipAutoFinalizeRef = useRef(true);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  };

  const updateAnswers = useCallback((updater) => {
    setAnswers((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      answersRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    answerOrdersRef.current = {};
    mcqAnswersRef.current = {};
    answersRef.current = {};
    initRanRef.current = null;
    skipAutoFinalizeRef.current = true;
  }, [testId]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const syncAllAnswers = useCallback(async () => {
    const entries = Object.entries(answersRef.current || {});
    for (const [questionId, answer] of entries) {
      try {
        const numericQuestionId = Number(questionId);
        if (answer?.type === "mc") {
          let originalIndex = answer.selectedOriginalIndex;
          if (typeof originalIndex !== "number" && typeof answer.selectedIndex === "number") {
            const order = answerOrdersRef.current[numericQuestionId];
            if (Array.isArray(order)) {
              originalIndex = order[answer.selectedIndex];
            }
          }
          if (typeof originalIndex === "number") {
            await api.post(`/tests/${testId}/answer`, {
              question_id: numericQuestionId,
              selected_original_index: originalIndex,
            });
          }
        } else if (answer?.type === "p") {
          await api.post(`/tests/${testId}/answer`, {
            question_id: numericQuestionId,
            student_answer_text: answer.answerText || "",
          });
        }
      } catch (err) {
        // ignore individual sync errors
      }
    }
  }, [testId]);

  const normalizeMCQuestion = useCallback((payload) => {
    if (!payload || payload.type !== "mc") {
      return payload;
    }

    const questionId = payload.question_id;
    const currentOrder = Array.isArray(payload.answer_order) ? payload.answer_order : [];
    const answersShuffled = Array.isArray(payload.answers_shuffled) ? payload.answers_shuffled : [];
    const existingMap = mcqAnswersRef.current[questionId] || {};

    if (currentOrder.length === answersShuffled.length && currentOrder.length > 0) {
      const updatedMap = { ...existingMap };
      currentOrder.forEach((originalIdx, idx) => {
        updatedMap[originalIdx] = answersShuffled[idx];
      });
      mcqAnswersRef.current[questionId] = updatedMap;
    }

    const storedOrder = answerOrdersRef.current[questionId];
    if (!storedOrder || storedOrder.length === 0) {
      answerOrdersRef.current[questionId] = currentOrder;
      return payload;
    }

    const answerTextMap = mcqAnswersRef.current[questionId] || existingMap;
    const normalizedAnswers = storedOrder.map((originalIdx) => {
      if (Object.prototype.hasOwnProperty.call(answerTextMap, originalIdx)) {
        return answerTextMap[originalIdx];
      }
      const pos = currentOrder.findIndex((value) => value === originalIdx);
      return pos === -1 ? null : answersShuffled[pos];
    });

    return {
      ...payload,
      answers_shuffled: normalizedAnswers,
      answer_order: storedOrder,
    };
  }, []);

  const loadQuestion = useCallback(
    async (serialNumber) => {
      try {
        setLoadingQuestion(true);
        setError(null);
        const { data } = await api.get(`/tests/${testId}/question/${serialNumber}`);
        const normalized =
          data?.type === "mc" ? normalizeMCQuestion(data) : data;

        if (
          normalized?.type === "mc" &&
          Array.isArray(normalized.answer_order) &&
          normalized.answer_order.length &&
          !answerOrdersRef.current[normalized.question_id]
        ) {
          answerOrdersRef.current[normalized.question_id] = normalized.answer_order;
        }

        setCurrentQuestion(normalized);
        setCurrentSerial(normalized.serial_number);
        setTotalQuestions((prev) =>
          typeof normalized.total_questions === "number" ? normalized.total_questions : prev
        );

        if (normalized.type === "mc") {
          const selectedOriginal =
            typeof normalized.selected_original_index === "number"
              ? normalized.selected_original_index
              : answersRef.current[normalized.question_id]?.selectedOriginalIndex;

          if (typeof selectedOriginal === "number") {
            const displayIndex = normalized.answer_order?.findIndex((orig) => orig === selectedOriginal);
            if (displayIndex >= 0) {
              updateAnswers((prev) => ({
                ...prev,
                [normalized.question_id]: {
                  type: "mc",
                  selectedIndex: displayIndex,
                  selectedOriginalIndex: selectedOriginal,
                },
              }));
            }
          }
        } else if (normalized.type === "p" && normalized.student_answer_text) {
          updateAnswers((prev) => ({
            ...prev,
            [normalized.question_id]: {
              type: "p",
              answerText: normalized.student_answer_text,
            },
          }));
        }

        setAnsweredBySerial((prev) => ({
          ...prev,
          [normalized.serial_number]: Boolean(normalized.already_answered),
        }));
      } catch (err) {
        setError(err?.response?.data?.detail || "Greška pri učitavanju pitanja");
      } finally {
        setLoadingQuestion(false);
      }
    },
    [normalizeMCQuestion, testId, updateAnswers]
  );

  useEffect(() => {
    if (initRanRef.current === testId) {
      return;
    }
    initRanRef.current = testId;
    let isActive = true;

    const init = async () => {
      try {
        const { data } = await api.get(`/tests/${testId}`);
        if (!isActive) {
          return;
        }
        if (data?.serial_number) {
          await loadQuestion(data.serial_number);
          return;
        }
      } catch (err) {
        // ignore and fallback
      }
      if (isActive) {
        await loadQuestion(1);
      }
    };

    init();

    return () => {
      isActive = false;
    };
  }, [loadQuestion, testId]);

  useEffect(() => {
    localStorage.setItem("activeTestId", testId);
    return () => {
      if (hasFinishedRef.current) {
        localStorage.removeItem("activeTestId");
      }
    };
  }, [testId]);

  const persistCurrentProgAnswer = useCallback(async () => {
    if (!currentQuestion || currentQuestion.type !== "p") {
      return;
    }

    const questionId = currentQuestion.question_id;
    const pending = answersRef.current?.[questionId];
    if (!pending) {
      return;
    }

    try {
      await api.post(`/tests/${testId}/answer`, {
        question_id: questionId,
        student_answer_text: pending.answerText || "",
      });
      setAnsweredBySerial((prev) => ({
        ...prev,
        [currentSerial]: Boolean(pending.answerText?.trim()),
      }));
    } catch (err) {
      // ignore sync errors
    }
  }, [currentQuestion, currentSerial, testId]);

  const handleMCQAnswer = useCallback(
    async (questionId, selectedIndex) => {
      let selectedOriginalIndex;
      if (
        currentQuestion &&
        currentQuestion.question_id === questionId &&
        Array.isArray(currentQuestion.answer_order)
      ) {
        selectedOriginalIndex = currentQuestion.answer_order[selectedIndex];
      }

      updateAnswers((prev) => ({
        ...prev,
        [questionId]: {
          type: "mc",
          selectedIndex,
          selectedOriginalIndex,
        },
      }));

      if (typeof selectedOriginalIndex === "number") {
        try {
          await api.post(`/tests/${testId}/answer`, {
            question_id: questionId,
            selected_original_index: selectedOriginalIndex,
          });
          if (currentQuestion && currentQuestion.question_id === questionId) {
            setAnsweredBySerial((prev) => ({
              ...prev,
              [currentSerial]: true,
            }));
          }
        } catch (err) {
          // ignore
        }
      }
    },
    [currentQuestion, currentSerial, testId, updateAnswers]
  );

  const handleProgAnswer = useCallback(
    (questionId, answerText) => {
      updateAnswers((prev) => ({
        ...prev,
        [questionId]: {
          type: "p",
          answerText,
        },
      }));
    },
    [updateAnswers]
  );

  const goToNextQuestion = useCallback(
    async () => {
      if (currentSerial < totalQuestions) {
        await persistCurrentProgAnswer();
        loadQuestion(currentSerial + 1);
      }
    },
    [currentSerial, totalQuestions, loadQuestion, persistCurrentProgAnswer]
  );

  const goToPreviousQuestion = useCallback(
    async () => {
      if (currentSerial > 1) {
        await persistCurrentProgAnswer();
        loadQuestion(currentSerial - 1);
      }
    },
    [currentSerial, loadQuestion, persistCurrentProgAnswer]
  );

  const goToQuestion = useCallback(
    async (index) => {
      const serial = index + 1;
      if (serial === currentSerial) {
        return;
      }
      await persistCurrentProgAnswer();
      loadQuestion(serial);
    },
    [currentSerial, loadQuestion, persistCurrentProgAnswer]
  );

  const finalizeTest = useCallback(
    (options = {}) => {
      const { keepAlive = false, shouldNavigate = false } = options;

      if (hasFinishedRef.current && !finalizingPromiseRef.current) {
        if (shouldNavigate) {
          navigate(`/test/${testId}/rezultati`);
        } else {
          setIsSubmitting(false);
        }
        return Promise.resolve();
      }

      if (finalizingPromiseRef.current) {
        if (shouldNavigate) {
          return finalizingPromiseRef.current.then(() => {
            navigate(`/test/${testId}/rezultati`);
          });
        }
        return finalizingPromiseRef.current;
      }

      const execute = (async () => {
        hasFinishedRef.current = true;
        setIsSubmitting(true);

        try {
          await syncAllAnswers();
        } catch (err) {
          // tolerate sync errors; unanswered items handled during grading
        }

        const gradeRequest = async () => {
          if (keepAlive) {
            const token = localStorage.getItem("token");
            if (!token) {
              return;
            }
            const baseUrl = (api.defaults.baseURL || "").replace(/\/$/, "");
            const url = `${baseUrl}/tests/${testId}/grade`;
            try {
              await fetch(url, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: "{}",
                keepalive: true,
              });
            } catch (err) {
              console.error("Greska pri zavrsavanju testa (keepalive):", err);
            }
            return;
          }

          await api.post(`/tests/${testId}/grade`);
        };

        let gradeCompleted = false;
        try {
          await gradeRequest();
          gradeCompleted = true;
        } catch (err) {
          hasFinishedRef.current = false;
          throw err;
        } finally {
          if (gradeCompleted) {
            localStorage.removeItem("activeTestId");
          } else {
            setIsSubmitting(false);
          }
        }

        if (shouldNavigate) {
          navigate(`/test/${testId}/rezultati`);
        } else if (!gradeCompleted) {
          hasFinishedRef.current = false;
        }
      })();

      finalizingPromiseRef.current = execute.finally(() => {
        finalizingPromiseRef.current = null;
      });

      return finalizingPromiseRef.current;
    },
    [navigate, syncAllAnswers, testId]
  );

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!hasFinishedRef.current) {
        event.preventDefault();
        event.returnValue = "";
        finalizeTest({ keepAlive: true });
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [finalizeTest]);

  useEffect(() => {
    if (timeLeft <= 0) {
      setIsSubmitting(true);
      finalizeTest({ shouldNavigate: true })
        .catch(() => {
          if (!hasFinishedRef.current) {
            setIsSubmitting(false);
          }
        });
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, finalizeTest]);

  useEffect(() => {
    const handleForceFinish = (event) => {
      const detail = event?.detail || {};
      finalizeTest()
        .catch(() => undefined)
        .finally(() => {
          if (typeof detail.resolve === "function") {
            detail.resolve();
          }
        });
    };

    window.addEventListener("app:finishTest", handleForceFinish);
    return () => window.removeEventListener("app:finishTest", handleForceFinish);
  }, [finalizeTest]);

  useEffect(() => {
    const shouldSkipFinalize = skipAutoFinalizeRef.current;
    skipAutoFinalizeRef.current = false;

    return () => {
      if (shouldSkipFinalize) {
        return;
      }
      if (!hasFinishedRef.current) {
        finalizeTest();
      }
    };
  }, [finalizeTest]);

  const handleSubmitTest = useCallback(async () => {
    if (isSubmitting || hasFinishedRef.current) {
      return;
    }

    try {
      await finalizeTest({ shouldNavigate: true });
    } catch (error) {
      const detail = error?.response?.data?.detail || error?.message || "Greška pri slanju testa";
      alert(detail);
      hasFinishedRef.current = false;
      setIsSubmitting(false);
    }
  }, [finalizeTest, isSubmitting]);

  const isLastQuestion = currentSerial === totalQuestions;

  const QuestionNavigation = useCallback(() => (
    <div className="flex flex-wrap gap-2 mb-6">
      {Array.from({ length: totalQuestions || 0 }).map((_, index) => {
        const serial = index + 1;
        const isCurrent = serial === currentSerial;
        const isAnswered = answeredBySerial[serial];
        return (
          <button
            key={serial}
            onClick={() => goToQuestion(index)}
            className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center text-sm font-medium transition-all ${
              isCurrent
                ? "border-primary bg-primary text-white"
                : isAnswered
                ? "border-green-500 text-green-600"
                : "border-neutral-200 text-neutral-500 hover:border-primary"
            }`}
          >
            {serial}
          </button>
        );
      })}
    </div>
  ), [answeredBySerial, currentSerial, goToQuestion, totalQuestions]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50">
      <AnimatePresence>
        {showConfirmSubmit && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <div className="border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="bg-primary-100 p-3 rounded-xl">
                <CheckCircle className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Aktivni Test</p>
                <h1 className="text-2xl font-bold text-neutral-900">Test #{testId}</h1>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-red-50 px-4 py-2 rounded-lg">
                <Clock className="w-5 h-5 text-red-600" />
                <span
                  className={`font-bold text-lg ${timeLeft <= 300 ? "text-red-600" : "text-red-700"}`}
                >
                  {formatTime(timeLeft)}
                </span>
              </div>

              <button
                onClick={() => setShowConfirmSubmit(true)}
                disabled={isSubmitting}
                className="btn-accent px-6 py-2 disabled:opacity-50 flex items-center"
              >
                <Flag className="w-4 h-4 mr-2" />
                Završi Test
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {totalQuestions > 0 && <QuestionNavigation />}

          <motion.div
            key={currentSerial}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-2xl shadow-xl p-8 mb-8"
          >
            {loadingQuestion && <div className="text-neutral-600">Učitavanje pitanja...</div>}
            {!loadingQuestion && error && <div className="text-red-600">{error}</div>}
            {!loadingQuestion && !error && currentQuestion && (
              <>
                {currentQuestion.type === "mc" ? (
                  <MCQQuestion
                    question={currentQuestion}
                    answers={answers}
                    onSelect={handleMCQAnswer}
                  />
                ) : (
                  <ProgQuestion
                    question={currentQuestion}
                    answers={answers}
                    onChange={handleProgAnswer}
                  />
                )}
              </>
            )}
          </motion.div>

          <div className="flex justify-between items-center">
            <button
              onClick={goToPreviousQuestion}
              disabled={currentSerial <= 1}
              className="btn-secondary px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              <ChevronLeft className="w-5 h-5 mr-2" />
              Prethodno
            </button>

            <div className="flex items-center space-x-3">
              {!isLastQuestion && (
                <button onClick={goToNextQuestion} className="btn-primary px-6 py-3 flex items-center">
                  Sledeće
                  <ChevronRight className="w-5 h-5 ml-2" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-8 max-w-md mx-4"
          >
            <div className="text-center">
              <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
              <h3 className="text-xl font-bold text-neutral-900 mb-4">Završiti test?</h3>
              <p className="text-neutral-600 mb-6">
                Da li ste sigurni da želite da završite test? Ova akcija se ne može poništiti.
              </p>

              <div className="flex space-x-3">
                <button onClick={() => setShowConfirmSubmit(false)} className="btn-secondary flex-1">
                  Odustani
                </button>
                <button onClick={handleSubmitTest} disabled={isSubmitting} className="btn-accent flex-1">
                  {isSubmitting ? "Slanje..." : "Završi Test"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TestTaking;

