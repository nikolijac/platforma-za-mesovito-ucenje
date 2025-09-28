import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Lock, Save, Loader2, ShieldCheck } from "lucide-react";

const Settings = () => {
  const { user, updateProfile, changePassword } = useAuth();

  const [profileForm, setProfileForm] = useState({ username: "", email: "" });
  const [profileStatus, setProfileStatus] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        username: user.username ?? "",
        email: user.email ?? "",
      });
    }
  }, [user]);

  const hasProfileChanges = useMemo(() => {
    if (!user) return false;
    return (
      profileForm.username !== (user.username ?? "") ||
      profileForm.email !== (user.email ?? "")
    );
  }, [profileForm, user]);

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    setProfileStatus(null);
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (!hasProfileChanges) {
      setProfileStatus({ type: "info", message: "Nema izmena za cuvanje." });
      return;
    }

    setProfileLoading(true);
    setProfileStatus(null);
    try {
      await updateProfile({
        username: profileForm.username,
        email: profileForm.email,
      });
      setProfileStatus({ type: "success", message: "Podaci su sacuvani." });
    } catch (error) {
      setProfileStatus({ type: "error", message: error.message });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    setPasswordStatus(null);
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordStatus({ type: "error", message: "Unesite sve podatke." });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({ type: "error", message: "Nova lozinka i potvrda se ne poklapaju." });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordStatus({ type: "error", message: "Nova lozinka mora imati najmanje 6 karaktera." });
      return;
    }

    setPasswordLoading(true);
    setPasswordStatus(null);

    try {
      const response = await changePassword(
        passwordForm.currentPassword,
        passwordForm.newPassword
      );
      const message = response?.message || "Lozinka je promenjena.";
      setPasswordStatus({ type: "success", message });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      setPasswordStatus({ type: "error", message: error.message });
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-neutral-600">Ucitavanje naloga...</div>
      </div>
    );
  }

  const renderStatus = (status) => {
    if (!status) return null;

    const base = "px-4 py-3 rounded-lg text-sm";
    const variants = {
      success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      error: "bg-red-50 text-red-700 border border-red-200",
      info: "bg-blue-50 text-blue-700 border border-blue-200",
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${base} ${variants[status.type] || variants.info}`}
      >
        {status.message}
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="container mx-auto max-w-4xl space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white rounded-2xl shadow-xl p-8"
        >
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900">Podesavanja naloga</h1>
              <p className="text-neutral-600">Azurirajte osnovne podatke i lozinku</p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold text-neutral-900 mb-4">Osnovni podaci</h2>
              <p className="text-sm text-neutral-500 mb-6">
                Promene korisničkog imena i email adrese primenjuju se odmah nakon čuvanja.
              </p>

              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div>
                  <label htmlFor="username" className="form-label flex items-center gap-2">
                    <User className="w-4 h-4" /> Korisnicko ime
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    value={profileForm.username}
                    onChange={handleProfileChange}
                    className="input-field"
                    placeholder="Unesite korisnicko ime"
                    minLength={3}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="form-label flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Email adresa
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={profileForm.email}
                    onChange={handleProfileChange}
                    className="input-field"
                    placeholder="Unesite email adresu"
                    required
                  />
                </div>

                {renderStatus(profileStatus)}

                <button
                  type="submit"
                  className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={profileLoading || !hasProfileChanges}
                >
                  {profileLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Čuvanje...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Sačuvaj promene
                    </>
                  )}
                </button>
              </form>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-neutral-900 mb-4">Promena lozinke</h2>
              <p className="text-sm text-neutral-500 mb-6">
                Pre promene lozinke unesite trenutnu lozinku radi potvrde identiteta.
              </p>

              <form onSubmit={handlePasswordSubmit} className="space-y-6">
                <div>
                  <label htmlFor="currentPassword" className="form-label flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Trenutna lozinka
                  </label>
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    className="input-field"
                    placeholder="Unesite trenutnu lozinku"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="newPassword" className="form-label flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Nova lozinka
                  </label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    className="input-field"
                    placeholder="Nova lozinka"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="form-label flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Potvrda nove lozinke
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    className="input-field"
                    placeholder="Ponovite novu lozinku"
                    required
                    minLength={6}
                  />
                </div>

                {renderStatus(passwordStatus)}

                <button
                  type="submit"
                  className="btn-secondary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={passwordLoading}
                >
                  {passwordLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Menjam lozinku...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Promenite lozinku
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Settings;
