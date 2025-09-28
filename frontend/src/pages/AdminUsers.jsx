import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Plus, Edit, Trash2, Shield, User, GraduationCap, Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [roleFormValue, setRoleFormValue] = useState('student');
  const [modalUser, setModalUser] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => { fetchUsers(); }, []);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, roleFilter, statusFilter, users]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/users/');
      const mapped = (data || []).map(u => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: (u.role?.name) || u.role || 'student',
        banned: !!u.banned,
        created_at: u.created_at,
      }));
      setUsers(mapped);
      setError('');
    } catch (err) {
      console.error('Greška pri učitavanju korisnika:', err);
      setError('Greška pri učitavanju korisnika');
    } finally {
      setIsLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;
    const q = searchTerm.toLowerCase();
    if (q) {
      filtered = filtered.filter(user =>
        (user.username || '').toLowerCase().includes(q) ||
        (user.email || '').toLowerCase().includes(q) ||
        (user.role || '').toLowerCase().includes(q)
      );
    }
    if (roleFilter !== 'all') {
      filtered = filtered.filter(u => (u.role || '').toLowerCase() === roleFilter);
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(u => statusFilter === 'banned' ? u.banned : !u.banned);
    }
    setFilteredUsers(filtered);
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-4 h-4 text-red-500" />;
      case 'teacher':
        return <GraduationCap className="w-4 h-4 text-blue-500" />;
      case 'student':
        return <User className="w-4 h-4 text-green-500" />;
      default:
        return <User className="w-4 h-4 text-neutral-500" />;
    }
  };

  const getRoleBadge = (role) => {
    const baseClasses = 'px-2 py-1 rounded-full text-xs font-medium';
    switch (role) {
      case 'admin':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'teacher':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'student':
        return `${baseClasses} bg-green-100 text-green-800`;
      default:
        return `${baseClasses} bg-neutral-100 text-neutral-800`;
    }
  };

  const openRoleModal = (u) => {
    setModalUser(u);
    setRoleFormValue((u.role || 'student').toLowerCase());
    setShowRoleModal(true);
  };

  const handleRoleSave = async () => {
    if (!modalUser) return;
    try {
      await api.put(`/users/${modalUser.id}/role`, { role: roleFormValue });
      setUsers(prev => prev.map(it => it.id === modalUser.id ? { ...it, role: roleFormValue } : it));
      setShowRoleModal(false);
      setModalUser(null);
    } catch (err) {
      console.error('Greška pri promeni uloge:', err);
      setError('Greška pri promeni uloge');
    }
  };

  const requestDeleteUser = (u) => {
    setModalUser(u);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!modalUser) return;
    try {
      await api.delete(`/users/${modalUser.id}`);
      setUsers(prev => prev.filter(x => x.id !== modalUser.id));
      setShowDeleteModal(false);
      setModalUser(null);
    } catch (err) {
      console.error('Greška pri brisanju korisnika:', err);
      setError('Greška pri brisanju korisnika');
    }
  };

  const toggleBan = async (u) => {
    try {
      await api.put(`/users/${u.id}/ban`);
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, banned: !x.banned } : x));
    } catch (err) {
      console.error('Greška pri (un)ban:', err);
      setError('Greška pri (un)ban korisnika');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-neutral-600">Učitavanje korisnika...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Upravljanje korisnicima</h1>
              <p className="text-neutral-600">Pregledajte i upravljajte svim korisničkim nalozima</p>
            </div>
          </div>
        </motion.div>


        {/* Search */}

        {/* Search */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 mb-8">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
              <input type="text" placeholder="Pretražite korisnike..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent">
              <option value="all">Sve uloge</option>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent">
              <option value="all">Svi statusi</option>
              <option value="active">Aktivni</option>
              <option value="banned">Banovani</option>
            </select>
            <div className="text-sm text-neutral-600">{filteredUsers.length} od {users.length} korisnika</div>
          </div>
        </motion.div>

        {/* Users Table */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Korisnik</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Uloga</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Datum registracije</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">Akcije</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-neutral-200">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-neutral-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-neutral-900">{user.username}</div>
                          <div className="text-sm text-neutral-500">ID: {user.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-900">{user.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {getRoleIcon(user.role)}
                        <span className={getRoleBadge(user.role)}>{user.role}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${user.banned ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                        {user.banned ? 'Banovan' : 'Aktivan'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-900">{new Date(user.created_at).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button onClick={() => openRoleModal(user)} className="text-primary hover:text-primary-600 transition-colors" title="Promeni ulogu">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => toggleBan(user)} className="text-amber-600 hover:text-amber-800 transition-colors" title={user.banned ? 'Unban' : 'Ban'}>
                          <Ban className="w-4 h-4" />
                        </button>
                        <button onClick={() => requestDeleteUser(user)} className="text-red-600 hover:text-red-800 transition-colors" title="Obriši">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
        {/* Role change modal */}
        {showRoleModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Promena uloge</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-neutral-600 mb-1">Korisnik</label>
                  <div className="text-sm font-medium">{modalUser?.username} (ID: {modalUser?.id})</div>
                </div>
                <div>
                  <label className="block text-sm text-neutral-600 mb-1">Uloga</label>
                  <select value={roleFormValue} onChange={(e) => setRoleFormValue(e.target.value)} className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent">
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => { setShowRoleModal(false); setModalUser(null); }} className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700">Otkaži</button>
                <button onClick={handleRoleSave} className="px-4 py-2 rounded-lg bg-primary text-white">Sačuvaj</button>
              </div>
            </div>
          </div>
        )}
        {/* Delete confirm modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-2">Brisanje korisnika</h3>
              <p className="text-sm text-neutral-700">Da li ste sigurni da želite da obrišete korisnika <span className="font-medium">{modalUser?.username}</span> (ID: {modalUser?.id})? Ova akcija je trajna.</p>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => { setShowDeleteModal(false); setModalUser(null); }} className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700">Otkaži</button>
                <button onClick={confirmDeleteUser} className="px-4 py-2 rounded-lg bg-red-600 text-white">Obriši</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
