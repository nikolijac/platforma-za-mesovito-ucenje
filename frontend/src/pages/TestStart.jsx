import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { api } from "../api/client";
import {
  Clock,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Play,
  Info,
  Shield
} from 'lucide-react';

const TestStart = () => {
  const [isStarting, setIsStarting] = useState(false);
  const navigate = useNavigate();

  const testInfo = {
    duration: '45 minuta',
    totalQuestions: 18,
    mcqQuestions: 15,
    progQuestions: 3,
    passingScore: 60
  };

  const rules = [
    'Test traje tacno 45 minuta i automatski se zavrsava',
    'Sastoji se od 15 MCQ pitanja i 3 programerska pitanja',
    'MCQ pitanja se automatski ocenjuju',
    'Programerska pitanja se ocenjuju AI-om (0-5 poena)',
    'Ne mozete napustiti test dok se ne zavrsi',
    'Sve odgovore mozete menjati dok test traje',
    'Potrebno je osvojiti najmanje 60% za prolaz'
  ];

  const handleStartTest = async () => {
    if (isStarting) {
      return;
    }

    setIsStarting(true);

    try {
      const { data } = await api.post('/tests/start');
      navigate(`/test/${data.id}`);
    } catch (error) {
      const detail = error?.response?.data?.detail || error?.message || 'Doslo je do greske';
      alert(detail);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-primary-100 rounded-full flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">
            Spreman za Test?
          </h1>
          <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
            Procitajte pazljivo uputstva pre nego sto zapocnete test.
            Test se ne moze pauzirati ili prekinuti.
          </p>
        </motion.div>

        {/* Test Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <h2 className="text-2xl font-bold text-neutral-900 mb-6 flex items-center">
            <Info className="w-6 h-6 mr-3 text-primary" />
            Pregled Testa
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <Clock className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <p className="text-sm text-blue-600 mb-1">Trajanje</p>
              <p className="text-xl font-bold text-blue-900">{testInfo.duration}</p>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-xl">
              <BookOpen className="w-8 h-8 mx-auto mb-2 text-green-600" />
              <p className="text-sm text-green-600 mb-1">Ukupno Pitanja</p>
              <p className="text-xl font-bold text-green-900">{testInfo.totalQuestions}</p>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-xl">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-purple-600" />
              <p className="text-sm text-purple-600 mb-1">MCQ Pitanja</p>
              <p className="text-xl font-bold text-purple-900">{testInfo.mcqQuestions}</p>
            </div>

            <div className="text-center p-4 bg-orange-50 rounded-xl">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-orange-600" />
              <p className="text-sm text-orange-600 mb-1">Programerska</p>
              <p className="text-xl font-bold text-orange-900">{testInfo.progQuestions}</p>
            </div>
          </div>
        </motion.div>

        {/* Test Rules */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <h2 className="text-2xl font-bold text-neutral-900 mb-6 flex items-center">
            <Shield className="w-6 h-6 mr-3 text-primary" />
            Pravila Testa
          </h2>

          <div className="space-y-4">
            {rules.map((rule, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.3 + index * 0.1 }}
                className="flex items-start space-x-3 p-3 bg-neutral-50 rounded-lg"
              >
                <div className="w-6 h-6 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary text-sm font-bold">{index + 1}</span>
                </div>
                <p className="text-neutral-700">{rule}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Important Notice */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-8"
        >
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-amber-800 mb-2">
                Važna napomena
              </h3>
              <p className="text-amber-700">
                Test se ne može pauzirati ili prekinuti. Uverite se da imate dovoljno vremena
                i da ste u mirnom okruženju pre nego što započnete. Svi odgovori se automatski
                čuvaju tokom testa.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Start Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-center"
        >
          <button
            onClick={handleStartTest}
            disabled={isStarting}
            className="btn-primary text-xl px-12 py-4 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 transition-transform"
          >
            {isStarting ? (
              <div className="flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                Pokretanje testa...
              </div>
            ) : (
              <div className="flex items-center justify-center">
                <Play className="w-6 h-6 mr-3" />
                Započnite test
              </div>
            )}
          </button>

          <p className="text-sm text-neutral-500 mt-4">
            Klikom na dugme potvrđujete da ste pročitali i razumeli sva pravila
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default TestStart;
