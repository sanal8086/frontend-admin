import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { ref, onValue, update } from 'firebase/database';
import { motion } from 'framer-motion';
import { Shield, User, Mail, ShieldAlert, Check } from 'lucide-react';
import Swal from 'sweetalert2';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const usersRef = ref(db, 'users');
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const usersList = Object.keys(data).map(uid => ({
          uid,
          ...data[uid]
        }));
        setUsers(usersList);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRoleChange = async (uid, newRole) => {
    const result = await Swal.fire({
      title: 'Change User Role?',
      text: `Change this user to ${newRole}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#28a394',
      cancelButtonColor: '#334155',
      confirmButtonText: 'Yes, change role',
      background: '#0f172a',
      color: '#fff',
    });

    if (result.isConfirmed) {
      try {
        await update(ref(db, `users/${uid}`), { role: newRole });
        Swal.fire({ icon: 'success', title: 'Role Updated', background: '#0f172a', color: '#fff' });
      } catch (error) {
        console.error("Role update failed:", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/5 bg-white/2">
              <th className="px-6 py-4 text-xs uppercase tracking-widest text-slate-500 font-bold">User</th>
              <th className="px-6 py-4 text-xs uppercase tracking-widest text-slate-500 font-bold">Email</th>
              <th className="px-6 py-4 text-xs uppercase tracking-widest text-slate-500 font-bold">Role</th>
              <th className="px-6 py-4 text-xs uppercase tracking-widest text-slate-500 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {(() => {
              const indexOfLastItem = currentPage * itemsPerPage;
              const indexOfFirstItem = indexOfLastItem - itemsPerPage;
              const currentItems = users.slice(indexOfFirstItem, indexOfLastItem);
              
              return currentItems.map((user) => (
                <tr key={user.uid} className="hover:bg-white/2 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                        <User size={16} />
                      </div>
                      <span className="text-sm font-medium text-white">{user.name || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <Mail size={14} />
                      {user.email}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      user.role === 'admin' 
                        ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                        : user.role === 'doctor'
                        ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20'
                        : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                    }`}>
                      {user.role || 'patient'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={user.role || 'patient'}
                      onChange={(e) => {
                        if (e.target.value !== (user.role || 'patient')) {
                          handleRoleChange(user.uid, e.target.value);
                        }
                      }}
                      className="bg-slate-900 border border-white/10 text-slate-300 text-xs font-bold rounded-lg px-3 py-2 outline-none focus:border-primary-500 transition-colors cursor-pointer"
                    >
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ));
            })()}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {(() => {
        const totalPages = Math.ceil(users.length / itemsPerPage);
        if (totalPages <= 1) return null;

        return (
          <div className="flex items-center justify-center gap-4 pt-4">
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
        );
      })()}
    </div>
  );
};

export default AdminUsers;
