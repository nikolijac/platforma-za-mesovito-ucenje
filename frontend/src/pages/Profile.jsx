import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  GraduationCap, 
  Users, 
  Shield, 
  BookOpen, 
  BarChart3, 
  Settings,
  Calendar,
  Mail
} from 'lucide-react';

const Profile = () => {
  const { user, logout } = useAuth();

  const role = user?.roleName
  ?? user?.role?.name
  ?? user?.role
  ?? (user?.roleId === 1 ? "admin" : user?.roleId === 2 ? "teacher" : "student");

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">
            Korisnik nije pronađen
          </h2>
          <p className="text-neutral-600 mb-4">
            Molimo prijavite se ponovo
          </p>
          <Link to="/prijava" className="btn-primary">
            Prijavite Se
          </Link>
        </div>
      </div>
    );
  }

  const getRoleInfo = (role) => {
    switch (role) {
      case 'student':
        return {
          icon: GraduationCap,
          title: 'Student',
          description: 'Pristup testovima i pregled rezultata',
          color: 'bg-blue-100 text-blue-600'
        };
      case 'teacher':
        return {
          icon: Users,
          title: 'Nastavnik',
          description: 'Kreiranje pitanja i pregled rezultata studenata',
          color: 'bg-green-100 text-green-600'
        };
      case 'admin':
        return {
          icon: Shield,
          title: 'Administrator',
          description: 'Upravljanje korisnicima i platformom',
          color: 'bg-purple-100 text-purple-600'
        };
      default:
        return {
          icon: User,
          title: 'Korisnik',
          description: 'Osnovni pristup platformi',
          color: 'bg-neutral-100 text-neutral-600'
        };
    }
  };

  const roleInfo = getRoleInfo(role);

  const getQuickActions = () => {
    const actions = [];
    
    if (role === 'student') {
      actions.push(
        { to: '/test/start', icon: BookOpen, label: 'Započnite test', color: 'bg-primary-100 text-primary' },
        { to: '/statistika', icon: BarChart3, label: 'Moji rezultati', color: 'bg-secondary-100 text-secondary' }
      );
    }
    
    if (role === 'teacher') {
      actions.push(
        { to: '/nastavnik/pitanja', icon: BookOpen, label: 'Moja pitanja', color: 'bg-green-100 text-green-600' }
      );
    }
    
    if (role === 'admin') {
      actions.push(
        { to: '/admin/korisnici', icon: Users, label: 'Upravljanje korisnicima', color: 'bg-purple-100 text-purple-600' },
        { to: '/admin/pitanja', icon: BookOpen, label: 'Upravljanje pitanjima', color: 'bg-red-100 text-red-600' }
      );
    }
    
    return actions;
  };

  const quickActions = getQuickActions();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
            {/* Avatar */}
            <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center">
              <User className="w-12 h-12 text-primary" />
            </div>
            
            {/* User Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">
                {user.username}
              </h1>
              <p className="text-lg text-neutral-600 mb-4">
                {user.email}
              </p>
              
              {/* Role Badge */}
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full border">
                <div className={`w-6 h-6 rounded-full ${roleInfo.color} flex items-center justify-center`}>
                  <roleInfo.icon className="w-4 h-4" />
                </div>
                <span className="font-semibold text-neutral-700">
                  {roleInfo.title}
                </span>
              </div>
              
              <p className="text-sm text-neutral-500 mt-2">
                {roleInfo.description}
              </p>
            </div>
            
            {/* Settings Button */}
            <div className="flex flex-col space-y-2">
              <Link
                to="/podesavanja"
                className="btn-secondary px-4 py-2 flex items-center justify-center gap-2"
              >
                <Settings className="w-4 h-4" />
                <span>Podesavanja</span>
              </Link>
              <button 
                onClick={logout}
                className="btn-accent px-4 py-2"
              >
                Odjavite se
              </button>
            </div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        {quickActions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl shadow-xl p-8 mb-8"
          >
            <h2 className="text-2xl font-bold text-neutral-900 mb-6">
              Brze akcije
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {quickActions.map((action, index) => (
                <Link
                  key={index}
                  to={action.to}
                  className="group p-6 rounded-xl border-2 border-neutral-200 hover:border-primary-300 hover:shadow-lg transition-all duration-200"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 rounded-lg ${action.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                      <action.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900 group-hover:text-primary transition-colors">
                        {action.label}
                      </h3>
                      <p className="text-sm text-neutral-600">
                        Kliknite za pristup
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {/* Account Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-xl p-8"
        >
          <h2 className="text-2xl font-bold text-neutral-900 mb-6">
            Detalji Naloga
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Korisničko ime</p>
                  <p className="font-semibold text-neutral-900">{user.username}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Email adresa</p>
                  <p className="font-semibold text-neutral-900">{user.email}</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Uloga</p>
                  <p className="font-semibold text-neutral-900">{roleInfo.title}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Član od</p>
                  <p className="font-semibold text-neutral-900">
                    {user.created_at ? new Date(user.created_at).toLocaleDateString('sr-RS') : 'Nepoznato'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
