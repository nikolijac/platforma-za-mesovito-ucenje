import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, Edit, Trash2, Eye, BookOpen, HelpCircle, Ban } from 'lucide-react';
import { api } from '../api/client';
import LatexText from '../components/LatexText';

const AdminQuestions = () => {
  const [questions, setQuestions] = useState([]);
  const [filteredQuestions, setFilteredQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const [statusFilter, setStatusFilter] = useState('all');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ id: null, type: 'mcq', question_text: '', answer_0: '', answer_1: '', answer_2: '', answer_3: '', answer_4: '', correct_ans: 0, points: 3, correct_prog: '' });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ type: 'mcq', question_text: '', answer_0: '', answer_1: '', answer_2: '', answer_3: '', answer_4: '', correct_ans: 0, points: 3, correct_prog: '' });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [modalQuestion, setModalQuestion] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [details, setDetails] = useState({});

  useEffect(() => { fetchQuestions(); }, []);
  useEffect(() => { filterQuestions(); }, [searchTerm, filterType, statusFilter, questions]);

  const fetchQuestions = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/questions/');
      const mapped = (data || []).map((q) => ({
        id: q.id,
        text: q.question_text,
        type: q.type === 'mc' ? 'mcq' : q.type === 'p' ? 'progq' : q.type,
        banned: Boolean(q.banned),
      }));
      setQuestions(mapped);
      setError('');
    } catch (err) {
      console.error('Greška pri učitavanju pitanja:', err);
      setError('Greška pri učitavanju pitanja');
    } finally {
      setIsLoading(false);
    }
  };
  const filterQuestions = () => {
    let filtered = questions;
    if (searchTerm) {
      filtered = filtered.filter((q) => q.text?.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (filterType !== 'all') {
      filtered = filtered.filter((q) => q.type === filterType);
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter((q) => (statusFilter === 'banned' ? q.banned : !q.banned));
    }
    setFilteredQuestions(filtered);
  };

  const getQuestionTypeIcon = (type) => type === 'mcq' ? <HelpCircle className="w-4 h-4 text-blue-500" /> : type === 'progq' ? <BookOpen className="w-4 h-4 text-green-500" /> : <HelpCircle className="w-4 h-4 text-neutral-500" />;
  const getQuestionTypeBadge = (type) => {
    const base='px-2 py-1 rounded-full text-xs font-medium';
    return type==='mcq'?`${base} bg-blue-100 text-blue-800`:type==='progq'?`${base} bg-green-100 text-green-800`:`${base} bg-neutral-100 text-neutral-800`;
  };
  const getQuestionTypeLabel = (type) => type==='mcq'?'Višestruki izbor':type==='progq'?'Programersko pitanje':'Nepoznato';

  const toggleBan = async (q) => {
    try { await api.put(`/questions/${q.id}/ban`); await fetchQuestions(); }
    catch(err){ console.error('Greška pri promeni statusa',err); setError('Greška pri promeni statusa'); }
  };
  const openDeleteModal = (q) => { setModalQuestion(q); setShowDeleteModal(true); };
  const confirmDelete = async () => { if (!modalQuestion) return; try { await api.delete(`/questions/${modalQuestion.id}`); setQuestions((p)=>p.filter(it=>it.id!==modalQuestion.id)); } catch(e){ console.error(e); setError('Greška pri brisanju pitanja'); } finally { setShowDeleteModal(false); setModalQuestion(null);} };
  const cancelDelete = () => { setShowDeleteModal(false); setModalQuestion(null); };

  const openEditModal = async (q) => {
    try {
      if (q.type==='mcq'){ const {data}=await api.get(`/questions/mcq/${q.id}/details`); setEditForm({ id:q.id,type:'mcq',question_text:data.question_text||'',answer_0:data.answer_0||'',answer_1:data.answer_1||'',answer_2:data.answer_2||'',answer_3:data.answer_3||'',answer_4:data.answer_4||'',correct_ans:data.correct_ans??0,points:data.points??3,correct_prog:''}); }
      else { const {data}=await api.get(`/questions/progq/${q.id}/details`); setEditForm({ id:q.id,type:'progq',question_text:data.question_text||'',answer_0:'',answer_1:'',answer_2:'',answer_3:'',answer_4:'',correct_ans:0,points:data.points??5,correct_prog:data.correct_ans||''}); }
      setShowEditModal(true);
    } catch(err){ console.error('Greška pri uÄitavanju detalja',err); setError('Greška pri uÄitavanju detalja'); }
  };
  const saveEdit = async () => {
    try {
      if (editForm.type==='mcq') await api.put(`/questions/mcq/${editForm.id}`,{question_text:editForm.question_text,answer_0:editForm.answer_0,answer_1:editForm.answer_1,answer_2:editForm.answer_2||null,answer_3:editForm.answer_3||null,answer_4:editForm.answer_4||null,correct_ans:Number(editForm.correct_ans)||0,points:Number(editForm.points)||3});
      else await api.put(`/questions/progq/${editForm.id}`,{question_text:editForm.question_text,correct_ans:editForm.correct_prog||'',points:Number(editForm.points)||5});
      await fetchQuestions();
      if (expandedId === editForm.id) {
        setDetails(prev => ({
          ...prev,
          [editForm.id]: editForm.type==='mcq'
            ? { type:'mcq', question_text: editForm.question_text, answer_0: editForm.answer_0, answer_1: editForm.answer_1, answer_2: editForm.answer_2 || null, answer_3: editForm.answer_3 || null, answer_4: editForm.answer_4 || null, correct_ans: Number(editForm.correct_ans) || 0, points: Number(editForm.points) || 3 }
            : { type:'progq', question_text: editForm.question_text, correct_ans: editForm.correct_prog || '', points: Number(editForm.points) || 5 }
        }));
      }
      setShowEditModal(false);
    }catch(err){ console.error('Greška pri izmeni',err); setError('Greška pri izmeni pitanja'); }
  };

  const openCreateModal = () => { setCreateForm({ type:'mcq', question_text:'', answer_0:'', answer_1:'', answer_2:'', answer_3:'', answer_4:'', correct_ans:0, points:3, correct_prog:'' }); setShowCreateModal(true); };
  const saveCreate = async () => {
    try {
      if (createForm.type==='mcq'){ const {data}=await api.post('/questions/mcq',{question_text:createForm.question_text,answer_0:createForm.answer_0,answer_1:createForm.answer_1,answer_2:createForm.answer_2||null,answer_3:createForm.answer_3||null,answer_4:createForm.answer_4||null,correct_ans:Number(createForm.correct_ans)||0,points:Number(createForm.points)||3}); setQuestions(p=>[{ id: data.id, text: data.question_text, type: 'mcq', banned: false },...p]); }
      else { const {data}=await api.post('/questions/progq',{question_text:createForm.question_text,correct_ans:createForm.correct_prog||'',points:Number(createForm.points)||5}); setQuestions(p=>[{ id: data.id, text: data.question_text, type: 'progq', banned: false },...p]); }
      await fetchQuestions(); setShowCreateModal(false);
    }catch(err){ console.error('Greška pri kreiranju',err); setError('Greška pri kreiranju pitanja'); }
  };

  const toggleExpand = async (q) => {
    if (expandedId === q.id) { setExpandedId(null); return; }
    if (!details[q.id]) {
      try {
        if (q.type === 'mcq') { const { data } = await api.get(`/questions/mcq/${q.id}/details`); setDetails((prev)=>({ ...prev, [q.id]: { type:'mcq', ...data } })); }
        else { const { data } = await api.get(`/questions/progq/${q.id}/details`); setDetails((prev)=>({ ...prev, [q.id]: { type:'progq', ...data } })); }
      } catch (err) { console.error('Greška pri uÄitavanju detalja', err); setError('Greška pri uÄitavanju detalja pitanja'); return; }
    }
    setExpandedId(q.id);
  };

  if (isLoading) return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center"><div className="text-center"><div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" /><p className="text-neutral-600">UÄitavanje pitanja...</p></div></div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:0.5}} className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Upravljanje pitanjima</h1>
              <p className="text-neutral-600">Pregledajte i upravljajte svim pitanjima u sistemu</p>
            </div>
            <button onClick={openCreateModal} className="btn-primary flex items-center space-x-2"><Plus className="w-5 h-5" /><span>Dodaj pitanje</span></button>
          </div>
        </motion.div>

        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:0.5,delay:0.1}} className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 mb-8">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
              <input type="text" placeholder="Pretražite pitanja..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
            <select value={filterType} onChange={(e)=>setFilterType(e.target.value)} className="px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus-border-transparent">
              <option value="all">Svi tipovi</option>
              <option value="mcq">Višestruki izbor</option>
              <option value="progq">Programerska pitanja</option>
            </select>
            <select value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus-border-transparent">
              <option value="all">Svi statusi</option>
              <option value="active">Aktivne</option>
              <option value="banned">Banovane</option>
            </select>
            <div className="text-sm text-neutral-600 flex items-center justify-center whitespace-nowrap">{filteredQuestions.length} od {questions.length} pitanja</div>
          </div>
        </motion.div>

        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:0.5,delay:0.15}} className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50"><tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Pitanje</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Tip</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">Akcije</th>
              </tr></thead>
              <tbody className="bg-white divide-y divide-neutral-200">
                {filteredQuestions.map((q) => (
                  <React.Fragment key={q.id}>
                    <tr key={q.id} className="hover:bg-neutral-50">
                      <td className="px-6 py-4"><div className="max-w-xl"><LatexText as="div" className="text-sm font-medium text-neutral-900 line-clamp-2" text={q.text} /><div className="text-sm text-neutral-500 mt-1">ID: {q.id}</div></div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="flex items-center space-x-2">{getQuestionTypeIcon(q.type)}<span className={getQuestionTypeBadge(q.type)}>{getQuestionTypeLabel(q.type)}</span></div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${!q.banned ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{q.banned ? 'Banovano' : 'Aktivno'}</span></td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium"><div className="flex items-center justify-end space-x-2">
                        <button onClick={()=>toggleExpand(q)} className="text-neutral-600 hover:text-neutral-800 transition-colors" title="Pregledaj"><Eye className="w-4 h-4" /></button>
                        <button onClick={()=>openEditModal(q)} className="text-primary hover:text-primary-600 transition-colors" title="Izmeni"><Edit className="w-4 h-4" /></button>
                        <button onClick={()=>toggleBan(q)} className="text-amber-600 hover:text-amber-800 transition-colors" title={q.banned ? 'Odobri' : 'Zabrani'}><Ban className="w-4 h-4" /></button>
                        <button onClick={()=>openDeleteModal(q)} className="text-red-600 hover:text-red-800 transition-colors" title="Obriši"><Trash2 className="w-4 h-4" /></button>
                      </div></td>
                    </tr>
                    {expandedId === q.id && (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 bg-neutral-50">
                          {(() => {
                            const d = details[q.id];
                            if (!d) return <div className="text-sm text-neutral-500">UÄitavanje...</div>;
                            if (d.type === 'mcq') {
                              const items = [d.answer_0, d.answer_1, d.answer_2, d.answer_3, d.answer_4].filter((x)=>x!=null);
                              return (
                                <div>
                                  <div className="text-sm font-medium mb-2">Odgovori:</div>
                                  <ul className="space-y-1">
                                    {items.map((ans, idx) => (
                                      <li key={idx} className={`text-sm px-2 py-1 rounded ${idx===d.correct_ans ? 'bg-green-100 text-green-800' : 'bg-white text-neutral-800 border border-neutral-200'}`}>
                                        {String.fromCharCode(65 + idx)}. <LatexText text={ans} />
                                      </li>
                                    ))}
                                  </ul>
                                  <div className="mt-2 text-xs text-neutral-500">Poeni: {d.points}</div>
                                </div>
                              );
                            }
                            return (
                              <div>
                                <div className="text-sm font-medium mb-1">TaÄan odgovor:</div>
                                <pre className="bg-white border border-neutral-200 rounded p-2 text-sm whitespace-pre-wrap">{d.correct_ans || 'â€”'}</pre>
                                <div className="mt-2 text-xs text-neutral-500">Poeni: {d.points}</div>
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>




        {showEditModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-2xl">
            <h3 className="text-lg font-semibold mb-4">Izmena pitanja</h3>
            <div className="space-y-4">
              <div><label className="block text-sm text-neutral-600 mb-1">Tip</label><div className="text-sm font-medium">{editForm.type==='mcq'?'Višestruki izbor':'Programersko'}</div></div>
              <div><label className="block text-sm text-neutral-600 mb-1">Tekst pitanja</label><textarea value={editForm.question_text} onChange={e=>setEditForm({...editForm,question_text:e.target.value})} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" rows={4} /></div>
              {editForm.type==='mcq'? (
                <div className="grid md:grid-cols-2 gap-3">
                  <input value={editForm.answer_0} onChange={e=>setEditForm({...editForm,answer_0:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor A" />
                  <input value={editForm.answer_1} onChange={e=>setEditForm({...editForm,answer_1:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor B" />
                  <input value={editForm.answer_2} onChange={e=>setEditForm({...editForm,answer_2:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor C (opciono)" />
                  <input value={editForm.answer_3} onChange={e=>setEditForm({...editForm,answer_3:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor D (opciono)" />
                  <input value={editForm.answer_4} onChange={e=>setEditForm({...editForm,answer_4:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor E (opciono)" />
                  <div className="flex items-center gap-2"><label className="text-sm text-neutral-600">TaÄan (0=A..4=E)</label><input type="number" min={0} max={4} value={editForm.correct_ans} onChange={e=>setEditForm({...editForm,correct_ans:e.target.value})} className="w-20 px-3 py-2 border rounded-lg" /></div>
                </div>
              ):(
                <div><label className="block text-sm text-neutral-600 mb-1">TaÄan odgovor</label><textarea value={editForm.correct_prog||''} onChange={e=>setEditForm({...editForm,correct_prog:e.target.value})} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" rows={3} /></div>
              )}
              <div className="flex items-center gap-2"><label className="text-sm text-neutral-600">Poeni</label><input type="number" value={editForm.points} onChange={e=>setEditForm({...editForm,points:e.target.value})} className="w-24 px-3 py-2 border rounded-lg" /></div>
            </div>
            <div className="mt-6 flex justify-end gap-2"><button onClick={()=>setShowEditModal(false)} className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700">Otkaži</button><button onClick={saveEdit} className="px-4 py-2 rounded-lg bg-primary text-white">SaÄuvaj</button></div>
          </div></div>
        )}

        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-2xl">
            <h3 className="text-lg font-semibold mb-4">Novo pitanje</h3>
            <div className="space-y-4">
              <div className="grid md:grid-cols-3 gap-3 items-center"><label className="text-sm text-neutral-600">Tip</label><select value={createForm.type} onChange={e=>setCreateForm({...createForm,type:e.target.value, points: e.target.value==='progq'?5:3})} className="md:col-span-2 px-3 py-2 border rounded-lg"><option value="mcq">Višestruki izbor</option><option value="progq">Programersko</option></select></div>
              <div><label className="block text-sm text-neutral-600 mb-1">Tekst pitanja</label><textarea value={createForm.question_text} onChange={e=>setCreateForm({...createForm,question_text:e.target.value})} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" rows={4} /></div>
              {createForm.type==='mcq'? (
                <div className="grid md:grid-cols-2 gap-3">
                  <input value={createForm.answer_0} onChange={e=>setCreateForm({...createForm,answer_0:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor A" />
                  <input value={createForm.answer_1} onChange={e=>setCreateForm({...createForm,answer_1:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor B" />
                  <input value={createForm.answer_2} onChange={e=>setCreateForm({...createForm,answer_2:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor C (opciono)" />
                  <input value={createForm.answer_3} onChange={e=>setCreateForm({...createForm,answer_3:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor D (opciono)" />
                  <input value={createForm.answer_4} onChange={e=>setCreateForm({...createForm,answer_4:e.target.value})} className="px-3 py-2 border rounded-lg" placeholder="Odgovor E (opciono)" />
                  <div className="flex items-center gap-2"><label className="text-sm text-neutral-600">TaÄan (0=A..4=E)</label><input type="number" min={0} max={4} value={createForm.correct_ans} onChange={e=>setCreateForm({...createForm,correct_ans:e.target.value})} className="w-20 px-3 py-2 border rounded-lg" /></div>
                </div>
              ):(
                <div><label className="block text-sm text-neutral-600 mb-1">TaÄan odgovor</label><textarea value={createForm.correct_prog} onChange={e=>setCreateForm({...createForm,correct_prog:e.target.value})} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" rows={3} /></div>
              )}
              <div className="flex items-center gap-2"><label className="text-sm text-neutral-600">Poeni</label><input type="number" value={createForm.points} onChange={e=>setCreateForm({...createForm,points:e.target.value})} className="w-24 px-3 py-2 border rounded-lg" /></div>
            </div>
            <div className="mt-6 flex justify-end gap-2"><button onClick={()=>setShowCreateModal(false)} className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700">Otkaži</button><button onClick={saveCreate} className="px-4 py-2 rounded-lg bg-primary text-white">Kreiraj</button></div>
          </div></div>
        )}

        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-2">Brisanje pitanja</h3>
            <p className="text-sm text-neutral-700">Da li ste sigurni da želite da obrišete pitanje <span className="font-medium">ID: {modalQuestion?.id}</span>? Ova akcija je trajna.</p>
            <div className="mt-6 flex justify-end gap-2"><button onClick={cancelDelete} className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700">Otkaži</button><button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-600 text-white">Obriši</button></div>
          </div></div>
        )}
      </div>
    </div>
  );
};

export default AdminQuestions;
