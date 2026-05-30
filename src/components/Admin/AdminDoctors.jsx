import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Edit2, Trash2, X, Check, UserPlus } from 'lucide-react';
import API_BASE_URL from '../../config';
import Swal from 'sweetalert2';

const AdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    specialization: '',
    department: '',
    qualification: '',
    email: '',
    username: '',
    password: ''
  });

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/doctors`);
      const data = await res.json();
      setDoctors(data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching doctors:", error);
    }
  };

  const handleOpenModal = (doctor = null) => {
    if (doctor) {
      setCurrentDoctor(doctor);
      setFormData({ ...doctor, username: doctor.username || '', password: '' });
    } else {
      setCurrentDoctor(null);
      setFormData({ name: '', specialization: '', department: '', qualification: '', email: '', username: '', password: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isEditing = !!currentDoctor;
    const url = `${API_BASE_URL}/api/admin/manage-doctors`;
    const method = isEditing ? 'PUT' : 'POST';

    try {
      // 1. Manage Doctor Record
      const res = await fetch(url + (isEditing ? '' : ''), {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEditing ? { ...formData, id: currentDoctor.id } : formData)
      });
      
      const result = await res.json();

      if (result.success) {
        // 2. Manage Doctor Credentials (if provided)
        if (formData.username && formData.password) {
          await fetch(`${API_BASE_URL}/api/admin/create-user`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: formData.username,
              password: formData.password,
              name: formData.name,
              role: 'doctor',
              doctorId: isEditing ? currentDoctor.id : result.id
            })
          });
        }

        Swal.fire({
          icon: 'success',
          title: `Doctor ${isEditing ? 'Updated' : 'Added'}`,
          background: '#0f172a',
          color: '#fff',
          confirmButtonColor: '#28a394'
        });
        setIsModalOpen(false);
        fetchDoctors();
      }
    } catch (error) {
      console.error("Save failed:", error);
      Swal.fire({ icon: 'error', title: 'Error', text: 'Operation failed' });
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "This will remove the doctor from the system.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#334155',
      confirmButtonText: 'Yes, delete!',
      background: '#0f172a',
      color: '#fff',
    });

    if (result.isConfirmed) {
      try {
        await fetch(`${API_BASE_URL}/api/admin/manage-doctors?id=${id}`, { method: 'DELETE' });
        setDoctors(doctors.filter(d => d.id !== id));
        Swal.fire({ icon: 'success', title: 'Deleted', background: '#0f172a', color: '#fff' });
      } catch (error) {
        console.error("Delete failed:", error);
      }
    }
  };

  const filteredDoctors = doctors.filter(doc => 
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Search doctors by name or specialty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-white focus:border-primary-500 outline-none transition-all"
          />
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="btn-primary w-full sm:w-auto px-6 py-3 flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          Add New Doctor
        </button>
      </div>

      {/* Pagination Logic */}
      {(() => {
        const indexOfLastItem = currentPage * itemsPerPage;
        const indexOfFirstItem = indexOfLastItem - itemsPerPage;
        const currentItems = filteredDoctors.slice(indexOfFirstItem, indexOfLastItem);
        const totalPages = Math.ceil(filteredDoctors.length / itemsPerPage);

        return (
          <>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <AnimatePresence mode="popLayout">
                {currentItems.map((doc) => (
                  <motion.div 
                    key={doc.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="glass-card p-5 flex items-center justify-between group hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary-500/10 flex items-center justify-center text-primary-400">
                        <UserPlus size={24} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white">{doc.name}</h3>
                        <p className="text-sm text-slate-400">{doc.specialization} • {doc.department}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleOpenModal(doc)}
                        className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(doc.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg text-slate-400 hover:text-red-400 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-6">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  Previous
                </button>
                <div className="flex gap-2">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-10 h-10 rounded-xl font-bold transition-all ${
                        currentPage === i + 1 
                          ? 'bg-primary-500 text-white' 
                          : 'bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  Next
                </button>
              </div>
            )}
          </>
        );
      })()}

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl glass-card p-8 max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-bold text-white mb-6">
                {currentDoctor ? 'Edit Doctor' : 'Add New Doctor'}
              </h2>
              
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 mb-2 block">Full Name</label>
                    <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="form-input" placeholder="e.g. Dr. John Doe" />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 mb-2 block">Specialization</label>
                    <input required value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} className="form-input" placeholder="e.g. Cardiologist" />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 mb-2 block">Department</label>
                    <input required value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="form-input" placeholder="e.g. Cardiology" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 mb-2 block">Qualification</label>
                    <input required value={formData.qualification} onChange={e => setFormData({...formData, qualification: e.target.value})} className="form-input" placeholder="e.g. MBBS, MD" />
                  </div>
                  
                  <div className="p-4 bg-primary-500/5 rounded-2xl border border-primary-500/20">
                    <p className="text-xs font-bold text-primary-400 uppercase mb-3">Doctor Credentials</p>
                    <div className="space-y-3">
                      <input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="form-input text-xs py-2" placeholder="Username (for login)" />
                      <input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="form-input text-xs py-2" placeholder={currentDoctor ? "New Password (leave blank to keep)" : "Password"} />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 flex gap-3 pt-4">
                  <button type="submit" className="btn-primary flex-grow py-3">Save Doctor</button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-2xl border border-white/10 text-slate-400 hover:bg-white/5 transition-all">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDoctors;
