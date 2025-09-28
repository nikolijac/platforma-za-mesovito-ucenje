import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BookOpen, Users, BarChart3, Award } from 'lucide-react';
import heroBackground from '../assets/background.png';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { token, user } = useAuth();
  const isAuthenticated = Boolean(token);
  const isStudent = user?.role === 'student';

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50">
      {/* Hero Section */}
      <section
        className="relative overflow-hidden text-white py-20"
        style={{
          backgroundImage: `linear-gradient(rgba(37, 99, 235, 0.85), rgba(124, 58, 237, 0.85)), url(${heroBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="relative container mx-auto px-4 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-6xl font-bold mb-6"
          >
            Platforma za Mešovito Učenje
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl mb-8 text-primary-100 max-w-3xl mx-auto"
          >
            Moderan pristup testiranju i evaluaciji znanja sa AI-pomoćnim ocenjivanjem
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            {isAuthenticated ? (
              <>
                <Link 
                  to="/profil" 
                  className="btn-primary text-lg px-8 py-4 hover:scale-105 transition-transform"
                >
                  Moj profil
                </Link>
                {isStudent && (
                  <Link 
                    to="/test/start" 
                    className="btn-secondary text-lg px-8 py-4 hover:scale-105 transition-transform"
                  >
                    Idi na testove
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link 
                  to="/prijava" 
                  className="btn-primary text-lg px-8 py-4 hover:scale-105 transition-transform"
                >
                  Započni test
                </Link>
                <Link 
                  to="/registracija" 
                  className="btn-secondary text-lg px-8 py-4 hover:scale-105 transition-transform"
                >
                  Registruj se
                </Link>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-neutral-900 mb-4">
              Zašto naša platforma?
            </h2>
            <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
              Kombinujemo tradicionalno testiranje sa najnovijim AI tehnologijama
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: BookOpen,
                title: "Raznovrsna pitanja",
                description: "Pitanja na zaokruživanje i programerska pitanja sa automatskim ocenjivanjem"
              },
              {
                icon: Users,
                title: "Uloga za sve",
                description: "Studenti, nastavnici i administratori imaju prilagođene interfejse"
              },
              {
                icon: BarChart3,
                title: "Detaljna analitika",
                description: "Pregled rezultata i statistike za bolje učenje"
              },
              {
                icon: Award,
                title: "AI Ocenjivanje",
                description: "GPT-4 pomoć za ocenjivanje programerskih zadataka"
              }
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow"
              >
                <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
                  <feature.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-neutral-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-secondary text-white">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-6">
              Spremni za test?
            </h2>
            <p className="text-xl mb-8 text-secondary-100 max-w-2xl mx-auto">
              Pridruži se hiljadama studenata koji već koriste našu platformu
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <>
                  <Link 
                    to="/profil" 
                    className="btn-accent text-lg px-8 py-4 hover:scale-105 transition-transform"
                  >
                    Moj profil
                  </Link>
                  {isStudent && (
                    <Link 
                      to="/test/start" 
                      className="bg-white text-secondary px-8 py-4 rounded-lg font-semibold hover:bg-secondary-50 transition-colors"
                    >
                      Idi na testove
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link 
                    to="/prijava" 
                    className="btn-accent text-lg px-8 py-4 hover:scale-105 transition-transform"
                  >
                    Prijavite se
                  </Link>
                  <Link 
                    to="/registracija" 
                    className="bg-white text-secondary px-8 py-4 rounded-lg font-semibold hover:bg-secondary-50 transition-colors"
                  >
                    Registrujte se
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;
